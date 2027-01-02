// The boss of Ember Isle, "Big Toast": a giant scout with a marshmallow stick in each hand. His size, moves and skeleton.
// No drawing and no rules here, only numbers, so that both games can use it. Made to be copied as it is.
// Poses are drawn at a fighter's size and grown by BODY_SCALE. Metres, seconds, degrees; [right, up, forward], as in moves.js.
import {
  RADIANS_PER_DEGREE,
  addVectors,
  directionTo,
  boneFrame,
  pointOnBone,
  frameAlong,
  shoulderPoint,
  placeLegs,
  placeArm,
  easeInOut,
  smoothBetween,
  trackAt,
  valueAlong,
  hitsOfMoves,
  placeFeet,
  retimeMove,
  playAtClassTimes,
  sub,
  dot,
  len,
  unit,
  elbowPole,
} from '../../../definitions/large-body.js';
import { ruleShareAt, levelRuleCounts, rightHandRests } from '../../../definitions/handling.js';
export { valueAlong };
import { ENEMY_NUMBERS, attackNumbersOf } from '../../../definitions/numbers.js';
const HURT = attackNumbersOf('toast'); // damage and posture of every attack
export const BODY_SCALE = 3;
export const BODY_SIZES = {
  hip: 0.56,
  spine: 0.66,
  shoulder: [0.29, 1.05, 0],
  neck: 1.13,
  head: 1.43,
  upper: 0.3,
  fore: 0.32,
  thigh: 0.27,
  shin: 0.25,
  hipX: 0.13,
  ankle: 0.06,
  stick: 1.0,
  mallow: 0.9,
  thick: 0.12,
};
// upper, fore: arm lengths, the second up to the middle of the fist. stick: how far it stands out of the fist; mallow: the middle of the
// marshmallow; thick: its radius.

// turn: how far his hips are turned (his chest is c[1]).
const GUARD = {
  p: [0, -0.04, 0],
  c: [6, 0, 0],
  r: [0.46, 0.74, 0.3],
  rd: [0.22, 0.62, 0.75],
  l: [-0.46, 0.74, 0.3],
  ld: [-0.22, 0.62, 0.75],
  fr: [0.17, 0, 0.08],
  fl: [-0.17, 0, -0.06],
  turn: 0,
  look: 0,
  spin: 0,
  up: 0,
};
// The same pose or move with left and right swapped.
const flip = point => [-point[0], point[1], point[2]];
const mirror = key => {
  const pose = { ...key };
  if (key.c) pose.c = [key.c[0], -key.c[1], -key.c[2]];
  if (key.p) pose.p = flip(key.p);
  if (key.spin != null) pose.spin = -key.spin;
  if (key.turn != null) pose.turn = -key.turn;
  for (const [right, left] of [
    ['r', 'l'],
    ['rd', 'ld'],
    ['fr', 'fl'],
  ]) {
    delete pose[right];
    delete pose[left];
  }
  for (const [right, left] of [
    ['r', 'l'],
    ['rd', 'ld'],
    ['fr', 'fl'],
  ]) {
    if (key[right]) pose[left] = flip(key[right]);
    if (key[left]) pose[right] = flip(key[left]);
  }
  return pose;
};
const other = move => ({
  ...move,
  side: move.side === 'parryL' ? 'parryR' : 'parryL',
  keys: move.keys.map(mirror),
  hits: move.hits.map(hit => ({ ...hit, by: hit.by === 'r' ? 'l' : hit.by === 'l' ? 'r' : hit.by })),
});

// ---------- skeleton ----------
// Bones as [right, up, forward] columns: { at, x, y, z }, all still at a fighter's size and from his own middle on the floor.
// x points right, y up along the part (for arms, legs and sticks: from the joint outwards), z forwards.
export function bossBones(pose) {
  const result = {},
    [pitch, yaw, roll] = pose.c,
    body = BODY_SIZES,
    whole = boneFrame([0, pose.up, 0], 0, pose.spin, 0),
    toWorld = point => pointOnBone(whole, point),
    turnToWorld = point => sub(pointOnBone(whole, point), whole.at);
  const local = {},
    frames = local;
  frames.pelvis = boneFrame([pose.p[0], body.hip + pose.p[1], pose.p[2]], pitch * 0.35, pose.turn, roll * 0.4);
  const spine = pointOnBone(frames.pelvis, [0, body.spine - body.hip, 0]);
  frames.chest = boneFrame(spine, pitch, yaw, roll);
  frames.head = boneFrame(pointOnBone(frames.chest, [0, body.neck - body.spine, 0]), pitch * 0.35 + pose.look, yaw * 0.25, roll * 0.5);
  for (const [side, sign] of [
    ['r', 1],
    ['l', -1],
  ]) {
    const shoulder = shoulderPoint(body, frames.chest, sign),
      { hand } = placeArm(frames, side, shoulder, pose[side], body.upper, body.fore, elbowPole(frames.chest, sign, 0), false, pose.led);
    frames['stick_' + side] = frameAlong(hand, pose[side + 'd'], Math.abs(pose[side + 'd'][1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]);
  }
  placeLegs(frames, body, pose, 0.25, -8);
  for (const sign in frames) {
    const frame = frames[sign];
    result[sign] = { at: toWorld(frame.at), x: turnToWorld(frame.x), y: turnToWorld(frame.y), z: turnToWorld(frame.z) };
  }
  return result;
}
// Where the sticks are, in real metres: [fist, middle of the marshmallow] for each hand. This is what hits.
export function weaponLines(pose) {
  const bones = bossBones(pose),
    result = {};
  for (const side of ['r', 'l']) {
    const frame = bones['stick_' + side];
    result[side] = [frame.at, addVectors(frame.at, frame.y, BODY_SIZES.mallow)].map(list => list.map(x => x * BODY_SCALE));
  }
  return result;
}
// How far a pose asks a hand to be beyond the end of its arm. Zero for every move, or the sticks would not be where they are drawn.
export const attackStretch = pose => {
  const bones = bossBones(pose);
  return Math.max(
    ...['r', 'l'].map(side => len(sub(bones['stick_' + side].at, pointOnBone(boneFrame([0, pose.up, 0], 0, pose.spin, 0), pose[side])))),
  );
};

// ---------- sampling ----------
// far: how much further he goes in this attack than drawn, for one with backs; his feet go by it, see placeFeet in large-body.js.
const feet = new WeakMap();
export function bossPose(clip, time, far = 1) {
  const pose = posed(clip, time);
  pose.led = ruleShareAt(clip, time);
  pose.low = levelRuleCounts(clip);
  pose.rests = rightHandRests(clip);
  if (far === 1 || !clip.backs) return pose;
  let footing = feet.get(clip);
  if (!footing || footing.far !== far) feet.set(clip, (footing = { far, at: clip.treads(far) }));
  [pose.fr, pose.fl] = footing.at.map(footAt => footAt(time));
  return pose;
}
function posed(clip, time) {
  const keys = clip.keys,
    count = keys.length;
  if (time <= keys[0].t || count === 1) return copy(keys[0]);
  if (time >= keys[count - 1].t) return copy(keys[count - 1]);
  let i = 1;
  while (keys[i].t < time) i++;
  const earlier = keys[i - 2],
    before = keys[i - 1],
    after = keys[i],
    later = keys[i + 1],
    pose = {};
  for (const name in GUARD)
    pose[name] = Array.isArray(GUARD[name])
      ? GUARD[name].map((unused, index) => smoothBetween(time, earlier, before, after, later, key => key[name][index]))
      : smoothBetween(time, earlier, before, after, later, key => key[name]);
  pose.rd = unit(pose.rd);
  pose.ld = unit(pose.ld);
  return pose;
}
const copy = key => {
  const pose = {};
  for (const name in GUARD) pose[name] = Array.isArray(key[name]) ? [...key[name]] : key[name];
  pose.rd = unit(pose.rd);
  pose.ld = unit(pose.ld);
  return pose;
};
export const mixBossPoses = (from, to, share) => {
  const pose = {};
  for (const name in GUARD)
    pose[name] = Array.isArray(GUARD[name])
      ? GUARD[name].map((unused, index) => from[name][index] + (to[name][index] - from[name][index]) * share)
      : from[name] + (to[name] - from[name]) * share;
  pose.rd = unit(pose.rd);
  pose.ld = unit(pose.ld);
  return pose;
};
// Heavy steps. phase 0..1 is one step with each foot; f and s are -1..1, how much of it goes forwards and to the right.
export const STRIDE_LENGTH = { cycle: 1.3, speed: 2.6 };
export function bossWalk(phase, ahead, aside, strength) {
  const pose = copy(GUARD),
    foot = phaseNow => {
      phaseNow = ((phaseNow % 1) + 1) % 1;
      return phaseNow < 0.6
        ? [0.5 - phaseNow / 0.6, 0]
        : [-0.5 + (phaseNow - 0.6) / 0.4, Math.sin(((phaseNow - 0.6) / 0.4) * Math.PI) * 0.12];
    },
    stride = 0.36 * strength,
    right = foot(phase),
    left = foot(phase + 0.5),
    sway = Math.sin(phase * 2 * Math.PI);
  pose.fr = [0.17 + right[0] * stride * aside, right[1] * strength, 0.02 + right[0] * stride * ahead * 1.5];
  pose.fl = [-0.17 + left[0] * stride * aside, left[1] * strength, 0.02 + left[0] * stride * ahead * 1.5];
  pose.p = [0.04 * sway * strength, -0.05 + 0.025 * strength * Math.cos(phase * 4 * Math.PI), 0];
  pose.c = [6 + 4 * strength * Math.max(0, ahead), 8 * sway * strength, -4 * sway * strength];
  pose.turn = 0.35 * pose.c[1];
  pose.r = [0.48, 0.74 - 0.02 * sway * strength, 0.28 + 0.08 * sway * strength];
  pose.l = [-0.48, 0.74 + 0.02 * sway * strength, 0.28 - 0.08 * sway * strength];
  return pose;
}

// ---------- swings ----------
// Attacks are drawn as arcs, not as poses: each part of him has its own keys, so that hips start a blow, then the chest, the arm, and the
// marshmallow comes last.
// Tracks, each a list of [time, value...]. r, l: a stick and its arm: where the stick points [to the right of straight ahead, up] in
// degrees, more than 90 up is behind his head; then where the fist is from the shoulder,
// as his chest is turned: [to the right, up] in degrees and how far. both: the same for r and, mirrored, for l. body: chest [bend, turn,
// lean]; the hips follow its turn LEAD seconds earlier. hips: [right, up, forward].
// right, left: steps as [foot leaves, foot lands, x, z, height] seen from his middle when it lands: in between it stays where it is on the
// floor, whatever go and spin do.
// air: true: these are plain [time, right, up, forward] keys instead. after: the move this one comes out of, with its speed.
const LEAD = 0.09,
  HIPS = 0.55,
  FPS = 60,
  EASED = easeInOut;
const shoulder = (pose, sign) => {
  const [pitch, yaw, roll] = pose.c,
    body = BODY_SIZES,
    pelvis = boneFrame([pose.p[0], body.hip + pose.p[1], pose.p[2]], pitch * 0.35, pose.turn, roll * 0.4),
    chest = boneFrame(pointOnBone(pelvis, [0, body.spine - body.hip, 0]), pitch, yaw, roll);
  return { ...chest, at: pointOnBone(chest, [body.shoulder[0] * sign, body.shoulder[1] - body.spine, 0]) };
};
const STAND = (() => {
  const nextShoulder = shoulder(GUARD, 1),
    offset = sub(GUARD.r, nextShoulder.at),
    length = len(offset),
    value = [dot(offset, nextShoulder.x), dot(offset, nextShoulder.y), dot(offset, nextShoulder.z)],
    y = unit(GUARD.rd);
  return [
    Math.atan2(y[0], y[2]) / RADIANS_PER_DEGREE,
    Math.asin(y[1]) / RADIANS_PER_DEGREE,
    Math.atan2(value[0], value[2]) / RADIANS_PER_DEGREE,
    Math.asin(value[1] / length) / RADIANS_PER_DEGREE,
    length,
  ];
})();
const swap = ([side, up, out, high, far]) => [-side, up, -out, high, far];
const turnBack = (point, degrees, strength) => {
  const cos = Math.cos(degrees * RADIANS_PER_DEGREE),
    sin = Math.sin(degrees * RADIANS_PER_DEGREE) * strength;
  return [point[0] * cos - point[2] * sin, point[1], point[2] * cos + point[0] * sin];
};
function flow(move, swing) {
  const { total, turns = 0 } = move,
    start = swing.after?.pose,
    back = (rows, name) =>
      swing.after
        ? [
            ...swing.after.tracks[name]
              .filter(row => row[0] < swing.after.chain - 0.001)
              .slice(-2)
              .map(([time, ...values]) => [time - swing.after.chain, ...values]),
            [0, ...trackAt(swing.after.tracks[name], swing.after.chain)],
            ...rows,
          ]
        : null;
  const ends = (name, values, rows = swing[name] || []) => [...(back(rows, name) || [[0, ...values], ...rows]), [total, ...values]],
    plain = (rows = [], values) => [[0, values], ...rows, [total, values]],
    flipped = swing.both?.map(([time, ...values]) => [time, ...swap(values)]);
  const tracks = {
      r: ends('r', STAND, swing.r || swing.both),
      l: ends('l', swap(STAND), swing.l || flipped),
      body: ends('body', GUARD.c),
      hips: ends('hips', GUARD.p),
    },
    look = plain(swing.look, 0),
    up = plain(swing.up, 0),
    spin = [[0, 0], ...(swing.spin || []), [total, turns]];
  const turned0 = time => trackAt(spin, time)[0],
    go = time => (move.leap ? 0 : valueAlong(move.go, time) / BODY_SCALE),
    count = Math.round(total * FPS);
  const { pacing, treads } = placeFeet({
    m: move,
    turns,
    steps: [swing.right || [], swing.left || []],
    rest: [GUARD.fr, GUARD.fl],
    first: start ? [start.right, start.left] : [GUARD.fr, GUARD.fl],
    turned: turned0,
    scale: BODY_SCALE,
    high: 0.06,
  });
  const feet = ['right', 'left'].map((name, i) => {
    if (swing.air) {
      const rows = ends(name, i ? GUARD.fl : GUARD.fr);
      return time => trackAt(rows, time);
    }
    return pacing(i);
  });
  const pose = time => {
    const pose = {
      ...GUARD,
      t: +time.toFixed(4),
      p: trackAt(tracks.hips, time),
      c: trackAt(tracks.body, time),
      turn: trackAt(tracks.body, time + LEAD)[1] * HIPS * (start ? 1 : EASED(time / 0.12)),
      look: trackAt(look, time)[0],
      spin: turned0(time),
      up: trackAt(up, time)[0],
      fr: feet[0](time),
      fl: feet[1](time),
    };
    for (const [hand, sign] of [
      ['r', 1],
      ['l', -1],
    ]) {
      const [side, high, out, arm, far] = trackAt(tracks[hand], time),
        nextShoulder = shoulder(pose, sign);
      pose[hand + 'd'] = directionTo(side, high);
      pose[hand] = pointOnBone(
        nextShoulder,
        directionTo(out, arm).map(value => value * far),
      );
    }
    return pose;
  };
  return { keys: Array.from({ length: count + 1 }, (unused, i) => pose((i / count) * total)), tracks, treads, pose };
}

// His basic blows come at the times of every weapon of the class (weapon-classes.js); all his other attacks are his own and keep theirs.
// Clarence, 31 Dec 2026.
const share = playAtClassTimes('mallows', ENEMY_NUMBERS.toast);
// hits: when each blow can land and with what. by: r, l or both sticks; ring: also hits everyone standing within this many metres of him;
// Nothing else hits: no strip in front of him and no circle round him.
// go: how far he travels, in real metres, by time. aim: until when he still turns to the player. chain: from here the next move of a string
// can start.
const swat = share(
  {
    name: 'Swat',
    side: 'parryL',
    total: 1.45,
    aim: 0.55,
    chain: 0.92,
    ...HURT.swat,
    hits: [{ at: 0.68, end: 0.88, by: 'r', full: true }],
    go: [
      [0.45, 0],
      [0.78, 1.1],
    ],
    swing: {
      r: [
        [0.27, 108, 54, 48, 2, 0.46],
        [0.43, 140, 45, 62, 8, 0.5],
        [0.51, 133, 33, 60, 4, 0.52],
        [0.59, 106, 8, 48, -6, 0.54],
        [0.68, 66, -20, 32, -15, 0.54],
        [0.78, 3, -26, 14, -27, 0.43],
        [0.88, -61, -14, -12, -26, 0.32],
        [0.96, -90, 0, -21, -21, 0.31],
        [1.07, -106, 11, -26, -17, 0.31],
        [1.2, -94, 18, -18, -22, 0.33],
      ],
      l: [
        [0.43, -18, 46, -42, -34, 0.42],
        [0.62, -26, 42, -48, -34, 0.42],
        [0.8, -52, 54, -62, -36, 0.43],
        [0.94, -84, 64, -78, -30, 0.44],
        [1.1, -92, 66, -82, -28, 0.44],
        [1.24, -60, 54, -60, -34, 0.42],
      ],
      body: [
        [0.26, 0, -27, 4],
        [0.42, -4, -43, 6],
        [0.5, -3, -40, 5],
        [0.59, 1, -31, 3],
        [0.68, 6, -18, 1],
        [0.78, 14, 11, -3],
        [0.88, 16, 37, -5],
        [0.98, 15, 46, -6],
        [1.1, 13, 48, -5],
        [1.24, 10, 34, -3],
      ],
      hips: [
        [0.27, 0.03, -0.07, -0.05],
        [0.43, 0.05, -0.09, -0.06],
        [0.58, 0.02, -0.1, -0.02],
        [0.72, -0.01, -0.13, 0.05],
        [0.94, -0.02, -0.11, 0.05],
        [1.24, 0, -0.07, 0.01],
      ],
      left: [
        [0.36, 0.64, -0.17, 0.26],
        [1.0, 1.22, -0.17, -0.06],
      ],
      right: [
        [0.68, 0.9, 0.18, -0.08],
        [1.22, 1.42, 0.17, 0.08],
      ],
    },
  },
  'slash1',
);
// The same blow with the other stick, out of the end of the first.
const swat2 = share(
  {
    name: 'Back swat',
    side: 'parryR',
    total: 1.35,
    aim: 0.38,
    chain: 0.8,
    ...HURT.swat2,
    hits: [{ at: 0.52, end: 0.72, by: 'l', full: true }],
    go: [
      [0.3, 0],
      [0.62, 1.0],
    ],
    swing: {
      l: [
        [0.14, -108, 48, -52, 0, 0.46],
        [0.28, -140, 45, -62, 8, 0.5],
        [0.35, -133, 33, -60, 4, 0.52],
        [0.43, -106, 8, -48, -6, 0.54],
        [0.52, -68, -20, -32, -15, 0.54],
        [0.62, -3, -26, -14, -27, 0.43],
        [0.72, 62, -14, 12, -26, 0.32],
        [0.8, 90, 0, 21, -21, 0.31],
        [0.91, 106, 11, 26, -17, 0.31],
        [1.06, 92, 18, 18, -22, 0.33],
      ],
      r: [
        [0.1, -106, 18, -25, -18, 0.32],
        [0.24, -66, 36, 0, -24, 0.36],
        [0.38, -16, 44, 28, -32, 0.39],
        [0.54, 28, 42, 48, -34, 0.42],
        [0.66, 52, 54, 62, -36, 0.43],
        [0.8, 84, 64, 78, -30, 0.44],
        [0.95, 92, 66, 82, -28, 0.44],
        [1.1, 60, 54, 60, -34, 0.42],
      ],
      body: [
        [0.12, 11, 50, -6],
        [0.26, 0, 50, -6],
        [0.34, -1, 43, -5],
        [0.43, 2, 32, -3],
        [0.52, 6, 19, -1],
        [0.62, 14, -11, 3],
        [0.72, 16, -37, 5],
        [0.82, 15, -46, 6],
        [0.94, 13, -48, 5],
        [1.1, 10, -32, 3],
      ],
      hips: [
        [0.14, -0.04, -0.08, 0.01],
        [0.28, -0.05, -0.09, -0.05],
        [0.42, -0.02, -0.1, -0.02],
        [0.56, 0.01, -0.13, 0.05],
        [0.78, 0.02, -0.11, 0.05],
        [1.08, 0, -0.07, 0.01],
      ],
      right: [
        [0.2, 0.48, 0.18, 0.26],
        [1.08, 1.3, 0.17, 0.08],
      ],
      left: [[0.54, 0.76, -0.18, -0.08]],
    },
  },
  'slash2',
);
// Both sticks from far behind his head. They stay on the ground for a moment.
const smash = {
  name: 'Double smash',
  side: 'parryL',
  heavy: true,
  slam: true,
  total: 2.0,
  aim: 0.6,
  ...HURT.smash,
  hits: [{ at: 0.84, end: 0.94, by: 'both' }],
  go: [
    [0.6, 0],
    [0.86, 1.2],
  ],
  swing: {
    both: [
      [0.26, -2, 98, 42, 44, 0.51],
      [0.44, -5, 128, 40, 60, 0.54],
      [0.53, -5, 133, 38, 62, 0.55],
      [0.6, -5, 126, 35, 60, 0.55],
      [0.67, -4, 101, 28, 52, 0.53],
      [0.74, -5, 63, 16, 38, 0.49],
      [0.81, -8, 18, 3, 22, 0.375],
      [0.865, -9, -17, -5, 7, 0.355],
      [0.905, -9, -31, -7, 1, 0.41],
      [1.02, -8.5, -25, -7, 4, 0.42],
      [1.18, -9, -31, -7, 0, 0.41],
      [1.42, -9, -30, -7, 0, 0.41],
      [1.62, 2, 0, 8, -14, 0.41],
    ],
    body: [
      [0.26, -5, 0, 0],
      [0.44, -13, 0, 0],
      [0.6, -20, 0, 0],
      [0.7, -8, 0, 0],
      [0.8, 14, 0, 0],
      [0.9, 33, 0, 0],
      [1.04, 28, 0, 0],
      [1.2, 31, 0, 0],
      [1.44, 30, 0, 0],
      [1.7, 16, 0, 0],
    ],
    hips: [
      [0.26, 0, -0.07, -0.03],
      [0.5, 0, 0.005, -0.06],
      [0.62, 0, 0.01, -0.06],
      [0.72, 0, -0.03, 0],
      [0.82, 0, -0.11, 0.05],
      [0.91, 0, -0.18, 0.06],
      [1.05, 0, -0.145, 0.06],
      [1.22, 0, -0.165, 0.05],
      [1.44, 0, -0.16, 0.05],
      [1.72, 0, -0.09, 0.01],
    ],
    right: [
      [0.61, 0.8, 0.18, 0.26, 0.1],
      [1.44, 1.66, 0.17, 0.08],
    ],
    left: [
      [0.86, 1.08, -0.17, -0.14],
      [1.7, 1.92, -0.17, -0.06],
    ],
  },
};
// Four quick knocks, right, left, right, then both: the drum solo. Every knock is a step.
const drum = {
  name: 'Drum solo',
  side: 'parryL',
  slam: true,
  total: 2.55,
  aim: 1.55,
  ...HURT.drum,
  hits: [
    { at: 0.7, end: 0.8, by: 'r' },
    { at: 1.02, end: 1.12, by: 'l', side: 'parryR' },
    { at: 1.34, end: 1.44, by: 'r' },
    { at: 1.78, end: 1.88, by: 'both', ...HURT.drum_2, heavy: true },
  ],
  go: [
    [0.45, 0],
    [0.72, 1.1],
  ],
  swing: {
    r: [
      [0.28, -2, 92, 26, 34, 0.51],
      [0.42, -5, 112, 20, 46, 0.53],
      [0.5, -5, 112, 19, 45, 0.53],
      [0.57, -5, 94, 17, 38, 0.52],
      [0.64, -6, 48, 15, 20, 0.5],
      [0.7, -11, 2, 13, 0, 0.47],
      [0.75, -12, -27, 11, -13, 0.45],
      [0.82, -11, -16, 14, -10, 0.44],
      [0.94, -4, 34, 27, 16, 0.45],
      [1.07, -5, 82, 32, 40, 0.5],
      [1.14, -5, 88, 30, 42, 0.51],
      [1.21, -5, 74, 24, 34, 0.51],
      [1.28, -6, 36, 17, 16, 0.49],
      [1.34, -11, 0, 13, 0, 0.47],
      [1.39, -12, -27, 11, -13, 0.45],
      [1.45, -11, -14, 14, -8, 0.45],
      [1.54, -6, 44, 24, 22, 0.49],
      [1.61, -6, 72, 26, 38, 0.51],
      [1.66, -6, 72, 24, 38, 0.51],
      [1.72, -6, 42, 14, 28, 0.48],
      [1.78, -6, 0, 2, 14, 0.43],
      [1.83, -9, -27, -7, 7, 0.4],
      [1.94, -9, -21, -5, 9, 0.41],
      [2.1, -9, -26, -7, 6, 0.4],
      [2.28, 6, 8, 12, -16, 0.41],
    ],
    l: [
      [0.32, 4, 90, -34, 40, 0.5],
      [0.48, 5, 108, -43, 56, 0.47],
      [0.68, 5, 112, -46, 58, 0.47],
      [0.8, 5, 110, -38, 54, 0.49],
      [0.88, 5, 94, -28, 42, 0.51],
      [0.96, 6, 44, -17, 18, 0.5],
      [1.02, 11, 0, -13, 0, 0.47],
      [1.07, 12, -27, -11, -13, 0.45],
      [1.14, 11, -16, -14, -10, 0.44],
      [1.27, 4, 36, -27, 16, 0.45],
      [1.43, 5, 84, -32, 40, 0.5],
      [1.58, 6, 92, -27, 42, 0.51],
      [1.65, 6, 78, -24, 40, 0.51],
      [1.72, 6, 43, -14, 28, 0.48],
      [1.78, 6, 0, -2, 14, 0.43],
      [1.83, 9, -27, 7, 7, 0.4],
      [1.94, 9, -21, 5, 9, 0.41],
      [2.1, 9, -26, 7, 6, 0.4],
      [2.28, -6, 8, -12, -16, 0.41],
    ],
    body: [
      [0.3, -5, -9, 0],
      [0.48, -7, -15, 0],
      [0.57, -4, -11, 0],
      [0.66, 8, 3, 0],
      [0.76, 18, 15, 0],
      [0.83, 15, 16, 0],
      [0.93, 6, 8, 0],
      [1.0, 12, -5, 0],
      [1.08, 18, -14, 0],
      [1.15, 15, -15, 0],
      [1.25, 6, -7, 0],
      [1.32, 12, 5, 0],
      [1.4, 18, 14, 0],
      [1.47, 13, 13, 0],
      [1.6, -6, 3, 0],
      [1.67, -7, 1, 0],
      [1.76, 10, 0, 0],
      [1.85, 28, 0, 0],
      [1.96, 24, 0, 0],
      [2.12, 27, 0, 0],
      [2.32, 14, 0, 0],
    ],
    hips: [
      [0.3, 0, -0.05, -0.02],
      [0.5, 0, -0.02, -0.03],
      [0.76, 0.02, -0.09, 0.03],
      [0.92, 0.01, -0.06, 0.02],
      [1.08, -0.02, -0.09, 0.03],
      [1.24, -0.01, -0.06, 0.02],
      [1.4, 0.02, -0.09, 0.03],
      [1.6, 0, 0.005, -0.04],
      [1.68, 0, 0.005, -0.04],
      [1.85, 0, -0.15, 0.05],
      [1.97, 0, -0.12, 0.05],
      [2.12, 0, -0.14, 0.05],
      [2.34, 0, -0.08, 0.01],
    ],
    left: [
      [0.44, 0.7, -0.17, 0.12],
      [1.1, 1.33, -0.17, 0.14],
      [1.88, 2.08, -0.17, -0.12],
      [2.36, 2.52, -0.17, -0.06, 0.04],
    ],
    right: [
      [0.78, 1.02, 0.17, 0.16],
      [1.52, 1.77, 0.18, 0.24, 0.1],
      [2.12, 2.34, 0.17, 0.08],
    ],
  },
};
// A long thrust. He bounds after his own stick.
const poke = {
  name: 'Toasting poke',
  side: 'parryL',
  total: 1.65,
  aim: 0.62,
  ...HURT.poke,
  hits: [{ at: 0.8, end: 0.94, by: 'r' }],
  go: [
    [0.62, 0],
    [0.84, 2.4],
  ],
  swing: {
    r: [
      [0.32, 4, 8, 34, -25, 0.32],
      [0.52, 1, 0, 30, -19, 0.29],
      [0.6, 1, -1, 29, -17, 0.29],
      [0.7, 0, -10, 24, -6, 0.33],
      [0.8, -5, -24, 20, 6, 0.4],
      [0.9, -7, -27, 27, 8, 0.4],
      [0.98, -7, -27, 31, 8, 0.405],
      [1.14, -5, -22, 28, 3, 0.41],
      [1.36, 6, 8, 28, -18, 0.4],
    ],
    l: [
      [0.32, -24, 44, -54, -24, 0.33],
      [0.56, -26, 44, -66, -18, 0.32],
      [0.7, -50, 46, -74, -16, 0.33],
      [0.84, -104, 40, -80, -15, 0.34],
      [0.98, -126, 32, -68, -10, 0.33],
      [1.16, -116, 34, -66, -14, 0.34],
      [1.38, -50, 42, -46, -30, 0.39],
    ],
    body: [
      [0.3, 4, -28, 2],
      [0.5, 3, -41, 3],
      [0.58, 4, -38, 3],
      [0.68, 8, -20, 1],
      [0.8, 15, 10, -1],
      [0.9, 18, 31, -2],
      [1.0, 18, 37, -2],
      [1.16, 16, 33, -2],
      [1.4, 10, 12, 0],
    ],
    hips: [
      [0.32, 0.02, -0.08, -0.06],
      [0.54, 0.03, -0.11, -0.09],
      [0.66, 0.01, -0.11, -0.05],
      [0.8, 0, -0.14, 0.07],
      [0.92, 0, -0.155, 0.1],
      [1.16, 0, -0.14, 0.08],
      [1.42, 0, -0.08, 0.02],
    ],
    right: [
      [0.12, 0.34, 0.19, -0.14],
      [0.6, 0.8, 0.17, 0.34, 0.08],
      [1.16, 1.38, 0.17, 0.08],
    ],
    left: [
      [0.64, 0.88, -0.17, -0.2, 0.08],
      [1.38, 1.58, -0.17, -0.06],
    ],
  },
};
// Clarence, 30 Dec 2026: "make his 2 marshmallows touch to complete the attack". Whoever stands in front of him is hit when they close, not
// before. Beside him the sticks hit on their way.
// Clarence, 31 Dec 2026: "make the marshmallows bounce back a bit after hitting together to simulate impact". They spring apart, his chest
// goes back with them, and swing once more before he lowers them.
const clap = {
  name: 'Sandwich',
  side: 'parryL',
  heavy: true,
  total: 1.75,
  aim: 0.58,
  ...HURT.clap,
  hits: [{ at: 0.72, end: 0.92, by: 'both' }],
  go: [
    [0.52, 0],
    [0.8, 0.9],
  ],
  swing: {
    both: [
      [0.26, 82, 24, 66, -4, 0.53],
      [0.44, 110, 25, 80, 4, 0.55],
      [0.52, 111, 22, 80, 4, 0.55],
      [0.6, 96, 4, 74, -3, 0.55],
      [0.66, 74, -12, 64, -9, 0.55],
      [0.72, 46, -21, 48, -13, 0.54],
      [0.79, 14, -25, 18, -11, 0.49],
      [0.86, -9, -25, -6.6, -9, 0.47],
      [0.89, -8.6, -24.5, -6.4, -9, 0.47],
      [0.98, -2, -20, -1, -11, 0.46],
      [1.07, -1, -19, 0, -12, 0.46],
      [1.17, -5, -22, -4, -12, 0.46],
      [1.27, -3, -19, -2, -14, 0.46],
      [1.44, 10, 6, 18, -22, 0.44],
    ],
    body: [
      [0.26, -5, 0, 0],
      [0.48, -12, 0, 0],
      [0.57, -9, 0, 0],
      [0.66, 1, 0, 0],
      [0.75, 12, 0, 0],
      [0.87, 21, 0, 0],
      [1.02, 9, 0, 0],
      [1.18, 14, 0, 0],
      [1.45, 12, 0, 0],
    ],
    hips: [
      [0.26, 0, -0.05, -0.03],
      [0.5, 0, -0.015, -0.06],
      [0.6, 0, -0.04, -0.03],
      [0.74, 0, -0.1, 0.03],
      [0.87, 0, -0.135, 0.06],
      [1.02, 0, -0.09, 0.01],
      [1.2, 0, -0.115, 0.03],
      [1.45, 0, -0.07, 0.01],
    ],
    right: [
      [0.46, 0.72, 0.17, 0.22, 0.08],
      [1.18, 1.38, 0.17, 0.08],
    ],
    left: [
      [0.8, 1.02, -0.17, -0.12],
      [1.44, 1.62, -0.17, -0.06, 0.04],
    ],
  },
};
// Turns round on the spot with one stick out, for someone behind him: one foot opens, the body turns over it, the other foot swings round.
// He ends up facing the other way.
const behind = {
  name: 'Look behind you',
  side: 'parryL',
  total: 1.6,
  aim: 0,
  turns: -180,
  ...HURT.behind,
  hits: [{ at: 0.62, end: 0.92, by: 'r' }],
  go: [
    [0, 0],
    [1, 0],
  ],
  swing: {
    r: [
      [0.2, -14, 28, 22, -24, 0.37],
      [0.34, -46, 12, 12, -15, 0.32],
      [0.42, -46, 6, 12, -14, 0.32],
      [0.52, -20, -9, 24, -13, 0.38],
      [0.62, 12, -20, 34, -11, 0.46],
      [0.76, 50, -22, 41, -12, 0.47],
      [0.92, 72, -21, 46, -13, 0.48],
      [1.04, 90, -13, 52, -12, 0.48],
      [1.16, 95, -5, 54, -13, 0.48],
      [1.32, 72, 12, 46, -22, 0.45],
    ],
    l: [
      [0.36, -16, 40, -8, -28, 0.5],
      [0.6, -46, 22, -60, -34, 0.4],
      [0.9, -74, 12, -88, -34, 0.4],
      [1.1, -66, 20, -78, -36, 0.4],
    ],
    body: [
      [0.2, 4, 20, -2],
      [0.34, 2, 33, -4],
      [0.44, 4, 26, -3],
      [0.62, 9, 3, 1],
      [0.78, 11, -17, 4],
      [0.94, 10, -28, 5],
      [1.08, 9, -30, 4],
      [1.3, 8, -15, 2],
    ],
    hips: [
      [0.32, -0.03, -0.09, 0],
      [0.6, 0, -0.11, 0],
      [0.92, 0.02, -0.11, 0.02],
      [1.25, 0, -0.07, 0],
    ],
    look: [
      [0.22, -8],
      [0.6, 0],
    ],
    spin: [
      [0.22, 4],
      [0.36, 6],
      [0.5, -6],
      [0.62, -34],
      [0.76, -98],
      [0.9, -156],
      [1.02, -181],
      [1.12, -185],
      [1.3, -180],
    ],
    right: [
      [0.18, 0.42, 0.21, -0.08],
      [0.7, 0.92, 0.2, 0.02],
      [1.36, 1.54, 0.17, 0.08, 0.04],
    ],
    left: [
      [0.46, 0.74, -0.21, 0.06],
      [1.12, 1.34, -0.17, -0.06],
    ],
  },
};
// Can't be parried: he leaps at the player and lands belly and sticks first. leap: [how far back, how far forward, how far in front of him
// the marshmallows come down]: he jumps so far that both come down on the player, and hops back for someone close.
const flop = {
  name: 'Cannonball',
  side: 'parryL',
  heavy: true,
  slam: true,
  leap: [-2.9, 6.2, 4.1],
  total: 2.45,
  aim: 0.6,
  ...HURT.flop,
  hits: [{ at: 1.2, end: 1.28, by: 'both', ring: 3.6, low: 0.5 }],
  go: [
    [0.62, 0],
    [1.18, 1],
  ],
  swing: {
    air: true,
    both: [
      [0.24, -6, 104, 66, -14, 0.48],
      [0.42, -16, 166, 126, -42, 0.51],
      [0.55, -18, 176, 136, -43, 0.52],
      [0.62, -20, 160, 112, -22, 0.51],
      [0.72, -20, 128, 66, 30, 0.48],
      [0.82, -12, 116, 48, 56, 0.49],
      [0.9, -9, 117, 45, 60, 0.5],
      [0.97, -6, 109, 42, 58, 0.5],
      [1.04, -4, 84, 30, 48, 0.48],
      [1.12, -6, 41, 14, 27, 0.43],
      [1.2, -9, -13, 0, 2, 0.38],
      [1.235, -9, -31, -4, -3, 0.37],
      [1.36, -9, -25, -4, 1, 0.37],
      [1.54, -9, -31, -4, -1, 0.36],
      [1.8, -9, -30, -4, -1, 0.36],
      [2.08, 16, 2, 26, -22, 0.36],
    ],
    body: [
      [0.24, 15, 0, 0],
      [0.44, 25, 0, 0],
      [0.57, 28, 0, 0],
      [0.68, 6, 0, 0],
      [0.82, -10, 0, 0],
      [0.95, -13, 0, 0],
      [1.06, -3, 0, 0],
      [1.2, 27, 0, 0],
      [1.26, 34, 0, 0],
      [1.4, 29, 0, 0],
      [1.6, 32, 0, 0],
      [1.8, 31, 0, 0],
      [2.12, 16, 0, 0],
    ],
    hips: [
      [0.24, 0, -0.12, -0.02],
      [0.44, 0, -0.2, -0.04],
      [0.57, 0, -0.23, -0.04],
      [0.67, 0, -0.06, 0],
      [0.76, 0, 0.02, 0],
      [1.08, 0, 0.02, 0],
      [1.17, 0, -0.09, 0.03],
      [1.25, 0, -0.24, 0.05],
      [1.4, 0, -0.19, 0.04],
      [1.6, 0, -0.215, 0.04],
      [1.8, 0, -0.21, 0.04],
      [2.14, 0, -0.1, 0.01],
    ],
    up: [
      [0.62, 0],
      ...Array.from({ length: 11 }, (unused, i) => {
        const share = (i + 1) / 12;
        return [0.62 + 0.58 * share, 0.95 * 4 * share * (1 - share)];
      }),
      [1.2, 0],
    ],
    right: [
      [0.62, ...GUARD.fr],
      [0.76, 0.18, 0.12, -0.02],
      [0.92, 0.2, 0.22, 0.02],
      [1.08, 0.2, 0.18, 0.1],
      [1.18, 0.2, 0.03, 0.16],
      [1.205, 0.2, 0, 0.16],
      [2.1, 0.2, 0, 0.16],
      [2.2, 0.185, 0.04, 0.12],
      [2.3, ...GUARD.fr],
    ],
    left: [
      [0.62, ...GUARD.fl],
      [0.76, -0.18, 0.12, -0.16],
      [0.92, -0.2, 0.22, -0.12],
      [1.08, -0.2, 0.16, -0.11],
      [1.18, -0.2, 0.03, -0.1],
      [1.205, -0.2, 0, -0.1],
      [1.84, -0.2, 0, -0.1],
      [1.94, -0.185, 0.04, -0.08],
      [2.04, ...GUARD.fl],
    ],
  },
};
// Can't be parried: three turns with both sticks out and his arms low, so that the sticks pass at the height of the players' chests from
// his legs outwards. Hits everything around him, on every side. Then he staggers, dizzy.
const whirl = (first, side) =>
  Array.from({ length: 6 }, (unused, i) => {
    const start = 0.98 + (2 * i + first) * 0.145,
      value = turnBack([side * 0.19, 0, -side * 0.02], -38, 1);
    return [start, start + 0.145, value[0], value[2], 0.05];
  });
const spin = {
  name: 'Campfire spin',
  side: 'parryL',
  heavy: true,
  total: 3.6,
  aim: 0.8,
  turns: -1080,
  keeps: true,
  follows: 1.2,
  run: 1.56,
  dizzy: [2.75, 3.45],
  ...HURT.spin,
  hits: [0, 1, 2].map(i => ({ at: 1.1 + i * 0.5, end: 1.59 + i * 0.5, by: 'both' })),
  go: [
    [1.0, 0],
    [2.6, 2.6],
  ],
  swing: {
    r: [
      [0.36, -30, 16, 29, -13, 0.36],
      [0.7, -46, 9, 30, -9, 0.32],
      [0.8, -32, 5, 34, -9, 0.34],
      [0.94, 20, -9, 52, -11, 0.42],
      [1.08, 72, -11, 70, -44, 0.48],
      [1.26, 93, -12, 79, -47, 0.49],
      [2.46, 93, -12, 79, -47, 0.49],
      [2.7, 70, -20, 62, -30, 0.45],
      [2.92, 44, -29, 44, -18, 0.42],
      [3.14, 52, -28, 64, -34, 0.46],
      [3.34, 36, 4, 46, -36, 0.43],
    ],
    l: [
      [0.36, -104, 16, -90, -12, 0.39],
      [0.72, -124, 9, -90, -4, 0.37],
      [0.86, -122, 2, -94, -6, 0.4],
      [1.0, -104, -10, -102, -34, 0.47],
      [1.12, -90, -12, -107, -47, 0.51],
      [1.28, -86, -12, -107, -47, 0.51],
      [2.46, -86, -12, -107, -47, 0.51],
      [2.7, -98, -20, -104, -32, 0.5],
      [2.94, -86, -28, -80, -34, 0.46],
      [3.16, -62, -28, -55, -34, 0.4],
      [3.36, -32, 6, -40, -36, 0.41],
    ],
    body: [
      [0.36, 8, 17, -2],
      [0.7, 9, 28, -3],
      [0.84, 8, 20, -2],
      [1.04, 5, 0, 1],
      [1.26, 2, -6, 4],
      [2.4, 2, -6, 4],
      [2.66, 8, -16, 7],
      [2.9, 13, -8, -3],
      [3.14, 14, 8, -8],
      [3.36, 9, 4, -2],
    ],
    hips: [
      [0.36, 0, -0.12, 0],
      [0.76, 0, -0.17, 0],
      [1.06, 0, -0.09, 0],
      [2.4, 0, -0.08, 0],
      [2.64, 0.05, -0.09, 0.01],
      [2.9, 0.03, -0.12, 0.01],
      [3.14, -0.05, -0.12, 0.02],
      [3.36, -0.01, -0.07, 0],
    ],
    spin: [
      [0.36, 26],
      [0.7, 46],
      [0.84, 36],
      [0.98, -6],
      [1.1, -62],
      [1.28, -164],
      [1.8, -484],
      [2.34, -816],
      [2.54, -928],
      [2.7, -1002],
      [2.86, -1060],
      [3.0, -1090],
      [3.12, -1096],
      [3.36, -1080],
    ],
    right: [...whirl(0, 1), [2.74, 2.96, 0.23, 0.1], [3.18, 3.38, 0.17, 0.08]],
    left: [...whirl(1, -1), [2.96, 3.16, -0.19, -0.08], [3.4, 3.56, -0.17, -0.06, 0.04]],
  },
};

const ready = {},
  drawn = ({ swing, ...move }, mirrored) => {
    if (move.id === 'swat2') {
      const pose = ready.swat.pose(swat.chain);
      swing = { ...swing, after: { tracks: ready.swat.tracks, chain: swat.chain, pose: { right: pose.fr, left: pose.fl } } };
    }
    const fighter = (ready[move.id] = flow(move, swing));
    return mirrored
      ? other({
          ...move,
          keys: fighter.keys,
          treads: far => {
            const [right, left] = fighter.treads(far);
            return [left, right].map(footAt => time => flip(footAt(time)));
          },
        })
      : { ...move, keys: fighter.keys, treads: fighter.treads };
  };

// Clarence, 30 Dec 2026: "Hold the double smash for longer and make it a yellow attack". It lands after 1.44 s instead of .82; meanwhile he
// leans further and further back.
// Clarence, 31 Dec 2026: "the marshmellows should both aim at the player model coming in a bit". So he judges his distance: he steps back
// from someone too close while he lifts them, or further up to someone far off, and both come down on the player. backs: when he may step
// back, in seconds, and HIT_PLACES where they land.
// The same for his other blows, from the plan "Fair hits for every attack", approved by Clarence, 31 Dec 2026. The drum solo and the
// sandwich begin .22 s later, so that he has the time to step back.
// And for the rest, Clarence, 31 Dec 2026: "he should be aiming to hit the player with his marshmallows … it should apply to all his
// attacks". The first three times are how soon after the start he may step back in the two swats and the spin.
const BACKS = {
  swat: [0.04, 0.42],
  swat2: [0.02, 0.34],
  spin: [0.36, 1.0],
  smash: [0.24, 1.02],
  drum: [0.1, 0.66],
  poke: [0.08, 0.6],
  clap: [0.1, 0.72],
  behind: [0.08, 0.56],
  behindL: [0.08, 0.56],
};
export const BOSS_MOVES = Object.fromEntries(
  Object.entries({
    swat,
    swat2,
    smash: retimeMove(smash, [
      [0.44, 0.52],
      [0.6, 1.22],
      [0.82, 1.44],
    ]),
    drum: retimeMove(drum, [
      [0.42, 0.5],
      [0.5, 0.72],
      [0.7, 0.92],
    ]),
    poke,
    clap: retimeMove(clap, [
      [0.44, 0.54],
      [0.52, 0.74],
      [0.72, 0.94],
    ]),
    behind,
    behindL: behind,
    flop,
    spin,
  })
    .map(([name, move]) => [name, drawn({ ...move, id: name, ...(BACKS[name] && { backs: [...BACKS[name], 1] }) }, name === 'behindL')])
    .map(([name, move]) => [
      name,
      {
        ...move,
        hits: move.hits.map(hit => ({
          damage: move.damage,
          posture: move.posture,
          heavy: !!move.heavy,
          side: move.side,
          tall: 1.7,
          ...hit,
        })),
        turns: name === 'behindL' ? 180 : move.turns || 0,
      },
    ]),
);
// Where the marshmallow of the first blow is, or the middle between both; two that come in from the sides land when they are close
// together.
export const HIT_PLACES = hitsOfMoves(
  Object.entries(BOSS_MOVES).filter(([, bossMove]) => bossMove.backs),
  (move, time) => {
    const sticks = weaponLines(bossPose(move, time)),
      by = move.hits[0].by;
    return by === 'both' && !move.turns
      ? [Math.max(0, (sticks.r[1][0] - sticks.l[1][0]) / 2 - 0.6), sticks.r[1][1], sticks.r[1][2]]
      : sticks[by === 'both' ? 'l' : by][1];
  },
);
// these two come round from the side and touch the player a little before they are straight ahead, where they reach further
for (const name of ['swat', 'swat2']) HIT_PLACES[name].reach += 0.15;
for (const name in HIT_PLACES) BOSS_MOVES[name].backs[2] = HIT_PLACES[name].share;

const fill = move => {
  let last = { ...GUARD };
  for (const key of move.keys) {
    key.turn ??= (key.c || last.c)[1] * 0.35;
    for (const name in GUARD) if (!(name in key)) key[name] = last[name];
    last = key;
  }
  return move;
};

const KNEELING = { p: [0, -0.3, 0.02], fr: [0.18, 0, 0.22], fl: [-0.17, 0.03, -0.3] };
// A clip with a track for every part, as in the swings above.
const played = (total, tracks) => {
  const count = Math.round(total * FPS);
  return {
    total,
    keys: Array.from({ length: count + 1 }, (unused, i) => {
      const time = (i / count) * total,
        pose = { ...GUARD, t: +time.toFixed(4) };
      for (const name in tracks) {
        const value = trackAt(tracks[name], time);
        pose[name] = Array.isArray(GUARD[name]) ? value : value[0];
      }
      pose.turn = trackAt(tracks.c, time + LEAD)[1] * HIPS * EASED(time / 0.12);
      for (const [side, sign] of [
        ['r', 1],
        ['l', -1],
      ]) {
        const at = shoulder(pose, sign).at,
          offset = sub(pose[side], at),
          length = len(offset),
          far = BODY_SIZES.upper + BODY_SIZES.fore - 0.01;
        if (length > far) pose[side] = addVectors(at, offset, far / length);
      }
      return pose;
    }),
  };
};
export const BOSS_CLIPS = Object.fromEntries(
  Object.entries({
    guard: { total: 1, keys: [{ t: 0, ...GUARD }] },
    // thrown back by a parry, stretched to as long as he is locked
    recoil: {
      total: 0.85,
      keys: [
        { t: 0, ...GUARD },
        {
          t: 0.12,
          c: [-20, -14, 0],
          p: [0, -0.04, -0.1],
          r: [0.66, 1.36, -0.02],
          rd: [0.4, 0.86, -0.32],
          l: [-0.66, 1.18, 0.04],
          ld: [-0.55, 0.8, -0.2],
          fr: [0.18, 0.06, -0.1],
          fl: [-0.18, 0, -0.28],
        },
        {
          t: 0.55,
          c: [-14, -8, 0],
          p: [0, -0.06, -0.1],
          r: [0.66, 1.1, 0.08],
          rd: [0.5, 0.78, 0.1],
          l: [-0.64, 1.0, 0.1],
          ld: [-0.55, 0.76, 0.1],
          fr: [0.18, 0, -0.12],
          fl: [-0.18, 0, -0.3],
        },
        { t: 0.85, ...GUARD },
      ],
    },
    // on one knee after a posture break, holding himself up on both sticks
    stagger: {
      total: 3.0,
      keys: [
        { t: 0, ...GUARD, c: [-16, 10, 0] },
        {
          t: 0.35,
          ...KNEELING,
          c: [20, 6, 3],
          r: [0.44, 0.58, 0.34],
          rd: [0.18, -0.5, 0.84],
          l: [-0.46, 0.58, 0.28],
          ld: [-0.2, -0.5, 0.84],
          look: 14,
        },
        {
          t: 1.2,
          ...KNEELING,
          c: [26, -3, -3],
          r: [0.44, 0.56, 0.34],
          rd: [0.18, -0.48, 0.85],
          l: [-0.46, 0.56, 0.28],
          ld: [-0.2, -0.48, 0.85],
          look: 20,
        },
        { t: 2.0, ...KNEELING, c: [23, 4, 2], look: 17 },
        { t: 2.55, ...KNEELING, c: [26, 0, 0], look: 20 },
        { t: 3.0, ...GUARD },
      ],
    },
    // a critical strike lands: for 0.35 s the weapon is still in him. He folds over it and is dragged along (boss-view.js adds the pull of
    // each weapon), then it is torn out and he topples back, his sticks flying up, and catches himself with two steps
    struck: played(1.5, {
      c: [
        [0, 26, 0, 0],
        [0.12, 32, -2, 1],
        [0.26, 37, -4, 2],
        [0.35, 36, -5, 2],
        [0.41, 24, -8, 3],
        [0.48, 2, -13, 5],
        [0.57, -16, -17, 6],
        [0.68, -23, -15, 5],
        [0.8, -19, -8, 0],
        [0.94, -8, 2, -4],
        [1.08, 3, 5, -4],
        [1.26, 9, 1, -1],
        [1.5, 6, 0, 0],
      ],
      p: [
        [0, 0, -0.3, 0.02],
        [0.14, 0, -0.33, 0.05],
        [0.3, 0, -0.34, 0.08],
        [0.36, 0, -0.33, 0.08],
        [0.46, 0, -0.24, 0],
        [0.57, 0, -0.17, -0.09],
        [0.7, 0, -0.15, -0.13],
        [0.82, 0, -0.13, -0.13],
        [1.0, -0.02, -0.11, -0.12],
        [1.22, 0, -0.08, -0.04],
        [1.5, 0, -0.04, 0],
      ],
      look: [
        [0, 20],
        [0.14, 28],
        [0.34, 30],
        [0.44, 12],
        [0.55, -14],
        [0.68, -26],
        [0.82, -16],
        [1.0, -2],
        [1.2, 6],
        [1.5, 0],
      ],
      r: [
        [0, 0.44, 0.56, 0.34],
        [0.18, 0.43, 0.52, 0.4],
        [0.35, 0.44, 0.52, 0.42],
        [0.44, 0.56, 0.7, 0.44],
        [0.52, 0.67, 1.0, 0.32],
        [0.61, 0.7, 1.26, 0.1],
        [0.72, 0.68, 1.34, -0.04],
        [0.86, 0.7, 1.22, -0.06],
        [1.04, 0.66, 0.98, 0.1],
        [1.26, 0.52, 0.78, 0.26],
        [1.5, 0.46, 0.74, 0.3],
      ],
      rd: [
        [0, 0.18, -0.48, 0.85],
        [0.18, 0.16, -0.46, 0.87],
        [0.35, 0.18, -0.44, 0.87],
        [0.44, 0.4, -0.1, 0.9],
        [0.52, 0.55, 0.45, 0.7],
        [0.6, 0.52, 0.82, 0.22],
        [0.72, 0.44, 0.84, -0.32],
        [0.88, 0.52, 0.8, -0.28],
        [1.06, 0.5, 0.8, 0.3],
        [1.28, 0.3, 0.64, 0.7],
        [1.5, 0.22, 0.62, 0.75],
      ],
      l: [
        [0, -0.46, 0.56, 0.28],
        [0.18, -0.45, 0.52, 0.36],
        [0.35, -0.45, 0.52, 0.38],
        [0.46, -0.58, 0.72, 0.38],
        [0.55, -0.68, 1.0, 0.24],
        [0.65, -0.7, 1.18, 0.06],
        [0.78, -0.7, 1.16, -0.04],
        [0.94, -0.7, 1.0, 0.04],
        [1.12, -0.6, 0.84, 0.16],
        [1.32, -0.48, 0.75, 0.28],
        [1.5, -0.46, 0.74, 0.3],
      ],
      ld: [
        [0, -0.2, -0.48, 0.85],
        [0.18, -0.18, -0.46, 0.87],
        [0.35, -0.2, -0.44, 0.87],
        [0.46, -0.45, -0.05, 0.89],
        [0.55, -0.62, 0.45, 0.64],
        [0.65, -0.62, 0.76, 0.2],
        [0.78, -0.58, 0.8, -0.18],
        [0.96, -0.62, 0.76, -0.05],
        [1.14, -0.5, 0.74, 0.42],
        [1.34, -0.28, 0.64, 0.72],
        [1.5, -0.22, 0.62, 0.75],
      ],
      fl: [
        [0, -0.17, 0.03, -0.3],
        [0.4, -0.17, 0.03, -0.3],
        [0.49, -0.18, 0.08, -0.36],
        [0.6, -0.19, 0, -0.42],
        [1.12, -0.19, 0, -0.42],
        [1.22, -0.18, 0.07, -0.24],
        [1.33, -0.17, 0, -0.06],
      ],
      fr: [
        [0, 0.18, 0, 0.22],
        [0.62, 0.18, 0, 0.22],
        [0.73, 0.18, 0.08, 0.04],
        [0.84, 0.18, 0, -0.12],
        [1.32, 0.18, 0, -0.12],
        [1.41, 0.175, 0.05, -0.02],
        [1.5, 0.17, 0, 0.08],
      ],
    }),
    // half his health gone: he hunches up shaking, then throws both sticks into the air and roars (burst), and stays that way for a moment
    ignite: {
      total: 2.4,
      burst: 0.75,
      keys: [
        { t: 0, ...GUARD },
        {
          t: 0.3,
          c: [24, 0, 0],
          p: [0, -0.17, -0.03],
          r: [0.4, 0.66, 0.44],
          rd: [-0.45, 0.55, 0.7],
          l: [-0.4, 0.66, 0.44],
          ld: [0.45, 0.55, 0.7],
          look: 16,
        },
        { t: 0.42, c: [26, -5, 2], p: [0, -0.18, -0.03], look: 18 },
        { t: 0.52, c: [26, 5, -2], p: [0, -0.18, -0.03], look: 18 },
        {
          t: 0.6,
          c: [27, 0, 0],
          p: [0, -0.19, -0.03],
          r: [0.4, 0.62, 0.44],
          rd: [-0.45, 0.55, 0.7],
          l: [-0.4, 0.62, 0.44],
          ld: [0.45, 0.55, 0.7],
          look: 18,
        },
        {
          t: 0.75,
          c: [-18, 0, 0],
          p: [0, 0.03, 0],
          r: [0.62, 1.5, 0.04],
          rd: [0.34, 0.94, 0],
          l: [-0.62, 1.5, 0.04],
          ld: [-0.34, 0.94, 0],
          look: -22,
          fr: [0.26, 0, 0.04],
          fl: [-0.26, 0, 0.04],
        },
        { t: 0.95, c: [-20, -3, 1], p: [0, 0.01, 0], look: -25 },
        { t: 1.15, c: [-20, 3, -1], p: [0, 0.01, 0], look: -25 },
        { t: 1.35, c: [-20, -3, 1], p: [0, 0.01, 0], look: -25 },
        { t: 1.55, c: [-19, 3, -1], p: [0, 0.01, 0], look: -24 },
        {
          t: 1.8,
          c: [-18, 0, 0],
          p: [0, 0.02, 0],
          r: [0.62, 1.48, 0.04],
          rd: [0.34, 0.94, 0],
          l: [-0.62, 1.48, 0.04],
          ld: [-0.34, 0.94, 0],
          look: -20,
          fr: [0.26, 0, 0.04],
          fl: [-0.26, 0, 0.04],
        },
        { t: 2.4, ...GUARD },
      ],
    },
    // beaten: he drops to his knees and falls on his face
    defeat: {
      total: 2.4,
      keys: [
        { t: 0, ...GUARD },
        {
          t: 0.25,
          c: [-14, 8, 4],
          p: [0, -0.04, -0.06],
          r: [0.7, 1.0, 0.0],
          rd: [0.7, 0.6, -0.3],
          l: [-0.7, 0.96, 0.0],
          ld: [-0.7, 0.6, -0.3],
          look: -12,
        },
        {
          t: 0.9,
          p: [0, -0.36, 0.02],
          c: [14, 4, 2],
          r: [0.5, 0.42, 0.28],
          rd: [0.55, -0.28, 0.78],
          l: [-0.5, 0.42, 0.28],
          ld: [-0.55, -0.28, 0.78],
          fr: [0.18, 0.02, -0.22],
          fl: [-0.18, 0.02, -0.26],
          look: 14,
        },
        { t: 1.35, p: [0, -0.35, 0.03], c: [20, 0, -2], look: 20 },
        {
          t: 1.75,
          p: [0, -0.42, 0.16],
          c: [84, 0, 0],
          r: [0.62, 0.2, 0.86],
          rd: [0.62, -0.08, 0.78],
          l: [-0.62, 0.2, 0.86],
          ld: [-0.62, -0.08, 0.78],
          fr: [0.18, 0.05, -0.36],
          fl: [-0.18, 0.05, -0.36],
          look: -24,
        },
        { t: 2.4, p: [0, -0.42, 0.16], c: [85, 0, 0], look: -24 },
      ],
    },
    // the player is beaten: he toasts them
    victory: {
      total: 1.2,
      keys: [
        { t: 0, ...GUARD },
        { t: 0.5, c: [-8, 0, 0], r: [0.52, 1.5, 0.12], rd: [0.24, 0.97, 0], l: [-0.46, 0.8, 0.26], ld: [-0.4, 0.55, 0.73], look: -8 },
        { t: 1.2, c: [-6, 0, 0], r: [0.52, 1.52, 0.12], rd: [0.2, 0.98, 0], look: -6 },
      ],
    },
  }).map(([name, move]) => [name, fill(move)]),
);
