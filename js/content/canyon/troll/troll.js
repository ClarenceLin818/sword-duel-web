// The Troll: an opponent for practice, a quarter taller than a fighter, with spears. He has a combo of three blows and throws his spears,
// now and then a charged one that flashes yellow, and he never blocks or parries.
// He fights by the bosses' rules (boss.js), but in rounds like a duelist, on any map and without a second phase. A thrown spear is gone:
// nobody can pick it up, and he always has another.
import { bossSpec, registerKit } from '../../../engines/boss.js';
import { MobSim, withShots, withSpacing, THROW_FIELDS } from '../../../engines/mob-abilities.js';
import {
  TROLL_MOVES,
  TROLL_CLIPS,
  THROW_TIMES,
  CHARGED_THROW_TIMES,
  STRIDE_LENGTH,
  BODY_SIZES,
  BODY_SCALE,
  HIT_PLACES,
  bossPose,
  bossBones,
  weaponLines,
} from './troll-moves.js';
import { registerEnemy } from '../../../definitions/registry.js';

// A Basic Ranged mob (ENEMY_TYPES in numbers.js), with one and a half times the Scout's damage. Like the Scout he loses the same to every
// basic
// hit, whatever the weapon, and one parry breaks his posture.
// the furthest he steps back from someone too close, and how much further than drawn he steps to someone far, so that the point meets them
export const TROLL = {
  ...bossSpec('troll'),
  name: 'Troll',
  radius: 0.52,
  kneel: 2.4,
  critical: 1.9,
  struck: TROLL_CLIPS.struck.total,
  ignite: TROLL_CLIPS.ignite.total,
  turn: 5.2,
  aim: 5.6,
  walk: STRIDE_LENGTH.speed,
  accel: 16,
  hot: 0,
  haste: 1, // hot 0: he never gets a second phase
  step: 2.4,
  nag: 0.08,
  keep: [2.9, 1.7],
  // he walks up to within the first distance and steps back under the second; a string goes on while the player is within follow
  follow: 3.8,
  quiet: true, // he walks like a fighter, without shaking the ground
  flinch: 0.32, // a hit makes him give way this long, unless he is in the middle of an attack
  front: 0.5,
  backs: 1.3,
  stretch: 0.4,
};

// The flight of a spear, see withThrows in mob-abilities.js. stays: seconds it stands in the ground before it crumbles.
// CHARGED_SPEAR_FLIGHT: that of the
// charged one. still: so long before it leaves he no longer turns, so that a late dodge gets out of the way.
export const SPEAR_FLIGHT = {
  speed: 17,
  size: 0.14,
  high: 1.1,
  lead: 0.85,
  odds: 0.5,
  stays: 1.1,
  drop: 0.06,
  bend: 0.035,
  edge: 0.1,
  over: 2.2,
};
export const CHARGED_SPEAR_FLIGHT = { ...SPEAR_FLIGHT, speed: 25, lead: 0.9, odds: 0.75, drop: 0.04, bend: 0.018 };
// of the one in the air, or the last one
export const spearFlightOf = fighter => (fighter.spearIsCharged ? CHARGED_SPEAR_FLIGHT : SPEAR_FLIGHT);
const STRINGS = [
  { id: 'stab', moves: ['stab'], near: 0, far: 3.7, w: 1.5 },
  { id: 'stabs', moves: ['stab', 'sweep'], near: 0, far: 3.7, w: 2 },
  { id: 'combo', moves: ['stab', 'sweep', 'plunge'], near: 0, far: 3.7, w: 4.5 },
  { id: 'throw', moves: ['javelin'], near: 3.3, far: 30, w: 6, wait: 'nextLeapAt' },
  { id: 'charged', moves: ['heave'], near: 4, far: 30, w: 5, wait: 'nextSpinAt', holds: { nextLeapAt: 2.6 - TROLL_MOVES.heave.total } },
  { id: 'spring', moves: ['skip'], near: 0, far: 3.3, w: 1.6, wait: 'nextLeapAt' },
];
// His two throws. from: where the spear's fist place is when he lets go of it, in real metres.
const REACH = BODY_SIZES.tip * BODY_SCALE,
  shot = (move, out, flight, still) => ({
    move,
    back: 'skip',
    out,
    flight,
    still,
    from: bossBones(bossPose(TROLL_MOVES[move], out)).spear.at.map(value => value * BODY_SCALE),
    reach: REACH,
    near: REACH,
  });
export const TROLL_KIT = registerKit({
  id: 'troll',
  spec: TROLL,
  M: TROLL_MOVES,
  clips: TROLL_CLIPS,
  pose: bossPose,
  sticks: weaponLines,
  thick: BODY_SIZES.thick * BODY_SCALE,
  arms: 'trollspear',
  variant: 'trollspear',
  blows: HIT_PLACES,
  strings: STRINGS,
  spin: '',
  wakes: { nextLeapAt: 0.6, nextSpinAt: 4 },
  own: { ...THROW_FIELDS, spearIsCharged: 0 },
  bare: ['free', 'attack', 'recoil'],
  attacks: { combo: 'stab sweep', jump: 'plunge', shot: 'javelin', charged: 'heave', step: 'skip' },
  lobs: ['charged', 'throw'],
  shots: [shot('javelin', THROW_TIMES.out, SPEAR_FLIGHT, 0), shot('heave', CHARGED_THROW_TIMES.out, CHARGED_SPEAR_FLIGHT, 0.14)],
});
// Does he hold a spear now?
export const holdsSpear = (fighter, time = fighter.stateTime) => {
  const thrown = fighter.state === 'attack' && { javelin: THROW_TIMES, heave: CHARGED_THROW_TIMES }[fighter.move];
  return !thrown || time < thrown.out - 1e-6 || time >= thrown.next;
};

export class TrollSim extends withSpacing(withShots(MobSim)) {
  get kit() {
    return TROLL_KIT;
  }
}
registerEnemy('troll', { name: 'Troll', Sim: TrollSim, kit: TROLL_KIT, throws: true, wide: 0.52, tall: 1.25 });
