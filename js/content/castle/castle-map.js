// The way to the Shogun: the shape of the land. What stands where is in castle-places.js. No drawing here.
// Metres: x from the west edge, z across (minus is north), y up. The names are those of isle-map.js and canyon-map.js, so that the rules
// can use any of them.
// Here one can walk wherever the ground isn't too steep. What stops the player is rock, a drop, or something that stands there; there is no
// line of any other kind.
import { SOLID } from './castle-objects.js';
import { RING, HUT, GATES, GATE, DOOR } from './castle-places.js';
export * from './castle-places.js';
export const K = 1,
  at = (x, z) => [x, z];
const DEGREE = Math.PI / 180,
  clamp = (x, low, high) => Math.min(high, Math.max(low, x)),
  lerp = (from, to, share) => from + (to - from) * share,
  step = (start, end, x) => {
    x = clamp((x - start) / (end - start), 0, 1);
    return x * x * (3 - 2 * x);
  };

// ---------- floors ----------
// PADS: round level places, [x, z, radius, height]. WAYS: [x, z, height] at each bend, w: half their width. PLOTS: level squares for houses
// and rice fields, [x, z, half along x, half along z, height, kind]. HILLS: only shape the land between them.
export const PADS = [
  [6, 0, 8, 1],
  [52, 3, 9, 2.2],
  [92, 0, 5.5, 5],
  [134.5, -7, 4.4, 9.2],
  [111, -90, 13.5, 26],
  [150, 0, 12.5, 10],
  [175.5, 13, 4.8, 13.4],
  [200, -36.5, 2.6, 20],
];
export const WAYS = [
  {
    kind: 'main',
    w: 2.6,
    p: [
      [6, 0, 1],
      [20, 0, 1.2],
      [38, 2, 1.8],
      [50, 2.5, 2.2],
    ],
  },
  {
    kind: 'main',
    w: 2.6,
    p: [
      [52, 3, 2.2],
      [59, 0, 2.7],
      [66, 0, 3],
    ],
  },
  {
    kind: 'main',
    w: 3,
    p: [
      [78, 0, 4],
      [92, 0, 5],
      [103, 0, 5.6],
    ],
  },
  {
    kind: 'street',
    w: 3.4,
    p: [
      [103, 0, 5.6],
      [118, 0, 7.2],
      [136, 0, 9.2],
    ],
  },
  {
    kind: 'main',
    w: 3,
    p: [
      [136, 0, 9.2],
      [143, 0, 10],
      [150, 0, 10],
    ],
  },
  {
    kind: 'steps',
    w: 2.3,
    p: [
      [92, 0, 5],
      [92, -12, 5.8],
      [90, -38, 13.5],
      [94, -62, 21],
      [102, -76, 25.7],
      [106, -81, 26],
    ],
  },
  {
    kind: 'track',
    w: 1.7,
    p: [
      [94, 2, 5],
      [97, 14, 5.6],
      [106, 21, 6.4],
      [120, 23.4, 7.6],
      [132, 20.5, 9],
      [140.5, 11, 10],
    ],
  },
  {
    kind: 'steps',
    w: 2.6,
    p: [
      [160, 0, 10],
      [166, 0, 10.4],
      [173, 9.5, 12.9],
      [175.5, 13, 13.4],
    ],
  },
  {
    kind: 'steps',
    w: 2.6,
    p: [
      [175.5, 13, 13.4],
      [180.4, 4, 16.2],
      [182.5, -1, 17],
      [189, -2, 17],
    ],
  },
  {
    kind: 'track',
    w: 1.9,
    p: [
      [122, -92, 26],
      [142, -84, 25],
      [160, -70, 23.4],
      [176, -54, 21.8],
      [190, -42.5, 20.4],
      [200, -36.5, 20],
    ],
  },
];
export const FIELDS = [
  [24, -11.5, 7, 4.6, 1.35],
  [24, -20.8, 7, 4, 1.05],
  [20.5, 12.4, 5.5, 4.8, 1.2],
  [33.5, 13, 5.5, 4.8, 1.45],
  [27, 22.6, 9, 4, 1.0],
];
// HOUSES: the middle, half along the front, half the depth, which way the front looks (degrees from east, towards the south), height, kind.
export const HOUSES = [
  [42.5, -10.5, 3.6, 2.8, 90, 2.1, 'farm'],
  [52, -11.5, 3.9, 3, 90, 2.3, 'farm'],
  [60.5, -9, 2.8, 2.4, 120, 2.6, 'farm'],
  [45, 15.6, 3.4, 2.8, -90, 2.1, 'farm'],
  [56.5, 15, 3.6, 2.8, -105, 2.3, 'farm'],
  [108.4, -8.2, 3.4, 2.9, 90, 6.2, 'shop'],
  [116.2, -8.4, 3.6, 2.9, 90, 7, 'shop'],
  [124, -8.4, 3.3, 2.9, 90, 7.9, 'shop'],
  [109.4, 8.4, 3.6, 2.9, -90, 6.3, 'shop'],
  [117.6, 8.4, 3.6, 2.9, -90, 7.2, 'shop'],
  [125.6, 8.4, 3.4, 2.9, -90, 8.1, 'shop'],
];
export const PLOTS = [
  ...FIELDS.map(([x, z, halfWidth, halfDepth, y]) => [x, z, halfWidth + 0.5, halfDepth + 0.5, y, 'paddy']),
  ...HOUSES.map(([x, z, halfWidth, halfDepth, yaw, y]) => {
    const cos = Math.abs(Math.cos(yaw * DEGREE)),
      sin = Math.abs(Math.sin(yaw * DEGREE));
    return [x, z, halfWidth * sin + halfDepth * cos + 0.9, halfDepth * sin + halfWidth * cos + 0.9, y, 'yard'];
  }),
  [...HUT.at, HUT.half[0] + 0.8, HUT.half[1] + 0.6, 26, 'yard'],
];
const HILLS = [
  [224, -36, 12],
  [240, -31, 14],
  [262, -31, 17],
  [290, -34, 17],
  [330, -34, 18],
  [366, 0, 18],
  [330, 34, 18],
  [290, 34, 17],
  [262, 32, 17],
  [240, 31, 14],
  [224, 39, 12],
  [206, 42, 12],
  [190, 36, 12.5],
  [186, 20, 13],
  [184, -14, 14.5],
  [166, 16, 10.6],
  [78, -14, 3.6],
  [78, 12, 3.6],
  [66, -14, 2.6],
  [66, 12, 2.6],
  [84, -30, 8.5],
  [178, -8, 13],
];
// ---------- the castle: level places on walls of stone, the highest first ----------
// Each side of a zone goes from its corner to the next. wall: a white wall stands on it. drop: only the stones, one can step off. none:
// open, because the next zone is as high. gate: open for the way.
export const ZONES = [
  {
    h: 28,
    name: 'keep',
    p: [
      [313, -19],
      [346, -19],
      [346, 19],
      [313, 19],
    ],
    side: ['coping', 'coping', 'coping', 'coping'],
  },
  {
    h: 23,
    name: 'arena',
    p: [
      [270, -20],
      [280, -26],
      [300, -27],
      [313, -19],
      [313, 19],
      [300, 27],
      [280, 26],
      [270, 20],
    ],
    side: ['wall', 'wall', 'wall', 'none', 'wall', 'wall', 'wall', 'none'],
  },
  {
    h: 23,
    name: 'terrace',
    p: [
      [238, -20],
      [252, -23],
      [270, -20],
      [270, 20],
      [252, 23],
      [238, 20],
      [238, 4],
      [238, -4],
    ],
    side: ['wall', 'wall', 'none', 'wall', 'wall', 'drop', 'none', 'drop'],
  },
  {
    h: 17,
    name: 'court',
    p: [
      [187, -12],
      [191, -29],
      [196, -30.18],
      [204, -32.06],
      [208, -33],
      [225, -28],
      [238, -20],
      [238, 20],
      [225, 29],
      [208, 32],
      [191, 27],
      [187, 12],
      [187, 0.6],
      [187, -4.6],
    ],
    side: ['wall', 'wall', 'drop', 'wall', 'wall', 'wall', 'none', 'wall', 'wall', 'wall', 'wall', 'wall', 'gate', 'wall'],
  },
];
const segd = (x, z, start, end) => {
  const offX = end[0] - start[0],
    offZ = end[1] - start[1],
    share = clamp(((x - start[0]) * offX + (z - start[1]) * offZ) / (offX * offX + offZ * offZ), 0, 1);
  return [Math.hypot(x - start[0] - offX * share, z - start[1] - offZ * share), share];
};
const signed = (x, z, outline) => {
  let best = 1e9,
    inside = false;
  for (let i = 0, row = outline.length - 1; i < outline.length; row = i++) {
    const [startX, startZ] = outline[row],
      [endX, endZ] = outline[i];
    best = Math.min(best, segd(x, z, outline[row], outline[i])[0]);
    if (startZ > z !== endZ > z && x < ((endX - startX) * (z - startZ)) / (endZ - startZ) + startX) inside = !inside;
  }
  return inside ? -best : best;
};
for (const zone of ZONES) {
  const placesX = zone.p.map(corner => corner[0]),
    placesZ = zone.p.map(corner => corner[1]);
  zone.box = [Math.min(...placesX) - 3, Math.max(...placesX) + 3, Math.min(...placesZ) - 3, Math.max(...placesZ) + 3];
}
// Metres from the edge of a zone, less than 0 inside.
export const zoned = (x, z, zone) => {
  const box = zone.box;
  return x < box[0] || x > box[1] || z < box[2] || z > box[3] ? 9 : signed(x, z, zone.p);
};
export const zoneAt = (x, z) => ZONES.find(zone => zoned(x, z, zone) <= 0);
// the land goes from the zone's height to the height outside between these two distances, inside the wall's stones
export const FOOT = [0.4, 1.2];

// d: metres to the edge of the nearest floor, less than 0 on it. h: how high the land would be there. kind: whose floor it is.
export function floorAt(x, z) {
  let nearest = 1e9,
    height = 0,
    count = 0,
    kind = '';
  const take = (distance, y, what) => {
    if (distance < nearest) {
      nearest = distance;
      kind = what;
    }
    const width = 1 / (Math.max(0, distance) + 0.12) ** 4;
    height += y * width;
    count += width;
  };
  for (const [spotX, spotZ, radius, y] of PADS) take(Math.hypot(x - spotX, z - spotZ) - radius, y, 'pad');
  for (const way of WAYS) {
    let distance = 1e9,
      y = 0;
    for (let i = 1; i < way.p.length; i++) {
      const [away, along] = segd(x, z, way.p[i - 1], way.p[i]);
      if (away < distance) {
        distance = away;
        y = lerp(way.p[i - 1][2], way.p[i][2], along);
      }
    }
    take(distance - way.w, y, way.kind);
  }
  for (const [spotX, spotZ, halfWidth, halfDepth, y, what] of PLOTS) {
    const outsideX = Math.abs(x - spotX) - halfWidth,
      away = Math.abs(z - spotZ) - halfDepth;
    take(Math.max(outsideX, away) < 0 ? Math.max(outsideX, away) : Math.hypot(Math.max(0, outsideX), Math.max(0, away)), y, what);
  }
  const pastPlots = nearest;
  for (const [spotX, spotZ, y] of HILLS) {
    const width = 1 / (Math.hypot(x - spotX, z - spotZ) + 1) ** 4;
    height += y * width;
    count += width;
  }
  return { d: pastPlots, h: height / count, kind };
}

// What the ground of the floors is made of. Every area has one ground throughout, whatever ways and places meet in it, and the land is cut
// along the line where it changes.
const ROUNDS = [
  [150, 0, 12.5, 'sand'],
  [92, 0, 5.5, 'road'],
  [111, -90, 13.5, 'road'],
]; // these round places come before the ways that lead into them
export function paving(x, z, floor = floorAt(x, z)) {
  if (floor.kind === 'paddy') return 'mud';
  for (const [spotX, spotZ, radius, index] of ROUNDS) if (Math.hypot(x - spotX, z - spotZ) < radius) return index;
  if (floor.kind === 'steps' || (floor.kind === 'pad' && x > 170 && x < 182)) return 'stair';
  if (floor.kind === 'track' || (floor.kind === 'pad' && x > 190)) return 'track';
  if (z < -60) return 'road';
  return x > 103 ? 'street' : 'road';
}

// ---------- the shape of the land ----------
export const LOW = -16,
  BROOK = -5.2,
  DEEP = -3.6; // the valley under the hills, the water in the gorge, and below what height somebody is lost
const LAND = [
  [-11, -9],
  [-3, -20],
  [10, -30],
  [36, -31],
  [52, -25],
  [64, -22],
  [80, -20],
  [82, -40],
  [81, -62],
  [88, -80],
  [91, -104],
  [98, -126],
  [124, -126],
  [134, -103],
  [147, -93],
  [167, -78],
  [184, -61],
  [198, -49],
  [209, -43],
  [211, -35.4],
  [226, -30.4],
  [239.5, -22.6],
  [252, -25.5],
  [269, -22.7],
  [279, -28.4],
  [301, -29.4],
  [314, -21.6],
  [348.4, -21.4],
  [348.4, 21.4],
  [314, 21.6],
  [301, 29.4],
  [279, 28.4],
  [269, 22.7],
  [252, 25.5],
  [239.5, 22.6],
  [226, 31.4],
  [208, 34.5],
  [189.6, 29.5],
  [178, 25.5],
  [164, 21],
  [151, 20.5],
  [143, 29],
  [128, 32],
  [110, 31],
  [98, 25],
  [84, 17],
  [66, 21],
  [57, 27],
  [42, 31],
  [22, 34],
  [8, 24],
  [-4, 15],
  [-12, 2],
];
const VALE = [
  [102, -20],
  [98.5, -38],
  [103, -58],
  [118, -68],
  [136, -77],
  [153, -66],
  [168, -50],
  [185, -38],
  [188.7, -30],
  [184.7, -12.5],
  [179, -13],
  [166, -17],
  [150, -20],
  [138, -19],
  [126, -20],
  [112, -20],
]; // the deep valley between the witch's mountain and the town
// metres to the edge of the land
export const shore = (x, z) => Math.min(-signed(x, z, LAND), x > 90 && x < 192 && z < -8 && z > -86 ? signed(x, z, VALE) : 99);
const hash = (x, y) => {
  const sin = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return sin - Math.floor(sin);
};
export const noise = (x, y) => {
  const i = Math.floor(x),
    height = Math.floor(y),
    shareX = step(0, 1, x - i),
    shareY = step(0, 1, y - height);
  return lerp(lerp(hash(i, height), hash(i + 1, height), shareX), lerp(hash(i, height + 1), hash(i + 1, height + 1), shareX), shareY);
};
export const gorge = (x, z) => Math.abs(x - 72 - 1.5 * Math.sin(z / 8)); // how far from the middle of the gorge
export const edge = (x, z) => shore(x, z) + (noise(x / 6, z / 6 + 9) - 0.5) * 2;
export const CLIFF = [3.4, -1.6]; // between these distances from the edge the land falls to the valley
// the rock behind the witch's hut
const peak = (x, z) => 21 * step(0, 7, -111.5 - z + (noise(x / 4, z / 4) - 0.5) * 3 + Math.max(0, Math.abs(x - 111) - 12) * 0.55);
function outside(x, z, floor = floorAt(x, z)) {
  const { d: distance, h: floorHeight } = floor;
  let height = floorHeight;
  if (distance > 0) height += step(0.4, 6, distance) * (noise(x / 13 + 4, z / 13) - 0.4) * 1.5;
  if (z < -106 && z > -140) height += peak(x, z) * step(-0.2, 1.2, distance);
  const fromGorge = gorge(x, z);
  if (fromGorge < 6.4) height = lerp(BROOK - 0.8, height, step(3.2, 5.4, fromGorge));
  const toCliff = edge(x, z);
  return toCliff > CLIFF[0] ? height : toCliff < CLIFF[1] ? LOW : lerp(LOW, height, ((toCliff - CLIFF[1]) / (CLIFF[0] - CLIFF[1])) ** 0.8);
}
export function height(x, z) {
  let scale = 1,
    height = 0;
  for (const zone of ZONES) {
    const fromZone = zoned(x, z, zone);
    if (fromZone >= FOOT[1]) continue;
    const raised = fromZone <= FOOT[0] ? 1 : 1 - (fromZone - FOOT[0]) / (FOOT[1] - FOOT[0]);
    height += scale * raised * zone.h;
    scale *= 1 - raised;
    if (scale < 1e-6) return height;
  }
  return height + scale * outside(x, z);
}

// ---------- the land as triangles ----------
const CELL_SIZE = 1.15,
  minX = -24,
  minZ = -136,
  columns = Math.ceil((376 - minX) / CELL_SIZE),
  rows = Math.ceil((52 - minZ) / CELL_SIZE),
  cornerNo = (i, row) => row * (columns + 1) + i;
export const V = [],
  TRI = [];
const CELL = [];
// The triangles are cut along the edges of the floors and the feet of the castle walls, so that both are straight clean lines.
export const forget = () => {
  for (const list of [V, TRI, CELL]) list.length = 0;
}; // the triangles are worked out again when somebody needs them
export function survey() {
  if (V.length) return;
  const zoneDepths = [];
  for (let row = 0; row <= rows; row++)
    for (let i = 0; i <= columns; i++)
      zoneDepths.push([
        minX + (i + (hash(i, row * 1.7) - 0.5) * 0.45) * CELL_SIZE,
        minZ + (row + (hash(i * 2.3, row) - 0.5) * 0.45) * CELL_SIZE,
      ]);
  const inland = zoneDepths.map(([x, z]) => shore(x, z) > -4),
    lines = [
      { f: (x, z) => floorAt(x, z).d, to: 0 },
      ...ROUNDS.map(([first, second, owner]) => ({ f: (x, z) => Math.hypot(x - first, z - second) - owner, to: 0 })),
      { f: (x, z) => (Math.abs(z) < 13 && Math.abs(x - 103) < 6 ? x - 103 : 9), to: 0 },
      ...ZONES.flatMap(zone => FOOT.map(to => ({ f: (x, z) => zoned(x, z, zone), to }))),
    ];
  let triangles = [];
  for (let row = 0; row < rows; row++)
    for (let i = 0; i < columns; i++) {
      const first = cornerNo(i, row),
        second = cornerNo(i + 1, row),
        third = cornerNo(i + 1, row + 1),
        far = cornerNo(i, row + 1),
        index = row * columns + i;
      for (const corners of hash(i + 0.5, row + 0.5) < 0.5
        ? [
            [first, third, second],
            [first, far, third],
          ]
        : [
            [first, far, second],
            [second, far, third],
          ])
        triangles.push([...corners, index]);
    }
  for (const { f: line, to } of lines) {
    const val = zoneDepths.map(([x, z], i) => (inland[i] ? line(x, z) - to : 9));
    for (const value of val.keys()) if (Math.abs(val[value]) < 0.03) val[value] = 0;
    const cuts = new Map();
    const cut = (first, second) => {
      if (first > second) [first, second] = [second, first];
      const key = first * 1e7 + second;
      if (cuts.has(key)) return cuts.get(key);
      let low = 0,
        high = 1;
      const up = val[second] > val[first],
        startCorner = zoneDepths[first],
        endCorner = zoneDepths[second];
      for (let index = 0; index < 16; index++) {
        const cutA = (low + high) / 2;
        if (line(lerp(startCorner[0], endCorner[0], cutA), lerp(startCorner[1], endCorner[1], cutA)) > to === up) high = cutA;
        else low = cutA;
      }
      const cutA = (low + high) / 2;
      zoneDepths.push([lerp(startCorner[0], endCorner[0], cutA), lerp(startCorner[1], endCorner[1], cutA)]);
      val.push(0);
      inland.push(true);
      cuts.set(key, zoneDepths.length - 1);
      return zoneDepths.length - 1;
    };
    const out = [];
    for (const corners of triangles) {
      const sides = [0, 1, 2].map(i => Math.sign(val[corners[i]])),
        owner = corners[3];
      if (!sides.includes(1) || !sides.includes(-1)) {
        out.push(corners);
        continue;
      }
      if (sides.includes(0)) {
        const index = sides.indexOf(0),
          first = corners[index],
          second = corners[(index + 1) % 3],
          third = corners[(index + 2) % 3],
          cutA = cut(second, third);
        out.push([first, second, cutA, owner], [first, cutA, third, owner]);
        continue;
      }
      const index = sides.findIndex((value, i) => sides[(i + 1) % 3] !== value && sides[(i + 2) % 3] !== value),
        first = corners[index],
        second = corners[(index + 1) % 3],
        third = corners[(index + 2) % 3],
        cutA = cut(first, second),
        cutN = cut(first, third);
      out.push([first, cutA, cutN, owner], [cutA, second, third, owner], [cutA, third, cutN, owner]);
    }
    triangles = out;
  }
  for (const [x, z] of zoneDepths) V.push([x, height(x, z), z]);
  triangles.sort((first, second) => first[3] - second[3]);
  let index = 0;
  for (let third = 0; third < columns * rows; third++) {
    const from = TRI.length;
    while (index < triangles.length && triangles[index][3] === third) {
      const [first, second, distance] = triangles[index++],
        startCorner = V[first],
        endCorner = V[second],
        thirdCorner = V[distance];
      if (
        Math.abs(
          (endCorner[0] - startCorner[0]) * (thirdCorner[2] - startCorner[2]) -
            (endCorner[2] - startCorner[2]) * (thirdCorner[0] - startCorner[0]),
        ) > 1e-5
      )
        TRI.push([first, second, distance]);
    }
    CELL.push([from, TRI.length]);
  }
}
// The triangle at x, z: [height, how level it is, from 0 to 1].
function spot(x, z) {
  survey();
  const height = Math.floor((x - minX) / CELL_SIZE),
    groundHeight = Math.floor((z - minZ) / CELL_SIZE);
  let last = null;
  for (const rowOff of [0, -1, 1])
    for (const columnOff of [0, -1, 1]) {
      const i = height + columnOff,
        row = groundHeight + rowOff;
      if (i < 0 || row < 0 || i >= columns || row >= rows) continue;
      const [from, to] = CELL[row * columns + i];
      for (let triangleNo = from; triangleNo < to; triangleNo++) {
        const [cornerA, cornerB, cornerC] = TRI[triangleNo].map(corner => V[corner]),
          det = (cornerB[2] - cornerC[2]) * (cornerA[0] - cornerC[0]) + (cornerC[0] - cornerB[0]) * (cornerA[2] - cornerC[2]),
          weightA = ((cornerB[2] - cornerC[2]) * (x - cornerC[0]) + (cornerC[0] - cornerB[0]) * (z - cornerC[2])) / det,
          weightB = ((cornerC[2] - cornerA[2]) * (x - cornerC[0]) + (cornerA[0] - cornerC[0]) * (z - cornerC[2])) / det,
          width = 1 - weightA - weightB;
        const on = weightA >= -1e-6 && weightB >= -1e-6 && width >= -1e-6;
        if (on || (!last && weightA >= -0.03 && weightB >= -0.03 && width >= -0.03)) {
          const alongX = cornerB[0] - cornerA[0],
            alongY = cornerB[1] - cornerA[1],
            alongZ = cornerB[2] - cornerA[2],
            acrossX = cornerC[0] - cornerA[0],
            acrossY = cornerC[1] - cornerA[1],
            acrossZ = cornerC[2] - cornerA[2],
            normalX = alongY * acrossZ - alongZ * acrossY,
            normalY = alongZ * acrossX - alongX * acrossZ,
            normalZ = alongX * acrossY - alongY * acrossX;
          last = [
            weightA * cornerA[1] + weightB * cornerB[1] + width * cornerC[1],
            Math.abs(normalY) / Math.hypot(normalX, normalY, normalZ),
          ];
          if (on) return last;
        }
      }
    }
  return last ?? [LOW, 1];
}
export const land = (x, z) => spot(x, z)[0];

// ---------- what is built on it and carries people ----------
// SLABS: [x, z, half along, half across, yaw, height at the near end, at the far end]. Stairs and slopes as well as level floors. Drawn
// from the same numbers in castle-world.js.
export const BRIDGE = { from: 65, to: 79, w: 2.1, y: [3, 4], rise: 1.7, parts: 12 };
const arch = share => lerp(BRIDGE.y[0], BRIDGE.y[1], share) + BRIDGE.rise * Math.sin(Math.PI * share);
export const TOWERS = [
  { at: [131.5, -7], y: 9.2, up: 2.6, half: 1.7, yaw: 0, ramp: 5 },
  { at: [218, -11], y: 17, up: 2.6, half: 1.7, yaw: 0, ramp: 5 },
  { at: [261.6, -10.6], y: 23, up: 2.6, half: 1.7, yaw: 0, ramp: 4.6 },
]; // archers' platforms: solid, with stairs on the far side
export const STAIR = { from: 225, to: 236.7, w: 4, y: [17, 23] };
export const SLABS = [
  ...Array.from({ length: BRIDGE.parts }, (unused, i) => {
    const length = (BRIDGE.to - BRIDGE.from) / BRIDGE.parts,
      share = i / BRIDGE.parts;
    return [BRIDGE.from + length * (i + 0.5), 0, length / 2, BRIDGE.w, 0, arch(share), arch(share + 1 / BRIDGE.parts)];
  }),
  ...TOWERS.flatMap(({ at: [x, z], y, up, half, ramp }) => [
    [x, z, half, half, 0, y + up, y + up],
    [x + half + ramp / 2, z, ramp / 2, 1.1, 0, y + up, y],
  ]),
  [(STAIR.from + STAIR.to) / 2, 0, (STAIR.to - STAIR.from) / 2, STAIR.w, 0, ...STAIR.y],
  [237.6, 0, 0.9, STAIR.w, 0, 23, 23],
  [HUT.at[0], HUT.at[1], HUT.half[0], HUT.half[1], 0, HUT.floor, HUT.floor],
];
// The banks between the rice fields.
export const BANKS = FIELDS.flatMap(([x, z, halfWidth, halfDepth, y]) => [
  [x, z - halfDepth, halfWidth + 0.35, 0.35, 0, y + 0.14, y + 0.14],
  [x, z + halfDepth, halfWidth + 0.35, 0.35, 0, y + 0.14, y + 0.14],
  [x - halfWidth, z, 0.35, halfDepth - 0.35, 0, y + 0.14, y + 0.14],
  [x + halfWidth, z, 0.35, halfDepth - 0.35, 0, y + 0.14, y + 0.14],
]);
SLABS.push(...BANKS);
// Walls and fences that stand by themselves: from a place to a place, or on until the land ends. h: how high.
export const FENCES = [
  {
    style: 'palisade',
    p: [
      [103, -4.6],
      [103, -30],
    ],
    h: 2.8,
  },
  {
    style: 'palisade',
    p: [
      [103, 4.6],
      [103, 15],
    ],
    h: 2.8,
  },
  {
    style: 'palisade',
    p: [
      [127.32, -86.52],
      [121.4, -71.6],
    ],
    h: 2.8,
  },
  {
    style: 'palisade',
    p: [
      [129.68, -92.48],
      [136, -108.4],
    ],
    h: 2.8,
  },
  {
    style: 'white',
    p: [
      [188.4, 14],
      [220.6, 14],
    ],
    h: 2.3,
  },
  {
    style: 'white',
    p: [
      [224.6, 14],
      [236.6, 14],
    ],
    h: 2.3,
  },
];
for (const fence of FENCES) {
  const [start, end] = fence.p,
    count = Math.ceil(Math.hypot(end[0] - start[0], end[1] - start[1]) / 0.25);
  for (let i = 1; i <= count; i++) {
    const x = lerp(start[0], end[0], i / count),
      z = lerp(start[1], end[1], i / count);
    if (!zoneAt(x, z) && edge(x, z) < 1.6) {
      fence.p = [start, [x, z]];
      break;
    }
  }
}
export const slabAt = (x, z) => {
  let best = null;
  for (const [spotX, spotZ, halfWidth, halfDepth, , pitch, lean] of SLABS) {
    const offX = x - spotX;
    if (Math.abs(offX) <= halfWidth && Math.abs(z - spotZ) <= halfDepth) {
      const height = lerp(pitch, lean, (offX / halfWidth + 1) / 2);
      if (best === null || height > best) best = height;
    }
  }
  if (Math.hypot(x - RING.at[0], z - RING.at[1]) < RING.r) best = 10 + RING.up;
  return best;
};
export function ground(x, z) {
  const y = land(x, z),
    slab = slabAt(x, z);
  return slab !== null && slab > y - 0.3 ? slab : y;
}

// ---------- gates ----------
export const doorAt = share => {
  const { strain: strains, push: pushes, swing: swings, slip, wide } = DOOR;
  if (share <= 0) return 0;
  if (share < strains) return 0.004 * Math.max(0, Math.sin(share * 9)) * step(0.5, 1.2, share);
  if (share < strains + pushes) {
    const pushed = (share - strains) / pushes,
      shaken = pushed - (Math.sin(pushed * Math.PI * 8) / (Math.PI * 8)) * 0.75;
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
const barred = (x, z, margin) =>
  GATES.some(
    ({ at: [start, end], dir: [dirX, dirZ], half }) =>
      Math.abs((x - start) * dirX + (z - end) * dirZ) < GATE[0] / 2 + margin &&
      Math.abs((x - start) * dirZ - (z - end) * dirX) < half + margin,
  );
const leaves = (x, z, angle, margin) =>
  [-1, 1].some(side => {
    const cos = Math.cos(angle),
      sin = Math.sin(angle),
      pointX = x - DOOR.x,
      pointZ = DOOR.half - side * z,
      share = clamp(pointX * sin + pointZ * cos, 0, DOOR.long);
    return Math.hypot(pointX - share * sin, pointZ - share * cos) < DOOR.thick / 2 + margin;
  });

// ---------- where one can walk ----------
export const BODY = 0.35,
  STEEP = 0.56,
  TALL = 4; // STEEP: ground less level than this is rock that nobody can stand on (about 56 degrees)
// SOLID: [x, z, radius, null, 0, top] or [x, z, half along, half across, yaw, top]. top: how high it reaches; without it TALL over the
// ground.
const inside = (x, z, margin, y) =>
  SOLID.some(([spotX, spotZ, radius, width, yaw, top]) => {
    const offX = x - spotX,
      offZ = z - spotZ;
    if (Math.abs(offX) > radius + (width || 0) + margin || Math.abs(offZ) > radius + (width || 0) + margin) return false;
    if (y != null && y > (top ?? ground(spotX, spotZ) + TALL) - 0.3) return false;
    if (width == null) return offX * offX + offZ * offZ < (radius + margin) ** 2;
    const cos = Math.cos(yaw * DEGREE),
      sin = Math.sin(yaw * DEGREE),
      offAcross = Math.max(0, Math.abs(offX * cos + offZ * sin) - radius),
      value = Math.max(0, Math.abs(offZ * cos - offX * sin) - width);
    return offAcross * offAcross + value * value < margin * margin;
  });
export const lost = (x, z) =>
  slabAt(x, z) === null &&
  ((edge(x, z) < CLIFF[0] - 0.4 && !ZONES.some(zone => zoned(x, z, zone) < 0.4)) || (gorge(x, z) < 5 && land(x, z) < 1));
// Is this rock too steep to stand on? A steep strip that is only a low step, where two floors meet, doesn't count.
const sheer = (x, z) => {
  const [y, flat] = spot(x, z);
  return (
    flat < STEEP &&
    [
      [0.3, 0],
      [-0.3, 0],
      [0, 0.3],
      [0, -0.3],
    ].some(([offX, offZ]) => Math.abs(land(x + offX, z + offZ) - y) > 0.33)
  );
};
// through: the witch is beaten and her gate open. bare: as if nothing stood there. doors: seconds since the great gate was pushed, or
// nothing.
export function open(x, z, through, bare, doors) {
  if (lost(x, z)) return false;
  if (slabAt(x, z) === null && sheer(x, z)) return false;
  if (!through && barred(x, z, BODY)) return false;
  if (Math.abs(x - DOOR.x) < 4 && leaves(x, z, doorAt(doors ?? -1), BODY)) return false;
  return !!bare || !inside(x, z, BODY, ground(x, z));
}
// For somebody in the air, with their feet at y.
export function bars(x, z, y, through, doors) {
  if (!through && y < ground(x, z) + TALL && barred(x, z, BODY)) return true;
  if (Math.abs(x - DOOR.x) < 4 && leaves(x, z, doorAt(doors ?? -1), BODY)) return true;
  return inside(x, z, BODY, y);
}
export const caveAt = () => ({ r: 99, edge: 0 }),
  rock = () => false;
