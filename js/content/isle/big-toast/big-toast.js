// Big Toast, the boss of Ember Isle and of Scout Island: a giant scout with a marshmallow on a stick in each hand. Asked for by Clarence:
// double the player's posture, and nearly four times his health.
// He is the plainest of all bosses: everything he does is in his moves (big-toast-moves.js), his kit below and the rules of every boss
// (boss.js).
import { arenaNumber } from '../../../definitions/catalog.js';
import { ENEMY_NUMBERS } from '../../../definitions/numbers.js';
import { registerEnemy, bossEntry } from '../../../definitions/registry.js';
import { BossSim, bossSpec, registerKit } from '../../../engines/boss.js';
import { HIT_PLACES, BODY_SIZES, BOSS_CLIPS, BOSS_MOVES, BODY_SCALE, STRIDE_LENGTH, bossPose, weaponLines } from './big-toast-moves.js';

export const BIG_TOAST = {
  ...bossSpec('toast'),
  name: 'Big Toast',
  map: arenaNumber('emberisle'),
  walk: STRIDE_LENGTH.speed,
  ignite: BOSS_CLIPS.ignite.total,
};

// What he can do, see strings in boss.js. hot: once the marshmallows burn.
const STRINGS = [
  { id: 'swat', moves: ['swat'], near: 0, far: 5.6, w: 2, hot: 1 },
  { id: 'swats', moves: ['swat', 'swat2'], near: 0, far: 5.6, w: 3, hot: 2 },
  { id: 'combo', moves: ['swat', 'swat2', 'smash'], near: 0, far: 5.2, w: 2, hot: 5 },
  { id: 'smash', moves: ['smash'], near: 0, far: 5.4, w: 2, hot: 1 },
  { id: 'drum', moves: ['drum'], near: 0, far: 4.8, w: 2, hot: 3 },
  { id: 'clap', moves: ['clap'], near: 0, far: 4.8, w: 2.5, hot: 2 },
  { id: 'poke', moves: ['poke'], near: 3.2, far: 7.2, w: 4, hot: 3 },
  { id: 'spin', moves: ['spin'], near: 0, far: 6, w: 2.5, hot: 4, wait: 'nextSpinAt' },
  { id: 'leap', moves: ['flop'], near: 0, far: 12, w: 1.5, hot: 2.5, wait: 'nextLeapAt' },
];

export const BIG_TOAST_KIT = registerKit({
  id: 'toast',
  spec: BIG_TOAST,
  by: ENEMY_NUMBERS.toast,
  M: BOSS_MOVES,
  clips: BOSS_CLIPS,
  pose: bossPose,
  sticks: weaponLines,
  thick: BODY_SIZES.thick * BODY_SCALE,
  arms: 'sticks',
  variant: 'mallows',
  music: 'toast',
  strings: STRINGS,
  spin: 'spin',
  blows: HIT_PLACES,
  alone: 'drum poke behind behindL',
  drills: { far: { behind: 4.4 } },
  attacks: { combo: 'swat swat2 drum poke behind behindL', charged: 'smash', heavy: 'clap', jump: 'flop', whirl: 'spin' },
  red: 'spin',
  body: 'flop',
  erupts: true,
});

export class BigToastSim extends BossSim {
  get kit() {
    return BIG_TOAST_KIT;
  }
}
registerEnemy('toast', bossEntry(BIG_TOAST_KIT, BigToastSim));
