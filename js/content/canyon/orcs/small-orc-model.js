// The two orcs' bodies and weapons as flat triangles, at a fighter's size and on the fighters' own skeleton (pose.js). They are Big Chop's
// people: the head, the face and
// the chest are his own pieces (big-chop-model.js) made smaller, and hair, clothes and weapon are different for each. Real centimetres in
// the resting pose: x to his left,
// y backwards, z up, as in small-body-kit.js. No drawing here.
import { MODEL_PARTS as CHOP, PAINT_COLORS as HIS } from '../big-chop/big-chop-model.js';
import { modelKit } from '../../../engines/small-enemies/small-body-kit.js';
const { part, loft, ring, blob, box, limb, disc, drawn } = modelKit;

// Big Chop's own pieces, brought to this size. cut: up to where in the piece, by the first triangle of a colour.
const HEAD_SHAPE = { size: [0.92, 0.9, 0.92], at: [0, 2, 126.5] },
  CHEST = { size: [0.72, 0.74, 0.78], at: [0, 0, 83] };
const smaller = (group, bone, { size: [width, depth, height], at: [x, ahead, z] }, cut) => {
  const own = CHOP.find(part => part.bone === bone && part.group === group),
    count = cut ? own.c.indexOf(cut) : own.c.length,
    list = [];
  for (let i = 0; i < count * 9; i += 3)
    list.push(x - own.v[i] * 100 * width, -(ahead + own.v[i + 2] * 100 * depth), z + own.v[i + 1] * 100 * height);
  // Left and right change places in the other game's axes, so every triangle is turned round.
  const offset = [];
  for (let i = 0; i < list.length; i += 9) offset.push(...list.slice(i, i + 3), ...list.slice(i + 6, i + 9), ...list.slice(i + 3, i + 6));
  return { bone: bone === 'chest' ? 'spine_03' : 'head', group, v: offset, c: own.c.slice(0, count) };
};
const face = () => [
    smaller('body', 'head', HEAD_SHAPE, 'gold'),
    ...['eyes', 'pupils', 'brows', 'mouth', 'grit'].map(group => smaller(group, 'head', HEAD_SHAPE)),
  ],
  chest = (size = CHEST.size) => smaller('body', 'chest', { ...CHEST, size }, 'leather');
// A point on his head, in Big Chop's own measures: right, up, forward.
const on = (x, y, z) => [
  HEAD_SHAPE.at[0] - x * 100 * HEAD_SHAPE.size[0],
  -(HEAD_SHAPE.at[1] + z * 100 * HEAD_SHAPE.size[1]),
  HEAD_SHAPE.at[2] + y * 100 * HEAD_SHAPE.size[2],
];
// A tuft or a lock along points on his head: [point, half width, half depth].
const lock = (rows, col) =>
  loft(
    rows.map(([point, width, depth]) => {
      const [x, y, z] = on(...point);
      return [
        [width, depth],
        [-width, depth],
        [-width, -depth],
        [width, -depth],
      ].map(([across, back]) => [x + across, y + back, z]);
    }),
    col,
  );
const tooth = (across, back, radius, col = 'tusk') =>
  limb(
    across,
    back,
    [
      [0, radius],
      [0.45, radius * 0.8],
      [1, 0.2],
    ],
    col,
    6,
  );

const OUT = 2.6; // the legs are so thick that they stand a little further apart than their bones
const shoulderAt = scale => [22.3 * scale, 0, 119.8],
  elbowAt = scale => [45.1 * scale, 0, 99.2],
  wristAt = scale => [66.4 * scale, 0, 80.1],
  handAt = scale => [76.6 * scale, 0, 70.9],
  HIP = scale => [(10.6 + OUT) * scale, 0, 70],
  KNEE = scale => [(11.7 + OUT) * scale, -1, 40.3],
  FOOT = scale => [(12.7 + OUT * 0.5) * scale, 0, 11.7],
  both = make => {
    for (const [side, sign] of [
      ['l', 1],
      ['r', -1],
    ])
      make(side, sign);
  };
// What all three have: a thick neck, heavy arms and big fists. more adds what they wear on them.
const arms = more =>
  both((side, sign) => {
    part('clavicle_' + side);
    limb(
      [13 * sign, 0, 118],
      shoulderAt(sign),
      [
        [0, 8],
        [0.6, 11.5],
        [1.25, 10],
      ],
      'skin',
    );
    part('upperarm_' + side);
    limb(
      shoulderAt(sign),
      elbowAt(sign),
      [
        [-0.22, 7.5],
        [0, 11.6],
        [0.34, 11.4],
        [0.75, 8.6],
        [1.06, 7.6],
      ],
      'skin',
    );
    more.upper?.(side, sign);
    part('lowerarm_' + side);
    limb(
      elbowAt(sign),
      wristAt(sign),
      [
        [-0.14, 6.6],
        [0.1, 8.8],
        [0.42, 9.6],
        [0.86, 7.4],
        [1.02, 7],
      ],
      'skin',
    );
    more.lower?.(side, sign);
    part('hand_' + side);
    limb(
      wristAt(sign),
      handAt(sign),
      [
        [-0.05, 7],
        [0.18, 9.2],
        [0.85, 9.8],
        [1.14, 6.8],
      ],
      'skin',
    );
    limb(
      [handAt(sign)[0] - 6.5 * sign, -7, 79],
      [handAt(sign)[0] - 6.5 * sign, -11.4, 75],
      [
        [0, 3.4],
        [0.6, 3.8],
        [1, 2.2],
      ],
      'skin2',
      6,
    );
  });
const neck = () => {
  part('neck_01');
  blob(
    [
      [11, 10, 117],
      [11.5, 10.5, 124],
      [10, 9.5, 133],
    ],
    'skin2',
    0,
    8,
  );
};
const trousers = (col, col2) => {
  part('pelvis');
  blob(
    [
      [17, 13.4, 63],
      [24, 18, 69],
      [24.6, 18.8, 78],
      [22, 17.2, 86],
    ],
    col,
  );
  both((side, sign) => {
    part('thigh_' + side);
    limb(
      HIP(sign),
      KNEE(sign),
      [
        [-0.14, 12],
        [0.06, 15.6],
        [0.42, 16],
        [0.8, 13.4],
        [1.08, 11.6],
      ],
      col,
    );
    part('calf_' + side);
    limb(
      KNEE(sign),
      FOOT(sign),
      [
        [-0.16, 10],
        [0.04, 11.6],
        [0.32, 13.2],
        [0.66, 11.2],
        [1, 9.8],
      ],
      col2,
    );
  });
};
const belt = (col, buckle) => {
  part('spine_01');
  blob(
    [
      [21, 17, 80],
      [23.6, 19, 81.6],
      [23.6, 19, 88],
      [21, 17, 89.6],
    ],
    col,
  );
  if (buckle) {
    disc(0, 18.4, 85, 6.4, 5.6, 3, buckle, 8);
    disc(0, 21, 85, 3.2, 2.9, 1.2, 'iron2', 6);
  }
};
// A skirt of dark hide down to his knees: a wide band that hangs from the belt, and under it long ragged strips. Those at the sides swing
// with his thighs, so that no leg comes through.
const kilt = (drop, cols) => {
  const count = drop.length,
    strip = (across, width, rows, col) => {
      const pointAt = (share, swell, z) => [26 * swell * Math.cos(share), -21.5 * swell * Math.sin(share), z];
      const strips = rows.map(([z, swell, scale]) => [
        pointAt(across - width * scale, swell - 0.09, z),
        pointAt(across + width * scale, swell - 0.09, z),
        pointAt(across + width * scale, swell, z),
        pointAt(across - width * scale, swell, z),
      ]);
      for (let i = 1; i < strips.length; i++) loft([strips[i - 1], strips[i]], col);
    }; // piece by piece: a bent strip isn't convex
  part('pelvis');
  for (let i = 0; i < 12; i++)
    strip(
      ((i + 0.5) / 12) * 2 * Math.PI,
      (Math.PI / 12) * 1.12,
      [
        [84, 0.98, 1],
        [74, 1.17, 1.02],
        [i % 2 ? 62 : 58, 1.31, 0.8],
      ],
      cols[2],
    );
  drop.forEach((height, i) => {
    const angle = ((i + 0.5) / count) * 2 * Math.PI,
      x = Math.cos(angle);
    part(Math.abs(x) < 0.3 ? 'pelvis' : x > 0 ? 'thigh_l' : 'thigh_r');
    strip(
      angle,
      (Math.PI / count) * 1.16,
      [
        [78, 1.0, 1],
        [60, 1.22, 1.06],
        [84 - height * 0.86, 1.36, 1.0],
        [84 - height, 1.4, 0.45],
      ],
      cols[i % 2],
    );
  });
};
const boots = toe =>
  both((side, sign) => {
    const x = (12.7 + OUT * 0.5) * sign;
    part('foot_' + side);
    blob(
      [
        [10.8, 10.8, 3, 1],
        [11.4, 11.4, 8, 0],
        [11, 11, 15, -1],
      ],
      'leather',
      x,
      8,
    );
    part('ball_' + side);
    blob(
      [
        [11.6, 15.2, 0, 5],
        [12.2, 16, 1.2, 5],
        [12.2, 16, 3, 5],
      ],
      'ink',
      x,
      8,
    );
    blob(
      [
        [11.6, 15, 2.8, 5],
        [11.2, 14.2, 7.6, 5],
        [8, 10, 12, 3],
      ],
      'leather',
      x,
      8,
    );
    if (toe)
      blob(
        [
          [10, 5.6, 1.6, 17],
          [10.6, 6, 5.4, 16.4],
          [7.4, 4, 10.4, 14.2],
        ],
        toe,
        x,
        8,
      );
  });

// ---------- 1: the one with the club. Bare chest, a hide kilt and bare feet, hair in a topknot, a full beard. ----------
const brute = () => {
  const own = face(),
    colour = chest(),
    more = drawn(() => {
      neck();
      trousers('skin2', 'skin');
      belt('rope');
      kilt([44, 48, 42, 47, 43, 48, 42, 46, 45, 49, 42, 46], ['hide2', 'hide3', 'hide4']);
      part('spine_03');
      {
        const count = 9,
          toothAt = i => {
            const angle = (i / (count - 1) - 0.5) * 2.35;
            return [Math.sin(angle) * 19.5, -(10 + 15.4 * Math.cos(angle)), 119.6 - 11.5 * Math.cos(angle) ** 2];
          };
        for (let i = 1; i < count; i++)
          limb(
            toothAt(i - 1),
            toothAt(i),
            [
              [-0.05, 1.1],
              [1.05, 1.1],
            ],
            'leather2',
            5,
          );
        for (let i = 1; i < count - 1; i++) {
          const [x, y, z] = toothAt(i),
            big = i === 4 ? 1.35 : 1;
          tooth([x, y - 0.8, z + 1], [x * 0.97, y - 2.2, z - 8.6 * big], 2.1 * big);
        }
      } // a string of teeth
      arms({
        lower: (side, sign) => {
          limb(
            elbowAt(sign),
            wristAt(sign),
            [
              [0.4, 9.9],
              [0.46, 10.6],
              [0.9, 8.6],
              [0.98, 7.8],
            ],
            'hide',
          );
          for (const along of [0.55, 0.72, 0.88])
            limb(
              elbowAt(sign),
              wristAt(sign),
              [
                [along - 0.03, 10.9 - 3.4 * (along - 0.46)],
                [along + 0.03, 10.7 - 3.4 * (along - 0.46)],
              ],
              'rope',
            );
        },
        upper: (side, sign) => {
          if (sign < 0)
            limb(
              shoulderAt(sign),
              elbowAt(sign),
              [
                [0.5, 11.2],
                [0.54, 11.8],
                [0.64, 11.2],
                [0.68, 10.4],
              ],
              'rope',
            );
        },
      });
      both((side, sign) => {
        const x = (12.7 + OUT * 0.5) * sign;
        part('calf_' + side);
        limb(
          KNEE(sign),
          FOOT(sign),
          [
            [0.32, 13],
            [0.38, 14.4],
            [0.86, 12],
            [0.92, 10.6],
          ],
          'hide',
        );
        limb(
          KNEE(sign),
          FOOT(sign),
          [
            [0.48, 14.6],
            [0.54, 14.2],
          ],
          'rope',
        );
        limb(
          KNEE(sign),
          FOOT(sign),
          [
            [0.7, 13.3],
            [0.76, 12.9],
          ],
          'rope',
        );
        part('foot_' + side);
        blob(
          [
            [10, 10, 2.5, 1],
            [10.6, 10.8, 8, 0],
            [10, 10, 15, -0.5],
          ],
          'skin',
          x,
          8,
        );
        part('ball_' + side);
        blob(
          [
            [11.4, 14.2, 0, 4.5],
            [11.8, 14.6, 2, 4.5],
            [9.6, 11.6, 8.6, 2.6],
          ],
          'skin',
          x,
          8,
        );
        for (const offset of [-7, 0, 7]) disc(x + offset, 17.4, 3.2, 3.6, 3.3, 3.6, 'skin2', 6);
      });
      // hair drawn tightly back into a knot, which falls over behind him
      part('head');
      lock(
        [
          [[0, 0.36, -0.02], 14, 13],
          [[0, 0.435, -0.03], 9, 9],
        ],
        'hair',
      );
      lock(
        [
          [[0, 0.42, -0.03], 5, 5],
          [[0, 0.455, -0.035], 5.6, 5.6],
        ],
        'rope',
      );
      lock(
        [
          [[0, 0.45, -0.035], 4.6, 4.6],
          [[0, 0.52, -0.05], 8, 7.6],
          [[0, 0.585, -0.09], 6.6, 6.4],
          [[0, 0.61, -0.13], 2.4, 2.4],
        ],
        'hair',
      );
      lock(
        [
          [[0, 0.56, -0.12], 4.6, 3.4],
          [[0, 0.47, -0.24], 5, 3],
          [[0, 0.33, -0.3], 3.6, 2.4],
          [[0, 0.22, -0.31], 0.6, 0.6],
        ],
        'hair2',
      );
      // the beard hangs from the jaw, between and beside the tusks
      for (const [x, width, height] of [
        [-0.17, 4, 0.1],
        [-0.06, 5.6, 0.15],
        [0.06, 5.6, 0.15],
        [0.17, 4, 0.1],
      ])
        lock(
          [
            [[x, 0.015, 0.225], width, 4.2],
            [[x * 0.95, -0.03, 0.255], width * 0.96, 4],
            [[x * 0.72, -0.03 - height * 0.55, 0.25], width * 0.66, 2.8],
            [[x * 0.55, -0.03 - height, 0.235], 0.6, 0.6],
          ],
          Math.abs(x) < 0.1 ? 'hair' : 'hair2',
        );
    });
  return [colour, ...own, ...more];
};
// ---------- 2: the one with the axe. Big Chop's young cousin: long dark brown hair, strap, one iron shoulder, leather trousers and boots.
// ----------
const raider = () => {
  const colour = chest(),
    own = face(),
    more = drawn(() => {
      neck();
      trousers('leather2', 'leather2');
      belt('leather', 'gold');
      part('pelvis');
      box(0, 17.6, 71, 7.6, 2.2, 12.5, 'cloth', 0.3);
      box(0, -17.6, 71, 8, 2.2, 12.5, 'cloth', 0.3);
      for (const side of [-1, 1]) box(side * 24.6, 2, 74, 2.6, 8, 9, 'fur2', 0.3);
      part('spine_03');
      {
        const at = along => [19 - 37 * along, 18.6 + 7.6 * Math.sin(Math.PI * Math.min(1, 0.06 + along * 0.98)) ** 0.7, 119 - 31 * along],
          edge = along => {
            const [x, ahead, z] = at(along);
            return [
              [2.9, 0, 3.2],
              [2.9, 2.6, 3.2],
              [-2.9, 2.6, -3.2],
              [-2.9, 0, -3.2],
            ].map(([across, back, height]) => [x + across, -(ahead + back), z + height]);
          };
        for (let i = 0; i < 6; i++) loft([edge(i / 6), edge((i + 1) / 6)], 'leather');
        const [x, ahead, z] = at(0.5);
        disc(x, ahead + 1.4, z, 5.4, 5.4, 2.2, 'iron', 8);
        disc(x, ahead + 3.4, z, 2.6, 2.6, 1.2, 'gold', 6);
      }
      {
        const back = along => [19 - 37 * along, -(-19 - 4 * Math.sin(Math.PI * along)), 119 - 31 * along];
        for (let i = 0; i < 4; i++)
          limb(
            back(i / 4),
            back((i + 1) / 4),
            [
              [0, 3.6],
              [1, 3.6],
            ],
            'leather',
            6,
            0.5,
          );
      }
      arms({
        upper: (side, sign) => {
          if (sign > 0) {
            limb(
              shoulderAt(sign),
              elbowAt(sign),
              [
                [-0.42, 8],
                [-0.3, 14.4],
                [0.14, 15.6],
                [0.22, 14.8],
              ],
              'iron2',
              8,
            );
            limb(
              shoulderAt(sign),
              elbowAt(sign),
              [
                [-0.5, 6],
                [-0.34, 12.4],
                [-0.06, 13.6],
                [0.0, 16.2],
                [0.04, 15.4],
              ],
              'iron',
              8,
            );
            for (const [across, ahead] of [
              [-0.18, -6],
              [-0.18, 6],
            ]) {
              const point = [
                shoulderAt(sign)[0] + (elbowAt(sign)[0] - shoulderAt(sign)[0]) * across + 8,
                ahead,
                shoulderAt(sign)[2] + (elbowAt(sign)[2] - shoulderAt(sign)[2]) * across + 9.5,
              ];
              tooth(point, [point[0] + 5.5, point[1] * 1.25, point[2] + 10], 3.4);
            }
          } else
            limb(
              shoulderAt(sign),
              elbowAt(sign),
              [
                [0.52, 10.8],
                [0.56, 11.4],
                [0.68, 10.8],
                [0.72, 10],
              ],
              'wrap',
            );
        },
        lower: (side, sign) => {
          limb(
            elbowAt(sign),
            wristAt(sign),
            [
              [0.44, 9.8],
              [0.5, 10.6],
              [0.92, 8.8],
              [0.98, 8],
            ],
            ['iron2', 'leather', 'iron2'],
          );
        },
      });
      boots('iron');
      both((side, sign) => {
        part('calf_' + side);
        limb(
          KNEE(sign),
          FOOT(sign),
          [
            [0.34, 12.8],
            [0.42, 14.8],
            [0.66, 14.2],
            [0.74, 12.2],
          ],
          ['fur2', 'fur', 'fur2'],
        );
      });
      // Long hair, parted in the middle, falls down his back; a loose lock in front of each ear.
      part('head');
      lock(
        [
          [[0, 0.3, -0.02], 20.6, 19.4],
          [[0, 0.375, -0.02], 17.4, 16.4],
          [[0, 0.43, -0.02], 9.4, 9.4],
        ],
        'hair',
      );
      lock(
        [
          [[0, 0.4, -0.03], 16, 13],
          [[0, 0.25, -0.13], 21.4, 11],
          [[0, 0.08, -0.17], 21, 8.6],
          [[0, -0.1, -0.2], 18.6, 6.4],
          [[0, -0.24, -0.21], 13, 4],
        ],
        'hair',
      );
      lock(
        [
          [[0, 0.445, 0.05], 1.1, 13],
          [[0, 0.452, 0.05], 0.9, 12],
        ],
        'hair2',
      );
      for (const side of [-1, 1])
        lock(
          [
            [[side * 0.215, 0.29, 0.09], 3.4, 7],
            [[side * 0.245, 0.12, 0.08], 3.6, 6.4],
            [[side * 0.25, 0.0, 0.05], 2.8, 4.6],
            [[side * 0.245, -0.08, 0.03], 0.8, 1],
          ],
          'hair',
        );
      {
        const [x, y, z] = on(-0.325, 0.12, 0.045);
        limb(
          [x - 1, y, z],
          [x + 1, y, z],
          [
            [0, 2.8],
            [1, 2.8],
          ],
          'gold',
          8,
        );
      }
    }); // a ring in his left ear
  return [colour, ...own, ...more];
};
export const ORC_BODIES = { orcclub: brute(), orcaxe: raider() };
const GREEN = {
  ...HIS,
  iron: '#7C8398',
  iron2: '#50566A',
  rope: '#D9BE8A',
  hide: '#A97F4E',
  hide2: '#5E3B24',
  hide3: '#4C2E1C',
  hide4: '#6E472C',
};
export const ORC_PAINTS = {
  orcclub: { ...GREEN, skin: '#8DAE4B', skin2: '#6F8F38', lip: '#5C7A2E', hair: '#2F2A33', hair2: '#433B47' },
  orcaxe: { ...GREEN, hair: '#4A2E1E', hair2: '#5F3D28' },
};
export { HEAD_SHAPE };
// How open the eyes, how wide, how open the mouth, and gritted teeth instead, for each face (view.js, express).
export const FACE_EXPRESSIONS = {
  focus: [1, 1, 0, 1],
  shout: [1.05, 1.05, 2.1, 0],
  grit: [0.8, 1, 0, 1],
  strain: [0.7, 1, 0, 1],
  smirk: [0.8, 1, 0, 1],
  dizzy: [0.4, 1, 1.5, 0],
  happy: [1, 1.05, 1.9, 0],
  sad: [0.6, 1, 1, 0],
  ouch: [0.2, 1.05, 0, 1],
  out: [0.08, 1.05, 1.1, 0],
};

// ---------- the weapons ----------
// y runs from the right hand to the tip, x towards the leading side, in centimetres. hit: from, to and how far to the side the part that
// strikes is.
export const ORC_WEAPON_PAINT = {
  wood: '#8B5A33',
  wood2: '#6B4226',
  pale: '#D9AE74',
  wrap: '#D9BE8A',
  iron: '#6E7486',
  iron2: '#4B5062',
  steel: '#AEB6C6',
  edge: '#EEF2F8',
  gold: '#F4C542',
  cloth: '#A8443A',
};
const around = (y, width, depth = width, count = 8, x = 0, z = 0) =>
  Array.from({ length: count }, (unused, i) => {
    const angle = ((i + 0.5) / count) * 2 * Math.PI;
    return [x + Math.cos(angle) * width, y, z + Math.sin(angle) * depth];
  });
const slab = (x, low, high, width) => [
  [x, low, width],
  [x, high, width],
  [x, high, -width],
  [x, low, -width],
];
const [club, axe] = drawn(() => {
  // A young tree, torn out and trimmed: thin where he holds it, as thick as his thigh at the end, with knots and the stumps of branches.
  part('orcclub');
  loft([around(-30, 2.6), around(-28, 3.9), around(-24, 3.9), around(-21, 2.9)], 'wood2');
  loft([around(-22, 2.9), around(12, 3.2)], 'wood');
  for (const y of [-18, -11, -4, 3, 10]) loft([around(y - 2.6, 3.5), around(y, 4.1), around(y + 2.6, 3.5)], 'wrap');
  loft(
    [
      around(11, 3.3),
      around(28, 4.9, 4.9, 8, 0.4),
      around(46, 7.4, 7.2, 8, 0.2),
      around(64, 9.8, 9.4, 8, -0.3),
      around(80, 11, 10.6, 8, 0),
      around(88, 10.4, 10),
    ],
    ['wood2', 'wood', 'wood', 'wood', 'wood'],
  );
  loft([around(87.6, 10.2, 9.8), around(91, 8.2, 7.8)], 'pale');
  loft([around(90.8, 4.6, 4.4), around(91.6, 4.2, 4)], 'wood');
  for (const [y, angle, radius, height] of [
    [42, 0.6, 3.2, 5],
    [58, 3.4, 4, 5.5],
    [72, 1.9, 4.4, 5],
    [76, 5.0, 4.2, 5.5],
    [60, 5.6, 3.4, 4.5],
  ]) {
    const cos = Math.cos(angle),
      sin = Math.sin(angle),
      back = y * 0.128;
    limb(
      [cos * (back - 2), y, sin * (back - 2)],
      [cos * (back + height), y + 3.4, sin * (back + height)],
      [
        [0, radius],
        [0.7, radius * 0.8],
        [1, radius * 0.62],
      ],
      'wood2',
      6,
    );
    limb(
      [cos * (back + height - 0.4), y + 3.2, sin * (back + height - 0.4)],
      [cos * (back + height + 0.7), y + 3.6, sin * (back + height + 0.7)],
      [
        [0, radius * 0.56],
        [1, radius * 0.5],
      ],
      'pale',
      6,
    );
  }
  // Big Chop's axe for one hand: a short haft and a single broad edge.
  part('orcaxe');
  loft([around(-17, 1.8), around(-15.5, 3.4), around(-11.5, 3.4), around(-9.5, 2.6)], 'iron2');
  loft([around(-10, 2.4, 2.4, 6), around(58, 2.7, 2.7, 6)], 'wood');
  for (const y of [-6, 0, 6]) loft([around(y - 2.8, 2.9), around(y, 3.4), around(y + 2.8, 2.9)], 'cloth');
  loft([around(57.5, 2.6), around(59, 3.8), around(63, 1.4)], 'iron');
  loft([around(38, 4, 3.6), around(39.6, 5, 4.4), around(54.4, 5, 4.4), around(56, 4, 3.6)], 'iron2');
  loft([slab(3.6, 40, 54, 3.4), slab(10, 36.6, 56, 2.8), slab(16, 31, 60.5, 2.2), slab(19.4, 28.5, 62.5, 1.7)], ['iron', 'steel', 'iron']);
  {
    const colour = [-1, -0.55, 0, 0.55, 1];
    loft(
      colour.map(up => [
        [18.8, 45.5 + up * 17, 1.7],
        [24.8 - 4.4 * up * up, 45.5 + up * 19.5, 0],
        [18.8, 45.5 + up * 17, -1.7],
      ]),
      'edge',
    );
  }
  loft([slab(-4, 41.5, 52.5, 3.2), slab(-8, 43, 51, 2.8), slab(-9.4, 44.4, 49.6, 1.8)], 'iron2');
  for (const z of [-4.5, 4.5]) box(0, -47, z, 1.7, 1.7, 0.9, 'gold');
});
export const ORC_WEAPONS = {
  orcclub: { name: 'Wooden club', base: 14, hit: [34, 91, 0], tip: 91, butt: -30, part: club },
  orcaxe: { name: 'Small axe', base: 12, hit: [29, 63, 23], tip: 63, butt: -17, part: axe },
};
