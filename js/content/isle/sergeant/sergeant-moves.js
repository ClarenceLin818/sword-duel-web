// The Scout Sergeant's clips, with a stick in each hand: four swings, right, left, right, left, and then both sticks at once, a block with
// the
// sticks crossed, parries, and the fighters' reactions with his stance put in. The clips get twigs_ in front.
// Two more channels than the other weapons have: ld, where the left stick points, and le, its leading edge. The left hand is at l, and lw
// is always 0.
// A swing of the left stick is one of the right stick seen in a mirror. left and both tell which stick strikes.
import { REACTION_CLIPS, ROUND_END_CLIPS, MOVE_SETS, walkPose, runPose } from '../../../definitions/moves.js';
import { ENEMY_NUMBERS } from '../../../definitions/numbers.js';
import { startFrom, swingClip } from '../../../engines/small-enemies/key-poses.js';
import { attacksAtClassTimes, registerClips } from '../../../engines/small-enemies/small-enemy-moves.js';

// The same pose in a mirror: the hands, the feet and the turn of the body change sides.
const flip = point => [-point[0], point[1], point[2]],
  SWAP = { g: 'l', l: 'g', d: 'ld', ld: 'd', e: 'le', le: 'e', fr: 'fl', fl: 'fr' };
export const mirrorPose = pose => {
  const mirroredPose = {};
  for (const key in pose)
    mirroredPose[SWAP[key] || key] =
      SWAP[key] || key === 'p' ? flip(pose[key]) : key === 'c' ? [pose.c[0], -pose.c[1], -pose.c[2]] : pose[key];
  return mirroredPose;
};
const mirrored = clip => ({ ...clip, keys: clip.keys.map(mirrorPose) });
const rightArm = (grip, direction, elbow) => ({ g: grip, d: direction, e: elbow }),
  // a left hand is written down as if it were a right one
  leftArm = (grip, direction, elbow) => ({ l: flip(grip), ld: flip(direction), le: flip(elbow) });

const two = { lw: 0, hs: 0.17 },
  RIGHT_FOOT = [0.13, 0, 0.2],
  LEFT_FOOT = [-0.15, 0, -0.2],
  feet = root => ({ fr: [RIGHT_FOOT[0], 0, RIGHT_FOOT[2] + root], fl: [LEFT_FOOT[0], 0, LEFT_FOOT[2] + root] });
// Ready like a drummer: arms hanging long at his sides and both sticks up in front, the left one a little further forward.
export const guardPose = {
  p: [0, -0.07, 0],
  c: [5, -6, 0],
  ...rightArm([0.28, 0.62, 0.24], [-0.08, 0.55, 0.83], [0, -0.83, 0.55]),
  ...leftArm([0.26, 0.64, 0.3], [-0.12, 0.55, 0.82], [0, -0.83, 0.55]),
  ...two,
};
// The block: the sticks crossed in front of his face and chest, one just behind the other.
export const blockPose = {
  p: [0, -0.11, -0.03],
  c: [3, 0, 0],
  ...rightArm([0.17, 0.9, 0.46], [-0.46, 0.88, 0.1], [0.1, 0, 1]),
  ...leftArm([0.17, 0.9, 0.39], [-0.46, 0.88, 0.12], [0.1, 0, 1]),
  ...two,
};
const ready = (time, root) => ({ t: time, root, ...guardPose, ...feet(root) }),
  held = (time, root) => ({ t: time, root, ...blockPose, ...feet(root) });

// ---------- the combo ----------
// Where a stick is at the four points of a swing. The other one is on its way to UP meanwhile, so that it is wound up when this one is
// done: the turn of
// the body that ends one swing is the wind-up of the next.
const UP = [
    [0.3, 1.14, 0.08],
    [0.22, 0.72, -0.66],
    [0, 0.68, 0.74],
  ],
  BACK = [
    [0.31, 1.17, 0.03],
    [0.26, 0.6, -0.76],
    [0, 0.78, 0.62],
  ],
  ACROSS = [
    [-0.16, 0.86, 0.34],
    [-0.84, -0.26, 0.47],
    [-0.42, -0.3, -0.85],
  ],
  LOW = [
    [-0.18, 0.82, 0.31],
    [-0.9, -0.26, 0.34],
    [-0.32, -0.3, -0.9],
  ];
const blow = level =>
  level
    ? {
        over: [
          [0.24, 1.06, 0.34],
          [0.52, 0.24, 0.82],
          [-0.75, 0.1, 0.6],
        ],
        hit: [
          [0.08, 1.03, 0.55],
          [0.24, 0.02, 0.97],
          [-0.97, 0, 0.24],
        ],
        on: [
          [-0.08, 0.99, 0.52],
          [-0.38, -0.06, 0.92],
          [-0.9, -0.2, -0.38],
        ],
        end: [
          [-0.17, 0.94, 0.36],
          [-0.9, -0.1, 0.42],
          [-0.42, -0.1, -0.9],
        ],
      }
    : {
        over: [
          [0.23, 1.17, 0.34],
          [0.28, 0.74, 0.61],
          [-0.3, -0.5, 0.8],
        ],
        hit: [
          [0.08, 1.02, 0.55],
          [0.26, 0.1, 0.96],
          [-0.75, -0.6, 0.3],
        ],
        on: [
          [-0.07, 0.94, 0.52],
          [-0.3, -0.12, 0.95],
          [-0.8, -0.55, -0.24],
        ],
        end: ACROSS,
      };
const first = [
  ready(0, 0),
  {
    t: 0.12,
    root: 0,
    p: [0.03, -0.11, -0.05],
    c: [1, -26, 2],
    ...rightArm([0.27, 1.02, 0.2], [0.16, 0.92, -0.36], [0, 0.37, 0.93]),
    ...leftArm([0.19, 0.91, 0.4], [-0.24, 0.76, 0.6], [0, -0.6, 0.8]),
  },
  {
    t: 0.26,
    root: 0,
    p: [0.04, -0.13, -0.09],
    c: [-3, -44, 4],
    ...rightArm(...UP),
    ...leftArm([0.14, 0.9, 0.43], [-0.1, 0.7, 0.7], [0, -0.7, 0.7]),
    fr: [0.13, 0.05, 0.24],
    fl: [...LEFT_FOOT],
  },
  {
    t: 0.33,
    root: 0.07,
    p: [0.04, -0.12, -0.08],
    c: [-4, -47, 4],
    ...rightArm(...BACK),
    ...leftArm([0.13, 0.89, 0.43], [-0.06, 0.66, 0.75], [0, -0.75, 0.66]),
    fr: [0.14, 0.1, 0.4],
    fl: [...LEFT_FOOT],
  },
  { t: 0.38, root: 0.28, c: [4, -16, 0], ...rightArm(...blow().over), ...leftArm([0.17, 0.89, 0.38], [-0.05, 0.78, 0.62], [0, -0.6, 0.8]) },
  {
    t: 0.41,
    root: 0.38,
    p: [0, -0.15, 0.04],
    c: [10, 8, -3],
    ...rightArm(...blow().hit),
    ...leftArm([0.23, 0.94, 0.28], [0.05, 0.92, 0.38], [0, -0.38, 0.92]),
    fr: [0.13, 0, 0.61],
    fl: [-0.15, 0.07, 0.06],
  },
  { t: 0.45, root: 0.41, c: [13, 25, -5], ...rightArm(...blow().on), ...leftArm([0.27, 1.03, 0.18], [0.2, 0.98, -0.05], [0, 0.05, 1]) },
  {
    t: 0.51,
    root: 0.41,
    p: [-0.02, -0.17, 0.05],
    c: [13, 37, -6],
    ...rightArm(...ACROSS),
    ...leftArm([0.3, 1.1, 0.1], [0.2, 0.8, -0.55], [0, 0.6, 0.8]),
    fr: [0.13, 0, 0.61],
    fl: [-0.15, 0.07, 0.1],
  },
  {
    t: 0.55,
    root: 0.41,
    p: [-0.02, -0.17, 0.05],
    c: [12, 40, -6],
    ...rightArm(...LOW),
    ...leftArm(...UP),
    fr: [0.13, 0, 0.61],
    fl: [-0.15, 0.07, 0.12],
  },
  {
    t: 0.68,
    root: 0.41,
    c: [12, 37, -5],
    ...rightArm([-0.18, 0.83, 0.32], [-0.88, -0.22, 0.42], [-0.3, -0.4, -0.85]),
    ...leftArm([0.29, 1.1, 0.12], [0.2, 0.78, -0.59], [0, 0.63, 0.77]),
    fr: [0.13, 0, 0.61],
    fl: [-0.15, 0.07, 0.12],
  },
  ready(1.0, 0.41),
];
// The next swing with the right stick, out of the end of one with the left: that stick is across his body, this one is up, and his left
// foot is in front.
// was: the swing before it, as one of the right stick too, and chain: when this one takes over.
const next = (was, chain, level) => {
  const blown = blow(level);
  return [
    mirrorPose(startFrom(was, chain)),
    {
      t: 0.09,
      root: 0.01,
      p: [0.03, -0.14, 0.0],
      c: [6, -49, 5],
      ...rightArm(...BACK),
      ...leftArm([-0.12, 0.86, 0.33], [-0.6, 0.1, 0.79], [-0.3, -0.7, 0.4]),
      fr: [0.15, 0.09, -0.18],
      fl: [-0.13, 0, 0.2],
    },
    {
      t: 0.17,
      root: 0.06,
      p: [0.03, -0.12, 0.02],
      c: [4, -46, 4],
      ...rightArm(
        [0.31, level ? 1.1 : 1.18, 0.03],
        level ? [0.44, 0.42, -0.79] : [0.28, 0.56, -0.78],
        level ? [-0.75, 0, -0.66] : [0, 0.86, 0.5],
      ),
      ...leftArm([0.02, 0.89, 0.35], [-0.2, 0.66, 0.72], [0, -0.74, 0.67]),
      fr: [0.15, 0.11, 0.08],
      fl: [-0.13, 0, 0.2],
    },
    {
      t: 0.23,
      root: 0.17,
      c: [6, -18, 1],
      ...rightArm(...blown.over),
      ...leftArm([0.13, 0.92, 0.34], [-0.02, 0.86, 0.51], [0, -0.5, 0.86]),
    },
    {
      t: 0.27,
      root: 0.23,
      p: [0, -0.15, 0.05],
      c: [9, 8, -2],
      ...rightArm(...blown.hit),
      ...leftArm([0.22, 0.96, 0.27], [0.08, 0.95, 0.3], [0, -0.3, 0.95]),
      fr: [0.13, 0, 0.43],
      fl: [-0.14, 0.02, 0.17],
    },
    { t: 0.31, root: 0.24, c: [12, 26, -4], ...rightArm(...blown.on), ...leftArm([0.27, 1.04, 0.17], [0.22, 0.97, -0.08], [0, 0.08, 1]) },
    {
      t: 0.37,
      root: 0.24,
      p: [-0.02, -0.16, 0.05],
      c: [12, 37, -5],
      ...rightArm(...blown.end),
      ...leftArm([0.3, 1.1, 0.1], [0.2, 0.8, -0.55], [0, 0.6, 0.8]),
      fr: [0.13, 0, 0.44],
      fl: [-0.15, 0.06, 0.02],
    },
    {
      t: 0.41,
      root: 0.24,
      p: [-0.02, -0.17, 0.05],
      c: [12, 40, -6],
      ...rightArm(...LOW),
      ...leftArm(...UP),
      fr: [0.13, 0, 0.44],
      fl: [-0.15, 0.07, -0.05],
    },
    {
      t: 0.55,
      root: 0.24,
      c: [11, 36, -5],
      ...rightArm([-0.18, 0.84, 0.32], [-0.88, -0.2, 0.43], [-0.3, -0.4, -0.85]),
      ...leftArm([0.29, 1.09, 0.12], [0.2, 0.79, -0.58], [0, 0.62, 0.78]),
      fr: [0.13, 0, 0.44],
      fl: [-0.15, 0.07, -0.05],
    },
    ready(0.9, 0.24),
  ];
};
const secondBlow = next(first, 0.55),
  third = next(secondBlow, 0.41, true),
  fourthBlow = next(third, 0.41, true),
  back = pose => [...pose.slice(0, -1).map(mirrorPose), ready(0.9, 0.24)],
  second = back(secondBlow),
  fourth = back(fourthBlow);
// The last one: he goes up on his toes, both sticks behind his head, and brings them down together.
const both = (grip, direction, elbow) => ({ ...rightArm(grip, direction, elbow), ...leftArm(grip, direction, elbow) });
const drum = [
  startFrom(fourth, 0.41),
  {
    t: 0.16,
    root: 0.01,
    p: [0, -0.1, 0],
    c: [-2, -14, 1],
    ...rightArm([0.23, 1.27, 0.24], [0.18, 0.9, -0.4], [0, 0.4, 0.9]),
    ...leftArm([0.17, 1.19, 0.35], [0.02, 0.96, 0.28], [0, -0.28, 0.96]),
    fr: [0.14, 0.05, -0.06],
    fl: [-0.15, 0, 0.22],
  },
  {
    t: 0.32,
    root: 0.04,
    p: [0, -0.01, -0.05],
    c: [-9, -2, 0],
    ...both([0.16, 1.38, 0.24], [0.1, 0.44, -0.89], [0, 0.9, 0.44]),
    fr: [0.14, 0.13, 0.1],
    fl: [-0.15, 0, 0.22],
  },
  {
    t: 0.42,
    root: 0.09,
    p: [0, 0.01, -0.05],
    c: [-13, 0, 0],
    ...both([0.15, 1.4, 0.19], [0.08, 0.26, -0.96], [0, 0.96, 0.26]),
    fr: [0.14, 0.19, 0.28],
    fl: [-0.15, 0, 0.22],
  },
  { t: 0.48, root: 0.33, c: [2, 2, 0], ...both([0.14, 1.36, 0.46], [0.02, 0.88, 0.48], [0, -0.48, 0.88]), fr: [0.13, 0.06, 0.56] },
  {
    t: 0.51,
    root: 0.44,
    p: [0, -0.17, 0.04],
    c: [14, 4, 0],
    ...both([0.13, 1.03, 0.56], [-0.02, 0.22, 0.97], [0, -0.97, 0.22]),
    fr: [0.13, 0, 0.68],
    fl: [-0.15, 0.08, 0.18],
  },
  { t: 0.56, root: 0.48, c: [28, 5, 0], ...both([0.13, 0.9, 0.57], [-0.04, -0.5, 0.86], [0, -0.86, -0.5]) },
  {
    t: 0.61,
    root: 0.48,
    p: [0, -0.25, 0.03],
    c: [34, 5, 0],
    ...both([0.14, 0.78, 0.5], [-0.05, -0.76, 0.65], [0, -0.65, -0.76]),
    fr: [0.13, 0, 0.68],
    fl: [-0.15, 0.08, 0.2],
  },
  // they bounce off the floor
  { t: 0.7, root: 0.48, p: [0, -0.23, 0.03], c: [30, 5, 0], ...both([0.14, 0.84, 0.5], [-0.04, -0.58, 0.81], [0, -0.81, -0.58]) },
  {
    t: 0.92,
    root: 0.48,
    p: [0, -0.22, 0.03],
    c: [27, 4, 0],
    ...both([0.15, 0.83, 0.49], [-0.05, -0.62, 0.78], [0, -0.78, -0.62]),
    fr: [0.13, 0, 0.68],
    fl: [-0.15, 0.08, 0.2],
  },
  ready(1.35, 0.48),
];
const NEXT = [0.27, 0.37, 0.41, 0.55, 0.9];
export const attackClips = attacksAtClassTimes('twigs', 'twigs', ENEMY_NUMBERS.sergeant, {
  slash1: swingClip('Right stick', 'High right to low left', [0.41, 0.51, 0.55, 0.68, 1.0], first, 'parryL'),
  slash2: swingClip('Left stick', 'High left to low right', NEXT, second, 'parryR', { left: true }),
  slash3: swingClip('Right stick, level', 'Level, right to left', NEXT, third, 'parryL', { as: 'slash1' }),
  slash4: swingClip('Left stick, level', 'Level, left to right', NEXT, fourth, 'parryR', { left: true, as: 'slash2' }),
  slash5: swingClip('Drum roll', 'Both sticks straight down from overhead', [0.51, 0.61, null, 1.05, 1.35], drum, 'parryL', {
    both: true,
    heavy: true,
    as: 'slash3',
  }),
});

// ---------- block, parry and reactions ----------
const cross = (time, root, more) => ({ ...held(time, root), ...more });
const parryL = {
  name: 'Parry to the left',
  total: 0.34,
  act: 0.06,
  keys: [
    cross(0, 0, { p: [0, -0.12, 0.02], c: [6, 10, 0] }),
    cross(0.06, 0, { p: [0, -0.12, 0.02], c: [6, 14, 0], ...leftArm([0.09, 1.02, 0.45], [-0.4, 0.9, 0.18], [0.8, -0.1, 0.5]) }),
    cross(0.12, 0.06, {
      p: [-0.02, -0.15, 0.05],
      c: [8, -18, -3],
      ...rightArm([0.22, 0.9, 0.4], [-0.3, 0.9, 0.3], [0, -0.3, 0.95]),
      ...leftArm([0.26, 1.08, 0.42], [0.56, 0.78, 0.27], [0.75, -0.55, 0]),
      fr: [0.13, 0, 0.3],
    }),
    cross(0.2, 0.07, {
      p: [-0.02, -0.15, 0.05],
      c: [8, -22, -3],
      ...rightArm([0.23, 0.89, 0.38], [-0.28, 0.9, 0.32], [0, -0.3, 0.95]),
      ...leftArm([0.29, 1.07, 0.39], [0.66, 0.72, 0.21], [0.65, -0.7, 0]),
      fr: [0.13, 0, 0.3],
    }),
    held(0.34, 0.05),
  ],
};
const clips = {
  block: { name: 'Block, raise', total: 0.08, keys: [ready(0, 0), held(0.08, 0)] },
  lower: { name: 'Block, lower', total: 0.15, keys: [held(0, 0), ready(0.15, 0)] },
  jolt: {
    name: 'Block, take a hit',
    total: 0.3,
    keys: [
      held(0, 0),
      cross(0.03, -0.05, {
        p: [0, -0.16, -0.09],
        c: [-6, 0, 0],
        ...rightArm([0.17, 0.98, 0.34], [-0.46, 0.88, -0.02], [0.1, 0, 1]),
        ...leftArm([0.17, 0.98, 0.27], [-0.46, 0.88, 0], [0.1, 0, 1]),
        ...feet(0),
      }),
      cross(0.13, -0.14, {
        p: [0, -0.18, -0.07],
        c: [-3, 0, 0],
        ...rightArm([0.17, 0.95, 0.38], [-0.46, 0.88, 0.04], [0.1, 0, 1]),
        ...leftArm([0.17, 0.95, 0.31], [-0.46, 0.88, 0.06], [0.1, 0, 1]),
        ...feet(0),
      }),
      held(0.3, -0.15),
    ],
  },
  joltH: {
    name: 'Block, take a jump attack',
    total: 0.3,
    keys: [
      cross(0, -0.04, { p: [0, -0.24, -0.1], c: [8, 0, 0], fr: [0.14, 0, 0.2], fl: [-0.16, 0, -0.24] }),
      cross(0.1, -0.12, {
        p: [0, -0.31, -0.08],
        c: [14, 0, 0],
        ...rightArm([0.17, 0.9, 0.42], [-0.48, 0.87, 0.1], [0.1, 0, 1]),
        ...leftArm([0.17, 0.9, 0.35], [-0.48, 0.87, 0.12], [0.1, 0, 1]),
        fr: [0.14, 0, 0.14],
        fl: [-0.16, 0.02, -0.34],
      }),
      cross(0.18, -0.15, { p: [0, -0.27, -0.07], c: [10, 0, 0], fr: [0.13, 0, 0.07], fl: [-0.15, 0, -0.35] }),
      held(0.3, -0.15),
    ],
  },
  parryL,
  parryR: mirrored(parryL),
};
// The feet of the mirrored parry stay as they are in the block.
clips.parryR.keys.forEach((key, i) => {
  key.fr = parryL.keys[i].fr;
  key.fl = parryL.keys[i].fl;
});

// The fighters' own clips. Where they hold one weapon with one or both hands, his left hand does what the right one does, on its own side.
const plain = (pose, own) => pose.g[0] === own.g[0] && pose.g[1] === own.g[1] && pose.d[0] === own.d[0];
const START = REACTION_CLIPS.hitL.keys[0],
  OFF = REACTION_CLIPS.recoilL.keys[0];
const pair = (clip, patch = {}) => ({
  ...clip,
  keys: clip.keys.map(key => {
    const pose = { ...key };
    if (key.g && key.d && plain(key, START)) {
      Object.assign(pose, guardPose);
      if (key.look != null) pose.look = key.look;
    } else if (key.g && key.d && plain(key, OFF)) Object.assign(pose, blockPose, { c: key.c });
    else if (key.g) {
      pose.l = key.lw === 0 && key.l ? key.l : flip(key.g);
      pose.lw = 0;
      pose.hs = 0.17;
      if (key.d) pose.ld = flip(key.d);
      if (key.e) pose.le = flip(key.e);
    }
    return Object.assign(pose, patch[key.t]);
  }),
});
const patch = {
  stagger: {
    0.38: both([0.42, 0.88, 0.36], [0.35, -0.7, 0.62], [0, 0.6, 0.8]),
    0.48: both([0.3, 0.72, 0.4], [0.14, -0.95, 0.28], [0, 0.28, 0.95]),
    0.76: both([0.3, 0.73, 0.4], [0.14, -0.95, 0.28], [0, 0.28, 0.95]),
    1.06: both([0.3, 0.72, 0.4], [0.14, -0.95, 0.28], [0, 0.28, 0.95]),
    1.28: both([0.28, 0.9, 0.38], [0.1, 0.1, 0.99], [0, -0.99, 0.1]),
  }, // he props himself up on both
  // He has no empty hand to point with, so he points down with the left stick, and has the right one on his shoulder.
  victory: {
    0.3: {
      ...rightArm([0.32, 0.98, 0.24], [0.14, 0.86, -0.48], [0, 0.5, 0.86]),
      ...leftArm([0.26, 1.0, 0.34], [0.1, 0.6, 0.79], [0, -0.79, 0.6]),
    },
    0.46: {
      ...rightArm([0.33, 1.0, 0.2], [0.12, 0.72, -0.68], [0, 0.68, 0.73]),
      ...leftArm([0.22, 1.02, 0.46], [-0.02, 0.2, 0.98], [0, -0.98, 0.2]),
    },
    0.64: {
      ...rightArm([0.32, 1.0, 0.14], [0.18, 0.66, -0.73], [0, 0.73, 0.68]),
      l: [-0.17, 1.0, 0.58],
      ld: [0.06, -0.42, 0.9],
      le: [0, -0.9, -0.42],
      lw: 0,
    },
    0.9: {
      ...rightArm([0.32, 1.0, 0.14], [0.18, 0.64, -0.75], [0, 0.75, 0.66]),
      l: [-0.17, 0.97, 0.56],
      ld: [0.06, -0.55, 0.83],
      le: [0, -0.83, -0.55],
      lw: 0,
    },
  },
};
// Parried, the arm that struck is thrown out to its own side, while the other one covers him.
const thrown = {
  0.09: leftArm([0.2, 1.1, 0.4], [-0.3, 0.85, 0.43], [0, -0.45, 0.9]),
  0.2: leftArm([0.22, 1.04, 0.38], [-0.28, 0.82, 0.5], [0, -0.5, 0.85]),
  0.34: leftArm([0.24, 0.98, 0.36], [-0.2, 0.74, 0.64], [0, -0.65, 0.75]),
  0.52: leftArm([0.24, 0.98, 0.36], [-0.2, 0.76, 0.62], [0, -0.62, 0.76]),
  0.67: leftArm([0.23, 1.04, 0.39], [-0.22, 0.8, 0.56], [0, -0.57, 0.82]),
};
for (const id in REACTION_CLIPS) clips[id] = pair(REACTION_CLIPS[id], id === 'recoilR' ? thrown : patch[id]);
for (const id in ROUND_END_CLIPS) clips[id] = pair(ROUND_END_CLIPS[id], patch[id]);
{
  const steps = clips.recoilR.keys;
  clips.recoilL = { ...mirrored(clips.recoilR), name: REACTION_CLIPS.recoilL.name };
  clips.recoilL.keys = clips.recoilL.keys.map((key, i) => ({
    ...key,
    fr: steps[i].fr,
    fl: steps[i].fl,
    ...(i === 0 || i === steps.length - 1 ? { ...(i ? guardPose : blockPose), c: steps[i].c } : {}),
  }));
}
registerClips('twigs', { ...clips, ...attackClips }, { guard: guardPose, hold: blockPose });

// Between fights he marches with both sticks low at his sides, each arm swinging against the leg on its side. relax goes from 0 (guard) to
// 1.
const mix = (from, to, share) => from.map((value, i) => value + (to[i] - value) * share),
  SIDE = { d: [0.08, -0.62, 0.78], e: [0, -0.78, -0.62] };
const arms = (nextPose, swing, strength, height, width) => {
  const pose = {
    ...rightArm([0.33, height, 0.05 - width * swing], SIDE.d, SIDE.e),
    ...leftArm([0.33, height, 0.05 + width * swing], SIDE.d, SIDE.e),
  };
  for (const name in pose) nextPose[name] = mix(guardPose[name], pose[name], strength);
  nextPose.lw = 0;
  nextPose.hs = 0.17;
  return nextPose;
};
const walk = (phase, speedRight, speedAhead, relax = 1) => {
  const pose = walkPose(phase, speedRight, speedAhead, relax),
    swing = Math.cos(2 * Math.PI * (phase - 0.05)) * Math.max(-1, Math.min(1, speedAhead / 1.1));
  pose.p[1] += (guardPose.p[1] + 0.06) * (1 - relax);
  pose.c = pose.c.map((value, i) => value + (guardPose.c[i] - [4, 8, 0][i]) * (1 - relax));
  return arms(pose, swing, relax, 0.7, 0.13);
};
const run = (phase, speedRight, speedAhead) => {
  const pose = runPose(phase, speedRight, speedAhead),
    swing = Math.cos(2 * Math.PI * phase) * Math.max(-1, Math.min(1, speedAhead / 5));
  return arms(pose, swing, 1, 0.84, 0.2);
};
MOVE_SETS.twigs = {
  name: 'Two sticks',
  fits: ['twigs'],
  guard: guardPose,
  hold: blockPose,
  attacks: attackClips,
  walkPose: walk,
  runPose: run,
  sprintPose: run,
};
