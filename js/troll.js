// The Troll: an opponent for practice, a quarter taller than a fighter, with spears. He has a combo of three blows and throws his spears, and he never blocks or parries.
// He fights by the bosses' rules (boss.js), but in rounds like a duelist, on any map and without a second phase. A thrown spear is gone: nobody can pick it up, and he always has another.
import { BOSS, built, enlist } from './boss.js';
import { MobSim, Throws, FLYING } from './blocks.js';
import { TROLL_MOVES as M, TROLL_CLIPS, THROWN, STRIDE, BODY, SCALE, bossPose, bossBones, bossSticks } from './troll-moves.js';
import { joins } from './registry.js';

// One and a half times the Scout's health, posture and damage (see numbers.js). Like the Scout he loses the same to every basic hit, whatever the weapon: the fifth one beats him, and the second parry breaks his posture.
export const TROLL={ ...built('troll'), name:'Troll',
  radius:.52, kneel:2.4, critical:1.9, struck:TROLL_CLIPS.struck.total, ignite:TROLL_CLIPS.ignite.total,
  turn:5.2, aim:5.6, walk:STRIDE.speed, accel:16, hot:0, haste:1, // hot 0: he never gets a second phase
  step:2.4, nag:.08,
  keep:[2.9,1.7], follow:3.8, // he walks up to within the first distance and steps back under the second; a string goes on while the player is within follow
  quiet:true,                 // he walks like a fighter, without shaking the ground
  flinch:.32,                 // a hit makes him give way this long, unless he is in the middle of an attack
  waits:{ leapAt:2.6 }, firsts:{ ...BOSS.firsts, leapAt:1 }, front:.50 };  // waits: seconds between two throws, firsts: none sooner than this in a round

// The flight of a spear, see Throws in blocks.js. stays: seconds it stands in the ground before it crumbles.
export const FLIGHT={ speed:17, size:.14, high:1.10, lead:.85, odds:.5, stays:1.1, drop:.06, bend:.035, edge:.10, over:2.2 };
const STRINGS=[ { id:'stab', moves:['stab'], near:0, far:3.7, w:1.5 }, { id:'stabs', moves:['stab','sweep'], near:0, far:3.7, w:2 }, { id:'combo', moves:['stab','sweep','plunge'], near:0, far:3.7, w:4.5 }, { id:'throw', moves:['javelin'], near:3.3, far:30, w:6, wait:'leapAt' }, { id:'spring', moves:['skip'], near:0, far:3.3, w:1.6, wait:'leapAt' } ];
// Where the spear's fist place is when he lets go of it, in real metres.
const FROM=(b => b.at.map(v => v*SCALE))(bossBones(bossPose(M.javelin,THROWN.out)).spear), REACH=BODY.tip*SCALE;
export const SPEARS=enlist({ id:'troll', spec:TROLL, M, clips:TROLL_CLIPS, pose:bossPose, sticks:bossSticks, thick:BODY.thick*SCALE, arms:'trollspear', strings:STRINGS, spin:'', wakes:{ leapAt:.6 }, own:FLYING, bare:['free','attack','recoil'], attacks:{ combo:'stab sweep', jump:'plunge', shot:'javelin', step:'skip' },
  shot:{ move:'javelin', back:'skip', out:THROWN.out, flight:FLIGHT, from:FROM, reach:REACH, near:REACH } });
// Does he hold a spear now?
export const armed=(f, t=f.t) => !(f.state==='attack'&&f.move==='javelin'&&t>=THROWN.out-1e-6&&t<THROWN.next);

export class TrollSim extends Throws(MobSim) { get kit() { return SPEARS; } }
joins('troll',{ name:'Troll', Sim:TrollSim, kit:SPEARS, throws:true, wide:.52, tall:1.25 });
