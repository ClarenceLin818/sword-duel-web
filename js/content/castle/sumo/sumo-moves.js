// The Sumo: a wrestler half as tall again as a player and three times as wide, who fights with his bare hands. His size, moves and
// skeleton.
// No drawing and no rules here, only numbers. Laid out like scoutmaster-moves.js.
// Poses are drawn at a fighter's size and grown by BODY_SCALE. Metres, seconds, degrees; [right, up, forward].
import {
  RADIANS_PER_DEGREE,
  addVectors,
  crossProduct,
  directionTo,
  boneFrame,
  pointOnBone,
  frameAlong,
  trunkBones,
  shoulderPoint,
  placeLegs,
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
import { attackNumbersOf, ENEMY_NUMBERS } from '../../../definitions/numbers.js';
const HURT = attackNumbersOf('sumo'); // damage and posture of every attack
export const BODY_SCALE = 1.5;
export const BODY_SIZES = {
  hip: 0.58,
  spine: 0.69,
  shoulder: [0.31, 1.13, 0],
  neck: 1.21,
  upper: 0.32,
  fore: 0.3,
  thigh: 0.27,
  shin: 0.25,
  hipX: 0.17,
  ankle: 0.06,
  hand: 0.12,
  mallow: 0.05,
  thick: 0.11,
};
// upper, fore: arm lengths, the second up to the middle of the palm. hand: from there to the fingertips. thick: how fat the hand is when it
// hits.

// ---------- skeleton ----------
// Bones as [right, up, forward] columns: { at, x, y, z }, at a fighter's size and from his own middle on the floor.
// x points right, y up along the part (for arms and legs: from the joint outwards), z forwards.
const trunk = pose => trunkBones(BODY_SIZES, pose, 0.45);
const turnedBy = (list, axis, angle) => {
  const cos = Math.cos(angle),
    sin = Math.sin(angle),
    scale = dot(axis, list) * (1 - cos),
    swing = crossProduct(axis, list);
  return list.map((x, index) => x * cos + swing[index] * sin + axis[index] * scale);
};
// r, l: the palms. rc, lc: how far the hands bend towards his middle, degrees. re, le: how high the elbows are held, 0 to 1. rk, lk: how
// far the wrists are bent back, so that the palms look forwards. rf, lf: how far the fingers are closed, 1 is a fist.
// gut: how far the belly is pushed out, 0 is as it hangs. bob: how far it lags behind his hips, upwards. long: how much longer his arms are
// drawn, to go right round somebody.
export function bossBones(pose) {
  const body = BODY_SIZES,
    [pitch, yaw, roll] = pose.c,
    frames = trunk(pose),
    guard = 1 + pose.long;
  frames.head = boneFrame(
    pointOnBone(frames.chest, [0, body.neck - body.spine, 0.02]),
    pitch * 0.3 + pose.look,
    yaw * 0.25,
    roll * 0.5 + pose.tilt,
  );
  {
    const nextFrame = boneFrame(
        pointOnBone(frames.pelvis, [0, 0.2 + pose.bob, 0.05]),
        pitch * 0.62,
        pose.turn + (yaw - pose.turn) * 0.4,
        roll * 0.6,
      ),
      swing = 1 + 0.1 * pose.gut,
      hit = 1 - 0.08 * pose.gut + 0.5 * pose.bob,
      way = 1 + 0.22 * pose.gut;
    frames.belly = {
      at: nextFrame.at,
      x: nextFrame.x.map(value => value * swing),
      y: nextFrame.y.map(value => value * hit),
      z: nextFrame.z.map(value => value * way),
    };
  }
  for (const [side, sign] of [
    ['r', 1],
    ['l', -1],
  ]) {
    const shoulder = shoulderPoint(body, frames.chest, sign),
      edge = pose[side + 'e'],
      { hand, y } = placeArm(
        frames,
        side,
        shoulder,
        pose[side],
        body.upper * guard,
        body.fore * guard,
        elbowPole(frames.chest, sign, 85 * edge),
        false,
        pose.led,
      ),
      angle = pose[side + 'c'] * RADIANS_PER_DEGREE,
      back = pose[side + 'k'] * RADIANS_PER_DEGREE;
    const to = addVectors(
        frames.chest.x.map(value => -value * sign),
        frames.chest.z,
        0.35,
      ),
      inner = unit(
        sub(
          to,
          y.map(value => value * dot(to, y)),
        ),
      ),
      up = unit(addVectors([0, 1, 0], y, -y[1] * 0.98)),
      bent = unit(
        addVectors(
          y.map(value => value * Math.cos(back)),
          up,
          Math.sin(back),
        ),
      ),
      front = unit(
        addVectors(
          inner.map(value => value * Math.cos(back)),
          y,
          Math.sin(back),
        ),
      );
    for (const frame of [frames['arm_' + side], frames['fore_' + side]]) frame.y = frame.y.map(value => value * guard);
    const place = (frames['hand_' + side] = frameAlong(
      hand,
      addVectors(
        bent.map(value => value * Math.cos(angle)),
        front,
        Math.sin(angle),
      ),
      addVectors(
        front.map(value => value * Math.cos(angle)),
        bent,
        -Math.sin(angle),
      ),
    ));
    {
      const swing = pose[side + 'f'] * 1.9;
      frames['fing_' + side] = {
        at: pointOnBone(place, [0, 0.055, 0.005]),
        x: place.x,
        y: turnedBy(place.y, place.x, swing),
        z: turnedBy(place.z, place.x, swing),
      };
    }
  }
  placeLegs(frames, body, pose, 1.1, 24);
  frames.apron = boneFrame(
    pointOnBone(frames.pelvis, [0, -0.055, 0.325 + (0.02 * Math.max(0, pitch)) / 50]),
    -pose.sway * 0.6,
    pose.turn,
    0,
  );
  return frames;
}
// Where his arms are, in real metres: [elbow, fingertips] for each. This is what hits.
export function weaponLines(pose) {
  const bones = bossBones(pose),
    result = {};
  for (const side of ['r', 'l']) {
    const hand = bones['hand_' + side];
    result[side] = [bones['fore_' + side].at, addVectors(hand.at, hand.y, 0.02)].map(list => list.map(x => x * BODY_SCALE));
  }
  return result;
}
// How far a pose asks a hand to be beyond the end of its arm. Zero for every move.
export const attackStretch = pose => {
  const bones = bossBones(pose);
  return Math.max(...['r', 'l'].map(side => len(sub(bones['hand_' + side].at, pose[side]))));
};

// ---------- poses out of tracks ----------
// How he stands: knees wide and bent, both palms ready in front of his belly.
// Every part of him has a track of its own, a list of [time, values...]:
// r, l, or both: an arm: where the palm is from the shoulder, as the chest is turned: [degrees outwards from straight ahead, degrees up
// (more than 90 is behind his head), how far, bend inwards, how high the elbow is, how far the wrist is bent back, how closed the fist is].
// body: chest [bend, turn, lean]; the hips follow its turn, a little earlier. hips: [right, up, forward]. head: [nod, tilt, how far the
// mouth is open].
// right, left: steps as [foot leaves, foot lands, x, z, height, how high it stays], seen from his middle when it lands; in between it stays
// where it is on the floor.
const REST = {
    arm: [26, -30, 0.42, 0, 0.42, 55, 0],
    body: [8, 0, 0],
    hips: [0, -0.115, 0],
    head: [-5, 0, 0],
    fr: [0.29, 0, 0.05],
    fl: [-0.29, 0, -0.03],
  },
  LEAD = 0.08;
function drawn(move) {
  const size = move.tracks || {},
    end = move.stays ? null : move.total,
    start = move.after && (name => trackAt(move.after.lines[name], move.after.chain)),
    line = (name, rest, keys = size[name] || []) => [
      [0, ...(move.from?.[name] || start?.(name) || rest)],
      ...keys,
      ...(end ? [[end, ...rest]] : []),
    ];
  const lines = {
    r: line('r', REST.arm, size.r || size.both),
    l: line('l', REST.arm, size.l || size.both),
    body: line('body', REST.body),
    hips: line('hips', REST.hips),
    head: line('head', REST.head),
  };
  const go = time => (move.go ? valueAlong(move.go, time) / BODY_SCALE : 0),
    feet = ['right', 'left'].map((name, i) => {
      const rest = (move.after ? move.after.feet[i] : move.from?.[name]) || (i ? REST.fl : REST.fr),
        steps = (size[name] || []).map(([start, end, x, z, hit = 0.07, y = 0]) => ({ a: start, b: end, h: hit, to: [x, y, z + go(end)] }));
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
// The legs of somebody that heavy at full speed: short, quick, stamping steps.
export const RUN_STEPS = { cycle: 0.3, long: 0.3, high: 0.13 };
const patter = (pose, share, nextShare) => {
  for (const [word, count, result] of [
    ['fr', 1, 0],
    ['fl', -1, 0.5],
  ]) {
    const angle = (((share + result) % 1) + 1) % 1,
      z = angle < 0.5 ? 1 - angle * 4 : -1 + (angle - 0.5) * 4,
      y = angle < 0.5 ? 0 : Math.sin((angle - 0.5) * 2 * Math.PI);
    pose[word] = [
      pose[word][0] + (count * 0.21 - pose[word][0]) * nextShare,
      pose[word][1] * (1 - nextShare) + y * RUN_STEPS.high * nextShare,
      pose[word][2] * (1 - nextShare) + (z * RUN_STEPS.long - 0.06) * nextShare,
    ];
  }
  pose.p[1] += 0.02 * nextShare * Math.cos(share * 4 * Math.PI);
  pose.c[1] += 7 * nextShare * Math.sin(share * 2 * Math.PI);
  pose.c[2] += 4 * nextShare * Math.cos(share * 2 * Math.PI);
};
const pressed = time =>
  SQUEEZE_TIMES.squeezes.reduce(
    (sum, x) => sum + (time < x - 0.14 ? 0 : time < x ? easeInOut((time - x + 0.14) / 0.14) : Math.exp(-(time - x) / 0.13)),
    0,
  ); // how hard he squeezes right now, 0 to 1
export function bossPose(clip, time, far = 1) {
  time = Math.max(0, Math.min(clip.total, time));
  const lines = clip.lines,
    hands = trackAt(lines.head, time),
    hips = trackAt(lines.hips, time),
    late = trackAt(lines.hips, Math.max(0, time - 0.09)),
    pose = {
      led: ruleShareAt(clip, time),
      low: levelRuleCounts(clip),
      p: hips,
      c: trackAt(lines.body, time),
      turn: trackAt(lines.body, time + LEAD)[1] * 0.55,
      look: hands[0],
      tilt: hands[1],
      jaw: hands[2],
      spin: 0,
      up: 0,
      gut: 0,
      long: 0,
      bob: Math.max(-0.05, Math.min(0.05, (late[1] - hips[1]) * 0.45)),
      sway: Math.max(-30, Math.min(30, (late[2] - hips[2]) * 160)),
      fr: clip.footing[0](time),
      fl: clip.footing[1](time),
    };
  if (clip.run != null) {
    const scale = easeInOut((time - clip.run) / 0.1);
    if (scale > 0) patter(pose, (time - clip.run) / RUN_STEPS.cycle, scale);
    pose.sway -= 30 * scale;
  }
  if (clip.holds) {
    const scale = pressed(time);
    pose.gut = 1.1 * scale;
    pose.c[0] -= 7 * scale;
    pose.look += 9 * scale;
    pose.p[2] += 0.02 * scale;
    pose.jaw = Math.max(pose.jaw, 0.7 * scale);
  }
  const chest = trunk(pose).chest;
  for (const [side, sign] of [
    ['r', 1],
    ['l', -1],
  ]) {
    const [out, up, far, curl, edge, back, fist] = trackAt(lines[side], time);
    pose[side] = addVectors(
      pointOnBone(chest, [BODY_SIZES.shoulder[0] * sign, BODY_SIZES.shoulder[1] - BODY_SIZES.spine, 0]),
      (value => chest.x.map((unused, index) => chest.x[index] * value[0] + chest.y[index] * value[1] + chest.z[index] * value[2]))(
        directionTo(out * sign, up),
      ),
      far,
    );
    pose[side + 'c'] = curl;
    pose[side + 'e'] = edge;
    pose[side + 'k'] = back;
    pose[side + 'f'] = fist;
  }
  // Both arms go round whoever he has caught, and draw closer with every squeeze.
  if (clip.holds) {
    const share = easeInOut(time / 0.16) * (1 - easeInOut((time - SQUEEZE_TIMES.release + 0.18) / 0.16)),
      [far0, lift] = carriedAt(time),
      ahead = Math.min(far0, SQUEEZE_TIMES.ahead),
      tight = pressed(time);
    pose.long = 0.34 * share;
    if (share > 0)
      for (const [side, sign] of [
        ['r', 1],
        ['l', -1],
      ]) {
        const to = [
          sign * (0.07 - 0.03 * tight),
          (lift + (sign > 0 ? 1.06 : 0.86)) / BODY_SCALE,
          (ahead + 0.27 - 0.08 * tight) / BODY_SCALE,
        ];
        pose[side] = pose[side].map((value, axis) => value + (to[axis] - value) * share);
        pose[side + 'c'] += (58 - pose[side + 'c']) * share;
        pose[side + 'e'] += (0.5 - pose[side + 'e']) * share;
        pose[side + 'k'] *= 1 - share;
      }
  }
  return pose;
}
export const mixBossPoses = mixBodyPoses;

// ---------- the bear hug ----------
// Seconds into `hold`: against his belly by near, lifted off the ground from up[0] to up[1], crushed at each of squeezes, and dropped at
// release.
// ahead, lift: where the feet of whoever he holds are then, in real metres.
export const SQUEEZE_TIMES = {
  near: 0.16,
  up: [0.2, 0.56],
  squeezes: [0.86, 1.28, 1.78],
  release: 2.14,
  ahead: 0.72,
  lift: 0.46,
  drop: 1.02,
};
export function carriedAt(time, from = SQUEEZE_TIMES.ahead) {
  const scale = easeInOut((time - SQUEEZE_TIMES.up[0]) / (SQUEEZE_TIMES.up[1] - SQUEEZE_TIMES.up[0])),
    out = easeInOut((time - SQUEEZE_TIMES.release + 0.16) / 0.16);
  return [
    from +
      (SQUEEZE_TIMES.ahead - from) * easeInOut(time / SQUEEZE_TIMES.near) -
      0.05 * pressed(time) +
      (SQUEEZE_TIMES.drop - SQUEEZE_TIMES.ahead) * out,
    SQUEEZE_TIMES.lift * scale + 0.05 * pressed(time),
  ];
}
// What is drawn of whoever is in his arms: q is a fighter's pose, T a clock for the kicking. Arms pinned, legs kicking less and less, and
// every squeeze goes through the whole body.
export function squeezedPose(pose, time, parts) {
  const up = easeInOut((time - SQUEEZE_TIMES.up[0]) / 0.3),
    hurt = pressed(time),
    faint = easeInOut((time - SQUEEZE_TIMES.squeezes[0]) / 1.0),
    kick = up * (1 - 0.6 * faint) * (1 - hurt),
    sin = Math.sin(parts * 14),
    sinTurn = Math.sin(parts * 14 + 2.6),
    to = (before, after) => before.map((value, axis) => value + (after[axis] - value) * up);
  return {
    ...pose,
    lw: 0,
    g: [0.33, 0.72 + 0.05 * hurt, 0.02],
    d: [0.16, -0.97, -0.18],
    e: [0, -0.18, 0.98],
    l: [-0.31, 0.72 + 0.05 * hurt, 0.02],
    p: [0, -0.02 + 0.03 * hurt, 0],
    c: [-4 - 20 * hurt + 10 * faint * (1 - hurt), 6 * sin * kick, 5 * sinTurn * kick],
    look: -22 * hurt + 16 * faint * (1 - hurt),
    fr: to(pose.fr, [0.1, -0.04 + 0.1 * Math.max(0, sin) * kick + 0.05 * hurt, 0.02 + 0.22 * sin * kick + 0.1 * hurt]),
    fl: to(pose.fl, [-0.1, -0.04 + 0.1 * Math.max(0, sinTurn) * kick + 0.05 * hurt, 0.02 + 0.22 * sinTurn * kick + 0.06 * hurt]),
  };
}

// ---------- attacks ----------
// hits, go, aim, chain, front, tall: as in big-toast-moves.js. An arm: out, up, far, bend inwards, elbow, wrist back, fist.
const palm = {
  name: 'Palm strike',
  side: 'parryL',
  total: 1.2,
  aim: 0.4,
  chain: 0.7,
  ...HURT.palm,
  hits: [{ at: 0.48, end: 0.6, by: 'r', front: 2.0 }],
  go: [
    [0.26, 0],
    [0.54, 0.75],
  ],
  tracks: {
    r: [
      [0.16, 44, -40, 0.36, 0, 0.45, 80, 0],
      [0.32, 50, -34, 0.34, 0, 0.5, 95, 0],
      [0.4, 34, -20, 0.42, 0, 0.45, 95, 0],
      [0.48, 4, 6, 0.6, 0, 0.35, 92, 0],
      [0.56, -2, 9, 0.615, 0, 0.3, 90, 0],
      [0.7, 4, -2, 0.54, 0, 0.35, 75, 0],
      [0.92, 20, -26, 0.44, 0, 0.4, 60, 0],
    ],
    l: [
      [0.3, 16, -16, 0.46, 0, 0.4, 70, 0],
      [0.5, 46, -38, 0.36, 0, 0.5, 80, 0],
      [0.72, 46, -36, 0.36, 0, 0.5, 80, 0],
      [0.95, 30, -32, 0.4, 0, 0.4, 60, 0],
    ],
    body: [
      [0.18, 4, -20, 3],
      [0.33, 2, -32, 5],
      [0.42, 8, -14, 2],
      [0.5, 18, 22, -3],
      [0.58, 20, 30, -4],
      [0.74, 16, 24, -3],
      [0.96, 10, 8, -1],
    ],
    hips: [
      [0.3, 0.03, -0.1, -0.06],
      [0.5, -0.01, -0.16, 0.06],
      [0.62, -0.02, -0.17, 0.07],
      [0.95, 0, -0.11, 0.01],
    ],
    head: [
      [0.3, -6, 4, 0.1],
      [0.48, -14, 0, 0.6],
      [0.75, -10, 0, 0.3],
    ],
    left: [
      [0.22, 0.48, -0.24, 0.2, 0.1],
      [0.9, 1.1, -0.29, -0.03],
    ],
    right: [[0.56, 0.76, 0.24, 0.0]],
  },
};
const palm2 = {
  name: 'Other palm',
  side: 'parryR',
  total: 1.16,
  aim: 0.26,
  chain: 0.66,
  ...HURT.palm2,
  hits: [{ at: 0.4, end: 0.52, by: 'l', front: 2.0 }],
  go: [
    [0.16, 0],
    [0.46, 0.75],
  ],
  tracks: {
    l: [
      [0.12, 50, -36, 0.34, 0, 0.5, 90, 0],
      [0.24, 50, -32, 0.34, 0, 0.5, 95, 0],
      [0.32, 34, -18, 0.42, 0, 0.45, 95, 0],
      [0.4, 4, 6, 0.6, 0, 0.35, 92, 0],
      [0.48, -2, 9, 0.615, 0, 0.3, 90, 0],
      [0.64, 4, -2, 0.54, 0, 0.35, 75, 0],
      [0.88, 20, -26, 0.44, 0, 0.4, 60, 0],
    ],
    r: [
      [0.22, 14, -10, 0.46, 0, 0.4, 75, 0],
      [0.42, 46, -38, 0.36, 0, 0.5, 80, 0],
      [0.66, 46, -36, 0.36, 0, 0.5, 80, 0],
      [0.9, 30, -32, 0.4, 0, 0.4, 60, 0],
    ],
    body: [
      [0.14, 14, 32, -4],
      [0.25, 8, 32, -5],
      [0.34, 10, 14, -2],
      [0.42, 18, -22, 3],
      [0.5, 20, -30, 4],
      [0.68, 16, -24, 3],
      [0.92, 10, -8, 1],
    ],
    hips: [
      [0.22, -0.03, -0.12, -0.03],
      [0.42, 0.01, -0.16, 0.06],
      [0.54, 0.02, -0.17, 0.07],
      [0.9, 0, -0.11, 0.01],
    ],
    head: [
      [0.22, -8, -4, 0.2],
      [0.4, -14, 0, 0.6],
      [0.68, -10, 0, 0.3],
    ],
    right: [
      [0.14, 0.4, 0.24, 0.2, 0.1],
      [0.88, 1.08, 0.29, 0.05],
    ],
    left: [[0.48, 0.66, -0.24, 0.0]],
  },
};
const palm3 = {
  name: 'Both palms',
  side: 'parryL',
  heavy: true,
  total: 1.75,
  aim: 0.48,
  ...HURT.palm3,
  hits: [{ at: 0.66, end: 0.8, by: 'both', front: 2.15 }],
  go: [
    [0.4, 0],
    [0.72, 1.0],
  ],
  tracks: {
    both: [
      [0.2, 40, -46, 0.34, 0, 0.4, 80, 0],
      [0.44, 34, -54, 0.3, 0, 0.5, 95, 0],
      [0.54, 28, -34, 0.38, 0, 0.45, 100, 0],
      [0.64, 8, 6, 0.6, 0, 0.3, 95, 0],
      [0.74, 5, 12, 0.615, 0, 0.3, 92, 0],
      [1.02, 8, 4, 0.58, 0, 0.3, 80, 0],
      [1.34, 22, -24, 0.46, 0, 0.4, 60, 0],
    ],
    body: [
      [0.22, 2, 0, 0],
      [0.46, -6, 0, 0],
      [0.56, 4, 0, 0],
      [0.67, 26, 0, 0],
      [0.78, 31, 0, 0],
      [1.04, 26, 0, 0],
      [1.36, 12, 0, 0],
    ],
    hips: [
      [0.24, 0, -0.16, -0.04],
      [0.46, 0, -0.22, -0.09],
      [0.58, 0, -0.18, 0.0],
      [0.7, 0, -0.13, 0.09],
      [0.84, 0, -0.16, 0.1],
      [1.1, 0, -0.17, 0.07],
      [1.4, 0, -0.11, 0.01],
    ],
    head: [
      [0.44, -4, 0, 0.1],
      [0.66, -22, 0, 0.9],
      [1.0, -20, 0, 0.5],
      [1.3, -8, 5, 0.2],
    ],
    right: [
      [0.4, 0.66, 0.25, 0.24, 0.12],
      [1.36, 1.6, 0.29, 0.05],
    ],
    left: [[0.72, 0.94, -0.25, -0.08]],
  },
};
// Can't be blocked or parried. He rises, both arms spread as wide as they go and turn red; then he lunges, and they close.
const grab = {
  name: 'Bear hug',
  side: 'parryL',
  heavy: true,
  total: 2.3,
  aim: 0.8,
  ...HURT.grab,
  hits: [{ at: 1.08, end: 1.22, by: 'both', front: 1.8 }],
  go: [
    [0.84, 0],
    [1.14, 1.45],
  ],
  tracks: {
    both: [
      [0.2, 40, -40, 0.44, 0, 0.3, 50, 0],
      [0.44, 78, 6, 0.58, -6, 0.5, 45, 0],
      [0.62, 92, 20, 0.6, -10, 0.5, 45, 0],
      [0.82, 96, 26, 0.6, -12, 0.5, 45, 0],
      [0.94, 92, 22, 0.6, -10, 0.5, 40, 0],
      [1.04, 64, 6, 0.6, 6, 0.6, 25, 0],
      [1.14, 26, -4, 0.58, 36, 0.7, 5, 0],
      [1.22, -2, -6, 0.5, 60, 0.7, 0, 0],
      [1.34, -18, -8, 0.44, 66, 0.7, 0, 0.2],
      [1.62, -16, -10, 0.44, 60, 0.6, 0, 0.2],
      [1.92, 14, -28, 0.42, 10, 0.45, 40, 0],
    ],
    body: [
      [0.24, 16, 0, 0],
      [0.52, -8, 0, 0],
      [0.72, -12, 3, 2],
      [0.9, -13, -3, -2],
      [1.02, 0, 0, 0],
      [1.14, 20, 0, 0],
      [1.28, 30, 0, 0],
      [1.58, 28, 0, 0],
      [1.8, 16, 8, 3],
      [2.05, 10, 0, 0],
    ],
    hips: [
      [0.24, 0, -0.16, -0.02],
      [0.6, 0, -0.02, -0.02],
      [0.9, 0, -0.03, -0.06],
      [1.14, 0, -0.15, 0.07],
      [1.3, 0, -0.17, 0.08],
      [1.6, 0, -0.16, 0.05],
      [2.0, 0, -0.1, 0],
    ],
    head: [
      [0.4, -6, 0, 0.3],
      [0.64, 2, -8, 0.5],
      [0.86, 4, 8, 0.7],
      [1.12, -16, 0, 0.9],
      [1.32, 6, 0, 0.1],
      [1.62, 14, 0, 0],
      [1.76, 6, 14, 0],
      [1.94, 0, -10, 0],
    ],
    left: [
      [0.3, 0.52, -0.27, 0.03, 0.12],
      [0.88, 1.12, -0.26, 0.24, 0.1],
      [1.84, 2.08, -0.29, -0.03],
    ],
    right: [
      [0.52, 0.72, 0.27, -0.02, 0.12],
      [1.14, 1.34, 0.26, 0.0],
    ],
  },
};
// He has caught someone: up against his belly, three squeezes, each harder than the one before, and then he just opens his arms.
const hold = {
  name: 'crushing squeeze',
  side: 'parryL',
  heavy: true,
  holds: true,
  calls: true,
  total: 2.6,
  chain: 2.44,
  aim: 0,
  ...HURT.hold,
  hits: SQUEEZE_TIMES.squeezes.map((at, i) => ({ at, end: at + 0.04, by: 'both', damage: ENEMY_NUMBERS.sumo.squeezes[i] })),
  go: [
    [0, 0],
    [1, 0],
  ],
  from: {
    r: [-4, -8, 0.46, 60, 0.6, 0, 0.2],
    l: [-4, -8, 0.46, 60, 0.6, 0, 0.2],
    body: [22, 0, 0],
    hips: [0, -0.16, 0.07],
    head: [-10, 0, 0.5],
    right: [0.26, 0, 0.0],
    left: [-0.26, 0, 0.1],
  },
  tracks: {
    both: [
      [SQUEEZE_TIMES.release - 0.1, 14, -4, 0.44, 30, 0.6, 10, 0],
      [SQUEEZE_TIMES.release + 0.04, 58, 0, 0.56, -8, 0.5, 40, 0],
      [2.4, 52, -24, 0.54, 0, 0.4, 50, 0],
    ],
    body: [
      [0.2, 14, 0, 0],
      [0.52, -3, 0, 0],
      [0.72, 0, 4, 2],
      [1.06, 0, -5, -3],
      [1.54, -1, 5, 3],
      [2.02, -1, 0, 0],
      [2.18, 8, 0, 0],
      [2.4, 8, 0, 0],
    ],
    hips: [
      [0.18, 0, -0.19, 0.05],
      [0.54, 0, -0.05, -0.03],
      [1.06, -0.03, -0.07, -0.03],
      [1.54, 0.03, -0.07, -0.03],
      [2.02, 0, -0.06, -0.03],
      [2.2, 0, -0.12, 0.0],
      [2.44, 0, -0.1, 0],
    ],
    head: [
      [0.4, -6, 0, 0.1],
      [0.7, 6, -10, 0.1],
      [1.06, 6, 10, 0.1],
      [1.54, 6, -10, 0.1],
      [2.0, 4, 0, 0.2],
      [2.18, 16, 0, 0.4],
      [2.44, 6, 0, 0.1],
    ],
    left: [[0.3, 0.5, -0.27, -0.02, 0.06]],
    right: [
      [0.94, 1.08, 0.27, 0.0, 0.07],
      [1.42, 1.56, 0.26, 0.03, 0.07],
    ],
  },
};
// He stamps back out of reach, goes down with one fist on the ground, and charges. Nothing stops that: it can't be blocked or parried. run:
// when he sets off; from then on sumo.js moves him, for as long as it takes.
export const CHARGE_TIMES = { down: 0.98, run: 1.42 };
const tackle = {
  name: 'Charge',
  side: 'parryL',
  heavy: true,
  total: 4,
  aim: 1.3,
  alarm: 1.42,
  run: CHARGE_TIMES.run,
  ...HURT.tackle,
  hits: [{ at: CHARGE_TIMES.run, end: 3.95, by: 'body' }],
  go: [
    [0.06, 0],
    [0.54, -2.2],
  ],
  tracks: {
    r: [
      [0.24, 58, -30, 0.46, 0, 0.4, 40, 0],
      [0.5, 46, -40, 0.44, 0, 0.4, 40, 0.3],
      [0.74, 20, -30, 0.48, 0, 0.2, 20, 1],
      [0.94, -2, -30, 0.605, 0, 0.1, 0, 1],
      [1.36, -2, -29, 0.605, 0, 0.1, 0, 1],
      [1.46, 14, -4, 0.44, 0, 0.4, 60, 0.3],
      [1.58, 14, 22, 0.5, 0, 0.4, 85, 0],
      [4, 14, 22, 0.5, 0, 0.4, 85, 0],
    ],
    l: [
      [0.24, 58, -30, 0.46, 0, 0.4, 40, 0],
      [0.5, 46, -40, 0.44, 0, 0.4, 40, 0.3],
      [0.74, 44, -6, 0.4, 0, 0.5, 20, 1],
      [0.94, 38, -4, 0.38, 0, 0.6, 10, 1],
      [1.36, 40, -2, 0.38, 0, 0.6, 10, 1],
      [1.46, 20, 8, 0.42, 0, 0.4, 60, 0.3],
      [1.58, 14, 22, 0.5, 0, 0.4, 85, 0],
      [4, 14, 22, 0.5, 0, 0.4, 85, 0],
    ],
    body: [
      [0.2, -4, 6, 3],
      [0.38, -2, -6, -3],
      [0.56, 10, 0, 0],
      [0.74, 30, 0, 0],
      [0.94, 54, 4, 0],
      [1.1, 52, 4, 0],
      [1.26, 54, 4, 0],
      [1.36, 57, 4, 0],
      [1.48, 46, 0, 0],
      [1.62, 40, 0, 0],
      [4, 38, 0, 0],
    ],
    hips: [
      [0.2, 0.02, -0.06, -0.02],
      [0.38, -0.02, -0.08, -0.02],
      [0.58, 0, -0.12, 0],
      [0.76, 0, -0.2, -0.04],
      [0.94, 0, -0.27, -0.08],
      [1.1, 0, -0.262, -0.08],
      [1.28, 0, -0.27, -0.09],
      [1.38, 0, -0.27, -0.13],
      [1.5, 0, -0.18, 0.04],
      [1.64, 0, -0.14, 0.04],
      [4, 0, -0.14, 0.04],
    ],
    head: [
      [0.4, -8, 0, 0.1],
      [0.76, -16, 0, 0],
      [0.96, -36, 0, 0],
      [1.12, -36, 6, 0],
      [1.24, -36, -4, 0],
      [1.36, -38, 0, 0.3],
      [1.46, -30, 0, 1],
      [4, -26, 0, 0.9],
    ],
    right: [
      [0.06, 0.22, 0.25, -0.1, 0.1],
      [0.38, 0.54, 0.28, -0.06, 0.1],
      [0.66, 0.82, 0.33, -0.16, 0.09],
    ],
    left: [
      [0.2, 0.38, -0.26, -0.1, 0.1],
      [0.54, 0.68, -0.33, 0.08, 0.14],
    ],
  },
};
// How the charge ends: he digs his heels in and slides, with his arms going round, and needs a moment to get his balance and his breath
// back.
const skid = {
  name: 'slide to a stop',
  side: 'parryL',
  calls: true,
  total: 1.55,
  aim: 0,
  ...HURT.skid,
  hits: [{ at: 98, end: 99, by: 'r' }],
  go: [
    [0, 0],
    [1, 0],
  ],
  from: {
    r: [14, 22, 0.5, 0, 0.4, 85, 0],
    l: [14, 22, 0.5, 0, 0.4, 85, 0],
    body: [38, 0, 0],
    hips: [0, -0.14, 0.04],
    head: [-26, 0, 0.9],
    right: [0.21, 0, 0.1],
    left: [-0.21, 0, -0.1],
  },
  tracks: {
    r: [
      [0.16, 60, 20, 0.58, 0, 0.5, 40, 0],
      [0.34, 80, 50, 0.58, 0, 0.5, 30, 0],
      [0.5, 86, 0, 0.58, 0, 0.5, 30, 0],
      [0.8, 28, -52, 0.5, 0, 0.3, 20, 0.4],
      [1.24, 26, -50, 0.5, 0, 0.3, 20, 0.4],
    ],
    l: [
      [0.16, 70, 30, 0.58, 0, 0.5, 40, 0],
      [0.34, 84, -10, 0.58, 0, 0.5, 30, 0],
      [0.5, 84, 44, 0.58, 0, 0.5, 30, 0],
      [0.8, 28, -52, 0.5, 0, 0.3, 20, 0.4],
      [1.24, 26, -50, 0.5, 0, 0.3, 20, 0.4],
    ],
    body: [
      [0.14, 0, 0, 0],
      [0.28, -16, 4, 5],
      [0.42, -8, -4, -6],
      [0.6, 12, 3, 3],
      [0.82, 30, 0, 0],
      [1.02, 26, 0, 0],
      [1.2, 31, 0, 0],
      [1.36, 20, 0, 0],
    ],
    hips: [
      [0.14, 0, -0.17, -0.1],
      [0.3, 0.02, -0.19, -0.14],
      [0.46, -0.02, -0.15, -0.06],
      [0.8, 0, -0.13, 0.0],
      [1.02, 0, -0.11, 0],
      [1.2, 0, -0.13, 0],
    ],
    head: [
      [0.2, 4, 0, 0.8],
      [0.5, -4, 8, 0.5],
      [0.84, 8, 0, 0.6],
      [1.02, 2, 0, 0.2],
      [1.2, 8, 0, 0.6],
    ],
    right: [
      [0, 0.12, 0.27, 0.2, 0.04],
      [0.58, 0.76, 0.25, 0.05],
    ],
    left: [
      [0.04, 0.18, -0.27, 0.26, 0.05],
      [0.72, 0.9, -0.25, 0.0],
    ],
  },
};

export const SUMO_MOVES = {};
for (const [key, move] of Object.entries({ palm, palm2, palm3, grab, hold, tackle, skid })) {
  const from = { palm2: 'palm', palm3: 'palm2' }[key],
    was = SUMO_MOVES[from];
  SUMO_MOVES[key] = drawn({
    ...move,
    id: key,
    turns: 0,
    stays: key === 'tackle',
    ...(was ? { after: { lines: was.lines, chain: was.chain, feet: was.footing.map(action => action(was.chain)) } } : {}),
    hits: move.hits.map(hit => ({ damage: move.damage, posture: move.posture, heavy: !!move.heavy, side: move.side, tall: 1.9, ...hit })),
  });
}

const KNEEL = { body: [30, 0, 0], hips: [0, -0.3, -0.02] },
  PROP = [14, -52, 0.52, 0, 0.3, 60, 0];
const KNELT = {
  body: KNEEL.body,
  hips: KNEEL.hips,
  right: [0.27, 0, 0.18],
  left: [-0.24, 0.03, -0.28],
  r: PROP,
  l: PROP,
  head: [14, 0, 0.3],
};
// How someone behind him has him, from the moment the critical strike can't be stopped until it lands: bolt upright, his arms stiff. He
// doesn't turn round.
const CAUGHT = {
  r: [84, 4, 0.56, 0, 0.5, 40, 0],
  l: [76, -14, 0.56, 0, 0.5, 40, 0],
  body: [-10, -6, 2],
  hips: [0, -0.04, 0.05],
  head: [-20, 6, 1],
};
const ONTO = (start, end) => ({
  ...start,
  ...Object.fromEntries(Object.entries(end).map(([name, value]) => [name, [...(start[name] || []), ...value]])),
});
const PIERCED = {
  r: [
    [0.1, 90, 24, 0.58, 0, 0.5, 50, 0],
    [0.35, 84, 18, 0.57, 0, 0.5, 50, 0],
  ],
  l: [
    [0.1, 104, -24, 0.5, 0, 0.6, 20, 0],
    [0.22, 120, -40, 0.44, 10, 0.5, 0, 0.4],
    [0.35, 122, -38, 0.44, 10, 0.5, 0, 0.4],
  ],
  body: [
    [0.08, -22, -6, 3],
    [0.22, -26, -10, 5],
    [0.35, -19, -10, 5],
  ],
  hips: [
    [0.08, 0, -0.06, 0.12],
    [0.35, 0, -0.08, 0.13],
  ],
  head: [
    [0.08, -26, 8, 1],
    [0.35, -18, 14, 0.8],
  ],
};
export const SUMO_CLIPS = Object.fromEntries(
  Object.entries({
    guard: { total: 1 },
    // thrown back by a parry, stretched to as long as he is locked: his palm is knocked up and he rocks back on his heels
    recoil: {
      total: 0.85,
      tracks: {
        r: [
          [0.08, 40, 20, 0.56, 0, 0.4, 70, 0],
          [0.18, 80, 50, 0.6, 0, 0.5, 40, 0],
          [0.28, 96, 58, 0.6, 0, 0.5, 30, 0],
          [0.5, 66, -6, 0.52, 0, 0.4, 40, 0],
        ],
        l: [
          [0.12, 64, -6, 0.54, 0, 0.4, 40, 0],
          [0.32, 80, 8, 0.57, 0, 0.4, 40, 0],
          [0.56, 46, -30, 0.46, 0, 0.4, 50, 0],
        ],
        body: [
          [0.12, -12, -22, 5],
          [0.28, -17, -26, 7],
          [0.54, 0, -8, 2],
        ],
        hips: [
          [0.14, 0.02, -0.08, -0.09],
          [0.34, 0.02, -0.11, -0.11],
          [0.6, 0, -0.09, -0.03],
        ],
        head: [
          [0.12, -18, 8, 0.6],
          [0.34, -14, 10, 0.4],
        ],
        right: [[0.04, 0.24, 0.25, -0.24]],
        left: [[0.46, 0.64, -0.29, -0.03]],
      },
    },
    // on one knee after a posture break, propped on both hands
    stagger: {
      total: 3,
      tracks: {
        both: [
          [0.18, 56, 0, 0.54, 0, 0.4, 40, 0],
          [0.42, 14, -50, 0.53, 0, 0.3, 60, 0],
          [1.2, ...PROP],
          [2.0, 13, -51, 0.53, 0, 0.3, 60, 0],
          [2.5, ...PROP],
        ],
        body: [
          [0.14, -12, 10, 0],
          [0.42, ...KNEEL.body],
          [1.2, 35, -4, -3],
          [2.0, 31, 4, 3],
          [2.5, 35, 0, 0],
        ],
        hips: [
          [0.42, ...KNEEL.hips],
          [2.55, ...KNEEL.hips],
        ],
        head: [
          [0.16, -20, 0, 0.6],
          [0.46, 14, 0, 0.4],
          [1.0, 18, 16, 0.3],
          [1.6, 14, -16, 0.4],
          [2.2, 18, 14, 0.3],
          [2.6, 8, 0, 0],
        ],
        left: [
          [0.06, 0.34, -0.24, -0.28, 0.05, 0.03],
          [2.52, 2.8, -0.29, -0.03],
        ],
        right: [[0.22, 0.42, 0.27, 0.18]],
      },
    },
    // a critical strike: he folds over it, and is thrown back when it comes out (boss-view.js adds the pull of each weapon)
    struck: {
      total: 1.5,
      from: KNELT,
      tracks: {
        both: [
          [0.12, 8, -34, 0.44, 20, 0.4, 20, 0.3],
          [0.34, 4, -28, 0.42, 24, 0.4, 20, 0.3],
          [0.46, 40, 0, 0.54, 0, 0.5, 40, 0],
          [0.6, 70, 40, 0.6, 0, 0.5, 40, 0],
          [0.78, 78, 24, 0.58, 0, 0.5, 40, 0],
          [1.05, 46, -28, 0.46, 0, 0.4, 50, 0],
        ],
        body: [
          [0.12, 40, -2, 1],
          [0.34, 46, -5, 2],
          [0.48, 6, -12, 5],
          [0.62, -22, -14, 6],
          [0.8, -16, -6, 0],
          [1.05, 8, 4, -3],
        ],
        hips: [
          [0.14, 0, -0.32, 0.0],
          [0.36, 0, -0.32, 0.02],
          [0.58, 0, -0.19, -0.1],
          [0.8, 0, -0.15, -0.12],
          [1.1, 0, -0.1, -0.04],
        ],
        head: [
          [0.12, 20, 0, 0.6],
          [0.36, 22, 0, 0.4],
          [0.5, 0, 0, 1],
          [0.66, -22, 0, 0.9],
          [0.95, -6, 8, 0.3],
        ],
        left: [
          [0.4, 0.6, -0.25, -0.32],
          [1.1, 1.32, -0.29, -0.03],
        ],
        right: [
          [0.6, 0.84, 0.25, -0.12],
          [1.3, 1.44, 0.29, 0.05],
        ],
      },
    },
    seized: {
      total: 0.85,
      stays: true,
      tracks: Object.fromEntries(
        Object.entries(CAUGHT).map(([name, value]) => [
          name,
          [
            [0.1, ...value],
            [0.85, ...value],
          ],
        ]),
      ),
    },
    // struck from behind: when the weapon comes out he stumbles forwards, his arms going round, and just keeps his feet
    pierced: {
      total: 1.5,
      from: CAUGHT,
      go: [
        [0.36, 0],
        [0.86, 0.95],
      ],
      tracks: ONTO(PIERCED, {
        r: [
          [0.5, 60, 40, 0.6, 0, 0.5, 30, 0],
          [0.68, 84, -20, 0.58, 0, 0.4, 30, 0],
          [0.88, 30, -46, 0.52, 0, 0.3, 50, 0],
          [1.16, 28, -40, 0.44, 0, 0.4, 55, 0],
        ],
        l: [
          [0.5, 80, 0, 0.58, 0, 0.5, 30, 0],
          [0.68, 70, 46, 0.6, 0, 0.5, 30, 0],
          [0.88, 34, -44, 0.52, 0, 0.3, 50, 0],
          [1.16, 30, -38, 0.44, 0, 0.4, 55, 0],
        ],
        body: [
          [0.46, 6, -6, 2],
          [0.62, 36, 4, 4],
          [0.8, 46, -4, -4],
          [0.98, 38, 2, 2],
          [1.2, 18, 0, 0],
        ],
        hips: [
          [0.5, 0, -0.1, 0.08],
          [0.66, 0, -0.18, 0.08],
          [0.86, 0, -0.24, 0.02],
          [1.04, 0, -0.2, -0.02],
          [1.24, 0, -0.1, 0],
        ],
        head: [
          [0.48, -24, 4, 1],
          [0.66, -24, 0, 0.8],
          [0.86, -16, 0, 0.4],
          [1.04, -20, 10, 0.6],
          [1.24, -8, 0, 0.2],
        ],
        left: [
          [0.38, 0.6, -0.24, 0.22, 0.1],
          [1.24, 1.44, -0.29, -0.03],
        ],
        right: [[0.58, 0.82, 0.25, 0.16, 0.1]],
      }),
    },
    // struck dead from behind: down on both knees, and flat on his great belly, which rocks him once more
    felled: {
      total: 2.2,
      stays: true,
      from: CAUGHT,
      tracks: ONTO(PIERCED, {
        r: [
          [0.52, 60, -10, 0.56, 0, 0.2, 30, 0],
          [0.78, 26, -60, 0.58, 0, 0, 10, 0.3],
          [1.14, 20, -50, 0.56, 0, 0.1, 10, 0.3],
          [1.46, 40, 60, 0.58, 0, 0.4, 10, 0],
          [1.6, 44, 78, 0.6, 0, 0.5, 0, 0],
          [2.2, 44, 78, 0.6, 0, 0.5, 0, 0],
        ],
        l: [
          [0.52, 86, -20, 0.54, 0, 0.3, 30, 0],
          [0.78, 30, -62, 0.58, 0, 0, 10, 0.3],
          [1.14, 34, -60, 0.56, 0, 0, 10, 0.3],
          [1.46, 70, -30, 0.58, 0, 0.4, 10, 0],
          [1.6, 74, -30, 0.6, 0, 0.5, 0, 0],
          [2.2, 74, -30, 0.6, 0, 0.5, 0, 0],
        ],
        body: [
          [0.48, 2, -8, 4],
          [0.78, 10, -2, 0],
          [1.0, 16, 2, -4],
          [1.2, 26, 4, -5],
          [1.56, 84, 0, 0],
          [1.7, 79, 0, 2],
          [1.86, 84, 0, 0],
          [2.2, 83, 0, 0],
        ],
        hips: [
          [0.48, 0, -0.12, 0.08],
          [0.8, 0, -0.34, 0.0],
          [1.2, 0, -0.33, 0.02],
          [1.56, 0, -0.36, 0.12],
          [1.7, 0, -0.33, 0.12],
          [1.86, 0, -0.36, 0.12],
          [2.2, 0, -0.355, 0.12],
        ],
        head: [
          [0.5, -20, 8, 1],
          [0.8, 4, 0, 0.6],
          [1.02, 18, -12, 0.3],
          [1.24, 20, -14, 0.3],
          [1.6, -20, -18, 0.2],
          [2.2, -20, -20, 0.2],
        ],
        right: [
          [0.42, 0.74, 0.25, -0.24, 0.05, 0.02],
          [1.24, 1.56, 0.25, -0.36, 0.02, 0.03],
        ],
        left: [
          [0.46, 0.78, -0.25, -0.2, 0.05, 0.02],
          [1.28, 1.6, -0.25, -0.36, 0.02, 0.03],
        ],
      }),
    },
    // struck dead on his knee: he holds his belly, looks up once more, and goes over backwards like a tree
    slain: {
      total: 2.2,
      stays: true,
      from: KNELT,
      tracks: {
        r: [
          [0.12, 8, -34, 0.44, 20, 0.4, 20, 0.3],
          [0.34, 4, -28, 0.42, 24, 0.4, 20, 0.3],
          [0.48, 36, -10, 0.52, 0, 0.5, 40, 0],
          [0.7, -8, -36, 0.38, 50, 0.4, 0, 0.2],
          [0.96, -10, -38, 0.38, 50, 0.4, 0, 0.2],
          [1.16, 44, 20, 0.54, 0, 0.5, 30, 0],
          [1.42, 82, 28, 0.6, 0, 0.5, 10, 0],
          [2.2, 82, 28, 0.6, 0, 0.5, 10, 0],
        ],
        l: [
          [0.12, 8, -34, 0.44, 20, 0.4, 20, 0.3],
          [0.34, 4, -28, 0.42, 24, 0.4, 20, 0.3],
          [0.48, 40, -6, 0.52, 0, 0.5, 40, 0],
          [0.7, -4, -40, 0.38, 48, 0.4, 0, 0.2],
          [0.96, -6, -42, 0.38, 48, 0.4, 0, 0.2],
          [1.16, 50, 10, 0.54, 0, 0.5, 30, 0],
          [1.42, 80, 6, 0.6, 0, 0.5, 10, 0],
          [2.2, 80, 6, 0.6, 0, 0.5, 10, 0],
        ],
        body: [
          [0.12, 40, -2, 1],
          [0.34, 46, -5, 2],
          [0.48, 8, -8, 4],
          [0.72, 14, -2, -2],
          [0.92, 4, 0, 2],
          [1.12, -20, 0, 0],
          [1.42, -84, 0, 0],
          [1.54, -77, 0, 3],
          [1.68, -84, 0, 0],
          [2.2, -84, 0, 0],
        ],
        hips: [
          [0.14, 0, -0.32, 0.0],
          [0.36, 0, -0.32, 0.02],
          [0.6, 0, -0.32, -0.08],
          [0.96, 0, -0.34, -0.12],
          [1.16, 0, -0.36, -0.2],
          [1.42, 0, -0.38, -0.28],
          [1.54, 0, -0.35, -0.28],
          [1.68, 0, -0.38, -0.28],
          [2.2, 0, -0.38, -0.28],
        ],
        head: [
          [0.12, 20, 0, 0.6],
          [0.36, 22, 0, 0.4],
          [0.5, -10, 0, 1],
          [0.72, 18, 0, 0.4],
          [0.94, -18, 8, 0.8],
          [1.16, -10, 10, 0.5],
          [1.42, 16, 8, 0.3],
          [1.6, 4, 10, 0.3],
          [2.2, 4, 10, 0.3],
        ],
        right: [[1.06, 1.4, 0.3, 0.16, 0.1, 0.02]],
        left: [[1.1, 1.46, -0.3, 0.22, 0.12, 0.02]],
      },
    },
    ignite: { total: 0.2, burst: 0.1 }, // he has no second phase
    defeat: {
      total: 2.4,
      stays: true,
      tracks: {
        both: [
          [0.25, 80, 30, 0.58, 0, 0.5, 40, 0],
          [0.8, 40, -40, 0.54, 0, 0.2, 30, 0],
          [1.25, 34, -52, 0.54, 0, 0.2, 20, 0.2],
          [1.75, 46, 66, 0.6, 0, 0.5, 0, 0],
          [2.4, 46, 66, 0.6, 0, 0.5, 0, 0],
        ],
        body: [
          [0.25, -16, 8, 4],
          [0.85, 16, 4, 2],
          [1.3, 24, 0, -2],
          [1.72, 84, 0, 0],
          [1.86, 79, 0, 2],
          [2.02, 84, 0, 0],
          [2.4, 83, 0, 0],
        ],
        hips: [
          [0.25, 0, -0.06, -0.06],
          [0.85, 0, -0.34, 0.0],
          [1.3, 0, -0.33, 0.02],
          [1.72, 0, -0.36, 0.12],
          [1.86, 0, -0.33, 0.12],
          [2.02, 0, -0.36, 0.12],
          [2.4, 0, -0.355, 0.12],
        ],
        head: [
          [0.25, -20, 0, 1],
          [0.85, 10, 0, 0.5],
          [1.35, 18, 10, 0.3],
          [1.8, -20, 16, 0.2],
          [2.4, -20, 18, 0.2],
        ],
        right: [
          [0.3, 0.7, 0.25, -0.22, 0.05, 0.02],
          [1.4, 1.72, 0.25, -0.36, 0.02, 0.03],
        ],
        left: [
          [0.45, 0.85, -0.25, -0.24, 0.05, 0.02],
          [1.45, 1.76, -0.25, -0.36, 0.02, 0.03],
        ],
      },
    },
    // he has won: one leg high out to the side, a stamp that shakes the ground, and down into his low stand with his hands on his knees
    victory: {
      total: 2.4,
      stays: true,
      tracks: {
        r: [
          [0.35, 20, -54, 0.42, 0, 0.6, 30, 0],
          [0.8, 44, -46, 0.52, 0, 0.6, 30, 0],
          [1.16, 34, -56, 0.4, 0, 0.7, 30, 0],
          [1.6, 30, -58, 0.36, 0, 0.8, 30, 0],
          [2.4, 30, -58, 0.36, 0, 0.8, 30, 0],
        ],
        l: [
          [0.35, 20, -54, 0.42, 0, 0.6, 30, 0],
          [0.8, 30, -58, 0.4, 0, 0.7, 30, 0],
          [1.16, 34, -56, 0.4, 0, 0.7, 30, 0],
          [1.6, 30, -58, 0.36, 0, 0.8, 30, 0],
          [2.4, 30, -58, 0.36, 0, 0.8, 30, 0],
        ],
        body: [
          [0.3, 24, 0, 0],
          [0.8, 12, 0, -26],
          [0.96, 14, 0, -24],
          [1.14, 26, 0, 3],
          [1.4, 20, 0, 0],
          [1.8, 6, 0, 0],
          [2.4, 6, 0, 0],
        ],
        hips: [
          [0.3, 0, -0.16, -0.02],
          [0.78, -0.14, -0.03, -0.02],
          [0.94, -0.13, -0.04, -0.02],
          [1.14, 0, -0.24, -0.02],
          [1.45, 0, -0.2, -0.03],
          [2.4, 0, -0.2, -0.03],
        ],
        head: [
          [0.3, -10, 0, 0],
          [0.8, -6, 12, 0.1],
          [1.14, -16, 0, 0.9],
          [1.6, -10, 0, 0],
          [2.4, -8, 0, 0],
        ],
        right: [
          [0.34, 0.8, 0.52, 0, 0.02, 0.36],
          [0.94, 1.1, 0.32, 0.02, 0.0],
        ],
        left: [
          [0.14, 0.3, -0.24, 0, 0.04],
          [1.18, 1.34, -0.32, 0.02, 0.05],
        ],
      },
    },
  }).map(([name, move]) => [name, drawn(move)]),
);

// A heavy waddle, his weight going from one foot to the other. phase 0..1 is one step with each foot; f and s are -1..1, how much of it
// goes forwards and to the right; k how fast.
// calm 1: he stands upright with his hands on his belt. stoop 1: he bends down to look at something on the ground.
export const STRIDE_LENGTH = { cycle: 0.78, speed: 2.9 };
export function bossWalk(phase, ahead, aside, strength, calm = 1, stoop = 0) {
  calm = Math.max(0, Math.min(1, calm)) * (1 - stoop);
  const pose = bossPose(SUMO_CLIPS.guard, 0),
    foot = phaseNow => {
      phaseNow = ((phaseNow % 1) + 1) % 1;
      return phaseNow < 0.5 ? [0.5 - phaseNow * 2, 0] : [-0.5 + (phaseNow - 0.5) * 2, Math.sin((phaseNow - 0.5) * 2 * Math.PI)];
    },
    stride = 0.72 * strength,
    right = foot(phase),
    left = foot(phase + 0.5),
    sway = Math.sin((phase + 0.25) * 2 * Math.PI),
    beat = Math.sin(phase * 2 * Math.PI);
  pose.fr = [
    0.29 - 0.09 * calm * (1 - strength) + right[0] * stride * aside,
    right[1] * 0.13 * strength,
    0.05 * (1 - strength) + right[0] * stride * ahead,
  ];
  pose.fl = [
    -0.29 + 0.09 * calm * (1 - strength) + left[0] * stride * aside,
    left[1] * 0.13 * strength,
    -0.03 * (1 - strength) + left[0] * stride * ahead,
  ];
  pose.p = [0.055 * beat * strength, -0.115 + 0.085 * calm - 0.01 * strength + 0.025 * strength * Math.cos(phase * 4 * Math.PI), 0];
  pose.c = [8 - 6 * calm + 6 * strength * Math.max(0, ahead) + 24 * stoop, -9 * sway * strength * ahead, -6 * beat * strength];
  pose.turn = 8 * sway * strength * ahead;
  pose.tilt = 4 * beat * strength;
  pose.look = -5 + 4 * calm - 4 * strength * Math.max(0, ahead) + 10 * stoop;
  pose.bob = -0.022 * strength * Math.cos(phase * 4 * Math.PI - 1.1);
  pose.sway = 10 * strength * ahead + 8 * strength * Math.sin(phase * 4 * Math.PI);
  const chest = trunk(pose).chest;
  for (const [side, sign] of [
    ['r', 1],
    ['l', -1],
  ]) {
    const grip = -sign * sway * strength * ahead,
      mix = (x, y) => x + (y - x) * calm,
      value = directionTo(mix(26 - 4 * grip, 54) * sign, mix(-30 + 12 * grip, -58 + 8 * grip)),
      far = mix(0.42, 0.4);
    pose[side] = addVectors(
      pointOnBone(chest, [BODY_SIZES.shoulder[0] * sign, BODY_SIZES.shoulder[1] - BODY_SIZES.spine, 0]),
      chest.x.map((unused, index) => chest.x[index] * value[0] + chest.y[index] * value[1] + chest.z[index] * value[2]),
      far,
    );
    pose[side + 'c'] = mix(0, 30);
    pose[side + 'e'] = mix(0.42, 0.6);
    pose[side + 'k'] = mix(55, 0);
    pose[side + 'f'] = mix(0, 0.5);
  }
  return pose;
}
