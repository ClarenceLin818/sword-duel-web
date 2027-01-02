// The Knight, an opponent for practice and Sir Brightmane's foot soldier: a fighter's size, with a sword and a shield. He has a combo of
// three blows, a block and a
// parry, and nothing else. Asked for by Clarence, who wants him like the Orcs, so his health, posture and damage are theirs, which are the
// Scout's.
import { NUMBERS } from '../../../definitions/numbers.js';
import { SmallEnemySim, armWith, carrying, smallEnemyBot } from '../../../engines/small-enemies/small-enemy.js';
import './knight-moves.js';
import { joins } from '../../../definitions/registry.js';

export const KNIGHT = carrying('armingsword', { ...NUMBERS.knight, id: 'knight', arm: 'knight', look: 'knight' });
armWith(KNIGHT);
export class KnightSim extends SmallEnemySim {
  get spec() {
    return KNIGHT;
  }
}
joins('knight', { name: 'Knight', Sim: KnightSim, bot: smallEnemyBot });
