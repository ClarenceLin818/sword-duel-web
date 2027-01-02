// The Depraved Scout's body and his broken stick, in the same format and with the same tools as the Scout's (small-body-kit.js): plainly
// the same boy, with
// the same round head, big eyes and cap, after far too long out there. Everything about him is a little darker, his uniform is in rags, one
// boot is gone,
// and his face has come apart: tiny pupils, tired eyes, pleading brows and a mouth that never stops wailing. No drawing here.
import { modelKit } from '../../../engines/small-enemies/small-body-kit.js';
import { HEAD } from '../../../engines/small-enemies/round-head.js';
import { PAINT_COLORS, STICK_PAINT } from '../scout/scout-model.js';
const { part, parts, loft, ring, blob, box, limb, disc } = modelKit,
  first = parts.length;
// The Scout's own colours, a little darker, but for his skin, which has gone grey.
const darker = (colour, scale = 0.84) =>
  '#' +
  [1, 3, 5]
    .map(i =>
      Math.round(parseInt(colour.slice(i, i + 2), 16) * scale)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
export const DIRTY_PAINT = {
  ...Object.fromEntries(Object.entries(PAINT_COLORS).map(([name, colour]) => [name, darker(colour)])),
  ink: PAINT_COLORS.ink,
  skin: '#7F95A3',
  cheek: '#A2B5C0',
  white: '#F6EFDC',
  bag: '#4B4862',
  brow: '#41525F',
  lid: '#6C808E',
  sore: '#C4574F',
  tooth: '#EFE3BE',
  cloth: '#CFC5AC',
};
export const ROTTEN_WOOD_PAINT = {
  ...Object.fromEntries(Object.entries(STICK_PAINT).map(([name, colour]) => [name, darker(colour)])),
  pit: '#4A4654',
};

// Torn cloth: a band round the body whose lower edge hangs in points. rows as for blob, from the top down; hang: how far each point of the
// edge drops.
const rag = (rows, hang, col, x = 0) => {
  const count = hang.length,
    rings = rows.map(([width, depth, z, ahead = 0]) => ring(width, depth, z, x, ahead, count)),
    [width, depth, z, ahead = 0] = rows.at(-1);
  loft([...rings, ring(width, depth, z, x, ahead, count).map((point, i) => [point[0], point[1], point[2] - hang[i]])], col);
};
// A loose strip of cloth that narrows to a point.
const strip = (start, end, width, col) =>
  limb(
    start,
    end,
    [
      [0, width],
      [0.5, width * 0.85],
      [0.85, width * 0.5],
      [1, 0.3],
    ],
    col,
    4,
    0.3,
  );

// ---------- body ----------
part('pelvis');
blob(
  [
    [14, 11.4, 66],
    [18.6, 15, 69],
    [19.6, 15.8, 78],
    [18.6, 15, 84],
  ],
  'shorts',
);
part('spine_01');
blob(
  [
    [17, 13.6, 80],
    [17.4, 14, 92],
  ],
  'skin',
);
blob(
  [
    [19.4, 15.8, 80],
    [20.2, 16.6, 81.5],
    [20.2, 16.6, 86.5],
    [19.4, 15.8, 88],
  ],
  'belt',
);
box(0, 17.2, 84, 4.2, 1.6, 3.2, 'pack2');
part('spine_03');
blob(
  [
    [16.6, 13.4, 86],
    [18.4, 14.6, 94],
    [19, 15, 104],
    [17, 14, 116],
  ],
  'skin',
); // bare where the shirt has gone
rag(
  [
    [15.8, 12.8, 122],
    [21, 16.6, 114],
    [22, 17.4, 103],
    [21.4, 17, 97],
  ],
  [5, 1, -6, -2, -8, 0, 4, 9, 5, 10, 3, 8, 4, 9],
  'shirt',
);
box(10.5, 17.2, 108, 5, 1.2, 4.2, 'shirt2');
strip([15, -16.5, 99], [17.5, -17.5, 86], 3, 'shirt2');
strip([-16.5, -14.5, 98], [-19.5, -15.5, 84], 2.8, 'shirt');
// What is left of the sash
{
  const at = scale => [-15 + 30 * scale, 17.2 + 2.2 * Math.sin(Math.PI * scale), 117 - 27 * scale],
    edge = index => {
      const [x, ahead, z] = at(index);
      return [
        [3.2, 0, 2.9],
        [3.2, 1.7, 2.9],
        [-3.2, 1.7, -2.9],
        [-3.2, 0, -2.9],
      ].map(([offX, offY, offZ]) => [x + offX, -(ahead + offY), z + offZ]);
    };
  for (let i = 0; i < 2; i++) loft([edge(i * 0.29), edge((i + 1) * 0.29)], 'sash');
  const [x, ahead, z] = at(0.58);
  strip([x, -ahead - 1, z + 1], [x - 2, -ahead - 3, z - 13], 3.2, 'sash');
  const [offX, offY, offZ] = at(0.28);
  disc(offX, offY + 1.5, offZ, 2.7, 2.7, 1.3, 'pack2', 8);
}
part('spine_05');
blob(
  [
    [18.2, 14.4, 115],
    [22, 17.6, 118.5],
    [19, 15.2, 123],
    [11.4, 10, 127],
  ],
  ['scarf2', 'scarf'],
);
box(0, 17.6, 117.5, 3.4, 2.6, 3, 'scarf2');
strip([-2, -18.4, 116], [-8, -20.5, 98], 3.8, 'scarf');
strip([2, -18.4, 116], [6.5, -20, 106], 3.4, 'scarf');
// the pack hangs open and crooked, its mat half unrolled
box(-1, -23, 105, 14.4, 8, 12.6, 'pack');
box(-1, -31.4, 101, 9, 2.2, 5.6, 'pack2');
limb(
  [-19, 24, 119],
  [19, 25, 124],
  [
    [0, 4.4],
    [0.06, 6],
    [0.94, 6],
    [1, 4.4],
  ],
  'mat',
  8,
);
strip([13, 30.5, 121], [15, 33, 98], 5, 'mat');
limb(
  [-11.4, 24.6, 120],
  [-8.6, 24.6, 120.4],
  [
    [0, 6.6],
    [1, 6.6],
  ],
  'belt',
  8,
);
part('neck_01');
blob(
  [
    [6.8, 6.6, 119],
    [6.8, 6.6, 134],
  ],
  'skin',
  0,
  8,
);
for (const [side, sign] of [
  ['l', 1],
  ['r', -1],
]) {
  const shoulder = [22.3 * sign, 0, 119.8],
    elbow = [45.1 * sign, 0, 99.2],
    wrist = [66.4 * sign, 0, 80.1],
    hand = [76.6 * sign, 0, 70.9],
    torn = sign < 0;
  part('upperarm_' + side);
  limb(
    shoulder,
    elbow,
    [
      [-0.18, 5.4],
      [0, 7],
      [0.3, 5.8],
      [1.06, 5.5],
    ],
    'skin',
  );
  limb(
    shoulder,
    elbow,
    torn
      ? [
          [-0.18, 6],
          [-0.04, 8.4],
          [0.16, 8.9],
          [0.26, 8],
        ]
      : [
          [-0.18, 6],
          [-0.04, 8.4],
          [0.3, 9],
          [0.56, 8.6],
          [0.62, 7.4],
        ],
    torn ? 'shirt2' : 'shirt',
  );
  for (const [across, back, width] of torn
    ? [
        [0.18, 0.5, 3],
        [0.2, 0.4, 2.4],
      ]
    : [
        [0.54, 0.92, 3.2],
        [0.52, 0.78, 2.6],
      ]) {
    const pointAt = axis => shoulder.map((value, i) => value + (elbow[i] - value) * axis),
      starts = pointAt(across),
      bones = pointAt(back),
      offset = width > 2.9 ? -6 : 6;
    strip([starts[0], starts[1] + offset, starts[2] - 4], [bones[0], bones[1] + offset, bones[2] - 9], width, torn ? 'shirt2' : 'shirt');
  }
  part('lowerarm_' + side);
  limb(
    elbow,
    wrist,
    [
      [-0.14, 4.8],
      [0, 5.9],
      [0.75, 5.8],
      [1.02, 5.5],
    ],
    'skin',
  );
  if (torn)
    limb(
      elbow,
      wrist,
      [
        [0.8, 6.7],
        [0.86, 7.2],
        [1.0, 7.2],
        [1.05, 6.6],
      ],
      'stripe',
    );
  else
    limb(
      elbow,
      wrist,
      [
        [0.38, 6],
        [0.42, 6.8],
        [0.86, 6.8],
        [0.92, 6],
      ],
      'cloth',
    ); // a dirty bandage
  part('hand_' + side);
  limb(
    wrist,
    hand,
    [
      [-0.05, 6],
      [0.18, 8],
      [0.85, 8.4],
      [1.12, 5.7],
    ],
    'skin',
  );
  limb(
    [hand[0] - 6.5 * sign, -6.5, 79],
    [hand[0] - 6.5 * sign, -10.4, 75],
    [
      [0, 2.9],
      [0.6, 3.2],
      [1, 1.9],
    ],
    'skin',
    6,
  );
  part('thigh_' + side);
  limb(
    [10.6 * sign, 0, 70],
    [11.7 * sign, -1, 40.3],
    [
      [0.1, 7],
      [0.5, 6.8],
      [1.08, 6.4],
    ],
    'skin',
  );
  limb(
    [10.6 * sign, 0, 70],
    [11.7 * sign, -1, 40.3],
    [
      [-0.1, 9],
      [0.05, 10.8],
      [torn ? 0.36 : 0.48, 11.2],
    ],
    'shorts',
  );
  {
    const z = torn ? 59.5 : 56,
      drops = [6, 1, 8, 3, 9, 2, 5, 7];
    loft(
      [
        ring(11.2, 11.2, z, 11 * sign, 0, 8),
        ring(11.4, 11.4, z - 2, 11.1 * sign, 0, 8).map((point, i) => [point[0], point[1], point[2] - drops[(i + (torn ? 3 : 0)) % 8]]),
      ],
      'shorts2',
    );
  }
  part('calf_' + side);
  limb(
    [11.7 * sign, -1, 40.3],
    [12.7 * sign, 0, 11.7],
    [
      [-0.12, 5.6],
      [0.02, 6.9],
      [0.3, 6.6],
      [1.05, 5.4],
    ],
    'skin',
  );
  if (torn)
    limb(
      [11.7 * sign, -1, 40.3],
      [12.7 * sign, 0, 11.7],
      [
        [0.52, 7],
        [0.58, 8],
        [0.66, 8],
        [0.74, 7.8],
        [1, 7.4],
      ],
      ['sock', 'stripe', 'sock'],
    );
  else
    limb(
      [11.7 * sign, -1, 40.3],
      [12.7 * sign, 0, 11.7],
      [
        [0.16, 7],
        [0.2, 7.5],
        [0.42, 7.4],
        [0.46, 6.8],
      ],
      'cloth',
    );
  // one boot, and one bare foot
  part('foot_' + side);
  if (torn)
    blob(
      [
        [8.2, 8.4, 3, 1],
        [8.6, 8.8, 8, 0],
        [8.2, 8.2, 14.5, -1],
      ],
      'boot',
      12.7 * sign,
      8,
    );
  else
    blob(
      [
        [6.4, 6.8, 2.5, 1],
        [6.4, 6.8, 8, 0],
        [5.4, 5.6, 14, -0.5],
      ],
      'skin',
      12.7 * sign,
      8,
    );
  part('ball_' + side);
  if (torn) {
    blob(
      [
        [9.4, 14, 0, 5],
        [10, 14.6, 1.2, 5],
        [10, 14.6, 3, 5],
      ],
      'sole',
      12.7 * sign,
      8,
    );
    blob(
      [
        [9.4, 13.6, 2.8, 5],
        [9.2, 13, 6.5, 5],
        [6.6, 9, 10.5, 3],
      ],
      'boot',
      12.7 * sign,
      8,
    );
  } else {
    blob(
      [
        [7.6, 12.6, 0, 4.5],
        [8, 13, 1.8, 4.5],
        [6.6, 10.4, 7, 3],
      ],
      'skin',
      12.7 * sign,
      8,
    );
    for (const offset of [-4.6, 0, 4.6]) disc(12.7 * sign + offset, 15.6, 2.6, 2.3, 2.4, 2.6, 'cheek', 6);
  }
}
// ---------- head ----------
// The Scout's own ball, with the eyes and the mouth where his are. Only the look on it is different.
export const SKULL_SHAPE = HEAD;
part('head');
loft(
  Array.from({ length: 10 }, (unused, i) => {
    const angle = (i / 9 - 0.5) * Math.PI * 0.985;
    return ring(HEAD.r * Math.cos(angle), HEAD.r * Math.cos(angle), HEAD.z + HEAD.r * Math.sin(angle), 0, 0, 18, 0);
  }),
  'skin',
);
for (const side of [-1, 1]) {
  disc(side * 14.4, 13.4, 144.2, 3.7, 2.5, 3, 'cheek', 8);
  disc(side * 8.3, 16.4, HEAD.eyes - 1.5, 8.3, 9.7, 4, 'bag', 14);
  disc(side * 8, 17, HEAD.eyes - 0.9, 7.1, 8.4, 4.6, 'sore', 14); // sleepless eyes, sunk in and sore underneath
  limb(
    [side * 2.4, -23, side > 0 ? 166.4 : 164.6],
    [side * 13.4, -20.2, side > 0 ? 163 : 161.4],
    [
      [0, 1.2],
      [0.4, 1.6],
      [1, 0.6],
    ],
    'brow',
    6,
  );
} // brows that rise to the middle, as when someone pleads
// the Scout's cap, knocked further to the side, with a rip in the crown
{
  const tip = ([x, y, z]) => {
      const tilt = -0.2,
        turn = -0.16,
        movedZ = z - 172,
        ahead = -y,
        across = ahead * Math.cos(tilt) + movedZ * Math.sin(tilt),
        back = movedZ * Math.cos(tilt) - ahead * Math.sin(tilt);
      return [x * Math.cos(turn) + back * Math.sin(turn), -across, 172.6 + back * Math.cos(turn) - x * Math.sin(turn)];
    },
    ringAt = (width, z) => ring(width, width, z, 0, 0, 14, 0).map(tip);
  loft([ringAt(16.6, 164.5), ringAt(17.3, 165.5), ringAt(17.3, 168)], 'cap2');
  loft([ringAt(16.8, 167.5), ringAt(16, 172.5), ringAt(12.2, 177), ringAt(5.5, 179)], 'cap');
  for (const [x, y, z] of [
    [9.6, -7, 176.6],
    [12.4, -3.4, 174.6],
  ])
    limb(
      tip([x, y, z]),
      tip([x + 3.4, y - 1, z + 5]),
      [
        [0, 2.4],
        [0.6, 1.7],
        [1, 0.3],
      ],
      'cap',
      4,
      0.4,
    );
  const peak = (z, group) =>
    Array.from({ length: 9 }, (unused, i) => {
      const angle = (0.12 + (0.76 * i) / 8) * Math.PI;
      return [Math.cos(angle) * (15.6 + group), -(5 + Math.sin(angle) * (20 + group)), z - 1.8 * Math.abs(Math.cos(angle))];
    }).map(tip);
  loft([peak(164.6, 0), peak(166.3, 0.4)], 'cap2');
}
part('head', 'eyes');
for (const side of [-1, 1]) disc(side * 8, 17.2, HEAD.eyes, 6.6, 8.2, 6, 'white', 14);
part('head', 'pupils');
disc(6.4, 22.6, HEAD.pupils - 0.6, 1.9, 2.5, 1.4, 'ink', 10);
disc(-7.4, 22.6, HEAD.pupils + 0.5, 1.3, 1.7, 1.4, 'ink', 10); // tiny, and not quite looking at the same thing
// a howl, pulled down at the corners and crooked, with the few teeth he has left
part('head', 'mouth');
loft(
  [
    [1, 0],
    [1, 0.35],
    [0.88, 1],
  ].map(([scale, offset]) =>
    [
      [-8.4, -3.4],
      [-5, 1.4],
      [0, 2.8],
      [5.2, 2.2],
      [8.6, -1.8],
      [5.6, -5],
      [0, -6],
      [-5.4, -5.4],
    ].map(([x, z]) => [x * scale, -(15.4 + 5 * offset - Math.abs(x) * 0.12), HEAD.mouth + z * scale]),
  ),
  'ink',
);
disc(0.6, 17.6, HEAD.mouth - 3.6, 3.9, 1.5, 3.2, 'tongue', 8);
const fang = (x, z, width, height) =>
  loft(
    [
      [1, 0],
      [0.35, height],
    ].map(([scale, depth]) => ring(width * scale, 0.7, HEAD.mouth + z - depth, x, 20.5, 6, 0.8)),
    'tooth',
  );
fang(-4.2, 1.1, 1.5, 2.2);
fang(-1.1, 2.1, 1.3, 1.5);
fang(3.9, 1.9, 1.5, 2.6);
fang(-2.6, -4.9, 1.2, -1.7);
fang(4, -4.6, 1.2, -1.5);
part('head', 'grit');
loft(
  [
    [1, 0],
    [1, 0.35],
    [0.9, 1],
  ].map(([scale, offset]) =>
    [
      [-8.4, -3.2],
      [-4.6, 1],
      [0, 2.2],
      [4.8, 1.8],
      [8.6, -1.6],
      [4.8, -3],
      [0, -3],
      [-4.6, -3.8],
    ].map(([x, z]) => [x * scale, -(15.6 + 4.6 * offset - Math.abs(x) * 0.12), HEAD.mouth + z * scale]),
  ),
  'ink',
);
for (const [x, z, height] of [
  [-4.6, -1.4, 1.7],
  [-1.6, -0.5, 2],
  [1.6, -0.4, 1.8],
  [4.8, -0.6, 1.6],
])
  box(x, 20.2, HEAD.mouth + z - 0.3, 1.35, 0.7, height * 0.8, 'tooth', 0.2);
// For when nobody is about: heavy lids that hang from above the eyes, lower on the outside, and a mouth that has given up. mid: what the
// lids are pulled down from.
part('head', 'lids');
for (const side of [-1, 1])
  loft(
    [
      [1, 16.6],
      [1, 23.4],
      [0.93, 24.6],
    ].map(([offset, ahead]) =>
      [
        [-7, -1.2],
        [-6.9, 2.6],
        [-4.8, 6.6],
        [0, 8.9],
        [4.8, 6.6],
        [6.9, 3.4],
        [7, 1],
        [0, 0.2],
      ].map(([x, z]) => [side * 8 - side * x * offset, -ahead, HEAD.eyes + (z - 3) * offset + 3]),
    ),
    'lid',
  );
parts.at(-1).mid = [0, -20, HEAD.eyes + 8.9];
part('head', 'slack');
loft(
  [
    [1, 0],
    [1, 0.35],
    [0.88, 1],
  ].map(([scale, offset]) =>
    [
      [-5.4, -3],
      [-2.8, -0.5],
      [0.2, 0.3],
      [3.2, -0.4],
      [5.6, -2.6],
      [2.8, -2.5],
      [0, -2],
      [-2.8, -2.6],
    ].map(([x, z]) => [x * scale, -(16.6 + 4 * offset - Math.abs(x) * 0.12), HEAD.mouth + z * scale]),
  ),
  'ink',
);
fang(-1.4, -0.2, 1.2, 1.3);
export const RAG_PARTS = parts.slice(first);
// How open the eyes, how wide, how open the mouth, and gritted teeth instead, for each face (view.js, express). He is never calm, only
// tired: that one is for when nobody is about, and then the lids and the slack mouth show too.
export const FACE_EXPRESSIONS = {
  focus: [1, 1, 0.75, 0],
  shout: [1.08, 1.03, 1.15, 0],
  grit: [1, 1, 0, 1],
  strain: [0.7, 1, 0, 1],
  dizzy: [0.4, 1, 1.1, 0],
  happy: [1.06, 1.03, 1.15, 0],
  sad: [0.8, 1, 0.9, 0],
  ouch: [0.3, 1.05, 1.1, 0],
  out: [0.1, 1.05, 0.9, 0],
  tired: [1, 1, 0, 0],
};

// ---------- the stick ----------
// The Scout's stick, broken off short of its end and splintered. Same axes as STICK_MODEL.
part('stick');
{
  const bend = y => 2.2 * Math.sin((y + 30) / 21),
    at = (y, radius) =>
      Array.from({ length: 6 }, (unused, i) => {
        const angle = ((i + 0.5) / 6) * 2 * Math.PI;
        return [bend(y) - bend(0) + Math.cos(angle) * radius, y, Math.sin(angle) * radius];
      }),
    backAt = y => bend(y) - bend(0);
  loft([at(-22, 1.8), at(-20, 3), at(-8, 2.8)], 'wood2');
  loft([at(-8.5, 3.3), at(5, 3.3)], 'wrap');
  strip([backAt(-6), -6, 3], [backAt(-6) - 5, -20, 8], 2.4, 'wrap');
  loft([at(4.5, 2.8), at(30, 3.4), at(58, 4.1), at(70, 4.6)], 'wood');
  for (const [x, z, y, radius] of [
    [-2, 0, 86, 2.1],
    [1.8, 1.6, 80, 1.9],
    [1.4, -2, 89, 1.9],
  ])
    limb(
      [backAt(68) + x, 67, z],
      [backAt(80) + x * 1.7, y, z * 1.7],
      [
        [0, radius + 0.6],
        [0.4, radius],
        [1, 0.2],
      ],
      'pale',
      5,
    );
  limb(
    [backAt(44), 44, 0],
    [backAt(44) + 9, 52, 2],
    [
      [0, 2],
      [0.7, 1.5],
      [1, 0.3],
    ],
    'wood2',
    5,
  );
  for (const y of [38, 54])
    limb(
      [backAt(y), y, 0],
      [backAt(y) - 6.5, y + 3, 1.5],
      [
        [0, 1],
        [0.9, 0.9],
        [1, 0.2],
      ],
      'pit',
      5,
    );
} // two bent nails
export const BROKEN_STICK = { name: 'Broken stick', base: 5, hit: [14, 86, 0], tip: 87, butt: -22, part: parts.pop() };
