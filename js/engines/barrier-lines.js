// The invisible barriers that God mode shows, for the walls in the level (barrier-view.js) and for the big map (level-map.js), so that both
// always show the same.
import { BARRIER_LINES } from '../definitions/registry.js';

// edge: nobody gets past it. hill: too steep, but one can get over it at a slant
export const BARRIER_COLORS = { edge: '#e14dff', hill: '#ff9d3c' };
// The edge of an arena as a line of points, x, y and z one after another: where the middle of a fighter comes to a stop.
export const circleLine = (radius, x = 0, y = 0, z = 0) =>
  Array.from({ length: 73 }, (_, i) => {
    const angle = (i * Math.PI) / 36;
    return [x + Math.sin(angle) * radius, y, z + Math.cos(angle) * radius];
  }).flat();
// All lines of a level, with the boss's arena, unless one walks in there and what stands round it holds everyone. id: the level's, whose
// lines are in <level>-barriers.js.
export const barrierLinesOf = (id, land) => {
  const { edge, hill } = BARRIER_LINES[id],
    [x, z] = land.at(...land.BOSS.at);
  return { edge: land.CANNON ? [...edge, circleLine(12, x, land.BOSS.up, z)] : edge, hill };
};
