// Bullhorn, a bull twice a fighter's size who fights with a tree log. An opponent for practice, asked for by Clarence: a combo of three blows, and a heavy slam that can neither be blocked nor parried.
// He fights by the bosses' rules (boss.js), but in rounds like a duelist, on any map and without a second phase.
import { RULES, STEP, FLOORS, ATTACKS, ARMS, Sim, height } from './sim.js';
import { BossSim, BOSS, enlist } from './boss.js';
import { SCOUT, leapt } from './scout.js';
import { BULLHORN_MOVES as M, BULLHORN_CLIPS, BULLHORN_UNPARRYABLE, STRIDE, BODY, SCALE, bossPose, bossSticks } from './bullhorn-moves.js';

// Twice an orc's health and damage, and an orc has the Scout's: six basic hits beat him. The posture is ours, twice as much too: two parries break it.
export const LIFE=[SCOUT.health*2,SCOUT.posture*2], HURTS={ reap:SCOUT.damage[0]*2, reap2:SCOUT.damage[1]*2, ram:SCOUT.damage[2]*2, timber:Math.round(SCOUT.damage[2]*3) };
for (const k in HURTS) for (const h of [M[k],...M[k].hits]) h.damage=HURTS[k];
export const BULLHORN={ ...BOSS, name:'Bullhorn', health:LIFE[0], posture:LIFE[1], pair:{ ...BOSS.pair, size:[LIFE] }, parried:SCOUT.parried, basic:SCOUT.basic, dent:SCOUT.dent, // basic, dent: as in scout.js
  radius:.80, critical:2.2, struck:BULLHORN_CLIPS.struck.total, ignite:BULLHORN_CLIPS.ignite.total,
  turn:3.4, aim:3.8, walk:STRIDE.speed, accel:10, hot:0, haste:1, // hot 0: he never gets a second phase
  step:3.2, pause:[[.15,.50],[.15,.50]], nag:.12, first:.3,
  keep:[3.1,1.5], follow:4.6, // he walks up to within the first distance and steps back under the second; a string goes on while the player is within follow
  slamWait:5, firstSlam:2, guarded:2.5, // seconds between two slams, none sooner than this in a round, and how much likelier it is against someone who is blocking
  lies:2.15, long:4.2,        // until when the log lies on the ground after the slam, and how far in front of him it ends
  front:.72 };                // half the width of the strip in front of him that the log covers

const STRINGS=[ { id:'reap', moves:['reap'], near:0, far:3.7, w:1 }, { id:'reaps', moves:['reap','reap2'], near:0, far:3.7, w:2 }, { id:'combo', moves:['reap','reap2','ram'], near:0, far:3.7, w:4 }, { id:'timber', moves:['timber'], near:0, far:4.4, w:4, wait:'leapAt' } ];
export const LOG=enlist({ id:'bullhorn', spec:BULLHORN, M, clips:BULLHORN_CLIPS, pose:bossPose, sticks:bossSticks, thick:BODY.thick*SCALE, arms:'treelog', strings:STRINGS, spin:'', leap:'timber', unparryable:BULLHORN_UNPARRYABLE });
ARMS.treelog.sounds=SCOUT.sounds; // wood

export class BullhornSim extends BossSim {
  get kit() { return LOG; }
  get goal() { return RULES.wins; }
  get fixed() { return false; } // the player chooses the map
  constructor(opts={}) { super({ ...opts, players:1, pair:false }); }
  begin(weapons, map=0) { this.helped=false; Sim.prototype.begin.call(this,[weapons[0],0],map); this.place(weapons); }
  place(weapons) { super.place(weapons); const [you,f]=this.s.f, at=FLOORS[this.s.map].spawn; you.x=-at; f.x=at; f.leapAt=this.spec.firstSlam; }
  // Every basic hit takes the same from him, whatever the weapon, as from the Scout.
  blow(f, move) { const m=super.blow(f,move); return !f.giant&&move==='jumpAttack'?leapt(m,this.spec.basic):!f.giant&&ATTACKS.indexOf(move)>=0&&ATTACKS.indexOf(move)<3?{ ...m, damage:this.spec.basic, posture:Math.min(m.posture,this.spec.dent), near:0 }:m; }
  // Unlike the bosses he can be struck from behind.
  exposed(foe) { return foe.giant?['free','attack'].includes(foe.state):super.exposed(foe); }
  seize(foe) { super.seize(foe); if (foe.giant) foe.moves=''; }
  decide(f, foe) {
    const d=this.span(), a=this.toward(f,foe)-f.face; if (Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))>.5) return; // keeps turning
    const can=STRINGS.filter(o => d<=o.far&&(!o.wait||this.s.now>=f[o.wait])), w=o => o.w*(o.id===f.last?.5:1)*(o.id==='timber'&&this.guarding(foe)?this.spec.guarded:1), sum=can.reduce((n,o) => n+w(o),0); if (!sum) return;
    let r=this.random(f)*sum; this.string(f,foe,(can.find(o => (r-=w(o))<0)||can[0]).id); if (f.last==='timber') f.leapAt=this.s.now+this.spec.slamWait; }
  strikes(f, foe, m, n) {
    if (super.strikes(f,foe,m,n)) return true; const s=m.hits[n].splash; if (!s||height(foe)>=.5) return false;
    return Math.hypot(foe.x-f.x-Math.sin(f.face)*s.ahead,foe.z-f.z-Math.cos(f.face)*s.ahead)<=s.r; }
  // While the log lies on the ground, whoever is under it is pushed out to the side.
  during(f, m) {
    const p=this.s.f[0]; if (!m.hits[0].splash||f.t<m.hits[0].end||f.t>BULLHORN.lies||p.state==='dead'||this.immune(p)) return;
    const x=p.x-f.x, z=p.z-f.z, s=Math.sin(f.face), c=Math.cos(f.face), right=z*s-x*c, ahead=x*s+z*c, over=BULLHORN.front-Math.abs(right); if (ahead<=0||ahead>BULLHORN.long||over<=0) return;
    this.push(p,f.face+(right<0?1:-1)*Math.PI/2,Math.min(over,4*STEP)); }
  // No guard holds against the slam.
  guarding(f) { return !this.crushing&&super.guarding(f); }
  resolve(i, move) { this.crushing=i===1&&move==='timber'; try { return super.resolve(i,move); } finally { this.crushing=false; } }
}
