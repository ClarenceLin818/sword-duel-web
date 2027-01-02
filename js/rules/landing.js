// The hard landing after the cannon and the catapult, asked for by Clarence: the player hits the ground, slides, lies there and gets up
// slowly. The rules are in level-rules.js; here are the numbers and what it looks like.
import { EXTRA_CLIPS, prepareClip } from '../definitions/moves.js';

// total: seconds until the player can do anything. slide, slows: how far they slide on along the ground, in metres, and for how many
// seconds. plants: when a foot comes down again. easy: for how many seconds at the end the clip turns into the relaxed stand.
export const DEEP_LANDING = { total: 3.6, slide: 1, slows: 0.5, plants: 2.35, easy: 0.5 };
export const landingSlide = time => {
  const share = Math.min(1, Math.max(0, time / DEEP_LANDING.slows));
  return DEEP_LANDING.slide * share * (2 - share);
}; // how far they have slid after so many seconds

const arms = (grip, direction, edge, left) => ({ g: grip, d: direction, e: edge, lw: 0, hs: 0.18, l: left });
const flat = arms([0.42, 0.18, 0.62], [0.62, 0.02, 0.78], [0.78, 0, -0.62], [-0.4, 0.14, 0.62]),
  push = arms([0.34, 0.14, 0.58], [0.62, 0.04, 0.78], [0.78, 0, -0.62], [-0.32, 0.1, 0.5]),
  low = arms([0.38, 0.6, 0.4], [0.55, -0.2, 0.81], [0, -0.97, -0.24], [-0.17, 0.5, 0.34]);
const legs = { fr: [0.18, 0.07, -0.5], fl: [-0.17, 0.07, -0.44] },
  knees = { fr: [0.16, 0.05, -0.3], fl: [-0.16, 0.05, -0.3] },
  step = { fr: [0.16, 0, 0.24], fl: [-0.15, 0.05, -0.3] };
const KEYS = [
  // the chest hits first, and the legs come over a little
  { t: 0, p: [0, -0.48, 0.06], c: [84, 4, 0], ...flat, look: -24, fr: [0.17, 0.24, -0.46], fl: [-0.17, 0.34, -0.42] },
  { t: 0.1, p: [0, -0.42, 0.07], c: [74, 6, -3], ...flat, look: -6, fr: [0.17, 0.32, -0.42], fl: [-0.17, 0.4, -0.38] },
  { t: 0.24, p: [0, -0.5, 0.06], c: [85, 4, 0], ...flat, look: -2, ...legs },
  { t: 0.32, p: [0, -0.48, 0.06], c: [81, 4, 1], ...flat, look: -6, ...legs },
  { t: 0.42, p: [0, -0.5, 0.06], c: [85, 4, 0], ...flat, look: 4, ...legs },
  { t: 0.75, p: [0, -0.495, 0.06], c: [83, 4, 0], ...flat, look: 3, ...legs }, // one breath
  { t: 1.05, p: [0, -0.5, 0.06], c: [85, 4, 0], ...flat, look: 4, ...legs },
  { t: 1.3, p: [0, -0.49, 0.05], c: [82, 2, 0], ...push, look: -22, ...legs }, // the head comes up, and the hands under the shoulders
  { t: 1.68, p: [0, -0.38, -0.1], c: [62, -3, 2], ...push, look: -6, ...knees }, // on hands and knees
  { t: 1.9, p: [0, -0.39, -0.1], c: [65, 5, -2], ...push, look: 14, ...knees },
  { t: 2.08, p: [0, -0.37, -0.09], c: [58, -3, 2], ...push, look: -4, fr: [0.16, 0.1, -0.1], fl: [-0.16, 0.05, -0.3] },
  { t: 2.35, p: [0, -0.33, -0.02], c: [36, -6, 2], ...low, look: -10, ...step }, // on one knee, a hand on the other
  { t: 2.68, p: [0, -0.34, -0.02], c: [39, -6, 2], ...low, look: 6, ...step },
  {
    t: 3.02,
    p: [0, -0.18, 0.03],
    c: [27, -4, 1],
    ...arms([0.38, 0.74, 0.3], [0.46, -0.38, 0.8], [0, -0.9, -0.43], [-0.2, 0.62, 0.3]),
    look: -4,
    fr: [0.15, 0, 0.18],
    fl: [-0.15, 0.05, -0.16],
  },
  {
    t: 3.3,
    p: [0, -0.07, 0.01],
    c: [10, -2, 0],
    ...arms([0.36, 0.76, 0.16], [0.36, -0.52, 0.77], [0, -0.83, -0.56], [-0.3, 0.66, 0.14]),
    look: 0,
    fr: [0.14, 0, 0.1],
    fl: [-0.15, 0, -0.08],
  },
  {
    t: 3.6,
    p: [0, -0.01, 0],
    c: [1, 0, 0],
    ...arms([0.35, 0.72, 0.06], [0.28, -0.62, 0.73], [0, -0.76, -0.65], [-0.32, 0.65, 0.05]),
    look: 0,
    fr: [0.13, 0, 0.04],
    fl: [-0.14, 0, -0.04],
  },
];

for (const prefix of ['', 'axe_', 'spear_', 'bare_']) {
  const clip = { name: 'Getting up after the landing', total: DEEP_LANDING.total, keys: KEYS.map(key => ({ root: 0, ...key })) };
  prepareClip(clip);
  EXTRA_CLIPS[prefix + 'landing'] = clip;
}
