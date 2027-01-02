// Everyone the player can choose to practise against, in the order of the menu: the enemies on the cards (catalog.js), with their rules
// once those are here.
// Sim: the class that runs the fight; somebody with a kit of his own needs no bot. kit: his moves, if they are his own like a boss's. id:
// what fight logs keep, so it never changes.
// bot: what the settings for the AI turn into for him, or false if he decides for himself. full: what Full duel means for him. lacks: rows
// and choices of the menu that mean nothing for him. adds: choices that only he has.
import { ENEMIES } from '../definitions/catalog.js';
import { ENEMY_ROLES, registerEnemy } from '../definitions/registry.js';
import { Sim } from '../rules/sim.js';
registerEnemy('duelist', { name: 'Duelist', Sim, bot: set => set });
const THREE = {
  full: 'Attacks, blocks and parries.',
  lacks: { rows: ['botw', 'combo', 'thrust', 'dodge', 'dash'], beh: ['Dodge only'], atk: ['Charged attack'] },
}; // for whoever is basic
export const MOBS = ENEMIES.map(enemy => ({
  ...(enemy.basic && THREE),
  ...enemy,
  get Sim() {
    return ENEMY_ROLES[enemy.id].Sim;
  },
  get kit() {
    return ENEMY_ROLES[enemy.id]?.kit;
  },
  bot: !!enemy.bot && (set => ENEMY_ROLES[enemy.id].bot(set)),
}));
export const mobById = id => MOBS.find(mob => mob.id === id) || MOBS[0],
  mobByName = name => MOBS.find(mob => mob.name === name) || MOBS[0];
