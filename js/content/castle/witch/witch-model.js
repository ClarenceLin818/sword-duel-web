// The Mountain Witch's body in both her shapes, as flat triangles, one group per bone, at a fighter's size (grow it by BODY_SCALE). Made
// with
// the same pieces as the Wizard.
// young, old: what only one of her two shapes has; witch-view.js shows the right ones. Her kimono below the sash and the young one's long
// hair are in witch-view.js, because they bend.
import { BODY_SIZES } from './witch-moves.js';
import { build } from '../../../engines/large-body-kit.js';
export const PAINT_COLORS = {
  skin: '#F1DCCD',
  shade: '#D8B7A6',
  cheek: '#E3A59C',
  nose: '#E6C9B8',
  white: '#FBF8EE',
  ink: '#241C2A',
  lips: '#B3263A',
  kohl: '#8E2438',
  hair: '#1C1824',
  hair2: '#2C2536',
  robe: '#43305F',
  robe2: '#38274F',
  deep: '#43305F',
  deep2: '#38274F',
  cream: '#E9DFEE',
  gold: '#8C1F33',
  collar: '#F0E7DF',
  sash: '#A62A3E',
  sash2: '#7F1C2E',
  cord: '#E0B04A',
  comb: '#E0B04A',
  bead: '#C9364B',
  steel: '#D9DDE6',
  steel2: '#9AA2B2',
  grip: '#5A2230',
  bone: '#E8E0C8',
  mane: '#F4F2EC',
  mane2: '#D9D6D2',
  mane3: '#BDB9BA',
  line: '#8E9477',
  wart: '#6F7A58',
  gum: '#5B1A28',
  nail: '#3B3240',
  nail2: '#6FBF3A',
  eye: '#FBF8EE',
  patch: '#6A5A4A',
};
// Her colours change with her: grey-green skin, yellow eyes, a faded kimono.
export const ENRAGED_PAINT = {
  skin: '#B4BC9A',
  shade: '#8C9576',
  cheek: '#99A17F',
  nose: '#A3AB88',
  eye: '#F6D34A',
  lips: '#4C2A33',
  robe: '#575066',
  robe2: '#4A4458',
  collar: '#B8AE9E',
  sash: '#6E3038',
  sash2: '#54252C',
};
export const OLD_CLOTHES_PAINT = { deep: '#575066', deep2: '#4A4458', cream: '#8A8294', gold: '#3C3648' }; // the old one's skirt

export const MODEL_PARTS = build(({ part, loft, ring, blob, box, disc, cone, tube, facing }) => {
  // ---------- body ----------
  part('pelvis');
  blob(
    [
      [0.105, 0.118, -0.03],
      [0.122, 0.128, 0.04],
      [0.12, 0.12, 0.1],
      [0.112, 0.108, 0.13],
    ],
    (i, corner) => (corner % 2 ? 'robe' : 'robe2'),
    0,
    12,
  );
  part('chest');
  blob(
    [
      [0.112, 0.102, -0.06],
      [0.122, 0.11, 0.02],
      [0.142, 0.122, 0.14],
      [0.158, 0.122, 0.24],
      [0.15, 0.104, 0.31],
      [0.075, 0.07, 0.365],
    ],
    (i, corner) => (corner % 2 ? 'robe' : 'robe2'),
    0,
    12,
  );
  blob(
    [
      [0.126, 0.116, -0.045],
      [0.136, 0.124, -0.03],
      [0.138, 0.126, 0.09],
      [0.128, 0.118, 0.105],
    ],
    (i, corner) => (corner % 3 ? 'sash' : 'sash2'),
    0,
    12,
  );
  blob(
    [
      [0.137, 0.126, 0.018],
      [0.143, 0.131, 0.024],
      [0.143, 0.131, 0.042],
      [0.137, 0.126, 0.048],
    ],
    'cord',
    0,
    12,
  );
  disc(0, 0.033, 0.131, 0.024, 0.024, 0.014, 'cord', 8); // a wide sash with a cord round it
  for (const side of [-1, 1])
    loft(
      [
        [0.085, 0.03, 0.128, -0.012],
        [0.2, 0.03, 0.128, 0.04],
        [0.3, 0.026, 0.098, 0.072],
        [0.365, 0.02, 0.03, 0.078],
        [0.385, 0.016, -0.05, 0.05],
      ].map(([y, width, z, x]) => [
        [side * (x - width), y - width * 0.35, z - 0.01],
        [side * (x + width), y + width * 0.35, z - 0.014],
        [side * (x + width), y + width * 0.35, z + 0.008],
        [side * (x - width), y - width * 0.35, z + 0.014],
      ]),
      'collar',
    ); // the white collar, crossed over
  part('chest', 'young');
  box(0, 0.04, -0.15, 0.085, 0.062, 0.04, 'sash', 0.3);
  box(0, 0.04, -0.19, 0.03, 0.07, 0.012, 'sash2', 0.3);
  for (const side of [-1, 1])
    loft(
      [
        [-0.23, 0.044],
        [-0.08, 0.04],
        [0.02, 0.02],
      ].map(([y, width]) => ring(width, 0.01, y, side * (0.045 - (y + 0.02) * 0.12), -0.17, 6, 0.5, 0)),
      'sash2',
    ); // a bow at her back
  part('chest', 'old');
  for (let i = 0; i < 4; i++) box(0, 0.09 + i * 0.075, -0.128 - 0.018 * Math.sin(i * 1.1), 0.02, 0.024, 0.018, 'shade', 0.4);
  box(0.08, 0.205, 0.118, 0.034, 0.036, 0.008, 'patch', 0.2);
  box(-0.07, 0.03, 0.124, 0.026, 0.034, 0.01, 'patch', 0.2); // her spine shows through
  for (const [x, length, depth] of [
    [-0.1, 0.1, 0.1],
    [0.02, 0.13, 0.12],
    [0.09, 0.08, 0.11],
  ])
    loft(
      [
        [-0.05 - length, 0.003],
        [-0.05, 0.03],
      ].map(([y, width]) => ring(width, 0.007, y, x, depth, 4)),
      'sash2',
    ); // torn ends of the sash
  // ---------- head ----------
  part('head');
  loft(
    [
      [-0.08, 0.044, 0.042, -0.01],
      [0.02, 0.046, 0.044, 0.0],
      [0.06, 0.05, 0.05, 0.005],
    ].map(([y, width, depth, z]) => ring(width, depth, y, 0, z, 8)),
    'skin',
  );
  {
    const count = 9;
    loft(
      Array.from({ length: count + 1 }, (unused, i) => {
        const up = i / count,
          angle = (up - 0.5) * Math.PI * 0.985,
          y = 0.185 + 0.172 * Math.sin(angle),
          jaw = y < 0.16 ? 1 - 0.22 * ((0.16 - y) / 0.15) ** 1.4 : 1;
        return ring(0.158 * Math.cos(angle) * jaw, 0.16 * Math.cos(angle) * (jaw * 0.5 + 0.5), y, 0, 0.01 + (1 - jaw) * 0.05, 16, 0.5, 0);
      }),
      'skin',
    );
  }
  part('head', 'young');
  for (const side of [-1, 1]) {
    disc(side * 0.092, 0.14, 0.122, 0.026, 0.015, 0.022, 'cheek', 8);
    tube(
      [
        [side * 0.026, 0.206, 0.17, 0.004],
        [side * 0.044, 0.224, 0.17, 0.007],
        [side * 0.074, 0.226, 0.162, 0.007],
        [side * 0.096, 0.212, 0.148, 0.007],
        [side * 0.118, 0.226, 0.126, 0.002],
      ],
      'ink',
      4,
    );
    tube(
      [
        [side * 0.026, 0.262, 0.16, 0.003],
        [side * 0.062, 0.278, 0.152, 0.006],
        [side * 0.098, 0.27, 0.134, 0.002],
      ],
      'hair',
      4,
    );
  }
  tube(
    [
      [0, 0.18, 0.162, 0.006],
      [0, 0.158, 0.174, 0.01],
      [0, 0.15, 0.17, 0.006],
    ],
    'nose',
    5,
  );
  // her hair: smooth over the head, a straight fringe, and two locks down her cheeks. The long part is in witch-view.js
  loft(
    [
      [0.15, 0.176, 0.12, -0.07],
      [0.215, 0.186, 0.165, -0.03],
      [0.262, 0.187, 0.186, -0.004],
      [0.315, 0.168, 0.176, -0.006],
      [0.358, 0.115, 0.128, -0.012],
      [0.384, 0.03, 0.036, -0.014],
    ].map(([y, width, depth, z]) => ring(width, depth, y, 0, z, 16, 0.5, 0)),
    (i, corner) => (corner % 4 === 1 ? 'hair2' : 'hair'),
  );
  loft(
    [0.128, 0.186].map(z =>
      [-1, 1].flatMap(side =>
        side < 0
          ? [
              [-0.142, 0.262, z - 0.06],
              [-0.142, 0.345, z - 0.08],
            ]
          : [
              [0.142, 0.345, z - 0.08],
              [0.142, 0.262, z - 0.06],
            ],
      ),
    ),
    'hair',
  );
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.041,
      z = 0.176 - Math.abs(i - 3) ** 2 * 0.0062;
    loft(
      [
        [0.246 + 0.006 * (i % 2), 0.02],
        [0.33, 0.022],
        [0.35, 0.014],
      ].map(([y, width], index) => ring(width, 0.014, y, x, z - index * 0.022, 4, 0.5, 1)),
      i % 2 ? 'hair' : 'hair2',
    );
  }
  for (const side of [-1, 1])
    loft(
      [
        [-0.05, 0.006, 0.05],
        [-0.03, 0.026, 0.056],
        [0.12, 0.028, 0.08],
        [0.27, 0.03, 0.09],
      ].map(([y, width, z]) => ring(width, 0.016, y, side * (0.152 + 0.012 * (y > 0.1)), z, 6)),
      i => (i % 2 ? 'hair' : 'hair2'),
    );
  tube(
    [
      [-0.1, 0.322, -0.12, 0.01],
      [0, 0.366, -0.132, 0.013],
      [0.1, 0.322, -0.12, 0.01],
    ],
    'comb',
    5,
  );
  for (const [x, y] of [
    [0.128, 0.3],
    [0.15, 0.262],
    [0.146, 0.222],
  ])
    disc(x + 0.034, y, 0.052, 0.014, 0.014, 0.012, x > 0.14 && y < 0.24 ? 'comb' : 'bead', 6);
  tube(
    [
      [0.06, 0.372, -0.11, 0.006],
      [0.17, 0.42, -0.08, 0.007],
      [0.235, 0.448, -0.062, 0.004],
    ],
    'comb',
    5,
  );
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * 2 * Math.PI;
    disc(0.172 + Math.cos(angle) * 0.03, 0.292 + Math.sin(angle) * 0.03, 0.082, 0.02, 0.02, 0.012, 'bead', 6);
  }
  disc(0.172, 0.292, 0.092, 0.012, 0.012, 0.01, 'comb', 6); // a comb, a pin and a red flower
  part('head', 'old'); // sunken cheeks, a hooked nose, a long chin, wrinkles and a wart
  tube(
    [
      [0, 0.24, 0.15, 0.018],
      [0, 0.205, 0.196, 0.026],
      [0, 0.165, 0.236, 0.024],
      [0, 0.13, 0.238, 0.014],
      [0, 0.118, 0.226, 0.005],
    ],
    'nose',
    6,
  );
  disc(0.021, 0.182, 0.224, 0.012, 0.012, 0.01, 'wart', 6);
  loft(
    [
      [-0.045, 0.012, 0.14],
      [-0.022, 0.034, 0.14],
      [0.012, 0.048, 0.11],
      [0.03, 0.04, 0.09],
    ].map(([y, width, z]) => ring(width, width * 0.8, y, 0, z, 8)),
    'skin',
  );
  for (const side of [-1, 1]) {
    tube(
      [
        [side * 0.038, 0.146, 0.17, 0.004],
        [side * 0.07, 0.112, 0.15, 0.006],
        [side * 0.078, 0.066, 0.128, 0.003],
      ],
      'line',
      4,
    );
    tube(
      [
        [side * 0.034, 0.17, 0.16, 0.003],
        [side * 0.07, 0.158, 0.15, 0.006],
        [side * 0.104, 0.176, 0.124, 0.003],
      ],
      'line',
      4,
    );
    disc(side * 0.112, 0.122, 0.09, 0.026, 0.034, 0.018, 'shade', 8);
    tube(
      [
        [side * 0.06, 0.3, 0.15, 0.003],
        [side * 0.03, 0.306, 0.16, 0.005],
        [0, 0.302, 0.164, 0.004],
      ],
      'line',
      4,
    );
    loft(
      [
        [0.14, 0.008, 0.014],
        [0.175, 0.018, 0.034],
        [0.235, 0.016, 0.04],
        [0.3, 0.003, 0.06],
      ].map(([y, width, depth], i) => ring(width, depth, y, side * (0.158 + i * 0.018), -0.004 - i * 0.012, 6)),
      'skin',
    );
  }
  tube(
    [
      [-0.09, 0.322, 0.128, 0.004],
      [0, 0.33, 0.15, 0.006],
      [0.09, 0.322, 0.128, 0.004],
    ],
    'line',
    4,
  );
  part('head', 'eyes');
  for (const side of [-1, 1]) disc(side * 0.058, 0.204, 0.14, 0.032, 0.025, 0.028, 'eye', 12);
  part('head', 'pupils');
  for (const side of [-1, 1]) disc(side * 0.056, 0.203, 0.167, 0.016, 0.021, 0.006, 'ink', 8);
  part('head', 'brows');
  for (const side of [-1, 1])
    loft(
      [0.15, 0.176].map(z => [
        [side * 0.016, 0.236, z],
        [side * 0.016, 0.248, z],
        [side * 0.1, 0.272, z - 0.03],
        [side * 0.104, 0.262, z - 0.03],
      ]),
      'ink',
    );
  part('head', 'mouth');
  disc(0, 0.09, 0.14, 0.026, 0.012, 0.022, 'lips', 10);
  disc(0, 0.09, 0.15, 0.02, 0.0055, 0.014, 'ink', 8);
  for (const side of [-1, 1]) cone(side * 0.012, 0.094, 0.163, 0.0045, -0.011, 'bone', 4);
  part('head', 'grit');
  disc(0, 0.09, 0.14, 0.034, 0.015, 0.022, 'lips', 10);
  disc(0, 0.09, 0.15, 0.028, 0.009, 0.014, 'ink', 8);
  for (let i = 0; i < 5; i++) cone((i - 2) * 0.011, 0.098, 0.164, 0.005, -0.014, 'bone', 4);
  // the old one's hair: white, and it stands off her head in every direction. It has a bone of its own that follows a little late
  part('mane', 'old');
  {
    const places = [0, 0.235, -0.075],
      ways = (count, i) => {
        const y = 1 - (2 * (i + 0.5)) / count,
          angle = i * 2.39996,
          radius = Math.sqrt(1 - y * y);
        return [radius * Math.cos(angle), y, radius * Math.sin(angle)];
      },
      face = point => point[2] > 0.34 && point[1] < 0.66;
    // a cloud of lumps, and all over it thin kinked wisps
    for (let i = 0; i < 30; i++) {
      const depth = ways(30, i),
        radius = 0.12 + 0.035 * Math.abs(Math.sin(i * 4.7));
      if (depth[2] > 0.45 && depth[1] < 0.8) continue;
      const colour = places.map((value, axis) => value + depth[axis] * [0.255, 0.245, 0.215][axis]);
      loft(
        [-0.9, -0.45, 0.1, 0.6, 0.92].map((up, index) =>
          ring(
            radius * Math.sqrt(1 - up * up) * (1 + 0.1 * Math.sin(i + index * 2.1)),
            radius * Math.sqrt(1 - up * up),
            colour[1] + radius * up * 1.05,
            colour[0],
            colour[2],
            7,
            0.5 + i,
            0,
          ),
        ),
        (axis, index) => ((i + axis + index) % 5 === 0 ? 'mane3' : (i + index) % 2 ? 'mane' : 'mane2'),
      );
    }
    for (let i = 0; i < 130; i++) {
      const depth = ways(130, i);
      if (face(depth)) continue;
      const long = 0.22 + 0.12 * Math.abs(Math.sin(i * 5.3)) + (depth[1] < -0.2 ? 0.09 : 0),
        side = [-depth[2], 0.3 * Math.sin(i), depth[0]],
        up = [-depth[0] * depth[1], 1 - depth[1] * depth[1], -depth[2] * depth[1]],
        pointAt = (share, axis) =>
          places.map(
            (value, number) =>
              value +
              depth[number] * (0.225 + long * share) +
              side[number] * 0.036 * (axis % 2 ? 1 : -1) * (axis > 0) * Math.cos(i * 1.7) +
              up[number] * 0.036 * (axis % 2 ? 1 : -1) * (axis > 0) * Math.sin(i * 1.7) -
              (number === 1 ? 0.05 * share * share : 0),
          );
      tube(
        [
          [...pointAt(0.0, 0), 0.05],
          [...pointAt(0.28, 1), 0.046],
          [...pointAt(0.54, 2), 0.036],
          [...pointAt(0.78, 3), 0.023],
          [...pointAt(1, 4), 0.004],
        ],
        i % 6 === 0 ? 'mane3' : i % 2 ? 'mane' : 'mane2',
        4,
      );
    }
  }
  // ---------- limbs ----------
  for (const [side, sign] of [
    ['r', 1],
    ['l', -1],
  ]) {
    part('arm_' + side);
    loft(
      [
        [-0.045, 0.045],
        [0.005, 0.07],
        [0.08, 0.068],
        [0.2, 0.06],
        [BODY_SIZES.upper + 0.025, 0.06],
      ].map(([y, width]) => ring(width, width, y, 0, 0, 8)),
      (i, corner) => (corner % 2 ? 'robe' : 'robe2'),
    );
    part('fore_' + side);
    loft(
      [
        [0.14, 0.03],
        [0.24, 0.027],
        [BODY_SIZES.fore - 0.02, 0.025],
      ].map(([y, width]) => ring(width, width, y, 0, 0, 6)),
      'skin',
    );
    part('fore_' + side, 'young');
    {
      const list = [
        [-0.035, 0.054, 0.054, 0],
        [0.06, 0.062, 0.08, -0.02],
        [0.15, 0.062, 0.13, -0.065],
        [0.235, 0.062, 0.185, -0.115],
        [0.245, 0.058, 0.18, -0.115],
      ];
      loft(
        list.map(([y, x, depth, z]) => ring(x, depth, y, 0, z, 10, 0.5, 1)),
        (i, corner) => (i === 3 ? 'cream' : corner % 2 ? 'robe' : 'robe2'),
      );
      loft(
        [
          [0.238, 0.05, 0.168, -0.113],
          [0.25, 0.046, 0.16, -0.113],
        ].map(([y, x, depth, z]) => ring(x, depth, y, 0, z, 10, 0.5, 1)),
        'gold',
      );
    } // long hanging sleeves
    part('fore_' + side, 'old');
    loft(
      [
        [-0.035, 0.054],
        [0.06, 0.058],
        [0.12, 0.064],
      ].map(([y, width]) => ring(width, width * 1.1, y, 0, 0, 8)),
      (i, corner) => (corner % 2 ? 'robe' : 'robe2'),
    );
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * 2 * Math.PI;
      loft(
        [
          [0.115, 0.03],
          [0.17 + 0.05 * Math.abs(Math.sin(i * 2.7 + sign)), 0.003],
        ].map(([y, width]) =>
          ring(
            width * Math.abs(Math.sin(angle)) + 0.006,
            width * Math.abs(Math.cos(angle)) + 0.006,
            y,
            0.056 * Math.cos(angle),
            0.062 * Math.sin(angle),
            4,
          ),
        ),
        'robe2',
      );
    }
    part('hand_' + side, 'arms');
    box(0, 0.014, 0, 0.013, 0.038, 0.034, 'skin', 0.35);
    tube(
      [
        [0, 0.002, 0.026, 0.012],
        [-sign * 0.006, 0.03, 0.046, 0.01],
        [-sign * 0.01, 0.052, 0.05, 0.008],
      ],
      'skin',
      5,
    );
    part('hand_' + side, 'young');
    for (let i = 0; i < 4; i++) {
      const z = (1.5 - i) * 0.017,
        length = [0.066, 0.078, 0.074, 0.058][i];
      tube(
        [
          [0, 0.04, z, 0.0095],
          [-sign * 0.004, 0.04 + length * 0.5, z * 1.1, 0.0085],
          [-sign * 0.012, 0.04 + length, z * 1.1, 0.005],
        ],
        'skin',
        5,
      );
    }
    part('hand_' + side, 'old');
    for (let i = 0; i < 4; i++) {
      const z = (1.5 - i) * 0.022,
        length = [0.08, 0.096, 0.092, 0.072][i];
      tube(
        [
          [0, 0.036, z, 0.012],
          [sign * 0.014, 0.036 + length * 0.45, z * 1.25, 0.013],
          [sign * 0.004, 0.036 + length * 0.75, z * 1.4, 0.0115],
          [-sign * 0.006, 0.036 + length, z * 1.45, 0.01],
        ],
        'skin',
        5,
      );
    }
    part('hand_' + side, 'nails');
    for (let i = 0; i < 4; i++) {
      const z = (1.5 - i) * 0.022,
        length = [0.08, 0.096, 0.092, 0.072][i],
        count = [0.2, 0.26, 0.25, 0.18][i];
      tube(
        [
          [-sign * 0.004, 0.03 + length, z * 1.45, 0.012],
          [-sign * 0.012, 0.036 + length + count * 0.4, z * 1.6, 0.011],
          [-sign * 0.034, 0.036 + length + count * 0.75, z * 1.72, 0.008],
          [-sign * 0.072, 0.036 + length + count, z * 1.78, 0.0015],
        ],
        axis => (axis < 2 ? 'nail' : 'nail2'),
        5,
      );
    }
    tube(
      [
        [-sign * 0.01, 0.05, 0.05, 0.01],
        [-sign * 0.022, 0.105, 0.072, 0.008],
        [-sign * 0.046, 0.15, 0.082, 0.0015],
      ],
      'nail',
      5,
    );
    part('thigh_' + side);
    loft(
      [
        [0, 0.066],
        [0.2, 0.058],
        [BODY_SIZES.thigh + 0.01, 0.042],
      ].map(([y, width]) => ring(width, width, y, 0, 0, 6)),
      'skin',
    );
    part('shin_' + side);
    loft(
      [
        [-0.02, 0.042],
        [0.1, 0.046],
        [0.26, 0.034],
        [BODY_SIZES.shin, 0.028],
      ].map(([y, width]) => ring(width, width, y, 0, -0.004, 6)),
      'skin',
    );
    part('foot_' + side, 'young');
    loft(
      [
        [-0.045, 0.036, 0.088, 0.034],
        [-0.01, 0.036, 0.08, 0.03],
        [0.03, 0.03, 0.036, 0],
        [0.06, 0.03, 0.032, 0],
      ].map(([y, width, depth, z]) => ring(width, depth, y, 0, z, 8)),
      'collar',
    );
    box(0, -0.058, 0.034, 0.042, 0.012, 0.098, 'patch', 0.2);
    for (const side of [-1, 1])
      tube(
        [
          [0, -0.012, 0.09, 0.006],
          [side * 0.034, -0.03, 0.03, 0.006],
        ],
        'gold',
        4,
      );
    part('foot_' + side, 'old');
    loft(
      [
        [-0.068, 0.034, 0.075, 0.026],
        [-0.03, 0.036, 0.07, 0.022],
        [0.02, 0.028, 0.034, 0],
        [0.05, 0.027, 0.03, 0],
      ].map(([y, width, depth, z]) => ring(width, depth, y, 0, z, 8)),
      'skin',
    );
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.021;
      tube(
        [
          [x, -0.05, 0.088, 0.013],
          [x * 1.35, -0.046, 0.122, 0.012],
          [x * 1.45, -0.06, 0.14, 0.009],
        ],
        'skin',
        5,
      );
      cone(x * 1.5, -0.062, 0.146, 0.007, 0.028, 'nail', 4);
    }
  }
  part('hand_r', 'knife');
  tube(
    [
      [0, 0.028, -0.06, 0.009],
      [0, 0.03, 0.04, 0.01],
    ],
    'grip',
    5,
  ); // a small knife: held across the palm, its point the way her arm goes
  loft(
    [
      [0.03, 0.014, 0.007],
      [0.1, 0.018, 0.007],
      [0.24, 0.013, 0.005],
      [0.36, 0.001, 0.001],
    ].map(([y, width, depth]) => ring(depth, width, y, 0, 0.044 + (y - 0.03) * 0.03, 4, 0.5, 0)),
    (i, corner) => (corner % 2 ? 'steel' : 'steel2'),
  );
  box(0, 0.026, 0.044, 0.01, 0.01, 0.026, 'cord', 0.2);
});
for (const part of MODEL_PARTS) if (part.bone === 'mane') part.line = 0.005; // so many thin pieces need a thin outline
