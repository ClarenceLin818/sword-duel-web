// The king of Kingsbell, whom the player finds on his throne at the end of the road: a round old man with a white beard, a red robe, a
// collar of white fur and a crown. Flat triangles on the fighters' own skeleton, as in small-body-kit.js. Our own design.
import { modelKit } from '../../../engines/small-enemies/small-body-kit.js';
import { HEAD, roundHead } from '../../../engines/small-enemies/round-head.js';
const { part, loft, ring, blob, box, limb, disc, drawn } = modelKit;
export const PAINT_COLORS = {
  skin: '#F2B98A',
  cheek: '#E58F6E',
  nose: '#E9A57A',
  white: '#FFFDF6',
  ink: '#2B2636',
  tongue: '#E5533D',
  beard: '#EDEFF4',
  beard2: '#C7CDDA',
  robe: '#B3263A',
  robe2: '#8E1C30',
  robe3: '#6E1426',
  fur: '#F7F2E6',
  fur2: '#E2DAC8',
  spot: '#3A3346',
  gold: '#F2B632',
  gold2: '#B97A1C',
  shirt: '#F1E3C2',
  boot: '#5A2A2E',
  gem: '#3F7BE0',
  gem2: '#D8414F',
};
export { HEAD };
const shoulderAt = scale => [22.3 * scale, 0, 119.8],
  elbowAt = scale => [45.1 * scale, 0, 99.2],
  wristAt = scale => [66.4 * scale, 0, 80.1],
  handAt = scale => [76.6 * scale, 0, 70.9],
  HIP = scale => [10.6 * scale, 0, 70],
  KNEE = scale => [11.7 * scale, -1, 40.3],
  FOOT = scale => [12.7 * scale, 0, 11.7];
const body = drawn(() => {
  part('pelvis');
  blob(
    [
      [19, 17, 62],
      [24.5, 22, 68],
      [26, 24, 78],
      [24.6, 22.4, 86],
    ],
    'robe2',
  );
  part('spine_01');
  blob(
    [
      [25.4, 23.4, 79],
      [27, 25.6, 82],
      [27, 25.6, 87],
      [25.4, 23.4, 90],
    ],
    'gold2',
  );
  disc(0, 24.6, 84.5, 6, 5.4, 2.6, 'gold', 8);
  disc(0, 26.8, 84.5, 3, 2.8, 1.4, 'gem', 6);
  part('spine_03');
  blob(
    [
      [25.4, 23.6, 86],
      [27, 26, 92],
      [26, 24, 103],
      [23, 19, 114],
      [16, 13, 122],
    ],
    ['robe', 'robe', 'robe', 'robe2'],
  );
  loft(
    [
      [88, 5.4, 24.8],
      [97, 6, 24.6],
      [107, 5.6, 21.6],
      [114, 4.8, 18],
    ].map(([z, width, ahead]) => [
      [-width, -(ahead - 3), z],
      [-width, -(ahead + 1.6), z],
      [width, -(ahead + 1.6), z],
      [width, -(ahead - 3), z],
    ]),
    'fur',
  );
  for (const [x, z, ahead] of [
    [-2, 93, 26.4],
    [2.2, 100, 25.6],
    [-1.6, 107, 23.4],
  ])
    disc(x, ahead, z, 1.1, 1.6, 0.7, 'spot', 6);
  // the cape down his back
  loft(
    [
      [118, 17, 17],
      [104, 21, 24.5],
      [88, 23, 27],
      [74, 24, 28],
    ].map(([z, width, ahead]) => [
      [-width, ahead - 3, z],
      [width, ahead - 3, z],
      [width, ahead + 1.6, z],
      [-width, ahead + 1.6, z],
    ]),
    ['robe2', 'robe2', 'robe3'],
  );
  loft(
    [
      [76, 24.6, 24.6],
      [70, 25, 25],
    ].map(([z, width, ahead]) => [
      [-width, ahead, z],
      [width, ahead, z],
      [width, ahead + 5, z],
      [-width, ahead + 5, z],
    ]),
    'fur',
  );
  part('spine_05');
  blob(
    [
      [25, 20, 111],
      [29, 24.6, 115],
      [28.6, 24, 120],
      [21, 18.4, 125],
      [13, 12, 128],
    ],
    ['fur2', 'fur', 'fur', 'fur2'],
  );
  for (let i = 0; i < 9; i++) {
    const angle = ((i + 0.5) / 9) * 2 * Math.PI,
      cos = Math.cos(angle),
      sin = Math.sin(angle);
    if (sin < -0.5)
      limb(
        [27 * cos, 23 * sin, 118],
        [31 * cos, 26.6 * sin, 117],
        [
          [0, 1.7],
          [1, 1.1],
        ],
        'spot',
        6,
      );
  }
  for (const side of [-1, 1])
    limb(
      [side * 11, -19.6, 116],
      [side * 2, -26.6, 104],
      [
        [0, 2],
        [1, 2],
      ],
      'gold',
      6,
    );
  disc(0, 25, 102.5, 4.6, 4.6, 2.4, 'gold', 8);
  disc(0, 27, 102.5, 2.5, 2.5, 1.4, 'gem2', 6); // a chain with a stone
  part('neck_01');
  blob(
    [
      [8, 7.8, 119],
      [8, 7.8, 134],
    ],
    'skin',
    0,
    8,
  );
  for (const [side, sign] of [
    ['l', 1],
    ['r', -1],
  ]) {
    part('upperarm_' + side);
    limb(
      shoulderAt(sign),
      elbowAt(sign),
      [
        [-0.2, 8],
        [-0.02, 12],
        [0.35, 12.6],
        [1.08, 10.4],
      ],
      ['robe2', 'robe', 'robe'],
    );
    part('lowerarm_' + side);
    limb(
      elbowAt(sign),
      wristAt(sign),
      [
        [-0.16, 8.6],
        [0.05, 11],
        [0.55, 12],
        [0.78, 12.8],
      ],
      'robe',
    );
    limb(
      elbowAt(sign),
      wristAt(sign),
      [
        [0.74, 13],
        [0.78, 14.2],
        [0.93, 14.2],
        [0.97, 13],
      ],
      'fur',
    );
    limb(
      elbowAt(sign),
      wristAt(sign),
      [
        [0.4, 6.4],
        [1.03, 6],
      ],
      'shirt',
    );
    part('hand_' + side);
    limb(
      wristAt(sign),
      handAt(sign),
      [
        [-0.05, 6.2],
        [0.18, 8.2],
        [0.85, 8.6],
        [1.12, 6],
      ],
      'skin',
    );
    limb(
      [handAt(sign)[0] - 6.5 * sign, -6.5, 79],
      [handAt(sign)[0] - 6.5 * sign, -10.4, 75],
      [
        [0, 3],
        [0.6, 3.4],
        [1, 2],
      ],
      'skin',
      6,
    );
    limb(
      [wristAt(sign)[0] + 5 * sign, 0, 75.6],
      [wristAt(sign)[0] + 8 * sign, 0, 73],
      [
        [0, 9.2],
        [1, 9.2],
      ],
      'gold',
      8,
    ); // a ring
    part('thigh_' + side);
    limb(
      HIP(sign),
      KNEE(sign),
      [
        [-0.16, 13],
        [0.05, 15.4],
        [0.6, 15.2],
        [1.14, 14],
      ],
      ['robe2', 'robe', 'robe'],
    );
    part('calf_' + side);
    limb(
      KNEE(sign),
      FOOT(sign),
      [
        [-0.26, 10],
        [-0.06, 14.4],
        [0.35, 15],
        [0.72, 15.8],
      ],
      ['robe', 'robe', 'robe2'],
    );
    limb(
      KNEE(sign),
      FOOT(sign),
      [
        [0.68, 16.2],
        [0.73, 17.2],
        [0.9, 17.2],
        [0.95, 16],
      ],
      'fur',
    );
    limb(
      KNEE(sign),
      FOOT(sign),
      [
        [0.5, 7],
        [1.02, 8.6],
      ],
      'boot',
    );
    part('foot_' + side);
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
    part('ball_' + side);
    blob(
      [
        [9.4, 14, 0, 5],
        [10, 14.6, 1.2, 5],
        [10, 14.6, 3, 5],
      ],
      'ink',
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
    disc(12.7 * sign, 17.4, 8.4, 2.6, 2.4, 1.4, 'gold', 6);
  }
  // ---------- his head ----------
  const ball = (across, height, radius) => {
    const up = (across * Math.PI) / 180,
      value = (height * Math.PI) / 180,
      scale = HEAD.r + radius;
    return [scale * Math.cos(value) * Math.cos(up), -scale * Math.cos(value) * Math.sin(up), HEAD.z + scale * Math.sin(value)];
  }; // round it from his left, and up
  part('head');
  limb(
    [0, -21.4, 148.6],
    [0, -27.4, 147.4],
    [
      [0, 4.4],
      [0.6, 4.8],
      [1, 3],
    ],
    'nose',
    8,
  );
  // White hair round the back and the sides, and a full beard in locks that hangs on his chest.
  for (let i = 0; i < 13; i++) {
    const across = 24 - i * (228 / 12),
      low = i < 1 || i > 11 ? -10 : -30;
    limb(
      ball(across, 26, -2),
      ball(across, low, 1.6),
      [
        [0, 4.4],
        [0.35, 6.6],
        [0.8, 6.4],
        [1, 3],
      ],
      i % 2 ? 'beard' : 'beard2',
      6,
    );
  }
  for (let i = 0; i < 9; i++) {
    const offset = i - 4,
      across = 90 + offset * 17,
      depth = 20 - Math.abs(offset) * 2.6,
      [x, y, z] = ball(across, -28 + Math.abs(offset) * 5, -1);
    limb(
      [x, y, z],
      [x * 0.62, y - 1.5, z - depth],
      [
        [0, 4.6],
        [0.35, 6.6],
        [0.75, 5.2],
        [1, 1.2],
      ],
      i % 2 ? 'beard2' : 'beard',
      6,
    );
  }
  for (const side of [-1, 1])
    limb(
      [side * 1.2, -24.6, 146],
      [side * 12.5, -21.4, 142.6],
      [
        [0, 1.8],
        [0.35, 3.5],
        [0.75, 2.7],
        [1, 0.7],
      ],
      'beard',
      6,
    );
  part('head', 'brows');
  for (const side of [-1, 1])
    limb(
      [side * 3, -21.8, 163.4],
      [side * 14.4, -18.6, 163.6],
      [
        [0, 1.9],
        [0.45, 2.9],
        [1, 1.3],
      ],
      'beard',
      6,
    );
});
export const MODEL_PARTS = [...roundHead(), ...body];
export const FACE_EXPRESSIONS = { focus: [0.72, 1, 0.35, 0], shout: [1, 1.05, 1.9, 0], strain: [0.4, 1, 0, 1] };
// The crown is a thing of its own, because it comes off. In the head's own place.
const [crown, sceptre] = drawn(() => {
  part('head');
  const at = (radius, z, count = 20) => ring(radius, radius, z, 0, -2, count, 0);
  loft([at(17.6, 166.5), at(19, 167.4), at(19.4, 171.4), at(18.4, 172.4)], 'gold');
  loft([at(17.8, 172), at(18.2, 173.6), at(12, 181), at(3, 184)], ['gold2', 'robe', 'robe2']);
  for (let i = 0; i < 10; i++) {
    const across = (i / 10) * 2 * Math.PI,
      pointAt = (angle, radius, z) => [Math.cos(angle) * radius, 2 - Math.sin(angle) * radius, z];
    loft(
      [
        [0.24, 172, 18.6],
        [0.27, 176, 19.4],
        [0.03, 184.5, 21],
      ].map(([width, z, radius]) => [
        pointAt(across - width, radius - 1.1, z),
        pointAt(across + width, radius - 1.1, z),
        pointAt(across + width, radius + 0.9, z),
        pointAt(across - width, radius + 0.9, z),
      ]),
      'gold',
    );
    limb(
      pointAt(across, 21, 184),
      pointAt(across, 21.3, 187),
      [
        [0, 1.2],
        [0.5, 2],
        [1, 1],
      ],
      'fur',
      6,
    );
    limb(
      pointAt(across, 19, 169.4),
      pointAt(across, 21, 169.4),
      [
        [0, 1.9],
        [1, 1.3],
      ],
      i % 2 ? 'gem' : 'gem2',
      6,
    );
  }
  part('sceptre');
  const round = (y, radius) =>
    Array.from({ length: 7 }, (unused, i) => {
      const angle = ((i + 0.5) / 7) * 2 * Math.PI;
      return [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
    });
  loft([round(-24, 1.6), round(-22, 2.8), round(-19, 2.8), round(-17, 1.8)], 'gold');
  loft([round(-18, 1.7), round(34, 1.7)], 'gold2');
  for (const y of [-9, 9, 24]) loft([round(y - 1.4, 1.8), round(y, 2.7), round(y + 1.4, 1.8)], 'gold');
  loft([round(33, 2), round(37, 4.6), round(41, 5.4), round(45, 4.4), round(48, 1.4)], ['gold', 'gem2', 'gem2', 'gold']);
  loft([round(47, 1.2), round(52, 1.9), round(54, 0.6)], 'gold');
});
export const CROWN_PARTS = crown,
  SCEPTRE = { name: 'Sceptre', base: 0, hit: [0, 50, 0], tip: 54, butt: -24, part: sceptre };
