// Where every mob on the way to a boss sees, place by place, for the cones that God mode draws on the ground (sight-view.js). Asked for by
// Clarence. It only looks at the fight and never changes it.
// The rules say what is seen: spots in level-rules.js. So hills, rocks and shut gates cut the cone short here as they do there, and for a
// player who crouches it is smaller.
import { ISLAND } from '../engines/level-rules.js';

export const RAYS = 23,
  RINGS = 14; // how finely it is looked at: rays to each side, and places along each
// How far out the places of a ring are along a ray, and how far to the side ray i goes. The last ones are a hair inside, so that rounding
// doesn't lose
// the edge.
export const reach = ring => (ISLAND.sees * (ring + 1)) / RINGS - (ring === RINGS - 1 ? 0.001 : 0),
  side = i => ISLAND.cone * ((2 * i) / (RAYS - 1) - 1) * 0.9999;
// A mob whose eyes count at all: not a dead one, and not the boss at the end, who waits for whoever comes to him.
export const watches = (sim, i) => i > 0 && i < sim.land.MOBS.length && sim.s.f[i].state !== 'dead';
// Which places along ray i this mob would see the player at, from the nearest to the furthest, as 0 or 1.
export const along = (sim, mob, i, low) => {
  const angle = mob.face + side(i),
    sin = Math.sin(angle),
    cos = Math.cos(angle);
  return Array.from({ length: RINGS }, (_, ring) =>
    sim.spots(mob, { x: mob.x + sin * reach(ring), z: mob.z + cos * reach(ring), low, up: mob.up || 0 }) ? 1 : 0,
  );
};
