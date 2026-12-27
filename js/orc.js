// Big Chop, the orc with the great one-sided axe. He fights by Big Toast's rules (boss.js) with his own moves. His stomp cracks the ground:
// it hurts everyone near him who stands on it, so it can be jumped.
import { STEP, RULES, height } from './sim.js';
import { BossSim, BOSS, enlist } from './boss.js';
import { BOSS_MOVES as M, BOSS_CLIPS, BOSS_UNPARRYABLE, STRIDE, BODY, SCALE, bossPose, bossAxe, bossSticks } from './orc-moves.js';

export const ORC={ ...BOSS, name:'Big Chop', map:6,
  struck:BOSS_CLIPS.struck.total, ignite:BOSS_CLIPS.ignite.total, walk:STRIDE.speed, leapWait:7,
  health:4.5*RULES.health, pair:{ ...BOSS.pair, size:[[450,200],[900,300],[1500,400],[2100,500]] }, // more health than Big Toast, asked for by Clarence
  pause:[[.55,1.05],[.20,.45]], nag:.15, // shorter rests than Big Toast's: Clarence asked for him to be harder
  shaft:.12, blade:.22 }; // how close to a player the haft and the edge of the axe have to come, besides the player's own radius

// What he can do. See STRINGS in boss.js.
const STRINGS=[
  { id:'chops', moves:['chop','chop2'], near:0, far:5.6, w:3, hot:1.5 }, { id:'combo', moves:['chop','chop2','cleave'], near:0, far:5.4, w:3, hot:3 }, { id:'sweep', moves:['chop','chop2','hook'], near:0, far:5.4, w:2, hot:3 },
  { id:'flurry', moves:['short','chop','chop2','cleave'], near:0, far:3.8, w:1.5, hot:4 }, { id:'storm', moves:['chop','chop2','whirl'], near:0, far:5.2, w:0, hot:3, wait:'spinAt' },
  { id:'cleave', moves:['cleave'], near:0, far:5.4, w:1, hot:.5 }, { id:'hook', moves:['hook'], near:0, far:5.0, w:1.5, hot:1 }, { id:'short', moves:['short','chop'], near:0, far:3.8, w:3, hot:2 },
  { id:'charge', moves:['charge'], near:3.0, far:7.0, w:3, hot:3 }, { id:'rush', moves:['rush'], near:4.5, far:10, w:3, hot:4 },
  { id:'whirl', moves:['whirl'], near:0, far:6.0, w:1.5, hot:2.5, wait:'spinAt' }, { id:'stomp', moves:['stomp'], near:0, far:9, w:3, hot:4, wait:'leapAt' } ];

export const AXE=enlist({ id:'orc', spec:ORC, M, clips:BOSS_CLIPS, pose:bossPose, sticks:bossSticks, thick:ORC.blade, arms:'greataxe', strings:STRINGS, spin:'whirl', leap:'stomp', unparryable:BOSS_UNPARRYABLE, patient:true,
  sounds:{ stomp:[['roar',.80],['crack',M.stomp.hits[0].at]], ignite:'roar' } });

// Where the haft and the cutting edge are at every half tick of every hit, worked out once.
const paths={}, path=k => paths[k]??=M[k].hits.map(h => { const rows=[]; for (let t=h.at;t<=h.end+STEP;t+=STEP) rows.push(bossAxe(bossPose(M[k],t))); return rows; });
// Does a piece of the axe come within r of an upright line from y0 to y1 at (x, z)?
const near=([a,b], x, z, y0, y1, r) => { for (let i=0;i<=8;i++) { const u=i/8, [px,py,pz]=a.map((v,j) => v+(b[j]-v)*u), dy=py<y0?y0-py:py>y1?py-y1:0; if (Math.hypot(px-x,dy,pz-z)<=r) return true; } return false; };

export class OrcSim extends BossSim {
  get kit() { return AXE; }
  string(f, foe, id) { super.string(f,foe,id); if (id==='storm') f.spinAt=this.s.now+this.spec.spinWait*.7; } // a string with a whirlwind in it counts as one
  strikes(f, foe, m, n) {
    const h=m.hits[n], x=foe.x-f.x, z=foe.z-f.z; if (h.by==='body') return Math.hypot(x,z)<=h.ring&&height(foe)<.5; // the stomp has no axe in it
    if (super.strikes(f,foe,m,n)) return true;
    const s=Math.sin(f.face), c=Math.cos(f.face), right=z*s-x*c, ahead=x*s+z*c, up=height(foe), rows=path(f.move)[n], [shaft,edge]=rows[Math.min(rows.length-1,Math.round((f.t-h.at)/STEP))], y0=up+ORC.body[0], y1=up+Math.max(ORC.body[1],h.tall||0), r=ORC.body[2];
    return near(shaft,right,ahead,y0,y1,r+ORC.shaft)||near(edge,right,ahead,y0,y1,r+ORC.blade); }
}
