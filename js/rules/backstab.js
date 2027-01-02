// The backstab: attack pressed close behind someone becomes the critical strike. Asked for by Clarence. The rule itself is backs() in
// sim.js; here are its numbers and what it looks like for whoever is struck.
import { forEachWeapon } from '../definitions/weapons.js';
import { EXTRA_CLIPS, REACTION_CLIPS, MOVE_SETS, GUARD_POSE, HAUL_CLIPS, prepareClip, HURT_TOOLS } from '../definitions/moves.js';

export const BACKSTAB = {
  from: forEachWeapon(weapon => weapon.backstab), // how near, in metres between the two
  behind: Math.PI / 3, // how far to either side of straight behind them the attacker may stand
  turn: 12,
  back: 0.5,
  // once they are free of the weapon they turn round, from back seconds after the pause, this many radians a second. mob: the same for a
  // mob, who gets over it first. The bigger ones keep their back turned until they are over it
  mob: 0.85,
};

// Everyone struck from behind faces the same way as the attacker, so right is right for both, and forward is away from the weapon.
const flip = vector => [-vector[0], vector[1], vector[2]],
  EACH = ['sword', 'axe', 'spear'];
const arms = (grip, direction, edge, left) => ({ g: grip, d: direction, e: edge, lw: 0, l: left });
const wide = arms([0.47, 1.1, 0.12], [0.78, 0.5, 0.36], [0.4, -0.86, 0.3], [-0.46, 1.12, 0.12]),
  loose = arms([0.4, 0.84, 0.36], [0.52, -0.3, 0.8], [0, -0.94, -0.35], [-0.36, 0.82, 0.4]);
const stand = { fr: [0.13, 0, 0.18], fl: [-0.15, 0, -0.18] };
const stumble = [
  // thrown off the weapon, two long steps to stay on their feet
  { t: 0.44, root: 0.32, p: [0, -0.15, 0.05], c: [20, -8, 0], ...loose, look: -6, fr: [0.14, 0.08, 0.42], fl: [-0.16, 0, -0.14] },
  { t: 0.58, root: 0.78, p: [0, -0.23, 0.06], c: [31, -4, 2], ...loose, look: -12, fr: [0.15, 0, 1.02], fl: [-0.16, 0.09, 0.46] },
  { t: 0.74, root: 1.0, p: [0, -0.25, 0.02], c: [24, 4, 0], ...loose, look: -10, fr: [0.15, 0, 1.1], fl: [-0.17, 0, 0.86] },
  { t: 0.92, root: 1.0, p: [0, -0.16, 0], c: [12, 0, 0], look: 0, fr: [0.13, 0, 1.18], fl: [-0.15, 0, 0.82] },
];

const THROUGH = [
  { t: 0, root: 0, p: [0, -0.09, 0.11], c: [-24, 4, 4], ...wide, look: -10, ...stand },
  { t: 0.12, root: 0.04, p: [0, -0.11, 0.14], c: [-30, 2, 3], ...wide, look: -16, ...stand },
  { t: 0.35, root: 0.05, p: [0, -0.13, 0.12], c: [-23, 4, 4], ...wide, look: -8, ...stand },
  ...stumble,
];

const DOWN = [
  { t: 0, root: 0, p: [0, -0.24, 0.02], c: [30, 0, -6], ...loose, look: -20, ...stand },
  {
    t: 0.08,
    root: 0.03,
    p: [0, -0.36, 0.03],
    c: [50, 0, -7],
    ...loose,
    g: [0.4, 0.62, 0.44],
    l: [-0.38, 0.56, 0.46],
    look: -26,
    fr: [0.16, 0, 0.22],
    fl: [-0.15, 0.05, -0.26],
  },
  {
    t: 0.35,
    root: 0.05,
    p: [0, -0.35, 0.03],
    c: [46, 0, -6],
    ...loose,
    g: [0.4, 0.64, 0.44],
    l: [-0.38, 0.58, 0.46],
    look: -20,
    fr: [0.16, 0, 0.22],
    fl: [-0.15, 0.05, -0.26],
  },
  ...stumble.map((key, i) => (i ? key : { ...key, p: [0, -0.24, 0.05], c: [34, -6, 0] })),
];

const flat = { ...arms([0.42, 0.2, 0.62], [0.62, 0.02, 0.78], [0.78, 0, -0.62], [-0.36, 0.2, 0.68]), look: -6 };
const FELLED = [
  // onto their face, and there they stay
  { t: 0, root: 0, p: [0, -0.1, 0.11], c: [-22, 4, 4], ...wide, look: -10, ...stand },
  { t: 0.16, root: 0.04, p: [0, -0.18, 0.06], c: [8, 4, 2], ...loose, look: 4, ...stand },
  {
    t: 0.34,
    root: 0.14,
    p: [0, -0.36, 0.02],
    c: [34, 6, 0],
    ...loose,
    g: [0.4, 0.56, 0.48],
    l: [-0.36, 0.54, 0.5],
    look: 8,
    fr: [0.15, 0.03, 0.02],
    fl: [-0.16, 0.06, -0.24],
  },
  { t: 0.54, root: 0.26, p: [0, -0.5, 0.06], c: [84, 4, 0], ...flat, fr: [0.17, 0.06, -0.2], fl: [-0.18, 0.06, -0.26] },
  { t: 0.62, root: 0.28, p: [0, -0.46, 0.07], c: [78, 4, 0], ...flat, fr: [0.17, 0.09, -0.18], fl: [-0.18, 0.08, -0.24] },
  { t: 0.74, root: 0.3, p: [0, -0.5, 0.07], c: [84, 4, 0], ...flat, fr: [0.17, 0.06, -0.18], fl: [-0.18, 0.06, -0.24] },
  { t: 1.1, root: 0.3, p: [0, -0.5, 0.07], c: [84, 4, 0], ...flat, fr: [0.17, 0.06, -0.18], fl: [-0.18, 0.06, -0.24] },
];

// Rooted to the spot, from the moment it can't be stopped any more until it lands.
const SEIZED = guard => [
  { t: 0, root: 0, ...guard, p: [0, -0.07, 0], c: [0, 6, 0], ...stand },
  { t: 0.09, root: 0, p: [0, -0.05, 0.05], c: [-13, 8, 4], ...wide, look: -8, ...stand },
  { t: 0.45, root: 0, p: [0, -0.06, 0.05], c: [-10, 7, 3], ...wide, look: -5, ...stand },
  { t: 0.85, root: 0, p: [0, -0.05, 0.05], c: [-13, 8, 4], ...wide, look: -8, ...stand },
];

// How each of the small mobs dies of a critical strike, from behind and from in front, once the weapon comes out of him (0.35 s after the
// pause). Before that he goes along with it, like everyone else.
// The bigger ones have theirs in their own files: seized, pierced, felled and slain.
const KNEES = { p: [0, -0.37, 0.02], fr: [0.15, 0.05, -0.26], fl: [-0.15, 0.05, -0.24] },
  HEELS = { p: [0, -0.36, -0.12], fr: [0.16, 0, 0.2], fl: [-0.15, 0.06, -0.28] };
const prone = more => ({ p: [0, -0.5, 0.06], c: [84, 4, 0], ...flat, fr: [0.17, 0.06, -0.2], fl: [-0.18, 0.06, -0.26], ...more });
const supine = more => ({
  p: [0, -0.45, -0.14],
  c: [-86, -4, 0],
  ...arms([0.62, 0.15, -0.42], [0.74, 0, 0.67], [0.67, 0, -0.74], [-0.62, 0.15, -0.5]),
  look: -4,
  fr: [0.22, 0.06, 0.14],
  fl: [-0.24, 0.06, 0.08],
  ...more,
});

const slack = arms([0.36, 0.5, 0.26], [0.4, -0.34, 0.85], [0, -0.93, -0.37], [-0.36, 0.5, 0.24]),
  hurtBelly = { l: [-0.04, 0.72, 0.34] };
export const BACKSTAB_ENDS = {
  stick: {
    // the Scout drops to his knees with his arms hanging, and falls like a plank; from in front he feels for the hole and sinks over
    // backwards
    felled: [
      { t: 0.5, root: 0.1, p: [0, -0.26, 0.04], c: [4, 2, 2], ...loose, look: -14, fr: [0.14, 0.02, -0.02], fl: [-0.15, 0.04, -0.18] },
      { t: 0.7, root: 0.12, ...KNEES, c: [10, 0, 3], ...slack, look: 6 },
      { t: 0.98, root: 0.12, ...KNEES, c: [13, 0, -3], ...slack, look: 18 },
      { t: 1.28, root: 0.18, ...prone({ ...arms([0.44, 0.16, -0.02], [0.3, 0, -0.95], [0.95, 0, 0.3], [-0.44, 0.16, -0.02]) }) },
      {
        t: 1.36,
        root: 0.18,
        ...prone({
          p: [0, -0.47, 0.06],
          c: [79, 3, 0],
          ...arms([0.44, 0.2, -0.02], [0.3, 0.05, -0.95], [0.95, 0, 0.3], [-0.44, 0.2, -0.02]),
        }),
      },
      { t: 1.46, root: 0.18, ...prone({ ...arms([0.44, 0.16, -0.02], [0.3, 0, -0.95], [0.95, 0, 0.3], [-0.44, 0.16, -0.02]) }) },
    ],
    slain: [
      { t: 0.5, root: -0.1, ...HEELS, c: [-6, -6, 4], ...loose, look: -14 },
      { t: 0.68, root: -0.12, ...HEELS, c: [20, -4, -3], ...slack, ...hurtBelly, look: 20 },
      { t: 0.94, root: -0.12, ...HEELS, c: [8, 0, 3], ...slack, ...hurtBelly, look: -10 },
      { t: 1.26, root: -0.3, ...supine({ l: [-0.1, 0.36, -0.34] }) },
      {
        t: 1.34,
        root: -0.3,
        ...supine({ p: [0, -0.41, -0.14], c: [-79, -4, 0], l: [-0.12, 0.38, -0.32], fr: [0.22, 0.12, 0.14], fl: [-0.24, 0.1, 0.08] }),
      },
      { t: 1.44, root: -0.3, ...supine({ l: [-0.1, 0.36, -0.34] }) },
    ],
  },
  splinter: {
    // the Depraved Scout jerks and claws at the air, and one leg goes on kicking when he is down
    felled: [
      { t: 0.46, root: 0.1, p: [-0.03, -0.14, 0.06], c: [26, 20, -12], ...wide, look: -34, fr: [0.14, 0, 0.22], fl: [-0.16, 0.08, -0.1] },
      {
        t: 0.58,
        root: 0.16,
        p: [0.04, -0.2, 0.02],
        c: [-14, -24, 14],
        ...loose,
        l: [-0.3, 1.46, 0.24],
        look: -30,
        fr: [0.16, 0.06, 0.24],
        fl: [-0.17, 0, 0.06],
      },
      {
        t: 0.72,
        root: 0.22,
        p: [-0.02, -0.28, 0.04],
        c: [34, 18, -14],
        ...wide,
        g: [0.5, 0.9, 0.1],
        l: [-0.34, 1.02, 0.46],
        look: -36,
        fr: [0.16, 0, 0.3],
        fl: [-0.17, 0.05, -0.06],
      },
      { t: 0.94, root: 0.34, ...prone({ c: [84, 16, -6], look: -28 }) },
      { t: 1.04, root: 0.34, ...prone({ p: [0, -0.44, 0.08], c: [70, 14, -6], look: -40, fl: [-0.2, 0.26, -0.34] }) },
      { t: 1.14, root: 0.34, ...prone({ c: [84, 14, -6], look: -10, fl: [-0.2, 0.07, -0.26] }) },
      { t: 1.26, root: 0.34, ...prone({ c: [83, 14, -6], look: -18, fl: [-0.21, 0.18, -0.34] }) },
      { t: 1.38, root: 0.34, ...prone({ c: [84, 14, -6], look: -4 }) },
    ],
    slain: [
      { t: 0.46, root: -0.08, ...HEELS, c: [-22, -18, 12], ...wide, look: -34 },
      { t: 0.6, root: -0.12, ...HEELS, c: [18, 22, -14], ...loose, l: [-0.24, 1.0, 0.52], look: -30 },
      { t: 0.74, root: -0.16, ...HEELS, p: [0, -0.26, -0.1], c: [-26, -20, 12], ...wide, l: [-0.4, 1.36, 0.16], look: -24 },
      { t: 1.0, root: -0.36, ...supine({ c: [-86, -12, 8], look: -14 }) },
      { t: 1.1, root: -0.36, ...supine({ p: [0, -0.38, -0.12], c: [-66, -10, 8], look: 20, fr: [0.22, 0.26, 0.24] }) },
      { t: 1.2, root: -0.36, ...supine({ c: [-86, -12, 6], look: -14 }) },
      { t: 1.32, root: -0.36, ...supine({ c: [-85, -12, 6], look: -8, fr: [0.24, 0.2, 0.2] }) },
      { t: 1.44, root: -0.36, ...supine({ c: [-86, -12, 6], look: -14 }) },
    ],
  },
  twigs: {
    // the Sergeant won't lie down: he props himself up on both sticks, and only then does his head sink
    felled: [
      { t: 0.5, root: 0.12, p: [0, -0.26, 0.06], c: [22, 2, 2], ...loose, look: -16, fr: [0.14, 0, 0.22], fl: [-0.16, 0.04, -0.16] },
      {
        t: 0.66,
        root: 0.14,
        p: [0, -0.35, 0.02],
        c: [26, 0, 0],
        ...arms([0.3, 0.72, 0.44], [0.1, -0.96, 0.26], [0, 0.26, 0.96], [-0.3, 0.72, 0.44]),
        look: -24,
        fr: [0.16, 0, 0.24],
        fl: [-0.15, 0.06, -0.28],
      },
      {
        t: 0.92,
        root: 0.14,
        p: [0, -0.31, 0.03],
        c: [16, 0, 2],
        ...arms([0.3, 0.78, 0.42], [0.1, -0.96, 0.26], [0, 0.26, 0.96], [-0.3, 0.78, 0.42]),
        look: -26,
        fr: [0.16, 0, 0.24],
        fl: [-0.15, 0.06, -0.28],
      },
      {
        t: 1.1,
        root: 0.14,
        p: [0, -0.36, 0.02],
        c: [30, 0, -3],
        ...arms([0.3, 0.68, 0.44], [0.12, -0.94, 0.32], [0, 0.32, 0.94], [-0.3, 0.68, 0.44]),
        look: 18,
        fr: [0.16, 0, 0.2],
        fl: [-0.15, 0.06, -0.28],
      },
      { t: 1.38, root: 0.22, ...prone() },
      { t: 1.45, root: 0.22, ...prone({ p: [0, -0.47, 0.06], c: [79, 4, 0] }) },
      { t: 1.54, root: 0.22, ...prone() },
    ],
    slain: [
      { t: 0.5, root: -0.1, ...HEELS, c: [-8, -6, 3], ...loose, look: -20 },
      {
        t: 0.68,
        root: -0.1,
        ...HEELS,
        c: [24, 0, 0],
        ...arms([0.3, 0.7, 0.42], [0.12, -0.95, 0.28], [0, 0.28, 0.95], [-0.3, 0.7, 0.42]),
        look: 4,
      },
      {
        t: 0.94,
        root: -0.12,
        p: [0, -0.24, -0.06],
        c: [14, 0, -2],
        ...arms([0.3, 0.82, 0.38], [0.12, -0.96, 0.24], [0, 0.24, 0.96], [-0.3, 0.82, 0.38]),
        look: -20,
        fr: [0.16, 0, 0.2],
        fl: [-0.15, 0.04, -0.26],
      },
      { t: 1.08, root: -0.16, p: [0, -0.28, -0.12], c: [-16, -4, 3], ...loose, look: -8, fr: [0.16, 0, 0.16], fl: [-0.16, 0.05, -0.24] },
      { t: 1.36, root: -0.36, ...supine() },
      { t: 1.43, root: -0.36, ...supine({ p: [0, -0.41, -0.14], c: [-79, -4, 0], fr: [0.22, 0.12, 0.14] }) },
      { t: 1.52, root: -0.36, ...supine() },
    ],
  },
  knight: {
    // he props himself up on his shield and sinks down behind it; from in front he gets the shield up once more, and it ends up lying on
    // his chest
    felled: [
      {
        t: 0.5,
        root: 0.12,
        p: [0, -0.24, 0.06],
        c: [22, 6, 0],
        ...loose,
        l: [-0.26, 0.86, 0.44],
        look: -14,
        fr: [0.15, 0.02, 0.24],
        fl: [-0.17, 0.03, -0.14],
      },
      {
        t: 0.68,
        root: 0.14,
        p: [0, -0.36, 0.02],
        c: [26, 14, 2],
        ...slack,
        l: [-0.12, 0.5, 0.52],
        look: -18,
        fr: [0.17, 0, 0.26],
        fl: [-0.16, 0.06, -0.28],
      },
      {
        t: 0.94,
        root: 0.14,
        p: [0, -0.32, 0.03],
        c: [14, 10, 3],
        ...slack,
        l: [-0.12, 0.52, 0.52],
        look: -26,
        fr: [0.17, 0, 0.26],
        fl: [-0.16, 0.06, -0.28],
      },
      {
        t: 1.14,
        root: 0.16,
        p: [0, -0.37, 0.03],
        c: [34, 8, -3],
        ...slack,
        l: [-0.2, 0.46, 0.52],
        look: 16,
        fr: [0.17, 0, 0.22],
        fl: [-0.16, 0.06, -0.28],
      },
      { t: 1.4, root: 0.26, ...prone({ c: [84, 8, 0], l: [-0.52, 0.16, 0.44] }) },
      { t: 1.48, root: 0.26, ...prone({ p: [0, -0.46, 0.06], c: [78, 8, 0], l: [-0.52, 0.2, 0.43] }) },
      { t: 1.58, root: 0.26, ...prone({ c: [84, 8, 0], l: [-0.52, 0.16, 0.44] }) },
    ],
    slain: [
      { t: 0.5, root: -0.1, ...HEELS, c: [-4, -8, 4], ...loose, look: -14 },
      { t: 0.72, root: -0.1, ...HEELS, p: [0, -0.31, -0.08], c: [4, -14, 3], ...slack, l: [-0.1, 1.02, 0.38], look: -6 },
      { t: 0.94, root: -0.12, ...HEELS, c: [14, -4, -3], ...slack, l: [-0.16, 0.68, 0.4], look: 16 },
      { t: 1.08, root: -0.18, ...HEELS, p: [0, -0.37, -0.14], c: [-24, -4, 2], ...loose, l: [-0.14, 0.8, 0.18], look: -10 },
      { t: 1.34, root: -0.34, ...supine({ l: [-0.12, 0.44, -0.4] }) },
      {
        t: 1.42,
        root: -0.34,
        ...supine({ p: [0, -0.41, -0.14], c: [-79, -4, 0], l: [-0.12, 0.5, -0.38], fr: [0.22, 0.12, 0.14], fl: [-0.24, 0.1, 0.08] }),
      },
      { t: 1.54, root: -0.34, ...supine({ l: [-0.12, 0.44, -0.4] }) },
    ],
  },
  samurai: {
    // he plants his sword and holds himself up on it with both hands until his head sinks; from in front he kneels upright once more, bows
    // to whoever beat him, and goes over backwards
    felled: [
      {
        t: 0.5,
        root: 0.12,
        p: [0, -0.24, 0.06],
        c: [22, 6, 0],
        ...loose,
        g: [0.26, 0.96, 0.46],
        look: -14,
        fr: [0.15, 0.02, 0.24],
        fl: [-0.17, 0.03, -0.14],
      },
      {
        t: 0.7,
        root: 0.14,
        p: [0, -0.35, 0.02],
        c: [20, 2, 0],
        ...arms([0.06, 0.8, 0.48], [0.02, -0.96, 0.26], [0, 0.26, 0.96], [-0.04, 0.74, 0.48]),
        look: -8,
        fr: [0.17, 0, 0.26],
        fl: [-0.16, 0.06, -0.28],
      },
      {
        t: 1.02,
        root: 0.14,
        p: [0, -0.35, 0.02],
        c: [17, 2, 0],
        ...arms([0.06, 0.81, 0.47], [0.02, -0.96, 0.26], [0, 0.26, 0.96], [-0.04, 0.75, 0.47]),
        look: -16,
        fr: [0.17, 0, 0.26],
        fl: [-0.16, 0.06, -0.28],
      },
      {
        t: 1.26,
        root: 0.15,
        p: [0, -0.37, 0.02],
        c: [30, 0, -3],
        ...arms([0.07, 0.72, 0.48], [0.05, -0.95, 0.32], [0, 0.32, 0.95], [-0.05, 0.66, 0.48]),
        look: 26,
        fr: [0.17, 0, 0.24],
        fl: [-0.16, 0.06, -0.28],
      },
      { t: 1.52, root: 0.24, ...prone({ c: [84, -4, 0], g: [0.36, 0.18, 0.64] }) },
      { t: 1.6, root: 0.24, ...prone({ p: [0, -0.46, 0.06], c: [78, -4, 0], g: [0.36, 0.22, 0.62] }) },
      { t: 1.7, root: 0.24, ...prone({ c: [84, -4, 0], g: [0.36, 0.18, 0.64] }) },
    ],
    slain: [
      { t: 0.5, root: -0.1, ...HEELS, c: [-4, -6, 3], ...loose, look: -12 },
      { t: 0.74, root: -0.1, ...HEELS, c: [2, 0, 0], ...slack, l: [-0.2, 0.58, 0.28], look: -4 },
      { t: 1.04, root: -0.1, ...HEELS, c: [26, 0, 0], ...slack, l: [-0.18, 0.54, 0.34], look: 16 },
      { t: 1.24, root: -0.12, ...HEELS, c: [20, 0, 2], ...slack, l: [-0.18, 0.54, 0.32], look: 20 },
      { t: 1.52, root: -0.32, ...supine() },
      { t: 1.6, root: -0.32, ...supine({ p: [0, -0.41, -0.14], c: [-79, -4, 0], fr: [0.22, 0.12, 0.14], fl: [-0.24, 0.1, 0.08] }) },
      { t: 1.7, root: -0.32, ...supine() },
    ],
  },
  peasant: {
    // his knees give way, he catches himself on his hands, and then he simply lies down; from in front he sits back on his heels with a
    // hand on the hole, lets his head sink and tips over
    felled: [
      { t: 0.5, root: 0.1, p: [0, -0.27, 0.04], c: [18, 2, 2], ...loose, look: -8, fr: [0.14, 0.02, 0.02], fl: [-0.15, 0.04, -0.2] },
      { t: 0.68, root: 0.12, ...KNEES, c: [44, 2, 2], ...slack, g: [0.3, 0.24, 0.5], l: [-0.3, 0.24, 0.5], look: -12 },
      { t: 0.88, root: 0.12, ...KNEES, c: [38, 2, -3], ...slack, g: [0.3, 0.26, 0.5], l: [-0.3, 0.26, 0.5], look: -24 },
      {
        t: 1.12,
        root: 0.13,
        ...KNEES,
        p: [0, -0.39, 0.02],
        c: [52, 4, 4],
        ...slack,
        g: [0.34, 0.18, 0.52],
        l: [-0.32, 0.18, 0.5],
        look: 16,
      },
      { t: 1.4, root: 0.2, ...prone({ c: [84, 14, 0], l: [-0.4, 0.18, 0.1] }) },
      { t: 1.6, root: 0.2, ...prone({ c: [84, 14, 0], l: [-0.4, 0.18, 0.1] }) },
    ],
    slain: [
      { t: 0.5, root: -0.1, ...HEELS, c: [2, -6, 3], ...loose, look: -10 },
      { t: 0.7, root: -0.12, ...HEELS, p: [0, -0.38, -0.14], c: [18, -6, 2], ...slack, ...hurtBelly, look: 14 },
      { t: 1.02, root: -0.12, ...HEELS, p: [0, -0.39, -0.14], c: [24, -4, -2], ...slack, ...hurtBelly, look: 24 },
      { t: 1.14, root: -0.14, ...HEELS, p: [0, -0.38, -0.15], c: [4, -4, -4], ...slack, ...hurtBelly, look: 6 },
      { t: 1.42, root: -0.32, ...supine({ c: [-86, -10, 0], l: [-0.08, 0.38, -0.36] }) },
      { t: 1.5, root: -0.32, ...supine({ p: [0, -0.42, -0.14], c: [-80, -10, 0], l: [-0.08, 0.42, -0.34], fr: [0.22, 0.1, 0.14] }) },
      { t: 1.62, root: -0.32, ...supine({ c: [-86, -10, 0], l: [-0.08, 0.38, -0.36] }) },
    ],
  },
  orcclub: {
    // he comes down on his club, bellows once more and slides off it; from in front he bellows with his arms wide and goes over backwards,
    // and the ground feels it
    felled: [
      {
        t: 0.5,
        root: 0.12,
        p: [0, -0.24, 0.06],
        c: [30, 4, 0],
        ...loose,
        g: [0.2, 0.96, 0.5],
        look: -10,
        fr: [0.15, 0.03, 0.24],
        fl: [-0.17, 0.03, -0.14],
      },
      {
        t: 0.64,
        root: 0.14,
        p: [0, -0.37, 0.02],
        c: [34, 2, -3],
        ...arms([0.12, 0.86, 0.46], [0.02, -0.98, 0.18], [0, 0.18, 0.98], [-0.14, 0.8, 0.46]),
        look: -4,
        fr: [0.17, 0, 0.24],
        fl: [-0.16, 0.06, -0.28],
      },
      {
        t: 0.88,
        root: 0.14,
        p: [0, -0.33, 0.02],
        c: [10, -2, 2],
        ...arms([0.14, 0.9, 0.42], [0.02, -0.98, 0.18], [0, 0.18, 0.98], [-0.44, 0.8, 0.24]),
        look: -30,
        fr: [0.17, 0, 0.24],
        fl: [-0.16, 0.06, -0.28],
      },
      {
        t: 1.1,
        root: 0.16,
        p: [0, -0.38, 0.03],
        c: [40, 2, -5],
        ...arms([0.18, 0.66, 0.5], [0.2, -0.86, 0.47], [0, 0.47, 0.86], [-0.38, 0.52, 0.4]),
        look: 14,
        fr: [0.17, 0, 0.2],
        fl: [-0.16, 0.06, -0.28],
      },
      { t: 1.36, root: 0.26, ...prone({ c: [84, -6, 0], g: [0.34, 0.22, 0.62] }) },
      { t: 1.44, root: 0.26, ...prone({ p: [0, -0.45, 0.06], c: [76, -6, 0], g: [0.34, 0.26, 0.6] }) },
      { t: 1.55, root: 0.26, ...prone({ c: [84, -6, 0], g: [0.34, 0.22, 0.62] }) },
    ],
    slain: [
      { t: 0.48, root: -0.08, ...HEELS, c: [-10, -6, 4], ...wide, g: [0.5, 0.9, 0.22], l: [-0.5, 0.9, 0.22], look: -18 },
      {
        t: 0.76,
        root: -0.1,
        ...HEELS,
        p: [0, -0.32, -0.08],
        c: [-20, 0, -2],
        ...arms([0.58, 0.96, 0.1], [0.86, 0.1, 0.5], [0.5, -0.2, -0.84], [-0.58, 1.0, 0.1]),
        look: -26,
      },
      { t: 0.94, root: -0.12, ...HEELS, c: [2, 2, 3], ...slack, look: 10 },
      { t: 1.24, root: -0.34, ...supine() },
      {
        t: 1.33,
        root: -0.34,
        ...supine({
          p: [0, -0.38, -0.14],
          c: [-74, -4, 0],
          look: 8,
          fr: [0.24, 0.18, 0.18],
          fl: [-0.26, 0.2, 0.12],
          g: [0.62, 0.22, -0.38],
          l: [-0.62, 0.24, -0.44],
        }),
      },
      { t: 1.46, root: -0.34, ...supine() },
    ],
  },
  orcaxe: {
    // he reels a step to the side, feeling for the hole in his back, and goes down round his own axe arm; from in front he lifts the axe
    // for one more blow and doesn't get it down
    felled: [
      {
        t: 0.5,
        root: 0.14,
        p: [0.05, -0.18, 0.06],
        c: [20, 24, 8],
        ...loose,
        l: [-0.34, 0.92, -0.12],
        look: -14,
        fr: [0.2, 0.05, 0.24],
        fl: [-0.14, 0, -0.14],
      },
      {
        t: 0.66,
        root: 0.22,
        p: [0.08, -0.22, 0.04],
        c: [12, 34, 14],
        ...loose,
        g: [0.52, 0.82, 0.2],
        l: [-0.22, 0.92, -0.26],
        look: -18,
        fr: [0.26, 0, 0.42],
        fl: [-0.14, 0.05, -0.06],
      },
      {
        t: 0.86,
        root: 0.26,
        p: [0.06, -0.36, 0.02],
        c: [28, 30, 10],
        ...slack,
        l: [-0.24, 0.72, -0.2],
        look: 10,
        fr: [0.24, 0, 0.34],
        fl: [-0.14, 0.06, -0.26],
      },
      { t: 1.16, root: 0.36, ...prone({ c: [84, 24, 0], g: [0.5, 0.2, 0.58], l: [-0.42, 0.18, -0.02] }) },
      { t: 1.24, root: 0.36, ...prone({ p: [0, -0.46, 0.06], c: [78, 24, 0], g: [0.5, 0.24, 0.56], l: [-0.42, 0.22, -0.02] }) },
      { t: 1.36, root: 0.36, ...prone({ c: [84, 24, 0], g: [0.5, 0.2, 0.58], l: [-0.42, 0.18, -0.02] }) },
    ],
    slain: [
      { t: 0.5, root: -0.1, ...HEELS, c: [2, -14, 4], ...loose, ...hurtBelly, look: -10 },
      {
        t: 0.78,
        root: -0.1,
        ...HEELS,
        p: [0, -0.3, -0.08],
        c: [-6, -30, 6],
        ...arms([0.46, 1.3, -0.02], [0.3, 0.86, -0.42], [0, 0.44, 0.9], [-0.06, 0.78, 0.36]),
        look: -16,
      },
      {
        t: 0.96,
        root: -0.12,
        ...HEELS,
        p: [0, -0.32, -0.1],
        c: [-12, -22, 8],
        ...arms([0.52, 1.14, 0.02], [0.62, 0.4, -0.67], [0.1, 0.83, 0.55], [-0.08, 0.76, 0.34]),
        look: -10,
      },
      { t: 1.26, root: -0.32, ...supine({ c: [-86, -16, 0], g: [0.66, 0.15, -0.62], d: [0.6, 0, -0.8], e: [0.8, 0, 0.6] }) },
      {
        t: 1.34,
        root: -0.32,
        ...supine({ p: [0, -0.41, -0.14], c: [-79, -16, 0], g: [0.66, 0.2, -0.58], d: [0.6, 0.05, -0.8], e: [0.8, 0, 0.6] }),
      },
      { t: 1.44, root: -0.32, ...supine({ c: [-86, -16, 0], g: [0.66, 0.15, -0.62], d: [0.6, 0, -0.8], e: [0.8, 0, 0.6] }) },
    ],
  },
};

// Adds the clips for one set of moves: seized, back_sword, back_axe, back_spear and felled, and for the small mobs felled_ and slain_ by
// each weapon. type: the weapon type of whoever is struck.
// A set of moves can have a rule of its own, off, for how he holds what is in his left hand.
export function addBackstabClips(type) {
  const prefix = type === 'sword' ? '' : type + '_',
    own = type === 'sword' ? GUARD_POSE : MOVE_SETS[type].guard,
    free = { hs: 0.18, lw: 1, l: [-0.1, 1.1, 0.42] },
    guard = { ...free, ...own },
    both = !!own.ld;
  const add = (id, name, keys, total) => {
    const clip = {
      name,
      total,
      keys: keys.map(key => {
        const pose = { hs: guard.hs, ...key };
        if (both && key.g && !key.ld) Object.assign(pose, MOVE_SETS[type].off?.(pose) || { ld: flip(key.d), le: flip(key.e) });
        return pose;
      }),
    };
    prepareClip(clip);
    EXTRA_CLIPS[prefix + id] = clip;
  };
  add('seized', 'Caught from behind', SEIZED(guard), 0.85);
  add('felled', 'Defeat, struck from behind', FELLED, 1.1);
  const end = { t: 1.15, root: 1.0, ...guard, look: 0, fr: [0.13, 0, 1.2], fl: [-0.15, 0, 0.8] };
  // While the weapon is in, the body goes where it goes, as in the critical strike from the front.
  for (const by of EACH) {
    const joined = HURT_TOOLS.JOINED,
      haul = HAUL_CLIPS[by],
      soft = (value, limit) => limit * Math.tanh(value / limit),
      off = time => (time <= 0 ? 1 : time >= 1 ? 0 : 1 - time * time * (3 - 2 * time));
    add(
      'back_' + by,
      'Critical strike from behind',
      [...(by === 'axe' ? DOWN : THROUGH), end]
        .flatMap((key, i, all) => {
          // more keys while it is in, to follow it closely
          const next = all[i + 1],
            many = next && key.t < joined.fade[0] ? Math.round((next.t - key.t) / 0.03) : 1;
          return Array.from({ length: many }, (_, step) => ({ k: key, next, u: step / many }));
        })
        .map(({ k: key, next, u: share }) => {
          const mix = (from, to) =>
              Array.isArray(from)
                ? from.map((value, i) => value + (to[i] - value) * share)
                : typeof from === 'number'
                  ? from + (to - from) * share
                  : from,
            pose = share
              ? Object.fromEntries(Object.keys(key).map(part => [part, part in next ? mix(key[part], next[part]) : key[part]]))
              : { ...key };
          const on = off((pose.t - joined.fade[0]) / (joined.fade[1] - joined.fade[0])),
            pull = haul(pose.t),
            most = joined.most;
          if (pose.g && pose.p) {
            const shift = [soft(pull[0], most[0]) * on, by === 'axe' ? 0 : soft(pull[1], most[1]) * on, soft(pull[2], most[2]) * on];
            for (const part of ['p', 'g', 'l']) pose[part] = pose[part].map((value, i) => value + shift[i]);
          }
          return pose;
        }),
      REACTION_CLIPS.struck.total,
    );
    for (const [id, way] of [
      ['felled', 'back_'],
      ['slain', 'struck_'],
    ]) {
      const ending = BACKSTAB_ENDS[type]?.[id];
      if (!ending) continue; // the weapon goes in and out as if they lived, and then they don't
      add(
        id + '_' + by,
        id === 'felled' ? 'Struck dead from behind' : 'Struck dead on one knee',
        [...EXTRA_CLIPS[prefix + way + by].keys.filter(key => key.t <= joined.fade[0] + 1e-6), ...ending],
        ending.at(-1).t,
      );
    }
  }
}

for (const type of [...EACH, 'bare']) addBackstabClips(type);
