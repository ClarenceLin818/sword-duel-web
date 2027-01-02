// Where every mob on the way to a boss sees, place by place, for the cones that God mode draws on the ground (sight-view.js). Asked for by Clarence. It only looks at the fight and never changes it.
// The rules say what is seen: spots in level-rules.js. So hills, rocks and shut gates cut the cone short here as they do there, and for a player who crouches it is smaller.
import { ISLAND } from '../engines/level-rules.js';

export const RAYS=23, RINGS=14; // how finely it is looked at: rays to each side, and places along each
// How far out place j along a ray is, and how far to the side ray i goes. The last ones are a hair inside, so that rounding doesn't lose the edge.
export const reach=j => ISLAND.sees*(j+1)/RINGS-(j===RINGS-1?.001:0), side=i => ISLAND.cone*(2*i/(RAYS-1)-1)*.9999;
// A mob whose eyes count at all: not a dead one, and not the boss at the end, who waits for whoever comes to him.
export const watches=(sim, i) => i>0&&i<sim.land.MOBS.length&&sim.s.f[i].state!=='dead';
// Which places along ray i this mob would see the player at, from the nearest to the furthest, as 0 or 1.
export const along=(sim, m, i, low) => { const a=m.face+side(i), u=Math.sin(a), w=Math.cos(a); return Array.from({ length:RINGS },(_,j) => sim.spots(m,{ x:m.x+u*reach(j), z:m.z+w*reach(j), low, up:m.up||0 })?1:0); };
