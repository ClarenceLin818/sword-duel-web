// Fights between more than two players: free-for-all, or two teams. Everything that isn't here works as in a duel (sim.js).
// The duel's rules know one fighter and one enemy. duel(i, j, fn) runs fn with the state cut down to those two, so that any
// two of them fight by the same rules as in a duel. Inside it they are numbers 0 and 1; outside, everyone has their player number.
import { Sim, RULES, STEP, FLOORS, WEAPON_IDS, NEUTRAL, fighter } from './sim.js';

export const BRAWL = { most:4, apart:2.5, ease:3 }; // players; metres between team mates at the start; metres a second at which team mates who stand in the same place are eased apart
export const MODES = ['ffa','team'];
// Colours by player, see LOOKS in view.js. Side one of a team fight wears warm ones, side two cool ones.
const WARM=[0,4,5], COOL=[1,6,7];
// A pause holds only the two it is about, while the fight's clock goes on for the others. So everything timed on that clock moves along for whoever is held.
const MARKS=['queued','blockAt','lastBlockAt','guardUntil','calmAt','wantAt','coolAt','lockUntil','guardLock','riposteTill','quietAt'];

const tidy=x => Math.round(x*1e6)/1e6;

export class BrawlSim extends Sim {
  // opts.sides: the side of every player. In a free-for-all each has their own, [0,1,2,3]. In a team fight they are 0 and 1.
  constructor(opts={}) { const sides=opts.sides||[0,1,2]; super({ ...opts, sides, team:!!opts.team, brawl:true }); }
  get sides() { return this.opts.sides; }
  get everyone() { return this.sides.map((_,i) => i); }
  side(i) { return this.sides[i]; } // also while only two of them are looked at, see duel
  look(i) { return this.opts.team?[WARM,COOL][this.sides[i]][this.sides.slice(0,i).filter(s => s===this.sides[i]).length]:i; }
  begin(weapons, map) { super.begin(weapons,map); const s=this.s; s.wins=Array(this.opts.team?2:this.sides.length).fill(0); s.again=this.none(); s.f=this.lineup(weapons); }
  // Free-for-all: evenly round a circle, looking at its middle. Teams: two rows facing each other.
  lineup(weapons) {
    const s=this.s, n=this.sides.length, r=FLOORS[s.map].spawn, old=s.f, F=this.everyone.map(i => {
      const f=fighter(0,WEAPON_IDS[(weapons[i]||0)%WEAPON_IDS.length],s.map), mates=this.everyone.filter(j => this.sides[j]===this.sides[i]); f.side=this.sides[i];
      if (this.opts.team) { const dir=this.sides[i]?1:-1; f.x=dir*r; f.z=(mates.indexOf(i)-(mates.length-1)/2)*BRAWL.apart; f.face=-dir*Math.PI/2; }
      else { const a=i*2*Math.PI/n-Math.PI/2; f.x=tidy(r*Math.sin(a)); f.z=tidy(r*Math.cos(a)); f.face=Math.atan2(-f.x,-f.z); }
      // foe: whom this fighter is locked on to or aims at. mark: whom an attack that can't miss goes for. prey: whom they parried last. from: who hit them last, for the slide. struck: whom this swing has hit, a bit for each.
      return Object.assign(f,{ pause:0, foe:-1, mark:-1, prey:-1, hitBy:-1, struck:0, gone:!!old[i]?.gone }); });
    F.forEach((f,i) => { const all=this.everyone.filter(j => this.sides[j]!==this.sides[i]&&!F[j].gone); f.foe=f.mark=(this.opts.team?this.closest(F,f,all):[...Array(n).keys()].map(k => (i+(n===4?[2,1,3,0]:[1,2,0,3])[k])%n).find(j => all.includes(j)))??(i+1)%n; if (f.gone) this.remove(f); });
    return F; }
  closest(F, f, list) { let best, d=Infinity; for (const j of list) { const e=Math.hypot(F[j].x-f.x,F[j].z-f.z); if (e<d-1e-9) { d=e; best=j; } } return best; }

  // ---------- two at a time ----------
  get F() { return this.all||this.s.f; }
  duel(i, j, fn) {
    const s=this.s, F=this.F, was=[s.f,s.freeze,this.all,this.who,this.other]; this.all=F; this.who=i; this.other=j; s.f=[F[i],F[j]]; s.freeze=0;
    try { return fn(); } finally { const z=s.freeze; if (z>0) for (const f of s.f) f.pause=Math.max(f.pause,z); [s.f,s.freeze,this.all,this.who,this.other]=was; } }
  as(i, fn) { return this.duel(i,this.F[i].mark,fn); } // fighter i and whoever they are up against
  // vs: the other one of the two an event is about
  emit(kind, by, data) { if (this.all) { data={ ...data, vs:by?this.who:this.other }; by=by?this.other:this.who; } super.emit(kind,by,data); }
  facing(i) { return this.F[i].foe; }
  dist(i=0) { const F=this.F, a=this.all?F[this.who]:F[i], b=this.all?F[this.other]:F[a.foe]; return Math.hypot(a.x-b.x,a.z-b.z); }
  still(i) { return this.F[i].pause>0; }
  none() { return this.sides.map(() => false); }
  agreed(again) { return !this.settled()&&again.every((x,i) => x||this.F[i].gone); }
  standing(j) { return this.F[j].state!=='dead'; }
  rivals(i) { return this.everyone.filter(j => this.hostile(i,j)&&this.standing(j)); }
  quarry(i) { return this.rivals(i).filter(j => !this.immune(this.F[j])); }
  // Whom fighter i can be locked on to. Whoever is down can watch anyone still standing.
  targets(i) { return this.standing(i)?this.rivals(i):this.everyone.filter(j => j!==i&&this.standing(j)); }
  away(f, foe) { return super.away(f,this.F[f.hitBy]??foe); }

  // Whom everyone is up against now. Locked on, that is the player's choice, or the nearest once it has fallen. With a free camera it
  // is the nearest enemy an attack would turn to, or else the one closest to where the camera looks.
  choose(i, input) {
    const F=this.F, f=F[i], can=this.targets(i);
    if (can.length) {
      if (input.loose) { let best=Infinity; for (const j of can) { const x=F[j], d=Math.hypot(x.x-f.x,x.z-f.z), to=this.heads(f,x,input), a=Math.abs(Math.atan2(Math.sin(this.toward(f,x)-to),Math.cos(this.toward(f,x)-to))), v=this.duel(i,j,() => this.aims(f,x,to))?d:100+a; if (v<best) { best=v; f.foe=j; } } }
      else if (can.includes(input.foe)) f.foe=input.foe; else if (!can.includes(f.foe)) f.foe=this.closest(F,f,can); }
    if (f.state==='attack'&&f.homing) return; // it goes on to whom it was meant for
    const by=f.state==='stagger'?this.finisher(i):-1; f.mark=by<0?f.foe:by; }
  finisher(j) { return this.F.findIndex(q => super.executes(q)&&q.mark===j); } // who is landing a critical strike on j, or -1
  executes(f) { return super.executes(f)&&(!this.all||this.F[f.mark]===this.s.f[f===this.s.f[0]?1:0]); }

  // ---------- parry, critical strike, one swing at several ----------
  waive(f) { if (this.s.now>=f.riposteTill) return; f.riposteTill=-9; const q=this.prey(f); if (q) q.guardLock=-9; }
  prey(f) { return this.F[f.prey]; }
  // The one in front of them if they kneel or show their back, or else any other enemy who does, in reach and to the same side. One critical strike for each time someone kneels.
  kneeler(f, ang) { const me=this.F.indexOf(f); return [f.foe,...this.rivals(me)].find(j => this.sides[j]!==this.sides[me]&&this.finisher(j)<0&&this.duel(me,j,() => super.kneels(f,this.F[j],ang))); }
  kneels(f, foe, ang) { return this.kneeler(f,ang)!==undefined; }
  victim(f, ang) { return this.kneeler(f,ang)??-1; }
  strike(f, aim, ang) { const what=super.strike(f,aim,ang); this.bound=what==='critical'?this.kneeler(f,aim):-1; return what; }
  start(f, move) {
    const me=this.F.indexOf(f), prey=move==='slash1'&&this.s.now<f.riposteTill&&this.F[f.prey]&&this.standing(f.prey)?f.prey:-1, to=move==='critical'?this.bound:prey>=0?prey:this.other; if (prey<0) f.riposteTill=-9; // the one they parried is down already
    this.duel(me,to,() => { super.start(f,move); f.mark=to; f.struck=0; if (this.F[to].backed) this.F[to].mark=me; }); }
  lands(f) {
    if (f.stopped||f.struck>>this.other&1||f.move==='critical'&&f.mark!==this.other) return false;
    const was=f.landed; f.landed=false; try { return super.lands(f); } finally { f.landed=was; } }
  // Always asked for as the attacker, number 0 of the two.
  resolve(i, move) {
    const [f,foe]=this.s.f, me=this.who, him=this.other, how=super.resolve(i,move); f.struck|=1<<him; foe.hitBy=me; if (how==='parry') { f.hitBy=him; foe.prey=me; } return how; }
  meets(i, was, now) { return this.rivals(i).some(j => this.duel(i,j,() => super.meets(0,was,now))); }

  // ---------- one step ----------
  // A null in place of someone's buttons takes them out for good.
  tick(all) {
    super.tick(all.map((x,i) => { if (x===null) this.quit(i); return x??NEUTRAL; })); const s=this.s, left=this.settled();
    if (left&&s.phase!=='over') { s.phase='over'; s.t=0; s.last=left.side; s.again=this.none(); this.emit('over',s.last); } }
  // Is only one side left in the game? Then { side }.
  settled() { const on=[...new Set(this.everyone.filter(i => !this.F[i].gone).map(i => this.sides[i]))]; return on.length<2&&{ side:on[0]??-1 }; }
  quit(i) { const f=this.F[i]; if (!f.gone) { f.gone=true; this.remove(f); } }
  remove(f) { f.health=0; f.pause=0; this.set(f,'dead',{ block:false }); f.armed=true; f.flyFor=f.restAt=-1; f.air=-1; f.vx=f.vz=0; f.slide=0; }
  step(input) {
    const s=this.s, F=s.f, idle=s.phase!=='fight', on=this.everyone.filter(i => !F[i].gone), busy=on.filter(i => !(F[i].pause>0)), held=on.filter(i => F[i].pause>0);
    for (const f of F) f.flash+=STEP; s.now+=STEP;
    for (const i of held) { const f=F[i]; f.pause-=STEP; for (const k of MARKS) if (f[k]>=0) f[k]+=STEP; }
    for (const i of on) this.choose(i,input[i]);
    for (const i of on) this.as(i,() => this.buttons(F[i],input[i],idle));
    for (const i of busy) this.as(i,() => this.advance(F[i],F[F[i].mark],input[i],idle));
    this.crowd(on,held);
    // Every blade is checked before any result is applied, so two hits in the same step trade.
    if (!idle) {
      const due=[]; for (const i of busy) for (const j of this.rivals(i)) if (this.duel(i,j,() => this.lands(F[i]))) due.push([i,j,F[i].move]);
      for (const [i,j,move] of due) if (this.standing(j)) this.duel(i,j,() => this.resolve(0,move));
      for (const i of busy) this.as(i,() => this.missed(F[i],0)); }
    for (const i of on) this.fly(i); if (!idle) this.finish(); }
  // Enemies block each other's way. Team mates are eased apart, and a dash, roll or jump goes past them.
  crowd(on, held) {
    const F=this.s.f, past=f => f.air>=0||f.state==='dash'||f.state==='roll';
    for (const i of on) for (const j of on) { if (j<=i||held.includes(i)&&held.includes(j)) continue; const a=F[i], b=F[j];
      if (this.sides[i]!==this.sides[j]) { this.duel(i,j,() => this.separate()); continue; }
      if (!this.standing(i)||!this.standing(j)||past(a)||past(b)) continue; const d=Math.hypot(b.x-a.x,b.z-a.z), over=Math.min(2*RULES.radius-d,BRAWL.ease*STEP); if (over<=0) continue;
      const ux=d>.001?(b.x-a.x)/d:0, uz=d>.001?(b.z-a.z)/d:1, k=this.yields(a,b,.5); a.x-=ux*over*k; a.z-=uz*over*k; b.x+=ux*over*(1-k); b.z+=uz*over*(1-k); }
    for (const i of on) this.keep(F[i],0); }
  finish() {
    const s=this.s, up=this.everyone.filter(i => this.standing(i)), sides=new Set(up.map(i => this.sides[i])); if (sides.size>1) return;
    s.winner=up.length?this.sides[up[0]]:-1; s.last=s.winner; if (s.winner>=0) s.wins[s.winner]++; // if the last of all fall together the round is played again
    s.phase='end'; s.t=0; this.emit('ko',up[0]??-1,{ side:s.winner }); }
}
