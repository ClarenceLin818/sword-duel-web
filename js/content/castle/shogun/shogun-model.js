// The Shogun's body as flat triangles, one group per bone, at a fighter's size (grow it by BODY_SCALE). Built like big-toast-model.js.
import { BODY_SIZES } from './shogun-moves.js';
export const PAINT_COLORS = {
  skin: '#D9A47C',
  white: '#FFFDF6',
  ink: '#1B1720',
  plate: '#262029',
  plate2: '#15121A',
  edge: '#3A3240',
  lace: '#A3161A',
  lace2: '#7C1015',
  mask: '#6E1219',
  mask2: '#4C0C12',
  hair: '#EFEAE0',
  gold: '#D9A93B',
  gold2: '#9A7222',
  coat: '#E6DCC6',
  coat2: '#CDBF9F',
  mark: '#A3161A',
  cloth: '#2B2731',
  cloth2: '#201C26',
  cord: '#A3161A',
  saya: '#1C1820',
  steel: '#E3E8EE',
  steel2: '#AEB7C2',
  hilt: '#201C24',
  wound: '#262029',
  wound2: '#E6DCC6',
  blood: '#C4121C',
  blood2: '#8E0A14',
  blood3: '#F0444A',
};
// What changes on him once he has given his oath: his eyes burn, and the wound he gave himself bleeds through his armour.
export const ENRAGED_PAINT = {
  white: '#FF3B30',
  ink: '#FFF1C2',
  wound: '#C4121C',
  wound2: '#C4121C',
  lace: '#C4161C',
  lace2: '#96121A',
  mask: '#8E121B',
};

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

// A flat shape with an edge: its outline as [x, y] and from where to where it is deep.
const plate = (pts, fromZ, toZ, col) =>
  loft(
    [fromZ, toZ].map(z => pts.map(([x, y]) => [x, y, z])),
    col,
  );
// The sign of his house, a drop of blood, one and a half times as high as it is wide. y: the middle of its round part.
const drop = (x, y, radius, fromZ, toZ, col = 'mark') =>
  plate(
    [
      [0, 2 * radius],
      ...Array.from({ length: 9 }, (unused, i) => {
        const angle = ((30 - i * 30) * Math.PI) / 180;
        return [radius * Math.cos(angle), radius * Math.sin(angle)];
      }),
    ].map(([across, back]) => [x + across, y + back]),
    fromZ,
    toZ,
    col,
  );
// Rows of lacquered plates laced together: each a little wider than the one above it, and hanging over it.
const rows = (count, top, height, width, depth, grow, x = 0, z = 0, sides = 8) => {
  for (let i = 0; i < count; i++) {
    const y = top - i * height,
      across = width + grow * i,
      back = depth + grow * i;
    blob(
      [
        [across * 0.985, back * 0.985, y - height * 1.04, z],
        [across, back, y - height * 0.8, z],
        [across * 0.97, back * 0.97, y, z],
      ],
      i % 2 ? 'plate2' : 'plate',
      x,
      sides,
    );
    blob(
      [
        [across + 0.004, back + 0.004, y - height * 0.7, z],
        [across + 0.002, back + 0.002, y - height * 0.46, z],
      ],
      'lace',
      x,
      sides,
    );
  }
};

// The same for a shape that bends: one piece after the other, because outward only knows convex ones.
const bent = (rings, col) => {
  for (let i = 1; i < rings.length; i++)
    loft([rings[i - 1], rings[i]], typeof col === 'function' ? (unused, index) => col(i - 1, index) : col, [
      +(i === 1),
      +(i === rings.length - 1),
    ]);
};

// ---------- body ----------
part('pelvis');
blob(
  [
    [0.17, 0.14, -0.1],
    [0.215, 0.17, -0.04],
    [0.215, 0.17, 0.06],
    [0.2, 0.16, 0.12],
  ],
  'cloth',
);
blob(
  [
    [0.225, 0.18, 0.045],
    [0.235, 0.19, 0.06],
    [0.235, 0.19, 0.105],
    [0.225, 0.18, 0.12],
  ],
  'coat2',
);
box(0.03, 0.08, 0.19, 0.05, 0.035, 0.03, 'coat');
for (const side of [-1, 1])
  loft(
    [
      [-0.2, 0.03],
      [-0.02, 0.026],
      [0.07, 0.022],
    ].map(([y, width]) => ring(width, 0.012, y, 0.03 + side * 0.028, 0.205 - y * 0.05, 4)),
    'coat',
  );
// the skirt of plates, in five pieces, so that his legs have room
for (const [x, z, width, depth, yaw] of [
  [0, 0.19, 0.095, 0.03, 0],
  [0.17, 0.1, 0.09, 0.03, 1.05],
  [-0.17, 0.1, 0.09, 0.03, -1.05],
  [0.15, -0.13, 0.095, 0.03, 2.3],
  [-0.15, -0.13, 0.095, 0.03, -2.3],
]) {
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw);
  for (let i = 0; i < 3; i++)
    for (const [low, high, offset, col] of [
      [-0.075, 0.004, 0, i % 2 ? 'plate2' : 'plate'],
      [-0.052, -0.028, 0.005, 'lace'],
    ]) {
      const middleY = 0.03 - i * 0.075,
        out = i * 0.022;
      loft(
        [low, high].map((y, index) => {
          const turn = out + (index ? 0 : 0.01) + offset,
            wide = width + i * 0.01 + offset;
          return [
            [wide, depth],
            [wide * 0.5, depth * 1.25],
            [-wide * 0.5, depth * 1.25],
            [-wide, depth],
            [-wide, -depth * 0.3],
            [wide, -depth * 0.3],
          ].map(([across, back]) => [
            x + across * cos + (back * 0.8 + turn) * sin,
            middleY + y,
            z + (back * 0.8 + turn) * cos - across * sin,
          ]);
        }),
        col,
      );
    }
}
part('chest');
blob(
  [
    [0.205, 0.165, -0.05],
    [0.245, 0.2, 0.04],
    [0.285, 0.235, 0.2],
    [0.275, 0.225, 0.32],
    [0.18, 0.15, 0.41],
  ],
  i => (i === 0 ? 'plate2' : 'plate'),
);
for (const [y, width, depth] of [
  [0.045, 0.252, 0.206],
  [0.125, 0.272, 0.224],
  [0.205, 0.29, 0.239],
])
  blob(
    [
      [width, depth, y - 0.012],
      [width + 0.004, depth + 0.004, y],
      [width, depth, y + 0.022],
    ],
    'lace',
  );
plate(
  [
    [-0.1, -0.005],
    [-0.03, -0.03],
    [0.05, -0.02],
    [0.09, 0.03],
    [0.06, 0.09],
    [0.0, 0.115],
    [-0.07, 0.08],
  ].map(([x, y]) => [x - 0.05, y + 0.05]),
  0.17,
  0.236,
  'wound',
); // where the sword goes in later: nothing to be seen until then
plate(
  [
    [-0.075, 0.255],
    [0.075, 0.255],
    [0.085, 0.335],
    [-0.085, 0.335],
  ],
  0.16,
  0.248,
  'gold2',
);
drop(0, 0.277, 0.022, 0.24, 0.256);
blob(
  [
    [0.16, 0.15, 0.36],
    [0.19, 0.17, 0.4],
    [0.15, 0.14, 0.46],
    [0.11, 0.11, 0.49],
  ],
  'lace2',
); // a scarf round his neck
// the coat: two fronts and stiff shoulders over the armour
for (const side of [-1, 1]) {
  bent(
    [
      [-0.09, 0.235, 0.105, 0.19],
      [0.05, 0.275, 0.11, 0.215],
      [0.2, 0.31, 0.115, 0.245],
      [0.33, 0.3, 0.095, 0.225],
      [0.42, 0.235, 0.1, 0.1],
    ].map(([y, offset, i, z]) => [
      [side * offset, y, z * 0.55],
      [side * (offset - 0.02), y, z],
      [side * i, y, z + 0.022],
      [side * i, y, z - 0.02],
      [side * (offset - 0.05), y, z - 0.05],
    ]),
    'coat',
  );
  bent(
    [
      [-0.09, 0.105, 0.212],
      [0.05, 0.11, 0.237],
      [0.2, 0.115, 0.267],
      [0.33, 0.095, 0.247],
      [0.42, 0.1, 0.122],
    ].map(([y, i, z]) => [
      [side * (i + 0.022), y, z + 0.004],
      [side * (i + 0.022), y, z + 0.012],
      [side * (i - 0.012), y, z + 0.012],
      [side * (i - 0.012), y, z + 0.004],
    ]),
    'lace',
  );
  bent(
    [
      [0.3, 0.225],
      [0.37, 0.245],
      [0.44, 0.2],
      [0.465, 0.14],
    ].map(([y, depth], i) => [
      [side * 0.13, y, depth * 0.8],
      [side * (0.33 - i * 0.02), y + 0.01, depth * 0.55],
      [side * (0.355 - i * 0.03), y + 0.01, 0],
      [side * (0.33 - i * 0.02), y + 0.01, -depth * 0.55],
      [side * 0.13, y, -depth * 0.9],
    ]),
    'coat',
  );
}
// its back and its tails, on a bone of their own, with the sign of his house
part('coat');
{
  const rings = [
    [-0.74, 0.31, -0.2],
    [-0.7, 0.31, -0.19],
    [-0.42, 0.285, -0.125],
    [-0.12, 0.265, -0.055],
    [0.18, 0.285, -0.06],
    [0.36, 0.24, -0.01],
  ];
  for (const side of [-1, 1])
    bent(
      rings.map(([y, width, z]) => {
        const slit = y < -0.1 ? 0.012 : 0;
        return [
          [side * width, y, z + 0.075],
          [side * width * 0.55, y, z - 0.015],
          [side * slit, y, z - 0.03],
          [side * slit, y, z + 0.005],
          [side * width * 0.55, y, z + 0.02],
          [side * width, y, z + 0.1],
        ];
      }),
      (i, corner) => (i === 0 ? 'lace' : 'coat'),
    );
}
drop(0, 0.045, 0.085, -0.105, -0.055);

for (const [side, sign] of [
  ['r', 1],
  ['l', -1],
]) {
  part('sode_' + side); // the big square shoulder plates
  for (let i = 0; i < 4; i++) {
    const y = 0.075 - i * 0.075,
      offset = sign * (0.03 + i * 0.006);
    for (const [low, high, width, share, col] of [
      [-0.078, 0.004, 0.125, 0.022, i % 2 ? 'plate2' : 'plate'],
      [-0.054, -0.028, 0.129, 0.027, 'lace'],
    ])
      loft(
        [low, high].map(turn => [
          [offset + sign * share, y + turn, width * 0.55],
          [offset + sign * share * 0.4, y + turn, width],
          [offset - sign * 0.012, y + turn, width],
          [offset - sign * 0.012, y + turn, -width],
          [offset + sign * share * 0.4, y + turn, -width],
          [offset + sign * share, y + turn, -width * 0.55],
        ]),
        col,
      );
  }
  loft(
    [
      [0.07, 0.128],
      [0.105, 0.118],
    ].map(([y, width]) => [
      [sign * 0.055, y, width * 0.55],
      [sign * 0.04, y, width],
      [sign * 0.012, y, width],
      [sign * 0.012, y, -width],
      [sign * 0.04, y, -width],
      [sign * 0.055, y, -width * 0.55],
    ]),
    'gold',
  );
}
// ---------- head ----------
part('head');
{
  const radius = 0.205,
    count = 7;
  loft(
    Array.from({ length: count + 1 }, (unused, i) => {
      const angle = (i / count - 0.5) * Math.PI * 0.985;
      return ring(radius * Math.cos(angle), radius * Math.cos(angle), 0.2 + radius * Math.sin(angle), 0, 0, 14, 0.5, 0);
    }),
    'skin',
  );
}
// the mask over nose, cheeks and chin, with a white moustache and beard
loft(
  [
    [0.075, 0.1, -0.005, 0.075],
    [0.135, 0.115, 0.03, 0.085],
    [0.165, 0.115, 0.08, 0.085],
    [0.172, 0.105, 0.122, 0.085],
    [0.165, 0.095, 0.142, 0.085],
  ].map(([width, depth, y, z]) => [
    [width, y, z - 0.06],
    [width * 0.92, y, z + depth * 0.55],
    [width * 0.45, y, z + depth * 1.08],
    [-width * 0.45, y, z + depth * 1.08],
    [-width * 0.92, y, z + depth * 0.55],
    [-width, y, z - 0.06],
  ]),
  i => (i === 0 ? 'mask2' : 'mask'),
);
loft(
  [
    [0.034, 0.118, 0.028],
    [0.028, 0.15, 0.02],
    [0.014, 0.18, 0.004],
  ].map(([width, y, depth]) => [
    [width, y, 0.185],
    [width * 0.5, y, 0.2 + depth],
    [-width * 0.5, y, 0.2 + depth],
    [-width, y, 0.185],
  ]),
  'mask2',
); // its nose
for (const side of [-1, 1]) {
  loft(
    [
      [0.01, 0.105, 0.215, 0.014],
      [0.075, 0.098, 0.208, 0.02],
      [0.135, 0.062, 0.17, 0.014],
      [0.165, 0.01, 0.14, 0.005],
    ].map(([x, y, z, radius]) =>
      Array.from({ length: 5 }, (unused, i) => [side * x, y + radius * Math.cos(i * 1.2566), z + radius * Math.sin(i * 1.2566)]),
    ),
    'hair',
  );
}
loft(
  [
    [0.006, -0.155, 0.15],
    [0.03, -0.1, 0.165],
    [0.045, -0.03, 0.165],
    [0.04, 0.012, 0.16],
  ].map(([radius, y, z]) => ring(radius, radius * 0.7, y, 0, z, 6)),
  'hair',
);
// the helmet: a ribbed bowl, a brim, a neck guard of four rows with its ends turned out, a golden crescent and the drop
loft(
  [
    [0.226, 0.25],
    [0.232, 0.285],
    [0.215, 0.345],
    [0.165, 0.4],
    [0.085, 0.432],
    [0.03, 0.44],
  ].map(([radius, y]) => ring(radius, radius * 1.04, y, 0, -0.008, 12, 0.5, 0)),
  (i, corner) => (i === 0 ? 'gold2' : corner % 2 ? 'plate' : 'edge'),
);
blob(
  [
    [0.03, 0.03, 0.432, -0.008],
    [0.04, 0.04, 0.446, -0.008],
    [0.022, 0.022, 0.462, -0.008],
  ],
  'gold',
  0,
  6,
);
loft(
  [
    [0.262, 0.105],
    [0.246, 0.122],
  ].map(([y, depth], index) =>
    [
      [0.205, y - index * 0 + 0.012, 0.115],
      [0.15, y, 0.185 + depth * 0.45],
      [0.055, y - 0.004, 0.215 + depth * 0.6],
      [-0.055, y - 0.004, 0.215 + depth * 0.6],
      [-0.15, y, 0.185 + depth * 0.45],
      [-0.205, y + 0.012, 0.115],
    ].map(([offX, offY, offZ]) => [offX, offY + (index ? 0.03 : 0), offZ - (index ? 0.045 : 0)]),
  ),
  'plate2',
);
for (let i = 0; i < 4; i++) {
  const y = 0.262 - i * 0.052,
    radius = 0.232 + i * 0.03,
    arc = (rings, middleY, col0) => {
      const sides = 9,
        across = [];
      for (let row = 0; row <= sides; row++) {
        const share = ((38 + (row * 284) / sides) * Math.PI) / 180;
        across.push([rings * Math.sin(share), middleY, rings * Math.cos(share) - 0.01]);
      }
      return across;
    };
  const band = (innerRadius, low, outerRadius, high, thickness, col) => {
    const cornerA = arc(innerRadius, low),
      cornerB = arc(outerRadius, high),
      cornerC = arc(outerRadius - thickness, high),
      cornerD = arc(innerRadius - thickness, low);
    for (let row = 0; row < cornerA.length - 1; row++)
      loft(
        [
          [cornerA[row], cornerA[row + 1], cornerD[row + 1], cornerD[row]],
          [cornerB[row], cornerB[row + 1], cornerC[row + 1], cornerC[row]],
        ],
        col,
      );
  };
  band(radius + 0.034, y - 0.056, radius, y, 0.016, i % 2 ? 'plate2' : 'plate');
  band(radius + 0.03, y - 0.04, radius + 0.019, y - 0.022, 0.018, 'lace');
}
for (const side of [-1, 1])
  loft(
    [
      [0.15, 0.196],
      [0.268, 0.19],
    ].map(([y, x]) => [
      [side * x, y, 0.13],
      [side * (x + 0.085), y + 0.015, 0.16],
      [side * (x + 0.08), y + 0.015, 0.135],
      [side * x, y, 0.105],
    ]),
    (i, corner) => 'lace',
  );
{
  const sides = 10,
    out = [],
    inn = [];
  for (let i = 0; i <= sides; i++) {
    const share = ((-128 + (i * 256) / sides) * Math.PI) / 180;
    out.push([0.2 * Math.sin(share), 0.485 - 0.15 * Math.cos(share)]);
    const up = share * 0.96;
    inn.push([0.172 * Math.sin(up), 0.512 - 0.122 * Math.cos(up)]);
  }
  for (let i = 0; i < sides; i++) plate([out[i], out[i + 1], inn[i + 1], inn[i]], 0.222, 0.246, i % 2 ? 'gold' : 'gold');
  drop(0, 0.358, 0.03, 0.24, 0.262);
}
part('head', 'eyes');
for (const side of [-1, 1]) disc(side * 0.074, 0.2, 0.155, 0.054, 0.034, 0.056, 'white', 10);
part('head', 'pupils');
for (const side of [-1, 1]) disc(side * 0.064, 0.2, 0.209, 0.019, 0.025, 0.008, 'ink', 8);
part('head', 'brows');
for (const side of [-1, 1])
  loft(
    [0.185, 0.226].map(z => [
      [side * 0.01, 0.208, z],
      [side * 0.01, 0.236, z],
      [side * 0.14, 0.272, z],
      [side * 0.14, 0.236, z],
    ]),
    'hair',
  );
part('head', 'mouth');
disc(0, 0.06, 0.19, 0.052, 0.018, 0.026, 'ink', 8);
part('head', 'grit');
disc(0, 0.06, 0.19, 0.06, 0.022, 0.026, 'ink', 8);
box(0, 0.061, 0.219, 0.044, 0.011, 0.004, 'white');
// ---------- limbs ----------
for (const [side, sign] of [
  ['r', 1],
  ['l', -1],
]) {
  part('arm_' + side);
  blob(
    [
      [0.075, 0.08, -0.05],
      [0.095, 0.1, 0],
      [0.092, 0.095, 0.16],
      [0.08, 0.082, BODY_SIZES.upper + 0.02],
    ],
    'cloth',
  );
  blob(
    [
      [0.099, 0.104, 0.13],
      [0.101, 0.106, 0.15],
      [0.094, 0.098, 0.17],
    ],
    'lace2',
  );
  part('fore_' + side, 'gloves');
  blob(
    [
      [0.08, 0.08, -0.03],
      [0.088, 0.088, 0.03],
      [0.074, 0.074, 0.2],
      [0.062, 0.062, 0.28],
    ],
    'plate',
  );
  for (const y of [0.05, 0.13])
    blob(
      [
        [0.09 - y * 0.05, 0.09 - y * 0.05, y - 0.012],
        [0.093 - y * 0.05, 0.093 - y * 0.05, y],
        [0.089 - y * 0.05, 0.089 - y * 0.05, y + 0.014],
      ],
      'lace',
    );
  box(0, 0.18, 0.068, 0.03, 0.07, 0.014, 'gold2', 0.3);
  part('stick_' + side, 'gloves');
  box(0, 0, 0, 0.06, 0.056, 0.062, 'plate2', 0.4);
  for (let i = 0; i < 3; i++) box(0, -0.032 + i * 0.032, 0.058, 0.04, 0.014, 0.016, 'edge', 0.3);
  // wide trousers down to the greaves
  part('thigh_' + side);
  blob(
    [
      [0.105, 0.115, -0.05],
      [0.135, 0.145, 0.06],
      [0.15, 0.158, 0.2],
      [0.135, 0.14, BODY_SIZES.thigh + 0.03],
    ],
    (i, corner) => (corner % 2 ? 'cloth' : 'cloth2'),
  );
  part('shin_' + side);
  blob(
    [
      [0.135, 0.14, -0.06],
      [0.125, 0.13, 0.02],
      [0.085, 0.088, 0.07],
    ],
    (i, corner) => (corner % 2 ? 'cloth' : 'cloth2'),
  );
  blob(
    [
      [0.082, 0.088, 0.04],
      [0.086, 0.094, 0.1],
      [0.068, 0.072, BODY_SIZES.shin],
    ],
    'plate',
  );
  for (const x of [-0.034, 0, 0.034]) box(x, 0.13, 0.082, 0.012, 0.08, 0.012, 'edge', 0.2);
  blob(
    [
      [0.087, 0.094, 0.072],
      [0.091, 0.098, 0.084],
      [0.087, 0.094, 0.098],
    ],
    'lace',
  );
  part('foot_' + side);
  box(0, -0.043, 0.035, 0.078, 0.016, 0.155, 'coat2', 0.2);
  blobAt(
    0,
    -0.005,
    0.035,
    [
      [0.066, 0.135, -0.028],
      [0.072, 0.142, -0.008],
      [0.06, 0.12, 0.03],
      [0.048, 0.06, 0.058],
    ],
    'plate2',
  );
  box(0, 0.012, 0.1, 0.074, 0.012, 0.016, 'cord', 0.3);
}
// ---------- the swords, each a bone of its own: y along the blade from the fist, z its edge ----------
// A blade that curves back from its edge. a, b: from where to where; n pieces.
const blade = (across, back, wide, thick, curve, tip, cols) => {
  const sides = 10,
    at = up => {
      const y = across + (back - across) * up,
        width = wide * (1 - 0.22 * up),
        z = curve * (4 * up * (1 - up)) - curve * 0.4,
        end = up > 1 - tip ? (up - 1 + tip) / tip : 0;
      return { y, w: width * (1 - end * 0.98), z: z - end * width * 0.5 + end * width * 0.0, t: thick * (1 - 0.3 * up) * (1 - end * 0.9) };
    };
  const rings = [];
  for (let i = 0; i <= sides + 2; i++) {
    const up = i < sides - 1 ? (i / (sides - 1)) * (1 - tip) : 1 - tip + (tip * (i - sides + 1)) / 3,
      turn = at(Math.min(1, up));
    rings.push([
      [0, turn.y, turn.z + turn.w * 0.5],
      [-turn.t, turn.y, turn.z + turn.w * 0.05],
      [-turn.t * 0.7, turn.y, turn.z - turn.w * 0.5],
      [turn.t * 0.7, turn.y, turn.z - turn.w * 0.5],
      [turn.t, turn.y, turn.z + turn.w * 0.05],
    ]);
  }
  loft(rings, (i, corner) => (corner === 0 || corner === 4 ? cols[0] : cols[1]));
};
part('katana', 'spear');
blade(0.075, BODY_SIZES.stick, 0.066, 0.011, -0.035, 0.1, ['steel', 'steel2']);
part('katana');
blob(
  [
    [0.02, 0.027, -0.235],
    [0.022, 0.03, -0.215],
    [0.021, 0.028, -0.06],
    [0.021, 0.029, 0.06],
  ],
  (i, corner) => (corner % 2 ? 'hilt' : 'lace2'),
  0,
  8,
);
blob(
  [
    [0.024, 0.032, -0.25],
    [0.026, 0.034, -0.235],
    [0.023, 0.03, -0.215],
  ],
  'gold',
  0,
  8,
);
blob(
  [
    [0.05, 0.055, 0.06],
    [0.058, 0.064, 0.066],
    [0.05, 0.055, 0.074],
  ],
  'gold',
  0,
  8,
);
blob(
  [
    [0.017, 0.036, 0.072],
    [0.014, 0.034, 0.1],
  ],
  'gold2',
  0,
  6,
);
part('scabbard');
blob(
  [
    [0.02, 0.034, -0.9, -0.01],
    [0.024, 0.04, -0.88, -0.008],
    [0.026, 0.042, -0.45, 0.012],
    [0.027, 0.044, -0.02, 0],
    [0.03, 0.047, 0, 0],
  ].map(([width, depth, y, z]) => [width, depth, y, z]),
  'saya',
  0,
  8,
);
blob(
  [
    [0.028, 0.045, -0.915, -0.01],
    [0.029, 0.046, -0.86, -0.006],
    [0.027, 0.043, -0.82, -0.004],
  ],
  'gold2',
  0,
  8,
);
for (const y of [-0.14, -0.2])
  blob(
    [
      [0.031, 0.049, y - 0.012],
      [0.036, 0.054, y],
      [0.031, 0.049, y + 0.012],
    ],
    'cord',
    0,
    8,
  );
loft(
  [
    [-0.3, 0.04, -0.055],
    [-0.2, 0.05, -0.045],
    [-0.14, 0.04, -0.035],
  ].map(([y, x, z]) => ring(0.013, 0.013, y, -x, z, 5)),
  'cord',
);
part('wakizashi', 'staff');
blade(0.055, BODY_SIZES.short, 0.074, 0.017, -0.022, 0.16, ['blood3', 'blood']);
blob(
  [
    [0.018, 0.024, -0.14],
    [0.03, 0.038, -0.1],
    [0.024, 0.03, -0.04],
    [0.032, 0.04, 0.055],
  ],
  (i, corner) => ((i + corner) % 3 ? 'blood' : 'blood2'),
  0,
  7,
);
blob(
  [
    [0.04, 0.046, 0.045],
    [0.06, 0.068, 0.06],
    [0.034, 0.04, 0.082],
  ],
  'blood2',
  0,
  7,
);
for (const [x, y, z, radius] of [
  [0.02, 0.2, -0.045, 0.016],
  [-0.015, 0.33, -0.04, 0.013],
  [0.0, 0.11, 0.05, 0.015],
])
  cone(x, y, z, radius, 0.05, 'blood', 4);
export const MODEL_PARTS = parts;
