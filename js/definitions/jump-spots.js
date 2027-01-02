// Jump Testing, in the menu of the levels while God mode is on, asked for by Clarence: places to try the jump, and how the level is made
// ready for one.
// The places are on the levels' cards (jumps). from: x, z and the way the player looks. up: which storey of a tower. mob: the one enemy who
// is there, by his fighter's number. chases: he is after the player from the start. Here each also has land: the id of its level.
import { LEVELS } from './catalog.js';
export const JUMP_SPOTS = LEVELS.flatMap(level => (level.jumps || []).map(jump => ({ ...jump, land: level.id })));
// Puts the player there in a level that has just begun. Everyone else on the way is gone, except the boss, who is the last one, and whoever
// belongs to the place.
export function placeAtSpot(sim, { from: [x, z, face], up = 0, mob }) {
  const fighters = sim.state.fighters;
  fighters.forEach((other, index) => {
    if (index === sim.me || index === fighters.length - 1 || index === mob?.who) return;
    const farAway = -70 - 3 * index;
    Object.assign(other, { state: 'dead', health: 0, stateTime: 9, x: farAway, z: -70, lastX: farAway, lastZ: -70 });
  });
  Object.assign(sim.p, { x, z, lastX: x, lastZ: z, safeX: x, safeZ: z, facing: face, ...(up && { storey: up, safeStorey: up }) });
  if (!mob) return;
  const enemy = fighters[mob.who],
    [enemyX, enemyZ] = mob.at;
  Object.assign(enemy, {
    x: enemyX,
    z: enemyZ,
    lastX: enemyX,
    lastZ: enemyZ,
    homePlace: [enemyX, enemyZ],
    facing: mob.face,
    lookAngle: mob.face,
  });
  if (mob.chases) sim.wake(mob.who - 1);
}
