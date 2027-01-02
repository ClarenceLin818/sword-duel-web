// Scout Island: the shape of the land. What stands where is in isle-places.js. The rules (level-rules.js) and the drawing (isle-world.js)
// both go by this.
// It was made from a drawn picture, so places are given in that. Picture positions are in pixels of the 2000 x 430 version of the picture.
// x goes right and z goes down in it; y is up. One pixel is 0.15 m.
export const K = 0.15,
  at = (pointX, pointY) => [pointX * K, pointY * K];
import { MOBS, FIRES, SPAWN, CANNON, BOSS, CHESTS } from './isle-places.js';
export * from './isle-places.js';
const DEGREE = Math.PI / 180,
  clamp = (x, low, high) => Math.min(high, Math.max(low, x)),
  lerp = (from, to, share) => from + (to - from) * share,
  step = (start, end, x) => {
    x = clamp((x - start) / (end - start), 0, 1);
    return x * x * (3 - 2 * x);
  };

// ---------- the coast ----------
// The picture is cut off at the top and the bottom. Beyond its edges the land ends in a strip of hills and a coast of its own.
const COAST = [
  [0, 130],
  [4, 115],
  [15, 100],
  [65, 75],
  [130, 50],
  [205, 43],
  [235, 33],
  [262, 10],
  [330, 0],
  [370, 22],
  [415, 33],
  [460, 25],
  [530, 27],
  [555, 31],
  [590, 31],
  [640, 20],
  [676, 4],
  [684, -40],
  [730, -88],
  [830, -100],
  [930, -92],
  [1010, -86],
  [1100, -84],
  [1180, -60],
  [1222, 0],
  [1230, 30],
  [1265, 85],
  [1300, 140],
  [1325, 185],
  [1331, 210],
  [1331, 237],
  [1310, 280],
  [1285, 325],
  [1268, 375],
  [1240, 425],
  [1200, 508],
  [1130, 552],
  [1010, 572],
  [880, 566],
  [740, 578],
  [590, 564],
  [450, 548],
  [350, 508],
  [285, 466],
  [225, 430],
  [180, 415],
  [150, 400],
  [130, 396],
  [65, 396],
  [30, 380],
  [5, 350],
  [0, 340],
];
export const coast = COAST.map(([x, y]) => at(x, y));
// Metres from the water's edge: more than 0 on land.
export function shore(x, z) {
  let best = 1e9,
    inside = false;
  const count = coast.length;
  for (let i = 0, row = count - 1; i < count; row = i++) {
    const [startX, startZ] = coast[row],
      [endX, endZ] = coast[i],
      offX = endX - startX,
      offZ = endZ - startZ,
      share = clamp(((x - startX) * offX + (z - startZ) * offZ) / (offX * offX + offZ * offZ), 0, 1);
    best = Math.min(best, Math.hypot(x - startX - offX * share, z - startZ - offZ * share));
    if (startZ > z !== endZ > z && x < ((endX - startX) * (z - startZ)) / (endZ - startZ) + startX) inside = !inside;
  }
  return inside ? best : -best;
}

// ---------- the cave ----------
const OUTLINE = [
  [673, 5],
  [688, 22],
  [695, 45],
  [697, 68],
  [690, 90],
  [684, 99],
  [674, 107],
  [673, 115],
  [677, 121],
  [735, 121],
  [765, 124],
  [820, 118],
  [850, 100],
  [870, 85],
  [895, 55],
  [915, 25],
  [930, 0],
  [925, -25],
  [890, -48],
  [830, -60],
  [760, -58],
  [700, -35],
].map(([x, y]) => at(x, y));
export const CAVE = {
  mid: at(805, 45),
  floor: 9.5,
  wall: 3.2,
  high: 7.2,
  top: 19.6,
  door: { a: Math.atan2(57 - 45, 694 - 805), half: 9.6 * DEGREE, high: 4.7 },
};
export function caveEdge(angle) {
  const [middleX, middleZ] = CAVE.mid,
    cos = Math.cos(angle),
    sin = Math.sin(angle);
  let far = 0;
  OUTLINE.forEach((point, i) => {
    const nextCorner = OUTLINE[(i + 1) % OUTLINE.length],
      sideX = nextCorner[0] - point[0],
      sideZ = nextCorner[1] - point[1],
      det = sideX * sin - sideZ * cos;
    if (Math.abs(det) < 1e-9) return;
    const worldX = point[0] - middleX,
      worldZ = point[1] - middleZ,
      outwards = (sideX * worldZ - sideZ * worldX) / det,
      along = (cos * worldZ - sin * worldX) / det;
    if (along >= 0 && along <= 1 && outwards > far) far = outwards;
  });
  return far;
}
export const caveAt = (x, z) => {
  const offX = x - CAVE.mid[0],
    offZ = z - CAVE.mid[1],
    angle = Math.atan2(offZ, offX);
  return { a: angle, r: Math.hypot(offX, offZ), edge: caveEdge(angle) };
};
const turn = (start, end) => Math.atan2(Math.sin(start - end), Math.cos(start - end));
// How high the wall starts over the cave floor in this direction: 0 except over the door.
export const lintel = angle => {
  const offDoor = turn(angle, CAVE.door.a) / CAVE.door.half;
  return Math.abs(offDoor) < 1 ? CAVE.door.high * Math.sqrt(1 - offDoor ** 4) : 0;
};
// How high the inside is, r from the middle.
export const ceiling = scale => CAVE.high * Math.sqrt(Math.max(0, 1 - (scale * 0.8) ** 4));

// ---------- heights ----------
// Flat places with a slope between each two. [from x, to x, height]
const FLATS = [
  [-60, 14, 0.35],
  [70, 215, 1.5],
  [245, 300, 2.3],
  [405, 530, 6],
  [612, 715, 9.5],
  [880, 1015, 14.6],
  [1172, 1400, 23.6],
];
const climb = (pointX, steep) => {
  let height = FLATS[0][2];
  for (let i = 1; i < FLATS.length; i++) {
    let start = FLATS[i - 1][1],
      end = FLATS[i][0];
    if (steep && i > 2) {
      const middle = (start + end) / 2,
        width = (end - start) * 0.16;
      start = middle - width;
      end = middle + width;
    }
    height = lerp(height, FLATS[i][2], step(start, end, pointX));
  }
  return height;
};
export const PATHS = [
  [
    [40, 213],
    [157, 213],
    [300, 215],
    [430, 262],
    [530, 255],
    [620, 215],
    [740, 195],
    [880, 222],
    [905, 260],
    [1000, 290],
    [1060, 235],
    [1200, 205],
  ],
  [
    [620, 215],
    [640, 130],
    [662, 58],
    [700, 58],
  ],
  [
    [190, 200],
    [262, 140],
  ],
];
export function pathDist(pointX, pointY) {
  let nearest = 1e9;
  for (const path of PATHS)
    for (let i = 1; i < path.length; i++) {
      const [startX, startY] = path[i - 1],
        [endX, by] = path[i],
        offX = endX - startX,
        offY = by - startY,
        share = clamp(((pointX - startX) * offX + (pointY - startY) * offY) / (offX * offX + offY * offY), 0, 1);
      nearest = Math.min(nearest, Math.hypot(pointX - startX - offX * share, pointY - startY - offY * share));
    }
  return nearest * K;
}
// Round hills on top of that: [x, y, radius, height]. The ones past the edges of the picture hide where it is cut off.
const HILLS = [
  [350, 452, 70, 1.8],
  [470, 462, 75, 3.0],
  [610, 460, 85, 3.4],
  [770, 468, 85, 3.0],
  [910, 462, 80, 2.6],
  [1030, 460, 70, 1.2],
  [985, -52, 75, 3.6],
  [560, 140, 60, 2.0],
  [375, 120, 55, 1.7],
  [600, 385, 62, 2.6],
  [745, 300, 58, 2.2],
  [840, 390, 60, 2.4],
  [1055, 100, 58, 0.6],
  [1085, 365, 60, 0.4],
  [330, 355, 45, 1.4],
];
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
// Kept level, because fights happen there: every mob, campfire, the start and the cannon.
const LEVEL = [
  ...MOBS.filter(mob => mob.kind !== 'toast').map(mob => [...mob.at, 18]),
  ...FIRES.map(fire => [...fire.at, 52]),
  [...SPAWN.at, 60],
  [...CANNON.at, 66],
  [157, 203, 55],
  [660, 60, 45],
];
export const flatAt = (pointX, pointY) => {
  let flatness = 0;
  for (const [x, y, radius] of LEVEL) flatness = Math.max(flatness, 1 - step(radius, radius * 1.5, Math.hypot(pointX - x, pointY - y)));
  return flatness;
};
// How high the land is without its coast, and how it ends there. high: 0 for a beach to 1 for a cliff. soft: 1 where the south side runs
// down to a beach, however high it is.
function inland(x, z, inCave) {
  const pointX = x / K,
    pointY = z / K;
  const flat = flatAt(pointX, pointY),
    way = step(3, 8, pathDist(pointX, pointY)) * (1 - flat),
    bent = pointX + (noise(pointY / 34 + 3, pointX / 160) - 0.5) * 74 * way + (noise(pointY / 11, 7) - 0.5) * 14 * way,
    base = lerp(climb(pointX, false), climb(bent, true), way);
  let height = base;
  let up = 0;
  for (const [handX, handY, radius, tallness] of HILLS) {
    const distance = Math.hypot(pointX - handX, pointY - handY) / radius;
    if (distance < 1) up = Math.max(up, tallness * (1 - distance * distance) ** 1.2);
  }
  height += up * step(1.5, 6, pathDist(pointX, pointY)) * (1 - flat);
  height += (noise(pointX / 38, pointY / 38) - 0.5) * 1.1 * (1 - flat) * step(1.5, 4, base) * way;
  if (inCave.r < inCave.edge + 2 && inCave.r > inCave.edge - 3) height = Math.min(height, CAVE.floor + 6);
  return { h: height, high: step(3, 8, base), soft: step(300, 400, pointY) * (1 - step(1130, 1215, pointX)) };
}
export function height(x, z) {
  const pointX = x / K,
    offShore = shore(x, z),
    cave = caveAt(x, z);
  if (offShore > 0 && cave.r < cave.edge - 1.55) return CAVE.floor;
  const { h: height, high, soft } = inland(x, z, cave),
    wide = lerp(pointX < 120 ? 6 : 8, lerp(1.7, 22, soft), high);
  if (offShore <= 0) return Math.max(-5, offShore * lerp(0.22, 1.6, high * (1 - soft * 0.8)) - 0.12 * (offShore < 0));
  return Math.max(
    soft > 0.5 && high > 0.5
      ? lerp(clamp(offShore * 0.3, -0.1, 1.1), height, step(3, wide, offShore))
      : lerp(-0.1, height, high > 0.5 ? step(0, wide, offShore + 0.55) : Math.pow(clamp(offShore / wide, 0, 1), 0.8)),
    -0.1,
  );
}

// ---------- the land as triangles ----------
// Worked out the first time someone needs it, because it takes a moment.
const CELL_SIZE = 1.45,
  minX = -14,
  minZ = -24,
  columns = Math.ceil((212 - minX) / CELL_SIZE),
  rows = Math.ceil((98 - minZ) / CELL_SIZE),
  cornerAt = (i, row) => row * (columns + 1) + i;
export const V = [],
  TRI = [];
const CELL = [];
export const forget = () => {
  for (const list of [V, TRI, CELL]) list.length = 0;
}; // the triangles are worked out again when somebody needs them
export function survey() {
  if (V.length) return;
  for (let row = 0; row <= rows; row++)
    for (let i = 0; i <= columns; i++) {
      const x = minX + (i + (hash(i, row * 1.7) - 0.5) * 0.62) * CELL_SIZE,
        z = minZ + (row + (hash(i * 2.3, row) - 0.5) * 0.62) * CELL_SIZE;
      V.push([x, height(x, z), z]);
    }
  for (let row = 0; row < rows; row++)
    for (let i = 0; i < columns; i++) {
      const near = cornerAt(i, row),
        nearRight = cornerAt(i + 1, row),
        farRight = cornerAt(i + 1, row + 1),
        far = cornerAt(i, row + 1),
        triangleNo = TRI.length;
      if (hash(i + 0.5, row + 0.5) < 0.5) TRI.push([near, farRight, nearRight], [near, far, farRight]);
      else TRI.push([near, far, nearRight], [nearRight, far, farRight]);
      CELL.push([triangleNo, triangleNo + 1]);
    }
}
// The height of the land as it is drawn, so that feet stand on it. The step up to the cannon's platform is a slope this wide in metres, or
// nobody could walk up it: keep() in level-rules.js lets nobody step up or down more than 0.4 m at once.
const EDGE = 0.7;
export function ground(x, z) {
  survey();
  const distance = Math.hypot(x - BOSS.at[0] * K, z - BOSS.at[1] * K);
  if (distance < BOSS.beach) return distance < 23 ? BOSS.up : lerp(BOSS.up, 0, (distance - 23) / 4);
  const [middleX, middleZ] = at(...CANNON.at),
    up = 0.55 * clamp(1 - pentagon(x - middleX, z - middleZ) / EDGE, 0, 1),
    height = Math.floor((x - minX) / CELL_SIZE),
    groundHeight = Math.floor((z - minZ) / CELL_SIZE);
  for (const rowOff of [0, -1, 1])
    for (const columnOff of [0, -1, 1]) {
      const i = height + columnOff,
        row = groundHeight + rowOff;
      if (i < 0 || row < 0 || i >= columns || row >= rows) continue;
      for (const triangleNo of CELL[row * columns + i]) {
        const [cornerA, cornerB, cornerC] = TRI[triangleNo].map(corner => V[corner]),
          det = (cornerB[2] - cornerC[2]) * (cornerA[0] - cornerC[0]) + (cornerC[0] - cornerB[0]) * (cornerA[2] - cornerC[2]),
          weightA = ((cornerB[2] - cornerC[2]) * (x - cornerC[0]) + (cornerC[0] - cornerB[0]) * (z - cornerC[2])) / det,
          weightB = ((cornerC[2] - cornerA[2]) * (x - cornerC[0]) + (cornerA[0] - cornerC[0]) * (z - cornerC[2])) / det;
        if (weightA >= -1e-6 && weightB >= -1e-6 && weightA + weightB <= 1 + 1e-6)
          return weightA * cornerA[1] + weightB * cornerB[1] + (1 - weightA - weightB) * cornerC[1] + up;
      }
    }
  return -5;
}
// The stone platform of the cannon, one corner pointing up in the picture: less than 0 on it.
export function pentagon(x, z) {
  let farthest = -1e9;
  for (let scale = 0; scale < 5; scale++) {
    const angle = (72 * scale - 54) * DEGREE,
      count = [Math.cos(angle), Math.sin(angle)];
    farthest = Math.max(farthest, x * count[0] + z * count[1]);
  }
  return farthest - CANNON.r * K * Math.cos(36 * DEGREE);
}
// Trees, rocks, crates, the campfires, the chest and the cannon, all round: [x, z, radius]. isle-world.js draws them.
const SOLID = [
  [37.65, 12.3, 0.45],
  [70.65, 49.95, 0.45],
  [180, 15.9, 0.65],
  [183, 47.55, 0.65],
  [186.45, 29.85, 1.75],
  [47.7, 69.3, 0.48],
  [59.25, 70.5, 0.58],
  [67.8, 73.8, 0.52],
  [81, 71.4, 0.6],
  [91.8, 74.4, 0.56],
  [103.5, 75, 0.6],
  [115.5, 72.9, 0.64],
  [126.75, 75, 0.54],
  [138.75, 73.5, 0.6],
  [151.5, 73.2, 0.54],
  [163.5, 72.9, 0.52],
  [143.25, -7.8, 0.56],
  [152.25, -9.3, 0.6],
  [162.75, -7.8, 0.52],
  [172.5, -5.1, 0.48],
  [108.24, 65.74, 0.5],
  [126.33, 43.43, 0.57],
  [136.96, 15.28, 0.63],
  [62.68, 7.9, 0.5],
  [87.77, 49.7, 0.56],
  [158.76, 18.52, 0.52],
  [170.42, 71.53, 0.56],
  [161.45, -9.81, 0.66],
  [48.16, 41.68, 0.56],
  [62.79, 67.49, 0.48],
  [124.83, 55.41, 0.72],
  [74.24, 75.49, 0.59],
  [94.68, 78.59, 0.75],
  [166.01, 23.82, 0.53],
  [80.34, 19.03, 0.67],
  [48.41, 3.34, 0.74],
  [90.41, 56.92, 0.79],
  [76.31, 33.49, 0.56],
  [178.03, 8.66, 0.69],
  [146.13, 4.18, 0.78],
  [173.76, 49.16, 0.58],
  [132.67, 23.89, 0.58],
  [132, 64.54, 0.78],
  [13.8, 13.8, 0.48],
  [14.7, 14.85, 0.39],
  [29.4, 55.8, 0.48],
  [12.6, 14.85, 0.45],
  [28.2, 57.15, 0.45],
  ...FIRES.map(fire => [...at(...fire.at), 0.62]),
  ...CHESTS.map(chest => [...at(...chest.at), chest.r]),
];
// Has the ground begun to fall towards the sea here, at the top of a cliff? The rock below has small shelves that one could climb down to
// and never leave.
const LIP = 0.45,
  // NICHE: a fold in the last steep bank in the south that one could fall into: from, to, half its width
  NICHE = [[176.2, 71.8], [175.8, 74.7], 1.35];
const niche = (x, z) => {
  const [[startX, startZ], [endX, endZ], radius] = NICHE,
    alongX = endX - startX,
    alongZ = endZ - startZ,
    share = clamp(((x - startX) * alongX + (z - startZ) * alongZ) / (alongX * alongX + alongZ * alongZ), 0, 1);
  return Math.hypot(x - startX - alongX * share, z - startZ - alongZ * share) < radius;
};
function over(x, z, depth, height) {
  if (depth > 4.5) return false;
  const cave = caveAt(x, z);
  if (cave.r < cave.edge + 0.4) return false;
  const length = inland(x, z, cave);
  return length.high > 0.5 && length.soft <= 0.5 && height < length.h - LIP && !(length.soft > 0.05 && height < 3);
} // but the beach goes on a little round the last corner in the south
// Can someone stand here? bare: as if no trees, rocks and the like stood there.
export function open(x, z, bare) {
  const distance = Math.hypot(x - BOSS.at[0] * K, z - BOSS.at[1] * K);
  if (x > 205) return distance < 12;
  const offShore = shore(x, z),
    height = ground(x, z);
  if (height < -0.45 || (height > 4 && offShore < 0.9) || offShore < -3 || over(x, z, offShore, height) || niche(x, z)) return false;
  const cave = caveAt(x, z);
  if (
    cave.r < cave.edge + 0.4 &&
    cave.r > cave.edge - CAVE.wall - 0.5 &&
    Math.abs(turn(cave.a, CAVE.door.a)) * cave.r > CAVE.door.half * cave.edge - 0.75
  )
    return false;
  return !!bare || !SOLID.some(([stoneX, stoneZ, radius]) => Math.hypot(x - stoneX, z - stoneZ) < radius + 0.35);
}
// For someone in the air, with their feet this high: is something here that they can't jump over or on to? The land itself doesn't count.
export const DEEP = -0.6; // whoever comes down lower than this has fallen into the sea
const TALL = 4; // how high the things in SOLID count
export function bars(x, z, y) {
  const cave = caveAt(x, z);
  if (
    y < CAVE.top &&
    cave.r < cave.edge + 0.4 &&
    cave.r > cave.edge - CAVE.wall - 0.5 &&
    Math.abs(turn(cave.a, CAVE.door.a)) * cave.r > CAVE.door.half * cave.edge - 0.75
  )
    return true;
  return SOLID.some(([stoneX, stoneZ, radius]) => Math.hypot(x - stoneX, z - stoneZ) < radius + 0.35 && y < ground(stoneX, stoneZ) + TALL);
}
// Is this point in the rock of the cave? For the camera.
export function rock(x, y, z) {
  const cave = caveAt(x, z);
  if (cave.r > cave.edge + 0.3 || y > CAVE.top) return false;
  const outwards = cave.r / (cave.edge - CAVE.wall - 0.45);
  if (outwards < 1) return y - CAVE.floor > ceiling(outwards) - 0.35;
  const slack = 0.55 / cave.r;
  return y - CAVE.floor >= Math.min(lintel(cave.a - slack), lintel(cave.a + slack)) - 0.3;
}

// ---------- the cannon shot ----------
// load: seconds from climbing in until it fires. fly: seconds in the air. mouth: where the barrel ends, which points up by tilt degrees.
// to: where the player comes down.
export const SHOT = {
  load: 1.0,
  fly: 3.3,
  pull: 11,
  mouth: [188.73, 28.09, 29.85],
  tilt: 42,
  to: [BOSS.at[0] * K - 8.5, BOSS.up, BOSS.at[1] * K],
};
// Where the player is t seconds after the shot, and how fast he moves along and up: [x, y, z, along, up].
export function flight(time) {
  const {
      fly,
      pull,
      mouth: [middleX, middleY, middleZ],
      to,
    } = SHOT,
    share = clamp(time / fly, 0, 1),
    acrossY = (to[1] - middleY + (pull * fly * fly) / 2) / fly;
  return [
    lerp(middleX, to[0], share),
    middleY + acrossY * time - (pull * time * time) / 2,
    lerp(middleZ, to[2], share),
    (to[0] - middleX) / fly,
    acrossY - pull * time,
  ];
}
