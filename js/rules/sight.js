// Where every mob on the way to a boss sees, place by place, for the cones that God mode draws on the ground (sight-view.js). Asked for by
// Clarence. It only looks at the fight and never changes it.
// The rules say what is seen: spots in level-rules.js. So hills, rocks and shut gates cut the cone short here as they do there, and for a
// player who crouches it is smaller.
import { SENSES } from '../definitions/senses.js';

export const SIGHT_RAYS = 23,
  SIGHT_RINGS = 14; // how finely it is looked at: rays to each side, and places along each
// How far out the places of a ring are along a ray, and how far to the side ray i goes. The last ones are a hair inside, so that rounding
// doesn't lose
// the edge.
export const ringDistance = ring => (SENSES.sees * (ring + 1)) / SIGHT_RINGS - (ring === SIGHT_RINGS - 1 ? 0.001 : 0),
  rayAngle = i => SENSES.cone * ((2 * i) / (SIGHT_RAYS - 1) - 1) * 0.9999;
// A mob whose eyes count at all: not a dead one, and not the boss at the end, who waits for whoever comes to him.
export const isWatching = (sim, i) => i > 0 && i < sim.land.MOBS.length && sim.state.fighters[i].state !== 'dead';
// Which places along ray i this mob would see the player at, from the nearest to the furthest, as 0 or 1.
export const visibleAlongRay = (sim, mob, i, low) => {
  const angle = mob.facing + rayAngle(i),
    sin = Math.sin(angle),
    cos = Math.cos(angle);
  return Array.from({ length: SIGHT_RINGS }, (_, ring) =>
    sim.spots(mob, { x: mob.x + sin * ringDistance(ring), z: mob.z + cos * ringDistance(ring), crouching: low, storey: mob.storey || 0 })
      ? 1
      : 0,
  );
};
