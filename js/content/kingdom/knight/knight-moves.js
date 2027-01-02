// The Knight's clips with a sword in his right hand and a shield in his left: two cuts and a thrust, a block and two parries with the
// shield, and the fighters' own
// reactions with his stance put in. Same format, bones and tools as the other small enemies' (small-enemy-moves.js); the clips get knight_
// in front.
// The shield is held like the Sergeant's second stick: the left hand is at l, ld is up along the shield and le is where its front points.
import { REACTION_CLIPS, ROUND_END_CLIPS, MOVE_SETS, walkPose, runPose, GUARD_POSE, prepareClip } from '../../../definitions/moves.js';
import { ENEMY_NUMBERS } from '../../../definitions/numbers.js';
import { swingClip } from '../../../engines/small-enemies/key-poses.js';
import { registerClips, refitClip, attacksWith } from '../../../engines/small-enemies/small-enemy-moves.js';

const mix = (from, to, share) => from.map((value, i) => value + (to[i] - value) * share),
  unit = list => {
    const length = Math.hypot(...list) || 1;
    return list.map(x => x / length);
  },
  dot = (first, second) => first.reduce((sum, value, i) => sum + value * second[i], 0),
  clamp = x => Math.min(1, Math.max(0, x));
// His chest's own directions for a turn c: right, up and forward.
const axes = chest => {
  const angle = (chest[0] * Math.PI) / 180,
    bearing = (chest[1] * Math.PI) / 180;
  return [
    [Math.cos(bearing), 0, Math.sin(bearing)],
    [-Math.sin(bearing) * Math.sin(angle), Math.cos(angle), Math.cos(bearing) * Math.sin(angle)],
    [-Math.sin(bearing) * Math.cos(angle), -Math.sin(angle), Math.cos(bearing) * Math.cos(angle)],
  ];
};
const add = (...parts) => parts.reduce((sum, [value, scale]) => sum.map((x, i) => x + value[i] * scale), [0, 0, 0]),
  hip = pose => [pose.p[0], pose.p[1] + 0.7, pose.p[2]];
// Where the shield points when a pose doesn't say: away from his body, to the side on which the hand is. Once he lies down it lies flat,
// with its front up.
export const shieldDirection = pose => {
  const [right, up, forwards] = axes(pose.c),
    offset = pose.l.map((value, i) => value - hip(pose)[i]),
    side = dot(offset, right),
    ahead = dot(offset, forwards),
    flat = clamp((Math.abs(pose.c[0]) - 40) / 30);
  const direction = unit(mix(unit(add([right, side - 0.2], [forwards, Math.max(0, ahead) + 0.25])), [0, 1, 0], flat));
  return { ld: unit(add([up, 1], [direction, -dot(up, direction)])), le: direction };
};
// A key of the fighters' clips: the left hand comes off the sword and takes the shield along.
const free = key => {
  if (!key.g || !key.c || !key.p || key.ld) return key;
  const [right, up, ahead] = axes(key.c),
    leftHand = key.lw === 0 && key.l ? key.l : add([hip(key), 1], [right, -0.3], [up, 0.36], [ahead, 0.3]),
    pose = { ...key, lw: 0, hs: 0.17, l: leftHand };
  return { ...pose, ...shieldDirection(pose) };
};
const shielded = (hand, direction, elbow) => ({ lw: 0, hs: 0.17, l: hand, ld: direction, le: elbow });

// Ready: the shield in front of his left side, the sword drawn back beside his right hip with its point at the enemy.
export const guardPose = {
  p: [0, -0.09, 0],
  c: [6, -20, 0],
  g: [0.38, 0.62, 0.14],
  d: [-0.06, 0.5, 0.86],
  e: [0, -0.86, 0.5],
  ...shielded([-0.13, 1.04, 0.47], [-0.04, 0.99, 0.08], [-0.1, -0.08, 0.99]),
};
// The block: he ducks behind the shield and looks over its edge.
export const blockPose = {
  p: [0, -0.14, -0.04],
  c: [8, -10, 0],
  g: [0.4, 0.72, 0.02],
  d: [-0.02, 0.7, 0.71],
  e: [0, -0.71, 0.7],
  ...shielded([0.0, 1.08, 0.5], [-0.02, 0.99, 0.1], [0.02, -0.1, 0.99]),
};
const RIGHT_FOOT = [0.14, 0, 0.2],
  LEFT_FOOT = [-0.16, 0, -0.2],
  at = (pose, time, root, more) => ({
    t: time,
    root,
    ...pose,
    fr: [RIGHT_FOOT[0], 0, RIGHT_FOOT[2] + root],
    fl: [LEFT_FOOT[0], 0, LEFT_FOOT[2] + root],
    ...more,
  });
const leftAt = (x, y, z) => ({ lw: 0, hs: 0.17, l: [x, y, z] }); // only where the hand is: the shield finds its own way

// ---------- the combo: the cuts of every sword, with one hand, and in place of the third a thrust past the shield ----------
// He gathers himself behind the shield with the sword drawn far back, then the shield goes aside and the whole body goes in behind the
// point.
const stab = [
  {},
  {
    t: 0.13,
    root: 0.01,
    p: [0.02, -0.16, -0.04],
    c: [6, -50, 4],
    g: [0.46, 1.16, -0.06],
    d: [0.4, 0.36, 0.84],
    e: [0.2, -0.93, 0.3],
    ...leftAt(-0.08, 1.1, 0.49),
    fr: [0.14, 0, -0.17],
    fl: [-0.17, 0, 0.17],
  },
  {
    t: 0.27,
    root: 0.02,
    p: [0.02, -0.2, -0.1],
    c: [6, -62, 3],
    g: [0.42, 1.15, -0.27],
    d: [0.02, 0.05, 1],
    e: [0, -1, 0.05],
    ...leftAt(-0.02, 1.12, 0.48),
    fr: [0.14, 0.03, -0.14],
    fl: [-0.17, 0, 0.17],
  },
  {
    t: 0.39,
    root: 0.1,
    p: [0.02, -0.2, -0.1],
    c: [5, -66, 3],
    g: [0.41, 1.15, -0.31],
    d: [-0.01, 0.04, 1],
    e: [0, -1, 0.04],
    ...leftAt(-0.02, 1.12, 0.48),
    fr: [0.15, 0.12, 0.28],
    fl: [-0.17, 0, 0.17],
  },
  {
    t: 0.46,
    root: 0.4,
    p: [0.01, -0.19, 0.0],
    c: [10, -22, 1],
    g: [0.3, 1.16, 0.26],
    d: [-0.05, 0.03, 1],
    e: [0, -1, 0.03],
    ...leftAt(-0.28, 1.08, 0.36),
    fr: [0.14, 0.07, 0.74],
    fl: [-0.17, 0.02, 0.18],
  },
  {
    t: 0.52,
    root: 0.66,
    p: [0, -0.24, 0.09],
    c: [17, 30, -3],
    g: [0.1, 1.16, 0.72],
    d: [-0.03, 0.0, 1],
    e: [0, -1, 0],
    ...leftAt(-0.46, 1.0, 0.08),
    fr: [0.14, 0, 0.98],
    fl: [-0.17, 0.05, 0.24],
  },
  {
    t: 0.57,
    root: 0.72,
    p: [0, -0.27, 0.11],
    c: [19, 42, -4],
    g: [0.05, 1.15, 0.79],
    d: [-0.02, -0.01, 1],
    e: [0, -1, -0.01],
    ...leftAt(-0.5, 0.97, -0.06),
    fr: [0.14, 0, 0.98],
    fl: [-0.17, 0.07, 0.28],
  },
  {
    t: 0.63,
    root: 0.73,
    p: [0, -0.27, 0.11],
    c: [19, 45, -4],
    g: [0.04, 1.14, 0.79],
    d: [-0.02, -0.02, 1],
    e: [0, -1, -0.02],
    ...leftAt(-0.5, 0.96, -0.1),
    fr: [0.14, 0, 0.98],
    fl: [-0.17, 0.07, 0.28],
  },
  {
    t: 0.84,
    root: 0.73,
    p: [0, -0.26, 0.09],
    c: [17, 38, -3],
    g: [0.09, 1.1, 0.7],
    d: [-0.03, 0.03, 1],
    e: [0, -1, 0.03],
    ...leftAt(-0.48, 0.97, -0.02),
    fr: [0.14, 0, 0.98],
    fl: [-0.17, 0.06, 0.28],
  },
  {
    t: 1.06,
    root: 0.73,
    p: [0, -0.2, 0.03],
    c: [12, 8, -1],
    g: [0.3, 1.02, 0.36],
    d: [-0.02, 0.24, 0.97],
    e: [0, -0.97, 0.24],
    ...leftAt(-0.3, 1.0, 0.32),
    fr: [0.14, 0, 0.98],
    fl: [-0.17, 0.05, 0.42],
  },
  at(guardPose, 1.36, 0.73),
];
export const attackClips = attacksWith('knight', 'armingsword', ENEMY_NUMBERS.knight, {
  guard: guardPose,
  own: { slash3: swingClip('Thrust', 'Straight ahead, past the shield', [0.52, 0.62, null, 1.02, 1.36], stab, 'parryL', { heavy: true }) },
  hand: free,
  fr: RIGHT_FOOT,
  fl: LEFT_FOOT,
});

// ---------- block and parry, all with the shield ----------
const behindIt = (time, root, hipsOff, chestOff, shield, more) =>
    at(
      {
        ...blockPose,
        p: add([blockPose.p, 1], [hipsOff, 1]),
        c: add([blockPose.c, 1], [chestOff, 1]),
        g: add([blockPose.g, 1], [hipsOff, 1]),
        l: shield,
      },
      time,
      root,
      more,
    ),
  still = { fr: RIGHT_FOOT, fl: LEFT_FOOT },
  step = { fr: [RIGHT_FOOT[0], 0, 0.3], fl: LEFT_FOOT };
const bash = (name, fromHand, toHand, to0, to1, yaw) => ({
  name,
  total: 0.34,
  act: 0.06,
  keys: [
    at({ ...blockPose, c: [6, -10 - yaw * 0.2, 0], l: fromHand, le: to0 }, 0, 0),
    at({ ...blockPose, c: [6, -10 - yaw * 0.3, 0], l: fromHand, le: to0 }, 0.06, 0),
    at({ ...blockPose, p: [0, -0.15, 0.05], c: [9, -10 + yaw, 0], l: toHand, le: to1 }, 0.12, 0.06, step),
    at(
      {
        ...blockPose,
        p: [0, -0.15, 0.05],
        c: [9, -10 + yaw * 1.12, 0],
        l: add([toHand, 1], [[toHand[0] - fromHand[0], 0, 0], 0.08]),
        le: to1,
      },
      0.2,
      0.07,
      step,
    ),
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
    keys: [
      at(blockPose, 0, 0),
      behindIt(0.03, -0.05, [0, -0.05, -0.06], [-7, -2, 0], [0.0, 1.05, 0.38], still),
      behindIt(0.13, -0.14, [0, -0.07, -0.04], [-3, -1, 0], [0.0, 1.04, 0.42], still),
      at(blockPose, 0.3, -0.15),
    ],
  },
  joltH: {
    name: 'Block, take a jump attack',
    total: 0.3,
    keys: [
      behindIt(0, -0.04, [0, -0.12, -0.06], [6, 0, 0], [0.0, 1.06, 0.42], { fr: RIGHT_FOOT, fl: [LEFT_FOOT[0], 0, -0.24] }),
      behindIt(0.1, -0.12, [0, -0.2, -0.05], [12, 0, 0], [0.0, 0.96, 0.44], {
        fr: [RIGHT_FOOT[0], 0, 0.14],
        fl: [LEFT_FOOT[0], 0.02, -0.34],
      }),
      behindIt(0.18, -0.15, [0, -0.16, -0.04], [8, 0, 0], [0.0, 1.0, 0.45], { fr: [RIGHT_FOOT[0], 0, 0.07], fl: [LEFT_FOOT[0], 0, -0.35] }),
      at(blockPose, 0.3, -0.15),
    ],
  },
  parryL: bash('Parry to the left', [0.06, 1.14, 0.46], [-0.32, 1.18, 0.52], [0.2, -0.1, 0.97], [-0.62, 0.02, 0.78], -24),
  parryR: bash('Parry to the right', [-0.12, 1.14, 0.46], [0.2, 1.18, 0.54], [-0.2, -0.1, 0.97], [0.5, 0.02, 0.86], 26),
};

// On one knee he leans on his sword. When he has won he salutes with it.
const low = (x, y, z) => ({ lw: 0, l: [x, y, z] }),
  patch = {
    recoilL: { 0.09: low(-0.42, 0.92, 0.1), 0.2: low(-0.46, 0.8, -0.1), 0.34: low(-0.46, 0.8, -0.08), 0.52: low(-0.4, 0.86, 0.1) },
    stagger: {
      0.38: { g: [0.44, 0.9, 0.34], d: [0.4, -0.62, 0.67] },
      0.48: { g: [0.31, 0.8, 0.42], d: [0.1, -0.92, 0.36] },
      0.76: { g: [0.31, 0.81, 0.42], d: [0.1, -0.92, 0.36] },
      1.06: { g: [0.31, 0.8, 0.42], d: [0.1, -0.92, 0.36] },
      1.28: { g: [0.3, 0.94, 0.3], d: [0.02, 0.2, 0.98] },
    },
    victory: {
      0.3: { c: [0, -6, 0], g: [0.24, 1.1, 0.36], d: [0.06, 0.98, 0.1], e: [-1, 0, 0], l: [-0.34, 0.86, 0.18], look: 0 },
      0.46: { g: [0.13, 1.2, 0.4], d: [0, 1, 0.02], e: [-1, 0, 0] },
      0.64: { c: [-2, -6, 0], g: [0.12, 1.21, 0.4], d: [0, 1, 0.02], e: [-1, 0, 0], l: [-0.35, 0.85, 0.16], look: -4 },
      0.9: { c: [-2, -6, 0], g: [0.12, 1.21, 0.4], d: [0, 1, 0.02], e: [-1, 0, 0], l: [-0.35, 0.85, 0.16], look: -4 },
    },
  };
const own = clip => ({ ...clip, keys: clip.keys.map(free) });
for (const set of [REACTION_CLIPS, ROUND_END_CLIPS])
  for (const id in set) clips[id] = own(refitClip(set[id], id, guardPose, blockPose, patch));
for (const id in attackClips) {
  attackClips[id].keys = attackClips[id].keys.map(free);
  prepareClip(attackClips[id]);
}
MOVE_SETS.knight = { guard: guardPose, off: shieldDirection };
registerClips('knight', clips, { guard: guardPose, hold: blockPose });

// Between fights he marches with the sword against his shoulder and the shield at his side. relax goes from 0 (guard) to 1.
const SIDE = { l: [-0.36, 0.84, 0.08], ld: [0.04, 1, 0.06], le: [-0.97, 0.04, 0.22] },
  MARCH = { g: [0.35, 0.88, 0.17], d: [0.06, 0.97, -0.22], e: [0, 0.22, 0.97] };
const walk = (phase, speedRight, speedAhead, relax = 1) => {
  const pose = walkPose(phase, speedRight, speedAhead, relax),
    swing = Math.cos(2 * Math.PI * (phase - 0.05)) * Math.max(-1, Math.min(1, speedAhead / 1.1)),
    sway = (value, scale) => [value[0], value[1] + 0.012 * Math.abs(swing), value[2] + scale * swing];
  pose.p[1] += (guardPose.p[1] - GUARD_POSE.p[1]) * (1 - relax);
  pose.c = pose.c.map((value, i) => value + (guardPose.c[i] - GUARD_POSE.c[i]) * (1 - relax));
  const to = { ...MARCH, ...SIDE, g: sway(MARCH.g, 0.025), l: sway(SIDE.l, -0.07) };
  for (const name in to) pose[name] = mix(guardPose[name], to[name], relax);
  pose.lw = 0;
  pose.hs = 0.17;
  return pose;
};
const run = (phase, speedRight, speedAhead) => {
  const pose = runPose(phase, speedRight, speedAhead),
    swing = Math.cos(2 * Math.PI * phase) * Math.max(-1, Math.min(1, speedAhead / 5));
  return Object.assign(pose, {
    g: [0.38, 0.94, 0.08 + 0.12 * swing],
    d: [0.1, 0.5, 0.86],
    e: [0, -0.86, 0.5],
    ...shielded([-0.27, 1.02, 0.34 - 0.05 * swing], [-0.04, 0.98, 0.18], [-0.55, -0.14, 0.82]),
  });
};
MOVE_SETS.knight = {
  name: 'Sword and shield',
  fits: ['knight'],
  guard: guardPose,
  hold: blockPose,
  off: shieldDirection,
  attacks: attackClips,
  walkPose: walk,
  runPose: run,
  sprintPose: run,
};
