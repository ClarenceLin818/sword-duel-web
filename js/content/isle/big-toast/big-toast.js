// Big Toast, the boss of Ember Isle and of Scout Island: a giant scout with a marshmallow on a stick in each hand. Asked for by Clarence:
// double the player's posture, and nearly four times his health.
// He is the plainest of all bosses: everything he does is in his moves (big-toast-moves.js), his kit below and the rules of every boss
// (boss.js).
import { arenaNo } from '../../../definitions/catalog.js';
import { NUMBERS } from '../../../definitions/numbers.js';
import { joins, lord } from '../../../definitions/registry.js';
import { BossSim, built, enlist } from '../../../engines/boss.js';
import { BLOWS, BODY, BOSS_CLIPS, BOSS_MOVES, SCALE, STRIDE, bossPose, bossSticks } from './big-toast-moves.js';

export const BIG_TOAST = {
  ...built('toast'),
  name: 'Big Toast',
  map: arenaNo('emberisle'),
  walk: STRIDE.speed,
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
  { id: 'spin', moves: ['spin'], near: 0, far: 6, w: 2.5, hot: 4, wait: 'spinAt' },
  { id: 'leap', moves: ['flop'], near: 0, far: 12, w: 1.5, hot: 2.5, wait: 'leapAt' },
];

export const TOAST = enlist({
  id: 'toast',
  spec: BIG_TOAST,
  by: NUMBERS.toast,
  M: BOSS_MOVES,
  clips: BOSS_CLIPS,
  pose: bossPose,
  sticks: bossSticks,
  thick: BODY.thick * SCALE,
  arms: 'sticks',
  variant: 'mallows',
  music: 'toast',
  strings: STRINGS,
  spin: 'spin',
  blows: BLOWS,
  alone: 'drum poke behind behindL',
  drills: { far: { behind: 4.4 } },
  attacks: { combo: 'swat swat2 drum poke behind behindL', charged: 'smash', heavy: 'clap', jump: 'flop', whirl: 'spin' },
  red: 'spin',
  body: 'flop',
  erupts: true,
});

export class BigToastSim extends BossSim {
  get kit() {
    return TOAST;
  }
}
joins('toast', lord(TOAST, BigToastSim));
