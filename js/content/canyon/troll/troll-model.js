// The Troll's body, his spear and the bundle of them on his back, as flat triangles, one group per bone, at a fighter's size (grow it by
// BODY_SCALE). Built like scoutmaster-model.js.
// Our own design: a lanky, stooping hunter of the marsh with a tall crest of hair, long ears, a drooping nose and two tusks.
import { BODY_SIZES } from './troll-moves.js';
export const PAINT_COLORS = {
  skin: '#3FA79A',
  skin2: '#2C7F7C',
  pale: '#8FD3BE',
  mark: '#F4EBD0',
  nose: '#5CBBA8',
  ink: '#231F2B',
  throat: '#8E2F3C',
  tongue: '#E0637A',
  white: '#FFE98A',
  tusk: '#FBF3D9',
  tusk2: '#D9C79A',
  hair: '#F2622E',
  hair2: '#C93B2B',
  hair3: '#FF9A3D',
  hide: '#8A5A36',
  hide2: '#5F3B26',
  fur: '#D8B988',
  cloth: '#B3261E',
  cloth2: '#841A16',
  band: '#7B3FA0',
  wrap: '#E8D9B0',
  wrap2: '#C2AC7A',
  bead: '#F6C445',
  bead2: '#E5533D',
  nail: '#2F3B3F',
  wood: '#8B5E3A',
  wood2: '#6A4328',
  stone: '#C9D4DC',
  stone2: '#93A3B0',
  feather: '#F6C445',
};
export const ENRAGED_PAINT = {};

// The model of one of the hunters: the Troll, or the Chieftain with parts of his own (chieftain-model.js). S: his measures. own: functions
// that draw a part of him in place of the Troll's, each with the tools below: pelvis, trunk, crest, spear, and more for what comes on top.
export function modelOf(body, own = {}) {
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
  // Rings of points one after the other, closed at both ends. Every ring has the same number of points, going round the same way.
  const loft = outward((rings, col) => {
    const count = rings[0].length,
      mid = points => [0, 1, 2].map(axis => points.reduce((sum, point) => sum + point[axis], 0) / count),
      colourOf = typeof col === 'function' ? col : () => col;
    for (let i = 1; i < rings.length; i++)
      for (let side = 0; side < count; side++) {
        const lowerLeft = rings[i - 1][side],
          lowerRight = rings[i - 1][(side + 1) % count],
          upperRight = rings[i][(side + 1) % count],
          upperLeft = rings[i][side],
          sideColour = colourOf(i - 1, side);
        tri(lowerLeft, lowerRight, upperRight, sideColour);
        tri(lowerLeft, upperRight, upperLeft, sideColour);
      }
    const lowest = rings[0],
      highest = rings.at(-1),
      lowMiddle = mid(lowest),
      highMiddle = mid(highest);
    for (let side = 0; side < count; side++) {
      tri(lowMiddle, lowest[(side + 1) % count], lowest[side], colourOf(0, side));
      tri(highMiddle, highest[side], highest[(side + 1) % count], colourOf(rings.length - 2, side));
    }
  });
  const ring = (width, depth, y, x = 0, z = 0, count = 8, turn = 0.5, boxy = 0.55) =>
    Array.from({ length: count }, (unused, index) => {
      const angle = ((index + turn) / count) * 2 * Math.PI,
        cos = Math.cos(angle),
        sin = Math.sin(angle),
        swell = 1 / Math.max(Math.abs(cos), Math.abs(sin)) ** boxy;
      return [x + width * cos * swell, y, z + depth * sin * swell];
    });
  // Rows of [half width, half depth, height, shift forwards].
  const blob = (rows, col, x = 0, count = 8) =>
    loft(
      rows.map(([width, depth, y, z = 0]) => ring(width, depth, y, x, z, count)),
      col,
    );
  const box = (x, y, z, width, height, depth, col, soft = 0.25) => {
    const edge = Math.min(width, height, depth) * soft;
    loft(
      [
        [width - edge, depth - edge, -height],
        [width, depth, -height + edge],
        [width, depth, height - edge],
        [width - edge, depth - edge, height],
      ].map(([across, ahead, up]) => ring(across, ahead, y + up, x, z, 8, 0.5, 0.8)),
      col,
    );
  };
  // Round pieces along a bent line: [x, y, z, radius], and how flat they are across.
  const tube = (pts, col, count = 6, squash = 1) => {
    let side = null;
    loft(
      pts.map(([x, y, z, radius], i) => {
        const before = pts[Math.max(0, i - 1)],
          after = pts[Math.min(pts.length - 1, i + 1)],
          way = [after[0] - before[0], after[1] - before[1], after[2] - before[2]],
          length = Math.hypot(...way) || 1,
          along = way.map(value => value / length),
          crossOf = (point, index) => [
            point[1] * index[2] - point[2] * index[1],
            point[2] * index[0] - point[0] * index[2],
            point[0] * index[1] - point[1] * index[0],
          ];
        let sideways = side || (Math.abs(along[0]) < 0.8 ? [1, 0, 0] : [0, 0, 1]);
        const share = sideways[0] * along[0] + sideways[1] * along[1] + sideways[2] * along[2];
        sideways = sideways.map((value, axis) => value - along[axis] * share);
        const size = Math.hypot(...sideways) || 1;
        sideways = side = sideways.map(value => value / size);
        const across = crossOf(along, sideways);
        return Array.from({ length: count }, (unused, index) => {
          const angle = ((index + 0.5) / count) * 2 * Math.PI,
            right = Math.cos(angle) * radius * squash,
            over = Math.sin(angle) * radius;
          return [
            x + sideways[0] * right + across[0] * over,
            y + sideways[1] * right + across[1] * over,
            z + sideways[2] * right + across[2] * over,
          ];
        });
      }),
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
  // The spear along y from where his right fist holds it: a crooked shaft with a long chipped stone blade, tied on, with two feathers.
  // thin: only what shows in the bundle.
  let spear = (at, thin) => {
    const addTube = (pts, ...offset) =>
        tube(
          pts.map(([x, y, z, radius]) => [...at([x, y, z]), radius]),
          ...offset,
        ),
      TIP = body.tip;
    if (!thin) {
      addTube(
        [
          [0.004, -body.butt, 0, 0.012],
          [0.006, -body.butt + 0.03, 0, 0.02],
          [-0.006, -0.25, 0.004, 0.019],
          [0, 0, 0, 0.02],
          [0.006, 0.35, -0.004, 0.019],
          [0, TIP - 0.34, 0, 0.021],
        ],
        i => (i % 2 ? 'wood' : 'wood2'),
        6,
      );
      addTube(
        [
          [-0.005, -0.1, 0.002, 0.024],
          [0, 0, 0, 0.026],
          [0.003, 0.1, -0.001, 0.024],
        ],
        'wrap',
        6,
      );
    } else
      addTube(
        [
          [0, TIP - 0.86, 0, 0.019],
          [0, TIP - 0.34, 0, 0.02],
        ],
        'wood',
        5,
      );
    const width = thin ? 0.78 : 1;
    loft(
      [
        [TIP - 0.36, 0.024, 0.016],
        [TIP - 0.27, 0.062 * width, 0.022],
        [TIP - 0.2, 0.078 * width, 0.022],
        [TIP - 0.11, 0.05 * width, 0.017],
        [TIP, 0.002, 0.002],
      ].map(([y, across, back]) =>
        [
          [across, y, 0],
          [across * 0.3, y, back],
          [-across * 0.3, y, back],
          [-across, y + 0.012, 0],
          [-across * 0.3, y, -back],
          [across * 0.3, y, -back],
        ].map(at),
      ),
      (i, corner) => ((i + corner) % 3 ? 'stone' : 'stone2'),
    );
    addTube(
      [
        [0, TIP - 0.42, 0, 0.027],
        [0, TIP - 0.36, 0, 0.031],
        [0, TIP - 0.3, 0, 0.027],
      ],
      'hide2',
      6,
    );
    if (!thin)
      for (const side of [1, -1])
        loft(
          [
            [0, 0.006],
            [0.09, 0.022],
            [0.17, 0.003],
          ].map(([depth, across]) =>
            [
              [side * (0.02 + depth * 0.45), TIP - 0.42 - depth * 0.9, -across],
              [side * (0.026 + depth * 0.45), TIP - 0.42 - depth * 0.9, across],
              [side * (0.014 + depth * 0.45), TIP - 0.425 - depth * 0.9, across],
              [side * (0.01 + depth * 0.45), TIP - 0.425 - depth * 0.9, -across],
            ].map(at),
          ),
          side > 0 ? 'feather' : 'bead2',
        );
  };

  const TOOLS = { S: body, part, tri, loft, ring, blob, box, tube, disc };
  if (own.spear) spear = own.spear(TOOLS);
  TOOLS.spear = spear;
  // ---------- body ----------
  if (own.pelvis) own.pelvis(TOOLS);
  else {
    part('pelvis');
    blob(
      [
        [0.105, 0.09, -0.1],
        [0.135, 0.11, -0.04],
        [0.13, 0.105, 0.05],
        [0.108, 0.09, 0.13],
      ],
      'hide2',
    );
    blob(
      [
        [0.14, 0.118, 0.02],
        [0.148, 0.124, 0.032],
        [0.146, 0.122, 0.07],
        [0.136, 0.114, 0.08],
      ],
      'hide',
    );
    box(0, 0.045, 0.122, 0.042, 0.036, 0.018, 'tusk');
    for (const side of [-1, 1]) disc(side * 0.016, 0.052, 0.138, 0.009, 0.011, 0.006, 'ink', 6); // the little skull on his belt
    for (const [z, scale] of [
      [0.112, 1],
      [-0.112, -1],
    ])
      loft(
        [
          [0.03, 0.08, 0],
          [-0.14, 0.092, 0.02],
          [-0.29, 0.07, 0.03],
          [-0.33, 0.03, 0.032],
        ].map(([y, width, depth]) => [
          [-width, y, z + scale * depth - 0.008],
          [width, y, z + scale * depth - 0.008],
          [width, y, z + scale * depth + 0.008],
          [-width, y, z + scale * depth + 0.008],
        ]),
        i => (i === 1 ? 'cloth' : 'cloth2'),
      ); // his loincloth, front and back
    for (const side of [-1, 1])
      loft(
        [
          [0.03, 0.052],
          [-0.09, 0.06],
          [-0.15, 0.012],
        ].map(([y, width], i) => [
          [side * 0.13, y, -width],
          [side * (0.146 + i * 0.012), y, -width],
          [side * (0.146 + i * 0.012), y, width],
          [side * 0.13, y, width],
        ]),
        'fur',
      );
  }
  if (own.trunk) own.trunk(TOOLS);
  else {
    part('chest');
    blob(
      [
        [0.1, 0.08, -0.05],
        [0.112, 0.088, 0.04],
        [0.118, 0.092, 0.1],
        [0.158, 0.118, 0.21],
        [0.2, 0.138, 0.33],
        [0.205, 0.132, 0.41],
        [0.15, 0.11, 0.475],
        [0.075, 0.075, 0.5],
      ],
      'skin',
      0,
      10,
    );
    blob(
      [
        [0.07, 0.034, 0.06, 0.066],
        [0.078, 0.036, 0.14, 0.076],
        [0.07, 0.03, 0.19, 0.092],
      ],
      'pale',
    );
    for (const side of [-1, 1])
      loft(
        [
          [0.23, 0.04, 0.108],
          [0.27, 0.08, 0.122],
          [0.34, 0.086, 0.128],
          [0.385, 0.05, 0.112],
        ].map(([y, width, z]) => ring(width, 0.026, y, side * 0.088, z, 8)),
        'pale',
      ); // belly and chest
    for (const side of [-1, 1])
      for (const [y, across] of [
        [0.15, 0.075],
        [0.195, 0.1],
      ])
        tube(
          [
            [side * 0.055, y + 0.012, 0.118 + (y - 0.15) * 0.4, 0.007],
            [side * across * 1.1, y, 0.106 + (y - 0.15) * 0.4, 0.01],
            [side * (across * 1.1 + 0.035), y + 0.022, 0.07 + (y - 0.15) * 0.4, 0.006],
          ],
          'mark',
          5,
        ); // war paint
    tube(
      [
        [-0.15, 0.455, 0.05, 0.01],
        [-0.105, 0.4, 0.128, 0.012],
        [0, 0.35, 0.172, 0.013],
        [0.105, 0.4, 0.128, 0.012],
        [0.15, 0.455, 0.05, 0.01],
      ],
      'hide2',
      5,
    );
    for (const [x, y, z, colour] of [
      [0, 0.336, 0.182, 'bead2'],
      [0.058, 0.362, 0.168, 'tusk'],
      [-0.058, 0.362, 0.168, 'tusk'],
      [0.1, 0.386, 0.142, 'bead'],
      [-0.1, 0.386, 0.142, 'bead'],
    ])
      colour === 'tusk'
        ? tube(
            [
              [x, y + 0.008, z, 0.013],
              [x * 1.05, y - 0.03, z + 0.01, 0.01],
              [x * 1.02, y - 0.06, z + 0.006, 0.002],
            ],
            colour,
            5,
          )
        : box(x, y, z, 0.017, 0.017, 0.012, colour, 0.3); // a necklace of teeth and beads
    // The quiver on his back with the spears that never run out: a hide tube and its strap. Its opening is over his right shoulder.
    {
      const [quiverX, quiverY, quiverZ] = body.quiver,
        angle = (24 * Math.PI) / 180,
        bearing = (-10 * Math.PI) / 180,
        at =
          (offX, offZ) =>
          ([x, y, z]) => {
            const movedX = x + offX,
              movedZ = z + offZ,
              value = y - 0.62;
            const high = value * Math.cos(bearing) - movedZ * Math.sin(bearing),
              toZ = movedZ * Math.cos(bearing) + value * Math.sin(bearing);
            return [
              quiverX + movedX * Math.cos(angle) + high * Math.sin(angle),
              quiverY + high * Math.cos(angle) - movedX * Math.sin(angle),
              quiverZ + toZ,
            ];
          },
        addTube = at(0, 0);
      loft(
        [
          [0.36, 0.052],
          [0.4, 0.072],
          [0.7, 0.08],
          [0.9, 0.084],
        ].map(([y, radius]) =>
          Array.from({ length: 8 }, (unused, index) => {
            const angle = ((index + 0.5) / 8) * 2 * Math.PI;
            return addTube([Math.cos(angle) * radius, y, Math.sin(angle) * radius]);
          }),
        ),
        i => (i === 0 ? 'hide2' : 'hide'),
      );
      for (const y of [0.46, 0.86])
        loft(
          [
            [y - 0.022, 0.086],
            [y + 0.022, 0.088],
          ].map(([y, radius]) =>
            Array.from({ length: 8 }, (unused, index) => {
              const angle = ((index + 0.5) / 8) * 2 * Math.PI;
              return addTube([Math.cos(angle) * radius, y, Math.sin(angle) * radius]);
            }),
          ),
          'fur',
        );
      for (const [offX, offZ, down] of [
        [-0.036, 0.022, 0],
        [0.038, 0.018, -0.07],
        [0, -0.038, -0.03],
      ]) {
        const pointAt = at(offX, offZ);
        spear(([x, y, z]) => pointAt([x, y + down, z]), true);
      }
    }
    tube(
      [
        [0.17, 0.44, -0.09, 0.014],
        [0.176, 0.468, 0.02, 0.015],
        [0.11, 0.41, 0.125, 0.015],
        [-0.01, 0.29, 0.15, 0.015],
        [-0.115, 0.17, 0.108, 0.015],
        [-0.15, 0.11, 0.0, 0.014],
      ],
      'hide2',
      5,
      1.7,
    ); // the strap
    for (const side of [-1, 1])
      if (side > 0) {
        blob(
          [
            [0.05, 0.075, 0.395],
            [0.085, 0.095, 0.42],
            [0.082, 0.09, 0.455],
            [0.04, 0.05, 0.485],
          ],
          'fur',
          side * 0.215,
        );
      } // fur on the shoulder that carries the quiver
  }
  // ---------- head ----------
  part('head');
  tube(
    [
      [0, -0.1, -0.06, 0.078],
      [0, 0.02, -0.02, 0.074],
      [0, 0.1, 0, 0.07],
    ],
    'skin2',
    8,
  );
  loft(
    [
      [0.045, 0.05, -0.03, 0.135],
      [0.085, 0.085, 0.0, 0.105],
      [0.108, 0.112, 0.045, 0.08],
      [0.118, 0.128, 0.095, 0.06],
      [0.15, 0.146, 0.14, 0.045],
      [0.158, 0.156, 0.2, 0.03],
      [0.15, 0.156, 0.26, 0.012],
      [0.128, 0.14, 0.315, -0.005],
      [0.07, 0.085, 0.35, -0.012],
    ].map(([width, depth, y, z]) => ring(width, depth, y, 0, z, 12, 0.5, 0.3)),
    i => (i < 3 ? 'skin' : 'skin'),
  ); // long jaw, wide cheekbones, sloping brow
  for (const side of [-1, 1]) {
    loft(
      [0.15, 0.196].map(z => [
        [side * 0.012, 0.246, z],
        [side * 0.012, 0.272, z],
        [side * 0.135, 0.286, z - 0.055],
        [side * 0.135, 0.254, z - 0.055],
      ]),
      'skin2',
    ); // heavy brow bones
    // ears: long, thin, swept out and back, with a ring in the right one
    loft(
      [
        [0.14, 0.18, 0.02, 0.052, 0.022],
        [0.23, 0.215, -0.03, 0.056, 0.016],
        [0.34, 0.262, -0.1, 0.036, 0.01],
        [0.45, 0.318, -0.17, 0.003, 0.003],
      ].map(([x, y, z, height, depth]) => [
        [side * x, y - height, z],
        [side * x, y, z + depth],
        [side * x, y + height, z],
        [side * x, y, z - depth],
      ]),
      'skin',
    );
    loft(
      [
        [0.165, 0.186, 0.036, 0.026],
        [0.25, 0.218, -0.014, 0.03],
        [0.35, 0.262, -0.084, 0.012],
      ].map(([x, y, z, height]) => [
        [side * x, y - height, z],
        [side * x, y, z + 0.01],
        [side * x, y + height, z],
        [side * x, y, z - 0.006],
      ]),
      'pale',
    );
    // tusks out of the lower jaw, curving out and up
    tube(
      [
        [side * 0.062, 0.03, 0.17, 0.026],
        [side * 0.1, 0.012, 0.232, 0.027],
        [side * 0.142, 0.038, 0.286, 0.023],
        [side * 0.164, 0.1, 0.312, 0.015],
        [side * 0.16, 0.16, 0.312, 0.003],
      ],
      i => (i === 0 ? 'tusk2' : 'tusk'),
      6,
    );
    box(side * 0.08, 0.02, 0.2, 0.032, 0.026, 0.026, 'bead', 0.3);
    tube(
      [
        [side * 0.112, 0.158, 0.12, 0.009],
        [side * 0.128, 0.11, 0.098, 0.01],
        [side * 0.11, 0.062, 0.098, 0.004],
      ],
      'mark',
      5,
    );
  } // painted cheeks
  for (const [y, x] of [
    [0.15, 0.3],
    [0.128, 0.3],
  ])
    tube(
      [
        [x, y + 0.065, -0.08, 0.007],
        [x + 0.018, y + 0.04, -0.076, 0.007],
        [x + 0.004, y + 0.015, -0.072, 0.007],
      ],
      'bead',
      4,
    );
  tube(
    [
      [0, 0.262, 0.168, 0.024],
      [0, 0.205, 0.222, 0.036],
      [0, 0.15, 0.262, 0.044],
      [0, 0.108, 0.272, 0.036],
      [0, 0.08, 0.256, 0.012],
    ],
    'nose',
    7,
    1.05,
  ); // a long drooping nose
  for (const side of [-1, 1])
    tube(
      [
        [side * 0.034, 0.128, 0.236, 0.012],
        [side * 0.046, 0.116, 0.244, 0.017],
        [side * 0.038, 0.104, 0.236, 0.01],
      ],
      'nose',
      5,
    );
  part('head', 'eyes');
  for (const side of [-1, 1]) disc(side * 0.076, 0.212, 0.15, 0.046, 0.04, 0.03, 'white', 10);
  part('head', 'pupils');
  for (const side of [-1, 1]) disc(side * 0.07, 0.21, 0.179, 0.014, 0.019, 0.008, 'ink', 8);
  part('head', 'brows');
  for (const side of [-1, 1])
    loft(
      [0.158, 0.2].map(z => [
        [side * 0.01, 0.226, z + 0.004],
        [side * 0.01, 0.256, z + 0.004],
        [side * 0.134, 0.282, z - 0.048],
        [side * 0.134, 0.256, z - 0.048],
      ]),
      'hair2',
    );
  part('head', 'mouth');
  disc(0, 0.042, 0.15, 0.058, 0.022, 0.056, 'ink', 10);
  disc(0, 0.034, 0.2, 0.032, 0.01, 0.01, 'tongue', 8);
  part('head', 'grit');
  disc(0, 0.044, 0.15, 0.064, 0.024, 0.05, 'ink', 10);
  for (let i = 0; i < 5; i++) box((i - 2) * 0.022, 0.048, 0.198 - 0.004 * (i - 2) ** 2, 0.009, 0.013, 0.008, 'tusk', 0.2);
  // His crest: a fan of thick locks from brow to neck. A bone of its own, because it swings behind.
  if (own.crest) own.crest(TOOLS);
  else {
    part('crest');
    for (const [z, y, height, width, lean, colour] of [
      [0.085, -0.01, 0.2, 0.034, 0.1, 'hair3'],
      [0.04, 0.03, 0.3, 0.042, 0.04, 'hair'],
      [-0.015, 0.04, 0.36, 0.046, -0.05, 'hair3'],
      [-0.07, 0.02, 0.35, 0.046, -0.15, 'hair'],
      [-0.115, -0.025, 0.29, 0.042, -0.23, 'hair2'],
      [-0.14, -0.085, 0.21, 0.036, -0.26, 'hair'],
    ])
      loft(
        [
          [0, width, 0.04],
          [0.35, width * 1.05, 0.046],
          [0.75, width * 0.62, 0.03],
          [1, 0.004, 0.004],
        ].map(([up, across, depth]) => ring(across, depth, y - 0.04 + up * height, 0, z + lean * up * up, 6, 0.5, 0.3)),
        colour,
      );
    loft(
      [
        [-0.05, 0.03, 0.12],
        [-0.02, 0.04, 0.125],
      ].map(([y, width, depth]) => ring(width, depth, y, 0, -0.025, 8, 0.5, 0.3)),
      'hair2',
    );
  }
  // ---------- limbs ----------
  for (const [side, sign] of [
    ['r', 1],
    ['l', -1],
  ]) {
    part('arm_' + side);
    loft(
      [
        [-0.04, 0.05],
        [0.0, 0.076],
        [0.07, 0.08],
        [0.17, 0.06],
        [body.upper - 0.03, 0.048],
        [body.upper + 0.02, 0.042],
      ].map(([y, width]) => ring(width, width * 0.96, y, 0, 0, 8)),
      'skin',
    );
    loft(
      [
        [0.145, 0.066],
        [0.16, 0.072],
        [0.195, 0.069],
        [0.208, 0.062],
      ].map(([y, width]) => ring(width, width, y, 0, 0, 8)),
      sign > 0 ? 'band' : 'bead',
    );
    tube(
      [
        [sign * 0.07, 0.045, 0.034, 0.007],
        [sign * 0.05, 0.06, 0.072, 0.009],
        [sign * 0.016, 0.05, 0.084, 0.005],
      ],
      'mark',
      5,
    );
    part('fore_' + side);
    loft(
      [
        [-0.02, 0.042],
        [0.05, 0.06],
        [0.14, 0.064],
        [0.26, 0.05],
        [body.fore - 0.02, 0.042],
      ].map(([y, width]) => ring(width, width * 0.94, y, 0, 0, 8)),
      'skin',
    );
    for (let i = 0; i < 4; i++) {
      const y = 0.165 + i * 0.044;
      loft(
        [
          [y - 0.021, 0.063 - i * 0.003],
          [y, 0.069 - i * 0.003],
          [y + 0.021, 0.063 - i * 0.003],
        ].map(([y, width]) => ring(width, width * 0.96, y, 0, 0, 8, 0.5 + i * 0.3)),
        i % 2 ? 'wrap2' : 'wrap',
      );
    }
    // a big hand with three fingers and a thumb, closed round what it holds. The shaft runs through z.
    part('hand_' + side);
    box(0, 0.022, 0, 0.05, 0.052, 0.052, 'skin', 0.35);
    for (let i = 0; i < 3; i++) {
      const z = (i - 1) * 0.036;
      tube(
        [
          [-sign * 0.03, 0.066, z, 0.02],
          [-sign * 0.004, 0.088, z, 0.021],
          [sign * 0.03, 0.07, z, 0.019],
          [sign * 0.034, 0.04, z, 0.014],
        ],
        'skin',
        5,
      );
      box(sign * 0.04, 0.04, z, 0.007, 0.014, 0.012, 'nail', 0.2);
    }
    tube(
      [
        [sign * 0.03, 0.0, 0.03, 0.02],
        [sign * 0.056, 0.028, 0.044, 0.019],
        [sign * 0.04, 0.056, 0.05, 0.013],
      ],
      'pale',
      5,
    );
    part('thigh_' + side);
    loft(
      [
        [-0.05, 0.074],
        [0.02, 0.096],
        [0.12, 0.09],
        [0.25, 0.066],
        [body.thigh - 0.02, 0.054],
        [body.thigh + 0.02, 0.048],
      ].map(([y, width]) => ring(width, width, y, 0, 0, 8)),
      'skin',
    );
    loft(
      [
        [0.215, 0.074],
        [0.235, 0.079],
        [0.262, 0.076],
      ].map(([y, width]) => ring(width, width, y, 0, 0, 8)),
      'hide',
    );
    part('shin_' + side);
    loft(
      [
        [-0.02, 0.05],
        [0.05, 0.066],
        [0.13, 0.066],
        [0.26, 0.046],
        [body.shin, 0.042],
      ].map(([y, width]) => ring(width, width, y, 0, -0.008, 8)),
      'skin',
    );
    box(0, -0.005, 0.052, 0.036, 0.044, 0.02, 'tusk', 0.35);
    for (let i = 0; i < 4; i++) {
      const y = 0.165 + i * 0.046;
      loft(
        [
          [y - 0.022, 0.064 - i * 0.004],
          [y, 0.07 - i * 0.004],
          [y + 0.022, 0.064 - i * 0.004],
        ].map(([y, width]) => ring(width, width, y, 0, -0.006, 8, 0.5 + i * 0.3)),
        i % 2 ? 'wrap2' : 'wrap',
      );
    }
    // broad bare feet with two big toes in front and one behind
    part('foot_' + side);
    blob(
      [
        [0.05, 0.07, -body.ankle, 0.03],
        [0.062, 0.09, -0.045, 0.03],
        [0.054, 0.072, -0.005, 0.018],
        [0.044, 0.046, 0.04, 0],
      ],
      'skin',
    );
    for (const x of [-1, 1]) {
      loft(
        [
          [0.06, 0.04, 0.03],
          [0.13, 0.046, 0.032],
          [0.185, 0.036, 0.026],
          [0.205, 0.022, 0.018],
        ].map(([z, width, height]) => [
          [x * 0.036 - width, -body.ankle, z],
          [x * 0.036 - width * 0.8, -body.ankle + height * 1.6, z],
          [x * 0.036 + width * 0.8, -body.ankle + height * 1.6, z],
          [x * 0.036 + width, -body.ankle, z],
        ]),
        'skin',
      );
      loft(
        [
          [0.176, 0.024, 0.03],
          [0.232, 0.006, 0.008],
        ].map(([z, width, height]) => [
          [x * 0.036 - width, -body.ankle + 0.004, z],
          [x * 0.036 - width * 0.7, -body.ankle + height * 1.5, z],
          [x * 0.036 + width * 0.7, -body.ankle + height * 1.5, z],
          [x * 0.036 + width, -body.ankle + 0.004, z],
        ]),
        'nail',
      );
    }
    loft(
      [
        [-0.05, 0.03, 0.03],
        [-0.105, 0.022, 0.02],
      ].map(([z, width, height]) => [
        [-width, -body.ankle, z],
        [-width * 0.7, -body.ankle + height * 1.5, z],
        [width * 0.7, -body.ankle + height * 1.5, z],
        [width, -body.ankle, z],
      ]),
      'skin',
    );
  }
  part('spear', 'spear');
  spear(point => point);
  own.more?.(TOOLS);
  return parts;
}
export const MODEL_PARTS = modelOf(BODY_SIZES);
