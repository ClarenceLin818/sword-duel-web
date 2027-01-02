// The Sumo's body as flat triangles, one group per bone, at a fighter's size (grow it by BODY_SCALE). Metres, [right, up, forward] from the
// bone, as in sumo-moves.js.
// The same chunky pieces as the other opponents. Our own design. No drawing here.
import { BODY_SIZES } from './sumo-moves.js';
export const PAINT_COLORS = {
  skin: '#EDB388',
  skin2: '#D9976C',
  skin3: '#F5C49C',
  blush: '#E5836B',
  hair: '#29242F',
  hair2: '#3B3442',
  tie: '#FFFDF6',
  belt: '#4A3A8C',
  belt2: '#372A6B',
  belt3: '#6351AE',
  gold: '#F4C542',
  white: '#FFFDF6',
  ink: '#2B2636',
  tongue: '#C94F4B',
  tape: '#F3EBDA',
  nail: '#F9D9BC',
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
const tube = (frames, col, count = 6) =>
  loft(
    frames.map(([x, y, z, radius], i) => {
      const before = frames[Math.max(0, i - 1)],
        after = frames[Math.min(frames.length - 1, i + 1)],
        way = [0, 1, 2].map(axis => after[axis] - before[axis]),
        length = Math.hypot(...way),
        across = way.map(value => value / length),
        offset = Math.abs(across[2]) < 0.85 ? [0, 0, 1] : [0, 1, 0],
        crossOf = (along, value) => [
          along[1] * value[2] - along[2] * value[1],
          along[2] * value[0] - along[0] * value[2],
          along[0] * value[1] - along[1] * value[0],
        ],
        along = crossOf(offset, across),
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

// ---------- body: a great round belly on short thick legs, with nothing on but his belt ----------
part('pelvis');
blob(
  [
    [0.17, 0.15, -0.13],
    [0.235, 0.205, -0.07],
    [0.25, 0.22, 0.02],
    [0.245, 0.215, 0.09],
  ],
  'skin2',
);
loft(
  [
    [0.3, 0.285, -0.085],
    [0.33, 0.318, -0.068],
    [0.338, 0.33, 0.04],
    [0.305, 0.295, 0.06],
  ].map(([width, depth, y]) => ring(width, depth, y, 0, 0, 12, 0.5, 0)),
  (i, corner) => (i === 1 && corner % 3 === 0 ? 'belt3' : 'belt'),
); // the belt, wound round him several times
loft(
  [
    [0.268, 0.238, -0.15],
    [0.272, 0.242, -0.06],
  ].map(([width, depth, y]) => ring(width * 0.55, depth * 0.98, y, 0, -0.012, 10, 0.5, 0)),
  'belt2',
);
box(0, 0.0, -0.345, 0.085, 0.07, 0.045, 'belt', 0.35);
box(0, 0.066, -0.35, 0.058, 0.034, 0.034, 'belt3', 0.35); // between the legs, and the big knot at the back
part('apron');
blob(
  [
    [0.07, 0.018, -0.15],
    [0.074, 0.022, -0.02],
    [0.07, 0.026, 0.075],
  ],
  'belt2',
);
for (let i = 0; i < 9; i++) {
  const x = (i - 4) * 0.047,
    length = 0.2 - 0.012 * Math.abs(i - 4),
    z = 0.03 - 0.0045 * (i - 4) ** 2;
  loft(
    [
      [0.0135, -length],
      [0.0125, -0.02],
      [0.0105, 0.05],
    ].map(([width, y]) => ring(width, width, y, x, z, 5)),
    i % 2 ? 'belt3' : 'belt',
  );
  box(x, -length - 0.006, z, 0.015, 0.012, 0.015, 'gold', 0.3);
} // the stiff cords that hang from it
part('belly');
loft(
  [
    [0.16, 0.13, -0.165, 0.1],
    [0.275, 0.245, -0.135, 0.09],
    [0.355, 0.32, -0.065, 0.088],
    [0.388, 0.352, 0.03, 0.08],
    [0.375, 0.335, 0.125, 0.06],
    [0.325, 0.28, 0.215, 0.03],
    [0.22, 0.18, 0.285, 0.0],
  ].map(([width, depth, y, z]) => ring(width, depth, y, 0, z, 14, 0.5, 0)),
  i => (i === 0 ? 'skin2' : i === 3 || i === 2 ? 'skin3' : 'skin'),
);
disc(0, -0.01, 0.424, 0.022, 0.026, 0.01, 'skin2', 7);
part('chest');
loft(
  [
    [0.24, 0.2, 0.02, 0.0],
    [0.29, 0.225, 0.12, 0.0],
    [0.325, 0.225, 0.26, -0.005],
    [0.33, 0.205, 0.36, -0.015],
    [0.255, 0.165, 0.455, -0.02],
    [0.135, 0.125, 0.505, -0.01],
  ].map(([width, depth, y, z]) => ring(width, depth, y, 0, z, 14, 0.5, 0)),
  i => (i === 0 ? 'skin2' : 'skin'),
);
for (const side of [-1, 1]) {
  blobAt(
    side * 0.14,
    0.225,
    0.15,
    [
      [0.085, 0.06, -0.105],
      [0.145, 0.115, -0.07],
      [0.15, 0.11, 0.02],
      [0.095, 0.045, 0.09],
    ],
    'skin3',
  );
  disc(side * 0.165, 0.185, 0.262, 0.02, 0.02, 0.01, 'blush', 7);
} // his chest hangs a little
blobAt(
  0,
  0.32,
  -0.135,
  [
    [0.12, 0.05, -0.16],
    [0.21, 0.075, -0.05],
    [0.21, 0.075, 0.07],
    [0.12, 0.05, 0.14],
  ],
  'skin2',
); // the roll of his back
// ---------- head: round cheeks, no neck to speak of, and a topknot ----------
part('head');
blob(
  [
    [0.15, 0.14, -0.06],
    [0.17, 0.155, -0.01],
    [0.15, 0.14, 0.03],
  ],
  'skin2',
);
loft(
  [
    [0.125, 0.125, -0.03, 0.03],
    [0.185, 0.175, 0.0, 0.026],
    [0.222, 0.202, 0.06, 0.02],
    [0.226, 0.206, 0.125, 0.014],
    [0.206, 0.196, 0.2, 0.004],
    [0.19, 0.188, 0.27, -0.004],
    [0.15, 0.152, 0.33, -0.01],
    [0.07, 0.075, 0.36, -0.012],
  ].map(([width, depth, y, z]) => ring(width, depth, y, 0, z, 16, 0.5, 0)),
  'skin',
); // cheeks wider than his forehead
blobAt(
  0,
  -0.012,
  0.105,
  [
    [0.075, 0.05, -0.03],
    [0.105, 0.075, -0.005],
    [0.09, 0.06, 0.026],
  ],
  'skin3',
); // a second chin
loft(
  [
    [0.21, 0.15, 0.15, -0.075],
    [0.216, 0.196, 0.215, -0.024],
    [0.206, 0.202, 0.268, -0.016],
    [0.17, 0.172, 0.338, -0.018],
    [0.085, 0.09, 0.378, -0.018],
  ]
    .map(([width, depth, y, z]) => ring(width, depth, y, 0, z, 16, 0.5, 0))
    .map((list, i) =>
      list.map(item =>
        i < 2 && item[2] > 0.02 ? [item[0] * 0.95, item[1] + 0.085 * Math.min(1, item[2] / 0.15), Math.min(item[2], 0.15)] : item,
      ),
    ),
  (i, corner) => (corner % 4 === 1 ? 'hair2' : 'hair'),
); // combed back smooth
tube(
  [
    [0, 0.355, -0.135, 0.052],
    [0, 0.408, -0.11, 0.046],
    [0, 0.43, -0.06, 0.04],
  ],
  'hair',
  7,
);
loft([ring(0.05, 0.048, 0.392, 0, -0.118, 8), ring(0.05, 0.048, 0.414, 0, -0.104, 8)], 'tie');
tube(
  [
    [0, 0.428, -0.07, 0.04],
    [0, 0.436, 0.0, 0.046],
    [0, 0.428, 0.066, 0.056],
    [0, 0.42, 0.082, 0.04],
  ],
  'hair2',
  7,
); // the knot: tied at the back and folded forwards over his head
for (const side of [-1, 1]) {
  box(side * 0.218, 0.15, -0.005, 0.018, 0.036, 0.026, 'skin2', 0.4);
  disc(side * 0.142, 0.098, 0.152, 0.04, 0.03, 0.018, 'blush', 9);
}
blobAt(
  0,
  0.14,
  0.208,
  [
    [0.03, 0.018, -0.026],
    [0.04, 0.028, -0.008],
    [0.026, 0.02, 0.022],
  ],
  'skin3',
); // a flat nose
part('head', 'eyes');
for (const side of [-1, 1]) disc(side * 0.08, 0.205, 0.166, 0.046, 0.05, 0.036, 'white', 14);
part('head', 'pupils');
for (const side of [-1, 1]) disc(side * 0.072, 0.202, 0.2, 0.026, 0.03, 0.009, 'ink', 10);
part('head', 'brows');
for (const side of [-1, 1])
  loft(
    [0.176, 0.21].map(z => [
      [side * 0.022, 0.24, z],
      [side * 0.022, 0.266, z],
      [side * 0.14, 0.294, z],
      [side * 0.14, 0.27, z],
    ]),
    'hair',
  );
part('head', 'mouth');
disc(0, 0.07, 0.205, 0.046, 0.018, 0.022, 'ink', 12);
disc(0, 0.062, 0.225, 0.028, 0.008, 0.005, 'tongue', 8);
part('head', 'grit');
disc(0, 0.072, 0.203, 0.064, 0.024, 0.022, 'ink', 12);
for (let i = 0; i < 4; i++) for (const y of [0.081, 0.063]) box((i - 1.5) * 0.027, y, 0.225, 0.0118, 0.0076, 0.004, 'white', 0.2);
// ---------- limbs ----------
for (const [side, sign] of [
  ['r', 1],
  ['l', -1],
]) {
  part('arm_' + side, 'arms');
  blob(
    [
      [0.085, 0.09, -0.075],
      [0.118, 0.12, -0.02],
      [0.122, 0.122, 0.06],
      [0.11, 0.112, 0.17],
      [0.096, 0.098, BODY_SIZES.upper - 0.02],
      [0.075, 0.078, BODY_SIZES.upper + 0.03],
    ],
    i => (i === 0 ? 'skin2' : 'skin'),
  );
  part('fore_' + side, 'arms');
  blob(
    [
      [0.078, 0.08, -0.04],
      [0.098, 0.1, 0.02],
      [0.098, 0.1, 0.09],
      [0.076, 0.078, 0.2],
      [0.068, 0.066, BODY_SIZES.fore - 0.02],
    ],
    'skin',
  );
  if (sign > 0)
    blob(
      [
        [0.074, 0.072, BODY_SIZES.fore - 0.115],
        [0.08, 0.078, BODY_SIZES.fore - 0.105],
        [0.076, 0.074, BODY_SIZES.fore - 0.045],
        [0.07, 0.068, BODY_SIZES.fore - 0.038],
      ],
      'tape',
    ); // one wrist is taped
  part('hand_' + side, 'arms');
  blobAt(
    0,
    0.01,
    0,
    [
      [0.052, 0.03, -0.06],
      [0.074, 0.042, -0.035],
      [0.078, 0.042, 0.025],
      [0.07, 0.034, 0.052],
    ],
    'skin',
  );
  disc(0, 0.005, 0.034, 0.05, 0.04, 0.01, 'skin3', 9);
  tube(
    [
      [-sign * 0.05, -0.03, 0.012, 0.026],
      [-sign * 0.09, 0.006, 0.024, 0.028],
      [-sign * 0.104, 0.046, 0.03, 0.022],
    ],
    'skin',
    6,
  ); // the palm looks forwards
  part('fing_' + side, 'arms');
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.037,
      length = [0.08, 0.096, 0.094, 0.076][sign > 0 ? 3 - i : i];
    tube(
      [
        [x, -0.012, 0, 0.021],
        [x * 1.05, length * 0.5, 0.002, 0.0215],
        [x * 1.1, length, 0.006, 0.016],
      ],
      i % 2 ? 'skin3' : 'skin',
      6,
    );
  }
  part('thigh_' + side);
  blob(
    [
      [0.13, 0.14, -0.09],
      [0.176, 0.186, -0.02],
      [0.176, 0.182, 0.08],
      [0.146, 0.152, 0.19],
      [0.118, 0.122, BODY_SIZES.thigh],
    ],
    i => (i === 0 ? 'skin2' : 'skin'),
  );
  part('shin_' + side);
  blob(
    [
      [0.1, 0.108, -0.045],
      [0.118, 0.124, 0.01],
      [0.126, 0.13, 0.08],
      [0.092, 0.094, 0.17],
      [0.08, 0.084, BODY_SIZES.shin + 0.01],
    ],
    'skin',
  );
  blobAt(
    0,
    -0.005,
    0.085,
    [
      [0.045, 0.022, -0.04],
      [0.062, 0.032, 0],
      [0.045, 0.022, 0.04],
    ],
    'skin3',
  ); // a knee
  part('foot_' + side);
  blobAt(
    0,
    -0.025,
    0.03,
    [
      [0.082, 0.135, -0.035],
      [0.092, 0.145, -0.015],
      [0.082, 0.125, 0.025],
      [0.062, 0.075, 0.06],
    ],
    'skin',
  );
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.034,
      big = (sign > 0 ? i === 0 : i === 4) ? 1.35 : 1;
    box(x, -0.04, 0.172 - 0.01 * Math.abs(i - (sign > 0 ? 0.5 : 3.5)), 0.0165 * big, 0.017 * big, 0.024, 'skin3', 0.35);
  }
}
export const MODEL_PARTS = parts;
