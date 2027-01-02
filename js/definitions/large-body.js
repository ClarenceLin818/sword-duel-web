// The shared body of everybody big: how a skeleton is put together out of points and angles, how a pose is read out of a clip, and how two
// poses are mixed. For all the <name>-moves.js files, which bring only
// sizes, clips and what is special about somebody (a horse, a robe, two swords). No drawing and no rules here, only numbers.
// Metres, seconds, degrees; a point is [right, up, forward]. A bone is { at, x, y, z }: x points right, y up along the part (for arms, legs
// and weapons: from the joint outwards), z forwards.

import { moveTimesFor } from './weapon-classes.js';
import {
  HANDLING_RULES,
  clearOfNeck,
  reachWhileLettingGo,
  awayFromNeck,
  limitReach,
  ruleShareBetween,
  lowerWeapon,
  lineUpWeapon,
  keepHandsOffBody,
  bodySizeOf,
  hangingEdge,
  smoothStep,
  levelness as level,
} from './handling.js';

// ---------- points and angles ----------
export const RADIANS_PER_DEGREE = Math.PI / 180;
export const addVectors = (first, second, factor = 1) => [
    first[0] + second[0] * factor,
    first[1] + second[1] * factor,
    first[2] + second[2] * factor,
  ],
  sub = (first, second) => addVectors(first, second, -1),
  dot = (first, second) => first[0] * second[0] + first[1] * second[1] + first[2] * second[2],
  len = vector => Math.sqrt(dot(vector, vector)),
  unit = vector => {
    const length = len(vector) || 1;
    return [vector[0] / length, vector[1] / length, vector[2] / length];
  };
export const crossProduct = (first, second) => [
  first[1] * second[2] - first[2] * second[1],
  first[2] * second[0] - first[0] * second[2],
  first[0] * second[1] - first[1] * second[0],
];

export const perpendicularTo = (vector, axis) =>
  unit(
    sub(
      vector,
      axis.map(value => value * dot(vector, axis)),
    ),
  ); // the part of vector that is square to axis
// yaw: right shoulder forwards; pitch: bending forwards; roll: leaning to the right
export const turnVector = (vector, pitch, yaw, roll) => {
  let [x, y, z] = vector,
    cos = Math.cos(roll * RADIANS_PER_DEGREE),
    sin = Math.sin(roll * RADIANS_PER_DEGREE);
  [x, y] = [x * cos + y * sin, y * cos - x * sin];
  cos = Math.cos(pitch * RADIANS_PER_DEGREE);
  sin = Math.sin(pitch * RADIANS_PER_DEGREE);
  [y, z] = [y * cos - z * sin, z * cos + y * sin];
  cos = Math.cos(yaw * RADIANS_PER_DEGREE);
  sin = Math.sin(yaw * RADIANS_PER_DEGREE);
  return [x * cos - z * sin, y, z * cos + x * sin];
};

// the direction so many degrees to the right of straight ahead, and so many up
export const directionTo = (side, up) => [
  Math.sin(side * RADIANS_PER_DEGREE) * Math.cos(up * RADIANS_PER_DEGREE),
  Math.sin(up * RADIANS_PER_DEGREE),
  Math.cos(side * RADIANS_PER_DEGREE) * Math.cos(up * RADIANS_PER_DEGREE),
];
export const edgeDirection = (side, up, roll) => {
  const x = [Math.cos(side * RADIANS_PER_DEGREE), 0, -Math.sin(side * RADIANS_PER_DEGREE)],
    z = crossProduct(x, directionTo(side, up));
  return addVectors(
    x.map(value => value * Math.cos(roll * RADIANS_PER_DEGREE)),
    z,
    Math.sin(roll * RADIANS_PER_DEGREE),
  );
}; // for something flat that points there: where its flat side is wide, rolled this far

// ---------- bones ----------
export const boneFrame = (at, pitch = 0, yaw = 0, roll = 0) => ({
  at,
  x: turnVector([1, 0, 0], pitch, yaw, roll),
  y: turnVector([0, 1, 0], pitch, yaw, roll),
  z: turnVector([0, 0, 1], pitch, yaw, roll),
});

// where a point is that is given as seen from this bone
export const pointOnBone = (bone, offset) =>
  addVectors(addVectors(addVectors(bone.at, bone.x, offset[0]), bone.y, offset[1]), bone.z, offset[2]);
export const frameAlong = (at, dir, front) => {
  const y = unit(dir),
    z = perpendicularTo(front, y);
  return { at, y, z, x: crossProduct(y, z) };
}; // a bone from here in this direction, its front as near to `front` as it can be

// Two bones from start to end: gives the joint between them and the end, which is nearer if it is out of reach.
// pole: where the joint points, or a function of the direction from start to end, see knee and elbow.
export const bendJoint = (start, end, upperLength, lowerLength, pole) => {
  const offset = sub(end, start),
    direction = unit(offset),
    far = upperLength + lowerLength - 0.004;
  let distance = len(offset);
  if (distance > far) {
    end = addVectors(start, direction, far);
    distance = far;
  }
  distance = Math.max(distance, Math.abs(upperLength - lowerLength) + 0.01);
  const along = (upperLength * upperLength - lowerLength * lowerLength + distance * distance) / (2 * distance),
    height = Math.sqrt(Math.max(0, upperLength * upperLength - along * along)),
    side = typeof pole === 'function' ? pole(direction) : perpendicularTo(pole, direction);
  return [addVectors(addVectors(start, direction, along), side, height), end];
};

// Where an elbow points is the same for everybody (hangingEdge in handling.js). side: 1 for the right arm, -1 for the left. turn: how far
// it
// swings
// outwards and up from hanging, in degrees.
export const elbowPole = (chest, side, turn) => direction => {
  const local = [dot(direction, chest.x), dot(direction, chest.y), dot(direction, chest.z)],
    hanging = hangingEdge([local[0] * side, local[1], local[2]]),
    square = perpendicularTo([hanging[0] * side, hanging[1], hanging[2]], local),
    pole = addVectors(
      square.map(value => value * Math.cos(turn * side * RADIANS_PER_DEGREE)),
      crossProduct(local, square),
      Math.sin(turn * side * RADIANS_PER_DEGREE),
    );
  return addVectors(
    addVectors(
      chest.x.map(value => value * pole[0]),
      chest.y,
      pole[1],
    ),
    chest.z,
    pole[2],
  );
};

// Hips and chest of a pose. sizes: his hip and spine count here. pose.p: where the hips are, pose.c: the chest [bend, turn, lean],
// pose.turn: how far the hips
// are turned. tips: which share of the bend the hips take over.
export const trunkBones = (sizes, pose, tips) => {
  const [pitch, yaw, roll] = pose.c,
    pelvis = boneFrame([pose.p[0], sizes.hip + pose.p[1], pose.p[2]], pitch * tips, pose.turn, roll * 0.4);
  return { pelvis, chest: boneFrame(pointOnBone(pelvis, [0, sizes.spine - sizes.hip, 0]), pitch, yaw, roll) };
};

// side: 1 for the right one, -1 for the left
export const shoulderPoint = (sizes, chest, side) => pointOnBone(chest, [sizes.shoulder[0] * side, sizes.shoulder[1] - sizes.spine, 0]);
// Both legs, into the skeleton: from the hips to where the feet stand, pose.fr and pose.fl. out: how far the knees point outwards. toes:
// how
// far each foot is turned outwards, in degrees.
export const placeLegs = (skeleton, sizes, pose, out, toes) => {
  for (const [sideName, side] of [
    ['r', 1],
    ['l', -1],
  ]) {
    const foot = pose['f' + sideName],
      hip = pointOnBone(skeleton.pelvis, [sizes.hipX * side, 0, 0]),
      [knee, ankle] = bendJoint(hip, [foot[0], foot[1] + sizes.ankle, foot[2]], sizes.thigh, sizes.shin, [side * out, 0, 1]);
    skeleton['thigh_' + sideName] = frameAlong(hip, sub(knee, hip), [0, 0, 1]);
    skeleton['shin_' + sideName] = frameAlong(knee, sub(ankle, knee), [0, 0, 1]);
    skeleton['foot_' + sideName] = boneFrame(ankle, Math.min(50, foot[1] * 160), side * toes, 0);
  }
};

// ---------- arms ----------
// All arms of everybody big go through here, and through the rules of handling.js, which the small fighters share (solvePose in pose.js).
// Before them the skeleton needs its chest and its head: the head sits on the base of the neck.
const noFurther = (point, at, far) => {
  const offset = sub(point, at),
    distance = len(offset);
  return distance > far ? addVectors(at, offset, far / distance) : point;
};

const between = (point, at, least, far) => {
  const offset = sub(point, at),
    distance = len(offset) || 1;
  return addVectors(at, offset, Math.max(least, Math.min(far, distance)) / distance);
};

// A fist within the rules: out of the neck's zone, and no further from the shoulder than far. long: how long the arm is.
export const fistWithinRules = (point, shoulder, neck, long, far, led = 1) =>
  noFurther(clearOfNeck(point, neck, long, led), shoulder, limitReach(long, far));
// Both hands of somebody with one weapon, by the rule for the neck, as far as it counts at this moment (`led` of the pose, see
// handling.js). place(rightRoom, leftRoom) puts the weapon and both fists, so that the places where they hold it stay so far from his neck:
// place(0,0) as
// they are drawn.
// It gives back the right fist, the left one, and where on the weapon the left one holds or would hold. two: how much it does, 0 to 1. A
// fist that has to be led round takes the whole weapon with it, and the other fist too.
function handled(pose, skeleton, long, two, place) {
  const was = place(0, 0),
    neck = skeleton.head.at,
    share = HANDLING_RULES.neck.on ? (pose.led ?? 1) : 0;
  if (share <= 0) return was;
  const rightRoom = reachWhileLettingGo(was[0], neck, long, 1),
    leftRoom = reachWhileLettingGo(was[2], neck, long, two);
  if (awayFromNeck(was[0], neck, rightRoom) === was[0] && (two <= 0 || awayFromNeck(was[2], neck, leftRoom) === was[2])) return was;
  const moved = place(rightRoom, leftRoom);
  return share >= 1 ? moved : was.map((point, index) => point.map((x, i) => x + (moved[index][i] - x) * share));
}

// As much of a way down as the head of the weapon has room for over the floor, so that a low sweep doesn't sink into it.
const above = (down, room) => (room <= 0 ? 0 : down / (1 + (down / room) ** 4) ** 0.25);
// How far a whole weapon is moved by the rule for level blows (handling.js): down in front of the waist, and out on long arms while it
// strikes. right, left: both fists as they are drawn, two: how much the left one holds on, direction: where the weapon points.
function sunk(sizes, pose, skeleton, right, left, two, direction, rightShoulder, leftShoulder) {
  if (pose.rests) return [0, 0, 0];
  const low = pose.low ?? 1,
    neck = skeleton.head.at,
    long = sizes.upper + sizes.fore,
    blow = (1 - (pose.led ?? 1)) * low,
    mid = addVectors(right, sub(left, right), two / 2),
    shift = [
      0,
      -above(
        low * lowerWeapon(neck[1] - mid[1], sizes.neck - sizes.hip, direction[1], blow, mid[1]),
        right[1] + direction[1] * (sizes.axe || sizes.log || sizes.tip || sizes.stick || 0) - 0.06,
      ),
      0,
    ],
    share = blow * level(direction[1]);
  if (share <= 0) return shift;
  const from = two > 0.5 ? neck : rightShoulder,
    out = [mid[0] - from[0], 0, mid[2] - from[2]],
    distance = len(out),
    most = HANDLING_RULES.level.arms * long;
  if (distance < 0.05) return shift;
  const over = tried => {
    const moved = addVectors(shift, out, tried / distance);
    return (
      Math.max(len(sub(addVectors(right, moved), rightShoulder)), two > 0.5 ? len(sub(addVectors(left, moved), leftShoulder)) : 0) > most
    );
  };
  if (over(0)) return shift;
  let least = 0,
    greatest = 0.5 * long;
  for (let i = 0; i < 9; i++) {
    const tried = (least + greatest) / 2;
    if (over(tried)) greatest = tried;
    else least = tried;
  }
  return addVectors(shift, out, (least * share * smoothStep(distance / (0.45 * long))) / distance);
} // a weapon that passes right through the middle has no side to go to

// The end of a chop with a weapon whose head is tip away from its place, in one line with the arms (lineUpWeapon in handling.js). shift:
// how far
// it is moved already. Gives back how far it is moved then, and where it points.
function straightened(sizes, pose, right, left, two, direction, edge, rightShoulder, leftShoulder, tip, shift) {
  const origin = addVectors(rightShoulder, sub(leftShoulder, rightShoulder), two / 2),
    mid = addVectors(addVectors(right, sub(left, right), two / 2), shift),
    line = (pose.low ?? 1) ? lineUpWeapon(origin, (sizes.upper + sizes.fore) * HANDLING_RULES.level.arms, mid, direction, edge, tip) : null;
  if (!line) return [shift, direction];
  const newDirection = line[1],
    along = dot(sub(right, mid), direction) + dot(shift, direction);
  return [sub(addVectors(addVectors(mid, line[0]), newDirection, along), right), newDirection];
}

// How much further away the weapon is held, so that it doesn't go through himself (keepHandsOffBody in handling.js). right, left: his fists
// on it
// after everything else (left null for a free one), from: where the weapon's place is, butt and tip: how far it goes on behind and ahead of
// there.
const round = (sizes, skeleton, right, left, from, direction, butt, tip, shift, turns, low = 1) => {
  if (!low) return shift;
  const limb = (fist, side, turn) => offset => {
      const [joint, hand] = bendJoint(
        shoulderPoint(sizes, skeleton.chest, side),
        addVectors(addVectors(fist, shift), offset),
        sizes.upper,
        sizes.fore,
        elbowPole(skeleton.chest, side, turn),
      );
      return [joint, hand];
    },
    extra = keepHandsOffBody(
      left ? [addVectors(right, shift), addVectors(left, shift)] : [addVectors(right, shift)],
      [[addVectors(addVectors(from, shift), direction, -butt), addVectors(addVectors(from, shift), direction, tip)]],
      bodySizeOf(sizes, skeleton),
      skeleton.chest.z,
      turns ? [limb(right, 1, turns[0]), ...(left ? [limb(left, -1, turns[1])] : [])] : [],
    );
  if (extra && extra[1] < 0) extra[1] = -above(-extra[1], from[1] + shift[1] + direction[1] * tip - 0.03);
  return extra ? addVectors(shift, extra) : shift;
};

// One arm, into the skeleton. sideName: r or l. want: where the fist should be. upper, fore: how long the arm is. pole: where
// the elbow points, see bendJoint. set: the fist holds a weapon that has already been put within the rules, by one of the three below. led:
// how
// far the rules count now, from the pose.
// Gives back the elbow, where the fist really is, and the direction of the forearm.
export function placeArm(skeleton, sideName, shoulder, want, upper, fore, pole, set, led = 1) {
  const long = upper + fore,
    target = set ? want : fistWithinRules(want, shoulder, skeleton.head.at, long, Infinity, led),
    [joint, hand] = bendJoint(shoulder, target, upper, fore, pole),
    direction = unit(sub(hand, joint));
  skeleton['arm_' + sideName] = frameAlong(shoulder, sub(joint, shoulder), skeleton.chest.z);
  skeleton['fore_' + sideName] = frameAlong(joint, sub(hand, joint), skeleton.chest.z);
  return { el: joint, hand, y: direction };
}

// Where both fists really are on a heavy weapon with one end: a pose that asks for more than his arms can reach moves the whole weapon
// closer, so that he never lets go of it. grip: how far below the right fist the left one holds it, from the weapon's variant.
// pose.r: right fist; pose.rd: from it towards the head of the weapon; pose.ed: where its edge points; pose.l: the left hand when it is
// free; pose.two: 1 while it holds on too. pose.sl: how far the right fist has slid up.
export function holdHeavyWeapon(sizes, pose, skeleton, grip) {
  const long = sizes.upper + sizes.fore,
    rightShoulder = shoulderPoint(sizes, skeleton.chest, 1),
    leftShoulder = shoulderPoint(sizes, skeleton.chest, -1),
    drawn = unit(pose.rd);
  let direction = drawn,
    edge = sub(
      pose.ed,
      direction.map(value => value * dot(pose.ed, direction)),
    );
  if (len(edge) < 0.02) {
    const other = Math.abs(direction[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0];
    edge = sub(
      other,
      direction.map(value => value * dot(other, direction)),
    );
  }
  edge = unit(edge);
  let shift = sunk(
    sizes,
    pose,
    skeleton,
    addVectors(pose.r, direction, pose.sl),
    addVectors(pose.r, direction, -grip),
    pose.two,
    direction,
    rightShoulder,
    leftShoulder,
  );
  [shift, direction] = straightened(
    sizes,
    pose,
    pose.r,
    addVectors(pose.r, direction, -grip),
    pose.two,
    direction,
    edge,
    rightShoulder,
    leftShoulder,
    sizes.axe || sizes.log,
    shift,
  );
  edge = perpendicularTo(edge, direction);
  shift = round(
    sizes,
    skeleton,
    addVectors(pose.r, direction, pose.sl),
    pose.two > 0.5 ? addVectors(pose.r, direction, -grip) : null,
    pose.r,
    direction,
    sizes.butt,
    sizes.axe || sizes.log,
    shift,
    [pose.er, pose.el],
  );
  const far = limitReach(long, long - 0.006),
    [hand, left] = handled(pose, skeleton, long, pose.two, (rightRoom, leftRoom) => {
      const fit = (point, shoulder) =>
        noFurther(awayFromNeck(point, skeleton.head.at, shoulder === rightShoulder ? rightRoom : leftRoom), shoulder, far);
      let right = addVectors(pose.r, shift);
      if (pose.two > 0)
        for (let i = 0; i < 24; i++) {
          const held = addVectors(right, direction, -grip),
            pull = sub(fit(held, leftShoulder), held);
          right = addVectors(fit(addVectors(addVectors(right, pull, pose.two), direction, pose.sl), rightShoulder), direction, -pose.sl);
        }
      right = addVectors(fit(addVectors(right, direction, pose.sl), rightShoulder), direction, -pose.sl);
      const holdsAt = addVectors(right, direction, -grip),
        leftFist = noFurther(
          pose.l.map((value, i) => value + (holdsAt[i] - value) * pose.two),
          leftShoulder,
          far,
        );
      return [addVectors(right, direction, pose.sl), leftFist, holdsAt];
    });
  return { hands: { r: hand, l: left }, at: addVectors(hand, direction, -pose.sl), dir: direction, edge };
}

// The same for a spear or a staff. pose.hand: the right fist from its place in front of the chest (pose.r is that place). pose.hold: [how
// far the
// right fist has slid, how far from it the left one holds, 1 while it does]. pose.off, pose.l: the left hand when it is free.
export function holdShaft(sizes, pose, skeleton) {
  const long = sizes.upper + sizes.fore,
    rightShoulder = shoulderPoint(sizes, skeleton.chest, 1),
    leftShoulder = shoulderPoint(sizes, skeleton.chest, -1),
    direction = unit(pose.rd),
    [slide, gap, two] = pose.hold;
  const start = addVectors(pointOnBone(skeleton.chest, pose.hand), pose.r),
    shift = round(
      sizes,
      skeleton,
      start,
      two > 0.5 ? addVectors(start, direction, gap) : null,
      addVectors(start, direction, -slide),
      direction,
      sizes.butt,
      sizes.tip,
      sunk(sizes, pose, skeleton, start, addVectors(start, direction, gap), two, direction, rightShoulder, leftShoulder),
      [0, 0],
      pose.low,
    ),
    far = limitReach(long, long - 0.006),
    [right, left] = handled(pose, skeleton, long, two, (rightRoom, leftRoom) => {
      const fit = (point, shoulder) =>
        noFurther(awayFromNeck(point, skeleton.head.at, shoulder === rightShoulder ? rightRoom : leftRoom), shoulder, far);
      let rightFist = fit(addVectors(start, shift), rightShoulder);
      if (two > 0)
        for (let i = 0; i < 30; i++) {
          const held = addVectors(rightFist, direction, gap),
            pull = sub(fit(held, leftShoulder), held);
          rightFist = fit(addVectors(rightFist, pull, two), rightShoulder);
        }
      const holdsAt = addVectors(rightFist, direction, gap),
        free = noFurther(addVectors(pointOnBone(skeleton.chest, pose.off), pose.l), leftShoulder, far),
        leftFist = noFurther(
          free.map((value, i) => value + (holdsAt[i] - value) * two),
          leftShoulder,
          far,
        );
      return [rightFist, leftFist, holdsAt];
    });
  return { r: right, l: left, at: addVectors(right, direction, -slide), dir: direction };
}

// The same for a hammer or a sword that is held at its end, by somebody who changes between one hand and two. pose.r, pose.l: both fists;
// pose.rd: where the weapon points; pose.g: 1 while the left one holds it too, `below` the right one. least: how near a fist may come to
// its own
// shoulder. rounds: how often it is put right for both arms.
export function holdHilt(sizes, pose, skeleton, below, least, rounds) {
  const long = sizes.upper + sizes.fore,
    far = limitReach(long, long - 0.01),
    rightShoulder = shoulderPoint(sizes, skeleton.chest, 1),
    leftShoulder = shoulderPoint(sizes, skeleton.chest, -1),
    direction = unit(pose.rd);
  const shift = round(
      sizes,
      skeleton,
      pose.r,
      pose.g > 0.5 ? addVectors(pose.r, direction, -below) : null,
      pose.r,
      direction,
      0.1,
      sizes.stick,
      sunk(sizes, pose, skeleton, pose.r, addVectors(pose.r, direction, -below), pose.g, direction, rightShoulder, leftShoulder),
      [0, 0],
    ),
    leftShift =
      pose.g < 1 && pose.ld
        ? round(sizes, skeleton, pose.l, null, pose.l, unit(pose.ld), 0.1, sizes.short || sizes.stick, [0, 0, 0]).map(
            value => value * (1 - pose.g),
          )
        : [0, 0, 0],
    [right, left] = handled(pose, skeleton, long, pose.g, (rightRoom, leftRoom) => {
      const fit = (point, shoulder) =>
        between(awayFromNeck(point, skeleton.head.at, shoulder === rightShoulder ? rightRoom : leftRoom), shoulder, least, far);
      let rightFist = addVectors(pose.r, shift);
      if (pose.g > 0)
        for (let i = 0; i < rounds; i++) {
          rightFist = fit(rightFist, rightShoulder);
          const holdsAt = addVectors(rightFist, direction, -below),
            fittedPoint = fit(holdsAt, leftShoulder);
          rightFist = addVectors(rightFist, sub(fittedPoint, holdsAt), pose.g * 0.7);
        }
      rightFist = fit(rightFist, rightShoulder);
      const holdsAt = addVectors(rightFist, direction, -below);
      return [
        rightFist,
        between(addVectors(addVectors(pose.l, leftShift), sub(holdsAt, addVectors(pose.l, leftShift)), pose.g), leftShoulder, least, far),
        holdsAt,
      ];
    });
  return { r: right, l: left, rd: direction };
}

// ---------- poses out of clips ----------
export const easeInOut = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
// Smooth through the keys before, start, end and after (between start and end) without overshooting: a monotone cubic. A key has its time
// in t, and get reads the
// value.
export function smoothBetween(time, before, start, end, after, get) {
  const duration = end.t - start.t,
    share = (time - start.t) / duration,
    startValue = get(start),
    endValue = get(end),
    slope = (endValue - startValue) / duration,
    slopeAt = (previous, key, next) => {
      const slopeBefore = (get(key) - get(previous)) / (key.t - previous.t),
        slopeAfter = (get(next) - get(key)) / (next.t - key.t);
      return slopeBefore * slopeAfter <= 0 ? 0 : (2 * slopeBefore * slopeAfter) / (slopeBefore + slopeAfter);
    };
  const startSlope = before ? slopeAt(before, start, end) : 0,
    endSlope = after ? slopeAt(start, end, after) : 0,
    squared = share * share,
    cubed = squared * share;
  return isFinite(slope)
    ? startValue * (2 * cubed - 3 * squared + 1) +
        duration * startSlope * (cubed - 2 * squared + share) +
        endValue * (3 * squared - 2 * cubed) +
        duration * endSlope * (cubed - squared)
    : endValue;
}

// The same for a track, a list of [time, values...].
export const trackAt = (rows, time) => {
  const count = rows.length;
  if (time <= rows[0][0] || count === 1) return rows[0].slice(1);
  if (time >= rows[count - 1][0]) return rows[count - 1].slice(1);
  let i = 1;
  while (rows[i][0] < time) i++;
  const key = row => row && { t: row[0], k: row },
    [before, start, end, after] = [rows[i - 2], rows[i - 1], rows[i], rows[i + 1]].map(key);
  return rows[0].slice(1).map((_, column) => smoothBetween(time, before, start, end, after, entry => entry.k[column + 1]));
};

// The same attack with another rhythm: a wind-up that is held for longer, or a blow that comes sooner, without drawing it again.
// moments: [[when something happens in the move as it is drawn, when it shall happen], ...]; after the last one everything keeps its pace.
// Knows how all the big enemies are drawn: keys, or rows of numbers in swing or tracks.
export function retimeMove(move, moments) {
  const pairs = [[0, 0], ...moments],
    newTime = time => {
      for (let i = 1; i < pairs.length; i++)
        if (time <= pairs[i][0]) {
          const [drawnBefore, playedBefore] = pairs[i - 1],
            [drawnAfter, playedAfter] = pairs[i];
          return +(playedBefore + ((playedAfter - playedBefore) * (time - drawnBefore)) / (drawnAfter - drawnBefore)).toFixed(4);
        }
      return +(pairs.at(-1)[1] + time - pairs.at(-1)[0]).toFixed(4);
    };
  const retimedRows = tracks =>
      Object.fromEntries(
        Object.entries(tracks).map(([name, track]) => [
          name,
          !Array.isArray(track)
            ? track
            : track.map(row =>
                name === 'left' || name === 'right'
                  ? [newTime(row[0]), newTime(row[1]), ...row.slice(2)]
                  : [newTime(row[0]), ...row.slice(1)],
              ),
        ]),
      ),
    played = {
      ...move,
      hits: move.hits.map(hit => ({ ...hit, at: newTime(hit.at), end: newTime(hit.end) })),
      go: move.go.map(([time, value]) => [newTime(time), value]),
    };
  for (const field of ['total', 'aim', 'chain']) if (move[field]) played[field] = newTime(move[field]);
  for (const field of ['swing', 'tracks']) if (move[field]) played[field] = retimedRows(move[field]);
  if (move.keys) played.keys = move.keys.map(key => ({ ...key, t: newTime(key.t) }));
  if (move.steps) played.steps = move.steps.map(([foot, lifts, lands, ...rest]) => [foot, newTime(lifts), newTime(lands), ...rest]);
  if (move.stops) played.stops = move.stops.map(newTime);
  return played;
}

// A basic blow of somebody with a weapon of a class (weapon-classes.js), drawn in its own time for his own body, in the time of the move
// that everybody with that class of weapon has. who: his entry in numbers.js.
// swings: so many seconds up to the blow, and all that follows until the next move can start, keep the pace they are drawn in, so that a
// heavy weapon doesn't begin to look light; only its wind-up gets shorter or longer. EARLY: how far into the time in which the drawn blow
// can land and that of the class's the two are laid on each other; so the weapon meets the player with its edge.
const EARLY = 0.2;
export const playAtClassTimes =
  (variant, who, swings) =>
  (drawn, move, keep = swings) => {
    const classMove = moveTimesFor(variant, move, who),
      hit = drawn.hits[0],
      rest = [...(drawn.chain ? [[drawn.chain, classMove.chain]] : []), [drawn.total, classMove.total]];
    if (keep == null) return { ...retimeMove(drawn, [[hit.at, classMove.hit], [hit.end, classMove.end], ...rest]), shares: move };
    const drawnMoment = hit.at + (hit.end - hit.at) * EARLY,
      playedMoment = classMove.hit + (classMove.end - classMove.hit) * EARLY,
      remaining = (drawn.chain || hit.end) - drawnMoment,
      played = retimeMove(drawn, [
        [drawnMoment - keep, playedMoment - keep],
        [drawnMoment + remaining, playedMoment + remaining],
        [drawn.total, classMove.total],
      ]);
    return {
      ...played,
      ...(drawn.chain && { chain: classMove.chain }),
      hits: [{ ...played.hits[0], at: classMove.hit, end: classMove.end }],
      shares: move,
    };
  };
// How far he has gone at a time of a move, in metres towards the player: along go, times far. backs: [from, to, metres] for a move that can
// also give way: with far below 0 he steps back in that time instead, which begins sooner, so that it takes him longer.
export const distanceGone = (move, time, far) =>
  far < 0 && move.backs
    ? far * move.backs[2] * easeInOut((time - move.backs[0]) / (move.backs[1] - move.backs[0]))
    : valueAlong(move.go, time) * far;
// For every blow that swings the head of a weapon at someone: how far in front of him it is as it comes past, and by what share of go he
// has travelled then. head: where it is at a time of a move, [right, up, forward].
// reach is where the middle of the player should be: he steps up, or back, until that is so.
export const hitsOfMoves = (moves, head) =>
  Object.fromEntries(
    moves.map(([name, move]) => {
      const hit = move.hits[0],
        back = Math.abs(move.turns) === 180 ? -1 : 1;
      let best = null;
      for (let time = hit.at; time <= hit.end; time += 1 / 120) {
        const point = head(move, time),
          off = Math.abs(point[0]) + 4 * Math.max(0, point[1] - 1.7) + (point[2] * back < 0 ? 9 : 0);
        if (!best || off < best.off - 0.02) best = { off, t: time, reach: Math.abs(point[2]) };
      }
      return [name, { t: best.t, reach: best.reach, share: Math.max(valueAlong(move.go, best.t), 0.6 * move.go.at(-1)[1]) || 1 }];
    }),
  );
// The feet of a big enemy while he goes further, less far or backwards than drawn.
// move, turns: the move, and how far round he turns in it. steps: [the right foot's, the left foot's], each [leaves, lands, x, z, height]
// seen
// from his middle when it lands. rest: where the two stand at ease, first: where they are as the move begins.
// turned: how far round he is at a time. scale: metres to one of his own measure. high: how high a step is that doesn't say, quick: under 1
// the foot is up sooner and down later.
export function placeFeet({ m: move, turns = 0, steps, rest, first = rest, turned, scale, high, quick = 1 }) {
  const drawn = time => (move.go && !move.leap ? valueAlong(move.go, time) / scale : 0),
    rotate = (point, degrees, sign) => {
      const cos = Math.cos(degrees * RADIANS_PER_DEGREE),
        sin = Math.sin(degrees * RADIANS_PER_DEGREE) * sign;
      return [point[0] * cos - point[2] * sin, point[1], point[2] * cos + point[0] * sin];
    };
  // The way of one foot, i 0 or 1 for the right and the left one. gone: how far he has gone at a time. way: other steps than those that are
  // drawn.
  const pacing = (i, gone = drawn, way = steps[i]) => {
    const floor = (point, time) => {
        const foot = rotate(point, turned(time), 1);
        foot[2] += gone(time);
        return foot;
      },
      landings = way.map(([leaves, lands, x, z, height = high]) => ({ a: leaves, b: lands, h: height, to: floor([x, 0, z], lands) }));
    return time => {
      let at = first[i];
      for (const step of landings) {
        if (time >= step.b) {
          at = step.to;
          continue;
        }
        if (time > step.a) {
          const share = (time - step.a) / (step.b - step.a),
            eased = easeInOut((share - 0.14) / 0.72);
          at = at.map((value, axis) => value + (step.to[axis] - value) * eased);
          at[1] += step.h * Math.sin(share * Math.PI) ** quick;
        }
        break;
      }
      return rotate([at[0], at[1], at[2] - gone(time)], turned(time), -1);
    };
  };
  // Backwards he takes as many quick steps as the way needs, about a metre each, one foot after the other; the last of each foot lands
  // where it is drawn to stand for the blow.
  const treads = far => {
    const side = Math.abs(turns) === 180 ? -1 : 1,
      gone = time => (distanceGone(move, time, far) * side) / scale;
    if (far >= 0 || !move.backs) return [0, 1].map(i => pacing(i, gone));
    const [from, to] = move.backs,
      wide = Math.abs(gone(to) - gone(from)),
      count = Math.max(2, Math.ceil(wide / 0.42)),
      long = Math.min(0.24, (1.7 * (to - from)) / count),
      every = (to - from - long) / (count - 1),
      late = steps.map(ownSteps => ownSteps.filter(step => step[0] >= to - 0.06)),
      was = steps.map((ownSteps, i) => ownSteps.filter(step => step[0] < to - 0.06).at(-1) || [0, 0, rest[i][0], rest[i][2]]),
      last = was[0][0] > was[1][0] ? 0 : 1,
      out = [[], []];
    for (let number = 0; number < count; number++) {
      const i = (count - 1 - number) % 2 ? 1 - last : last,
        leavesAt = from + number * every,
        end = number >= count - 2;
      out[i].push([leavesAt, leavesAt + long, end ? was[i][2] : was[i][2] * 0.9, end ? was[i][3] : rest[i][2], 0.09]);
    }
    return [0, 1].map(i => pacing(i, gone, [...out[i], ...late[i]]));
  };
  return { pacing, treads };
}

// Along a list of [time, value], every stretch gently: for how far somebody has gone.
export const valueAlong = (go, time) => {
  if (time <= go[0][0]) return go[0][1];
  for (let i = 1; i < go.length; i++)
    if (time <= go[i][0]) return go[i - 1][1] + (go[i][1] - go[i - 1][1]) * easeInOut((time - go[i - 1][0]) / (go[i][0] - go[i - 1][0]));
  return go.at(-1)[1];
};

// Between two poses, share from 0 to 1. parts: a pose with the parts that count.
export const mixBodyPoses = (from, to, share, parts = to) => {
  const pose = {};
  for (const part in parts)
    pose[part] = Array.isArray(to[part])
      ? to[part].map((value, index) => from[part][index] + (value - from[part][index]) * share)
      : from[part] + (to[part] - from[part]) * share;
  pose.led = ruleShareBetween(from, to, share);
  if (from.low != null || to.low != null) pose.low = (from.low ?? 1) + ((to.low ?? 1) - (from.low ?? 1)) * share;
  return pose;
};

// ---------- how a heavy weapon is turned ----------
// pose.rd and pose.ed, where its head and its edge point, as one turn (a quaternion), so that it goes the shortest way from pose to pose
// and
// never flips over.
export const nearestTurn = (turn, to) =>
  turn.reduce((total, value, index) => total + value * to[index], 0) < 0 ? turn.map(value => -value) : turn;
export const weaponTurnOf = pose => {
  const y = unit(pose.rd),
    square = pose.ed.map((value, index) => value - y[index] * dot(pose.ed, y)),
    z = len(square) > 0.02 ? unit(square) : unit(crossProduct([1, 0, 0], y)),
    x = crossProduct(y, z),
    weights = [1 + x[0] + y[1] + z[2], 1 + x[0] - y[1] - z[2], 1 - x[0] + y[1] - z[2], 1 - x[0] - y[1] + z[2]],
    largest = weights.indexOf(Math.max(...weights)),
    scale = 0.5 / Math.sqrt(weights[largest]),
    crossX = y[2] - z[1],
    crossY = z[0] - x[2],
    crossZ = x[1] - y[0];
  return [
    [weights[0], crossX, crossY, crossZ],
    [crossX, weights[1], x[1] + y[0], x[2] + z[0]],
    [crossY, x[1] + y[0], weights[2], y[2] + z[1]],
    [crossZ, x[2] + z[0], y[2] + z[1], weights[3]],
  ][largest].map(value => value * scale);
};

export const axesOfTurn = turn => {
  const length = Math.hypot(...turn),
    [scalar, x, y, z] = turn.map(value => value / length);
  return [
    [2 * (x * y - scalar * z), 1 - 2 * (x * x + z * z), 2 * (y * z + scalar * x)],
    [2 * (x * z + scalar * y), 2 * (y * z - scalar * x), 1 - 2 * (x * x + y * y)],
  ];
};

export const mixTurns = (start, end, mix) => {
  const startTurn = weaponTurnOf(start),
    turns = new Map(),
    get = key => {
      if (!turns.has(key)) turns.set(key, key === start ? startTurn : nearestTurn(weaponTurnOf(key), startTurn));
      return turns.get(key);
    };
  get(end);
  return axesOfTurn([0, 1, 2, 3].map(index => mix(key => ({ t: key.t, v: get(key)[index] }))));
};

// Between two poses with such a weapon.
export const mixPosesWithTurn = (from, to, share, parts) => {
  const pose = mixBodyPoses(from, to, share, parts),
    fromTurn = weaponTurnOf(from),
    toTurn = nearestTurn(weaponTurnOf(to), fromTurn);
  [pose.rd, pose.ed] = axesOfTurn(fromTurn.map((value, index) => value + (toTurn[index] - value) * share));
  return pose;
};
