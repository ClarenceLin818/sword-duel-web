// The Scoutmaster: a tall, thin opponent who fights with nothing but his very long arms. His size, moves and skeleton.
// No drawing and no rules here, only numbers, so that both games can use it. Same layout as big-toast-moves.js.
// Poses are drawn at a fighter's size and grown by BODY_SCALE. Metres, seconds, degrees; [right, up, forward].
import {
  RADIANS_PER_DEGREE,
  addVectors,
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
  retimeMove,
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
const HURT = attackNumbersOf('scoutmaster'); // damage and posture of every attack
export const BODY_SCALE = 1.5;
export const BODY_SIZES = {
  hip: 0.64,
  spine: 0.74,
  shoulder: [0.2, 1.13, 0],
  neck: 1.2,
  head: 1.46,
  upper: 0.46,
  fore: 0.5,
  thigh: 0.32,
  shin: 0.29,
  hipX: 0.1,
  ankle: 0.06,
  hand: 0.18,
  mallow: 0.1,
  thick: 0.08,
};
// upper, fore: arm lengths, the second up to the palm. hand: from there to the fingertips. thick: how fat the hand is when it hits.

// ---------- skeleton ----------
// Bones as [right, up, forward] columns: { at, x, y, z }, at a fighter's size and from his own middle on the floor.
// x points right, y up along the part (for arms and legs: from the joint outwards), z forwards.
const trunk = pose => trunkBones(BODY_SIZES, pose, 0.35);
// r, l: the palms. rc, lc: how far the fingers bend towards his middle, degrees. re, le: how high the elbows are held, 0 to 1.
export function bossBones(pose) {
  const body = BODY_SIZES,
    [pitch, yaw, roll] = pose.c,
    frames = trunk(pose);
  frames.head = boneFrame(
    pointOnBone(frames.chest, [0, body.neck - body.spine, 0]),
    pitch * 0.3 + pose.look,
    yaw * 0.25,
    roll * 0.5 + pose.tilt,
  );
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
        body.upper,
        body.fore,
        elbowPole(frames.chest, sign, 85 * edge),
        false,
        pose.led,
      ),
      angle = pose[side + 'c'] * RADIANS_PER_DEGREE;
    const inner = unit(
        sub(
          addVectors(
            frames.chest.x.map(value => -value * sign),
            frames.chest.z,
            0.35,
          ),
          y.map(
            value =>
              value *
              dot(
                addVectors(
                  frames.chest.x.map(value => -value * sign),
                  frames.chest.z,
                  0.35,
                ),
                y,
              ),
          ),
        ),
      ),
      palm = addVectors(
        inner.map(value => value * Math.cos(angle)),
        y,
        -Math.sin(angle),
      ); // the palms face each other
    frames['hand_' + side] = frameAlong(
      hand,
      addVectors(
        y.map(value => value * Math.cos(angle)),
        inner,
        Math.sin(angle),
      ),
      palm,
    );
  }
  placeLegs(frames, body, pose, 0.35, -10);
  frames.scarf = boneFrame(
    pointOnBone(frames.chest, [0, 0.4, 0.14]),
    pitch * 0.3 + pose.c[0] * 0.1 + Math.max(-12, -pose.look * 0.2),
    yaw + (pose.turn - yaw) * 0.4,
    roll * 0.2,
  );
  return frames;
}
// Where his arms are, in real metres: [elbow, fingertips] for each. This is what hits.
export function weaponLines(pose) {
  const bones = bossBones(pose),
    result = {};
  for (const side of ['r', 'l']) {
    const hand = bones['hand_' + side];
    result[side] = [bones['fore_' + side].at, addVectors(hand.at, hand.y, BODY_SIZES.hand)].map(list => list.map(x => x * BODY_SCALE));
  }
  return result;
}
// How far a pose asks a hand to be beyond the end of its arm. Zero for every move.
export const attackStretch = pose => {
  const bones = bossBones(pose);
  return Math.max(...['r', 'l'].map(side => len(sub(bones['hand_' + side].at, pose[side]))));
};

// ---------- poses out of tracks ----------
// How he stands: stooped, his hands hanging in front of his knees.
// Every part of him has a track of its own, a list of [time, values...]:
// r, l, or both: an arm: where the palm is from the shoulder, as the chest is turned: [degrees outwards from straight ahead, degrees up
// (more than 90 is behind his head), how far, bend of the fingers inwards, how high the elbow is].
// body: chest [bend, turn, lean]; the hips follow its turn, a little earlier. hips: [right, up, forward]. head: [nod, tilt, how far the
// mouth is open].
// right, left: steps as [foot leaves, foot lands, x, z, height], seen from his middle when it lands; in between it stays where it is on the
// floor.
const REST = {
    arm: [24, -66, 0.86, 14, 0.1],
    body: [15, 0, 0],
    hips: [0, -0.045, 0],
    head: [-9, 0, 0],
    fr: [0.13, 0, 0.05],
    fl: [-0.13, 0, -0.05],
  },
  LEAD = 0.08;
// hold: he has someone in his hands: [from, to] in between his palms follow them, see SCREAM_GRAB_TIMES.
function drawn(move) {
  const tracks = move.tracks || {},
    end = move.stays ? null : move.total,
    start = move.after && (name => trackAt(move.after.lines[name], move.after.chain)),
    line = (name, rest, keys = tracks[name] || []) => [
      [0, ...(move.from?.[name] || start?.(name) || rest)],
      ...keys,
      ...(end ? [[end, ...rest]] : []),
    ];
  const lines = {
    r: line('r', REST.arm, tracks.r || tracks.both),
    l: line('l', REST.arm, tracks.l || tracks.both),
    body: line('body', REST.body),
    hips: line('hips', REST.hips),
    head: line('head', REST.head),
  };
  const go = time => (move.go ? valueAlong(move.go, time) / BODY_SCALE : 0),
    feet = ['right', 'left'].map((name, i) => {
      const rest = (move.after ? move.after.feet[i] : move.from?.[name]) || (i ? REST.fl : REST.fr),
        steps = (tracks[name] || []).map(([start, end, x, z, hit = 0.07, y = 0]) => ({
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
export function bossPose(clip, time, far = 1) {
  time = Math.max(0, Math.min(clip.total, time));
  const lines = clip.lines,
    hands = trackAt(lines.head, time),
    pose = {
      led: ruleShareAt(clip, time),
      low: levelRuleCounts(clip),
      p: trackAt(lines.hips, time),
      c: trackAt(lines.body, time),
      turn: trackAt(lines.body, time + LEAD)[1] * 0.55,
      look: hands[0],
      tilt: hands[1],
      jaw: hands[2],
      spin: 0,
      up: 0,
      fr: clip.footing[0](time),
      fl: clip.footing[1](time),
    },
    chest = trunk(pose).chest;
  if (clip.shakes) {
    const [from, to, much] = clip.shakes,
      scale = easeInOut((time - from) / 0.08) * (1 - easeInOut((time - to + 0.12) / 0.12));
    pose.look += much * scale * Math.sin(time * 61);
    pose.tilt += much * 1.3 * scale * Math.sin(time * 47);
    pose.c[2] += much * 0.35 * scale * Math.sin(time * 53);
  }
  for (const [side, sign] of [
    ['r', 1],
    ['l', -1],
  ]) {
    const [out, up, far, curl, edge] = trackAt(lines[side], time);
    pose[side] = addVectors(
      pointOnBone(chest, [BODY_SIZES.shoulder[0] * sign, BODY_SIZES.shoulder[1] - BODY_SIZES.spine, 0]),
      (value => chest.x.map((unused, index) => chest.x[index] * value[0] + chest.y[index] * value[1] + chest.z[index] * value[2]))(
        directionTo(out * sign, up),
      ),
      far,
    );
    pose[side + 'c'] = curl;
    pose[side + 'e'] = edge;
  }
  if (clip.holds) {
    const scale = easeInOut(time / 0.16) * (1 - easeInOut((time - SCREAM_GRAB_TIMES.release) / 0.1)),
      [ahead, lift] = carriedAt(time);
    if (scale > 0)
      for (const [side, sign] of [
        ['r', 1],
        ['l', -1],
      ]) {
        const to = [sign * 0.175, (lift + 1.02) / BODY_SCALE, ahead / BODY_SCALE - 0.01];
        pose[side] = pose[side].map((value, axis) => value + (to[axis] - value) * scale);
        pose[side + 'c'] += (38 - pose[side + 'c']) * scale;
        pose[side + 'e'] += (0.12 - pose[side + 'e']) * scale;
      }
  }
  return pose;
}
export const mixBossPoses = mixBodyPoses;

// ---------- the hug ----------
// Seconds into `hold`: in his arms by near, lifted from up[0] to up[1], he screams from scream[0] to scream[1], and it hurts at hurts. At
// release he throws them down.
// ahead, lift: where the feet of whoever he holds are then, in real metres: their face is just in front of his eyes.
export const SCREAM_GRAB_TIMES = { near: 0.2, up: [0.26, 0.72], scream: [1.0, 2.1], hurts: 1.1, release: 2.28, ahead: 0.88, lift: 0.68 };
export function carriedAt(time, from = SCREAM_GRAB_TIMES.ahead) {
  const scale = easeInOut((time - SCREAM_GRAB_TIMES.up[0]) / (SCREAM_GRAB_TIMES.up[1] - SCREAM_GRAB_TIMES.up[0])),
    down = easeInOut((time - SCREAM_GRAB_TIMES.scream[1]) / (SCREAM_GRAB_TIMES.release - SCREAM_GRAB_TIMES.scream[1]));
  return [
    from + (SCREAM_GRAB_TIMES.ahead - from) * easeInOut(time / SCREAM_GRAB_TIMES.near) + 0.1 * down,
    SCREAM_GRAB_TIMES.lift * scale - 0.16 * down,
  ];
}

// ---------- attacks ----------
// hits, go, aim, chain, front, tall: as in big-toast-moves.js.
const swipe = {
  name: 'Long swipe',
  side: 'parryL',
  total: 1.45,
  aim: 0.46,
  chain: 0.86,
  ...HURT.swipe,
  hits: [{ at: 0.6, end: 0.78, by: 'r' }],
  go: [
    [0.34, 0],
    [0.68, 0.95],
  ],
  tracks: {
    r: [
      [0.18, 78, -22, 0.8, 0, 0.3],
      [0.34, 122, 8, 0.88, -14, 0.5],
      [0.44, 132, 14, 0.92, -24, 0.5],
      [0.52, 116, 4, 0.945, -28, 0.4],
      [0.6, 76, -3, 0.95, -20, 0.3],
      [0.68, 20, -3, 0.95, 0, 0.3],
      [0.77, -34, -4, 0.9, 22, 0.4],
      [0.88, -62, -14, 0.76, 30, 0.4],
      [1.04, -54, -34, 0.72, 26, 0.3],
      [1.24, -4, -58, 0.8, 18, 0.2],
    ],
    l: [
      [0.3, 40, -44, 0.7, 10, 0.3],
      [0.56, 70, -34, 0.8, -4, 0.4],
      [0.76, 100, -28, 0.86, -10, 0.4],
      [1.0, 84, -40, 0.86, 0, 0.3],
    ],
    body: [
      [0.2, 8, -24, 4],
      [0.4, 3, -46, 7],
      [0.5, 6, -40, 5],
      [0.6, 13, -14, 1],
      [0.7, 18, 16, -3],
      [0.82, 19, 40, -6],
      [0.96, 18, 42, -6],
      [1.2, 16, 16, -2],
    ],
    hips: [
      [0.36, 0.04, -0.07, -0.06],
      [0.62, 0, -0.11, 0.03],
      [0.84, -0.03, -0.1, 0.05],
      [1.2, 0, -0.06, 0.01],
    ],
    head: [
      [0.4, -12, 8, 0.2],
      [0.62, -10, -4, 0.5],
      [0.9, -10, -6, 0.2],
    ],
    left: [
      [0.3, 0.6, -0.15, 0.22, 0.09],
      [1.12, 1.34, -0.13, -0.05],
    ],
    right: [[0.72, 0.98, 0.13, 0.0]],
  },
};
const swipe2 = {
  name: 'Other hand',
  side: 'parryR',
  total: 1.4,
  aim: 0.34,
  chain: 0.82,
  ...HURT.swipe2,
  hits: [{ at: 0.54, end: 0.72, by: 'l' }],
  go: [
    [0.26, 0],
    [0.62, 0.95],
  ],
  tracks: {
    l: [
      [0.14, 112, -6, 0.9, -10, 0.4],
      [0.28, 130, 12, 0.92, -22, 0.5],
      [0.38, 132, 15, 0.93, -26, 0.5],
      [0.46, 116, 4, 0.945, -28, 0.4],
      [0.54, 76, -3, 0.95, -20, 0.3],
      [0.62, 20, -3, 0.95, 0, 0.3],
      [0.71, -34, -4, 0.9, 22, 0.4],
      [0.82, -62, -14, 0.76, 30, 0.4],
      [0.98, -54, -34, 0.72, 26, 0.3],
      [1.2, -4, -58, 0.8, 18, 0.2],
    ],
    r: [
      [0.16, -30, -38, 0.7, 20, 0.3],
      [0.42, 50, -36, 0.78, 0, 0.4],
      [0.7, 100, -28, 0.86, -10, 0.4],
      [0.94, 84, -40, 0.86, 0, 0.3],
    ],
    body: [
      [0.14, 12, 50, -7],
      [0.32, 4, 50, -7],
      [0.44, 6, 40, -5],
      [0.54, 13, 14, -1],
      [0.64, 18, -16, 3],
      [0.76, 19, -40, 6],
      [0.9, 18, -42, 6],
      [1.16, 16, -16, 2],
    ],
    hips: [
      [0.28, -0.04, -0.07, -0.05],
      [0.56, 0, -0.11, 0.03],
      [0.78, 0.03, -0.1, 0.05],
      [1.14, 0, -0.06, 0.01],
    ],
    head: [
      [0.32, -12, -8, 0.2],
      [0.56, -10, 4, 0.5],
      [0.86, -10, 6, 0.2],
    ],
    right: [
      [0.24, 0.54, 0.15, 0.22, 0.09],
      [1.12, 1.32, 0.13, 0.05],
    ],
    left: [[0.66, 0.92, -0.13, -0.05]],
  },
};
const slam = {
  name: 'Both arms down',
  side: 'parryL',
  heavy: true,
  slam: true,
  total: 2.0,
  aim: 0.6,
  ...HURT.slam,
  hits: [{ at: 0.84, end: 0.93, by: 'both', tall: 1.5, front: 2.45 }],
  go: [
    [0.52, 0],
    [0.84, 1.0],
  ],
  tracks: {
    both: [
      [0.18, 34, -30, 0.7, 0, 0.4],
      [0.34, 30, 40, 0.8, -6, 0.7],
      [0.44, 20, 92, 0.87, -14, 0.8],
      [0.5, 15, 122, 0.9, -24, 0.9],
      [0.6, 11, 140, 0.93, -30, 0.9],
      [0.68, 11, 112, 0.95, -26, 0.7],
      [0.74, 9, 76, 0.95, -16, 0.5],
      [0.81, 8, 34, 0.95, -6, 0.4],
      [0.88, 7, 2, 0.95, -14, 0.3],
      [0.94, 7, -7, 0.93, -22, 0.3],
      [1.08, 8, -4, 0.91, -20, 0.3],
      [1.4, 9, -7, 0.92, -20, 0.2],
      [1.66, 18, -44, 0.84, 0, 0.1],
    ],
    body: [
      [0.2, 18, 0, 0],
      [0.44, -9, 0, 0],
      [0.6, -19, 0, 0],
      [0.71, -6, 0, 0],
      [0.8, 18, 0, 0],
      [0.89, 46, 0, 0],
      [1.02, 42, 0, 0],
      [1.38, 45, 0, 0],
      [1.66, 26, 0, 0],
    ],
    hips: [
      [0.2, 0, -0.1, -0.02],
      [0.44, 0, -0.06, -0.04],
      [0.6, 0, -0.08, -0.07],
      [0.7, 0, -0.03, 0.0],
      [0.82, 0, -0.09, 0.05],
      [0.91, 0, -0.19, 0.03],
      [1.04, 0, -0.16, 0.02],
      [1.38, 0, -0.18, 0.02],
      [1.7, 0, -0.08, 0],
    ],
    head: [
      [0.5, -16, 0, 0.5],
      [0.82, -14, 0, 0.8],
      [1.1, -26, 0, 0.2],
      [1.4, -22, 6, 0],
    ],
    right: [
      [0.6, 0.75, 0.15, 0.2, 0.1],
      [1.44, 1.7, 0.13, 0.05],
    ],
    left: [[0.8, 1.02, -0.15, -0.1]],
  },
};
// Can't be blocked or parried. Both arms spread as wide as they go and turn red, then they close.
const grab = {
  name: 'Scoutmaster’s hug',
  side: 'parryL',
  heavy: true,
  total: 2.65,
  aim: 1.02,
  ...HURT.grab,
  hits: [{ at: 1.2, end: 1.34, by: 'both', front: 2.05 }],
  go: [
    [0.92, 0],
    [1.24, 1.35],
  ],
  tracks: {
    both: [
      [0.2, 46, -44, 0.8, 6, 0.2],
      [0.44, 80, -4, 0.92, -8, 0.4],
      [0.62, 94, 14, 0.95, -16, 0.5],
      [0.84, 100, 20, 0.95, -22, 0.5],
      [1.0, 106, 22, 0.95, -26, 0.5],
      [1.1, 96, 14, 0.95, -24, 0.5],
      [1.18, 62, 0, 0.93, -6, 0.5],
      [1.26, 18, -10, 0.82, 24, 0.5],
      [1.34, -14, -13, 0.66, 48, 0.5],
      [1.46, -26, -14, 0.58, 56, 0.4],
      [1.7, -24, -17, 0.58, 54, 0.4],
      [1.94, -20, -20, 0.6, 48, 0.3],
      [2.24, 14, -48, 0.74, 24, 0.2],
    ],
    body: [
      [0.24, 20, 0, 0],
      [0.6, -4, 0, 0],
      [0.86, -9, 3, 2],
      [1.02, -12, 0, 0],
      [1.14, 0, 0, 0],
      [1.26, 20, 0, 0],
      [1.4, 27, 0, 0],
      [1.7, 25, 0, 0],
      [1.94, 22, 6, 3],
      [2.24, 18, 0, 0],
    ],
    hips: [
      [0.24, 0, -0.1, 0],
      [0.64, 0, 0.02, -0.02],
      [1.0, 0, 0.03, -0.05],
      [1.26, 0, -0.09, 0.05],
      [1.44, 0, -0.12, 0.04],
      [1.9, 0, -0.1, 0.03],
      [2.24, 0, -0.06, 0],
    ],
    head: [
      [0.4, -4, 10, 0.1],
      [0.7, 6, -12, 0.3],
      [1.0, 8, 8, 0.5],
      [1.24, -12, 0, 0.7],
      [1.46, 4, 0, 0.1],
      [1.74, 18, 0, 0],
      [1.9, 12, 14, 0],
      [2.1, -4, -10, 0],
    ],
    right: [
      [0.3, 0.54, 0.2, -0.04],
      [0.94, 1.22, 0.17, 0.24, 0.1],
      [2.1, 2.32, 0.13, 0.05],
    ],
    left: [
      [0.52, 0.74, -0.2, 0.02],
      [1.24, 1.46, -0.16, -0.06],
      [2.34, 2.54, -0.13, -0.05],
    ],
  },
};
// He has caught someone: he lifts them to his eyes, tilts his head, draws breath and screams.
const hold = {
  name: 'scream',
  side: 'parryL',
  heavy: true,
  holds: true,
  calls: true,
  total: 3.1,
  aim: 0,
  ...HURT.hold,
  hits: [{ at: SCREAM_GRAB_TIMES.hurts, end: SCREAM_GRAB_TIMES.hurts + 0.05, by: 'both' }],
  go: [
    [0, 0],
    [1, 0],
  ],
  shakes: [SCREAM_GRAB_TIMES.scream[0], SCREAM_GRAB_TIMES.scream[1], 3.4],
  from: {
    r: [-6, -12, 0.66, 40, 0.4],
    l: [-6, -12, 0.66, 40, 0.4],
    body: [20, 0, 0],
    hips: [0, -0.1, 0.04],
    head: [-12, 0, 0.5],
    right: [0.17, 0, 0.05],
    left: [-0.16, 0, -0.1],
  },
  tracks: {
    both: [
      [2.1, 10, 2, 0.62, 30, 0.2],
      [SCREAM_GRAB_TIMES.release, 14, -6, 0.9, -6, 0.3],
      [2.44, 22, -22, 0.93, -14, 0.2],
      [2.7, 26, -48, 0.88, 4, 0.1],
    ],
    body: [
      [0.24, 16, 0, 0],
      [0.7, -2, 0, 0],
      [0.9, -9, 0, 0],
      [1.06, 7, 0, 0],
      [1.4, 8, 0, 0],
      [1.8, 7, 0, 0],
      [2.08, 4, 0, 0],
      [2.16, -3, 0, 0],
      [2.32, 24, 0, 0],
      [2.5, 26, 0, 0],
      [2.8, 18, 0, 0],
    ],
    hips: [
      [0.26, 0, -0.12, 0.03],
      [0.72, 0, 0.01, -0.02],
      [0.92, 0, 0.02, -0.05],
      [1.06, 0, -0.02, 0.0],
      [2.1, 0, -0.01, 0],
      [2.32, 0, -0.1, 0.03],
      [2.7, 0, -0.07, 0],
    ],
    head: [
      [0.4, -8, 0, 0.1],
      [0.66, -2, 16, 0],
      [0.8, -2, 18, 0],
      [0.94, -12, 0, 0.25],
      [1.03, 5, 0, 1],
      [1.5, 6, 0, 0.92],
      [1.96, 5, 0, 1],
      [2.12, 0, 0, 0.5],
      [2.3, -14, 0, 0.1],
      [2.7, -10, 8, 0],
    ],
    left: [
      [2.12, 2.3, -0.16, 0.16],
      [2.76, 2.98, -0.13, -0.05],
    ],
    right: [[2.5, 2.72, 0.13, 0.05]],
  },
};

// Clarence, 30 Dec 2026: "Make the scoutmaster charge his yellow attack for twice the time". It lands after 1.68 s instead of .84; most of
// that he stands there with both arms behind his head.
export const SCOUTMASTER_MOVES = {};
for (const [key, move] of Object.entries({
  swipe,
  swipe2,
  slam: retimeMove(slam, [
    [0.44, 0.7],
    [0.6, 1.44],
    [0.84, 1.68],
  ]),
  grab,
  hold,
})) {
  const from = { swipe2: 'swipe', slam: 'swipe2' }[key],
    was = SCOUTMASTER_MOVES[from];
  SCOUTMASTER_MOVES[key] = drawn({
    ...move,
    id: key,
    turns: 0,
    ...(was ? { after: { lines: was.lines, chain: was.chain, feet: was.footing.map(action => action(was.chain)) } } : {}),
    hits: move.hits.map(hit => ({ damage: move.damage, posture: move.posture, heavy: !!move.heavy, side: move.side, tall: 1.9, ...hit })),
  });
}

const KNEEL = { body: [34, 0, 0], hips: [0, -0.33, 0.02] };
// How someone behind him has him, from the moment the critical strike can't be stopped until it lands: bolt upright, his long arms stiff.
// He doesn't turn round.
const CAUGHT = { r: [86, 4, 0.9, -26, 0.5], l: [74, -14, 0.9, -26, 0.5], body: [-10, -6, 2], hips: [0, -0.02, 0.05], head: [-20, 6, 1] };
const ONTO = (start, end) => ({
  ...start,
  ...Object.fromEntries(Object.entries(end).map(([name, value]) => [name, [...(start[name] || []), ...value]])),
});
// While the weapon is in his back he is bent over it, and one hand gropes behind him for it.
const PIERCED = {
  r: [
    [0.1, 96, 30, 0.94, -30, 0.5],
    [0.35, 90, 22, 0.92, -26, 0.5],
  ],
  l: [
    [0.1, 110, -24, 0.84, 10, 0.6],
    [0.22, 142, -46, 0.7, 30, 0.5],
    [0.35, 146, -44, 0.68, 34, 0.5],
  ],
  body: [
    [0.08, -24, -6, 3],
    [0.22, -28, -10, 5],
    [0.35, -20, -10, 5],
  ],
  hips: [
    [0.08, 0, -0.04, 0.12],
    [0.35, 0, -0.06, 0.13],
  ],
  head: [
    [0.08, -26, 8, 1],
    [0.35, -18, 14, 0.8],
  ],
};
export const SCOUTMASTER_CLIPS = Object.fromEntries(
  Object.entries({
    guard: { total: 1 },
    // thrown back by a parry, stretched to as long as he is locked: his arm flies up and pulls him round
    recoil: {
      total: 0.85,
      tracks: {
        r: [
          [0.08, 50, -10, 0.88, 0, 0.4],
          [0.18, 92, 44, 0.91, -20, 0.5],
          [0.28, 112, 56, 0.92, -24, 0.5],
          [0.5, 80, -6, 0.88, -6, 0.4],
        ],
        l: [
          [0.12, 70, -10, 0.86, -10, 0.4],
          [0.32, 86, 8, 0.9, -14, 0.4],
          [0.56, 56, -34, 0.86, 0, 0.2],
        ],
        body: [
          [0.12, -14, -24, 5],
          [0.28, -19, -30, 7],
          [0.54, 0, -10, 2],
        ],
        hips: [
          [0.14, 0.02, -0.05, -0.1],
          [0.34, 0.02, -0.08, -0.12],
          [0.6, 0, -0.05, -0.03],
        ],
        head: [
          [0.12, -22, 8, 0.6],
          [0.34, -16, 10, 0.4],
        ],
        right: [[0.04, 0.24, 0.17, -0.26]],
        left: [[0.46, 0.64, -0.13, -0.05]],
      },
    },
    // on one knee after a posture break, propped on his long arms
    stagger: {
      total: 3,
      tracks: {
        both: [
          [0.18, 60, 0, 0.86, -10, 0.4],
          [0.42, 26, -50, 0.84, -14, 0.3],
          [1.2, 28, -53, 0.8, -14, 0.3],
          [2.0, 25, -50, 0.83, -14, 0.3],
          [2.5, 28, -54, 0.8, -14, 0.3],
        ],
        body: [
          [0.14, -12, 10, 0],
          [0.42, ...KNEEL.body],
          [1.2, 39, -4, -3],
          [2.0, 35, 4, 3],
          [2.5, 39, 0, 0],
        ],
        hips: [
          [0.42, ...KNEEL.hips],
          [2.55, ...KNEEL.hips],
        ],
        head: [
          [0.16, -20, 0, 0.6],
          [0.46, 14, 0, 0.3],
          [1.0, 18, 16, 0.3],
          [1.6, 14, -16, 0.3],
          [2.2, 18, 14, 0.3],
          [2.6, 8, 0, 0],
        ],
        left: [
          [0.06, 0.34, -0.14, -0.34, 0.05, 0.03],
          [2.52, 2.8, -0.13, -0.05],
        ],
        right: [[0.22, 0.42, 0.15, 0.2]],
      },
    },
    // a critical strike: he folds over it, and is thrown back when it comes out (boss-view.js adds the pull of each weapon)
    struck: {
      total: 1.5,
      from: {
        body: KNEEL.body,
        hips: KNEEL.hips,
        right: [0.15, 0, 0.2],
        left: [-0.14, 0.03, -0.34],
        r: [28, -53, 0.8, -14, 0.3],
        l: [28, -53, 0.8, -14, 0.3],
        head: [14, 0, 0.3],
      },
      tracks: {
        both: [
          [0.12, 14, -40, 0.78, 10, 0.4],
          [0.34, 8, -34, 0.74, 16, 0.4],
          [0.46, 40, 0, 0.88, -10, 0.5],
          [0.6, 72, 40, 0.93, -22, 0.5],
          [0.78, 80, 24, 0.9, -18, 0.5],
          [1.05, 54, -30, 0.86, 0, 0.2],
        ],
        body: [
          [0.12, 44, -2, 1],
          [0.34, 50, -5, 2],
          [0.48, 6, -12, 5],
          [0.62, -24, -16, 6],
          [0.8, -18, -6, 0],
          [1.05, 8, 4, -3],
        ],
        hips: [
          [0.14, 0, -0.35, 0.05],
          [0.36, 0, -0.34, 0.07],
          [0.58, 0, -0.17, -0.1],
          [0.8, 0, -0.13, -0.12],
          [1.1, 0, -0.08, -0.04],
        ],
        head: [
          [0.12, 22, 0, 0.6],
          [0.36, 24, 0, 0.4],
          [0.5, 0, 0, 1],
          [0.66, -24, 0, 0.9],
          [0.95, -6, 8, 0.3],
        ],
        left: [
          [0.4, 0.6, -0.15, -0.4],
          [1.1, 1.32, -0.13, -0.05],
        ],
        right: [
          [0.6, 0.84, 0.15, -0.14],
          [1.3, 1.44, 0.13, 0.05],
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
    // struck from behind: when the weapon comes out he pitches forwards and catches himself on both hands, like something with four legs,
    // before he pushes himself up again
    pierced: {
      total: 1.5,
      from: CAUGHT,
      go: [
        [0.36, 0],
        [0.84, 0.95],
      ],
      tracks: ONTO(PIERCED, {
        r: [
          [0.5, 40, 30, 0.92, -20, 0.4],
          [0.64, 16, 8, 0.92, -40, 0.2],
          [0.76, 15, -24, 0.88, -46, 0.2],
          [0.96, 16, -26, 0.82, -46, 0.3],
          [1.16, 24, -40, 0.86, -10, 0.2],
        ],
        l: [
          [0.5, 60, 10, 0.9, -10, 0.4],
          [0.66, 16, 10, 0.92, -40, 0.2],
          [0.78, 17, -24, 0.88, -46, 0.2],
          [0.96, 18, -26, 0.82, -46, 0.3],
          [1.16, 26, -44, 0.86, -10, 0.2],
        ],
        body: [
          [0.46, 8, -6, 2],
          [0.62, 48, 2, 0],
          [0.76, 72, 4, -2],
          [0.96, 70, -2, 2],
          [1.16, 38, 0, 0],
        ],
        hips: [
          [0.5, 0, -0.08, 0.08],
          [0.66, 0, -0.13, 0.02],
          [0.8, 0, -0.17, -0.1],
          [0.98, 0, -0.15, -0.1],
          [1.2, 0, -0.07, -0.02],
        ],
        head: [
          [0.48, -26, 4, 1],
          [0.66, -28, 0, 0.8],
          [0.8, -20, 0, 0.3],
          [1.0, -34, 10, 0.7],
          [1.2, -24, 0, 0.4],
        ],
        left: [
          [0.38, 0.6, -0.14, 0.26, 0.12],
          [1.24, 1.44, -0.13, -0.05],
        ],
        right: [[0.58, 0.82, 0.14, 0.12, 0.12]],
      }),
    },
    // struck dead from behind: down on both knees with his arms hanging, then flat on his face with one hand stretched out
    felled: {
      total: 2.2,
      stays: true,
      from: CAUGHT,
      tracks: ONTO(PIERCED, {
        r: [
          [0.52, 60, -10, 0.92, 0, 0.2],
          [0.78, 24, -62, 0.92, 0, 0],
          [1.14, 18, -50, 0.92, 0, 0.1],
          [1.46, 10, 60, 0.95, -6, 0.4],
          [1.6, 8, 84, 0.95, -4, 0.5],
          [2.2, 8, 84, 0.95, 10, 0.5],
        ],
        l: [
          [0.52, 90, -20, 0.88, 0, 0.3],
          [0.78, 30, -66, 0.92, 0, 0],
          [1.14, 34, -64, 0.9, 0, 0],
          [1.46, 60, -50, 0.9, 0, 0.2],
          [1.6, 64, -52, 0.9, 0, 0.3],
          [2.2, 64, -52, 0.9, 0, 0.3],
        ],
        body: [
          [0.48, 2, -8, 4],
          [0.78, 12, -2, 0],
          [1.0, 18, 2, -4],
          [1.2, 26, 4, -5],
          [1.58, 87, 0, 0],
          [2.2, 87, 0, 0],
        ],
        hips: [
          [0.48, 0, -0.1, 0.08],
          [0.8, 0, -0.4, 0.04],
          [1.2, 0, -0.39, 0.05],
          [1.58, 0, -0.5, 0.14],
          [2.2, 0, -0.5, 0.14],
        ],
        head: [
          [0.5, -20, 8, 1],
          [0.8, 4, 0, 0.6],
          [1.02, 20, -12, 0.3],
          [1.24, 22, -14, 0.3],
          [1.6, -14, -20, 0.2],
          [2.2, -14, -22, 0.2],
        ],
        right: [
          [0.42, 0.74, 0.14, -0.28, 0.05, 0.02],
          [1.24, 1.56, 0.14, -0.42, 0.02, 0.03],
        ],
        left: [
          [0.46, 0.78, -0.14, -0.24, 0.05, 0.02],
          [1.28, 1.6, -0.14, -0.42, 0.02, 0.03],
        ],
      }),
    },
    // struck dead on his knee: he paws at the hole, looks up once more and tips over on to his back, his arms wide
    slain: {
      total: 2.2,
      stays: true,
      from: {
        body: KNEEL.body,
        hips: KNEEL.hips,
        right: [0.15, 0, 0.2],
        left: [-0.14, 0.03, -0.34],
        r: [28, -53, 0.8, -14, 0.3],
        l: [28, -53, 0.8, -14, 0.3],
        head: [14, 0, 0.3],
      },
      tracks: {
        r: [
          [0.12, 14, -40, 0.78, 10, 0.4],
          [0.34, 8, -34, 0.74, 16, 0.4],
          [0.48, 46, -10, 0.88, -14, 0.5],
          [0.7, -10, -34, 0.54, 50, 0.4],
          [0.96, -12, -36, 0.54, 50, 0.4],
          [1.16, 40, 20, 0.8, 0, 0.5],
          [1.42, 84, 28, 0.93, -10, 0.5],
          [2.2, 84, 28, 0.93, -4, 0.5],
        ],
        l: [
          [0.12, 14, -40, 0.78, 10, 0.4],
          [0.34, 8, -34, 0.74, 16, 0.4],
          [0.48, 50, -6, 0.88, -14, 0.5],
          [0.7, -6, -38, 0.56, 48, 0.4],
          [0.96, -8, -40, 0.56, 48, 0.4],
          [1.16, 50, 10, 0.8, 0, 0.5],
          [1.42, 82, 6, 0.93, -10, 0.5],
          [2.2, 82, 6, 0.93, -4, 0.5],
        ],
        body: [
          [0.12, 44, -2, 1],
          [0.34, 50, -5, 2],
          [0.48, 8, -8, 4],
          [0.72, 16, -2, -2],
          [0.92, 4, 0, 2],
          [1.12, -20, 0, 0],
          [1.42, -86, 0, 0],
          [1.52, -81, 0, 0],
          [1.62, -86, 0, 0],
          [2.2, -86, 0, 0],
        ],
        hips: [
          [0.14, 0, -0.35, 0.05],
          [0.36, 0, -0.34, 0.07],
          [0.6, 0, -0.35, -0.08],
          [0.96, 0, -0.38, -0.12],
          [1.16, 0, -0.42, -0.2],
          [1.42, 0, -0.52, -0.28],
          [2.2, 0, -0.52, -0.28],
        ],
        head: [
          [0.12, 22, 0, 0.6],
          [0.36, 24, 0, 0.4],
          [0.5, -10, 0, 1],
          [0.72, 20, 0, 0.4],
          [0.94, -18, 8, 0.8],
          [1.16, -10, 10, 0.5],
          [1.42, -46, 12, 0.3],
          [1.6, -56, 14, 0.3],
          [2.2, -56, 14, 0.3],
        ],
        right: [[1.06, 1.4, 0.18, 0.22, 0.1, 0.02]],
        left: [[1.1, 1.46, -0.18, 0.3, 0.12, 0.02]],
      },
    },
    ignite: { total: 0.2, burst: 0.1 }, // he has no second phase
    defeat: {
      total: 2.4,
      stays: true,
      tracks: {
        both: [
          [0.25, 80, 30, 0.9, -16, 0.5],
          [0.8, 40, -40, 0.88, -6, 0.2],
          [1.25, 34, -52, 0.84, -6, 0.2],
          [1.75, 28, 72, 0.88, -6, 0.5],
          [2.4, 28, 72, 0.88, -6, 0.5],
        ],
        body: [
          [0.25, -16, 8, 4],
          [0.85, 16, 4, 2],
          [1.3, 24, 0, -2],
          [1.75, 85, 0, 0],
          [2.4, 86, 0, 0],
        ],
        hips: [
          [0.25, 0, -0.04, -0.06],
          [0.85, 0, -0.4, 0.02],
          [1.3, 0, -0.39, 0.03],
          [1.75, 0, -0.5, 0.14],
          [2.4, 0, -0.5, 0.14],
        ],
        head: [
          [0.25, -20, 0, 1],
          [0.85, 10, 0, 0.5],
          [1.35, 18, 10, 0.3],
          [1.8, -18, 16, 0.2],
          [2.4, -18, 18, 0.2],
        ],
        right: [
          [0.3, 0.7, 0.14, -0.26, 0.05, 0.02],
          [1.4, 1.75, 0.14, -0.42, 0.02, 0.03],
        ],
        left: [
          [0.45, 0.85, -0.14, -0.3, 0.05, 0.02],
          [1.45, 1.78, -0.14, -0.42, 0.02, 0.03],
        ],
      },
    },
    // he has won: a stiff salute with one endless arm, his head on one side
    victory: {
      total: 1.4,
      stays: true,
      tracks: {
        r: [
          [0.4, 60, 20, 0.74, 20, 0.8],
          [0.7, 52, 38, 0.6, 34, 1],
          [1.4, 52, 38, 0.6, 34, 1],
        ],
        l: [
          [0.5, 70, -80, 0.94, 0, 0],
          [1.4, 70, -80, 0.94, 0, 0],
        ],
        body: [
          [0.35, 8, 0, 0],
          [0.7, -6, 0, 0],
          [1.4, -5, 0, 0],
        ],
        hips: [
          [0.35, 0, -0.07, 0],
          [0.7, 0, 0.01, 0],
          [1.4, 0, 0.01, 0],
        ],
        head: [
          [0.6, -2, 0, 0],
          [1.0, 2, 18, 0.35],
          [1.4, 2, 20, 0.35],
        ],
      },
    },
  }).map(([name, move]) => [name, drawn(move)]),
);

// Long loping strides, his arms swinging loose behind the beat. phase 0..1 is one step with each foot; f and s are -1..1, how much of it
// goes forwards and to the right; k how fast.
export const STRIDE_LENGTH = { cycle: 0.86, speed: 3.2 };
export function bossWalk(phase, ahead, aside, strength) {
  const pose = bossPose(SCOUTMASTER_CLIPS.guard, 0),
    foot = phaseNow => {
      phaseNow = ((phaseNow % 1) + 1) % 1;
      return phaseNow < 0.5 ? [0.5 - phaseNow * 2, 0] : [-0.5 + (phaseNow - 0.5) * 2, Math.sin((phaseNow - 0.5) * 2 * Math.PI)];
    },
    stride = 0.84 * strength,
    right = foot(phase),
    left = foot(phase + 0.5),
    sway = Math.sin((phase + 0.25) * 2 * Math.PI),
    late = Math.sin((phase + 0.25) * 2 * Math.PI - 0.8);
  pose.fr = [
    0.13 - 0.04 * strength + right[0] * stride * aside,
    right[1] * 0.17 * strength,
    0.05 * (1 - strength) + right[0] * stride * ahead,
  ];
  pose.fl = [
    -0.13 + 0.04 * strength + left[0] * stride * aside,
    left[1] * 0.17 * strength,
    -0.05 * (1 - strength) + left[0] * stride * ahead,
  ];
  pose.p = [
    0.03 * Math.sin(phase * 2 * Math.PI) * strength,
    -0.045 - 0.05 * strength + 0.035 * strength * Math.cos(phase * 4 * Math.PI),
    0,
  ];
  pose.c = [15 + 9 * strength * Math.max(0, ahead), -13 * sway * strength * ahead, -3 * Math.sin(phase * 2 * Math.PI) * strength];
  pose.turn = 9 * sway * strength * ahead;
  pose.tilt = 5 * late * strength;
  pose.look = -9 - 6 * strength * Math.max(0, ahead);
  const chest = trunk(pose).chest;
  for (const [side, sign] of [
    ['r', 1],
    ['l', -1],
  ]) {
    const armTurn = -sign * late * strength * ahead,
      value = directionTo((24 - 6 * strength) * sign, -66 + 26 * armTurn + 8 * strength);
    pose[side] = addVectors(
      pointOnBone(chest, [BODY_SIZES.shoulder[0] * sign, BODY_SIZES.shoulder[1] - BODY_SIZES.spine, 0]),
      chest.x.map((unused, index) => chest.x[index] * value[0] + chest.y[index] * value[1] + chest.z[index] * value[2]),
      0.88 - 0.03 * Math.abs(armTurn),
    );
    pose[side + 'c'] = 14 + 10 * armTurn;
  }
  return pose;
}
