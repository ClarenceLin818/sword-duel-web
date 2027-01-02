// The Shogun: a warlord half as tall again as a fighter, with one katana, and after half health with a short sword made of his own blood in
// the other hand. His size, moves and skeleton.
// No drawing and no rules here, only numbers. Same layout as brightmane-moves.js. Poses are drawn at a fighter's size and grown by
// BODY_SCALE.
// Metres, seconds, degrees; [right, up, forward].
import {
  RADIANS_PER_DEGREE,
  addVectors,
  crossProduct,
  perpendicularTo,
  directionTo,
  boneFrame,
  pointOnBone,
  frameAlong,
  shoulderPoint,
  placeLegs,
  placeArm,
  easeInOut,
  smoothBetween,
  valueAlong,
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
const HURT = attackNumbersOf('shogun'); // damage and posture of every attack
export const BODY_SCALE = 1.5;
export const BODY_SIZES = {
  hip: 0.57,
  spine: 0.67,
  shoulder: [0.27, 1.05, 0],
  neck: 1.13,
  upper: 0.31,
  fore: 0.31,
  thigh: 0.28,
  shin: 0.25,
  hipX: 0.115,
  ankle: 0.06,
  stick: 0.98,
  mallow: 0.7,
  thick: 0.07,
  short: 0.6,
};
export const GRIP_POINTS = WEAPON_VARIANTS.katana.grip; // the left hand is this far below the right one on the hilt
// the scabbard at his left hip, from his hips: where its mouth is, which way the hilt points when the sword is in it, and how far he can
// pull it back
const SAYA = { mouth: [-0.205, 0.055, 0.13], way: [0.26, 0.3, 0.92], guard: 0.085, pull: 0.17 };

// What a key says. p: his hips. c: chest: [bent forward, right shoulder forward, leaning right]. h: the right hand, seen from between his
// shoulders: [degrees to his right, degrees up, metres]; w: his sword: [degrees to his right, degrees up], up past 90 is over his back. k,
// b: the same for the left hand and the short sword.
// g: 1 = the left hand holds the katana too. s: 1 = the left hand is on the scabbard. m: 1 = the right hand is on the line of the scabbard,
// n: how far the blade is in it then. y: how far the scabbard is pulled back. d: how much of the blood sword there is. The feet are in
// steps, not here.
const GUARD = {
  p: [0, -0.045, 0],
  c: [4, -6, 0],
  h: [4, -35, 0.5],
  w: [-3, 30],
  k: [-30, -30, 0.44],
  b: [0, 20],
  g: 1,
  s: 0,
  m: 0,
  n: 0,
  y: 0,
  d: 0,
  look: 0,
  spin: 0,
}; // chudan: the point at the player's eyes
const HIGH_GUARD = {
  ...GUARD,
  p: [0, -0.05, 0],
  c: [2, 0, 0],
  h: [23, -24, 0.5],
  w: [-9, 24],
  k: [-21, -25, 0.53],
  b: [9, 14],
  g: 0,
  d: 1,
}; // the same with two swords: both points at the throat
const FEET = { r: [0.11, 0, 0.17], l: [-0.11, 0, -0.15] },
  FEET2 = { r: [0.15, 0, 0.08], l: [-0.15, 0, -0.06] };
// Stances that cuts begin and end in: each cut ends where the next one starts.
const HASSO = { c: [-1, -36, 3], h: [30, 14, 0.33], w: [18, 110], p: [0, -0.05, -0.05] }; // hilt beside his cheek
// low on his left, the blade hidden behind him
const WAKI = { c: [12, 34, -5], h: [-40, -44, 0.46], w: [-128, -24], p: [0.02, -0.11, 0.05] };
const JODAN = { c: [-7, -20, 3], h: [14, 48, 0.43], w: [24, 130], p: [0, -0.02, -0.02] }; // over his head
const GEDAN = { c: [20, 3, 0], h: [0, -47, 0.5], w: [0, -25], p: [0, -0.15, 0.08] }; // the point at knee height
const step = (fighter, before, after, x, z, y = 0, lift = 0) => [fighter, before, after, x, z, y, lift];
// Running steps from a to b, n of them, first foot f.
const run = (before, after, count, fighter = 'r', z = 0.3) =>
  Array.from({ length: count }, (unused, i) => {
    const way = (after - before) / count,
      right = (i % 2 === 0) === (fighter === 'r');
    return step(right ? 'r' : 'l', before + i * way - (i ? 0.02 : 0), before + (i + 1) * way, right ? 0.1 : -0.1, z, 0, 0.11);
  });
const home = (before, two, distance = 0.2) => {
  const fighters = two ? FEET2 : FEET;
  return [
    step('r', before, before + distance, fighters.r[0], fighters.r[2]),
    step('l', before + distance * 0.7, before + distance * 1.7, fighters.l[0], fighters.l[2]),
  ];
}; // back into his stance
// far: how much further or nearer than the player he may step before a blow, in metres. reach: how far from the player he wants to be when
// it lands.
const near = [-0.25, 2.6];

// ---------- one sword ----------
const kesa = {
  name: 'Shoulder cut',
  side: 'parryL',
  total: 1.14,
  aim: 0.42,
  chain: 0.64,
  ...HURT.kesa,
  leap: near,
  hits: [{ at: 0.5, end: 0.58, by: 'r' }],
  go: [
    [0.14, 0],
    [0.49, 1],
  ],
  steps: [step('l', 0.1, 0.28, -0.12, 0.2), step('r', 0.26, 0.48, 0.12, 0.3), step('l', 0.44, 0.64, -0.13, -0.18), ...home(0.78)],
  keys: [
    { t: 0, ...GUARD },
    { t: 0.2, c: [2, -24, 3], h: [24, 4, 0.36], w: [16, 82], p: [0, -0.05, -0.04] },
    { t: 0.36, ...HASSO },
    { t: 0.43, c: [2, -28, 2], h: [25, 10, 0.42], w: [15, 92], p: [0, -0.07, 0] },
    { t: 0.5, c: [9, -2, 0], h: [4, -12, 0.58], w: [5, 8], p: [0, -0.11, 0.07] },
    { t: 0.56, c: [13, 20, -3], h: [-18, -32, 0.55], w: [-46, -30], p: [0.01, -0.12, 0.07] },
    { t: 0.66, ...WAKI },
    { t: 0.88, c: [9, 14, -2], h: [-18, -42, 0.47], w: [-60, 2], p: [0, -0.08, 0.02] },
    { t: 1.14, ...GUARD },
  ],
};
// The same out of a high stance on his right, for the middle of a string.
const kesa2 = {
  ...kesa,
  total: 0.96,
  aim: 0.2,
  chain: 0.44,
  leap: [-0.25, 1.4],
  feet: { r: [0.12, 0, 0.22], l: [-0.13, 0, -0.16] },
  hits: [{ at: 0.3, end: 0.38, by: 'r' }],
  go: [
    [0.06, 0],
    [0.28, 1],
  ],
  steps: [step('l', 0.02, 0.16, -0.12, 0.1), step('r', 0.12, 0.28, 0.12, 0.3), step('l', 0.26, 0.42, -0.13, -0.18), ...home(0.6)],
  keys: [
    { t: 0, ...GUARD, c: [0, -34, 3], h: [42, -6, 0.48], w: [100, 24], p: [0, -0.08, 0.02] },
    { t: 0.13, ...HASSO },
    { t: 0.23, c: [2, -28, 2], h: [25, 10, 0.42], w: [15, 94], p: [0, -0.07, 0] },
    { t: 0.3, c: [9, -2, 0], h: [4, -12, 0.58], w: [5, 8], p: [0, -0.11, 0.07] },
    { t: 0.36, c: [13, 20, -3], h: [-18, -32, 0.55], w: [-46, -30], p: [0.01, -0.12, 0.07] },
    { t: 0.46, ...WAKI },
    { t: 0.7, c: [9, 14, -2], h: [-18, -42, 0.47], w: [-60, 2], p: [0, -0.08, 0.02] },
    { t: 0.96, ...GUARD },
  ],
};
const rise = {
  name: 'Rising return',
  side: 'parryR',
  total: 1.0,
  aim: 0.18,
  chain: 0.46,
  ...HURT.rise,
  leap: [-0.25, 1.3],
  feet: { r: [0.12, 0, 0.28], l: [-0.13, 0, -0.18] },
  hits: [{ at: 0.28, end: 0.36, by: 'r' }],
  go: [
    [0.06, 0],
    [0.27, 1],
  ],
  steps: [step('l', 0.03, 0.17, -0.12, 0.06), step('r', 0.13, 0.28, 0.12, 0.28), step('l', 0.28, 0.44, -0.12, -0.16), ...home(0.62)],
  keys: [
    { t: 0, ...GUARD, ...WAKI },
    { t: 0.12, c: [12, 38, -5], h: [-43, -45, 0.45], w: [-138, -18], p: [0.02, -0.13, 0.03] },
    { t: 0.21, c: [9, 24, -3], h: [-26, -38, 0.54], w: [-84, -30], p: [0.01, -0.13, 0.06] },
    { t: 0.28, c: [4, 2, 0], h: [0, -14, 0.59], w: [-8, 3], p: [0, -0.1, 0.08] },
    { t: 0.35, c: [-3, -16, 3], h: [18, 22, 0.54], w: [42, 54], p: [0, -0.05, 0.05] },
    { t: 0.46, ...JODAN },
    { t: 0.72, c: [0, -14, 2], h: [14, 0, 0.42], w: [10, 78], p: [0, -0.04, 0] },
    { t: 1.0, ...GUARD },
  ],
};
const fall = {
  name: 'Straight cut',
  side: 'parryL',
  heavy: true,
  total: 1.22,
  aim: 0.22,
  ...HURT.fall,
  leap: [-0.25, 1.5],
  feet: { r: [0.12, 0, 0.26], l: [-0.12, 0, -0.16] },
  hits: [{ at: 0.34, end: 0.41, by: 'r' }],
  go: [
    [0.08, 0],
    [0.33, 1],
  ],
  steps: [step('l', 0.05, 0.2, -0.12, 0.06), step('r', 0.16, 0.34, 0.12, 0.32, 0, 0.1), step('l', 0.36, 0.52, -0.12, -0.16), ...home(0.82)],
  keys: [
    { t: 0, ...GUARD, ...JODAN },
    { t: 0.16, c: [-11, -6, 1], h: [5, 60, 0.45], w: [3, 142], p: [0, 0.01, -0.04] },
    { t: 0.26, c: [-6, -2, 0], h: [3, 42, 0.52], w: [2, 102], p: [0, -0.02, 0.02] },
    { t: 0.34, c: [9, 0, 0], h: [2, -7, 0.59], w: [0, 14], p: [0, -0.09, 0.08] },
    { t: 0.41, ...GEDAN },
    { t: 0.66, c: [22, 2, 0], h: [0, -48, 0.49], w: [0, -22], p: [0, -0.16, 0.07] },
    { t: 0.9, c: [13, -2, 0], h: [2, -42, 0.49], w: [-1, 2], p: [0, -0.09, 0.03] },
    { t: 1.22, ...GUARD },
  ],
};
// The one that waits, on its own out of his guard: the sword stays over his head for a while, always for the same time, and flashes yellow.
// Below it gets .28 s more than is drawn here.
const still = {
  ...fall,
  name: 'Held cut',
  feet: undefined,
  total: 1.72,
  aim: 0.7,
  ...HURT.still,
  leap: [-0.25, 2.4],
  hits: [{ at: 0.8, end: 0.87, by: 'r', front: 2.5 }],
  go: [
    [0.54, 0],
    [0.79, 1],
  ],
  steps: [step('l', 0.52, 0.66, -0.12, 0.08), step('r', 0.62, 0.8, 0.12, 0.32, 0, 0.1), step('l', 0.82, 0.98, -0.12, -0.16), ...home(1.3)],
  keys: [
    { t: 0, ...GUARD },
    { t: 0.14, ...JODAN },
    { t: 0.28, c: [-12, -5, 0], h: [4, 60, 0.44], w: [2, 142], p: [0, 0.015, -0.05] },
    { t: 0.62, c: [-14, -2, 0], h: [4, 64, 0.43], w: [1, 148], p: [0, 0.025, -0.07] },
    { t: 0.72, c: [-7, -1, 0], h: [3, 42, 0.52], w: [1, 104], p: [0, -0.02, 0.02] },
    { t: 0.8, c: [9, 0, 0], h: [2, -7, 0.59], w: [0, 14], p: [0, -0.09, 0.08] },
    { t: 0.87, ...GEDAN },
    { t: 1.16, c: [23, 2, 0], h: [0, -49, 0.49], w: [0, -22], p: [0, -0.17, 0.07] },
    { t: 1.4, c: [13, -2, 0], h: [2, -42, 0.49], w: [-1, 2], p: [0, -0.09, 0.03] },
    { t: 1.72, ...GUARD },
  ],
};
const level = {
  name: 'Level cut',
  side: 'parryR',
  total: 1.2,
  aim: 0.45,
  chain: 0.74,
  ...HURT.level,
  leap: near,
  hits: [{ at: 0.54, end: 0.63, by: 'r', front: 2.45 }],
  go: [
    [0.16, 0],
    [0.53, 1],
  ],
  steps: [step('r', 0.12, 0.32, 0.13, 0.24), step('l', 0.3, 0.52, -0.14, 0.1), step('r', 0.44, 0.62, 0.12, 0.24), ...home(0.84)],
  keys: [
    { t: 0, ...GUARD },
    { t: 0.2, c: [5, 28, -2], h: [-26, -38, 0.46], w: [-70, 0], p: [0, -0.08, -0.02] },
    { t: 0.37, c: [7, 52, -4], h: [-45, -36, 0.42], w: [-150, -4], p: [-0.02, -0.12, -0.05] },
    { t: 0.46, c: [7, 44, -3], h: [-44, -31, 0.48], w: [-130, -4], p: [-0.01, -0.13, 0] },
    { t: 0.54, c: [7, 10, 0], h: [-6, -22, 0.59], w: [-12, -2], p: [0, -0.13, 0.07] },
    { t: 0.61, c: [4, -18, 2], h: [24, -18, 0.58], w: [56, 2], p: [0, -0.12, 0.07] },
    { t: 0.74, c: [0, -34, 3], h: [42, -6, 0.48], w: [100, 24], p: [0, -0.08, 0.02] },
    { t: 0.94, c: [1, -24, 2], h: [30, -6, 0.38], w: [44, 70], p: [0, -0.06, 0] },
    { t: 1.2, ...GUARD },
  ],
};
const lunge = {
  name: 'Thrust',
  side: 'parryL',
  total: 1.06,
  aim: 0.38,
  ...HURT.lunge,
  leap: [-0.1, 3.0],
  reach: 2.25,
  hits: [{ at: 0.46, end: 0.56, by: 'r', front: 2.8 }],
  go: [
    [0.3, 0],
    [0.45, 1],
  ],
  steps: [step('l', 0.08, 0.24, -0.13, -0.22), step('r', 0.3, 0.46, 0.11, 0.4), step('l', 0.42, 0.6, -0.11, -0.1), ...home(0.74)],
  keys: [
    { t: 0, ...GUARD },
    { t: 0.26, c: [7, -38, 2], h: [42, -42, 0.35], w: [-2, 8], p: [0, -0.11, -0.09] },
    { t: 0.38, c: [7, -42, 2], h: [45, -42, 0.33], w: [-2, 7], p: [0, -0.12, -0.11] },
    { t: 0.46, c: [13, 10, 0], h: [-2, -17, 0.6], w: [0, 1], p: [0, -0.14, 0.13] },
    { t: 0.6, c: [14, 13, 0], h: [-3, -17, 0.6], w: [0, 2], p: [0, -0.14, 0.14] },
    { t: 0.78, c: [8, -4, 0], h: [4, -30, 0.5], w: [-1, 18], p: [0, -0.09, 0.04] },
    { t: 1.06, ...GUARD },
  ],
};
// A sprint with the sword trailing, and a cut out of the last step.
const TRAIL = { c: [17, -32, 3], h: [52, -46, 0.47], w: [152, -14], g: 0, s: 1, look: -10 };
const dashcut = {
  name: 'Running cut',
  side: 'parryL',
  heavy: true,
  total: 1.52,
  aim: 0.66,
  ...HURT.dashcut,
  leap: [0.6, 8],
  hits: [{ at: 0.8, end: 0.9, by: 'r', front: 2.55 }],
  go: [
    [0.14, 0],
    [0.79, 1],
  ],
  steps: [...run(0.1, 0.8, 5, 'r'), step('l', 0.92, 1.08, -0.14, -0.16), ...home(1.14)],
  keys: [
    { t: 0, ...GUARD },
    { t: 0.16, ...TRAIL, p: [0, -0.12, 0.02] },
    { t: 0.4, ...TRAIL, p: [0.01, -0.08, 0.05] },
    { t: 0.66, ...TRAIL, c: [16, -40, 3], p: [0, -0.12, 0.05] },
    { t: 0.73, c: [13, -28, 2], h: [42, -36, 0.54], w: [112, -8], p: [0, -0.13, 0.06], look: -6 },
    { t: 0.8, c: [11, 0, 0], h: [6, -20, 0.61], w: [8, -3], p: [0, -0.14, 0.08], look: 0 },
    { t: 0.87, c: [9, 28, -3], h: [-32, -18, 0.55], w: [-66, 4], p: [0.01, -0.13, 0.08] },
    { t: 1.0, c: [7, 42, -4], h: [-48, -12, 0.46], w: [-120, 16], p: [0.01, -0.11, 0.05], g: 0.4, s: 0.5 },
    { t: 1.24, c: [6, 16, -1], h: [-20, -32, 0.46], w: [-40, 24], p: [0, -0.07, 0.01], g: 1, s: 0 },
    { t: 1.52, ...GUARD },
  ],
};

// Clarence: they can be blocked and parried, but whoever blocks all six is staggered (the last one fills the posture bar). A parry stops
// one cut, only that of the last one throws him back: toll is what each of the others costs him.
// The rapid slices: six cuts in a figure of eight in front of him while he runs. pre, at, post: where the hand and the sword are just
// before each hit, at it and just after it.
const EIGHT = [
  [[20, 8, 0.46], [36, 72], [-18, -32, 0.5], [-60, -36], -1],
  [[-20, -32, 0.5], [-66, -14], [14, 16, 0.46], [40, 82], 1],
  [[-12, 16, 0.46], [-40, 80], [18, -32, 0.5], [60, -36], 1],
  [[20, -32, 0.5], [66, -14], [-12, 16, 0.46], [-40, 82], -1],
  [[14, 14, 0.46], [38, 78], [-20, -32, 0.5], [-62, -34], -1],
  [[-34, -24, 0.5], [-104, -5], [34, -14, 0.56], [80, 4], 1],
];
export const FLURRY_RULES = { toll: 12 };
const GALE = [0.8, 0.98, 1.16, 1.34, 1.52, 1.76];
const eight = (more = () => ({})) =>
  EIGHT.flatMap(([fromHeight, fromWidth, toHeight, toWidth, way], i) => {
    const time = GALE[i],
      sway = i % 2 ? 0.02 : -0.02;
    return [
      { t: time - 0.05, c: [13, -way * 16, 0], h: fromHeight, w: fromWidth, p: [sway, -0.11, 0.06], look: -4, ...more(i, 0) },
      { t: time, c: [14, 0, 0], h: [0, -15, 0.56], w: [0, 1], p: [0, -0.13, 0.07], ...more(i, 1) },
      { t: time + 0.045, c: [14, way * 13, 0], h: toHeight, w: toWidth, p: [-sway, -0.11, 0.07], ...more(i, 2) },
    ];
  });
const PANT = { c: [27, -36, 8], h: [50, -32, 0.53], w: [116, -14], p: [0.04, -0.25, 0.05], look: 6 };
const gale = {
  name: 'Flurry',
  side: 'parryL',
  total: 3.0,
  aim: 0.66,
  chases: [0.66, 1.6, 1.15],
  ...HURT.gale,
  leap: [2.0, 8.5],
  reach: 1.7,
  hits: GALE.map((at, i) => ({ at, end: at + 0.07, by: 'r', front: 2.35, ...(i === 5 ? { ...HURT.gale_2, heavy: true } : {}) })),
  go: [
    [0.6, 0],
    [0.96, 0.75],
    [1.76, 1],
  ],
  steps: [
    step('l', 0.1, 0.34, -0.13, 0.18),
    step('r', 0.14, 0.36, 0.14, -0.24),
    ...run(0.66, 1.8, 8, 'r', 0.26),
    step('r', 1.84, 2.02, 0.18, 0.26),
    step('l', 1.92, 2.12, -0.14, -0.24),
    ...home(2.5),
  ],
  keys: [
    { t: 0, ...GUARD },
    { t: 0.34, c: [11, -34, 6], h: [40, 16, 0.33], w: [22, 166], p: [0.01, -0.14, -0.07], g: 0, k: [-6, -4, 0.57], b: [0, 60], look: -6 },
    { t: 0.62, c: [13, -38, 7], h: [42, 16, 0.32], w: [24, 172], p: [0.01, -0.17, -0.09], g: 0, k: [-4, -5, 0.58], b: [0, 60] },
    ...eight(() => ({ g: 1 })),
    { t: 1.9, c: [16, -30, 4], h: [48, -14, 0.55], w: [104, 4], p: [0.02, -0.16, 0.08], g: 0 },
    { t: 2.08, ...PANT },
    { t: 2.5, ...PANT, c: [30, -34, 8], p: [0.04, -0.27, 0.05], look: 9 },
    { t: 2.74, c: [13, -16, 2], h: [22, -34, 0.48], w: [30, 16], p: [0, -0.1, 0.01], look: 0, g: 0.6 },
    { t: 3.0, ...GUARD },
  ],
};

// The draw. Clarence, 29 Dec 2026: it always takes the same time, 1.34 s from its start to the blow, so there is one hold only (see ALL)
// and it is steady in shogun.js, which keeps his rage from hurrying it. sheathed: from when to when the sword is in the scabbard for the
// eye. H: when he lets go of the hold; the blow lands .10 later.
const HEIGHT = 0.98,
  COIL = { m: 1, n: 1, s: 1, g: 0 };
const iai = {
  name: 'Charged draw',
  side: 'parryR',
  heavy: true,
  total: 2.02,
  aim: HEIGHT - 0.08,
  ...HURT.iai,
  leap: [-0.1, 4.4],
  reach: 2.0,
  hits: [{ at: HEIGHT + 0.1, end: HEIGHT + 0.18, by: 'r', front: 2.6, parried: 60 }],
  go: [
    [HEIGHT - 0.04, 0],
    [HEIGHT + 0.1, 1],
  ],
  steps: [
    step('r', 0.3, 0.52, 0.13, 0.24),
    step('l', 0.42, 0.62, -0.14, -0.22),
    step('r', HEIGHT - 0.03, HEIGHT + 0.1, 0.13, 0.44, 0, 0.08),
    step('l', HEIGHT + 0.04, HEIGHT + 0.22, -0.13, -0.12),
    ...home(1.62),
  ],
  keys: [
    { t: 0, ...GUARD },
    { t: 0.13, c: [3, -16, 2], h: [34, -30, 0.54], w: [58, -8], g: 0, s: 0.7, p: [0, -0.05, 0] },
    { t: 0.26, c: [5, 12, 0], h: [14, -24, 0.56], w: [-120, -14], g: 0, s: 1, p: [0, -0.07, 0], look: 4 },
    { t: 0.36, c: [6, 18, -1], ...COIL, m: 1, n: 0.42, p: [0, -0.07, 0], look: 8 },
    { t: 0.6, c: [8, 24, -2], ...COIL, p: [0, -0.09, -0.01], look: 3 },
    { t: 0.76, c: [20, 32, -4], ...COIL, y: 0.15, p: [-0.01, -0.2, -0.03], look: -14 },
    { t: HEIGHT, c: [23, 38, -5], ...COIL, y: 0.25, p: [-0.01, -0.225, -0.05], look: -17 },
    { t: HEIGHT + 0.045, c: [19, 24, -3], ...COIL, n: 0.62, y: 0.9, p: [0, -0.2, 0.02], look: -12 },
    { t: HEIGHT + 0.07, c: [14, 10, -1], h: [-14, -24, 0.56], w: [-64, -6], m: 0, n: 0.4, s: 1, g: 0, y: 1, p: [0, -0.18, 0.07], look: -8 },
    { t: HEIGHT + 0.1, c: [10, -6, 0], h: [8, -12, 0.61], w: [-2, 2], m: 0, n: 0, s: 1, y: 1, p: [0, -0.16, 0.12], look: -4 },
    { t: HEIGHT + 0.16, c: [6, -24, 2], h: [40, -4, 0.61], w: [78, 12], s: 1, y: 1, p: [0, -0.15, 0.12], look: 0 },
    { t: HEIGHT + 0.4, c: [6, -28, 2], h: [44, -3, 0.6], w: [88, 16], s: 1, y: 0.8, p: [0, -0.15, 0.11] },
    { t: HEIGHT + 0.66, c: [5, -16, 1], h: [24, -26, 0.52], w: [34, 30], s: 0.2, y: 0, g: 0.6, p: [0, -0.09, 0.03] },
    { t: 2.02, ...GUARD },
  ],
};
// The grab. He stands tall with open hands instead of sinking, then runs at the player.
const OPEN = { m: 0, n: 0, s: 0, g: 0 };
// Clarence: a long wind-up, a long reach and a long time to catch someone. reach is below 0: he runs on past where the player stood, so
// that a few steps back aren't enough. reds: from when to when his hands are red. Clarence: for as long as he can still catch someone, so
// they only fade, in the last 0.14 s, once that is over.
const seize = {
  name: 'Grab',
  side: 'parryL',
  total: 3.13,
  aim: 1.2,
  alarm: 0.7,
  reds: [0.28, 1.94],
  ...HURT.seize,
  leap: [0.4, 10],
  reach: -1.2,
  chases: [1.2, 1.6, 1.0],
  sheathed: [0.3, 2.68],
  hits: [{ at: 1.14, end: 1.8, by: 'r', near: 0 }],
  go: [
    [0.9, 0],
    [1.72, 1],
  ],
  steps: [
    step('l', 0.12, 0.32, -0.13, -0.1),
    ...run(0.88, 1.8, 6, 'r'),
    step('l', 1.82, 2.02, -0.16, 0.24),
    step('r', 2.02, 2.24, 0.16, 0.1),
    ...home(2.48),
  ],
  keys: [
    { t: 0, ...GUARD },
    { t: 0.1, c: [4, 6, 0], h: [14, -24, 0.56], w: [-120, -14], g: 0, s: 1 },
    { t: 0.17, c: [5, 16, -1], ...COIL, n: 0.42, p: [0, -0.06, 0] },
    { t: 0.29, c: [4, 18, -1], ...COIL, p: [0, -0.05, 0] },
    { t: 0.42, c: [-7, 0, 0], h: [50, 0, 0.56], w: [40, 20], k: [-50, 0, 0.56], ...OPEN, p: [0, 0, -0.04], look: -4 },
    { t: 0.7, c: [-10, 0, 0], h: [56, 4, 0.57], w: [40, 20], k: [-56, 4, 0.57], ...OPEN, p: [0, -0.03, -0.07], look: -2 },
    { t: 0.88, c: [-8, 0, 0], h: [54, 2, 0.57], w: [40, 20], k: [-54, 2, 0.57], ...OPEN, p: [0, -0.05, -0.06], look: -4 },
    { t: 1.02, c: [18, 8, 0], h: [26, -8, 0.58], k: [-40, -12, 0.54], ...OPEN, p: [0, -0.09, 0.04], look: -10 },
    { t: 1.22, c: [24, 20, 0], h: [4, -3, 0.61], k: [-26, -24, 0.52], ...OPEN, p: [0, -0.11, 0.07], look: -14 },
    { t: 1.5, c: [27, 24, 0], h: [-4, -6, 0.61], k: [-14, -14, 0.56], ...OPEN, p: [0, -0.12, 0.09], look: -14 },
    { t: 1.78, c: [29, 24, 0], h: [-5, -8, 0.61], k: [-13, -15, 0.57], ...OPEN, p: [0, -0.13, 0.1], look: -14 },
    { t: 1.94, c: [36, 6, 4], h: [-2, -40, 0.54], k: [-20, -46, 0.52], ...OPEN, p: [0, -0.16, 0.12], look: -10 },
    { t: 2.2, c: [24, -6, -3], h: [24, -50, 0.5], k: [-36, -44, 0.5], ...OPEN, p: [0, -0.1, 0.04], look: -4 },
    { t: 2.5, c: [8, 18, -1], ...COIL, p: [0, -0.06, 0], look: 4 },
    { t: 2.68, c: [7, 22, -1], ...COIL, p: [0, -0.06, 0], look: 0 },
    { t: 2.82, c: [5, 4, 0], h: [4, -22, 0.58], w: [-40, 8], m: 0, n: 0.5, s: 1, p: [0, -0.05, 0] },
    { t: 3.13, ...GUARD },
  ],
};
// With someone in his hands: over his head and down, a foot on them, and a kick. The times are also in GRAB_THROW_TIMES. Clarence asked for
// long
// pauses before the stomp and before the kick.
export const GRAB_THROW_TIMES = { up: 0.4, slam: 0.62, stomp: 1.74, kick: 2.86, lands: 3.34, free: 4.1, mid: 1.05, far: 6.0 };
const cast = {
  name: 'throw',
  side: 'parryL',
  heavy: true,
  total: 4.25,
  aim: 0,
  ...HURT.cast,
  holds: true,
  sheathed: [0, 3.6],
  hits: [
    { at: GRAB_THROW_TIMES.slam, end: GRAB_THROW_TIMES.slam + 0.06, by: 'r', ...HURT.cast_2 },
    { at: GRAB_THROW_TIMES.stomp, end: GRAB_THROW_TIMES.stomp + 0.06, by: 'r', ...HURT.cast_3 },
    { at: GRAB_THROW_TIMES.kick, end: GRAB_THROW_TIMES.kick + 0.06, by: 'r', ...HURT.cast_4 },
  ],
  go: [
    [0, 0],
    [1, 0],
  ],
  feet: { r: [0.12, 0, 0.18], l: [-0.13, 0, -0.1] },
  steps: [
    step('r', 0.1, 0.3, 0.16, -0.16),
    step('l', 0.34, 0.56, -0.17, 0.16),
    step('r', 1.36, 1.74, 0.02, 0.42, 0.15, 0.3),
    step('r', 2.44, 2.64, 0.15, -0.26, 0.02),
    step('r', 2.7, 2.87, 0.02, 0.5, 0.2, 0.03),
    step('r', 2.9, 3.22, 0.14, 0.12, 0, 0.06),
    ...home(3.4),
  ],
  keys: [
    { t: 0, ...GUARD, c: [24, 18, 0], h: [-2, -5, 0.58], k: [-16, -12, 0.54], ...OPEN, p: [0, -0.11, 0.05], look: -10 },
    { t: 0.16, c: [14, -12, 0], h: [8, 0, 0.44], k: [-10, -6, 0.44], ...OPEN, p: [0, -0.15, -0.01], look: -6 },
    { t: 0.4, c: [-16, -30, 3], h: [16, 62, 0.56], k: [-18, 54, 0.52], ...OPEN, p: [0, 0.02, -0.05], look: -10 },
    { t: 0.5, c: [-10, -14, 1], h: [10, 50, 0.58], k: [-14, 46, 0.56], ...OPEN, p: [0, 0.01, 0] },
    { t: 0.62, c: [48, 8, 0], h: [6, -46, 0.6], k: [-12, -48, 0.58], ...OPEN, p: [0, -0.25, 0.09], look: -20 },
    { t: 0.8, c: [46, 6, 0], h: [8, -47, 0.58], k: [-14, -48, 0.56], ...OPEN, p: [0, -0.24, 0.08], look: -18 },
    { t: 1.12, c: [20, -2, 0], h: [26, -52, 0.5], k: [-30, -52, 0.5], ...OPEN, p: [0, -0.09, 0.02], look: -22 },
    { t: 1.34, c: [17, -3, 0], h: [30, -52, 0.49], k: [-34, -52, 0.49], ...OPEN, p: [-0.02, -0.08, 0.01], look: -22 },
    { t: 1.56, c: [-4, -8, 0], h: [54, -44, 0.46], k: [-54, -40, 0.46], ...OPEN, p: [-0.05, -0.01, -0.01], look: 14 },
    { t: 1.74, c: [25, 8, 0], h: [40, -58, 0.5], k: [-46, -54, 0.5], ...OPEN, p: [-0.03, -0.08, 0.12], look: 4 },
    { t: 1.92, c: [27, 8, 0], h: [38, -60, 0.5], k: [-44, -56, 0.5], ...OPEN, p: [-0.03, -0.08, 0.12], look: 4 },
    { t: 2.12, c: [36, 12, 0], h: [36, -62, 0.47], k: [-40, -58, 0.48], ...OPEN, p: [-0.02, -0.13, 0.15], look: -12 },
    { t: 2.4, c: [34, 11, 0], h: [36, -61, 0.47], k: [-40, -57, 0.48], ...OPEN, p: [-0.02, -0.12, 0.15], look: -12 },
    { t: 2.68, c: [10, 20, -4], h: [48, -42, 0.5], k: [-30, -40, 0.48], ...OPEN, p: [-0.06, -0.07, 0], look: 8 },
    { t: 2.87, c: [-12, -22, -4], h: [56, -30, 0.52], k: [-34, -14, 0.52], ...OPEN, p: [-0.05, -0.05, 0.05], look: 10 },
    { t: 3.12, c: [4, -4, 0], h: [40, -50, 0.5], k: [-44, -50, 0.5], ...OPEN, p: [0, -0.05, 0.02], look: 0 },
    { t: 3.42, c: [7, 20, -1], ...COIL, p: [0, -0.06, 0], look: 2 },
    { t: 3.62, c: [7, 24, -1], ...COIL, p: [0, -0.06, 0], look: 0 },
    { t: 3.78, c: [5, 4, 0], h: [4, -22, 0.58], w: [-40, 8], m: 0, n: 0.5, s: 1, p: [0, -0.05, 0] },
    { t: 4.25, ...GUARD },
  ],
};

// ---------- two swords: the short one leads, the long one follows ----------
const two = move => ({ two: true, ...move });
const press = two({
  name: 'Pin and cut',
  side: 'parryL',
  total: 1.24,
  aim: 0.5,
  chain: 0.82,
  ...HURT.press,
  leap: near,
  hits: [
    { at: 0.38, end: 0.46, by: 'l', front: 2.05, ...HURT.press_2, side: 'parryR' },
    { at: 0.66, end: 0.74, by: 'r', front: 2.45 },
  ],
  go: [
    [0.1, 0],
    [0.38, 0.62],
    [0.44, 0.62],
    [0.64, 1],
  ],
  steps: [
    step('l', 0.08, 0.24, -0.13, 0.22),
    step('r', 0.22, 0.38, 0.15, 0.18),
    step('l', 0.36, 0.52, -0.13, 0.14),
    step('r', 0.5, 0.66, 0.13, 0.28),
    step('l', 0.68, 0.82, -0.15, -0.1),
    ...home(0.94, 1),
  ],
  keys: [
    { t: 0, ...HIGH_GUARD },
    { t: 0.26, c: [2, -24, 2], h: [36, 12, 0.35], w: [22, 104], k: [-16, 0, 0.57], b: [-32, 36], p: [0, -0.07, -0.02] },
    { t: 0.38, c: [5, -14, 1], h: [34, 14, 0.35], w: [20, 106], k: [3, -15, 0.6], b: [8, -3], p: [0, -0.1, 0.05] },
    { t: 0.46, c: [6, -20, 2], k: [18, -28, 0.55], b: [58, -28], p: [0, -0.1, 0.04] },
    { t: 0.58, c: [2, -34, 3], h: [32, 14, 0.35], w: [19, 110], k: [6, -30, 0.46], b: [30, 0], p: [0, -0.08, 0.02] },
    { t: 0.66, c: [10, 0, 0], h: [5, -12, 0.6], w: [4, 8], k: [-14, -32, 0.42], b: [10, 10], p: [0, -0.12, 0.07] },
    { t: 0.73, c: [13, 22, -3], h: [-20, -34, 0.54], w: [-48, -30], k: [-24, -22, 0.44], p: [0.01, -0.12, 0.07] },
    { t: 0.84, c: [11, 36, -4], h: [-38, -42, 0.46], w: [-128, -20], k: [-22, -10, 0.52], b: [8, 16], p: [0.01, -0.11, 0.04] },
    { t: 1.24, ...HIGH_GUARD },
  ],
});
const sidecut = two({
  name: 'Left-hip sweep',
  side: 'parryR',
  total: 1.34,
  aim: 0.52,
  chain: 0.88,
  ...HURT.sidecut,
  leap: near,
  feet: { r: [0.14, 0, 0.2], l: [-0.15, 0, -0.1] },
  hits: [
    { at: 0.4, end: 0.48, by: 'r', front: 2.45 },
    { at: 0.72, end: 0.8, by: 'r', front: 2.45, ...HURT.sidecut_2, side: 'parryL' },
  ],
  go: [
    [0.08, 0],
    [0.38, 0.7],
    [0.48, 0.7],
    [0.7, 1],
  ],
  steps: [
    step('l', 0.06, 0.22, -0.13, 0.1),
    step('r', 0.2, 0.38, 0.14, 0.26),
    step('l', 0.42, 0.58, -0.13, 0.12),
    step('r', 0.54, 0.72, 0.13, 0.3),
    step('l', 0.74, 0.9, -0.15, -0.1),
    ...home(1.02, 1),
  ],
  keys: [
    { t: 0, ...HIGH_GUARD, c: [11, 36, -4], h: [-38, -42, 0.46], w: [-128, -20], k: [-22, -10, 0.52], b: [8, 16], p: [0.01, -0.11, 0.04] },
    { t: 0.24, c: [9, 46, -4], h: [-44, -40, 0.42], w: [-150, -8], k: [-14, -8, 0.57], b: [4, 12], p: [-0.01, -0.13, -0.03] },
    { t: 0.33, c: [8, 30, -3], h: [-32, -36, 0.52], w: [-100, -26], p: [0, -0.13, 0.03] },
    { t: 0.4, c: [4, 5, 0], h: [-2, -14, 0.6], w: [-8, 5], k: [-26, -20, 0.5], b: [-10, 20], p: [0, -0.11, 0.07] },
    { t: 0.47, c: [-2, -16, 2], h: [22, 20, 0.54], w: [42, 54], k: [-28, -24, 0.48], p: [0, -0.07, 0.05] },
    { t: 0.58, c: [-7, -22, 3], h: [17, 48, 0.43], w: [24, 126], k: [-24, -14, 0.52], b: [4, 14], p: [0, -0.04, 0] },
    { t: 0.65, c: [-3, -12, 1], h: [14, 38, 0.5], w: [14, 100], p: [0, -0.06, 0.03] },
    { t: 0.72, c: [10, 0, 0], h: [4, -10, 0.6], w: [2, 8], k: [-24, -24, 0.48], p: [0, -0.11, 0.08] },
    { t: 0.79, c: [15, 18, -2], h: [-14, -40, 0.52], w: [-30, -36], p: [0, -0.14, 0.08] },
    { t: 0.92, c: [14, 24, -3], h: [-24, -46, 0.48], w: [-72, -34], k: [-20, -20, 0.52], b: [8, 12], p: [0.01, -0.13, 0.05] },
    { t: 1.34, ...HIGH_GUARD },
  ],
});
const needle = two({
  name: 'Throat line',
  side: 'parryL',
  heavy: true,
  total: 1.84,
  aim: 0.92,
  ...HURT.needle,
  leap: [-0.2, 3],
  reach: 2.05,
  hits: [
    { at: 0.38, end: 0.45, by: 'l', front: 2.05, ...HURT.needle_2, side: 'parryR' },
    { at: 0.66, end: 0.74, by: 'r', front: 2.7 },
    { at: 1.14, end: 1.21, by: 'both', front: 2.45, ...HURT.needle_3 },
  ],
  go: [
    [0.1, 0],
    [0.36, 0.55],
    [0.54, 0.55],
    [0.65, 0.9],
    [0.96, 0.9],
    [1.13, 1],
  ],
  steps: [
    step('l', 0.08, 0.26, -0.14, 0.24),
    step('r', 0.24, 0.4, 0.15, -0.06),
    step('r', 0.5, 0.66, 0.13, 0.38),
    step('l', 0.66, 0.84, -0.14, 0.0),
    step('r', 0.96, 1.14, 0.14, 0.28, 0, 0.08),
    step('l', 1.18, 1.34, -0.16, -0.12),
    ...home(1.46, 1),
  ],
  keys: [
    { t: 0, ...HIGH_GUARD },
    { t: 0.24, c: [5, -36, 2], h: [42, -40, 0.36], w: [-4, 8], k: [8, -10, 0.54], b: [34, 12], p: [0, -0.1, -0.03] },
    { t: 0.38, c: [5, -32, 2], h: [43, -40, 0.36], w: [-4, 8], k: [-10, -8, 0.6], b: [0, 4], p: [0, -0.11, 0.02] },
    { t: 0.45, c: [5, -36, 2], k: [-32, -6, 0.56], b: [-62, 6], p: [0, -0.11, 0] },
    { t: 0.57, c: [6, -42, 2], h: [46, -40, 0.34], w: [-3, 7], k: [-40, -16, 0.48], b: [-60, 20], p: [0, -0.12, -0.05] },
    { t: 0.66, c: [12, 12, 0], h: [-2, -13, 0.61], w: [0, 1], k: [-46, -22, 0.46], b: [-64, 20], p: [0, -0.14, 0.12] },
    { t: 0.8, c: [13, 14, 0], h: [-3, -13, 0.61], w: [0, 2], p: [0, -0.14, 0.12] },
    { t: 1.0, c: [-13, 0, 0], h: [16, 58, 0.46], w: [-6, 130], k: [-16, 58, 0.46], b: [6, 130], p: [0, 0.01, -0.03], look: 4 },
    { t: 1.07, c: [-6, 0, 0], h: [14, 40, 0.52], w: [-6, 98], k: [-14, 40, 0.52], b: [6, 98], p: [0, -0.02, 0.03] },
    { t: 1.14, c: [10, 0, 0], h: [10, -8, 0.59], w: [-6, 10], k: [-10, -8, 0.59], b: [6, 10], p: [0, -0.11, 0.09] },
    { t: 1.21, c: [23, 0, 0], h: [16, -44, 0.52], w: [5, -26], k: [-16, -44, 0.52], b: [-5, -26], p: [0, -0.17, 0.09], look: -8 },
    { t: 1.44, c: [24, 0, 0], h: [17, -46, 0.51], w: [6, -24], k: [-17, -46, 0.51], b: [-6, -24], p: [0, -0.18, 0.08] },
    { t: 1.84, ...HIGH_GUARD },
  ],
});
const flow = two({
  name: 'Running water',
  side: 'parryL',
  total: 1.66,
  aim: 0.9,
  chain: 1.22,
  ...HURT.flow,
  leap: [-0.2, 3.2],
  reach: 1.8,
  hits: [
    { at: 0.38, end: 0.45, by: 'l', front: 2.2, ...HURT.flow_2, side: 'parryR' },
    { at: 0.62, end: 0.7, by: 'r', front: 2.45 },
    { at: 0.86, end: 0.93, by: 'l', front: 2.1, ...HURT.flow_3 },
    { at: 1.1, end: 1.18, by: 'r', front: 2.45, side: 'parryR' },
  ],
  go: [
    [0.1, 0],
    [0.36, 0.55],
    [0.42, 0.55],
    [0.6, 0.72],
    [0.66, 0.72],
    [0.84, 0.86],
    [0.9, 0.86],
    [1.08, 1],
  ],
  steps: [
    step('r', 0.08, 0.22, 0.13, 0.2),
    step('l', 0.2, 0.38, -0.13, 0.3),
    step('r', 0.44, 0.62, 0.13, 0.28),
    step('l', 0.68, 0.86, -0.13, 0.26),
    step('r', 0.92, 1.1, 0.13, 0.28),
    step('l', 1.12, 1.28, -0.15, -0.1),
    ...home(1.34, 1),
  ],
  keys: [
    { t: 0, ...HIGH_GUARD },
    { t: 0.25, c: [5, 24, 0], h: [36, -6, 0.42], w: [70, 46], k: [-34, -34, 0.36], b: [4, 5], p: [0, -0.09, -0.05] },
    { t: 0.38, c: [9, -20, 0], h: [46, -6, 0.45], w: [106, 18], k: [1, -12, 0.61], b: [0, 2], p: [0, -0.11, 0.08] },
    { t: 0.52, c: [7, -28, 2], h: [48, -12, 0.5], w: [108, 4], k: [-12, -26, 0.46], b: [-14, 28], p: [0, -0.1, 0.04] },
    { t: 0.62, c: [8, 3, 0], h: [4, -16, 0.6], w: [6, 0], k: [-38, -20, 0.45], b: [-84, 22], p: [0, -0.11, 0.06] },
    { t: 0.69, c: [8, 22, -2], h: [-28, -20, 0.54], w: [-64, -8], k: [-42, -16, 0.48], b: [-104, 8], p: [0, -0.11, 0.06] },
    { t: 0.78, c: [8, 27, -2], h: [-38, -30, 0.48], w: [-106, -18], k: [-36, -14, 0.52], b: [-80, 4], p: [0, -0.11, 0.04] },
    { t: 0.86, c: [7, 14, -1], h: [-38, -34, 0.48], w: [-112, -20], k: [-2, -10, 0.6], b: [-2, 2], p: [0, -0.11, 0.06] },
    { t: 0.93, c: [7, 18, -1], h: [-38, -36, 0.48], w: [-110, -22], k: [24, -6, 0.55], b: [62, 8], p: [0, -0.11, 0.06] },
    { t: 1.02, c: [8, 24, -2], h: [-30, -36, 0.52], w: [-88, -28], k: [8, -20, 0.46], b: [36, 20], p: [0, -0.12, 0.05] },
    { t: 1.1, c: [3, -2, 0], h: [0, -12, 0.6], w: [-4, 6], k: [-22, -20, 0.48], b: [0, 20], p: [0, -0.1, 0.08] },
    { t: 1.17, c: [-4, -16, 2], h: [22, 22, 0.54], w: [42, 56], k: [-20, -6, 0.5], b: [6, 30], p: [0, -0.06, 0.05] },
    { t: 1.3, c: [-6, -14, 2], h: [14, 44, 0.44], w: [10, 112], k: [-10, 20, 0.48], b: [8, 60], p: [0, -0.04, 0.01] },
    { t: 1.66, ...HIGH_GUARD },
  ],
});
const scissor = two({
  name: 'Crossed fall',
  side: 'parryL',
  heavy: true,
  total: 1.52,
  aim: 0.48,
  ...HURT.scissor,
  leap: [-0.2, 2.6],
  hits: [{ at: 0.58, end: 0.65, by: 'both', front: 2.45 }],
  go: [
    [0.3, 0],
    [0.57, 1],
  ],
  steps: [step('l', 0.2, 0.38, -0.14, 0.1), step('r', 0.38, 0.58, 0.14, 0.3, 0, 0.11), step('l', 0.6, 0.76, -0.17, -0.1), ...home(1.1, 1)],
  keys: [
    { t: 0, ...HIGH_GUARD, c: [-6, -8, 1], h: [14, 40, 0.44], w: [8, 110], k: [-10, 24, 0.48], b: [8, 64], p: [0, -0.04, 0.01] },
    { t: 0.24, c: [-13, 0, 0], h: [-6, 62, 0.46], w: [-30, 112], k: [8, 60, 0.5], b: [30, 112], p: [0, 0.015, -0.04], look: 6 },
    { t: 0.44, c: [-15, 0, 0], h: [-6, 65, 0.45], w: [-31, 117], k: [8, 63, 0.49], b: [31, 117], p: [0, 0.02, -0.06], look: 7 },
    { t: 0.52, c: [-6, 0, 0], h: [-2, 40, 0.52], w: [-18, 86], k: [4, 40, 0.53], b: [18, 86], p: [0, -0.02, 0.02], look: 2 },
    { t: 0.58, c: [11, 0, 0], h: [6, -8, 0.6], w: [-4, 8], k: [-6, -8, 0.6], b: [4, 8], p: [0, -0.11, 0.09], look: 0 },
    { t: 0.65, c: [27, 0, 0], h: [27, -43, 0.54], w: [22, -30], k: [-27, -43, 0.54], b: [-22, -30], p: [0, -0.2, 0.09], look: -10 },
    { t: 0.96, c: [29, 0, 0], h: [28, -45, 0.53], w: [24, -28], k: [-28, -45, 0.53], b: [-24, -28], p: [0, -0.21, 0.08], look: -10 },
    { t: 1.52, ...HIGH_GUARD },
  ],
});
const WINGS = { c: [22, 0, 0], h: [56, -42, 0.52], w: [150, -20], k: [-56, -42, 0.52], b: [-150, -20], look: -14 };
const twinrush = two({
  name: 'Red wings',
  side: 'parryL',
  heavy: true,
  total: 1.52,
  aim: 0.62,
  chain: 1.0,
  ...HURT.twinrush,
  leap: [0.6, 8.5],
  hits: [
    { at: 0.72, end: 0.8, by: 'r', front: 2.5 },
    { at: 0.9, end: 0.97, by: 'l', front: 2.15, ...HURT.twinrush_2, side: 'parryR' },
  ],
  go: [
    [0.1, 0],
    [0.71, 1],
  ],
  steps: [...run(0.06, 0.72, 5, 'r'), step('l', 0.76, 0.9, -0.14, 0.22), step('r', 1.0, 1.14, 0.15, -0.02), ...home(1.16, 1)],
  keys: [
    { t: 0, ...HIGH_GUARD },
    { t: 0.15, ...WINGS, p: [0, -0.12, 0.03] },
    { t: 0.36, ...WINGS, p: [0.01, -0.08, 0.06] },
    { t: 0.58, ...WINGS, c: [20, -24, 2], p: [0, -0.12, 0.06] },
    { t: 0.65, c: [14, -22, 2], h: [42, -34, 0.55], w: [108, -8], k: [-54, -34, 0.5], b: [-140, -6], p: [0, -0.13, 0.06], look: -8 },
    { t: 0.72, c: [11, 0, 0], h: [5, -18, 0.61], w: [7, -2], k: [-50, -22, 0.48], b: [-120, 4], p: [0, -0.14, 0.08], look: -2 },
    { t: 0.79, c: [9, 24, -3], h: [-28, -18, 0.55], w: [-62, 2], k: [-46, -16, 0.5], b: [-108, 6], p: [0, -0.13, 0.08], look: 0 },
    { t: 0.9, c: [8, 10, -1], h: [-38, -26, 0.48], w: [-112, -6], k: [-2, -12, 0.6], b: [-2, 2], p: [0, -0.12, 0.07] },
    { t: 0.97, c: [8, 14, -1], k: [24, -10, 0.55], b: [62, 4], p: [0, -0.12, 0.06] },
    { t: 1.1, c: [8, 26, -2], h: [-36, -32, 0.48], w: [-116, -14], k: [16, -14, 0.5], b: [50, 16], p: [0, -0.1, 0.03] },
    { t: 1.52, ...HIGH_GUARD },
  ],
});
// The gale with both swords: the short one draws the same eight on the other side, a beat apart.
const twingale = two({
  ...gale,
  name: 'Flurry with both swords',
  steps: gale.steps.slice(0, -2).concat(home(2.5, 1)),
  hits: gale.hits.map((hit, i) => ({ ...hit, by: 'both' })),
  keys: [
    { t: 0, ...HIGH_GUARD },
    { t: 0.34, c: [11, -20, 4], h: [40, 16, 0.33], w: [22, 166], k: [-40, 16, 0.33], b: [-22, 166], p: [0.01, -0.14, -0.07], look: -6 },
    { t: 0.62, c: [14, -24, 4], h: [42, 16, 0.32], w: [24, 172], k: [-42, 16, 0.32], b: [-24, 172], p: [0.01, -0.17, -0.09] },
    ...eight((i, row) => {
      const [fromHeight, fromWidth, toHeight, toWidth] = EIGHT[i],
        flip = ([first, second, third]) => (third === undefined ? [-first, second] : [-first, second - 6, third - 0.02]);
      return row === 1 ? { k: [-8, -20, 0.52], b: [4, -6] } : { k: flip(row ? toHeight : fromHeight), b: flip(row ? toWidth : fromWidth) };
    }),
    { t: 1.9, c: [16, -20, 3], h: [48, -14, 0.55], w: [104, 4], k: [-48, -20, 0.52], b: [-104, 0], p: [0.02, -0.16, 0.08] },
    { t: 2.08, ...PANT, k: [-46, -40, 0.52], b: [-60, -34] },
    { t: 2.5, ...PANT, c: [30, -34, 8], p: [0.04, -0.27, 0.05], k: [-46, -42, 0.52], b: [-60, -34], look: 9 },
    { t: 3.0, ...HIGH_GUARD },
  ],
});

// ---------- blocking and parrying ----------
// See boss-blocking.js. up: he puts the sword in the way, slanting from his left hand up across his body, for as long as wards says. held:
// a blow has met it, and pushes him back a little; he stays on guard until no further blow comes. turn: he strikes the other's weapon
// aside, and attacks at once. Only in his first phase: the second is for attacking.
const UP = { c: [6, 14, -1], h: [-6, -8, 0.49], w: [58, 40], p: [0, -0.09, -0.03] };
const still4 = {
    side: 'parryL',
    calls: true,
    go: [
      [0, 0],
      [1, 0],
    ],
    steps: [],
  },
  raised = { ...still4, name: 'Raised sword', total: 1.0, aim: 0.7, wards: [0.08, 0.72], hits: [{ at: 0.72, end: 0.73, by: 'none' }] },
  met = { ...still4, warded: true, aim: 0.3, hits: [{ at: 0.38, end: 0.39, by: 'none' }] };
const bladeup = {
  ...raised,
  ...HURT.bladeup,
  keys: [
    { t: 0, ...GUARD },
    { t: 0.1, ...UP },
    { t: 0.72, ...UP, c: [6, 16, -1] },
    { t: 1.0, ...GUARD },
  ],
};
const bladeheld = {
  ...met,
  name: 'Blocked',
  total: 0.85,
  aim: 0.42,
  wards: [0, 0.42],
  ...HURT.bladeheld,
  hits: [{ at: 0.42, end: 0.43, by: 'none' }],
  keys: [
    { t: 0, ...GUARD, ...UP },
    { t: 0.08, c: [-3, 20, -2], h: [-4, -4, 0.4], w: [52, 54], p: [0, -0.12, -0.09], look: -3 },
    { t: 0.24, ...UP, look: 0 },
    { t: 0.44, ...UP },
    { t: 0.85, ...GUARD },
  ],
};
const bladeturn = {
  ...met,
  name: 'Parried',
  total: 0.84,
  chain: 0.46,
  ...HURT.bladeturn,
  keys: [
    { t: 0, ...GUARD, ...UP },
    { t: 0.09, c: [4, -10, 2], h: [16, 6, 0.55], w: [8, 58], p: [0, -0.08, 0.05] },
    { t: 0.17, c: [2, -24, 3], h: [34, -2, 0.55], w: [66, 30], p: [0, -0.08, 0.05] },
    { t: 0.3, c: [3, -20, 2], h: [30, -8, 0.5], w: [50, 34], p: [0, -0.07, 0.02] },
    { t: 0.48, ...GUARD },
    { t: 0.84, ...GUARD },
  ],
};

// ---------- blood from afar ----------
// out: when the streak leaves the point. It reaches everything on its line at once and stays `lasts` seconds.
export const LANCE_TIMES = { out: 0.62, lasts: 0.16, aimed: 0.46, long: 15, wide: 0.22 };
const lance = two({
  name: 'Blood lance',
  side: 'parryR',
  ranged: true,
  heavy: true,
  total: 1.42,
  aim: LANCE_TIMES.aimed,
  ...HURT.lance,
  hits: [{ at: LANCE_TIMES.out, end: LANCE_TIMES.out + LANCE_TIMES.lasts, by: 'l', parried: 24 }],
  go: [
    [0.04, 0],
    [0.38, -1.9],
    [0.52, -1.9],
    [0.62, -1.4],
    [1.0, -1.4],
    [1.3, -1.6],
  ],
  steps: [
    step('r', 0.02, 0.2, 0.15, 0.04, 0, 0.07),
    step('l', 0.14, 0.38, -0.14, -0.28, 0, 0.07),
    step('l', 0.5, 0.64, -0.12, 0.26, 0, 0.08),
    ...home(1.02, 1),
  ],
  keys: [
    { t: 0, ...HIGH_GUARD },
    { t: 0.32, c: [1, 40, -3], h: [2, -46, 0.5], w: [6, -30], k: [-66, 14, 0.36], b: [-2, 2], p: [-0.01, -0.11, -0.09], look: 0 },
    { t: 0.52, c: [0, 46, -3], h: [0, -46, 0.49], w: [4, -32], k: [-70, 16, 0.34], b: [-2, 1], p: [-0.01, -0.12, -0.11] },
    { t: 0.62, c: [13, -28, 0], h: [34, -44, 0.5], w: [40, -24], k: [-29, -3, 0.61], b: [0, 0], p: [0, -0.14, 0.12], look: -4 },
    { t: 0.88, c: [14, -31, 0], h: [36, -44, 0.5], w: [42, -24], k: [-28, -3, 0.61], b: [0, 0], p: [0, -0.14, 0.12] },
    { t: 1.42, ...HIGH_GUARD },
  ],
});
// calls: when each wave leaves the blade. tilt: how it leans, degrees. A wave runs straight on, as fast as speed.
export const WAVE_TIMES = {
  calls: [0.58, 0.82, 1.06, 1.3],
  tilt: [-38, 38, -38, 38],
  speed: 13.5,
  far: 15,
  wide: 1.05,
  deep: 0.3,
  from: 0.9,
};
const CUTS = [
    [
      [22, -40, 0.46],
      [68, -32],
      [-28, 16, 0.54],
      [-54, 52],
    ],
    [
      [-26, 22, 0.5],
      [-42, 72],
      [22, -34, 0.52],
      [58, -36],
    ],
    [
      [20, -40, 0.46],
      [66, -32],
      [-28, 16, 0.54],
      [-54, 52],
    ],
    [
      [-26, 22, 0.5],
      [-42, 72],
      [22, -34, 0.52],
      [58, -36],
    ],
  ],
  OVER = { h: [40, 16, 0.33], w: [26, 150] };
const tides = two({
  name: 'Four tides',
  side: 'parryR',
  ranged: true,
  total: 2.75,
  aim: 0.5,
  ...HURT.tides,
  hits: WAVE_TIMES.calls.map(call => ({ at: call, end: call + 0.05, by: 'l', parried: 14 })),
  go: [
    [0.03, 0],
    [0.36, -2.2],
    [0.42, -2.2],
    [1.35, -1.2],
    [2.0, -1.2],
    [2.6, -1.4],
  ],
  steps: [
    step('r', 0.02, 0.2, 0.15, 0.06, 0, 0.08),
    step('l', 0.14, 0.36, -0.14, -0.12, 0, 0.08),
    step('l', 0.42, 0.58, -0.13, 0.2),
    step('r', 0.66, 0.82, 0.14, 0.22),
    step('l', 0.9, 1.06, -0.13, 0.22),
    step('r', 1.14, 1.3, 0.14, 0.22),
    step('l', 1.4, 1.6, -0.15, -0.08),
    ...home(2.1, 1),
  ],
  keys: [
    { t: 0, ...HIGH_GUARD },
    { t: 0.3, c: [6, -26, 2], ...OVER, k: [24, -42, 0.44], b: [76, -34], p: [0, -0.11, -0.04], look: 0 },
    { t: 0.48, c: [7, -30, 2], ...OVER, k: [26, -42, 0.43], b: [82, -34], p: [0, -0.12, -0.05] },
    ...CUTS.flatMap(([fromIndex, fromBack, toIndex, toBack], i) => {
      const time = WAVE_TIMES.calls[i],
        y = i % 2 ? 1 : -1;
      return [
        { t: time - 0.055, c: [7, y * 14 - 8, 0], ...OVER, k: fromIndex, b: fromBack, p: [0, -0.11, 0.02] },
        { t: time, c: [8, -8, 0], ...OVER, k: [-2, -9, 0.6], b: [0, 6], p: [0, -0.12, 0.05] },
        { t: time + 0.055, c: [7, -y * 14 - 8, 0], ...OVER, k: toIndex, b: toBack, p: [0, -0.11, 0.04] },
      ];
    }),
    { t: 1.62, c: [12, -24, 3], h: [34, -20, 0.46], w: [52, 10], k: [10, -38, 0.52], b: [42, -30], p: [0, -0.13, 0.03] },
    { t: 2.1, c: [13, -20, 3], h: [34, -24, 0.46], w: [50, 6], k: [4, -40, 0.5], b: [34, -28], p: [0, -0.14, 0.02], look: 4 },
    { t: 2.75, ...HIGH_GUARD },
  ],
});

// The same move with the hold in it longer: everything after `at` comes d seconds later.
const later = (move, at, distance) => {
  const LOf = time => (time > at ? +(time + distance).toFixed(4) : time),
    both = ([before, after]) => [LOf(before), LOf(after)];
  return {
    ...move,
    total: LOf(move.total),
    aim: LOf(move.aim),
    hits: move.hits.map(hit => ({ ...hit, at: LOf(hit.at), end: LOf(hit.end) })),
    go: move.go.map(([time, value]) => [LOf(time), value]),
    steps: move.steps.map(([fighter, before, after, ...z]) => [fighter, LOf(before), LOf(after), ...z]),
    keys: move.keys.map(key => ({ ...key, t: LOf(key.t) })),
  };
};
const LAST = { k: 1, b: 1 },
  fill = (move, base = move.two ? HIGH_GUARD : GUARD) => {
    let last = base;
    const keys = move.keys.map(key => {
      const pose = { ...key };
      for (const name in GUARD) if (!(name in pose)) pose[name] = last[name];
      last = pose;
      return pose;
    });
    return { ...move, keys, feet: move.feet || (move.two ? FEET2 : FEET) };
  };
// His basic blows come at the times of every weapon of the class (weapon-classes.js); all his other attacks are his own and keep theirs.
// Clarence, 31 Dec 2026.
const share = playAtClassTimes('katana', ENEMY_NUMBERS.shogun);
const ALL = {
  kesa: share(kesa, 'slash1'),
  kesa2: share(kesa2, 'slash1'),
  rise: share(rise, 'slash2'),
  fall: share(fall, 'slash3'),
  still: later(still, 0.3, 0.28),
  level,
  lunge,
  dashcut,
  gale,
  iai1: later(iai, 0.78, 0.26),
  seize,
  cast,
  press,
  sidecut,
  needle,
  flow,
  scissor,
  twinrush,
  twingale,
  lance,
  tides,
  bladeup,
  bladeheld,
  bladeturn,
};
export const SHOGUN_MOVES = Object.fromEntries(
  Object.entries(ALL).map(([name, mesh]) => [
    name,
    fill({
      ...mesh,
      id: name,
      reach: mesh.reach ?? 1.95,
      turns: 0,
      hits: mesh.hits.map(hit => ({
        damage: mesh.damage,
        posture: mesh.posture,
        heavy: !!mesh.heavy,
        side: mesh.side,
        tall: 1.95,
        ...hit,
      })),
    }),
  ]),
);

// ---------- clips ----------
// on his left knee, the point of the sword in the ground
const KNEE = { p: [0, -0.3, 0.02], c: [22, 4, 2], h: [18, -26, 0.5], w: [6, -62], g: 0, k: [-22, -46, 0.5], b: [-10, -40], look: 14 };
const KNEEL = [step('l', 0.05, 0.32, -0.14, -0.34, 0.03), step('r', 0.22, 0.4, 0.14, 0.2)];
const clips = (grip, bones, fighters) => {
  const parts = grip === HIGH_GUARD,
    own = parts ? { k: [-20, -30, 0.52], b: [8, 6] } : {};
  return {
    guard: { total: 1, feet: fighters, keys: [{ t: 0, ...grip }] },
    recoil: {
      total: 0.85,
      feet: fighters,
      steps: [
        step('r', 0.05, 0.24, 0.16, -0.24),
        step('l', 0.4, 0.58, fighters.l[0], fighters.l[2]),
        step('r', 0.56, 0.74, fighters.r[0], fighters.r[2]),
      ],
      keys: [
        { t: 0, ...grip },
        { t: 0.11, c: [-17, -26, 4], p: [0.01, -0.03, -0.1], h: [34, 38, 0.46], w: [60, 118], k: [-44, 20, 0.46], b: [-50, 70], look: -6 },
        { t: 0.32, c: [-11, -24, 4], p: [0.02, -0.09, -0.12], h: [34, 8, 0.42], w: [70, 80], k: [-36, -10, 0.46], b: [-20, 40], look: -2 },
        { t: 0.85, ...grip },
      ],
    },
    stagger: {
      total: 3.0,
      feet: fighters,
      steps: [...KNEEL, step('l', 2.54, 2.8, fighters.l[0], fighters.l[2]), step('r', 2.76, 2.96, fighters.r[0], fighters.r[2])],
      keys: [
        { t: 0, ...grip, c: [-16, 10, 0] },
        { t: 0.36, ...KNEE, ...own, c: [27, 6, 3], look: 18 },
        { t: 0.6, ...KNEE, ...own, c: [20, 4, 2], look: 12 },
        { t: 1.2, ...KNEE, ...own, c: [26, -3, -3], look: 20 },
        { t: 2.0, ...KNEE, ...own, c: [21, 3, 2], look: 15 },
        { t: 2.5, ...KNEE, ...own, c: [26, 0, 0], look: 14 },
        { t: 3.0, ...grip },
      ],
    },
    struck: {
      total: 1.5,
      feet: { r: [0.14, 0, 0.2], l: [-0.14, 0.03, -0.34] },
      steps: [
        step('r', 0.36, 0.54, 0.18, -0.24),
        step('l', 0.58, 0.78, -0.17, -0.06),
        step('l', 1.0, 1.18, fighters.l[0], fighters.l[2]),
        step('r', 1.14, 1.36, fighters.r[0], fighters.r[2]),
      ],
      keys: [
        { t: 0, ...grip, ...KNEE, ...own },
        { t: 0.08, ...KNEE, ...own, c: [18, 3, 2], p: [0, -0.3, -0.01], look: 18 },
        { t: 0.22, ...KNEE, ...own, c: [32, -3, -2], p: [0, -0.28, 0.045], look: -10 },
        { t: 0.35, ...KNEE, ...own, c: [38, -6, -3], p: [0.01, -0.27, 0.06], look: -22 },
        { t: 0.5, c: [-27, -24, 9], p: [0.02, -0.15, -0.17], h: [44, 0, 0.5], w: [74, 24], k: [-54, -4, 0.52], b: [-70, 30], look: -26 },
        { t: 0.66, c: [-18, -30, 8], p: [0.03, -0.16, -0.17], h: [40, -24, 0.5], w: [58, -6], look: -6 },
        { t: 0.9, c: [15, -14, 5], p: [0.03, -0.17, -0.02], h: [24, -40, 0.48], w: [14, -38], k: [-30, -44, 0.5], b: [-6, -20], look: 10 },
        { t: 1.18, c: [9, -8, 1], p: [0.01, -0.09, 0], h: [14, -34, 0.48], w: [8, 6], look: 2 },
        { t: 1.5, ...grip },
      ],
    },
    defeat: {
      total: 2.6,
      feet: fighters,
      steps: [
        step('r', 0.1, 0.3, 0.16, -0.16),
        step('l', 0.4, 0.74, -0.14, -0.3, 0.02),
        step('r', 0.62, 0.94, 0.14, -0.26, 0.02),
        step('l', 1.5, 1.84, -0.14, -0.4, 0.05),
        step('r', 1.52, 1.86, 0.14, -0.4, 0.05),
      ],
      keys: [
        { t: 0, ...grip },
        { t: 0.24, c: [-15, 8, 4], p: [0, -0.04, -0.06], h: [56, 2, 0.5], w: [108, 30], g: 0, k: [-60, 4, 0.5], b: [-100, 30], look: -14 },
        { t: 0.92, p: [0, -0.32, 0.02], c: [16, 4, 2], h: [34, -46, 0.52], w: [20, -34], k: [-30, -50, 0.52], b: [-20, -40], look: 16 },
        { t: 1.42, p: [0, -0.32, 0.02], c: [20, 0, -2], h: [36, -48, 0.52], w: [22, -32], look: 22, d: parts ? 1 : 0 },
        { t: 1.9, p: [0, -0.43, 0.16], c: [82, 0, 0], h: [62, 0, 0.54], w: [60, 1], k: [-50, 20, 0.5], b: [-60, 0], look: -22, d: 0 },
        { t: 2.6, p: [0, -0.43, 0.16], c: [84, 0, 0], h: [62, 0, 0.54], w: [60, 1], look: -22, d: 0 },
      ],
    },
    // the players are beaten: he flicks the blade clean, and sheathes it without taking his eyes off them
    victory: {
      total: 2.1,
      feet: fighters,
      sheathed: [1.55, 99],
      keys: parts
        ? [
            { t: 0, ...grip },
            { t: 0.35, c: [0, -10, 0], h: [36, -30, 0.54], w: [56, -22], k: [-36, -30, 0.54], b: [-56, -22] },
            { t: 0.9, c: [-3, -4, 0], h: [34, -52, 0.54], w: [34, -46], k: [-34, -52, 0.54], b: [-34, -46], p: [0, -0.02, 0], look: 6 },
            { t: 2.1, c: [-3, -4, 0], h: [34, -52, 0.54], w: [34, -46], k: [-34, -52, 0.54], b: [-34, -46], p: [0, -0.02, 0], look: 8 },
          ]
        : [
            { t: 0, ...grip },
            { t: 0.3, c: [2, -16, 2], h: [36, -28, 0.54], w: [62, -16], g: 0, s: 0.8 },
            { t: 0.65, c: [4, 12, 0], h: [14, -24, 0.56], w: [-120, -14], g: 0, s: 1, look: 4 },
            { t: 0.85, c: [5, 18, -1], ...COIL, n: 0.42, look: 7 },
            { t: 1.5, c: [4, 20, -1], ...COIL, look: 6 },
            { t: 1.8, c: [0, 4, 0], h: [40, -58, 0.54], w: [20, -60], k: [-26, -58, 0.5], ...OPEN, p: [0, -0.02, 0], look: 4 },
            { t: 2.1, c: [-1, 2, 0], h: [36, -62, 0.55], k: [-26, -60, 0.52], ...OPEN, p: [0, -0.02, 0], look: 6 },
          ],
    },
  };
};
// The oath at half health. stab: the sword goes in, the sky begins to turn red and the ground shakes. out: it comes out, and the blood
// follows it into his left hand, where it is a short sword from hard on. burst: he throws his arms wide and the ground shakes again.
// Clarence wants a sound of its own here later.
export const OATH_TIMES = { stab: 0.92, red: 1.3, out: 1.72, hand: 2.05, hard: 2.9, burst: 3.1 };
const SELF = { c: [4, -4, 0], h: [24, -34, 0.58], w: [-156, 2], g: 1 };
const oath = {
  total: 3.9,
  burst: OATH_TIMES.burst,
  feet: FEET,
  steps: [
    step('r', 0.1, 0.34, 0.16, 0.1),
    step('l', 0.3, 0.52, -0.16, -0.04),
    step('r', 2.8, 3.02, 0.19, 0.1),
    step('l', 2.96, 3.14, -0.19, -0.1),
    ...home(3.52, 1),
  ],
  keys: [
    { t: 0, ...GUARD, c: [16, 6, 2], p: [0, -0.16, 0], look: 12 },
    { t: 0.4, c: [2, -14, 0], h: [30, -14, 0.58], w: [60, 38], g: 0.4, p: [0, -0.03, 0], look: 4 },
    { t: 0.66, ...SELF, h: [20, -26, 0.62], w: [-160, 6], c: [-4, -6, 0], p: [0, -0.02, -0.01], look: 14 },
    { t: 0.84, ...SELF, h: [20, -28, 0.62], w: [-158, 4], c: [-8, -6, 0], p: [0, -0.01, -0.02], look: 10 },
    { t: 0.92, ...SELF, c: [22, 2, 0], h: [8, -44, 0.36], w: [-162, -2], p: [0, -0.11, -0.03], look: -12 },
    { t: 1.12, ...SELF, c: [32, 4, 3], h: [8, -44, 0.35], w: [-162, -3], p: [0, -0.17, -0.02], look: -6 },
    { t: 1.6, ...SELF, c: [34, 2, -2], h: [8, -44, 0.35], w: [-160, -3], p: [0, -0.18, -0.02], look: -14 },
    { t: 1.84, c: [16, -22, 2], h: [42, -30, 0.58], w: [-176, -6], g: 0, k: [-16, -44, 0.4], b: [60, 20], p: [0, -0.12, 0], look: 4 },
    {
      t: 2.05,
      c: [10, -32, 3],
      h: [54, -26, 0.58],
      w: [112, -14],
      g: 0,
      k: [-8, -36, 0.44],
      b: [52, 26],
      d: 0.02,
      p: [0, -0.09, 0],
      look: 8,
    },
    { t: 2.5, c: [8, -22, 2], h: [50, -36, 0.56], w: [92, -24], k: [-10, -20, 0.5], b: [20, 48], d: 0.45, p: [0, -0.07, 0], look: 4 },
    { t: 2.9, c: [10, 0, 0], h: [30, -20, 0.44], w: [-24, 60], k: [-26, -20, 0.44], b: [24, 60], d: 1, p: [0, -0.1, -0.02], look: 6 },
    { t: 3.12, c: [-15, 0, 0], h: [62, -4, 0.58], w: [70, 28], k: [-62, -4, 0.58], b: [-70, 28], p: [0, 0.0, 0.02], look: -20 },
    { t: 3.46, c: [-12, 0, 0], h: [61, -6, 0.57], w: [72, 26], k: [-61, -6, 0.57], b: [-72, 26], p: [0, -0.01, 0.01], look: -16 },
    { t: 3.9, ...HIGH_GUARD },
  ],
};
const made = (result, base) => Object.fromEntries(Object.entries(result).map(([name, move]) => [name, fill(move, base)]));
export const SHOGUN_CLIPS = { ...made(clips(GUARD, 0, FEET), GUARD), ignite: fill(oath, GUARD) },
  SHOGUN_CLIPS2 = made(clips(HIGH_GUARD, 1, FEET2), HIGH_GUARD);

// ---------- sampling, as in brightmane-moves.js ----------
// Every clip is worked out once, 120 times a second, and rounded off. Hips and chest run a little ahead of the hands; what hangs loose
// follows.
const TURN = 1 / 120,
  SOFT = 0.014,
  LEAD = { p: 0.03, c: 0.03 },
  baked = new WeakMap();
function bake(clip) {
  const keys = clip.keys,
    count = Math.max(1, Math.round(clip.total / TURN)),
    wide = Math.ceil((2.6 * SOFT) / TURN),
    bell = Array.from({ length: wide + 1 }, (unused, i) => Math.exp(-0.5 * ((i * TURN) / SOFT) ** 2)),
    out = {};
  for (const name in GUARD) {
    const size = Array.isArray(GUARD[name]) ? GUARD[name].length : 0,
      at = (time, axis) => {
        const get = key => (axis < 0 ? key[name] : key[name][axis]);
        if (time <= keys[0].t || keys.length === 1) return get(keys[0]);
        if (time >= keys.at(-1).t) return get(keys.at(-1));
        let i = 1;
        while (keys[i].t < time) i++;
        return smoothBetween(time, keys[i - 2], keys[i - 1], keys[i], keys[i + 1], get);
      };
    const one = axis => {
      const raw = new Float64Array(count + 1),
        res = new Float64Array(count + 1),
        lead = LEAD[name] || 0;
      for (let i = 0; i <= count; i++) raw[i] = at(i * TURN + lead * Math.min(1, (i * TURN) / 0.12), axis);
      for (let i = 0; i <= count; i++) {
        let before = 0,
          swing = 0;
        const move = Math.min(wide, i, count - i);
        for (let pose = -move; pose <= move; pose++) {
          const after = bell[Math.abs(pose)];
          before += raw[i + pose] * after;
          swing += after;
        }
        res[i] = before / swing;
      }
      return res;
    };
    out[name] = size ? Array.from({ length: size }, (unused, index) => one(index)) : one(-1);
  }
  const at = (before, time) => {
      const x = Math.max(0, Math.min(count, time / TURN)),
        i = Math.floor(x),
        axis = Math.min(count, i + 1);
      return before[i] + (before[axis] - before[i]) * (x - i);
    },
    soon = (before, time, distance) => at(before, time + distance * Math.min(1, time / 0.12)),
    most = (x, move) => move * Math.tanh(x / move),
    all = fnOf => Array.from({ length: count + 1 }, (unused, i) => fnOf(i * TURN));
  const past = (before, time) => {
    let side = 0;
    for (let scale = 1; scale <= 6; scale++) side += at(before, time - scale * 0.025);
    return side / 6 - at(before, time);
  };
  out.hips = [all(time => 0.35 * soon(out.c[0], time, 0.03)), all(time => 0.55 * soon(out.c[1], time, 0.05))];
  out.trail = [
    all(time => most(past(out.c[0], time), 20)),
    all(time => most(past(out.c[1], time), 26)),
    all(time => most(past(out.c[2], time), 10)),
  ];
  return { n: count, out };
}
const gone = (clip, time, far) => (clip.go ? (valueAlong(clip.go, time) * far) / BODY_SCALE : 0);
// On the floor a foot stays on its spot while the body moves over it. He slides his feet: they are hardly lifted unless a step says so.
function foot(clip, time, key, far) {
  const fighters = (clip.feet || FEET)[key];
  let at = [fighters[0], fighters[2]],
    y = fighters[1];
  for (const [fighter, before, after, toeX, targetZ, toeY = 0, lift = 0] of clip.steps || []) {
    if (fighter !== key || time <= before) continue;
    const to = [toeX, targetZ + gone(clip, after, far)],
      share = Math.min(1, (time - before) / (after - before)),
      edge = share * share * share * (share * (6 * share - 15) + 10),
      from = at;
    at = from.map((value, axis) => value + (to[axis] - value) * edge);
    y =
      y +
      (toeY - y) * edge +
      (share < 1
        ? Math.sin(Math.PI * share) ** 1.5 * Math.max(lift, Math.min(0.05, 0.02 + 0.05 * Math.hypot(to[0] - from[0], to[1] - from[1])))
        : 0);
  }
  return [at[0], y, at[1] - gone(clip, time, far)];
}
const within = (frames, time) => (frames && time >= frames[0] && time < frames[1] ? 1 : 0);
function posed(clip, time, far = 1) {
  let bones = baked.get(clip);
  if (!bones) baked.set(clip, (bones = bake(clip)));
  const read = earlier => {
      const share = Math.max(0, Math.min(bones.n, time / TURN)),
        i = Math.floor(share),
        axis = Math.min(bones.n, i + 1);
      return earlier[i] + (earlier[axis] - earlier[i]) * (share - i);
    },
    pose = {};
  for (const name in bones.out) pose[name] = Array.isArray(bones.out[name]) ? bones.out[name].map(read) : read(bones.out[name]);
  pose.led = ruleShareAt(clip, time);
  pose.low = levelRuleCounts(clip);
  pose.rests = rightHandRests(clip);
  pose.fr = foot(clip, time, 'r', far);
  pose.fl = foot(clip, time, 'l', far);
  pose.stay = within(clip.sheathed, time);
  return hands(pose);
}
// The scabbard hangs from his hips.
function saya(pose, pelvis) {
  const y = unit(
      addVectors(
        addVectors(
          pelvis.x.map(value => value * (SAYA.way[0] - 0.35 * pose.y)),
          pelvis.y,
          SAYA.way[1],
        ),
        pelvis.z,
        SAYA.way[2],
      ),
    ),
    at = addVectors(pointOnBone(pelvis, SAYA.mouth), y, -SAYA.pull * pose.y);
  return { at, y };
}
// From angles to places: r and l, the hands, and rd and ld, where what they hold points.
function hands(result) {
  const { pelvis, chest } = trunk(result),
    from = pointOnBone(chest, [0, BODY_SIZES.shoulder[1] - BODY_SIZES.spine - 0.04, 0]),
    polar = ([angle, edge, way]) =>
      addVectors(
        addVectors(
          addVectors(from, chest.x, Math.sin(angle * RADIANS_PER_DEGREE) * Math.cos(edge * RADIANS_PER_DEGREE) * way),
          chest.y,
          Math.sin(edge * RADIANS_PER_DEGREE) * way,
        ),
        chest.z,
        Math.cos(angle * RADIANS_PER_DEGREE) * Math.cos(edge * RADIANS_PER_DEGREE) * way,
      ),
    body = saya(result, pelvis);
  result.r = polar(result.h);
  result.rd = directionTo(...result.w);
  result.l = polar(result.k);
  result.ld = directionTo(...result.b);
  if (result.m > 0) {
    const eased = easeInOut(result.m),
      on = addVectors(body.at, body.y, SAYA.guard + (1 - result.n) * (BODY_SIZES.stick - SAYA.guard) * 0.9);
    result.r = addVectors(result.r, sub(on, result.r), eased);
    result.rd = swung(
      result.rd,
      body.y.map(value => -value),
      eased,
    );
  }
  if (result.s > 0) {
    const eased = easeInOut(result.s);
    result.l = addVectors(result.l, sub(addVectors(addVectors(body.at, body.y, -0.05), pelvis.x, -0.035), result.l), eased);
    result.ld = swung(result.ld, body.y, eased);
  }
  return result;
}
// The edge of a sword leads its way through the air. In between the blade turns over in his hand, as fast as it needs to but never in one
// frame.
const tracks = new WeakMap(),
  REST = [0, -0.45, 0.89];
function edges(clip) {
  const count = Math.max(1, Math.round(clip.total / TURN)),
    list = Array.from({ length: count + 1 }, (unused, i) => posed(clip, i * TURN)),
    out = {};
  for (const [hand, dir] of [
    ['r', 'rd'],
    ['l', 'ld'],
  ]) {
    const points = list.map(item => addVectors(item[hand], item[dir], 0.6)),
      base = [],
      colours = [],
      body = [],
      width = [];
    let after = perpendicularTo(REST, list[0][dir]);
    list.forEach((item, i) => {
      if (i) after = perpendicularTo(after, item[dir]);
      base.push(after);
      const value = sub(points[Math.min(count, i + 1)], points[Math.max(0, i - 1)]).map(x => x / (2 * TURN)),
        side = sub(
          value,
          item[dir].map(x => x * dot(value, item[dir])),
        ),
        length = len(side),
        x = crossProduct(item[dir], after),
        on = (z, swing) => {
          const fighter = perpendicularTo(z, item[dir]);
          colours[i] = (colours[i] || 0) + swing * dot(fighter, after);
          body[i] = (body[i] || 0) + swing * dot(fighter, x);
        };
      on(REST, 0.6);
      if (length > 1.5) on(side, Math.min(40, (length / 2) ** 2));
    });
    const wide = 7,
      starts = colours.map((unused, i) => {
        let chest = 0,
          side = 0;
        for (let scale = -wide; scale <= wide; scale++) {
          const axis = Math.max(0, Math.min(count, i + scale)),
            swing = Math.exp((-scale * scale) / 18);
          chest += colours[axis] * swing;
          side += body[axis] * swing;
        }
        return Math.atan2(side, chest);
      });
    for (let i = 1; i <= count; i++) {
      let way = starts[i] - starts[i - 1];
      way = Math.atan2(Math.sin(way), Math.cos(way));
      starts[i] = starts[i - 1] + way;
    }
    const most = 0.36;
    for (let index = 0; index < 2; index++) {
      for (let i = 1; i <= count; i++) starts[i] = starts[i - 1] + Math.max(-most, Math.min(most, starts[i] - starts[i - 1]));
      for (let i = count - 1; i >= 0; i--) starts[i] = starts[i + 1] + Math.max(-most, Math.min(most, starts[i] - starts[i + 1]));
    }
    out[hand] = starts.map((start, i) =>
      addVectors(
        base[i].map(value => value * Math.cos(start)),
        crossProduct(list[i][dir], base[i]),
        Math.sin(start),
      ),
    );
  }
  return out;
}
export function bossPose(clip, time, far = 1) {
  const pose = posed(clip, time, far);
  let nextEdges = tracks.get(clip);
  if (!nextEdges) tracks.set(clip, (nextEdges = edges(clip)));
  const share = Math.max(0, Math.min(nextEdges.r.length - 1, time / TURN)),
    i = Math.floor(share),
    axis = Math.min(nextEdges.r.length - 1, i + 1);
  pose.er = perpendicularTo(addVectors(nextEdges.r[i], sub(nextEdges.r[axis], nextEdges.r[i]), share - i), pose.rd);
  pose.el = perpendicularTo(addVectors(nextEdges.l[i], sub(nextEdges.l[axis], nextEdges.l[i]), share - i), pose.ld);
  return pose;
}
// From one direction to another the way a swing goes, not straight through his body.
function swung(before, after, scale) {
  before = unit(before);
  after = unit(after);
  const angle = Math.acos(Math.max(-1, Math.min(1, dot(before, after))));
  if (angle < 0.01) return unit(addVectors(before, sub(after, before), scale));
  let count = crossProduct(before, after);
  count = len(count) < 0.02 ? [0, 1, 0] : unit(count);
  return unit(
    addVectors(
      before.map(value => value * Math.cos(angle * scale)),
      crossProduct(count, before),
      Math.sin(angle * scale),
    ),
  );
}
export const mixBossPoses = (from, to, share) => {
  const pose = {};
  for (const name in to) {
    const x = from[name] ?? to[name];
    pose[name] = Array.isArray(to[name]) ? to[name].map((value, axis) => x[axis] + (value - x[axis]) * share) : x + (to[name] - x) * share;
  }
  for (const name of ['rd', 'ld']) pose[name] = swung(from[name], to[name], share);
  pose.er = perpendicularTo(swung(from.er, to.er, share), pose.rd);
  pose.el = perpendicularTo(swung(from.el, to.el, share), pose.ld);
  pose.stay = share < 0.5 ? from.stay : to.stay;
  return pose;
};
// Walking: sliding steps, hips level, feet never crossing. phase 0..1 is one step with each foot. fast: 0 to 1, from the walk to a run with
// the sword trailing. hot: he has two swords.
export const STRIDE_LENGTH = { cycle: 0.72, speed: 3.0 };
const still_ = {},
  stand = (hot, fast) =>
    (still_[hot + fast] ??= (chest => bossPose(fill({ total: 1, two: !!hot, keys: [{ t: 0, ...chest }] }), 0))(
      fast
        ? hot
          ? { ...HIGH_GUARD, ...WINGS, p: [0, -0.1, 0.04] }
          : { ...GUARD, ...TRAIL, p: [0, -0.1, 0.04] }
        : hot
          ? HIGH_GUARD
          : GUARD,
    ));
export function bossWalk(phase, ahead, aside, strength, calm, stoop, me) {
  const hot = +!!me?.enraged,
    fast = me ? easeInOut((Math.hypot(me.velocityX, me.velocityZ) - 3.9) / 1.6) : 0,
    fighters = hot ? FEET2 : FEET,
    right = stand(hot, 0);
  let pose =
    fast > 0
      ? mixBossPoses(right, stand(hot, 1), fast)
      : { ...right, p: [...right.p], c: [...right.c], r: [...right.r], l: [...right.l], trail: [...right.trail] };
  const step = share => {
      share = ((share % 1) + 1) % 1;
      return share < 0.6 ? [0.5 - share / 0.6, 0] : [-0.5 + (share - 0.6) / 0.4, Math.sin(((share - 0.6) / 0.4) * Math.PI)];
    },
    stride = (0.26 + 0.34 * fast) * strength,
    up = 0.03 + 0.13 * fast,
    x = step(phase),
    y = step(phase + 0.5),
    mid = 1 - strength * 0.5 - 0.5 * fast * strength,
    sway = Math.sin(phase * 2 * Math.PI);
  pose.fr = [
    fighters.r[0] * (1 - 0.2 * fast) + x[0] * stride * aside,
    x[1] * up * strength,
    fighters.r[2] * mid + x[0] * stride * (ahead || 0) * 1.5,
  ];
  pose.fl = [
    fighters.l[0] * (1 - 0.2 * fast) + y[0] * stride * aside,
    y[1] * up * strength,
    fighters.l[2] * mid + y[0] * stride * (ahead || 0) * 1.5,
  ];
  pose.p[1] += 0.02 * fast * Math.cos(phase * 4 * Math.PI);
  pose.p[0] += 0.012 * sway * strength;
  pose.hips = [pose.hips[0], pose.hips[1] + 5 * sway * strength];
  pose.trail = [-5 * strength * (ahead || 0) * (1 + fast * 2), -4 * sway * strength, 2 * sway * strength];
  return pose;
}

// ---------- skeleton ----------
// Bones as [right, up, forward] columns: { at, x, y, z }, at a fighter's size and from his own middle on the floor. x points right, y up
// along the part, z forwards. For the swords y is the blade and z the edge.
function trunk(pose) {
  const [pitch, yaw, roll] = pose.c,
    pelvis = boneFrame([pose.p[0], BODY_SIZES.hip + pose.p[1], pose.p[2]], ...pose.hips, roll * 0.4);
  return { pelvis, chest: boneFrame(pointOnBone(pelvis, [0, BODY_SIZES.spine - BODY_SIZES.hip, 0]), pitch, yaw, roll) };
}
// Both hands within reach, and on the hilt together as far as g says.
function hold(pose, frames) {
  const body = BODY_SIZES,
    hilt = holdHilt(body, pose, frames, GRIP_POINTS, 0.12, 16);
  return { ...hilt, ld: pose.g > 0 ? swung(pose.ld, hilt.rd, pose.g) : unit(pose.ld) };
}
export function bossBones(pose) {
  const result = {},
    [pitch, yaw, roll] = pose.c,
    body = BODY_SIZES,
    whole = boneFrame([0, 0, 0], 0, pose.spin, 0),
    toWorld = point => pointOnBone(whole, point),
    turnToWorld = point => sub(pointOnBone(whole, point), whole.at),
    frames = trunk(pose),
    [tailPitch, tailYaw, tailRoll] = pose.trail || [0, 0, 0];
  frames.head = boneFrame(pointOnBone(frames.chest, [0, body.neck - body.spine, 0]), pitch * 0.3 + pose.look, yaw * 0.22, roll * 0.4);
  const point = hold(pose, frames),
    scabbard = saya(pose, frames.pelvis);
  for (const [side, sign] of [
    ['r', 1],
    ['l', -1],
  ]) {
    const shoulder = shoulderPoint(body, frames.chest, sign),
      { el: elbowAt, hand } = placeArm(frames, side, shoulder, point[side], body.upper, body.fore, elbowPole(frames.chest, sign, 0), true);
    frames['stick_' + side] = frameAlong(hand, point[side + 'd'], Math.abs(point[side + 'd'][1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]);
    // The shoulder plate hangs from the shoulder: it goes along with the arm only half the way, and never inwards.
    {
      const arm = unit(sub(elbowAt, shoulder)),
        out = Math.max(0, dot(arm, frames.chest.x) * sign),
        ahead = dot(arm, frames.chest.z),
        y = unit(
          addVectors(
            addVectors(frames.chest.y, frames.chest.x, sign * (0.2 + 0.55 * out) * -1),
            frames.chest.z,
            -0.45 * ahead - tailPitch * 0.006,
          ),
        );
      frames['sode_' + side] = frameAlong(addVectors(shoulder, frames.chest.x, sign * 0.045), y, frames.chest.z);
    }
  }
  placeLegs(frames, body, pose, 0.28, -8);
  frames.coat = boneFrame(
    pointOnBone(frames.chest, [0, 0.02, -0.235]),
    pitch * 0.35 + Math.max(-6, tailPitch) * 0.9 - Math.abs(tailYaw) * 0.3,
    yaw * 0.8 + tailYaw * 0.7,
    roll * 0.5 - tailYaw * 0.3 + tailRoll,
  ); // the coat's tails
  const blade = (at, y, edge) => {
    const z = perpendicularTo(edge, y);
    return { at, y, z, x: crossProduct(y, z) };
  };
  frames.scabbard = blade(scabbard.at, scabbard.y, [0, 1, 0]);
  frames.katana = pose.stay
    ? blade(
        addVectors(scabbard.at, scabbard.y, SAYA.guard),
        scabbard.y.map(value => -value),
        [0, 1, 0],
      )
    : blade(frames.stick_r.at, frames.stick_r.y, pose.m > 0.5 && pose.n > 0.3 ? [0, 1, 0] : pose.er);
  {
    const way = Math.max(0.001, pose.d),
      swing = blade(frames.stick_l.at, frames.stick_l.y, pose.el),
      fat = Math.max(0.001, Math.min(1, way * 2.5));
    frames.wakizashi = {
      at: swing.at,
      x: swing.x.map(value => value * fat),
      y: swing.y.map(value => value * way),
      z: swing.z.map(value => value * fat),
    };
  }
  for (const sign in frames) {
    const frame = frames[sign];
    result[sign] = { at: toWorld(frame.at), x: turnToWorld(frame.x), y: turnToWorld(frame.y), z: turnToWorld(frame.z) };
  }
  return result;
}
// Where the swords are, in real metres: [fist, point] for each hand. This is what hits.
export function weaponLines(pose) {
  const bones = bossBones(pose),
    on = (frame, left) => [frame.at, addVectors(frame.at, frame.y, left)].map(list => list.map(x => x * BODY_SCALE));
  return { r: on(bones.katana, BODY_SIZES.stick), l: on(bones.wakizashi, BODY_SIZES.short) };
}

// Someone he throws, t seconds after he caught them from metres in front of him: how far ahead of him their middle is, how high, how far
// their body is tipped over (degrees, 0 is upright, -90 is on their back) and turned aside.
export function thrownPlayerAt(time, from = GRAB_THROW_TIMES.mid) {
  const easeAt = (before, after) => easeInOut((time - before) / (after - before)),
    parts = GRAB_THROW_TIMES,
    up = easeAt(0.1, parts.up),
    down = easeInOut(((time - parts.up) / (parts.slam - parts.up)) ** 1.6 || 0) * (time > parts.up ? 1 : 0),
    fly = Math.max(0, Math.min(1, (time - parts.kick) / (parts.lands - parts.kick))),
    slide = easeAt(parts.lands, parts.lands + 0.35);
  const press = Math.exp(-(((time - parts.stomp) / 0.07) ** 2)),
    bounce = time > parts.slam && time < parts.slam + 0.26 ? Math.sin(((time - parts.slam) / 0.26) * Math.PI) * 0.22 : 0;
  return {
    ahead: from + (0.55 - from) * up + (parts.mid - 0.55) * down + (parts.far - parts.mid - 0.7) * (1 - (1 - fly) ** 1.6) + 0.7 * slide,
    high: 0.9 + 1.05 * up - (1.05 + 0.62) * down + bounce - 0.08 * press + Math.sin(Math.PI * fly) * 0.75 + 0.62 * fly,
    tip: -78 * up - 12 * down - 270 * fly,
    aside: 70 * up * (1 - easeAt(parts.kick, parts.lands)),
    up: time < parts.lands ? 0 : time - parts.lands,
  };
}
