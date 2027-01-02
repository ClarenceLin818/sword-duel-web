// The Mounted Knight's body, his horse and his sword as flat triangles, one group per bone. Metres, [right, up, forward] from the bone, as
// in mounted-moves.js.
// The army's steel, blue and gold and its rising sun come from the Knight (knight-model.js), and so does his whole head with the helmet and
// its plume, which is red here. Our own design. No drawing here.
import { BODY_SIZES } from './mounted-moves.js';
import { MODEL_PARTS as KNIGHT, PAINT_COLORS as ARMY, HEAD } from '../knight/knight-model.js';
export const PAINT_COLORS = {
  ...ARMY,
  coat: '#8A5636',
  coat2: '#744427',
  dark: '#4A2C1E',
  mane: '#35211B',
  mane2: '#4A3026',
  muzzle: '#5E3B2B',
  sock: '#F1E6D3',
  hoof: '#3A2F33',
  steel: '#C9D1DF',
  edge: '#F3F6FB',
  wrap: '#1F3F86',
  quilt: '#F1E6D3',
  plume: '#CF3A34',
  plume2: '#A82A2C',
  plume3: '#E65A4C',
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
// Rings of points, closed at both ends. Every ring has the same number of points, going round the same way.
const loft = outward((rings, col, cap = [1, 1]) => {
  const count = rings[0].length,
    mid = points => [0, 1, 2].map(axis => points.reduce((sum, point) => sum + point[axis], 0) / count),
    pick = (i, side) => (typeof col === 'function' ? col(i, side) : Array.isArray(col) ? col[Math.min(i, col.length - 1)] : col);
  for (let i = 1; i < rings.length; i++)
    for (let side = 0; side < count; side++) {
      const lowerLeft = rings[i - 1][side],
        lowerRight = rings[i - 1][(side + 1) % count],
        upperRight = rings[i][(side + 1) % count],
        upperLeft = rings[i][side],
        sideColour = pick(i - 1, side);
      tri(lowerLeft, lowerRight, upperRight, sideColour);
      tri(lowerLeft, upperRight, upperLeft, sideColour);
    }
  const lowest = rings[0],
    highest = rings.at(-1),
    lowMiddle = mid(lowest),
    highMiddle = mid(highest);
  for (let side = 0; side < count; side++) {
    if (cap[0]) tri(lowMiddle, lowest[(side + 1) % count], lowest[side], pick(0, side));
    if (cap[1]) tri(highMiddle, highest[side], highest[(side + 1) % count], pick(rings.length - 2, side));
  }
});
const round = (width, depth, count = 8) =>
  Array.from({ length: count }, (unused, index) => {
    const angle = ((index + 0.5) / count) * 2 * Math.PI,
      cos = Math.cos(angle),
      sin = Math.sin(angle),
      ahead = 1 / Math.max(Math.abs(cos), Math.abs(sin)) ** 0.55;
    return [width * cos * ahead, depth * sin * ahead];
  });
// A block with soft corners along y: rows of [half width, half depth, y, shift forwards, shift right].
const blob = (rows, col, x = 0, count = 8) =>
  loft(
    rows.map(([width, depth, y, z = 0, offset = 0]) =>
      round(width, depth, count).map(([across, back]) => [x + offset + across, y, z + back]),
    ),
    col,
  );
// The same along z, for the horse's trunk and head: rows of [half width, half height, z, shift up].
const barrel = (rows, col, count = 10) =>
  loft(
    rows.map(([width, height, z, y = 0]) => round(width, height, count).map(([across, back]) => [across, y + back, z])),
    col,
  );
const box = (x, y, z, width, height, depth, col, soft = 0.25) => {
  const edge = Math.min(width, height, depth) * soft;
  loft(
    [
      [width - edge, depth - edge, -height],
      [width, depth, -height + edge],
      [width, depth, height - edge],
      [width - edge, depth - edge, height],
    ].map(([width, depth, up]) => {
      const edge = 0.35;
      return [
        [width, depth * edge],
        [width * 0.7, depth],
        [-width * 0.7, depth],
        [-width, depth * edge],
        [-width, -depth * edge],
        [-width * 0.7, -depth],
        [width * 0.7, -depth],
        [width, -depth * edge],
      ].map(([across, soft]) => [x + across, y + up, z + soft]);
    }),
    col,
  );
};
const cross = (up, value) => [
  up[1] * value[2] - up[2] * value[1],
  up[2] * value[0] - up[0] * value[2],
  up[0] * value[1] - up[1] * value[0],
];
// A tube along a list of points, each [x, y, z, radius].
const tube = (lengths, col, count = 6) =>
  loft(
    lengths.map(([x, y, z, radius], i) => {
      const before = lengths[Math.max(0, i - 1)],
        after = lengths[Math.min(lengths.length - 1, i + 1)],
        way = [0, 1, 2].map(axis => after[axis] - before[axis]),
        length = Math.hypot(...way),
        across = way.map(value => value / length),
        offset = Math.abs(across[2]) < 0.85 ? [0, 0, 1] : [0, 1, 0],
        along = cross(offset, across),
        size = Math.hypot(...along),
        point = along.map(value => value / size),
        index = cross(across, point);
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
const lock = (at, to, width, col) =>
  tube(
    [
      [...at, width * 0.8],
      [...at.map((value, axis) => value + (to[axis] - value) * 0.5), width],
      [...to, 0.006],
    ],
    col,
    5,
  );
// The army's sign, a rising sun, on something flat. at(u, v, o): the place u to the side, v up and o out of the surface.
const sun = (at, radius) => {
  loft(
    [
      [1, 0],
      [0.9, 0.012],
    ].map(([scale, offset]) =>
      Array.from({ length: 9 }, (unused, i) => {
        const angle = (i / 8) * Math.PI;
        return at(Math.cos(angle) * radius * 0.5 * scale, Math.sin(angle) * radius * 0.5 * scale, offset);
      }),
    ),
    'gold',
  );
  for (let i = 0; i < 5; i++) {
    const angle = ((i + 0.5) / 5) * Math.PI,
      cos = Math.cos(angle),
      sin = Math.sin(angle),
      pointAt = (up, width, offset) => at((cos * up - sin * width) * radius, (sin * up + cos * width) * radius, offset);
    loft(
      [0, 0.012].map(offset => [
        pointAt(0.64, 0.12, offset),
        pointAt(1, 0.05, offset),
        pointAt(1, -0.05, offset),
        pointAt(0.64, -0.12, offset),
      ]),
      'gold',
    );
  }
  loft(
    [0, 0.012].map(offset => [
      at(-radius, -0.1 * radius, offset),
      at(radius, -0.1 * radius, offset),
      at(radius, -0.28 * radius, offset),
      at(-radius, -0.28 * radius, offset),
    ]),
    'gold',
  );
};

// ---------- the horse ----------
part('body');
barrel(
  [
    [0.1, 0.12, -0.8, 0.06],
    [0.24, 0.24, -0.74, 0.05],
    [0.31, 0.31, -0.58, 0.04],
    [0.31, 0.31, -0.34, 0.01],
    [0.29, 0.3, -0.05, -0.01],
    [0.3, 0.32, 0.24, -0.01],
    [0.29, 0.33, 0.46, 0.01],
    [0.23, 0.27, 0.62, 0.04],
    [0.12, 0.14, 0.7, 0.06],
  ],
  (i, corner) => (corner >= 5 && corner <= 9 ? 'coat2' : 'coat'),
);
// The blue cloth over its hindquarters and round its chest, with a gold hem: strips that hang from the back down over both sides, wider at
// the bottom.
{
  const drape = (toZ, low, out) => {
    const sides = 10,
      row = (z, width, group) =>
        Array.from({ length: sides + 1 }, (unused, i) => {
          const up = (i / sides) * 2 - 1,
            side = Math.sign(up),
            across = Math.abs(up),
            top = across < 0.45;
          return top
            ? [(up / 0.45) * width * 0.8, 0.375 - 0.1 * (across / 0.45) ** 2 + group, z]
            : [
                side * (width * (0.86 + 0.14 * Math.min(1, (across - 0.45) / 0.2)) + (out * (across - 0.45)) / 0.55 + group),
                0.275 - ((across - 0.45) / 0.55) * (0.275 - low),
                z,
              ];
        });
    // One thin shell: outside, inside and rims. face() turns each triangle to look the way of "to".
    const count = toZ.length - 1,
      outline = toZ.map(([z, width]) => row(z, width, 0.018)),
      inside = toZ.map(([z, width]) => row(z, width, 0));
    const face = (start, end, third, to, col) => {
      const outwards = cross(
        end.map((value, axis) => value - start[axis]),
        third.map((value, axis) => value - start[axis]),
      );
      if (outwards[0] * to[0] + outwards[1] * to[1] + outwards[2] * to[2] < 0) tri(start, third, end, col);
      else tri(start, end, third, col);
    };
    const quad = (first, second, third, fourth, to, col) => {
      face(first, second, third, to, col);
      face(first, third, fourth, to, col);
    };
    for (let row = 0; row < count; row++)
      for (let i = 0; i < sides; i++) {
        const middle = outline[row][i].map((value, axis) => (value + outline[row + 1][i + 1][axis]) / 2),
          to = [middle[0] * 2.5, middle[1] > 0.22 ? 1 : 0, 0];
        quad(
          outline[row][i],
          outline[row][i + 1],
          outline[row + 1][i + 1],
          outline[row + 1][i],
          to,
          i === 0 || i === sides - 1 ? 'gold' : 'cloth',
        );
        quad(
          inside[row][i],
          inside[row][i + 1],
          inside[row + 1][i + 1],
          inside[row + 1][i],
          to.map(value => -value),
          'cloth2',
        );
      }
    for (const [axis, depth] of [
      [0, -1],
      [count, 1],
    ])
      for (let i = 0; i < sides; i++)
        quad(outline[axis][i], outline[axis][i + 1], inside[axis][i + 1], inside[axis][i], [0, 0, depth], 'gold');
    for (const i of [0, sides])
      for (let row = 0; row < count; row++)
        quad(outline[row][i], outline[row + 1][i], inside[row + 1][i], inside[row][i], [0, -1, 0], 'gold2');
  };
  drape(
    [
      [-0.83, 0.21],
      [-0.72, 0.3],
      [-0.54, 0.345],
      [-0.36, 0.345],
      [-0.22, 0.325],
    ],
    -0.36,
    0.07,
  );
  drape(
    [
      [0.22, 0.325],
      [0.36, 0.335],
      [0.52, 0.31],
      [0.66, 0.23],
    ],
    -0.34,
    0.06,
  );
}
for (const side of [-1, 1]) {
  sun((up, value, offset) => [side * (0.383 + offset), 0.0 + value * 1, -0.5 + up * side], 0.115);
} // the army's sun on both sides
// the back of the cloth, over its tail end
loft(
  [
    [0.13, 0.385, -0.805],
    [0.215, 0.3, -0.825],
    [0.24, 0.1, -0.845],
    [0.27, -0.3, -0.9],
    [0.275, -0.36, -0.91],
  ].map(([width, y, z]) => [
    [-width, y, z],
    [width, y, z],
    [width, y, z - 0.02],
    [-width, y, z - 0.02],
  ]),
  ['cloth2', 'cloth2', 'cloth2', 'gold'],
);
// a steel plate on its chest, with a gold rim
barrel(
  [
    [0.275, 0.27, 0.645, -0.02],
    [0.262, 0.26, 0.7, -0.02],
    [0.21, 0.21, 0.775, -0.01],
    [0.13, 0.13, 0.8, 0],
  ],
  ['gold', 'plate', 'plate'],
  10,
);
sun((up, value, offset) => [up, -0.03 + value, 0.803 + offset], 0.115);
// the saddle: quilted cloth, dark leather, a high front and back
box(0, 0.3, -0.08, 0.27, 0.045, 0.27, 'quilt');
box(0, 0.34, -0.08, 0.2, 0.035, 0.22, 'leather');
loft(
  [
    [0.21, 0.32, 0.14],
    [0.19, 0.46, 0.17],
    [0.11, 0.5, 0.18],
  ].map(([width, y, z]) => [
    [-width, y, z - 0.035],
    [width, y, z - 0.035],
    [width, y, z + 0.03],
    [-width, y, z + 0.03],
  ]),
  ['leather', 'gold2'],
);
loft(
  [
    [0.22, 0.32, -0.27],
    [0.21, 0.5, -0.31],
    [0.13, 0.56, -0.325],
  ].map(([width, y, z]) => [
    [-width, y, z - 0.035],
    [width, y, z - 0.035],
    [width, y, z + 0.035],
    [-width, y, z + 0.035],
  ]),
  ['leather', 'gold2'],
);
for (const side of [-1, 1]) {
  box(side * 0.325, 0.0, 0.03, 0.022, 0.24, 0.03, 'leather');
  box(side * 0.395, -0.285, 0.17, 0.055, 0.014, 0.085, 'gold2', 0.3);
  for (const end of [-1, 1]) box(side * 0.395 + end * 0.05, -0.235, 0.17, 0.01, 0.055, 0.018, 'gold2', 0.3);
} // stirrups
part('hneck'); // y along it, z is its throat
loft(
  [
    [0.17, 0.24, -0.1, -0.02],
    [0.165, 0.225, 0.08, -0.01],
    [0.135, 0.175, 0.28, 0],
    [0.115, 0.145, 0.46, 0.01],
    [0.1, 0.12, 0.56, 0.03],
  ].map(([width, depth, y, z]) => round(width, depth, 8).map(([across, back]) => [across, y, z + back])),
  (i, corner) => (corner >= 1 && corner <= 2 ? 'coat2' : 'coat'),
);
for (let i = 0; i < 5; i++) {
  const y = 0.02 + i * 0.115,
    width = 0.178 - i * 0.013,
    depth = 0.225 - i * 0.022;
  loft(
    [
      [1, 0],
      [1.05, 0.1],
      [0.96, 0.125],
    ].map(([group, up]) =>
      Array.from({ length: 7 }, (unused, index) => {
        const angle = (-0.15 + (index / 6) * 1.3) * Math.PI + Math.PI;
        return [Math.cos(angle) * (width * group + 0.012), y + up, -0.005 + Math.sin(angle) * (depth * group + 0.016) + 0.02];
      }),
    ),
    i % 2 ? 'plate2' : 'plate',
  );
} // plates down the back of its neck
for (let i = 0; i < 7; i++) {
  const y = 0.02 + i * 0.09,
    scale = i % 2 ? 1 : -1;
  lock([0, y + 0.05, -0.2 + i * 0.012], [scale * (0.17 + 0.02 * (i % 3)), y - 0.1, -0.13], 0.06, i % 2 ? 'mane' : 'mane2');
  lock([0, y + 0.03, -0.21 + i * 0.012], [0, y + 0.15, -0.31 + i * 0.01], 0.055, i % 2 ? 'mane2' : 'mane');
}
part('hhead'); // z towards its nose
barrel(
  [
    [0.09, 0.12, -0.13, 0],
    [0.135, 0.16, -0.04, 0],
    [0.14, 0.165, 0.08, -0.01],
    [0.112, 0.13, 0.22, -0.02],
    [0.095, 0.105, 0.36, -0.03],
    [0.105, 0.105, 0.46, -0.035],
    [0.07, 0.07, 0.515, -0.04],
  ],
  ['coat', 'coat', 'coat', 'coat', 'muzzle', 'muzzle'],
  10,
);
loft(
  [
    [0.1, 0.145, -0.06],
    [0.108, 0.16, 0.06],
    [0.08, 0.115, 0.22],
    [0.062, 0.082, 0.36],
    [0.035, 0.068, 0.42],
  ].map(([width, y, z]) => [
    [-width, y - 0.05, z],
    [-width * 0.55, y + 0.022, z],
    [width * 0.55, y + 0.022, z],
    [width, y - 0.05, z],
    [width * 0.8, y - 0.075, z],
    [-width * 0.8, y - 0.075, z],
  ]),
  ['plate', 'plate', 'plate', 'plate2'],
); // the steel on its face
loft(
  [
    [0.02, 0.18, 0.055],
    [0.034, 0.195, 0.075],
    [0.02, 0.18, 0.115],
  ].map(([width, y, z]) => [
    [-width, y - 0.03, z],
    [0, y + 0.018, z],
    [width, y - 0.03, z],
  ]),
  'gold',
);
tube(
  [
    [0, 0.17, 0.085, 0.03],
    [0, 0.23, 0.105, 0.022],
    [0, 0.3, 0.125, 0.004],
  ],
  'gold',
  6,
); // a gold boss and a short spike, so that the rider's plume stays the tallest
for (const side of [-1, 1]) {
  loft(
    [
      [0.045, 0.03, 0.12],
      [0.052, 0.034, 0.19],
      [0.026, 0.018, 0.27],
      [0.004, 0.004, 0.31],
    ].map(([width, depth, y]) =>
      round(width, depth, 6).map(([across, back]) => [side * (0.075 + (y - 0.12) * 0.22) + across, y, -0.075 + back]),
    ),
    ['coat', 'coat', 'dark'],
  ); // ears
  box(side * 0.108, -0.045, 0.445, 0.01, 0.022, 0.022, 'ink', 0.4);
  box(side * 0.112, -0.1, 0.3, 0.014, 0.03, 0.03, 'gold', 0.4);
  tube(
    [
      [side * 0.112, -0.09, 0.3, 0.012],
      [side * 0.142, 0.02, 0.12, 0.012],
      [side * 0.125, 0.1, -0.09, 0.012],
    ],
    'leather',
    5,
  );
  box(side * 0.145, 0.045, 0.085, 0.012, 0.012, 0.05, 'dark', 0.3);
} // nostril, bit, bridle, a brow over the eye
for (const [i, x] of [
  [0, 0],
  [1, -0.04],
  [2, 0.04],
])
  lock([x, 0.17, -0.08], [x * 1.9, 0.2 - 0.02 * i, 0.07], 0.045, i ? 'mane2' : 'mane');
lock([0, -0.125, 0.43], [0, -0.19, 0.44], 0.03, 'muzzle');
part('hhead', 'heyes');
for (const side of [-1, 1]) {
  tube(
    [
      [side * 0.12, 0.012, 0.085, 0.044],
      [side * 0.146, 0.012, 0.09, 0.038],
    ],
    'white',
    9,
  );
  tube(
    [
      [side * 0.14, 0.008, 0.098, 0.025],
      [side * 0.154, 0.008, 0.1, 0.021],
    ],
    'ink',
    8,
  );
}
part('tail');
tube(
  [
    [0, -0.03, 0, 0.05],
    [0, 0.1, -0.02, 0.075],
    [0, 0.34, -0.01, 0.105],
    [0, 0.58, 0.02, 0.085],
    [0, 0.78, 0.04, 0.01],
  ],
  (i, corner) => (corner % 2 ? 'mane' : 'mane2'),
  7,
);
tube(
  [
    [0, 0.02, -0.004, 0.082],
    [0, 0.07, -0.008, 0.086],
  ],
  'gold',
  7,
);
for (const side of ['r', 'l']) {
  part('up_f' + side);
  blob(
    [
      [0.085, 0.1, -0.16],
      [0.115, 0.135, -0.04],
      [0.105, 0.115, 0.12],
      [0.078, 0.082, 0.32],
      [0.068, 0.074, BODY_SIZES.upper[0] + 0.02],
    ],
    'coat',
  );
  part('low_f' + side);
  blob(
    [
      [0.074, 0.08, -0.05],
      [0.08, 0.086, 0.01],
      [0.058, 0.064, 0.12],
      [0.056, 0.06, 0.3],
      [0.07, 0.074, BODY_SIZES.lower[0] - 0.02],
    ],
    ['coat', 'coat', 'sock', 'sock'],
  );
  blob(
    [
      [0.078, 0.078, 0.05, 0.018],
      [0.092, 0.09, 0.075, 0.02],
      [0.084, 0.082, 0.22, 0.018],
      [0.066, 0.066, 0.26, 0.014],
    ],
    ['gold', 'plate', 'plate2'],
  ); // a greave
  part('up_h' + side);
  blob(
    [
      [0.1, 0.13, -0.16],
      [0.15, 0.205, -0.05],
      [0.14, 0.19, 0.1],
      [0.095, 0.12, 0.3],
      [0.07, 0.085, BODY_SIZES.upper[1] + 0.02],
    ],
    'coat',
  );
  part('low_h' + side);
  blob(
    [
      [0.066, 0.092, -0.05],
      [0.074, 0.094, 0.01],
      [0.058, 0.066, 0.14],
      [0.056, 0.06, 0.34],
      [0.07, 0.074, BODY_SIZES.lower[1] - 0.02],
    ],
    ['coat', 'coat', 'sock', 'sock'],
  );
  for (const pair of ['f', 'h']) {
    part('low_' + pair + side);
    const lengths = BODY_SIZES.lower[pair === 'f' ? 0 : 1];
    for (let i = 0; i < 7; i++) {
      const angle = ((i + 0.5) / 7) * 2 * Math.PI,
        x = Math.sin(angle),
        z = Math.cos(angle);
      lock([x * 0.05, lengths - 0.13, z * 0.052], [x * 0.112, lengths + 0.025 - 0.02 * (i % 2), z * 0.122], 0.045, 'sock');
    }
    part('hoof_' + pair + side);
    loft(
      [
        [0.088, 0.1, -0.1],
        [0.086, 0.096, -0.07],
        [0.064, 0.072, 0.01],
      ].map(([width, depth, y]) => round(width, depth, 8).map(([across, back]) => [across, y, 0.015 + back])),
      ['plate3', 'hoof'],
    );
  }
}
for (const side of ['r', 'l']) {
  part('rein_' + side);
  loft(
    [0, 1].map(y => [
      [0.01, y, 0.018],
      [-0.01, y, 0.018],
      [-0.01, y, -0.018],
      [0.01, y, -0.018],
    ]),
    'leather',
  );
}

// ---------- the rider ----------
// The Knight's head: from centimetres to his left, backwards and up, to metres to his right, up and forwards.
for (const pose of KNIGHT)
  if (pose.bone === 'head') {
    part('head', pose.group);
    for (let i = 0; i < pose.c.length; i++) {
      for (const axis of [0, 2, 1]) {
        const [x, y, z] = pose.v.slice(i * 9 + axis * 3, i * 9 + axis * 3 + 3);
        currentPart.v.push(-x / 100, (z - HEAD.z) / 100 + 0.245, -y / 100);
      }
      currentPart.c.push(pose.c[i]);
    }
  }
export const EYE_HEIGHT = (HEAD.eyes - HEAD.z) / 100 + 0.245;
part('pelvis');
blob(
  [
    [0.15, 0.13, -0.09],
    [0.185, 0.16, -0.02],
    [0.19, 0.165, 0.08],
    [0.175, 0.155, 0.14],
  ],
  'plate3',
);
for (const side of [-1, 1])
  loft(
    [
      [0.1, 0.13, 0.1],
      [0.13, 0.145, -0.02],
      [0.115, 0.13, -0.1],
    ].map(([width, depth, y]) => round(width * 0.7, depth, 6).map(([across, back]) => [side * 0.15 + across, y, back])),
    ['plate', 'plate2'],
  );
loft(
  [
    [0.1, 0.09, 0.165],
    [0.115, -0.03, 0.185],
    [0.125, -0.12, 0.21],
    [0.125, -0.145, 0.215],
  ].map(([width, y, z]) => [
    [-width, y, z - 0.02],
    [width, y, z - 0.02],
    [width, y, z + 0.01],
    [-width, y, z + 0.01],
  ]),
  ['cloth', 'cloth', 'gold'],
);
part('chest');
blob(
  [
    [0.185, 0.16, -0.02],
    [0.2, 0.17, 0.0],
    [0.2, 0.17, 0.055],
    [0.185, 0.16, 0.075],
  ],
  'leather',
);
box(0, 0.028, 0.17, 0.048, 0.044, 0.018, 'gold');
blob(
  [
    [0.18, 0.15, 0.06],
    [0.215, 0.175, 0.12],
    [0.24, 0.195, 0.25],
    [0.225, 0.175, 0.36],
    [0.15, 0.125, 0.43],
  ],
  ['plate2', 'plate', 'plate', 'plate'],
);
loft(
  [
    [0.105, 0.07, 0.172],
    [0.12, 0.16, 0.196],
    [0.122, 0.27, 0.202],
    [0.108, 0.36, 0.176],
  ].map(([width, y, z]) => [
    [-width, y, z - 0.03],
    [-width * 0.5, y, z + 0.012],
    [width * 0.5, y, z + 0.012],
    [width, y, z - 0.03],
    [width, y, z - 0.06],
    [-width, y, z - 0.06],
  ]),
  'cloth',
);
sun((up, value, offset) => [up, 0.195 + value, 0.212 + offset - 0.1 * Math.abs(up)], 0.08);
blob(
  [
    [0.17, 0.145, 0.355],
    [0.195, 0.165, 0.385],
    [0.165, 0.14, 0.43],
    [0.115, 0.105, 0.475],
  ],
  ['gold2', 'gold', 'plate2'],
);
// a short cape, split over the saddle
for (const [low, high, fromWidth, toWidth, fromZ, toZ, colour] of [
  [0.4, 0.2, 0.19, 0.23, -0.175, -0.245, 'cloth'],
  [0.2, -0.01, 0.23, 0.26, -0.245, -0.325, 'cloth'],
  [-0.01, -0.085, 0.26, 0.28, -0.325, -0.395, 'cloth'],
  [-0.085, -0.115, 0.28, 0.285, -0.395, -0.42, 'gold'],
])
  loft(
    [
      [fromWidth, low, fromZ],
      [toWidth, high, toZ],
    ].map(([width, y, z]) => [
      [-width, y, z + 0.05],
      [-width * 0.5, y, z],
      [width * 0.5, y, z],
      [width, y, z + 0.05],
      [width, y, z + 0.03],
      [width * 0.5, y, z - 0.02],
      [-width * 0.5, y, z - 0.02],
      [-width, y, z + 0.03],
    ]),
    colour,
  );
for (const [side, sign] of [
  ['r', 1],
  ['l', -1],
]) {
  // Bigger shoulders than a foot soldier's: three plates deep, with gold rims.
  part('arm_' + side);
  blob(
    [
      [0.07, 0.07, -0.04],
      [0.082, 0.082, 0.05],
      [0.07, 0.07, BODY_SIZES.arm],
    ],
    'cloth2',
  );
  blob(
    [
      [0.05, 0.05, -0.175],
      [0.125, 0.125, -0.14],
      [0.175, 0.175, -0.06],
      [0.19, 0.19, 0.02],
      [0.196, 0.196, 0.045],
      [0.15, 0.15, 0.05],
    ],
    ['plate', 'plate', 'plate', 'gold', 'gold2'],
    sign * 0.015,
    10,
  );
  blob(
    [
      [0.15, 0.15, 0.04],
      [0.155, 0.155, 0.09],
      [0.15, 0.15, 0.105],
      [0.12, 0.12, 0.11],
    ],
    ['plate2', 'gold2', 'gold2'],
    0,
    10,
  );
  blob(
    [
      [0.128, 0.128, 0.1],
      [0.128, 0.128, 0.15],
      [0.11, 0.11, 0.17],
    ],
    ['plate2', 'gold2'],
    0,
    10,
  );
  part('fore_' + side);
  blob(
    [
      [0.078, 0.078, -0.05],
      [0.096, 0.096, 0],
      [0.076, 0.076, 0.06],
    ],
    'plate2',
  );
  blob(
    [
      [0.07, 0.07, 0.04],
      [0.068, 0.068, BODY_SIZES.fore],
    ],
    'cloth2',
  );
  blob(
    [
      [0.108, 0.108, 0.1],
      [0.116, 0.116, 0.13],
      [0.108, 0.108, 0.155],
      [0.084, 0.084, 0.29],
    ],
    ['gold', 'gold', 'plate'],
  );
  blob(
    [
      [0.066, 0.066, BODY_SIZES.fore - 0.055],
      [0.09, 0.092, BODY_SIZES.fore - 0.02],
      [0.092, 0.094, BODY_SIZES.fore + 0.05],
      [0.066, 0.068, BODY_SIZES.fore + 0.085],
    ],
    'plate2',
  );
  part('thigh_' + side);
  blob(
    [
      [0.105, 0.105, -0.06],
      [0.12, 0.12, 0.05],
      [0.105, 0.105, 0.22],
      [0.085, 0.085, 0.38],
    ],
    'cloth2',
  );
  blob(
    [
      [0.118, 0.125, 0.1],
      [0.13, 0.135, 0.13],
      [0.118, 0.122, 0.27],
      [0.1, 0.1, 0.31],
    ],
    'plate',
  );
  part('shin_' + side);
  blob(
    [
      [0.085, 0.085, -0.08],
      [0.118, 0.118, -0.03],
      [0.12, 0.12, 0.03],
      [0.09, 0.09, 0.08],
    ],
    ['gold', 'gold', 'gold2'],
  );
  blob(
    [
      [0.092, 0.092, 0.05],
      [0.106, 0.106, 0.13],
      [0.1, 0.1, 0.28],
      [0.092, 0.092, 0.4],
    ],
    ['plate', 'plate', 'plate2'],
  );
  part('foot_' + side);
  loft(
    [
      [0.085, 0.1, 0.03, 0.02],
      [0.092, 0.135, -0.02, 0.05],
      [0.092, 0.14, -0.05, 0.055],
    ].map(([width, depth, y, z]) => round(width, depth, 8).map(([across, back]) => [across, y, z + back])),
    ['plate', 'plate2'],
  );
  loft(
    [
      [0.09, 0.138, -0.048, 0.055],
      [0.09, 0.138, -0.066, 0.055],
    ].map(([width, depth, y, z]) => round(width, depth, 8).map(([across, back]) => [across, y, z + back])),
    'ink',
  );
  box(0, 0.0, -0.115, 0.012, 0.012, 0.05, 'gold', 0.3);
}
// ---------- the sword: y along the blade, z the side of the edge ----------
part('sword', 'spear');
{
  const blade = BODY_SIZES.blade,
    bladeLength = BODY_SIZES.blade;
  tube(
    [
      [0, -0.17, 0, 0.02],
      [0, -0.155, 0, 0.038],
      [0, -0.12, 0, 0.038],
      [0, -0.105, 0, 0.02],
    ],
    'gold',
    7,
  );
  tube(
    [
      [0, -0.11, 0, 0.023],
      [0, 0.09, 0, 0.024],
    ],
    'wrap',
    6,
  );
  for (const y of [-0.07, -0.01, 0.05])
    tube(
      [
        [0, y - 0.01, 0, 0.026],
        [0, y, 0, 0.029],
        [0, y + 0.01, 0, 0.026],
      ],
      'gold2',
      6,
    );
  loft(
    [
      [-0.155, 0.115, 0.022],
      [-0.07, 0.09, 0.03],
      [0.07, 0.09, 0.03],
      [0.155, 0.115, 0.022],
    ].map(([z, y, radius]) => [
      [radius, y - 0.02, z],
      [radius, y + 0.02, z],
      [-radius, y + 0.02, z],
      [-radius, y - 0.02, z],
    ]),
    'gold',
  );
  for (const side of [-1, 1])
    loft(
      [
        [0.1, 0.066, 0.019],
        [0.8, 0.056, 0.016],
        [1.22, 0.05, 0.013],
        [blade - 0.09, 0.04, 0.01],
        [blade, 0.003, 0.002],
      ].map(([y, z, share]) => [
        [share, y, 0],
        [share * 0.8, y, side * z * 0.62],
        [0, y, side * z],
        [-share * 0.8, y, side * z * 0.62],
        [-share, y, 0],
      ]),
      side > 0 ? 'edge' : 'steel',
    );
  loft(
    [
      [0.12, 0.013],
      [0.95, 0.008],
    ].map(([y, z]) => [
      [0.0205, y, z],
      [0.0205, y, -z],
      [-0.0205, y, -z],
      [-0.0205, y, z],
    ]),
    'plate2',
  );
}
// ---------- the shield: z out of it ----------
part('shield');
{
  const OUT = [
      [0, -0.38],
      [0.11, -0.28],
      [0.195, -0.14],
      [0.225, 0.04],
      [0.215, 0.22],
      [0.11, 0.255],
      [0, 0.27],
      [-0.11, 0.255],
      [-0.215, 0.22],
      [-0.225, 0.04],
      [-0.195, -0.14],
      [-0.11, -0.28],
    ],
    at = (scale, offset) => OUT.map(([x, y]) => [x * scale, (y + 0.01) * scale - 0.01, offset - 1.1 * x * x * scale * scale]);
  loft([at(0.97, -0.035), at(1, -0.025), at(1, 0), at(0.95, 0.01)], ['leather', 'gold', 'gold']);
  loft([at(0.86, 0), at(0.85, 0.02), at(0.5, 0.038)], 'cloth');
  sun((up, value, offset) => [up, 0.0 + value, 0.034 + offset - 1.0 * up * up], 0.125);
}
export const MODEL_PARTS = parts;
