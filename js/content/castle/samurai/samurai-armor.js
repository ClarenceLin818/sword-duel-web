// Samurai armour as flat triangles, at a fighter's size and on the fighters' own skeleton (pose.js): laced rows of lacquered plates,
// shoulder boards, a skirt of plates, a ribbed
// helmet and a neck guard. The Samurai wears all of it; the other foot soldiers of the Shogun can wear it in other colours, with another
// crest, or only parts of it.
// Our own design, in the style of the Shogun's (shogun-model.js). Real centimetres in the resting pose: x to his left, y backwards, z up,
// as in small-body-kit.js. No drawing here.
import { modelKit } from '../../../engines/small-enemies/small-body-kit.js';
import { HEAD, roundHead } from '../../../engines/small-enemies/round-head.js';
const { part, parts, loft, ring, blob, box, limb, disc, drawn } = modelKit;
export { HEAD };
// Every colour the armour uses. For another soldier: { ...PAINT, plate:'…', lace:'…' }.
export const PAINT_COLORS = {
  skin: '#DDAA80',
  cheek: '#D3906C',
  white: '#FFFDF6',
  ink: '#1F1A22',
  tongue: '#C8503F',
  brow: '#241D22',
  plate: '#3B4568',
  plate2: '#2E3653',
  rib: '#4D5982',
  lace: '#EADFC4',
  lace2: '#3B4568',
  trim: '#D9A93B',
  trim2: '#A97E28',
  cord: '#B5231F',
  cord2: '#8C171A',
  mark: '#B5231F',
  cloth: '#5A5F72',
  cloth2: '#474B5D',
  sash: '#EADFC4',
  guard: '#262B40',
  guard2: '#353C57',
  tabi: '#2A2730',
  straw: '#CBB07A',
  saya: '#201C26',
};

const shoulderAt = scale => [22.3 * scale, 0, 119.8],
  elbowAt = scale => [45.1 * scale, 0, 99.2],
  wristAt = scale => [66.4 * scale, 0, 80.1],
  handAt = scale => [76.6 * scale, 0, 70.9],
  HIP = scale => [10.6 * scale, 0, 70],
  KNEE = scale => [11.7 * scale, -1, 40.3],
  FOOT = scale => [12.7 * scale, 0, 11.7];
const both = make => {
  for (const [side, sign] of [
    ['l', 1],
    ['r', -1],
  ])
    make(side, sign);
};
// Cords seen between the plates: every other side of a strip gets the lace's colour. n: how many sides the strip has.
const laced = (make, count) => {
  const colour = parts.at(-1).c,
    from = colour.length;
  make();
  for (let i = from; i < colour.length; i++) if ((((i - from) >> 1) % count) % 2) colour[i] = 'lace2';
};
// Rows of plates round the body, each hanging over the one below. rows from the top: how high, half as wide, half as deep, where the next
// begins.
const hoops = (rows, count = 20, ahead = 0) =>
  rows.forEach(([z, width, depth, low], i) => {
    blob(
      [
        [width + 0.6, depth + 0.6, low - 1.2, ahead],
        [width + 1.1, depth + 1.1, low + 0.6, ahead],
        [width, depth, z, ahead],
      ],
      i % 2 ? 'plate2' : 'plate',
      0,
      count,
    );
    laced(
      () =>
        blob(
          [
            [width + 1.5, depth + 1.5, low + 1.6, ahead],
            [width + 1.0, depth + 1.0, low + 4.4, ahead],
          ],
          'lace',
          0,
          count,
        ),
      count,
    );
  });
// A hanging board of plates. at(across, along, out) turns its own measures into places: across from -1 to 1. rows: how many, w: half as
// wide, h: how high each is.
const board = (at, rows, height, width, grow = 0.6, flare = 1.1) => {
  const places = [-1, -0.6, -0.2, 0.2, 0.6, 1],
    bulge = colour => 2.4 * (1 - colour * colour),
    row = (fromAngle, toAngle, offset, wide, deep, col) =>
      loft(
        [fromAngle, toAngle].map(([across, x]) => [
          ...places.map(place => at(place * wide, across, offset + x + bulge(place) + deep)),
          ...[...places].reverse().map(colour => at(colour * wide, across, offset + x + bulge(colour) - 1.2)),
        ]),
        col,
      );
  for (let i = 0; i < rows; i++) {
    const offset = i * flare,
      wide = width + i * grow;
    row([i * height, 0], [(i + 1) * height + 1, flare + 0.4], offset, wide, 1.1, i % 2 ? 'plate2' : 'plate');
    laced(
      () => row([(i + 0.42) * height, 0.42 * flare + 0.3], [(i + 0.82) * height, 0.82 * flare + 0.3], offset, wide * 0.985, 1.7, 'lace'),
      2 * places.length,
    );
  }
};
// The army's sign, the Shogun's drop of blood, on something that faces forwards.
const drop = (x, ahead, z, radius, col = 'mark') =>
  loft(
    [
      [1, 0],
      [0.86, 1.2],
    ].map(([scale, offset]) =>
      [
        [0, 2.1 * radius],
        ...Array.from({ length: 9 }, (unused, i) => {
          const angle = ((25 - i * 28.75) * Math.PI) / 180;
          return [radius * Math.cos(angle), radius * Math.sin(angle)];
        }),
      ].map(([across, back]) => [x + across * scale, -(ahead + offset), z + back * scale]),
    ),
    col,
  );

// ---------- the sword at his side ----------
// Where the katana is while it is in its scabbard: the hand's place on the hilt, which way the blade points from there, and which way its
// edge looks (upwards). The moves use it too.
const unit = list => {
    const length = Math.hypot(...list);
    return list.map(x => x / length);
  },
  along = unit([0.5, 0.8, -0.27]),
  up = (() => {
    const depth = along[2];
    return unit([0, 0, 1].map((value, i) => value - along[i] * depth));
  })();
// hilt: how far the hand is from the mouth when the sword is all the way in
export const SCABBARD = { mouth: [15.5, -20.5, 85.5], along, up, hilt: 9.6 };
// the blade's curve: how far it bends back from its edge, y centimetres from the hand
export const bladeCurve = y => -6.2 * Math.max(0, (y - 6) / 76) ** 1.7;
const scabbard = () => {
  const offset = SCABBARD.mouth.map((value, i) => value - along[i] * SCABBARD.hilt),
    side = [along[1] * up[2] - along[2] * up[1], along[2] * up[0] - along[0] * up[2], along[0] * up[1] - along[1] * up[0]];
  const cut = (y, width, depth) =>
    Array.from({ length: 8 }, (unused, i) => {
      const angle = ((i + 0.5) / 8) * 2 * Math.PI,
        x = bladeCurve(y) + 0.2 + Math.cos(angle) * width,
        z = Math.sin(angle) * depth;
      return offset.map((value, axis) => value + along[axis] * y + up[axis] * x + side[axis] * z);
    });
  const heights = [10, 22, 34, 46, 58, 70, 80];
  for (let i = 1; i < heights.length; i++) loft([cut(heights[i - 1], 4.1, 2.7), cut(heights[i], 4.1, 2.7)], 'saya');
  loft([cut(9.4, 4.7, 3.3), cut(12.5, 4.7, 3.3)], 'trim');
  loft([cut(77, 4.6, 3.2), cut(85, 4.3, 2.9), cut(86.5, 3, 2)], 'trim');
  for (const y of [18, 21.6]) loft([cut(y, 4.4, 3), cut(y + 1.3, 5.4, 4), cut(y + 2.8, 4.4, 3)], 'cord');
};

// ---------- the pieces ----------
export const drawLegs = () => {
  both((side, sign) => {
    part('thigh_' + side);
    limb(
      HIP(sign),
      KNEE(sign),
      [
        [-0.14, 11],
        [0.05, 13.4],
        [0.55, 14.2],
        [0.92, 12.6],
        [1.04, 9.6],
      ],
      ['cloth', 'cloth', 'cloth', 'cloth2'],
      10,
    ); // wide trousers, gathered under the knee
    {
      const ahead = [-0.02, -1, -0.08];
      board((colour, across, offset) => [HIP(sign)[0] + sign * 2 + colour, -(11.5 + offset), 60 - across], 2, 9.5, 9.4, 0.5, 1.0);
    } // the plates over his thighs go along with them
    part('calf_' + side);
    limb(
      KNEE(sign),
      FOOT(sign),
      [
        [-0.26, 9.6],
        [-0.05, 12.4],
        [0.16, 11.8],
        [0.26, 9],
      ],
      ['cloth', 'cloth', 'cloth2'],
      10,
    );
    limb(
      KNEE(sign),
      FOOT(sign),
      [
        [0.2, 9],
        [0.36, 10],
        [0.74, 8.8],
        [1.02, 8],
      ],
      'guard',
      10,
    );
    for (const angle of [-0.62, 0, 0.62]) {
      const pointAt = (share, radius) => {
        const knee = KNEE(sign),
          foot = FOOT(sign),
          x = knee.map((value, i) => value + (foot[i] - value) * share);
        return [x[0] + Math.sin(angle) * radius, x[1] - Math.cos(angle) * radius, x[2]];
      };
      limb(
        pointAt(0.24, 9.2),
        pointAt(0.9, 8.4),
        [
          [0, 1.6],
          [0.1, 2.3],
          [0.9, 2.1],
          [1, 1.4],
        ],
        'guard2',
        6,
      );
    } // splints on his shins
    for (const share of [0.42, 0.78])
      limb(
        KNEE(sign),
        FOOT(sign),
        [
          [share, 10.3],
          [share + 0.02, 11.4],
          [share + 0.07, 11.4],
          [share + 0.09, 10.2],
        ],
        'cord',
        10,
      );
    part('foot_' + side);
    blob(
      [
        [8.2, 8.4, 3, 1],
        [8.8, 9, 8, 0],
        [8.4, 8.4, 14.5, -1],
      ],
      'tabi',
      12.7 * sign,
      8,
    );
    part('ball_' + side);
    blob(
      [
        [10, 14.8, 0, 5],
        [10.6, 15.4, 1.3, 5],
        [10.6, 15.4, 3.2, 5],
      ],
      'straw',
      12.7 * sign,
      8,
    );
    blob(
      [
        [9.2, 13.4, 3, 5],
        [8.8, 12.6, 7, 5],
        [6.4, 8.6, 10.6, 3],
      ],
      'tabi',
      12.7 * sign,
      8,
    );
    for (const side of [-1, 1])
      limb(
        [12.7 * sign + side * 9.4, -2, 4],
        [12.7 * sign, -13, 9.4],
        [
          [0, 1.3],
          [1, 1.3],
        ],
        'straw',
        6,
      );
  });
};
export const drawSkirt = () => {
  part('pelvis');
  blob(
    [
      [15, 12, 64],
      [20.6, 16.6, 69],
      [21.6, 17.6, 80],
      [20.4, 16.4, 86],
    ],
    'cloth2',
  );
  // Five boards hang from his waist, so that his legs have room. The one on the left is behind the scabbard.
  for (const [yaw, radius, width, count] of [
    [0, 16.4, 7.6, 2],
    [62, 20.6, 8.6, 2],
    [-62, 20.6, 8.6, 2],
    [128, 18.8, 10, 3],
    [-128, 18.8, 10, 3],
  ]) {
    const angle = (yaw * Math.PI) / 180,
      sin = Math.sin(angle),
      cos = Math.cos(angle);
    board(
      (x, down, offset) => {
        const rings = radius + offset;
        return [sin * rings + cos * x, -(cos * rings - sin * x), 82.5 - down];
      },
      count,
      7.2,
      width,
      0.7,
      2.0,
    );
  }
};
export const drawSash = () => {
  part('spine_01');
  blob(
    [
      [21.6, 17.8, 79],
      [23.2, 19.4, 80.6],
      [23.2, 19.4, 87],
      [21.6, 17.8, 88.6],
    ],
    'sash',
    0,
    12,
  );
  limb(
    [-3, -20.5, 84],
    [-3, -23, 84],
    [
      [0, 3.4],
      [0.5, 3.8],
      [1, 2.6],
    ],
    'sash',
    8,
  );
  for (const [x, z, word] of [
    [-6.6, 71, 'sash'],
    [-0.6, 68, 'sash'],
  ])
    limb(
      [-3.4, -21.6, 83],
      [x, -23.4, z],
      [
        [0, 1.8],
        [0.5, 2.9],
        [1, 2.6],
      ],
      word,
      6,
      0.45,
    );
};
export const drawCuirass = ({ mark = true } = {}) => {
  part('spine_03');
  hoops([
    [122, 17, 14.4, 113.6],
    [115.4, 22.8, 18.6, 106],
    [108, 24.6, 20.4, 98],
    [100, 24.4, 20.2, 89.6],
  ]);
  if (mark) drop(0, 21.6, 106.4, 3.7);
  part('spine_05');
  blob(
    [
      [18.6, 15.4, 115],
      [21, 17.6, 118.4],
      [18, 15, 122.4],
      [12.8, 11.4, 127],
    ],
    ['plate2', 'trim', 'cloth2'],
    0,
    12,
  );
  both((side, sign) => {
    limb(
      [sign * 13, -15.5, 113],
      [sign * 14.4, -2, 125.4],
      [
        [0, 3],
        [0.2, 3.6],
        [1, 3.6],
      ],
      'plate2',
      6,
    );
    limb(
      [sign * 13, -15.8, 113.5],
      [sign * 13, -19.6, 113],
      [
        [0, 2],
        [0.6, 2.2],
        [1, 1.4],
      ],
      'cord',
      6,
    );
  }); // the straps and their toggles
  part('neck_01');
  blob(
    [
      [8.4, 8, 118],
      [8.4, 8, 134],
    ],
    'skin',
    0,
    8,
  );
};
export const drawSleeves = ({ boards = true } = {}) =>
  both((side, sign) => {
    const shoulder = shoulderAt(sign),
      elbow = elbowAt(sign),
      direction = unit(elbow.map((value, i) => value - shoulder[i])),
      point = [-direction[2] * sign, 0, direction[0] * sign];
    part('clavicle_' + side);
    limb(
      [10 * sign, 0, 118],
      shoulder,
      [
        [0, 8],
        [1.05, 9.2],
      ],
      'cloth2',
    );
    part('upperarm_' + side);
    limb(
      shoulder,
      elbow,
      [
        [-0.16, 7],
        [-0.02, 9.8],
        [0.34, 10.6],
        [0.86, 10],
        [1.04, 7],
      ],
      'cloth',
      10,
    );
    if (boards) {
      board(
        (colour, distance, offset) =>
          shoulder.map((value, i) => value + direction[i] * (distance - 5) + point[i] * (9.8 + offset) + [0, -colour, 0][i]),
        4,
        7.2,
        12,
        0.5,
        0.8,
      );
      limb(
        shoulder.map((value, i) => value + direction[i] * -5.4 + point[i] * 10.6 + [0, -11.5, 0][i]),
        shoulder.map((value, i) => value + direction[i] * -5.4 + point[i] * 10.6 + [0, 11.5, 0][i]),
        [
          [0, 1.6],
          [0.05, 2.2],
          [0.95, 2.2],
          [1, 1.6],
        ],
        'trim',
        6,
      );
    }
    part('lowerarm_' + side);
    limb(
      elbow,
      wristAt(sign),
      [
        [-0.18, 7.4],
        [-0.02, 9.6],
        [0.3, 9.2],
        [0.62, 7.6],
        [1.02, 6.6],
      ],
      'cloth',
      10,
    );
    limb(
      elbow,
      wristAt(sign),
      [
        [0.3, 9.4],
        [0.38, 10.2],
        [0.88, 8.4],
        [0.98, 7.2],
      ],
      ['cord', 'guard', 'guard'],
      10,
    );
    for (const offset of [-3.4, 0, 3.4]) {
      const pointAt = share => elbow.map((value, i) => value + (wristAt(sign)[i] - value) * share + point[i] * 8.4 + [0, -offset, 0][i]);
      limb(
        pointAt(0.42),
        pointAt(0.92),
        [
          [0, 1.2],
          [0.1, 1.7],
          [0.9, 1.4],
          [1, 1],
        ],
        'guard2',
        6,
      );
    }
    part('hand_' + side);
    limb(
      wristAt(sign),
      handAt(sign),
      [
        [-0.05, 6.4],
        [0.18, 8.4],
        [0.85, 8.8],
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
      wristAt(sign).map((value, i) => value + point[i] * 4),
      handAt(sign).map((value, i) => value + point[i] * 4.6),
      [
        [0.1, 5],
        [0.3, 6.4],
        [0.7, 6],
        [0.9, 3.6],
      ],
      'guard2',
      8,
      1.1,
    );
  });

// A place on his head: a degrees round it from his left (90 is straight ahead), h degrees up from its middle, r centimetres off the skin.
export const pointOnHead = (across, height, radius) => {
  const up = (across * Math.PI) / 180,
    value = (height * Math.PI) / 180,
    scale = HEAD.r + radius;
  return [scale * Math.cos(value) * Math.cos(up), -scale * Math.cos(value) * Math.sin(up), HEAD.z + 1 + scale * Math.sin(value)];
};
// Crests for the front of the helmet. o: degrees up at which they stand.
export const HELMET_CRESTS = {
  blades: () => {
    for (const side of [-1, 1]) {
      const antler = [
          [2.2, 176, 1.6],
          [7.4, 182, 2.7],
          [11.4, 190, 2.5],
          [13.2, 199, 0.4],
        ],
        aheadAt = i => 23.6 + i * 0.6;
      for (let i = 1; i < antler.length; i++)
        loft(
          [antler[i - 1], antler[i]].map(([x, z, width], index) => {
            const front = aheadAt(i - 1 + index);
            return [
              [side * (x - width), -front, z + width * 0.4],
              [side * (x + width), -front, z - width * 0.4],
              [side * (x + width), -front - 1.8, z - width * 0.4],
              [side * (x - width), -front - 1.8, z + width * 0.4],
            ];
          }),
          'trim',
        );
    }
    disc(0, 23.4, 174.6, 4.4, 4.4, 2.6, 'trim2', 10);
    drop(0, 25.8, 173.6, 1.7);
  }, // two short blades
  drop: () => {
    drop(0, 23.6, 176, 4.4, 'trim');
  },
};
export const drawHelmet = ({ crest = HELMET_CRESTS.blades, turned = true } = {}) => {
  part('head');
  const sides = 24,
    off = across => Math.abs(((across - 90 + 540) % 360) - 180),
    low = across => (off(across) < 62 ? 30 : off(across) < 84 ? 30 - (24 * (off(across) - 62)) / 22 : 6);
  loft(
    [
      [0, 0.3],
      [0, 3.2],
      [0.3, 4],
      [0.62, 4.2],
      [0.86, 3.9],
      [1, 3.4],
    ].map(([up, radius]) =>
      Array.from({ length: sides }, (unused, i) => {
        const across = ((i + 0.5) / sides) * 360,
          length = low(across);
        return pointOnHead(across, length + (87 - length) * up, radius);
      }),
    ),
    ['plate2', 'plate2', 'plate', 'plate', 'plate'],
  );
  for (let i = 0; i < 12; i++) {
    const across = 15 + i * 30,
      length = low(across) + 5,
      heightAt = up => length + (82 - length) * up;
    for (const [x, y] of [
      [0, 0.34],
      [0.34, 0.68],
      [0.68, 1],
    ])
      limb(
        pointOnHead(across, heightAt(x), 4),
        pointOnHead(across, heightAt(y), x === 0.68 ? 3.6 : 4),
        [
          [-0.03, 1.25],
          [1.03, 1.05],
        ],
        'rib',
        6,
      );
  } // its ribs
  blob(
    [
      [5.6, 5.6, HEAD.z + 26.2, 0],
      [5.2, 5.2, HEAD.z + 28.6, 0],
      [3, 3, HEAD.z + 30.4, 0],
    ],
    ['trim', 'trim2'],
    0,
    10,
  );
  {
    const at = (offset, radius, heightAt) => pointOnHead(90 - offset, heightAt, radius),
      angles = [-66, -50, -34, -17, 0, 17, 34, 50, 66],
      slab = offset => {
        const scale = 1 - Math.abs(offset) / 80;
        return [at(offset, 2, 31), at(offset, 6 + 6.5 * scale, 28.5), at(offset, 6 + 6.5 * scale, 31.5), at(offset, 3, 37)];
      };
    for (let i = 1; i < angles.length; i++) loft([slab(angles[i - 1]), slab(angles[i])], 'guard');
    for (let i = 1; i < angles.length; i++)
      loft(
        [angles[i - 1], angles[i]].map(offset => {
          const scale = 1 - Math.abs(offset) / 80;
          return [
            at(offset, 5.6 + 6.5 * scale, 28),
            at(offset, 7.4 + 6.5 * scale, 28.2),
            at(offset, 7.4 + 6.5 * scale, 31.6),
            at(offset, 5.6 + 6.5 * scale, 32),
          ];
        }),
        'trim',
      );
  } // the brim with a gilded edge
  // the neck guard: three rows of plates that hang from behind one temple round to the other
  {
    const steps = 14,
      from = 66,
      arc = (radius, z) =>
        Array.from({ length: steps + 1 }, (unused, i) => {
          const offset = ((from + (i * (360 - 2 * from)) / steps) * Math.PI) / 180;
          return [radius * Math.sin(offset), -radius * Math.cos(offset) * 0.98 + 0.5, z];
        });
    const band = (innerRadius, fromZ, outerRadius, toZ, thickness, col) => {
      const cornerA = arc(innerRadius, fromZ),
        angles = arc(outerRadius, toZ),
        cornerC = arc(outerRadius - thickness, toZ),
        cornerD = arc(innerRadius - thickness, fromZ);
      for (let row = 0; row < steps; row++)
        loft(
          [
            [cornerA[row], cornerA[row + 1], cornerD[row + 1], cornerD[row]],
            [angles[row], angles[row + 1], cornerC[row + 1], cornerC[row]],
          ],
          typeof col === 'function' ? col(row) : col,
        );
    };
    for (let i = 0; i < 3; i++) {
      const z = HEAD.z + 4.5 - i * 7,
        radius = 26.6 + i * 3;
      band(radius + 4.6, z - 8, radius, z, 1.8, i % 2 ? 'plate2' : 'plate');
      band(radius + 4.1, z - 6, radius + 2.1, z - 2.6, 1.6, axis => (axis % 2 ? 'lace2' : 'lace'));
    }
  }
  if (turned)
    for (const side of [-1, 1]) {
      loft(
        [
          [0, [24.5, -9, HEAD.z + 13]],
          [1, [35, -14, HEAD.z + 13.5]],
        ].map(([up, [x, y, z]]) => [
          [side * x, y, z],
          [side * (x - 0.6), y - 3, z],
          [side * (x - 1.4), y - 2.6 - up, z - 14],
          [side * (x - 0.8), y + 0.6 - up, z - 14],
        ]),
        'plate2',
      );
      drop(side * 29.6, 14.3, HEAD.z + 4.4, 2.1, 'trim');
    } // the turned-out ends
  for (const side of [-1, 1])
    for (const [point, turn] of [
      [
        [21.6, -7, 150],
        [17.6, -14.4, 139],
      ],
      [
        [17.6, -14.4, 139],
        [5, -19.6, 131.6],
      ],
    ])
      limb(
        [side * point[0], point[1], point[2]],
        [side * turn[0], turn[1], turn[2]],
        [
          [-0.03, 1.5],
          [1.03, 1.5],
        ],
        'cord',
        6,
      );
  limb(
    [-5, -20.4, 131.4],
    [5, -20.4, 131.4],
    [
      [0, 1.6],
      [0.3, 2.6],
      [0.7, 2.6],
      [1, 1.6],
    ],
    'cord',
    6,
  );
  for (const side of [-1, 1])
    limb(
      [side * 1.4, -21, 131],
      [side * 4, -21.6, 123.6],
      [
        [0, 1.1],
        [0.7, 1.5],
        [1, 1.8],
      ],
      'cord',
      6,
    ); // the cord under his chin
  crest?.();
};
// His head is the Scout's ball up to where the cap begins, with the Scout's eyes and mouth; brows and beard come on top.
export const FACE_PARTS = roundHead();
const STERN = () => {
  part('head');
  for (const side of [-1, 1]) {
    loft(
      [
        [1.6, HEAD.mouth + 5, 1.5],
        [6.4, HEAD.mouth + 4, 1.6],
        [10, HEAD.mouth + 0.6, 0.7],
      ].map(([x, z, width]) => {
        const ahead = Math.sqrt(HEAD.r ** 2 - x * x - (z - HEAD.z) ** 2);
        return [
          [side * x, -ahead + 1, z - width],
          [side * x, -ahead - 2.2, z - width],
          [side * x, -ahead - 2.2, z + width],
          [side * x, -ahead + 1, z + width],
        ];
      }),
      'brow',
    );
  }
  limb(
    [0, -20.4, 136.4],
    [0, -20.6, 130],
    [
      [0, 2.6],
      [0.5, 3.2],
      [1, 0.8],
    ],
    'brow',
    6,
    0.6,
  );
  part('head', 'brows');
  for (const side of [-1, 1])
    loft(
      [
        [2.4, HEAD.eyes + 5.2, 2.0],
        [8, HEAD.eyes + 8.0, 2.3],
        [15, HEAD.eyes + 9.4, 1.2],
      ].map(([x, z, width]) => [
        [side * x, -17, z - width],
        [side * x, -25 + x * 0.16, z - width],
        [side * x, -25 + x * 0.16, z + width],
        [side * x, -17, z + width],
      ]),
      'brow',
    );
};
// Where two pieces of a strip meet, both have a lid in the same place. Without those the dark outline runs on from one to the next.
export const removeHiddenSides = part => {
  const seen = new Map(),
    count = part.c.length,
    key = i =>
      [0, 3, 6]
        .map(corner =>
          part.v
            .slice(i * 9 + corner, i * 9 + corner + 3)
            .map(value => Math.round(value * 20))
            .join(),
        )
        .sort()
        .join('|'),
    gone = new Set();
  for (let i = 0; i < count; i++) {
    const index = key(i),
      offset = seen.get(index);
    if (offset !== undefined) {
      gone.add(offset);
      gone.add(i);
      seen.delete(index);
    } else seen.set(index, i);
  }
  return { ...part, v: part.v.filter((unused, i) => !gone.has(Math.floor(i / 9))), c: part.c.filter((unused, i) => !gone.has(i)) };
};
// A whole soldier. crest: one of HELMET_CRESTS, a function that draws another, or null. saya: with a scabbard at his left hip. boards: with
// shoulder boards. face: draws his brows and beard. more: draws whatever else he wears.
export const soldierParts = ({ crest, saya = true, boards = true, helmet = true, face = STERN, more } = {}) => [
  ...FACE_PARTS,
  ...drawn(() => {
    drawLegs();
    drawSkirt();
    if (saya) scabbard();
    drawSash();
    drawCuirass();
    drawSleeves({ boards });
    if (helmet) drawHelmet({ crest });
    face?.();
    more?.();
  }).map(removeHiddenSides),
];
// How open the eyes, how wide, how open the mouth, and gritted teeth instead, for each face (view.js, express).
export const FACE_EXPRESSIONS = {
  focus: [0.66, 1, 0.3, 0],
  shout: [0.95, 1, 1.7, 0],
  strain: [0.5, 1, 0, 1],
  smirk: [0.5, 1, 0.35, 0],
  happy: [0.6, 1, 0.5, 0],
};

// ---------- the katana ----------
// y runs from the right hand to the tip, x towards the edge, in centimetres. hit: from, to and how far to the side the part that strikes
// is.
export const SWORD_PAINT = { ...PAINT_COLORS, steel: '#B4BECC', edge: '#F1F5FA', wrap: '#2A3150', wrap2: '#EADFC4' };
const [katana] = drawn(() => {
  part('samurai');
  const around = (y, width, depth, count = 8) =>
    Array.from({ length: count }, (unused, i) => {
      const angle = ((i + 0.5) / count) * 2 * Math.PI;
      return [Math.cos(angle) * width, y, Math.sin(angle) * depth];
    });
  loft([around(-25, 2.4, 1.9), around(-24, 3.2, 2.5), around(-21, 3.1, 2.4)], 'trim');
  for (let i = 0; i < 7; i++)
    loft([around(-21.4 + i * 4, 2.7, 2.1), around(-19.4 + i * 4, 3.1, 2.4), around(-17.4 + i * 4, 2.7, 2.1)], i % 2 ? 'wrap2' : 'wrap');
  loft([around(6, 6, 5.2, 10), around(6.4, 6.8, 6, 10), around(8, 6.8, 6, 10), around(8.4, 6, 5.2, 10)], 'trim');
  loft([around(8, 3.3, 1.7), around(11, 3.1, 1.6)], 'trim2');
  const heights = [10, 22, 34, 46, 58, 68, 74, 79, 81.5],
    toWorld = y => (y < 74 ? 1 : Math.max(0.04, 1 - ((y - 74) / 7.6) ** 1.5)),
    scaleAt = y => 1.05 * (1 - (0.25 * y) / 80) * (y > 78 ? 0.35 : 1),
    at = y => {
      const side = bladeCurve(y),
        edge = side + 3 * (y < 74 ? 1 : toWorld(y) * 1.6 - 0.6),
        back = side - 2.4,
        middle = Math.max(back + 0.05, Math.min(edge - 0.02, side + 0.7));
      return { e: Math.max(edge, back + 0.1), b: back, m: middle, t: scaleAt(y) };
    };
  for (let i = 1; i < heights.length; i++) {
    const cut = (y, half) => {
      const { e: edge, b: back, m: middle, t: share } = at(y);
      return half
        ? [
            [edge, y, 0],
            [middle, y, share],
            [middle, y, -share],
          ]
        : [
            [middle, y, share],
            [back, y, share * 0.8],
            [back, y, -share * 0.8],
            [middle, y, -share],
          ];
    };
    loft([cut(heights[i - 1], 1), cut(heights[i], 1)], 'edge');
    loft([cut(heights[i - 1], 0), cut(heights[i], 0)], 'steel');
  }
});
export const KATANA_MODEL = { name: 'Katana', base: 12, hit: [12, 81, 0], tip: 81, butt: -25, part: removeHiddenSides(katana) };
