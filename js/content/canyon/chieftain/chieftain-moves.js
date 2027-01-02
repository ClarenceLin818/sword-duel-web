// The Troll Chieftain: half as tall again as a player, broader and straighter than the other Trolls, with a longer spear. His size and
// moves; how he stands and walks is in troll-shared-moves.js. No drawing and no rules here, only numbers.
import { trollMoves, THROW_TIMES } from '../troll/troll-shared-moves.js';
import { SPECIAL } from '../../../definitions/special-attacks.js';
export { valueAlong } from '../../../definitions/large-body.js';
export const BODY_SIZES = {
  hip: 0.9,
  spine: 1.01,
  shoulder: [0.315, 1.47, 0],
  neck: 1.5,
  headZ: 0.08,
  upper: 0.41,
  fore: 0.42,
  thigh: 0.46,
  shin: 0.42,
  hipX: 0.135,
  ankle: 0.07,
  tip: 1.36,
  butt: 0.64,
  mallow: 1.16,
  thick: 0.1,
  quiver: [0.05, 0.22, -0.17],
}; // see troll-moves.js

// Three spears one after the other. From the second on he already has his hand at the bundle on his back when the last one has left. out:
// when each leaves his hand. next: when he has a new one in his hand. from: when he has this one, if he starts without.
export const SPEAR_THROWS = {
  fling1: { from: 0, ...THROW_TIMES },
  fling2: { from: 0.24, ...THROW_TIMES },
  fling3: { from: 0.24, ...THROW_TIMES },
};
// Three spears in one leap. outs: when each leaves his hand. next: how long after that he has the one behind it in his hand. again: when he
// has a new one after the last.
export const SPEAR_RAIN = { outs: [0.82, 1.24, 1.66], next: 0.18, again: 2.28 };
// The war cry. roars: from when on he roars. out: when it is over and he is in his frenzy. Until then only a posture break stops it, asked
// for by Clarence.
export const WAR_CRY = { roars: 0.84, out: 2.5 };
// The way to the next spear and back over his shoulder, in place of the first part of the Troll's throw.
const REFILL = {
  hand: [
    [0.12, 0.32, 0.5, 0.08],
    [0.24, 0.2, 0.6, -0.17],
    [0.36, 0.32, 0.76, -0.1],
    [0.5, 0.52, 0.6, 0.02],
  ],
  spear: [
    [0.1, 10, 104, 90],
    [0.24, 10, 112, 90],
    [0.38, 6, 84, 86],
    [0.52, -1, 14, 90],
  ],
  hold: [
    [0.1, 0.5, 0.4, 0],
    [0.24, 0.5, 0.4, 0],
    [0.38, 0.4, 0.38, 0],
    [0.5, 0.3, 0.36, 0],
  ],
  off: [
    [0.12, -0.34, 0.14, 0.2],
    [0.36, -0.14, 0.46, 0.6],
    [0.54, -0.1, 0.5, 0.64],
  ],
  body: [
    [0.16, 20, -14, 2],
    [0.38, 8, -52, 6],
    [0.56, 2, -62, 8],
  ],
  hips: [
    [0.24, 0, -0.15, -0.04],
    [0.54, 0.03, -0.1, -0.14],
  ],
  head: [
    [0.2, -14, 6, 0.3],
    [0.4, -6, -6, 0.1],
  ],
};
const RED = SPECIAL.unparryable.flash.before; // a flash begins this long before its alarm, so with this one at the very start of the clip
const late = (rows, time) => rows.filter(row => row[0] > time + 0.02);

const ME = trollMoves({
  id: 'chieftain',
  variant: 'warspear',
  SCALE: 1.5,
  BODY: BODY_SIZES,
  stoop: 11,
  names: { stab: 'gore', sweep: 'scythe', plunge: 'crash', javelin: 'fling1', skip: 'leapback' },
  backs: { gore: [0.05, 0.39], scythe: [0.02, 0.35], crash: [0.1, 0.7], reaper: [0.02, 0.22], gore2: [0.05, 0.39], crash2: [0.1, 0.7] },
  more: ({ stab, plunge, javelin, backhand }, HURT) => {
    const again = Object.fromEntries(
        Object.entries(REFILL).map(([moveId, list]) => [moveId, [...list, ...late(javelin.tracks[moveId], list.at(-1)[0])]]),
      ),
      fling = (moveId, after) => ({
        ...javelin,
        name: 'Another spear',
        ...HURT[moveId],
        after,
        go: [
          [0.52, 0],
          [0.8, 0.25],
        ],
        chain: moveId === 'fling3' ? undefined : 0.95,
        tracks: {
          ...javelin.tracks,
          ...again,
          left: [
            [0.5, 0.72, -0.16, 0.36, 0.1],
            [1.3, 1.52, -0.14, 0.19],
          ],
          right: [
            [0.1, 0.3, 0.22, -0.26, 0.05],
            [0.84, 1.08, 0.19, -0.1],
            [1.56, 1.76, 0.17, -0.17],
          ],
        },
      });
    // Three throws in the air: each time the spear is back over his shoulder, leaves his hand, his arm follows it, and he has the next one
    // from his back.
    const hurls = (back, out, past, next) =>
      SPEAR_RAIN.outs.flatMap((nextOut, i) => [
        [+(nextOut - 0.09).toFixed(2), ...back],
        [nextOut, ...out],
        [+(nextOut + 0.07).toFixed(2), ...past],
        ...(i < SPEAR_RAIN.outs.length - 1 ? [[+(nextOut + SPEAR_RAIN.next).toFixed(2), ...next]] : []),
      ]);
    return {
      javelin: { ...javelin, name: 'Volley of spears', chain: 0.95 },
      fling2: fling('fling2', 'javelin'),
      fling3: fling('fling3', 'fling2'),
      // He crouches deep, leaps across the whole den and comes down with his spear first. The ground shakes all round it: only somebody in
      // the air is safe there. Afterwards the blade is stuck, and he has to pull it out. The spear flashes red from the first moment he
      // crouches until he lands, asked for by Clarence.
      // While he crouches he holds the spear out to his side, clear of himself and his red feathers, so that its red can be seen from the
      // front.
      skyfall: {
        ...plunge,
        name: 'Skyfall',
        long: true,
        alarm: RED,
        chain: undefined,
        total: 3.05,
        aim: 0.95,
        leap: [2.0, 7.0],
        ...HURT.skyfall,
        hits: [{ at: 1.3, end: 1.4, by: 'spear', front: 2.2, tall: 2.2, ring: 2.7 }],
        go: [
          [0.84, 0],
          [1.3, 1],
        ],
        tracks: {
          hand: [
            [0.2, 0.4, 0.12, 0.06],
            [0.55, 0.44, 0.16, 0.04],
            [0.78, 0.44, 0.18, 0.02],
            [0.92, 0.3, 0.6, -0.04],
            [1.06, 0.25, 0.82, -0.08],
            [1.18, 0.22, 0.76, 0.1],
            [1.3, 0.18, 0.52, 0.4],
            [1.38, 0.14, 0.3, 0.52],
            [2.05, 0.14, 0.28, 0.5],
            [2.22, 0.17, 0.33, 0.44],
            [2.4, 0.23, 0.2, 0.3],
            [2.75, 0.27, 0.04, 0.12],
          ],
          spear: [
            [0.2, 46, 54, 40],
            [0.55, 52, 60, 60],
            [0.78, 50, 62, 70],
            [0.94, 0, 20, 88],
            [1.06, -4, -8, 90],
            [1.18, -6, -26, 90],
            [1.3, -6, -40, 90],
            [1.38, -5, -48, 90],
            [2.05, -5, -48, 90],
            [2.22, -6, -40, 90],
            [2.4, -10, -16, 70],
            [2.75, -14, 10, 10],
          ],
          hold: [
            [0.16, 0.1, 0.4, 0],
            [0.78, 0.1, 0.4, 0],
            [0.94, 0, 0.36, 0.9],
            [1.06, 0, 0.34, 1],
            [1.38, 0, 0.36, 1],
            [2.1, 0, 0.36, 1],
            [2.6, 0, 0.46, 1],
          ],
          off: [
            [0.2, -0.3, 0.04, 0.44],
            [0.55, -0.34, -0.02, 0.5],
            [0.8, -0.28, 0.1, 0.48],
          ],
          body: [
            [0.24, 38, -30, 2],
            [0.55, 50, -38, 4],
            [0.78, 52, -40, 4],
            [0.92, 10, -24, 2],
            [1.08, -6, -18, 1],
            [1.2, 20, -4, 0],
            [1.36, 56, 10, -1],
            [1.6, 52, 10, -1],
            [2.05, 54, 9, -1],
            [2.24, 34, -6, 0],
            [2.7, 27, -18, 0],
          ],
          hips: [
            [0.24, 0, -0.3, -0.05],
            [0.55, 0, -0.42, -0.1],
            [0.78, 0, -0.44, -0.11],
            [0.92, 0, 0.1, 0.02],
            [1.06, 0, 0.46, 0.02],
            [1.18, 0, 0.26, 0.03],
            [1.32, 0, -0.27, 0.05],
            [1.6, 0, -0.31, 0.04],
            [2.05, 0, -0.3, 0.04],
            [2.4, 0, -0.14, 0],
          ],
          head: [
            [0.55, -40, -6, 0.3],
            [0.78, -44, -6, 0.8],
            [1.06, -18, 0, 1],
            [1.36, -34, 0, 0.9],
            [1.7, -30, 0, 0.2],
            [2.1, -22, 5, 0.4],
          ],
          left: [
            [0.84, 1.28, -0.18, 0.34, 0.62],
            [2.3, 2.56, -0.14, 0.19],
          ],
          right: [
            [0.86, 1.32, 0.21, -0.18, 0.6],
            [2.6, 2.84, 0.17, -0.17],
          ],
        },
      },
      // Only in his frenzy: his combo doesn't stop after the sweep. He swings back the other way, stabs again and comes down with the
      // plunge.
      reaper: backhand(HURT.reaper, { after: 'sweep' }),
      gore2: { ...stab, ...HURT.gore2, after: 'reaper' },
      crash2: { ...plunge, ...HURT.crash2, after: 'gore2' },
      // Only in his frenzy: he leaps up and backwards and throws three spears down at the player before he lands. Each can be blocked and
      // parried.
      rain: {
        ...javelin,
        name: 'Rain of spears',
        ...HURT.rain,
        total: 2.71,
        aim: 0,
        chain: undefined,
        hits: [{ at: SPEAR_RAIN.outs[0], end: SPEAR_RAIN.outs[0] + 0.02, by: 'none' }],
        go: [
          [0.32, 0],
          [0.9, -3.8],
          [1.84, -7.4],
        ],
        tracks: {
          hand: [
            [0.16, 0.32, 0.06, 0.02],
            [0.32, 0.44, 0.3, 0.0],
            ...hurls([0.52, 0.6, 0.02], [0.24, 0.6, 0.44], [0.1, 0.36, 0.56], [0.22, 0.6, -0.16]),
            [1.98, 0.1, 0.12, 0.44],
            [2.16, 0.32, 0.52, 0.08],
            [2.28, 0.24, 0.6, -0.15],
            [2.42, 0.32, 0.6, 0.02],
            [2.58, 0.29, 0.08, 0.12],
          ],
          spear: [
            [0.16, -8, 30, 10],
            [0.32, -2, 16, 60],
            ...hurls([-1, 2, 90], [-1, -24, 90], [-2, -34, 90], [10, 112, 90]),
            [1.98, -2, -10, 90],
            [2.16, 10, 108, 90],
            [2.28, 10, 112, 90],
            [2.44, 2, 60, 60],
            [2.6, -14, 16, 10],
          ],
          hold: [
            [0.14, 0.12, 0.4, 1],
            [0.3, 0.28, 0.36, 0],
            [2.31, 0.44, 0.4, 0],
            [2.52, 0.08, 0.46, 0.7],
            [2.62, 0, 0.46, 1],
          ],
          off: [
            [0.16, -0.1, 0.18, 0.42],
            [0.34, -0.3, 0.5, 0.4],
            ...hurls([-0.16, 0.46, 0.58], [-0.44, 0.24, 0.16], [-0.48, 0.2, 0.02], [-0.3, 0.34, 0.36]),
            [2.06, -0.4, 0.1, 0.3],
            [2.46, -0.24, 0.16, 0.4],
          ],
          body: [
            [0.14, 40, -26, 2],
            [0.28, 46, -34, 3],
            [0.44, 4, -46, 4],
            ...hurls([2, -54, 6], [26, -4, 1], [38, 24, -2], [16, -20, 2]),
            [1.84, 40, 6, 0],
            [1.98, 48, 0, 0],
            [2.26, 30, -14, 1],
            [2.58, 26, -20, 0],
          ],
          hips: [
            [0.14, 0, -0.26, -0.02],
            [0.3, 0, -0.38, -0.02],
            [0.39, 0, -0.06, 0],
            [0.65, 0, 0.86, -0.04],
            [0.88, 0, 1.24, -0.06],
            [1.12, 0, 1.36, -0.06],
            [1.36, 0, 1.24, -0.05],
            [1.62, 0, 0.8, -0.03],
            [1.82, 0, -0.1, 0],
            [1.96, 0, -0.38, 0.02],
            [2.16, 0, -0.3, 0],
            [2.5, 0, -0.12, 0],
          ],
          head: [
            [0.28, -26, 0, 0.2],
            [0.53, 4, -6, 0.6],
            [1.09, 8, -4, 0.9],
            [1.66, 4, 0, 0.8],
            [1.96, -24, 0, 0.4],
            [2.26, -14, 6, 0.1],
          ],
          left: [[0.34, 1.8, -0.17, 0.26, 1.32]],
          right: [[0.32, 1.84, 0.2, -0.22, 1.24]],
        },
      },
      // He rams the end of the spear into the ground, throws his head back and roars for a long time, shaking. Blows don't stop him, but
      // they fill his posture bar, and once it is full the roar is over.
      warcry: {
        name: 'War cry',
        side: 'parryL',
        calls: true,
        total: 3.2,
        aim: 0.3,
        hits: [{ at: WAR_CRY.out, end: WAR_CRY.out + 0.01, by: 'none' }],
        go: [[0, 0]],
        ...HURT.warcry,
        tracks: {
          hand: [
            [0.2, 0.34, 0.3, 0.16],
            [0.42, 0.4, 0.42, 0.16],
            [0.6, 0.4, 0.34, 0.18],
            [2.8, 0.4, 0.36, 0.16],
            [3.02, 0.3, 0.1, 0.12],
          ],
          spear: [
            [0.22, 10, 60, 0],
            [0.42, 14, 86, 0],
            [2.8, 14, 86, 0],
            [3.04, -10, 24, 0],
          ],
          hold: [
            [0.22, 0.1, 0.4, 0],
            [0.44, 0.2, 0.4, 0],
            [2.8, 0.2, 0.4, 0],
            [3.04, 0, 0.46, 1],
          ],
          off: [
            [0.26, -0.36, 0.02, 0.34],
            [0.56, -0.42, -0.04, 0.26],
            [0.84, -0.62, 0.24, 0.06],
            [1.6, -0.58, 0.18, 0.12],
            [2.2, -0.66, 0.34, 0.02],
            [2.62, -0.64, 0.3, 0.02],
            [2.98, -0.34, 0.14, 0.28],
          ],
          body: [
            [0.26, 34, -10, 0],
            [0.62, 42, -4, 0],
            [0.84, -10, 0, 0],
            [1.15, -4, -3, 1],
            [1.45, -13, 2, -1],
            [1.75, -5, 3, -1],
            [2.05, -14, -2, 1],
            [2.35, -7, 0, 0],
            [2.62, -15, 0, 0],
            [2.98, 20, -14, 0],
          ],
          hips: [
            [0.3, 0, -0.2, 0],
            [0.62, 0, -0.28, -0.02],
            [0.84, 0, -0.06, 0.03],
            [1.45, 0, -0.1, 0.03],
            [2.05, 0, -0.05, 0.03],
            [2.62, 0, -0.05, 0.03],
            [2.98, 0, -0.1, 0],
          ],
          head: [
            [0.3, 0, 0, 0],
            [0.62, 14, 0, 0.1],
            [WAR_CRY.roars, -32, 0, 1],
            [1.15, -28, 7, 0.9],
            [1.45, -34, -6, 1],
            [1.75, -29, 7, 0.9],
            [2.05, -35, -6, 1],
            [2.35, -30, 4, 1],
            [2.62, -34, 0, 0.9],
            [2.98, -10, 0, 0.1],
          ],
        },
      },
    };
  },
});
export const {
  SCALE: BODY_SCALE,
  STRIDE: STRIDE_LENGTH,
  MOVES: CHIEFTAIN_MOVES,
  CLIPS: CHIEFTAIN_CLIPS,
  bossPose,
  bossBones,
  bossSticks: weaponLines,
  bossStretch: attackStretch,
  bossWalk,
  mixPose: mixBossPoses,
  BLOWS: HIT_PLACES,
} = ME;
