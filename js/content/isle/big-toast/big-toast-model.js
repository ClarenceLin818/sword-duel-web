// Big Toast's body as flat triangles, one group per bone, at a fighter's size (grow it by BODY_SCALE). Metres, [right, up, forward]
// from the bone, as in big-toast-moves.js. Chunky pieces like the two duelists'. No drawing here.
import { BODY_SIZES } from './big-toast-moves.js';
export const PAINT_COLORS = {
  skin: '#93D250',
  cheek: '#5E9F3A',
  white: '#FFFDF6',
  ink: '#2B2636',
  shirt: '#E6CB8E',
  shirt2: '#C9A866',
  shorts: '#6B4F3C',
  scarf: '#E5533D',
  scarf2: '#F4C542',
  sash: '#2F7F73',
  sock: '#F4E8CF',
  boot: '#5A3A2E',
  sole: '#3A2A2A',
  pack: '#A8443A',
  pack2: '#E9B44C',
  stick: '#8B5A33',
  mallow: '#FFF3E2',
  toast: '#E0A254',
  burnt: '#6A3B22',
  ember: '#FF8A1F',
  flame: '#FFD23C',
  cap: '#FFFFFF',
  cap2: '#E3E6EE',
};
// What changes on his body once he is furious.
export const ENRAGED_PAINT = { skin: '#E23A26', cheek: '#A81E1C' };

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
  'shorts',
);
blob(
  [
    [0.245, 0.195, 0.075],
    [0.25, 0.2, 0.085],
    [0.25, 0.2, 0.125],
    [0.24, 0.19, 0.135],
  ],
  'boot',
);
box(0, 0.105, 0.205, 0.05, 0.035, 0.02, 'scarf2');
part('chest');
blob(
  [
    [0.23, 0.18, -0.04],
    [0.27, 0.21, 0.04],
    [0.29, 0.22, 0.22],
    [0.27, 0.2, 0.36],
    [0.18, 0.14, 0.44],
  ],
  (i, corner) => (i === 0 ? 'shirt2' : 'shirt'),
);
box(-0.13, 0.27, 0.215, 0.07, 0.06, 0.02, 'shirt2');
box(0.13, 0.27, 0.215, 0.07, 0.06, 0.02, 'shirt2');
for (const y of [0.05, 0.15, 0.36]) disc(0, y, 0.2 + (y < 0.3 ? 0.02 : -0.01), 0.018, 0.018, 0.02, 'white', 6);
// the sash runs from his right shoulder to his left hip, with badges on it
const strap = along => {
  const x = 0.215 - 0.43 * along,
    y = 0.415 - 0.4 * along,
    z = 0.195 + 0.045 * Math.sin(along * Math.PI);
  return [
    [x + 0.037, y - 0.04, z],
    [x + 0.037, y - 0.04, z + 0.028],
    [x - 0.037, y + 0.04, z + 0.028],
    [x - 0.037, y + 0.04, z],
  ];
};
for (let i = 0; i < 4; i++) loft([strap(i / 4), strap((i + 1) / 4)], 'sash');
for (const [along, colour] of [
  [0.32, 'scarf2'],
  [0.55, 'scarf'],
  [0.78, 'white'],
]) {
  const ribbon = strap(along);
  disc((ribbon[0][0] + ribbon[2][0]) / 2, (ribbon[0][1] + ribbon[2][1]) / 2, ribbon[1][2], 0.034, 0.034, 0.018, colour, 7);
}
blob(
  [
    [0.17, 0.15, 0.36],
    [0.235, 0.205, 0.4],
    [0.22, 0.19, 0.455],
    [0.13, 0.12, 0.5],
  ],
  'scarf',
);
box(0, 0.4, 0.215, 0.038, 0.032, 0.035, 'scarf2');
box(-0.045, 0.32, 0.235, 0.035, 0.07, 0.016, 'scarf');
box(0.05, 0.31, 0.235, 0.035, 0.08, 0.016, 'scarf');
// backpack with a rolled mat on top
box(0, 0.17, -0.315, 0.21, 0.21, 0.12, 'pack');
box(0, 0.1, -0.44, 0.14, 0.09, 0.03, 'pack2');
box(-0.235, 0.12, -0.3, 0.03, 0.09, 0.07, 'pack2');
box(0.235, 0.12, -0.3, 0.03, 0.09, 0.07, 'pack2');
loft(
  [-0.27, -0.24, 0.24, 0.27].map((x, i) => {
    const radius = i % 3 ? 0.085 : 0.06;
    return Array.from({ length: 8 }, (unused, index) => {
      const angle = (index / 8) * 2 * Math.PI;
      return [x, 0.46 + radius * Math.sin(angle), -0.3 + radius * Math.cos(angle)];
    });
  }),
  i => (i === 1 ? 'scarf2' : 'pack2'),
);
box(-0.12, 0.46, -0.3, 0.018, 0.092, 0.092, 'boot');
box(0.12, 0.46, -0.3, 0.018, 0.092, 0.092, 'boot');
// ---------- head ----------
part('head');
{
  const radius = 0.31,
    count = 9;
  loft(
    Array.from({ length: count + 1 }, (unused, i) => {
      const angle = (i / count - 0.5) * Math.PI * 0.985;
      return ring(radius * Math.cos(angle), radius * Math.cos(angle), 0.25 + radius * Math.sin(angle), 0, 0, 18, 0.5, 0);
    }),
    'skin',
  );
}
for (const side of [-1, 1]) disc(side * 0.2, 0.15, 0.185, 0.05, 0.034, 0.042, 'cheek', 8); // a ball, with nothing sticking out but the eyes
// a small white cap on top of the ball, tipped back a little, with a short peak and a button
{
  const scale = 0.65,
    tip = ([x, y, z]) => {
      const turn = -0.16,
        raised = 0.281 + (y - 0.485) * scale,
        deeper = z * scale;
      return [x * scale, 0.25 + raised * Math.cos(turn) - deeper * Math.sin(turn), deeper * Math.cos(turn) + raised * Math.sin(turn)];
    },
    ringAt = (width, y) => ring(width, width, y, 0, 0, 12, 0.5, 0).map(tip);
  loft([ringAt(0.198, 0.485), ringAt(0.206, 0.5), ringAt(0.206, 0.525)], 'cap2');
  loft([ringAt(0.2, 0.52), ringAt(0.188, 0.585), ringAt(0.14, 0.635), ringAt(0.06, 0.655)], 'cap');
  loft([ringAt(0.026, 0.65), ringAt(0.022, 0.672)], 'cap2');
  const peak = (y, group) =>
    Array.from({ length: 9 }, (unused, i) => {
      const angle = (0.12 + (0.76 * i) / 8) * Math.PI;
      return [Math.cos(angle) * (0.185 + group), y - 0.02 * Math.abs(Math.cos(angle)), 0.07 + Math.sin(angle) * (0.225 + group)];
    }).map(tip);
  loft([peak(0.488, 0), peak(0.508, 0.004)], 'cap2');
}
part('head', 'eyes');
for (const side of [-1, 1]) disc(side * 0.1, 0.285, 0.235, 0.078, 0.1, 0.082, 'white', 12);
part('head', 'pupils');
for (const side of [-1, 1]) disc(side * 0.088, 0.275, 0.316, 0.036, 0.05, 0.008, 'ink', 8);
// eyelids half closed over the eyes, lower towards the middle, only while he is furious. The bone's name is from the eyebrows he once had.
part('head', 'brows');
for (const side of [-1, 1]) {
  const edge = [];
  for (let i = 0; i <= 8; i++) {
    const angle = (-0.02 + i * 0.1175) * Math.PI;
    edge.push([0.1 + 0.086 * Math.cos(angle), 0.285 + 0.108 * Math.sin(angle)]);
  }
  const cut = x => 0.298 + (x - 0.02) * 0.38,
    trimmed = edge.map(([x, y]) => [x, Math.max(y, cut(x))]);
  loft(
    [0.235, 0.324].map(z => trimmed.map(([x, y]) => [side * x, y, z])),
    'skin',
  );
}
part('head', 'mouth');
disc(0, 0.125, 0.245, 0.075, 0.03, 0.053, 'ink', 8);
disc(0, 0.112, 0.297, 0.045, 0.013, 0.005, 'scarf', 6);
part('head', 'grit');
disc(0, 0.125, 0.24, 0.095, 0.036, 0.058, 'ink', 8);
box(0, 0.127, 0.3, 0.066, 0.017, 0.004, 'white');
// ---------- limbs ----------
for (const [side, sign] of [
  ['r', 1],
  ['l', -1],
]) {
  part('arm_' + side);
  blob(
    [
      [0.075, 0.075, -0.06],
      [0.105, 0.105, -0.01],
      [0.105, 0.105, 0.13],
      [0.09, 0.09, 0.16],
    ],
    'shirt',
  );
  blob(
    [
      [0.066, 0.066, 0.13],
      [0.07, 0.07, BODY_SIZES.upper + 0.02],
    ],
    'skin',
  );
  part('fore_' + side);
  blob(
    [
      [0.058, 0.058, -0.03],
      [0.075, 0.075, 0.03],
      [0.07, 0.07, 0.2],
      [0.06, 0.06, 0.24],
    ],
    'skin',
  );
  blob(
    [
      [0.074, 0.074, 0.185],
      [0.078, 0.078, 0.195],
      [0.078, 0.078, 0.225],
      [0.07, 0.07, 0.235],
    ],
    sign > 0 ? 'scarf' : 'sash',
  );
  part('stick_' + side);
  box(0, 0, 0, 0.085, 0.075, 0.085, 'skin', 0.45);
  for (let i = 0; i < 3; i++) box(0, -0.045 + i * 0.045, 0.082, 0.055, 0.019, 0.022, 'skin', 0.3); // the fist round the stick
  part('stick_' + side, 'wood');
  blob(
    [
      [0.012, 0.012, -0.2],
      [0.022, 0.022, -0.18],
      [0.022, 0.022, 0.45],
      [0.018, 0.018, BODY_SIZES.stick],
    ],
    'stick',
    0,
    6,
  );
  part('stick_' + side, 'mallow');
  const mallow = BODY_SIZES.mallow,
    thick = BODY_SIZES.thick;
  blob(
    [
      [thick * 0.72, thick * 0.72, mallow - 0.13],
      [thick, thick, mallow - 0.095],
      [thick * 1.03, thick * 1.03, mallow],
      [thick, thick, mallow + 0.095],
      [thick * 0.72, thick * 0.72, mallow + 0.13],
    ],
    (i, corner) => (i === 1 && corner % 5 === 2 ? 'toast' : i === 2 && corner % 4 === 1 ? 'toast' : 'mallow'),
    0,
    10,
  );
  part('stick_' + side, 'burning');
  blob(
    [
      [thick * 0.74, thick * 0.74, mallow - 0.135],
      [thick * 1.02, thick * 1.02, mallow - 0.1],
      [thick * 1.05, thick * 1.05, mallow],
      [thick * 1.02, thick * 1.02, mallow + 0.1],
      [thick * 0.74, thick * 0.74, mallow + 0.135],
    ],
    (i, corner) => (i === 3 || i === 0 || corner % 5 === 3 ? 'burnt' : corner % 5 === 1 && i === 2 ? 'ember' : 'toast'),
    0,
    10,
  );
  part('flame_' + side, 'flames');
  for (const [x, z, radius, height, colour] of [
    [0, 0, 0.085, 0.3, 'ember'],
    [0.055, 0.02, 0.055, 0.2, 'ember'],
    [-0.05, -0.03, 0.055, 0.22, 'ember'],
    [0.0, 0.055, 0.05, 0.17, 'flame'],
    [-0.01, -0.06, 0.045, 0.16, 'flame'],
    [0, 0.0, 0.06, 0.36, 'flame'],
  ])
    cone(x, 0.05, z, radius, height, colour);
  part('thigh_' + side);
  blob(
    [
      [0.105, 0.115, -0.05],
      [0.135, 0.14, 0.02],
      [0.135, 0.14, 0.16],
      [0.125, 0.13, 0.18],
    ],
    'shorts',
  );
  blob(
    [
      [0.075, 0.075, 0.17],
      [0.078, 0.078, BODY_SIZES.thigh + 0.02],
    ],
    'skin',
  );
  part('shin_' + side);
  blob(
    [
      [0.07, 0.07, -0.02],
      [0.08, 0.08, 0.03],
      [0.08, 0.08, 0.06],
    ],
    'skin',
  );
  blob(
    [
      [0.088, 0.088, 0.05],
      [0.092, 0.092, 0.07],
      [0.092, 0.092, 0.1],
      [0.085, 0.085, 0.11],
    ],
    'scarf',
  );
  blob(
    [
      [0.08, 0.08, 0.1],
      [0.085, 0.085, BODY_SIZES.shin],
    ],
    'sock',
  );
  part('foot_' + side);
  box(0, -0.045, 0.05, 0.105, 0.016, 0.185, 'sole', 0.2);
  blobAt(
    0,
    0.005,
    0.05,
    [
      [0.095, 0.17, -0.035],
      [0.105, 0.18, -0.01],
      [0.095, 0.16, 0.045],
      [0.07, 0.1, 0.075],
    ],
    'boot',
  );
  blob(
    [
      [0.085, 0.085, 0.03],
      [0.095, 0.095, 0.06],
      [0.092, 0.092, 0.1],
      [0.08, 0.08, 0.115],
    ],
    'boot',
  );
  box(0, 0.06, 0.15, 0.05, 0.012, 0.03, 'sock', 0.3);
}
// Corners go anticlockwise seen from outside, in these left-handed axes turned to right-handed ones (right becomes minus x).
export const MODEL_PARTS = parts;
