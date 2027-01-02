// The orc boss's body and axe as flat triangles, one group per bone, at a fighter's size (grow it by BODY_SCALE). Metres, [right, up,
// forward]
// from the bone, as in big-chop-moves.js. The same chunky pieces as Big Toast and the duelists. Our own design. No drawing here.
import { BODY_SIZES } from './big-chop-moves.js';
export const PAINT_COLORS = {
  skin: '#6FA84A',
  skin2: '#588A3B',
  lip: '#4C7833',
  white: '#FFFDF6',
  ink: '#2B2636',
  tusk: '#FFF1CF',
  hair: '#E5533D',
  hair2: '#F08A3C',
  leather: '#7A4B32',
  leather2: '#5A3A2E',
  fur: '#C9A06A',
  fur2: '#A97F4E',
  iron: '#6E7486',
  iron2: '#4B5062',
  gold: '#F4C542',
  cloth: '#A8443A',
  wrap: '#E6CB8E',
  wood: '#8B5A33',
  steel: '#AEB6C6',
  edge: '#EEF2F8',
  tongue: '#E5533D',
};
// What changes on his body once he is furious.
export const ENRAGED_PAINT = { skin: '#D9472B', skin2: '#A92E20', lip: '#8E211A' };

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

// ---------- body: a huge chest over short legs ----------
part('pelvis');
blob(
  [
    [0.19, 0.16, -0.12],
    [0.27, 0.21, -0.06],
    [0.28, 0.22, 0.06],
    [0.26, 0.2, 0.13],
  ],
  'leather2',
);
blob(
  [
    [0.285, 0.225, 0.05],
    [0.3, 0.235, 0.07],
    [0.3, 0.235, 0.13],
    [0.285, 0.225, 0.15],
  ],
  'leather',
);
disc(0, 0.1, 0.225, 0.085, 0.075, 0.05, 'gold', 8);
disc(0, 0.1, 0.27, 0.045, 0.04, 0.02, 'iron2', 6);
box(0, -0.13, 0.2, 0.11, 0.16, 0.025, 'cloth');
box(0, -0.13, -0.21, 0.12, 0.16, 0.025, 'cloth');
for (const side of [-1, 1]) {
  box(side * 0.2, -0.06, 0.17, 0.065, 0.11, 0.03, 'fur2');
  box(side * 0.27, -0.06, 0, 0.03, 0.11, 0.1, 'fur2');
}
part('chest');
blob(
  [
    [0.25, 0.2, -0.04],
    [0.31, 0.25, 0.05],
    [0.38, 0.28, 0.22, 0.02],
    [0.4, 0.27, 0.36, 0.02],
    [0.3, 0.22, 0.47],
    [0.18, 0.15, 0.53, 0.02],
  ],
  i => (i === 0 ? 'skin2' : 'skin'),
);
for (const side of [-1, 1]) {
  blobAt(
    side * 0.155,
    0.29,
    0.265,
    [
      [0.1, 0.03, -0.09],
      [0.145, 0.055, -0.045],
      [0.145, 0.055, 0.05],
      [0.1, 0.03, 0.09],
    ],
    'skin',
  );
  box(side * 0.075, 0.09, 0.255, 0.06, 0.035, 0.02, 'skin2');
  box(side * 0.075, 0.01, 0.225, 0.055, 0.03, 0.02, 'skin2');
}
// a strap from his left shoulder to his right hip with an iron ring on it
const strap = along => {
  const x = -0.27 + 0.52 * along,
    y = 0.45 - 0.43 * along,
    z = 0.235 + 0.09 * Math.sin(along * Math.PI);
  return [
    [x + 0.045, y + 0.045, z],
    [x + 0.045, y + 0.045, z + 0.03],
    [x - 0.045, y - 0.045, z + 0.03],
    [x - 0.045, y - 0.045, z],
  ];
};
for (let i = 0; i < 5; i++) loft([strap(i / 5), strap((i + 1) / 5)], 'leather');
{
  const buckle = strap(0.5);
  disc(-0.01, 0.235, buckle[1][2] - 0.005, 0.075, 0.075, 0.035, 'iron', 8);
  disc(-0.01, 0.235, buckle[1][2] + 0.028, 0.035, 0.035, 0.015, 'gold', 6);
}
box(0, 0.24, -0.27, 0.3, 0.045, 0.03, 'leather');
blob(
  [
    [0.22, 0.18, 0.4],
    [0.31, 0.25, 0.45],
    [0.27, 0.22, 0.53],
    [0.17, 0.14, 0.56],
  ],
  (i, corner) => (corner % 2 ? 'fur' : 'fur2'),
);
// one iron shoulder plate with blunt studs, on his left
for (const [y, width] of [
  [0.42, 0.2],
  [0.5, 0.16],
])
  blobAt(
    -0.4,
    y,
    0,
    [
      [width, width * 0.95, -0.07],
      [width * 0.98, width * 0.93, -0.01],
      [width * 0.72, width * 0.7, 0.075],
    ],
    y < 0.45 ? 'iron2' : 'iron',
  );
for (const [x, z] of [
  [-0.4, 0],
  [-0.5, 0.07],
  [-0.5, -0.07],
])
  cone(x, 0.555 - (x < -0.45 ? 0.03 : 0), z, 0.042, 0.13, 'tusk', 6);
blobAt(
  0.4,
  0.42,
  0,
  [
    [0.13, 0.13, -0.07],
    [0.17, 0.17, -0.01],
    [0.12, 0.12, 0.07],
  ],
  (i, corner) => (corner % 2 ? 'fur' : 'fur2'),
);
// ---------- head: low brow, big jaw, tusks and the mohawk ----------
part('head');
blob(
  [
    [0.13, 0.12, -0.06, 0.04],
    [0.215, 0.2, -0.01, 0.05],
    [0.235, 0.215, 0.09, 0.05],
    [0.215, 0.2, 0.2, 0.02],
    [0.205, 0.195, 0.3, 0],
    [0.15, 0.15, 0.38, -0.01],
    [0.07, 0.07, 0.41, -0.01],
  ],
  i => (i === 0 ? 'skin2' : 'skin'),
);
box(0, 0.265, 0.205, 0.175, 0.035, 0.045, 'skin2', 0.4);
blobAt(
  0,
  0.165,
  0.245,
  [
    [0.045, 0.035, -0.04],
    [0.065, 0.055, -0.015],
    [0.04, 0.03, 0.05],
  ],
  'skin2',
);
box(0, 0.015, 0.235, 0.165, 0.055, 0.055, 'skin', 0.45);
for (const side of [-1, 1]) {
  loft(
    [
      [0.2, 0.05, 0.06],
      [0.3, 0.035, 0.045],
      [0.4, 0.012, 0.012],
    ].map(([x, height, ahead], i) => [
      [side * x, 0.2 + i * 0.035 + height, -ahead],
      [side * x, 0.2 + i * 0.035 + height, ahead],
      [side * x, 0.2 + i * 0.035 - height, ahead],
      [side * x, 0.2 + i * 0.035 - height, -ahead],
    ]),
    'skin2',
  );
  loft(
    [
      [0.036, 0.03],
      [0.04, 0.09],
      [0.028, 0.15],
      [0.006, 0.21],
    ].map(([radius, y], i) =>
      ring(radius, radius, y, side * (0.115 + [0, 0.012, 0.016, 0.008][i]), 0.285 + [0, 0.012, 0.012, 0][i], 6, 0.5, 0),
    ),
    'tusk',
  );
}
{
  const point = [-0.325, 0.13, 0.045, 0.035];
  box(point[0], point[1], point[2], 0.018, point[3], 0.018, 'gold', 0.3);
} // a ring in his left ear
// a tall crest of chunky tufts from the forehead down to the neck
for (let i = 0; i < 8; i++) {
  const angle = -0.32 + i * 0.265,
    y = 0.21 + 0.2 * Math.cos(angle),
    z = -0.01 - 0.2 * Math.sin(angle),
    height = [0.2, 0.31, 0.38, 0.4, 0.37, 0.31, 0.23, 0.15][i],
    cos = Math.cos(angle + 0.22),
    alongZ = -Math.sin(angle + 0.22),
    plate = (width, length, up) =>
      [
        [width, length],
        [-width, length],
        [-width, -length],
        [width, -length],
      ].map(([x, forward]) => [x, y + cos * up + alongZ * forward, z + alongZ * up - cos * forward]);
  loft([plate(0.048, 0.062, -0.05), plate(0.055, 0.068, height * 0.45), plate(0.022, 0.03, height)], inner =>
    inner ? (i % 2 ? 'hair2' : 'gold') : 'hair',
  );
}
part('head', 'eyes');
for (const side of [-1, 1]) disc(side * 0.092, 0.205, 0.212, 0.052, 0.046, 0.04, 'white', 10);
part('head', 'pupils');
for (const side of [-1, 1]) disc(side * 0.082, 0.203, 0.25, 0.022, 0.028, 0.008, 'ink', 8);
part('head', 'brows');
for (const side of [-1, 1])
  loft(
    [0.215, 0.285].map(z => [
      [side * 0.02, 0.212, z],
      [side * 0.16, 0.262, z],
      [side * 0.16, 0.292, z],
      [side * 0.02, 0.25, z],
    ]),
    'lip',
  );
part('head', 'mouth');
disc(0, 0.085, 0.255, 0.085, 0.03, 0.036, 'ink', 8);
disc(0, 0.072, 0.288, 0.05, 0.012, 0.006, 'tongue', 6);
part('head', 'grit');
disc(0, 0.085, 0.255, 0.095, 0.034, 0.036, 'ink', 8);
box(0, 0.085, 0.292, 0.068, 0.016, 0.004, 'tusk');
// ---------- limbs ----------
for (const [side, sign] of [
  ['r', 1],
  ['l', -1],
]) {
  part('arm_' + side);
  blob(
    [
      [0.1, 0.1, -0.09],
      [0.155, 0.155, -0.03],
      [0.15, 0.15, 0.12],
      [0.105, 0.105, BODY_SIZES.upper - 0.02],
      [0.09, 0.09, BODY_SIZES.upper + 0.03],
    ],
    'skin',
  );
  if (sign > 0)
    blob(
      [
        [0.14, 0.14, 0.13],
        [0.147, 0.147, 0.15],
        [0.14, 0.14, 0.19],
        [0.128, 0.128, 0.21],
      ],
      'wrap',
    );
  part('fore_' + side);
  blob(
    [
      [0.08, 0.08, -0.04],
      [0.115, 0.115, 0.05],
      [0.125, 0.125, 0.17],
      [0.095, 0.095, 0.32],
    ],
    'skin',
  );
  blob(
    [
      [0.128, 0.128, 0.13],
      [0.142, 0.142, 0.15],
      [0.128, 0.128, 0.28],
      [0.11, 0.11, 0.3],
    ],
    i => (i === 1 ? 'leather' : 'iron2'),
  );
  if (sign < 0)
    for (const angle of [0, 1, 2])
      box(Math.sin(angle * 1.1 - 1.1) * 0.13, 0.215, Math.cos(angle * 1.1 - 1.1) * 0.13, 0.028, 0.03, 0.028, 'gold', 0.4);
  blob(
    [
      [0.09, 0.09, 0.32],
      [0.115, 0.115, 0.35],
      [0.12, 0.12, 0.43],
      [0.09, 0.09, 0.48],
    ],
    'skin',
  );
  for (let i = 0; i < 3; i++) box(-0.065 + i * 0.065, 0.41, 0.105, 0.028, 0.05, 0.025, 'skin2', 0.4);
  part('thigh_' + side);
  blob(
    [
      [0.13, 0.14, -0.05],
      [0.165, 0.17, 0.03],
      [0.155, 0.155, 0.15],
      [0.12, 0.12, BODY_SIZES.thigh + 0.02],
    ],
    'leather2',
  );
  part('shin_' + side);
  blob(
    [
      [0.1, 0.1, -0.03],
      [0.115, 0.115, 0.03],
      [0.11, 0.11, BODY_SIZES.shin - 0.04],
      [0.1, 0.1, BODY_SIZES.shin],
    ],
    'leather2',
  );
  blob(
    [
      [0.12, 0.12, 0.08],
      [0.135, 0.135, 0.1],
      [0.13, 0.13, 0.19],
      [0.115, 0.115, 0.21],
    ],
    (i, corner) => (corner % 2 ? 'fur' : 'fur2'),
  );
  part('foot_' + side);
  box(0, -0.042, 0.05, 0.135, 0.018, 0.21, 'ink', 0.2);
  blobAt(
    0,
    0.015,
    0.05,
    [
      [0.12, 0.2, -0.04],
      [0.135, 0.21, -0.01],
      [0.12, 0.18, 0.05],
      [0.08, 0.1, 0.09],
    ],
    'leather',
  );
  blobAt(
    0,
    0.02,
    0.215,
    [
      [0.1, 0.055, -0.045],
      [0.115, 0.065, -0.01],
      [0.085, 0.045, 0.05],
    ],
    'iron',
  );
}
// ---------- the axe: y along the haft, z towards the only edge ----------
part('axe', 'axe');
blob(
  [
    [0.03, 0.03, -BODY_SIZES.butt],
    [0.036, 0.036, -BODY_SIZES.butt + 0.03],
    [0.032, 0.032, 0.3],
    [0.034, 0.034, BODY_SIZES.axe],
  ],
  'wood',
  0,
  6,
);
blob(
  [
    [0.034, 0.034, -BODY_SIZES.butt - 0.07],
    [0.055, 0.055, -BODY_SIZES.butt - 0.05],
    [0.055, 0.055, -BODY_SIZES.butt + 0.02],
    [0.04, 0.04, -BODY_SIZES.butt + 0.04],
  ],
  'iron2',
  0,
  6,
);
blob(
  [
    [0.04, 0.04, -0.12],
    [0.043, 0.043, -0.11],
    [0.043, 0.043, 0.11],
    [0.04, 0.04, 0.12],
  ],
  'cloth',
  0,
  6,
);
blob(
  [
    [0.04, 0.04, -0.42],
    [0.043, 0.043, -0.41],
    [0.043, 0.043, -0.21],
    [0.04, 0.04, -0.2],
  ],
  'cloth',
  0,
  6,
);
{
  const blade = BODY_SIZES.blade,
    half = BODY_SIZES.half,
    edgeAt = BODY_SIZES.edge;
  blob(
    [
      [0.055, 0.075, blade - 0.19],
      [0.075, 0.095, blade - 0.16],
      [0.075, 0.095, blade + 0.16],
      [0.055, 0.075, blade + 0.19],
    ],
    'iron2',
    0,
    8,
  );
  blob(
    [
      [0.036, 0.036, BODY_SIZES.axe - 0.01],
      [0.05, 0.05, BODY_SIZES.axe + 0.02],
      [0.015, 0.015, BODY_SIZES.axe + 0.12],
    ],
    'iron',
    0,
    6,
  );
  // slabs from the haft to the edge: [forward, bottom, top, half thickness]
  const slab = ([z, low, high, width]) => [
    [width, blade + low, z],
    [width, blade + high, z],
    [-width, blade + high, z],
    [-width, blade + low, z],
  ];
  loft(
    [
      [0.06, -0.13, 0.13, 0.06],
      [0.17, -0.17, 0.16, 0.052],
      [0.27, -0.29, 0.24, 0.042],
      [0.35, -0.36, 0.3, 0.032],
    ].map(slab),
    i => (i === 1 ? 'steel' : 'iron'),
  );
  const cut = [-1, -0.55, 0, 0.55, 1],
    edge = cut.map(along => [0, blade + along * half, edgeAt - 0.1 * along * along]); // the curved bright cutting edge
  loft(
    cut.map((along, i) => [
      [0.034, blade + (along * 0.33 - 0.03), 0.335],
      [0, ...edge[i].slice(1)],
      [-0.034, blade + (along * 0.33 - 0.03), 0.335],
    ]),
    'edge',
  );
  loft(
    [
      [-0.07, 0.09, 0.085, 0.055],
      [-0.15, 0.075, 0.07, 0.05],
      [-0.17, 0.055, 0.05, 0.035],
    ].map(([z, across, back, width]) => slab([z, -across, back, width])),
    'iron2',
  ); // a blunt hammer lump behind: only one side cuts
  for (const y of [-0.09, 0.09]) for (const side of [-1, 1]) box(side * 0.078, blade + y, 0, 0.012, 0.025, 0.025, 'gold', 0.3);
}
export const MODEL_PARTS = parts;
