// The Archer's body as flat triangles, one group per bone, laid out like wizard-model.js. His armor is made for the fighters' skeleton and
// turned here into the bones of archer-moves.js. The bow and the arrows are in archer-bow.js, because they bend and fly.
import { BODY } from './archer-moves.js';
import { pointing, frame, sub, dot } from '../../../definitions/large-body.js';
import { soldier, PAINT as ARMY, HEAD, on } from '../samurai/samurai-armor.js';
import { kit } from '../../../engines/small-enemies/small-body-kit.js';
const FORWARD = [0, 0, 1];
// The Samurai's armor in moss green with rust-coloured trousers, and arrows with white and red feathers.
export const PAINT = {
    ...ARMY,
    plate: '#4C7350',
    plate2: '#3B5C41',
    rib: '#6B9168',
    lace: '#EFE3C2',
    lace2: '#4C7350',
    cloth: '#8A5638',
    cloth2: '#6E422B',
    sash: '#D9A93B',
    guard: '#34322F',
    guard2: '#494640',
    hat: '#2E2A31',
    hat2: '#3B3640',
    quiver: '#5A3A2A',
    quiver2: '#432A20',
    shaft: '#D9B277',
    feather: '#FFFDF6',
    feather2: '#C8352E',
  },
  FURY = {};

// ---------- what only he wears, in centimetres on the fighters' skeleton: x to his left, y backwards, z up ----------
const { part, loft, ring, limb, blob } = kit;
// A wide flat hat of lacquered plates instead of the helmet. It leaves room for the string beside his cheek.
const HAT = () => {
  part('head');
  const sides = 16,
    z = HEAD.z,
    back = (height, radius) => Array.from({ length: 13 }, (unused, i) => on(192 + i * 13, height, radius)),
    hair = (height, radius) => [...back(height, radius), ...back(height, 0.2).reverse()];
  loft([hair(-26, 0.4), hair(-16, 1.6), hair(6, 2), hair(24, 2)], 'brow');
  const brimRows = [
      [33, 7.5],
      [33.6, 9.2],
      [24, 15.5],
      [13, 22.5],
      [4, 27.5],
    ],
    ringAt = ([width, height]) => ring(width, width, z + height, 0, 0, sides, 0);
  loft([ringAt([31, 7.2]), ringAt(brimRows[0]), ringAt(brimRows[1])], 'trim');
  for (let i = 2; i < brimRows.length; i++) {
    const colour = kit.parts.at(-1).c,
      from = colour.length;
    loft([ringAt(brimRows[i - 1]), ringAt(brimRows[i])], 'hat');
    for (let axis = from; axis < colour.length; axis++) if (((axis - from) >> 1) % 2) colour[axis] = 'hat2';
  }
  blob(
    [
      [4.4, 4.4, z + 26.4],
      [4, 4, z + 29],
      [1.6, 1.6, z + 31],
    ],
    ['trim', 'trim2'],
    0,
    8,
  );
  for (const side of [-1, 1]) {
    limb(
      [side * 21, -6, z + 8],
      [side * 16, -15, z - 14],
      [
        [0, 1.5],
        [1, 1.5],
      ],
      'cord',
      6,
    );
    limb(
      [side * 16, -15, z - 14],
      [side * 2, -19.6, z - 21],
      [
        [0, 1.5],
        [1, 1.5],
      ],
      'cord',
      6,
    );
  }
  limb(
    [-4, -20, z - 21],
    [4, -20, z - 21],
    [
      [0, 1.4],
      [0.3, 2.4],
      [0.7, 2.4],
      [1, 1.4],
    ],
    'cord',
    6,
  );
  const frontAt = height => -(33.4 - (height - 9.2) * 1.52);
  loft(
    [0, 1.2].map(offset =>
      Array.from({ length: 9 }, (unused, i) => {
        const angle = (i / 9) * 2 * Math.PI,
          height = 14.2 + Math.sin(angle) * 2.9;
        return [Math.cos(angle) * 3.6, frontAt(height) - offset, z + height + offset * 0.8];
      }),
    ),
    'mark',
  );
};
// The quiver behind his right hip. It never gets empty.
const QUIVER = () => {
  part('spine_01');
  const across = [-17, 20, 62],
    back = [-23, 24, 94],
    at = (time, x, y) => [
      across[0] + (back[0] - across[0]) * time + x,
      across[1] + (back[1] - across[1]) * time + y,
      across[2] + (back[2] - across[2]) * time,
    ];
  limb(
    across,
    back,
    [
      [0, 6.2],
      [0.06, 7.4],
      [0.9, 8.4],
      [1, 8.4],
    ],
    ['quiver2', 'quiver'],
    8,
    0.8,
  );
  limb(
    across,
    back,
    [
      [0.3, 8.2],
      [0.32, 9],
      [0.4, 9.1],
      [0.42, 8.3],
    ],
    'trim',
    8,
    0.8,
  );
  limb(
    across,
    back,
    [
      [0.9, 8.9],
      [0.92, 9.5],
      [1.0, 9.5],
      [1.02, 8.6],
    ],
    'trim',
    8,
    0.8,
  );
  [
    [-4, -2],
    [0, -3.4],
    [4, -1.4],
    [-2.4, 2.4],
    [2.6, 2.6],
  ].forEach(([x, y], i) => {
    const pointAt = share => at(share, x * (0.6 + 0.5 * share), y * (0.6 + 0.5 * share));
    limb(
      pointAt(0.8),
      pointAt(1.72),
      [
        [0, 1.1],
        [1, 1.1],
      ],
      'shaft',
      5,
    );
    for (const arrowNo of [0, 1, 2]) {
      const angle = arrowNo * 2.1 + i,
        width = [Math.cos(angle), Math.sin(angle)],
        ringAt = (share, radius, offset) => {
          const value = pointAt(share);
          return [value[0] + width[0] * radius - width[1] * offset, value[1] + width[1] * radius + width[0] * offset, value[2]];
        };
      loft(
        [-0.5, 0.5].map(offset => [ringAt(1.22, 0.8, offset), ringAt(1.36, 4, offset), ringAt(1.7, 4, offset), ringAt(1.66, 0.8, offset)]),
        arrowNo ? 'feather' : 'feather2',
      );
    }
  });
  limb(
    [-20, 21, 84],
    [-14, -19, 88],
    [
      [0, 1.6],
      [1, 1.6],
    ],
    'quiver2',
    6,
  );
};
export const WORN = soldier({
  crest: null,
  saya: false,
  helmet: false,
  more: () => {
    HAT();
    QUIVER();
  },
});

// The fighters' bones in their resting pose, as [right, up, forward] in metres, and which of the Archer's bones each part belongs to.
const joint = (side, x, y, z = 0) => [side === 'l' ? -x : x, y, z],
  REST = {
    pelvis: frame([0, BODY.hip, 0], 0, 0, 0),
    chest: frame([0, BODY.spine, 0], 0, 0, 0),
    head: frame([0, BODY.spine + BODY.neck, 0], 0, 0, 0),
  };
for (const side of ['r', 'l']) {
  const shoulder = joint(side, 0.2226, 1.198),
    elbowAt = joint(side, 0.451, 0.992),
    wrist = joint(side, 0.664, 0.801),
    hip = joint(side, 0.106, 0.7),
    knee = joint(side, 0.117, 0.403, 0.01),
    ankle = joint(side, 0.127, 0.117);
  Object.assign(REST, {
    ['arm_' + side]: pointing(shoulder, sub(elbowAt, shoulder), FORWARD),
    ['fore_' + side]: pointing(elbowAt, sub(wrist, elbowAt), FORWARD),
    ['hand_' + side]: pointing(wrist, sub(wrist, elbowAt), FORWARD),
    ['thigh_' + side]: pointing(hip, sub(knee, hip), FORWARD),
    ['shin_' + side]: pointing(knee, sub(ankle, knee), FORWARD),
    ['foot_' + side]: frame(ankle, 0, 0, 0),
  });
}
const NAMES = { upperarm: 'arm', lowerarm: 'fore', hand: 'hand', thigh: 'thigh', calf: 'shin', foot: 'foot', ball: 'foot' };
export const boneFor = bone => {
  const [, part, side] = /^(.*)_([lr])$/.exec(bone) || [];
  return part
    ? part === 'clavicle'
      ? 'chest'
      : `${NAMES[part]}_${side}`
    : bone === 'pelvis' || bone === 'spine_01'
      ? 'pelvis'
      : /^(spine|neck)/.test(bone)
        ? 'chest'
        : 'head';
};
// Centimetres with x to his left, y backwards and z up become metres along the bone. That mirrors them, so the corners go round the other
// way.
export const fitted = parts =>
  parts.map(part => {
    const bone = boneFor(part.bone),
      boneName = REST[bone],
      value = [];
    for (let i = 0; i < part.c.length; i++)
      for (const axis of [0, 2, 1]) {
        const at = i * 9 + axis * 3,
          offset = sub([-part.v[at] / 100, part.v[at + 2] / 100, -part.v[at + 1] / 100], boneName.at);
        value.push(dot(offset, boneName.x), dot(offset, boneName.y), dot(offset, boneName.z));
      }
    return { bone, group: part.group, v: value, c: part.c };
  });
export const PARTS = fitted(WORN);
const up = z => z / 100 - BODY.spine - BODY.neck;
export const FACE = { eyes: up(HEAD.eyes), pupils: up(HEAD.pupils), mouth: up(HEAD.mouth) };
