// The Troll Chieftain's body and his war spear, as flat triangles, one group per bone. Head, arms and legs are the Troll's
// (troll-model.js); what shows his rank is his own.
// Our own design: a broad old Troll with a fan of red feathers, half a mask of bone, a cloak of hide with a red hem, a skull on his left
// shoulder, bronze rings on longer tusks and a belt of trophies.
import { BODY_SIZES } from './chieftain-moves.js';
import { PAINT_COLORS as TROLL, modelOf } from '../troll/troll-model.js';
export const PAINT_COLORS = {
  ...TROLL,
  skin: '#37998C',
  skin2: '#27716E',
  hide: '#7A4E30',
  hide2: '#4F3122',
  cloak: '#6B4630',
  cloak2: '#553624',
  hem: '#B3261E',
  bone: '#EFE4C4',
  bone2: '#CDBB92',
  iron: '#5B5F66',
  iron2: '#3C4047',
  bronze: '#D9A441',
  sash: '#B3261E',
  sash2: '#841A16',
  plume: '#D8332A',
  plume2: '#A4201D',
  socket: '#231F2B',
  steel: '#C6D0D8',
  steel2: '#8C9AA6',
};
export const ENRAGED_PAINT = {};
const skull = ({ part, box, disc, tube }, [x, y, z], scale) => {
  box(x, y, z, 0.058 * scale, 0.05 * scale, 0.055 * scale, 'bone', 0.4);
  box(x, y - 0.05 * scale, z + 0.022 * scale, 0.036 * scale, 0.024 * scale, 0.034 * scale, 'bone2', 0.3);
  for (const side of [-1, 1]) {
    disc(x + side * 0.024 * scale, y + 0.002 * scale, z + 0.054 * scale, 0.016 * scale, 0.017 * scale, 0.006, 'socket', 6);
    tube(
      [
        [x + side * 0.026 * scale, y - 0.06 * scale, z + 0.04 * scale, 0.01 * scale],
        [x + side * 0.04 * scale, y - 0.05 * scale, z + 0.066 * scale, 0.009 * scale],
        [x + side * 0.042 * scale, y - 0.018 * scale, z + 0.076 * scale, 0.002],
      ],
      'tusk',
      5,
    );
  }
};
const own = {
  // A long shaft bound with red cloth, and a broad iron blade like a leaf with two hooks at its foot. thin: only what shows in the bundle
  // on his back.
  spear:
    ({ S: body, loft, tube }) =>
    (at, thin) => {
      const TIP = body.tip,
        addTube = (pts, ...options) =>
          tube(
            pts.map(([x, y, z, radius]) => [...at([x, y, z]), radius]),
            ...options,
          );
      if (!thin) {
        addTube(
          [
            [0, -body.butt, 0, 0.01],
            [0, -body.butt + 0.05, 0, 0.026],
            [0, -body.butt + 0.1, 0, 0.022],
          ],
          'iron2',
          6,
        );
        addTube(
          [
            [0, -body.butt + 0.08, 0, 0.021],
            [-0.005, -0.25, 0.003, 0.021],
            [0, 0, 0, 0.022],
            [0.005, 0.4, -0.003, 0.021],
            [0, TIP - 0.46, 0, 0.023],
          ],
          i => (i % 2 ? 'wood' : 'wood2'),
          6,
        );
        addTube(
          [
            [-0.004, -0.11, 0.002, 0.027],
            [0, 0, 0, 0.029],
            [0.003, 0.11, -0.001, 0.027],
          ],
          'sash2',
          6,
        );
        addTube(
          [
            [0, 0.52, 0, 0.026],
            [0, 0.6, 0, 0.028],
            [0, 0.68, 0, 0.026],
          ],
          'wrap2',
          6,
        );
      } else
        addTube(
          [
            [0, TIP - 0.95, 0, 0.02],
            [0, TIP - 0.44, 0, 0.022],
          ],
          'wood',
          5,
        );
      const width = thin ? 0.72 : 1;
      loft(
        [
          [TIP - 0.44, 0.03, 0.022],
          [TIP - 0.36, 0.058 * width, 0.026],
          [TIP - 0.27, 0.108 * width, 0.024],
          [TIP - 0.16, 0.092 * width, 0.02],
          [TIP - 0.06, 0.044 * width, 0.013],
          [TIP, 0.002, 0.002],
        ].map(([y, across, back]) =>
          [
            [across, y, 0],
            [across * 0.3, y, back],
            [-across * 0.3, y, back],
            [-across, y, 0],
            [-across * 0.3, y, -back],
            [across * 0.3, y, -back],
          ].map(at),
        ),
        (i, corner) => (corner === 1 || corner === 4 ? 'steel2' : 'steel'),
      );
      for (const side of [-1, 1])
        loft(
          [
            [0.026, TIP - 0.42, 0.018],
            [0.09 * width, TIP - 0.4, 0.013],
            [0.125 * width, TIP - 0.47, 0.003],
          ].map(([x, y, depth]) =>
            [
              [side * x, y - 0.022, -depth],
              [side * x, y + 0.022, -depth],
              [side * x, y + 0.022, depth],
              [side * x, y - 0.022, depth],
            ].map(at),
          ),
          'iron',
        );
      addTube(
        [
          [0, TIP - 0.5, 0, 0.029],
          [0, TIP - 0.45, 0, 0.034],
          [0, TIP - 0.4, 0, 0.03],
        ],
        'bronze',
        6,
      );
      if (!thin)
        for (const [across, length] of [
          [0.3, 0.24],
          [2.4, 0.2],
          [4.4, 0.27],
        ]) {
          const cos = Math.cos(across),
            sin = Math.sin(across);
          addTube(
            [
              [cos * 0.024, TIP - 0.5, sin * 0.024, 0.01],
              [cos * 0.052, TIP - 0.5 - length * 0.5, sin * 0.052, 0.02],
              [cos * 0.05, TIP - 0.5 - length, sin * 0.05, 0.006],
            ],
            i => (i ? 'plume2' : 'plume'),
            5,
          );
        }
    },
  pelvis(kit) {
    const { part, blob, box, loft, tube } = kit;
    part('pelvis');
    blob(
      [
        [0.12, 0.1, -0.1],
        [0.155, 0.122, -0.04],
        [0.152, 0.118, 0.05],
        [0.128, 0.102, 0.13],
      ],
      'hide2',
    );
    blob(
      [
        [0.162, 0.13, 0.01],
        [0.172, 0.138, 0.026],
        [0.17, 0.136, 0.074],
        [0.158, 0.126, 0.088],
      ],
      'sash',
    );
    box(0, 0.05, 0.138, 0.05, 0.042, 0.016, 'bronze');
    for (const [z, scale] of [
      [0.126, 1],
      [-0.126, -1],
    ])
      loft(
        [
          [0.03, 0.094, 0],
          [-0.16, 0.11, 0.024],
          [-0.34, 0.088, 0.036],
          [-0.4, 0.04, 0.04],
        ].map(([y, width, depth]) => [
          [-width, y, z + scale * depth - 0.009],
          [width, y, z + scale * depth - 0.009],
          [width, y, z + scale * depth + 0.009],
          [-width, y, z + scale * depth + 0.009],
        ]),
        i => (i === 1 ? 'hem' : 'sash2'),
      );
    for (const side of [-1, 1]) {
      loft(
        [
          [0.03, 0.066],
          [-0.12, 0.076],
          [-0.21, 0.014],
        ].map(([y, width], i) => [
          [side * 0.152, y, -width],
          [side * (0.17 + i * 0.014), y, -width],
          [side * (0.17 + i * 0.014), y, width],
          [side * 0.152, y, width],
        ]),
        'fur',
      );
      skull(kit, [side * 0.112, -0.03, 0.14], 0.72);
    }
    tube(
      [
        [-0.112, 0.02, 0.142, 0.008],
        [-0.05, -0.02, 0.156, 0.008],
        [0.05, -0.02, 0.156, 0.008],
        [0.112, 0.02, 0.142, 0.008],
      ],
      'bronze',
      5,
    );
  },
  trunk(kit) {
    const { S: body, part, blob, loft, ring, tube, box, spear } = kit;
    part('chest');
    blob(
      [
        [0.118, 0.092, -0.05],
        [0.136, 0.102, 0.04],
        [0.148, 0.108, 0.1],
        [0.205, 0.138, 0.21],
        [0.258, 0.16, 0.33],
        [0.262, 0.152, 0.41],
        [0.19, 0.122, 0.48],
        [0.088, 0.082, 0.51],
      ],
      'skin',
      0,
      10,
    );
    blob(
      [
        [0.086, 0.036, 0.06, 0.078],
        [0.096, 0.038, 0.14, 0.09],
        [0.084, 0.032, 0.19, 0.106],
      ],
      'pale',
    );
    for (const side of [-1, 1]) {
      loft(
        [
          [0.22, 0.052, 0.124],
          [0.27, 0.102, 0.142],
          [0.345, 0.108, 0.148],
          [0.395, 0.064, 0.128],
        ].map(([y, width, z]) => ring(width, 0.028, y, side * 0.112, z, 8)),
        'pale',
      );
      for (const [y, across] of [
        [0.14, 0.09],
        [0.182, 0.118],
      ])
        tube(
          [
            [side * 0.06, y + 0.014, 0.134 + (y - 0.15) * 0.4, 0.008],
            [side * across * 1.12, y, 0.12 + (y - 0.15) * 0.4, 0.012],
            [side * (across * 1.12 + 0.04), y + 0.026, 0.08 + (y - 0.15) * 0.4, 0.007],
          ],
          'bone',
          5,
        );
    }
    tube(
      [
        [-0.2, 0.465, 0.06, 0.012],
        [-0.14, 0.395, 0.15, 0.014],
        [0, 0.335, 0.196, 0.015],
        [0.14, 0.395, 0.15, 0.014],
        [0.2, 0.465, 0.06, 0.012],
      ],
      'hide2',
      5,
    );
    for (const [x, y, z, length] of [
      [0, 0.322, 0.206, 0.095],
      [0.052, 0.34, 0.2, 0.075],
      [-0.052, 0.34, 0.2, 0.075],
      [0.102, 0.368, 0.18, 0.062],
      [-0.102, 0.368, 0.18, 0.062],
      [0.148, 0.402, 0.146, 0.05],
      [-0.148, 0.402, 0.146, 0.05],
    ])
      tube(
        [
          [x, y + 0.008, z, 0.016],
          [x * 1.05, y - length * 0.5, z + 0.012, 0.012],
          [x * 1.02, y - length, z + 0.008, 0.002],
        ],
        'tusk',
        5,
      ); // teeth of what he hunted
    // the cloak: from both shoulders down his back, wider below, its torn hem red. It lies close, so that it never goes through his legs.
    loft(
      [
        [0.47, 0.235, -0.105, 0.02],
        [0.4, 0.3, -0.165, 0.02],
        [0.22, 0.285, -0.2, 0.018],
        [0.02, 0.285, -0.225, 0.016],
        [-0.17, 0.34, -0.262, 0.014],
      ].map(([y, width, z, depth]) => [
        [-width, y, z + 0.06],
        [-width * 0.5, y, z],
        [width * 0.5, y, z],
        [width, y, z + 0.06],
        [width, y, z + 0.06 - depth * 2],
        [width * 0.5, y, z - depth * 2],
        [-width * 0.5, y, z - depth * 2],
        [-width, y, z + 0.06 - depth * 2],
      ]),
      i => (i % 2 ? 'cloak2' : 'cloak'),
    );
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.134,
        z = -0.28 + Math.abs(i - 2) * 0.024;
      loft(
        [
          [-0.15, 0.064],
          [-0.25, 0.056],
          [i % 2 ? -0.345 : -0.3, 0.01],
        ].map(([y, width]) => [
          [x - width, y, z - 0.014],
          [x + width, y, z - 0.014],
          [x + width, y, z + 0.014],
          [x - width, y, z + 0.014],
        ]),
        'hem',
      );
    }
    blob(
      [
        [0.215, 0.09, 0.44, -0.07],
        [0.245, 0.125, 0.47, -0.06],
        [0.2, 0.115, 0.515, -0.055],
        [0.105, 0.08, 0.54, -0.05],
      ],
      'fur',
    ); // the fur along its collar
    // a skull on his left shoulder, over an iron plate
    loft(
      [
        [0.35, 0.03],
        [0.395, 0.112],
        [0.46, 0.12],
        [0.51, 0.05],
      ].map(([y, width]) => ring(width, width * 0.95, y, -0.3, 0, 8)),
      'iron',
    );
    loft(
      [
        [0.385, 0.116],
        [0.4, 0.124],
        [0.418, 0.118],
      ].map(([y, width]) => ring(width, width * 0.95, y, -0.3, 0, 8)),
      'bronze',
    );
    skull(kit, [-0.32, 0.545, 0.04], 1.45);
    loft(
      [
        [0.385, 0.06],
        [0.42, 0.106],
        [0.462, 0.096],
        [0.49, 0.04],
      ].map(([y, width]) => ring(width, width * 0.95, y, 0.292, 0, 8)),
      'fur',
    );
    // the bundle on his back, over the cloak
    const [quiverX, quiverY, quiverZ] = body.quiver,
      across = (26 * Math.PI) / 180,
      angle = (-10 * Math.PI) / 180,
      put =
        (offX, offZ) =>
        ([x, y, z]) => {
          const acrossX = x + offX,
            movedZ = z + offZ - 0.115,
            value = y - 0.62,
            high = value * Math.cos(angle) - movedZ * Math.sin(angle),
            toZ = movedZ * Math.cos(angle) + value * Math.sin(angle);
          return [
            quiverX + acrossX * Math.cos(across) + high * Math.sin(across),
            quiverY + high * Math.cos(across) - acrossX * Math.sin(across),
            quiverZ + toZ,
          ];
        },
      addTube = put(0, 0),
      hoop = rows =>
        rows.map(([y, radius]) =>
          Array.from({ length: 8 }, (unused, index) => {
            const angle = ((index + 0.5) / 8) * 2 * Math.PI;
            return addTube([Math.cos(angle) * radius, y, Math.sin(angle) * radius]);
          }),
        );
    loft(
      hoop([
        [0.36, 0.056],
        [0.4, 0.078],
        [0.7, 0.088],
        [0.88, 0.092],
      ]),
      i => (i === 0 ? 'hide2' : 'hide'),
    );
    for (const y of [0.46, 0.84])
      loft(
        hoop([
          [y - 0.024, 0.095],
          [y + 0.024, 0.097],
        ]),
        'bronze',
      );
    for (const [offX, offZ, down] of [
      [-0.04, 0.024, 0],
      [0.042, 0.02, -0.07],
      [0, -0.042, -0.03],
    ]) {
      const placed = put(offX, offZ);
      spear(([x, y, z]) => placed([x, y + down, z]), true);
    }
    tube(
      [
        [0.215, 0.45, -0.09, 0.016],
        [0.222, 0.485, 0.03, 0.017],
        [0.14, 0.42, 0.15, 0.017],
        [-0.01, 0.29, 0.172, 0.017],
        [-0.14, 0.165, 0.128, 0.017],
        [-0.185, 0.1, 0.0, 0.016],
      ],
      'hide2',
      5,
      1.7,
    );
  },
  // Five long red feathers in a fan from ear to ear, their tips of bone, over a short comb of hair. A bone of its own, because it swings
  // behind.
  crest({ part, loft, ring, tube, box }) {
    part('crest');
    for (const [z, y, height, colour] of [
      [0.075, -0.02, 0.13, 'hair3'],
      [0.02, 0.01, 0.17, 'hair'],
      [-0.05, 0.01, 0.18, 'hair2'],
      [-0.11, -0.045, 0.16, 'hair'],
    ])
      loft(
        [
          [0, 0.036, 0.044],
          [0.5, 0.034, 0.04],
          [1, 0.004, 0.004],
        ].map(([up, across, depth]) => ring(across, depth, y - 0.04 + up * height, 0, z - 0.03 * up, 6, 0.5, 0.3)),
        colour,
      );
    box(0, -0.01, -0.02, 0.105, 0.024, 0.05, 'bronze', 0.3);
    for (let i = 0; i < 5; i++) {
      const across = ((i - 2) * 27 * Math.PI) / 180,
        length = 0.52 - Math.abs(i - 2) * 0.055,
        sin = Math.sin(across),
        cos = Math.cos(across),
        z = up => -0.03 - 0.11 * up * up,
        row = (up, width) => {
          const x = sin * length * up,
            y = 0.01 + cos * length * up,
            acrossX = cos * width,
            acrossY = -sin * width;
          return [
            [x - acrossX, y - acrossY, z(up) - 0.01],
            [x + acrossX, y + acrossY, z(up) - 0.01],
            [x + acrossX, y + acrossY, z(up) + 0.01],
            [x - acrossX, y - acrossY, z(up) + 0.01],
          ];
        };
      loft([row(0, 0.014), row(0.25, 0.04), row(0.55, 0.058), row(0.8, 0.05)], index => (index === 1 ? 'plume' : 'plume2'));
      loft([row(0.8, 0.05), row(0.92, 0.032), row(1.0, 0.003)], 'bone');
    }
  },
  // On his face: half a mask of bone over the left side, paint on the other, rings on tusks that reach higher. On his arms and legs: iron
  // and a red band.
  more({ S: body, part, loft, ring, tube, box, disc }) {
    part('head');
    // the mask: a plate over the brow, one on the cheek, and a strip beside the eye that joins them
    const plate = rows =>
      loft(
        rows.map(([y, from, to, z, back]) => [
          [-to, y, z - back],
          [-(from + to) / 2, y, z - back * 0.25],
          [-from, y, z],
          [-from, y, z - 0.05],
          [-to, y, z - back - 0.05],
        ]),
        (i, corner) => (corner === 0 ? 'bone2' : 'bone'),
      );
    plate([
      [0.244, 0.016, 0.15, 0.216, 0.075],
      [0.285, 0.012, 0.158, 0.222, 0.09],
      [0.335, 0.018, 0.138, 0.19, 0.09],
      [0.362, 0.04, 0.095, 0.14, 0.04],
    ]);
    plate([
      [0.07, 0.07, 0.112, 0.196, 0.04],
      [0.112, 0.05, 0.15, 0.206, 0.07],
      [0.172, 0.052, 0.16, 0.206, 0.08],
    ]);
    plate([
      [0.165, 0.124, 0.162, 0.176, 0.045],
      [0.25, 0.122, 0.164, 0.18, 0.045],
    ]);
    for (const y of [0.3, 0.276]) box(-0.07, y + 0.012, 0.206 - (y - 0.276) * 0.6, 0.026, 0.005, 0.012, 'socket', 0.2);
    tube(
      [
        [0.045, 0.318, 0.128, 0.009],
        [0.085, 0.296, 0.128, 0.011],
        [0.118, 0.258, 0.116, 0.008],
      ],
      'bone',
      5,
    );
    tube(
      [
        [0.085, 0.176, 0.16, 0.008],
        [0.108, 0.14, 0.146, 0.011],
        [0.104, 0.09, 0.13, 0.006],
      ],
      'bone',
      5,
    );
    for (const side of [-1, 1]) {
      tube(
        [
          [side * 0.164, 0.1, 0.312, 0.0175],
          [side * 0.172, 0.165, 0.318, 0.013],
          [side * 0.16, 0.235, 0.306, 0.003],
        ],
        'tusk',
        6,
      );
      tube(
        [
          [side * 0.15, 0.052, 0.294, 0.023],
          [side * 0.158, 0.074, 0.304, 0.022],
        ],
        'bronze',
        6,
      );
      tube(
        [
          [side * 0.164, 0.112, 0.313, 0.02],
          [side * 0.166, 0.128, 0.314, 0.019],
        ],
        'bronze',
        6,
      );
    }
    for (const [side, sign] of [
      ['r', 1],
      ['l', -1],
    ]) {
      part('fore_' + side);
      loft(
        [
          [0.15, 0.07],
          [0.17, 0.08],
          [0.29, 0.07],
          [0.31, 0.06],
        ].map(([y, width]) => ring(width, width * 0.96, y, 0, 0, 8)),
        'iron',
      );
      for (const y of [0.18, 0.285])
        loft(
          [
            [y - 0.01, 0.08 - (y - 0.18) * 0.08],
            [y + 0.01, 0.081 - (y - 0.18) * 0.08],
          ].map(([y, width]) => ring(width, width * 0.96, y, 0, 0, 8)),
          'bronze',
        );
      if (sign > 0)
        loft(
          [
            [0.075, 0.064],
            [0.095, 0.074],
            [0.13, 0.068],
          ].map(([y, width]) => ring(width, width, y, 0, 0, 8)),
          'sash',
        );
      part('shin_' + side);
      loft(
        [
          [0.03, 0.074],
          [0.06, 0.086],
          [0.2, 0.072],
          [0.225, 0.06],
        ].map(([y, width]) => ring(width, width, y, 0, -0.004, 8)),
        'iron2',
      );
      box(0, 0.12, 0.076, 0.02, 0.075, 0.012, 'bone', 0.4);
    }
  },
};
export const MODEL_PARTS = modelOf(BODY_SIZES, own);
