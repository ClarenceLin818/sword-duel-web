// Orc Canyon, the way to Big Chop, put together from its areas (canyon-places.js): the land, what stands there, and what can hide a player.
// No drawing here.
// Metres: x from the west edge, z across (minus is north), y up. What comes out has the names that the rules know from every level.
import { buildMap } from '../../engines/areas/area.js';
import { AREA_LIST, ROAD_LIST, ARENA_STARTS_AT } from './canyon-places.js';
import { LEVEL_LOOK } from './canyon-look.js';
const clamp = (x, low, high) => Math.min(high, Math.max(low, x)),
  lerp = (from, to, share) => from + (to - from) * share;
// How high the walls are over the floor, along the canyon.
const WALLS = [
  [-20, 3.4],
  [14, 3.8],
  [34, 5.2],
  [56, 5.6],
  [84, 8.2],
  [106, 8],
  [116, 5.6],
  [140, 7],
  [170, 6.4],
  [196, 4.2],
  [222, 1.6],
];
const wall = x => {
  for (let i = 1; i < WALLS.length; i++)
    if (x < WALLS[i][0]) return lerp(WALLS[i - 1][1], WALLS[i][1], clamp((x - WALLS[i - 1][0]) / (WALLS[i][0] - WALLS[i - 1][0]), 0, 1));
  return WALLS.at(-1)[1];
};
// Nothing may be higher than this between the start and the pit, or the pit could not be seen from there.
const cap = (x, z) => {
  const share = (x - 6) / 240;
  if (share < 0.05 || share > 1) return 99;
  const side = Math.abs(z) - (2 + 17 * share);
  return 2.4 + 24.4 * share + Math.max(0, side) * 1.6;
};
// Where the rock ends, and how far inside that line a place is.
const EDGE = [
  [-13, -20],
  [-4, -26],
  [10, -32],
  [40, -36],
  [75, -33],
  [92, -38],
  [104, -49],
  [122, -52],
  [137, -46],
  [150, -36],
  [176, -35],
  [196, -34],
  [212, -20],
  [220, -12],
  [221.5, 0],
  [220, 12],
  [214, 21],
  [196, 27],
  [165, 26],
  [140, 28],
  [110, 26],
  [80, 28],
  [40, 26],
  [10, 22],
  [-6, 17],
  [-14, 8],
];
const coast = (x, z) => {
  let best = 1e9,
    inside = false;
  for (let i = 0, row = EDGE.length - 1; i < EDGE.length; row = i++) {
    const [startX, startZ] = EDGE[row],
      [endX, endZ] = EDGE[i],
      offX = endX - startX,
      offZ = endZ - startZ,
      share = clamp(((x - startX) * offX + (z - startZ) * offZ) / (offX * offX + offZ * offZ), 0, 1);
    best = Math.min(best, Math.hypot(x - startX - offX * share, z - startZ - offZ * share));
    if (startZ > z !== endZ > z && x < ((endX - startX) * (z - startZ)) / (endZ - startZ) + startX) inside = !inside;
  }
  return inside ? best : -best;
};
export const MAP_RECIPE = {
  id: 'canyon',
  seed: 11,
  look: LEVEL_LOOK,
  far: ARENA_STARTS_AT,
  wall,
  cap,
  coast,
  low: -12,
  box: [-26, -62, 396, 48],
  areas: AREA_LIST,
  roads: ROAD_LIST,
};
export const CANYON = buildMap(MAP_RECIPE);
export const LAND = CANYON.land,
  OBJECTS = CANYON.objects;
