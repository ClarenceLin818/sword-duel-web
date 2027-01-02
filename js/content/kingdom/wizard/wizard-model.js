// The Wizard's body and his staff, as flat triangles, one group per bone, at a fighter's size. Built like brightmane-model.js, in the
// colours of Sir Brightmane's kingdom. His robe below the belt is in wizard-fire.js, because it bends with his legs.
import { build } from '../../../engines/large-body-kit.js';
import { BODY_SIZES } from './wizard-moves.js';
export const PAINT_COLORS = {
  skin: '#F2B98A',
  shade: '#D9966B',
  cheek: '#E58F6E',
  nose: '#E9A57A',
  white: '#FFFDF6',
  ink: '#2B2636',
  beard: '#EDEFF4',
  beard2: '#C7CDDA',
  robe: '#2F5FB8',
  robe2: '#264E9C',
  deep: '#1F3F86',
  deep2: '#1A3573',
  cream: '#EFE6CF',
  lining: '#16264F',
  gold: '#F2B632',
  gold2: '#B97A1C',
  leather: '#6B4530',
  leather2: '#4A2F22',
  page: '#F3E7C8',
  wood: '#7A5236',
  wood2: '#5C3C29',
  crystal: '#FF9A3D',
  crystal2: '#FF6A2B',
  crystal3: '#FFD25E',
};
export const ENRAGED_PAINT = {};

export const MODEL_PARTS = build(({ part, loft, ring, blob, box, disc, cone, tube, facing }) => {
  // ---------- body ----------
  part('pelvis');
  blob(
    [
      [0.15, 0.13, 0.02],
      [0.17, 0.142, 0.055],
      [0.17, 0.142, 0.105],
      [0.152, 0.132, 0.13],
    ],
    'leather',
  );
  disc(0, 0.08, 0.138, 0.044, 0.044, 0.022, 'gold', 8);
  disc(0, 0.08, 0.158, 0.02, 0.02, 0.008, 'gold2', 6);
  box(-0.17, -0.035, 0.035, 0.03, 0.075, 0.062, 'leather2', 0.2);
  box(-0.184, -0.035, 0.035, 0.024, 0.062, 0.05, 'page', 0.1);
  box(-0.206, -0.035, 0.035, 0.01, 0.078, 0.064, 'leather', 0.3);
  box(-0.218, -0.035, 0.035, 0.004, 0.02, 0.018, 'gold', 0.2);
  tube(
    [
      [-0.16, 0.075, 0.035, 0.012],
      [-0.18, 0.035, 0.035, 0.01],
    ],
    'leather',
    5,
  ); // his book of spells
  for (const [x, length] of [
    [0.04, 0.09],
    [-0.026, 0.13],
  ])
    loft(
      [
        [0.1, 0.02],
        [0.02, 0.022],
        [-length, 0.03],
        [-length - 0.03, 0.004],
      ].map(([y, width]) => [
        [x - width, y, 0.15 - y * 0.16],
        [x + width, y, 0.15 - y * 0.16],
        [x + width, y, 0.162 - y * 0.16],
        [x - width, y, 0.162 - y * 0.16],
      ]),
      i => (i === 2 ? 'gold2' : 'gold'),
    ); // the ends of his sash
  part('chest');
  blob(
    [
      [0.145, 0.125, -0.02],
      [0.158, 0.132, 0.06],
      [0.185, 0.15, 0.19],
      [0.18, 0.142, 0.28],
      [0.11, 0.095, 0.35],
    ],
    (i, corner) => (corner % 2 ? 'deep' : 'deep2'),
    0,
    12,
  );
  box(0, 0.09, 0.14, 0.034, 0.09, 0.012, 'cream', 0.2);
  for (const x of [-1, 1]) box(x * 0.044, 0.09, 0.136, 0.01, 0.092, 0.012, 'gold', 0.2);
  // a short cape over his shoulders with a gold hem, and the thick collar his hood grows out of
  loft(
    [
      [0.262, 0.205, 0.135],
      [0.268, 0.212, 0.16],
      [0.255, 0.198, 0.185],
      [0.205, 0.165, 0.275],
      [0.14, 0.125, 0.34],
      [0.115, 0.11, 0.365],
    ].map(([width, depth, y]) => ring(width, depth, y + (y < 0.2 ? 0 : 0), 0, -0.004, 14, 0.5, 1)),
    (i, corner) => (i < 2 ? 'gold' : corner % 2 ? 'robe' : 'deep'),
  );
  blob(
    [
      [0.15, 0.14, 0.325],
      [0.172, 0.16, 0.35],
      [0.16, 0.15, 0.385],
      [0.125, 0.12, 0.405],
    ],
    'robe2',
    0,
    12,
  );
  disc(0, 0.265, 0.186, 0.04, 0.04, 0.02, 'gold', 8);
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * 2 * Math.PI + Math.PI / 2;
    box(Math.cos(angle) * 0.06, 0.265 + Math.sin(angle) * 0.06, 0.19, 0.01, 0.01, 0.008, 'gold');
  }
  disc(0, 0.265, 0.204, 0.02, 0.02, 0.006, 'crystal3', 6); // the kingdom's sun, as a clasp
  // ---------- head ----------
  part('head');
  {
    const radius = 0.172,
      count = 8;
    loft(
      Array.from({ length: count + 1 }, (unused, i) => {
        const angle = (i / count - 0.5) * Math.PI * 0.985;
        return ring(radius * Math.cos(angle), radius * Math.cos(angle), 0.185 + radius * Math.sin(angle), 0, 0.012, 16, 0.5, 0);
      }),
      i => (i > 5 ? 'shade' : 'skin'),
    );
  }
  for (const side of [-1, 1]) disc(side * 0.105, 0.15, 0.128, 0.028, 0.019, 0.024, 'cheek', 8);
  tube(
    [
      [0, 0.205, 0.17, 0.014],
      [0, 0.172, 0.196, 0.024],
      [0, 0.15, 0.192, 0.018],
    ],
    'nose',
    6,
  );
  // a beard down to his chest, in locks, and the ends of his moustache
  loft(
    [
      [-0.215, 0.006, 0.01, 0.15],
      [-0.15, 0.048, 0.03, 0.15],
      [-0.06, 0.092, 0.048, 0.13],
      [0.03, 0.118, 0.06, 0.11],
      [0.078, 0.112, 0.055, 0.108],
    ].map(([y, width, depth, z]) => ring(width, depth, y, 0, z, 10)),
    (i, corner) => (corner % 3 ? 'beard' : 'beard2'),
  );
  for (const side of [-1, 1]) {
    loft(
      [
        [-0.11, 0.005, 0.09],
        [-0.05, 0.03, 0.09],
        [0.05, 0.036, 0.062],
        [0.15, 0.024, 0.04],
      ].map(([y, radius, z]) => ring(radius, radius, y, side * (0.112 + (y + 0.11) * 0.12), z, 6)),
      'beard',
    );
    tube(
      [
        [side * 0.012, 0.128, 0.186, 0.016],
        [side * 0.05, 0.118, 0.176, 0.018],
        [side * 0.092, 0.092, 0.15, 0.013],
        [side * 0.112, 0.062, 0.128, 0.004],
      ],
      'beard2',
      5,
    );
  }
  part('head', 'eyes');
  for (const side of [-1, 1]) disc(side * 0.06, 0.212, 0.146, 0.04, 0.048, 0.036, 'white', 12);
  part('head', 'pupils');
  for (const side of [-1, 1]) disc(side * 0.054, 0.208, 0.181, 0.019, 0.026, 0.007, 'ink', 8);
  part('head', 'brows');
  for (const side of [-1, 1])
    loft(
      [0.15, 0.202].map(z => [
        [side * 0.012, 0.246, z],
        [side * 0.012, 0.272, z],
        [side * 0.112, 0.3, z - 0.028],
        [side * 0.116, 0.274, z - 0.028],
      ]),
      'beard2',
    );
  part('head', 'mouth');
  disc(0, 0.088, 0.16, 0.03, 0.012, 0.022, 'ink', 8);
  part('head', 'grit');
  disc(0, 0.088, 0.16, 0.036, 0.014, 0.022, 'ink', 8);
  box(0, 0.089, 0.183, 0.025, 0.006, 0.003, 'white');
  // The hood: arches from front to back, open towards his face, dark inside, with a gold hem. It overhangs his brow.
  part('head');
  {
    const sides = 14,
      collar = 0.18,
      arch = ([z, radius, over, wide = 2.42], thin = 0) =>
        Array.from({ length: sides + 1 }, (unused, i) => {
          const angle = (i / sides - 0.5) * 2 * wide,
            top = Math.max(0, Math.cos(angle));
          return [
            (radius - thin) * Math.sin(angle) * 1.02,
            collar + (radius - thin) * Math.cos(angle) * 1.1 + over * top * 0.4,
            z + over * top,
          ];
        }),
      hemRows = [
        [0.116, 0.196, 0.06],
        [0.092, 0.206, 0.058],
        [0.04, 0.216, 0.04],
        [-0.05, 0.216, 0.015],
        [-0.13, 0.18, -0.015],
        [-0.195, 0.1, -0.045],
        [-0.225, 0.022, -0.05],
      ],
      out = hemRows.map(hemRow => arch(hemRow)),
      inn = hemRows.slice(0, 5).map(hemRow => arch(hemRow, 0.02)),
      mid = [0, collar, -0.02],
      away = point => point.map((value, i) => value - mid[i]);
    for (let row = 1; row < hemRows.length; row++)
      for (let i = 0; i < sides; i++) {
        const [offX, offY, offZ, fourth] = [out[row - 1][i], out[row - 1][i + 1], out[row][i + 1], out[row][i]],
          col = row === 1 ? 'gold' : i % 2 ? 'robe' : 'robe2';
        facing(offX, offY, offZ, away(offY), col);
        facing(offX, offZ, fourth, away(offX), col);
        if (row < 5) {
          const [cornerA, cornerB, cornerC, cornerD] = [inn[row - 1][i], inn[row - 1][i + 1], inn[row][i + 1], inn[row][i]],
            to = away(cornerA).map(value => -value);
          facing(cornerA, cornerB, cornerC, to, 'lining');
          facing(cornerA, cornerC, cornerD, to, 'lining');
        }
      }
    for (let i = 0; i < sides; i++) {
      const [offX, offY, offZ, fourth] = [out[0][i], out[0][i + 1], inn[0][i + 1], inn[0][i]];
      facing(offX, offY, offZ, [0, 0, 1], 'gold2');
      facing(offX, offZ, fourth, [0, 0, 1], 'gold2');
    }
  }
  // its tip hangs down his back and swings after his head
  part('crest');
  loft(
    [
      [0.055, 0.11, 0.075, 0.005],
      [-0.03, 0.088, 0.066, -0.05],
      [-0.13, 0.052, 0.044, -0.085],
      [-0.215, 0.026, 0.024, -0.075],
      [-0.255, 0.004, 0.004, -0.06],
    ].map(([y, width, depth, z]) => ring(width, depth, y, 0, z, 8)),
    (i, corner) => (i === 3 ? 'gold' : corner % 2 ? 'robe' : 'deep'),
  );
  // ---------- limbs ----------
  for (const [side, sign] of [
    ['r', 1],
    ['l', -1],
  ]) {
    part('arm_' + side);
    loft(
      [
        [-0.045, 0.06],
        [0.01, 0.086],
        [0.08, 0.084],
        [0.2, 0.07],
        [BODY_SIZES.upper + 0.03, 0.068],
      ].map(([y, width]) => ring(width, width, y, 0, 0, 8)),
      (i, corner) => (corner % 2 ? 'robe' : 'robe2'),
    );
    // a wide sleeve that opens towards his hand, dark inside
    part('fore_' + side);
    loft(
      [
        [-0.035, 0.062],
        [0.06, 0.08],
        [0.15, 0.1],
        [0.205, 0.116],
        [0.228, 0.12],
        [0.232, 0.108],
      ].map(([y, width]) => ring(width * 0.92, width * 1.12, y, 0, -(width - 0.06) * 0.55, 10, 0.5, 1)),
      (i, corner) => (i === 3 || i === 4 ? 'gold' : corner % 2 ? 'robe' : 'robe2'),
    );
    loft(
      [
        [0.225, 0.1],
        [0.236, 0.096],
      ].map(([y, width]) => ring(width * 0.92, width * 1.12, y, 0, -(width - 0.06) * 0.55, 10, 0.5, 1)),
      'lining',
    );
    loft(
      [
        [0.16, 0.034],
        [BODY_SIZES.fore - 0.03, 0.031],
      ].map(([y, width]) => ring(width, width, y, 0, 0, 6)),
      'skin',
    );
    part('hand_' + side);
    box(0, 0.016, 0, 0.034, 0.038, 0.04, 'skin', 0.35);
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * 0.021;
      tube(
        [
          [-sign * 0.02, 0.046, z, 0.012],
          [-sign * 0.002, 0.06, z, 0.013],
          [sign * 0.02, 0.05, z, 0.012],
          [sign * 0.026, 0.028, z, 0.009],
        ],
        'skin',
        5,
      );
    }
    tube(
      [
        [sign * 0.02, 0.0, 0.022, 0.013],
        [sign * 0.038, 0.018, 0.032, 0.013],
        [sign * 0.028, 0.04, 0.036, 0.009],
      ],
      'shade',
      5,
    );
    part('thigh_' + side);
    loft(
      [
        [0, 0.07],
        [0.2, 0.066],
        [BODY_SIZES.thigh + 0.02, 0.05],
      ].map(([y, width]) => ring(width, width, y, 0, 0, 6)),
      'lining',
    );
    part('shin_' + side);
    loft(
      [
        [-0.02, 0.05],
        [0.2, 0.052],
        [0.23, 0.062],
        [BODY_SIZES.shin, 0.05],
      ].map(([y, width]) => ring(width, width, y, 0, 0, 6)),
      i => (i < 1 ? 'lining' : 'leather'),
    );
    part('foot_' + side);
    loft(
      [
        [-BODY_SIZES.ankle, 0.052, 0.108, 0.04],
        [-0.04, 0.054, 0.112, 0.04],
        [0.0, 0.046, 0.075, 0.02],
        [0.04, 0.046, 0.05, 0],
      ].map(([y, width, depth, z]) => ring(width, depth, y, 0, z, 8)),
      i => (i ? 'leather' : 'leather2'),
    );
    loft(
      [
        [0.125, 0.03, 0.022],
        [0.175, 0.018, 0.03],
        [0.195, 0.004, 0.062],
      ].map(([z, width, y]) => [
        [-width, -BODY_SIZES.ankle + y * 0.3, z],
        [-width, -BODY_SIZES.ankle + y + 0.012, z],
        [width, -BODY_SIZES.ankle + y + 0.012, z],
        [width, -BODY_SIZES.ankle + y * 0.3, z],
      ]),
      'leather',
    );
  }
  // ---------- his staff ----------
  // A crooked shaft with a gold foot. At its head two gold horns close round a crystal of fire: the kingdom's rising sun.
  part('staff', 'staff');
  {
    const mallow = BODY_SIZES.mallow;
    tube(
      [
        [0.004, -BODY_SIZES.butt + 0.05, 0, 0.017],
        [-0.008, -0.45, 0.005, 0.018],
        [0.007, -0.15, -0.004, 0.019],
        [-0.004, 0.15, 0.004, 0.019],
        [0.006, 0.42, -0.003, 0.021],
        [0, mallow - 0.15, 0, 0.024],
      ],
      i => (i % 2 ? 'wood' : 'wood2'),
      6,
    );
    tube(
      [
        [0.004, -BODY_SIZES.butt, 0, 0.014],
        [0.004, -BODY_SIZES.butt + 0.03, 0, 0.024],
        [0.004, -BODY_SIZES.butt + 0.08, 0, 0.021],
      ],
      'gold',
      6,
    );
    tube(
      [
        [0, -0.07, 0, 0.024],
        [0, 0, 0, 0.026],
        [0, 0.07, 0, 0.024],
      ],
      'leather2',
      6,
    );
    tube(
      [
        [0, 0.255, 0, 0.023],
        [0, 0.3, 0, 0.025],
        [0, 0.345, 0, 0.023],
      ],
      'leather2',
      6,
    );
    tube(
      [
        [0, mallow - 0.185, 0, 0.027],
        [0, mallow - 0.16, 0, 0.036],
        [0, mallow - 0.125, 0, 0.034],
        [0, mallow - 0.105, 0, 0.02],
      ],
      'gold',
      8,
    );
    for (const side of [-1, 1])
      tube(
        [
          [side * 0.012, mallow - 0.13, 0, 0.02],
          [side * 0.07, mallow - 0.095, 0, 0.021],
          [side * 0.108, mallow - 0.025, 0, 0.019],
          [side * 0.104, mallow + 0.05, 0, 0.015],
          [side * 0.066, mallow + 0.11, 0, 0.01],
          [side * 0.03, mallow + 0.13, 0, 0.003],
        ],
        i => (i % 2 ? 'gold' : 'gold2'),
        6,
      );
    for (const side of [-1, 1])
      tube(
        [
          [0, mallow - 0.12, side * 0.01, 0.014],
          [0, mallow - 0.075, side * 0.052, 0.012],
          [0, mallow - 0.03, side * 0.058, 0.003],
        ],
        'gold2',
        5,
      );
    loft(
      [
        [-0.074, 0.004],
        [-0.03, 0.044],
        [0.024, 0.048],
        [0.084, 0.004],
      ].map(([y, radius]) => ring(radius, radius, mallow + y, 0, 0, 6, 0.5, 0)),
      (i, corner) => ['crystal2', 'crystal', 'crystal3'][(i + corner) % 3],
    );
  }
});
