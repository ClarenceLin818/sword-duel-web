// The two orcs' clips: for each weapon three swings, a block, two parries, and the fighters' own reactions with its stance put in. Same
// format, bones and tools as the
// other small enemies' (small-enemy-moves.js); the clips get orcclub_ or orcaxe_ in front. The club is swung with both hands, the small axe
// with one.
import { WEAPON_CLASSES } from '../../../definitions/weapon-classes.js';
import { GUARD_POSE, MOVE_SETS, walkPose, runPose, curveAt, prepareClip, addMomentum } from '../../../definitions/moves.js';
import { ENEMY_NUMBERS } from '../../../definitions/numbers.js';
import { swingClip } from '../../../engines/small-enemies/key-poses.js';
import { at, defenceClips } from '../../../engines/small-enemies/defence-clips.js';
import { registerClips, attacksWith } from '../../../engines/small-enemies/small-enemy-moves.js';

const two = { lw: 1, l: [-0.1, 1.1, 0.42] },
  RIGHT_FOOT = [0.14, 0, 0.2],
  LEFT_FOOT = [-0.16, 0, -0.2];
const mix = (from, to, share) => from.map((value, i) => value + (to[i] - value) * share);

// On one knee he leans on his weapon; when he has won he lays it on his shoulder. low: how high his hand is while he leans.
const moods = (low, on) => ({
  stagger: {
    0.38: { g: [0.44, low + 0.1, 0.34], d: [0.4, -0.62, 0.67] },
    0.48: { g: [0.31, low, 0.42], d: [0.1, -0.92, 0.36] },
    0.76: { g: [0.31, low + 0.01, 0.42], d: [0.1, -0.92, 0.36] },
    1.06: { g: [0.31, low, 0.42], d: [0.1, -0.92, 0.36] },
    1.28: { g: [0.28, low + 0.12, 0.38], d: [0.3, 0.3, 0.9] },
  },
  victory: {
    0.3: { g: [0.34, 0.98, 0.24], d: [0.14, 0.86, -0.48], e: [0, 0.5, 0.86] },
    0.46: { g: [0.36, 1.02, 0.2], d: [0.12, 0.72, -0.68], e: [0, 0.68, 0.73] },
    0.64: { g: [0.36, on, 0.15], d: [0.16, 0.72, -0.67], e: [0, 0.67, 0.72] },
    0.9: { g: [0.36, on, 0.15], d: [0.16, 0.7, -0.69], e: [0, 0.69, 0.7] },
  },
});
// Between fights: carry is how he has the weapon while he strolls, dash while he runs. relax goes from 0 (guard) to 1.
const gait = (type, name, guard, hold, attacks, carry, dash) => {
  const walk = (phase, speedRight, speedAhead, relax = 1) => {
    const pose = walkPose(phase, speedRight, speedAhead, relax),
      swing = Math.cos(2 * Math.PI * (phase - 0.05)) * Math.max(-1, Math.min(1, speedAhead / 1.1)),
      sway = [0, 0.012 * swing, carry.swing * swing];
    pose.p[1] += (guard.p[1] - GUARD_POSE.p[1]) * (1 - relax);
    pose.c = pose.c.map((value, i) => value + (guard.c[i] - GUARD_POSE.c[i]) * (1 - relax));
    pose.g = mix(
      guard.g,
      carry.g.map((value, i) => value + sway[i]),
      relax,
    );
    pose.d = mix(guard.d, carry.d, relax);
    pose.e = mix(guard.e, carry.e, relax);
    pose.hs = guard.hs;
    if (guard.lw === 0) {
      pose.lw = 0;
      pose.l = mix(guard.l, [-0.33, 0.8, 0.06 - 0.12 * swing], relax);
    }
    return pose;
  };
  const run = (phase, speedRight, speedAhead) => {
    const pose = runPose(phase, speedRight, speedAhead),
      swing = Math.cos(2 * Math.PI * phase) * Math.max(-1, Math.min(1, speedAhead / 5));
    return Object.assign(
      pose,
      { g: dash.g.map((value, i) => value + (i === 2 ? dash.swing * swing : 0)), d: dash.d, e: dash.e, hs: guard.hs },
      guard.lw === 0 ? { lw: 0, l: [-0.31, 0.96, 0.12 - 0.24 * swing] } : {},
    );
  };
  MOVE_SETS[type] = { name, fits: [type], guard, hold, attacks, walkPose: walk, runPose: run, sprintPose: run };
};
export const joinCombo = (type, attacks) => {
  attacks.slash1.next = type + '_slash2';
  attacks.slash2.next = type + '_slash3';
  return attacks;
};

// ---------- the wooden club: slow and heavy, thrown round with the whole body ----------
{
  const { guard, block: hold } = WEAPON_CLASSES.club.rest;
  // He jumps, with the club far behind his head, and both land together.
  const flatten = [
    {},
    { t: 0.11, e: [0.6, -0.8, 0] },
    {
      t: 0.26,
      root: 0,
      p: [0, -0.17, -0.03],
      c: [3, -22, 1],
      g: [0.19, 1.38, 0.26],
      d: [0.38, 0.8, -0.46],
      e: [0, 0.5, 0.8],
      hs: 0.21,
      fr: [0.14, 0, 0.02],
      fl: [-0.17, 0, 0.14],
    },
    {
      t: 0.42,
      root: 0.05,
      p: [0, -0.06, -0.05],
      c: [-10, -30, 2],
      g: [0.24, 1.46, 0.1],
      d: [0.1, 0.28, -0.95],
      e: [0, 0.96, 0.28],
      fr: [0.14, 0.08, 0.12],
      fl: [-0.17, 0.02, 0.14],
    },
    {
      t: 0.53,
      root: 0.2,
      p: [0, 0.1, -0.03],
      c: [-15, -34, 3],
      g: [0.26, 1.56, 0.0],
      d: [0.06, -0.1, -0.99],
      e: [0, 0.99, -0.1],
      fr: [0.15, 0.26, 0.34],
      fl: [-0.17, 0.2, 0.16],
    },
    { t: 0.555, g: [0.22, 1.6, 0.16], d: [0.05, 0.45, -0.89], e: [0, 0.89, 0.45] },
    { t: 0.58, d: [0.02, 0.95, -0.31], e: [0, 0.31, 0.95] },
    {
      t: 0.605,
      root: 0.5,
      p: [0, 0.02, 0.02],
      c: [3, 2, 0],
      g: [0.02, 1.45, 0.49],
      d: [0, 0.88, 0.47],
      e: [0, -0.47, 0.88],
      fr: [0.14, 0.1, 0.68],
      fl: [-0.17, 0.1, 0.36],
    },
    {
      t: 0.64,
      root: 0.62,
      p: [0, -0.22, 0.04],
      c: [20, 6, 0],
      g: [0, 1.07, 0.56],
      d: [0, 0.2, 0.98],
      e: [0, -0.98, 0.2],
      fr: [0.14, 0, 0.84],
      fl: [-0.17, 0, 0.46],
    },
    { t: 0.69, root: 0.66, c: [33, 8, 0], g: [0, 0.8, 0.58], d: [0, -0.4, 0.92], e: [0, -0.92, -0.4] },
    {
      t: 0.74,
      root: 0.66,
      p: [0, -0.3, 0.03],
      c: [39, 8, 0],
      g: [0, 0.68, 0.5],
      d: [0, -0.5, 0.87],
      e: [0, -0.87, -0.5],
      fr: [0.14, 0, 0.84],
      fl: [-0.17, 0, 0.46],
    },
    // it bounces off the floor
    { t: 0.8, root: 0.66, p: [0, -0.27, 0.03], c: [36, 8, 0], g: [0, 0.73, 0.5], d: [0, -0.42, 0.91], e: [0, -0.91, -0.42] },
    {
      t: 1.14,
      root: 0.66,
      p: [0, -0.27, 0.03],
      c: [36, 8, 0],
      g: [0, 0.7, 0.5],
      d: [0, -0.46, 0.89],
      e: [0, -0.89, -0.46],
      fr: [0.14, 0, 0.84],
      fl: [-0.17, 0, 0.46],
      ...two,
      hs: 0.2,
    },
    at(guard, 1.52, 0.66),
  ];
  // The first two blows are those of every club, with his hands further apart on the shaft.
  const attacks = attacksWith('orcclub', 'orcclub', ENEMY_NUMBERS.orcclub, {
    guard,
    own: {
      slash3: swingClip('Flatten', 'He jumps and brings it straight down', [0.64, 0.74, null, 1.18, 1.52], flatten, 'parryL', {
        heavy: true,
      }),
    },
    hand: key => (key.hs ? { ...key, hs: key.g?.[0] < -0.28 ? 0.17 : Math.max(key.hs, 0.2) } : key),
    fr: RIGHT_FOOT,
    fl: LEFT_FOOT,
  }); // but closer together where they go back over his left side, or the left one comes too near his neck
  addMomentum('axe', attacks, { curve: curveAt, prepare: prepareClip });
  registerClips('orcclub', { ...defenceClips(guard, hold), ...attacks }, { guard, hold, patch: moods(0.84, 1.02) });
  gait(
    'orcclub',
    'Wooden club',
    guard,
    hold,
    attacks,
    { g: [0.33, 1.02, 0.18], d: [0.18, 0.66, -0.73], e: [0, 0.74, 0.67], swing: 0 },
    { g: [0.33, 1.0, 0.22], d: [0.2, 0.72, -0.67], e: [0, 0.68, 0.73], swing: 0 },
  );
}

// ---------- the small axe: the chops of every axe with one hand, and a leap of his own ----------
{
  const one = (x, y, z) => ({ lw: 0, l: [x, y, z], hs: 0.17 }),
    guard = {
      p: [0, -0.09, 0],
      c: [7, -16, 0],
      g: [0.35, 0.62, 0.22],
      d: [-0.04, 0.5, 0.86],
      e: [0, -0.86, 0.5],
      ...one(-0.34, 0.66, 0.2),
    },
    hold = {
      p: [0, -0.12, -0.04],
      c: [4, -4, 0],
      g: [0.17, 1.0, 0.44],
      d: [-0.44, 0.89, 0.12],
      e: [0.1, -0.09, 0.99],
      ...one(-0.06, 1.27, 0.4),
    };
  // A low crouch, then he leaps at you with the axe high over his head.
  const leap = [
    {},
    {
      t: 0.12,
      root: 0,
      p: [0.03, -0.18, -0.03],
      c: [6, -46, 8],
      g: [0.46, 1.28, 0.0],
      d: [0.62, 0.7, -0.36],
      e: [0.5, -0.05, -0.86],
      ...one(-0.24, 1.08, 0.42),
      fr: [0.14, 0, -0.17],
      fl: [-0.17, 0, 0.17],
    },
    {
      t: 0.24,
      root: 0.02,
      p: [0.03, -0.23, -0.05],
      c: [8, -46, 7],
      g: [0.38, 1.36, -0.1],
      d: [0.36, 0.62, -0.7],
      e: [0.8, 0.2, 0.56],
      ...one(-0.18, 1.1, 0.46),
      fr: [0.14, 0.02, -0.1],
      fl: [-0.17, 0, 0.17],
    },
    {
      t: 0.345,
      root: 0.14,
      p: [0.02, 0.05, -0.02],
      c: [-13, -36, 6],
      g: [0.31, 1.62, -0.08],
      d: [0.16, 0.36, -0.92],
      e: [0.1, 0.93, 0.36],
      ...one(-0.22, 1.3, 0.44),
      fr: [0.15, 0.27, 0.4],
      fl: [-0.17, 0.1, 0.12],
    },
    {
      t: 0.455,
      root: 0.48,
      p: [0, 0.02, 0.03],
      c: [4, -12, 0],
      g: [0.22, 1.52, 0.4],
      d: [0.1, 0.84, 0.53],
      e: [0, -0.53, 0.84],
      ...one(-0.42, 1.24, 0.16),
      fr: [0.14, 0.12, 0.78],
      fl: [-0.17, 0.18, 0.4],
    },
    {
      t: 0.52,
      root: 0.7,
      p: [0, -0.19, 0.05],
      c: [19, 6, -3],
      g: [0.08, 1.1, 0.58],
      d: [0.04, 0.12, 0.99],
      e: [0, -0.99, 0.12],
      ...one(-0.48, 1.12, -0.04),
      fr: [0.14, 0, 0.92],
      fl: [-0.17, 0.06, 0.5],
    },
    { t: 0.57, root: 0.74, c: [33, 16, -6], g: [0, 0.82, 0.56], d: [-0.08, -0.5, 0.86], e: [0, -0.86, -0.5], ...one(-0.48, 1.02, -0.16) },
    {
      t: 0.62,
      root: 0.74,
      p: [0, -0.29, 0.04],
      c: [39, 21, -8],
      g: [-0.06, 0.66, 0.46],
      d: [-0.14, -0.62, 0.77],
      e: [0, -0.78, -0.62],
      ...one(-0.46, 0.92, -0.22),
      fr: [0.14, 0, 0.92],
      fl: [-0.17, 0.05, 0.54],
    },
    {
      t: 0.7,
      root: 0.74,
      p: [0, -0.3, 0.04],
      c: [41, 24, -8],
      g: [-0.1, 0.62, 0.42],
      d: [-0.22, -0.66, 0.72],
      e: [-0.1, -0.72, -0.68],
      ...one(-0.45, 0.9, -0.23),
    },
    {
      t: 0.98,
      root: 0.74,
      p: [0, -0.27, 0.03],
      c: [36, 22, -7],
      g: [-0.09, 0.66, 0.43],
      d: [-0.2, -0.6, 0.77],
      e: [-0.1, -0.77, -0.62],
      ...one(-0.43, 0.92, -0.18),
      fr: [0.14, 0, 0.92],
      fl: [-0.17, 0.05, 0.54],
    },
    at(guard, 1.4, 0.74),
  ];
  // The blows of every axe, with one hand: the free fist goes along with the chest and swings back as he turns into the blow.
  const DEGREE = Math.PI / 180,
    fist = key => {
      if (!key.g) return key;
      if (!key.c || !key.p) return { ...key, lw: 0, hs: 0.17 };
      const angle = key.c[0] * DEGREE,
        bearing = key.c[1] * DEGREE,
        right = [Math.cos(bearing), 0, Math.sin(bearing)],
        point = [-Math.sin(bearing) * Math.sin(angle), Math.cos(angle), Math.cos(bearing) * Math.sin(angle)],
        fighter = [-Math.sin(bearing) * Math.cos(angle), -Math.sin(angle), Math.cos(bearing) * Math.cos(angle)];
      return {
        ...key,
        lw: 0,
        hs: 0.17,
        l: right.map((value, i) => key.p[i] + (i === 1 ? 0.7 : 0) - 0.36 * value + 0.34 * point[i] + 0.28 * fighter[i]),
      };
    };
  const attacks = attacksWith('orcaxe', 'smallaxe', ENEMY_NUMBERS.orcaxe, {
    guard,
    own: {
      slash3: swingClip('Leaping chop', 'He leaps and chops straight down', [0.52, 0.62, null, 1.04, 1.4], leap, 'parryL', { heavy: true }),
    },
    hand: key => (key.lw === 0 ? key : fist(key)),
    fr: RIGHT_FOOT,
    fl: LEFT_FOOT,
  });
  for (const id in attacks) prepareClip(attacks[id]);
  registerClips('orcaxe', { ...defenceClips(guard, hold), ...attacks }, { guard, hold, patch: moods(0.64, 1.04) });
  gait(
    'orcaxe',
    'Small axe',
    guard,
    hold,
    attacks,
    { g: [0.38, 0.74, 0.06], d: [0.1, -0.3, 0.95], e: [0, -0.95, -0.3], swing: 0.1 },
    { g: [0.38, 0.92, 0.08], d: [0.14, 0.28, 0.95], e: [0, -0.95, 0.28], swing: 0.16 },
  );
}
