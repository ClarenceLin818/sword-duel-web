// The Scoutmaster's body, long dead and mostly bone, as flat triangles, one group per bone, at a fighter's size (grow it by BODY_SCALE).
// Built
// like big-toast-model.js.
import { BODY_SIZES } from './scoutmaster-moves.js';
export const PAINT_COLORS = {
  skin: '#A9B59C',
  skin2: '#75846F',
  hollow: '#39413F',
  rot: '#5E6B52',
  bone: '#E6DFC4',
  bone2: '#BFB491',
  nail: '#3B3A34',
  white: '#F6F1D2',
  ink: '#231F2B',
  throat: '#6E1F2B',
  shirt: '#8A8558',
  shirt2: '#646038',
  shorts: '#45412F',
  belt: '#33261F',
  scarf: '#A83A32',
  scarf2: '#C9A23C',
  hat: '#5F4735',
  hat2: '#443226',
  band: '#8E3029',
  sock: '#CFC6A8',
  sock2: '#A83A32',
  boot: '#40302B',
  sole: '#282024',
  badge: '#2F7F73',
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
const loft = outward((rings, col) => {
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
    tri(lowMiddle, lowest[(side + 1) % count], lowest[side], lowColour);
    tri(highMiddle, highest[side], highest[(side + 1) % count], highColour);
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

// ---------- body ----------
const rod = (start, end, width, col, count = 5) => {
  const way = end.map((second, axis) => second - start[axis]),
    length = Math.hypot(...way),
    y = way.map(second => second / length),
    helper = Math.abs(y[1]) < 0.8 ? [0, 1, 0] : [1, 0, 0],
    cross = (first, second) => [
      first[1] * second[2] - first[2] * second[1],
      first[2] * second[0] - first[0] * second[2],
      first[0] * second[1] - first[1] * second[0],
    ],
    fromX = cross(y, helper),
    size = Math.hypot(...fromX),
    x = fromX.map(second => second / size),
    z = cross(x, y); // a thin bone from a to b
  loft(
    [start, end].map(point =>
      Array.from({ length: count }, (unused, index) => {
        const angle = (index / count) * 2 * Math.PI;
        return point.map((second, axis) => second + width * (Math.cos(angle) * x[axis] + Math.sin(angle) * z[axis]));
      }),
    ),
    col,
  );
};
const knob = (x, y, z, width, col, height = width) =>
  loft(
    [
      [0.45, -1],
      [1, -0.35],
      [1, 0.35],
      [0.45, 1],
    ].map(([scale, up]) => ring(width * scale, width * scale, y + height * up, x, z, 6, 0.5, 0)),
    col,
  ); // the end of a bone
const rag = (x, y, z, width, height, col, seed, side = 0) => {
  const count = 3,
    points = [...Array(count * 2 + 1)].map((unused, i) => [
      (i / (count * 2)) * 2 - 1,
      i % 2 ? -height * (0.55 + 0.45 * Math.abs(Math.sin(seed + i * 2.3))) : -height * 0.12,
    ]),
    // a torn edge of cloth hanging down
    at = ([up, value], face) => (side ? [x + face * side, y + value, z + up * width] : [x + up * width, y + value, z + face]);
  for (let i = 0; i < count * 2; i++)
    for (const face of [0.006, -0.006]) {
      const across = at([points[i][0], 0.02], face),
        back = at([points[i + 1][0], 0.02], face),
        colour = at(points[i + 1], face),
        edge = at(points[i], face);
      if (face > 0) {
        tri(across, back, colour, col);
        tri(across, colour, edge, col);
      } else {
        tri(across, colour, back, col);
        tri(across, edge, colour, col);
      }
    }
};
part('pelvis');
blob(
  [
    [0.1, 0.085, -0.11],
    [0.145, 0.115, -0.07],
    [0.15, 0.12, 0.03],
    [0.135, 0.11, 0.08],
  ],
  'shorts',
);
blob(
  [
    [0.142, 0.117, 0.055],
    [0.148, 0.123, 0.065],
    [0.148, 0.123, 0.095],
    [0.14, 0.115, 0.105],
  ],
  'belt',
);
box(0, 0.08, 0.128, 0.034, 0.024, 0.014, 'scarf2');
for (const side of [-1, 1]) knob(side * 0.105, 0.12, 0.045, 0.034, 'bone2', 0.028); // hip bones over the belt
for (let i = 0; i < 2; i++) knob(0, 0.135 + i * 0.05, -0.045, 0.034, 'bone', 0.022);
part('chest');
for (let i = 0; i < 3; i++) knob(0, -0.055 + i * 0.048, -0.045, 0.033, 'bone', 0.021); // his spine shows where his belly should be
blob(
  [
    [0.07, 0.055, 0.075, -0.01],
    [0.125, 0.09, 0.13],
    [0.15, 0.108, 0.26],
    [0.135, 0.095, 0.36],
  ],
  'hollow',
);
for (const [y, width, depth] of [
  [0.115, 0.118, 0.095],
  [0.17, 0.142, 0.114],
  [0.225, 0.157, 0.125],
  [0.28, 0.16, 0.127],
])
  loft(
    [
      [-0.014, 0.95],
      [-0.007, 1.03],
      [0.007, 1.03],
      [0.014, 0.95],
    ].map(([up, scale]) =>
      ring(width * scale, depth * scale, y + up, 0, 0, 12, 0.5, 0).map(([knuckle, middleJoint, lastJoint]) => [
        knuckle,
        middleJoint - 0.045 * (lastJoint / depth),
        lastJoint,
      ]),
    ),
    'bone',
  ); // ribs, lower in front
loft(
  [
    [0.02, 0.012, 0.085],
    [0.026, 0.014, 0.15],
    [0.03, 0.016, 0.3],
    [0.044, 0.018, 0.345],
  ].map(([width, depth, y]) => ring(width, depth, y, 0, 0.118, 6)),
  'bone',
);
for (const side of [-1, 1]) rod([side * 0.02, 0.352, 0.112], [side * 0.185, 0.382, 0.03], 0.015, 'bone'); // breastbone, collar bones
blob(
  [
    [0.142, 0.06, 0.02, -0.09],
    [0.172, 0.085, 0.1, -0.07],
    [0.186, 0.095, 0.27, -0.055],
    [0.186, 0.11, 0.35, -0.035],
    [0.12, 0.095, 0.41, -0.01],
  ],
  i => (i === 0 ? 'shirt2' : 'shirt'),
); // the shirt is left on his back and shoulders
for (const side of [-1, 1]) {
  loft(
    [
      [0.13, 0.022],
      [0.22, 0.04],
      [0.33, 0.048],
      [0.385, 0.04],
    ].map(([y, width]) => ring(width, 0.014, y, side * (0.176 - width * 0.6), 0.082 + (y - 0.13) * 0.1, 6)),
    'shirt',
  );
  rag(side * 0.15, 0.135, 0.084, 0.03, 0.09, 'shirt2', side + 2);
  rag(side * 0.172, 0.07, -0.06, 0.07, 0.1, 'shirt2', side * 2 + 5, side);
}
rag(0, 0.04, -0.15, 0.13, 0.11, 'shirt2', 4);
for (const [x, y, lastJoint] of [
  [0.15, 0.3, 'badge'],
  [0.128, 0.255, 'scarf'],
  [0.158, 0.245, 'white'],
])
  disc(x, y, 0.1, 0.019, 0.019, 0.018, lastJoint, 6); // the badges he still has
for (const side of [-1, 1]) box(side * 0.16, 0.385, -0.01, 0.048, 0.013, 0.06, 'shirt2');
part('scarf');
blobAt(
  0,
  -0.005,
  -0.13,
  [
    [0.085, 0.09, -0.045],
    [0.128, 0.125, -0.015],
    [0.118, 0.115, 0.03],
    [0.072, 0.074, 0.06],
  ],
  'scarf',
);
box(0, -0.045, 0.018, 0.024, 0.022, 0.022, 'scarf2');
loft(
  [
    [-0.23, 0.004, 0.02],
    [-0.13, 0.03, 0.02],
    [-0.055, 0.012, 0.012],
  ].map(([y, width, z]) => ring(width, 0.01, y, 0.012 - y * 0.17, z, 6)),
  'scarf',
);
loft(
  [
    [-0.145, 0.022, 0.022],
    [-0.1, 0.027, 0.018],
    [-0.055, 0.012, 0.012],
  ].map(([y, width, z]) => ring(width, 0.01, y, -(0.012 - y * 0.17), z, 6)),
  'scarf',
);
// ---------- head: a skull with a little skin on it, under a scout leader's wide hat ----------
part('head');
for (let i = 0; i < 4; i++) knob(0, -0.12 + i * 0.045, -0.015, 0.036, 'bone', 0.02);
for (const side of [-1, 1]) rod([side * 0.03, -0.13, 0.035], [side * 0.075, 0.05, 0.03], 0.011, 'skin2'); // neck bones and two cords
loft(
  [
    [0.06, 0.085, -0.045, 0.055],
    [0.092, 0.112, -0.01, 0.045],
    [0.108, 0.128, 0.05, 0.03],
    [0.112, 0.135, 0.1, 0.022],
    [0.14, 0.16, 0.155, 0.01],
    [0.182, 0.182, 0.195, 0.0],
    [0.176, 0.172, 0.245, 0.0],
    [0.184, 0.18, 0.33, -0.005],
    [0.205, 0.205, 0.41, -0.01],
    [0.18, 0.185, 0.49, -0.01],
    [0.09, 0.095, 0.535, -0.01],
  ].map(([width, depth, y, z]) => ring(width, depth, y, 0, z, 16, 0.5, 0)),
  i => (i === 3 ? 'skin2' : 'skin'),
); // a narrow jaw, hollow cheeks, wide cheekbones, sunken temples
for (const side of [-1, 1]) {
  loft(
    [
      [0.03, 0.012],
      [0.085, 0.03],
      [0.145, 0.018],
    ].map(([y, width]) =>
      [
        [side * (0.094 + 0.1 * y), y, 0.1 - width],
        [side * (0.111 + 0.12 * y), y, 0.07],
        [side * (0.094 + 0.1 * y), y, 0.05 + width],
      ].flatMap(point => [point, [point[0] - side * 0.05, point[1], point[2]]]),
    ),
    'hollow',
  ); // cheeks fallen in
  rod([side * 0.07, 0.182, 0.166], [side * 0.178, 0.212, 0.055], 0.021, 'skin');
  disc(side * 0.088, 0.3, 0.128, 0.09, 0.1, 0.044, 'hollow', 10);
  rod([side * 0.012, 0.392, 0.176], [side * 0.165, 0.386, 0.11], 0.019, 'skin2'); // cheekbone, eye socket, brow bone
  box(side * 0.186, 0.235, -0.02, 0.014, 0.036, 0.024, 'skin2', 0.4);
} // what is left of his ears
{
  const y = 0.195,
    z = 0.168;
  for (const side of [-1, 1])
    loft(
      [
        [-0.03, 0.013],
        [0.01, 0.012],
        [0.04, 0.003],
      ].map(([up, width]) => ring(width, 0.012, y + up, side * 0.017, z, 5)),
      'ink',
    );
} // no nose any more
rod([-0.15, 0.445, 0.105], [-0.095, 0.395, 0.165], 0.006, 'rot', 4);
rod([0.06, 0.44, 0.172], [0.095, 0.47, 0.13], 0.006, 'rot', 4); // cracks
{
  const tip = ([x, y, z]) => {
      const tilt = -0.1,
        movedY = y - 0.42;
      return [x, 0.42 + movedY * Math.cos(tilt) - z * Math.sin(tilt), z * Math.cos(tilt) + movedY * Math.sin(tilt)];
    },
    ringAt = (width, depth, y, z = 0) => ring(width, depth, y, 0, z, 14, 0.5, 0).map(tip),
    torn = (point, index) => ([2, 3, 9].includes(index) ? [point[0] * 0.84, point[1] + 0.012, point[2] * 0.84] : point);
  loft(
    [
      ringAt(0.3, 0.32, 0.418).map(torn),
      ringAt(0.345, 0.365, 0.432).map(torn),
      ringAt(0.345, 0.365, 0.446).map(torn),
      ringAt(0.2, 0.21, 0.462),
    ],
    (i, corner) => (i === 0 ? 'hat2' : 'hat'),
  );
  loft([ringAt(0.198, 0.205, 0.45), ringAt(0.196, 0.203, 0.5)], 'band');
  loft([ringAt(0.192, 0.2, 0.495), ringAt(0.18, 0.185, 0.57), ringAt(0.135, 0.15, 0.625), ringAt(0.05, 0.07, 0.64)], (i, corner) =>
    corner % 7 === 3 ? 'hat2' : 'hat',
  );
  disc(0, 0.472, 0.235, 0.03, 0.03, 0.014, 'scarf2', 6);
}
part('head', 'eyes');
for (const side of [-1, 1]) disc(side * 0.088, 0.3, 0.146, 0.068, 0.078, 0.05, 'white', 14);
part('head', 'pupils');
for (const side of [-1, 1]) disc(side * 0.081, 0.296, 0.195, 0.015, 0.017, 0.007, 'ink', 8);
part('head', 'brows');
for (const side of [-1, 1])
  loft(
    [0.18, 0.222].map(z => [
      [side * 0.012, 0.352, z],
      [side * 0.012, 0.376, z],
      [side * 0.165, 0.412, z],
      [side * 0.165, 0.388, z],
    ]),
    'hollow',
  );
const teeth = (y, z, count, width, height) => {
  for (let i = 0; i < count; i++) {
    const up = (i - (count - 1) / 2) / (count / 2),
      share = 1 - 0.25 * ((i * 7) % 3 === 1);
    if ((i * 5) % 7 !== 4)
      box(
        up * width,
        y + height * (1 - share),
        z - 0.03 * up * up,
        (width / count) * 0.8,
        height * share,
        0.007,
        i % 3 ? 'bone' : 'bone2',
        0.3,
      );
  }
}; // long, uneven, and one is gone
part('head', 'mouth');
disc(0, 0.08, 0.095, 0.078, 0.036, 0.084, 'ink', 12);
disc(0, 0.066, 0.176, 0.045, 0.012, 0.005, 'throat', 8);
teeth(0.1, 0.178, 7, 0.062, 0.013);
part('head', 'grit');
disc(0, 0.082, 0.095, 0.086, 0.04, 0.078, 'ink', 12);
teeth(0.096, 0.172, 8, 0.074, 0.014);
teeth(0.066, 0.17, 7, 0.064, 0.012);
// ---------- limbs: long bones with knobs at both ends ----------
for (const [side, sign] of [
  ['r', 1],
  ['l', -1],
]) {
  part('arm_' + side, 'arms');
  blob(
    [
      [0.045, 0.045, -0.04],
      [0.062, 0.062, 0],
      [0.066, 0.066, 0.1],
      [0.07, 0.07, 0.12],
    ],
    i => (i === 2 ? 'shirt2' : 'shirt'),
  );
  for (const [x, z, depth] of [
    [0, 0.06, 0],
    [0, -0.06, 0],
  ])
    loft(
      [
        [0.11, 0.04],
        [0.15, 0.026],
        [0.175 + 0.02 * sign, 0.003],
      ].map(([y, width]) => ring(width, 0.007, y, x, z, 4)),
      'shirt2',
    );
  rod([0, 0.08, 0], [0, BODY_SIZES.upper - 0.03, 0], 0.021, 'bone', 6);
  loft(
    [
      [0.03, 0.13, 0.008],
      [0.033, 0.2, 0.012],
      [0.022, 0.32, 0.004],
    ].map(([width, y, z]) => ring(width, width * 0.8, y, 0, z, 6)),
    'skin',
  );
  knob(0, BODY_SIZES.upper - 0.012, 0, 0.04, 'bone', 0.03);
  part('fore_' + side, 'arms');
  knob(0, 0.028, -0.022, 0.026, 'bone2', 0.028);
  for (const [x, width] of [
    [-0.022, 0.015],
    [0.022, 0.018],
  ]) {
    rod([x * 0.8, 0.03, 0], [x * 1.25, BODY_SIZES.fore * 0.5, 0.004], width * 0.92, 'bone', 5);
    rod([x * 1.25, BODY_SIZES.fore * 0.5, 0.004], [x * 0.8, BODY_SIZES.fore - 0.03, 0], width * 0.92, 'bone', 5);
  }
  loft(
    [
      [0.012, 0.05],
      [0.03, 0.11],
      [0.026, 0.19],
      [0.008, 0.27],
    ].map(([width, y]) => ring(width, width * 0.9, y, sign * 0.012, -0.006, 6)),
    'skin2',
  );
  knob(0, BODY_SIZES.fore - 0.03, 0, 0.034, 'bone', 0.022); // two bones, a last strip of flesh between them
  if (sign > 0)
    blob(
      [
        [0.04, 0.04, BODY_SIZES.fore - 0.085],
        [0.044, 0.044, BODY_SIZES.fore - 0.078],
        [0.044, 0.044, BODY_SIZES.fore - 0.055],
        [0.038, 0.038, BODY_SIZES.fore - 0.045],
      ],
      'belt',
    );
  else rag(0, BODY_SIZES.fore - 0.055, 0.04, 0.034, 0.07, 'sock2', 3);
  // the hand: thin bones across the palm, four long fingers and a thumb. Forwards is where the palm looks.
  part('hand_' + side, 'arms');
  knob(0, -0.02, 0, 0.03, 'bone2', 0.022);
  box(0, 0.015, -0.006, 0.04, 0.04, 0.009, 'hollow', 0.3);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.03,
      length = [0.15, 0.185, 0.18, 0.14][i],
      spreadAt = y => x * (1 + y),
      knuckle = 0.062,
      middleJoint = knuckle + length * 0.48,
      lastJoint = knuckle + length * 0.84;
    rod([x * 0.55, -0.02, 0], [spreadAt(knuckle), knuckle, 0], 0.0105, 'bone');
    knob(spreadAt(knuckle), knuckle, 0, 0.0165, 'bone2', 0.012);
    rod([spreadAt(knuckle), knuckle, 0], [spreadAt(middleJoint), middleJoint, 0.012], 0.01, 'bone');
    knob(spreadAt(middleJoint), middleJoint, 0.012, 0.0145, 'bone2', 0.011);
    rod([spreadAt(middleJoint), middleJoint, 0.012], [spreadAt(lastJoint), lastJoint, 0.03], 0.0085, 'bone');
    loft(
      [
        [lastJoint - 0.004, 0.012, 0.028],
        [knuckle + length, 0.0025, 0.05],
      ].map(([y, width, z]) => ring(width, width, y, spreadAt(y), z, 5)),
      'nail',
    );
  }
  {
    const thumbAt = y => -sign * (0.04 + y * 0.38);
    rod([thumbAt(-0.01), -0.015, 0.006], [thumbAt(0.045), 0.045, 0.032], 0.0115, 'bone');
    knob(thumbAt(0.045), 0.045, 0.032, 0.0155, 'bone2', 0.012);
    rod([thumbAt(0.045), 0.045, 0.032], [thumbAt(0.085), 0.09, 0.05], 0.009, 'bone');
    loft(
      [
        [0.086, 0.011, 0.049],
        [0.122, 0.0025, 0.064],
      ].map(([y, width, z]) => ring(width, width, y, thumbAt(y), z, 5)),
      'nail',
    );
  }
  part('thigh_' + side);
  blob(
    [
      [0.065, 0.075, -0.05],
      [0.084, 0.09, 0.02],
      [0.086, 0.092, 0.14],
      [0.084, 0.09, 0.155],
    ],
    'shorts',
  );
  rag(0, 0.15, 0.088, 0.06, -0.075, 'shorts', sign + 6);
  rag(0, 0.15, -0.088, 0.06, -0.06, 'shorts', sign + 9);
  rod([0, 0.1, 0], [0, BODY_SIZES.thigh - 0.02, 0], 0.024, 'bone', 6);
  loft(
    [
      [0.034, 0.13],
      [0.036, 0.2],
      [0.022, BODY_SIZES.thigh - 0.05],
    ].map(([width, y]) => ring(width, width, y, 0, -0.006, 6)),
    'skin2',
  );
  knob(0, BODY_SIZES.thigh, 0, 0.04, 'bone', 0.032);
  part('shin_' + side);
  knob(0, -0.004, 0.03, 0.027, 'bone2', 0.026);
  rod([0.01 * sign, 0.02, 0.004], [0.004 * sign, BODY_SIZES.shin, 0], 0.021, 'bone', 6);
  rod([-0.024 * sign, 0.04, -0.012], [-0.018 * sign, BODY_SIZES.shin, -0.006], 0.01, 'bone2', 5);
  if (sign > 0) {
    blob(
      [
        [0.04, 0.04, 0.1],
        [0.047, 0.047, 0.115],
        [0.046, 0.046, 0.15],
        [0.042, 0.042, 0.16],
      ],
      'sock2',
    );
    blob(
      [
        [0.042, 0.042, 0.155],
        [0.044, 0.044, BODY_SIZES.shin],
      ],
      'sock',
    );
  } else
    blob(
      [
        [0.046, 0.046, BODY_SIZES.shin - 0.075],
        [0.056, 0.056, BODY_SIZES.shin - 0.06],
        [0.054, 0.054, BODY_SIZES.shin - 0.03],
        [0.048, 0.048, BODY_SIZES.shin],
      ],
      'sock',
    ); // one sock has slipped down
  part('foot_' + side);
  box(0, -0.045, 0.045, 0.068, 0.015, 0.15, 'sole', 0.2);
  blobAt(
    0,
    0.005,
    0.045,
    [
      [0.06, 0.138, -0.035],
      [0.068, 0.146, -0.01],
      [0.06, 0.13, 0.035],
      [0.045, 0.085, 0.06],
    ],
    'boot',
  );
  blob(
    [
      [0.052, 0.052, 0.03],
      [0.058, 0.058, 0.06],
      [0.056, 0.056, 0.1],
      [0.048, 0.048, 0.11],
    ],
    'boot',
  );
  // his toes come through this boot
  if (sign < 0) for (let i = 0; i < 3; i++) box((i - 1) * 0.03, -0.01, 0.186, 0.011, 0.011, 0.022, 'bone', 0.3);
}
export const MODEL_PARTS = parts;
