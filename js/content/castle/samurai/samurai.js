// The Samurai, an opponent for practice and the Shogun's foot soldier: a fighter's size, in full armour, with a katana. He has a combo of
// three cuts, a block and a parry, and
// nothing else. Asked for by Clarence. His numbers are a proposal: a step above the Scout and the Knight, and below the Sergeant.
import { NUMBERS } from '../../../definitions/numbers.js';
import { SmallEnemySim, armWith, carrying, smallEnemyBot } from '../../../engines/small-enemies/small-enemy.js';
import './samurai-moves.js';
import { joins } from '../../../definitions/registry.js';

export const SAMURAI = carrying('katana', { ...NUMBERS.samurai, id: 'samurai', arm: 'samurai', look: 'samurai' });
armWith(SAMURAI);
export class SamuraiSim extends SmallEnemySim {
  get spec() {
    return SAMURAI;
  }
}
joins('samurai', { name: 'Samurai', Sim: SamuraiSim, bot: smallEnemyBot });
