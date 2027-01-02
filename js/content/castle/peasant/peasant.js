// The Peasant, an opponent for practice and the weakest one of the samurai level: a fighter's size, worn out, with a hoe. He has a combo of
// three blows and nothing else:
// he never blocks or parries, like everybody of the Weak role (Clarence, 30 Dec 2026). Asked for by Clarence with stats similar to the
// Scout's, so his health, posture and damage are the Scout's.
import { ENEMY_NUMBERS } from '../../../definitions/numbers.js';
import { SmallEnemySim, registerWeaponOf, withWeapon, smallEnemyBot } from '../../../engines/small-enemies/small-enemy.js';
import './peasant-moves.js';
import { registerEnemy } from '../../../definitions/registry.js';

// stride: he only walks and never runs, also when he is after somebody. Asked for by Clarence. In metres a second; the players run at 5.
// lunge: as in small-enemy.js; everything else comes from his hoe
// a wooden shaft, but an iron edge
export const PEASANT = withWeapon('hoe', {
  ...ENEMY_NUMBERS.peasant,
  id: 'peasant',
  arm: 'peasant',
  look: 'peasant',
  stride: 1.6,
  lunge: 1.0,
});
registerWeaponOf(PEASANT);
export class PeasantSim extends SmallEnemySim {
  get spec() {
    return PEASANT;
  }
  buttons(fighter, i, idle) {
    super.buttons(fighter, fighter.enemyKind ? { ...i, block: false } : i, idle);
  }
} // his block button is dead
registerEnemy('peasant', { name: 'Peasant', Sim: PeasantSim, bot: set => ({ ...smallEnemyBot(set), parry: 0, block: 0 }) });
