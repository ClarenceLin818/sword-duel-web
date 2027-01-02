// The Mounted Knight: a rider on an armoured horse. Their size, moves, gaits and skeleton. No drawing and no rules here, only numbers.
// Horse and rider are one body. Metres, seconds, degrees; [right, up, forward], from the middle of the horse on the floor. The rider's
// hands count from the saddle, so that they go along when the horse rears.
import {
  RADIANS_PER_DEGREE,
  addVectors,
  crossProduct,
  turnVector,
  boneFrame,
  pointOnBone,
  frameAlong,
  bendJoint,
  elbowPole,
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
  placeArm,
  fistWithinRules,
} from '../../../definitions/large-body.js';
import { ruleShareAt, levelRuleCounts } from '../../../definitions/handling.js';
export { valueAlong };
import { ENEMY_NUMBERS, attackNumbersOf } from '../../../definitions/numbers.js';
const HURT = attackNumbersOf('mounted'); // damage and posture of every attack
export const BODY_SCALE = 1;
export const BODY_SIZES = {
  height: 1.04,
  hip: [0, -0.06, -0.52],
  chest: [0, -0.1, 0.46],
  legX: 0.19,
  upper: [0.43, 0.47],
  lower: [0.44, 0.49],
  hoof: 0.1,
  neck: [0, 0.2, 0.5],
  neckLong: 0.5,
  tail: [0, 0.17, -0.72],
  seat: [0, 0.36, -0.08],
  spine: 0.13,
  shoulder: [0.27, 0.36, 0],
  head: 0.45,
  arm: 0.33,
  fore: 0.33,
  thigh: [0.13, -0.03, 0.04],
  knee: [0.37, 0.13, 0.27],
  foot: [0.4, -0.25, 0.17],
  blade: 1.45,
  thick: 0.09,
  front: 0.85,
  back: -0.6,
  wide: 0.45,
}; // the line from back to front along the horse and how wide it is round that line: his body on the floor
// How the horse is: p: where its middle is; rear: how far it rears up, about its hips; lean: over to its right; n: neck up, nose down, both
// to the right; tl: tail lifted, and to the right; ff_, fh_: front and hind hooves, right and left.
// hold: how much the front and hind hooves are where the pose says. Otherwise they stand where they last trod, see mounted-view.js. turn:
// how far it is turned, for the shudder of a hit.
// The rider: c: chest [bend, turn, lean]; look, side: his head down, and to the right; r: his right fist, rd: where the blade points, ed:
// where its edge does; l: his left fist; er, el: how far each elbow swings out.
// u: how far he is out of the saddle, up and ur: where his hips are then, from the middle of the horse on the floor, and how they lie; lg:
// his legs hanging down instead of round the horse.
export const RIDING_POSE = {
  p: [0, 0, 0],
  rear: 0,
  lean: 0,
  n: [54, 40, 0],
  tl: [14, 0],
  ffr: [0.19, 0, 0.46],
  ffl: [-0.19, 0, 0.46],
  fhr: [0.19, 0, -0.56],
  fhl: [-0.19, 0, -0.56],
  hold: [0, 0],
  turn: 0,
  spin: 0,
  c: [4, -6, 0],
  look: 4,
  side: 0,
  r: [0.47, 0.2, 0.27],
  rd: [0.24, 0.8, 0.55],
  ed: [0, -0.57, 0.82],
  l: [-0.17, 0.1, 0.34],
  er: 14,
  el: 10,
  u: 0,
  up: [0, 1.4, 0],
  ur: [0, 0, 0],
  lg: 0,
};
// At ease: the sword over his shoulder, the horse's head hangs.
export const RESTING_POSE = {
  ...RIDING_POSE,
  n: [24, 58, 0],
  tl: [4, 0],
  c: [7, 3, 0],
  look: 3,
  r: [0.36, 0.13, 0.27],
  rd: [0.2, 0.7, -0.68],
  ed: [0, 0.7, 0.71],
  l: [-0.15, 0.05, 0.3],
  er: 6,
  el: 4,
};
// Looking at a dead ally: the horse sniffs at him, the rider leans over its neck.
export const SNIFFING_POSE = {
  ...RIDING_POSE,
  n: [-32, 64, 0],
  tl: [2, 0],
  c: [26, 2, 8],
  look: 26,
  r: [0.45, 0.1, 0.1],
  rd: [0.42, 0.62, -0.66],
  l: [-0.13, 0.06, 0.42],
};

// ---------- skeleton ----------
// Bones as [right, up, forward] columns: { at, x, y, z }. y points along the part, from the joint outwards; for the horse's head and the
// hooves z points to the front.
const mirror = ([x, y, z], key) => [x * key, y, z];
const dir = (frame, value) =>
  addVectors(
    addVectors(
      frame.x.map(pose => pose * value[0]),
      frame.y,
      value[1],
    ),
    frame.z,
    value[2],
  );
const within = (frame, inside) => ({
  at: pointOnBone(frame, inside.at),
  x: dir(frame, inside.x),
  y: dir(frame, inside.y),
  z: dir(frame, inside.z),
}); // a frame that is given inside another
export function bossBones(pose) {
  const body = BODY_SIZES,
    frames = {},
    whole = boneFrame([pose.p[0], body.height + body.hip[1] + pose.p[1], body.hip[2] + pose.p[2]], -pose.rear, pose.turn, pose.lean);
  frames.body = {
    ...whole,
    at: pointOnBone(
      whole,
      body.hip.map(value => -value),
    ),
  };
  // neck and head keep half of how far the horse rears
  const neck = boneFrame(pointOnBone(frames.body, body.neck), pose.rear * 0.35, pose.n[2] * 0.6, 0),
    up = pose.n[0] * RADIANS_PER_DEGREE,
    normalY = dir(frames.body, turnVector([0, Math.sin(up), Math.cos(up)], pose.rear * 0.35, pose.n[2] * 0.6, 0));
  frames.hneck = frameAlong(
    neck.at,
    normalY,
    dir(frames.body, [0, Math.cos(up), -Math.sin(up)]).map(value => -value),
  );
  const poll = addVectors(frames.hneck.at, normalY, body.neckLong),
    nose = dir(
      frames.body,
      turnVector([0, -Math.sin(pose.n[1] * RADIANS_PER_DEGREE), Math.cos(pose.n[1] * RADIANS_PER_DEGREE)], pose.rear * 0.55, pose.n[2], 0),
    ),
    side = dir(frames.body, turnVector([1, 0, 0], 0, pose.n[2], 0)),
    handX = unit(
      sub(
        side,
        nose.map(value => value * dot(side, nose)),
      ),
    );
  frames.hhead = { at: poll, x: handX, z: nose, y: crossProduct(nose, handX) };
  const tail = pose.tl[0] * RADIANS_PER_DEGREE;
  frames.tail = frameAlong(
    pointOnBone(frames.body, body.tail),
    dir(frames.body, [Math.sin(pose.tl[1] * RADIANS_PER_DEGREE), -Math.cos(tail), -Math.sin(tail)]),
    frames.body.z.map(value => -value),
  );
  for (const [side, sign] of [
    ['r', 1],
    ['l', -1],
  ])
    for (const [word, count, at] of [
      ['f', 0, body.chest],
      ['h', 1, body.hip],
    ]) {
      const fighter = pose['f' + word + side],
        joint = pointOnBone(frames.body, [body.legX * sign, at[1], at[2]]),
        ankle = [fighter[0], fighter[1] + body.hoof, fighter[2]],
        [knee, end] = bendJoint(
          joint,
          ankle,
          body.upper[count],
          body.lower[count],
          addVectors(
            frames.body.z.map(value => value * (count ? -1 : 1)),
            frames.body.x,
            sign * 0.12,
          ),
        ),
        id = word + side;
      frames['up_' + id] = frameAlong(joint, sub(knee, joint), frames.body.z);
      frames['low_' + id] = frameAlong(knee, sub(end, knee), frames.body.z);
      const lift = Math.max(0, fighter[1]),
        shin = unit(sub(end, knee)),
        flat = Math.min(1, lift / 0.16);
      frames['hoof_' + id] = boneFrame(
        end,
        ((flat * Math.atan2(-shin[2], -shin[1])) / RADIANS_PER_DEGREE) * 0.75 + flat * 20,
        pose.turn,
        0,
      );
    }
  // the rider
  const seat = within(frames.body, boneFrame(body.seat, pose.rear * 0.5, 0, -pose.lean * 0.4)),
    off = boneFrame(pose.up, ...pose.ur),
    mix = (one, other) =>
      unit(
        addVectors(
          one.map(value => value * (1 - pose.u)),
          other,
          pose.u,
        ),
      );
  let hips = seat;
  if (pose.u > 0) {
    const y = mix(seat.y, off.y),
      fromZ = mix(seat.z, off.z),
      z = unit(
        sub(
          fromZ,
          y.map(value => value * dot(fromZ, y)),
        ),
      );
    hips = {
      at: addVectors(
        seat.at.map(value => value * (1 - pose.u)),
        off.at,
        pose.u,
      ),
      y,
      z,
      x: crossProduct(y, z),
    };
  }
  frames.pelvis = hips;
  frames.chest = within(hips, boneFrame([0, body.spine, 0], pose.c[0], pose.c[1], pose.c[2]));
  frames.head = within(
    frames.chest,
    boneFrame([0, body.head, 0.01], pose.look - pose.c[0] * 0.55, -pose.c[1] * 0.6 + pose.side, -pose.c[2] * 0.5),
  );
  const y = unit(dir(hips, pose.rd)),
    hand = {},
    far = body.arm + body.fore - 0.006;
  for (const [side, sign] of [
    ['r', 1],
    ['l', -1],
  ]) {
    const shoulder = pointOnBone(frames.chest, mirror(body.shoulder, sign)),
      want = fistWithinRules(pointOnBone(hips, pose[side]), shoulder, frames.head.at, body.arm + body.fore, far, pose.led);
    hand[side] = placeArm(frames, side, shoulder, want, body.arm, body.fore, elbowPole(frames.chest, sign, pose['e' + side]), true).hand;
    // his legs: round the horse, or hanging from his hips
    const joint = pointOnBone(hips, mirror(body.thigh, sign)),
      kneeOn = pointOnBone(frames.body, mirror(body.knee, sign)),
      footOn = pointOnBone(frames.body, mirror(body.foot, sign)),
      long = 0.38,
      bent = Math.max(pose.u, pose.lg),
      knee = addVectors(
        joint,
        unit(
          addVectors(
            unit(sub(kneeOn, joint)).map(value => value * (1 - bent)),
            dir(hips, [0.18 * sign, -1, 0.22]),
            bent,
          ),
        ),
        long,
      ),
      foot = addVectors(
        knee,
        unit(
          addVectors(
            unit(sub(footOn, knee)).map(value => value * (1 - bent)),
            dir(hips, [0.05 * sign, -1, -0.12]),
            bent,
          ),
        ),
        0.4,
      );
    frames['thigh_' + side] = frameAlong(joint, sub(knee, joint), hips.z);
    frames['shin_' + side] = frameAlong(knee, sub(foot, knee), hips.z);
    frames['foot_' + side] = { at: foot, x: hips.x, y: hips.y, z: hips.z };
  }
  const wantedEdge = dir(hips, pose.ed),
    offset = sub(
      wantedEdge,
      y.map(value => value * dot(wantedEdge, y)),
    ),
    z = len(offset) > 0.02 ? unit(offset) : unit(crossProduct(y, hips.x));
  frames.sword = { at: hand.r, y, z, x: crossProduct(y, z) };
  {
    const fore_l = frames.fore_l,
      direction = unit(
        addVectors(
          addVectors(
            frames.chest.x.map(value => -value),
            frames.chest.z,
            0.45,
          ),
          fore_l.y,
          -0.1,
        ),
      ),
      up = sub(
        frames.chest.y,
        direction.map(value => value * dot(frames.chest.y, direction)),
      ),
      sizeY = unit(up);
    frames.shield = {
      at: addVectors(addVectors(fore_l.at, fore_l.y, 0.17), direction, 0.09),
      z: direction,
      y: sizeY,
      x: crossProduct(sizeY, direction),
    };
  }
  // the reins, as long as it is from the bit to his left hand
  for (const [side, sign] of [
    ['r', 1],
    ['l', -1],
  ]) {
    const bit = pointOnBone(frames.hhead, [0.115 * sign, -0.1, 0.3]),
      point = sub(pose.u > 0.3 ? pointOnBone(frames.body, [0.1 * sign, 0.36, 0.3]) : hand.l, bit),
      reinsFrame = frameAlong(bit, point, frames.body.y);
    frames['rein_' + side] = { ...reinsFrame, y: point };
  }
  return frames;
}
// The blade in metres, from his fist to its point, and the front hooves as one upright piece. These are what hits.
export function weaponLines(pose) {
  const bones = bossBones(pose),
    frame = bones.sword,
    hand = [0, 1, 2].map(i => (bones.hoof_fr.at[i] + bones.hoof_fl.at[i]) / 2);
  return {
    sword: [0, BODY_SIZES.blade].map(y => addVectors(frame.at, frame.y, y)),
    hoof: [addVectors(hand, [0, 0.35, 0]), addVectors(hand, [0, -BODY_SIZES.hoof, 0])],
  };
}

// ---------- sampling ----------
const clamp = (x, low, high) => Math.min(high, Math.max(low, x));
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
  for (const name in RIDING_POSE)
    pose[name] = Array.isArray(RIDING_POSE[name])
      ? RIDING_POSE[name].map((unused, index) => smoothBetween(time, earlier, before, after, later, key => key[name][index]))
      : smoothBetween(time, earlier, before, after, later, key => key[name]);
  [pose.rd, pose.ed] = mixTurns(before, after, key =>
    smoothBetween(time, earlier && key(earlier), key(before), key(after), later && key(later), x => x.v),
  );
  return pose;
}
// The sword turns as one piece, always the short way round.
const copy = key => {
  const pose = {};
  for (const name in RIDING_POSE) pose[name] = Array.isArray(key[name]) ? [...key[name]] : key[name];
  pose.rd = unit(pose.rd);
  pose.ed = unit(pose.ed);
  return pose;
};
export const mixBossPoses = (from, to, share) => mixPosesWithTurn(from, to, share, RIDING_POSE);

// ---------- the gaits ----------
// By speed in metres a second: walk, trot, canter, gallop. cycle: seconds for one step with every hoof; down: for how much of it a hoof is
// on the floor; lift: how high it goes; at: when each comes down (front right, front left, hind right, hind left).
export const HORSE_GAITS = [
  { v: 0, cycle: 1.1, down: 0.7, lift: 0.09, at: [0.75, 0.25, 0.5, 0], bob: 0.008, rock: 0, nod: 3 },
  { v: 1.5, cycle: 1.0, down: 0.62, lift: 0.11, at: [0.75, 0.25, 0.5, 0], bob: 0.012, rock: 0, nod: 5 },
  { v: 3.4, cycle: 0.62, down: 0.5, lift: 0.17, at: [1, 0.5, 0.5, 0], bob: 0.04, rock: 0, nod: 1 },
  { v: 6, cycle: 0.5, down: 0.34, lift: 0.22, at: [0.46, 0.25, 0.2, 0], bob: 0.055, rock: 4.5, nod: 6 },
  { v: 11.5, cycle: 0.4, down: 0.22, lift: 0.3, at: [0.43, 0.22, 0.18, 0], bob: 0.07, rock: 7, nod: 9 },
];
export const STRIDE_LENGTH = { cycle: 0.62, speed: 3.4 };
const gaitAt = value => {
  const speed = Math.abs(value),
    i = Math.max(
      1,
      HORSE_GAITS.findIndex(gait => gait.v >= speed) < 0 ? HORSE_GAITS.length - 1 : HORSE_GAITS.findIndex(gait => gait.v >= speed),
    ),
    slower = HORSE_GAITS[i - 1],
    faster = HORSE_GAITS[i],
    scale = clamp((speed - slower.v) / (faster.v - slower.v), 0, 1),
    blend = (x, y) => x + (y - x) * scale;
  return {
    cycle: blend(slower.cycle, faster.cycle),
    down: blend(slower.down, faster.down),
    lift: blend(slower.lift, faster.lift),
    bob: blend(slower.bob, faster.bob),
    rock: blend(slower.rock, faster.rock),
    nod: blend(slower.nod, faster.nod),
    at: slower.at.map((x, index) => blend(x, faster.at[index])),
  };
};
export const HOOF_NAMES = ['ffr', 'ffl', 'fhr', 'fhl'];
// how fast the hooves go for a speed forwards and a turn in radians a second
export const hoofSpeed = (value, hurried) => Math.max(Math.abs(value), Math.abs(hurried) * 0.7);
export const stepsPerSecond = (value, hurried = 0) => 1 / gaitAt(hoofSpeed(value, hurried)).cycle; // cycles a second
// Where the hooves are at this phase of a cycle, for a speed and a turn, so that a hoof on the floor doesn't slide: [[x, y, z, on the
// floor] for each, and how the body goes along].
export function hoovesAt(phase, value, hurried = 0) {
  const gait = gaitAt(hoofSpeed(value, hurried)),
    feet = HOOF_NAMES.map((hoof, index) => {
      const [x, , z] = RIDING_POSE[hoof],
        share = (((phase - gait.at[index]) % 1) + 1) % 1,
        on = share < gait.down,
        half = (gait.down * gait.cycle) / 2,
        at = time => [x + clamp(hurried * z * time, -0.3, 0.3), z + clamp((-value - hurried * x) * time, -0.56, 0.56)];
      if (on) {
        const [ahead, up] = at((share / gait.down - 0.5) * 2 * half);
        return [ahead, 0, up, true];
      }
      const swing = (share - gait.down) / (1 - gait.down),
        eased = easeInOut(swing),
        [fromAngle, fromBack] = at(half),
        [toAngle, toBack] = at(-half);
      return [
        fromAngle + (toAngle - fromAngle) * eased,
        gait.lift * Math.sin(Math.PI * swing) ** 0.85,
        fromBack + (toBack - fromBack) * eased,
        false,
      ];
    });
  const turned = 2 * Math.PI * phase,
    leap = clamp((Math.abs(value) - 4) / 2, 0, 1),
    up = (1 - leap) * Math.cos(2 * turned + 0.6) + leap * Math.cos(turned + 1.1);
  return {
    feet,
    up: gait.bob * up,
    rear: gait.rock * Math.sin(turned + 1.2),
    nod: gait.nod * Math.sin(leap ? turned + 1.2 : 2 * turned),
    sway: (1 - leap) * 1.5 * Math.sin(turned),
  };
}
// For whoever draws him without mounted-view.js: standing, or going at a steady trot.
export function bossWalk(phase, ahead, aside, strength) {
  const pose = copy(RIDING_POSE),
    treadNow = hoovesAt(phase, STRIDE_LENGTH.speed * strength * Math.sign(ahead || 1));
  HOOF_NAMES.forEach((hoof, i) => {
    pose[hoof] = treadNow.feet[i].slice(0, 3);
  });
  pose.p[1] += treadNow.up * strength;
  pose.hold = [1, 1];
  return pose;
}

// ---------- attacks ----------
// Drawn as tracks, not as poses: each part has its own keys, so that the horse starts a blow, then the rider's chest, his fist, and the
// point of the blade comes last.
// Tracks are lists of [time, value...]. sword: where it points [to the right of straight ahead, up] in degrees; more than 90 up is behind
// his head. The others are named as in a pose. after: the move this one comes out of, with its speed. over: the sword goes on over his
// other side, so its angles are counted from there.
const FPS = 60,
  points = ([side, up]) => {
    const angle = side * RADIANS_PER_DEGREE,
      hit = up * RADIANS_PER_DEGREE;
    return [Math.sin(angle) * Math.cos(hit), Math.sin(hit), Math.cos(angle) * Math.cos(hit)];
  };
const angles = value => {
  const y = unit(value);
  return [Math.atan2(y[0], y[2]) / RADIANS_PER_DEGREE, Math.asin(y[1]) / RADIANS_PER_DEGREE];
};
// The edge goes the way the blade cuts, and comes back to how he holds it at rest.
function edges(dirs, first, last) {
  const count = dirs.length - 1,
    square = (value, y) =>
      unit(
        sub(
          value,
          y.map(pose => pose * dot(value, y)),
        ),
      );
  let edge = square(first, dirs[0]);
  const out = [];
  dirs.forEach((y, i) => {
    edge = square(edge, y);
    const go = sub(dirs[Math.min(count, i + 2)], dirs[Math.max(0, i - 2)]),
      fast = Math.min(1, len(go) / 0.28);
    if (fast > 0.15) {
      let bestAngle = square(go, y);
      if (dot(bestAngle, edge) < 0) bestAngle = bestAngle.map(pose => -pose);
      edge = square(addVectors(edge, bestAngle, 0.35 * fast), y);
    }
    out.push(edge);
  });
  const y = dirs[count],
    z = out[count];
  let to = square(last, y);
  if (dot(to, z) < 0) to = to.map(pose => -pose);
  const off = Math.atan2(dot(crossProduct(z, to), y), dot(z, to));
  return out.map((list, i) => {
    const undone = easeInOut((i / count - 0.6) / 0.4) * off;
    return addVectors(
      list.map(item => item * Math.cos(undone)),
      crossProduct(dirs[i], list),
      Math.sin(undone),
    );
  });
}
const WAYS = ['p', 'rear', 'lean', 'n', 'tl', 'c', 'look', 'side', 'r', 'l', 'er', 'el', 'ffr', 'ffl', 'fhr', 'fhl', 'hold'],
  flat = value => (Array.isArray(value) ? value : [value]);
function flow(move, swing) {
  const { total } = move,
    start = swing.after,
    end = swing.ends || RIDING_POSE,
    lines = {},
    turn = swing.over ? ([time, turned, tipped]) => [time, turned - 180, 180 - tipped] : row => row;
  const line = (name, rest, last, fix = row => row) => {
    const was = start && [
      ...start.lines[name]
        .filter(point => point[0] < start.chain - 0.001)
        .slice(-2)
        .map(([time, ...values]) => fix([time - start.chain, ...values])),
      fix([0, ...trackAt(start.lines[name], start.chain)]),
    ];
    return (lines[name] = [...(was || [[0, ...rest]]), ...(swing[name] || []).filter(row => row[0] < total - 0.01), [total, ...last]]);
  };
  line('sword', angles(RIDING_POSE.rd), angles(end.rd), turn);
  for (const way of WAYS) line(way, flat(RIDING_POSE[way]), flat(end[way]));
  const count = Math.round(total * FPS),
    list = Array.from({ length: count + 1 }, (unused, i) => (i / count) * total),
    dirs = list.map(item => points(trackAt(lines.sword, item))),
    edgesNow = edges(dirs, start ? start.ed : RIDING_POSE.ed, end.ed);
  return {
    lines,
    keys: list.map((item, i) => {
      const pose = { ...RIDING_POSE, t: +item.toFixed(4), rd: dirs[i], ed: edgesNow[i] };
      for (const way of WAYS) {
        const values = trackAt(lines[way], item);
        pose[way] = Array.isArray(RIDING_POSE[way]) ? values : values[0];
      }
      return pose;
    }),
  };
}

// His basic blows come at the times of every weapon of the class (weapon-classes.js); all his other attacks are his own and keep theirs.
// Clarence, 31 Dec 2026.
const share = playAtClassTimes('sabre', ENEMY_NUMBERS.mounted);
// hits: when each blow can land. by: with the sword or the hooves. front: also hits everyone straight ahead up to this far, for the hooves,
// because the whole horse comes down. go: metres travelled by time. aim: until when he still turns to the player.
// slant: he keeps the player this many degrees to the right of straight ahead, because a rider can't strike over his horse's head. chain:
// from here the next move of a string can start.
const hew = share(
  {
    name: 'Sabre cut',
    side: 'parryL',
    total: 1.55,
    slant: 24,
    aim: 0.42,
    chain: 0.9,
    hits: [{ at: 0.56, end: 0.7, by: 'sword' }],
    go: [
      [0.26, 0],
      [0.62, 0.8],
    ],
    swing: {
      sword: [
        [0.18, 30, 96],
        [0.34, 34, 134],
        [0.42, 33, 130],
        [0.49, 29, 92],
        [0.56, 25, 44],
        [0.62, 24, 4],
        [0.68, 27, -28],
        [0.77, 42, -50],
        [0.9, 92, -58],
        [1.05, 128, -44],
        [1.24, 96, 8],
        [1.42, 42, 46],
      ],
      r: [
        [0.18, 0.46, 0.52, 0.1],
        [0.35, 0.43, 0.66, -0.05],
        [0.43, 0.44, 0.66, 0.06],
        [0.52, 0.48, 0.54, 0.32],
        [0.6, 0.52, 0.3, 0.52],
        [0.7, 0.56, 0.04, 0.46],
        [0.88, 0.54, -0.1, 0.16],
        [1.05, 0.52, -0.04, 0.02],
        [1.28, 0.5, 0.12, 0.2],
      ],
      c: [
        [0.16, 0, -18, 2],
        [0.33, -8, -30, 4],
        [0.42, -5, -26, 5],
        [0.54, 13, 2, 9],
        [0.66, 25, 22, 14],
        [0.8, 27, 28, 16],
        [1.02, 16, 14, 9],
        [1.3, 6, -2, 2],
      ],
      look: [
        [0.35, 2],
        [0.62, 14],
        [0.9, 14],
        [1.3, 5],
      ],
      side: [
        [0.3, 22],
        [0.8, 26],
        [1.2, 10],
      ],
      er: [
        [0.35, 40],
        [0.6, 16],
        [1.0, 20],
      ],
      l: [
        [0.35, -0.19, 0.16, 0.28],
        [0.66, -0.13, 0.06, 0.42],
        [1.1, -0.16, 0.09, 0.36],
      ],
      rear: [
        [0.22, 3],
        [0.4, 5],
        [0.6, -3],
        [0.78, -2],
        [1.1, 0],
      ],
      p: [
        [0.22, 0, -0.03, -0.05],
        [0.42, 0, -0.02, -0.07],
        [0.62, 0, -0.05, 0.04],
        [0.85, 0, -0.03, 0.02],
        [1.2, 0, 0, 0],
      ],
      lean: [
        [0.4, -3],
        [0.68, 5],
        [1.1, 1],
      ],
      n: [
        [0.25, 62, 46, -14],
        [0.45, 66, 44, -20],
        [0.7, 48, 34, -16],
        [1.1, 54, 40, -4],
      ],
      tl: [
        [0.4, 30, 8],
        [0.8, 38, -10],
        [1.2, 18, 0],
      ],
    },
  },
  'slash1',
);
// The blade swings on behind him, over his head, and comes down on the other side of the horse's neck.
const cross2 = share(
  {
    name: 'Cross cut',
    side: 'parryR',
    total: 1.55,
    slant: -24,
    aim: 0.4,
    chain: 0.9,
    hits: [{ at: 0.54, end: 0.68, by: 'sword' }],
    go: [
      [0.26, 0],
      [0.6, 0.8],
    ],
    swing: {
      over: true,
      sword: [
        [0.12, -60, 214],
        [0.25, -36, 172],
        [0.36, -29, 140],
        [0.42, -28, 122],
        [0.48, -27, 88],
        [0.54, -26, 44],
        [0.6, -25, 4],
        [0.66, -28, -26],
        [0.76, -44, -44],
        [0.92, -72, -44],
        [1.08, -62, -6],
        [1.3, -6, 48],
      ],
      r: [
        [0.12, 0.52, 0.16, -0.1],
        [0.26, 0.44, 0.56, -0.1],
        [0.38, 0.28, 0.7, 0.04],
        [0.48, 0.12, 0.6, 0.32],
        [0.58, -0.06, 0.34, 0.5],
        [0.68, -0.16, 0.1, 0.46],
        [0.84, -0.2, 0.0, 0.36],
        [1.06, -0.02, 0.14, 0.36],
        [1.32, 0.36, 0.22, 0.3],
      ],
      c: [
        [0.12, 8, 4, 4],
        [0.3, -6, -22, 0],
        [0.4, -4, -18, -3],
        [0.52, 13, 10, -9],
        [0.64, 25, 30, -14],
        [0.78, 27, 38, -16],
        [1.02, 17, 24, -9],
        [1.32, 6, 0, 0],
      ],
      look: [
        [0.3, 2],
        [0.6, 14],
        [0.9, 14],
        [1.3, 5],
      ],
      side: [
        [0.3, -24],
        [0.8, -30],
        [1.2, -8],
      ],
      er: [
        [0.3, 42],
        [0.6, 24],
        [1.0, 16],
      ],
      l: [
        [0.3, -0.2, 0.02, 0.26],
        [0.66, -0.24, -0.04, 0.18],
        [1.1, -0.2, 0.06, 0.28],
      ],
      rear: [
        [0.2, 3],
        [0.38, 5],
        [0.58, -3],
        [0.76, -2],
        [1.1, 0],
      ],
      p: [
        [0.2, 0, -0.03, -0.05],
        [0.4, 0, -0.02, -0.07],
        [0.6, 0, -0.05, 0.04],
        [0.85, 0, -0.03, 0.02],
        [1.2, 0, 0, 0],
      ],
      lean: [
        [0.38, 3],
        [0.66, -5],
        [1.1, -1],
      ],
      n: [
        [0.25, 62, 46, 12],
        [0.45, 66, 44, 20],
        [0.7, 48, 34, 16],
        [1.1, 54, 40, 4],
      ],
      tl: [
        [0.4, 32, -8],
        [0.8, 38, 10],
        [1.2, 18, 0],
      ],
    },
  },
  'slash2',
);
// The horse rears up and brings both front hooves down.
const trample = {
  name: 'Hooves',
  side: 'parryL',
  heavy: true,
  slam: true,
  total: 1.95,
  aim: 0.56,
  hits: [{ at: 0.78, end: 0.88, by: 'hoof', front: 2.75 }],
  go: [
    [0.52, 0],
    [0.84, 1.0],
  ],
  swing: {
    rear: [
      [0.1, -3],
      [0.24, 8],
      [0.44, 37],
      [0.58, 45],
      [0.66, 43],
      [0.76, 20],
      [0.84, 0],
      [0.94, -6],
      [1.12, 0],
    ],
    p: [
      [0.12, 0, -0.1, -0.06],
      [0.3, 0, -0.08, -0.05],
      [0.56, 0, 0.03, 0.02],
      [0.74, 0, -0.02, 0.08],
      [0.86, 0, -0.1, 0.1],
      [1.0, 0, -0.06, 0.05],
      [1.3, 0, 0, 0],
    ],
    ffr: [
      [0.08, 0.19, 0, 0.46],
      [0.22, 0.19, 0.2, 0.55],
      [0.44, 0.17, 1.12, 0.62],
      [0.58, 0.17, 1.38, 0.72],
      [0.66, 0.17, 1.3, 0.88],
      [0.76, 0.17, 0.46, 1.02],
      [0.82, 0.18, 0, 0.98],
      [1.0, 0.18, 0, 0.86],
      [1.2, 0.19, 0, 0.46],
    ],
    ffl: [
      [0.12, -0.19, 0, 0.46],
      [0.27, -0.19, 0.22, 0.52],
      [0.48, -0.17, 1.0, 0.55],
      [0.6, -0.17, 1.24, 0.62],
      [0.68, -0.17, 1.2, 0.8],
      [0.77, -0.17, 0.42, 0.96],
      [0.83, -0.18, 0, 0.93],
      [1.0, -0.18, 0, 0.82],
      [1.2, -0.19, 0, 0.46],
    ],
    hold: [
      [0.06, 0, 0],
      [0.12, 1, 0],
      [0.98, 1, 0],
      [1.1, 0, 0],
    ],
    n: [
      [0.14, 40, 58, 0],
      [0.4, 68, 34, 0],
      [0.6, 70, 26, 0],
      [0.8, 34, 30, 0],
      [0.96, 38, 46, 0],
      [1.3, 54, 40, 0],
    ],
    tl: [
      [0.45, 48, 0],
      [0.8, 60, 0],
      [1.2, 18, 0],
    ],
    c: [
      [0.18, 2, 0, 0],
      [0.44, 22, 4, 2],
      [0.62, 26, 6, 2],
      [0.8, 6, 2, 0],
      [0.92, 24, -4, 0],
      [1.1, 14, -6, 0],
      [1.4, 5, -6, 0],
    ],
    look: [
      [0.44, 12],
      [0.66, 18],
      [0.92, 14],
      [1.3, 5],
    ],
    sword: [
      [0.22, 40, 36],
      [0.46, 66, 34],
      [0.64, 74, 38],
      [0.8, 60, 62],
      [0.94, 48, 22],
      [1.12, 40, 30],
      [1.45, 28, 50],
    ],
    r: [
      [0.22, 0.5, 0.22, 0.22],
      [0.46, 0.6, 0.34, 0.1],
      [0.64, 0.62, 0.4, 0.08],
      [0.82, 0.56, 0.46, 0.14],
      [0.96, 0.54, 0.14, 0.24],
      [1.4, 0.48, 0.2, 0.27],
    ],
    l: [
      [0.24, -0.13, 0.1, 0.4],
      [0.56, -0.09, 0.16, 0.46],
      [0.92, -0.14, 0.04, 0.4],
    ],
    er: [
      [0.5, 30],
      [1.0, 20],
    ],
  },
};
// THE CHARGE_RULES. Can't be blocked or parried. The horse rears, the blade goes up and comes down level, and they ride straight through
// whoever
// is in the way. How far and how fast is up to the rules (mounted.js), so from `run` on this pose only holds, and the gallop is added to
// it.
const RUNS = {
  n: [34, 24, 0],
  tl: [62, 0],
  c: [34, 14, 4],
  look: -6,
  r: [0.47, 0.05, 0.44],
  er: 22,
  l: [-0.12, 0.14, 0.46],
  p: [0, -0.04, 0],
};
const ridedown = {
  name: 'Ride down',
  side: 'parryL',
  heavy: true,
  total: 6,
  aim: 0.92,
  alarm: 1.02,
  run: 0.96,
  hits: [{ at: 0.96, end: 5.9, by: 'sword' }],
  go: [[0, 0]],
  swing: {
    ends: { ...RIDING_POSE, ...RUNS, rd: points([5, -11]), ed: [0, -1, 0] },
    rear: [
      [0.12, -4],
      [0.28, 4],
      [0.5, 28],
      [0.64, 33],
      [0.76, 29],
      [0.9, 6],
      [0.98, 0],
    ],
    p: [
      [0.16, 0, -0.1, -0.1],
      [0.4, 0, -0.06, -0.08],
      [0.64, 0, 0.02, -0.03],
      [0.9, 0, -0.1, 0.02],
      [1.1, 0, -0.04, 0],
    ],
    ffr: [
      [0.1, 0.19, 0, 0.46],
      [0.26, 0.19, 0.24, 0.56],
      [0.5, 0.17, 0.98, 0.72],
      [0.64, 0.17, 1.1, 0.8],
      [0.78, 0.17, 0.92, 0.92],
      [0.92, 0.18, 0.1, 0.86],
      [1.02, 0.19, 0, 0.6],
    ],
    ffl: [
      [0.16, -0.19, 0, 0.46],
      [0.32, -0.19, 0.22, 0.54],
      [0.54, -0.17, 0.84, 0.64],
      [0.66, -0.17, 0.98, 0.7],
      [0.8, -0.17, 0.78, 0.8],
      [0.94, -0.18, 0.08, 0.74],
      [1.02, -0.19, 0, 0.5],
    ],
    hold: [
      [0.08, 0, 0],
      [0.14, 1, 0],
      [0.92, 1, 0],
      [1.02, 0, 0],
    ],
    n: [
      [0.16, 44, 56, 0],
      [0.46, 72, 30, -6],
      [0.66, 74, 22, -8],
      [0.92, 44, 30, 0],
      [1.1, 34, 24, 0],
    ],
    tl: [
      [0.45, 44, 0],
      [1.0, 62, 0],
    ],
    c: [
      [0.18, 0, -6, 0],
      [0.48, 12, -10, 2],
      [0.66, 14, -10, 2],
      [0.9, 28, 8, 4],
      [1.05, 34, 14, 4],
    ],
    look: [
      [0.5, 4],
      [1.0, -6],
    ],
    sword: [
      [0.16, 24, 70],
      [0.4, 16, 92],
      [0.62, 12, 97],
      [0.74, 10, 90],
      [0.86, 7, 38],
      [0.96, 5, -6],
      [1.06, 5, -11],
    ],
    r: [
      [0.18, 0.44, 0.4, 0.22],
      [0.42, 0.36, 0.82, 0.1],
      [0.62, 0.35, 0.88, 0.08],
      [0.76, 0.38, 0.78, 0.16],
      [0.9, 0.45, 0.24, 0.42],
      [1.02, 0.47, 0.05, 0.44],
    ],
    l: [
      [0.4, -0.12, 0.12, 0.38],
      [1.0, -0.12, 0.14, 0.46],
    ],
    er: [
      [0.5, 20],
      [1.0, 22],
    ],
  },
};

export const MOUNTED_MOVES = {};
{
  const ready = {};
  for (const [name, { swing, ...move }] of Object.entries({ hew, cross: cross2, trample, ridedown })) {
    const from = { cross: 'hew', trample: 'cross' }[name];
    if (from) {
      const chain = ready[from];
      swing.after = { lines: chain.lines, chain: chain.chain, ed: bossPose(chain, chain.chain).ed };
    }
    if (name === 'ridedown') swing.total = 1.1;
    const fighter = flow({ ...move, total: swing.total || move.total }, swing);
    ready[name] = { ...fighter, chain: move.chain };
    const { damage, posture } = HURT[name];
    MOUNTED_MOVES[name] = {
      ...move,
      id: name,
      damage,
      posture,
      keys: fighter.keys,
      turns: 0,
      hits: move.hits.map(hit => ({ damage, posture, heavy: !!move.heavy, side: move.side, tall: 1.7, ...hit })),
    };
  }
}

const fill = move => {
    let last = { ...RIDING_POSE };
    for (const key of move.keys) {
      for (const name in RIDING_POSE) if (!(name in key)) key[name] = last[name];
      last = key;
    }
    return move;
  },
  all = [1, 1];
// The horse has gone down on its knees, the rider hangs forward on its neck.
const DOWN = {
  hold: all,
  rear: -15,
  p: [0, -0.2, 0.02],
  ffr: [0.2, 0.02, 0.3],
  ffl: [-0.2, 0.02, 0.36],
  fhr: [0.21, 0, -0.5],
  fhl: [-0.21, 0, -0.62],
  n: [8, 52, 0],
  tl: [4, 0],
  c: [40, 6, 14],
  look: 20,
  r: [0.52, -0.14, 0.24],
  rd: [0.42, -0.84, 0.34],
  ed: [0, 0.38, 0.92],
  l: [-0.06, -0.02, 0.46],
};
// How someone behind them has them, from the moment the critical strike can't be stopped until it lands: the horse throws up its head, the
// rider arches, and neither turns round. IN: while the weapon is in.
const CAUGHT = {
  n: [78, 14, 0],
  tl: [40, 0],
  c: [-14, -6, 0],
  look: -18,
  p: [0, -0.05, 0.03],
  rear: 3,
  r: [0.6, 0.34, 0.1],
  rd: [0.62, 0.66, -0.42],
  l: [-0.24, 0.2, 0.24],
};
const IN = [
  { t: 0, ...RIDING_POSE, ...CAUGHT },
  { t: 0.1, c: [-26, -8, 0], look: -28, rear: 7, p: [0, -0.09, 0.08], n: [84, 4, 0], hold: [0, 0] },
  { t: 0.35, c: [-22, -6, 2], look: -22, rear: 6, p: [0, -0.08, 0.08] },
];
// The horse lies down with its legs under it, or on its side.
const LIES = {
    hold: all,
    rear: 0,
    p: [0, -0.66, 0],
    ffr: [0.24, 0.03, 0.42],
    ffl: [-0.24, 0.03, 0.36],
    fhr: [0.27, 0.03, -0.34],
    fhl: [-0.27, 0.03, -0.4],
    n: [-10, 20, 10],
    tl: [2, 14],
  },
  SIDE = {
    hold: all,
    rear: 0,
    lean: 78,
    p: [0.1, -0.62, 0],
    ffr: [0.96, 0.16, 0.62],
    ffl: [0.98, 0.5, 0.4],
    fhr: [1.02, 0.16, -0.48],
    fhl: [1.02, 0.5, -0.72],
    n: [8, 30, 0],
    tl: [4, -20],
  };
const GONE = { rd: [0.9, -0.1, 0.42], ed: [-0.1, 0, 1] };
export const MOUNTED_CLIPS = Object.fromEntries(
  Object.entries({
    guard: { total: 1, keys: [{ t: 0, ...RIDING_POSE }] },
    // a parry throws the sword arm back, and the horse shies
    recoil: {
      total: 0.85,
      keys: [
        { t: 0, ...RIDING_POSE },
        {
          t: 0.1,
          c: [-14, -30, 6],
          look: -10,
          r: [0.7, 0.54, -0.06],
          rd: [0.66, 0.62, -0.42],
          ed: [0, 0.5, 0.86],
          rear: 6,
          p: [0, -0.04, -0.06],
          n: [76, 16, 12],
          tl: [34, 0],
          l: [-0.18, 0.16, 0.28],
        },
        { t: 0.26, c: [-18, -38, 8], r: [0.7, 0.5, -0.2], rd: [0.74, 0.42, -0.52], rear: 9, p: [0, -0.05, -0.1], n: [82, 12, 16] },
        { t: 0.52, c: [-6, -20, 3], look: -2, r: [0.6, 0.32, 0.06], rd: [0.52, 0.7, -0.1], rear: 2, p: [0, -0.03, -0.04], n: [62, 34, 6] },
        { t: 0.85, ...RIDING_POSE },
      ],
    },
    stagger: {
      total: 2.4,
      keys: [
        { t: 0, ...RIDING_POSE, c: [-12, -14, 4], n: [78, 14, 0], rear: 5 },
        {
          t: 0.16,
          hold: [0.6, 0.6],
          rear: 2,
          p: [0, -0.08, 0],
          ffr: [0.2, 0.12, 0.4],
          ffl: [-0.2, 0.02, 0.46],
          c: [4, -6, 8],
          n: [50, 30, 8],
        },
        { t: 0.42, ...DOWN },
        { t: 0.9, c: [44, 4, 18], n: [2, 56, -8], look: 24 },
        { t: 1.4, c: [40, 8, 12], n: [10, 50, 8], look: 18 },
        { t: 1.85, ...DOWN, c: [42, 4, 16], n: [4, 54, 0] },
        {
          t: 2.12,
          rear: -5,
          p: [0, -0.08, 0],
          ffr: [0.19, 0.1, 0.48],
          ffl: [-0.19, 0, 0.48],
          c: [18, -2, 4],
          n: [44, 40, 0],
          r: [0.5, 0.1, 0.26],
          rd: [0.32, 0.4, 0.8],
        },
        { t: 2.4, ...RIDING_POSE },
      ],
    },
    // struck on its knees: hauled forwards over the horse's neck, then flung back as the weapon tears free, and the horse scrambles up
    // under him
    struck: {
      total: 1.5,
      keys: [
        { t: 0, ...DOWN, look: 20 },
        { t: 0.07, c: [32, 4, 8], look: 4 },
        { t: 0.2, c: [46, 8, 12], look: -8, p: [0, -0.21, 0.05], l: [-0.2, 0.02, 0.52] },
        { t: 0.35, c: [54, 10, 12], look: -12, p: [0, -0.21, 0.08], n: [4, 40, 0] },
        {
          t: 0.5,
          c: [4, -14, 8],
          look: -24,
          rear: -2,
          p: [0, -0.16, 0.0],
          ffr: [0.2, 0.1, 0.5],
          ffl: [-0.2, 0.02, 0.52],
          n: [56, 16, -10],
          r: [0.7, 0.36, 0.06],
          rd: [0.8, 0.3, -0.5],
          ed: [0, 0.6, 0.8],
          l: [-0.44, 0.44, 0.18],
        },
        {
          t: 0.72,
          c: [-30, -22, 10],
          look: -20,
          rear: 20,
          p: [0, -0.04, -0.06],
          ffr: [0.18, 0.62, 0.66],
          ffl: [-0.18, 0.46, 0.58],
          n: [80, 6, -14],
          r: [0.78, 0.46, -0.12],
          l: [-0.52, 0.56, 0.1],
          tl: [50, 0],
        },
        {
          t: 0.94,
          c: [-18, -14, 6],
          look: -10,
          rear: 4,
          p: [0, -0.08, -0.04],
          ffr: [0.19, 0.04, 0.56],
          ffl: [-0.19, 0, 0.5],
          n: [68, 24, -4],
          l: [-0.36, 0.34, 0.24],
        },
        { t: 1.1, hold: [0.7, 0.5], rear: 0, ffr: [0.19, 0, 0.5], fhr: [0.19, 0, -0.56], fhl: [-0.19, 0, -0.56] },
        { t: 1.5, ...RIDING_POSE },
      ],
    },
    seized: {
      total: 0.85,
      keys: [
        { t: 0, ...RIDING_POSE },
        { t: 0.12, ...CAUGHT },
        { t: 0.85, ...CAUGHT },
      ],
    },
    // struck from behind: the horse bucks and kicks out behind it, the rider is thrown on to its neck, and they bolt a few steps forwards.
    // go: how far
    pierced: {
      total: 1.5,
      go: [
        [0.36, 0],
        [0.95, 1.5],
      ],
      keys: [
        ...IN,
        { t: 0.42, hold: [0, 1], fhr: [0.19, 0.05, -0.5], fhl: [-0.19, 0.05, -0.5] },
        {
          t: 0.56,
          rear: -24,
          p: [0, 0.14, 0.04],
          c: [30, 2, 4],
          look: -4,
          n: [6, 44, 0],
          tl: [80, 0],
          fhr: [0.2, 0.86, -1.06],
          fhl: [-0.2, 0.8, -1.0],
          r: [0.62, 0.44, 0.24],
          rd: [0.8, 0.5, 0.2],
          l: [-0.08, 0.1, 0.5],
        },
        {
          t: 0.68,
          rear: -27,
          p: [0, 0.17, 0.04],
          c: [52, 4, 6],
          look: -16,
          n: [0, 50, 0],
          fhr: [0.2, 1.04, -1.34],
          fhl: [-0.2, 0.98, -1.3],
          r: [0.6, 0.24, 0.34],
          l: [-0.04, 0.02, 0.54],
        },
        {
          t: 0.88,
          rear: -6,
          p: [0, -0.02, 0.02],
          c: [46, 2, 2],
          fhr: [0.19, 0.16, -0.7],
          fhl: [-0.19, 0.1, -0.66],
          n: [30, 44, 0],
          tl: [40, 0],
        },
        { t: 0.98, hold: [0, 1], rear: 0, p: [0, -0.06, 0], fhr: [0.19, 0, -0.58], fhl: [-0.19, 0, -0.58] },
        { t: 1.1, hold: [0, 0], c: [26, 0, 0], look: 2, n: [48, 40, 0] },
        { t: 1.5, ...RIDING_POSE },
      ],
    },
    // struck dead from behind: he drops backwards off the horse's right side, clear of whoever struck him, and the horse sinks down
    felled: {
      total: 2.4,
      keys: [
        ...IN,
        {
          t: 0.5,
          hold: [0, 0],
          c: [-34, -6, 6],
          look: -26,
          r: [0.66, 0.3, -0.1],
          rd: [0.86, 0.1, -0.5],
          l: [-0.56, 0.46, 0.02],
          u: 0,
          up: [0.04, 1.42, -0.34],
          ur: [-30, 0, 0],
        },
        {
          t: 0.72,
          u: 0.75,
          up: [0.46, 1.32, -0.62],
          ur: [-56, 0, 24],
          c: [-20, 0, 4],
          lg: 0.6,
          r: [0.5, 0.7, 0.1],
          l: [-0.52, 0.7, 0.06],
          n: [70, 20, 8],
        },
        {
          t: 0.96,
          u: 1,
          up: [0.94, 0.62, -1.02],
          ur: [-86, 0, 16],
          c: [-8, 0, 0],
          look: 0,
          r: [0.62, 0.46, 0.02],
          rd: [0.7, 0.7, 0.1],
          l: [-0.62, 0.4, 0.02],
          hold: [0.3, 0.3],
          n: [60, 30, 0],
        },
        {
          t: 1.08,
          up: [1.05, 0.18, -1.1],
          ur: [-88, 0, 6],
          c: [0, 0, 0],
          ...GONE,
          hold: [1, 1],
          p: [0, -0.14, 0],
          ffr: [0.2, 0.02, 0.38],
          ffl: [-0.2, 0.02, 0.36],
          n: [40, 40, 0],
        },
        { t: 1.18, up: [1.07, 0.23, -1.12] },
        { t: 1.3, up: [1.08, 0.18, -1.13], rear: -10, p: [0, -0.42, 0], n: [24, 50, 0] },
        { t: 1.72, ...LIES, n: [16, 40, 6] },
        { t: 2.4, ...LIES },
      ],
    },
    // struck dead on its knees: he slides out of the saddle to the right, and the horse rolls over to the other side
    slain: {
      total: 2.3,
      keys: [
        { t: 0, ...DOWN, look: 20 },
        { t: 0.07, c: [32, 4, 8], look: 4 },
        { t: 0.2, c: [46, 8, 12], look: -8, p: [0, -0.21, 0.05] },
        { t: 0.35, c: [54, 10, 12], look: -12, p: [0, -0.21, 0.08], n: [4, 40, 0], up: [0.1, 1.24, 0.02], ur: [10, 0, 10] },
        {
          t: 0.52,
          c: [8, -10, 20],
          look: -14,
          r: [0.68, 0.2, 0.1],
          rd: [0.86, -0.3, 0.3],
          ed: [0, 0.3, 0.95],
          l: [-0.4, 0.36, 0.24],
          n: [42, 20, -14],
          p: [0, -0.16, 0],
        },
        { t: 0.78, c: [14, 0, 24], u: 0.4, up: [0.52, 1.12, -0.04], ur: [6, 0, 48], lg: 0.4, look: 10, n: [20, 40, -6], p: [0, -0.24, 0] },
        {
          t: 1.02,
          u: 1,
          up: [0.98, 0.52, -0.06],
          ur: [10, 0, 86],
          c: [6, 0, 4],
          r: [0.4, 0.66, 0.2],
          rd: [0.3, 0.9, 0.3],
          l: [-0.3, 0.6, 0.3],
          rear: -8,
          p: [0, -0.4, 0],
          lean: -14,
        },
        { t: 1.14, up: [1.1, 0.19, -0.08], ur: [4, 0, 92], c: [4, 0, -4] },
        { t: 1.24, up: [1.12, 0.24, -0.08] },
        {
          t: 1.36,
          up: [1.13, 0.19, -0.08],
          hold: all,
          rear: 0,
          lean: -46,
          p: [-0.1, -0.56, 0],
          ffr: [-0.7, 0.4, 0.44],
          ffl: [-0.62, 0.06, 0.56],
          fhr: [-0.74, 0.4, -0.62],
          fhl: [-0.7, 0.06, -0.46],
          n: [20, 34, -8],
        },
        {
          t: 1.6,
          lean: -80,
          p: [-0.12, -0.64, 0],
          ffr: [-1.02, 0.52, 0.42],
          ffl: [-1.0, 0.16, 0.62],
          fhr: [-1.06, 0.52, -0.72],
          fhl: [-1.06, 0.16, -0.48],
          n: [14, 36, 0],
          tl: [4, 20],
        },
        { t: 1.72, lean: -74, p: [-0.12, -0.61, 0] },
        { t: 1.86, lean: -79, p: [-0.12, -0.64, 0] },
        { t: 2.3 },
      ],
    },
    ignite: { total: 0.2, burst: 0.1, keys: [{ t: 0, ...RIDING_POSE }] }, // no second phase
    // the end of a charge: the horse sits back on its haunches, with all four hooves sliding
    halt: {
      total: 1.05,
      keys: [
        { t: 0, ...RIDING_POSE, ...RUNS, rd: points([5, -11]), ed: [0, -1, 0], hold: [0, 0] },
        {
          t: 0.16,
          hold: [1, 1],
          ffr: [0.2, 0.02, 0.74],
          ffl: [-0.2, 0, 0.66],
          fhr: [0.21, 0, -0.22],
          fhl: [-0.21, 0, -0.3],
          rear: 7,
          p: [0, -0.12, -0.04],
          n: [70, 18, 0],
          tl: [50, 0],
          c: [6, 6, 6],
          look: 0,
          r: [0.58, 0.1, 0.3],
          rd: [0.44, -0.3, 0.84],
          l: [-0.16, 0.16, 0.22],
        },
        {
          t: 0.42,
          rear: 12,
          p: [0, -0.19, -0.06],
          ffr: [0.2, 0, 0.8],
          ffl: [-0.2, 0, 0.72],
          fhr: [0.22, 0, -0.14],
          fhl: [-0.22, 0, -0.24],
          n: [80, 14, -10],
          c: [-16, -10, 6],
          look: -4,
          r: [0.66, 0.12, 0.04],
          rd: [0.86, 0.1, -0.3],
          ed: [0, 0.3, 0.95],
          l: [-0.17, 0.2, 0.16],
        },
        { t: 0.7, rear: 6, p: [0, -0.1, -0.02], n: [70, 30, -6], c: [-8, -10, 3], r: [0.58, 0.18, 0.16], rd: [0.6, 0.66, 0.1] },
        {
          t: 0.86,
          hold: [0, 0],
          rear: 0,
          p: [0, -0.02, 0],
          ffr: [0.19, 0, 0.46],
          ffl: [-0.19, 0, 0.46],
          fhr: [0.19, 0, -0.56],
          fhl: [-0.19, 0, -0.56],
        },
        { t: 1.05, ...RIDING_POSE },
      ],
    },
    // beaten: the sword sinks, he tips out of the saddle to the left, and the horse lies down beside him and hangs its head
    defeat: {
      total: 2.6,
      keys: [
        { t: 0, ...RIDING_POSE },
        {
          t: 0.2,
          c: [-18, -14, -4],
          look: -16,
          r: [0.66, 0.4, 0.02],
          rd: [0.76, 0.56, -0.3],
          ed: [0, 0.4, 0.9],
          l: [-0.4, 0.4, 0.16],
          n: [78, 12, 0],
          rear: 6,
          tl: [40, 0],
        },
        {
          t: 0.55,
          c: [24, 4, -12],
          look: 24,
          r: [0.48, -0.1, 0.26],
          rd: [0.4, -0.86, 0.3],
          ed: [0, 0.3, 0.95],
          l: [-0.24, 0.06, 0.36],
          n: [46, 36, 0],
          rear: 0,
          up: [-0.1, 1.4, 0],
          ur: [6, 0, -14],
        },
        { t: 0.9, u: 0.3, up: [-0.44, 1.26, 0.02], ur: [8, 0, -46], c: [20, 2, -18], lg: 0.3 },
        {
          t: 1.2,
          u: 1,
          up: [-0.96, 0.6, 0.04],
          ur: [6, 0, -86],
          c: [8, 0, -4],
          r: [0.28, 0.62, 0.32],
          rd: [0.2, 0.9, 0.4],
          l: [-0.4, 0.6, 0.2],
          lg: 1,
          hold: [0, 0],
        },
        { t: 1.32, up: [-1.06, 0.19, 0.04], ur: [4, 0, -92], c: [4, 0, 4], look: 4 },
        { t: 1.42, up: [-1.08, 0.24, 0.04], hold: [1, 1], ffr: [0.2, 0.02, 0.4], ffl: [-0.2, 0.02, 0.38], n: [30, 46, -14] },
        { t: 1.54, up: [-1.09, 0.19, 0.04], rear: -9, p: [0, -0.28, 0], n: [14, 52, -20] },
        { t: 2.05, ...LIES, n: [12, 44, -26] },
        { t: 2.6, ...LIES, n: [-12, 24, -24] },
      ],
    },
    // he has won: the horse rears and he holds the sword up to the sky
    victory: {
      total: 1.7,
      keys: [
        { t: 0, ...RIDING_POSE },
        {
          t: 0.22,
          hold: [1, 0],
          rear: 4,
          p: [0, -0.09, -0.06],
          ffr: [0.19, 0.16, 0.54],
          ffl: [-0.19, 0.06, 0.5],
          n: [52, 46, 0],
          c: [8, -6, 0],
          r: [0.46, 0.44, 0.2],
          rd: [0.2, 0.96, 0.2],
        },
        {
          t: 0.6,
          rear: 36,
          p: [0, 0.0, 0],
          ffr: [0.17, 1.1, 0.66],
          ffl: [-0.17, 0.92, 0.6],
          n: [72, 22, 0],
          tl: [50, 0],
          c: [14, -4, 0],
          look: -8,
          r: [0.36, 0.88, 0.08],
          rd: [0.05, 1, 0.02],
          ed: [0, 0, 1],
        },
        { t: 0.84, rear: 40, ffr: [0.17, 1.26, 0.8], ffl: [-0.17, 0.94, 0.58] },
        { t: 1.0, rear: 38, ffr: [0.17, 1.04, 0.66], ffl: [-0.17, 1.14, 0.74] },
        { t: 1.26, rear: 6, p: [0, -0.08, 0.03], ffr: [0.18, 0.1, 0.66], ffl: [-0.18, 0.06, 0.6], n: [48, 36, 0], c: [10, -4, 0] },
        { t: 1.36, rear: -2, ffr: [0.19, 0, 0.58], ffl: [-0.19, 0, 0.54] },
        { t: 1.5, hold: [0, 0], rear: 0, p: [0, 0, 0], ffr: [0.19, 0, 0.46], ffl: [-0.19, 0, 0.46] },
        { t: 1.7, n: [62, 34, 0], look: -4 },
      ],
    },
  }).map(([name, move]) => [name, fill(move)]),
);
