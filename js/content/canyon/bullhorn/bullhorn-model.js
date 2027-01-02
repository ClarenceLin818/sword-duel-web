// Bullhorn's body and his log as flat triangles, one group per bone, at a fighter's size (grow it by BODY_SCALE). Metres, [right, up,
// forward]
// from the bone, as in bullhorn-moves.js. The same chunky pieces as the other opponents. Our own design. No drawing here.
import { BODY_SIZES } from './bullhorn-moves.js';
export const PAINT_COLORS = {
  fur: '#93603F',
  fur2: '#774A31',
  cream: '#EED3A8',
  cream2: '#D9B684',
  mane: '#4B2E27',
  mane2: '#5E3B2F',
  horn: '#F5E7C6',
  horn2: '#C9A877',
  tip: '#54423A',
  nose: '#C98274',
  white: '#FFFDF6',
  ink: '#2B2636',
  tongue: '#E5636B',
  gold: '#F4C542',
  gold2: '#C9952B',
  leather: '#6B4330',
  leather2: '#4F3128',
  cloth: '#C22F2B',
  wrap: '#EAD9B0',
  hoof: '#3B3036',
  hoof2: '#524249',
  bark: '#4A342A',
  bark2: '#3B2922',
  bark3: '#584034',
  wood: '#B08A5C',
  wood2: '#8F6B43',
  leaf: '#8CCB52',
  cap: '#E5533D',
};
export const ENRAGED_PAINT = {};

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
// A tube along a list of points, each [x, y, z, radius]: horns, the tail, a ring.
const tube = (line, col, count = 6) =>
  loft(
    line.map(([x, y, z, radius], i) => {
      const before = line[Math.max(0, i - 1)],
        after = line[Math.min(line.length - 1, i + 1)],
        way = [0, 1, 2].map(axis => after[axis] - before[axis]),
        length = Math.hypot(...way),
        across = way.map(value => value / length),
        helper = Math.abs(across[2]) < 0.85 ? [0, 0, 1] : [0, 1, 0],
        crossOf = (along, value) => [
          along[1] * value[2] - along[2] * value[1],
          along[2] * value[0] - along[0] * value[2],
          along[0] * value[1] - along[1] * value[0],
        ],
        along = crossOf(helper, across),
        size = Math.hypot(...along),
        point = along.map(value => value / size),
        index = crossOf(across, point);
      return Array.from({ length: count }, (unused, share) => {
        const angle = ((share + 0.5) / count) * 2 * Math.PI,
          right = Math.cos(angle) * radius,
          sideways = Math.sin(angle) * radius;
        return [
          x + point[0] * right + index[0] * sideways,
          y + point[1] * right + index[1] * sideways,
          z + point[2] * right + index[2] * sideways,
        ];
      });
    }),
    col,
  );
// A shaggy lock of hair from a place to its tip, flat like a leaf.
const lock = (at, to, width, depth, col) =>
  tube(
    [
      [...at, width * 0.8],
      [...at.map((value, axis) => value + (to[axis] - value) * 0.45), width],
      [...to, 0.004],
    ].map(([x, y, z, radius]) => [x, y, z, radius * (depth || 1)]),
    col,
    5,
  );

// ---------- body: a mountain of a chest on short strong legs ----------
part('pelvis');
blob(
  [
    [0.17, 0.16, -0.12],
    [0.25, 0.21, -0.06],
    [0.27, 0.22, 0.06],
    [0.25, 0.2, 0.16],
  ],
  'fur2',
);
blob(
  [
    [0.275, 0.225, 0.05],
    [0.29, 0.24, 0.07],
    [0.29, 0.24, 0.14],
    [0.275, 0.225, 0.16],
  ],
  'leather',
);
box(0, 0.105, 0.235, 0.075, 0.06, 0.025, 'gold');
box(0, 0.105, 0.262, 0.042, 0.03, 0.008, 'leather2');
loft(
  [
    [-0.3, 0.085],
    [-0.25, 0.095],
    [0.06, 0.135],
  ].map(([y, width]) => [
    [width, y, 0.225],
    [width, y, 0.255],
    [-width, y, 0.255],
    [-width, y, 0.225],
  ]),
  i => (i ? 'cloth' : 'gold'),
);
loft(
  [
    [-0.28, 0.1],
    [-0.23, 0.108],
    [0.06, 0.15],
  ].map(([y, width]) => [
    [width, y, -0.255],
    [width, y, -0.225],
    [-width, y, -0.225],
    [-width, y, -0.255],
  ]),
  i => (i ? 'cloth' : 'gold'),
);
for (const side of [-1, 1])
  blobAt(
    side * 0.235,
    -0.03,
    0.02,
    [
      [0.045, 0.15, -0.12],
      [0.055, 0.17, -0.09],
      [0.05, 0.17, 0.1],
    ],
    'leather2',
  );
tube(
  [
    [0, 0.0, -0.2, 0.035],
    [0.02, -0.02, -0.33, 0.028],
    [0.05, -0.14, -0.42, 0.024],
    [0.07, -0.27, -0.44, 0.024],
  ],
  'fur',
);
tube(
  [
    [0.068, -0.25, -0.44, 0.03],
    [0.075, -0.33, -0.44, 0.062],
    [0.085, -0.41, -0.43, 0.05],
    [0.095, -0.5, -0.41, 0.006],
  ],
  'mane',
);
part('chest');
blob(
  [
    [0.24, 0.2, -0.06],
    [0.31, 0.25, 0.05],
    [0.4, 0.29, 0.22, 0.01],
    [0.43, 0.28, 0.36, 0],
    [0.33, 0.24, 0.47, 0],
    [0.2, 0.18, 0.54, 0.05],
  ],
  i => (i === 0 ? 'fur2' : 'fur'),
);
blob(
  [
    [0.15, 0.05, -0.05, 0.175],
    [0.2, 0.06, 0.05, 0.215],
    [0.2, 0.05, 0.15, 0.255],
  ],
  'cream',
);
for (const side of [-1, 1])
  blobAt(
    side * 0.165,
    0.27,
    0.265,
    [
      [0.11, 0.03, -0.1],
      [0.155, 0.055, -0.05],
      [0.155, 0.055, 0.06],
      [0.11, 0.03, 0.1],
    ],
    'fur',
  );
// a thick mane round his neck and down his back
blob(
  [
    [0.27, 0.22, 0.38, -0.03],
    [0.34, 0.27, 0.44, -0.03],
    [0.29, 0.25, 0.53, -0.01],
    [0.19, 0.18, 0.58, 0.02],
  ],
  (i, corner) => (corner % 2 ? 'mane' : 'mane2'),
);
for (let i = 0; i < 9; i++) {
  const angle = (i - 4) * 0.4 + Math.PI,
    x = Math.sin(angle),
    z = Math.cos(angle);
  lock([x * 0.27, 0.46, z * 0.22 - 0.03], [x * 0.37, 0.2 - 0.05 * (i % 2), z * 0.33 - 0.04], 0.075, 1, i % 2 ? 'mane' : 'mane2');
}
for (const side of [-1, 1])
  for (let i = 0; i < 2; i++)
    lock(
      [side * (0.12 + i * 0.12), 0.47, 0.2 - 0.06 * i],
      [side * (0.1 + i * 0.15), 0.27 - 0.04 * i, 0.33 - 0.05 * i],
      0.065,
      1,
      i ? 'mane' : 'mane2',
    );
// a leather strap round his neck with a cow bell
box(0, 0.335, 0.335, 0.095, 0.022, 0.018, 'leather');
for (const side of [-1, 1])
  loft(
    [
      [
        [side * 0.09, 0.357, 0.317],
        [side * 0.09, 0.357, 0.353],
        [side * 0.09, 0.313, 0.353],
        [side * 0.09, 0.313, 0.317],
      ],
      [
        [side * 0.25, 0.5, 0.16],
        [side * 0.25, 0.5, 0.2],
        [side * 0.25, 0.455, 0.2],
        [side * 0.25, 0.455, 0.16],
      ],
    ],
    'leather',
  );
{
  const beltRing = (width, y) => [
    [width, y, 0.37 + width * 0.62],
    [-width, y, 0.37 + width * 0.62],
    [-width, y, 0.37 - width * 0.62],
    [width, y, 0.37 - width * 0.62],
  ];
  loft([beltRing(0.085, 0.165), beltRing(0.078, 0.185), beltRing(0.055, 0.285), beltRing(0.035, 0.305)], i => (i === 0 ? 'gold2' : 'gold'));
  box(0, 0.155, 0.37, 0.02, 0.022, 0.02, 'ink');
}
// one shoulder guard of stitched hide, on his left
for (const [y, width] of [
  [0.41, 0.205],
  [0.49, 0.165],
])
  blobAt(
    -0.43,
    y,
    0,
    [
      [width, width * 0.95, -0.07],
      [width * 0.98, width * 0.93, -0.01],
      [width * 0.7, width * 0.68, 0.075],
    ],
    y < 0.45 ? 'leather2' : 'leather',
  );
for (const z of [-0.09, 0, 0.09]) box(-0.585, 0.43, z, 0.012, 0.022, 0.022, 'gold', 0.3);
blobAt(
  0.43,
  0.41,
  0,
  [
    [0.13, 0.13, -0.07],
    [0.175, 0.17, -0.01],
    [0.12, 0.12, 0.07],
  ],
  'fur',
);
// ---------- head: broad brow, long pale muzzle with a ring, horns that sweep out and up ----------
part('head');
blob(
  [
    [0.13, 0.13, -0.1, 0.0],
    [0.19, 0.18, -0.02, 0.02],
    [0.215, 0.2, 0.1, 0.03],
    [0.215, 0.195, 0.24, 0.02],
    [0.185, 0.175, 0.34, 0],
    [0.1, 0.1, 0.39, -0.01],
  ],
  i => (i === 0 ? 'fur2' : 'fur'),
);
loft(
  [
    [0.105, 0.065, -0.075, 0.225],
    [0.16, 0.105, -0.035, 0.255],
    [0.172, 0.115, 0.045, 0.265],
    [0.145, 0.095, 0.125, 0.245],
    [0.09, 0.06, 0.165, 0.215],
  ].map(([width, depth, y, z]) => ring(width, depth, y, 0, z, 10)),
  i => (i === 0 ? 'cream2' : 'cream'),
);
blobAt(
  0,
  0.118,
  0.335,
  [
    [0.085, 0.028, -0.035],
    [0.105, 0.04, -0.005],
    [0.08, 0.03, 0.035],
  ],
  'nose',
);
for (const side of [-1, 1]) disc(side * 0.05, 0.118, 0.368, 0.022, 0.018, 0.01, 'ink', 6);
{
  const sides = 8,
    moustacheAt = i => {
      const angle = (-0.12 + (i / sides) * 1.24) * Math.PI;
      return [Math.cos(angle) * 0.046, 0.082 - Math.sin(angle) * 0.05, 0.378 + 0.02 * Math.max(0, Math.sin(angle)), 0.012];
    };
  for (let i = 0; i < sides; i++) tube([moustacheAt(i), moustacheAt(i + 1)], 'gold', 5);
} // the ring in his nose
for (const side of [-1, 1]) {
  tube(
    [
      [side * 0.13, 0.315, -0.02, 0.07],
      [side * 0.25, 0.335, -0.01, 0.064],
      [side * 0.37, 0.375, 0.03, 0.054],
      [side * 0.45, 0.46, 0.07, 0.041],
      [side * 0.475, 0.56, 0.09, 0.027],
      [side * 0.455, 0.655, 0.09, 0.006],
    ],
    i => (i === 0 ? 'horn2' : i >= 4 ? 'tip' : 'horn'),
    7,
  );
  box(side * 0.305, 0.352, 0.005, 0.016, 0.066, 0.066, 'gold', 0.3); // horns, each with a gold band
  loft(
    [
      [0.17, 0.032, 0.03],
      [0.27, 0.058, 0.042],
      [0.37, 0.045, 0.034],
      [0.44, 0.006, 0.006],
    ].map(([x, height, depth], i) => {
      const y = 0.215 - i * 0.03;
      return [
        [side * x, y + height, -0.02 - depth],
        [side * x, y + height, -0.02 + depth],
        [side * x, y - height, -0.02 + depth],
        [side * x, y - height, -0.02 - depth],
      ];
    }),
    'fur2',
  );
  loft(
    [
      [0.21, 0.026],
      [0.28, 0.036],
      [0.38, 0.012],
    ].map(([x, height], i) => {
      const y = 0.203 - i * 0.03;
      return [
        [side * x, y + height, 0.012],
        [side * x, y + height, 0.03],
        [side * x, y - height, 0.03],
        [side * x, y - height, 0.012],
      ];
    }),
    'nose',
  );
}
// a shaggy fringe between the horns, a tuft under his chin
blob(
  [
    [0.15, 0.15, 0.33, -0.02],
    [0.165, 0.165, 0.37, -0.02],
    [0.09, 0.1, 0.44, -0.03],
  ],
  (i, corner) => (corner % 2 ? 'mane' : 'mane2'),
);
for (let i = 0; i < 5; i++) {
  const up = (i - 2) / 2;
  lock(
    [up * 0.11, 0.415, 0.08],
    [up * 0.155 + (i % 2 ? 0.02 : -0.01), 0.3 + 0.035 * Math.abs(up) - (i % 2 ? 0.0 : 0.022), 0.225],
    0.052,
    1,
    i % 2 ? 'mane2' : 'mane',
  );
}
lock([0, -0.055, 0.225], [0, -0.235, 0.235], 0.062, 1, 'mane');
box(0, -0.135, 0.232, 0.04, 0.016, 0.038, 'gold', 0.3);
part('head', 'eyes');
for (const side of [-1, 1]) disc(side * 0.098, 0.215, 0.196, 0.055, 0.052, 0.04, 'white', 10);
part('head', 'pupils');
for (const side of [-1, 1]) disc(side * 0.086, 0.21, 0.234, 0.023, 0.029, 0.008, 'ink', 8);
part('head', 'brows');
for (const side of [-1, 1])
  loft(
    [0.205, 0.262].map(z => [
      [side * 0.02, 0.232, z],
      [side * 0.17, 0.288, z],
      [side * 0.17, 0.318, z],
      [side * 0.02, 0.268, z],
    ]),
    'mane',
  );
part('head', 'mouth');
disc(0, -0.012, 0.345, 0.078, 0.024, 0.042, 'ink', 8);
disc(0, -0.021, 0.384, 0.044, 0.01, 0.005, 'tongue', 6);
part('head', 'grit');
disc(0, -0.012, 0.345, 0.092, 0.028, 0.042, 'ink', 8);
box(0, -0.012, 0.388, 0.066, 0.014, 0.004, 'horn');
// ---------- limbs ----------
for (const [side, sign] of [
  ['r', 1],
  ['l', -1],
]) {
  part('arm_' + side);
  blob(
    [
      [0.11, 0.11, -0.09],
      [0.165, 0.165, -0.03],
      [0.16, 0.16, 0.13],
      [0.115, 0.115, BODY_SIZES.upper - 0.02],
      [0.1, 0.1, BODY_SIZES.upper + 0.03],
    ],
    'fur',
  );
  if (sign > 0)
    blob(
      [
        [0.15, 0.15, 0.15],
        [0.157, 0.157, 0.17],
        [0.147, 0.147, 0.21],
        [0.135, 0.135, 0.23],
      ],
      'cloth',
    );
  part('fore_' + side);
  blob(
    [
      [0.09, 0.09, -0.04],
      [0.125, 0.125, 0.05],
      [0.135, 0.135, 0.18],
      [0.1, 0.1, 0.35],
    ],
    'fur',
  );
  blob(
    [
      [0.137, 0.137, 0.14],
      [0.15, 0.15, 0.16],
      [0.136, 0.136, 0.29],
      [0.12, 0.12, 0.31],
    ],
    i => (i === 1 ? 'leather' : 'gold2'),
  );
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * 2 * Math.PI;
    lock([Math.sin(angle) * 0.1, 0.03, Math.cos(angle) * 0.1], [Math.sin(angle) * 0.15, -0.05, Math.cos(angle) * 0.15], 0.045, 1, 'fur2');
  } // shaggy elbows
  blob(
    [
      [0.095, 0.095, 0.36],
      [0.125, 0.125, 0.39],
      [0.13, 0.13, 0.47],
      [0.1, 0.1, 0.52],
    ],
    'fur2',
  );
  for (let i = 0; i < 3; i++) box(-0.068 + i * 0.068, 0.45, 0.112, 0.03, 0.052, 0.028, 'hoof2', 0.4);
  part('thigh_' + side);
  blob(
    [
      [0.14, 0.15, -0.05],
      [0.18, 0.19, 0.04],
      [0.165, 0.17, 0.17],
      [0.12, 0.12, BODY_SIZES.thigh + 0.02],
    ],
    'fur',
  );
  part('shin_' + side);
  blob(
    [
      [0.105, 0.11, -0.03],
      [0.115, 0.12, 0.04],
      [0.085, 0.09, BODY_SIZES.shin - 0.06],
      [0.085, 0.085, BODY_SIZES.shin],
    ],
    'fur',
  );
  for (let i = 0; i < 8; i++) {
    const angle = ((i + 0.5) / 8) * 2 * Math.PI,
      x = Math.sin(angle),
      z = Math.cos(angle);
    lock(
      [x * 0.08, 0.12, z * 0.08],
      [x * 0.165, BODY_SIZES.shin + 0.015 - 0.03 * (i % 2), z * 0.175],
      0.062,
      1,
      i % 2 ? 'cream' : 'cream2',
    );
  } // long hair over his hooves
  part('foot_' + side);
  blobAt(
    0,
    -0.045,
    0.03,
    [
      [0.125, 0.15, -0.016],
      [0.12, 0.145, 0.02],
      [0.085, 0.1, 0.095],
    ],
    i => (i ? 'hoof' : 'hoof2'),
  );
  box(0, -0.022, 0.172, 0.012, 0.042, 0.016, 'ink', 0.2); // a cloven hoof
}
// ---------- the log: y along it, towards the thick end; z is the side that is up ----------
{
  const log = BODY_SIZES.log,
    thick = BODY_SIZES.thick,
    sides = 9,
    logRing = (radius, y, rough = 0, x = 0, z = 0) =>
      Array.from({ length: sides }, (unused, index) => {
        const angle = (index / sides) * 2 * Math.PI,
          swell = radius * (1 + rough * Math.sin(index * 2.4 + y * 3));
        return [x + swell * Math.cos(angle), y, z + swell * Math.sin(angle)];
      }),
    bark = (i, corner) => ['bark', 'bark2', 'bark', 'bark3'][(corner * 5 + i * 3) % 4];
  part('log', 'wood');
  loft(
    [
      logRing(0.045, -BODY_SIZES.butt),
      logRing(0.058, -BODY_SIZES.butt + 0.02),
      logRing(0.056, -0.1),
      logRing(0.06, 0.12),
      logRing(0.075, 0.2),
    ],
    (i, corner) => ((corner + i) % 3 ? 'wood' : 'wood2'),
  );
  for (const [across, beltRing] of [
    [-0.36, -0.17],
    [-0.09, 0.09],
  ])
    // the peeled part he holds, wrapped in leather
    loft([logRing(0.06, across), logRing(0.068, across + 0.015), logRing(0.068, beltRing - 0.015), logRing(0.06, beltRing)], 'leather');
  loft(
    [
      logRing(0.085, 0.15, 0.1),
      logRing(0.118, 0.24, 0.1),
      logRing(thick * 0.93, 0.36, 0.07),
      logRing(thick * 0.97, 0.6, 0.07),
      logRing(thick, 0.85, 0.07),
      logRing(thick * 1.03, log - 0.02, 0.07),
      logRing(thick * 0.98, log, 0.07),
    ],
    bark,
  );
  loft([logRing(thick * 0.88, log - 0.005), logRing(thick * 0.86, log + 0.012)], 'wood');
  loft([logRing(thick * 0.62, log + 0.01), logRing(thick * 0.6, log + 0.018)], 'wood2');
  loft([logRing(thick * 0.42, log + 0.016), logRing(thick * 0.4, log + 0.024)], 'wood');
  loft([logRing(thick * 0.18, log + 0.022), logRing(thick * 0.16, log + 0.03)], 'wood2'); // the rings of its cut end
  const stub = (angle, y, radius, length, lean) => {
    const cos = Math.cos(angle),
      sin = Math.sin(angle),
      at = up => [cos * (thick * 0.7 + up), y + up * lean, sin * (thick * 0.7 + up)];
    tube(
      [
        [...at(0), radius * 1.25],
        [...at(length * 0.6), radius],
        [...at(length), radius * 0.95],
      ],
      'bark2',
      6,
    );
    tube(
      [
        [...at(length - 0.002), radius * 0.72],
        [...at(length + 0.01), radius * 0.7],
      ],
      'wood',
      6,
    );
    return at(length);
  };
  stub(-0.5, 0.52, 0.046, 0.15, 0.35);
  stub(2.7, 0.88, 0.038, 0.125, 0.5);
  {
    const place = stub(3.9, 0.44, 0.026, 0.15, 0.6);
    for (const [x, y, z] of [
      [-0.07, 0.1, 0.03],
      [0.03, 0.12, -0.07],
      [-0.09, 0.02, -0.07],
    ])
      lock(place, [place[0] + x, place[1] + y, place[2] + z], 0.034, 1, 'leaf');
  } // branches sawn off, one with a few leaves left
  for (const [y, angle, swell] of [
    [0.74, -1.5, 1],
    [0.67, -1.25, 0.7],
    [0.8, -1.15, 0.55],
  ]) {
    const cos = Math.cos(angle),
      sin = Math.sin(angle),
      at = up => [cos * (thick * 0.9 + up * swell), y, sin * (thick * 0.9 + up * swell)];
    tube(
      [
        [...at(0), 0.02 * swell],
        [...at(0.055), 0.016 * swell],
      ],
      'cream',
      5,
    );
    tube(
      [
        [...at(0.045), 0.05 * swell],
        [...at(0.062), 0.048 * swell],
        [...at(0.09), 0.02 * swell],
      ],
      'cap',
      6,
    );
  }
} // toadstools
export const MODEL_PARTS = parts;
