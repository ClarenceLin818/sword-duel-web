// The Peasant's clips with his hoe: a sweep, a tired backhand, and the blow with which he breaks the ground, after which the hoe is stuck
// and he has to tug it out. A block
// he ducks away behind, two parries, and the fighters' own reactions with his stance put in. Same format, bones and tools as the other
// small enemies' (small-enemy-moves.js); the clips get
// peasant_ in front. Asked for by Clarence, who wants him like the Scout, so the blows come at the Scout's moments.
import { GUARD_POSE, MOVE_SETS, walkPose, curveAt, prepareClip, addMomentum } from '../../../definitions/moves.js';
import { ENEMY_NUMBERS } from '../../../definitions/numbers.js';
import { swingClip } from '../../../engines/small-enemies/key-poses.js';
import { registerClips, attacksWith } from '../../../engines/small-enemies/small-enemy-moves.js';

const two = { lw: 1, l: [-0.1, 1.1, 0.42] },
  RIGHT_FOOT = [0.13, 0, 0.2],
  LEFT_FOOT = [-0.15, 0, -0.2],
  TAU = Math.PI * 2;
const at = (pose, time, root, more) => ({
  t: time,
  root,
  ...two,
  ...pose,
  fr: [RIGHT_FOOT[0], 0, RIGHT_FOOT[2] + root],
  fl: [LEFT_FOOT[0], 0, LEFT_FOOT[2] + root],
  ...more,
});
const from = (keys, time) => {
  const found = keys.find(x => x.t === time);
  return {
    ...two,
    ...found,
    t: 0,
    root: 0,
    fr: [found.fr[0], found.fr[1], found.fr[2] - found.root],
    fl: [found.fl[0], found.fl[1], found.fl[2] - found.root],
  };
};
const mix = (from, to, share) => from.map((value, i) => value + (to[i] - value) * share);

// Ready: bent over, the hoe held out in front of him to keep you away. The block holds the shaft across in front of his face, and he
// shrinks behind it.
export const guardPose = {
  p: [0, -0.1, -0.02],
  c: [15, -18, 0],
  g: [0.14, 0.62, 0.44],
  d: [-0.1, 0.36, 0.93],
  e: [0, -0.93, 0.36],
  hs: 0.3,
  look: -6,
};
export const blockPose = {
  p: [0, -0.17, -0.07],
  c: [10, -6, 0],
  g: [0.25, 1.02, 0.42],
  d: [0.93, 0.33, 0.1],
  e: [-0.1, -0.02, 0.99],
  hs: 0.46,
  look: 6,
};

// ---------- the combo ----------
// As he has done all his life: up over the head, and down into the ground. It sticks, and he hangs on it for a moment before he jerks it
// free.
const till = [
  {},
  {
    t: 0.18,
    root: 0,
    p: [0, -0.13, 0],
    c: [4, -20, 2],
    g: [0.21, 1.34, 0.3],
    d: [0.44, 0.8, -0.41],
    e: [0, 0.46, 0.89],
    hs: 0.26,
    fr: [0.13, 0.04, -0.06],
    fl: [-0.16, 0, 0.14],
  },
  {
    t: 0.36,
    root: 0.03,
    p: [0, -0.03, -0.05],
    c: [-8, -4, 0],
    g: [0.05, 1.52, 0.2],
    d: [0.03, 0.46, -0.89],
    e: [0, 0.89, 0.46],
    fr: [0.14, 0.1, 0.1],
    fl: [-0.16, 0, 0.14],
  },
  {
    t: 0.46,
    root: 0.08,
    p: [0, 0, -0.06],
    c: [-13, -2, 0],
    g: [0.02, 1.55, 0.14],
    d: [0.01, 0.24, -0.97],
    e: [0, 0.97, 0.24],
    fr: [0.14, 0.16, 0.26],
    fl: [-0.16, 0, 0.14],
  },
  { t: 0.52, root: 0.36, c: [4, 2, 0], g: [0.02, 1.47, 0.46], d: [0, 0.86, 0.51], e: [0, -0.51, 0.86], fr: [0.13, 0.06, 0.58] },
  {
    t: 0.55,
    root: 0.48,
    p: [0, -0.18, 0.04],
    c: [17, 6, 0],
    g: [0, 1.12, 0.55],
    d: [0, 0.22, 0.98],
    e: [0, -0.98, 0.22],
    fr: [0.13, 0, 0.72],
    fl: [-0.16, 0.06, 0.18],
  },
  { t: 0.6, root: 0.52, c: [31, 8, 0], g: [0, 0.88, 0.56], d: [0, -0.44, 0.9], e: [0, -0.9, -0.44] },
  {
    t: 0.65,
    root: 0.52,
    p: [0, -0.27, 0.03],
    c: [38, 8, 0],
    g: [0, 0.74, 0.48],
    d: [0, -0.58, 0.81],
    e: [0, -0.81, -0.58],
    fr: [0.13, 0, 0.72],
    fl: [-0.16, 0.06, 0.22],
  },
  {
    t: 0.84,
    root: 0.52,
    p: [0, -0.27, 0.02],
    c: [37, 8, 0],
    g: [0, 0.74, 0.47],
    d: [0, -0.58, 0.81],
    e: [0, -0.81, -0.58],
    look: 12,
    fr: [0.13, 0, 0.72],
    fl: [-0.16, 0.06, 0.22],
  },
  {
    t: 0.98,
    root: 0.52,
    p: [0, -0.29, -0.05],
    c: [30, 6, 0],
    g: [0, 0.75, 0.45],
    d: [0, -0.59, 0.81],
    e: [0, -0.81, -0.59],
    look: -4,
    fr: [0.13, 0, 0.72],
    fl: [-0.16, 0.02, 0.18],
  }, // he leans back against it
  {
    t: 1.08,
    root: 0.52,
    p: [0, -0.2, -0.06],
    c: [14, 0, 2],
    g: [0.06, 0.94, 0.4],
    d: [0.02, -0.1, 0.99],
    e: [0, -0.99, -0.1],
    look: -8,
    fr: [0.13, 0, 0.72],
    fl: [-0.16, 0.02, 0.18],
    ...two,
    hs: 0.28,
  },
  at(guardPose, 1.42, 0.52),
];
// The first two are the blows of every club, with his hands as far apart as he always has them.
export const attackClips = attacksWith('peasant', 'hoe', ENEMY_NUMBERS.peasant, {
  guard: guardPose,
  own: {
    slash3: swingClip('Break the ground', 'Straight down from overhead, and it sticks', [0.55, 0.65, null, 1.12, 1.42], till, 'parryL', {
      heavy: true,
    }),
  },
  hand: key => (key.hs ? { ...key, hs: 0.26 } : key),
});
addMomentum('sword', attackClips, { curve: curveAt, prepare: prepareClip });

// ---------- block and parry ----------
const give = (time, root, offY, offZ, lean, more) =>
    at(
      {
        ...blockPose,
        p: [blockPose.p[0], blockPose.p[1] + offY, blockPose.p[2] + offZ],
        c: [blockPose.c[0] + lean, blockPose.c[1], 0],
        g: [blockPose.g[0], blockPose.g[1] + offY * 0.9, blockPose.g[2] + offZ],
      },
      time,
      root,
      { fr: RIGHT_FOOT, fl: LEFT_FOOT, ...more },
    ),
  step = { fr: [RIGHT_FOOT[0], 0, 0.3], fl: LEFT_FOOT };
// He shoves the shaft to one side, upright, with both hands.
const shove = (name, before, after) => ({
  name,
  total: 0.34,
  act: 0.06,
  keys: [
    at({ ...blockPose, ...before[0] }, 0, 0),
    at({ ...blockPose, ...before[1] }, 0.06, 0),
    at({ ...blockPose, p: [0, -0.18, 0.04], ...after[0] }, 0.12, 0.06, step),
    at({ ...blockPose, p: [0, -0.18, 0.04], ...after[1] }, 0.2, 0.07, step),
    at(blockPose, 0.34, 0.05),
  ],
});
const clips = {
  ...attackClips,
  block: { name: 'Block, raise', total: 0.08, keys: [at(guardPose, 0, 0), at(blockPose, 0.08, 0)] },
  lower: { name: 'Block, lower', total: 0.15, keys: [at(blockPose, 0, 0), at(guardPose, 0.15, 0)] },
  jolt: {
    name: 'Block, take a hit',
    total: 0.3,
    keys: [at(blockPose, 0, 0), give(0.03, -0.05, -0.05, -0.06, -9), give(0.13, -0.14, -0.08, -0.04, -4), at(blockPose, 0.3, -0.15)],
  },
  joltH: {
    name: 'Block, take a jump attack',
    total: 0.3,
    keys: [
      give(0, -0.04, -0.12, -0.06, 6, { fl: [LEFT_FOOT[0], 0, -0.24] }),
      give(0.1, -0.12, -0.2, -0.04, 12, { fr: [RIGHT_FOOT[0], 0, 0.14], fl: [LEFT_FOOT[0], 0.02, -0.34] }),
      give(0.18, -0.15, -0.15, -0.03, 8, { fr: [RIGHT_FOOT[0], 0, 0.07], fl: [LEFT_FOOT[0], 0, -0.35] }),
      at(blockPose, 0.3, -0.15),
    ],
  },
  parryL: shove(
    'Parry to the left',
    [
      { c: [10, 2, 0], g: [0.2, 1.22, 0.42], d: [0.62, 0.76, 0.18], e: [-0.7, 0.5, 0.5] },
      { c: [10, 6, 0], g: [0.16, 1.22, 0.44], d: [0.48, 0.85, 0.2], e: [-0.8, 0.4, 0.45] },
    ],
    [
      { c: [12, 36, -3], g: [-0.08, 1.22, 0.48], d: [-0.36, 0.9, 0.26], e: [-0.9, -0.4, 0.2] },
      { c: [12, 40, -3], g: [-0.11, 1.21, 0.46], d: [-0.44, 0.86, 0.24], e: [-0.86, -0.46, 0.2] },
    ],
  ),
  parryR: shove(
    'Parry to the right',
    [
      { c: [10, -8, 0], g: [0.24, 1.2, 0.42], d: [0.8, 0.58, 0.16], e: [0.5, -0.7, 0.5] },
      { c: [10, -12, 0], g: [0.26, 1.2, 0.43], d: [0.76, 0.62, 0.18], e: [0.6, -0.7, 0.4] },
    ],
    [
      { c: [12, -34, 3], g: [0.37, 1.18, 0.34], d: [0.84, 0.5, 0.2], e: [0.5, -0.84, 0] },
      { c: [12, -38, 3], g: [0.39, 1.17, 0.31], d: [0.86, 0.48, 0.14], e: [0.48, -0.87, 0] },
    ],
  ),
};

// On one knee he holds himself up by his hoe. He doesn't cheer when he has won: he sets the hoe down, leans on it and wipes his forehead.
const lean = { g: [0.3, 0.94, 0.34], d: [0.04, -0.99, 0.1], e: [0, 0.1, 0.99], hs: 0.24 },
  patch = {
    stagger: {
      0.38: { g: [0.44, 0.94, 0.36], d: [0.36, -0.66, 0.66] },
      0.48: { g: [0.3, 0.84, 0.42], d: [0.08, -0.94, 0.33] },
      0.76: { g: [0.3, 0.85, 0.42], d: [0.08, -0.94, 0.33] },
      1.06: { g: [0.3, 0.84, 0.42], d: [0.08, -0.94, 0.33] },
      1.28: { g: [0.24, 0.92, 0.38], d: [0.0, 0.1, 0.99] },
    },
    victory: {
      0.3: { ...lean, p: [0.02, -0.05, 0], c: [12, -6, 0], lw: 0, l: [-0.24, 1.14, 0.36], look: 4 },
      0.46: { ...lean, p: [0.03, -0.06, 0.01], c: [13, -8, -4], lw: 0, l: [-0.14, 1.45, 0.36], look: -4 },
      0.64: { ...lean, p: [0.03, -0.06, 0.01], c: [13, -9, -4], lw: 0, l: [0.02, 1.47, 0.37], look: 0 },
      0.9: { ...lean, p: [0.04, -0.07, 0.02], c: [17, -8, -5], lw: 0, l: [-0.28, 0.84, 0.18], look: 6 },
    },
  };
registerClips('peasant', clips, { guard: guardPose, hold: blockPose, patch });

// Between fights he trudges home from the field: bent forwards, the hoe over his shoulder, one arm hanging, feet hardly off the ground.
// relax goes from 0 (guard) to 1.
const drag = (value, scale) => [value[0], value[1] * (1 - 0.45 * scale), value[2]],
  CARRY = { g: [0.27, 0.96, 0.27], d: [0.08, 0.74, -0.67], e: [-0.1, 0.67, 0.74] };
const walk = (phase, speedRight, speedAhead, relax = 1, time = 0) => {
  const pose = walkPose(phase, speedRight, speedAhead, relax),
    go = Math.min(1, Math.hypot(speedRight, speedAhead) / 0.8),
    side = Math.cos(TAU * (phase - 0.05)) * Math.max(-1, Math.min(1, speedAhead / 1.1)),
    air = Math.sin(time * 1.5);
  pose.p[1] += (guardPose.p[1] - GUARD_POSE.p[1]) * (1 - relax) - 0.05 * relax;
  const own = [guardPose.c[0] + (pose.c[0] - GUARD_POSE.c[0]), guardPose.c[1] + (pose.c[1] - GUARD_POSE.c[1]), pose.c[2]];
  pose.c = mix(own, [19 - 1.4 * air + 1.5 * go, pose.c[1] * 0.7 - 4, pose.c[2] + 2.5 * Math.sin(TAU * phase) * go], relax);
  pose.g = mix(guardPose.g, [CARRY.g[0], CARRY.g[1] + 0.012 * side + 0.004 * air, CARRY.g[2]], relax);
  pose.d = mix(guardPose.d, CARRY.d, relax);
  pose.e = mix(guardPose.e, CARRY.e, relax);
  pose.hs = guardPose.hs;
  pose.look = guardPose.look + (7 + 1.2 * air - guardPose.look) * relax;
  // his left hand lets go of the hoe once he is at ease
  const grip = guardPose.g.map((value, i) => value - guardPose.d[i] * guardPose.hs);
  pose.lw = relax > 0.02 ? 0 : 1;
  pose.l = mix(grip, [-0.33, 0.53, 0.18 - 0.1 * side], relax);
  pose.fr = drag(pose.fr, relax);
  pose.fl = drag(pose.fl, relax);
  return pose;
};
// walks: he never runs, so the view never shows it
MOVE_SETS.peasant = {
  name: 'Hoe',
  fits: ['peasant'],
  guard: guardPose,
  hold: blockPose,
  attacks: attackClips,
  walkPose: walk,
  runPose: walk,
  sprintPose: walk,
  walks: true,
};
