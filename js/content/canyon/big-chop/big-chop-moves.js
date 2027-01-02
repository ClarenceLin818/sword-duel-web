// The orc boss with the great one-sided axe. His size, moves and skeleton. No drawing and no rules here, only numbers.
// Poses are drawn at a fighter's size and grown by BODY_SCALE. Metres, seconds, degrees; [right, up, forward].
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
  hitsOfMoves,
  placeFeet,
  retimeMove,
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
const HURT = attackNumbersOf('chop'); // damage and posture of every attack
export const BODY_SCALE = 3;
export const BODY_SIZES = {
  hip: 0.56,
  spine: 0.66,
  shoulder: [0.36, 1.06, 0],
  neck: 1.1,
  headZ: 0.08,
  upper: 0.38,
  fore: 0.41,
  thigh: 0.27,
  shin: 0.25,
  hipX: 0.16,
  ankle: 0.06,
  axe: 1.05,
  butt: 0.5,
  blade: 0.84,
  edge: 0.44,
  half: 0.36,
  mallow: 0.84,
};
// axe, butt: how far the haft stands out above and below the right fist. blade: the middle of the blade up the haft; edge: how far its edge
// is from the haft; half: half the length of the edge.

// r: right fist, high on the haft; rd: from it towards the axe head; ed: where the edge points; l: the left hand when it is free; two: 1
// while it holds the haft too. sl: how far the right fist has slid up the haft from there, towards the head; turn: how far his hips are
// turned (his chest is c[1]). er, el: how far each elbow swings outwards and up from hanging, in degrees.
export const GRIP_POINTS = WEAPON_VARIANTS.greataxe.grip; // how far below the right fist the left one holds the haft
const GUARD = {
  p: [0, -0.05, 0],
  c: [12, 8, 0],
  r: [0.14, 0.6, 0.52],
  rd: [0.52, 0.52, 0.68],
  ed: [-0.3, -0.6, 0.74],
  l: [-0.5, 0.62, 0.26],
  two: 1,
  sl: 0,
  turn: 4.6,
  er: 34,
  el: 50,
  fr: [0.21, 0, -0.06],
  fl: [-0.21, 0, 0.12],
  look: -6,
  spin: 0,
  up: 0,
};

// ---------- skeleton ----------
// Bones as [right, up, forward] columns: { at, x, y, z }, all still at a fighter's size and from his own middle on the floor.
// x points right, y up along the part (for arms, legs and the axe: from the joint outwards), z forwards.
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
  frames.head = boneFrame(
    pointOnBone(frames.chest, [0, body.neck - body.spine, body.headZ]),
    pitch * 0.35 + pose.look,
    yaw * 0.25,
    roll * 0.5,
  );
  const { hands, at, dir, edge } = holdHeavyWeapon(body, pose, frames, GRIP_POINTS);
  frames.axe = { at, y: dir, z: edge, x: crossProduct(dir, edge) };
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
  for (const sign in frames) {
    const frame = frames[sign];
    result[sign] = { at: toWorld(frame.at), x: turnToWorld(frame.x), y: turnToWorld(frame.y), z: turnToWorld(frame.z) };
  }
  return result;
}
// Where the axe is, in real metres: [grip, middle of the blade] and [low corner, high corner] of its edge. This is what hits.
export function axeLine(pose) {
  const bones = bossBones(pose).axe,
    body = BODY_SIZES,
    at = (y, z) => addVectors(addVectors(bones.at, bones.y, y), bones.z, z).map(value => value * BODY_SCALE);
  return [
    [at(0, 0), at(body.blade, 0)],
    [at(body.blade - body.half, body.edge), at(body.blade + body.half, body.edge)],
  ];
}
// How far the left fist is from the haft while it should hold it.
// The fist and the middle of the blade's edge, for the trail.
export function weaponLines(pose) {
  const frame = bossBones(pose).axe,
    at = (y, z) => addVectors(addVectors(frame.at, frame.y, y), frame.z, z).map(value => value * BODY_SCALE);
  return { axe: [at(0, 0), at(BODY_SIZES.blade, BODY_SIZES.edge)] };
}
export const attackStretch = pose => {
  if (pose.two < 0.99) return 0;
  const bones = bossBones(pose),
    hand = addVectors(bones.fore_l.at, bones.fore_l.y, BODY_SIZES.fore),
    whole = addVectors(bones.axe.at, bones.axe.y, -GRIP_POINTS);
  return len(sub(hand, whole));
};

// ---------- sampling ----------
// far: how far he goes against what is drawn, see distanceGone in large-body.js; only his feet differ.
const feet = new WeakMap();
export function bossPose(clip, time, far = 1) {
  const pose = posed(clip, time);
  pose.led = ruleShareAt(clip, time);
  pose.low = levelRuleCounts(clip);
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
  [pose.rd, pose.ed] = mixTurns(before, after, key =>
    smoothBetween(time, earlier && key(earlier), key(before), key(after), later && key(later), x => x.v),
  );
  return pose;
}
// The axe turns as one piece, always the short way round: haft and edge apart could cross and make it flip over in his hands.
const copy = key => {
  const pose = {};
  for (const name in GUARD) pose[name] = Array.isArray(key[name]) ? [...key[name]] : key[name];
  pose.rd = unit(pose.rd);
  pose.ed = unit(pose.ed);
  return pose;
};
export const mixBossPoses = (from, to, share) => mixPosesWithTurn(from, to, share, GUARD);
// Heavy steps. phase 0..1 is one step with each foot; f and s are -1..1, how much of it goes forwards and to the right.
export const STRIDE_LENGTH = { cycle: 1.2, speed: 2.6 };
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
  pose.fr = [0.21 + right[0] * stride * aside, right[1] * strength, 0.02 + right[0] * stride * ahead * 1.5];
  pose.fl = [-0.21 + left[0] * stride * aside, left[1] * strength, 0.02 + left[0] * stride * ahead * 1.5];
  pose.p = [0.04 * sway * strength, -0.05 + 0.025 * strength * Math.cos(phase * 4 * Math.PI), 0];
  pose.c = [12 + 4 * strength * Math.max(0, ahead), 8 + 4 * sway * strength, -3 * sway * strength];
  pose.turn = 0.58 * pose.c[1];
  pose.r[1] -= 0.02 * sway * strength;
  pose.r[2] += 0.02 + 0.03 * sway * strength;
  return pose;
}

// ---------- swings ----------
// Attacks are drawn as arcs, not as poses: each part of him has its own keys, so that hips start a blow, then the chest, the hands, and the
// axe head comes last.
// Tracks, each a list of [time, value...]. axe: where the haft points [to the right of straight ahead, up] in degrees; more than 90 up is
// behind his head. The edge goes first during a blow by itself,
// and turns back evenly in between, so the axe never flips; edge: [time, roll] sets it by hand, 0 = down, -90 = to his left, 90 = right,
// -180 = up. body: chest [bend, turn, lean]; the hips follow its turn
// LEAD seconds earlier. hips: [right, up, forward]; slide: the right fist up the haft. right, left: steps as [foot leaves, foot lands, x,
// z] seen from his middle when it lands: in between it stays where it is
// on the floor, whatever go and spin do. air: true: these are plain [time, right, up, forward] keys instead. after: the move this one comes
// out of, with its speed.
const EASED = easeInOut,
  LEAD = 0.09,
  FPS = 60;
// The right fist from the middle of his chest, for an axe that points this far to the side of his chest and this far up.
const reach = (side, up) => {
  const aim = Math.max(-100, Math.min(100, side)) * RADIANS_PER_DEGREE,
    sin = Math.sin(aim),
    high = EASED(up / 135);
  return [0.27 * sin + 0.06, (up < 0 ? 0.004 * up : 0) + 0.07 + 0.62 * high, 0.6 - 0.2 * Math.abs(sin) - 0.24 * high];
};
const chestOf = pose => trunkBones(BODY_SIZES, pose, 0.35).chest;
const inChest = (pose, point) => {
  const chest = chestOf(pose),
    offset = sub(point, chest.at);
  return [dot(offset, chest.x), dot(offset, chest.y), dot(offset, chest.z)];
};
// The haft's direction, and there the ways "right" and "down" that a roll is counted from.
const haft = ([side, up]) => {
  const angle = side * RADIANS_PER_DEGREE,
    hit = up * RADIANS_PER_DEGREE;
  return [
    [Math.sin(angle) * Math.cos(hit), Math.sin(hit), Math.cos(angle) * Math.cos(hit)],
    [Math.cos(angle), 0, -Math.sin(angle)],
    [Math.sin(angle) * Math.sin(hit), -Math.cos(hit), Math.cos(angle) * Math.sin(hit)],
  ];
};
const rollOf = (at, edge) => {
    const [, right, ahead] = haft(at);
    return Math.atan2(dot(edge, right), dot(edge, ahead)) / RADIANS_PER_DEGREE;
  },
  edgeOf = (at, roll) => {
    const [, right, ahead] = haft(at),
      turned = roll * RADIANS_PER_DEGREE;
    return addVectors(
      ahead.map(x => x * Math.cos(turned)),
      right,
      Math.sin(turned),
    );
  };
const STAND = (() => {
  const y = unit(GUARD.rd),
    at = [Math.atan2(y[0], y[2]) / RADIANS_PER_DEGREE, Math.asin(y[1]) / RADIANS_PER_DEGREE],
    reached = reach(at[0] + GUARD.c[1], at[1]);
  return {
    axe: at,
    roll: rollOf(
      at,
      unit(
        sub(
          GUARD.ed,
          y.map(value => value * dot(GUARD.ed, y)),
        ),
      ),
    ),
    hand: sub(inChest(GUARD, GUARD.r), reached),
  };
})();
const half = distance => ((((distance + 540) % 360) + 360) % 360) - 180;
// The roll at every sample: only as much turning in his hands as it takes from one set moment to the next, spread evenly.
function rolls(at, times, set, even) {
  const free = [set[0][1]];
  for (let i = 1; i < at.length; i++) {
    const low = haft(at[i - 1])[0],
      high = haft(at[i])[0],
      edge = edgeOf(at[i - 1], free[i - 1]),
      direction = unit(
        sub(
          edge,
          high.map(fromRoll => fromRoll * dot(edge, high)),
        ),
      );
    free.push(free[i - 1] + half(rollOf(at[i], direction) - free[i - 1]));
  }
  const near = time => {
    let nearest = 0;
    times.forEach((fromRoll, i) => {
      if (Math.abs(fromRoll - time) < Math.abs(times[nearest] - time)) nearest = i;
    });
    return nearest;
  };
  let off = 0;
  const corners = set.map(([time, direction], next) => {
    off = next ? off + half(direction - free[near(time)] - off) : 0;
    return [time, off];
  });
  return free.map((value, i) => {
    let next = 1;
    while (next < corners.length - 1 && times[i] > corners[next][0]) next++;
    const [fromTime, fromRoll] = corners[next - 1],
      [toTime, toRoll] = corners[next],
      share = Math.max(0, Math.min(1, (times[i] - fromTime) / (toTime - fromTime))),
      eased = toTime - fromTime > 0.3 && !even ? 0.85 * share + 0.15 * EASED(share) : share;
    return value + fromRoll + (toRoll - fromRoll) * eased;
  });
}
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
  const ends = (name, values, end = values) =>
    back(swing[name] || [], name)?.concat([[total, ...end]]) || [[0, ...values], ...(swing[name] || []), [total, ...end]];
  const tracks = { axe: ends('axe', STAND.axe), body: ends('body', GUARD.c), hips: ends('hips', GUARD.p), slide: ends('slide', [0]) },
    look = ends0(swing.look, [GUARD.look], total),
    spin = [[0, 0], ...(swing.spin || []), [total, turns]],
    up = ends0(swing.up, [0], total);
  const go = time => (move.go && !move.leap ? valueAlong(move.go, time) / BODY_SCALE : 0),
    turned0 = time => trackAt(spin, time)[0],
    count = Math.round(total * FPS),
    list = Array.from({ length: count + 1 }, (unused, i) => (i / count) * total),
    at = list.map(item => trackAt(tracks.axe, item));
  // the edge points where the head is going, at the start, middle and end of the blow
  const way = time => {
    const step = 0.01,
      aim = trackAt(tracks.axe, time - step),
      value = trackAt(tracks.axe, time + step),
      chest = trackAt(tracks.axe, time),
      side = (value[0] - aim[0] - (turned0(time + step) - turned0(time - step))) * Math.cos(chest[1] * RADIANS_PER_DEGREE);
    return Math.atan2(side, -(value[1] - aim[1])) / RADIANS_PER_DEGREE;
  };
  // lead: the same, but counted from the head's whole path, with his body, arms and steps; for blows where these carry the axe as much as
  // the haft's own swing.
  // Given as [time, degrees short of leading], so that the edge can come in evenly instead of snapping round.
  const headAt = time => {
    const aim = trackAt(tracks.axe, time),
      chest = trackAt(tracks.body, time),
      pose = { p: trackAt(tracks.hips, time), c: chest, turn: trackAt(tracks.body, time + LEAD)[1] * 0.58 },
      hit = addVectors(
        pointOnBone(chestOf(pose), reach(aim[0] + chest[1], aim[1])),
        haft(aim)[0],
        BODY_SIZES.blade + trackAt(tracks.slide, time)[0],
      ),
      fighter = turnBack(hit, turned0(time), 1);
    fighter[2] += go(time);
    return fighter;
  };
  const leadAt = time => {
    const values = turnBack(sub(headAt(time + 0.01), headAt(time - 0.01)), turned0(time), -1),
      at = trackAt(tracks.axe, time),
      y = haft(at)[0];
    return rollOf(
      at,
      sub(
        values,
        y.map(x => x * dot(values, y)),
      ),
    );
  };
  const blade = move.hits.filter(hit => hit.by === 'axe'),
    bladeStart = blade[0]?.at,
    bladeEnd = blade.at(-1)?.end,
    set = [
      [0, start ? start.roll : STAND.roll],
      ...(swing.lead?.map(([time, off = 0]) => [time, leadAt(time) + off]) ||
        swing.edge ||
        (blade.length
          ? (bladeEnd - bladeStart > 0.5 ? [bladeStart, bladeEnd] : [bladeStart, (bladeStart + bladeEnd) / 2, bladeEnd]).map(time => [
              time,
              way(time),
            ])
          : [])),
      ...(swing.over || []).map(([time, values]) => [time, way(bladeEnd) + values]),
      [total, STAND.roll],
    ],
    roll = rolls(at, list, set, !!swing.after);
  const { pacing, treads } = placeFeet({
    m: move,
    turns,
    steps: [swing.right || [], swing.left || []],
    rest: [GUARD.fr, GUARD.fl],
    first: start ? [start.right, start.left] : [GUARD.fr, GUARD.fl],
    turned: turned0,
    scale: BODY_SCALE,
    high: 0.07,
    quick: 0.6,
  });
  const feet = ['right', 'left'].map((name, i) => {
    if (swing.air) {
      const rows = ends(name, i ? GUARD.fl : GUARD.fr);
      return time => trackAt(rows, time);
    }
    return pacing(i);
  });
  const firstKey = swing.axe[0][0],
    last = swing.axe.at(-1)[0];
  const pose = (time, i) => {
    const aim = at[i],
      hipsAt = trackAt(tracks.body, time + LEAD)[1] * 0.58,
      fromIndex = start ? 1 : EASED(time / 0.12),
      pose = {
        ...GUARD,
        t: +time.toFixed(4),
        p: trackAt(tracks.hips, time),
        c: trackAt(tracks.body, time),
        sl: trackAt(tracks.slide, time)[0],
        turn: GUARD.turn + (hipsAt - GUARD.turn) * fromIndex,
        look: trackAt(look, time)[0],
        spin: turned0(time),
        up: trackAt(up, time)[0],
        fr: feet[0](time),
        fl: feet[1](time),
      };
    const row = (start && time < last ? 0 : 1 - EASED(time / firstKey)) + EASED((time - last) / (total - last)),
      values = reach(aim[0] + pose.c[1], aim[1]).map((x, index) => x + STAND.hand[index] * row);
    pose.rd = haft(aim)[0];
    pose.ed = edgeOf(aim, roll[i]);
    pose.r = pointOnBone(chestOf(pose), values);
    return pose;
  };
  const keys = list.map(pose);
  return { keys, tracks, treads, roll: time => roll[Math.round((time / total) * count)] };
}
const ends0 = (rows = [], value, total) => [[0, ...value], ...rows, [total, ...value]];

// His basic blows come at the times of every weapon of the class (weapon-classes.js); all his other attacks are his own and keep theirs.
// Clarence, 31 Dec 2026.
const share = playAtClassTimes('greataxe', ENEMY_NUMBERS.chop, 0.22);
// hits: when each blow can land and with what. by: axe, or body for the stomp (then only ring counts); ring: also hits everyone standing
// within this
// many metres. follows: how fast he goes after somebody thrown back between two turns of a whirl, in metres a second. go: metres travelled
// by time (times the distance for a leap).
// aim: until when he still turns to the player. chain: from here the next move of a string can start. crack: the ground cracks at the
// landing.
const chop = share(
  {
    name: 'Wide chop',
    side: 'parryL',
    total: 1.95,
    aim: 0.6,
    chain: 1.02,
    ...HURT.chop,
    hits: [{ at: 0.74, end: 0.94, by: 'axe' }],
    go: [
      [0.4, 0],
      [0.7, 1.3],
    ],
    swing: {
      over: [[1.02, -26]],
      axe: [
        [0.34, 112, 52],
        [0.5, 138, 42],
        [0.58, 130, 32],
        [0.66, 102, 13],
        [0.74, 58, -5],
        [0.84, 0, -12],
        [0.94, -58, -7],
        [1.02, -96, 4],
        [1.13, -122, 18],
        [1.32, -116, 24],
        [1.66, -30, 54],
      ],
      body: [
        [0.3, 2, -28, 4],
        [0.47, 0, -44, 6],
        [0.56, 2, -39, 5],
        [0.68, 9, -14, 1],
        [0.8, 16, 12, -3],
        [0.92, 17, 34, -5],
        [1.04, 16, 47, -5],
        [1.16, 13, 50, -5],
        [1.36, 12, 45, -4],
        [1.68, 12, 16, 0],
      ],
      hips: [
        [0.32, 0.03, -0.07, -0.06],
        [0.48, 0.05, -0.1, -0.06],
        [0.64, 0.01, -0.12, 0.02],
        [0.78, -0.03, -0.14, 0.06],
        [1.02, -0.02, -0.1, 0.05],
        [1.45, 0, -0.06, 0.01],
      ],
      slide: [
        [0.3, 0.16],
        [0.5, 0.18],
        [0.74, 0],
        [1.15, 0],
        [1.55, 0.1],
      ],
      left: [
        [0.42, 0.68, -0.21, 0.34],
        [1.4, 1.64, -0.21, 0.12],
      ],
      right: [
        [0.72, 1.0, 0.21, -0.14],
        [1.64, 1.86, 0.21, -0.06],
      ],
    },
  },
  'slash1',
);
// The axe swings on past his left shoulder, over it and comes down to the other side; then he hefts it up again.
const chop2 = share(
  {
    name: 'Back chop',
    side: 'parryR',
    total: 2.0,
    aim: 0.42,
    chain: 1.0,
    ...HURT.chop2,
    hits: [{ at: 0.6, end: 0.8, by: 'axe' }],
    go: [
      [0.3, 0],
      [0.58, 1.3],
    ],
    swing: {
      lead: [[0.44, 24], [0.52, 8], [0.62], [0.8]],
      axe: [
        [0.12, -145, 0],
        [0.26, -175, 35],
        [0.36, -157, 43],
        [0.44, -134, 49],
        [0.52, -88, 43],
        [0.6, -32, 27],
        [0.7, 16, 6],
        [0.8, 48, -2],
        [0.92, 66, -1],
        [1.08, 74, 4],
        [1.24, 72, 3],
        [1.6, 68, 28],
      ],
      body: [
        [0.12, 9, 55, -6],
        [0.26, -2, 60, -8],
        [0.36, -3, 57, -7],
        [0.46, 3, 38, -4],
        [0.56, 14, 11, 0],
        [0.66, 22, -6, 3],
        [0.8, 24, -24, 5],
        [0.96, 21, -32, 6],
        [1.2, 19, -30, 5],
        [1.6, 14, -4, 1],
      ],
      hips: [
        [0.16, -0.04, -0.08, 0.02],
        [0.34, -0.05, -0.06, -0.03],
        [0.5, -0.01, -0.1, 0.04],
        [0.68, 0.02, -0.16, 0.07],
        [0.95, 0.03, -0.14, 0.06],
        [1.24, 0.02, -0.13, 0.05],
        [1.6, 0, -0.07, 0.01],
      ],
      slide: [
        [0.3, 0.1],
        [0.6, 0],
        [1.2, 0],
        [1.6, 0.1],
      ],
      left: [
        [0.28, 0.54, -0.21, 0.34],
        [1.46, 1.7, -0.21, 0.12],
      ],
      right: [
        [0.04, 0.26, 0.21, -0.06],
        [0.62, 0.88, 0.21, -0.12],
        [1.7, 1.92, 0.21, -0.06],
      ],
    },
  },
  'slash2',
  null,
); // null: all of it in the class's time, or his haft comes too near someone who hugs him
// The axe stays in the ground for a moment: the best opening after a parryable blow. He pulls twice before it comes free.
const cleave = {
  name: 'Skullsplitter',
  side: 'parryL',
  heavy: true,
  slam: true,
  total: 2.95,
  aim: 0.78,
  ...HURT.cleave,
  hits: [{ at: 0.98, end: 1.1, by: 'axe' }],
  go: [
    [0.62, 0],
    [0.94, 1.6],
  ],
  swing: {
    edge: [
      [0.74, 0],
      [2.18, 0],
    ],
    axe: [
      [0.16, 58, 38],
      [0.42, 30, 92],
      [0.62, 10, 128],
      [0.74, 6, 136],
      [0.82, 4, 126],
      [0.9, 2, 99],
      [0.98, 0, 50],
      [1.05, 0, 11],
      [1.09, 0, 9.5],
      [1.5, 0, 10],
      [1.94, 0, 9.5],
      [2.06, 0, 15],
      [2.18, 0, 10],
      [2.34, 8, 20],
      [2.62, 34, 34],
    ],
    body: [
      [0.14, 17, 6, 0],
      [0.4, -4, -4, 0],
      [0.62, -14, -5, 0],
      [0.76, -15, -4, 0],
      [0.88, 2, 0, 0],
      [1.0, 28, 2, 0],
      [1.06, 36, 3, 0],
      [1.25, 33, 3, 0],
      [1.55, 34.5, 3, 0],
      [1.9, 33, 3, 0],
      [1.98, 37, 3, 1],
      [2.1, 24, -3, 2],
      [2.2, 33, 3, 0],
      [2.36, 12, -2, 1],
      [2.62, 6, 4, 0],
    ],
    hips: [
      [0.16, 0, -0.1, 0],
      [0.42, 0, -0.01, -0.04],
      [0.7, 0, 0.03, -0.06],
      [0.84, 0, -0.04, 0.02],
      [0.98, 0, -0.15, 0.06],
      [1.05, 0, -0.19, 0.07],
      [1.25, 0, -0.165, 0.07],
      [1.9, 0, -0.17, 0.07],
      [2.08, 0, -0.15, -0.01],
      [2.2, 0, -0.17, 0.04],
      [2.4, 0, -0.09, -0.07],
      [2.66, 0, -0.05, -0.02],
    ],
    slide: [
      [0.18, 0.22],
      [0.7, 0.2],
      [0.98, 0],
      [1.95, 0],
      [2.2, 0.1],
      [2.6, 0.1],
    ],
    left: [
      [0.58, 0.9, -0.21, 0.36],
      [2.62, 2.86, -0.21, 0.12],
    ],
    right: [
      [0.86, 1.1, 0.23, -0.2],
      [2.24, 2.46, 0.23, -0.34, 0.05],
      [2.46, 2.68, 0.21, -0.06],
    ],
  },
};
// Low, round the player's feet.
const hook = {
  name: 'Low sweep',
  side: 'parryL',
  total: 2.0,
  aim: 0.56,
  ...HURT.hook,
  hits: [{ at: 0.76, end: 0.98, by: 'axe', tall: 1.5 }],
  go: [
    [0.44, 0],
    [0.72, 1.0],
  ],
  swing: {
    axe: [
      [0.34, 112, 12],
      [0.52, 136, -2],
      [0.6, 128, -6],
      [0.68, 100, -9],
      [0.76, 60, -12],
      [0.87, 0, -13],
      [0.98, -60, -8],
      [1.08, -98, 0],
      [1.2, -118, 8],
      [1.38, -112, 12],
      [1.7, -24, 40],
    ],
    body: [
      [0.36, 24, -28, 4],
      [0.5, 28, -40, 5],
      [0.6, 30, -34, 4],
      [0.74, 33, -8, 1],
      [0.87, 33, 16, -3],
      [1.0, 30, 38, -5],
      [1.14, 26, 46, -5],
      [1.36, 23, 42, -4],
      [1.7, 14, 16, 0],
    ],
    hips: [
      [0.36, 0.04, -0.19, -0.04],
      [0.54, 0.05, -0.21, -0.04],
      [0.8, 0, -0.23, 0.05],
      [1.02, -0.03, -0.21, 0.05],
      [1.36, -0.02, -0.17, 0.03],
      [1.7, 0, -0.08, 0],
    ],
    slide: [
      [0.32, 0.14],
      [0.5, 0.14],
      [0.76, 0],
      [1.2, 0],
      [1.6, 0.08],
    ],
    left: [
      [0.4, 0.7, -0.25, 0.3],
      [1.44, 1.68, -0.21, 0.12],
    ],
    right: [
      [0.1, 0.32, 0.26, -0.1],
      [0.78, 1.04, 0.25, -0.16],
      [1.68, 1.9, 0.21, -0.06],
    ],
  },
};
// He bounds at the player with the axe over his right shoulder and brings it down across him; one more step before he can stop.
const charge = {
  name: 'Charging chop',
  side: 'parryL',
  heavy: true,
  slam: true,
  total: 2.25,
  aim: 0.7,
  ...HURT.charge,
  hits: [{ at: 0.96, end: 1.1, by: 'axe' }],
  go: [
    [0.3, 0],
    [0.5, 0.8],
    [0.7, 2.3],
    [0.92, 4.2],
    [1.06, 4.6],
  ],
  swing: {
    edge: [
      [0.91, -40],
      [1.11, -47],
      [1.44, -47],
    ],
    axe: [
      [0.3, 104, 64],
      [0.54, 116, 76],
      [0.6, 117, 72],
      [0.7, 114, 77],
      [0.79, 100, 72],
      [0.87, 72, 62],
      [0.96, 32, 34],
      [1.04, -10, 9],
      [1.12, -32, 5],
      [1.24, -44, 6],
      [1.44, -42, 10],
      [1.84, 18, 32],
    ],
    body: [
      [0.28, 14, -22, 3],
      [0.5, 18, -34, 5],
      [0.7, 10, -38, 5],
      [0.8, 8, -28, 3],
      [0.92, 20, -2, 0],
      [1.04, 30, 18, -3],
      [1.16, 31, 28, -4],
      [1.3, 34, 29, -4],
      [1.5, 26, 25, -3],
      [1.88, 14, 11, 0],
    ],
    hips: [
      [0.24, 0, -0.13, -0.06],
      [0.4, 0, -0.05, 0.03],
      [0.5, 0, -0.12, 0.03],
      [0.6, 0, -0.05, 0.04],
      [0.7, 0, -0.12, 0.04],
      [0.81, 0, -0.05, 0.05],
      [0.94, 0, -0.14, 0.07],
      [1.06, 0, -0.19, 0.08],
      [1.3, 0, -0.17, 0.09],
      [1.5, 0, -0.14, 0.05],
      [1.88, 0, -0.07, 0.01],
    ],
    slide: [
      [0.3, 0.18],
      [0.74, 0.18],
      [0.98, 0],
      [1.4, 0],
      [1.8, 0.1],
    ],
    left: [
      [0.26, 0.5, -0.2, 0.3, 0.09],
      [0.68, 0.92, -0.2, 0.34, 0.1],
      [1.56, 1.8, -0.21, 0.12],
    ],
    right: [
      [0.44, 0.7, 0.2, 0.3, 0.1],
      [0.88, 1.1, 0.2, -0.22],
      [1.16, 1.4, 0.22, -0.06],
    ],
  },
};
// Quick, for someone standing under his arms.
const short = {
  name: 'Short chop',
  side: 'parryL',
  total: 1.3,
  aim: 0.34,
  chain: 0.8,
  ...HURT.short,
  hits: [{ at: 0.44, end: 0.56, by: 'axe' }],
  go: [
    [0.18, 0],
    [0.42, 0.7],
  ],
  swing: {
    edge: [
      [0.4, -14],
      [0.56, -22],
      [0.8, -24],
    ],
    axe: [
      [0.17, 54, 72],
      [0.25, 48, 80],
      [0.32, 40, 74],
      [0.38, 28, 59],
      [0.44, 13, 37],
      [0.5, 0, 14],
      [0.57, -7, 3],
      [0.7, -9, 3],
      [1.0, 28, 20],
    ],
    body: [
      [0.16, 6, -6, 1],
      [0.26, 2, -12, 2],
      [0.38, 10, -4, 0],
      [0.5, 21, 8, -1],
      [0.62, 22, 11, -1],
      [0.98, 15, 9, 0],
    ],
    hips: [
      [0.22, 0, -0.05, -0.04],
      [0.4, 0, -0.09, 0.02],
      [0.52, 0, -0.13, 0.05],
      [0.7, 0, -0.12, 0.05],
    ],
    slide: [
      [0.2, 0.14],
      [0.46, 0],
      [0.8, 0],
      [1.05, 0.06],
    ],
    left: [
      [0.16, 0.4, -0.21, 0.26],
      [0.94, 1.14, -0.21, 0.12],
    ],
    right: [
      [0.5, 0.72, 0.21, -0.1],
      [1.12, 1.28, 0.21, -0.06, 0.03],
    ],
  },
};
// Round on the spot for someone behind him, over his right or his left side: one foot opens, the body turns over it, the other foot swings
// round.
const behind = {
  name: 'Turning axe',
  side: 'parryR',
  total: 2.0,
  aim: 0,
  turns: -180,
  ...HURT.behind,
  hits: [{ at: 0.66, end: 0.94, by: 'axe' }],
  go: [
    [0, 0],
    [1, 0],
  ],
  swing: {
    lead: [[0.32, 107], [0.7], [0.8], [0.94]],
    axe: [
      [0.26, 20, 42],
      [0.42, -30, 32],
      [0.54, -50, 25],
      [0.66, -40, 16],
      [0.8, -10, -1],
      [0.94, 22, -6],
      [1.06, 46, -6],
      [1.2, 60, -2],
      [1.4, 62, 4],
      [1.7, 68, 30],
    ],
    body: [
      [0.24, 10, 22, -3],
      [0.4, 9, 36, -5],
      [0.52, 12, 26, -3],
      [0.7, 17, 2, 1],
      [0.88, 18, -20, 4],
      [1.06, 16, -30, 5],
      [1.3, 14, -26, 4],
      [1.68, 12, -2, 0],
    ],
    hips: [
      [0.4, -0.03, -0.1, 0],
      [0.66, 0, -0.13, 0],
      [0.95, 0.02, -0.13, 0.02],
      [1.45, 0, -0.07, 0],
    ],
    slide: [
      [0.35, 0.1],
      [0.64, 0],
      [1.25, 0],
      [1.65, 0.08],
    ],
    look: [
      [0.22, -10],
      [0.6, -2],
    ],
    spin: [
      [0.28, 3],
      [0.42, -8],
      [0.58, -58],
      [0.72, -110],
      [0.86, -155],
      [0.98, -176],
      [1.08, -180],
    ],
    right: [
      [0.26, 0.5, 0.25, -0.08],
      [0.76, 0.98, 0.23, -0.02],
    ],
    left: [
      [0.5, 0.76, -0.24, 0.08],
      [1.44, 1.66, -0.21, 0.12],
    ],
  },
};
const behindL = {
  name: 'Turning axe',
  side: 'parryL',
  total: 2.0,
  aim: 0,
  turns: 180,
  ...HURT.behindL,
  hits: [{ at: 0.66, end: 1.12, by: 'axe' }],
  go: [
    [0, 0],
    [1, 0],
  ],
  swing: {
    axe: [
      [0.26, 86, 44],
      [0.42, 102, 34],
      [0.54, 96, 20],
      [0.66, 74, 6],
      [0.8, 42, -4],
      [0.96, 6, -8],
      [1.1, -30, -7],
      [1.24, -54, -1],
      [1.42, -58, 8],
      [1.74, -2, 42],
    ],
    body: [
      [0.24, 10, -20, 3],
      [0.4, 9, -36, 5],
      [0.52, 12, -28, 3],
      [0.7, 17, -4, -1],
      [0.88, 18, 18, -4],
      [1.08, 16, 32, -5],
      [1.32, 14, 30, -4],
      [1.7, 12, 13, 0],
    ],
    hips: [
      [0.4, 0.03, -0.1, 0],
      [0.66, 0, -0.13, 0],
      [0.95, -0.02, -0.13, 0.02],
      [1.45, 0, -0.07, 0],
    ],
    slide: [
      [0.35, 0.1],
      [0.64, 0],
      [1.3, 0],
      [1.7, 0.08],
    ],
    look: [
      [0.22, -10],
      [0.6, -2],
    ],
    spin: [
      [0.28, -3],
      [0.42, 8],
      [0.58, 56],
      [0.72, 106],
      [0.86, 150],
      [1.0, 175],
      [1.1, 180],
    ],
    left: [
      [0.26, 0.5, -0.25, 0.06],
      [0.76, 0.98, -0.23, 0.14],
    ],
    right: [
      [0.5, 0.76, 0.24, 0.02],
      [1.46, 1.68, 0.21, -0.06],
    ],
  },
};
// He runs with the axe trailing behind him, on the ground, and tears it upwards. It pulls him onto his toes and a step back.
const rush = {
  name: 'Dragging uppercut',
  side: 'parryL',
  heavy: true,
  total: 2.7,
  aim: 1.05,
  ...HURT.rush,
  hits: [{ at: 1.24, end: 1.42, by: 'axe' }],
  go: [
    [0.3, 0],
    [0.58, 1.5],
    [0.85, 3.5],
    [1.12, 5.4],
    [1.24, 5.8],
    [1.36, 6.0],
  ],
  swing: {
    lead: [[1.1], [1.54]],
    axe: [
      [0.38, 136, -11],
      [0.8, 148, -11],
      [0.98, 150, -11],
      [1.08, 120, -9],
      [1.16, 70, -12],
      [1.24, 24, -11],
      [1.31, 4, 10],
      [1.4, -6, 40],
      [1.5, -14, 73],
      [1.62, -20, 98],
      [1.78, -22, 110],
      [2.0, -14, 100],
      [2.36, 30, 66],
    ],
    body: [
      [0.36, 24, -32, 4],
      [0.8, 28, -37, 3],
      [0.98, 29, -38, 4],
      [1.1, 28, -22, 2],
      [1.22, 22, 0, -1],
      [1.34, 8, 18, -3],
      [1.48, -9, 26, -4],
      [1.68, -12, 28, -4],
      [1.95, -6, 24, -3],
      [2.36, 9, 12, 0],
    ],
    hips: [
      [0.36, 0, -0.17, -0.04],
      [0.46, 0, -0.1, 0.02],
      [0.58, 0, -0.17, 0.03],
      [0.71, 0, -0.1, 0.03],
      [0.85, 0, -0.17, 0.03],
      [0.98, 0, -0.11, 0.03],
      [1.12, 0, -0.19, 0.04],
      [1.26, 0, -0.14, 0.06],
      [1.48, 0, 0.02, 0.05],
      [1.74, 0, -0.01, 0.0],
      [2.0, 0, -0.05, -0.02],
      [2.36, 0, -0.06, 0],
    ],
    slide: [
      [0.36, 0.08],
      [1.0, 0.06],
      [1.24, 0],
      [1.6, 0],
      [2.0, 0.12],
      [2.4, 0.1],
    ],
    left: [
      [0.3, 0.58, -0.2, 0.3, 0.09],
      [0.85, 1.12, -0.21, 0.32, 0.09],
      [1.62, 1.9, -0.21, 0.12],
    ],
    right: [
      [0.56, 0.85, 0.2, 0.3, 0.09],
      [1.12, 1.36, 0.21, -0.16],
      [2.06, 2.28, 0.21, -0.06],
    ],
  },
};
// THE SPECIAL. Can't be parried: he crouches, leaps high at the player and stamps one foot into the ground, which cracks. Hits everyone
// near who stands on it.
const stomp = {
  name: 'Earthbreaker',
  side: 'parryL',
  heavy: true,
  slam: true,
  crack: true,
  leap: [0.3, 6],
  total: 3.1,
  aim: 0.86,
  ...HURT.stomp,
  hits: [{ at: 1.56, end: 1.64, by: 'body', ring: 4.6 }],
  go: [
    [0.84, 0],
    [1.52, 1],
  ],
  swing: {
    air: true,
    axe: [
      [0.3, 72, 34],
      [0.58, 80, 14],
      [0.72, 80, 12],
      [0.86, 66, 42],
      [1.04, 48, 80],
      [1.24, 42, 94],
      [1.38, 44, 84],
      [1.52, 54, 50],
      [1.64, 64, 22],
      [1.78, 65, 18],
      [2.05, 63, 24],
      [2.5, 62, 36],
    ],
    body: [
      [0.4, 24, 0, 0],
      [0.66, 31, 0, 0],
      [0.8, 33, 1, 0],
      [0.92, 8, 2, 0],
      [1.1, -9, 3, 0],
      [1.3, -10, 4, 0],
      [1.46, 4, 4, 0],
      [1.58, 24, 5, 0],
      [1.66, 34, 5, 0],
      [1.88, 26, 5, 0],
      [2.4, 22, 6, 0],
      [2.8, 15, 8, 0],
    ],
    hips: [
      [0.4, 0, -0.18, -0.03],
      [0.66, 0, -0.25, -0.04],
      [0.79, 0, -0.29, -0.04],
      [0.9, 0, -0.04, 0],
      [1.02, 0, 0.03, 0],
      [1.42, 0, 0.02, 0],
      [1.55, 0, -0.08, 0.03],
      [1.63, 0, -0.28, 0.05],
      [1.86, 0, -0.22, 0.05],
      [2.4, 0, -0.18, 0.04],
      [2.82, 0, -0.08, 0],
    ],
    up: [
      [0.9, 0],
      ...Array.from({ length: 11 }, (unused, i) => {
        const share = (i + 1) / 12;
        return [0.9 + 0.66 * share, 4 * 1.3 * share * (1 - share)];
      }),
      [1.56, 0],
    ],
    look: [
      [0.4, -18],
      [0.78, -26],
      [0.98, -4],
      [1.22, 16],
      [1.42, 18],
      [1.58, 0],
      [1.7, -8],
      [2.4, -10],
    ],
    right: [
      [0.89, ...GUARD.fr],
      [0.95, 0.21, 0.04, -0.055],
      [1.02, 0.22, 0.1, 0.02],
      [1.22, 0.22, 0.4, 0.26],
      [1.4, 0.22, 0.4, 0.32],
      [1.49, 0.22, 0.05, 0.28],
      [1.56, 0.22, 0, 0.28],
      [2.5, 0.22, 0, 0.28],
      [2.57, 0.22, 0.05, 0.265],
      [2.75, 0.21, 0.05, -0.045],
      [2.82, ...GUARD.fr],
    ],
    left: [
      [0.89, ...GUARD.fl],
      [0.95, -0.21, 0.04, 0.115],
      [1.04, -0.21, 0.07, -0.02],
      [1.24, -0.2, 0.16, -0.14],
      [1.42, -0.22, 0.12, -0.17],
      [1.49, -0.22, 0.05, -0.16],
      [1.56, -0.22, 0, -0.16],
      [2.16, -0.22, 0, -0.16],
      [2.23, -0.22, 0.05, -0.145],
      [2.41, -0.21, 0.05, 0.105],
      [2.48, ...GUARD.fl],
    ],
  },
};
// Can't be parried: two full turns with the axe held out before him, the edge going first, leaning back against it. Then he staggers,
// dizzy.
const whirlSteps = (first, side) =>
  Array.from({ length: 5 }, (unused, i) => {
    const start = 1.0 + (2 * i + first) * 0.145,
      value = turnBack([side * 0.23, 0, -side * 0.02], 38, 1);
    return [start, start + 0.145, value[0], value[2], 0.06];
  });
const whirl = {
  name: 'Red whirlwind',
  side: 'parryL',
  heavy: true,
  total: 3.5,
  aim: 0.8,
  turns: 720,
  follows: 1.2,
  dizzy: [2.4, 3.15],
  ...HURT.whirl,
  hits: [0, 1].map(i => ({ at: 1.1 + i * 0.58, end: 1.67 + i * 0.58, by: 'axe' })),
  go: [
    [1.0, 0],
    [2.26, 3.0],
  ],
  swing: {
    axe: [
      [0.4, 92, 34],
      [0.72, 108, 24],
      [0.92, 100, 12],
      [1.1, 74, 2],
      [1.3, 48, -6],
      [1.7, 40, -7],
      [2.14, 36, -7],
      [2.36, -2, -9],
      [2.56, -36, -5],
      [2.8, -20, 8],
      [3.12, 40, 32],
    ],
    body: [
      [0.4, 12, -28, 3],
      [0.7, 13, -42, 5],
      [0.92, 10, -30, 2],
      [1.12, 4, -6, -3],
      [1.3, 3, 6, -6],
      [2.14, 3, 8, -6],
      [2.36, 14, 26, -8],
      [2.6, 20, 24, 5],
      [2.9, 18, 2, -5],
      [3.16, 14, 6, 2],
    ],
    hips: [
      [0.4, 0.03, -0.14, -0.03],
      [0.8, 0.05, -0.19, -0.04],
      [1.1, 0, -0.12, 0],
      [2.16, 0, -0.12, 0],
      [2.42, -0.06, -0.12, 0.02],
      [2.68, 0.05, -0.15, 0.02],
      [2.95, -0.03, -0.1, 0],
    ],
    slide: [
      [0.4, 0.12],
      [0.8, 0.12],
      [1.1, 0],
      [2.8, 0],
      [3.1, 0.06],
    ],
    spin: [
      [0.4, -14],
      [0.74, -24],
      [0.92, -14],
      [1.1, 46],
      [1.28, 146],
      [1.5, 282],
      [1.9, 528],
      [2.1, 648],
      [2.24, 708],
      [2.4, 746],
      [2.54, 752],
      [2.84, 712],
      [3.1, 724],
    ],
    right: [...whirlSteps(0, 1), [2.52, 2.72, 0.27, 0.1], [3.14, 3.36, 0.21, -0.06]],
    left: [...whirlSteps(1, -1), [2.74, 2.96, -0.25, 0.12]],
  },
};

// THE SHOULDER CHARGE_RULES. Can't be blocked or parried: he steps back, scrapes the ground with his foot like a bull, turns his left
// shoulder to
// the player with the axe trailing behind him, and runs. RAM_TIMES.run: when he sets off; from then on big-chop.js moves him,
// as far as the arena goes. cycle: seconds for a step with each foot, stand: the share of it a foot is on the ground, long: how far it
// reaches to the front and back then.
export const RAM_TIMES = { run: 1.1, cycle: 0.4, stand: 0.45, long: 0.36, most: 4.0 };
const ramming = (name, every, key) => {
  const out = [];
  for (let time = RAM_TIMES.run + 0.1; time < RAM_TIMES.most + 1e-6; time += every)
    out.push([+time.toFixed(4), ...key((time - RAM_TIMES.run) / RAM_TIMES.cycle)]);
  return out;
};
const ramFoot = (side, off) => share => {
    share = (((share + off) % 1) + 1) % 1;
    const { stand: standing, long: longStep } = RAM_TIMES,
      scale = (share - standing) / (1 - standing);
    return share < standing
      ? [side * 0.17, 0, longStep - (2 * longStep * share) / standing]
      : [side * 0.17, 0.2 * Math.sin(scale * Math.PI), -longStep + 2 * longStep * EASED(scale)];
  },
  beat = share => Math.cos(share * 4 * Math.PI);
const shoulder = {
  name: 'Shoulder charge',
  side: 'parryL',
  heavy: true,
  total: 4.6,
  aim: 0.9,
  run: RAM_TIMES.run,
  chain: RAM_TIMES.run + 2 * RAM_TIMES.cycle,
  ...HURT.shoulder,
  hits: [{ at: RAM_TIMES.run, end: RAM_TIMES.most, by: 'body' }],
  go: [
    [0.1, 0],
    [0.5, -1.3],
  ],
  swing: {
    air: true,
    axe: [
      [0.26, 96, 34],
      [0.5, 126, 14],
      [0.74, 144, -4],
      [1.0, 164, -9],
      [1.14, 172, -5],
      ...ramming('axe', 0.1, share => [172, -3 + 4 * beat(share)]),
    ],
    body: [
      [0.22, 8, -10, 2],
      [0.48, 4, -34, 2],
      [0.72, 20, -54, -8],
      [0.98, 27, -64, -14],
      [1.1, 20, -64, -30],
      ...ramming('body', 0.05, share => [17 + 3 * beat(share), -62 + 4 * Math.sin(share * 2 * Math.PI), -43]),
    ],
    hips: [
      [0.24, 0, -0.1, -0.03],
      [0.5, 0, -0.09, -0.06],
      [0.74, 0, -0.17, -0.05],
      [1.0, 0, -0.24, -0.09],
      [1.12, 0, -0.17, 0.03],
      ...ramming('hips', 0.05, share => [0, -0.155 - 0.025 * beat(share), 0.1]),
    ],
    look: [
      [0.5, -8],
      [0.98, -16],
      [1.2, -12],
      [RAM_TIMES.most, -12],
    ],
    left: [
      [0.1, ...GUARD.fl],
      [0.2, -0.21, 0.07, 0.1],
      [0.32, -0.21, 0, 0.16],
      [1.06, -0.2, 0, 0.16],
      [1.13, -0.18, 0.09, 0.16],
      ...ramming('left', 1 / 60, ramFoot(-1, 0.0)),
    ],
    right: [
      [0.26, ...GUARD.fr],
      [0.36, 0.21, 0.07, -0.12],
      [0.48, 0.22, 0, -0.2],
      [0.56, 0.22, 0.03, -0.16],
      [0.64, 0.21, 0.08, 0.04],
      [0.7, 0.21, 0.015, 0.02],
      [0.86, 0.22, 0.004, -0.34],
      [1.04, 0.21, 0, -0.34],
      [1.12, 0.19, 0.05, -0.34],
      ...ramming('right', 1 / 60, ramFoot(1, 0.5)),
    ],
  },
};
// How it ends: he digs both heels in, slides, sways and gets his breath back. An opening.
const halt = {
  name: 'slide to a stop',
  side: 'parryL',
  heavy: true,
  calls: true,
  total: 1.75,
  aim: 0,
  ...HURT.halt,
  hits: [{ at: 0, end: 0.52, by: 'body' }],
  go: [
    [0, 0],
    [1, 0],
  ],
  swing: {
    axe: [
      [0.16, 132, 2],
      [0.36, 100, 14],
      [0.6, 80, 2],
      [0.86, 72, -4],
      [1.1, 72, 0],
      [1.4, 66, 28],
    ],
    body: [
      [0.14, 0, -46, -10],
      [0.32, -12, -26, 2],
      [0.54, 4, -4, 4],
      [0.8, 27, 4, 0],
      [1.02, 22, 2, 0],
      [1.2, 26, 4, 0],
      [1.46, 15, 8, 0],
    ],
    hips: [
      [0.14, 0, -0.2, -0.1],
      [0.34, 0, -0.2, -0.13],
      [0.56, 0, -0.13, -0.02],
      [0.82, 0, -0.17, 0.02],
      [1.02, 0, -0.13, 0.01],
      [1.2, 0, -0.16, 0.01],
      [1.48, 0, -0.08, 0],
    ],
    look: [
      [0.3, 4],
      [0.8, 8],
      [1.1, 2],
      [1.4, 4],
    ],
    left: [
      [0.0, 0.12, -0.22, 0.32, 0.04],
      [0.62, 0.84, -0.23, 0.16],
    ],
    right: [
      [0.02, 0.16, 0.22, 0.12, 0.05],
      [0.92, 1.12, 0.21, -0.06],
    ],
  },
};

const ready = {};
const build = (id, move) => {
  const fighter = flow(move, move.swing);
  ready[id] = { ...fighter, chain: move.chain, at: time => ({ ...bossPose({ keys: fighter.keys }, time), roll: fighter.roll(time) }) };
  return { keys: fighter.keys, treads: fighter.treads };
};
// Clarence, 30 Dec 2026: "Make his 3rd blow faster". It lands .30 s sooner than it was drawn; the axe stays in the ground as long as
// before.
// Clarence, 31 Dec 2026: "make it so all hits are aimed with the edge of his axe". When he may give way in each blow with the axe, in
// seconds, so that the player stands where the edge comes past and not under the haft; how far is up to the player's distance, see
// HIT_PLACES.
const BACKS = {
  chop: [0.14, 0.66],
  chop2: [0.04, 0.52],
  cleave: [0.08, 0.6],
  hook: [0.12, 0.7],
  charge: [0.14, 0.84],
  short: [0.02, 0.5],
  behind: [0.1, 0.76],
  behindL: [0.1, 0.84],
  rush: [0.14, 1.1],
  whirl: [0.1, 0.96],
};
const order = {
  chop,
  chop2,
  cleave: retimeMove(cleave, [[0.98, 0.68]]),
  hook,
  charge,
  short: retimeMove(short, [[0.44, 0.54]]),
  behind,
  behindL,
  rush,
  stomp,
  whirl,
  shoulder,
  halt,
};
export const BOSS_MOVES = Object.fromEntries(
  Object.entries(order).map(([name, { swing, ...move }]) => {
    const was = name === 'chop2' ? 'chop' : name === 'halt' && 'shoulder';
    if (was) {
      const from = ready[was],
        pose = from.at(from.chain);
      swing.after = { ...from, pose: { roll: pose.roll, right: pose.fr, left: pose.fl } };
    }
    if (BACKS[name]) move.backs = [...BACKS[name], Math.max(1, 0.6 * move.go.at(-1)[1])];
    return [
      name,
      {
        ...move,
        id: name,
        ...build(name, { ...move, swing }),
        hits: move.hits.map(hit => ({
          damage: move.damage,
          posture: move.posture,
          heavy: !!move.heavy,
          side: move.side,
          tall: name === 'shoulder' || name === 'halt' ? 3.2 : 1.7,
          ...hit,
        })),
        turns: move.turns || 0,
      },
    ];
  }),
);
// Where the edge of the axe comes past, for every blow with it.
export const HIT_PLACES = hitsOfMoves(
  Object.entries(BOSS_MOVES).filter(([, bossMove]) => bossMove.backs),
  (move, time) => {
    const [low, high] = axeLine(bossPose(move, time))[1];
    return low.map((value, axis) => (value + high[axis]) / 2);
  },
);
for (const name in HIT_PLACES) BOSS_MOVES[name].backs[2] = HIT_PLACES[name].share;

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
          eased = EASED(share);
        pose[foot] = start[foot].map((value, x) => value + (end[foot][x] - value) * eased);
        if (way > 0.015) pose[foot][1] += Math.min(0.07, 0.02 + way * 0.25) * Math.sin(share * Math.PI);
      }
      return pose;
    });
  return { ...move, keys };
};

const KNEELING = { p: [0, -0.3, 0.02], fr: [0.2, 0, 0.22], fl: [-0.19, 0.03, -0.3] };
// the axe stands on its head, he leans on it
const LEAN = { c: [24, 0, 0], r: [0.34, 1.1, 0.42], rd: [0, -1, 0.06], ed: [0, 0.1, 1], two: 0, l: [-0.34, 0.46, 0.42] };
const CHEST = { two: 0, r: [0.62, 1.0, 0.02], rd: [0.7, 0.68, -0.1], ed: [0, 0, 1] };
export const BOSS_CLIPS = Object.fromEntries(
  Object.entries({
    guard: { total: 1, keys: [{ t: 0, ...GUARD }] },
    recoil: {
      total: 0.85,
      keys: [
        { t: 0, ...GUARD },
        {
          t: 0.12,
          c: [-18, -24, 0],
          p: [0, -0.04, -0.1],
          two: 0,
          r: [0.62, 1.34, -0.06],
          rd: [0.5, 0.8, -0.4],
          ed: [0.4, 0, 0.9],
          l: [-0.66, 0.96, 0.1],
          fr: [0.21, 0, -0.28],
          fl: [-0.21, 0.06, -0.08],
        },
        { t: 0.55, c: [-10, -16, 0], p: [0, -0.06, -0.1], r: [0.62, 1.08, 0.02], rd: [0.6, 0.74, -0.2], fl: [-0.21, 0, -0.1] },
        { t: 0.85, ...GUARD },
      ],
    },
    stagger: {
      total: 3.0,
      keys: [
        { t: 0, ...GUARD, c: [-14, 10, 0] },
        { t: 0.35, ...KNEELING, ...LEAN, look: 14 },
        { t: 1.2, ...KNEELING, ...LEAN, c: [29, -3, -3], look: 20 },
        { t: 2.0, ...KNEELING, ...LEAN, c: [26, 4, 2], look: 16 },
        { t: 2.55, ...KNEELING, ...LEAN, c: [29, 0, 0], look: 20 },
        { t: 3.0, ...GUARD },
      ],
    },
    // A critical strike, the weapon stays in him for .35 s and hauls him forwards over his axe, whichever weapon it is, face up to the
    // player; then it tears free and he is flung back.
    struck: {
      total: 1.5,
      keys: [
        { t: 0, ...GUARD, ...KNEELING, ...LEAN, look: 20 },
        { t: 0.07, c: [20, -3, 0], p: [0, -0.3, 0], look: 12 },
        { t: 0.2, c: [29, 2, 1], p: [0, -0.3, 0.06], look: -6, l: [-0.36, 0.42, 0.48] },
        { t: 0.35, c: [39, 5, 2], p: [0, -0.27, 0.13], look: -16, l: [-0.38, 0.4, 0.52] },
        {
          t: 0.5,
          c: [4, -10, 6],
          p: [0, -0.22, 0.02],
          look: -26,
          r: [0.58, 0.98, 0.26],
          rd: [0.7, -0.71, -0.06],
          ed: [0, 0.05, 1],
          l: [-0.64, 0.78, 0.26],
        },
        {
          t: 0.7,
          c: [-17, -20, 7],
          p: [0, -0.16, -0.12],
          look: -22,
          r: [0.72, 1.0, 0.04],
          rd: [0.95, -0.18, -0.25],
          ed: [0.25, 0, 0.97],
          l: [-0.74, 1.02, 0.02],
          fr: [0.21, 0, 0.1],
          fl: [-0.21, 0, -0.34],
        },
        { t: 0.92, c: [-11, -14, 4], p: [0, -0.15, -0.11], look: -10, l: [-0.68, 0.88, 0.08] },
        { t: 1.5, ...GUARD },
      ],
    },
    // half his health gone: he beats his chest with his left fist, then throws both arms up and roars (burst)
    ignite: {
      total: 2.4,
      burst: 0.75,
      keys: [
        { t: 0, ...GUARD },
        { t: 0.18, ...CHEST, c: [2, 8, 0], l: [-0.6, 0.94, 0.34], look: 0 },
        { t: 0.3, ...CHEST, c: [-2, -6, 0], l: [-0.14, 0.92, 0.3] },
        { t: 0.41, ...CHEST, c: [2, 8, 0], l: [-0.58, 0.94, 0.36] },
        { t: 0.52, ...CHEST, c: [-2, -6, 0], l: [-0.14, 0.92, 0.3] },
        { t: 0.63, ...CHEST, c: [14, 0, 0], p: [0, -0.14, 0], l: [-0.5, 0.7, 0.34] },
        {
          t: 0.75,
          c: [-18, 0, 0],
          p: [0, 0.03, 0],
          two: 0,
          r: [0.62, 1.5, 0.04],
          rd: [0.4, 0.9, 0],
          ed: [0, 0, 1],
          l: [-0.64, 1.48, 0.04],
          look: -22,
          fr: [0.28, 0, 0.04],
          fl: [-0.28, 0, 0.04],
        },
        { t: 0.95, c: [-20, -3, 1], look: -25 },
        { t: 1.15, c: [-20, 3, -1] },
        { t: 1.35, c: [-20, -3, 1] },
        { t: 1.55, c: [-19, 3, -1] },
        { t: 1.8, c: [-18, 0, 0], look: -20 },
        { t: 2.4, ...GUARD },
      ],
    },
    // beaten: he sinks to his knees and falls on his face, the axe beside him
    defeat: {
      total: 2.4,
      keys: [
        { t: 0, ...GUARD },
        {
          t: 0.25,
          c: [-14, 8, 4],
          p: [0, -0.04, -0.06],
          two: 0,
          r: [0.66, 1.0, 0],
          rd: [0.8, 0.5, -0.3],
          ed: [0, 0, 1],
          l: [-0.68, 0.96, 0],
          look: -12,
        },
        {
          t: 0.9,
          p: [0, -0.36, 0.02],
          c: [14, 4, 2],
          r: [0.56, 0.4, 0.24],
          rd: [0.75, -0.12, 0.65],
          ed: [-0.6, 0, 0.75],
          l: [-0.54, 0.42, 0.26],
          fr: [0.2, 0.02, -0.22],
          fl: [-0.2, 0.02, -0.26],
          look: 14,
        },
        { t: 1.35, p: [0, -0.35, 0.03], c: [20, 0, -2], look: 20 },
        {
          t: 1.75,
          p: [0, -0.4, 0.16],
          c: [84, 0, 0],
          r: [0.7, 0.1, 0.8],
          rd: [0.75, 0, 0.66],
          ed: [-0.66, 0, 0.75],
          l: [-0.68, 0.14, 0.84],
          fr: [0.2, 0.05, -0.36],
          fl: [-0.2, 0.05, -0.36],
          look: -24,
        },
        { t: 2.4, p: [0, -0.4, 0.16], c: [85, 0, 0], look: -24 },
      ],
    },
    // the player is beaten: the axe goes over his shoulder, a fist in the air
    victory: {
      total: 1.2,
      keys: [
        { t: 0, ...GUARD },
        {
          t: 0.5,
          c: [-8, 0, 0],
          two: 0,
          r: [0.46, 0.96, 0.24],
          rd: [0.1, 0.62, -0.78],
          ed: [0, 0.78, 0.62],
          l: [-0.56, 1.5, 0.1],
          look: -12,
        },
        { t: 1.2, c: [-6, 0, 0], l: [-0.56, 1.56, 0.08], look: -10 },
      ],
    },
  }).map(([name, move]) => [name, move.keys.length > 1 ? stepped(fill(move)) : fill(move)]),
);

// ---------- the axe throw ----------
// He jumps back to make room, hurls the axe with both hands, over his head (hurl) or flat from his right side (skim), waits for it with an
// open hand, and catches it. out: when it leaves his hands. wait: from when he waits, over loops equal rounds
// of round seconds; the rules leave out the rounds he doesn't need (big-chop.js). back: when it lands in his hand again. pivot: how far up
// the haft from the right fist it spins.
export const AXE_THROW_TIMES = { out: 1.16, wait: 1.55, loops: 4, round: 0.7, back: 4.7, pivot: 0.35 };
const throwOf = (id, name, throwing) => {
  const thrown = flow(throwing, throwing.swing).keys.filter(field => field.t <= AXE_THROW_TIMES.out + 0.1),
    last = thrown.at(-1),
    free = thrown.map(field => ({ ...field, two: 1 - EASED((field.t - AXE_THROW_TIMES.out) / 0.1) }));
  const stand = { fr: last.fr, fl: last.fl, two: 0, sl: 0, spin: 0, up: 0 },
    open = { rd: [0, 0.8, 0.6], ed: [0, -0.6, 0.8] };
  // one round: he sinks and rises and beckons with his open hand
  const low = {
      ...stand,
      ...open,
      p: [0, -0.13, 0.02],
      c: [15, -14, 0],
      turn: -6,
      r: [0.42, 1.0, 0.72],
      l: [-0.56, 0.56, 0.16],
      look: -10,
      er: 34,
      el: 50,
    },
    high = { ...low, p: [0, -0.08, 0.01], c: [9, -18, 0], turn: -8, r: [0.46, 1.18, 0.68], l: [-0.58, 0.62, 0.1], look: -14 };
  const keys = [...free, { ...low, t: AXE_THROW_TIMES.wait }];
  for (let i = 0; i < AXE_THROW_TIMES.loops; i++)
    keys.push(
      { ...high, t: AXE_THROW_TIMES.wait + (i + 0.5) * AXE_THROW_TIMES.round },
      { ...low, t: AXE_THROW_TIMES.wait + (i + 1) * AXE_THROW_TIMES.round },
    );
  const back = AXE_THROW_TIMES.back;
  keys.push(
    { ...high, t: back - 0.1, r: [0.46, 1.14, 0.7], c: [8, -14, 0] },
    { ...high, t: back, r: [0.46, 1.12, 0.64], c: [6, -20, 0] },
    {
      ...high,
      t: back + 0.12,
      r: [0.56, 1.06, 0.1],
      rd: [0.1, 0.86, -0.5],
      ed: [0.1, 0.5, 0.86],
      c: [-10, -34, 4],
      turn: -18,
      p: [0, -0.1, -0.08],
      l: [-0.6, 0.78, 0.2],
      look: -4,
    },
    {
      ...high,
      t: back + 0.34,
      r: [0.44, 0.92, 0.3],
      rd: [0.45, 0.86, -0.1],
      ed: [-0.1, 0.1, 0.95],
      c: [6, -14, 2],
      turn: -6,
      p: [0, -0.12, -0.03],
      l: [-0.44, 0.7, 0.3],
      look: -6,
    },
    { ...GUARD, fr: last.fr, fl: last.fl, t: back + 0.7 },
    { ...GUARD, t: back + 1.05 },
  );
  const total = back + 1.05,
    land = (begins, lasts, x) => {
      const arrived = EASED((x - begins) / lasts);
      return arrived;
    },
    set = (fighter, field, x, begins) => {
      const arrived = land(begins, 0.3, x),
        share = Math.max(0, Math.min(1, (x - begins) / 0.3));
      return fighter.map(
        (value, axis) => value + (GUARD[field][axis] - value) * arrived + (axis === 1 ? 0.05 * Math.sin(share * Math.PI) : 0),
      );
    };
  const feet = keys.filter(field => field.t <= back + 0.1),
    rest = [];
  for (let x = back + 0.1 + 1 / 30; x < total + 1e-6; x += 1 / 30) {
    const pose = bossPose({ keys }, x);
    pose.t = +x.toFixed(4);
    pose.fr = set(last.fr, 'fr', x, back + 0.68);
    pose.fl = set(last.fl, 'fl', x, back + 0.36);
    rest.push(pose);
  }
  rest.push({ ...copy(GUARD), t: total });
  const blow = { ...HURT.hurl, heavy: true, side: 'parryL', tall: 3.2, by: 'flight' };
  BOSS_MOVES[id] = {
    name,
    id,
    side: 'parryL',
    heavy: true,
    total,
    aim: AXE_THROW_TIMES.out - 0.18,
    ...HURT.hurl,
    go: [
      [0.24, 0],
      [0.62, 1],
    ],
    turns: 0,
    keys: [...feet, ...rest],
    hits: [
      { ...blow, at: AXE_THROW_TIMES.out, end: AXE_THROW_TIMES.out + 0.05 },
      { ...blow, at: back - 0.05, end: back },
    ],
  };
};
throwOf('hurl', 'Homing axe', {
  total: 1.9,
  hits: [],
  swing: {
    air: true,
    edge: [
      [0.92, 0],
      [1.4, 0],
    ],
    axe: [
      [0.18, 58, 36],
      [0.46, 32, 84],
      [0.7, 12, 124],
      [0.9, 5, 142],
      [1.0, 3, 132],
      [1.08, 1, 102],
      [1.16, 0, 58],
      [1.24, 0, 14],
      [1.34, 0, -8],
      [1.5, 0, -10],
    ],
    body: [
      [0.18, 24, 8, 0],
      [0.4, 2, -4, 0],
      [0.62, 4, -6, 0],
      [0.78, -15, -8, 0],
      [0.92, -20, -7, 0],
      [1.04, 0, -2, 0],
      [1.16, 24, 3, 0],
      [1.26, 36, 8, 0],
      [1.4, 35, 10, 0],
      [1.55, 26, 8, 0],
    ],
    hips: [
      [0.18, 0, -0.18, 0.02],
      [0.32, 0, -0.02, -0.02],
      [0.54, 0, -0.03, -0.02],
      [0.66, 0, -0.15, -0.03],
      [0.8, 0, -0.04, -0.07],
      [0.92, 0, 0, -0.1],
      [1.04, 0, -0.07, 0.02],
      [1.18, 0, -0.15, 0.08],
      [1.3, 0, -0.18, 0.09],
      [1.55, 0, -0.14, 0.05],
    ],
    slide: [
      [0.2, 0.2],
      [0.9, 0.16],
      [1.16, 0],
    ],
    up: [
      [0.24, 0],
      [0.34, 0.15],
      [0.43, 0.19],
      [0.52, 0.15],
      [0.62, 0],
    ],
    right: [
      [0.24, 0.21, 0, -0.06],
      [0.36, 0.22, 0.07, -0.02],
      [0.5, 0.23, 0.05, -0.12],
      [0.62, 0.23, 0, -0.2],
    ],
    left: [
      [0.24, -0.21, 0, 0.12],
      [0.36, -0.21, 0.1, 0.16],
      [0.5, -0.21, 0.07, 0.1],
      [0.62, -0.21, 0, 0.06],
      [0.84, -0.21, 0, 0.06],
      [0.96, -0.21, 0.07, 0.22],
      [1.1, -0.21, 0, 0.36],
    ],
  },
});
// Wound up behind his right shoulder and swung level round to his left, so that the axe leaves him lying flat, its edge to his left.
throwOf('skim', 'Homing axe, sideways', {
  total: 1.9,
  hits: [],
  swing: {
    air: true,
    edge: [
      [0.62, -90],
      [1.4, -90],
    ],
    axe: [
      [0.18, 70, 30],
      [0.4, 96, 34],
      [0.62, 122, 20],
      [0.82, 138, 8],
      [0.92, 136, 3],
      [1.0, 114, 0],
      [1.08, 68, -1],
      [1.16, 4, 0],
      [1.24, -56, 2],
      [1.34, -92, 6],
      [1.5, -96, 8],
    ],
    body: [
      [0.18, 24, 2, 0],
      [0.4, 6, -20, 2],
      [0.62, 14, -36, 4],
      [0.82, 20, -46, 5],
      [0.92, 22, -42, 5],
      [1.02, 24, -14, 1],
      [1.16, 24, 22, -4],
      [1.28, 24, 40, -6],
      [1.42, 22, 40, -5],
      [1.55, 18, 20, 0],
    ],
    hips: [
      [0.18, 0, -0.18, 0.02],
      [0.32, 0, -0.02, -0.02],
      [0.54, 0.01, -0.03, -0.03],
      [0.66, 0.03, -0.15, -0.05],
      [0.84, 0.05, -0.18, -0.06],
      [1.0, 0.01, -0.18, 0.03],
      [1.18, -0.02, -0.17, 0.08],
      [1.32, -0.03, -0.16, 0.08],
      [1.55, 0, -0.14, 0.05],
    ],
    slide: [
      [0.2, 0.16],
      [0.9, 0.14],
      [1.16, 0],
    ],
    up: [
      [0.24, 0],
      [0.34, 0.15],
      [0.43, 0.19],
      [0.52, 0.15],
      [0.62, 0],
    ],
    right: [
      [0.24, 0.21, 0, -0.06],
      [0.36, 0.22, 0.07, -0.02],
      [0.5, 0.23, 0.05, -0.12],
      [0.62, 0.23, 0, -0.2],
    ],
    left: [
      [0.24, -0.21, 0, 0.12],
      [0.36, -0.21, 0.1, 0.16],
      [0.5, -0.21, 0.07, 0.1],
      [0.62, -0.21, 0, 0.06],
      [0.84, -0.21, 0, 0.06],
      [0.96, -0.21, 0.07, 0.22],
      [1.1, -0.21, 0, 0.36],
    ],
  },
});
