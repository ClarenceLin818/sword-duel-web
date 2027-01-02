// The Peasant's body and his hoe as flat triangles, at a fighter's size and on the fighters' own skeleton (pose.js): a worn out farmer of
// the samurai level, in a patched
// and torn jacket, with a frayed straw hat pushed back so that his tired face shows. Our own design. Real centimetres in the resting pose:
// x to his left, y backwards,
// z up, as in small-body-kit.js. No drawing here.
import { modelKit } from '../../../engines/small-enemies/small-body-kit.js';
import { HEAD, roundHead } from '../../../engines/small-enemies/round-head.js';
const { part, parts, loft, ring, blob, box, limb, disc, drawn } = modelKit;
export const PAINT_COLORS = {
  skin: '#D49C70',
  skin2: '#B9805A',
  bag: '#A8705A',
  cheek: '#C2845E',
  nose: '#C98D63',
  white: '#F6EFDC',
  ink: '#2B2430',
  tongue: '#B5564A',
  stubble: '#9C745C',
  hair: '#4A4246',
  hair2: '#6E6568',
  coat: '#9A8765',
  coat2: '#7F6D50',
  coat3: '#665640',
  lining: '#4B4036',
  patch: '#5F7391',
  patch2: '#A9614B',
  stitch: '#E2D6B4',
  trousers: '#6C6663',
  trousers2: '#524D4C',
  rope: '#CDB272',
  rope2: '#A88C4F',
  rag: '#CFC3A5',
  rag2: '#AFA283',
  straw: '#D9BA6A',
  straw2: '#BE9A4C',
  straw3: '#A07E3B',
};
export { HEAD };

const shoulderAt = scale => [22.3 * scale, 0, 119.8],
  elbowAt = scale => [45.1 * scale, 0, 99.2],
  wristAt = scale => [66.4 * scale, 0, 80.1],
  handAt = scale => [76.6 * scale, 0, 70.9],
  HIP = scale => [10.6 * scale, 0, 70],
  KNEE = scale => [11.7 * scale, -1, 40.3],
  FOOT = scale => [12.7 * scale, 0, 11.7],
  between = (from, to, share) => from.map((value, i) => value + (to[i] - value) * share);
// A torn strip that hangs down from an edge: from its two upper corners to a point. in: the way to the inside, for its thickness.
const shred = (start, end, tip, inwards, col) => {
  const inn = point => point.map((value, i) => value + inwards[i]),
    pointAt = share => between(between(start, end, share), tip, 0.62);
  loft(
    [
      [start, end, inn(end), inn(start)],
      [pointAt(0.14), pointAt(0.92), inn(pointAt(0.92)), inn(pointAt(0.14))],
      [
        between(pointAt(0.3), tip, 0.8),
        between(pointAt(0.7), tip, 0.8),
        inn(between(pointAt(0.7), tip, 0.8)),
        inn(between(pointAt(0.3), tip, 0.8)),
      ],
    ],
    col,
  );
};
// Torn cloth all the way round a sleeve or a trouser leg: long gives how far each strip hangs past the end, in centimetres.
const torn = (start, end, share, radius, long, col) => {
  const way = between(
      [0, 0, 0],
      end.map((value, i) => value - start[i]),
      1 / Math.hypot(...end.map((value, i) => value - start[i])),
    ),
    aside = (() => {
      const list = [-way[2], 0, way[0]],
        length = Math.hypot(...list);
      return list.map(x => x / length);
    })(),
    across = [way[1] * aside[2] - way[2] * aside[1], way[2] * aside[0] - way[0] * aside[2], way[0] * aside[1] - way[1] * aside[0]],
    colour = between(start, end, share),
    count = long.length;
  const on = (angleAt, far, away) =>
    colour.map((value, axis) => value + way[axis] * far + (aside[axis] * Math.cos(angleAt) + across[axis] * Math.sin(angleAt)) * away);
  long.forEach((length, i) => {
    const angleAt = side => ((i + side) / count) * 2 * Math.PI,
      mid = on(angleAt(0.5), 0, 1).map((value, axis) => colour[axis] - value);
    shred(
      on(angleAt(-0.04), -1, radius),
      on(angleAt(1.04), -1, radius),
      on(angleAt(0.5), length, radius * 1.04),
      mid.map(value => value * 1.5),
      col[i % col.length],
    );
  });
};
// A patch sewn on: x, f and z of its middle, how far it leans to the side, and stitches round it. back: on his back.
const patch = (x, ahead, z, width, height, turn, col, back = 1) => {
  const cos = Math.cos(turn),
    sin = Math.sin(turn),
    at = (up, value, offset) => [x + up * cos - value * sin, -(ahead + offset * back), z + value * cos + up * sin];
  loft(
    [
      [-3, 1],
      [1.1, 0.96],
    ].map(([offset, scale]) => [
      at(-width * scale, -height * scale, offset),
      at(width * scale, -height * scale, offset),
      at(width * scale * 0.9, height * scale, offset),
      at(-width * scale, height * scale * 0.94, offset),
    ]),
    col,
  );
  const stitch = (up, value, halfAcross, halfUp) =>
    loft(
      [0.9, 1.9].map(offset => [
        at(up - halfAcross - halfUp * 0.35, value - halfUp - halfAcross * 0.35, offset),
        at(up + halfAcross - halfUp * 0.35, value + halfUp - halfAcross * 0.35, offset),
        at(up + halfAcross + halfUp * 0.35, value + halfUp + halfAcross * 0.35, offset),
        at(up - halfAcross + halfUp * 0.35, value - halfUp + halfAcross * 0.35, offset),
      ]),
      'stitch',
    );
  for (const scale of [-0.55, 0.05, 0.6]) {
    stitch(width * scale, height * 0.92, 0, 1.3);
    stitch(width * scale, -height * 0.94, 0, 1.3);
    stitch(-width * 0.96, height * scale, 1.3, 0);
    stitch(width * 0.92, height * scale, 1.3, 0);
  }
};

const body = drawn(() => {
  // ---------- body: thin, in a short jacket tied with a rope ----------
  part('pelvis');
  blob(
    [
      [14, 11.5, 64],
      [18, 14.5, 68],
      [18.5, 15, 78],
      [17.5, 14, 84],
    ],
    'trousers',
  );
  {
    // The jacket's skirt has come apart into strips of all lengths.
    const at = (angle, width, z) => [Math.cos(angle) * width, -Math.sin(angle) * width * 0.84, z],
      sides = 11,
      LONG = [14, 7, 17, 5, 13, 19, 6, 16, 9, 18, 6];
    blob(
      [
        [18.6, 15.4, 87],
        [20.6, 17.2, 81],
        [23, 19.4, 72.5],
        [21, 17.4, 72.5],
      ],
      ['coat', 'coat2'],
    );
    LONG.forEach((length, i) => {
      const across = ((i - 0.06) / sides) * 2 * Math.PI,
        back = ((i + 1.06) / sides) * 2 * Math.PI,
        middle = (across + back) / 2;
      shred(
        at(across, 22.6, 74.5),
        at(back, 22.6, 74.5),
        at(middle, 23.6 + length * 0.16, 73 - length),
        [-Math.cos(middle) * 1.8, Math.sin(middle) * 1.8, 0],
        i % 3 === 1 ? ['coat2', 'coat3'] : ['coat', 'coat2'],
      );
    });
  }
  part('spine_01');
  blob(
    [
      [18.6, 14.8, 79],
      [19.6, 15.6, 81],
      [19.6, 15.6, 86],
      [18.6, 14.8, 88],
    ],
    'coat2',
  );
  for (const [z, colour] of [
    [81.4, 'rope'],
    [84.8, 'rope2'],
  ])
    blob(
      [
        [19.8, 15.8, z - 1.8],
        [21.2, 17.2, z - 0.6],
        [21.2, 17.2, z + 0.6],
        [19.8, 15.8, z + 1.8],
      ],
      colour,
    ); // the rope, twice round
  box(5.4, 17.6, 83, 3.6, 2.6, 3.2, 'rope');
  limb(
    [4.4, -18.6, 82],
    [2.4, -20.6, 67],
    [
      [0, 1.7],
      [0.8, 1.6],
      [0.9, 2.4],
      [1, 1],
    ],
    'rope',
    6,
  );
  limb(
    [6.8, -18.4, 82],
    [9.6, -20.4, 71],
    [
      [0, 1.7],
      [0.76, 1.5],
      [0.88, 2.4],
      [1, 1],
    ],
    'rope2',
    6,
  );
  part('spine_03');
  blob(
    [
      [17.6, 14, 86],
      [19.4, 15.4, 92],
      [20.8, 16.4, 103],
      [20.4, 15.8, 113],
      [15.5, 12.4, 121.5],
    ],
    ['coat2', 'coat', 'coat', 'coat'],
  );
  // His chest shows where the jacket gapes, with the collarbones, and the collar crosses his left side over his right.
  loft(
    [
      [124, 9.4, 10.4],
      [116, 8.8, 15.4],
      [106, 5, 17.2],
      [97, 0.8, 17],
    ].map(([z, width, ahead]) => [
      [-width, -(ahead - 4), z],
      [-width * 0.6, -ahead, z],
      [width * 0.6, -ahead, z],
      [width, -(ahead - 4), z],
    ]),
    'skin',
  );
  for (const side of [-1, 1])
    limb(
      [side * 1.8, -15.4, 117.5],
      [side * 8.2, -13.6, 120],
      [
        [0, 0.7],
        [0.5, 1.2],
        [1, 0.7],
      ],
      'skin2',
      5,
    );
  const collar = (scale, col, offset, end) =>
    loft(
      [
        [scale * 9.6, 11.6, 124.5],
        [scale * 9.8, 16.4, 116],
        [scale * 5.6, 18, 106],
        [scale * 0, 18.4, 97],
        [-scale * end, 17, 88.5],
      ].map(([x, ahead, z]) => [
        [x - 2.6, -(ahead + offset - 3.4), z],
        [x - 2.6, -(ahead + offset), z],
        [x + 2.6, -(ahead + offset), z],
        [x + 2.6, -(ahead + offset - 3.4), z],
      ]),
      col,
    );
  collar(-1, 'coat3', 0, 4.6);
  collar(1, 'coat3', 1.1, 5.2);
  patch(-13, 15.4, 99, 4.6, 5, -0.18, 'patch');
  patch(7.5, -15.8, 99.5, 6.6, 6, 0.22, 'patch2', -1); // one in front, and one on his back
  loft(
    [
      [0, 1],
      [1, 1],
    ].map(([offset]) =>
      [
        [-13, 112],
        [-7.5, 113.5],
        [-3.4, 109],
        [-6, 104.6],
        [-10.4, 101.4],
        [-12.2, 106.6],
      ].map(([x, z]) => [x, 15 + offset * 1.2, z]),
    ),
    'skin2',
  ); // a hole at the back, with skin under it
  for (const [x, z, length] of [
    [-12.6, 112, 6],
    [-8.6, 113.4, 5],
    [-5, 111.4, 4],
  ])
    shred([x - 1.6, 15.6, z + 0.8], [x + 1.8, 15.6, z + 0.8], [x + 0.4, 18.6, z - length], [0, -1, 0], ['coat2', 'coat3']);
  part('spine_05');
  blob(
    [
      [18, 14, 113.5],
      [19.6, 15, 117.5],
      [15.5, 12.4, 122.5],
      [10.4, 9.2, 126],
    ],
    ['coat', 'coat2', 'coat3'],
  );
  part('neck_01');
  blob(
    [
      [6.4, 6.2, 119],
      [6.4, 6.2, 134],
    ],
    'skin2',
    0,
    8,
  );
  for (const [side, sign] of [
    ['l', 1],
    ['r', -1],
  ]) {
    const left = sign > 0;
    // One sleeve ends above the elbow, the other hangs in strips below it. A rag is wound round the right wrist.
    part('upperarm_' + side);
    limb(
      shoulderAt(sign),
      elbowAt(sign),
      [
        [-0.16, 6],
        [-0.02, 8.4],
        [0.3, 8.8],
        [left ? 0.55 : 0.92, 8.4],
      ],
      ['coat', 'coat', left ? 'coat2' : 'coat'],
    );
    torn(shoulderAt(sign), elbowAt(sign), left ? 0.55 : 0.92, 8.4, left ? [7, 3, 9, 4, 6, 10, 3] : [4, 7, 3, 6, 4, 8, 5], [
      'coat2',
      'coat3',
      'coat2',
    ]);
    limb(
      shoulderAt(sign),
      elbowAt(sign),
      [
        [0.4, 5.2],
        [1.06, 5],
      ],
      'skin',
    );
    if (left)
      loft(
        [
          [0.02, 8.7],
          [0.36, 9.6],
        ].map(([up, radius]) => {
          const colour = between(shoulderAt(sign), elbowAt(sign), up);
          return [
            [-3.6, 2],
            [3.6, 2],
            [3.6, 5],
            [-3.6, 5],
          ].map(([y, z]) => [colour[0] + z * 0.67 + (radius - 5) * 0.67, y, colour[2] + z * 0.74 + (radius - 5) * 0.74]);
        }),
        'patch',
      );
    part('lowerarm_' + side);
    limb(
      elbowAt(sign),
      wristAt(sign),
      [
        [-0.12, 4.4],
        [0.04, 5.6],
        [0.5, 5.4],
        [1.02, 4.8],
      ],
      'skin',
    );
    if (!left)
      for (const [up, colour] of [
        [0.5, 'rag'],
        [0.66, 'rag2'],
        [0.82, 'rag'],
      ])
        limb(
          elbowAt(sign),
          wristAt(sign),
          [
            [up - 0.09, 5.4],
            [up - 0.05, 6.5],
            [up + 0.06, 6.3],
            [up + 0.1, 5.4],
          ],
          colour,
        );
    part('hand_' + side);
    limb(
      wristAt(sign),
      handAt(sign),
      [
        [-0.05, 5.4],
        [0.18, 7.8],
        [0.85, 8.4],
        [1.12, 5.8],
      ],
      'skin',
    );
    limb(
      [handAt(sign)[0] - 6.5 * sign, -6.2, 79],
      [handAt(sign)[0] - 6.5 * sign, -10, 75],
      [
        [0, 2.8],
        [0.6, 3.2],
        [1, 1.9],
      ],
      'skin',
      6,
    );
    // Short trousers, one leg torn off higher. Thin shins, one of them bandaged, and straw sandals on bare feet.
    const up = left ? 0.74 : 0.98;
    part('thigh_' + side);
    limb(
      HIP(sign),
      KNEE(sign),
      [
        [-0.12, 8.8],
        [0.05, 10.4],
        [0.5, 10.4],
        [up, 9.8],
      ],
      ['trousers', 'trousers', 'trousers2'],
    );
    torn(HIP(sign), KNEE(sign), up, 9.8, left ? [5, 9, 4, 7, 3, 8, 5] : [4, 3, 7, 3, 5, 8, 3], ['trousers2']);
    limb(
      HIP(sign),
      KNEE(sign),
      [
        [0.45, 6.6],
        [1.06, 6.2],
      ],
      'skin',
    );
    if (!left) patch(HIP(sign)[0] * 1.04, 10.2, 53, 4, 4.4, 0.12, 'patch2');
    part('calf_' + side);
    limb(
      KNEE(sign),
      FOOT(sign),
      [
        [-0.16, 4.8],
        [-0.02, 6.9],
        [0.12, 6.2],
        [0.36, 6.9],
        [1, 5],
      ],
      ['skin2', 'skin', 'skin', 'skin'],
    );
    if (left)
      for (const [value, colour] of [
        [0.4, 'rag'],
        [0.55, 'rag2'],
        [0.7, 'rag'],
        [0.84, 'rag2'],
      ])
        limb(
          KNEE(sign),
          FOOT(sign),
          [
            [value - 0.09, 6.4],
            [value - 0.05, 8.2],
            [value + 0.06, 8],
            [value + 0.1, 6],
          ],
          colour,
        );
    else {
      limb(
        KNEE(sign),
        FOOT(sign),
        [
          [0.8, 5],
          [0.84, 6.6],
          [0.9, 6.6],
          [0.94, 5],
        ],
        'rope',
      );
    }
    part('foot_' + side);
    blob(
      [
        [6.8, 7.8, 2.8, 0.5],
        [7, 7.8, 8, 0],
        [6, 6.4, 14.5, -1],
      ],
      'skin',
      12.7 * sign,
      8,
    );
    part('ball_' + side);
    blob(
      [
        [8.8, 13.8, 0, 5],
        [9.4, 14.6, 0.9, 5],
        [9.4, 14.6, 2.6, 5],
      ],
      ['straw3', 'straw2'],
      12.7 * sign,
      8,
    );
    blob(
      [
        [7.6, 11.8, 2.4, 5],
        [7.4, 11.4, 5.4, 5],
        [5, 7.6, 8.6, 3],
      ],
      'skin',
      12.7 * sign,
      8,
    );
    for (const side of [-1, 1])
      limb(
        [12.7 * sign + side * 8.2, 1, 3],
        [12.7 * sign, -13, 8],
        [
          [0, 1.7],
          [1, 1.7],
        ],
        'rope',
        5,
      );
    limb(
      [12.7 * sign, -13, 8],
      [12.7 * sign, -17.5, 2.6],
      [
        [0, 1.6],
        [1, 1.4],
      ],
      'rope',
      5,
    );
  }
  // ---------- head: tired eyes under heavy lids, bags below them, stubble, and brows that have given up ----------
  part('head');
  for (const side of [-1, 1]) {
    disc(side * 8, 16.4, HEAD.eyes - 2.2, 7.8, 9.2, 4.4, 'bag', 14);
    disc(side * 8, 16.9, HEAD.eyes - 1, 7.1, 8.4, 4.9, 'skin2', 14);
    disc(side * 13.8, 13, 143.4, 3.6, 4.6, 2.6, 'cheek', 8);
    loft(
      [
        [1, 16.6],
        [1, 23.6],
        [0.93, 24.9],
      ].map(([offset, ahead]) =>
        [
          [-7.3, -1.6],
          [-7.2, 2.6],
          [-4.9, 6.8],
          [0, 9.2],
          [4.9, 6.8],
          [7.2, 3.6],
          [7.3, 2],
          [0, 0.6],
        ].map(([x, z]) => [side * 8 - side * x * offset, -ahead, HEAD.eyes + 1.2 + (z - 3) * offset + 3]),
      ),
      'skin',
    );
  } // the lids lie lower on the outside
  blob(
    [
      [1, 0.6, 143.4],
      [3.4, 3, 145.4],
      [2.7, 2.8, 149],
      [1.4, 1, 152],
    ].map(([width, depth, z]) => [width, depth, z, 22.6]),
    'nose',
    0,
    6,
  );
  loft(
    [
      [1, 15.4],
      [0.92, 22.2],
    ].map(([scale, ahead]) =>
      [
        [-9, 140.6],
        [-5, 138.6],
        [0, 139.2],
        [5, 138.6],
        [9, 140.6],
        [8, 134.4],
        [4, 131.4],
        [-4, 131.4],
        [-8, 134.4],
      ].map(([x, z]) => [x * scale, -(ahead - Math.abs(x) * 0.22 - (141 - z) * 0.42), z]),
    ),
    'stubble',
  );
  // thin hair that hangs out from under the hat, longest at the back
  for (const [across, length, colour] of [
    [172, 16, 'hair'],
    [190, 20, 'hair2'],
    [208, 24, 'hair'],
    [226, 27, 'hair'],
    [246, 25, 'hair2'],
    [268, 29, 'hair'],
    [290, 25, 'hair'],
    [310, 28, 'hair2'],
    [330, 23, 'hair'],
    [350, 19, 'hair'],
    [8, 14, 'hair2'],
  ]) {
    const angle = (across * Math.PI) / 180,
      at = (radius, z) => [Math.cos(angle) * radius, -Math.sin(angle) * radius, z];
    limb(
      at(20, 167),
      at(23.4, 167 - length),
      [
        [0, 5],
        [0.5, 4.6],
        [0.85, 2.6],
        [1, 0.4],
      ],
      colour,
      6,
      0.6,
    );
  }
  // the hat: a wide cone of plaited straw, tipped back and a little to one side, with a bite out of its brim
  {
    const tip = ([x, y, z]) => {
        const tilt = 0.33,
          turn = -0.1,
          ahead = -y,
          movedZ = z,
          across = ahead * Math.cos(tilt) - movedZ * Math.sin(tilt),
          back = movedZ * Math.cos(tilt) + ahead * Math.sin(tilt);
        return [x * Math.cos(turn) + back * Math.sin(turn), -(across - 1), 162.5 + back * Math.cos(turn) - x * Math.sin(turn)];
      },
      count = 20,
      ROUGH = [0, 1.4, -0.8, 0.8, -1.6, 0.4, 1.6, -0.4, -7, -9.5, -3, 0.8, 1.2, -1.4, 0.4, 1.8, -0.8, 0, 1.2, -1.2];
    const row = (radius, z, rough) =>
      ROUGH.map((turn, i) => {
        const angle = ((i + 0.5) / count) * 2 * Math.PI;
        return tip([
          Math.cos(angle) * (radius + turn * rough),
          -Math.sin(angle) * (radius + turn * rough),
          z - Math.max(0, -turn - 2) * rough * -0.3,
        ]);
      });
    loft(
      [
        row(35.5, -1.2, 1),
        row(36, 0.6, 1),
        row(30, 5, 0.35),
        row(29.6, 6.2, 0.2),
        row(22, 11.6, 0),
        row(21.6, 12.8, 0),
        row(13.5, 18.4, 0),
        row(13, 19.6, 0),
        row(4, 25, 0),
        row(1.6, 26, 0),
      ],
      ['straw3', 'straw', 'straw3', 'straw2', 'straw3', 'straw', 'straw3', 'straw2', 'rope2'],
    );
    for (const [i, length, height] of [
      [1, 5, -2],
      [4, 4, -4],
      [7, 5, -1],
      [8.4, 8, -3],
      [9.4, 7, 1],
      [10.6, 6, -4],
      [13, 5, -3],
      [16, 4.5, -1],
      [18.4, 5, -4],
    ]) {
      const angle = ((i + 0.5) / count) * 2 * Math.PI,
        radius = i > 7.5 && i < 10.5 ? 25 : 34;
      limb(
        tip([Math.cos(angle) * (radius - 3), -Math.sin(angle) * (radius - 3), 0.4]),
        tip([Math.cos(angle + 0.05) * (radius + length), -Math.sin(angle + 0.05) * (radius + length), height]),
        [
          [0, 0.9],
          [1, 0.5],
        ],
        i % 2 ? 'straw' : 'straw2',
        4,
      );
    }
    for (const side of [-1, 1]) {
      limb(
        [side * 20.5, -8, 161],
        [side * 20.6, -7.4, 146],
        [
          [0, 0.9],
          [1, 0.9],
        ],
        'rope',
        5,
      );
      limb(
        [side * 20.6, -7.4, 146],
        [side * 2, -15.6, 129.4],
        [
          [0, 0.9],
          [1, 0.9],
        ],
        'rope',
        5,
      );
    }
  }
  part('head', 'brows');
  for (const side of [-1, 1])
    limb(
      [side * 2.6, -22.4, 167.4],
      [side * 14, -19.4, 162.4],
      [
        [0, 1.3],
        [0.4, 1.8],
        [1, 0.7],
      ],
      'hair',
      6,
    );
  // a mouth pulled down at the corners
  part('head', 'mouth');
  loft(
    [
      [1, 0],
      [1, 0.35],
      [0.88, 1],
    ].map(([scale, offset]) =>
      [
        [-5.9, -2.6],
        [-4.2, 0.8],
        [0, 2.2],
        [4.2, 0.8],
        [5.9, -2.6],
        [4.4, -3.4],
        [0, -2.7],
        [-4.4, -3.4],
      ].map(([x, z]) => [x * scale, -(17 + 4.4 * offset - Math.abs(x) * 0.12), HEAD.mouth - 1 + z * scale]),
    ),
    'ink',
  );
  disc(0, 18.8, HEAD.mouth - 2.4, 2.9, 1, 2.9, 'tongue', 8);
  part('head', 'grit');
  box(0, 19.2, HEAD.mouth - 1, 6, 1.6, 2.3, 'ink', 0.3);
  for (const [x, width] of [
    [-3.7, 1.4],
    [-0.7, 1.3],
    [3.6, 1.5],
  ])
    box(x, 20.7, HEAD.mouth - 1, width, 0.7, 1.5, 'white', 0.2); // one tooth is missing
});
// His head is the Scout's ball without the cap and the rosy cheeks, and with the Scout's eyes.
const ball = part => {
  const index = part.c.findIndex(colour => colour !== 'skin');
  return { ...part, v: part.v.slice(0, index * 9), c: part.c.slice(0, index) };
};
export const MODEL_PARTS = [
  ...roundHead()
    .filter(part => ['body', 'eyes', 'pupils'].includes(part.group))
    .map(part => (part.group === 'body' ? ball(part) : part)),
  ...body,
];
// How open the eyes, how wide, how open the mouth, and gritted teeth instead, for each face (view.js, express). He is never quite awake,
// not even when he shouts.
export const FACE_EXPRESSIONS = {
  focus: [0.86, 1, 0.6, 0],
  shout: [1, 1, 1.7, 0],
  strain: [0.55, 1, 0, 1],
  smirk: [0.5, 1, 0.6, 0],
  dizzy: [0.4, 1, 1, 0],
  tired: [0.62, 1, 0.5, 0],
};

// ---------- the hoe ----------
// y runs from the right hand to the head, x towards the leading side, in centimetres. hit: from, to and how far to the side the part that
// strikes is.
export const HOE_PAINT = {
  wood: '#8C6A45',
  wood2: '#6E5033',
  wood3: '#A88359',
  iron: '#7F848C',
  iron2: '#5E626B',
  edge: '#C3C9D0',
  rust: '#9A5F3C',
  rag: PAINT_COLORS.rag,
  rag2: PAINT_COLORS.rag2,
  rope: PAINT_COLORS.rope,
};
const [hoe] = drawn(() => {
  part('peasant');
  const bend = y => 1.2 * Math.sin((y + 46) / 30),
    shiftX = y => bend(y) - bend(0),
    at = (y, radius) =>
      Array.from({ length: 7 }, (unused, i) => {
        const angle = ((i + 0.5) / 7) * 2 * Math.PI;
        return [shiftX(y) + Math.cos(angle) * radius, y, Math.sin(angle) * radius];
      });
  loft([at(-50, 2), at(-48.5, 2.7), at(-20, 2.5), at(-7, 2.5)], 'wood2');
  loft([at(-7.5, 3), at(-2, 3.2), at(4, 3), at(7, 3.1)], ['rag', 'rag2', 'rag']);
  loft([at(6, 2.5), at(44, 2.6), at(82, 2.9), at(91, 3)], ['wood', 'wood3', 'wood']);
  loft([at(90.5, 3), at(93, 2.2)], 'wood3');
  // The board sits on the end of the shaft and leans back a little towards the hand, with an iron shoe round its edge.
  const board = (up, width, thick) => {
    const y = 84 - up * 0.24,
      x = shiftX(84) + up;
    return [
      [x, y - thick, -width],
      [x, y - thick, width],
      [x, y + thick, width],
      [x, y + thick, -width],
    ];
  };
  loft([board(-4.6, 3.6, 3.4), board(3, 5.2, 3.2), board(14, 7.4, 2.2)], ['wood2', 'wood']);
  loft([board(11, 8, 2.7), board(14.5, 8.4, 2.6), board(22, 9.2, 1.7)], ['iron2', 'iron']);
  loft([board(21.8, 9.2, 1.7), board(28, 9.7, 0.4)], 'edge');
  for (const [up, width] of [
    [16.5, -4.6],
    [19, 3.4],
  ])
    loft(
      [-1, 1].map(side =>
        [
          [-1.7, -1.3],
          [1.5, -1.6],
          [1.9, 1.2],
          [-1, 1.7],
        ].map(([across, back]) => [shiftX(84) + up + across, 84 - (up + across) * 0.24 + side * 2.9, width + back]),
      ),
      'rust',
    );
  for (const y of [77.5, 80, 90]) loft([at(y - 1.1, 3.2), at(y, 3.9), at(y + 1.1, 3.2)], 'rope');
}); // lashed on with cord
export const HOE_MODEL = { name: 'Hoe', base: 10, hit: [74, 90, 26], tip: 92, butt: -50, part: hoe };
