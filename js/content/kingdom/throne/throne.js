// The end of Kingsbell Road: the player stabs the king on his throne, takes his crown, throws him aside, puts the crown on, turns round and
// sits down in his place with a smirk. Asked for as a cutscene that begins with the button in front of the king, or with any attack on him.
// With friends who want the crown too there is more, all asked for by Clarence: the challengers roar into the camera one after the other,
// then the first player steps down from the throne with the crown on and roars last. After the fight whoever is left takes the crown off
// the first player's body, unless they are that player, drags everyone they have beaten to the foot of the platform, and sits down with a
// smirk. The very last shot goes from the new king's face slowly back through the hall.
// Here is what happens when: where the player and the king are, how they hold themselves and where the camera is. The rules around it are
// in kingdom.js, the king's body in king-model.js, his drawing in king-view.js.
// Everything is measured from the middle of the throne on its dais: f metres in front of it, z metres to its side as on the map, up metres
// above the dais. t: seconds since it began.
import { EXTRA_CLIPS, prepareClip, samplePose } from '../../../definitions/moves.js';
import { THRONES } from '../kingdom-endzone.js';

const [THRONE_X, THRONE_Z] = THRONES[0],
  clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x)),
  ease = x => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  },
  lerp = (from, to, blend) => from + (to - from) * blend,
  over = (time, from, to) => ease((time - from) / (to - from));
// comes: the player stands before the king. stab: the weapon hits. takes: the crown comes off his head. grab: a fist on his collar. flings:
// he is let go of. falls: he hits the floor. crowns: the crown sits on the player's head. sits: the player is on the seat. total: then the
// result shows.
export const THRONE_TIMES = {
  comes: 1.2,
  stab: 2.05,
  frees: 3.1,
  takes: 3.5,
  grab: 3.8,
  flings: 4.35,
  falls: 4.92,
  crowns: 5.55,
  turns: [5.7, 6.7],
  sits: 7.6,
  total: 10.2,
  near: 3,
  sword: 1.42,
  axe: 1.42,
  spear: 1.9,
  plate: 0.18,
  finale: 10, // sword, axe, spear: how far in front of the king the player stands to stab him. finale: how long the last shot is
  from: 6,
  walks: 3,
  lifts: 3.6,
  // if the first player has left the game, their crown lies on the seat: how far off the winner starts, when they are there, when they lift
  // it, and how far in front of it they stand
  second: 0.92,
  back: 3.1,
  walk: 4.6,
}; // if the winner wears it already: when this begins, because they only have to turn round and sit, and how far off they start
// how: 0 the king is killed, 1 the winner takes the crown off the empty seat, 2 the winner wears it already and only sits down.
export const toWorld = (fighter, z = 0) => [THRONE_X - fighter, THRONE_Z + z];
export const fromWorld = (x, z) => [THRONE_X - x, z - THRONE_Z]; // the other way round

// ---------- the player ----------
// from: [f, z, yaw] where they stood, type: of their weapon. Gives { f, z, yaw, up }. Yaw as in the rules: towards the throne is a quarter
// turn.
const IN = Math.PI / 2;
export function playerPlaceAt(time, from, type, how) {
  const timing = THRONE_TIMES,
    long = how ? (how > 1 ? 0.7 : timing.second) : timing[type],
    starts = how > 1 ? timing.back : 0,
    there = how ? (how > 1 ? timing.turns[0] : timing.walks) : timing.comes,
    [angle, to] = timing.turns,
    share = clamp((time - starts) / (there - starts)),
    blend = how ? lerp(share, ease(share), 0.5) : ease(share),
    turn = Math.atan2(Math.sin(IN - from[2]), Math.cos(IN - from[2])),
    close = how ? 0 : over(time, timing.frees, timing.takes - 0.05);
  const fighter =
    time < there
      ? lerp(from[0], long, blend)
      : lerp(lerp(lerp(long, 1.08, close), 0.7, over(time, angle, to)), 0, over(time, to + 0.15, timing.sits));
  return {
    f: fighter,
    z: time < there ? lerp(from[1], 0, blend) : 0,
    yaw: from[2] + turn * over(time, 0, 0.7) - Math.PI * over(time, angle, to),
    up: timing.plate * over(time, angle + 0.1, angle + 0.45),
  };
}

const grip = (grip, direction, elbow = [0, 1, 0]) => ({ g: grip, d: direction, e: elbow }),
  seat = { fr: [0.17, 0, 0.4], fl: [-0.17, 0, 0.4] };
// The clip after they have walked up. planted: how the weapon is held on the throne.
const stab = [
  {
    t: 1.2,
    p: [0, -0.03, 0],
    c: [6, -12, 0],
    ...grip([0.2, 0.95, 0.28], [-0.05, 0.12, 1]),
    lw: 1,
    l: [-0.3, 0.8, 0.25],
    look: 0,
    fr: [0.16, 0, -0.18],
    fl: [-0.14, 0, 0.2],
  },
  {
    t: 1.72,
    p: [0.02, -0.1, -0.11],
    c: [3, -44, 0],
    ...grip([0.31, 1.0, -0.04], [-0.06, 0.03, 1]),
    lw: 1,
    l: [-0.3, 0.8, 0.25],
    look: 2,
    fr: [0.18, 0, -0.34],
    fl: [-0.14, 0, 0.24],
  },
  {
    t: 1.94,
    p: [0.02, -0.11, -0.13],
    c: [2, -47, 0],
    ...grip([0.32, 1.0, -0.08], [-0.06, 0.03, 1]),
    lw: 1,
    l: [-0.3, 0.8, 0.25],
    look: 2,
    fr: [0.18, 0, -0.34],
    fl: [-0.14, 0, 0.24],
  },
  {
    t: 2.06,
    p: [0, -0.14, 0.16],
    c: [17, 20, 0],
    ...grip([0.05, 0.98, 0.6], [0, 0.03, 1]),
    lw: 1,
    l: [-0.3, 0.8, 0.25],
    look: -8,
    fr: [0.18, 0.02, -0.42],
    fl: [-0.14, 0, 0.36],
  },
  {
    t: 2.25,
    p: [0, -0.15, 0.19],
    c: [19, 24, 1],
    ...grip([0.04, 0.99, 0.64], [0, 0.04, 1]),
    lw: 1,
    l: [-0.3, 0.8, 0.25],
    look: -8,
    fr: [0.18, 0.03, -0.42],
    fl: [-0.14, 0, 0.36],
  },
  {
    t: 2.85,
    p: [0, -0.13, 0.18],
    c: [16, 20, 2],
    ...grip([0.04, 1.0, 0.62], [0, 0.05, 1]),
    lw: 1,
    l: [-0.3, 0.8, 0.25],
    look: -6,
    fr: [0.18, 0.02, -0.4],
    fl: [-0.14, 0, 0.36],
  },
  {
    t: 3.12,
    p: [0, -0.09, -0.03],
    c: [5, -20, 0],
    ...grip([0.32, 0.92, 0.1], [0.06, 0.02, 1]),
    lw: 0,
    l: [-0.2, 0.92, 0.34],
    look: 0,
    fr: [0.18, 0, -0.3],
    fl: [-0.14, 0, 0.2],
  },
];
// Then the left hand takes his crown and holds it up, out of the way, while the right fist has him by the collar and throws him past the
// player's left side.
const throws = [
  {
    t: 3.34,
    p: [0, -0.06, 0.06],
    c: [14, -16, 0],
    ...grip([0.34, 0.88, 0.12], [0.5, 0.55, 0.67]),
    l: [-0.1, 1.5, 0.62],
    look: -4,
    fr: [0.18, 0, -0.26],
    fl: [-0.14, 0, 0.2],
  },
  {
    t: 3.52,
    p: [0, -0.06, 0.09],
    c: [17, -20, 0],
    ...grip([0.34, 0.92, 0.2], [0.5, 0.75, 0.43]),
    l: [-0.05, 1.55, 0.74],
    look: -4,
    fr: [0.17, 0, -0.2],
    fl: [-0.15, 0, 0.19],
  },
  {
    t: 3.8,
    p: [0, -0.07, 0.12],
    c: [14, 6, 0],
    ...grip([0.1, 1.02, 0.66], [0.45, 0.86, 0.25]),
    l: [-0.42, 1.74, 0.3],
    look: -6,
    fr: [0.17, 0, -0.16],
    fl: [-0.15, 0, 0.19],
  },
  {
    t: 3.96,
    p: [0, -0.1, 0.06],
    c: [10, -10, 0],
    ...grip([0.16, 1.0, 0.56], [0.45, 0.86, 0.25]),
    l: [-0.46, 1.8, 0.14],
    look: -4,
    fr: [0.17, 0, -0.2],
    fl: [-0.15, 0, 0.19],
  },
  {
    t: 4.35,
    p: [-0.04, -0.1, -0.02],
    c: [8, 50, -6],
    ...grip([-0.22, 1.02, 0.5], [0.3, 0.88, 0.36]),
    l: [-0.52, 1.8, -0.06],
    look: 0,
    fr: [0.18, 0, 0.16],
    fl: [-0.24, 0, -0.12],
  },
  {
    t: 4.6,
    p: [-0.05, -0.11, -0.03],
    c: [13, 62, -8],
    ...grip([-0.3, 0.9, 0.42], [0.1, 0.7, 0.7]),
    l: [-0.54, 1.78, -0.08],
    look: 4,
    fr: [0.18, 0.02, 0.18],
    fl: [-0.25, 0, -0.14],
  },
  {
    t: 4.9,
    p: [-0.02, -0.05, -0.01],
    c: [5, 34, -3],
    ...grip([0.26, 0.8, 0.3], [0.8, 0.1, 0.58]),
    l: [-0.42, 1.86, 0.08],
    look: 2,
    fr: [0.16, 0, 0.08],
    fl: [-0.17, 0, -0.06],
  },
];
// Instead of all that, the second time: they bend down, take the crown off the seat and look at it.
const rest = grip([0.42, 0.72, -0.06], [0.55, -0.42, -0.72]),
  feet = { fr: [0.17, 0, -0.12], fl: [-0.15, 0, 0.16] },
  lifts = [
    { t: 3.0, p: [0, -0.02, 0], c: [4, 0, 0], ...rest, l: [-0.33, 0.7, 0.1], look: 4, ...feet },
    { t: 3.45, p: [0, -0.2, -0.04], c: [40, -12, 0], ...rest, l: [-0.1, 0.8, 0.72], look: -6, ...feet },
    { t: 3.64, p: [0, -0.2, -0.04], c: [40, -12, 0], ...rest, l: [-0.09, 0.78, 0.74], look: -6, ...feet },
    { t: 4.15, p: [0, -0.02, 0], c: [2, -6, 0], ...rest, l: [-0.12, 1.36, 0.52], look: 6, ...feet },
    { t: 4.7, p: [0, -0.02, 0], c: [0, -4, 0], ...rest, l: [-0.13, 1.4, 0.5], look: 4, ...feet },
    { t: 5.05, p: [0, -0.01, 0], c: [-4, 0, 0], ...rest, l: [-0.24, 1.82, 0.36], look: 2, ...feet },
  ];
// And then, both times: the crown goes on, and they turn round and sit.
const crowns = [
    {
      t: 5.3,
      p: [0, -0.02, 0],
      c: [-2, 4, 0],
      ...grip([0.42, 0.72, -0.04], [0.52, -0.46, -0.72]),
      l: [-0.22, 1.92, 0.18],
      look: 4,
      fr: [0.15, 0, 0.05],
      fl: [-0.15, 0, -0.03],
    },
    {
      t: 5.56,
      p: [0, -0.02, 0],
      c: [-3, 0, 0],
      ...grip([0.41, 0.71, -0.04], [0.48, -0.49, -0.73]),
      l: [-0.22, 1.8, 0.18],
      look: 4,
      fr: [0.14, 0, 0.05],
      fl: [-0.15, 0, -0.03],
    },
    {
      t: 5.72,
      p: [0, -0.02, 0],
      c: [-2, 2, 0],
      ...grip([0.41, 0.71, -0.04], [0.48, -0.49, -0.73]),
      l: [-0.24, 1.72, 0.24],
      look: 2,
      fr: [0.14, 0, 0.05],
      fl: [-0.15, 0, -0.03],
    },
  ],
  ready = { t: 5.7, ...crowns[1], c: [2, 0, 0], l: [-0.33, 0.68, 0.08], look: 0 };
const clip = (how, planted) =>
  [
    ...[
      [...stab, ...throws, ...crowns],
      [...lifts, ...crowns],
      [
        { ...ready, t: 0 },
        { ...ready, t: 5.7 },
      ],
    ][how].map(blend => ({ lw: 0, ...blend })),
    {
      t: 5.88,
      p: [0.02, -0.02, 0.02],
      c: [4, 6, 2],
      ...grip([0.42, 0.71, 0.0], [0.66, -0.6, -0.42]),
      l: [-0.33, 1.1, 0.28],
      look: 0,
      fr: [0.14, 0.14, 0.1],
      fl: [-0.15, 0, -0.03],
    },
    {
      t: 6.1,
      p: [-0.02, -0.02, 0],
      c: [3, 2, -2],
      ...grip([0.42, 0.72, 0.06], [0.62, -0.62, 0.42]),
      l: [-0.33, 0.67, 0.02],
      look: 0,
      fr: [0.15, 0, 0.04],
      fl: [-0.15, 0.12, 0.04],
    },
    {
      t: 6.32,
      p: [0.02, -0.01, 0],
      c: [2, -2, 2],
      ...grip([0.38, 0.73, 0.12], [0.3, -0.58, 0.75]),
      l: [-0.33, 0.67, 0.06],
      look: 0,
      fr: [0.14, 0.1, 0.03],
      fl: [-0.16, 0, 0.02],
    },
    {
      t: 6.54,
      p: [-0.01, -0.01, 0],
      c: [2, 0, -1],
      ...grip([0.38, 0.73, 0.1], [0.3, -0.58, 0.75]),
      l: [-0.33, 0.67, 0.05],
      look: 0,
      fr: [0.14, 0, 0.02],
      fl: [-0.15, 0.07, 0.02],
    },
    {
      t: 6.75,
      p: [0, -0.02, 0],
      c: [4, 0, 0],
      ...grip([0.38, 0.74, 0.12], [0.3, -0.55, 0.78]),
      l: [-0.34, 0.67, 0.07],
      look: 0,
      fr: [0.15, 0, 0.03],
      fl: [-0.15, 0, 0.03],
    },
    {
      t: 7.2,
      p: [0, -0.12, -0.05],
      c: [30, 0, 0],
      ...grip([0.46, 0.86, 0.32], [0.24, -0.6, 0.76]),
      l: [-0.52, 0.8, 0.2],
      look: -16,
      fr: [0.16, 0, 0.24],
      fl: [-0.16, 0, 0.24],
    },
    { t: 7.6, p: [0, -0.225, 0], c: [16, 0, 0], ...planted, l: [-0.72, 0.8, 0.26], look: -8, ...seat },
    { t: 7.98, p: [0, -0.2, 0], c: [-7, 0, 0], ...planted, l: [-0.74, 0.79, 0.22], look: 4, ...seat },
    { t: 8.6, p: [0, -0.205, 0], c: [-5, 3, 0], ...planted, l: [-0.74, 0.79, 0.22], look: 0, ...seat },
    { t: THRONE_TIMES.total, p: [0, -0.2, 0], c: [-6, 0, 0], ...planted, l: [-0.74, 0.79, 0.22], look: -3, ...seat },
  ].map(blend => ({ root: 0, lw: 0, ...blend }));
const tip = grip([0.47, 0.98, 0.4], [0.2, -0.85, 0.5], [0, 0.5, 0.85]),
  butt = grip([0.52, 0.84, 0.42], [0.05, 1, 0], [0, 0, 1]);
const CLIPS = ['throne_', 'throne2_', 'throne3_'],
  add = (name, keys) => {
    const clip = { name: 'The throne', total: THRONE_TIMES.total, keys };
    prepareClip(clip);
    EXTRA_CLIPS[name] = clip;
  };
for (const [type, planted] of [
  ['sword', tip],
  ['axe', tip],
  ['spear', butt],
]) {
  for (const how of [0, 1, 2]) add(CLIPS[how] + type, clip(how, planted));
}
// walk(phase): the walking pose. mix: blends two poses.
export const playerPoseAt = (time, type, walk, mix, how) => {
  const pose = samplePose(CLIPS[how || 0] + type, time),
    there = how ? (how > 1 ? THRONE_TIMES.turns[0] : THRONE_TIMES.walks) : THRONE_TIMES.comes,
    blend = over(time, there - 0.35, there);
  return blend < 1 ? mix(walk((time * (how ? 1.45 : 1.25)) % 1), pose, blend) : pose;
};
export const playerFaceAt = (time, how) => {
  const timing = THRONE_TIMES;
  return how
    ? how < 2 && time < timing.lifts + 0.3
      ? 'focus'
      : 'smirk'
    : time < timing.stab - 0.35
      ? 'focus'
      : time < timing.frees
        ? 'shout'
        : time < timing.falls
          ? 'grit'
          : time < timing.crowns
            ? 'focus'
            : 'smirk';
};

// ---------- the king ----------
const sceptre = grip([0.6, 0.84, 0.26], [0.1, 1, 0.12], [0, 0, 1]),
  hangs = grip([0.44, 0.62, 0.1], [0.3, -0.6, 0.7], [0, 0.6, 0.6]),
  flat = grip([0.44, 0.2, 0.52], [0.7, 0.02, 0.7], [0.7, 0, -0.7]);
add(
  'throne_king',
  [
    { t: 0, p: [0, -0.2, 0], c: [-6, 0, 0], ...sceptre, l: [-0.66, 0.8, 0.24], look: 0, ...seat },
    { t: 0.6, p: [0, -0.2, 0.01], c: [-2, 4, 0], ...sceptre, l: [-0.66, 0.8, 0.24], look: -4, ...seat },
    { t: 1.35, p: [0, -0.2, -0.02], c: [-13, 0, 0], ...sceptre, l: [-0.52, 0.94, 0.34], look: 4, ...seat },
    // he raises a hand and leans away
    { t: 1.95, p: [0, -0.19, -0.05], c: [-18, -6, 2], ...sceptre, l: [-0.24, 1.1, 0.42], look: 6, ...seat },
    {
      t: 2.1,
      p: [0, -0.2, -0.1],
      c: [4, 0, 0],
      ...hangs,
      l: [-0.2, 0.92, 0.36],
      look: -16,
      fr: [0.18, 0.1, 0.46],
      fl: [-0.18, 0.12, 0.46],
    }, // the hit
    { t: 2.35, p: [0, -0.2, -0.09], c: [12, 2, 0], ...hangs, l: [-0.16, 0.9, 0.34], look: -14, ...seat },
    { t: 2.85, p: [0, -0.21, -0.08], c: [8, -2, 1], ...hangs, l: [-0.14, 0.88, 0.3], look: -6, ...seat },
    { t: 3.15, p: [0, -0.21, -0.03], c: [17, 0, -2], ...hangs, l: [-0.12, 0.84, 0.3], look: 10, ...seat },
    { t: 3.8, p: [0, -0.2, 0], c: [14, 4, -2], ...hangs, l: [-0.18, 0.8, 0.28], look: 12, ...seat },
    { t: 4.0, p: [0, -0.12, 0.04], c: [24, 10, -4], ...hangs, l: [-0.34, 0.8, 0.28], look: -8, fr: [0.15, 0, 0.26], fl: [-0.15, 0, 0.22] },
    {
      t: 4.35,
      p: [0, -0.02, 0.05],
      c: [44, 0, -4],
      ...grip([0.42, 0.92, 0.4], [0.6, 0.1, 0.8]),
      l: [-0.4, 0.92, 0.42],
      look: -20,
      fr: [0.14, 0.1, -0.16],
      fl: [-0.14, 0.16, -0.28],
    },
    {
      t: 4.65,
      p: [0, -0.12, 0.05],
      c: [70, -6, 4],
      ...grip([0.44, 0.56, 0.6], [0.7, 0.05, 0.7], [0.7, 0, -0.7]),
      l: [-0.42, 0.6, 0.6],
      look: -26,
      fr: [0.17, 0.34, -0.42],
      fl: [-0.18, 0.42, -0.4],
    },
    {
      t: 4.92,
      p: [0, -0.42, 0.06],
      c: [85, -4, 0],
      ...flat,
      l: [-0.42, 0.22, 0.56],
      look: -10,
      fr: [0.17, 0.2, -0.46],
      fl: [-0.17, 0.28, -0.42],
    },
    {
      t: 5.06,
      p: [0, -0.37, 0.06],
      c: [78, -4, 2],
      ...flat,
      l: [-0.42, 0.22, 0.56],
      look: -2,
      fr: [0.17, 0.2, -0.46],
      fl: [-0.17, 0.16, -0.44],
    },
    {
      t: 5.25,
      p: [0, -0.42, 0.06],
      c: [85, -4, 0],
      ...flat,
      l: [-0.42, 0.2, 0.56],
      look: 4,
      fr: [0.18, 0.08, -0.48],
      fl: [-0.18, 0.08, -0.44],
    },
    {
      t: 10.2,
      p: [0, -0.42, 0.06],
      c: [85, -4, 0],
      ...flat,
      l: [-0.42, 0.2, 0.56],
      look: 4,
      fr: [0.18, 0.08, -0.48],
      fl: [-0.18, 0.08, -0.44],
    },
  ].map(blend => ({ root: 0, lw: 0, ...blend })),
);
export const kingPoseAt = time => samplePose('throne_king', Math.max(0, time));
export const kingFaceAt = time => {
  const timing = THRONE_TIMES;
  return time < 0.4
    ? 'focus'
    : time < timing.stab
      ? 'shout'
      : time < timing.stab + 0.5
        ? 'ouch'
        : time < timing.grab + 0.2
          ? 'strain'
          : time < timing.falls
            ? 'shout'
            : 'out';
};
// He sits, is pulled out of the throne past the player's left side, flies and slides a little further.
export function kingPlaceAt(time) {
  const timing = THRONE_TIMES,
    pull = ease((time - timing.grab - 0.12) / (timing.flings - timing.grab - 0.12)),
    fly = clamp((time - timing.flings) / (timing.falls - timing.flings)),
    slide = 1 - (1 - clamp((time - timing.falls) / 0.45)) ** 2,
    yaw = -IN - 0.62 * over(time, timing.grab, timing.falls);
  return {
    f: -0.03 + 0.62 * pull + 1.1 * fly + 0.24 * slide,
    z: -0.62 * pull - 1.62 * fly - 0.3 * slide,
    yaw,
    up: timing.plate * (1 - pull) + 0.3 * pull * (1 - fly) ** 2 + 1.1 * fly * (1 - fly),
  };
}
// ---------- the crown ----------
// Where it is: [on whose head or in whose hand it was, where it goes, how far it has got, how high it flies on the way]. old: where it is
// taken from, the king's head, the seat of the empty throne, or with loot the head of the first player. hand, head: of the one who takes
// it.
export function crownPathAt(time, loot) {
  const timing = THRONE_TIMES,
    off = loot === 2 ? LOOTING_TIMES.lifts : loot ? timing.lifts : timing.takes,
    on = loot === 2 ? LOOTING_TIMES.crowns : timing.crowns,
    steps = [
      [off, off + 0.12, 'old', 'hand', 0],
      [on - 0.12, on + 0.04, 'hand', 'head', 0.02],
    ];
  let at = 'old';
  for (const [angle, boss, from, to, high] of steps) {
    if (time < angle) return [at, at, 0, 0];
    if (time < boss) return [from, to, clamp((time - angle) / (boss - angle)), high];
    at = to;
  }
  return [at, at, 0, 0];
}
export const CROWN_ON_SEAT = [-0.02, 0, 0.7]; // where it lies on the seat if whoever wore it has left the game, as [f, z, up]

// ---------- everyone who fights for it roars ----------
// each: how long everybody has, one after the other. bursts: they draw breath until then. down: how long the first player takes to step
// down from the throne before their own turn, which is the last one. rises: how much of that they need to get up. pace: how fast they walk.
// All whole ticks.
export const ROAR_TIMES = { each: 2, bursts: 0.5, down: 4.2, rises: 1.1, pace: 2 };
{
  const legs = { fr: [0.24, 0, -0.1], fl: [-0.24, 0, 0.14] },
    loud = (time, by) => ({
      t: time,
      p: [0, -0.09, 0.03],
      c: [-11 + by, by * 2, by],
      ...grip([0.6, 1.22, 0.06 + by * 0.01], [0.42, 0.88, -0.2]),
      l: [-0.6, 1.06 + by * 0.008, 0.2],
      look: -7 + by,
      ...legs,
    });
  add(
    'throne_roar',
    [
      { t: 0, p: [0, -0.08, 0], c: [10, 0, 0], ...grip([0.42, 0.84, 0.2], [0.3, -0.35, 0.88]), l: [-0.38, 0.84, 0.22], look: 2, ...legs },
      {
        t: 0.34,
        p: [0, -0.14, -0.03],
        c: [24, 0, 0],
        ...grip([0.4, 0.8, 0.16], [0.36, -0.3, 0.88]),
        l: [-0.34, 0.82, 0.24],
        look: 4,
        ...legs,
      },
      loud(0.58, 0),
      loud(0.7, 2),
      loud(0.84, -1),
      loud(0.98, 2),
      loud(1.12, -1),
      loud(1.28, 1.5),
      loud(1.46, -1),
      loud(1.66, 1),
      loud(THRONE_TIMES.total, 0),
    ].map(blend => ({ root: 0, lw: 0, ...blend })),
  );
}
export const roarPoseAt = time => samplePose('throne_roar', Math.max(0, time));
export const roarFaceAt = time => (time < ROAR_TIMES.bursts - 0.04 ? 'grit' : 'roar');
// Close to one of them, from a little below, and closer still while they roar. x, z, face: where they stand. n: which of them it is,
// because the camera changes sides. Gives where it is and where it looks, as [x, z, over the ground].
export function roarShotAt(time, x, z, face, count) {
  const blend = clamp(time / ROAR_TIMES.each),
    far = lerp(1.95, 1.5, 1 - (1 - blend) ** 2),
    from = face + (count % 2 ? -1 : 1) * lerp(0.42, 0.3, blend);
  return { at: [x + Math.sin(from) * far, z + Math.cos(from) * far, 1.28], look: [x, z, 1.5] };
}
// The first player gets up, which is sitting down played backwards, and walks down the steps to the others. t: seconds since they began.
const upright = time => lerp(7.98, 6.85, clamp(time / ROAR_TIMES.rises));
export function walkDownAt(time) {
  const timing = ROAR_TIMES,
    width = Math.max(0, time - timing.rises),
    left = Math.max(0, timing.down - time),
    whole = timing.down - timing.rises,
    fighter =
      time < timing.rises
        ? playerPlaceAt(upright(time), [0, 0, IN], 'sword', 2).f
        : 0.7 + timing.pace * (width < 0.4 ? (width * width) / 0.8 : left < 0.4 ? whole - 0.4 - (left * left) / 0.8 : width - 0.2);
  return { f: fighter, z: 0, yaw: -IN, up: THRONE_TIMES.plate * (1 - over(fighter, 0.8, 1.1)) };
}
export const walkDownPoseAt = (time, type, walk, mix) => {
  const pose = samplePose('throne_' + type, upright(time)),
    blend = over(time, ROAR_TIMES.rises - 0.1, ROAR_TIMES.rises + 0.25),
    stops = over(time, ROAR_TIMES.down - 0.35, ROAR_TIMES.down);
  return stops > 0 ? mix(walk((time * 1.45) % 1), roarPoseAt(0), stops) : blend > 0 ? mix(pose, walk((time * 1.45) % 1), blend) : pose;
};
// All of that and the first player's own roar in one single movement, asked for by Clarence: in front of the throne, backwards down the
// steps ahead of them, and up to their face. t goes on to ROAR_TIMES.down+ROAR_TIMES.each. [f, z, up] over the platform, which is .5 above
// the hall.
export function walkDownShotAt(time) {
  const { f: fighter } = walkDownAt(Math.min(time, ROAR_TIMES.down)),
    eased = ease(time / (ROAR_TIMES.down + 0.4)),
    ends = walkDownAt(ROAR_TIMES.down).f;
  return {
    at: [
      lerp(3.1, ends + 1.75, eased) - 0.3 * over(time, ROAR_TIMES.down - 0.2, ROAR_TIMES.down + ROAR_TIMES.each),
      lerp(1.0, 0.55, eased),
      lerp(1.15, 0.78, eased),
    ],
    look: [fighter, 0, lerp(1.15, 1.5, over(time, 0, 1.5)) - 0.5 * over(fighter, 2.2, 4.6)],
  };
}

// ---------- after the fight ----------
// Whoever is left takes the crown off the first player's body, and drags everyone they have beaten to the foot of the platform, all in one
// trip, asked for by Clarence. loot, haul: seconds for the one and the other. comes: they stand over the body. lifts: the crown comes off.
// crowns: it is on their head. drops: they let go of whom they drag.
// apart: from the crown to where they stand when they reach for it, and pull: from the neck to where they walk when they drag somebody.
// from, to: how far in front of the throne they walk meanwhile, straight down the middle of the hall. drops: when the last one is let go.
// DRAG_LANES: for one, two or three bodies, how far beside the winner each one is. Below zero is the left hand, and a hand takes up to two.
// DROP_TIMES: when each of them is let go, one after the other. RESTING_SPOTS: where they lie from the next picture on, [f, z, and how far
// they are
// turned], spread out before the throne: beside the carpet on the side of the hand that let them go, and whoever fell first lies furthest
// out. Nobody sees them get there, both asked for by Clarence.
export const LOOTING_TIMES = {
  loot: 4.4,
  comes: 1.2,
  lifts: 1.85,
  crowns: 3.4,
  apart: 0.66,
  far: 4.3,
  haul: 5,
  drops: 4,
  pull: 0.4,
  from: 12,
  to: 4.7,
  falls: 0.3,
  under: -2.2,
};
export const DRAG_LANES = [[-0.34], [-0.42, 0.42], [-0.4, 0.42, -0.96]],
  DROP_TIMES = [[LOOTING_TIMES.drops], [2, LOOTING_TIMES.drops], [2.7, LOOTING_TIMES.drops, 1.4]],
  RESTING_SPOTS = [
    [6.1, -2.3, -0.4],
    [5.7, 2.4, 0.5],
    [7.5, -3.9, 0.45],
  ];
// What the winner does t seconds after the fight was decided. loots: they take the crown off a body. n: how many they drag. Gives ['loot'
// or 'haul' or 'sits', seconds since that began].
export function lootingPhaseAt(time, loots, count) {
  const timing = LOOTING_TIMES;
  time += 1e-6;
  if (loots) {
    if (time < timing.loot) return ['loot', time];
    time -= timing.loot;
  }
  const long = count ? timing.haul : 0;
  return time < long ? ['haul', time] : ['sits', time - long];
}
// f: where the body is. They come from the side of the throne and stand at its head
export const looterPlaceAt = (time, fighter, up) =>
  fighter - lerp(LOOTING_TIMES.far, LIMP_BODIES[+up].crown + LOOTING_TIMES.apart, over(time, -0.3, LOOTING_TIMES.comes));
// Where the winner walks, and where a body is: its neck in their hand, in the lane beside them, until it is let go. Then it falls and waits
// below the picture, falls: seconds after that, under: how far to the side the camera is on.
export const haulDistanceAt = time => lerp(LOOTING_TIMES.from, LOOTING_TIMES.to, clamp(time / LOOTING_TIMES.haul));
export function draggedBodyAt(time, count, blend, up) {
  const drop = DROP_TIMES[count - 1][blend],
    fighter = haulDistanceAt(Math.min(time, drop)) + LOOTING_TIMES.pull + LIMP_BODIES[+up].neck;
  return {
    f: fighter,
    z: time < drop + LOOTING_TIMES.falls ? DRAG_LANES[count - 1][blend] : LOOTING_TIMES.under,
    yaw: up ? -IN : IN,
    fell: time - drop,
  };
}
export function bodyRestingPlace(blend, up) {
  const [fighter, z, turn] = RESTING_SPOTS[blend];
  return { f: fighter, z, yaw: (up ? -IN : IN) + turn };
}
{
  const wide = { fr: [0.2, 0, -0.2], fl: [-0.18, 0, 0.18] };
  add(
    'throne_loot',
    [
      { t: 0, p: [0, -0.02, 0], c: [4, 0, 0], ...rest, l: [-0.33, 0.7, 0.1], look: 4, ...feet },
      { t: 1.2, p: [0, -0.02, 0], c: [6, 0, 0], ...rest, l: [-0.33, 0.7, 0.12], look: 6, ...feet },
      {
        t: 1.68,
        p: [0, -0.36, -0.08],
        c: [52, -14, 0],
        ...grip([0.46, 0.56, 0.02], [0.62, -0.1, -0.78]),
        l: [-0.08, 0.36, 0.72],
        look: -10,
        ...wide,
      },
      {
        t: 1.9,
        p: [0, -0.36, -0.08],
        c: [52, -14, 0],
        ...grip([0.46, 0.56, 0.02], [0.62, -0.1, -0.78]),
        l: [-0.08, 0.36, 0.72],
        look: -10,
        ...wide,
      },
      { t: 2.45, p: [0, -0.02, 0], c: [2, -6, 0], ...rest, l: [-0.12, 1.36, 0.52], look: 6, ...feet },
      { t: 2.9, p: [0, -0.02, 0], c: [0, -4, 0], ...rest, l: [-0.13, 1.4, 0.5], look: 4, ...feet },
      { t: 3.2, p: [0, -0.01, 0], c: [-3, 2, 0], ...rest, l: [-0.22, 1.92, 0.2], look: 4, ...feet },
      { t: 3.42, p: [0, -0.01, 0], c: [-3, 0, 0], ...rest, l: [-0.22, 1.8, 0.18], look: 4, ...feet },
      { t: 3.56, p: [0, -0.01, 0], c: [-3, 0, 0], ...rest, l: [-0.24, 1.72, 0.24], look: 2, ...feet },
      { t: 3.95, p: [0, -0.02, 0], c: [-3, 0, 0], ...rest, l: [-0.33, 0.72, 0.1], look: 0, ...feet },
      { t: THRONE_TIMES.total, p: [0, -0.02, 0], c: [-3, 0, 0], ...rest, l: [-0.33, 0.7, 0.08], look: 0, ...feet },
    ].map(blend => ({ root: 0, lw: 0, ...blend })),
  );
}
// Whoever is dragged hangs from a hand at their neck, face down or face up, their feet on the floor, and then falls flat. up: face up, and
// then they look away from the throne. Both ways the head points towards it. neck: from the middle of the body to their neck, and crown: to
// the crown on their head, lying flat.
export const LIMP_BODIES = [
  {
    neck: 0.63,
    crown: 1.16,
    hangs: { flip: 66, rise: -0.25, look: 16 },
    flat: { flip: 88, rise: -0.35, look: -4 },
    ...grip([0.3, 0.74, 0.26], [0.1, -1, 0.06], [0, 0, 1]),
    l: [-0.27, 0.78, 0.28],
  },
  {
    neck: 0.55,
    crown: 0.98,
    hangs: { flip: -66, rise: -0.07, look: -22 },
    flat: { flip: -88, rise: -0.12, look: 0 },
    ...grip([0.4, 0.8, -0.16], [0.14, -1, -0.02], [0, 0, 1]),
    l: [-0.42, 0.84, -0.14],
  },
];
export function draggedPoseAt(time, up, count = 0, drop = LOOTING_TIMES.drops) {
  // n: which of them, so that they don't all sway together. drop: when they are let go
  const { hangs, flat, g: grip, d: direction, e: elbow, l: hold } = LIMP_BODIES[+up],
    blend = time < 0 ? 1 : clamp((time - drop) / 0.24) ** 2,
    sways = (1 - blend) * Math.sin(time * 8.5 + count * 2.1);
  return {
    root: 0,
    p: [0, -0.02, 0],
    c: [0, 4 * sways, 3 * sways],
    g: grip,
    d: direction,
    e: elbow,
    lw: 0,
    l: hold,
    look: lerp(hangs.look + 5 * sways, flat.look, blend),
    fr: [0.13, 0, 0.03],
    fl: [-0.11, 0, -0.03],
    go: [0, 0, 0],
    turn: 0,
    flip: lerp(hangs.flip, flat.flip, blend),
    rise:
      lerp(hangs.rise + 0.012 * sways, flat.rise, blend) -
      (time < LOOTING_TIMES.haul ? 0.6 * over(time, drop, drop + LOOTING_TIMES.falls) : 0),
  };
} // let go, they drop right out of the picture, even through the floor, which nobody sees
export const lootPoseAt = (time, walk, mix) => {
  const pose = samplePose('throne_loot', time),
    blend = over(time, LOOTING_TIMES.comes - 0.35, LOOTING_TIMES.comes);
  return blend < 1 ? mix(walk((time * 1.6) % 1), pose, blend) : pose;
};
// n: how many. With more than one the right hand pulls as well, and the weapon is on their back meanwhile, see stowedWeapon in pose.js.
export function haulPoseAt(time, walk, mix, count = 1) {
  const drops = DROP_TIMES[count - 1],
    frees = side => {
      const leftDrops = drops.filter((unused, blend) => DRAG_LANES[count - 1][blend] * side > 0);
      return leftDrops.length ? over(time, Math.max(...leftDrops), Math.max(...leftDrops) + 0.35) : 1;
    };
  const right = count > 1 ? 1 - frees(1) : 0,
    left = 1 - frees(-1),
    pair = count > 2 ? 1 - over(time, drops[2], drops[2] + 0.3) : 0,
    both = (from, to, blend) => from.map((value, i) => lerp(value, to[i], blend)),
    hold = grip([0.41, 0.55, -0.34], [0, 0.62, -0.78], [0.1, -0.78, -0.62]),
    pose = walk((time * 1.35) % 1),
    swing = Math.sin(time * 1.35 * 2 * Math.PI) * 0.16,
    free = count > 1 ? grip([0.36, 0.58, 0.02 + swing], [0, 0.5, 0.86], [0.1, -0.86, 0.5]) : rest;
  return {
    ...pose,
    gaze: 24,
    ...(count > 1 ? { g: both(free.g, hold.g, right), d: both(free.d, hold.d, right), e: both(free.e, hold.e, right) } : rest),
    lw: 0,
    c: [pose.c[0] + lerp(4, count > 1 ? 20 : 15, Math.max(left, right)), (right - left) * (count > 1 ? 10 : 16), 0],
    l: both([-0.34, 0.6, 0.06 - swing], [count > 1 ? lerp(-0.41, -0.62, pair) : -0.33, 0.55, -0.36], left),
  };
}
// The camera meanwhile, as [f, z, up] over the floor. f, z: where the body lies. side: 1 or -1, towards the middle of the hall.
export function lootShotAt(time, fighter, z, side, up) {
  if (time < 2.2) {
    const eased = ease(time / 2.2);
    return {
      at: [fighter - 1.0, z + side * lerp(2.9, 2.4, eased), lerp(1.15, 0.95, eased)],
      look: [fighter - 1.2, z, lerp(0.85, 0.65, eased)],
    };
  }
  const width = looterPlaceAt(9, fighter, up),
    eased = ease((time - 2.2) / 2.2);
  return { at: [width + lerp(1.75, 1.5, eased), z + side * 0.75, 1.35], look: [width, z, lerp(1.45, 1.6, eased)] };
}
// Level, from the side, with the winner in the middle all the way and the picture ending at their knees, so that nobody sees the bodies
// touch the floor, asked for by Clarence. knees: how high the lower edge is, and high: how much of the winner's height above that is in the
// picture. The view raises the camera to fit.
export function haulShotAt(time) {
  const fighter = haulDistanceAt(time) - 0.12;
  return { at: [fighter, -4.5, 1.4], look: [fighter, 0, 1.4], knees: 0.31, high: 2.0 };
}

// ---------- those who bend the knee ----------
{
  const down = {
    root: 0,
    p: [0, -0.37, 0],
    ...grip([0.35, 0.92, 0.4], [0.1, -0.92, 0.36], [0, 0.4, 0.9]),
    lw: 0,
    fr: [0.16, 0, 0.22],
    fl: [-0.14, 0.07, -0.3],
  };
  add('throne_kneel', [
    {
      t: 0,
      root: 0,
      p: [0, -0.02, 0],
      c: [4, 0, 0],
      ...grip([0.4, 0.74, 0.1], [0.3, -0.55, 0.78]),
      lw: 0,
      l: [-0.34, 0.67, 0.07],
      look: 0,
      fr: [0.14, 0, 0.03],
      fl: [-0.14, 0, -0.02],
    },
    { t: 0.7, ...down, c: [24, 0, 0], l: [-0.05, 0.66, 0.34], look: 14 },
    { t: 1.2, ...down, c: [20, 0, 0], l: [-0.04, 0.66, 0.34], look: 20 },
    { t: THRONE_TIMES.total, ...down, c: [20, 0, 0], l: [-0.04, 0.66, 0.34], look: 20 },
  ]);
}
export const kneelPoseAt = time => samplePose('throne_kneel', Math.min(1.2, time));
// Their places on the platform beside the throne, on the side the king isn't thrown to.
export const KNEELING_PLACES = [
  [1.5, 2.15],
  [1.9, 3.25],
  [1.5, 4.75],
];
// Where they fight for it: the middle of the hall between the pillars. f from and to, and how far to the sides.
export const FINAL_FIGHT_RING = { from: 6.4, to: 26, wide: 5 };

// ---------- the camera ----------
// Four shots, each a little in motion: [begins, ends, from where, to where, looks at, and at the end], as [f, z, up].
const SITS = [
  [5.05, 6.2, [-0.1, 1.7, 1.65], [0.1, 1.75, 1.6], [0.8, 0, 1.5], [0.7, 0, 1.45]], // the crown goes on, and the player turns round
  [6.2, THRONE_TIMES.total, [4.6, -0.5, 1.45], [1.0, 0.1, 1.62], [0.2, 0, 1.05], [0, 0, 1.6]],
]; // sits down, and the camera comes all the way to their face, where the last shot goes on from
export const CAMERA_SHOTS = [
  [0, 1.62, [4.3, 1.55, 1.75], [3.55, 1.35, 1.6], [0.3, -0.05, 1.0], [0.3, -0.05, 1.0]], // over the player's shoulder at the king
  [1.62, 3.2, [1.35, 3.35, 1.3], [1.2, 3.0, 1.25], [0.62, 0, 1.0], [0.5, 0, 1.0]], // the stab, from the side
  [3.2, 3.98, [1.25, -2.4, 1.75], [1.2, -2.15, 1.75], [0.5, 0, 1.35], [0.55, 0, 1.45]], // the crown comes off his head
  [3.98, 5.05, [3.9, 1.9, 1.7], [4.2, 1.7, 1.75], [0.8, -0.5, 1.0], [1.2, -1.0, 0.9]], // he is thrown
  ...SITS,
];
// The last one standing, if the crown lies on the seat: from behind them on the way there, from beside the throne as they come, and close
// to the crown.
const AGAIN = [
  [0, 1.7, [8.2, 1.0, 1.7], [6.0, 0.9, 1.6], [0.6, 0, 1.0], [0.4, 0, 0.95]],
  [1.7, 2.4, [1.4, -1.0, 1.35], [1.3, -1.05, 1.4], [3.2, 0, 1.4], [2.3, 0, 1.4]],
  [2.4, 3.95, [1.5, 1.8, 1.3], [1.45, 1.7, 1.35], [0.3, 0, 0.85], [0.4, 0, 1.0]],
  [3.95, 5.05, [-0.15, 1.9, 1.6], [-0.1, 1.7, 1.65], [0.8, 0, 1.45], [0.8, 0, 1.5]],
  ...SITS,
];
// And if they wear it already: past those they have beaten, and then from the front.
const HOME = [
  [THRONE_TIMES.back, 5.35, [9.2, 1.3, 1.7], [7.2, 0.9, 1.6], [2.5, 0, 0.7], [1.4, 0, 0.95]],
  [5.35, ...SITS[1].slice(1)],
];
export function cameraShotAt(time, how) {
  const shots = [CAMERA_SHOTS, AGAIN, HOME][how || 0],
    shot = shots.find(shot => time < shot[1]) || shots.at(-1),
    blend = clamp((time - shot[0]) / (shot[1] - shot[0])),
    share = shot === shots.at(-1) ? ease(blend) : blend;
  return {
    n: shots.indexOf(shot),
    at: shot[2].map((value, i) => lerp(value, shot[3][i], share)),
    look: shot[4].map((value, i) => lerp(value, shot[5][i], share)),
  };
}
// The last shot, asked for: from close to the new king's face slowly backwards down the hall, past whoever kneels beside the throne and
// whoever lies in front of it. It begins exactly where the shot before ends and as slowly, so that the two are one movement, asked for as
// well.
export function finalShotAt(time) {
  const finale = THRONE_TIMES.finale,
    blend = clamp(time / (finale - 0.2)),
    share = blend * blend * (3 - 2 * blend),
    far = 1.0 * 28 ** share;
  return { n: 9, at: [far, 0.1 * (1 - share), lerp(1.62, 3.3, share)], look: [0, 0, lerp(1.6, 1.15, share)] };
}
// Where friends stand and watch, by their number.
export const WATCHING_PLACES = [
  [4.6, 2.9],
  [5.4, -2.9],
  [5.8, 3.2],
  [6.4, -3.2],
];
