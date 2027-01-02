// The paladin boss: a golden-haired giant with a double-sided warhammer in both hands. His size, moves and skeleton.
// No drawing and no rules here, only numbers, so that both games can use it. Same layout as big-toast-moves.js.
// Poses are drawn at a fighter's size and grown by BODY_SCALE. Metres, seconds, degrees; [right, up, forward].
import {
  RADIANS_PER_DEGREE,
  addVectors,
  crossProduct,
  perpendicularTo,
  directionTo,
  boneFrame,
  pointOnBone,
  frameAlong,
  bendJoint,
  shoulderPoint,
  placeArm,
  easeInOut,
  smoothBetween,
  valueAlong,
  hitsOfMoves,
  retimeMove,
  playAtClassTimes,
  sub,
  dot,
  len,
  unit,
  elbowPole,
  holdHilt,
} from '../../../definitions/large-body.js';
import { ruleShareAt, levelRuleCounts, rightHandRests } from '../../../definitions/handling.js';
import { WEAPON_VARIANTS } from '../../../definitions/weapon-classes.js';
export { valueAlong };
import { ENEMY_NUMBERS, attackNumbersOf } from '../../../definitions/numbers.js';
const HURT = attackNumbersOf('bright'); // damage and posture of every attack
export const BODY_SCALE = 2.4;
export const BODY_SIZES = {
  hip: 0.56,
  spine: 0.66,
  shoulder: [0.29, 1.05, 0],
  neck: 1.13,
  head: 1.43,
  upper: 0.3,
  fore: 0.32,
  thigh: 0.27,
  shin: 0.25,
  hipX: 0.13,
  ankle: 0.06,
  stick: 1.2,
  mallow: 1.02,
  thick: 0.2,
};
// The hammer sits in the right fist (bone stick_r) and points along rd. stick: how far the shaft stands out of the fist; mallow: the middle
// of the hammer's head; thick: its radius.
// g: 1 = the left hand holds the shaft too, GRIP_POINTS metres below the right one; 0 = the left hand goes to l and points along ld.
export const GRIP_POINTS = WEAPON_VARIANTS.warhammer.grip,
  HAMMER_END = 0.46; // the left hand is this far below the hammer's own zero point, and the shaft ends this far below it
// The guard. p: his hips. c: chest: [bent forward, right shoulder forward, leaning right]. h, w, s: see the moves. l, ld: the left hand
// while it is off the shaft (g 0). fr, fl: feet.
const GUARD = {
  p: [0, -0.04, 0],
  c: [5, -8, 0],
  h: [21, -17, 0.44],
  w: [48, 54],
  s: 0.08,
  l: [-0.42, 0.78, 0.24],
  ld: [-0.2, -0.6, 0.75],
  fr: [0.18, 0, -0.04],
  fl: [-0.17, 0, 0.12],
  look: 0,
  spin: 0,
  g: 1,
};
const flip = point => [-point[0], point[1], point[2]];
// The same pose turned to the other side. The hammer stays in the right hand.
const mirror = key => {
  const pose = { ...key };
  for (const right of ['l', 'ld', 'p']) if (key[right]) pose[right] = flip(key[right]);
  if (key.h) pose.h = flip(key.h);
  if (key.w) pose.w = [-key.w[0], key.w[1]];
  if (key.c) pose.c = [key.c[0], -key.c[1], -key.c[2]];
  if (key.spin != null) pose.spin = -key.spin;
  delete pose.fr;
  delete pose.fl;
  return pose;
};
const other = move => ({
  ...move,
  side: move.side === 'parryL' ? 'parryR' : 'parryL',
  steps: move.steps.map(([fighter, before, after, x, z, ...up], i, all) => {
    const otherFoot = fighter === 'r' ? 'l' : 'r',
      home = GUARD['f' + otherFoot];
    return all.slice(i + 1).some(mesh => mesh[0] === fighter)
      ? [otherFoot, before, after, -x, z, ...up]
      : [otherFoot, before, after, home[0], home[2], ...up];
  }),
  keys: move.keys.map((key, i) => (i && i < move.keys.length - 1 ? mirror(key) : { ...key, spin: -(key.spin || 0) })),
});

// His basic blows come at the times of every weapon of the class (weapon-classes.js); all his other attacks are his own and keep theirs.
// Clarence, 31 Dec 2026.
const share = playAtClassTimes('warhammer', ENEMY_NUMBERS.bright, 0.22);
// How a heavy hammer is swung here. A key says where the hands are and where the hammer points as angles, so that both travel in arcs:
// h: the right hand, seen from between his shoulders: [degrees to his right, degrees up, metres]. w: the hammer: [degrees to his right,
// degrees up]. Up may pass 90: then it is over his back.
// s: how far the right hand has slid up the shaft, metres. High on the shaft to lift, down to the other hand to strike.
// The order in every blow: feet, hips, chest, hands, and the hammer last. It trails behind the hands in the wind-up and passes them as it
// lands.
// hits, go, aim, chain, ring: as in big-toast-moves.js. How far go really takes him depends on where the player stands, see HIT_PLACES.
// run: the
// furthest it can.
// steps: [foot, leaves the floor, lands, right, forward, height, lift], where it lands seen from his middle at that moment, and how high it
// is raised on the way if that is more than usual. Between steps a foot stays on its spot of floor, also while he turns. stops: when the
// hammer hits the ground and stops dead.
const swing = share(
  {
    name: 'Wide swing',
    side: 'parryL',
    total: 1.85,
    aim: 0.62,
    chain: 1.12,
    ...HURT.swing,
    hits: [{ at: 0.78, end: 1.0, by: 'r' }],
    go: [
      [0.4, 0],
      [0.74, 1.05],
      [0.96, 1.2],
    ],
    steps: [
      ['r', 0.18, 0.44, 0.21, 0.13],
      ['l', 0.42, 0.72, -0.19, 0.3],
      ['r', 0.9, 1.12, 0.2, -0.18],
      ['r', 1.3, 1.52, 0.18, -0.04],
      ['l', 1.52, 1.74, -0.17, 0.12],
    ],
    keys: [
      { t: 0, ...GUARD },
      { t: 0.32, c: [1, -34, 5], h: [56, -8, 0.44], w: [88, 40], s: 0.15, p: [0.01, -0.07, -0.06], look: 0 },
      { t: 0.52, c: [-1, -54, 6], h: [72, -3, 0.45], w: [122, 31], s: 0.14, p: [-0.02, -0.09, -0.07] },
      { t: 0.64, c: [1, -50, 5], h: [70, -6, 0.48], w: [128, 20], s: 0.1, p: [-0.01, -0.1, -0.02] },
      { t: 0.76, c: [7, -20, 1], h: [46, -15, 0.53], w: [88, -4], s: 0.01, p: [0.01, -0.12, 0.05] },
      { t: 0.88, c: [12, 10, -3], h: [6, -24, 0.55], w: [8, -22], s: -0.08, p: [0.02, -0.13, 0.08] },
      { t: 1.0, c: [13, 34, -5], h: [-32, -18, 0.51], w: [-66, -12], s: -0.07, p: [0.03, -0.12, 0.07] },
      { t: 1.14, c: [10, 45, -6], h: [-54, -9, 0.47], w: [-108, 6], s: -0.02, p: [0.03, -0.1, 0.05] },
      { t: 1.28, c: [8, 44, -5], h: [-57, -5, 0.45], w: [-122, 20], s: 0.04, p: [0.02, -0.09, 0.03] },
      { t: 1.48, c: [7, 28, -3], h: [-38, -6, 0.43], w: [-88, 46], s: 0.12, p: [0, -0.07, 0.01] },
      { t: 1.68, c: [5, -2, 0], h: [6, -13, 0.43], w: [16, 62], s: 0.12, p: [0, -0.045, 0] },
      { t: 1.85, ...GUARD },
    ],
  },
  'slash1',
);
const backswing = share(
  {
    name: 'Return swing',
    side: 'parryR',
    total: 1.8,
    aim: 0.42,
    chain: 1.0,
    ...HURT.backswing,
    hits: [{ at: 0.64, end: 0.86, by: 'r' }],
    go: [
      [0.26, 0],
      [0.6, 0.95],
      [0.82, 1.1],
    ],
    steps: [
      ['r', 0.26, 0.57, 0.2, 0.26],
      ['l', 0.78, 1.0, -0.19, -0.14],
      ['r', 1.26, 1.48, 0.18, -0.04],
      ['l', 1.48, 1.7, -0.17, 0.12],
    ],
    keys: [
      { t: 0, ...GUARD, c: [10, 46, -6], h: [-52, -10, 0.47], w: [-103, 4], s: -0.02, p: [0.03, -0.1, 0.05] },
      { t: 0.2, c: [3, 56, -6], h: [-66, -3, 0.44], w: [-130, 24], s: 0.08, p: [0.03, -0.09, -0.03] },
      { t: 0.38, c: [0, 55, -5], h: [-68, -1, 0.44], w: [-139, 28], s: 0.12, p: [0.03, -0.1, -0.06] },
      { t: 0.5, c: [2, 46, -4], h: [-64, -6, 0.48], w: [-132, 17], s: 0.09, p: [0.02, -0.11, -0.01] },
      { t: 0.62, c: [8, 18, -1], h: [-40, -16, 0.53], w: [-84, -6], s: 0.01, p: [0, -0.12, 0.05] },
      { t: 0.74, c: [12, -12, 3], h: [-2, -24, 0.55], w: [-4, -22], s: -0.08, p: [-0.02, -0.13, 0.08] },
      { t: 0.86, c: [12, -35, 5], h: [36, -17, 0.51], w: [68, -10], s: -0.06, p: [-0.03, -0.12, 0.06] },
      { t: 1.0, c: [9, -46, 6], h: [57, -9, 0.47], w: [106, 8], s: -0.01, p: [-0.02, -0.1, 0.04] },
      { t: 1.14, c: [8, -46, 5], h: [60, -6, 0.45], w: [117, 20], s: 0.05, p: [-0.02, -0.09, 0.02] },
      { t: 1.36, c: [6, -30, 3], h: [43, -9, 0.43], w: [86, 43], s: 0.12, p: [0, -0.07, 0] },
      { t: 1.8, ...GUARD },
    ],
  },
  'slash2',
);
const overhead = {
  name: "Judge's hammer",
  side: 'parryL',
  heavy: true,
  slam: true,
  total: 2.4,
  aim: 0.78,
  ...HURT.overhead,
  stops: [1.06],
  hits: [{ at: 0.98, end: 1.1, by: 'r', tall: 1.8 }],
  go: [
    [0.5, 0],
    [0.9, 1.25],
    [1.1, 1.4],
  ],
  steps: [
    ['r', 0.24, 0.52, 0.21, 0.18],
    ['l', 0.54, 0.88, -0.19, 0.3],
    ['r', 1.02, 1.2, 0.21, -0.2],
    ['r', 1.76, 2.02, 0.18, -0.04],
    ['l', 2.04, 2.28, -0.17, 0.12],
  ],
  keys: [
    { t: 0, ...GUARD },
    { t: 0.18, c: [10, -13, 2], h: [26, -26, 0.42], w: [52, 40], s: 0.14, p: [0.01, -0.1, -0.01], look: 3 },
    { t: 0.48, c: [-7, -15, 2], h: [13, 44, 0.46], w: [20, 92], s: 0.19, p: [0.02, 0.01, -0.05], look: -6 },
    { t: 0.66, c: [-15, -10, 1], h: [6, 66, 0.47], w: [6, 132], s: 0.16, p: [0.01, 0.02, -0.06], look: 3 },
    { t: 0.77, c: [-16, -6, 0], h: [4, 70, 0.49], w: [2, 139], s: 0.1, p: [0.01, 0.02, -0.04], look: 5 },
    { t: 0.88, c: [-7, -1, 0], h: [2, 52, 0.54], w: [0, 111], s: 0.02, p: [0, -0.01, 0.02], look: 6 },
    { t: 0.97, c: [9, 2, 0], h: [2, 14, 0.57], w: [0, 57], s: -0.05, p: [0, -0.07, 0.06], look: 3 },
    { t: 1.06, c: [27, 2, 0], h: [2, -33, 0.56], w: [0, -7], s: -0.09, p: [0, -0.14, 0.08], look: -4 },
    { t: 1.14, c: [35, 1, 0], h: [2, -35, 0.54], w: [0, -3], s: -0.09, p: [0, -0.19, 0.08], look: -10 },
    { t: 1.28, c: [32, 0, 0], h: [2, -37, 0.54], w: [0, -7], s: -0.07, p: [0, -0.17, 0.06], look: -12 },
    { t: 1.6, c: [29, -3, 0], h: [4, -36, 0.5], w: [2, -5], s: 0.06, p: [0, -0.16, 0.04], look: -10 },
    { t: 1.96, c: [12, -9, 1], h: [14, -23, 0.44], w: [24, 32], s: 0.15, p: [0, -0.08, 0], look: -2 },
    { t: 2.4, ...GUARD },
  ],
};
const uppercut = {
  name: 'Rising bell',
  side: 'parryL',
  heavy: true,
  total: 2.05,
  aim: 0.6,
  ...HURT.uppercut,
  hits: [{ at: 0.76, end: 0.94, by: 'r' }],
  go: [
    [0.38, 0],
    [0.72, 1.15],
    [0.92, 1.3],
  ],
  steps: [
    ['r', 0.12, 0.4, 0.22, 0.14],
    ['l', 0.4, 0.7, -0.19, 0.28],
    ['r', 0.8, 1.0, 0.2, -0.14],
    ['r', 1.38, 1.64, 0.18, -0.04],
    ['l', 1.66, 1.9, -0.17, 0.12],
  ],
  keys: [
    { t: 0, ...GUARD },
    { t: 0.32, c: [8, -40, 6], h: [62, -22, 0.44], w: [110, 22], s: 0.1, p: [0.05, -0.1, -0.04] },
    { t: 0.58, c: [16, -54, 9], h: [74, -38, 0.46], w: [138, -14], s: 0.05, p: [0.06, -0.18, -0.05], look: -6 },
    { t: 0.74, c: [17, -28, 5], h: [44, -42, 0.52], w: [72, -18], s: -0.02, p: [0.03, -0.17, 0.03], look: -10 },
    { t: 0.84, c: [7, 2, 0], h: [12, -22, 0.57], w: [10, -6], s: -0.07, p: [0, -0.09, 0.08], look: -6 },
    { t: 0.93, c: [-6, 16, -3], h: [2, 14, 0.56], w: [-2, 42], s: -0.06, p: [-0.02, 0, 0.07], look: -2 },
    { t: 1.08, c: [-15, 26, -5], h: [-8, 54, 0.52], w: [-10, 96], s: -0.02, p: [-0.03, 0.02, 0.02], look: 4 },
    { t: 1.26, c: [-13, 20, -4], h: [-6, 56, 0.47], w: [-6, 112], s: 0.07, p: [-0.02, -0.03, -0.02], look: 4 },
    { t: 1.46, c: [0, 6, 0], h: [2, 24, 0.44], w: [10, 96], s: 0.12, p: [0, -0.09, -0.01], look: 0 },
    { t: 1.76, c: [4, -6, 0], h: [16, -8, 0.43], w: [38, 64], s: 0.12, p: [0, -0.055, 0] },
    { t: 2.05, ...GUARD },
  ],
};
const butt = {
  name: 'Short knock',
  side: 'parryL',
  total: 1.35,
  aim: 0.36,
  chain: 0.8,
  ...HURT.butt,
  hits: [{ at: 0.48, end: 0.64, by: 'r' }],
  go: [
    [0.18, 0],
    [0.46, 0.8],
    [0.6, 0.9],
  ],
  steps: [
    ['l', 0.16, 0.43, -0.18, 0.24],
    ['r', 0.46, 0.7, 0.19, -0.1],
    ['r', 0.76, 0.98, 0.18, -0.04],
    ['l', 0.96, 1.18, -0.17, 0.12],
  ],
  keys: [
    { t: 0, ...GUARD },
    { t: 0.18, c: [1, -26, 3], h: [42, -10, 0.43], w: [74, 42], s: 0.14, p: [0.03, -0.06, -0.03] },
    { t: 0.34, c: [0, -38, 4], h: [54, -8, 0.45], w: [96, 30], s: 0.13, p: [0.04, -0.07, -0.04] },
    { t: 0.46, c: [7, -16, 1], h: [36, -16, 0.51], w: [62, 2], s: 0.08, p: [0.01, -0.09, 0.02] },
    { t: 0.55, c: [11, 6, -2], h: [6, -22, 0.54], w: [4, -16], s: 0.04, p: [-0.01, -0.1, 0.05] },
    { t: 0.65, c: [10, 20, -3], h: [-18, -18, 0.5], w: [-44, -9], s: 0.05, p: [-0.03, -0.09, 0.04] },
    { t: 0.8, c: [8, 24, -3], h: [-26, -14, 0.46], w: [-60, 8], s: 0.1, p: [-0.03, -0.07, 0.02] },
    { t: 1.35, ...GUARD },
  ],
};
// Runs up to 6 m with the hammer trailing behind him, and swings it out of the last step.
const RUN = { c: [20, -46, 4], h: [70, -24, 0.45], w: [132, 6], s: 0.04, look: -12 };
const charge = {
  name: 'Running blow',
  side: 'parryL',
  heavy: true,
  total: 2.55,
  aim: 1.05,
  ...HURT.charge,
  run: 6.0,
  hits: [{ at: 1.18, end: 1.4, by: 'r' }],
  go: [
    [0.3, 0],
    [1.14, 4.8],
    [1.4, 5.0],
  ],
  steps: [
    ['r', 0.06, 0.28, 0.22, 0.02],
    ['l', 0.3, 0.54, -0.15, 0.38],
    ['r', 0.5, 0.76, 0.15, 0.42],
    ['l', 0.72, 0.96, -0.15, 0.42],
    ['r', 0.9, 1.12, 0.19, 0.3],
    ['l', 1.46, 1.7, -0.2, 0.34],
    ['r', 1.94, 2.16, 0.18, -0.04],
    ['l', 2.18, 2.42, -0.17, 0.12],
  ],
  keys: [
    { t: 0, ...GUARD },
    { t: 0.34, c: [12, -40, 4], h: [62, -18, 0.44], w: [112, 24], s: 0.1, p: [0.03, -0.13, -0.06], look: -6 },
    { t: 0.56, ...RUN, p: [0.02, -0.08, 0.05] },
    { t: 0.7, ...RUN, p: [0, -0.12, 0.06] },
    { t: 0.82, ...RUN, p: [-0.02, -0.07, 0.06] },
    { t: 0.98, ...RUN, c: [17, -54, 6], h: [72, -20, 0.46], w: [136, 8], p: [0.02, -0.13, 0.05], look: -10 },
    { t: 1.06, c: [14, -44, 4], h: [64, -20, 0.5], w: [122, 0], s: 0.03, p: [0.02, -0.14, 0.06], look: -6 },
    { t: 1.17, c: [13, -14, 1], h: [41, -21, 0.54], w: [76, -12], s: -0.03, p: [0.01, -0.15, 0.08], look: -2 },
    { t: 1.28, c: [16, 12, -3], h: [4, -25, 0.56], w: [4, -23], s: -0.08, p: [0.01, -0.15, 0.09], look: 0 },
    { t: 1.4, c: [17, 36, -5], h: [-34, -18, 0.51], w: [-68, -12], s: -0.07, p: [0.02, -0.14, 0.09] },
    { t: 1.56, c: [18, 47, -6], h: [-56, -9, 0.46], w: [-110, 6], s: 0, p: [0.03, -0.15, 0.1], look: -4 },
    { t: 1.74, c: [11, 44, -5], h: [-57, -5, 0.44], w: [-120, 20], s: 0.05, p: [0.02, -0.11, 0.05], look: -2 },
    { t: 2.0, c: [7, 26, -3], h: [-34, -7, 0.42], w: [-80, 46], s: 0.12, p: [0, -0.07, 0.01], look: 0 },
    { t: 2.55, ...GUARD },
  ],
};
// Turns round for someone behind him and ends up facing the other way. He turns to his right; the hammer trails on his left and comes round
// last.
// He steps round, one foot after the other, each set down before the next is raised.
const behind = {
  name: 'No one behind me',
  side: 'parryL',
  total: 2.05,
  aim: 0,
  turns: -180,
  ...HURT.behind,
  hits: [{ at: 0.7, end: 1.04, by: 'r' }],
  go: [
    [0.34, 0],
    [0.84, 1],
  ],
  steps: [
    ['r', 0.12, 0.31, 0.15, 0.06, 0, 0.15],
    ['l', 0.33, 0.55, -0.13, 0.24, 0, 0.15],
    ['r', 0.56, 0.74, 0.2, 0.12, 0, 0.15],
    ['l', 0.75, 0.92, -0.21, 0.07, 0, 0.15],
    ['r', 0.96, 1.13, 0.18, -0.04, 0, 0.15],
    ['l', 1.46, 1.7, -0.17, 0.12, 0, 0.09],
  ],
  keys: [
    { t: 0, ...GUARD },
    { t: 0.22, spin: 4, c: [2, 24, -3], h: [-20, -4, 0.42], w: [-36, 50], s: 0.14, p: [-0.02, -0.06, 0], look: -2 },
    { t: 0.42, spin: -2, c: [3, 44, -4], h: [-52, -6, 0.44], w: [-100, 24], s: 0.1, p: [-0.02, -0.09, 0] },
    { t: 0.56, spin: -28, c: [4, 45, -4], h: [-56, -10, 0.47], w: [-112, 10], s: 0.05, p: [-0.01, -0.1, 0.01] },
    { t: 0.7, spin: -74, c: [7, 28, -2], h: [-46, -17, 0.52], w: [-92, -4], s: -0.02, p: [0, -0.12, 0.03] },
    { t: 0.84, spin: -124, c: [10, 2, 1], h: [-18, -22, 0.55], w: [-42, -18], s: -0.07, p: [0.01, -0.12, 0.04] },
    { t: 0.96, spin: -158, c: [11, -20, 3], h: [12, -21, 0.55], w: [14, -19], s: -0.08, p: [0.01, -0.12, 0.05] },
    { t: 1.08, spin: -177, c: [10, -38, 5], h: [38, -17, 0.52], w: [62, -10], s: -0.05, p: [0, -0.11, 0.04] },
    { t: 1.24, spin: -184, c: [8, -46, 6], h: [58, -8, 0.46], w: [106, 10], s: 0.02, p: [0, -0.09, 0.02] },
    { t: 1.38, spin: -182, c: [7, -42, 5], h: [57, -6, 0.44], w: [108, 22], s: 0.08, p: [0, -0.08, 0.01] },
    { t: 1.62, spin: -180, c: [6, -24, 2], h: [38, -11, 0.43], w: [74, 46], s: 0.12, p: [0, -0.055, 0] },
    { t: 2.05, ...GUARD, spin: -180 },
  ],
};
// Can't be parried: he drives the hammer into the ground and a wave of light runs out over the floor. Can be jumped.
const quake = {
  name: 'Sunquake',
  side: 'parryL',
  heavy: true,
  slam: true,
  total: 2.95,
  aim: 0.8,
  ...HURT.quake,
  stops: [1.2],
  hits: [{ at: 1.2, end: 1.3, by: 'r', ring: 4.2 }],
  go: [
    [0.72, 0],
    [1.08, 0.5],
  ],
  steps: [
    ['r', 0.06, 0.34, 0.24, -0.12],
    ['l', 0.72, 1.06, -0.22, 0.18],
    ['r', 2.2, 2.48, 0.18, -0.04],
    ['l', 2.5, 2.76, -0.17, 0.12],
  ],
  keys: [
    { t: 0, ...GUARD },
    { t: 0.24, c: [18, -12, 2], h: [24, -34, 0.44], w: [42, 22], s: 0.14, p: [0.01, -0.17, -0.01], look: 4 },
    { t: 0.62, c: [-8, -10, 1], h: [9, 52, 0.5], w: [12, 90], s: 0.2, p: [0, 0.02, -0.05], look: -10 },
    { t: 0.82, c: [-18, -6, 0], h: [3, 72, 0.51], w: [2, 131], s: 0.16, p: [0, 0.035, -0.07], look: -6 },
    { t: 0.92, c: [-20, -3, 0], h: [2, 75, 0.53], w: [0, 138], s: 0.1, p: [0, 0.035, -0.05], look: -2 },
    { t: 1.02, c: [-12, 0, 0], h: [2, 54, 0.56], w: [0, 108], s: 0.02, p: [0, 0.01, 0.01], look: 4 },
    { t: 1.11, c: [6, 0, 0], h: [2, 12, 0.57], w: [0, 56], s: -0.05, p: [0, -0.09, 0.05], look: 2 },
    { t: 1.2, c: [28, 0, 0], h: [2, -36, 0.56], w: [0, -7], s: -0.09, p: [0, -0.2, 0.08], look: -6 },
    { t: 1.29, c: [40, 0, 0], h: [2, -36, 0.52], w: [0, -3], s: -0.09, p: [0, -0.27, 0.08], look: -14 },
    { t: 1.46, c: [36, 0, 0], h: [2, -40, 0.53], w: [0, -7], s: -0.07, p: [0, -0.25, 0.06], look: -16 },
    { t: 1.94, c: [33, -2, 0], h: [4, -39, 0.5], w: [2, -5], s: 0.05, p: [0, -0.22, 0.05], look: -14 },
    { t: 2.36, c: [14, -8, 1], h: [14, -24, 0.44], w: [24, 30], s: 0.15, p: [0, -0.1, 0], look: -3 },
    { t: 2.95, ...GUARD },
  ],
};
// Can't be parried: two full turns, leaning back against the pull of the hammer.
const OUT = { c: [-3, 16, -6], h: [-12, -14, 0.55], w: [-26, -14], s: -0.08, look: 2 };
// Short quick steps while he spins, one foot after the other. Each lands ahead of the turn and is left behind by it.
const ROUND = Array.from({ length: 10 }, (unused, i) => {
  const start = 0.86 + i * 0.15,
    onRight = i % 2,
    x = onRight ? 0.2 : -0.2,
    z = 0.02,
    y = i < 2 ? 0.35 : i > 8 ? 0.4 : 0.8;
  return [onRight ? 'r' : 'l', start, start + 0.15, x * Math.cos(y) + z * Math.sin(y), z * Math.cos(y) - x * Math.sin(y)];
});
const whirl = {
  name: 'Whirling hammer',
  side: 'parryL',
  heavy: true,
  total: 3.3,
  aim: 0.8,
  turns: -720,
  dizzy: [2.55, 3.1],
  ...HURT.whirl,
  hits: [0, 1].map(i => ({ at: 1.1 + i * 0.6, end: 1.69 + i * 0.6, by: 'r' })),
  go: [
    [0.66, 0],
    [1.12, 2.3],
    [2.3, 2.8],
  ],
  steps: [
    ['r', 0.12, 0.38, 0.22, -0.1],
    ['r', 0.66, 0.86, 0.2, 0.16],
    ...ROUND,
    ['l', 2.42, 2.62, -0.24, 0.16],
    ['r', 2.66, 2.86, 0.22, -0.1],
    ['l', 2.94, 3.14, -0.17, 0.12],
    ['r', 3.1, 3.28, 0.18, -0.04],
  ],
  keys: [
    { t: 0, ...GUARD },
    { t: 0.36, spin: 26, c: [4, 34, -3], h: [-34, -6, 0.42], w: [-62, 40], s: 0.09, p: [-0.02, -0.08, 0] },
    { t: 0.78, spin: 44, c: [6, 50, -5], h: [-56, -10, 0.45], w: [-108, 14], s: 0.04, p: [-0.03, -0.14, 0] },
    { t: 1.04, spin: -6, c: [4, 38, -6], h: [-34, -14, 0.53], w: [-66, -8], s: -0.03, p: [-0.01, -0.11, -0.02] },
    { t: 1.34, spin: -164, ...OUT, w: [-30, -14], p: [0.02, -0.08, -0.06] },
    { t: 1.7, spin: -388, ...OUT, p: [-0.02, -0.09, -0.06] },
    { t: 2.06, spin: -596, ...OUT, w: [-14, -14], p: [0.02, -0.08, -0.06] },
    { t: 2.34, spin: -706, c: [8, -6, 2], h: [14, -20, 0.54], w: [24, -18], s: -0.05, p: [0.03, -0.11, 0.02] },
    { t: 2.56, spin: -738, c: [15, -26, 8], h: [34, -30, 0.5], w: [66, -16], s: 0, p: [0.07, -0.13, 0.04], look: 8 },
    { t: 2.84, spin: -714, c: [17, -2, -7], h: [16, -34, 0.47], w: [36, -12], s: 0.05, p: [-0.05, -0.13, 0.03], look: 10 },
    { t: 3.3, ...GUARD, spin: -720 },
  ],
};
// His own special: the hammer held up to the sky until a shaft of light comes down. It hurts everyone near him and heals him by `heal` of
// his full health.
const UP = { c: [-8, 0, 0], h: [6, 72, 0.6], w: [0, 89], s: 0.02, p: [0, 0.02, 0], look: -18 };
const light = {
  name: 'Dawnfall',
  side: 'parryL',
  heavy: true,
  total: 4.2,
  aim: 0.6,
  heal: 0.25,
  arrives: 2.4,
  raised: 0.6,
  trembles: [1.7, 2.38, 0.5, 8],
  shows: { from: 0.6, to: 3.4, f: [1, 0, 0] },
  ...HURT.light,
  hits: [{ at: 2.4, end: 2.5, by: 'r', ring: 4.6 }],
  go: [
    [0, 0],
    [1, 0],
  ],
  steps: [
    ['r', 0.18, 0.46, 0.23, -0.02],
    ['l', 0.4, 0.66, -0.23, 0.04],
    ['r', 3.52, 3.76, 0.18, -0.04],
    ['l', 3.78, 4.02, -0.17, 0.12],
  ],
  keys: [
    { t: 0, ...GUARD },
    { t: 0.24, c: [15, -6, 0], h: [14, -30, 0.44], w: [20, 46], s: 0.14, p: [0, -0.14, 0.01], look: 8 },
    { t: 0.66, ...UP, h: [7, 68, 0.57], w: [2, 91], s: 0.1, p: [0, 0.01, 0], look: -14 },
    { t: 1.05, ...UP, c: [-9, 2, 1], h: [6, 70, 0.585], w: [-1.5, 88], s: 0.07, p: [0.012, 0.015, 0], look: -19 },
    { t: 1.55, ...UP, c: [-11, -2, -1], h: [5, 72, 0.6], w: [2, 90.5], s: 0.04, p: [-0.012, 0.022, 0], look: -22 },
    { t: 2.05, ...UP, c: [-9, 1.5, 0.8], h: [6, 74, 0.61], w: [-1, 88], s: 0.02, p: [0.01, 0.028, 0], look: -21 },
    { t: 2.36, ...UP, c: [-12, 0, 0], h: [6, 75, 0.615], w: [1, 90], s: 0.01, p: [0, 0.032, 0], look: -25 },
    { t: 2.45, ...UP, c: [-6, 0, 0], h: [6, 71, 0.58], w: [0, 87], s: 0.02, p: [0, -0.02, 0], look: -17 },
    { t: 2.72, ...UP, c: [-13, 1, 0.5], h: [6, 74, 0.6], w: [-1, 91], s: 0.02, p: [0.005, 0.02, 0], look: -24 },
    { t: 3.04, ...UP, c: [-8, -2, 0], h: [7, 70, 0.57], w: [2, 88], s: 0.05, p: [0, 0.01, 0], look: -15 },
    { t: 3.48, c: [14, -7, 0], h: [18, -28, 0.45], w: [30, 34], s: 0.13, p: [0, -0.13, 0.01], look: 5 },
    { t: 3.8, c: [4, -8, 0], h: [20, -15, 0.44], w: [44, 58], s: 0.1, p: [0, -0.055, 0], look: 0 },
    { t: 4.2, ...GUARD },
  ],
};

// Spears of light out of the sky, an attack of its own: legs apart, the hammer thrust up and forwards in one hand, the other hand out
// towards the players. He thrusts it up again for every volley.
// calls: when he calls the first spear, and the last one before and after half health. Those between are spread evenly; how many there are
// is in brightmane.js. Each lands `falls` later. alarm: when the red warning is over, here while he still lifts the hammer.
const CALLS = [0.9, 2.9, 3.15],
  FALLS = 1.0,
  MOST = 25,
  BEAT = [0, 1, 2, 3, 4].map(i => 0.9 + i * 0.5),
  CALL = {
    c: [-7, -26, 0],
    h: [22, 54, 0.55],
    w: [2, 84],
    s: 0.04,
    p: [0, -0.06, 0.03],
    l: [-0.3, 1.06, 0.52],
    ld: [-0.05, 0.3, 0.95],
    look: -4,
    g: 0,
  },
  THRUST = { ...CALL, c: [-13, -30, 0], h: [20, 64, 0.6], w: [0, 90], p: [0, -0.02, 0.05], look: -12 };
const spears = {
  name: 'Sunspears',
  side: 'parryL',
  heavy: false,
  total: 4.8,
  aim: 0.8,
  alarm: 0.75,
  raised: 0.6,
  ...HURT.spears,
  calls: CALLS,
  falls: FALLS,
  shows: { from: 0.6, to: 3.95, f: [1, 0, 0] },
  hits: Array.from({ length: MOST }, (unused, i) => CALLS[0] + (i * (CALLS[2] - CALLS[0])) / (MOST - 1) + FALLS).map(time => ({
    at: +time.toFixed(3),
    end: +(time + 0.08).toFixed(3),
    by: 'r',
    ring: 1.2,
  })),
  go: [
    [0, 0],
    [1, 0],
  ],
  steps: [
    ['r', 0.14, 0.42, 0.26, -0.16],
    ['l', 0.4, 0.68, -0.24, 0.16],
    ['r', 4.16, 4.38, 0.18, -0.04],
    ['l', 4.4, 4.62, -0.17, 0.12],
  ],
  keys: [
    { t: 0, ...GUARD },
    { t: 0.28, c: [14, 8, 0], h: [4, -30, 0.44], w: [-14, 30], s: 0.12, p: [0, -0.13, 0], look: 6 },
    { t: 0.68, ...CALL },
    ...BEAT.flatMap(falls => [
      { t: falls - 0.06, ...CALL, h: [24, 50, 0.53], p: [0, -0.09, 0.02] },
      { t: falls + 0.1, ...THRUST },
      { t: falls + 0.34, ...CALL },
    ]),
    { t: 3.9, ...CALL, c: [-9, -24, 0] },
    { t: 4.24, c: [8, -14, 0], h: [22, -10, 0.45], w: [34, 48], s: 0.1, p: [0, -0.1, 0.01], g: 0.6, look: 2 },
    { t: 4.8, ...GUARD },
  ],
};

const fill = move => {
  let last = { ...GUARD };
  for (const key of move.keys) {
    for (const name in GUARD) if (!(name in key)) key[name] = last[name];
    last = key;
  }
  return move;
};
// Blocking, see boss-blocking.js. up: he holds the shaft across his body, a hand on either side, for as long as wards says. held: a blow
// has met it and pushes him back a little; he stays on guard and lowers it only when no further blow comes.
const ACROSS = { c: [7, 6, 0], h: [24, -6, 0.46], w: [72, 16], s: 0.16, p: [0, -0.09, -0.03], look: 0 };
const shaftup = {
  name: 'Raised shaft',
  side: 'parryL',
  calls: true,
  total: 1.1,
  aim: 0.74,
  wards: [0.1, 0.76],
  ...HURT.shaftup,
  hits: [{ at: 0.76, end: 0.77, by: 'none' }],
  go: [
    [0, 0],
    [1, 0],
  ],
  steps: [],
  keys: [
    { t: 0, ...GUARD },
    { t: 0.12, ...ACROSS },
    { t: 0.76, ...ACROSS, c: [7, 8, 0] },
    { t: 1.1, ...GUARD },
  ],
};
const shaftheld = {
  name: 'Blocked',
  side: 'parryL',
  calls: true,
  warded: true,
  total: 0.95,
  aim: 0.45,
  wards: [0, 0.45],
  ...HURT.shaftheld,
  hits: [{ at: 0.45, end: 0.46, by: 'none' }],
  go: [
    [0, 0],
    [1, 0],
  ],
  steps: [],
  keys: [
    { t: 0, ...GUARD, ...ACROSS },
    { t: 0.09, ...ACROSS, c: [-3, 8, 0], h: [24, -2, 0.38], p: [0, -0.13, -0.08], look: -4 },
    { t: 0.26, ...ACROSS },
    { t: 0.47, ...ACROSS },
    { t: 0.95, ...GUARD },
  ],
};
// Clarence, 30 Dec 2026: "Make his 3rd blow faster". It lands .30 s sooner than it was drawn.
export const PALADIN_MOVES = Object.fromEntries(
  Object.entries({
    swing,
    backswing,
    overhead: retimeMove(overhead, [[0.98, 0.68]]),
    uppercut,
    butt,
    charge,
    behind,
    behindL: other(behind),
    quake,
    whirl,
    light,
    spears,
    shaftup,
    shaftheld,
  }).map(([name, move]) => [
    name,
    fill({
      ...move,
      id: name,
      hits: move.hits.map(hit => ({ damage: move.damage, posture: move.posture, heavy: !!move.heavy, side: move.side, tall: 1.7, ...hit })),
      turns: name === 'behindL' ? 180 : move.turns || 0,
    }),
  ]),
);

// Kneeling, leaning on the hammer with its head on the floor.
const KNEEL = [
    ['l', 0.05, 0.33, -0.17, -0.3, 0.03],
    ['r', 0.24, 0.42, 0.18, 0.22],
  ],
  KNEELING = { p: [0, -0.3, 0.02], h: [20, -4, 0.52], w: [4, -23], s: 0, g: 0, l: [-0.24, 0.5, 0.34], ld: [0, -0.5, 0.86] };
export const PALADIN_CLIPS = Object.fromEntries(
  Object.entries({
    guard: { total: 1, keys: [{ t: 0, ...GUARD }] },
    recoil: {
      total: 0.85,
      steps: [
        ['r', 0.06, 0.26, 0.21, -0.3],
        ['l', 0.48, 0.66, -0.17, 0.12],
        ['r', 0.64, 0.82, 0.18, -0.04],
      ],
      keys: [
        { t: 0, ...GUARD },
        { t: 0.14, c: [-18, -20, 3], p: [0.02, -0.03, -0.1], h: [30, 28, 0.44], w: [62, 102], s: 0.05, look: -6 },
        { t: 0.34, c: [-13, -24, 4], p: [0.03, -0.08, -0.12], h: [38, 10, 0.42], w: [88, 84], s: 0.08, look: -2 },
        { t: 0.85, ...GUARD },
      ],
    },
    stagger: {
      total: 3.0,
      steps: [...KNEEL, ['l', 2.52, 2.8, -0.17, 0.12], ['r', 2.76, 2.96, 0.18, -0.04]],
      keys: [
        { t: 0, ...GUARD, c: [-16, 10, 0] },
        { t: 0.38, ...KNEELING, c: [24, 6, 3], look: 16 },
        { t: 0.6, ...KNEELING, c: [18, 4, 2], look: 12 },
        { t: 1.2, ...KNEELING, c: [25, -3, -3], look: 20 },
        { t: 2.0, ...KNEELING, c: [20, 3, 2], look: 16 },
        { t: 2.5, ...KNEELING, c: [25, 0, 0], look: 14 },
        { t: 3.0, ...GUARD },
      ],
    },
    // A critical strike. He begins on his knee; feet: where they stand then. Until .35 the weapon is in him: he holds himself up on the
    // hammer, its head on one spot, and is folded over it.
    // Then it is torn out, he is thrown back, and catches himself on the hammer again. boss-view.js adds the pull of each weapon.
    struck: {
      total: 1.5,
      feet: { r: [0.18, 0, 0.22], l: [-0.17, 0.03, -0.3] },
      steps: [
        ['r', 0.36, 0.54, 0.23, -0.24],
        ['l', 0.58, 0.8, -0.22, -0.04],
        ['l', 1.0, 1.2, -0.17, 0.12],
        ['r', 1.16, 1.4, 0.18, -0.04],
      ],
      keys: [
        { t: 0, ...GUARD, ...KNEELING, c: [25, 0, 0], look: 14 },
        { t: 0.08, c: [20, 3, 2], p: [0, -0.3, -0.01], h: [20, -4, 0.57], w: [3, -24], look: 18 },
        {
          t: 0.22,
          c: [32, -3, -2],
          p: [0, -0.28, 0.045],
          h: [19, 2, 0.42],
          w: [7, -25],
          l: [-0.1, 0.72, 0.3],
          ld: [0.5, 0.1, 0.86],
          look: -10,
        },
        { t: 0.35, c: [37, -6, -3], p: [0.01, -0.27, 0.06], h: [18, -12, 0.47], w: [4, -20], look: -22 },
        {
          t: 0.5,
          c: [-27, -24, 9],
          p: [0.02, -0.15, -0.17],
          h: [44, -2, 0.46],
          w: [74, 24],
          l: [-0.6, 0.86, 0.02],
          ld: [-0.7, 0.55, -0.3],
          look: -26,
        },
        { t: 0.64, c: [-20, -31, 8], p: [0.04, -0.16, -0.18], h: [42, -18, 0.48], w: [58, 2], look: -6 },
        {
          t: 0.84,
          c: [14, -14, 6],
          p: [0.05, -0.17, -0.03],
          h: [24, -37, 0.31],
          w: [18, -15],
          l: [-0.44, 0.52, 0.26],
          ld: [-0.3, -0.3, 0.9],
          look: 10,
        },
        { t: 1.02, c: [19, -8, 4], p: [0.04, -0.16, 0.01], h: [38, -42, 0.33], w: [18, -15], look: 12 },
        { t: 1.22, c: [10, -8, 1], p: [0.01, -0.08, 0], h: [22, -16, 0.44], w: [36, 22], g: 0.3, look: 2 },
        { t: 1.5, ...GUARD },
      ],
    },
    // shows: holds the head this way from and to these times. In the vow its two faces point to his left and right, so that its long side
    // is what the player sees
    // half his health gone: he goes down on one knee over his hammer, then rises and lifts it with one hand, fist on his heart (burst)
    ignite: {
      total: 2.4,
      burst: 0.75,
      shows: { from: 0.7, to: 1.9, f: [1, 0, 0] },
      steps: [
        ...KNEEL,
        ['l', 0.46, 0.72, -0.24, 0.04],
        ['r', 0.58, 0.8, 0.24, 0.02],
        ['l', 1.92, 2.12, -0.17, 0.12],
        ['r', 2.12, 2.32, 0.18, -0.04],
      ],
      keys: [
        { t: 0, ...GUARD },
        { t: 0.3, ...KNEELING, c: [23, 0, 0], look: 20 },
        { t: 0.43, ...KNEELING, c: [25, 1, 0], p: [0, -0.31, 0.02], w: [5, -25], look: 23 },
        { t: 0.6, c: [8, -6, 0], p: [0, -0.12, 0.02], h: [32, 16, 0.52], w: [38, 24], look: 4 },
        {
          t: 0.77,
          c: [-15, -10, 0],
          p: [0, 0.03, 0],
          h: [40, 65, 0.57],
          w: [80, 90],
          s: 0,
          l: [-0.06, 0.88, 0.28],
          ld: [0.5, 0.5, 0.6],
          g: 0,
          look: -20,
        },
        { t: 0.95, c: [-11, -9, 0], p: [0, 0.01, 0], h: [40, 62, 0.55], w: [82, 86], look: -17 },
        { t: 1.35, c: [-14, -8, 1], p: [0, 0.02, 0], look: -21 },
        { t: 1.85, c: [-12, -10, 0], h: [40, 64, 0.56], w: [84, 87], look: -18 },
        { t: 2.4, ...GUARD },
      ],
    },
    defeat: {
      total: 2.4,
      steps: [
        ['r', 0.1, 0.3, 0.2, -0.14],
        ['l', 0.36, 0.72, -0.18, -0.26, 0.02],
        ['r', 0.6, 0.92, 0.18, -0.22, 0.02],
        ['l', 1.4, 1.72, -0.18, -0.36, 0.05],
        ['r', 1.42, 1.76, 0.18, -0.36, 0.05],
      ],
      keys: [
        { t: 0, ...GUARD },
        {
          t: 0.25,
          c: [-14, 8, 4],
          p: [0, -0.04, -0.06],
          h: [62, 4, 0.46],
          w: [112, 34],
          l: [-0.6, 0.96, 0.0],
          ld: [-0.7, 0.6, -0.3],
          g: 0,
          look: -12,
        },
        {
          t: 0.9,
          p: [0, -0.36, 0.02],
          c: [14, 4, 2],
          h: [56, -50, 0.55],
          w: [42, 3],
          l: [-0.46, 0.42, 0.28],
          ld: [-0.55, -0.28, 0.78],
          look: 14,
        },
        { t: 1.3, p: [0, -0.35, 0.03], c: [20, 0, -2], look: 20 },
        {
          t: 1.75,
          p: [0, -0.42, 0.16],
          c: [84, 0, 0],
          h: [68, -4, 0.56],
          w: [40, 1],
          l: [-0.56, 0.2, 0.8],
          ld: [-0.62, -0.08, 0.78],
          look: -24,
        },
        { t: 2.4, p: [0, -0.42, 0.16], c: [85, 0, 0], look: -24 },
      ],
    },
    // the players are beaten: he plants the hammer and bows his head
    victory: {
      total: 1.4,
      keys: [
        { t: 0, ...GUARD },
        { t: 0.35, c: [-7, -6, 0], h: [10, 26, 0.44], w: [30, 60], look: -4 },
        { t: 0.75, c: [4, 0, 0], h: [8, 14, 0.46], w: [60, -60], look: 4 },
        { t: 1.0, c: [2, 0, 0], h: [8, 20, 0.47], w: [60, -88], look: 4 },
        { t: 1.4, c: [9, 0, 0], h: [8, 20, 0.47], w: [60, -88], look: 16 },
      ],
    },
  }).map(([name, move]) => [name, fill(move)]),
);

// ---------- sampling ----------
// Every clip is worked out once, 120 times a second: through the keys, then rounded off, so that nothing starts or stops from one moment to
// the next except where the hammer meets the ground.
// Hips and chest run ahead of the hands. When the hammer hits the ground only the hammer and the hands stop; the body goes on down.
const TURN = 1 / 120,
  SOFT = 0.03,
  LEAD = { p: 0.06, c: 0.05 },
  HARD = ['h', 'w', 's'],
  baked = new WeakMap();
function bake(clip) {
  const keys = clip.keys,
    count = Math.max(1, Math.round(clip.total / TURN)),
    wide = Math.ceil((2.6 * SOFT) / TURN),
    bell = Array.from({ length: wide + 1 }, (unused, i) => Math.exp(-0.5 * ((i * TURN) / SOFT) ** 2)),
    out = {};
  for (const name in GUARD) {
    const size = Array.isArray(GUARD[name]) ? GUARD[name].length : 0,
      stops = HARD.includes(name) ? clip.stops || [] : [],
      hard = key => key && stops.some(stop => Math.abs(stop - key.t) < 1e-6);
    const at = (time, axis) => {
      const get = key => (axis < 0 ? key[name] : key[name][axis]);
      if (time <= keys[0].t || keys.length === 1) return get(keys[0]);
      if (time >= keys.at(-1).t) return get(keys.at(-1));
      let i = 1;
      while (keys[i].t < time) i++;
      const earlier = keys[i - 2],
        before = keys[i - 1],
        after = keys[i];
      if (hard(after)) {
        const hit = after.t - before.t,
          slope = (get(after) - get(before)) / hit,
          pose = (get(before) - get(earlier)) / (before.t - earlier.t),
          slopeStart = pose * slope > 0 ? (2 * pose * slope) / (pose + slope) : 0,
          slopeEnd = Math.abs(slopeStart) < Math.abs(slope) ? 1.6 * slope - 0.6 * slopeStart : slope,
          share = (time - before.t) / hit,
          squared = share * share,
          cubed = squared * share;
        return (
          get(before) * (2 * cubed - 3 * squared + 1) +
          hit * slopeStart * (cubed - 2 * squared + share) +
          get(after) * (3 * squared - 2 * cubed) +
          hit * slopeEnd * (cubed - squared)
        );
      } // still gaining speed as it lands
      return smoothBetween(time, hard(before) ? null : earlier, before, after, keys[i + 1], get);
    };
    const one = axis => {
      const raw = new Float64Array(count + 1),
        res = new Float64Array(count + 1),
        lead = LEAD[name] || 0;
      for (let i = 0; i <= count; i++) raw[i] = at(i * TURN + lead * Math.min(1, (i * TURN) / 0.15), axis);
      for (let i = 0; i <= count; i++) {
        let sum = 0,
          weight = 0,
          move = Math.min(wide, i, count - i);
        for (const stop of stops) move = Math.min(move, Math.max(0, Math.floor(Math.abs(i - stop / TURN) + 1e-6)));
        for (let pose = -move; pose <= move; pose++) {
          const bellWeight = bell[Math.abs(pose)];
          sum += raw[i + pose] * bellWeight;
          weight += bellWeight;
        }
        res[i] = sum / weight;
      }
      return res;
    };
    out[name] = size ? Array.from({ length: size }, (unused, index) => one(index)) : one(-1);
  }
  // The hips turn less than the chest and before it. What hangs loose, the cape and the long hair, comes after: trail is how far it is
  // behind the chest's bend, turn and lean.
  const at = (values, time) => {
      const x = Math.max(0, Math.min(count, time / TURN)),
        i = Math.floor(x),
        next = Math.min(count, i + 1);
      return values[i] + (values[next] - values[i]) * (x - i);
    },
    soon = (values, time, distance) => at(values, time + distance * Math.min(1, time / 0.15)),
    most = (x, move) => move * Math.tanh(x / move),
    all = action => Array.from({ length: count + 1 }, (unused, i) => action(i * TURN));
  const past = (values, time) => {
    let sum = 0;
    for (let scale = 1; scale <= 8; scale++) sum += at(values, time - scale * 0.025);
    return sum / 8 - at(values, time);
  };
  out.hips = [all(time => 0.35 * soon(out.c[0], time, 0.05)), all(time => 0.58 * soon(out.c[1], time, 0.09))];
  out.trail = [
    all(time => most(past(out.c[0], time), 22)),
    all(time => most(past(out.c[1], time) + past(out.spin, time), 38)),
    all(time => most(past(out.c[2], time), 12)),
  ];
  return { n: count, out };
}
// How far the body has travelled at t, at a fighter's size. far: as in the fight, 1 is as drawn. In a turn to someone behind him he goes
// backwards, seen from where he began.
const gone = (clip, time, far) =>
  clip.go ? ((valueAlong(clip.go, time) * far) / BODY_SCALE) * (Math.abs(clip.turns) === 180 ? -1 : 1) : 0;
// On the floor a foot stays on its spot, and keeps its direction, while the body moves and turns over it.
function foot(clip, time, index, far, turn) {
  const home = clip.feet?.[index] || (index === 'r' ? GUARD.fr : GUARD.fl),
    floor = (x, z, share) => {
      const angle = turn(share) * RADIANS_PER_DEGREE,
        cos = Math.cos(angle),
        sin = Math.sin(angle);
      return [x * cos - z * sin, z * cos + x * sin + gone(clip, share, far), turn(share)];
    };
  let at = floor(home[0], home[2], 0),
    y = home[1];
  for (const [fighter, start, end, toeX, targetZ, toeY = 0, lift = 0] of clip.steps) {
    if (fighter !== index || time <= start) continue;
    const to = floor(toeX, targetZ, end),
      share = Math.min(1, (time - start) / (end - start)),
      edge = share * share * share * (share * (6 * share - 15) + 10),
      from = at;
    at = from.map((value, axis) => value + (to[axis] - value) * edge);
    y =
      y +
      (toeY - y) * edge +
      (share < 1
        ? Math.sin(Math.PI * share) ** 1.5 * Math.max(lift, Math.min(0.09, 0.045 + 0.1 * Math.hypot(to[0] - from[0], to[1] - from[1])))
        : 0);
  }
  const angle = -turn(time) * RADIANS_PER_DEGREE,
    cos = Math.cos(angle),
    sin = Math.sin(angle),
    z = at[1] - gone(clip, time, far);
  return [[at[0] * cos - z * sin, y, z * cos + at[0] * sin], at[2] - turn(time)];
}
function posed(clip, time, far = 1) {
  let before = baked.get(clip);
  if (!before) baked.set(clip, (before = bake(clip)));
  const read = (earlier, time) => {
      const share = Math.max(0, Math.min(before.n, time / TURN)),
        i = Math.floor(share),
        axis = Math.min(before.n, i + 1);
      return earlier[i] + (earlier[axis] - earlier[i]) * (share - i);
    },
    pose = {};
  for (const name in before.out)
    pose[name] = Array.isArray(before.out[name]) ? before.out[name].map(earlier => read(earlier, time)) : read(before.out[name], time);
  pose.led = ruleShareAt(clip, time);
  pose.low = levelRuleCounts(clip);
  pose.rests = rightHandRests(clip);
  pose.up = 0;
  pose.toes = [0, 0];
  if (clip.steps)
    for (const [i, name] of [
      [0, 'r'],
      [1, 'l'],
    ])
      [pose['f' + name], pose.toes[i]] = foot(clip, time, name, far, share => read(before.out.spin, share));
  if (clip.trembles) {
    const [from, to, much, often] = clip.trembles,
      share = (time - from) / (to - from);
    if (share > 0 && share < 1) pose.w[0] += much * 4 * share * (1 - share) * Math.sin((time - from) * often * 2 * Math.PI);
  }
  return hands(pose);
}
// From angles to places: r, the right hand, and rd, where the hammer points.
function hands(pose) {
  const chest = trunk(pose).chest,
    way = directionTo(pose.h[0], pose.h[1]);
  pose.r = addVectors(pointOnBone(chest, [0, BODY_SIZES.shoulder[1] - BODY_SIZES.spine - 0.04, 0]), way, pose.h[2]);
  pose.rd = directionTo(...pose.w);
  pose.ld = unit(pose.ld);
  return pose;
}
// The hammer has a flat face at both ends of its head, and blows land with one of them: during a hit a face points the way the head is
// moving.
// Before and after, the shaft turns in his fists by the shortest way, which is never more than a quarter turn, because either face will do.
const FRONT = [-0.33, 0.55, -0.3],
  tracks = new WeakMap();
function turnHead(clip) {
  const count = Math.max(1, Math.round(clip.total / TURN)),
    at = i => Math.min(clip.total, i * TURN),
    heads = [],
    points = [],
    angles = [],
    base = [],
    want = [];
  for (let i = 0; i <= count; i++) {
    const pose = posed(clip, at(i)),
      stick_r = bossBones({ ...pose, f: FRONT }).stick_r,
      whole = boneFrame([0, 0, 0], 0, pose.spin, 0);
    heads.push(pose);
    points.push(addVectors(stick_r.at, stick_r.y, BODY_SIZES.mallow - pose.s));
    angles.push(whole);
    points[i] = addVectors(points[i], [0, 0, 1], clip.go ? valueAlong(clip.go, at(i)) / BODY_SCALE : 0);
    base.push(perpendicularTo(i ? base[i - 1] : FRONT, pose.rd));
  }
  const speed = i => {
      const before = Math.max(0, i - 1),
        after = Math.min(count, i + 1),
        value = sub(points[after], points[before]).map(x => x / ((after - before) * TURN)),
        turned = angles[i];
      return [dot(value, turned.x), dot(value, turned.y), dot(value, turned.z)];
    },
    turnTo = (i, z) => {
      const x = crossProduct(heads[i].rd, base[i]);
      return Math.atan2(dot(z, x), dot(z, base[i]));
    };
  // the same turn, or half a turn further, whichever is closest to b
  const near = (one, other) => one + Math.PI * Math.round((other - one) / Math.PI);
  let last = 0;
  const blows = (clip.raised ? [] : clip.hits || []).map(hit => [
    Math.max(0, Math.round((hit.at - 0.06) / TURN)),
    Math.min(count, Math.round(hit.end / TURN)),
  ]);
  if (clip.dizzy) blows.splice(0, blows.length, [blows[0][0], blows.at(-1)[1]]); // the whirl is one long blow
  // One face for the whole blow, the one that suits the fastest part of it best, and it is in place a while before.
  for (const [before, after] of blows) {
    let sumCos = 0,
      sumSin = 0;
    for (let i = before; i <= after; i++) {
      const value = speed(i),
        y = heads[i].rd,
        flat = sub(
          value,
          y.map(pose => pose * dot(value, y)),
        ),
        length = len(flat),
        turned = turnTo(i, flat);
      sumCos += length ** 4 * Math.cos(2 * turned);
      sumSin += length ** 4 * Math.sin(2 * turned);
    }
    last = near(Math.atan2(sumSin, sumCos) / 2, last);
    for (let i = Math.max(0, before - Math.round(0.08 / TURN)); i <= after; i++) want[i] = last;
  }
  if (clip.shows)
    for (let i = Math.round(clip.shows.from / TURN); i <= Math.round(clip.shows.to / TURN); i++)
      want[i] = last = near(turnTo(i, perpendicularTo(clip.shows.f, heads[i].rd)), last);
  const keys = want.map((angle, i) => [i, angle]).filter(key => key),
    free = clip.chain ? Math.round(clip.chain / TURN) : 0;
  if (!keys.length) keys.push([0, 0]);
  if (keys[0][0] > 0) keys.unshift([0, 0]);
  const end = keys.at(-1);
  if (end[0] < count) {
    if (free > end[0]) keys.push([free, end[1]]);
    keys.push([count, near(turnTo(count, perpendicularTo(FRONT, heads[count].rd)), end[1])]);
  }
  let keyNo = 0;
  return heads.map((head, i) => {
    while (keyNo < keys.length - 2 && keys[keyNo + 1][0] <= i) keyNo++;
    const [start, fromTurn] = keys[keyNo],
      [end, toTurn] = keys[Math.min(keyNo + 1, keys.length - 1)],
      turned =
        end > start
          ? fromTurn + (toTurn - fromTurn) * (end - start > 2 ? easeInOut((i - start) / (end - start)) : (i - start) / (end - start))
          : fromTurn,
      x = crossProduct(head.rd, base[i]);
    return addVectors(
      base[i].map(part => part * Math.cos(turned)),
      x,
      Math.sin(turned),
    );
  });
}
export function bossPose(clip, time, far = 1) {
  const pose = posed(clip, time, far);
  let footing = tracks.get(clip);
  if (!footing) tracks.set(clip, (footing = turnHead(clip)));
  const share = Math.max(0, Math.min(footing.length - 1, time / TURN)),
    i = Math.floor(share),
    before = footing[i],
    after = footing[Math.min(footing.length - 1, i + 1)];
  pose.f = perpendicularTo(addVectors(before, sub(after, before), share - i), pose.rd);
  return pose;
}
export const mixBossPoses = (from, to, share) => {
  const pose = {};
  if (dot(from.f, to.f) < 0) to = { ...to, f: to.f.map(value => -value) };
  for (const name in from)
    pose[name] = Array.isArray(from[name])
      ? from[name].map((x, index) => x + (to[name][index] - x) * share)
      : from[name] + (to[name] - from[name]) * share;
  pose.rd = swung(unit(from.rd), unit(to.rd), share);
  pose.ld = swung(unit(from.ld), unit(to.ld), share);
  return pose;
};
// From one direction to another the way a swing goes, not straight through his body.
const swung = (from, to, scale) => {
  const angle = Math.acos(Math.max(-1, Math.min(1, dot(from, to))));
  if (angle < 0.01) return unit(addVectors(from, sub(to, from), scale));
  let count = crossProduct(from, to);
  count = len(count) < 0.02 ? [0, 1, 0] : unit(count);
  return unit(
    addVectors(
      from.map(value => value * Math.cos(angle * scale)),
      crossProduct(count, from),
      Math.sin(angle * scale),
    ),
  );
};
// Heavy steps. phase 0..1 is one step with each foot; f and s are -1..1, how much of it goes forwards and to the right.
export const STRIDE_LENGTH = { cycle: 1.3, speed: 2.6 };
export function bossWalk(phase, ahead, aside, strength) {
  const pose = bossPose(PALADIN_CLIPS.guard, 0),
    foot = phaseNow => {
      phaseNow = ((phaseNow % 1) + 1) % 1;
      return phaseNow < 0.6
        ? [0.5 - phaseNow / 0.6, 0]
        : [-0.5 + (phaseNow - 0.6) / 0.4, Math.sin(((phaseNow - 0.6) / 0.4) * Math.PI) * 0.12];
    },
    stride = 0.36 * strength,
    right = foot(phase),
    left = foot(phase + 0.5),
    sway = Math.sin(phase * 2 * Math.PI),
    late = Math.sin(phase * 2 * Math.PI - 0.7);
  const wide = (x, y) => x + (y - x) * strength;
  pose.fr = [0.18 + right[0] * stride * aside, right[1] * strength, wide(-0.04, 0.02) + right[0] * stride * ahead * 1.5];
  pose.fl = [-0.17 + left[0] * stride * aside, left[1] * strength, wide(0.12, 0.02) + left[0] * stride * ahead * 1.5];
  pose.p = [0.04 * sway * strength, -0.04 - 0.01 * strength + 0.025 * strength * Math.cos(phase * 4 * Math.PI), 0];
  pose.c = [5 + (1 + 4 * Math.max(0, ahead)) * strength, -8 + 8 * sway * strength, -4 * sway * strength];
  pose.hips = [pose.c[0] * 0.35, -4.6 + 7 * Math.sin(phase * 2 * Math.PI + 0.5) * strength];
  pose.trail = [-3 * strength * Math.max(0, ahead), -5 * late * strength, 3 * late * strength];
  pose.h = [pose.h[0] + 4 * late * strength, pose.h[1] + 2 * late * strength, pose.h[2]];
  pose.w = [pose.w[0] + 5 * late * strength, pose.w[1] - 4 * Math.cos(phase * 4 * Math.PI - 1) * strength];
  return hands(pose);
}

// ---------- skeleton ----------
// Bones as [right, up, forward] columns: { at, x, y, z }, all still at a fighter's size and from his own middle on the floor.
// x points right, y up along the part (for arms, legs and sticks: from the joint outwards), z forwards.
// Both hands on one shaft: moves the hammer as little as needed for both arms to reach it.
function hold(pose, frames) {
  const body = BODY_SIZES,
    hilt = holdHilt(body, pose, frames, GRIP_POINTS + pose.s, Math.abs(body.upper - body.fore) + 0.12, 24);
  return { ...hilt, ld: unit(addVectors(pose.ld, sub(hilt.rd, pose.ld), pose.g)) };
}
// Hips and chest of a pose, before he is lifted or turned.
function trunk(pose) {
  const [pitch, yaw, roll] = pose.c,
    pelvis = boneFrame([pose.p[0], BODY_SIZES.hip + pose.p[1], pose.p[2]], ...pose.hips, roll * 0.4);
  return { pelvis, chest: boneFrame(pointOnBone(pelvis, [0, BODY_SIZES.spine - BODY_SIZES.hip, 0]), pitch, yaw, roll) };
}
export function bossBones(pose) {
  const result = {},
    [pitch, yaw, roll] = pose.c,
    body = BODY_SIZES,
    whole = boneFrame([0, pose.up, 0], 0, pose.spin, 0),
    toWorld = point => pointOnBone(whole, point),
    turnToWorld = point => sub(pointOnBone(whole, point), whole.at);
  const frames = trunk(pose);
  frames.head = boneFrame(pointOnBone(frames.chest, [0, body.neck - body.spine, 0]), pitch * 0.35 + pose.look, yaw * 0.25, roll * 0.5);
  const hands = hold(pose, frames);
  for (const [side, sign] of [
    ['r', 1],
    ['l', -1],
  ]) {
    const { hand } = placeArm(
      frames,
      side,
      shoulderPoint(body, frames.chest, sign),
      hands[side],
      body.upper,
      body.fore,
      elbowPole(frames.chest, sign, 0),
      true,
    );
    frames['stick_' + side] = frameAlong(hand, hands[side + 'd'], Math.abs(hands[side + 'd'][1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]);
    const fighter = pose['f' + side],
      hip = pointOnBone(frames.pelvis, [body.hipX * sign, 0, 0]),
      [knee, ankle] = bendJoint(hip, [fighter[0], fighter[1] + body.ankle, fighter[2]], body.thigh, body.shin, [sign * 0.25, 0, 1]);
    frames['thigh_' + side] = frameAlong(hip, sub(knee, hip), [0, 0, 1]);
    frames['shin_' + side] = frameAlong(knee, sub(ankle, knee), [0, 0, 1]);
    frames['foot_' + side] = boneFrame(ankle, Math.min(50, fighter[1] * 160), -sign * 8 + (pose.toes ? pose.toes[sign > 0 ? 0 : 1] : 0), 0);
  }
  const [first, second, third] = pose.trail || [0, 0, 0];
  frames.cape = boneFrame(
    pointOnBone(frames.chest, [0, 0.24, -0.21]),
    pitch + Math.max(-4, first) * 0.8 - Math.abs(second) * 0.25,
    yaw + second * 0.6,
    roll - second * 0.35 + third,
  );
  frames.hair = boneFrame(
    pointOnBone(frames.head, [0, 0.3, -0.12]),
    pitch * 0.35 + pose.look + Math.max(-3, first) * 0.6 - Math.abs(second) * 0.18,
    yaw * 0.25 + second * 0.35,
    roll * 0.5 - second * 0.4 + third,
  ); // hang loose
  const y = frames.stick_r.y,
    z = perpendicularTo(pose.f, y);
  // turns in his fist, so it has a bone of its own
  frames.hammer = { at: addVectors(frames.stick_r.at, y, -pose.s), y, z, x: crossProduct(y, z) };
  for (const sign in frames) {
    const frame = frames[sign];
    result[sign] = { at: toWorld(frame.at), x: turnToWorld(frame.x), y: turnToWorld(frame.y), z: turnToWorld(frame.z) };
  }
  return result;
}
// Where the sticks are, in real metres: [fist, middle of the marshmallow] for each hand. This is what hits.
export function weaponLines(pose) {
  const bones = bossBones(pose),
    hammer = bones.hammer;
  return { r: [bones.stick_r.at, addVectors(hammer.at, hammer.y, BODY_SIZES.mallow)].map(list => list.map(x => x * BODY_SCALE)) };
}
// Where the head of the hammer meets the player, see hitsOfMoves.
export const HIT_PLACES = hitsOfMoves(
  Object.entries(PALADIN_MOVES).filter(([, paladinMove]) => !paladinMove.hits[0].ring && paladinMove.hits[0].by !== 'none'),
  (move, time) => weaponLines(bossPose(move, time)).r[1],
);
// How far the left fist is from its place on the shaft, for poses with both hands on it. Should stay near zero.
export const attackStretch = pose => {
  if (pose.g < 0.99) return 0;
  const bones = bossBones(pose),
    stick_r = bones.stick_r;
  return len(sub(bones.stick_l.at, addVectors(stick_r.at, stick_r.y, -GRIP_POINTS - pose.s)));
};
