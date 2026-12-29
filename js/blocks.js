// The building blocks for mobs. A new mob takes the ones it needs and gives them numbers and clips, instead of having these rules written again:
//   class SumoSim extends Charges(Grabs(MobSim)) { get kit() { return PALMS; } }
// MobSim: a big or unusual mob who fights by the bosses' rules (boss.js), but in rounds like a duelist. His combos, waits and favourite attacks come from the list of strings in his kit.
// Grabs: he catches somebody, holds them and lets them fall. Charges: he runs at somebody and through them. Throws: something flies out of his hand, or his staff or bow. Blinks: he vanishes and is somewhere else.
// Tosses is for the Scout-like ones (scout.js), who have the combo, the block and the parry already: a grab that ends in a throw over the shoulder.
// What each block reads from the kit, the spec and the clips is written above it. docs/NEW_MOB.md shows how to put a mob together.
import { RULES, STEP, FLOORS, ATTACKS, Sim, height } from './sim.js';
import { BossSim, HELD, kitOf } from './boss.js';
import { leapt } from './scout.js';

const wrap=a => Math.atan2(Math.sin(a),Math.cos(a));

// spec.basic, spec.dent: every basic hit takes the same from him whatever the weapon, see scout.js; without them the weapons' own numbers count.
// spec.flinch: a hit makes him give way this long, unless he is in the middle of an attack that he doesn't break off, see shakes.
// kit.bare: the states in which he can be struck from behind. kit.own: what else his state holds, see boss.js.
// A string can have guarded: how much likelier it is against somebody who is blocking.
// Brawls: how such a mob fights, without the rounds: also for one who is a boss as well, alone or against several, see scoutmaster.js.
export const Brawls=Base => class extends Base {
  blow(f, move) { const m=super.blow(f,move), { basic, dent }=this.spec; if (f.giant||!basic) return m; if (move==='jumpAttack') return leapt(m,basic); return ATTACKS.slice(0,3).includes(move)?{ ...m, damage:basic, posture:Math.min(m.posture,dent), near:0 }:m; }
  // Unlike the bosses he can be struck from behind. He doesn't turn round before he is over it.
  exposed(foe) { return foe.giant?(this.kit.bare||['free','attack']).includes(foe.state)&&!this.covered(foe):super.exposed(foe); }
  covered() { return false; } // whether what he is doing now protects his back
  seize(foe) { super.seize(foe); if (foe.giant) foe.moves=''; }
  // May he start this string now, with the player d metres away?
  may(o, f, foe, d) { return d>=o.near&&d<=o.far&&(!o.wait||this.s.now>=f[o.wait]); }
  decide(f, foe) {
    if (Math.abs(wrap(this.toward(f,foe)-f.face))>.5) return; // keeps turning
    const d=this.span(), o=this.lot(f,this.kit.strings.filter(q => this.may(q,f,foe,d)),q => q.w*(q.id===f.last?.5:1)*(q.guarded&&this.guarding(foe)?q.guarded:1)); if (o) this.string(f,foe,o.id); }
  shakes() { return false; } // whether a hit stops the attack he is in
  resolve(i, move) {
    const [,f]=this.s.f, was=f.state, how=super.resolve(i,move);
    if (this.spec.flinch&&i===0&&how==='hit'&&(was==='free'&&f.state==='free'||was==='attack'&&f.state==='attack'&&this.shakes(f))) { f.vx=f.vz=0; f.moves=''; this.set(f,'recoil',{ lockFor:this.spec.flinch, lockUntil:this.s.now+this.spec.flinch }); }
    return how; }
};
export class MobSim extends Brawls(BossSim) {
  get goal() { return RULES.wins; }
  get fixed() { return false; } // the player chooses the map
  constructor(opts={}) { super({ ...opts, players:1, pair:false }); }
  begin(weapons, map=0) { this.helped=false; Sim.prototype.begin.call(this,[weapons[0],0],map); this.place(weapons); }
  place(weapons) { super.place(weapons); const [you,f]=this.s.f, at=FLOORS[this.s.map].spawn; you.x=-at; f.x=at; }
}

// ---------- the grab ----------
// Someone in his hands is in the state 'held'. f.from, in kit.own: how far away they were when he caught them.
// spec.reach, spec.wide: how far in front of him it catches someone, between the two middles, and how far to either side.
// kit.grabs: { by, hold: his two moves; the damage of the second one's hits is what it hurts. release: when he lets go. ahead(t, from): how far in front of him they are then.
//   then: what follows it at once, or nothing. lies: [how long they lie, until when they can't block, the clip of it]. slides: how far they slide when he lets go, and when something made him let go }
export const Grabs=Base => class extends Base {
  covered(foe) { return foe.move===this.kit.grabs.hold||super.covered(foe); }
  strikes(f, foe, m, n) { const G=this.kit.grabs; return f.move===G.hold?foe.state==='held':f.move===G.by?this.within(f,foe,[this.spec.reach,this.spec.wide]):super.strikes(f,foe,m,n); }
  resolve(i, move) {
    const G=this.kit.grabs; if (i!==1||move!==G.by&&move!==G.hold) return super.resolve(i,move); const s=this.s, [p,f]=s.f;
    if (f.move!==move) return ''; // he has just caught somebody else: he has only two hands
    if (move===G.by) { f.from=this.span(); if (this.all) f.target=this.who; this.set(p,'held',HELD); this.emit('grab',0,{ move }); this.begins(f,p,G.hold); if (G.then) f.moves=G.then; return 'grab'; }
    const { damage }=this.blow(f,move); // in God mode he still catches and drops the player, and it takes nothing from them, see blow in boss.js
    if (!this.opts.endless) p.health=Math.max(0,p.health-damage); p.flash=0; p.calmAt=s.now; this.emit('hit',0,{ move, damage, heavy:true, dist:this.dist(), shaft:false, was:'held', steady:false, posture:0, broke:false, ...(this.god&&{ god:true }) }); return 'hit'; }
  // Whoever he holds goes where his hands go, and falls when he opens them. Someone he has killed falls just the same.
  during(f, m, quick) {
    const G=this.kit.grabs, p=this.s.f[0]; if (f.move!==G.hold) return super.during(f,m,quick); if (p.state!=='held') return; if (f.t>=G.release-1e-6) return this.drop(p,G.slides[0]);
    this.brings(p,f,G.ahead(f.t,f.from)); if (!p.loose) p.face=this.toward(p,f); this.keep(p,0); }
  drop(p, slide) { const G=this.kit.grabs, [hitFor,hitGuard,from]=G.lies; p.block=false; if (p.health<=0) this.set(p,'dead'); else { this.set(p,'hit',{ hitFor, hitGuard, from, queued:-9 }); p.slide=slide; } this.emit('drop',0,{ move:G.hold }); }
  giant(f, foe, idle) { super.giant(f,foe,idle); if (foe.state==='held'&&!(f.state==='attack'&&f.move===this.kit.grabs.hold)) this.drop(foe,this.kit.grabs.slides[1]); } // something made him let go
};

// ---------- the charge ----------
// f.gait: how fast he runs, f.ran: how far he has run, f.past: how far since he passed the player, or -1. f.toss: how fast the player still flies back from it.
export const RUNNING={ gait:0, ran:0, past:-1, toss:0 }; // for kit.own
// kit.charge: { by, stop: his two moves, the run and the skid. The clip of the first one says in run when he sets off.
//   speed, gain, brake: metres a second, and how quickly he gets there and stops again. steer: radians a second while he is further than blind from the player; nearer than that he goes straight on.
//   side, ahead: how far to either side and in front of his middle somebody is run over. past: how far beyond the player he digs his heels in, and most: the furthest he runs. room: how close to the edge of the floor he runs.
//   throws, slows: how fast whoever is hit flies back, in metres a second, and how quickly that ends. stun: how long they reel, and until when they can't block. after: how fast he still is himself then }
// Its string waits on a field of its own, which starts again with every charge, also with one that follows something else.
export const charging=f => { const K=kitOf(f), C=K?.charge; return !!C&&f.state==='attack'&&f.move===C.by&&f.t>=K.M[C.by].run; };
export const Charges=Base => class extends Base {
  get rush() { const C=this.kit.charge; return this.kit.strings.find(o => o.moves[0]===C.by); }
  covered(foe) { return charging(foe)||super.covered(foe); }
  seize(foe) { super.seize(foe); if (foe.giant) foe.gait=0; }
  breaks(i) { super.breaks(i); if (i) this.s.f[1].gait=0; }
  // Can he go from here to there? A level answers this itself, see bind in island.js.
  path(from, x, z) { return this.open(x,z)>=this.kit.charge.room; }
  // Is the way to the player free?
  lane(f, foe) { const n=Math.ceil(this.span()/.5); let q=f; for (let i=1;i<n;i++) { const x=f.x+(foe.x-f.x)*i/n, z=f.z+(foe.z-f.z)*i/n; if (!this.path(q,x,z)) return false; q={ x, z }; } return true; }
  may(o, f, foe, d) { return super.may(o,f,foe,d)&&(o.moves[0]!==this.kit.charge.by||this.lane(f,foe)); }
  begins(f, foe, k) { super.begins(f,foe,k); if (k===this.kit.charge.by) { f.gait=f.ran=0; f.past=-1; this.waits(f,this.rush); } }
  strikes(f, foe, m, n) { const C=this.kit.charge; return f.move===C.stop?false:f.move===C.by?this.within(f,foe,[C.ahead,C.side],-.2):super.strikes(f,foe,m,n); }
  resolve(i, move) {
    const how=super.resolve(i,move), C=this.kit.charge; if (i!==1||move!==C.by) return how; const [p,f]=this.s.f;
    f.gait=Math.min(f.gait,C.after); if (p.state==='hit') { p.slide=0; [p.hitFor,p.hitGuard]=C.stun; f.toss=C.throws; } return how; }
  during(f, m, quick) {
    const C=this.kit.charge; if (f.move===C.by) { if (f.t>=m.run) this.runs(f,this.s.f[0]); return; }
    if (f.move===C.stop) { f.gait=Math.max(0,f.gait-C.brake*STEP); this.trots(f); return; } super.during(f,m,quick); }
  // One step of the run. False: there is something in the way.
  trots(f) { const x=f.x+Math.sin(f.face)*f.gait*STEP, z=f.z+Math.cos(f.face)*f.gait*STEP; if (!this.path(f,x,z)) { f.gait=0; return false; } f.x=x; f.z=z; f.ran+=f.gait*STEP; return true; }
  runs(f, foe) {
    const C=this.kit.charge, to=this.toward(f,foe), d=this.span(), ahead=d*Math.cos(to-f.face), up=this.s.phase==='fight'&&foe.state!=='dead';
    if (up&&f.past<0&&ahead>C.blind) this.turn(f,to,C.steer*STEP); f.gait=Math.min(C.speed,f.gait+C.gain*STEP); if (f.past<0&&(ahead<0||!up||f.hitN>=0)) f.past=f.hitN>=0?C.past:0; else if (f.past>=0) f.past+=f.gait*STEP;
    const free=this.trots(f); if (!free||f.past>=C.past||f.ran>=C.most) { const v=f.gait; this.begins(f,foe,C.stop); f.gait=v; f.moves=''; } }
  apart() { const [p,f]=this.s.f; if (!charging(f)) return super.apart(); this.keep(p,0); this.keep(f,this.edge); } // he runs right through people
  giant(f, foe, idle) {
    const C=this.kit.charge; if (f.toss>0) { f.toss=Math.max(0,f.toss-C.slows*STEP); if (foe.state==='hit'||foe.state==='dead') { this.push(foe,f.face,f.toss*STEP); this.keep(foe,0); } }
    if (idle&&charging(f)) { f.t+=STEP; f.clipT+=STEP; this.runs(f,foe); return; } // the round is over, but nobody that heavy stops at once
    super.giant(f,foe,idle); if (idle&&f.state==='attack'&&f.move===C.stop) this.during(f); }
};

// ---------- something that flies ----------
export const HOW={ flies:0, ground:1, struck:2, parried:3, edge:4 };
// f.spT: seconds since the last one left his hand, or -1; spX, spY, spZ: where its point was then; spA: which way it goes; spFall: how much it sinks for every metre as far as spFar, where the player was;
// spEnd: when its flight ended, or -1; spHow: how (HOW); spLead: how far ahead of the player he aims this time.
export const FLYING={ spT:-1, spX:0, spY:0, spZ:0, spA:0, spFall:0, spFar:0, spEnd:-1, spHow:0, spLead:0 }; // for kit.own
// Where its point is t seconds after it left his hand, and how far that is along its way. F: its flight. fall: how steeply it points down.
export const pointAt=(f, t, F) => { const far=F.speed*t, past=Math.max(0,far-f.spFar); return { along:far, x:f.spX+Math.sin(f.spA)*far, y:f.spY-f.spFall*far-F.bend*past*past, z:f.spZ+Math.cos(f.spA)*far, fall:Math.atan(f.spFall+2*F.bend*past) }; };
// kit.shot: { move: the attack it leaves his hand in, at out seconds. back: the move that gets him out of reach first; from its chain on he throws. from: where his fist is then: to his right, up, ahead.
//   still: this long before it leaves he stops turning. reach: how far in front of that its point starts. near: how far behind its start it can already strike somebody. frail: a hit before it has left stops him. flight }
// flight: { speed: metres a second. size: how far beside its line it still hits, besides the player's own width. high: how high it aims at the player. lead, odds: how far ahead of someone running he aims, and how often he does.
//   over: further above somebody's feet than this it flies past them. stays: seconds until it is gone after it ended. drop: how much it sinks for every metre at least. bend: how quickly it dips once it is past the player.
//   edge: how far behind the edge of the floor it stops. through: the share of its damage that still reaches whoever blocks it; a parry lets nothing through }
// A thrown thing is gone: nobody can pick it up, and he always has another. A mob with two kinds of them has a shot of his own that says which one it is, see archer.js.
export const Throws=Base => class extends Base {
  get shot() { return this.kit.shot; }
  blow(f, move) { return super.blow(f,f.giant&&move==='throw'?this.shot.move:move); }
  shakes(f) { const S=this.shot; return !!S.frail&&f.move===S.move&&f.t<S.out-1e-6||super.shakes(f); }
  begins(f, foe, k) { super.begins(f,foe,k); if (k===this.shot.move) this.aim(f,this.shot.flight); }
  aim(f, F) { f.spLead=this.random(f)<F.odds?F.lead:0; }
  // Until it leaves his hand he turns to where he means to throw it.
  during(f, m, quick) {
    const { move, back, out, flight:F, from, reach, still=0 }=this.shot; if (f.move===back&&f.t>=m.chain) return this.begins(f,this.s.f[0],move);
    if (f.move!==move) return super.during(f,m,quick); if (f.t>out+STEP) return; const foe=this.s.f[0], late=f.spLead*(Math.max(0,out-f.t)+this.span()/F.speed), x=foe.x+foe.vx*late, z=foe.z+foe.vz*late, sn=Math.sin(f.face), cs=Math.cos(f.face), d=Math.hypot(x-f.x,z-f.z);
    if (f.t<=out-still+1e-6) this.turn(f,Math.atan2(x-f.x,z-f.z)+Math.asin(Math.min(.5,from[0]/Math.max(1,d))),this.spec.aim*quick*STEP); // from[0]: his fist is to the right of his middle
    if (!this.passes(f,out,quick)) return;
    const px=f.x+from[2]*sn-from[0]*cs, pz=f.z+from[2]*cs+from[0]*sn, far=Math.max(2.5,(foe.x-px)*sn+(foe.z-pz)*cs)-reach, up=this.floor(f.x,f.z), y=up+from[1], under=this.floor(foe.x,foe.z)-up; // the point is already an arm's and a spear's length in front of him
    Object.assign(f,{ spT:0, spX:px+sn*reach, spY:y, spZ:pz+cs*reach, spA:f.face, spFall:Math.max(F.drop,(from[1]-F.high)/Math.max(1.5,far))-under/Math.max(1.5,far), spFar:Math.max(1.5,far), spEnd:-1, spHow:HOW.flies, flyX:px, flyZ:pz }); this.emit('spear',1); }
  lands(f) { return f.giant&&f.state==='attack'&&[this.shot.move,this.shot.back].includes(f.move)?false:super.lands(f); } // his hand doesn't hurt, what he throws does
  // A level with hills brings its own floor and its own things in the way (canyon.js), and several players whom it can strike.
  floor() { return 0; }
  stops(from, to) { return this.open(to.x,to.z)<=-this.shot.flight.edge; }
  fly(i) { if (i!==1) return super.fly(i); const q=this.glide(); if (q&&!this.pierces(q)) this.comes(q); }
  // One step of its flight: where its point is now and was before, or nothing while none is flying.
  glide() {
    const f=this.s.f[1], F=this.shot.flight; if (f.spT<0) return null; f.spT+=STEP; if (f.spEnd>=0) { if (f.spT-f.spEnd>F.stays) f.spT=-1; return null; }
    const now=pointAt(f,f.spT,F); return { now, was:f.spT<=STEP+1e-6?-this.shot.near:now.along-F.speed*STEP }; }
  // Where it is now, or where it ended.
  get point() { const f=this.s.f[1]; return pointAt(f,f.spEnd>=0?f.spEnd:f.spT,this.shot.flight); }
  ended(how) { const f=this.s.f[1]; f.spEnd=f.spT; f.spHow=how; }
  // Does it strike the player in this step?
  pierces({ now, was }) {
    const F=this.shot.flight, [foe,f]=this.s.f, sn=Math.sin(f.spA), cs=Math.cos(f.spA), dx=foe.x-f.spX, dz=foe.z-f.spZ, along=dx*sn+dz*cs, side=dx*cs-dz*sn, feet=this.floor(foe.x,foe.z);
    if (this.s.phase!=='fight'||foe.state==='dead'||this.immune(foe)||Math.hypot(along-Math.max(was,Math.min(now.along,along)),side)>F.size+RULES.radius) return false;
    if (feet+height(foe)>=now.y+F.size||now.y>feet+F.over||this.slips(foe)) return false;
    this.ended(this.resolve(1,'throw')==='parry'?HOW.parried:HOW.struck); return true; }
  // Does it come down, or strike something?
  comes({ now, was }) { if (now.y<=this.floor(now.x,now.z)) this.ended(HOW.ground); else if (this.stops(pointAt(this.s.f[1],Math.max(0,was)/this.shot.flight.speed,this.shot.flight),now)) this.ended(HOW.edge); else return; this.emit('stuck',1); }
  // What he throws strikes by the rules for thrown weapons, but it is told as his own move, also in the levels (island.js), and not as a player's throw.
  named(data) { return this.flung&&data?.move==='throw'?{ ...data, move:this.shot.move }:data; }
  emit(kind, by, data) { super.emit(kind,by,this.named(data)); }
  // One that flashes red goes through every guard.
  guarding(f) { return !(this.flung&&this.kit.unparryable.includes(this.shot.move))&&super.guarding(f); }
  resolve(i, move) {
    let how; this.flung=i===1&&move==='throw'; try { how=super.resolve(i,move); } finally { this.flung=false; }
    const through=this.shot.flight.through; if (!through||i!==1||move!=='throw'||how!=='block'||this.opts.endless) return how;
    const p=this.s.f[0], damage=Math.round(this.blow(this.s.f[1],move).damage*through); if (!damage) return how; // in God mode it does none
    p.health=Math.max(0,p.health-damage); p.flash=0; this.emit('burn',0,{ move:this.shot.move, damage }); if (p.health<=0) { p.slide=0; this.set(p,'dead',{ block:false }); }
    return how; }
};

// ---------- the teleport ----------
// f.blinkAt: not sooner than this. f.toX, f.toZ: where it takes him.
export const BLINKING={ blinkAt:0, toX:0, toZ:0 }; // for kit.own
// kit.blink: { by: his move. out, moves, back: when he is gone, when he moves, and when he is there again }
// spec.blink: { close: a player nearer than this, from middle to middle, sets it off. wait: seconds until he can do it again. first: not sooner in a fight.
//   from, to: how far from the player he wants to end up. far: how far away he can get in one go. room: how much free floor there has to be round the place. tries: how many places he looks at }
// Is he nowhere at the moment? Nothing can touch him then.
export const vanished=(f, t=f.t) => { const B=kitOf(f)?.blink; return !!B&&f.state==='attack'&&f.move===B.by&&t>=B.out-1e-6&&t<B.back-1e-6; };
export const Blinks=Base => class extends Base {
  // In a level this can be a list of { x, z }, the only places he may go to. Without one he looks for free floor.
  spots=null;
  place(weapons) { super.place(weapons); const f=this.s.f[1]; f.blinkAt=this.spec.blink.first; f.toX=f.x; f.toZ=f.z; }
  immune(f) { return !!f.giant&&vanished(f)||super.immune(f); }
  covered(foe) { return vanished(foe)||super.covered(foe); }
  dodged(f, m) { return !f.giant&&vanished(this.s.f[1])||super.dodged(f,m); }
  lands(f) { return f.giant&&f.state==='attack'&&f.move===this.kit.blink.by?false:super.lands(f); }
  // Is there enough level floor round this place to stand on? A level can bring its own answer (as it does with floor and stops, see canyon.js), for example to keep him on a roof.
  floor() { return 0; }
  fits(x, z) { const y=this.floor(x,z), r=this.spec.blink.room; for (let i=0;i<9;i++) { const a=i*Math.PI/4, k=i<8?r:0, u=x+Math.sin(a)*k, w=z+Math.cos(a)*k; if (this.open(u,w)<=0||Math.abs(this.floor(u,w)-y)>.3) return false; } return true; }
  // Where he goes: the first place he thinks of that is far enough from every player, or else the furthest of them all. Nothing if there is none.
  refuge(f) {
    const B=this.spec.blink, near=(x,z) => Math.min(...this.team.filter(p => p.state!=='dead').map(p => Math.hypot(p.x-x,p.z-z)),99); let best=null, most=Math.max(4,this.span()+1);
    const own=this.spots; if (own?.length) { const far=own.map(p => ({ ...p, d:near(p.x,p.z) })).filter(p => Math.hypot(p.x-f.x,p.z-f.z)>2).sort((a,b) => b.d-a.d), good=far.filter(p => p.d>=B.from), p=good.length?good[Math.min(good.length-1,this.random(f)*good.length|0)]:far[0]; return p&&p.d>this.span()+1?[p.x,p.z]:null; }
    for (let i=0;i<B.tries;i++) { const a=this.random(f)*2*Math.PI, r=B.far*Math.sqrt(this.random(f)), x=f.x+Math.sin(a)*r, z=f.z+Math.cos(a)*r; if (!this.fits(x,z)) continue; const d=near(x,z); if (d>=B.from&&d<=B.to) return [x,z]; if (d>most&&d<=B.to) { most=d; best=[x,z]; } }
    return best; }
  giant(f, foe, idle) {
    const B=this.spec.blink, by=this.kit.blink.by; if (!idle&&f.state==='free'&&this.s.now>=f.blinkAt&&foe.state!=='dead'&&this.span()<B.close) { const to=this.refuge(f); f.blinkAt=this.s.now+(to?B.wait:1); if (to) { [f.toX,f.toZ]=to; f.moves=''; f.last=by; this.begins(f,foe,by); } }
    super.giant(f,foe,idle); }
  during(f, m, quick) {
    const B=this.kit.blink; if (f.move===B.by&&this.passes(f,B.moves,quick)) { f.x=f.toX; f.z=f.toZ; if (f.lx!==undefined) { f.lx=f.x; f.lz=f.z; } f.vx=f.vz=0; f.slide=0; f.face=this.toward(f,this.s.f[0]); } // lx, lz: where he stood last in a level, see keep in island.js
    super.during(f,m,quick); }
};

// ---------- for Scout-like mobs: a grab that ends in a throw over the shoulder ----------
// Someone he has caught is in the state 'held' until they stand again. On him, grabAt: when he may grab next. grips: he has someone. caught: how far away they were. way: the direction in which they are thrown.
// spec.grab: { near: from how far away he goes for it. reach: how far in front of him his hand catches someone, between the two middles. damage: of the throw. first, wait: seconds into a round before the first one, and between two.
//   often: how many of his attacks turn into it once he may. guarded: the same against someone who is blocking, because that is what it's for.
//   tossed(t, caught), turned(t): how far along and beside the way they are, and how far round he has turned. near2, lies, up: until when the throw can't hurt yet, when they lie, and when they stand again. down: where the clip of the dead one goes on }
// armWith in scout.js gives him the two moves, grab and hold.
export const Tosses=Base => class extends Base {
  lineup(weapons) { const F=super.lineup(weapons); Object.assign(F[1],{ grabAt:this.spec.grab.first, grips:false, caught:1, way:0, luckless:0 }); return F; }
  // What his first blow would be, he sometimes turns into the grab.
  strike(f, aim, ang) { const what=super.strike(f,aim,ang); return f.mob&&what==='slash1'&&this.wants(f,this.s.f[0])?'grab':what; }
  wants(f, foe) {
    const g=this.spec.grab; if (this.s.now<f.riposteTill||this.dist()>g.near||!['free','attack'].includes(foe.state)||this.immune(foe)) return false; if (this.s.now<f.grabAt) return false;
    f.luckless=Math.imul(f.luckless+Math.round(this.s.now*120)|1,0x9E3779B1)>>>0; return ((f.luckless^f.luckless>>>15)>>>0)%1000<1000*(this.guarding(foe)?g.guarded:g.often); }
  start(f, move) { super.start(f,move); if (f.mob&&move==='grab') { f.grabAt=this.s.now+this.spec.grab.wait; f.opening=false; } }
  // Nobody stabs him in the back or stops him while he has someone in his hands.
  exposed(foe) { return !(foe.mob&&foe.move==='hold')&&super.exposed(foe); }
  steady(f) { return !!f.mob&&f.state==='attack'&&f.move==='hold'||super.steady(f); }
  resolve(i, move) {
    if (i!==1||move!=='grab'&&move!=='hold') return super.resolve(i,move); const s=this.s, [p,f]=s.f; f.landed=true;
    if (move==='grab') { f.caught=this.dist(); f.way=this.toward(p,f); this.set(p,'held',{ ...HELD, lockUntil:-9, guardLock:-9 }); this.emit('grab',0,{ move }); this.start(f,'hold'); f.homing=false; f.grips=true; return 'grab'; }
    if (p.state!=='held') return ''; const damage=this.blow(f,'hold').damage; if (!this.opts.endless) p.health=Math.max(0,p.health-damage); p.flash=0; p.calmAt=s.now; s.freeze=Math.max(s.freeze,RULES.hitPause);
    this.emit('drop',0,{ move }); this.emit('hit',0,{ move, damage, heavy:true, dist:this.dist(), shaft:false, was:'held', steady:false, posture:0, broke:false }); /* the last event, for God mode (island.js), in which he throws them too, but without any damage */ if (p.health<=0) { f.grips=false; this.set(p,'dead',{ block:false }); p.t=this.spec.grab.down; } return 'hit'; }
  advance(f, foe, i, idle) { super.advance(f,foe,i,idle); if (f.mob&&f.grips) this.carries(f,foe); }
  // Whoever he throws goes where his clip says, and is on their feet again before he can strike.
  carries(f, p) {
    if (p.state!=='held') { f.grips=false; return; } const G=this.spec.grab, on=f.state==='attack'&&f.move==='hold';
    if (!on||f.t>=G.up-1e-6) { f.grips=false; p.block=false; p.face=this.toward(p,f); if (on) this.set(p,'free',{ queued:-9 }); else this.set(p,'hit',{ hitFor:RULES.heavy[0], hitGuard:RULES.heavy[1], from:'hitH', queued:-9 }); return; }
    if (f.struck&&f.t<G.near2) f.struck=0; // in a level one swing hits each player once, and the throw is a blow of its own after the grab
    f.face=f.way+Math.PI*(1-G.turned(f.t)); const { along, aside }=G.tossed(f.t,f.caught), s=Math.sin(f.way), c=Math.cos(f.way); p.x=f.x+s*along+c*aside; p.z=f.z+c*along-s*aside; p.vx=p.vz=0;
    p.face=f.way+Math.PI*Math.min(1,Math.max(0,(f.t-G.lies-.15)/.40)); this.keep(p,0); }
  separate() { if (!this.s.f[1].grips) return super.separate(); for (const f of this.s.f) this.keep(f,0); }
};
