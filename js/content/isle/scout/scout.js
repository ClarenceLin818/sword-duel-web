// The Scout, an opponent for practice: a small enemy with a stick, who has nothing but what all of them have (small-enemy.js): a combo of
// three blows, a block and a parry.
// Asked for by Clarence: he dies from three basic hits, and one parry breaks his posture.
import { ENEMY_NUMBERS } from '../../../definitions/numbers.js';
import { registerEnemy } from '../../../definitions/registry.js';
import { SmallEnemySim, registerWeaponOf, withWeapon, smallEnemyBot } from '../../../engines/small-enemies/small-enemy.js';
import './scout-moves.js';

// His health, posture and damage are in numbers.js. The reach and weight of his blows and how wood sounds come from his weapon.
export const SCOUT = withWeapon('stick', { ...ENEMY_NUMBERS.scout, id: 'scout', arm: 'stick', look: 'scout' });
registerWeaponOf(SCOUT);
export class ScoutSim extends SmallEnemySim {
  get spec() {
    return SCOUT;
  }
}
registerEnemy('scout', { name: 'Scout', Sim: ScoutSim, bot: smallEnemyBot });
