// The invisible barriers that God mode shows, for the walls in the level (barrier-view.js) and for the big map (level-map.js), so that both always show the same.
import { BARRIERS } from './barriers.js';

export const INK={ edge:'#e14dff', hill:'#ff9d3c' }; // edge: nobody gets past it. hill: too steep, but one can get over it at a slant
// The edge of an arena as a line of points, x, y and z one after another: where the middle of a fighter comes to a stop.
export const ring=(r, x=0, y=0, z=0) => Array.from({ length:73 },(_,i) => { const a=i*Math.PI/36; return [x+Math.sin(a)*r,y,z+Math.cos(a)*r]; }).flat();
// All lines of a level, with the boss's arena, unless one walks in there and what stands round it holds everyone. id: as in lands.js.
export const linesOf=(id, land) => { const { edge, hill }=BARRIERS[id], [x,z]=land.at(...land.BOSS.at); return { edge:land.CANNON?[...edge,ring(12,x,land.BOSS.up,z)]:edge, hill }; };
