// The Wizard: a hooded mage of Sir Brightmane's kingdom, a player's size, with a staff that shoots fire. His size, moves, skeleton and the
// shape of his robe. No drawing and no rules here, only numbers, so that both games can use it.
// Laid out like troll-moves.js. Metres, seconds, degrees; [right, up, forward].
import {
  addVectors,
  crossProduct,
  directionTo,
  edgeDirection,
  boneFrame,
  pointOnBone,
  frameAlong,
  trunkBones,
  shoulderPoint,
  placeLegs,
  holdShaft,
  easeInOut,
  trackAt,
  valueAlong,
  mixBodyPoses,
  sub,
  dot,
  len,
  unit,
  placeArm,
  elbowPole,
} from '../../../definitions/large-body.js';
import { ruleShareAt, levelRuleCounts } from '../../../definitions/handling.js';
export { valueAlong };
import { attackNumbersOf } from '../../../definitions/numbers.js';
const HURT = attackNumbersOf('wizard'); // damage and posture of every attack
export const BODY_SCALE = 1;
export const BODY_SIZES = {
  hip: 0.86,
  spine: 0.97,
  shoulder: [0.185, 1.27, 0],
  neck: 1.32,
  headZ: 0.02,
  upper: 0.3,
  fore: 0.32,
  thigh: 0.42,
  shin: 0.4,
  hipX: 0.095,
  ankle: 0.07,
  tip: 1.0,
  butt: 0.8,
  mallow: 0.87,
  thick: 0.09,
};
// upper, fore: arm lengths, the second up to the fist. tip, butt: how far the staff stands out before and behind the place where his right
// fist holds it. mallow: where on it the crystal is, which the fire comes out of. thick: how close the head of the staff has to come to
// hit.

// ---------- skeleton ----------
// Bones as [right, up, forward] columns: { at, x, y, z }, at a fighter's size and from his own middle on the floor.
// x points right, y up along the part (for arms, legs and the staff: from the joint outwards), z forwards.
const trunk = pose => trunkBones(BODY_SIZES, pose, 0.3);
const shoulder = (chest, sign) => shoulderPoint(BODY_SIZES, chest, sign);
// Where the staff and both fists really are. A pose that asks for more than his arms can reach moves the whole staff closer, so that a fist
// never leaves it.
// hand: his right fist, on his chest. rd: where the staff points; wd: which way its two prongs are. hold: [how far up the shaft from its
// usual place the right fist is, how far in front of it the left one is, how much the left one holds on, 0 to 1]. off: the left fist when
// it is free. r, l: how far each fist is moved from there, for his breathing.
export function bossBones(pose) {
  const body = BODY_SIZES,
    [pitch, yaw, roll] = pose.c,
    frames = trunk(pose);
  frames.head = boneFrame(
    pointOnBone(frames.chest, [0, body.neck - body.spine, body.headZ]),
    pitch * 0.25 + pose.look,
    yaw * 0.25,
    roll * 0.5 + pose.tilt,
  );
  const grips = holdShaft(body, pose, frames),
    wide = unit(
      sub(
        pose.wd,
        grips.dir.map(value => value * dot(pose.wd, grips.dir)),
      ),
    );
  frames.staff = { at: grips.at, y: grips.dir, x: wide, z: crossProduct(wide, grips.dir) };
  for (const [side, sign] of [
    ['r', 1],
    ['l', -1],
  ]) {
    const { hand, y } = placeArm(
      frames,
      side,
      shoulder(frames.chest, sign),
      grips[side],
      body.upper,
      body.fore,
      elbowPole(frames.chest, sign, 0),
      true,
    );
    // a fist round the shaft: the fingers close across it; a free hand hangs on from the forearm
    const on = side === 'r' ? 1 : pose.hold[2],
      along = unit(addVectors(y, grips.dir, -dot(y, grips.dir) * on * 0.9));
    frames['hand_' + side] = frameAlong(hand, along, on > 0.5 ? grips.dir : frames.chest.z);
  }
  placeLegs(frames, body, pose, 0.3, -12);
  frames.crest = boneFrame(
    pointOnBone(frames.head, [0, 0.33, -0.16]),
    pitch * 0.25 + pose.look - 2.2 * (pose.late || 0),
    yaw * 0.25,
    roll * 0.5 + pose.tilt,
  );
  return frames;
}
// The staff in real metres: [fist, point]. This is what hits.
export function weaponLines(pose, size = BODY_SCALE) {
  const frame = bossBones(pose).staff;
  return { staff: [frame.at, addVectors(frame.at, frame.y, BODY_SIZES.tip)].map(list => list.map(x => x * size)) };
}
// How far each fist is from the place on the shaft it should hold.
export const attackStretch = pose => {
  const bones = bossBones(pose),
    at = side => addVectors(bones['fore_' + side].at, bones['fore_' + side].y, BODY_SIZES.fore),
    on = x => addVectors(bones.staff.at, bones.staff.y, pose.hold[0] + x);
  return Math.max(len(sub(at('r'), on(0))), pose.hold[2] > 0.99 ? len(sub(at('l'), on(pose.hold[1]))) : 0);
};

// ---------- poses out of tracks ----------
// The way the prongs are apart: roll 0 level, 90 upright.
// How he stands when he is ready: upright, the left foot in front, the staff in both hands across him with its crystal towards the player.
// Every part of him has a track of its own, a list of [time, values...]:
// hand: the right fist on his chest [right, up, forward]. staff: where it points [degrees to the right of straight ahead, degrees up,
// roll], whichever way he is turned. hold, off: as above.
// body: chest [bend, turn, lean]; the hips follow its turn, a little earlier. hips: [right, up, forward]. head: [nod, tilt, how far the
// mouth is open].
// right, left: steps as [foot leaves, foot lands, x, z, height], seen from his middle when it lands; in between it stays where it is on the
// floor.
const REST = {
    hand: [0.18, -0.16, 0.27],
    staff: [-16, 50, 0],
    hold: [0, 0.3, 1],
    off: [-0.26, 0.04, 0.22],
    body: [7, -22, 0],
    hips: [0, -0.035, -0.01],
    head: [-5, 0, 0],
    fr: [0.13, 0, -0.16],
    fl: [-0.12, 0, 0.17],
  },
  LEAD = 0.08,
  LINES = ['hand', 'staff', 'hold', 'off', 'body', 'hips', 'head'];
// size: how many times a fighter's size he is, for a bigger mage with the same skeleton (grand-wizard-moves.js).
export function finishMove(move, size = BODY_SCALE) {
  const tracks = move.tracks || {},
    end = move.stays ? null : move.total,
    start = move.after && (name => trackAt(move.after.lines[name], move.after.chain)),
    lines = {};
  for (const name of LINES)
    lines[name] = [
      [0, ...(move.from?.[name] || start?.(name) || REST[name])],
      ...(tracks[name] || []),
      ...(end ? [[end, ...REST[name]]] : []),
    ];
  const go = time => (move.go ? valueAlong(move.go, time) / size : 0),
    feet = ['right', 'left'].map((name, i) => {
      const rest = (move.after ? move.after.feet[i] : move.from?.[name]) || (i ? REST.fl : REST.fr),
        steps = (tracks[name] || []).map(([start, end, x, z, hit = 0.08, y = 0]) => ({
          a: start,
          b: end,
          h: hit,
          to: [x, y, z + go(end)],
        }));
      return time => {
        let at = rest;
        for (const step of steps) {
          if (time >= step.b) {
            at = step.to;
            continue;
          }
          if (time > step.a) {
            const share = (time - step.a) / (step.b - step.a),
              eased = easeInOut((share - 0.12) / 0.76);
            at = at.map((value, axis) => value + (step.to[axis] - value) * eased);
            at[1] += step.h * Math.sin(share * Math.PI);
          }
          break;
        }
        return [at[0], at[1], at[2] - go(time)];
      };
    });
  return { ...move, lines, footing: feet };
}
// The end of the shaft stands on the floor: it slides up through his fist.
const stands = pose => {
  const staff = bossBones(pose).staff,
    low = staff.at[1] - staff.y[1] * BODY_SIZES.butt - 0.01;
  if (low < 0 && staff.y[1] > 0.2) pose.hold[0] += low / staff.y[1];
};
export function bossPose(clip, time) {
  time = Math.max(0, Math.min(clip.total, time));
  const lines = clip.lines,
    hands = trackAt(lines.head, time),
    value = trackAt(lines.staff, time),
    was = trackAt(lines.head, Math.max(0, time - 0.09))[0] + trackAt(lines.body, Math.max(0, time - 0.09))[0] * 0.25;
  const pose = {
    led: ruleShareAt(clip, time),
    low: levelRuleCounts(clip),
    p: trackAt(lines.hips, time),
    c: trackAt(lines.body, time),
    turn: trackAt(lines.body, time + LEAD)[1] * 0.55,
    look: hands[0],
    tilt: hands[1],
    jaw: hands[2],
    late: 1.2 * (hands[0] + trackAt(lines.body, time)[0] * 0.25 - was),
    spin: 0,
    up: 0,
    r: [0, 0, 0],
    l: [0, 0, 0],
    hand: trackAt(lines.hand, time),
    rd: directionTo(value[0], value[1]),
    wd: edgeDirection(...value),
    hold: trackAt(lines.hold, time),
    off: trackAt(lines.off, time),
    fr: clip.footing[0](time),
    fl: clip.footing[1](time),
  };
  if (clip.props) stands(pose);
  return pose;
}
export const mixBossPoses = mixBodyPoses;

// ---------- attacks ----------
// hits, go, aim, chain, front, near, tall: as in big-toast-moves.js.
// He lifts the staff over his shoulder, the crystal flares up, and he whips it forward: the fire leaves it at out. gather: when it begins
// to flare up.
export const THROW_TIMES = { out: 0.94, gather: 0.14 };
const bolt = {
  name: 'Fire bolt',
  side: 'parryL',
  calls: true,
  total: 1.72,
  aim: 0,
  chain: 1.4,
  ...HURT.bolt,
  hits: [{ at: THROW_TIMES.out, end: THROW_TIMES.out + 0.02, by: 'none' }],
  go: [
    [0.76, 0],
    [0.95, 0.22],
  ],
  tracks: {
    hand: [
      [0.18, 0.27, 0.1, 0.1],
      [0.42, 0.31, 0.28, -0.05],
      [0.62, 0.32, 0.32, -0.1],
      [0.78, 0.32, 0.35, -0.11],
      [0.86, 0.27, 0.36, 0.12],
      [0.94, 0.17, 0.25, 0.42],
      [1.04, 0.14, 0.17, 0.47],
      [1.18, 0.15, 0.14, 0.42],
      [1.44, 0.17, 0.03, 0.28],
    ],
    staff: [
      [0.18, 4, 66, 20],
      [0.42, 14, 86, 50],
      [0.62, 16, 98, 70],
      [0.78, 16, 104, 80],
      [0.86, 8, 70, 86],
      [0.94, 0, 23, 90],
      [1.04, -2, 8, 90],
      [1.18, -3, 9, 80],
      [1.44, -13, 42, 20],
    ],
    hold: [
      [0.14, 0.05, 0.3, 0.6],
      [0.26, 0.06, 0.3, 0],
      [1.14, 0.0, 0.3, 0],
      [1.42, 0, 0.3, 1],
    ],
    off: [
      [0.18, -0.18, 0.14, 0.36],
      [0.4, -0.1, 0.3, 0.42],
      [0.6, -0.02, 0.4, 0.36],
      [0.78, -0.06, 0.42, 0.34],
      [0.88, -0.26, 0.24, 0.28],
      [0.96, -0.4, 0.1, 0.02],
      [1.08, -0.42, 0.06, -0.06],
      [1.3, -0.32, 0.02, 0.14],
    ],
    body: [
      [0.2, 2, -32, 2],
      [0.44, -6, -46, 5],
      [0.62, -10, -52, 6],
      [0.78, -11, -54, 6],
      [0.87, 8, -14, 1],
      [0.95, 24, 22, -3],
      [1.06, 28, 30, -3],
      [1.2, 24, 22, -2],
      [1.46, 11, -14, 0],
    ],
    hips: [
      [0.3, 0.02, -0.02, -0.05],
      [0.62, 0.03, 0, -0.1],
      [0.78, 0.03, -0.02, -0.11],
      [0.94, 0, -0.12, 0.08],
      [1.08, 0, -0.15, 0.11],
      [1.24, 0, -0.12, 0.08],
      [1.5, 0, -0.05, 0],
    ],
    head: [
      [0.44, -6, -4, 0.1],
      [0.76, -2, -6, 0.3],
      [0.92, -20, 0, 0.9],
      [1.1, -20, 0, 0.3],
      [1.4, -8, 0, 0],
    ],
    left: [
      [0.74, 0.93, -0.13, 0.3, 0.09],
      [1.36, 1.56, -0.12, 0.17],
    ],
    right: [[1.48, 1.66, 0.13, -0.16, 0.05]],
  },
};
// Up close he takes the staff in both hands and swings its head round from his right to his left.
const crook = {
  name: 'Staff swing',
  side: 'parryL',
  total: 1.42,
  aim: 0.36,
  ...HURT.crook,
  hits: [{ at: 0.54, end: 0.66, by: 'staff', front: 1.35 }],
  go: [
    [0.28, 0],
    [0.58, 0.55],
  ],
  tracks: {
    hand: [
      [0.16, 0.26, 0.14, 0.1],
      [0.34, 0.32, 0.26, -0.1],
      [0.44, 0.31, 0.25, -0.08],
      [0.52, 0.27, 0.17, 0.2],
      [0.59, 0.13, 0.11, 0.4],
      [0.66, -0.03, 0.09, 0.42],
      [0.8, -0.12, 0.1, 0.34],
      [0.98, -0.02, 0.02, 0.3],
      [1.18, 0.12, -0.02, 0.27],
    ],
    staff: [
      [0.16, 50, 58, 0],
      [0.34, 118, 46, 0],
      [0.44, 112, 34, 0],
      [0.52, 68, 12, 0],
      [0.59, 8, 0, 0],
      [0.66, -46, 0, 0],
      [0.8, -88, 10, 0],
      [0.98, -72, 30, 0],
      [1.18, -30, 46, 0],
    ],
    hold: [
      [0.2, -0.1, 0.3, 1],
      [0.4, -0.24, 0.28, 1],
      [0.9, -0.22, 0.28, 1],
      [1.18, 0, 0.3, 1],
    ],
    body: [
      [0.16, 5, -38, 2],
      [0.34, 3, -58, 5],
      [0.44, 6, -50, 4],
      [0.53, 15, -14, 0],
      [0.6, 20, 14, -2],
      [0.67, 20, 34, -4],
      [0.8, 16, 46, -5],
      [0.98, 13, 30, -3],
      [1.2, 8, -6, 0],
    ],
    hips: [
      [0.34, 0.03, -0.03, -0.08],
      [0.44, 0.02, -0.06, -0.05],
      [0.56, 0, -0.12, 0.06],
      [0.7, -0.02, -0.13, 0.07],
      [0.98, 0, -0.08, 0.03],
      [1.24, 0, -0.04, 0],
    ],
    head: [
      [0.34, -8, -4, 0.2],
      [0.54, -12, 0, 0.8],
      [0.8, -10, 5, 0.2],
    ],
    left: [
      [0.28, 0.54, -0.13, 0.28, 0.09],
      [1.02, 1.24, -0.12, 0.17],
    ],
    right: [
      [0.6, 0.82, 0.15, -0.06, 0.05],
      [1.14, 1.34, 0.13, -0.16],
    ],
  },
};
// He hops back out of reach, to shoot from there. It hurts nobody.
const retreat = {
  name: 'Hop back',
  side: 'parryL',
  calls: true,
  total: 0.8,
  aim: 0.44,
  chain: 0.46,
  ...HURT.retreat,
  hits: [{ at: 0.4, end: 0.41, by: 'none' }],
  go: [
    [0.1, 0],
    [0.42, -2.1],
  ],
  tracks: {
    hand: [
      [0.12, 0.18, -0.04, 0.22],
      [0.28, 0.24, 0.14, 0.18],
      [0.46, 0.22, 0.04, 0.2],
    ],
    staff: [
      [0.12, -10, 46, 0],
      [0.28, 2, 66, 0],
      [0.46, -8, 52, 0],
    ],
    body: [
      [0.12, 20, -22, 0],
      [0.27, -4, -26, 2],
      [0.44, 18, -26, 1],
      [0.62, 8, -22, 0],
    ],
    hips: [
      [0.1, 0, -0.17, 0.04],
      [0.27, 0, 0.05, -0.03],
      [0.44, 0, -0.18, -0.04],
      [0.62, 0, -0.05, -0.02],
    ],
    head: [
      [0.12, -16, 0, 0.2],
      [0.28, 2, 0, 0.6],
      [0.46, -12, 0, 0.2],
    ],
    left: [[0.08, 0.37, -0.13, 0.19, 0.18]],
    right: [[0.12, 0.42, 0.14, -0.19, 0.17]],
  },
};

export const MOVES_AS_DRAWN = { bolt, crook, retreat }; // as written above
export const finishMoves = (moves, size = BODY_SCALE) =>
  Object.fromEntries(
    Object.entries(moves).map(([name, move]) => [
      name,
      finishMove(
        {
          ...move,
          id: name,
          turns: 0,
          hits: move.hits.map(hit => ({
            damage: move.damage,
            posture: move.posture,
            heavy: !!move.heavy,
            side: move.side,
            tall: 1.8 * size,
            ...hit,
          })),
        },
        size,
      ),
    ]),
  );
export const WIZARD_MOVES = finishMoves(MOVES_AS_DRAWN);

const KNEEL = { body: [30, -6, 0], hips: [0, -0.45, 0.02], hand: [0.2, 0.16, 0.32], staff: [4, 85, 0], hold: [0.04, 0.24, 1] },
  DOWN = { ...KNEEL, right: [0.14, 0.03, -0.36], left: [-0.14, 0, 0.22], head: [14, 0, 0.4] };
// How someone behind him has him, from the moment the critical strike can't be stopped until it lands: up on his toes, his hands off the
// staff but for two fingers. He doesn't turn round.
const CAUGHT = {
  body: [-8, -14, 3],
  hips: [0, -0.02, 0.05],
  hand: [0.34, 0.12, 0.16],
  staff: [14, 66, 0],
  hold: [0.02, 0.3, 0],
  off: [-0.42, 0.32, 0.12],
  head: [-26, 5, 0.9],
};
const at = (time, pose) => Object.fromEntries(Object.entries(pose).map(([name, value]) => [name, [[time, ...value]]])),
  then = (start, end) => ({
    ...start,
    ...Object.fromEntries(Object.entries(end).map(([name, value]) => [name, [...(start[name] || []), ...value]])),
  });
// While the weapon is in his back he is bent over it backwards, both arms thrown up in front of him.
const PIERCED = {
  hand: [
    [0.08, 0.36, 0.3, 0.18],
    [0.35, 0.34, 0.26, 0.2],
  ],
  staff: [
    [0.08, 26, 62, 0],
    [0.35, 24, 58, 0],
  ],
  hold: [[0.35, 0.02, 0.3, 0]],
  off: [
    [0.08, -0.38, 0.38, 0.2],
    [0.35, -0.36, 0.32, 0.22],
  ],
  body: [
    [0.08, -22, -14, 5],
    [0.22, -26, -12, 4],
    [0.35, -20, -12, 5],
  ],
  hips: [
    [0.08, 0, -0.05, 0.12],
    [0.35, 0, -0.07, 0.13],
  ],
  head: [
    [0.08, -30, 8, 1],
    [0.35, -24, 12, 0.8],
  ],
};
const REACTIONS = {
  guard: { total: 1 },
  // thrown back by a parry, or shorter by a hit: the staff flies up, and he claps his free hand on his hood. Stretched to as long as he is
  // held.
  recoil: {
    total: 0.85,
    tracks: {
      hand: [
        [0.08, 0.22, 0.18, 0.26],
        [0.2, 0.3, 0.38, 0.12],
        [0.34, 0.32, 0.36, 0.06],
        [0.56, 0.22, 0.08, 0.18],
      ],
      staff: [
        [0.08, 8, 62, 0],
        [0.2, 40, 84, 0],
        [0.34, 46, 86, 0],
        [0.56, 0, 58, 0],
      ],
      hold: [
        [0.12, 0, 0.3, 0.2],
        [0.18, 0, 0.3, 0],
        [0.48, 0, 0.3, 0],
        [0.66, 0, 0.3, 1],
      ],
      off: [
        [0.1, -0.24, 0.26, 0.28],
        [0.24, -0.18, 0.52, 0.12],
        [0.38, -0.18, 0.52, 0.1],
        [0.58, -0.2, 0.12, 0.28],
      ],
      body: [
        [0.1, -6, -28, 4],
        [0.24, -16, -36, 7],
        [0.38, -13, -34, 6],
        [0.6, 4, -24, 1],
      ],
      hips: [
        [0.14, 0.02, -0.05, -0.1],
        [0.32, 0.03, -0.08, -0.14],
        [0.6, 0, -0.06, -0.04],
      ],
      head: [
        [0.1, -18, 8, 0.8],
        [0.32, -12, 10, 0.4],
      ],
      right: [[0.03, 0.22, 0.17, -0.32]],
      left: [
        [0.18, 0.36, -0.13, 0.04],
        [0.62, 0.8, -0.12, 0.17],
      ],
    },
  },
  // on one knee after a posture break, both hands round his upright staff, his head hanging against it
  stagger: {
    total: 3,
    props: true,
    tracks: {
      hand: [
        [0.16, 0.28, 0.26, 0.16],
        [0.42, ...KNEEL.hand],
        [1.2, 0.2, 0.13, 0.32],
        [2.0, 0.21, 0.17, 0.32],
        [2.5, 0.2, 0.14, 0.32],
      ],
      staff: [
        [0.18, 20, 72, 0],
        [0.42, ...KNEEL.staff],
        [1.2, 7, 83, 0],
        [2.0, 1, 87, 0],
        [2.5, ...KNEEL.staff],
      ],
      hold: [
        [0.14, 0, 0.28, 0.2],
        [0.4, ...KNEEL.hold],
        [2.6, ...KNEEL.hold],
      ],
      off: [
        [0.16, -0.38, 0.26, 0.18],
        [0.4, -0.1, 0.2, 0.34],
      ],
      body: [
        [0.14, -4, -24, 7],
        [0.42, ...KNEEL.body],
        [1.2, 36, -9, -3],
        [2.0, 32, -2, 3],
        [2.5, 36, -6, 0],
      ],
      hips: [
        [0.42, ...KNEEL.hips],
        [2.55, ...KNEEL.hips],
      ],
      head: [
        [0.16, -22, 0, 0.8],
        [0.46, 14, 0, 0.4],
        [1.0, 20, 12, 0.4],
        [1.6, 14, -12, 0.4],
        [2.2, 20, 10, 0.4],
        [2.6, 4, 0, 0],
      ],
      right: [
        [0.06, 0.34, 0.14, -0.36, 0.05, 0.03],
        [2.6, 2.86, 0.13, -0.16],
      ],
      left: [[0.2, 0.42, -0.14, 0.22]],
    },
  },
  // a critical strike from in front: he folds over it with one hand on the blade, and staggers back when it comes out (boss-view.js adds
  // the pull of each weapon)
  struck: {
    total: 1.5,
    props: true,
    from: DOWN,
    tracks: {
      hand: [
        [0.14, 0.2, 0.06, 0.32],
        [0.36, 0.19, 0.05, 0.32],
        [0.56, 0.32, 0.3, 0.14],
        [0.78, 0.32, 0.26, 0.12],
        [1.1, 0.22, 0.06, 0.2],
      ],
      staff: [
        [0.3, 4, 82, 0],
        [0.58, 34, 76, 0],
        [0.8, 34, 72, 0],
        [1.12, 0, 58, 0],
      ],
      hold: [
        [0.1, 0.04, 0.24, 0],
        [1.0, 0, 0.3, 0],
        [1.2, 0, 0.3, 1],
      ],
      off: [
        [0.12, -0.06, -0.02, 0.28],
        [0.36, -0.05, -0.01, 0.27],
        [0.58, -0.38, 0.34, 0.16],
        [0.8, -0.1, 0.04, 0.22],
        [1.05, -0.1, 0.03, 0.22],
      ],
      body: [
        [0.12, 42, -8, 1],
        [0.34, 48, -10, 2],
        [0.48, 12, -20, 5],
        [0.62, -16, -26, 6],
        [0.8, -6, -24, 3],
        [1.1, 16, -22, 0],
      ],
      hips: [
        [0.14, 0, -0.42, 0.05],
        [0.36, 0, -0.41, 0.07],
        [0.58, 0, -0.2, -0.12],
        [0.8, 0, -0.14, -0.13],
        [1.1, 0, -0.09, -0.04],
      ],
      head: [
        [0.12, 20, 0, 0.8],
        [0.36, 22, 0, 0.5],
        [0.5, -6, 0, 1],
        [0.66, -24, 0, 1],
        [0.95, 8, 8, 0.4],
      ],
      left: [
        [0.4, 0.6, -0.15, -0.03],
        [1.1, 1.32, -0.12, 0.17],
      ],
      right: [
        [0.52, 0.74, 0.15, -0.33],
        [1.34, 1.46, 0.13, -0.16],
      ],
    },
  },
  seized: { total: 0.85, stays: true, tracks: then(at(0.1, CAUGHT), at(0.85, CAUGHT)) },
  // struck from behind: when the weapon comes out he is thrown forwards, trips over the hem of his robe on to one hand, and pulls himself
  // up by his staff. He keeps his back turned
  pierced: {
    total: 1.5,
    props: true,
    from: CAUGHT,
    go: [
      [0.36, 0],
      [0.86, 0.9],
    ],
    tracks: then(PIERCED, {
      hand: [
        [0.5, 0.32, 0.22, 0.26],
        [0.68, 0.24, 0.32, 0.32],
        [0.92, 0.22, 0.34, 0.3],
        [1.16, 0.2, 0.14, 0.3],
      ],
      staff: [
        [0.5, 16, 74, 0],
        [0.68, 8, 84, 0],
        [0.92, 2, 86, 0],
        [1.16, -2, 82, 0],
        [1.36, -12, 58, 0],
      ],
      hold: [
        [0.52, 0.06, 0.28, 0],
        [0.68, 0.14, 0.28, 0],
        [0.96, 0.14, 0.28, 0],
        [1.14, 0.08, 0.28, 1],
        [1.34, 0, 0.3, 1],
      ],
      off: [
        [0.52, -0.26, 0.16, 0.38],
        [0.7, -0.22, -0.12, 0.42],
        [0.9, -0.22, -0.12, 0.42],
        [1.1, -0.06, 0.1, 0.36],
      ],
      body: [
        [0.46, 8, -14, 3],
        [0.6, 38, -4, -3],
        [0.74, 56, 8, -6],
        [0.92, 52, 8, -5],
        [1.16, 26, -10, 0],
      ],
      hips: [
        [0.48, 0, -0.1, 0.1],
        [0.62, 0, -0.24, 0.06],
        [0.76, 0, -0.4, 0.02],
        [0.94, 0, -0.4, 0],
        [1.2, 0, -0.12, -0.01],
      ],
      head: [
        [0.48, -26, 6, 1],
        [0.66, -14, 0, 0.8],
        [0.86, 10, -6, 0.5],
        [1.04, 4, -8, 0.6],
        [1.2, -20, 0, 0.8],
      ],
      right: [
        [0.38, 0.6, 0.14, 0.24, 0.12],
        [0.66, 0.84, 0.14, -0.38, 0.04, 0.03],
        [1.1, 1.36, 0.13, -0.16],
      ],
      left: [[0.54, 0.76, -0.14, 0.24, 0.12]],
    }),
  },
  // struck dead from behind: the staff drops out of his hand, he sinks on both knees, reaches out for it, and falls on his face next to it
  felled: {
    total: 2.3,
    stays: true,
    from: CAUGHT,
    tracks: then(PIERCED, {
      hand: [
        [0.54, 0.36, 0.14, 0.24],
        [0.76, 0.38, -0.06, 0.26],
        [1.02, 0.36, 0.04, 0.42],
        [1.26, 0.34, 0.16, 0.5],
        [1.62, 0.3, 0.58, 0.1],
        [2.3, 0.3, 0.58, 0.1],
      ],
      staff: [
        [0.52, 30, 48, 0],
        [0.76, 34, 8, 0],
        [1.02, 30, -8, 0],
        [1.26, 24, -10, 0],
        [1.62, 18, 1, 0],
        [2.3, 18, 1, 0],
      ],
      hold: [
        [0.54, 0.02, 0.3, 0],
        [2.3, 0.02, 0.3, 0],
      ],
      off: [
        [0.54, -0.3, 0.16, 0.24],
        [0.8, -0.24, -0.12, 0.24],
        [1.1, -0.26, -0.1, 0.3],
        [1.36, -0.32, 0.2, 0.3],
        [1.62, -0.34, 0.1, 0.1],
        [2.3, -0.34, 0.1, 0.1],
      ],
      body: [
        [0.48, 2, -12, 4],
        [0.78, 12, -4, 2],
        [1.02, 24, 14, 3],
        [1.24, 40, 18, 3],
        [1.62, 88, 4, 0],
        [2.3, 88, 4, 0],
      ],
      hips: [
        [0.48, 0, -0.14, 0.1],
        [0.78, 0, -0.48, 0.02],
        [1.24, 0, -0.47, 0.05],
        [1.62, 0, -0.725, 0.14],
        [2.3, 0, -0.725, 0.14],
      ],
      head: [
        [0.5, -22, 8, 1],
        [0.8, 10, 4, 0.5],
        [1.04, -16, 8, 0.6],
        [1.26, -20, 8, 0.7],
        [1.64, -20, 24, 0.2],
        [2.3, -20, 26, 0.1],
      ],
      right: [
        [0.44, 0.76, 0.14, -0.36, 0.05, 0.02],
        [1.28, 1.6, 0.13, -0.68, 0.02, 0.03],
      ],
      left: [
        [0.42, 0.74, -0.13, -0.38, 0.05, 0.02],
        [1.32, 1.64, -0.13, -0.65, 0.02, 0.03],
      ],
    }),
  },
  // struck dead on his knee: he lifts the staff for one more spell, the crystal goes out, and he sinks over backwards with it on his chest
  slain: {
    total: 2.3,
    props: true,
    stays: true,
    from: DOWN,
    tracks: {
      hand: [
        [0.14, 0.2, 0.06, 0.32],
        [0.36, 0.19, 0.05, 0.32],
        [0.6, 0.3, 0.26, 0.2],
        [0.86, 0.26, 0.5, 0.16],
        [1.02, 0.24, 0.44, 0.22],
        [1.22, 0.16, 0.1, 0.3],
        [1.52, 0.12, -0.05, 0.19],
        [2.3, 0.12, -0.05, 0.19],
      ],
      staff: [
        [0.3, 4, 82, 0],
        [0.6, 20, 84, 0],
        [0.86, 6, 88, 0],
        [1.02, 0, 80, 0],
        [1.22, -30, 70, 0],
        [1.38, -60, 46, 0],
        [1.52, -82, 6, 0],
        [2.3, -82, 5, 0],
      ],
      hold: [
        [0.1, 0.1, 0.24, 0],
        [2.3, 0.1, 0.24, 0],
      ],
      off: [
        [0.12, -0.06, -0.02, 0.28],
        [0.36, -0.05, -0.01, 0.27],
        [0.6, -0.2, 0.1, 0.3],
        [0.86, -0.08, 0.02, 0.24],
        [1.2, -0.14, 0.04, 0.26],
        [1.52, -0.44, 0.28, -0.04],
        [2.3, -0.44, 0.28, -0.04],
      ],
      body: [
        [0.12, 42, -8, 1],
        [0.34, 48, -10, 2],
        [0.54, 10, -16, 4],
        [0.86, -8, -20, 2],
        [1.04, 0, -14, -2],
        [1.24, -20, -6, -2],
        [1.52, -85, 0, 0],
        [1.6, -81, 0, 0],
        [1.7, -85, 0, 0],
        [2.3, -85, 0, 0],
      ],
      hips: [
        [0.14, 0, -0.42, 0.05],
        [0.36, 0, -0.41, 0.07],
        [0.6, 0, -0.42, -0.06],
        [1.04, 0, -0.45, -0.1],
        [1.26, 0, -0.54, -0.2],
        [1.52, 0, -0.73, -0.3],
        [2.3, 0, -0.73, -0.3],
      ],
      head: [
        [0.12, 20, 0, 0.8],
        [0.36, 22, 0, 0.5],
        [0.56, -14, 0, 0.8],
        [0.86, -22, 0, 1],
        [1.06, 8, 8, 0.5],
        [1.24, 4, 10, 0.4],
        [1.54, -14, 14, 0.4],
        [2.3, -14, 18, 0.2],
      ],
      right: [[1.1, 1.5, 0.17, 0.46, 0.08, 0.02]],
      left: [[1.14, 1.56, -0.16, 0.51, 0.1, 0.02]],
    },
  },
  ignite: { total: 0.2, burst: 0.1 }, // he has no second phase
  // his legs give way under the robe, he holds on to his staff for a moment, slides down it and rolls on to his side
  defeat: {
    total: 2.3,
    props: true,
    stays: true,
    tracks: {
      hand: [
        [0.22, 0.32, 0.28, 0.1],
        [0.6, 0.2, 0.3, 0.3],
        [1.0, 0.2, 0.36, 0.3],
        [1.24, 0.26, 0.36, 0.26],
        [1.62, 0.34, 0.44, 0.16],
        [2.3, 0.34, 0.44, 0.16],
      ],
      staff: [
        [0.22, 24, 76, 0],
        [0.6, 5, 86, 0],
        [1.0, 9, 82, 0],
        [1.24, 30, 58, 0],
        [1.62, 44, 1, 0],
        [2.3, 44, 1, 0],
      ],
      hold: [
        [0.16, 0, 0.3, 0.2],
        [0.56, 0.1, 0.22, 1],
        [1.0, 0.1, 0.2, 1],
        [1.18, 0.1, 0.24, 0],
        [2.3, 0.1, 0.3, 0],
      ],
      off: [
        [0.22, -0.38, 0.28, 0.16],
        [0.6, -0.1, 0.24, 0.34],
        [1.04, -0.1, 0.26, 0.34],
        [1.3, -0.28, 0.14, 0.3],
        [1.62, -0.36, 0.36, 0.14],
        [2.3, -0.36, 0.36, 0.14],
      ],
      body: [
        [0.22, -14, -22, 5],
        [0.6, 14, -8, 2],
        [1.0, 26, -4, 4],
        [1.24, 36, -6, 8],
        [1.62, 87, -8, 0],
        [2.3, 87, -8, 0],
      ],
      hips: [
        [0.22, 0, -0.05, -0.08],
        [0.62, 0, -0.46, 0.02],
        [1.02, 0, -0.47, 0.03],
        [1.3, 0, -0.56, 0.05],
        [1.62, 0, -0.725, 0.12],
        [2.3, 0, -0.725, 0.12],
      ],
      head: [
        [0.22, -22, 0, 1],
        [0.62, 4, 0, 0.6],
        [1.02, 20, -8, 0.4],
        [1.26, 18, -10, 0.3],
        [1.64, -22, -26, 0.2],
        [2.3, -22, -28, 0.1],
      ],
      right: [
        [0.28, 0.6, 0.14, -0.36, 0.05, 0.02],
        [1.28, 1.62, 0.13, -0.69, 0.02, 0.03],
      ],
      left: [
        [0.34, 0.66, -0.13, -0.32, 0.05, 0.02],
        [1.32, 1.66, -0.13, -0.65, 0.02, 0.03],
      ],
    },
  },
  // he has won: he plants the staff in front of him and holds one hand up, as if to bless whoever he has beaten
  victory: {
    total: 2.0,
    stays: true,
    tracks: {
      hand: [
        [0.35, 0.26, 0.16, 0.24],
        [0.6, 0.28, 0.06, 0.26],
        [2.0, 0.28, 0.06, 0.26],
      ],
      staff: [
        [0.35, 4, 84, 0],
        [0.6, 2, 88, 0],
        [2.0, 2, 88, 0],
      ],
      hold: [
        [0.16, 0, 0.3, 1],
        [0.32, 0.16, 0.3, 0],
        [2.0, 0.16, 0.3, 0],
      ],
      off: [
        [0.4, -0.32, 0.14, 0.24],
        [0.8, -0.42, 0.44, 0.26],
        [1.3, -0.4, 0.5, 0.26],
        [1.7, -0.43, 0.44, 0.26],
        [2.0, -0.42, 0.45, 0.26],
      ],
      body: [
        [0.6, 0, -6, 0],
        [2.0, -2, -4, 0],
      ],
      hips: [
        [0.6, 0, -0.01, 0],
        [2.0, 0, -0.01, 0],
      ],
      head: [
        [0.6, -4, 0, 0],
        [1.0, -8, 4, 0.5],
        [1.5, -6, -3, 0.3],
        [2.0, -6, 0, 0],
      ],
      right: [[0.3, 0.5, 0.12, -0.03]],
      left: [[0.42, 0.62, -0.12, 0.06]],
    },
  },
};
export const reactionClips = (size = BODY_SCALE) =>
  Object.fromEntries(Object.entries(REACTIONS).map(([name, reaction]) => [name, finishMove(reaction, size)]));
export const WIZARD_CLIPS = reactionClips();

// Short calm steps under a long robe, the staff held ready. phase 0..1 is one step with each foot; f and s are -1..1, how much of it goes
// forwards and to the right; k how fast.
// calm, 0 to 1: how much he holds it like a walking stick instead, upright beside him, because he suspects nothing. stoop, 0 to 1: how far
// he bends down to a dead ally.
export const STRIDE_LENGTH = { cycle: 0.7, speed: 2.7 };
const CALM = { hand: [0.29, -0.13, 0.19], staff: [8, 87], hold: [0.15, 0.3, 0], off: [-0.21, -0.25, 0.15], c: [4, -3, 0], look: -2 };
export function bossWalk(phase, ahead, aside, strength, calm = 0, stoop = 0) {
  const pose = bossPose(WIZARD_CLIPS.guard, 0),
    foot = phaseNow => {
      phaseNow = ((phaseNow % 1) + 1) % 1;
      return phaseNow < 0.5 ? [0.5 - phaseNow * 2, 0] : [-0.5 + (phaseNow - 0.5) * 2, Math.sin((phaseNow - 0.5) * 2 * Math.PI)];
    },
    stride = 0.62 * strength,
    right = foot(phase),
    left = foot(phase + 0.5),
    sway = Math.sin((phase + 0.25) * 2 * Math.PI),
    beat = Math.cos(phase * 4 * Math.PI),
    mix = (x, y, share) => (Array.isArray(x) ? x.map((value, i) => value + (y[i] - value) * share) : x + (y - x) * share);
  pose.fr = [
    0.13 - 0.03 * strength + right[0] * stride * aside,
    right[1] * 0.12 * strength,
    -0.16 * (1 - strength) * (1 - 0.7 * calm) + right[0] * stride * ahead,
  ];
  pose.fl = [
    -0.12 + 0.02 * strength + left[0] * stride * aside,
    left[1] * 0.12 * strength,
    0.17 * (1 - strength) * (1 - 0.7 * calm) + left[0] * stride * ahead,
  ];
  pose.p = [
    0.02 * Math.sin(phase * 2 * Math.PI) * strength,
    -0.035 * (1 - 0.8 * calm) - 0.03 * strength + 0.022 * strength * beat,
    -0.01 * (1 - strength),
  ];
  pose.c = [7 + 5 * strength * Math.max(0, ahead), -22 + 7 * sway * strength * ahead, -2 * Math.sin(phase * 2 * Math.PI) * strength];
  pose.turn = -12 * (1 - strength) + 9 * sway * strength * ahead;
  pose.look = -5 - 4 * strength * Math.max(0, ahead);
  pose.late = 4 * strength * beat;
  pose.hand = [pose.hand[0], pose.hand[1] + 0.012 * strength * beat, pose.hand[2] + 0.02 * sway * strength * ahead];
  if (calm > 0) {
    // the staff goes forwards with his left foot, a hand's breadth above the ground, and stands while he walks past it
    const step = right[1] > 0 ? Math.sin(phase * 2 * Math.PI) : 0,
      swing = -left[0] * 2 * strength * ahead;
    pose.c = mix(
      pose.c,
      [CALM.c[0] + 3 * strength * ahead, CALM.c[1] + 5 * sway * strength * ahead, -1.5 * Math.sin(phase * 2 * Math.PI) * strength],
      calm,
    );
    pose.turn = mix(pose.turn, 5 * sway * strength * ahead, calm);
    pose.look = mix(pose.look, CALM.look, calm);
    pose.hand = mix(pose.hand, [CALM.hand[0], CALM.hand[1] + 0.03 * strength * Math.max(0, -step), CALM.hand[2] + 0.05 * swing], calm);
    pose.rd = mix(pose.rd, directionTo(CALM.staff[0], CALM.staff[1] + 7 * swing), calm);
    pose.hold = mix(pose.hold, CALM.hold, calm);
    pose.off = mix(pose.off, [CALM.off[0], CALM.off[1], CALM.off[2] + 0.09 * sway * strength * ahead], calm);
  }
  if (stoop > 0) {
    pose.c = mix(pose.c, [40, -10, 0], stoop);
    pose.p = mix(pose.p, [0, -0.2, -0.07], stoop);
    pose.look = mix(pose.look, 10, stoop);
    pose.off = mix(pose.off, [-0.16, -0.06, 0.44], stoop);
    pose.hand = mix(pose.hand, [0.27, 0.13, 0.24], stoop);
    pose.rd = mix(pose.rd, directionTo(4, 87), stoop);
  }
  if (calm > 0 || stoop > 0) {
    pose.hold = [...pose.hold];
    stands(pose);
  }
  return pose;
}

// ---------- his robe ----------
// It hangs from his belt round both legs, wherever they are: rows of points from top to bottom, all going round the same way, in metres and
// from his own middle on the floor. The first five are the panel in front with its gold edges: ways says at what angle each is, a quarter
// turn being straight ahead.
// lag: how far the hem trails behind [right, forward]. fold: how deep its folds are.
const FRONT = [-0.46, -0.35, 0, 0.35, 0.46];
export const ROBE_SHAPE = {
  round: 16,
  ways: Array.from(
    { length: 16 },
    (unused, index) => Math.PI / 2 + (index < 5 ? FRONT[index] : 0.46 + ((2 * Math.PI - 0.92) * (index - 4)) / 12),
  ),
  fold: 0.01,
  rows: [
    [0, -0.15, 0.072, 0.128],
    [0, 0.02, 0.095, 0.15],
    [0, 0.45, 0.118, 0.142],
    [1, 0, 0.14, 0.145],
    [1, 0.5, 0.165, 0.165],
    [1, 0.87, 0.19, 0.19],
    [1, 0.96, 0.196, 0.196],
  ],
}; // [on the thigh or the shin, how far down it, half its width and depth there besides the distance between the legs]
export function robePoints(bones, lag = [0, 0]) {
  const round = ROBE_SHAPE.round,
    movedX = bones.pelvis.x;
  return ROBE_SHAPE.rows.map(([low, ahead, wide, deep], i) => {
    const on = legAt => {
        const frame = bones[(low ? 'shin_' : 'thigh_') + legAt];
        return addVectors(frame.at, frame.y, ahead * (low ? BODY_SIZES.shin : BODY_SIZES.thigh));
      },
      spot = on('r'),
      nextSpot = on('l'),
      middle = addVectors(
        addVectors(spot, nextSpot).map(value => value / 2),
        [lag[0], 0, lag[1]],
        ((i - 1) / (ROBE_SHAPE.rows.length - 2)) ** 2 * (i > 1),
      ),
      leg = low ? 'shin_' : 'thigh_';
    let y = unit(addVectors(bones[leg + 'r'].y, bones[leg + 'l'].y));
    if (dot(y, bones.pelvis.y) > -0.05) y = unit(addVectors(y, bones.pelvis.y, -0.6));
    const up = easeInOut((-y[1] - 0.45) / 0.4);
    y = unit(
      addVectors(
        y.map(value => value * (1 - up)),
        [0, -1, 0],
        up,
      ),
    );
    const x = unit(addVectors(movedX, y, -dot(movedX, y))),
      z = crossProduct(y, x),
      half = sub(spot, nextSpot).map(value => value / 2);
    return Array.from({ length: round }, (unused, legAt) => {
      const angle = ROBE_SHAPE.ways[legAt],
        outwards = addVectors(
          x.map(value => value * Math.cos(angle)),
          z,
          Math.sin(angle),
        ),
        far =
          Math.abs(dot(half, outwards)) +
          1 / Math.hypot(Math.cos(angle) / wide, Math.sin(angle) / deep) +
          (i > 1 && legAt > 4 ? ROBE_SHAPE.fold * (legAt % 2 ? 1 : -1) : 0),
        point = addVectors(middle, outwards, far);
      return [point[0], Math.max(0.012, point[1]), point[2]];
    });
  });
}
