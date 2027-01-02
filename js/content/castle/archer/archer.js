// The Archer: an opponent for practice and for the samurai level, a player's size, in samurai armor. Asked for by Clarence: arrows without
// end, by turns the usual aimed shot, the bow itself when a player comes close, and now and then a charged arrow that does extra damage.
// He shoots the way the Troll throws his spear, see withThrows in mob-abilities.js. He never blocks or parries, and a clean hit while he
// draws
// the bow stops the shot.
import { WEAPON_STATS } from '../../../rules/sim.js';
import { bossSpec, registerKit } from '../../../engines/boss.js';
import { WOOD_SOUNDS } from '../../../engines/small-enemies/small-enemy.js';
import { MobSim, withShots, THROW_FIELDS } from '../../../engines/mob-abilities.js';
import {
  ARCHER_MOVES,
  ARCHER_CLIPS,
  THROW_TIMES,
  HEAVY,
  STRIDE_LENGTH,
  BODY_SIZES,
  bossPose,
  bossBones,
  weaponLines,
} from './archer-moves.js';
import { registerEnemy } from '../../../definitions/registry.js';

// He is a Basic Ranged mob (ENEMY_TYPES in numbers.js), and one parry breaks his posture, also that of an arrow.
export const ARCHER = {
  ...bossSpec('archer'),
  name: 'Archer',
  radius: 0.4,
  kneel: 2.4,
  critical: 1.9,
  struck: ARCHER_CLIPS.struck.total,
  ignite: ARCHER_CLIPS.ignite.total,
  turn: 5.2,
  aim: 5.6,
  walk: STRIDE_LENGTH.speed,
  accel: 16,
  hot: 0,
  haste: 1,
  step: 1.6,
  nag: 0.08,
  keep: [11, 5.5],
  follow: 30,
  quiet: true,
  flinch: 0.4,
  front: 0.42,
  waits: { nextLeapAt: 2.2, nextSpinAt: 8 },
  firsts: { nextLeapAt: 1, nextSpinAt: 4 },
}; // nextLeapAt: seconds between two shots at least, and before the first one in a round. nextSpinAt: the same for the charged arrow

// The flight of his two arrows, see withThrows in mob-abilities.js. stays: seconds until the next step of the rules forgets it. still: this
// long before it leaves he no longer turns, so that a late dodge gets out of the way.
const FLIGHT = { size: 0.1, high: 1.12, drop: 0.02, edge: 0.05, over: 2.2, stays: 0.45 };
export const ARROW_FLIGHTS = [
  { ...FLIGHT, speed: 22, lead: 0.85, odds: 0.5, bend: 0.01 },
  { ...FLIGHT, speed: 30, lead: 0.9, odds: 0.75, bend: 0.006 },
];
const STRINGS = [
  { id: 'swing', moves: ['bowswipe'], near: 0, far: 2.6, w: 2.5 },
  { id: 'swings', moves: ['bowswipe', 'bowreturn'], near: 0, far: 2.6, w: 3.5 },
  { id: 'spring', moves: ['hopback'], near: 0, far: 3.6, w: 2.5, wait: 'nextLeapAt' },
  { id: 'throw', moves: ['arrow'], near: 2.8, far: 30, w: 5, wait: 'nextLeapAt' },
  { id: 'twice', moves: ['arrow', 'arrow'], near: 4, far: 14, w: 2.5, wait: 'nextLeapAt' },
  {
    id: 'charged',
    moves: ['longdraw'],
    near: 4,
    far: 30,
    w: 4,
    wait: 'nextSpinAt',
    holds: { nextLeapAt: 2.2 - ARCHER_MOVES.longdraw.total },
  },
];
// An arrow starts at his left fist, just before the point.
const shot = (move, out, flight, still) => {
  const at = bossBones(bossPose(ARCHER_MOVES[move], out)).bow.at;
  return { move, back: 'hopback', out, flight, still, from: [at[0], at[1] + 0.03, at[2] + 0.12], reach: 0, near: at[2], frail: true };
};
export const ARCHER_SHOTS = [shot('arrow', THROW_TIMES.out, ARROW_FLIGHTS[0], 0.04), shot('longdraw', HEAVY.out, ARROW_FLIGHTS[1], 0.16)];
export const ARCHER_KIT = registerKit({
  id: 'archer',
  spec: ARCHER,
  M: ARCHER_MOVES,
  clips: ARCHER_CLIPS,
  pose: bossPose,
  sticks: weaponLines,
  thick: BODY_SIZES.thick,
  arms: 'yumi',
  strings: STRINGS,
  spin: '',
  wakes: { nextLeapAt: 0.6, nextSpinAt: 4 },
  own: { ...THROW_FIELDS, spearIsCharged: 0 },
  bare: ['free', 'attack', 'recoil'],
  attacks: { combo: 'bowswipe bowreturn', shot: 'arrow', charged: 'longdraw', step: 'hopback' },
  lobs: ['charged', 'throw'],
  shoots: { arrow: 'bowshot', longdraw: 'bowheavy' }, // what is heard when each arrow leaves the string, see main.js
  shots: ARCHER_SHOTS,
  sounds: { arrow: [['bowdraw', 0.3]], longdraw: [['bowstrain', 0.42]] },
});
WEAPON_STATS.yumi.sounds = WOOD_SOUNDS; // the bow is made of wood
export class ArcherSim extends withShots(MobSim) {
  get kit() {
    return ARCHER_KIT;
  }
}
registerEnemy('archer', { name: 'Archer', Sim: ArcherSim, kit: ARCHER_KIT, throws: true, taste: { far: true }, wide: 0.4, tall: 1 });
