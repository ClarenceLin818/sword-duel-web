// Scout Island: one player on the way from the beach to Big Toast, past Scouts, Depraved Scouts, the Scout Sergeant and the Scoutmaster. Asked for by Clarence, with a drawn map.
// Everyone keeps the rules they have in a duel or in the boss fight. For that each mob has a judge: the Sim that runs his practice fight, whose state holds only the player and him.
// What a duel doesn't know is here: hills and coasts instead of a round floor, several mobs at once, who notices the player, the healing pots and the cannon.
// The player is fighter 0 and mob k of MOBS (island-map.js) is fighter k+1. A fight plays back exactly from the player's buttons and opts.seed.
import { Sim, RULES, STEP, WEAPON_IDS, fighter } from './sim.js';
import { Bot, PRESETS } from './bot.js';
import { BossSim } from './boss.js';
import { ScoutSim, scoutBot } from './scout.js';
import { DepravedSim, depravedBot } from './depraved.js';
import { SergeantSim, sergeantBot } from './sergeant.js';
import { ScoutmasterSim } from './scoutmaster.js';
import { MOBS, SPAWN, CANNON, BOSS as TOAST, SHOT, at, ground, open, rock, flight } from './island-map.js';

export const ISLAND={
  // Asked for by Clarence: a mob notices the player only by seeing them himself, in a cone in front of him that is 10 metres long, and tells nobody. All who noticed may attack at once.
  sees:10, high:5, cone:55*Math.PI/180, // how far he sees, how much higher or lower the player may be, and how far to each side of where he faces
  eyes:1.6, chest:1.1,        // his eyes over the ground, for somebody of the player's size, and what he has to see of the player. The land and the cave are in the way
  leash:25,                   // how far the player gets from a mob's place before he gives up
  lock:18, near:14,           // how far away someone can be locked on to, and an attack without the lock looks for someone to turn to
  step:1.7,                   // a blow doesn't reach someone who stands this much higher or lower
  // Healing pots, asked for by Clarence: three of them, each for half the player's health. at and total: when it works and when it is empty, in seconds. pace: how fast the player walks meanwhile. wait: how long a press is remembered.
  pot:{ count:3, heals:RULES.health/2, at:.8, total:1.1, pace:.45, wait:.3 },
  board:2.75,                 // how near the cannon you climb in
  walk:1.45, home:3.2,        // metres a second on patrol, and on the way back
};
const TOP=13; // Big Toast
const KINDS={ scout:{ name:'Scout', Sim:ScoutSim, bot:scoutBot }, depraved:{ name:'Depraved Scout', Sim:DepravedSim, bot:depravedBot }, sergeant:{ name:'Scout Sergeant', Sim:SergeantSim, bot:sergeantBot }, scoutmaster:{ name:'Scoutmaster', Sim:ScoutmasterSim, wide:.55 }, toast:{ name:'Big Toast', Sim:BossSim, wide:1.1 } };
const kindOf=k => KINDS[MOBS[k].kind];
// A pause holds only the two it is about. So whatever is timed on the fight's clock moves along for whoever is held, as in brawl.js.
const MARKS=['queued','blockAt','lastBlockAt','guardUntil','calmAt','wantAt','coolAt','lockUntil','guardLock','riposteTill','quietAt'];
const STILL={ attack:false, block:false, dash:false, roll:false, jump:false, sprint:false, forward:0, side:0, loose:false, yaw:0 };
const wrap=a => Math.atan2(Math.sin(a),Math.cos(a)), far=(a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const dice=n => () => { n=n+0x6D2B79F5|0; let t=Math.imul(n^n>>>15,1|n); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };

export class IslandSim extends Sim {
  // opts.seed: any whole number. opts.level: easy, normal or hard, for everyone who fights with buttons.
  constructor(opts={}) { super({ seed:1, level:'normal', ...opts, practice:true, island:true }); }
  begin(weapons) {
    super.begin([weapons[0]||0],4); const s=this.s; s.phase='fight'; Object.assign(s,{ top:false, shot:-1, falls:0 }); // top: on Big Toast's island. shot: seconds since climbing into the cannon, or -1
    this.J=[]; this.B=[]; this.bound=-1; this.arrive(weapons[0]||0); MOBS.forEach((_,k) => this.settle(k)); this.p.foe=this.p.mark=1; }
  get p() { return this.s.f[0]; }
  get fixed() { return true; }
  get goal() { return 1; }
  get left() { return this.s.f.slice(1,TOP+1).filter(f => f.state!=='dead').length; } // mobs still standing, without Big Toast
  get atTop() { return this.s.top; } // on Big Toast's island
  name(i) { return i?kindOf(i-1).name:'You'; }
  judge(i) { return this.J[i-1]; }
  get giant() { return this.s.shot>=0||this.atTop?TOP+1:TOP; } // the one of the two giants whom the player could be fighting

  // ---------- putting everyone in place ----------
  // The player on the beach, with all the pots full.
  arrive(w) {
    const s=this.s, [x,z]=at(...SPAWN.at), face=Math.PI/2; Object.assign(s,{ top:false, pots:ISLAND.pot.count, sip:-1, thirst:-9, asks:false, healed:false }); // sip: seconds since a pot was put to the mouth, or -1
    const p=fighter(0,WEAPON_IDS[w%WEAPON_IDS.length],s.map); Object.assign(p,{ x, z, face, lx:x, lz:z, pause:0, foe:s.f[0].foe||1, mark:s.f[0].mark||1, prey:-1, hitBy:-1, struck:0 }); s.f[0]=p; for (const J of this.J) J.s.f[0]=p; }
  // Mob k fresh in his place, with a judge of his own.
  settle(k) {
    const M=MOBS[k], K=kindOf(k), s=this.s, seed=(this.opts.seed|0)+k*101+s.falls*7919|0; let J=this.J[k];
    if (!J) { J=this.J[k]=new K.Sim({ seed }); this.bind(J,k); if (K.bot) this.B[k]=new Bot(K.bot({ mode:'full', attackChoice:'any', hold:false, ...(PRESETS[this.opts.level]||PRESETS.normal) }),dice(seed)); }
    J.opts.seed=seed; J.asleep=true; Object.getPrototypeOf(J).begin.call(J,[0,0],s.map); J.asleep=false; const m=J.s.f[1], [x,z]=at(...M.at), to=at(...(M.face||M.patrol[1]));
    Object.assign(m,{ x, z, lx:x, lz:z, face:Math.atan2(to[0]-x,to[1]-z), pause:0, mood:'home', home:[x,z], leg:1, rest:0 }); m.eyes=m.face; J.s.phase='fight'; J.s.f=[this.p,m]; J.events.length=0; s.f[k+1]=m; }
  // Makes a mob's own Sim ask here about everything that is different on the island.
  bind(J, k) {
    const isle=this, own=Object.getPrototypeOf(J), me=f => f===isle.p, up=(n,...a) => own[n].apply(J,a);
    Object.assign(J,{
      keep:(f,inside) => isle.keep(f,inside), open:(x,z) => isle.open(x,z),
      emit:(kind,by,data) => { if (!J.asleep) isle.tell(k,kind,by,data); },
      away:(f,foe) => up('away',f,me(f)&&isle.s.f[f.hitBy]||foe),
      aims:(f,foe,yaw) => (!me(f)||far(f,foe)<ISLAND.near)&&up('aims',f,foe,yaw),
      executes:f => up('executes',f)&&(!me(f)||f.mark===k+1),
      // The one the player parried last gets his block back, not the one he is locked on to.
      waive:f => { if (!me(f)) return up('waive',f); if (isle.s.now>=f.riposteTill) return; f.riposteTill=-9; const q=isle.s.f[f.prey]; if (q) q.guardLock=-9; },
      kneels:(f,foe,ang) => me(f)?isle.kneeler(ang)>=0:up('kneels',f,foe,ang),
      // A critical strike goes to whoever kneels in front of the player, and the sure hit after a parry to the one who was parried.
      strike:(f,ang) => { const what=up('strike',f,ang), s=isle.s; if (me(f)) isle.bound=what==='critical'?isle.kneeler(ang):what==='slash1'&&s.now<f.riposteTill&&isle.stands(f.prey)?f.prey:-1; return what; },
      start:(f,move) => { if (!me(f)) return up('start',f,move); const to=isle.bound>0?isle.bound:k+1; isle.bound=-1; f.mark=to; f.struck=0; const q=isle.judge(to); Object.getPrototypeOf(q).start.call(q,f,move); },
      // One swing can hit several, each once.
      lands:f => {
        const p=isle.p, m=J.s.f[1]; if (!me(f)) return !(p.state==='held'&&m.move!=='hold')&&up('lands',f)&&isle.level(p,m);
        if (f.stopped||f.struck>>k&1||f.move==='critical'&&f.mark!==k+1) return false; const was=f.landed; f.landed=false; try { return up('lands',f)&&isle.level(p,m); } finally { f.landed=was; } },
      resolve:(i,move) => {
        const p=isle.p, m=J.s.f[1]; J.s.freeze=0; const how=up('resolve',i,move), z=J.s.freeze; J.s.freeze=0; if (z>0) { p.pause=Math.max(p.pause,z); m.pause=Math.max(m.pause,z); }
        if (i) { p.hitBy=k+1; if (how==='parry') p.prey=k+1; } else { p.struck|=1<<k; if (how==='parry') p.hitBy=k+1; isle.wake(k); } return how; },
      meets:(i,was,now) => i===0&&isle.close.some(n => isle.stands(n+1)&&Object.getPrototypeOf(isle.J[n]).meets.call(isle.J[n],0,was,now)),
      drops:(f,along) => { while (along>.3&&!open(f.flyX+Math.sin(f.flyA)*along,f.flyZ+Math.cos(f.flyA)*along)) along-=.2; up('drops',f,along); } }); }

  // ---------- the land ----------
  open(x, z) { return open(x,z)?1:-1; }
  level(a, b) { return Math.abs(ground(a.x,a.z)-ground(b.x,b.z))<ISLAND.step; }
  // Nobody walks up or down something steeper than this.
  steep(x, z, a) { const u=Math.sin(a)*.45, v=Math.cos(a)*.45; return Math.abs(ground(x+u,z+v)-ground(x,z))>.75; }
  // Whoever has moved to where nobody can stand slides along the edge instead, or stays where he was.
  keep(f, inside=0) {
    if (f.lx===undefined) return; const dx=f.x-f.lx, dz=f.z-f.lz, d=Math.hypot(dx,dz);
    if (f.lx>205) { const [cx,cz]=at(...TOAST.at), x=f.x-cx, z=f.z-cz, r=Math.hypot(x,z), most=12-Math.max(0,inside); if (r>most) { f.x=cx+x*most/r; f.z=cz+z*most/r; } }
    else if (d>1e-9) { const a=Math.atan2(dx,dz), can=(x,z,b) => open(x,z)&&!this.steep(x,z,b);
      if (!can(f.x,f.z,a)) { let to; for (const e of [.5,-.5,1,-1,1.5,-1.5]) { const x=f.lx+Math.sin(a+e)*d*.9, z=f.lz+Math.cos(a+e)*d*.9; if (can(x,z,a+e)) { to=[x,z]; break; } } [f.x,f.z]=to||[f.lx,f.lz]; } }
    f.lx=f.x; f.lz=f.z; }

  // ---------- what the view and the screen ask ----------
  facing(i) { return i?0:this.p.foe; }
  side(i) { return i?1:0; }
  owner(i) { return i?-1:0; }
  look(i) { return i?this.s.f[i].giant?7:this.judge(i).look(1):0; }
  still(i) { return this.s.f[i].pause>0; }
  full(f) { return f.brim||RULES.posture; }
  dist(i=0) { return this.judge(i||this.p.foe).dist(); }
  none() { return [false]; } // only the player is asked whether to go again
  agreed(again) { return again[0]; }
  kneels(f, foe, ang) { const i=this.s.f.indexOf(foe), J=this.J[i-1]; return this.stands(i)&&(foe.state==='stagger'||this.level(f,foe))&&Object.getPrototypeOf(J).kneels.call(J,f,foe,ang); }
  aims(f, foe, yaw) { return this.J[this.s.f.indexOf(foe)-1].aims(f,foe,yaw); }
  executes(f) { return super.executes(f); }
  stands(i) { return i>0&&this.s.f[i]?.state!=='dead'; }
  after(i) { return this.stands(i)&&this.s.f[i].mood==='after'; }
  get chased() { return this.s.f.some((_,i) => i&&this.after(i)); }
  // Whom the player can be locked on to: everyone who is after him.
  targets() { const p=this.p; return this.s.f.map((_,i) => i).filter(i => i&&this.after(i)&&(i===TOP+1||far(p,this.s.f[i])<ISLAND.lock)); }
  closest(list) { const p=this.p; let best=-1, d=1e9; for (const i of list) { const e=far(p,this.s.f[i]); if (e<d) { d=e; best=i; } } return best; }
  victim(f, ang) { return this.close?this.kneeler(ang):-1; }
  kneeler(ang) { const s=this.s, p=this.p; return [p.foe,...this.close.map(k => k+1)].find(i => this.stands(i)&&this.kneels(p,s.f[i],ang))??-1; }

  // ---------- events ----------
  // Something between the player and mob k: by is 0 for the player and 1 for him, as in a duel. Here everyone has their own number, and vs is the other one.
  tell(k, kind, by, data) {
    const e={ kind, by, tick:this.s.tick, ...data }; this.J[k].events.push(e); this.events.push({ ...e, by:by?k+1:0, vs:by?0:k+1 });
    // Everyone in front of the player sees what he does.
    const p=this.p; if (!by&&['swing','charge','jump','roll','dash'].includes(kind)) for (const n of this.close) if (n!==k&&this.after(n+1)) { const m=this.s.f[n+1]; if (far(p,m)<4.5&&Math.cos(this.toward(p,m)-p.face)>.3) this.J[n].events.push({ ...e }); } }

  // ---------- who is after the player ----------
  // Does this mob see the player? A hit wakes him too, wherever it comes from.
  spots(m) {
    const p=this.p, d=far(p,m); if (d>ISLAND.sees||Math.abs(wrap(this.toward(m,p)-m.face))>ISLAND.cone) return false;
    const a=ground(m.x,m.z), b=ground(p.x,p.z); if (Math.abs(a-b)>=ISLAND.high) return false;
    const from=a+ISLAND.eyes*(m.w==='longarms'?1.5:1), to=b+ISLAND.chest;
    for (let t=.4;t<d-.2;t+=.4) { const u=t/d, x=m.x+(p.x-m.x)*u, y=from+(to-from)*u, z=m.z+(p.z-m.z)*u; if (ground(x,z)>y||rock(x,y,z)) return false; }
    return true; }
  wake(k) {
    const s=this.s, m=s.f[k+1], B=this.B[k]; if (m.mood==='after'||m.state==='dead') return; m.mood='after'; this.events.push({ kind:'notice', by:k+1, vs:0, tick:s.tick });
    if (B) { B.reset(); B.readyAt=s.now+.2+.6*B.rnd(); } else { m.wait=this.J[k].spec.first; m.leapAt=s.now+(m.w==='longarms'?this.J[k].spec.firstHug:3); m.spinAt=s.now; } }
  watch() {
    const s=this.s, p=this.p, gone=p.state==='dead'||s.shot>=0||s.phase!=='fight';
    MOBS.forEach((_,k) => { const m=s.f[k+1]; if (m.state==='dead') return; const off=k===TOP?0:Math.hypot(p.x-m.home[0],p.z-m.home[1]);
      if (m.mood==='after') { if (gone||off>ISLAND.leash) m.mood='back'; } else if (!gone&&k!==TOP&&off<=ISLAND.leash&&this.spots(m)) this.wake(k); }); }

  // ---------- one step ----------
  step([i]) {
    const s=this.s, p=this.p, idle=s.phase!=='fight'; s.now+=STEP; for (const q of s.f) q.flash+=STEP;
    this.watch(); this.close=MOBS.map((_,k) => k).filter(k => { const m=s.f[k+1]; return m.state==='dead'?m.t<5:m.mood!=='home'||far(p,m)<ISLAND.near||!!MOBS[k].patrol; });
    for (const J of this.J) { J.s.now=s.now; J.s.phase=s.phase; J.s.freeze=0; }
    for (const q of [p,...this.close.map(k => s.f[k+1])]) { q.held_=q.pause>0; if (q.held_) { q.pause-=STEP; for (const k of MARKS) if (q[k]>=0) q[k]+=STEP; } }
    if (s.shot>=0) { this.shoot(); for (const k of this.close) this.mob(k,true); return; }
    if (!idle) i=this.drink(i); if (!i.loose&&!this.targets().length) i={ ...i, loose:true, yaw:p.face };
    this.judge(p.mark).buttons(p,i,idle); this.choose(i);
    if (!p.held_) { this.bound=-1; const m=s.f[p.mark]; this.judge(p.mark).advance(p,m,i,idle); }
    for (const k of this.close) this.mob(k,idle);
    this.crowd();
    if (!idle) { // every blade is checked before any result is applied, so two hits in the same step trade
      const due=[]; for (const k of this.close) { const J=this.J[k], m=s.f[k+1]; if (m.state==='dead'||p.state==='dead') continue; if (J.lands(p)) due.push([k,0,p.move]); if (J.lands(m)) due.push([k,1,m.move]); }
      for (const [k,by,move] of due) if ((by?p:s.f[k+1]).state!=='dead') this.J[k].resolve(by,move);
      this.judge(p.mark).missed(p,0); for (const k of this.close) this.J[k].missed(s.f[k+1],1);
      this.judge(p.mark).fly(0); this.finish(); if (s.phase==='fight') this.board(); } }
  // Whom the player is up against now, by the lock or by where the camera looks.
  choose(i) {
    const s=this.s, p=this.p, all=s.f.map((_,n) => n).filter(n => this.stands(n)), near=all.filter(n => far(p,s.f[n])<ISLAND.near), can=this.targets();
    if (!i.loose) { if (can.includes(i.foe)) p.foe=i.foe; else if (!can.includes(p.foe)) p.foe=this.closest(can); }
    else if (near.length) { let best=1e9; for (const n of near) { const m=s.f[n], v=this.judge(n).aims(p,m,i.yaw)?far(p,m):100+Math.abs(wrap(this.toward(p,m)-i.yaw)); if (v<best) { best=v; p.foe=n; } } }
    else if (all.length) p.foe=this.closest(all);
    if (!(p.state==='attack'&&p.homing&&p.mark>0)) p.mark=p.foe; }
  // One mob for one step: he fights, walks home, or does what he did before the player came.
  mob(k, idle) {
    const s=this.s, m=s.f[k+1], J=this.J[k], B=this.B[k]; if (m.held_) { if (!B) J.events.length=0; return; }
    if (m.state!=='dead'&&m.mood!=='after'&&m.state==='free') { J.events.length=0; return this.stroll(m,MOBS[k]); }
    let o=STILL; if (!idle&&m.mood==='after'&&m.state!=='dead'&&B) { o={ ...STILL, ...B.step(J,m) }; m.asked=false; this.spread(m,o); } J.events.length=0; B&&(B.logAt=0);
    if (!m.giant) J.buttons(m,o,idle); J.advance(m,this.p,o,idle); }
  // Shoulder to shoulder with another one, he goes round the player to an open side, so that they end up all round him.
  spread(m, o) {
    const p=this.p, d=far(p,m); if (o.attack||o.block||o.dash||o.sprint||m.state!=='free'||d>4) return; const mine=Math.atan2(m.x-p.x,m.z-p.z); let push=0;
    for (const k of this.close) { const q=this.s.f[k+1]; if (q===m||q.mood!=='after'||q.state==='dead'||far(p,q)>4) continue; const g=wrap(mine-Math.atan2(q.x-p.x,q.z-p.z)); if (Math.abs(g)<1.25) push+=(g<0?-1:1)*(1.25-Math.abs(g)); }
    if (Math.abs(push)>.12) o.side=Math.sign(push)*Math.min(.6,.25+Math.abs(push)*.4); }
  stroll(m, M) {
    m.t+=STEP; m.clipT+=STEP; m.block=false; let to=null, v=0;
    if (m.mood==='back') { to=m.home; v=ISLAND.home; if (Math.hypot(to[0]-m.x,to[1]-m.z)<.2) { m.mood='home'; m.health=m.most; m.posture=0; m.leg=1; m.rest=.4; to=null; } }
    else if (M.patrol) { to=at(...M.patrol[m.leg>0?1:0]); v=ISLAND.walk; if (m.rest>0) { m.rest-=STEP; to=null; } else if (Math.hypot(to[0]-m.x,to[1]-m.z)<.15) { m.leg=-m.leg; m.rest=.7; to=null; } }
    const want=to?Math.atan2(to[0]-m.x,to[1]-m.z):M.patrol?m.face:m.eyes, off=wrap(want-m.face), step=5*STEP; m.face+=Math.max(-step,Math.min(step,off)); if (!to||Math.abs(off)>.6) v=0;
    const dx=Math.sin(m.face)*v-m.vx, dz=Math.cos(m.face)*v-m.vz, n=Math.hypot(dx,dz), k=n?Math.min(1,12*STEP/n):0; m.vx+=dx*k; m.vz+=dz*k; m.x+=m.vx*STEP; m.z+=m.vz*STEP; this.keep(m); }
  // The player and a mob are in each other's way as in a duel. Mobs ease each other apart.
  crowd() {
    const s=this.s, p=this.p, up=this.close.filter(k => s.f[k+1].state!=='dead'); for (const k of up) if (far(p,s.f[k+1])<4&&(p.state!=='held'||s.f[k+1].move==='hold')) this.J[k].separate();
    for (const a of up) for (const b of up) { if (b<=a) continue; const A=s.f[a+1], B=s.f[b+1], d=far(A,B), over=Math.min((kindOf(a).wide||RULES.radius)+(kindOf(b).wide||RULES.radius)-d,3*STEP); if (over<=0) continue; const ux=d>.001?(B.x-A.x)/d:0, uz=d>.001?(B.z-A.z)/d:1; A.x-=ux*over/2; A.z-=uz*over/2; B.x+=ux*over/2; B.z+=uz*over/2; this.keep(A); this.keep(B); }
    this.keep(p); for (const k of up) this.keep(s.f[k+1]); }

  // ---------- healing pots, falling and winning ----------
  // A healing pot: pressed for, drunk while walking slowly, and it works towards the end. Whatever stops the player before that leaves the pot full.
  // The button is the one that asks for another go once it is all over.
  drink(i) {
    const s=this.s, p=this.p, N=ISLAND.pot; if (i.rematch&&!s.asks) s.thirst=s.now; s.asks=i.rematch;
    if (s.sip<0) {
      if (s.now-s.thirst>N.wait||p.state!=='free'||p.air>=0||s.now<p.lockUntil) return i; s.thirst=-9;
      if (!s.pots||p.health>=RULES.health) { this.say('dry',{ full:s.pots>0 }); return i; }
      s.sip=0; s.healed=false; this.say('sip'); }
    if (p.state!=='free'||(i.dash||i.roll||i.jump)&&s.sip>0) { if (!s.healed) this.say('spare'); s.sip=-1; return i; }
    if (!p.held_) s.sip+=STEP;
    if (!s.healed&&s.sip>=N.at-1e-6) { s.healed=true; s.pots--; const was=p.health; p.health=Math.min(RULES.health,p.health+N.heals); this.say('healed',{ amount:p.health-was }); }
    if (s.sip>=N.total) { s.sip=-1; return i; }
    return { ...i, attack:false, block:false, sprint:false, forward:i.forward*N.pace, side:i.side*N.pace }; }
  say(kind, data) { this.events.push({ kind, by:0, vs:0, ...data, tick:this.s.tick }); }
  finish() {
    const s=this.s, won=!this.stands(TOP+1); if (!won&&this.p.state!=='dead') return;
    s.winner=s.last=won?0:1; if (won) s.wins[0]++; s.phase='end'; s.t=0; this.events.push({ kind:'ko', by:won?0:1, vs:won?TOP+1:0, tick:s.tick }); }
  // The player starts again on the beach, asked for by Clarence. Who is beaten stays beaten. The others are back in their places, as good as new.
  round([i]) {
    const s=this.s; s.falls++; s.phase='fight'; s.t=0; s.winner=-1; s.shot=-1; this.arrive(i.weapon); for (let k=0;k<MOBS.length;k++) if (this.stands(k+1)) this.settle(k);
    this.p.foe=this.p.mark=this.closest(s.f.map((_,n) => n).filter(n => this.stands(n))); this.events.push({ kind:'round', by:0, tick:s.tick }); }
  match([i]) { this.begin([i.weapon]); this.events.push({ kind:'round', by:0, tick:0 }); }

  // ---------- the cannon ----------
  get atCannon() { const [x,z]=at(...CANNON.at); return Math.hypot(this.p.x-x,this.p.z-z); }
  board() { const s=this.s, p=this.p; if (s.shot>=0||this.chased||p.state!=='free'||s.sip>=0||!p.armed||this.atCannon>ISLAND.board) return; s.shot=0; s.from=[p.x,p.z]; this.set(p,'shot',{ block:false, sprint:false }); p.vx=p.vz=0; this.events.push({ kind:'load', by:0, tick:s.tick }); }
  shoot() {
    const s=this.s, p=this.p, was=s.shot; s.shot+=STEP; p.t+=STEP; p.face=Math.PI/2; const u=s.shot-SHOT.load;
    if (u<0) { const k=Math.min(1,s.shot/.55), e=k*k*(3-2*k); p.x=s.from[0]+(SHOT.mouth[0]-.6-s.from[0])*e; p.z=s.from[1]+(SHOT.mouth[2]-s.from[1])*e; }
    else { if (was<SHOT.load) this.events.push({ kind:'fire', by:0, tick:s.tick }); [p.x,,p.z]=flight(u); }
    p.lx=p.x; p.lz=p.z; if (u<SHOT.fly) return;
    s.shot=-1; s.top=true; [p.x,,p.z]=SHOT.to; p.lx=p.x; p.lz=p.z; this.set(p,'free'); p.foe=p.mark=TOP+1; this.wake(TOP); this.events.push({ kind:'touchdown', by:0, tick:s.tick }); }
}
