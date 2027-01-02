// The Knight, an opponent for practice and Sir Brightmane's foot soldier: a fighter's size, with a sword and a shield. He has a combo of
// three blows, a block and a
// parry, and nothing else. Asked for by Clarence, who wants him like the Orcs, so his health, posture and damage are theirs, which are the
// Scout's.
import { ENEMY_NUMBERS } from '../../../definitions/numbers.js';
import { SmallEnemySim, registerWeaponOf, withWeapon, smallEnemyBot } from '../../../engines/small-enemies/small-enemy.js';
import './knight-moves.js';
import { registerEnemy } from '../../../definitions/registry.js';

export const KNIGHT = withWeapon('armingsword', { ...ENEMY_NUMBERS.knight, id: 'knight', arm: 'knight', look: 'knight' });
registerWeaponOf(KNIGHT);
export class KnightSim extends SmallEnemySim {
  get spec() {
    return KNIGHT;
  }
}
registerEnemy('knight', { name: 'Knight', Sim: KnightSim, bot: smallEnemyBot });
