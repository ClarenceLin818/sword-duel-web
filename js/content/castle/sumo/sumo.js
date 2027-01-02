// The Sumo, an opponent for practice and for the samurai level, asked for by Clarence: a wrestler half as tall again as a fighter, with no
// weapon. He strikes with his palms, and again and again he tries to catch
// the player: a bear hug that crushes three times and drops them. Then he stamps back, goes down with one hand on the ground, and charges.
// Neither the hug nor the charge can be blocked or parried.
// He fights by the bosses' rules (boss.js), but in rounds like a duelist, on any map and without a second phase.
import { WEAPON_STATS } from '../../../rules/sim.js';
import { BOSS_DEFAULTS, bossSpec, registerKit } from '../../../engines/boss.js';
import { MobSim, withCharges, CHARGE_FIELDS, isCharging } from '../../../engines/mob-abilities.js';
import {
  SUMO_MOVES,
  SUMO_CLIPS,
  STRIDE_LENGTH,
  SQUEEZE_TIMES,
  BODY_SIZES,
  BODY_SCALE,
  bossPose,
  weaponLines,
  carriedAt,
} from './sumo-moves.js';
import { registerEnemy } from '../../../definitions/registry.js';

// A Tank (ENEMY_TYPES in numbers.js).
export const SUMO = {
  ...bossSpec('sumo'),
  name: 'Sumo',
  radius: 0.66,
  kneel: 2.4,
  critical: 1.9,
  struck: SUMO_CLIPS.struck.total,
  ignite: SUMO_CLIPS.ignite.total,
  turn: 3.6,
  aim: 4.4,
  walk: STRIDE_LENGTH.speed,
  accel: 12,
  hot: 0,
  haste: 1, // hot 0: he never gets a second phase
  step: 2.4,
  nag: 0.1,
  keep: [2.0, 1.15],
  // he walks up to within the first distance and steps back under the second; a string goes on while the player is within follow
  follow: 3.4,
  // the hug, see reach in grabs.js: how far in front of him it catches someone, between the two middles, and how far to either side
  hug: [1.95, 0.75],
  waits: { nextLeapAt: 2.8, nextRushAt: 9 },
  // nextLeapAt: seconds between two hugs, and none sooner than this in a round. nextRushAt: the same for a charge that doesn't follow a hug
  firsts: { ...BOSS_DEFAULTS.firsts, nextLeapAt: 1.2, nextRushAt: 3 },
  front: 0.62,
};

// The charge, see withCharges in mob-abilities.js. near, far: from how far away a charge that doesn't follow a hug can start.
export const CHARGE_RULES = {
  speed: 9.5,
  gain: 34,
  brake: 20,
  steer: 0.9,
  blind: 2.4,
  side: 0.92,
  ahead: 1.15,
  past: 0.9,
  most: 13,
  throws: 9,
  slows: 19,
  after: 4.5,
  stun: [0.8, 0.65],
  near: 3.4,
  far: 8,
  room: 0.35,
};
// Whoever he drops lies on the ground for this long before they can do anything. There is time to get out of the way of the charge.
export const LYING_TIME = 1.15;

const STRINGS = [
  { id: 'palm', moves: ['palm'], near: 0, far: 2.6, w: 1 },
  { id: 'palms', moves: ['palm', 'palm2'], near: 0, far: 2.6, w: 1.5 },
  { id: 'combo', moves: ['palm', 'palm2', 'palm3'], near: 0, far: 2.6, w: 4 },
  { id: 'hug', moves: ['grab'], near: 0, far: 3.0, w: 9, wait: 'nextLeapAt', guarded: 2 },
  { id: 'charge', moves: ['tackle'], near: CHARGE_RULES.near, far: CHARGE_RULES.far, w: 2.5, wait: 'nextRushAt' },
];
const OWN = { ...CHARGE_FIELDS },
  DROPPED = [LYING_TIME, LYING_TIME - 0.1, 'floored'];
export const SUMO_KIT = registerKit({
  id: 'sumo',
  spec: SUMO,
  M: SUMO_MOVES,
  clips: SUMO_CLIPS,
  pose: bossPose,
  sticks: weaponLines,
  thick: BODY_SIZES.thick * BODY_SCALE,
  arms: 'palms',
  strings: STRINGS,
  spin: '',
  wakes: { nextLeapAt: SUMO.firsts.nextLeapAt, nextRushAt: SUMO.firsts.nextRushAt * 0.5 },
  fresh: OWN,
  own: OWN,
  attacks: { combo: 'palm palm2', heavy: 'palm3', grab: 'grab', hold: 'hold', charge: 'tackle', skid: 'skid' },
  body: 'tackle',
  steady: ['hold', 'skid'],
  hugs: true, // his hold squeezes three times, so the picture shakes less at each
  grabs: { grab: { hold: 'hold', reach: SUMO.hug } },
  holds: {
    hold: {
      release: SQUEEZE_TIMES.release,
      ahead: (time, from) => carriedAt(time, from)[0],
      then: 'tackle',
      lies: DROPPED,
      slides: 0.45,
      lost: { lies: DROPPED, slides: 0.2 },
    },
  },
  charge: { by: 'tackle', stop: 'skid', ...CHARGE_RULES },
  sounds: {
    hold: SQUEEZE_TIMES.squeezes.map((squeeze, i) => ['crush' + (i === 2 ? 2 : 1), squeeze - 0.1]),
    tackle: [
      ['stomp', 0.66],
      ['sumocall', SUMO_MOVES.tackle.run - 0.1],
    ],
  },
});
WEAPON_STATS.palms.sounds = { hit: 'palm', block: 'palmblock' };

export { isCharging };
// How red his arms are besides the flash: until he stops.
export const armRedness = (fighter, time) => (isCharging(fighter) ? 1 : 0);

export class SumoSim extends withCharges(MobSim) {
  get kit() {
    return SUMO_KIT;
  }
}
registerEnemy('sumo', { name: 'Sumo', Sim: SumoSim, kit: SUMO_KIT, wide: 0.66, tall: 1.5 });
