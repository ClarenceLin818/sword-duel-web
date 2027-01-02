// Bullhorn, a bull twice a fighter's size who fights with a tree log. An opponent for practice, asked for by Clarence: a combo of three blows, and a heavy slam that can neither be blocked nor parried.
// He fights by the bosses' rules (boss.js), but in rounds like a duelist, on any map and without a second phase.
import { STEP, ARMS, height } from '../../../rules/sim.js';
import { BOSS, built, enlist } from '../../../engines/boss.js';
import { MobSim } from '../../../engines/mob-abilities.js';
import { WOOD_SOUNDS } from '../../../engines/small-enemies/small-enemy.js';
import { BULLHORN_MOVES as M, BULLHORN_CLIPS, STRIDE, BODY, SCALE, bossPose, bossSticks } from './bullhorn-moves.js';
import { joins } from '../../../definitions/registry.js';

// A Tank (TYPES in numbers.js), with twice an orc's damage.
export const BULLHORN={ ...built('bullhorn'), name:'Bullhorn',
  radius:.80, critical:2.2, struck:BULLHORN_CLIPS.struck.total, ignite:BULLHORN_CLIPS.ignite.total,
  turn:3.4, aim:3.8, walk:STRIDE.speed, accel:10, hot:0, haste:1, // hot 0: he never gets a second phase
  step:3.2, nag:.12,
  keep:[3.1,1.5], follow:4.6, // he walks up to within the first distance and steps back under the second; a string goes on while the player is within follow
  waits:{ leapAt:5 }, firsts:{ ...BOSS.firsts, leapAt:2 }, // seconds between two slams, and none sooner than this in a round
  lies:2.15, long:4.2,        // until when the log lies on the ground after the slam, and how far in front of him it ends
  front:.72 };                // half the width of the strip in front of him that the log covers

const STRINGS=[ { id:'reap', moves:['reap'], near:0, far:3.7, w:1 }, { id:'reaps', moves:['reap','reap2'], near:0, far:3.7, w:2 }, { id:'combo', moves:['reap','reap2','ram'], near:0, far:3.7, w:4 }, { id:'timber', moves:['timber'], near:0, far:4.4, w:4, wait:'leapAt', guarded:2.5 } ];
export const LOG=enlist({ id:'bullhorn', spec:BULLHORN, M, clips:BULLHORN_CLIPS, pose:bossPose, sticks:bossSticks, thick:BODY.thick*SCALE, arms:'treelog', variant:'treelog', strings:STRINGS, spin:'', wakes:{ leapAt:BULLHORN.firsts.leapAt }, attacks:{ combo:'reap reap2', heavy:'ram', area:'timber' }, body:'ram' });
ARMS.treelog.sounds=WOOD_SOUNDS; // wood

export class BullhornSim extends MobSim {
  get kit() { return LOG; }
  strikes(f, foe, m, n) {
    if (super.strikes(f,foe,m,n)) return true; const s=m.hits[n].splash; if (!s||height(foe)>=.5) return false;
    return Math.hypot(foe.x-f.x-Math.sin(f.face)*s.ahead,foe.z-f.z-Math.cos(f.face)*s.ahead)<=s.r; }
  // While the log lies on the ground, whoever is under it is pushed out to the side.
  during(f, m) {
    const p=this.s.f[0]; if (!m.hits[0].splash||f.t<m.hits[0].end||f.t>BULLHORN.lies||p.state==='dead'||this.immune(p)) return;
    const [ahead,right]=this.aside(p,f.x,f.z,f.face), over=BULLHORN.front-Math.abs(right); if (ahead<=0||ahead>BULLHORN.long||over<=0) return;
    this.push(p,f.face+(right<0?1:-1)*Math.PI/2,Math.min(over,4*STEP)); }
  // No guard holds against the slam.
  guarding(f) { return !this.crushing&&super.guarding(f); }
  resolve(i, move) { this.crushing=i===1&&move==='timber'; try { return super.resolve(i,move); } finally { this.crushing=false; } }
}
joins('bullhorn',{ name:'Bullhorn', Sim:BullhornSim, kit:LOG, wide:.80, tall:2 });
