// Kingsbell Road: which areas it is made of, where each one stands, who stands there, and the roads between them. This is the file to
// change when somebody or something is added, moved or taken away. What the areas are: area-kinds.js, and kingdom-endzone.js for the two
// that only this map has. What stands in them: kingdom-look.js. How it works: area.js.
// at: [x, z, height] of the middle, in metres. turn: in degrees. flip: left and right the other way round. v: what differs from how the
// kind usually is, who: who stands on which spot.
import '../../engines/areas/area-kinds.js';
import { SQUARE } from './kingdom-endzone.js';
export const ARENA_STARTS_AT = 270; // past this x lies Kingsbell Square
const pair = (first, second) => ({ [first]: 'knight', [second]: 'knight' });
export const AREA_LIST = [
  { id: 'fields', is: 'opening', at: [6, 0, 1] },
  { id: 'patrol', is: 'crossing', at: [28, 0, 1.6], flip: true, who: { 'guard 1': 'knight' } },
  { id: 'shrine', is: 'shrine', at: [45, 16, 2.6], flip: true, v: { size: 7 }, who: pair('one 1', 'one 2') },
  { id: 'bridge', is: 'bridge', at: [59, 0, 5] },
  {
    id: 'camp',
    is: 'camp',
    at: [76, -4, 6],
    flip: true,
    v: { size: 10, huts: 2 },
    who: { ...pair('one 1', 'one 2'), 'one 3': 'knight' },
    fire: 'Guard camp',
  },
  { id: 'street', is: 'street', at: [90, 0, 6], who: { 'on the balcony': 'wizard' } },
  { id: 'rampart', is: 'rampart', at: [90, 3, 6] },
  {
    id: 'tower',
    is: 'tower',
    at: [126, 31, 12],
    turn: -126.7,
    who: {
      'storey 0, 1': 'wizard',
      'storey 1, 1': 'knight',
      'storey 1, 2': 'wizard',
      'storey 2, 1': 'wizard',
      'storey 2, 2': 'wizard',
      'on the roof': 'grandwizard',
    },
  },
  { id: 'green', is: 'green', at: [136, 11, 10.5] },
  { id: 'lists', is: 'lists', at: [153, -3, 10], who: { 'the big one': 'mounted' } },
  { id: 'climb', is: 'winding', at: [174.5, -3, 10], v: { route: 'wall' } },
  {
    id: 'barracks',
    is: 'warcamp',
    at: [205, 0, 17],
    flip: true,
    v: { size: 14 },
    who: { ...pair('one 1', 'one 2'), 'one 3': 'knight', lookout: 'wizard' },
    fire: 'Barracks',
  },
  { id: 'garden', is: 'hideaway', at: [219, 22.5, 17], flip: true },
  { id: 'banners', is: 'stair', at: [218.2, 0, 17], v: { long: 12, up: 5 } },
  { id: 'terrace', is: 'launch', at: [244, 0, 22], v: { size: 14 }, who: { 'the guard': 'mounted', ...pair('one 1', 'one 2') } },
  { id: 'square', is: 'square', at: SQUARE },
  { id: 'castle', is: 'castle', at: SQUARE },
];
// torches: how far along the road a pair of lamps stands, from 0 to 1.
export const ROAD_LIST = [
  {
    from: 'fields.out',
    to: 'patrol.in',
    via: [
      [16, 0, 1],
      [19, 0, 1.6],
    ],
  },
  {
    from: 'patrol.out',
    to: 'bridge.in',
    via: [
      [37, 0, 1.6],
      [47, 0, 2.8],
    ],
    torches: [0.27, 0.72],
  },
  { from: 'patrol.side', to: 'shrine.in', via: [[38.4, 9.4, 2.6]], kind: 'side', w: 2.4 },
  { from: 'bridge.out', to: 'camp.in', torches: [0.8] },
  { from: 'camp.out', to: 'street.in' },
  { from: 'street.ramp', to: 'rampart.in', kind: 'ledge', w: 1.4 },
  { from: 'rampart.stand', to: 'street.stand', kind: 'side', w: 1.4 },
  { from: 'rampart.out', to: 'street.over', kind: 'ledge', w: 1.4 },
  { from: 'rampart.side', to: 'tower.in', kind: 'side', w: 1.9 },
  { from: 'street.out', to: 'lists.in' },
  { from: 'green.out', to: 'lists.green', kind: 'yard', w: 4 },
  { from: 'lists.out', to: 'climb.in' },
  { from: 'climb.out', to: 'barracks.in' },
  { from: 'barracks.back', to: 'garden.in', kind: 'side', w: 1.5 },
  { from: 'barracks.out', to: 'banners.in', w: 4, cut: true },
  { from: 'banners.out', to: 'terrace.in', w: 4, cut: true },
];
