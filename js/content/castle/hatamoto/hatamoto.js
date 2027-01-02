// The Hatamoto, an opponent for practice and one of the Shogun's own guards in the samurai level: a fighter's size, with a long sword and a
// standard on his back. A stronger Samurai, asked for by
// Clarence: more health, damage and posture, the same block, parry and combo of three, and two things of his own: a charged attack, which
// flashes yellow, and a grab, which flashes red and ends in a throw over his shoulder.
import { NUMBERS } from '../../../definitions/numbers.js';
import { SmallEnemySim, armWith, carrying } from '../../../engines/small-enemies/small-enemy.js';
import { Tosses } from '../../../engines/mob-abilities.js';
import { TOSS, DOWN, tossed, turned } from './hatamoto-moves.js';
import { joins } from '../../../definitions/registry.js';

export const HATAMOTO = carrying('longsword', {
  ...NUMBERS.hatamoto,
  id: 'hatamoto',
  arm: 'hatamoto',
  look: 'hatamoto',
  charge: { ...NUMBERS.hatamoto.charge, reach: 1.85, clears: [0.22, 0.44] }, // holding attack, see small-enemy.js
  // His grab, see Tosses in mob-abilities.js.
  grab: {
    ...NUMBERS.hatamoto.grab,
    near: 2.15,
    reach: 1.22,
    lunge: 1.05,
    often: 0.35,
    guarded: 0.8,
    tossed,
    turned,
    near2: TOSS.near,
    lies: TOSS.lies,
    up: TOSS.up,
    down: DOWN,
  },
});
armWith(HATAMOTO);
export class HatamotoSim extends Tosses(SmallEnemySim) {
  get spec() {
    return HATAMOTO;
  }
}
// What the player set for the AI, cut down to what he has. His charged attack comes out of the combo or by itself, as often as the
// fighters' AI does it.
export const hatamotoBot = set => ({
  ...set,
  mode: set.mode === 'dodge' ? 'full' : set.mode,
  attackChoice: 'any',
  combo: 3,
  thrust: Math.min(1, 1.5 * set.thrust),
  dodge: 0,
  dash: 0,
  jump: 0,
  through: 0,
  sprint: false,
  moving: 0,
  throws: 0,
  strike: 1,
});
joins('hatamoto', { name: 'Hatamoto', Sim: HatamotoSim, bot: hatamotoBot, taste: { hurt: 2 } });
