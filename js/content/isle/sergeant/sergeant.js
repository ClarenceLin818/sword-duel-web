// The Scout Sergeant, an opponent for practice: the Scout with gold medals and two sticks. He has a combo of five blows, a block and a
// parry, and nothing else.
// Asked for by Clarence, also that he has twice the Scout's health: six basic hits beat him, and two parries break his posture.
import { ENEMY_NUMBERS } from '../../../definitions/numbers.js';
import { SmallEnemySim, registerWeaponOf, withWeapon, smallEnemyBot } from '../../../engines/small-enemies/small-enemy.js';
import './sergeant-moves.js';
import { registerEnemy } from '../../../definitions/registry.js';

// 'sticks' is Big Toast's. Five light blows, the last one with both sticks
export const SERGEANT = withWeapon('twigs', { ...ENEMY_NUMBERS.sergeant, id: 'sergeant', arm: 'twigs', look: 'sergeant' });
registerWeaponOf(SERGEANT);
export class SergeantSim extends SmallEnemySim {
  get spec() {
    return SERGEANT;
  }
}
// He picks one to seven blows, and anything above five is the whole combo, so that he goes through with it nearly half the time.
export const sergeantBot = set => ({ ...smallEnemyBot(set), combo: 7 });
registerEnemy('sergeant', { name: 'Scout Sergeant', Sim: SergeantSim, bot: sergeantBot });
