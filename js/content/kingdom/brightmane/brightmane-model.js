// Sir Brightmane's body as flat triangles, one group per bone, at a fighter's size (grow it by BODY_SCALE). Built like big-toast-model.js.
import { BODY_SIZES } from './brightmane-moves.js';
export const PAINT_COLORS = {
  skin: '#F2B98A',
  cheek: '#E58F6E',
  white: '#FFFDF6',
  ink: '#2B2636',
  hair: '#FFC93C',
  hair2: '#E8A21E',
  plate: '#D5DCE8',
  plate2: '#9AA6BC',
  gold: '#F2B632',
  gold2: '#B97A1C',
  cloth: '#2F5FB8',
  cloth2: '#1F3F86',
  leather: '#6B4530',
  stone: '#E9EDF5',
  stone2: '#B4BED0',
  gem: '#FFF0A0',
  halo: '#FFE66B',
};
// What changes on him once he has sworn his vow at half health: his hair and hammer shine.
export const ENRAGED_PAINT = { hair: '#FFF0A0', hair2: '#FFD23C', stone: '#FFF3B8', stone2: '#FFD95E', gem: '#FFFFFF' };

// Turns every triangle of one convex piece outwards.
const outward =
  make =>
  (...options) => {
    const built = currentPart,
      from = built.c.length;
    make(...options);
    const middle = [0, 0, 0],
      corners = (built.c.length - from) * 3;
    for (let i = from * 9; i < built.v.length; i++) middle[i % 3] += built.v[i] / corners;
    for (let i = from; i < built.c.length; i++) {
      const [first, second, third] = [0, 3, 6].map(axis => built.v.slice(i * 9 + axis, i * 9 + axis + 3)),
        toSecond = second.map((value, axis) => value - first[axis]),
        toThird = third.map((value, axis) => value - first[axis]),
        outwards =
          (toSecond[1] * toThird[2] - toSecond[2] * toThird[1]) * (first[0] - middle[0]) +
          (toSecond[2] * toThird[0] - toSecond[0] * toThird[2]) * (first[1] - middle[1]) +
          (toSecond[0] * toThird[1] - toSecond[1] * toThird[0]) * (first[2] - middle[2]);
      if (outwards < 0) built.v.splice(i * 9 + 3, 6, ...third, ...second);
    }
  };
const parts = [];
let currentPart; // P: the part being built
const part = (bone, group = 'body') => {
  currentPart = { bone, group, v: [], c: [] };
  parts.push(currentPart);
};
const tri = (first, second, third, col) => {
  currentPart.v.push(...first, ...second, ...third);
  currentPart.c.push(col);
};
// Rings of points from bottom to top, closed at both ends. Every ring has the same number of points, going round the same way.
const loft = outward((rings, col, cap = [1, 1]) => {
  const count = rings[0].length,
    mid = points => [0, 1, 2].map(axis => points.reduce((sum, point) => sum + point[axis], 0) / count);
  for (let i = 1; i < rings.length; i++)
    for (let side = 0; side < count; side++) {
      const lowerLeft = rings[i - 1][side],
        lowerRight = rings[i - 1][(side + 1) % count],
        upperRight = rings[i][(side + 1) % count],
        upperLeft = rings[i][side],
        sideColour = typeof col === 'function' ? col(i - 1, side) : col;
      tri(lowerLeft, lowerRight, upperRight, sideColour);
      tri(lowerLeft, upperRight, upperLeft, sideColour);
    }
  const lowest = rings[0],
    highest = rings.at(-1),
    lowMiddle = mid(lowest),
    highMiddle = mid(highest),
    lowColour = typeof col === 'function' ? col(0, 0) : col,
    highColour = typeof col === 'function' ? col(rings.length - 2, 0) : col;
  for (let side = 0; side < count; side++) {
    if (cap[0]) tri(lowMiddle, lowest[(side + 1) % count], lowest[side], lowColour);
    if (cap[1]) tri(highMiddle, highest[side], highest[(side + 1) % count], highColour);
  }
});
const ring = (width, depth, y, x = 0, z = 0, count = 8, turn = 0.5, round = 1) =>
  Array.from({ length: count }, (unused, index) => {
    const angle = ((index + turn) / count) * 2 * Math.PI,
      cos = Math.cos(angle),
      sin = Math.sin(angle),
      swell = round === 1 ? 1 / Math.max(Math.abs(cos), Math.abs(sin)) ** 0.55 : 1;
    return [x + width * cos * swell, y, z + depth * sin * swell];
  });
// A block with soft corners: rows of [half width, half depth, height, shift forwards].
const blob = (rows, col, x = 0, count = 8) =>
  loft(
    rows.map(([width, depth, y, z = 0]) => ring(width, depth, y, x, z, count)),
    col,
  );
const box = (x, y, z, width, height, depth, col, soft = 0.25) => {
  const edge = Math.min(width, height, depth) * soft;
  blobAt(
    x,
    y,
    z,
    [
      [width - edge, depth - edge, -height],
      [width, depth, -height + edge],
      [width, depth, height - edge],
      [width - edge, depth - edge, height],
    ],
    col,
  );
};
const blobAt = (x, y, z, rows, col) =>
  loft(
    rows.map(([width, depth, up]) => {
      const cut = 0.35,
        corners = [
          [width, depth * cut],
          [width * cut * 1.6, depth],
          [-width * cut * 1.6, depth],
          [-width, depth * cut],
          [-width, -depth * cut],
          [-width * cut * 1.6, -depth],
          [width * cut * 1.6, -depth],
          [width, -depth * cut],
        ];
      return corners.map(([across, ahead]) => [x + across, y + up, z + ahead]);
    }),
    col,
  );
const disc = outward((x, y, z, width, height, depth, col, count = 10) => {
  const front = [],
    back = [];
  for (let index = 0; index < count; index++) {
    const angle = (index / count) * 2 * Math.PI;
    front.push([x + width * Math.cos(angle) * 0.86, y + height * Math.sin(angle) * 0.86, z + depth]);
    back.push([x + width * Math.cos(angle), y + height * Math.sin(angle), z]);
  }
  for (let index = 0; index < count; index++) {
    const next = (index + 1) % count;
    tri([x, y, z + depth], front[next], front[index], col);
    tri(front[index], front[next], back[next], col);
    tri(front[index], back[next], back[index], col);
  }
}); // a flat button facing forwards
const cone = outward((x, y, z, radius, height, col, count = 5) => {
  for (let index = 0; index < count; index++) {
    const footAt = i => [x + radius * Math.cos((i / count) * 2 * Math.PI), y, z + radius * Math.sin((i / count) * 2 * Math.PI)];
    tri(footAt(index), [x, y + height, z], footAt(index + 1), col);
    tri([x, y - radius * 0.5, z], footAt(index), footAt(index + 1), col);
  }
});

// ---------- body ----------
part('pelvis');
blob(
  [
    [0.17, 0.14, -0.1],
    [0.24, 0.19, -0.06],
    [0.25, 0.2, 0.06],
    [0.23, 0.18, 0.12],
  ],
  'plate2',
);
blob(
  [
    [0.25, 0.2, 0.07],
    [0.265, 0.215, 0.085],
    [0.265, 0.215, 0.125],
    [0.25, 0.2, 0.135],
  ],
  'leather',
);
box(0, 0.105, 0.215, 0.06, 0.05, 0.025, 'gold');
box(0, -0.13, 0.2, 0.1, 0.19, 0.022, 'cloth');
box(0, -0.3, 0.2, 0.1, 0.022, 0.026, 'gold');
box(0, -0.12, -0.2, 0.13, 0.2, 0.022, 'cloth');
for (const side of [-1, 1]) box(side * 0.225, -0.06, 0.02, 0.045, 0.13, 0.15, 'plate');
part('chest');
blob(
  [
    [0.23, 0.18, -0.04],
    [0.27, 0.21, 0.04],
    [0.32, 0.25, 0.24],
    [0.3, 0.23, 0.36],
    [0.19, 0.15, 0.45],
  ],
  i => (i === 0 ? 'plate2' : 'plate'),
);
box(0, 0.17, 0.245, 0.1, 0.2, 0.022, 'cloth');
// a rising sun on his chest, our own sign
disc(0, 0.2, 0.262, 0.062, 0.062, 0.022, 'gold', 8);
for (let i = 0; i < 5; i++) {
  const angle = ((i + 0.5) / 5) * Math.PI,
    x = Math.cos(angle) * 0.098,
    y = 0.2 + Math.sin(angle) * 0.098;
  box(x, y, 0.268, 0.016, 0.016, 0.012, 'gold');
}
blob(
  [
    [0.19, 0.17, 0.37],
    [0.25, 0.22, 0.41],
    [0.22, 0.19, 0.47],
    [0.15, 0.13, 0.52],
  ],
  'gold',
);
// cape, on a bone of its own at his shoulders
part('cape');
loft(
  [
    [-0.86, 0.36, -0.19],
    [-0.54, 0.33, -0.12],
    [-0.19, 0.3, -0.06],
    [0.18, 0.24, 0],
  ].map(([y, width, z]) => [
    [-width, y, z + 0.03],
    [-width * 0.5, y, z - 0.03],
    [width * 0.5, y, z - 0.03],
    [width, y, z + 0.03],
    [width * 0.5, y, z + 0.02],
    [-width * 0.5, y, z + 0.02],
  ]),
  (i, corner) => (i === 0 ? 'gold' : corner % 2 ? 'cloth2' : 'cloth'),
);
// ---------- head ----------
part('head');
{
  const radius = 0.27,
    count = 8;
  loft(
    Array.from({ length: count + 1 }, (unused, i) => {
      const angle = (i / count - 0.5) * Math.PI * 0.985;
      return ring(radius * Math.cos(angle), radius * Math.cos(angle), 0.22 + radius * Math.sin(angle), 0, 0, 16, 0.5, 0);
    }),
    'skin',
  );
}
for (const side of [-1, 1]) disc(side * 0.17, 0.15, 0.17, 0.045, 0.03, 0.04, 'cheek', 8);
// long golden hair: a cap over the skull, locks to his shoulder blades, two in front, and a short beard
blob(
  [
    [0.285, 0.2, 0.2, -0.09],
    [0.31, 0.235, 0.3, -0.07],
    [0.29, 0.25, 0.42, -0.045],
    [0.2, 0.19, 0.51, -0.03],
    [0.07, 0.07, 0.545, -0.02],
  ],
  (i, corner) => (corner % 3 === 0 ? 'hair2' : 'hair'),
  0,
  12,
);
for (const side of [-1, 1])
  loft(
    [
      [0.012, -0.17, 0.17],
      [0.045, -0.08, 0.17],
      [0.052, 0.08, 0.13],
      [0.05, 0.3, 0.1],
      [0.03, 0.42, 0.1],
    ].map(([radius, y, z]) => ring(radius, radius, y, side * 0.265, z, 6)),
    'hair',
  ); // locks beside his face
box(-0.1, 0.445, 0.17, 0.12, 0.035, 0.06, 'hair', 0.4);
box(0.1, 0.455, 0.165, 0.12, 0.035, 0.06, 'hair2', 0.4);
loft(
  [
    [0.03, 0.045, -0.13, 0.17],
    [0.1, 0.07, -0.07, 0.165],
    [0.15, 0.07, 0.02, 0.15],
    [0.17, 0.06, 0.075, 0.14],
  ].map(([width, depth, y, z]) => ring(width, depth, y, 0, z, 8)),
  (i, corner) => (corner % 3 ? 'hair' : 'hair2'),
);
for (const side of [-1, 1]) box(side * 0.055, 0.112, 0.262, 0.055, 0.02, 0.022, 'hair2', 0.4);
part('head', 'eyes');
for (const side of [-1, 1]) disc(side * 0.09, 0.25, 0.205, 0.062, 0.078, 0.066, 'white', 12);
part('head', 'pupils');
for (const side of [-1, 1]) disc(side * 0.08, 0.243, 0.27, 0.03, 0.042, 0.008, 'ink', 8);
part('head', 'brows');
for (const side of [-1, 1])
  loft(
    [0.215, 0.292].map(z => [
      [side * 0.02, 0.3, z],
      [side * 0.02, 0.335, z],
      [side * 0.16, 0.372, z],
      [side * 0.16, 0.337, z],
    ]),
    'hair2',
  );
part('head', 'mouth');
disc(0, 0.066, 0.235, 0.048, 0.018, 0.03, 'ink', 8);
part('head', 'grit');
disc(0, 0.066, 0.235, 0.06, 0.022, 0.03, 'ink', 8);
box(0, 0.067, 0.268, 0.042, 0.011, 0.004, 'white');
// the long locks down his back swing after his head
part('hair');
for (const [x, z, width, length, colour] of [
  [0, -0.25, 0.1, 0.62, 'hair'],
  [-0.15, -0.21, 0.085, 0.56, 'hair2'],
  [0.15, -0.21, 0.085, 0.56, 'hair2'],
  [-0.26, -0.1, 0.07, 0.48, 'hair'],
  [0.26, -0.1, 0.07, 0.48, 'hair'],
])
  loft(
    [
      [width * 0.25, 0.24 - length, z - 0.05],
      [width, 0.24 - length * 0.72, z - 0.04],
      [width * 1.1, 0.24 - length * 0.35, z - 0.02],
      [width * 0.9, 0.3, z],
    ].map(([radius, y, back]) => ring(radius, radius * 0.8, y - 0.3, x, back + 0.12, 6)),
    colour,
  );
// ---------- limbs ----------
for (const [side, sign] of [
  ['r', 1],
  ['l', -1],
]) {
  part('arm_' + side);
  blob(
    [
      [0.09, 0.1, -0.15],
      [0.17, 0.17, -0.1],
      [0.185, 0.185, 0.02],
      [0.165, 0.165, 0.09],
    ],
    i => (i === 2 ? 'gold' : 'plate'),
  );
  blob(
    [
      [0.145, 0.145, 0.07],
      [0.15, 0.15, 0.13],
      [0.125, 0.125, 0.16],
    ],
    'plate2',
  );
  blob(
    [
      [0.072, 0.072, 0.13],
      [0.075, 0.075, BODY_SIZES.upper + 0.02],
    ],
    'cloth2',
  );
  part('fore_' + side);
  blob(
    [
      [0.065, 0.065, -0.03],
      [0.1, 0.1, 0.03],
      [0.105, 0.105, 0.18],
      [0.085, 0.085, 0.24],
    ],
    'plate',
  );
  blob(
    [
      [0.108, 0.108, 0.17],
      [0.115, 0.115, 0.185],
      [0.115, 0.115, 0.215],
      [0.1, 0.1, 0.23],
    ],
    'gold',
  );
  part('stick_' + side);
  box(0, 0, 0, 0.088, 0.078, 0.088, 'plate2', 0.4);
  for (let i = 0; i < 3; i++) box(0, -0.045 + i * 0.045, 0.085, 0.057, 0.019, 0.022, 'plate', 0.3);
  part('thigh_' + side);
  blob(
    [
      [0.105, 0.115, -0.05],
      [0.14, 0.145, 0.02],
      [0.14, 0.145, 0.16],
      [0.12, 0.12, 0.2],
    ],
    'plate',
  );
  blob(
    [
      [0.08, 0.08, 0.17],
      [0.08, 0.08, BODY_SIZES.thigh + 0.02],
    ],
    'cloth2',
  );
  part('shin_' + side);
  blob(
    [
      [0.08, 0.08, -0.05],
      [0.115, 0.125, -0.02],
      [0.115, 0.125, 0.04],
      [0.09, 0.09, 0.07],
    ],
    'gold',
  );
  blob(
    [
      [0.095, 0.095, 0.05],
      [0.11, 0.11, 0.1],
      [0.1, 0.1, BODY_SIZES.shin],
    ],
    'plate',
  );
  part('foot_' + side);
  box(0, -0.04, 0.05, 0.11, 0.02, 0.19, 'plate2', 0.2);
  blobAt(
    0,
    0.005,
    0.05,
    [
      [0.1, 0.175, -0.035],
      [0.11, 0.185, -0.01],
      [0.1, 0.165, 0.045],
      [0.075, 0.1, 0.08],
    ],
    'plate',
  );
  box(0, 0.05, 0.16, 0.055, 0.025, 0.04, 'gold', 0.3);
}
// ---------- hammer: a bone of its own in the right fist, so that it can turn there, a big block with two equal faces ----------
part('hammer', 'wood');
blob(
  [
    [0.026, 0.026, -0.38],
    [0.03, 0.03, -0.36],
    [0.03, 0.03, 0.8],
    [0.026, 0.026, BODY_SIZES.stick],
  ],
  'leather',
  0,
  6,
);
blob(
  [
    [0.03, 0.03, -0.46],
    [0.06, 0.06, -0.42],
    [0.06, 0.06, -0.38],
    [0.035, 0.035, -0.34],
  ],
  'gold',
  0,
  6,
);
for (const y of [-0.13, 0.16, 0.5])
  blob(
    [
      [0.036, 0.036, y - 0.02],
      [0.042, 0.042, y],
      [0.036, 0.036, y + 0.02],
    ],
    'gold2',
    0,
    6,
  );
part('hammer', 'mallow');
{
  const mallow = BODY_SIZES.mallow;
  const slab = (fromZ, toZ, width, height, colour) =>
    loft(
      [fromZ, fromZ + Math.sign(toZ - fromZ) * 0.02, toZ].map((z, i) => {
        const edge = i ? 1 : 0.97;
        return [
          [width * edge, mallow + height * edge * 0.6, z],
          [width * edge * 0.6, mallow + height * edge, z],
          [-width * edge * 0.6, mallow + height * edge, z],
          [-width * edge, mallow + height * edge * 0.6, z],
          [-width * edge, mallow - height * edge * 0.6, z],
          [-width * edge * 0.6, mallow - height * edge, z],
          [width * edge * 0.6, mallow - height * edge, z],
          [width * edge, mallow - height * edge * 0.6, z],
        ];
      }),
      colour,
    );
  slab(-0.17, 0.17, 0.115, 0.135, 'stone2');
  for (const side of [-1, 1]) {
    slab(side * 0.13, side * 0.2, 0.165, 0.185, 'gold');
    slab(side * 0.19, side * 0.34, 0.155, 0.175, 'stone');
    slab(side * 0.33, side * 0.38, 0.115, 0.135, 'stone2');
  }
  blob(
    [
      [0.07, 0.07, mallow + 0.1],
      [0.085, 0.085, mallow + 0.15],
      [0.05, 0.05, mallow + 0.21],
      [0.015, 0.015, mallow + 0.27],
    ],
    'gold',
    0,
    6,
  );
  for (const side of [-1, 1]) {
    const across = side * 0.112;
    loft(
      [
        [across, 0.055],
        [across + side * 0.025, 0.03],
      ].map(([x, radius]) =>
        Array.from({ length: 6 }, (unused, i) => [
          x,
          mallow + radius * Math.cos((i / 6) * 2 * Math.PI),
          radius * Math.sin((i / 6) * 2 * Math.PI),
        ]),
      ),
      'gem',
    );
  }
}
export const MODEL_PARTS = parts;
