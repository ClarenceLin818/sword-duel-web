// The Samurai's clips with his katana: the cuts of every sword with a rising one of his own in the middle, a block and two parries, and the
// fighters' own reactions with
// his stance put in. Same format, bones and tools as the other small enemies' (small-enemy-moves.js); the clips get samurai_ in front.
// While nobody is about, the sword is in its scabbard.
import { WEAPON_CLASSES } from '../../../definitions/weapon-classes.js';
import { GUARD_POSE, MOVE_SETS, walkPose, runPose, curveAt, prepareClip, addMomentum } from '../../../definitions/moves.js';
import { ENEMY_NUMBERS } from '../../../definitions/numbers.js';
import { swingClip } from '../../../engines/small-enemies/key-poses.js';
import { registerClips, attacksWith } from '../../../engines/small-enemies/small-enemy-moves.js';
import { at, defenceClips } from '../../../engines/small-enemies/defence-clips.js';
import { SCABBARD } from './samurai-armor.js';

const two = { lw: 1, l: [-0.1, 1.1, 0.42], hs: 0.18 },
  LEFT_FOOT = [-0.16, 0, -0.2];
// Ready: the sword upright beside his right shoulder. The block holds it slanting across his chest.
export const guardPose = { ...WEAPON_CLASSES.sword.rest.guard, p: [0, -0.08, 0], c: [3, -6, 0], hs: 0.18 };
export const blockPose = {
  p: [0, -0.11, -0.03],
  c: [3, -8, 0],
  g: [0.16, 0.9, 0.44],
  d: [-0.7, 0.7, 0.14],
  e: [0.1, -0.1, 0.99],
  hs: 0.18,
};

// ---------- the sword in its scabbard ----------
// Where his hands and the sword are, given his hips and chest. out: how far the sword is drawn, in metres. The hips turn as in solvePose()
// in
// pose.js.
export const sheathedPose = (pose, out = 0) => {
  const angle = ((pose.c[1] * 0.45 + (pose.hy || 0)) * Math.PI) / 180,
    bearing = (pose.c[0] * 0.4 * Math.PI) / 180,
    turn = ([x, y, z]) => {
      const movedY = y * Math.cos(bearing) - z * Math.sin(bearing),
        movedZ = y * Math.sin(bearing) + z * Math.cos(bearing);
      return [x * Math.cos(angle) - movedY * Math.sin(angle), x * Math.sin(angle) + movedY * Math.cos(angle), movedZ];
    };
  const way = value => {
      const [x, y, z] = turn(value);
      return [-x, z, -y];
    },
    place = value => {
      const [x, y, z] = way([value[0], value[1], value[2] - 74.2]);
      return [x / 100 + pose.p[0], y / 100 + 0.7 + pose.p[1], z / 100 + pose.p[2]];
    };
  const near = scale => place(SCABBARD.mouth.map((value, i) => value + SCABBARD.along[i] * scale));
  return { g: near(-SCABBARD.hilt - out * 100), d: way(SCABBARD.along), e: way(SCABBARD.up), l: near(1.5), lw: 0, hs: 0.18 };
};
const mix = (from, to, share) => from.map((value, i) => value + (to[i] - value) * share),
  blend = (start, end, scale) => {
    const result = {};
    for (const chest of ['g', 'd', 'e', 'l']) result[chest] = mix(start[chest], end[chest], scale);
    result.lw = start.lw + (end.lw - start.lw) * scale;
    result.hs = 0.18;
    return result;
  };
// the point has just left the scabbard and comes round in front of him
const SWEEP = { g: [0.1, 1.12, 0.5], d: [-0.84, 0.34, 0.4], e: [0.38, -0.1, 0.92], lw: 0, l: [-0.2, 0.95, 0.22], hs: 0.18 };

// ---------- the combo: the cuts of every sword, but the second one is his own ----------
// The way back up: from beside his left knee to over his right shoulder.
export const risingCut = swingClip(
  'Rising cut',
  'Low left to high right',
  [0.34, 0.43, 0.5, 0.64, 1.0],
  [
    {},
    {
      t: 0.12,
      root: 0.02,
      p: [-0.03, -0.19, 0.03],
      c: [15, 54, -6],
      g: [-0.32, 0.86, 0.12],
      d: [-0.8, -0.4, -0.44],
      e: [-0.58, 0.24, 0.78],
      ...two,
      fl: [-0.18, 0.1, -0.1],
    },
    {
      t: 0.23,
      root: 0.08,
      p: [-0.03, -0.19, 0.03],
      c: [13, 60, -5],
      g: [-0.33, 0.86, 0.07],
      d: [-0.66, -0.42, -0.62],
      e: [-0.68, 0.52, 0.52],
      fl: [-0.18, 0.11, 0.1],
    },
    { t: 0.3, root: 0.27, c: [10, 28, -1], g: [-0.2, 0.93, 0.41], d: [-0.66, -0.3, 0.69], e: [0.4, 0.62, 0.67] },
    {
      t: 0.34,
      root: 0.35,
      p: [0, -0.13, 0.06],
      c: [6, 6, 1],
      g: [0.01, 1.06, 0.55],
      d: [-0.1, 0.04, 0.99],
      e: [0.66, 0.75, 0.04],
      fr: [0.14, 0, 0.2],
      fl: [-0.17, 0, 0.52],
    },
    { t: 0.385, root: 0.37, c: [1, -15, 3], g: [0.21, 1.23, 0.46], d: [0.48, 0.42, 0.77], e: [0.62, 0.46, -0.63] },
    {
      t: 0.43,
      root: 0.37,
      p: [0.02, -0.08, 0.03],
      c: [-3, -31, 4],
      g: [0.34, 1.36, 0.26],
      d: [0.68, 0.7, 0.2],
      e: [0.45, -0.2, -0.87],
      fr: [0.14, 0, 0.2],
      fl: [-0.17, 0, 0.52],
    },
    {
      t: 0.5,
      root: 0.37,
      p: [0.02, -0.07, 0.03],
      c: [-4, -35, 4],
      g: [0.36, 1.4, 0.18],
      d: [0.6, 0.8, -0.02],
      e: [0.3, -0.25, -0.92],
      fr: [0.14, 0, 0.2],
      fl: [-0.17, 0, 0.52],
      ...two,
    },
    {
      t: 0.64,
      root: 0.37,
      c: [-3, -33, 4],
      g: [0.35, 1.38, 0.19],
      d: [0.56, 0.83, 0.02],
      e: [0.3, -0.2, -0.93],
      fr: [0.14, 0, 0.2],
      fl: [-0.17, 0, 0.52],
    },
    { t: 0.82, fr: [0.14, 0.05, 0.4], fl: [-0.17, 0, 0.42] },
    at(guardPose, 1.0, 0.37),
  ],
  'parryR',
);
export const attackClips = attacksWith('samurai', 'katana', ENEMY_NUMBERS.samurai, {
  guard: guardPose,
  own: { slash2: risingCut },
  fr: [0.14, 0, 0.2],
  fl: LEFT_FOOT,
});
addMomentum('sword', attackClips, { curve: curveAt, prepare: prepareClip });

// ---------- when he has won: he flicks the blade clean, puts it away and bows ----------
const feet = { fr: [0.13, 0, 0.12], fl: [-0.14, 0, -0.06] },
  sizeAt = (hips, chest, out) => ({ p: hips, c: chest, ...sheathedPose({ p: hips, c: chest }, out) });
const victory = {
  name: 'Victory',
  total: 2.6,
  point: 9,
  keys: [
    { ...at(guardPose, 0, 0), look: 0 },
    {
      t: 0.22,
      root: 0,
      p: [0.01, -0.05, 0],
      c: [0, -24, 2],
      g: [0.38, 1.28, 0.14],
      d: [0.42, 0.86, -0.28],
      e: [0.3, 0.1, 0.95],
      ...two,
      lw: 0,
      l: [-0.24, 0.96, 0.2],
      ...feet,
    },
    {
      t: 0.4,
      p: [0.01, -0.06, 0],
      c: [3, -6, 0],
      g: [0.42, 0.86, 0.3],
      d: [0.66, -0.52, 0.54],
      e: [0.4, -0.75, -0.5],
      lw: 0,
      l: [-0.24, 0.95, 0.2],
    },
    {
      t: 0.8,
      p: [0.01, -0.05, 0],
      c: [2, -6, 0],
      g: [0.42, 0.84, 0.28],
      d: [0.64, -0.56, 0.52],
      e: [0.4, -0.75, -0.5],
      l: [-0.22, 0.95, 0.21],
    },
    { t: 1.12, p: [0, -0.03, 0], c: [2, 8, 0], ...SWEEP, look: 8 },
    { t: 1.38, ...sizeAt([0, -0.03, 0], [2, 4, 0], 0.42), look: 14 },
    { t: 1.8, ...sizeAt([0, -0.02, 0], [1, 0, 0], 0), look: 4 },
    { t: 2.1, ...sizeAt([0, -0.02, -0.03], [20, 0, 0], 0), look: 12, ...feet },
    { t: 2.3, ...sizeAt([0, -0.02, -0.03], [20, 0, 0], 0), look: 12 },
    { t: 2.6, root: 0, ...sizeAt([0, -0.02, 0], [1, 0, 0], 0), look: 0, ...feet },
  ],
};
const patch = {
  stagger: {
    0.38: { g: [0.44, 0.92, 0.34], d: [0.4, -0.62, 0.67] },
    0.48: { g: [0.31, 0.8, 0.42], d: [0.1, -0.92, 0.36] },
    0.76: { g: [0.31, 0.81, 0.42], d: [0.1, -0.92, 0.36] },
    1.06: { g: [0.31, 0.8, 0.42], d: [0.1, -0.92, 0.36] },
    1.28: { g: [0.28, 1.0, 0.36], d: [0.2, 0.5, 0.84] },
  },
}; // on one knee he leans on the sword
registerClips('samurai', { ...defenceClips(guardPose, blockPose), ...attackClips, victory }, { guard: guardPose, hold: blockPose, patch });

// ---------- walking and running ----------
// relax goes from 0 (guard) to 1, when the sword is in its scabbard with his hand on it. On the way he draws it: out along the scabbard,
// round in front of him, up to his shoulder.
const walk = (phase, speedRight, speedAhead, relax = 1) => {
  const nextPose = walkPose(phase, speedRight, speedAhead, relax);
  nextPose.p[1] += (guardPose.p[1] - GUARD_POSE.p[1]) * (1 - relax);
  nextPose.c = nextPose.c.map((value, i) => value + (guardPose.c[i] - GUARD_POSE.c[i]) * (1 - relax));
  const right = relax,
    ready = { ...guardPose, ...two },
    pose =
      right <= 0.3
        ? blend(ready, SWEEP, right / 0.3)
        : right <= 0.62
          ? blend(SWEEP, sheathedPose(nextPose, 0.42), (right - 0.3) / 0.32)
          : sheathedPose(nextPose, 0.42 * (1 - (right - 0.62) / 0.38));
  return Object.assign(nextPose, pose);
};
const run = (phase, speedRight, speedAhead) => {
  const pose = runPose(phase, speedRight, speedAhead),
    swing = Math.cos(2 * Math.PI * phase) * Math.max(-1, Math.min(1, speedAhead / 5));
  return Object.assign(pose, { g: [0.29, 1.1 + 0.012 * swing, 0.24], d: [0.16, 0.88, -0.44], e: [0, 0.45, 0.89], ...two });
};
MOVE_SETS.samurai = {
  name: 'Katana',
  fits: ['samurai'],
  guard: guardPose,
  hold: blockPose,
  attacks: attackClips,
  walkPose: walk,
  runPose: run,
  sprintPose: run,
};
