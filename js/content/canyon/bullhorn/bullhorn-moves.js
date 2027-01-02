// Bullhorn, a bull twice the size of a fighter with a whole tree log for a club. His size, moves and skeleton. No drawing and no rules
// here, only numbers.
// Poses are drawn at a fighter's size and grown by BODY_SCALE. Metres, seconds, degrees; [right, up, forward]. Built like
// big-chop-moves.js, but
// a log has no edge.
import {
  RADIANS_PER_DEGREE,
  addVectors,
  crossProduct,
  boneFrame,
  pointOnBone,
  elbowPole,
  trunkBones,
  shoulderPoint,
  placeLegs,
  placeArm,
  holdHeavyWeapon,
  easeInOut,
  smoothBetween,
  trackAt,
  valueAlong,
  playAtClassTimes,
  mixTurns,
  mixPosesWithTurn,
  sub,
  dot,
  len,
  unit,
} from '../../../definitions/large-body.js';
import { ruleShareAt, levelRuleCounts } from '../../../definitions/handling.js';
import { WEAPON_VARIANTS } from '../../../definitions/weapon-classes.js';
export { valueAlong };
import { ENEMY_NUMBERS, attackNumbersOf } from '../../../definitions/numbers.js';
const HURT = attackNumbersOf('bullhorn'); // damage and posture of every attack
export const BODY_SCALE = 2;
export const BODY_SIZES = {
  hip: 0.64,
  spine: 0.8,
  shoulder: [0.39, 1.23, 0],
  neck: 1.22,
  headZ: 0.15,
  upper: 0.43,
  fore: 0.45,
  thigh: 0.33,
  shin: 0.29,
  hipX: 0.17,
  ankle: 0.06,
  log: 1.12,
  butt: 0.42,
  thick: 0.155,
  mallow: 1.0,
};
// log, butt: how far the log stands out above and below the right fist. thick: half its thickness, beyond the peeled part he holds.

// r: right fist; rd: from it towards the thick end; ed: which side of the log is up, so that it doesn't spin in his hands; l: the left hand
// when it is free; two: 1 while it holds the log too. sl: how far the right fist has slid up the log from there;
// turn: how far his hips are turned (his chest is c[1]). er, el: how far each elbow swings outwards and up from hanging, in degrees.
export const GRIP_POINTS = WEAPON_VARIANTS.treelog.grip; // how far below the right fist the left one holds the log
// He stands with the log over his right shoulder.
const GUARD = {
  p: [0, -0.05, 0],
  c: [9, -6, 0],
  r: [0.22, 0.66, 0.56],
  rd: [0.42, 0.52, 0.74],
  ed: [0, -0.82, 0.57],
  l: [-0.56, 0.66, 0.24],
  two: 1,
  sl: 0,
  turn: -3.5,
  er: 26,
  el: 30,
  fr: [0.21, 0, -0.08],
  fl: [-0.21, 0, 0.12],
  look: -5,
  spin: 0,
  up: 0,
};

// ---------- skeleton ----------
// Bones as [right, up, forward] columns: { at, x, y, z }, all still at a fighter's size and from his own middle on the floor.
// x points right, y up along the part (for arms, legs and the log: from the joint outwards), z forwards.
export function bossBones(pose) {
  const [pitch, yaw, roll] = pose.c,
    body = BODY_SIZES,
    frames = {};
  frames.pelvis = boneFrame([pose.p[0], body.hip + pose.p[1], pose.p[2]], pitch * 0.35, pose.turn, roll * 0.4);
  frames.chest = boneFrame(pointOnBone(frames.pelvis, [0, body.spine - body.hip, 0]), pitch, yaw, roll);
  frames.head = boneFrame(
    pointOnBone(frames.chest, [0, body.neck - body.spine, body.headZ]),
    pitch * 0.35 + pose.look,
    yaw * 0.25,
    roll * 0.5,
  );
  const { hands, at, dir, edge } = holdHeavyWeapon(body, pose, frames, GRIP_POINTS);
  frames.log = { at, y: dir, z: edge, x: crossProduct(dir, edge) };
  for (const [side, sign] of [
    ['r', 1],
    ['l', -1],
  ]) {
    placeArm(
      frames,
      side,
      shoulderPoint(body, frames.chest, sign),
      hands[side],
      body.upper,
      body.fore,
      elbowPole(frames.chest, sign, pose['e' + side]),
      true,
    );
  }
  placeLegs(frames, body, pose, 0.25, -8);
  return frames;
}
// The log in real metres, from his fist to its end. This is what hits.
export function weaponLines(pose) {
  const frame = bossBones(pose).log;
  return { log: [0, BODY_SIZES.log].map(y => addVectors(frame.at, frame.y, y).map(value => value * BODY_SCALE)) };
}
// How far the left fist is from the log while it should hold it.
export const attackStretch = pose => {
  if (pose.two < 0.99) return 0;
  const bones = bossBones(pose);
  return len(sub(addVectors(bones.fore_l.at, bones.fore_l.y, BODY_SIZES.fore), addVectors(bones.log.at, bones.log.y, -GRIP_POINTS)));
};

// ---------- sampling ----------
export function bossPose(clip, time) {
  const pose = posed(clip, time);
  pose.led = ruleShareAt(clip, time);
  pose.low = levelRuleCounts(clip);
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
  [pose.rd, pose.ed] = mixTurns(before, after, key =>
    smoothBetween(time, earlier && key(earlier), key(before), key(after), later && key(later), x => x.v),
  );
  return pose;
}
// The log turns as one piece, always the short way round.
const copy = key => {
  const pose = {};
  for (const name in GUARD) pose[name] = Array.isArray(key[name]) ? [...key[name]] : key[name];
  pose.rd = unit(pose.rd);
  pose.ed = unit(pose.ed);
  return pose;
};
export const mixBossPoses = (from, to, share) => mixPosesWithTurn(from, to, share, GUARD);
// Heavy steps, the log bouncing a little on his shoulder. phase 0..1 is one step with each foot; f and s are -1..1, how much of it goes
// forwards and to the right.
export const STRIDE_LENGTH = { cycle: 1.05, speed: 2.6 };
export function bossWalk(phase, ahead, aside, strength) {
  const pose = copy(GUARD),
    foot = phaseNow => {
      phaseNow = ((phaseNow % 1) + 1) % 1;
      return phaseNow < 0.6
        ? [0.5 - phaseNow / 0.6, 0]
        : [-0.5 + (phaseNow - 0.6) / 0.4, Math.sin(((phaseNow - 0.6) / 0.4) * Math.PI) * 0.13];
    },
    stride = 0.44 * strength,
    right = foot(phase),
    left = foot(phase + 0.5),
    sway = Math.sin(phase * 2 * Math.PI),
    bob = Math.cos(phase * 4 * Math.PI),
    late = Math.cos(phase * 4 * Math.PI - 0.7);
  pose.fr = [0.21 + right[0] * stride * aside, right[1] * strength, 0.02 + right[0] * stride * ahead * 1.5];
  pose.fl = [-0.21 + left[0] * stride * aside, left[1] * strength, 0.02 + left[0] * stride * ahead * 1.5];
  pose.p = [0.04 * sway * strength, -0.05 + 0.025 * strength * bob, 0];
  pose.c = [9 + 4 * strength * Math.max(0, ahead), -6 + 4 * sway * strength, -3 * sway * strength];
  pose.turn = 0.58 * pose.c[1];
  pose.r[1] += 0.025 * strength * bob;
  pose.r[0] += 0.04 * sway * strength;
  pose.rd = unit([pose.rd[0], pose.rd[1] + 0.05 * late * strength, pose.rd[2]]);
  return pose;
}

// ---------- swings ----------
// Attacks are drawn as arcs, not as poses: each part of him has its own keys, so that hips start a blow, then the chest, the hands, and the
// thick end of the log comes last.
// Tracks, each a list of [time, value...]. log: where it points [to the right of straight ahead, up] in degrees; more than 90 up is behind
// his head. body: chest [bend, turn, lean]; the hips follow its turn
// LEAD seconds earlier. hips: [right, up, forward]; slide: the right fist up the log; push: both fists along the way the log points. right,
// left: steps as [foot leaves, foot lands, x, z, height] seen from his
// middle when it lands: in between it stays where it is on the floor. after: the move this one comes out of, with its speed.
const LEAD = 0.09,
  FPS = 60;
// The right fist from the middle of his chest, for a log that points this far to the side of his chest and this far up.
const reach = (side, up) => {
  const aim = Math.max(-100, Math.min(100, side)) * RADIANS_PER_DEGREE,
    sin = Math.sin(aim),
    high = easeInOut(up / 135);
  return [0.29 * sin + 0.06, (up < 0 ? 0.004 * up : 0) + 0.09 + 0.68 * high, 0.66 - 0.22 * Math.abs(sin) - 0.27 * high];
};
const chestOf = pose => trunkBones(BODY_SIZES, pose, 0.35).chest;
const inChest = (pose, point) => {
  const chest = chestOf(pose),
    offset = sub(point, chest.at);
  return [dot(offset, chest.x), dot(offset, chest.y), dot(offset, chest.z)];
};
const points = ([side, up]) => {
  const angle = side * RADIANS_PER_DEGREE,
    hit = up * RADIANS_PER_DEGREE;
  return [Math.sin(angle) * Math.cos(hit), Math.sin(hit), Math.cos(angle) * Math.cos(hit)];
};
const STAND = (() => {
  const y = unit(GUARD.rd),
    at = [Math.atan2(y[0], y[2]) / RADIANS_PER_DEGREE, Math.asin(y[1]) / RADIANS_PER_DEGREE];
  return { log: at, hand: sub(inChest(GUARD, GUARD.r), reach(at[0] - GUARD.c[1], at[1])) };
})();
// Which side of the log is up at every sample: carried along without rolling, and turned back evenly to where it was.
function sides(dirs, first) {
  const carried = [
    unit(
      sub(
        first,
        dirs[0].map(value => value * dot(first, dirs[0])),
      ),
    ),
  ];
  for (let i = 1; i < dirs.length; i++) {
    const edge = carried[i - 1],
      y = dirs[i];
    carried.push(
      unit(
        sub(
          edge,
          y.map(value => value * dot(edge, y)),
        ),
      ),
    );
  }
  const y = dirs.at(-1),
    edge = carried.at(-1),
    to = unit(
      sub(
        GUARD.ed,
        y.map(value => value * dot(GUARD.ed, y)),
      ),
    ),
    off = Math.atan2(dot(crossProduct(edge, to), y), dot(edge, to)),
    count = dirs.length - 1;
  return carried.map((list, i) =>
    addVectors(
      list.map(x => x * Math.cos((off * i) / count)),
      crossProduct(dirs[i], list),
      Math.sin((off * i) / count),
    ),
  );
}
function flow(move, swing) {
  const { total } = move,
    start = swing.after,
    lines = {},
    line = (name, rest) => {
      const rows = swing[name] || [],
        was = start && [
          ...start.lines[name]
            .filter(point => point[0] < start.chain - 0.001)
            .slice(-2)
            .map(([time, ...values]) => [time - start.chain, ...values]),
          [0, ...trackAt(start.lines[name], start.chain)],
        ];
      return (lines[name] = [...(was || [[0, ...rest]]), ...rows, [total, ...rest]]);
    };
  const lineTracks = {
      log: line('log', STAND.log),
      body: line('body', GUARD.c),
      hips: line('hips', GUARD.p),
      slide: line('slide', [0]),
      push: line('push', [0]),
      look: line('look', [GUARD.look]),
    },
    go = time => (move.go ? valueAlong(move.go, time) / BODY_SCALE : 0);
  const feet = ['right', 'left'].map((name, i) => {
    const first = start ? start.feet[i] : i ? GUARD.fl : GUARD.fr,
      steps = (swing[name] || []).map(([start, end, x, z, hit = 0.07]) => ({ a: start, b: end, h: hit, to: [x, 0, z + go(end)] }));
    return time => {
      let at = first;
      for (const step of steps) {
        if (time >= step.b) {
          at = step.to;
          continue;
        }
        if (time > step.a) {
          const share = (time - step.a) / (step.b - step.a),
            eased = easeInOut((share - 0.14) / 0.72);
          at = at.map((value, axis) => value + (step.to[axis] - value) * eased);
          at[1] += step.h * Math.sin(share * Math.PI) ** 0.6;
        }
        break;
      }
      return [at[0], at[1], at[2] - go(time)];
    };
  });
  const count = Math.round(total * FPS),
    list = Array.from({ length: count + 1 }, (unused, i) => (i / count) * total),
    at = list.map(item => trackAt(lineTracks.log, item)),
    dirs = at.map(points),
    edges = sides(dirs, start ? start.ed : GUARD.ed),
    begins = swing.log[0][0],
    ends = swing.log.at(-1)[0];
  const keys = list.map((item, i) => {
    const pose = {
      ...GUARD,
      t: +item.toFixed(4),
      p: trackAt(lineTracks.hips, item),
      c: trackAt(lineTracks.body, item),
      sl: trackAt(lineTracks.slide, item)[0],
      look: trackAt(lineTracks.look, item)[0],
      fr: feet[0](item),
      fl: feet[1](item),
    };
    pose.turn = trackAt(lineTracks.body, item + LEAD)[1] * 0.58;
    if (!start) pose.turn = GUARD.turn + (pose.turn - GUARD.turn) * easeInOut(item / 0.12);
    const row = (start ? 0 : 1 - easeInOut(item / begins)) + easeInOut((item - ends) / (total - ends)),
      hand = reach(at[i][0] - pose.c[1], at[i][1]).map((value, axis) => value + STAND.hand[axis] * row);
    pose.rd = dirs[i];
    pose.ed = edges[i];
    pose.r = addVectors(pointOnBone(chestOf(pose), hand), dirs[i], trackAt(lineTracks.push, item)[0]);
    return pose;
  });
  return { keys, lines };
}

// His basic blows come at the times of every weapon of the class (weapon-classes.js); all his other attacks are his own and keep theirs.
// Clarence, 31 Dec 2026.
const share = playAtClassTimes('treelog', ENEMY_NUMBERS.bullhorn);
// hits: when each blow can land. by: with the log; front: also hits everyone straight ahead up to this far, for the ram and the slam, which
// he does with his whole body or into the ground. go: metres travelled by time. aim: until when he still turns to the player. chain: from
// here the next move of a string can start.
const reap = share(
  {
    name: 'Log sweep',
    side: 'parryL',
    total: 1.8,
    aim: 0.5,
    chain: 0.92,
    ...HURT.reap,
    hits: [{ at: 0.66, end: 0.84, by: 'log' }],
    go: [
      [0.36, 0],
      [0.63, 0.9],
    ],
    swing: {
      log: [
        [0.24, 132, 38],
        [0.42, 146, 26],
        [0.51, 136, 17],
        [0.59, 104, 5],
        [0.66, 62, -5],
        [0.75, 0, -10],
        [0.84, -58, -6],
        [0.92, -94, 3],
        [1.03, -120, 14],
        [1.2, -114, 20],
        [1.48, -40, 58],
        [1.62, 40, 70],
      ],
      body: [
        [0.26, 4, -32, 4],
        [0.42, 2, -46, 6],
        [0.5, 3, -40, 5],
        [0.6, 9, -14, 1],
        [0.72, 16, 12, -3],
        [0.83, 17, 34, -5],
        [0.94, 16, 46, -5],
        [1.06, 13, 49, -5],
        [1.24, 12, 43, -4],
        [1.52, 11, 10, 0],
      ],
      hips: [
        [0.28, 0.03, -0.07, -0.05],
        [0.43, 0.05, -0.1, -0.06],
        [0.58, 0.01, -0.12, 0.02],
        [0.7, -0.03, -0.14, 0.06],
        [0.92, -0.02, -0.1, 0.05],
        [1.3, 0, -0.06, 0.01],
      ],
      slide: [
        [0.28, 0.16],
        [0.45, 0.18],
        [0.66, 0],
        [1.05, 0],
        [1.4, 0.08],
      ],
      left: [
        [0.38, 0.61, -0.21, 0.34],
        [1.28, 1.5, -0.21, 0.12],
      ],
      right: [
        [0.66, 0.9, 0.21, -0.14],
        [1.5, 1.72, 0.21, -0.08],
      ],
    },
  },
  'slash1',
);
// The log swings on past his left shoulder and comes back the other way.
const reap2 = share(
  {
    name: 'Back sweep',
    side: 'parryR',
    total: 1.8,
    aim: 0.36,
    chain: 0.86,
    ...HURT.reap2,
    hits: [{ at: 0.56, end: 0.74, by: 'log' }],
    go: [
      [0.26, 0],
      [0.53, 0.9],
    ],
    swing: {
      log: [
        [0.12, -124, 12],
        [0.24, -146, 24],
        [0.33, -148, 25],
        [0.41, -134, 17],
        [0.49, -104, 5],
        [0.56, -62, -5],
        [0.65, 0, -10],
        [0.74, 58, -6],
        [0.83, 96, 3],
        [0.96, 122, 14],
        [1.12, 118, 20],
        [1.45, 128, 40],
      ],
      body: [
        [0.12, 9, 52, -6],
        [0.27, 0, 56, -7],
        [0.36, 1, 52, -6],
        [0.46, 7, 28, -3],
        [0.56, 14, 4, 1],
        [0.68, 18, -18, 4],
        [0.8, 18, -36, 5],
        [0.94, 15, -42, 5],
        [1.14, 12, -38, 4],
        [1.45, 9, -14, 1],
      ],
      hips: [
        [0.14, -0.04, -0.08, 0.02],
        [0.31, -0.05, -0.08, -0.03],
        [0.46, -0.01, -0.11, 0.04],
        [0.62, 0.02, -0.15, 0.07],
        [0.86, 0.03, -0.12, 0.06],
        [1.12, 0.02, -0.09, 0.04],
        [1.45, 0, -0.06, 0.01],
      ],
      slide: [
        [0.28, 0.14],
        [0.56, 0],
        [1.0, 0],
        [1.35, 0.08],
      ],
      left: [
        [0.62, 0.84, -0.21, 0.02],
        [1.44, 1.66, -0.21, 0.12],
      ],
      right: [[0.22, 0.5, 0.21, 0.34]],
    },
  },
  'slash2',
);
// Under his arm like a battering ram: he pulls it back, then drives the whole log forwards end first.
const ram = {
  name: 'Battering ram',
  side: 'parryL',
  heavy: true,
  total: 2.05,
  aim: 0.54,
  ...HURT.ram,
  hits: [{ at: 0.68, end: 0.82, by: 'log', front: 4.0 }],
  go: [
    [0.42, 0],
    [0.72, 1.5],
  ],
  swing: {
    log: [
      [0.14, 96, 8],
      [0.28, 52, 1],
      [0.42, 18, -3],
      [0.56, 9, -3],
      [0.7, 3, -2],
      [0.84, -1, -1],
      [1.02, -3, -3],
      [1.24, 4, -7],
      [1.5, 42, 16],
      [1.72, 110, 52],
    ],
    push: [
      [0.16, -0.08],
      [0.36, -0.36],
      [0.49, -0.44],
      [0.56, -0.41],
      [0.63, -0.26],
      [0.7, 0.04],
      [0.76, 0.16],
      [0.86, 0.17],
      [1.1, 0.1],
      [1.4, 0],
    ],
    body: [
      [0.18, 11, -44, 4],
      [0.38, 12, -50, 3],
      [0.5, 13, -47, 2],
      [0.59, 18, -30, 0],
      [0.7, 25, 2, -2],
      [0.8, 27, 18, -3],
      [0.96, 25, 20, -3],
      [1.2, 20, 14, -2],
      [1.55, 11, -4, 0],
    ],
    hips: [
      [0.2, 0.03, -0.12, -0.05],
      [0.42, 0.04, -0.16, -0.1],
      [0.54, 0.02, -0.16, -0.05],
      [0.7, -0.02, -0.17, 0.1],
      [0.84, -0.02, -0.17, 0.13],
      [1.1, 0, -0.13, 0.08],
      [1.5, 0, -0.06, 0.0],
    ],
    look: [
      [0.4, -12],
      [0.7, -16],
      [1.1, -8],
    ],
    left: [
      [0.02, 0.22, -0.21, 0.12],
      [0.42, 0.66, -0.21, 0.42],
      [1.36, 1.6, -0.21, 0.12],
    ],
    right: [
      [0.72, 0.98, 0.21, -0.22],
      [1.62, 1.88, 0.21, -0.08],
    ],
  },
};
// THE SLAM. Can't be blocked or parried. He heaves the log up over his head, rears back as far as he can, and brings it down with all his
// weight. It breaks the ground, and stays there while he gets his breath back: his biggest opening.
// splash: whoever stands within r metres of where the end of the log lands is hit too, unless their feet are off the ground.
const timber = {
  name: 'Timber!',
  side: 'parryL',
  heavy: true,
  slam: true,
  total: 3.05,
  aim: 0.86,
  ...HURT.timber,
  hits: [{ at: 1.26, end: 1.32, by: 'log', front: 3.5, splash: { ahead: 3.2, r: 1.5 } }],
  go: [
    [0.88, 0],
    [1.2, 1.1],
  ],
  swing: {
    log: [
      [0.22, 122, 26],
      [0.44, 72, 66],
      [0.62, 28, 104],
      [0.8, 8, 132],
      [0.95, 4, 142],
      [1.04, 3, 136],
      [1.12, 2, 113],
      [1.2, 1, 70],
      [1.27, 0, 22],
      [1.32, 0, -4],
      [1.36, 0, -6],
      [1.8, 0, -5.5],
      [2.1, 0, -6],
      [2.36, 16, 14],
      [2.68, 86, 50],
    ],
    body: [
      [0.18, 18, -16, 2],
      [0.44, 0, -10, 1],
      [0.7, -12, -5, 0],
      [0.94, -19, -3, 0],
      [1.05, -15, -2, 0],
      [1.16, 6, 0, 0],
      [1.27, 30, 1, 0],
      [1.35, 40, 1, 0],
      [1.5, 37, 1, 0],
      [1.78, 39, 1, 0],
      [2.06, 36, 1, 0],
      [2.36, 18, -2, 0],
      [2.7, 11, -6, 0],
    ],
    hips: [
      [0.18, 0, -0.12, -0.02],
      [0.46, 0, -0.03, -0.03],
      [0.74, 0, 0.02, -0.05],
      [0.96, 0, 0.05, -0.08],
      [1.08, 0, 0.01, -0.02],
      [1.2, 0, -0.12, 0.05],
      [1.34, 0, -0.22, 0.07],
      [1.5, 0, -0.19, 0.07],
      [2.06, 0, -0.2, 0.07],
      [2.38, 0, -0.12, 0.0],
      [2.72, 0, -0.06, 0],
    ],
    slide: [
      [0.3, 0.18],
      [0.95, 0.18],
      [1.24, 0],
      [2.1, 0],
      [2.4, 0.1],
    ],
    look: [
      [0.7, 4],
      [1.0, 8],
      [1.24, -8],
      [1.5, -14],
      [2.1, -14],
    ],
    left: [
      [0.88, 1.16, -0.22, 0.36, 0.13],
      [2.3, 2.56, -0.21, 0.12],
    ],
    right: [
      [1.1, 1.32, 0.22, -0.16],
      [2.6, 2.84, 0.21, -0.08],
    ],
  },
};

export const BULLHORN_MOVES = {};
{
  const ready = {};
  for (const [name, { swing, ...move }] of Object.entries({ reap, reap2, ram, timber })) {
    const from = { reap2: 'reap', ram: 'reap2' }[name];
    if (from) {
      const chain = ready[from],
        pose = bossPose(chain, chain.chain);
      swing.after = { lines: chain.lines, chain: chain.chain, feet: [pose.fr, pose.fl], ed: pose.ed };
    }
    const fighter = flow(move, swing);
    ready[name] = { ...fighter, chain: move.chain };
    BULLHORN_MOVES[name] = {
      ...move,
      id: name,
      keys: fighter.keys,
      turns: 0,
      hits: move.hits.map(hit => ({ damage: move.damage, posture: move.posture, heavy: !!move.heavy, side: move.side, tall: 1.7, ...hit })),
    };
  }
}

const fill = move => {
  let last = { ...GUARD };
  for (const key of move.keys) {
    key.turn ??= (key.c || last.c)[1] * 0.58;
    for (const name in GUARD) if (!(name in key)) key[name] = last[name];
    last = key;
  }
  return move;
};
// Clips are drawn as poses. A foot that has to be somewhere else in the next one steps there instead of sliding.
const stepped = move => {
  const count = Math.round(move.total * FPS),
    keys = Array.from({ length: count + 1 }, (unused, i) => {
      const time = (i / count) * move.total,
        pose = bossPose(move, time),
        axis = Math.max(
          1,
          move.keys.findIndex(key => key.t >= time - 1e-9),
        ),
        start = move.keys[axis - 1],
        end = move.keys[axis];
      pose.t = +time.toFixed(4);
      for (const foot of ['fr', 'fl']) {
        const way = Math.hypot(end[foot][0] - start[foot][0], end[foot][2] - start[foot][2]),
          step = Math.min(0.45, end.t - start.t),
          share = Math.max(0, Math.min(1, (time - start.t) / step)),
          eased = easeInOut(share);
        pose[foot] = start[foot].map((value, x) => value + (end[foot][x] - value) * eased);
        if (way > 0.015) pose[foot][1] += Math.min(0.07, 0.02 + way * 0.25) * Math.sin(share * Math.PI);
      }
      return pose;
    });
  return { ...move, keys };
};

const KNEEL = { p: [0, -0.36, 0.02], fr: [0.21, 0, 0.24], fl: [-0.19, 0.03, -0.32] };
// the log stands on its thick end and he leans on it
const LEAN = { c: [24, 0, 0], r: [0.38, 1.13, 0.5], rd: [0, -1, 0.1], ed: [0, 0.1, 1], two: 0, l: [-0.36, 0.48, 0.44] };
// How someone behind him has him, from the moment the critical strike can't be stopped until it lands: he rears up under his log and
// doesn't turn round. in: while the weapon is in his back.
const CAUGHT = { c: [-8, -10, 2], p: [0, -0.13, 0.06], two: 0, l: [-0.74, 0.92, 0.22], look: -18 };
const IN = [
  { t: 0, ...GUARD, ...CAUGHT },
  { t: 0.1, c: [-19, -12, 4], p: [0, -0.15, 0.13], l: [-0.8, 1.06, 0.06], look: -26 },
  { t: 0.35, c: [-15, -10, 5], p: [0, -0.17, 0.13], l: [-0.76, 1.0, 0.1], look: -20 },
];
export const BULLHORN_CLIPS = Object.fromEntries(
  Object.entries({
    guard: { total: 1, keys: [{ t: 0, ...GUARD }] },
    // a parry throws the log back up and pulls him after it
    recoil: {
      total: 0.85,
      keys: [
        { t: 0, ...GUARD },
        {
          t: 0.12,
          c: [-14, -24, 0],
          p: [0, -0.04, -0.1],
          two: 0,
          r: [0.6, 1.36, 0.06],
          rd: [0.62, 0.76, -0.3],
          ed: [0, 0.45, 0.9],
          l: [-0.7, 1.04, 0.14],
          look: -14,
          fr: [0.21, 0, -0.3],
        },
        { t: 0.3, c: [-17, -30, 3], p: [0, -0.08, -0.13], r: [0.66, 1.34, -0.06], rd: [0.66, 0.62, -0.42], l: [-0.76, 1.1, 0.04] },
        { t: 0.56, c: [-6, -18, 0], p: [0, -0.07, -0.08], r: [0.52, 1.12, 0.16], rd: [0.58, 0.66, -0.48], l: [-0.62, 0.8, 0.24], look: -8 },
        { t: 0.85, ...GUARD },
      ],
    },
    // down on one knee after a posture break
    stagger: {
      total: 3.0,
      keys: [
        { t: 0, ...GUARD, c: [-14, -12, 0] },
        { t: 0.35, ...KNEEL, ...LEAN, look: 14 },
        { t: 1.2, ...KNEEL, ...LEAN, c: [29, -3, -3], look: 20 },
        { t: 2.0, ...KNEEL, ...LEAN, c: [26, 4, 2], look: 16 },
        { t: 2.55, ...KNEEL, ...LEAN, c: [29, 0, 0], look: 20 },
        { t: 3.0, ...GUARD },
      ],
    },
    // a critical strike: hauled forwards over his log, then flung back when the weapon tears free (boss-view.js adds the pull of each
    // weapon)
    struck: {
      total: 1.5,
      keys: [
        { t: 0, ...KNEEL, ...LEAN, look: 20 },
        { t: 0.07, c: [20, -3, 0], look: 12 },
        { t: 0.2, c: [29, 2, 1], p: [0, -0.36, 0.06], look: -6, l: [-0.38, 0.44, 0.52] },
        { t: 0.35, c: [38, 5, 2], p: [0, -0.33, 0.13], look: -14, l: [-0.4, 0.42, 0.56] },
        { t: 0.5, c: [4, -10, 6], p: [0, -0.26, 0.02], look: -24, r: [0.6, 1.02, 0.3], rd: [0.7, -0.7, 0.1], l: [-0.68, 0.86, 0.3] },
        {
          t: 0.7,
          c: [-16, -20, 7],
          p: [0, -0.18, -0.12],
          look: -20,
          r: [0.76, 1.08, 0.06],
          rd: [0.96, -0.1, -0.2],
          ed: [0.2, 0, 0.97],
          l: [-0.8, 1.14, 0.04],
          fr: [0.21, 0, 0.1],
          fl: [-0.21, 0, -0.34],
        },
        { t: 0.92, c: [-10, -14, 4], p: [0, -0.16, -0.11], look: -10, l: [-0.72, 0.96, 0.1] },
        { t: 1.5, ...GUARD },
      ],
    },
    seized: {
      total: 0.85,
      keys: [
        { t: 0, ...GUARD },
        { t: 0.12, ...CAUGHT },
        { t: 0.85, ...CAUGHT },
      ],
    },
    // struck from behind: too heavy to be thrown off his feet, he crashes down on one knee, rams the log into the ground in front of him
    // and bellows
    pierced: {
      total: 1.5,
      keys: [
        ...IN,
        {
          t: 0.48,
          c: [12, -4, 2],
          p: [0, -0.2, 0.12],
          l: [-0.6, 0.84, 0.4],
          r: [0.44, 1.12, 0.56],
          rd: [0.2, -0.3, 0.9],
          ed: [0, 0.9, 0.4],
          look: -10,
        },
        { t: 0.62, ...KNEEL, ...LEAN, c: [42, 4, -3], p: [0, -0.38, 0.06], look: 8 },
        { t: 0.76, c: [36, 2, -2], p: [0, -0.35, 0.04], look: 12 },
        { t: 0.98, ...KNEEL, c: [12, -6, 0], l: [-0.66, 0.7, 0.3], look: -20 },
        { t: 1.14, c: [14, -8, 2], look: -20 },
        { t: 1.5, ...GUARD },
      ],
    },
    // struck dead from behind: he lets go of the log, goes down on both knees and falls flat, so that he bounces
    felled: {
      total: 2.2,
      keys: [
        ...IN,
        {
          t: 0.52,
          c: [-4, 0, 2],
          p: [0, -0.18, 0.08],
          r: [0.72, 0.96, 0.3],
          rd: [0.8, -0.3, 0.5],
          ed: [0.4, 0, 0.9],
          l: [-0.7, 0.8, 0.3],
          look: -16,
        },
        {
          t: 0.8,
          p: [0, -0.42, 0.04],
          c: [12, 6, 4],
          r: [0.7, 0.44, 0.34],
          rd: [0.86, -0.14, 0.48],
          ed: [-0.5, 0, 0.85],
          l: [-0.6, 0.42, 0.24],
          fr: [0.2, 0.02, -0.26],
          fl: [-0.2, 0.02, -0.26],
          look: 4,
        },
        { t: 1.1, p: [0, -0.41, 0.05], c: [20, 2, -4], look: 18 },
        {
          t: 1.42,
          p: [0, -0.44, 0.18],
          c: [85, 0, 0],
          r: [0.8, 0.16, 0.8],
          rd: [0.75, 0, 0.66],
          ed: [-0.66, 0, 0.75],
          l: [-0.8, 0.16, 0.54],
          fr: [0.2, 0.05, -0.42],
          fl: [-0.2, 0.05, -0.42],
          look: -22,
        },
        { t: 1.52, p: [0, -0.4, 0.18], c: [80, 0, 0], look: -14 },
        { t: 1.64, p: [0, -0.44, 0.18], c: [85, 0, 0], look: -24 },
        { t: 2.2, c: [85, 0, 0] },
      ],
    },
    // struck dead on his knee: the log tips out of his arms, he tries to get up, and goes over on to his back like a tree
    slain: {
      total: 2.3,
      keys: [
        { t: 0, ...KNEEL, ...LEAN, look: 20 },
        { t: 0.07, c: [20, -3, 0], look: 12 },
        { t: 0.2, c: [29, 2, 1], p: [0, -0.36, 0.06], look: -6, l: [-0.38, 0.44, 0.52] },
        { t: 0.35, c: [38, 5, 2], p: [0, -0.33, 0.13], look: -14, l: [-0.4, 0.42, 0.56] },
        {
          t: 0.5,
          c: [2, -8, 5],
          p: [0, -0.34, -0.02],
          look: -24,
          r: [0.7, 0.84, 0.34],
          rd: [0.8, -0.55, 0.2],
          ed: [0.3, 0, 0.95],
          l: [-0.66, 0.76, 0.3],
        },
        {
          t: 0.78,
          c: [14, -4, -4],
          p: [0, -0.36, -0.04],
          look: 8,
          r: [0.72, 0.36, 0.4],
          rd: [0.92, -0.1, 0.36],
          ed: [-0.3, 0, 0.95],
          l: [-0.18, 0.56, 0.42],
        },
        { t: 1.05, c: [-6, 0, 2], p: [0, -0.28, -0.06], look: -20, r: [0.72, 0.34, 0.36], l: [-0.34, 0.66, 0.4] },
        { t: 1.22, c: [-26, 0, 0], p: [0, -0.3, -0.2], look: -10, l: [-0.7, 0.8, 0.1] },
        {
          t: 1.55,
          c: [-84, 0, 0],
          p: [0, -0.42, -0.34],
          r: [0.84, 0.16, -0.2],
          rd: [0.86, 0, 0.5],
          ed: [-0.5, 0, 0.86],
          l: [-0.84, 0.16, -0.5],
          fr: [0.24, 0.05, 0.26],
          fl: [-0.24, 0.05, 0.32],
          look: -44,
        },
        { t: 1.66, c: [-78, 0, 0], look: -52, p: [0, -0.38, -0.34], fr: [0.24, 0.16, 0.28], fl: [-0.24, 0.2, 0.34] },
        { t: 1.8, c: [-84, 0, 0], p: [0, -0.42, -0.34], fr: [0.24, 0.05, 0.26], fl: [-0.24, 0.05, 0.32] },
        { t: 2.3, c: [-84, 0, 0] },
      ],
    },
    ignite: { total: 0.2, burst: 0.1, keys: [{ t: 0, ...GUARD }] }, // he has no second phase
    // beaten: he sinks to his knees and falls on his face, the log beside him
    defeat: {
      total: 2.4,
      keys: [
        { t: 0, ...GUARD },
        {
          t: 0.25,
          c: [-14, -8, 4],
          p: [0, -0.04, -0.06],
          two: 0,
          r: [0.7, 1.12, 0.04],
          rd: [0.8, 0.5, -0.3],
          ed: [0, 0, 1],
          l: [-0.74, 1.06, 0.04],
          look: -12,
        },
        {
          t: 0.9,
          p: [0, -0.42, 0.02],
          c: [14, 4, 2],
          r: [0.62, 0.52, 0.26],
          rd: [0.8, -0.18, 0.57],
          ed: [-0.6, 0, 0.75],
          l: [-0.58, 0.46, 0.3],
          fr: [0.2, 0.02, -0.24],
          fl: [-0.2, 0.02, -0.28],
          look: 14,
        },
        { t: 1.35, p: [0, -0.41, 0.03], c: [20, 0, -2], look: 18 },
        {
          t: 1.75,
          p: [0, -0.44, 0.16],
          c: [84, 0, 0],
          r: [0.8, 0.16, 0.8],
          rd: [0.75, 0, 0.66],
          ed: [-0.66, 0, 0.75],
          l: [-0.74, 0.16, 0.9],
          fr: [0.2, 0.05, -0.42],
          fl: [-0.2, 0.05, -0.42],
          look: -26,
        },
        { t: 2.4, c: [85, 0, 0] },
      ],
    },
    // he has won: the log stands beside him, and he bellows with his fist in the air
    victory: {
      total: 1.4,
      keys: [
        { t: 0, ...GUARD },
        { t: 0.45, c: [-4, -4, 0], two: 0, r: [0.66, 1.12, 0.22], rd: [0.06, -1, 0.04], ed: [0, 0.04, 1], l: [-0.52, 0.9, 0.4], look: 0 },
        { t: 0.8, c: [-13, -6, 0], l: [-0.6, 1.72, 0.1], look: -14 },
        { t: 1.4, c: [-11, -5, 0], l: [-0.6, 1.76, 0.1], look: -12 },
      ],
    },
  }).map(([name, move]) => [name, move.keys.length > 1 ? stepped(fill(move)) : fill(move)]),
);
