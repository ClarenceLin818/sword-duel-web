// What only Kingsbell Road has: Kingsbell Square, where Sir Brightmane stands, and the Endzone behind it: the drawbridge back to the
// terrace, the road to the castle, its doors, its hall with the throne, and the third chest. The shape of it and its two kinds of areas;
// what it looks like: kingdom-world.js, the rules: kingdom.js. No drawing here.
// Its places are in the metres of the whole map, because this area never moves (Clarence, 31 Dec 2026). The names of its parts go on to the
// map's land, see END.
import { defineAreaKind } from '../../engines/areas/area.js';
import { distanceToSegment } from '../../engines/areas/area-land.js';
const clamp = (x, low, high) => Math.min(high, Math.max(low, x)),
  lerp = (from, to, share) => from + (to - from) * share,
  step = (start, end, x) => {
    x = clamp((x - start) / (end - start), 0, 1);
    return x * x * (3 - 2 * x);
  };
export const SQUARE = [321, 0, 17],
  UP = 17; // the middle of the square, and how high it lies
// The drawbridge back from the square, once Sir Brightmane is beaten, and its lever.
export const BRIDGE = { z: 7, w: 2.2, from: 263, hinge: [275, 19.4], top: 22, time: 5.2, mouth: 256.3 },
  LEVER2 = { at: [282.2, 8.8] };

// The two wickets of the square open. To the west a road leads to a gatehouse, where a lever lowers the drawbridge to the terrace. To the
// east lies the castle, whose doors one pushes open. State, as `after`: { bridge, doors } in seconds since each began, or -1; nothing at
// all while he still stands.
export const ROAD = [
  [254, 7, 22],
  [263, 7, 22],
  [275, 7, 19.4],
  [285, 7, 17],
  [291, 4.4, 17],
  [297, 0.4, 17],
  [312, 0, 17],
];
export const BOXES = [
    [331, 338, 2.1],
    [336.5, 375, 4.2],
    [373.6, 409, 10],
  ],
  HALL = { x: [372.6, 409.4], half: 10, high: 12.4 },
  DOOR = { x: 371.9, half: 4.25, long: 4.2, high: 8.6, thick: 0.7, strain: 2.2, push: 7, swing: 5, slip: 0.65, wide: 1.54 };
export const PILLARS = [379.4, 384.4, 389.4, 394.4, 399.4].flatMap(x => [
    [x, -6.2, 0.65],
    [x, 6.2, 0.65],
  ]),
  THRONES = [
    [407.2, 0, 0.9, 1.1],
    [407.4, -3.6, 0.68, 0.85],
    [407.4, 3.6, 0.68, 0.85],
  ],
  TABLES = [
    [386.9, -8.5, 2.3, 0.5],
    [386.9, 8.5, 2.3, 0.5],
    [396.9, -8.5, 2.3, 0.5],
    [396.9, 8.5, 2.3, 0.5],
  ];
// How far the leaves have swung, in radians, t seconds after the player laid their hands on them: they strain and nothing moves, then they
// walk the doors open step by step, and after a last shove the leaves swing on by themselves.
export const doorAt = share => {
  const { strain: strains, push: pushes, swing: swings, slip, wide } = DOOR;
  if (share <= 0) return 0;
  if (share < strains) return 0.004 * Math.max(0, Math.sin(share * 9)) * step(0.7, 1.6, share);
  if (share < strains + pushes) {
    const pushed = (share - strains) / pushes,
      shaken = pushed - (Math.sin(pushed * Math.PI * 10) / (Math.PI * 10)) * 0.75;
    return slip * shaken ** 1.4;
  }
  const value = ((slip * 1.4 * 0.25) / pushes) * 2,
    nextShare = clamp((share - strains - pushes) / swings, 0, 1);
  return (
    slip * (2 * nextShare ** 3 - 3 * nextShare * nextShare + 1) +
    wide * (3 * nextShare * nextShare - 2 * nextShare ** 3) +
    value * swings * (nextShare ** 3 - 2 * nextShare * nextShare + nextShare)
  );
};
// Where a hand rests on its leaf, metres before the doors' line and from the middle.
export const handAt = angle => {
  const { half, long, thick } = DOOR,
    height = Math.max(0.27, half - long * Math.cos(angle) + 0.12),
    along = (half - height) / Math.cos(angle);
  return [along * Math.sin(angle) - thick / 2 / Math.cos(angle), height];
};
export const bridgeAt = share => {
  const nextShare = clamp(share / BRIDGE.time, 0, 1);
  return share < 0 ? 0 : nextShare < 0.92 ? (nextShare / 0.92) ** 2.2 : 1 - 0.012 * Math.sin(((nextShare - 0.92) / 0.08) * Math.PI);
}; // 0 raised, 1 down
// The lever works both ways. after.lift: seconds since it was pulled to raise the bridge again, or not there. It answers again once the
// bridge stands still.
export const bridgeNow = after => (after.lift >= 0 ? 1 - step(0, 1, after.lift / BRIDGE.time) : bridgeAt(after.bridge)),
  bridgeStill = after => !(after.lift >= 0) && (after.bridge < 0 || after.bridge >= BRIDGE.time);
// d: metres to the edge of the ways beyond the square, less than 0 inside. h: how high they are.
function floor(x, z) {
  if (x < 252 || x > 411) return { d: 9, h: 17 };
  let way = 9,
    height = 17;
  for (let i = 1; i < ROAD.length; i++) {
    const [distance, y] = distanceToSegment(x, z, ROAD[i - 1], ROAD[i]);
    if (distance - BRIDGE.w < way) {
      way = distance - BRIDGE.w;
      height = y;
    }
  }
  for (const [spotX, spotZ, width] of BOXES) {
    const outside = Math.max(spotX - x, x - spotZ, Math.abs(z) - width);
    if (outside < way) {
      way = outside;
      height = 17 + (x > 380 ? 0.5 * step(403.4, 404.6, x) : 0);
    }
  }
  return { d: way, h: height };
}
// Can one be there, as far as it is open? after: see above.
function opened(x, z, after, floorAt) {
  if (x < BRIDGE.mouth - 0.3 && floorAt(x, z).d <= -0.4) return false;
  if (floor(x, z).d > -0.4) return false;
  if (x < 279 && bridgeNow(after) < 1 && !(x > BRIDGE.hinge[0] + 0.9)) return false;
  if (x < 300) return Math.hypot(x - LEVER2.at[0], z - LEVER2.at[1]) > 0.5;
  if (x > 370.6 && x < 377) {
    const door = doorAt(after.doors);
    for (const side of [-1, 1]) {
      const cos = Math.cos(door),
        sin = Math.sin(door),
        pointX = x - DOOR.x,
        pointZ = DOOR.half - side * z,
        share = clamp(pointX * sin + pointZ * cos, 0, DOOR.long);
      if (Math.hypot(pointX - share * sin, pointZ - share * cos) < DOOR.thick / 2 + 0.3) return false;
    }
    if (door < 0.3 && x > DOOR.x - 0.7) return false;
  }
  return (
    !PILLARS.some(([spotX, spotZ, radius]) => Math.hypot(x - spotX, z - spotZ) < radius + 0.35) &&
    ![...THRONES, ...TABLES].some(
      ([spotX, spotZ, halfWide, halfDeep]) => Math.abs(x - spotX) < halfWide + 0.35 && Math.abs(z - spotZ) < halfDeep + 0.35,
    )
  );
}
// The castle's walls and its roof, for sight and the camera.
const stone = (x, y, z) => {
  if (x <= 369.6) return false;
  return (
    x < 411 &&
    Math.abs(z) < 17 &&
    y < UP + 14 &&
    (x < HALL.x[0]
      ? !(Math.abs(z) < DOOR.half && y < UP + DOOR.high)
      : Math.abs(z) > HALL.half - 0.15 || y > UP + HALL.high - 0.2 || x > HALL.x[1] - 0.15)
  );
};
// For town-land.js. names: what the land has of it, for the rules and the drawing. mouth: where the terrace reaches into the arch of the
// drawbridge.
const END = {
  from: 252,
  floor,
  open: opened,
  rock: stone,
  mouth: (x, z) => x > 252 && x < BRIDGE.mouth - 0.4 && Math.abs(z - BRIDGE.z) < BRIDGE.w - 0.1,
  names: { ROAD, BOXES, HALL, DOOR, PILLARS, THRONES, TABLES, BRIDGE, LEVER2, doorAt, handAt, bridgeAt, bridgeNow, bridgeStill },
};

// ---------- the two areas ----------
// Kingsbell Square: the boss's ground. Nothing in it may change.
defineAreaKind('square', {
  name: 'Kingsbell Square',
  of: 'kingdom',
  free: {},
  keeps: [['Sir Brightmane is there', plan => plan.spots[0].kind === 'bright']],
  build: () => ({
    arena: { at: [0, 0], r: 13.2, up: 0, boss: 'Sir Brightmane', town: (x, z) => Math.hypot((x - 16) / (x > 16 ? 86 : 57), z / 48) * 50 },
    spots: [{ id: 'Sir Brightmane', at: [0, 0], face: [-16, 0], kind: 'bright' }],
  }),
}); // town: the hill the town stands on
// The Endzone. The chest of tier 2 stands between the columns on the right-hand side of the hall, asked for by Clarence, and looks at the
// carpet.
export const TREASURE = [391.9, 6.1];
defineAreaKind('castle', {
  name: 'Endzone: the castle',
  of: 'kingdom',
  free: {},
  keeps: [
    ['the chest of tier 2 stands there', plan => plan.chests[0].tier === 2 && plan.chests[0].after],
    ['nobody is there to fight', plan => !plan.spots],
    ['a way leads back to the terrace', plan => plan.back],
  ],
  build: () => ({
    beyond: true,
    end: END,
    back: true,
    enter: [318 - SQUARE[0], 0],
    chests: [
      {
        tier: 2,
        after: true,
        at: [TREASURE[0] - SQUARE[0], TREASURE[1]],
        face: [TREASURE[0] - SQUARE[0], 0],
        r: 0.55,
        size: [1.25, 0.78, 0.86],
      },
    ],
  }),
});
