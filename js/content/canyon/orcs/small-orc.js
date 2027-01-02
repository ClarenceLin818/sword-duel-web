// Two orcs, opponents for practice: Big Chop's people at the player's size, one with a wooden club and one with a small axe. Each has a
// combo
// of three blows, a block and a parry, and nothing else. Asked for by Clarence, also that their health and damage are the Scout's, so those
// come from him.
import { ENEMY_NUMBERS } from '../../../definitions/numbers.js';
import { SmallEnemySim, registerWeaponOf, withWeapon, smallEnemyBot } from '../../../engines/small-enemies/small-enemy.js';
import './small-orc-moves.js';
import { registerEnemy } from '../../../definitions/registry.js';

const orc = (id, more) => ({ ...ENEMY_NUMBERS[id], id, arm: id, look: id, ...more });
// lunge: as in small-enemy.js; everything else comes from the weapon
export const ORCS = {
  orcclub: withWeapon('orcclub', orc('orcclub', { lunge: 0.85 })),
  orcaxe: withWeapon('smallaxe', orc('orcaxe', { lunge: 1.2 })),
};
for (const id in ORCS) registerWeaponOf(ORCS[id]);
export class ClubOrcSim extends SmallEnemySim {
  get spec() {
    return ORCS.orcclub;
  }
}
export class AxeOrcSim extends SmallEnemySim {
  get spec() {
    return ORCS.orcaxe;
  }
}
registerEnemy('orcclub', { name: 'Orc', Sim: ClubOrcSim, bot: smallEnemyBot });
registerEnemy('orcaxe', { name: 'Orc', Sim: AxeOrcSim, bot: smallEnemyBot });
