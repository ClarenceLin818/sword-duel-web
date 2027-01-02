// The Scoutmaster, a mini-boss: half as tall again as a fighter, with nothing but his long arms. He fights by the bosses' rules (boss.js),
// but without a second phase. On Scout Island he has a boss's name and health bar, in Fight the Boss he stands alone against up to four,
// and in practice he fights in rounds like a duelist. His hug can't be blocked or parried: whoever is caught is lifted to his eyes and
// screamed at.
import { FIGHT_RULES } from '../../../rules/sim.js';
import { BOSS_DEFAULTS, BossSim, bossSpec, registerKit } from '../../../engines/boss.js';
import { MobSim, withMobFighting } from '../../../engines/mob-abilities.js';
import {
  SCOUTMASTER_MOVES,
  SCOUTMASTER_CLIPS,
  STRIDE_LENGTH,
  SCREAM_GRAB_TIMES,
  BODY_SIZES,
  BODY_SCALE,
  bossPose,
  weaponLines,
  carriedAt,
} from './scoutmaster-moves.js';
import { registerEnemy } from '../../../definitions/registry.js';
import { arenaNumber } from '../../../definitions/catalog.js';

// Three times the Scout's posture and, at first, health; then half as much health again, all as Clarence asked. A parry costs him as much
// as the Scout: three of them break his posture.
export const SCOUTMASTER = {
  ...bossSpec('scoutmaster'),
  name: 'Scoutmaster',
  map: arenaNumber('emberisle'),
  start: [-5, 4], // on Ember Isle in Fight the Boss
  radius: 0.55,
  kneel: 2.4,
  critical: 1.9,
  struck: SCOUTMASTER_CLIPS.struck.total,
  ignite: SCOUTMASTER_CLIPS.ignite.total,
  turn: 4.8,
  aim: 5.5,
  walk: STRIDE_LENGTH.speed,
  accel: 14,
  hot: 0,
  haste: 1, // hot 0: he never gets a second phase
  step: 2.4,
  nag: 0.12,
  keep: [2.5, 1.25],
  // he walks up to within the first distance and steps back under the second; a string goes on while the player is within follow
  follow: 3.6,
  // the hug, see reach in grabs.js: how far in front of him it catches someone, between the two middles, and how far to either side
  hug: [2.05, 0.8],
  waits: { nextLeapAt: 5 },
  firsts: { ...BOSS_DEFAULTS.firsts, nextLeapAt: 2 }, // seconds between two hugs, and none sooner than this in a round
  front: 0.6,
};

const STRINGS = [
  { id: 'swipe', moves: ['swipe'], near: 0, far: 3.0, w: 1.5 },
  { id: 'swipes', moves: ['swipe', 'swipe2'], near: 0, far: 3.0, w: 2 },
  { id: 'combo', moves: ['swipe', 'swipe2', 'slam'], near: 0, far: 3.0, w: 4 },
  { id: 'hug', moves: ['grab'], near: 0, far: 3.3, w: 6, wait: 'nextLeapAt', guarded: 2.5 },
];
const DROPPED = [FIGHT_RULES.heavy[0] + 0.25, FIGHT_RULES.heavy[1] + 0.2, 'hitH'];
export const SCOUTMASTER_KIT = registerKit({
  id: 'scoutmaster',
  spec: SCOUTMASTER,
  M: SCOUTMASTER_MOVES,
  clips: SCOUTMASTER_CLIPS,
  drills: { skip: ['hold'] },
  pose: bossPose,
  sticks: weaponLines,
  thick: BODY_SIZES.thick * BODY_SCALE,
  arms: 'longarms',
  strings: STRINGS,
  spin: '',
  wakes: { nextLeapAt: SCOUTMASTER.firsts.nextLeapAt },
  grabs: { grab: { hold: 'hold', reach: SCOUTMASTER.hug } },
  holds: {
    hold: {
      release: SCREAM_GRAB_TIMES.release,
      ahead: (time, from) => carriedAt(time, from)[0],
      lies: DROPPED,
      slides: 0.9,
      lost: { lies: DROPPED, slides: 0.2 },
    },
  },
  attacks: { combo: 'swipe swipe2', charged: 'slam', grab: 'grab', hold: 'hold' },
  steady: ['hold'],
  sounds: { hold: [['scream', SCREAM_GRAB_TIMES.scream[0] - 0.04]] },
});

export class ScoutmasterSim extends MobSim {
  get kit() {
    return SCOUTMASTER_KIT;
  }
}
// The same in Fight the Boss: one fight decides it, alone or with friends.
export class ScoutmasterBossSim extends withMobFighting(BossSim) {
  get kit() {
    return SCOUTMASTER_KIT;
  }
}
registerEnemy('scoutmaster', {
  name: 'Scoutmaster',
  Sim: ScoutmasterSim,
  Duel: ScoutmasterBossSim,
  kit: SCOUTMASTER_KIT,
  wide: 0.55,
  tall: 1.5,
  mini: true,
});
