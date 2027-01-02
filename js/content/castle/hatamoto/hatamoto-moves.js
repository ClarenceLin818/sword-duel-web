// The Hatamoto's clips with his long sword: a combo of three, a charged sweep out of each, a grab with the left hand and the throw over his
// shoulder, a block, parries, and the
// fighters' own reactions with his stance put in. Same format, bones and tools as the other small enemies' (small-enemy-moves.js); the
// clips get hatamoto_ in front.
// At the end: how somebody he throws goes over his shoulder, and how they get up again.
import {
  EXTRA_CLIPS,
  MOVE_SETS,
  samplePose,
  GUARD_POSE,
  walkPose,
  runPose,
  curveAt,
  prepareClip,
  addMomentum,
} from '../../../definitions/moves.js';
import { WEAPON_CLASSES } from '../../../definitions/weapon-classes.js';
import { ENEMY_NUMBERS } from '../../../definitions/numbers.js';
import { FREE_LEFT_HAND, startFrom } from '../../../engines/small-enemies/key-poses.js';
import { registerClips, attacksWith } from '../../../engines/small-enemies/small-enemy-moves.js';
import { risingCut } from '../samurai/samurai-moves.js';
import { BACKSTAB_ENDS } from '../../../rules/backstab.js';

const ease = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)),
  RIGHT_FOOT = [0.13, 0, 0.2],
  LEFT_FOOT = [-0.15, 0, -0.2],
  handSpread = 0.2;
const at = (pose, time, root, more) => ({
  t: time,
  root,
  ...pose,
  ...FREE_LEFT_HAND,
  fr: [RIGHT_FOOT[0], 0, RIGHT_FOOT[2] + root],
  fl: [LEFT_FOOT[0], 0, LEFT_FOOT[2] + root],
  ...more,
});
// the sword in the right hand alone, the left one at l
const one = (grip, direction, elbow, hold) => ({ g: grip, d: direction, e: elbow, lw: 0, l: hold });

// Ready like everybody with a sword: on long arms in front of his thighs, the point up and ahead. The block brings it up in front of him.
export const guardPose = { ...WEAPON_CLASSES.sword.rest.guard, p: [0, -0.09, 0], c: [4, -4, 0], hs: handSpread };
export const blockPose = {
  p: [0, -0.13, -0.03],
  c: [3, -6, 0],
  g: [0.12, 0.9, 0.46],
  d: [-0.42, 0.86, 0.22],
  e: [-0.2, -0.34, 0.92],
  hs: handSpread,
};

// ---------- the combo: the cuts of every sword, with the Samurai's rising cut in the middle ----------
const attacks = attacksWith('hatamoto', 'longsword', ENEMY_NUMBERS.hatamoto, { guard: guardPose, own: { slash2: risingCut } }),
  left = moveId => startFrom(attacks[moveId].keys, attacks[moveId].chain); // left: the pose in which the next one begins

// ---------- the charged sweep ----------
// He sinks down with the sword drawn back over his left hip, as if out of its scabbard, waits, and goes through the enemy with one long
// level cut. On his left the player's own fighter
// doesn't cover the flash. It is the same blow out of every attack of the combo.
const CHARGE = { hit: 1.06, end: 1.17, back: 1.62, total: 1.95 };
const coil = (time, scale = 0, more) => ({
  t: time,
  p: [-0.05, -0.23 - 0.03 * scale, -0.06 - 0.03 * scale],
  c: [13 + 3 * scale, 54 + 6 * scale, -5],
  g: [-0.3, 0.86 - 0.02 * scale, 0.12 - 0.04 * scale],
  d: [-0.82, -0.08, -0.56],
  e: [-0.56, 0.1, 0.82],
  ...FREE_LEFT_HAND,
  hs: handSpread,
  look: -8,
  ...more,
});
const sweep = [
  coil(0.46, 0, { root: -0.02, fr: [0.17, 0, 0.14], fl: [-0.17, 0, -0.3] }),
  coil(0.7, 0.6, { root: -0.03, fr: [0.17, 0, 0.14], fl: [-0.17, 0, -0.3] }),
  coil(0.9, 1, { root: -0.03, fr: [0.17, 0.05, 0.2], fl: [-0.17, 0, -0.3] }),
  {
    t: 0.98,
    root: 0.62,
    p: [-0.03, -0.22, 0.02],
    c: [13, 44, -3],
    g: [-0.28, 0.92, 0.3],
    d: [-0.98, -0.02, 0.2],
    e: [0.2, 0, 0.98],
    look: -4,
    fr: [0.15, 0.1, 1.2],
    fl: [-0.16, 0.03, -0.12],
  },
  {
    t: 1.02,
    root: 1.16,
    c: [13, 18, -1],
    g: [-0.14, 1.0, 0.5],
    d: [-0.72, 0.06, 0.69],
    e: [0.69, 0, 0.72],
    fr: [0.14, 0.05, 1.62],
    fl: [-0.16, 0.1, 0.5],
  },
  {
    t: 1.06,
    root: 1.5,
    p: [0, -0.22, 0.07],
    c: [13, -8, 1],
    g: [0.1, 1.06, 0.58],
    d: [-0.12, 0.1, 0.99],
    e: [0.99, 0, 0.12],
    look: 0,
    fr: [0.14, 0, 1.78],
    fl: [-0.16, 0.1, 1.06],
  },
  { t: 1.11, root: 1.62, c: [13, -32, 4], g: [0.34, 1.12, 0.42], d: [0.7, 0.16, 0.7], e: [0.7, 0, -0.7] },
  {
    t: 1.17,
    root: 1.66,
    p: [0.03, -0.22, 0.07],
    c: [12, -50, 6],
    g: [0.46, 1.18, 0.14],
    d: [0.95, 0.24, -0.18],
    e: [-0.18, 0, -0.98],
    fr: [0.14, 0, 1.78],
    fl: [-0.17, 0.05, 1.24],
  },
  {
    t: 1.26,
    root: 1.67,
    p: [0.03, -0.22, 0.06],
    c: [11, -55, 6],
    g: [0.46, 1.2, 0.05],
    d: [0.86, 0.3, -0.42],
    e: [-0.42, 0, -0.9],
    fr: [0.14, 0, 1.78],
    fl: [-0.17, 0, 1.3],
    ...FREE_LEFT_HAND,
    hs: handSpread,
  },
  {
    t: 1.48,
    root: 1.67,
    p: [0.02, -0.2, 0.05],
    c: [10, -50, 5],
    g: [0.45, 1.17, 0.08],
    d: [0.8, 0.44, -0.41],
    e: [-0.42, 0, -0.9],
    fr: [0.14, 0, 1.78],
    fl: [-0.17, 0, 1.3],
  },
  { t: 1.72, root: 1.67, c: [7, -28, 1], g: [0.36, 1.11, 0.22], d: [0.34, 0.92, -0.18], e: [-0.1, 0.2, 0.97], look: 0 },
  at(guardPose, CHARGE.total, 1.67, { look: 0 }),
];
const charged = (name, keys) => ({
  name,
  cut: 'Level, from his left hip to the right',
  hit: CHARGE.hit,
  end: CHARGE.end,
  chain: null,
  guard: CHARGE.back,
  total: CHARGE.total,
  glint: CHARGE.hit - 0.3,
  side: 'parryR',
  heavy: true,
  next: null,
  keys: [...keys, ...sweep],
});

// Their first keys are put in further down.
const across = {
  t: 0.31,
  root: 0,
  p: [0, -0.15, 0],
  c: [6, 12, 0],
  g: [0.06, 1.08, 0.42],
  d: [-0.42, 0.84, 0.34],
  e: [-0.2, -0.3, 0.9],
  hs: handSpread,
  look: 0,
  fr: [0.15, 0.04, 0.1],
  fl: [-0.16, 0, -0.1],
};
const others = {
  thrust: charged('Charged sweep', [at(guardPose, 0, 0, { look: 0 }), across]),
  charge2: charged('Charged sweep, out of the shoulder cut', [{ ...left('slash1'), look: 0 }]),
  charge3: charged('Charged sweep, out of the rising cut', [{ ...left('slash2'), look: 0 }, across]),
};

// ---------- the grab ----------
// The sword goes down behind his right side, the open left hand comes back beside his ear, and then he lunges for the collar. A miss leaves
// him stretched out.
const low = (time, root, more) => ({
  t: time,
  root,
  ...one([0.5, 0.86, -0.02], [0.84, -0.34, -0.42], [0.3, -0.9, 0.1], [-0.4, 1.24, 0.02]),
  hs: handSpread,
  ...more,
});
const grab = {
  name: 'Grab',
  cut: 'With the open left hand',
  hit: 0.8,
  end: 0.92,
  chain: null,
  guard: 1.72,
  total: 2.0,
  glint: 0.42,
  side: 'parryL',
  heavy: true,
  next: null,
  keys: [
    at(guardPose, 0, 0, { look: 0 }),
    {
      t: 0.14,
      root: 0,
      p: [0, -0.1, -0.02],
      c: [6, -4, 0],
      ...one([0.38, 0.98, 0.24], [0.62, 0.4, 0.4], [0, -0.7, 0.7], [-0.24, 1.1, 0.4]),
      hs: handSpread,
      look: 0,
    },
    low(0.34, -0.02, {
      p: [-0.03, -0.14, -0.08],
      c: [0, 26, -4],
      l: [-0.42, 1.2, 0.1],
      fr: [0.15, 0, 0.2],
      fl: [-0.17, 0, -0.24],
      look: 0,
    }),
    low(0.56, -0.03, {
      p: [-0.04, -0.17, -0.12],
      c: [-4, 38, -5],
      l: [-0.44, 1.3, -0.06],
      fr: [0.15, 0, 0.2],
      fl: [-0.17, 0, -0.24],
      look: 2,
    }),
    low(0.66, 0.06, { p: [-0.03, -0.17, -0.08], c: [0, 34, -4], l: [-0.43, 1.3, 0.0], fr: [0.15, 0, 0.2], fl: [-0.17, 0.1, 0.1] }),
    low(0.74, 0.72, { p: [0, -0.18, 0.03], c: [13, -6, 0], l: [-0.24, 1.26, 0.46], fr: [0.15, 0.04, 0.3], fl: [-0.16, 0.07, 1.06] }),
    low(0.8, 1.02, {
      p: [0, -0.2, 0.08],
      c: [18, -34, 3],
      g: [0.5, 0.88, -0.16],
      l: [-0.02, 1.18, 0.72],
      fr: [0.15, 0.07, 0.6],
      fl: [-0.16, 0, 1.3],
      look: -6,
    }),
    low(0.92, 1.1, {
      p: [0, -0.21, 0.09],
      c: [20, -42, 4],
      g: [0.52, 0.9, -0.18],
      l: [0.06, 1.1, 0.72],
      fr: [0.15, 0.05, 0.72],
      fl: [-0.16, 0, 1.3],
      look: -6,
    }),
    low(1.06, 1.14, { p: [0, -0.25, 0.1], c: [31, -34, 3], l: [0.1, 0.9, 0.66], fr: [0.15, 0.08, 1.0], fl: [-0.16, 0, 1.3], look: -10 }),
    low(1.22, 1.18, { p: [0.02, -0.26, 0.06], c: [33, -22, 2], l: [-0.1, 0.82, 0.56], fr: [0.16, 0, 1.46], fl: [-0.16, 0, 1.3], look: -8 }),
    low(1.5, 1.18, {
      p: [0.01, -0.22, 0.03],
      c: [24, -14, 1],
      g: [0.44, 0.82, 0.1],
      d: [0.56, -0.34, 0.4],
      l: [-0.22, 0.82, 0.42],
      fr: [0.16, 0, 1.46],
      fl: [-0.16, 0, 1.1],
      look: -4,
    }),
    at(guardPose, 2.0, 1.18, { look: 0 }),
  ],
};

// ---------- the throw ----------
// Seconds into the clip hold: near: until he has pulled them against him. turn: from when to when he turns his back to them. free: they
// leave his hand. slam: they hit the ground, and it hurts.
// lies: until when they stay down. up: they stand again and can act.
export const TOSS_TIMES = {
  near: 0.2,
  turn: [0.1, 0.42],
  free: 0.72,
  slam: 1.05,
  lies: 1.4,
  up: 2.1,
  reach: 2.9,
  slides: 0.45,
  aside: 0.34,
};
// Where the one he throws is, t seconds in: along: metres from him the way they are thrown, less than 0 before they go over his shoulder.
// aside: metres to his left once he has turned. lift: metres up.
// flip: degrees that they have tumbled forwards. from: how far away they were when he caught them.
const line = (rows, time) => {
  if (time <= rows[0][0]) return rows[0][1];
  for (let i = 1; i < rows.length; i++) if (time <= rows[i][0]) return curveAt(rows, time);
  return rows.at(-1)[1];
};
export function tossedPlayerAt(time, from = 1) {
  const toss = TOSS_TIMES,
    along =
      time < toss.slam
        ? line(
            [
              [0, -from],
              [toss.near, -0.58],
              [0.42, -0.42],
              [0.57, 0.02],
              [toss.free, 0.92],
              [toss.slam, toss.reach],
            ],
            time,
          )
        : toss.reach + toss.slides * (share => share * (2 - share))(Math.min(1, (time - toss.slam) / 0.3));
  return {
    along,
    aside: toss.aside * ease((time - 0.18) / 0.24) * (1 - 0.6 * ease((time - toss.free) / 0.4)),
    lift:
      time < toss.slam
        ? line(
            [
              [0, 0],
              [0.18, 0.02],
              [0.42, 0.24],
              [0.57, 1.06],
              [toss.free, 1.24],
              [0.86, 1.06],
              [toss.slam, -0.1],
            ],
            time,
          )
        : 0,
    flip: line(
      [
        [0, 0],
        [0.18, 0],
        [0.42, 48],
        [0.57, 112],
        [toss.free, 182],
        [toss.slam, 268],
      ],
      time,
    ),
  };
}
// how far he has turned round, 0 to 1
export const turnShare = time => ease((time - TOSS_TIMES.turn[0]) / (TOSS_TIMES.turn[1] - TOSS_TIMES.turn[0]));
const back = [-0.34, 1.26, -0.02],
  blade = { hs: handSpread };
const heave = {
  name: 'Throw',
  cut: 'Over his left shoulder',
  hit: TOSS_TIMES.slam,
  end: TOSS_TIMES.slam + 0.05,
  chain: null,
  guard: 2.12,
  total: 2.4,
  side: 'parryL',
  heavy: true,
  next: null,
  sure: true,
  keys: [
    {
      t: 0,
      root: 0,
      p: [0, -0.2, 0.08],
      c: [18, -34, 3],
      ...one([0.5, 0.88, -0.16], [0.84, -0.34, -0.42], [0.4, -0.8, 0.4], [-0.02, 1.18, 0.72]),
      ...blade,
      look: -6,
      fr: [0.15, 0.05, -0.3],
      fl: [-0.16, 0, 0.2],
    },
    {
      t: 0.12,
      root: 0,
      p: [0, -0.16, -0.02],
      c: [2, -14, 2],
      ...one([0.5, 0.92, -0.06], [0.6, -0.42, -0.68], [0.4, -0.8, 0.4], [-0.1, 1.14, 0.4]),
      look: 0,
      fr: [0.16, 0.05, 0.02],
      fl: [-0.16, 0, 0.14],
    },
    {
      t: 0.28,
      root: 0,
      p: [0, -0.24, 0.04],
      c: [16, 16, -4],
      ...one([0.5, 0.92, 0.1], [0.72, -0.36, -0.5], [0.4, -0.8, 0.4], [-0.3, 1.18, 0.12]),
      fr: [0.18, 0.05, 0.1],
      fl: [-0.18, 0.03, -0.02],
    },
    {
      t: 0.42,
      root: 0,
      p: [-0.02, -0.3, 0.06],
      c: [28, 18, -8],
      ...one([0.5, 0.86, 0.22], [0.84, -0.3, -0.3], [0.3, -0.9, 0.1], back),
      look: 4,
      fr: [0.2, 0, 0.16],
      fl: [-0.2, 0, -0.1],
    },
    {
      t: 0.57,
      root: 0,
      p: [-0.02, -0.17, 0.02],
      c: [30, 2, -5],
      ...one([0.56, 0.98, 0.18], [0.88, 0.1, -0.3], [0.1, -0.9, 0.1], [-0.24, 1.42, 0.34]),
      fr: [0.2, 0, 0.16],
      fl: [-0.2, 0, -0.1],
    },
    {
      t: 0.72,
      root: 0,
      p: [0, -0.2, 0.02],
      c: [46, -26, 2],
      ...one([0.58, 1.02, -0.04], [0.7, 0.4, -0.55], [0.1, -0.8, -0.5], [-0.1, 0.92, 0.72]),
      look: -14,
      fr: [0.2, 0, 0.16],
      fl: [-0.2, 0.02, -0.12],
    },
    {
      t: 0.86,
      root: 0.1,
      p: [0, -0.24, 0.03],
      c: [50, -34, 3],
      ...one([0.56, 0.98, -0.12], [0.62, 0.44, -0.62], [0.1, -0.8, -0.5], [0.04, 0.66, 0.6]),
      look: -22,
      fr: [0.2, 0, 0.16],
      fl: [-0.2, 0.08, 0.02],
    },
    {
      t: 1.05,
      root: 0.24,
      p: [0, -0.22, 0.03],
      c: [34, -22, 2],
      ...one([0.52, 0.9, -0.02], [0.6, 0.1, -0.6], [0.3, -0.9, 0.2], [-0.1, 0.72, 0.52]),
      look: -18,
      fr: [0.18, 0, 0.16],
      fl: [-0.18, 0, 0.4],
    },
    {
      t: 1.4,
      root: 0.26,
      p: [0, -0.1, 0],
      c: [8, -6, 0],
      ...one([0.44, 0.82, 0.12], [0.56, -0.44, 0.6], [0.2, -0.8, -0.5], [-0.34, 0.84, 0.16]),
      look: 0,
      fr: [0.15, 0, 0.16],
      fl: [-0.17, 0, 0.4],
    },
    {
      t: 1.8,
      root: 0.26,
      p: [0, -0.05, 0],
      c: [0, -8, 0],
      ...one([0.42, 0.84, 0.14], [0.5, -0.4, 0.7], [0.2, -0.8, -0.5], [-0.32, 0.82, 0.14]),
      look: 3,
      fr: [0.15, 0, 0.16],
      fl: [-0.17, 0, 0.4],
    },
    { t: 2.12, fr: [0.14, 0.04, 0.36], fl: [-0.17, 0, 0.2] },
    at(guardPose, 2.4, 0.26, { look: 0 }),
  ],
};

// ---------- block and parry ----------
const held = (time, root, more) => at(blockPose, time, root, more);
const clips = {
  block: { name: 'Block, raise', total: 0.08, keys: [at(guardPose, 0, 0), held(0.08, 0)] },
  lower: { name: 'Block, lower', total: 0.15, keys: [held(0, 0), at(guardPose, 0.15, 0)] },
  jolt: {
    name: 'Block, take a hit',
    total: 0.3,
    keys: [
      held(0, 0),
      {
        t: 0.03,
        root: -0.05,
        p: [0, -0.17, -0.09],
        c: [-6, -9, 0],
        g: [0.2, 1.1, 0.36],
        d: [-0.46, 0.84, 0.06],
        e: [-0.2, -0.2, 0.95],
        hs: handSpread,
      },
      { t: 0.13, root: -0.14, p: [0, -0.19, -0.07], c: [-2, -8, 0], g: [0.2, 1.08, 0.39], d: [-0.44, 0.86, 0.14], hs: handSpread },
      held(0.3, -0.15),
    ],
  },
  joltH: {
    name: 'Block, take a jump attack',
    total: 0.3,
    keys: [
      held(0, -0.04, { p: [0, -0.26, -0.1], c: [8, -6, 0], g: [0.2, 1.08, 0.38] }),
      { t: 0.1, root: -0.12, p: [0, -0.33, -0.08], c: [14, -6, 0], g: [0.2, 0.98, 0.4], fr: [0.14, 0, 0.14], fl: [-0.16, 0.02, -0.34] },
      held(0.3, -0.15),
    ],
  },
  // The sword sweeps the blow aside with its back.
  parryL: {
    name: 'Parry to the left',
    total: 0.34,
    act: 0.06,
    keys: [
      held(0, 0, { p: [0, -0.13, 0.02], c: [6, 0, 0], g: [0.18, 1.16, 0.44], d: [0.02, 0.96, 0.26], e: [-0.8, -0.1, 0.5] }),
      held(0.06, 0, { p: [0, -0.13, 0.02], c: [6, 4, 0], g: [0.16, 1.16, 0.46], d: [-0.04, 0.96, 0.26], e: [-0.8, -0.1, 0.5] }),
      held(0.12, 0.06, {
        p: [-0.02, -0.16, 0.05],
        c: [8, 32, -3],
        g: [-0.08, 1.14, 0.5],
        d: [-0.52, 0.8, 0.3],
        e: [-0.85, -0.45, 0.2],
        fr: [0.13, 0, 0.3],
      }),
      held(0.2, 0.07, {
        p: [-0.02, -0.16, 0.05],
        c: [8, 36, -3],
        g: [-0.11, 1.12, 0.49],
        d: [-0.6, 0.75, 0.26],
        e: [-0.8, -0.5, 0.2],
        fr: [0.13, 0, 0.3],
      }),
      held(0.34, 0.05),
    ],
  },
  parryR: {
    name: 'Parry to the right',
    total: 0.34,
    act: 0.06,
    keys: [
      held(0, 0, { p: [0, -0.13, 0.02], c: [6, 0, 0], g: [0.12, 1.14, 0.46], d: [-0.34, 0.88, 0.32], e: [0.8, 0.2, 0.4] }),
      held(0.06, 0, { p: [0, -0.13, 0.02], c: [6, -4, 0], g: [0.13, 1.14, 0.47], d: [-0.28, 0.9, 0.32], e: [0.8, 0.2, 0.4] }),
      held(0.12, 0.06, {
        p: [0.02, -0.16, 0.05],
        c: [8, -30, 3],
        g: [0.34, 1.16, 0.4],
        d: [0.52, 0.82, 0.24],
        e: [0.7, -0.5, 0.2],
        fr: [0.13, 0, 0.3],
      }),
      held(0.2, 0.07, {
        p: [0.02, -0.16, 0.05],
        c: [8, -34, 3],
        g: [0.36, 1.15, 0.38],
        d: [0.62, 0.76, 0.18],
        e: [0.7, -0.6, 0.1],
        fr: [0.13, 0, 0.3],
      }),
      held(0.34, 0.05),
    ],
  },
};
addMomentum('sword', attacks, { curve: curveAt, prepare: prepareClip });
const lean = time => [time, { g: [0.31, 0.92, 0.42], d: [0.06, -0.98, 0.18], e: [0, 0.18, 0.98] }];
const patch = {
  stagger: Object.fromEntries([
    [0.38, { g: [0.46, 0.98, 0.34], d: [0.4, -0.72, 0.56] }],
    lean(0.48),
    lean(0.76),
    lean(1.06),
    [1.28, { g: [0.26, 0.98, 0.38], d: [0.2, 0.2, 0.95] }],
  ]), // he leans on the sword
  // He has won: he flicks the blade clean and stands with it at his side, his left hand on his belt.
  victory: {
    0.3: { c: [0, -14, 0], g: [0.46, 1.08, 0.3], d: [0.72, 0.52, 0.46], e: [0.5, -0.8, 0.2], l: [-0.26, 0.9, 0.2], look: 0 },
    0.46: { c: [0, -8, 0], g: [0.48, 0.78, 0.22], d: [0.62, -0.6, 0.5], e: [0.2, -0.7, -0.6], l: [-0.26, 0.9, 0.2] },
    0.64: { c: [-2, -4, 0], g: [0.44, 0.74, 0.14], d: [0.4, -0.72, 0.56], e: [0, -0.6, -0.8], l: [-0.26, 0.9, 0.2], look: -3 },
    0.9: { c: [-2, -4, 0], g: [0.43, 0.74, 0.13], d: [0.38, -0.73, 0.56], e: [0, -0.6, -0.8], l: [-0.26, 0.9, 0.2], look: -3 },
  },
};
// ---------- his end ----------
// He never falls on his back, because of the standard. He goes down on his knees, holds himself up on his sword once more, and then falls
// forward, and the flag comes down over him.
const loose = one([0.4, 0.84, 0.36], [0.52, -0.3, 0.8], [0, -0.94, -0.35], [-0.36, 0.82, 0.4]),
  knees = { p: [0, -0.37, 0.02], fr: [0.15, 0.05, -0.26], fl: [-0.15, 0.05, -0.24] },
  prop = one([0.22, 0.72, 0.46], [0.04, -0.98, 0.19], [0, 0.19, 0.98], [-0.3, 0.52, 0.36]);
const flat = more => ({
  p: [0, -0.5, 0.06],
  c: [84, 4, 0],
  ...one([0.46, 0.18, 0.5], [0.82, 0.02, 0.57], [0.57, 0, -0.82], [-0.4, 0.18, 0.56]),
  look: -6,
  fr: [0.17, 0.06, -0.2],
  fl: [-0.18, 0.06, -0.26],
  ...more,
});
const falls = (time, root, chest = 4) => [
  { t: time, root, ...flat({ c: [84, chest, 0] }) },
  { t: time + 0.08, root, ...flat({ p: [0, -0.46, 0.06], c: [78, chest, 0] }) },
  { t: time + 0.18, root, ...flat({ c: [84, chest, 0] }) },
];
const defeat = {
  name: 'Defeat',
  total: 1.1,
  keys: [
    { t: 0, root: 0, p: [0, -0.1, -0.06], c: [-12, -10, 4], ...loose, hs: handSpread, look: 6, fr: RIGHT_FOOT, fl: LEFT_FOOT },
    { t: 0.12, root: -0.04, p: [0, -0.18, -0.06], c: [-6, -12, 5], ...loose, look: -8, fr: RIGHT_FOOT, fl: LEFT_FOOT },
    { t: 0.32, root: 0, ...knees, c: [12, -4, 0], ...prop, look: -10 },
    { t: 0.58, root: 0, ...knees, p: [0, -0.35, 0.02], c: [14, -2, 0], ...prop, look: -16 },
    { t: 0.72, root: 0.02, ...knees, c: [24, 0, 2], ...prop, look: 14 },
    ...falls(0.92, 0.14).slice(0, 2),
    { t: 1.1, root: 0.14, ...flat() },
  ],
};
BACKSTAB_ENDS.hatamoto = {
  felled: [
    { t: 0.5, root: 0.1, p: [0, -0.24, 0.05], c: [18, 4, 0], ...loose, look: -14, fr: [0.15, 0.02, 0.1], fl: [-0.17, 0.03, -0.16] },
    { t: 0.68, root: 0.12, ...knees, c: [22, 2, 0], ...prop, look: -18 },
    { t: 0.98, root: 0.12, ...knees, p: [0, -0.34, 0.02], c: [12, -2, 0], ...prop, look: -24 },
    { t: 1.16, root: 0.12, ...knees, c: [26, 0, 2], ...prop, look: 16 },
    ...falls(1.4, 0.24),
  ],
  slain: [
    { t: 0.5, root: -0.1, ...knees, c: [-6, -6, 4], ...loose, l: [-0.04, 0.74, 0.34], look: -14 },
    { t: 0.74, root: -0.12, ...knees, c: [20, -4, -2], ...prop, l: [-0.04, 0.66, 0.34], look: 12 },
    { t: 1.0, root: -0.12, ...knees, p: [0, -0.35, 0.02], c: [10, -2, 0], ...prop, l: [-0.04, 0.7, 0.34], look: -14 },
    { t: 1.18, root: -0.12, ...knees, c: [26, 2, 0], ...prop, l: [-0.04, 0.62, 0.34], look: 18 },
    ...falls(1.42, -0.02, -6),
  ],
};
registerClips('hatamoto', { ...clips, defeat, ...attacks, ...others, grab, hold: heave }, { guard: guardPose, hold: blockPose, patch });
// The first 0.15 s of a charge are the attack's that it comes out of, because nobody knows yet which of the two it will be.
for (const [from, to] of [
  ['slash1', 'thrust'],
  ['slash2', 'charge2'],
  ['slash3', 'charge3'],
]) {
  const clip = EXTRA_CLIPS['hatamoto_' + to];
  clip.keys = [
    ...[0, 0.05, 0.1, 0.15].map(time => ({ look: 0, ...samplePose('hatamoto_' + from, time), t: time })),
    ...clip.keys.filter(key => key.t > 0.2),
  ];
  prepareClip(clip);
}

// Between fights he walks slowly upright, the sword low at his right side, his left hand on the scabbard. relax goes from 0 (guard) to 1.
const mix = (from, to, share) => from.map((value, i) => value + (to[i] - value) * share),
  LOW = { g: [0.42, 0.76, 0.12], d: [0.26, -0.44, 0.86], e: [0, -0.88, -0.44] };
const walk = (phase, speedRight, speedAhead, relax = 1) => {
  const pose = walkPose(phase, speedRight, speedAhead, relax),
    swing = Math.cos(2 * Math.PI * (phase - 0.05)) * Math.max(-1, Math.min(1, speedAhead / 1.1));
  pose.p[1] += (guardPose.p[1] - GUARD_POSE.p[1]) * (1 - relax);
  pose.c = pose.c.map((value, i) => value + (guardPose.c[i] - GUARD_POSE.c[i]) * (1 - relax));
  const to = { ...LOW, g: [LOW.g[0], LOW.g[1] + 0.012 * Math.abs(swing), LOW.g[2] - 0.05 * swing] };
  for (const name in to) pose[name] = mix(guardPose[name], to[name], relax);
  pose.l = [-0.27, 0.9 + 0.01 * swing, 0.2];
  pose.lw = 1 - relax;
  pose.hs = handSpread;
  return pose;
};
const run = (phase, speedRight, speedAhead) => {
  const pose = runPose(phase, speedRight, speedAhead),
    swing = Math.cos(2 * Math.PI * phase) * Math.max(-1, Math.min(1, speedAhead / 5));
  return Object.assign(pose, { g: [0.4, 0.9, 0.02 - 0.05 * swing], d: [0.34, 0.08, -0.94], e: [0.3, -0.95, 0], hs: handSpread });
};
MOVE_SETS.hatamoto = {
  name: 'Long sword',
  fits: ['hatamoto'],
  guard: guardPose,
  hold: blockPose,
  attacks,
  walkPose: walk,
  runPose: run,
  sprintPose: run,
};

// ---------- whoever he throws ----------
// On the way over his shoulder they are limp and upside down (thrownPose). From the slam on there is a clip: flat on their back, then up
// over one knee, turning round to him (the rules do the turning).
const arms = (grip, direction, elbow, hold) => ({ g: grip, d: direction, e: elbow, lw: 0, hs: 0.18, l: hold }),
  wide = arms([0.66, 0.15, -0.42], [0.74, 0, 0.67], [0.67, 0, -0.74], [-0.64, 0.15, -0.5]),
  knee = arms([0.4, 0.56, 0.36], [0.55, -0.1, 0.83], [0, -0.99, -0.12], [-0.2, 0.5, 0.36]);
export const LYING_CLIP_TIME = 0.66; // where in the fighters' clip of defeat they lie like this, for someone the throw has killed
const RISING = [
  { t: 0, p: [0, -0.45, -0.12], c: [-86, -4, 0], ...wide, look: 0, fr: [0.24, 0.06, 0.12], fl: [-0.26, 0.06, 0.08] },
  {
    t: 0.08,
    p: [0, -0.38, -0.12],
    c: [-76, -4, 0],
    ...wide,
    g: [0.66, 0.24, -0.36],
    l: [-0.64, 0.26, -0.42],
    fr: [0.24, 0.2, 0.1],
    fl: [-0.26, 0.16, 0.06],
  },
  { t: 0.2, p: [0, -0.45, -0.12], c: [-86, -4, 0], ...wide, look: 0, fr: [0.24, 0.06, 0.1], fl: [-0.27, 0.06, 0.05] },
  {
    t: TOSS_TIMES.lies - TOSS_TIMES.slam,
    p: [0, -0.445, -0.12],
    c: [-84, -4, 0],
    ...wide,
    look: 8,
    fr: [0.22, 0.03, 0.1],
    fl: [-0.24, 0.03, 0.05],
  },
  {
    t: 0.55,
    p: [0, -0.44, -0.12],
    c: [-30, 8, 0],
    ...arms([0.44, 0.36, -0.06], [0.72, -0.12, 0.68], [0, -0.98, -0.18], [-0.46, 0.16, -0.36]),
    look: 18,
    fr: [0.18, 0, 0.16],
    fl: [-0.2, 0, 0.12],
  },
  {
    t: 0.72,
    p: [0, -0.36, -0.06],
    c: [22, 12, 2],
    ...knee,
    l: [-0.42, 0.12, 0.02],
    look: -6,
    fr: [0.16, 0, 0.2],
    fl: [-0.18, 0.05, -0.26],
  },
  {
    t: 0.88,
    p: [0, -0.22, 0.02],
    c: [24, 2, 0],
    ...knee,
    g: [0.38, 0.74, 0.36],
    l: [-0.22, 0.66, 0.32],
    look: -10,
    fr: [0.14, 0, 0.2],
    fl: [-0.16, 0.03, -0.24],
  },
  {
    t: TOSS_TIMES.up - TOSS_TIMES.slam,
    p: [0, -0.08, 0],
    c: [5, 6, 0],
    ...arms([0.12, 0.94, 0.42], [0.08, 0.4, 0.91], [0, -0.91, 0.4], [-0.12, 0.92, 0.34]),
    look: 0,
    fr: RIGHT_FOOT,
    fl: LEFT_FOOT,
  },
];
for (const pre of ['', 'axe_', 'spear_', 'bare_']) {
  const clip = {
    name: 'Getting up after the throw',
    total: TOSS_TIMES.up - TOSS_TIMES.slam,
    keys: RISING.map(key => ({ root: 0, ...key })),
  };
  prepareClip(clip);
  EXTRA_CLIPS[pre + 'tossed'] = clip;
}
// q: a pose of theirs to take the rest from. t: seconds into his clip.
export function thrownPose(pose, time, from) {
  const { flip } = tossedPlayerAt(time, from),
    eased = ease(time / 0.2),
    over = ease((time - 0.3) / 0.3),
    land = ease((time - 0.82) / 0.2),
    lerp = (from, to, share) => from.map((value, i) => value + (to[i] - value) * share),
    kick = Math.sin(time * 19) * over * (1 - land);
  const limp = {
    lw: 0,
    p: [0, -0.04, 0],
    c: [lerp([10], [26], over)[0] * (1 - land) - 6 * land, 0, 0],
    ...arms(
      lerp([0.36, 0.92, 0.3], [0.44, 1.52, 0.3], over),
      [0.52, 0.3, 0.8],
      [0, -0.94, 0.35],
      lerp([-0.34, 0.98, 0.34], [-0.42, 1.56, 0.26], over),
    ),
    look: -10 * over,
    fr: [0.14, 0.1 * over, 0.06 - 0.26 * over + 0.12 * kick + 0.3 * land],
    fl: [-0.14, 0.06 * over, -0.04 - 0.22 * over - 0.12 * kick + 0.3 * land],
  };
  const result = { ...pose };
  for (const name in limp) result[name] = Array.isArray(limp[name]) && pose[name] ? lerp(pose[name], limp[name], eased) : limp[name];
  return { ...result, go: [0, 0, 0.16 * land], rise: 0, turn: 0, flip };
}
