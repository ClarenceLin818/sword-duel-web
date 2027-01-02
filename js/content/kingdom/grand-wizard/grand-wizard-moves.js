// The Grand Wizard's own moves. He has the Wizard's skeleton, robe and way of walking (wizard-moves.js), a little bigger, and in place of
// the fire he calls lightning and moves from one place to another in a flash.
// Metres, seconds, degrees, laid out like the moves there.
import { MOVES_AS_DRAWN, finishMoves, reactionClips, weaponLines as sticks } from '../wizard/wizard-moves.js';
import { attackNumbersOf } from '../../../definitions/numbers.js';
const HURT = attackNumbersOf('grandwizard'); // damage and posture of every attack
export * from '../wizard/wizard-moves.js';
export const BODY_SCALE = 1.15; // a head taller than a player
export const weaponLines = pose => sticks(pose, BODY_SCALE);
export { THROW_TIMES as BOLT_TIMES } from '../wizard/wizard-moves.js';

// The storm: he holds the staff up, and one after the other lightning strikes where the player stands. calls: when each spot is marked.
// falls: how much later it strikes there. ring: how close to the spot it hurts.
export const STORM_TIMES = { calls: [0.8, 1.35, 1.9], falls: 0.9, ring: 1.3 };
// The flash. out: he is gone from here on. moves: he changes place, unseen. back: he is there again.
export const TELEPORT_MOVE_TIMES = { out: 0.36, moves: 0.48, back: 0.62 };
const { bolt, crook } = MOVES_AS_DRAWN,
  UP = {
    hand: [0.27, 0.44, 0.14],
    staff: [5, 86, 0],
    off: [-0.4, 0.36, 0.18],
    body: [-9, -10, 0],
    hips: [0, -0.03, -0.03],
    head: [-16, 0, 0.5],
  };
const pump = STORM_TIMES.calls.map(call => call + 0.02); // with every call he thrusts the staff up once more
const storm = {
  name: 'Lightning storm',
  side: 'parryL',
  calls: STORM_TIMES.calls,
  falls: STORM_TIMES.falls,
  total: 3.45,
  aim: 0.7,
  alarm: 0.75,
  ...HURT.storm,
  hits: STORM_TIMES.calls.map(call => ({
    at: +(call + STORM_TIMES.falls).toFixed(3),
    end: +(call + STORM_TIMES.falls + 0.08).toFixed(3),
    by: 'none',
    ring: STORM_TIMES.ring,
  })),
  go: [
    [0, 0],
    [1, 0],
  ],
  tracks: {
    hand: [
      [0.22, 0.26, 0.1, 0.2],
      [0.55, ...UP.hand],
      ...pump.flatMap(time => [
        [time - 0.14, 0.27, 0.38, 0.14],
        [time, 0.27, 0.5, 0.13],
        [time + 0.18, ...UP.hand],
      ]),
      [2.8, ...UP.hand],
      [3.1, 0.22, 0.12, 0.24],
    ],
    staff: [
      [0.22, -4, 66, 0],
      [0.55, ...UP.staff],
      [2.8, ...UP.staff],
      [3.1, -8, 60, 0],
    ],
    hold: [
      [0.16, 0, 0.3, 0.8],
      [0.3, 0.04, 0.3, 0],
      [3.0, 0.02, 0.3, 0],
      [3.28, 0, 0.3, 1],
    ],
    off: [
      [0.22, -0.3, 0.12, 0.26],
      [0.55, ...UP.off],
      ...pump.flatMap(time => [
        [time - 0.14, -0.38, 0.28, 0.22],
        [time, -0.44, 0.46, 0.14],
        [time + 0.18, ...UP.off],
      ]),
      [2.8, ...UP.off],
      [3.1, -0.3, 0.1, 0.22],
    ],
    body: [
      [0.24, 6, -18, 0],
      [0.55, ...UP.body],
      ...pump.flatMap(time => [
        [time - 0.14, -3, -10, 0],
        [time, -13, -10, 0],
        [time + 0.18, ...UP.body],
      ]),
      [2.8, ...UP.body],
      [3.12, 8, -18, 0],
    ],
    hips: [
      [0.26, 0, -0.09, 0],
      [0.55, ...UP.hips],
      ...pump.flatMap(time => [
        [time - 0.14, 0, -0.08, -0.02],
        [time, 0, 0.0, -0.03],
        [time + 0.18, ...UP.hips],
      ]),
      [2.8, ...UP.hips],
      [3.12, 0, -0.07, -0.01],
    ],
    head: [
      [0.55, ...UP.head],
      [1.92, -18, 0, 0.9],
      [2.8, ...UP.head],
      [3.1, -6, 0, 0],
    ],
    left: [
      [0.14, 0.42, -0.15, 0.12, 0.05],
      [3.02, 3.26, -0.12, 0.17],
    ],
    right: [
      [0.3, 0.55, 0.16, -0.12, 0.05],
      [3.16, 3.38, 0.13, -0.16],
    ],
  },
};
// The stream: he levels the staff with both hands and lightning pours out of it without a break. from, to: how long it flows. every:
// seconds between two times that it hurts whoever stands in it.
export const STREAM_TIMES = { from: 1.1, to: 4.1, every: 0.3, damage: HURT.stream.damage };
const HELD = {
    hand: [0.18, 0.05, 0.33],
    staff: [0, 3, 0],
    hold: [-0.1, 0.32, 1],
    body: [17, -20, 0],
    hips: [0, -0.13, -0.02],
    head: [-14, 0, 0.4],
  },
  shudder = Array.from({ length: 12 }, (unused, i) => STREAM_TIMES.from + 0.12 + i * 0.24); // it kicks in his hands as long as it flows
const stream = {
  name: 'Lightning stream',
  side: 'parryL',
  calls: true,
  total: 5.1,
  aim: 0.8,
  alarm: 1.05,
  damage: STREAM_TIMES.damage,
  posture: 0,
  hits: Array.from({ length: Math.round((STREAM_TIMES.to - STREAM_TIMES.from) / STREAM_TIMES.every) }, (unused, i) => ({
    at: +(STREAM_TIMES.from + i * STREAM_TIMES.every).toFixed(3),
    end: +(STREAM_TIMES.from + (i + 1) * STREAM_TIMES.every).toFixed(3),
    by: 'none',
  })),
  go: [
    [0, 0],
    [1, 0],
  ],
  tracks: {
    hand: [
      [0.3, 0.24, 0.2, 0.12],
      [0.65, 0.22, 0.16, 0.14],
      [0.95, ...HELD.hand],
      ...shudder.map((time, i) => [time, 0.18, 0.05 + (i % 2 ? 0.012 : -0.008), i % 2 ? 0.3 : 0.335]),
      [4.15, ...HELD.hand],
      [4.55, 0.18, -0.06, 0.26],
    ],
    staff: [
      [0.3, 6, 64, 0],
      [0.65, 2, 40, 0],
      [0.95, ...HELD.staff],
      [4.15, ...HELD.staff],
      [4.55, -4, 22, 0],
    ],
    hold: [
      [0.3, 0, 0.3, 1],
      [0.95, ...HELD.hold],
      [4.15, ...HELD.hold],
      [4.6, 0, 0.3, 1],
    ],
    body: [
      [0.3, -3, -30, 2],
      [0.65, -2, -34, 2],
      [0.98, ...HELD.body],
      ...shudder.map((time, i) => [time, i % 2 ? 15 : 18, -20, i % 2 ? 1 : -1]),
      [4.15, ...HELD.body],
      [4.55, 20, -20, 0],
    ],
    hips: [
      [0.6, 0, -0.08, -0.1],
      [0.98, ...HELD.hips],
      [4.15, ...HELD.hips],
      [4.6, 0, -0.12, -0.03],
    ],
    head: [
      [0.6, -6, 0, 0.3],
      [0.98, ...HELD.head],
      [1.2, -14, 0, 0.9],
      [4.1, -14, 0, 0.9],
      [4.55, 4, 0, 0.6],
    ],
    left: [
      [0.62, 0.92, -0.15, 0.32, 0.07],
      [4.62, 4.88, -0.12, 0.17],
    ],
    right: [
      [0.2, 0.46, 0.17, -0.3, 0.05],
      [4.72, 4.98, 0.13, -0.16],
    ],
  },
};
// He draws himself in, raps the floor with the foot of his staff and is gone. At the other end he stands up out of the same crouch.
const LOW = {
  hand: [0.17, 0.1, 0.24],
  staff: [0, 87, 0],
  hold: [0.02, 0.26, 1],
  body: [22, -8, 0],
  hips: [0, -0.17, 0.01],
  head: [10, 0, 0.2],
};
const blink = {
  name: 'Teleport',
  side: 'parryL',
  calls: true,
  props: true,
  total: 1.1,
  aim: 0,
  chain: 0.92,
  ...HURT.blink,
  hits: [{ at: 1.0, end: 1.01, by: 'none' }],
  go: [
    [0, 0],
    [1, 0],
  ],
  tracks: {
    hand: [
      [0.16, 0.2, 0.3, 0.22],
      [0.3, ...LOW.hand],
      [0.64, ...LOW.hand],
      [0.86, 0.18, 0.06, 0.26],
    ],
    staff: [
      [0.16, 2, 86, 0],
      [0.3, ...LOW.staff],
      [0.64, ...LOW.staff],
      [0.88, -8, 66, 0],
    ],
    hold: [
      [0.16, -0.04, 0.28, 1],
      [0.3, ...LOW.hold],
      [0.64, ...LOW.hold],
      [0.9, 0, 0.3, 1],
    ],
    body: [
      [0.16, -4, -14, 0],
      [0.3, ...LOW.body],
      [0.64, ...LOW.body],
      [0.88, 2, -18, 0],
    ],
    hips: [
      [0.16, 0, -0.01, 0],
      [0.3, ...LOW.hips],
      [0.64, ...LOW.hips],
      [0.88, 0, -0.03, 0],
    ],
    head: [
      [0.16, -8, 0, 0.3],
      [0.3, ...LOW.head],
      [0.64, ...LOW.head],
      [0.86, -10, 0, 0.3],
    ],
  },
};
// One and a half times the Wizard's damage.
export const GRAND_MOVES = finishMoves(
  {
    zap: { ...bolt, name: 'Lightning bolt', ...HURT.zap },
    scepter: { ...crook, name: 'Staff blow', ...HURT.scepter },
    storm,
    stream,
    blink,
  },
  BODY_SCALE,
);
export const GRAND_CLIPS = reactionClips(BODY_SCALE);
