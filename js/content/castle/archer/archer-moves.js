// The Archer of the Shogun's army: a player's size, in samurai armor, with a long bow. His size, moves, skeleton and how the bow bends. No
// drawing and no rules here, only numbers.
// Laid out like wizard-moves.js. Metres, seconds, degrees; [right, up, forward]. His body has the fighters' own proportions (pose.js), so
// that he can wear what is made for them.
import {
  addVectors,
  crossProduct,
  directionTo,
  edgeDirection,
  boneFrame,
  pointOnBone,
  frameAlong,
  bendJoint,
  trunkBones,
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
  fistWithinRules,
} from '../../../definitions/large-body.js';
import { ruleShareAt, levelRuleCounts } from '../../../definitions/handling.js';
import { attackNumbersOf } from '../../../definitions/numbers.js';
const HURT = attackNumbersOf('archer'); // damage and posture of every attack
export { valueAlong, mixBodyPoses as mixBossPoses };
export const BODY_SCALE = 1;
export const BODY_SIZES = {
  hip: 0.742,
  hipX: 0.106,
  hipY: -0.042,
  spine: 0.86,
  shoulder: [0.2226, 0.338, 0],
  neck: 0.454,
  upper: 0.307,
  fore: 0.286,
  fist: 0.085,
  thigh: 0.298,
  shin: 0.286,
  ankle: 0.117,
  tip: 1.02,
  butt: 0.62,
  mallow: 0.9,
  thick: 0.09,
};
// upper, fore: arm lengths, the second up to the wrist, and the middle of the fist is that much further. tip: how much of the bow hits,
// from his left fist to its upper end.
// The bow. Like a Japanese one it is held well below its middle. up, low: how far its ends are from the fist. brace: how far the string is
// behind the fist at rest. curl: how far its ends bend back at rest.
export const BOW_SIZES = { up: 1.12, low: 0.62, brace: 0.17, arrow: 1.1 };

// ---------- skeleton ----------
const trunk = pose => trunkBones(BODY_SIZES, pose, 0.3);
const shoulder = (chest, sign) => pointOnBone(chest, [BODY_SIZES.shoulder[0] * sign, BODY_SIZES.shoulder[1], 0]),
  LONG = BODY_SIZES.upper + BODY_SIZES.fore + BODY_SIZES.fist,
  REACH = LONG - 0.006;
// Neither end of the bow goes into the ground: it turns level instead.
const level = (at, y) => {
  const up = Math.max(Math.min(1, (0.03 - at[1]) / BOW_SIZES.up), Math.min(y[1], Math.max(0, at[1] - 0.03) / BOW_SIZES.low));
  if (Math.abs(up - y[1]) < 1e-6) return y;
  const distance = Math.hypot(y[0], y[2]) || 1,
    scale = Math.sqrt(Math.max(0, 1 - up * up)) / distance;
  return [y[0] * scale || (distance === 1 && !y[2] ? scale : 0), up, y[2] * scale];
};
// Where the bow and both fists really are. nocked, from 0 to 1: how far his right hand is on the string, where it sits exactly, draw metres
// behind its place at rest.
function grip(pose, { chest, head }) {
  const within = (value, shoulder) => fistWithinRules(value, shoulder, head.at, LONG, REACH, pose.led);
  const leftHand = within(addVectors(pointOnBone(chest, pose.hand), pose.l), shoulder(chest, -1)),
    y = level(leftHand, unit(pose.rd)),
    z = unit(
      sub(
        pose.wd,
        y.map(value => value * dot(pose.wd, y)),
      ),
    ),
    [nocked, draw] = pose.string,
    on = addVectors(addVectors(leftHand, z, -(BOW_SIZES.brace + draw)), y, 0.03),
    free = addVectors(pointOnBone(chest, pose.off), pose.r),
    rightHand = within(
      free.map((value, i) => value + (on[i] - value) * nocked),
      shoulder(chest, 1),
    );
  return { l: leftHand, r: rightHand, bow: { at: leftHand, y, z, x: crossProduct(y, z) } };
}
// hand: his left fist with the bow, on his chest. rd: where the upper end points; wd: which way the bow's front is. off: his right fist
// when it is free. string: see grip. arrow: where an arrow in his right hand points when it isn't on the string. elbow: 1 with the right
// elbow up. r, l: his breathing.
export function bossBones(pose) {
  const body = BODY_SIZES,
    [pitch, yaw, roll] = pose.c,
    frames = trunk(pose);
  frames.head = boneFrame(pointOnBone(frames.chest, [0, body.neck, 0]), pitch * 0.25 + pose.look, yaw * 0.14, roll * 0.5 + pose.tilt);
  const guard = grip(pose, frames);
  frames.bow = guard.bow;
  for (const [side, sign] of [
    ['r', 1],
    ['l', -1],
  ]) {
    const nextShoulder = shoulder(frames.chest, sign),
      up = side === 'r' ? pose.elbow : 0,
      { hand, y } = placeArm(
        frames,
        side,
        nextShoulder,
        guard[side],
        body.upper,
        body.fore + body.fist,
        elbowPole(frames.chest, sign, 55 * up),
        true,
      ),
      wrist = addVectors(hand, y, -body.fist);
    frames['hand_' + side] = frameAlong(wrist, y, side === 'l' ? guard.bow.y : frames.chest.z);
    frames['fist_' + side] = { ...frames['hand_' + side], at: hand };
    const fighter = pose['f' + side],
      toe = -sign * 12 + (side === 'r' ? pose.turn * 0.7 : pose.turn * 0.25),
      foot = boneFrame([fighter[0], fighter[1] + body.ankle, fighter[2]], Math.min(50, fighter[1] * 160) + (pose.lie || 0) * 70, toe, 0),
      hip = pointOnBone(frames.pelvis, [body.hipX * sign, body.hipY, 0]),
      [knee, ankle] = bendJoint(
        hip,
        foot.at,
        body.thigh,
        body.shin,
        addVectors([Math.sin((-toe * Math.PI) / 180), 0, Math.cos((toe * Math.PI) / 180)], frames.pelvis.x, sign * 0.2),
      );
    frames['thigh_' + side] = frameAlong(hip, sub(knee, hip), foot.z);
    frames['shin_' + side] = frameAlong(knee, sub(ankle, knee), foot.z);
    frames['foot_' + side] = { ...foot, at: ankle };
  }
  return frames;
}
// What hits: the upper part of the bow, [fist, end], in real metres.
export function weaponLines(pose, size = BODY_SCALE) {
  const frame = bossBones(pose).bow;
  return { bow: [frame.at, addVectors(frame.at, frame.y, BODY_SIZES.tip)].map(list => list.map(x => x * size)) };
}
// The bow as it is bent now, in bones B of pose q: points from its lower to its upper end, and where the string is held. The further the
// string is drawn, the more the ends come back and together.
export function bowLine(pose, bones) {
  const bow = bones.bow,
    [nocked, draw] = pose.string,
    pull = Math.max(0, draw) * nocked,
    at = (share, value) => addVectors(addVectors(bow.at, bow.y, share), bow.z, value),
    limb = (far, count) =>
      Array.from({ length: count + 1 }, (unused, i) => {
        const share = i / count,
          tight = 1 - 0.2 * pull * share * share,
          back = (BOW_SIZES.brace * 1.02 + 0.36 * pull) * share * share - 0.1 * Math.sin(share * Math.PI) * (1 - 0.7 * pull);
        return at(far * share * tight, -back);
      }),
    low = limb(-BOW_SIZES.low, 5).reverse(),
    up = limb(BOW_SIZES.up, 8);
  const rest = at(0.03, -BOW_SIZES.brace),
    mid = nocked > 0.5 ? rest.map((value, i) => value + (bones.fist_r.at[i] - value) * easeInOut((nocked - 0.5) * 2)) : rest;
  return { points: [...low, ...up.slice(1)], mid };
}
// The arrow in his hand: [its end, its point], or nothing while he has none.
export function arrowInHand(pose, bones) {
  if (pose.none > 0.5) return null;
  const bow = bones.bow,
    eased = easeInOut(pose.string[0]),
    rest = addVectors(bow.at, bow.y, 0.03),
    hand = bones.fist_r.at,
    on = unit(sub(rest, hand)),
    dir = unit(on.map((value, i) => pose.arrow[i] + (value - pose.arrow[i]) * eased));
  return [hand, addVectors(hand, dir, BOW_SIZES.arrow)];
}
// How far the fist is from the string while it holds it.
export const attackStretch = pose => {
  const bones = bossBones(pose),
    bow = bones.bow;
  return pose.string[0] > 0.99
    ? len(sub(bones.fist_r.at, addVectors(addVectors(bow.at, bow.z, -(BOW_SIZES.brace + pose.string[1])), bow.y, 0.03)))
    : 0;
};

// ---------- poses out of tracks ----------
// Every part of him has a track of its own, a list of [time, values...]. hand, off: his left fist with the bow and his right one, measured
// from the middle of his feet and not turned with him: [right, up, forward].
// bow: where its upper end points [degrees to the right of straight ahead, degrees up, roll], 90 with the string towards him. string:
// [nocked, draw]. arrow: where it points while it is only in his hand [to the right, up].
// body: chest [bend, turn, lean]; the hips follow its turn. hips: [right, up, forward]. head: [nod, tilt, jaw]. elbow. right, left: steps
// as in wizard-moves.js. gone: [from, until], when he has no arrow.
const REST = {
    hand: [-0.1, 0.98, 0.42],
    bow: [6, 58, 90],
    string: [1, 0],
    off: [0.1, 1.0, 0.2],
    arrow: [0, -20],
    body: [5, -40, 0],
    hips: [0, -0.05, -0.01],
    head: [-4, 0, 0],
    elbow: [0],
    fr: [0.15, 0, -0.17],
    fl: [-0.11, 0, 0.17],
  },
  LEAD = 0.08,
  LINES = ['hand', 'bow', 'string', 'off', 'arrow', 'body', 'hips', 'head', 'elbow'];
const turnOf = body => body[1] * 0.55,
  chestOf = (body, hips) => trunk({ c: body, turn: turnOf(body), p: hips }).chest,
  inside = (chest, value) => {
    const offset = sub(value, chest.at);
    return [dot(offset, chest.x), dot(offset, chest.y), dot(offset, chest.z)];
  };
export function finishMove(move, size = BODY_SCALE) {
  const tracks = move.tracks || {},
    end = move.stays ? null : move.total,
    lines = {},
    start = name => (move.after ? trackAt(move.after.plain[name], move.after.chain) : move.from?.[name] || REST[name]),
    plain = {};
  for (const name of LINES) plain[name] = [[0, ...start(name)], ...(tracks[name] || []), ...(end ? [[end, ...REST[name]]] : [])];
  for (const name of LINES)
    lines[name] =
      name === 'hand' || name === 'off'
        ? plain[name].map(([time, ...value]) => [time, ...inside(chestOf(trackAt(plain.body, time), trackAt(plain.hips, time)), value)])
        : plain[name];
  const go = time => (move.go ? valueAlong(move.go, time) / size : 0),
    feet = ['right', 'left'].map((name, i) => {
      const rest = move.after ? move.after.feet[i] : move.from?.[name] || (i ? REST.fl : REST.fr),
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
            const eased = easeInOut(((time - step.a) / (step.b - step.a) - 0.12) / 0.76);
            at = at.map((value, axis) => value + (step.to[axis] - value) * eased);
            at[1] += step.h * Math.sin(((time - step.a) / (step.b - step.a)) * Math.PI);
          }
          break;
        }
        return [at[0], at[1], at[2] - go(time)];
      };
    });
  const made = { ...move, lines, plain, footing: feet };
  if (move.chain != null) made.feet = feet.map(foot => foot(move.chain));
  return made;
}
export function bossPose(clip, time) {
  time = Math.max(0, Math.min(clip.total, time));
  const lines = clip.lines,
    hands = trackAt(lines.head, time),
    value = trackAt(lines.bow, time),
    chest = trackAt(lines.body, time),
    nextValue = trackAt(lines.arrow, time);
  return {
    led: ruleShareAt(clip, time),
    low: levelRuleCounts(clip),
    p: trackAt(lines.hips, time),
    c: chest,
    turn: trackAt(lines.body, time + LEAD)[1] * 0.55,
    look: hands[0],
    tilt: hands[1],
    jaw: hands[2],
    spin: 0,
    up: 0,
    r: [0, 0, 0],
    l: [0, 0, 0],
    hand: trackAt(lines.hand, time),
    rd: directionTo(value[0], value[1]),
    wd: edgeDirection(...value),
    string: trackAt(lines.string, time),
    off: trackAt(lines.off, time),
    arrow: directionTo(nextValue[0], nextValue[1]),
    elbow: trackAt(lines.elbow, time)[0],
    none: +!!(clip.gone && time >= clip.gone[0] && time < clip.gone[1]),
    lie: easeInOut((Math.abs(chest[0]) - 45) / 35) * Math.sign(chest[0]),
    fr: clip.footing[0](time),
    fl: clip.footing[1](time),
  };
}

// ---------- attacks ----------
// Both shots end alike: his right hand flies back, takes the next arrow out of the quiver behind his right hip and lays it on the string.
// The times count from the moment the arrow leaves.
const TAKE = 0.5,
  reload = (options, base) => ({
    string: [
      [options, 1, base],
      [options + 0.03, 0, -0.02],
      [options + TAKE + 0.22, 0, 0],
      [options + TAKE + 0.36, 1, 0],
    ],
    off: [
      [options, 0.3, 1.34, -0.18],
      [options + 0.07, 0.44, 1.36, -0.34],
      [options + 0.2, 0.46, 1.26, -0.34],
      [options + TAKE - 0.1, 0.27, 1.18, -0.32],
      [options + TAKE, 0.25, 1.08, -0.31],
      [options + TAKE + 0.12, 0.36, 1.24, -0.16],
      [options + TAKE + 0.26, 0.1, 1.1, 0.22],
    ],
    arrow: [
      [options, 0, 0],
      [options + TAKE, 20, -62],
      [options + TAKE + 0.12, -6, -30],
      [options + TAKE + 0.26, -6, -16],
    ],
    elbow: [
      [options, 1],
      [options + 0.25, 0.5],
      [options + TAKE, 0],
    ],
  });
const joined = (start, end) => {
  const result = { ...start };
  for (const name in end) result[name] = [...(start[name] || []), ...end[name]];
  return result;
};
// out: when the arrow leaves the string.
export const THROW_TIMES = { out: 0.96 },
  HEAVY = { out: 1.72, draws: 0.46 };
// The usual shot: up with the bow, draw to the cheek, a short look along the arrow.
const arrow = {
  name: 'Arrow',
  side: 'parryL',
  calls: true,
  total: 2.06,
  aim: 0,
  chain: 1.84,
  ...HURT.arrow,
  hits: [{ at: THROW_TIMES.out, end: THROW_TIMES.out + 0.02, by: 'none' }],
  gone: [THROW_TIMES.out, THROW_TIMES.out + TAKE],
  tracks: joined(
    {
      hand: [
        [0.16, 0.06, 1.16, 0.5],
        [0.34, 0.2, 1.36, 0.62],
        [0.6, 0.25, 1.335, 0.74],
        [0.94, 0.25, 1.33, 0.75],
        [1.02, 0.24, 1.32, 0.77],
        [1.3, 0.1, 1.18, 0.62],
        [1.6, -0.08, 1.03, 0.46],
      ],
      bow: [
        [0.16, 4, 72, 90],
        [0.34, 0, 88, 90],
        [0.6, 0, 90, 90],
        [0.94, 0, 90, 90],
        [1.04, 0, 83, 90],
        [1.3, 4, 68, 90],
        [1.62, 6, 58, 90],
      ],
      string: [
        [0.18, 1, 0.02],
        [0.34, 1, 0.16],
        [0.62, 1, 0.68],
      ],
      elbow: [
        [0.2, 0.3],
        [0.5, 1],
      ],
      body: [
        [0.2, 2, -54, 0],
        [0.4, -1, -68, -1],
        [0.62, -2, -76, -2],
        [0.94, -2, -77, -2],
        [1.02, -3, -80, -2],
        [1.3, 3, -62, 0],
        [1.46, 7, -42, 3],
        [1.7, 6, -42, 0],
      ],
      hips: [
        [0.3, 0, -0.05, -0.02],
        [0.6, 0, -0.07, -0.03],
        [0.96, 0, -0.07, -0.03],
        [1.05, 0, -0.065, -0.02],
        [1.46, 0, -0.07, -0.02],
      ],
      head: [
        [0.34, -4, 2, 0],
        [0.62, -2, 5, 0],
        [0.94, -2, 5, 0],
        [1.02, -5, 2, 0.2],
        [1.4, 4, -4, 0],
        [1.66, -2, 0, 0],
      ],
      left: [
        [0.1, 0.34, -0.05, 0.26, 0.06],
        [1.52, 1.74, -0.11, 0.17, 0.05],
      ],
      right: [
        [0.22, 0.46, 0.13, -0.24, 0.05],
        [1.7, 1.92, 0.15, -0.17, 0.04],
      ],
    },
    reload(THROW_TIMES.out, 0.69),
  ),
};
// The charged shot: a deep, wide stance, the string drawn far behind his ear and held there. The bow turns yellow before the arrow leaves,
// see warningStrength in sim.js.
const out = HEAVY.out,
  longdraw = {
    name: 'Charged arrow',
    side: 'parryL',
    calls: true,
    heavy: true,
    total: out + 1.2,
    aim: 0,
    chain: out + 0.96,
    ...HURT.longdraw,
    hits: [{ at: out, end: out + 0.02, by: 'none' }],
    gone: [out, out + TAKE],
    tracks: joined(
      {
        hand: [
          [0.18, 0.08, 1.24, 0.46],
          [0.4, 0.22, 1.56, 0.5],
          [0.62, 0.24, 1.5, 0.6],
          [1.04, 0.27, 1.29, 0.77],
          [out - 0.02, 0.27, 1.285, 0.785],
          [out + 0.06, 0.25, 1.27, 0.82],
          [out + 0.34, 0.1, 1.14, 0.64],
          [out + 0.72, -0.08, 1.0, 0.46],
        ],
        bow: [
          [0.18, 4, 76, 90],
          [0.4, 0, 90, 90],
          [1.04, 0, 90, 90],
          [out - 0.02, 0, 90, 90],
          [out + 0.07, 0, 74, 90],
          [out + 0.34, 4, 62, 90],
          [out + 0.74, 6, 58, 90],
        ],
        string: [
          [0.2, 1, 0.04],
          [0.42, 1, 0.16],
          [0.64, 1, 0.34],
          [1.1, 1, 0.8],
          [out - 0.02, 1, 0.83],
        ],
        elbow: [
          [0.24, 0.4],
          [0.6, 1],
        ],
        body: [
          [0.22, 0, -54, 0],
          [0.42, -8, -66, -3],
          [0.7, -5, -76, -3],
          [1.1, 3, -84, -3],
          [out - 0.02, 4, -86, -3],
          [out + 0.05, -2, -90, -4],
          [out + 0.3, 4, -68, 0],
          [out + 0.5, 9, -44, 4],
          [out + 0.76, 6, -42, 0],
        ],
        hips: [
          [0.4, 0, -0.04, -0.04],
          [0.7, 0, -0.1, -0.04],
          [1.1, 0, -0.16, -0.05],
          [out - 0.02, 0, -0.17, -0.05],
          [out + 0.06, 0, -0.14, -0.08],
          [out + 0.5, 0, -0.1, -0.02],
          [out + 0.8, 0, -0.06, -0.01],
        ],
        head: [
          [0.42, -10, 2, 0],
          [0.7, -6, 5, 0.1],
          [1.1, -4, 6, 0],
          [out - 0.02, -4, 6, 0],
          [out + 0.05, -10, 2, 0.8],
          [out + 0.42, 4, -4, 0.2],
          [out + 0.7, -2, 0, 0],
        ],
        left: [
          [0.36, 0.66, -0.02, 0.34, 0.09],
          [out + 0.62, out + 0.86, -0.11, 0.17, 0.06],
        ],
        right: [
          [0.62, 0.94, 0.14, -0.34, 0.06],
          [out + 0.84, out + 1.08, 0.15, -0.17, 0.05],
        ],
      },
      reload(out, 0.84),
    ),
  };
// Up close: the arrow comes off the string into his right hand, and he swings the bow's long end round from his right to his left, and if
// that isn't enough back again with a step.
const ASIDE = {
  string: [
    [0.06, 1, 0],
    [0.14, 0, 0],
  ],
  arrow: [
    [0.14, -10, -20],
    [0.3, 50, -50],
  ],
};
const bowswipe = {
  name: 'Bow swing',
  side: 'parryL',
  total: 1.3,
  aim: 0.32,
  chain: 0.74,
  ...HURT.bowswipe,
  hits: [{ at: 0.42, end: 0.54, by: 'bow', front: 1.15 }],
  go: [
    [0.24, 0],
    [0.48, 0.5],
  ],
  tracks: {
    ...ASIDE,
    hand: [
      [0.12, 0.02, 1.1, 0.42],
      [0.28, 0.26, 1.3, 0.24],
      [0.35, 0.26, 1.28, 0.28],
      [0.42, 0.16, 1.2, 0.5],
      [0.48, -0.08, 1.12, 0.62],
      [0.54, -0.34, 1.08, 0.54],
      [0.66, -0.52, 1.06, 0.26],
      [0.82, -0.48, 1.04, 0.26],
      [1.06, -0.18, 1.0, 0.4],
    ],
    bow: [
      [0.12, 40, 60, 110],
      [0.28, 122, 40, 170],
      [0.35, 116, 30, 180],
      [0.42, 62, 10, 180],
      [0.48, 2, 4, 180],
      [0.54, -52, 4, 180],
      [0.66, -104, 14, 180],
      [0.82, -96, 24, 160],
      [1.06, -20, 50, 110],
    ],
    string: [
      [0.06, 1, 0],
      [0.14, 0, 0],
      [1.02, 0, 0],
      [1.16, 1, 0],
    ],
    off: [
      [0.12, 0.1, 1.04, 0.26],
      [0.3, 0.34, 0.98, 0.06],
      [0.5, 0.44, 1.02, -0.16],
      [0.7, 0.42, 0.98, -0.1],
      [0.94, 0.28, 0.98, 0.12],
    ],
    arrow: [
      [0.14, -10, -20],
      [0.3, 40, -50],
      [0.7, 50, -40],
      [0.96, 0, -24],
    ],
    body: [
      [0.14, 4, -58, 2],
      [0.3, 0, -80, 5],
      [0.36, 3, -78, 4],
      [0.43, 12, -42, 0],
      [0.5, 16, -4, -3],
      [0.58, 16, 18, -5],
      [0.68, 13, 24, -4],
      [0.84, 11, 14, -2],
      [1.1, 6, -34, 0],
    ],
    hips: [
      [0.28, 0.02, -0.05, -0.06],
      [0.44, 0, -0.1, 0.04],
      [0.6, -0.02, -0.1, 0.05],
      [0.9, 0, -0.07, 0.02],
    ],
    head: [
      [0.28, -6, -4, 0.2],
      [0.46, -10, 0, 0.8],
      [0.7, -8, 4, 0.2],
    ],
    left: [
      [0.24, 0.44, -0.13, 0.26, 0.08],
      [1.02, 1.22, -0.11, 0.17, 0.05],
    ],
    right: [
      [0.5, 0.7, 0.17, -0.12, 0.05],
      [0.92, 1.1, 0.15, -0.17, 0.04],
    ],
  },
};
const bowreturn = {
  name: 'Bow backswing',
  side: 'parryR',
  total: 1.36,
  aim: 0.26,
  ...HURT.bowreturn,
  hits: [{ at: 0.36, end: 0.48, by: 'bow', front: 1.15 }],
  go: [
    [0.16, 0],
    [0.42, 0.55],
  ],
  tracks: {
    string: [
      [1.06, 0, 0],
      [1.2, 1, 0],
    ],
    hand: [
      [0.14, -0.52, 1.2, 0.12],
      [0.26, -0.54, 1.24, 0.12],
      [0.35, -0.42, 1.18, 0.44],
      [0.41, -0.16, 1.12, 0.62],
      [0.47, 0.1, 1.08, 0.6],
      [0.58, 0.26, 1.06, 0.42],
      [0.78, 0.24, 1.04, 0.36],
      [1.1, -0.06, 1.0, 0.42],
    ],
    bow: [
      [0.14, -124, 30, 60],
      [0.26, -128, 26, 10],
      [0.35, -66, 8, 0],
      [0.41, -6, 3, 0],
      [0.47, 52, 2, 0],
      [0.58, 98, 8, 0],
      [0.78, 92, 22, 40],
      [1.1, 20, 54, 90],
    ],
    off: [
      [0.2, 0.34, 1.06, 0.14],
      [0.42, 0.46, 1.08, -0.08],
      [0.62, 0.46, 1.02, -0.14],
      [0.96, 0.26, 0.98, 0.12],
    ],
    arrow: [
      [0.3, 40, -30],
      [0.64, 60, -30],
      [1.0, 0, -24],
    ],
    body: [
      [0.14, 8, 34, -4],
      [0.26, 6, 42, -5],
      [0.35, 13, 12, -2],
      [0.42, 18, -22, 1],
      [0.5, 17, -54, 4],
      [0.62, 13, -66, 4],
      [0.82, 10, -60, 3],
      [1.12, 6, -42, 0],
    ],
    hips: [
      [0.24, -0.02, -0.07, -0.03],
      [0.4, 0, -0.13, 0.05],
      [0.6, 0.02, -0.13, 0.06],
      [0.96, 0, -0.07, 0.01],
    ],
    head: [
      [0.24, -6, 4, 0.2],
      [0.42, -12, 0, 0.9],
      [0.7, -8, -4, 0.2],
    ],
    right: [
      [0.14, 0.36, 0.15, 0.1, 0.09],
      [0.96, 1.2, 0.15, -0.17, 0.05],
    ],
    left: [
      [0.44, 0.64, -0.14, 0.2, 0.05],
      [1.18, 1.32, -0.11, 0.17, 0.03],
    ],
  },
};
// He springs back out of reach, the arrow still on the string, to shoot from there. It hurts nobody.
const hopback = {
  name: 'Spring back',
  side: 'parryL',
  calls: true,
  total: 0.84,
  aim: 0.46,
  chain: 0.48,
  ...HURT.hopback,
  hits: [{ at: 0.4, end: 0.41, by: 'none' }],
  go: [
    [0.1, 0],
    [0.44, -2.7],
  ],
  tracks: {
    hand: [
      [0.12, -0.1, 0.88, 0.4],
      [0.28, 0.02, 1.16, 0.44],
      [0.46, -0.04, 0.94, 0.44],
    ],
    bow: [
      [0.12, 8, 50, 90],
      [0.28, 4, 70, 90],
      [0.46, 6, 58, 90],
    ],
    body: [
      [0.12, 20, -44, 0],
      [0.27, -4, -50, 3],
      [0.46, 18, -46, 1],
      [0.64, 8, -42, 0],
    ],
    hips: [
      [0.1, 0, -0.17, 0.04],
      [0.27, 0, 0.05, -0.03],
      [0.46, 0, -0.18, -0.04],
      [0.64, 0, -0.07, -0.02],
    ],
    head: [
      [0.12, -14, 0, 0.2],
      [0.28, 2, 0, 0.6],
      [0.46, -12, 0, 0.2],
    ],
    left: [[0.08, 0.38, -0.12, 0.2, 0.2]],
    right: [[0.12, 0.43, 0.16, -0.21, 0.19]],
  },
};

const PLAIN = { arrow, longdraw, bowswipe, bowreturn, hopback },
  finish = (moveId, move, more) =>
    finishMove({
      go: [[0, 0]],
      ...move,
      id: moveId,
      turns: 0,
      ...more,
      hits: move.hits.map(hit => ({ damage: move.damage, posture: move.posture, heavy: !!move.heavy, side: move.side, tall: 1.8, ...hit })),
    });
export const ARCHER_MOVES = Object.fromEntries(Object.entries(PLAIN).map(([name, move]) => [name, finish(name, move)]));
ARCHER_MOVES.bowreturn = finish('bowreturn', bowreturn, { after: ARCHER_MOVES.bowswipe });

// ---------- what happens to him ----------
const KNEEL = { body: [30, -14, 0], hips: [0, -0.27, 0], hand: [-0.26, 0.62, 0.34], bow: [0, 74, 90], off: [0.2, 0.52, 0.34] },
  DOWN = { ...KNEEL, string: [0, 0], arrow: [20, -60], right: [0.14, 0.02, -0.34], left: [-0.13, 0, 0.2], head: [14, 0, 0.4] },
  FREE = [[0.05, 0, 0]],
  NONE = [0, 9];
// How someone behind him has him, from the moment the critical strike can't be stopped until it lands. He doesn't turn round.
const CAUGHT = {
  body: [-8, -16, 3],
  hips: [0, -0.02, 0.05],
  hand: [-0.42, 1.1, 0.2],
  bow: [-24, 62, 90],
  string: [0, 0],
  off: [0.42, 1.12, 0.2],
  arrow: [0, -20],
  head: [-26, 5, 0.9],
};
const at = (time, pose) => Object.fromEntries(Object.entries(pose).map(([name, value]) => [name, [[time, ...value]]])),
  PIERCED = {
    hand: [
      [0.08, -0.46, 1.26, 0.26],
      [0.35, -0.44, 1.2, 0.26],
    ],
    bow: [
      [0.08, -34, 56, 90],
      [0.35, -30, 54, 90],
    ],
    string: [[0.08, 0, 0]],
    off: [
      [0.08, 0.44, 1.28, 0.26],
      [0.35, 0.42, 1.22, 0.28],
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
const LAST = {
  string: [
    [1.06, 0, 0],
    [1.3, 1, 0],
  ],
}; // the next arrow is on the string again
const CLIPS = {
  guard: { total: 1 },
  // thrown back by a parry, or shorter by a hit: his arms fly apart and the arrow falls. Stretched to as long as he is held.
  recoil: {
    total: 0.85,
    gone: [0, 0.6],
    tracks: {
      string: [
        [0.05, 0, 0],
        [0.62, 0, 0],
        [0.76, 1, 0],
      ],
      hand: [
        [0.1, -0.34, 1.2, 0.34],
        [0.22, -0.5, 1.34, 0.1],
        [0.38, -0.48, 1.24, 0.1],
        [0.62, -0.18, 1.02, 0.36],
      ],
      bow: [
        [0.1, -16, 66, 90],
        [0.22, -50, 72, 90],
        [0.38, -46, 68, 90],
        [0.62, 0, 60, 90],
      ],
      off: [
        [0.1, 0.34, 1.24, 0.2],
        [0.22, 0.48, 1.36, -0.02],
        [0.38, 0.46, 1.2, -0.06],
        [0.6, 0.24, 0.98, 0.1],
      ],
      body: [
        [0.1, -6, -34, 4],
        [0.24, -16, -28, 7],
        [0.38, -13, -28, 6],
        [0.62, 4, -38, 1],
      ],
      hips: [
        [0.14, 0.02, -0.05, -0.08],
        [0.32, 0.03, -0.08, -0.12],
        [0.62, 0, -0.06, -0.03],
      ],
      head: [
        [0.1, -18, 8, 0.8],
        [0.32, -12, 10, 0.4],
      ],
      right: [[0.03, 0.22, 0.19, -0.32]],
      left: [
        [0.18, 0.36, -0.12, 0.04],
        [0.62, 0.8, -0.11, 0.17],
      ],
    },
  },
  // on one knee after a posture break, propped up on his bow
  stagger: {
    total: 3,
    gone: [0, 2.72],
    tracks: {
      string: [...FREE, [2.76, 0, 0], [2.92, 1, 0]],
      hand: [
        [0.18, -0.4, 1.1, 0.24],
        [0.42, ...KNEEL.hand],
        [1.2, -0.25, 0.6, 0.35],
        [2.0, -0.27, 0.64, 0.34],
        [2.5, ...KNEEL.hand],
      ],
      bow: [
        [0.18, -20, 66, 90],
        [0.42, ...KNEEL.bow],
        [1.2, 2, 72, 90],
        [2.0, -2, 76, 90],
        [2.5, ...KNEEL.bow],
      ],
      off: [
        [0.18, 0.4, 1.12, 0.16],
        [0.42, ...KNEEL.off],
        [2.5, ...KNEEL.off],
      ],
      body: [
        [0.14, -4, -30, 7],
        [0.42, ...KNEEL.body],
        [1.2, 36, -17, -3],
        [2.0, 32, -10, 3],
        [2.5, 34, -14, 0],
      ],
      hips: [
        [0.42, ...KNEEL.hips],
        [2.5, ...KNEEL.hips],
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
        [0.06, 0.34, 0.14, -0.34, 0.05, 0.02],
        [2.58, 2.84, 0.15, -0.17],
      ],
      left: [
        [0.2, 0.42, -0.13, 0.2],
        [2.7, 2.9, -0.11, 0.17],
      ],
    },
  },
  // a critical strike from in front: he folds over the blade, his right hand on it, and staggers back when it comes out (boss-view.js adds
  // the pull of each weapon)
  struck: {
    total: 1.5,
    gone: [0, 1.28],
    from: DOWN,
    tracks: {
      ...LAST,
      hand: [
        [0.14, -0.3, 0.66, 0.3],
        [0.36, -0.3, 0.64, 0.3],
        [0.58, -0.5, 1.16, 0.08],
        [0.8, -0.46, 1.1, 0.08],
        [1.12, -0.2, 1.0, 0.34],
      ],
      bow: [
        [0.14, -10, 64, 90],
        [0.36, -12, 62, 90],
        [0.58, -46, 60, 90],
        [0.8, -40, 60, 90],
        [1.12, 0, 58, 90],
      ],
      off: [
        [0.12, 0.08, 0.74, 0.34],
        [0.36, 0.07, 0.74, 0.32],
        [0.58, 0.4, 1.1, 0.04],
        [0.8, 0.14, 0.96, 0.2],
        [1.08, 0.12, 0.96, 0.22],
      ],
      body: [
        [0.12, 42, -10, 1],
        [0.34, 48, -12, 2],
        [0.48, 12, -22, 5],
        [0.62, -16, -28, 6],
        [0.8, -6, -28, 3],
        [1.12, 14, -34, 0],
      ],
      hips: [
        [0.14, 0, -0.26, 0.04],
        [0.36, 0, -0.25, 0.05],
        [0.58, 0, -0.16, -0.12],
        [0.8, 0, -0.12, -0.13],
        [1.12, 0, -0.08, -0.04],
      ],
      head: [
        [0.12, 20, 0, 0.8],
        [0.36, 22, 0, 0.5],
        [0.5, -6, 0, 1],
        [0.66, -24, 0, 1],
        [0.95, 8, 8, 0.4],
      ],
      left: [
        [0.4, 0.6, -0.14, -0.03],
        [1.1, 1.32, -0.11, 0.17],
      ],
      right: [
        [0.52, 0.74, 0.16, -0.31],
        [1.34, 1.46, 0.15, -0.17],
      ],
    },
  },
  seized: { total: 0.85, stays: true, gone: NONE, tracks: joined(at(0.1, CAUGHT), at(0.85, CAUGHT)) },
  // struck from behind: when the weapon comes out he is thrown forwards, catches himself on one hand and gets up. He keeps his back turned
  pierced: {
    total: 1.5,
    gone: [0, 1.28],
    from: CAUGHT,
    go: [
      [0.36, 0],
      [0.86, 0.9],
    ],
    tracks: joined(PIERCED, {
      string: LAST.string,
      hand: [
        [0.52, -0.44, 0.96, 0.3],
        [0.72, -0.4, 0.44, 0.4],
        [0.92, -0.38, 0.42, 0.4],
        [1.16, -0.24, 0.88, 0.36],
      ],
      bow: [
        [0.52, -24, 40, 90],
        [0.72, -30, 12, 90],
        [0.92, -28, 12, 90],
        [1.16, 0, 52, 90],
      ],
      off: [
        [0.52, 0.3, 0.76, 0.42],
        [0.7, 0.24, 0.16, 0.46],
        [0.9, 0.24, 0.14, 0.44],
        [1.14, 0.18, 0.8, 0.28],
      ],
      body: [
        [0.46, 8, -14, 3],
        [0.6, 38, -4, -3],
        [0.74, 56, 8, -6],
        [0.92, 52, 4, -5],
        [1.16, 24, -24, 0],
      ],
      hips: [
        [0.48, 0, -0.1, 0.08],
        [0.62, 0, -0.17, 0.04],
        [0.76, 0, -0.25, 0],
        [0.94, 0, -0.25, -0.02],
        [1.2, 0, -0.1, -0.01],
      ],
      head: [
        [0.48, -26, 6, 1],
        [0.66, -14, 0, 0.8],
        [0.86, 10, -6, 0.5],
        [1.04, 4, -8, 0.6],
        [1.2, -20, 0, 0.8],
      ],
      right: [
        [0.38, 0.6, 0.14, 0.22, 0.1],
        [0.66, 0.84, 0.14, -0.34, 0.04, 0.02],
        [1.1, 1.36, 0.15, -0.17],
      ],
      left: [
        [0.54, 0.76, -0.13, 0.22, 0.1],
        [1.24, 1.42, -0.11, 0.17],
      ],
    }),
  },
  // struck dead from behind: he sinks on his knees, looks at the bow in his hand, and falls on his face
  felled: {
    total: 2.3,
    stays: true,
    gone: NONE,
    from: CAUGHT,
    tracks: joined(PIERCED, {
      hand: [
        [0.54, -0.4, 0.94, 0.26],
        [0.8, -0.32, 0.56, 0.34],
        [1.1, -0.26, 0.62, 0.38],
        [1.28, -0.34, 0.5, 0.48],
        [1.62, -0.42, 0.1, 0.86],
        [2.3, -0.42, 0.09, 0.86],
      ],
      bow: [
        [0.54, -20, 50, 90],
        [0.8, -10, 60, 90],
        [1.1, 14, 58, 90],
        [1.28, 0, 36, 90],
        [1.62, -24, 2, 170],
        [2.3, -24, 0, 180],
      ],
      off: [
        [0.54, 0.38, 0.94, 0.18],
        [0.8, 0.3, 0.5, 0.2],
        [1.1, 0.3, 0.5, 0.24],
        [1.36, 0.38, 0.4, 0.46],
        [1.62, 0.44, 0.09, 0.72],
        [2.3, 0.44, 0.08, 0.72],
      ],
      body: [
        [0.48, 2, -12, 4],
        [0.78, 12, -4, 2],
        [1.02, 20, -14, 3],
        [1.24, 38, -6, 3],
        [1.62, 88, 4, 0],
        [2.3, 88, 4, 0],
      ],
      hips: [
        [0.48, 0, -0.12, 0.08],
        [0.78, 0, -0.33, 0.02],
        [1.24, 0, -0.33, 0.06],
        [1.62, 0, -0.57, 0.14],
        [2.3, 0, -0.57, 0.14],
      ],
      head: [
        [0.5, -22, 8, 1],
        [0.8, 10, 4, 0.5],
        [1.04, 16, -14, 0.5],
        [1.26, -20, -4, 0.7],
        [1.64, -14, 24, 0.2],
        [2.3, -14, 26, 0.1],
      ],
      right: [
        [0.44, 0.76, 0.14, -0.3, 0.05, 0.02],
        [1.28, 1.6, 0.13, -0.42, 0.02, 0.02],
      ],
      left: [
        [0.42, 0.74, -0.13, -0.32, 0.05, 0.02],
        [1.32, 1.64, -0.13, -0.4, 0.02, 0.02],
      ],
    }),
  },
  // struck dead on his knee: he lifts the bow once more, his hand finds no string, and he sinks over backwards
  slain: {
    total: 2.3,
    stays: true,
    gone: NONE,
    from: DOWN,
    tracks: {
      string: [[0.05, 0, 0]],
      hand: [
        [0.14, -0.28, 0.66, 0.3],
        [0.36, -0.28, 0.64, 0.3],
        [0.6, -0.2, 0.9, 0.36],
        [0.86, -0.1, 1.06, 0.4],
        [1.02, -0.14, 1.0, 0.38],
        [1.24, -0.36, 0.66, 0.1],
        [1.52, -0.6, 0.12, -0.3],
        [2.3, -0.6, 0.08, -0.3],
      ],
      bow: [
        [0.36, -10, 64, 90],
        [0.6, 0, 78, 90],
        [0.86, 4, 84, 90],
        [1.02, 0, 80, 90],
        [1.24, -40, 50, 90],
        [1.52, -70, 6, 170],
        [2.3, -70, 2, 180],
      ],
      off: [
        [0.12, 0.1, 0.74, 0.34],
        [0.36, 0.08, 0.74, 0.32],
        [0.6, 0.14, 0.92, 0.24],
        [0.86, 0.18, 1.02, 0.14],
        [1.04, 0.24, 0.9, 0.12],
        [1.26, 0.38, 0.7, -0.06],
        [1.52, 0.52, 0.12, -0.42],
        [2.3, 0.52, 0.08, -0.42],
      ],
      body: [
        [0.12, 42, -10, 1],
        [0.34, 48, -12, 2],
        [0.54, 10, -22, 4],
        [0.86, -6, -34, 2],
        [1.04, 0, -24, -2],
        [1.24, -24, -8, -2],
        [1.52, -86, 0, 0],
        [1.6, -82, 0, 0],
        [1.7, -86, 0, 0],
        [2.3, -86, 0, 0],
      ],
      hips: [
        [0.14, 0, -0.26, 0.04],
        [0.36, 0, -0.25, 0.05],
        [0.6, 0, -0.27, -0.04],
        [1.04, 0, -0.29, -0.08],
        [1.26, 0, -0.42, -0.16],
        [1.52, 0, -0.57, -0.22],
        [2.3, 0, -0.57, -0.22],
      ],
      head: [
        [0.12, 20, 0, 0.8],
        [0.36, 22, 0, 0.5],
        [0.56, -10, 0, 0.8],
        [0.86, -6, 4, 0.6],
        [1.06, 8, 8, 0.5],
        [1.24, 4, 10, 0.4],
        [1.54, -6, 14, 0.4],
        [2.3, -6, 18, 0.2],
      ],
      right: [[1.1, 1.5, 0.17, 0.3, 0.06, 0.02]],
      left: [[1.14, 1.56, -0.16, 0.33, 0.08, 0.02]],
    },
  },
  ignite: { total: 0.2, burst: 0.1 }, // he has no second phase
  // he staggers, sinks against his bow and slides down it on to his side
  defeat: {
    total: 2.3,
    stays: true,
    gone: NONE,
    tracks: {
      string: FREE,
      hand: [
        [0.22, -0.4, 1.1, 0.16],
        [0.6, -0.22, 0.8, 0.36],
        [1.0, -0.2, 0.66, 0.36],
        [1.26, -0.28, 0.44, 0.4],
        [1.62, -0.46, 0.1, 0.62],
        [2.3, -0.46, 0.08, 0.62],
      ],
      bow: [
        [0.22, -24, 66, 90],
        [0.6, 0, 82, 90],
        [1.0, 6, 78, 90],
        [1.26, -10, 44, 90],
        [1.62, -40, 3, 170],
        [2.3, -40, 0, 180],
      ],
      off: [
        [0.22, 0.42, 1.14, 0.06],
        [0.6, -0.02, 0.9, 0.34],
        [1.0, -0.02, 0.8, 0.34],
        [1.28, 0.24, 0.46, 0.38],
        [1.62, 0.42, 0.09, 0.66],
        [2.3, 0.42, 0.08, 0.66],
      ],
      body: [
        [0.22, -14, -28, 5],
        [0.6, 14, -12, 2],
        [1.0, 24, -8, 4],
        [1.26, 38, -8, 8],
        [1.62, 87, -8, 0],
        [2.3, 87, -8, 0],
      ],
      hips: [
        [0.22, 0, -0.05, -0.08],
        [0.62, 0, -0.31, 0.02],
        [1.02, 0, -0.33, 0.03],
        [1.3, 0, -0.4, 0.05],
        [1.62, 0, -0.57, 0.12],
        [2.3, 0, -0.57, 0.12],
      ],
      head: [
        [0.22, -22, 0, 1],
        [0.62, 4, 0, 0.6],
        [1.02, 18, -8, 0.4],
        [1.26, 14, -10, 0.3],
        [1.64, -14, -24, 0.2],
        [2.3, -14, -26, 0.1],
      ],
      right: [
        [0.28, 0.6, 0.14, -0.3, 0.05, 0.02],
        [1.28, 1.62, 0.13, -0.44, 0.02, 0.02],
      ],
      left: [
        [0.34, 0.66, -0.13, -0.28, 0.05, 0.02],
        [1.32, 1.66, -0.13, -0.42, 0.02, 0.02],
      ],
    },
  },
  // he has won: he stands the bow upright beside him and bows
  victory: {
    total: 2.2,
    stays: true,
    gone: [0.12, 9],
    tracks: {
      string: [[0.1, 0, 0]],
      hand: [
        [0.4, -0.36, 0.86, 0.14],
        [2.2, -0.36, 0.86, 0.14],
      ],
      bow: [
        [0.4, 0, 87, 90],
        [2.2, 0, 87, 90],
      ],
      off: [
        [0.4, 0.32, 0.74, 0.06],
        [1.1, 0.26, 0.72, 0.16],
        [1.7, 0.26, 0.72, 0.16],
        [2.2, 0.32, 0.74, 0.06],
      ],
      body: [
        [0.5, 0, -4, 0],
        [1.1, 34, 0, 0],
        [1.6, 34, 0, 0],
        [2.2, -2, 0, 0],
      ],
      hips: [
        [0.5, 0, 0, 0],
        [1.1, 0, 0, -0.07],
        [1.6, 0, 0, -0.07],
        [2.2, 0, 0, 0],
      ],
      head: [
        [0.5, -4, 0, 0],
        [1.1, 12, 0, 0],
        [1.6, 12, 0, 0],
        [2.2, -6, 0, 0],
      ],
      right: [[0.24, 0.46, 0.13, 0]],
      left: [[0.4, 0.6, -0.13, 0.02]],
    },
  },
};
export const ARCHER_CLIPS = Object.fromEntries(Object.entries(CLIPS).map(([name, clip]) => [name, finishMove(clip)]));

// ---------- walking ----------
// phase 0..1 is one step with each foot; f and s are -1..1, how much of it goes forwards and to the right; k how fast. calm, 0 to 1: he
// suspects nothing and carries the bow at his side. stoop, 0 to 1: how far he bends down to a dead ally.
export const STRIDE_LENGTH = { cycle: 0.6, speed: 2.7 };
const CALM = (move => bossPose(finishMove({ total: 1, stays: true, from: move }), 0))({
  body: [2, -2, 0],
  hips: [0, 0, 0],
  hand: [-0.37, 0.8, 0.06],
  bow: [-4, 68, 90],
  string: [0, 0],
  off: [0.36, 0.72, 0.04],
  arrow: [0, -20],
  head: [-2, 0, 0],
});
export function bossWalk(phase, ahead, aside, strength, calm = 0, stoop = 0) {
  const pose = bossPose(ARCHER_CLIPS.guard, 0),
    foot = phaseNow => {
      phaseNow = ((phaseNow % 1) + 1) % 1;
      return phaseNow < 0.5 ? [0.5 - phaseNow * 2, 0] : [-0.5 + (phaseNow - 0.5) * 2, Math.sin((phaseNow - 0.5) * 2 * Math.PI)];
    },
    stride = 0.56 * strength,
    right = foot(phase),
    left = foot(phase + 0.5),
    sway = Math.sin((phase + 0.25) * 2 * Math.PI),
    beat = Math.cos(phase * 4 * Math.PI),
    mix = (x, y, share) => (Array.isArray(x) ? x.map((value, i) => value + (y[i] - value) * share) : x + (y - x) * share),
    near = 1 - 0.75 * calm;
  pose.fr = [
    0.15 - 0.03 * strength + right[0] * stride * aside,
    right[1] * 0.1 * strength,
    -0.17 * (1 - strength) * near + right[0] * stride * ahead,
  ];
  pose.fl = [-0.11 + left[0] * stride * aside, left[1] * 0.1 * strength, 0.17 * (1 - strength) * near + left[0] * stride * ahead];
  pose.p = [
    0.018 * Math.sin(phase * 2 * Math.PI) * strength,
    -0.05 * (1 - 0.9 * calm) - 0.02 * strength + 0.018 * strength * beat,
    -0.01 * (1 - strength),
  ];
  pose.c = [5 + 5 * strength * Math.max(0, ahead), -40 + 7 * sway * strength * ahead, -2 * Math.sin(phase * 2 * Math.PI) * strength];
  pose.turn = -22 * (1 - 0.5 * strength) + 8 * sway * strength * ahead;
  pose.look = -4 - 4 * strength * Math.max(0, ahead);
  pose.hand = [pose.hand[0], pose.hand[1] + 0.01 * strength * beat, pose.hand[2]];
  if (calm > 0) {
    const swing = 0.13 * sway * strength * ahead;
    pose.c = mix(pose.c, [2 + 3 * strength * ahead, 5 * sway * strength * ahead, -1.5 * Math.sin(phase * 2 * Math.PI) * strength], calm);
    pose.turn = mix(pose.turn, 6 * sway * strength * ahead, calm);
    pose.look = mix(pose.look, -2, calm);
    pose.hand = mix(pose.hand, [CALM.hand[0], CALM.hand[1], CALM.hand[2] + swing * 0.4], calm);
    pose.rd = mix(pose.rd, CALM.rd, calm);
    pose.wd = mix(pose.wd, CALM.wd, calm);
    pose.off = mix(pose.off, [CALM.off[0], CALM.off[1] + Math.abs(swing) * 0.2, CALM.off[2] - swing], calm);
    pose.string = mix(pose.string, [0, 0], Math.min(1, calm * 2));
    pose.none = +(calm > 0.35);
  }
  if (stoop > 0) {
    pose.c = mix(pose.c, [42, -8, 0], stoop);
    pose.p = mix(pose.p, [0, -0.16, -0.08], stoop);
    pose.look = mix(pose.look, 8, stoop);
    pose.off = mix(pose.off, [0.18, -0.06, 0.44], stoop);
    pose.string = mix(pose.string, [0, 0], Math.min(1, stoop * 2));
    if (stoop > 0.2) pose.none = 1;
  }
  return pose;
}
