// The Sumo, an opponent for practice and for the samurai level, asked for by Clarence: a wrestler half as tall again as a fighter, with no weapon. He strikes with his palms, and again and again he tries to catch
// the player: a bear hug that crushes three times and drops them. Then he stamps back, goes down with one hand on the ground, and charges. Neither the hug nor the charge can be blocked or parried.
// He fights by the bosses' rules (boss.js), but in rounds like a duelist, on any map and without a second phase.
import { RULES, STEP, FLOORS, ATTACKS, ARMS, IMPACT, Sim } from './sim.js';
import { BossSim, BOSS, enlist } from './boss.js';
import { SCOUT, leapt } from './scout.js';
import { SUMO_MOVES as M, SUMO_CLIPS, SUMO_UNPARRYABLE, STRIDE, HOLD, BODY, SCALE, bossPose, bossSticks, carried, squashed } from './sumo-moves.js';

// All ours: four times the Scout's health, so twelve basic hits beat him, and three times his posture, so three parries break it.
export const LIFE=[SCOUT.health*4,SCOUT.posture*3];
export const SUMO={ ...BOSS, name:'Sumo', health:LIFE[0], posture:LIFE[1], pair:{ ...BOSS.pair, size:[LIFE] }, parried:SCOUT.parried, basic:SCOUT.basic, dent:13, // basic, dent: as in scout.js
  radius:.66, kneel:2.4, critical:1.9, struck:SUMO_CLIPS.struck.total, ignite:SUMO_CLIPS.ignite.total,
  turn:3.6, aim:4.4, walk:STRIDE.speed, accel:12, hot:0, haste:1, // hot 0: he never gets a second phase
  step:2.4, pause:[[.20,.60],[.20,.60]], nag:.10, first:.5,
  keep:[2.0,1.15], follow:3.4, // he walks up to within the first distance and steps back under the second; a string goes on while the player is within follow
  reach:1.95, wide:.75,        // the hug: how far in front of him it catches someone, between the two middles, and how far to either side
  hugWait:2.8, firstHug:1.2, guarded:2, // seconds between two hugs, none sooner than this in a round, and how much likelier it is against someone who is blocking
  front:.62 };

// The charge. speed, gain, brake: metres a second, and how quickly he gets there and stops again. steer: radians a second while he is further than blind from the player; nearer than that he goes straight on.
// side, ahead: how far to either side and in front of his middle somebody is run over. past: how far beyond the player he digs his heels in, and most: the furthest he runs. throws, slows: how fast whoever is hit flies back, in metres a second, and how quickly that ends. after: how fast he still is himself then.
// wait, first: as for the hug, for a charge that doesn't follow one, and near, far: from how far away. room: how close to the edge of the floor he runs.
export const CHARGE={ speed:9.5, gain:34, brake:20, steer:.9, blind:2.4, side:.92, ahead:1.15, past:.9, most:13, throws:9, slows:19, after:4.5, wait:9, first:3, near:3.4, far:8, room:.35 };
// Whoever he drops lies on the ground for this long before they can do anything. There is time to get out of the way of the charge.
export const FLOORED=1.15;

const STRINGS=[ { id:'palm', moves:['palm'], near:0, far:2.6, w:1 }, { id:'palms', moves:['palm','palm2'], near:0, far:2.6, w:1.5 }, { id:'combo', moves:['palm','palm2','palm3'], near:0, far:2.6, w:4 },
  { id:'hug', moves:['grab'], near:0, far:3.0, w:9, wait:'leapAt' }, { id:'charge', moves:['tackle'], near:CHARGE.near, far:CHARGE.far, w:2.5, wait:'rushAt' } ];
export const PALMS=enlist({ id:'sumo', spec:SUMO, M, clips:SUMO_CLIPS, pose:bossPose, sticks:bossSticks, thick:BODY.thick*SCALE, arms:'palms', strings:STRINGS, spin:'', leap:'hug', unparryable:SUMO_UNPARRYABLE, steady:['hold','skid'],
  numbers:['gait','ran','past','rushAt','toss'], grip:{ carried, looks:squashed, hurts:HOLD.squeezes[0] }, // grip: what is drawn of someone in his arms, see view.js
  sounds:{ hold:HOLD.squeezes.map((t,i) => ['crush'+(i===2?2:1),t-.10]), tackle:[['stomp',.66],['sumocall',M.tackle.run-.10]] } });
ARMS.palms.sounds={ hit:'palm', block:'palmblock' };

export const charging=f => f.state==='attack'&&f.move==='tackle'&&f.t>=M.tackle.run;
// How red his arms are besides the flash: until he stops.
export const reddens=(f, t) => charging(f)?1:0;
// What else begins in a level when he notices somebody.
export const wakes=(m, now) => Object.assign(m,{ leapAt:now+SUMO.firstHug, rushAt:now+CHARGE.first*.5, gait:0, ran:0, past:-1, toss:0, from:1 });

// Someone in his arms is in the state 'held'. f.from: how far away they were when he caught them. f.gait: how fast he runs, f.ran: how far he has run, f.past: how far since he passed the player, or -1. f.toss: how fast the player still flies back from the charge.
export class SumoSim extends BossSim {
  get kit() { return PALMS; }
  get goal() { return RULES.wins; }
  get fixed() { return false; } // the player chooses the map
  constructor(opts={}) { super({ ...opts, players:1, pair:false }); }
  begin(weapons, map=0) { this.helped=false; Sim.prototype.begin.call(this,[weapons[0],0],map); this.place(weapons); }
  place(weapons) { super.place(weapons); const [you,f]=this.s.f, at=FLOORS[this.s.map].spawn; you.x=-at; Object.assign(f,{ x:at, leapAt:this.spec.firstHug, rushAt:CHARGE.first, gait:0, ran:0, past:-1, toss:0, from:1 }); }
  // Every basic hit takes the same from him, whatever the weapon, as from the Scout.
  blow(f, move) { const m=super.blow(f,move); return !f.giant&&move==='jumpAttack'?leapt(m,this.spec.basic):!f.giant&&ATTACKS.slice(0,3).includes(move)?{ ...m, damage:this.spec.basic, posture:Math.min(m.posture,this.spec.dent), near:0 }:m; }
  // Unlike the bosses he can be struck from behind, but not with someone in his arms, nor while he runs.
  exposed(foe) { return foe.giant?['free','attack'].includes(foe.state)&&foe.move!=='hold'&&!charging(foe):super.exposed(foe); }
  seize(foe) { super.seize(foe); if (foe.giant) { foe.moves=''; foe.gait=0; } }
  breaks(i) { super.breaks(i); if (i) this.s.f[1].gait=0; }

  // Can he go from here to there? A level answers this itself, see bind in island.js.
  path(from, x, z) { return this.open(x,z)>=CHARGE.room; }
  // Is the way to the player free?
  lane(f, foe) { const n=Math.ceil(this.span()/.5); let q=f; for (let i=1;i<n;i++) { const x=f.x+(foe.x-f.x)*i/n, z=f.z+(foe.z-f.z)*i/n; if (!this.path(q,x,z)) return false; q={ x, z }; } return true; }
  decide(f, foe) {
    const d=this.span(), a=this.toward(f,foe)-f.face; if (Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))>.5) return; // keeps turning
    const can=STRINGS.filter(o => d>=o.near&&d<=o.far&&(!o.wait||this.s.now>=f[o.wait])&&(o.id!=='charge'||this.lane(f,foe))), w=o => o.w*(o.id===f.last?.5:1)*(o.id==='hug'&&this.guarding(foe)?this.spec.guarded:1), sum=can.reduce((n,o) => n+w(o),0); if (!sum) return;
    let r=this.random(f)*sum; this.string(f,foe,(can.find(o => (r-=w(o))<0)||can[0]).id); }
  string(f, foe, id) { super.string(f,foe,id); if (id==='hug') f.leapAt=this.s.now+this.spec.hugWait; }
  begins(f, foe, k) { super.begins(f,foe,k); if (k==='tackle') { f.gait=f.ran=0; f.past=-1; f.rushAt=this.s.now+CHARGE.wait; } }
  strikes(f, foe, m, n) {
    if (f.move==='hold') return foe.state==='held'; if (f.move==='skid') return false; if (f.move!=='grab'&&f.move!=='tackle') return super.strikes(f,foe,m,n);
    const x=foe.x-f.x, z=foe.z-f.z, s=Math.sin(f.face), c=Math.cos(f.face), ahead=x*s+z*c, side=Math.abs(z*s-x*c); return f.move==='grab'?ahead>0&&ahead<=this.spec.reach&&side<=this.spec.wide:ahead>-.2&&ahead<=CHARGE.ahead&&side<=CHARGE.side; }
  resolve(i, move) {
    if (i!==1||!['grab','hold','tackle'].includes(move)) return super.resolve(i,move); const s=this.s, [p,f]=s.f;
    if (move==='grab') { f.from=this.span(); this.set(p,'held',{ block:false, guardUntil:-9, queued:-9, want:'', clip:'', sprint:false, slide:0, air:-1, dive:-1, carry:0, riposteTill:-9, vx:0, vz:0 }); this.emit('grab',0,{ move }); this.begins(f,p,'hold'); f.moves='tackle'; return 'grab'; }
    if (move==='tackle') { const how=super.resolve(i,move); f.gait=Math.min(f.gait,CHARGE.after); if (p.state==='hit') { p.slide=0; p.hitFor=.80; p.hitGuard=.65; f.toss=CHARGE.throws; } return how; }
    const { damage }=this.blow(f,move); // in God mode he still catches, squeezes and drops the player, and it takes nothing from them, see blow in boss.js
    if (!this.opts.endless) p.health=Math.max(0,p.health-damage); p.flash=0; p.calmAt=s.now; this.emit('hit',0,{ move, damage, heavy:true, dist:this.dist(), shaft:false, was:'held', steady:false, posture:0, broke:false, ...(this.god?{ god:true }:{}) }); return 'hit'; }
  during(f, m) {
    const p=this.s.f[0];
    if (f.move==='tackle') { if (f.t>=m.run) this.runs(f,p); return; }
    if (f.move==='skid') { f.gait=Math.max(0,f.gait-CHARGE.brake*STEP); this.trots(f); return; }
    // Whoever he holds goes where his arms go, and falls when he opens them. Someone he has crushed to death falls just the same.
    if (f.move!=='hold'||p.state!=='held') return; if (f.t>=HOLD.release-1e-6) return this.drop(p,.45);
    const [ahead]=carried(f.t,f.from); p.x=f.x+Math.sin(f.face)*ahead; p.z=f.z+Math.cos(f.face)*ahead; p.vx=p.vz=0; if (!p.loose) p.face=this.toward(p,f); this.keep(p,0); }
  // One step of the run. False: there is something in the way.
  trots(f) { const x=f.x+Math.sin(f.face)*f.gait*STEP, z=f.z+Math.cos(f.face)*f.gait*STEP; if (!this.path(f,x,z)) { f.gait=0; return false; } f.x=x; f.z=z; f.ran+=f.gait*STEP; return true; }
  runs(f, foe) {
    const C=CHARGE, to=this.toward(f,foe), d=this.span(), ahead=d*Math.cos(to-f.face), up=this.s.phase==='fight'&&foe.state!=='dead';
    if (up&&f.past<0&&ahead>C.blind) this.turn(f,to,C.steer*STEP); f.gait=Math.min(C.speed,f.gait+C.gain*STEP); if (f.past<0&&(ahead<0||!up||f.hitN>=0)) f.past=f.hitN>=0?C.past:0; else if (f.past>=0) f.past+=f.gait*STEP;
    const free=this.trots(f); if (!free||f.past>=C.past||f.ran>=C.most) { const v=f.gait; this.begins(f,foe,'skid'); f.gait=v; f.moves=''; } }
  drop(p, slide) { p.block=false; if (p.health<=0) this.set(p,'dead'); else { this.set(p,'hit',{ hitFor:FLOORED, hitGuard:FLOORED-.1, from:'floored', queued:-9 }); p.slide=slide; } this.emit('drop',0,{ move:'hold' }); }
  apart() { const [p,f]=this.s.f; if (p.state!=='held'&&!charging(f)) return super.apart(); this.keep(p,0); this.keep(f,this.edge); } // he runs right through people
  giant(f, foe, idle) {
    if (f.toss>0) { f.toss=Math.max(0,f.toss-CHARGE.slows*STEP); if (foe.state==='hit'||foe.state==='dead') { this.push(foe,f.face,f.toss*STEP); this.keep(foe,0); } }
    if (idle&&charging(f)) { f.t+=STEP; f.clipT+=STEP; this.runs(f,foe); return; } // the round is over, but nobody that heavy stops at once
    super.giant(f,foe,idle); if (idle&&f.state==='attack'&&f.move==='skid') this.during(f); if (foe.state==='held'&&!(f.state==='attack'&&f.move==='hold')) this.drop(foe,.2); } // something made him let go
}
