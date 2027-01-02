// The Scout's clips with his stick: three swings, a block with the stick held across, parries, and the fighters' own reactions with his
// stance put in.
// Same format, bones and tools as the fighters' weapons in moves.js; the clips get stick_ in front. He has no other attacks, so there are
// none here.
import { GUARD_POSE, MOVE_SETS, walkPose, runPose, curveAt, prepareClip, addMomentum } from '../../../definitions/moves.js';
import { ENEMY_NUMBERS } from '../../../definitions/numbers.js';
import { WEAPON_CLASSES } from '../../../definitions/weapon-classes.js';
import { keyAt } from '../../../engines/small-enemies/key-poses.js';
import { registerClips, attacksWith } from '../../../engines/small-enemies/small-enemy-moves.js';

// Ready like a batter: the stick up beside the right shoulder. The block holds it across the body with the hands far apart.
const guard = WEAPON_CLASSES.stick.rest.guard;
const hold = WEAPON_CLASSES.stick.rest.block;
const ready = (time, root) => keyAt(guard, time, root),
  held = (time, root) => keyAt(hold, time, root);

const attacks = attacksWith('stick', 'stick', ENEMY_NUMBERS.scout, { guard });
addMomentum('sword', attacks, { curve:curveAt, prepare:prepareClip });

const clips = {
  block: { name: 'Block, raise', total: 0.08, keys: [ready(0, 0), held(0.08, 0)] },
  lower: { name: 'Block, lower', total: 0.15, keys: [held(0, 0), ready(0.15, 0)] },
  jolt: {
    name: 'Block, take a hit',
    total: 0.3,
    keys: [
      held(0, 0),
      {
        t: 0.03,
        root: -0.05,
        p: [0, -0.15, -0.09],
        c: [-6, -8, 0],
        g: [0.18, 1.24, 0.31],
        d: [0.76, 0.64, 0.06],
        e: [-0.1, -0.1, 1],
        hs: 0.42,
      },
      { t: 0.13, root: -0.14, p: [0, -0.17, -0.07], c: [-3, -7, 0], g: [0.18, 1.22, 0.34], d: [0.75, 0.65, 0.1] },
      held(0.3, -0.15),
    ],
  },
  joltH: {
    name: 'Block, take a jump attack',
    total: 0.3,
    keys: [
      { ...held(0, -0.04), p: [0, -0.24, -0.1], c: [8, -6, 0], g: [0.18, 1.2, 0.34], fr: [0.14, 0, 0.2], fl: [-0.16, 0, -0.24] },
      { t: 0.1, root: -0.12, p: [0, -0.31, -0.08], c: [14, -6, 0], g: [0.18, 1.1, 0.36], fr: [0.14, 0, 0.14], fl: [-0.16, 0.02, -0.34] },
      { t: 0.18, root: -0.15, p: [0, -0.27, -0.07], c: [10, -6, 0], g: [0.18, 1.14, 0.37], fr: [0.13, 0, 0.07], fl: [-0.15, 0, -0.35] },
      held(0.3, -0.15),
    ],
  },
  // The stick is snapped to one side with both hands, like a door.
  parryL: {
    name: 'Parry to the left',
    total: 0.34,
    act: 0.06,
    keys: [
      { ...held(0, 0), p: [0, -0.12, 0.02], c: [6, 8, 0], g: [0.08, 1.3, 0.44], d: [0.34, 0.9, 0.28], e: [-0.8, -0.1, 0.5] },
      { ...held(0.06, 0), p: [0, -0.12, 0.02], c: [6, 12, 0], g: [0.07, 1.3, 0.46], d: [0.3, 0.91, 0.28], e: [-0.8, -0.1, 0.5] },
      {
        t: 0.12,
        root: 0.06,
        p: [-0.02, -0.15, 0.05],
        c: [8, 38, -3],
        g: [-0.12, 1.3, 0.48],
        d: [-0.34, 0.9, 0.28],
        e: [-0.9, -0.3, 0.2],
        fr: [0.13, 0, 0.3],
      },
      {
        t: 0.2,
        root: 0.07,
        p: [-0.02, -0.15, 0.05],
        c: [8, 41, -3],
        g: [-0.14, 1.29, 0.47],
        d: [-0.4, 0.88, 0.26],
        e: [-0.9, -0.3, 0.2],
        fr: [0.13, 0, 0.3],
      },
      held(0.34, 0.05),
    ],
  },
  parryR: {
    name: 'Parry to the right',
    total: 0.34,
    act: 0.06,
    keys: [
      { ...held(0, 0), p: [0, -0.12, 0.02], c: [6, -6, 0], g: [0.22, 1.24, 0.44], d: [0.62, 0.74, 0.26], e: [0.8, -0.5, 0.3] },
      { ...held(0.06, 0), p: [0, -0.12, 0.02], c: [6, -10, 0], g: [0.24, 1.24, 0.45], d: [0.64, 0.72, 0.26], e: [0.8, -0.5, 0.3] },
      {
        t: 0.12,
        root: 0.06,
        p: [0.02, -0.15, 0.05],
        c: [8, -32, 3],
        g: [0.36, 1.22, 0.36],
        d: [0.88, 0.4, 0.24],
        e: [0.4, -0.8, 0],
        fr: [0.13, 0, 0.3],
      },
      {
        t: 0.2,
        root: 0.07,
        p: [0.02, -0.15, 0.05],
        c: [8, -35, 3],
        g: [0.37, 1.21, 0.34],
        d: [0.9, 0.36, 0.2],
        e: [0.4, -0.8, 0],
        fr: [0.13, 0, 0.3],
      },
      held(0.34, 0.05),
    ],
  },
};

// The rest are the fighters' own clips with his stance in place of theirs, and a few keys changed.
const patch = {
  stagger: {
    0.38: { g: [0.46, 0.95, 0.34], d: [0.4, -0.62, 0.67] },
    0.48: { g: [0.31, 0.86, 0.42], d: [0.1, -0.92, 0.36] },
    0.76: { g: [0.31, 0.87, 0.42], d: [0.1, -0.92, 0.36] },
    1.06: { g: [0.31, 0.86, 0.42], d: [0.1, -0.92, 0.36] },
    1.28: { g: [0.26, 0.96, 0.38], d: [0.3, 0.3, 0.9] },
  }, // he leans on the stick
  victory: {
    0.3: { g: [0.32, 0.98, 0.24], d: [0.14, 0.86, -0.48], e: [0, 0.5, 0.86] },
    0.46: { g: [0.33, 1.0, 0.2], d: [0.12, 0.72, -0.68], e: [0, 0.68, 0.73] },
    0.64: { g: [0.32, 1.0, 0.14], d: [0.18, 0.66, -0.73], e: [0, 0.73, 0.68] },
    0.9: { g: [0.32, 1.0, 0.14], d: [0.18, 0.64, -0.75], e: [0, 0.75, 0.66] },
  },
}; // on his shoulder
registerClips('stick', { ...clips, ...attacks }, { guard, hold, patch });

// Between fights he marches with the stick on his shoulder. relax goes from 0 (guard) to 1, as for the other weapons.
const mix = (from, to, share) => from.map((value, i) => value + (to[i] - value) * share),
  carry = { d: [0.16, 0.6, -0.78], e: [0, 0.79, 0.61] };
const walk = (phase, speedRight, speedAhead, relax = 1) => {
  const pose = walkPose(phase, speedRight, speedAhead, relax),
    swing = Math.cos(2 * Math.PI * (phase - 0.05)) * Math.max(-1, Math.min(1, speedAhead / 1.1));
  pose.p[1] += (guard.p[1] - GUARD_POSE.p[1]) * (1 - relax);
  pose.c = pose.c.map((value, i) => value + (guard.c[i] - GUARD_POSE.c[i]) * (1 - relax));
  pose.g = mix(guard.g, [0.31, 1.0 + 0.012 * swing, 0.17], relax);
  pose.d = mix(guard.d, carry.d, relax);
  pose.e = mix(guard.e, carry.e, relax);
  pose.hs = guard.hs;
  return pose;
};
const run = (phase, speedRight, speedAhead) => {
  const pose = runPose(phase, speedRight, speedAhead);
  return Object.assign(pose, { g: [0.31, 0.98, 0.22], d: [0.18, 0.7, -0.69], e: [0, 0.7, 0.71], hs: guard.hs });
};
MOVE_SETS.stick = { name: 'Stick', fits: ['stick'], guard, hold, attacks, walkPose: walk, runPose: run, sprintPose: run };
