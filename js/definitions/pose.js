// Turns a sampled pose from moves.js into one matrix per bone for the real fighter models.
// A port of solvePose() in the character build script, so both must agree. It works in the models' own space:
// centimetres divided by SC, z up, facing -y, left is +x.
import { Vector3, Matrix4 } from 'three';
import { TUMBLE_PIVOT } from './moves.js';
import {
  HANDLING_RULES,
  reachWhileLettingGo,
  awayFromNeck,
  limitReach,
  ruleShareBetween,
  lowerWeapon,
  levelness,
  lineUpWeapon,
  rollWrist,
  hangingEdge,
  keepHandsOffBody,
  PLAYER_BODY_SIZE,
  smoothStep,
} from './handling.js';
export const MODEL_SCALE = 1.06;
const RADIANS = Math.PI / 180,
  pointAt = (left, forward, up) => new Vector3(left, -forward, up),
  CM = 100 / MODEL_SCALE;
const SIN_48 = Math.sin(48 * RADIANS),
  COS_48 = Math.cos(48 * RADIANS),
  UPPER_ARM = 29,
  FOREARM = 27,
  HAND = 13;
const JOINTS = {
  pelvis: pointAt(0, 0, 70),
  spine_01: pointAt(0, 0, 76),
  spine_02: pointAt(0, 0, 84),
  spine_03: pointAt(0, 0, 92),
  spine_04: pointAt(0, 0, 100),
  spine_05: pointAt(0, 0, 107),
  neck_01: pointAt(0, 0, 118),
  neck_02: pointAt(0, 0, 121),
  head: pointAt(0, 0, 124),
};

for (const [side, sign] of [
  ['l', 1],
  ['r', -1],
]) {
  const shoulder = pointAt(21 * sign, 0, 113),
    direction = new Vector3(SIN_48 * sign, 0, -COS_48),
    alongArm = distance => shoulder.clone().addScaledVector(direction, distance);
  Object.assign(JOINTS, {
    ['clavicle_' + side]: pointAt(5 * sign, 0, 114),
    ['upperarm_' + side]: shoulder,
    ['lowerarm_' + side]: alongArm(UPPER_ARM),
    ['hand_' + side]: alongArm(UPPER_ARM + FOREARM),
    ['end_' + side]: alongArm(UPPER_ARM + FOREARM + HAND),
    ['thigh_' + side]: pointAt(10 * sign, 0, 66),
    ['calf_' + side]: pointAt(11 * sign, 1, 38),
    ['foot_' + side]: pointAt(12 * sign, 0, 11),
  });
}

JOINTS.weapon_r = JOINTS.hand_r.clone().add(new Vector3(-SIN_48, 0, -COS_48).multiplyScalar(8));
// the base of the neck in the resting model (real centimetres), for the test of the hands
export const NECK_POINT = JOINTS.neck_01.clone().multiplyScalar(MODEL_SCALE).toArray();
export const WRIST_POINT = JOINTS.hand_r.clone().multiplyScalar(MODEL_SCALE).toArray(); // the same for the right wrist
const HEAD_CENTRE = pointAt(0, 1, 142),
  FORWARD = pointAt(0, 1, 0),
  UPWARD = new Vector3(0, 0, 1);
const sub = (to, from) => to.clone().sub(from),
  add = (first, second) => first.clone().add(second),
  dirTo = (from, to) => sub(to, from).normalize();
// vector without its part along normal
const flatTo = (vector, normal) => vector.clone().addScaledVector(normal, -vector.dot(normal)).normalize();
const basis = (x, y) => {
  x = x.clone().normalize();
  y = flatTo(y, x);
  return new Matrix4().makeBasis(x, y, x.clone().cross(y));
};

const turnBetween = (fromX, fromY, toX, toY) => basis(toX, toY).multiply(basis(fromX, fromY).transpose());
// A weapon on somebody's back, while both hands are busy: a sword with the hilt over the right shoulder, anything longer with its head up.
const hangOnBack = (across, up, at) => basis(across, up).setPosition(at),
  STOWED = {
    sword: hangOnBack(pointAt(0.87, 0, 0.5), pointAt(0.5, 0, -0.87), pointAt(-16, -20, 124)),
    long: hangOnBack(pointAt(0.94, 0, 0.34), pointAt(-0.34, 0, 0.94), pointAt(9, -20, 84)),
  };
export const stowedWeapon = (bones, weapon) => bones.spine_05.clone().multiply(weapon === 'sword' ? STOWED.sword : STOWED.long);
const rigid = (rotation, source, target) => rotation.clone().setPosition(target.clone().sub(source.clone().applyMatrix4(rotation)));
const turnZ = degrees => new Matrix4().makeRotationZ(degrees * RADIANS),
  turnX = degrees => new Matrix4().makeRotationX(degrees * RADIANS),
  turnZX = (z, x) => turnZ(z).multiply(turnX(x));
const transform = (matrix, point) => point.clone().applyMatrix4(matrix);
const bendLimb = (start, target, upperLength, lowerLength, pole, most = Infinity) => {
  const direction = sub(target, start),
    distance = Math.min(Math.max(direction.length(), Math.abs(upperLength - lowerLength) + 0.5), upperLength + lowerLength - 0.05, most);
  direction.normalize();
  const along = (upperLength * upperLength - lowerLength * lowerLength + distance * distance) / (2 * distance),
    height = Math.sqrt(Math.max(upperLength * upperLength - along * along, 0)),
    side = flatTo(pole, direction);
  return [
    start.clone().addScaledVector(direction, along).addScaledVector(side, height),
    start.clone().addScaledVector(direction, distance),
  ];
};

const TORSO = JOINTS.neck_01.z - JOINTS.thigh_r.z; // from the hip joints to the base of the neck
// Where an elbow points, by the rule in handling.js, for an arm that goes in this direction from the shoulder. sign: 1 for the left one.
const elbowOf = (chest, sign, direction) => {
  const elements = chest.elements,
    along = i => direction.x * elements[i] + direction.y * elements[i + 1] + direction.z * elements[i + 2],
    pole = hangingEdge([along(0) * sign, along(8), -along(4)]);
  return turnRaw(chest, new Vector3(pole[0] * sign, -pole[2], pole[1]));
};

// Where the knuckles point on a handle whose edge points there, for an arm that goes in this direction: as far round the handle as the
// forearm asks, see rollWrist.
const straightKnuckles = (edge, handle, direction) => {
  const square = handle.clone().cross(edge),
    alongEdge = direction.dot(edge),
    acrossEdge = direction.dot(square),
    angle = rollWrist(alongEdge, acrossEdge);
  return edge.clone().multiplyScalar(Math.cos(angle)).addScaledVector(square, Math.sin(angle));
};

const toModel = point => new Vector3(-point[0] * CM, -point[2] * CM, point[1] * CM); // [right, up, forward] in metres

// pose must have its forward travel taken out (root 0). gaze: how far the head alone is turned, in degrees. With pose.ld and pose.le, the
// left hand
// holds a weapon of its own at pose.l, pointing along ld with its edge to le, and bones.w2 is where that is; both elbows then stay close to
// the
// body. turns: extra { crest, tail } degrees.
export function solvePose(pose, turns = {}) {
  const bones = {},
    bend = pose.c,
    yaw = bend[1] * 0.45 + (pose.hy || 0),
    twist = bend[1] - yaw,
    lean = bend[0],
    lying = pose.go ? 0 : Math.min(1, Math.max(0, (Math.abs(lean) - 40) / 35)),
    leftHolds = pose.lw ?? 1;
  const hips = add(pointAt(0, 0, 70 / MODEL_SCALE), toModel(pose.p)),
    hipShare = 0.4 + 0.6 * lying;
  bones.root = new Matrix4();
  bones.pelvis = rigid(turnZX(yaw, lean * hipShare), JOINTS.pelvis, hips);
  let parent = 'pelvis';
  ['spine_01', 'spine_02', 'spine_03', 'spine_04', 'spine_05'].forEach((bone, i) => {
    const share = (i + 1) / 5;
    bones[bone] = rigid(
      turnZX(yaw + twist * share, lean * (hipShare + (1 - hipShare) * share)),
      JOINTS[bone],
      transform(bones[parent], JOINTS[bone]),
    );
    parent = bone;
  });
  const look = bend[1] * 0.15 + (pose.gaze || 0),
    nod = lean * (0.25 + 0.75 * lying) + (pose.look || 0),
    headTurn = turnZX(look, nod);
  bones.neck_01 = rigid(
    turnZX((yaw + twist) * 0.5 + look * 0.5, lean * (0.6 + 0.4 * lying)),
    JOINTS.neck_01,
    transform(bones.spine_05, JOINTS.neck_01),
  );
  bones.neck_02 = rigid(headTurn, JOINTS.neck_02, transform(bones.neck_01, JOINTS.neck_02));
  bones.head = rigid(headTurn, JOINTS.head, transform(bones.neck_02, JOINTS.head));
  const tailJoint = add(JOINTS.pelvis, pointAt(0, -12, 4));
  bones.crest_01 = bones.head.clone().multiply(rigid(turnX(turns.crest || 0), HEAD_CENTRE, HEAD_CENTRE));
  bones.tail_01 = bones.pelvis.clone().multiply(rigid(turnX(turns.tail || 0), tailJoint, tailJoint));
  const chest = bones.spine_05,
    fist = toModel(pose.g),
    direction = toModel(pose.d).normalize(),
    edge = flatTo(toModel(pose.e), direction),
    blow = (1 - (pose.led ?? 1)) * (pose.low ?? 1),
    drawn = pose.hs != null ? pose.hs * CM : 17,
    span = drawn > 13 && drawn < 30 ? drawn + (13 - drawn) * blow * levelness(direction.z) : drawn,
    held = pose.l && toModel(pose.l),
    led = HANDLING_RULES.neck.on && !pose.bare ? (pose.led ?? 1) : 0;
  // span: how far apart the hands are. In a level blow the upper hand slides down to the lower one, so that both arms get long; on a spear
  // they stay apart.
  // How a hand sits on what it holds: its shoulder, its wrist, and where its knuckles and its weapon point.
  let ledKnuckles = null;
  const seat = (side, sign) => {
    const named = part => part + '_' + side,
      own = side === 'l' && !!pose.ld,
      handle = own ? toModel(pose.ld).normalize() : direction,
      handleEdge = own ? flatTo(toModel(pose.le), handle) : edge;
    const grip =
      side === 'r'
        ? fist
        : own
          ? held
          : fist
              .clone()
              .addScaledVector(direction, -span)
              .multiplyScalar(leftHolds)
              .addScaledVector(held || new Vector3(), 1 - leftHolds);
    const shoulderAtRest = transform(chest, JOINTS[named('upperarm')]),
      collar = transform(chest, JOINTS[named('clavicle')]),
      reach = sub(grip, shoulderAtRest),
      push = Math.max(0, Math.min(7, reach.length() - 48));
    let shoulder = shoulderAtRest.clone().addScaledVector(reach.normalize(), push); // shoulders follow a long reach
    const bone = rigid(
      turnBetween(sub(JOINTS[named('upperarm')], JOINTS[named('clavicle')]), UPWARD, sub(shoulder, collar), UPWARD),
      JOINTS[named('clavicle')],
      collar,
    );
    shoulder = transform(bone, JOINTS[named('upperarm')]);
    let knuckles = side === 'r' || own ? handleEdge.clone() : flatTo(sub(grip, shoulder), direction),
      handDirection;
    if (side === 'r' || own) knuckles = straightKnuckles(handleEdge, handle, sub(grip, shoulder).normalize());
    if (side === 'l' && !own && knuckles.dot(edge) < -0.2) knuckles = flatTo(knuckles.addScaledVector(edge, 1.2), direction);
    if (side === 'l' && leftHolds < 0.5 && !own) {
      knuckles = sub(grip, shoulder).normalize();
      handDirection = flatTo(Math.abs(knuckles.y) < 0.8 ? FORWARD : UPWARD, knuckles);
    }
    // as they are drawn, so that the hand doesn't turn over on the shaft while it is led round
    if (ledKnuckles && ledKnuckles[side]) knuckles = ledKnuckles[side];
    return { bone, shoulder, knuckles, handDirection, handle, wrist: grip.clone().addScaledVector(knuckles, -8) };
  };
  // A level blow goes lower and on long arms, by the rule for it in handling.js. The middle between the hands counts, and both go together
  // with the weapon. Then the weapon comes as near as the shorter arm needs, so that no hand leaves it.
  {
    const neck = transform(chest, JOINTS.neck_01),
      bothHands = leftHolds > 0.5 && !pose.ld,
      most = UPPER_ARM + FOREARM - 0.3,
      armReach = side => {
        const { shoulder, wrist } = seat(side, side === 'l' ? 1 : -1);
        return wrist.distanceTo(shoulder);
      };
    const level = (point, direction, hands) => {
      point.z -=
        lowerWeapon(neck.z - (point.z - (hands > 1 ? (direction.z * span) / 2 : 0)), TORSO, direction.z, blow, point.z) * (pose.low ?? 1);
      const share = blow * levelness(direction.z),
        own = point === fist ? ['r'] : ['l'];
      const over = () => Math.max(...(hands > 1 ? ['r', 'l'] : own).map(armReach));
      if (share > 0) {
        const from = hands > 1 ? neck : transform(chest, JOINTS['upperarm_' + own[0]]),
          outwards = new Vector3(point.x - from.x, point.y - from.y, 0),
          was = point.clone();
        const wide = smoothStep(outwards.length() / 25);
        if (wide > 0.01) {
          outwards.normalize();
          const want = HANDLING_RULES.level.arms * (UPPER_ARM + FOREARM);
          if (over() < want) {
            let least = 0,
              greatest = 30;
            for (let i = 0; i < 9; i++) {
              const tried = (least + greatest) / 2;
              point.copy(was).addScaledVector(outwards, tried);
              if (over() < want) least = tried;
              else greatest = tried;
            }
            point.copy(was).addScaledVector(outwards, least * share * wide);
          }
        }
      }
    };
    level(fist, direction, bothHands ? 2 : 1); // and then the end of a chop, arms and weapon in one line
    const from = bothHands
        ? transform(chest, JOINTS.upperarm_r).add(transform(chest, JOINTS.upperarm_l)).multiplyScalar(0.5)
        : transform(chest, JOINTS.upperarm_r),
      mid = fist.clone().addScaledVector(direction, bothHands ? -span / 2 : 0),
      swapAxes = vector => [vector.x, vector.z, vector.y],
      chop =
        (pose.low ?? 1) && drawn < 30
          ? lineUpWeapon(
              swapAxes(from),
              HANDLING_RULES.level.arms * (UPPER_ARM + FOREARM) + 6,
              swapAxes(mid),
              swapAxes(direction),
              swapAxes(edge),
              105 / MODEL_SCALE,
            )
          : null;
    if (chop) {
      const [fistShift, pointsTo] = chop;
      direction.set(pointsTo[0], pointsTo[2], pointsTo[1]);
      edge.copy(flatTo(edge, direction));
      fist
        .copy(mid)
        .add(new Vector3(fistShift[0], fistShift[2], fistShift[1]))
        .addScaledVector(direction, bothHands ? span / 2 : 0);
    }
    if (pose.ld) level(held, toModel(pose.ld).normalize(), 1);
    if (bothHands)
      for (let i = 0; i < 8; i++) {
        let moved = false;
        for (const [side, sign] of [
          ['r', -1],
          ['l', 1],
        ]) {
          const { shoulder, wrist } = seat(side, sign),
            pull = sub(shoulder, wrist),
            distance = pull.length();
          if (distance > most) {
            fist.addScaledVector(pull, (distance - most) / distance);
            moved = true;
          }
        }
        if (!moved) break;
      }
  }
  // No hand, forearm or weapon goes through the own body. A throw, a grab and a critical strike too.
  {
    const neck = transform(chest, JOINTS.neck_01),
      body = {
        trunk: [transform(bones.pelvis, JOINTS.pelvis).toArray(), neck.toArray()],
        ball: transform(bones.head, HEAD_CENTRE).toArray(),
        thick: PLAYER_BODY_SIZE.trunk,
        round: PLAYER_BODY_SIZE.head,
      },
      front = turnRaw(chest, FORWARD).toArray(),
      long = (drawn < 30 ? 95 : 150) / MODEL_SCALE,
      weaponLine = (point, direction) => [
        point
          .clone()
          .addScaledVector(direction, -18 / MODEL_SCALE)
          .toArray(),
        point.clone().addScaledVector(direction, long).toArray(),
      ];
    const limb = (side, sign, fistPoint) => shift => {
        const was = fistPoint.clone();
        fistPoint.add(new Vector3(...shift));
        const { shoulder, wrist } = seat(side, sign),
          joints = bendLimb(shoulder, wrist, UPPER_ARM, FOREARM, elbowOf(chest, sign, sub(wrist, shoulder).normalize()));
        fistPoint.copy(was);
        return [joints[0].toArray(), joints[1].toArray()];
      },
      bothHands = leftHolds > 0.5 && !pose.ld;
    if (!pose.bare) {
      const shift = keepHandsOffBody(
        [fist.toArray(), ...(bothHands ? [fist.clone().addScaledVector(direction, -span).toArray()] : [])],
        [weaponLine(fist, direction)],
        body,
        front,
        [limb('r', -1, fist), ...(bothHands ? [limb('l', 1, fist)] : [])],
      );
      if (shift) fist.add(new Vector3(...shift));
      if (pose.ld) {
        const leftDirection = toModel(pose.ld).normalize(),
          shift = keepHandsOffBody([held.toArray()], [weaponLine(held, leftDirection)], body, front, [limb('l', 1, held)]);
        if (shift) held.add(new Vector3(...shift));
      }
    }
  }
  // The rule for the neck in handling.js, which the big enemies go by too. A hand that has to be led round takes its whole weapon along,
  // and the other hand with it. A hand that holds nothing may go where it likes: to a flask, or to its own chin in a fist fight.
  if (led > 0) {
    const neck = transform(chest, JOINTS.neck_01).toArray(),
      right = seat('r', -1),
      rightWrist = right.wrist,
      left = seat('l', 1),
      shift = new Vector3(),
      roomFor = (wrist, holds) => reachWhileLettingGo(wrist.toArray(), neck, UPPER_ARM + FOREARM, holds),
      rightRoom = roomFor(rightWrist, 1),
      leftRoom = roomFor(left.wrist, pose.ld ? 1 : Math.max(0, leftHolds * 2 - 1));
    const pushOut = (wrist, room) => {
      const shifted = wrist.clone().add(shift).toArray(),
        moved = awayFromNeck(shifted, neck, room);
      if (moved !== shifted) shift.add(new Vector3(...moved).sub(new Vector3(...shifted)));
      return moved !== shifted;
    };
    for (let i = 0; i < 12; i++) {
      const pushed = !pose.ld && pushOut(left.wrist, leftRoom);
      if (!pushOut(rightWrist, rightRoom) && !pushed) break;
    }
    if (shift.lengthSq() > 0) {
      fist.addScaledVector(shift, led);
      ledKnuckles = { r: right.knuckles, l: !pose.ld && leftHolds >= 0.5 ? left.knuckles : null };
    }
    if (pose.ld) {
      shift.set(0, 0, 0);
      if (pushOut(left.wrist, leftRoom)) held.addScaledVector(shift, led);
    }
  }
  const lies = {};
  for (const [side, sign] of [
    ['l', 1],
    ['r', -1],
  ]) {
    const named = part => part + '_' + side,
      free = side === 'l' && leftHolds < 0.5 && !pose.ld,
      alongHand = dirTo(JOINTS[named('hand')], JOINTS[named('end')]),
      { bone, shoulder, handle, wrist, ...hand } = seat(side, sign);
    let { knuckles, handDirection } = hand;
    bones[named('clavicle')] = bone;
    const [elbow, wristPoint] = bendLimb(
      shoulder,
      wrist,
      UPPER_ARM,
      FOREARM,
      elbowOf(chest, sign, sub(wrist, shoulder).normalize()),
      limitReach(UPPER_ARM + FOREARM, Infinity),
    );
    bones[named('upperarm')] = rigid(
      turnBetween(alongHand, FORWARD, sub(elbow, shoulder), add(turnRaw(chest, FORWARD), new Vector3(0, 0, 0.6))),
      JOINTS[named('upperarm')],
      shoulder,
    );
    bones[named('lowerarm')] = rigid(
      turnBetween(alongHand, FORWARD, sub(wristPoint, elbow), add(handle, new Vector3(0, 0, 0.01))),
      JOINTS[named('lowerarm')],
      elbow,
    );
    if (free) {
      knuckles = sub(wristPoint, elbow).normalize();
      handDirection = flatTo(handDirection, knuckles);
    }
    bones[named('hand')] = rigid(
      turnBetween(FORWARD, alongHand, free ? handDirection : handle, knuckles),
      JOINTS[named('hand')],
      wristPoint,
    );
    if (side === 'r' || pose.ld)
      lies[side] = basis(side === 'r' ? edge : flatTo(toModel(pose.le), handle), handle).setPosition(
        wristPoint.clone().addScaledVector(knuckles, 8),
      ); // the weapon lies in the fist, and its edge points where it is drawn, however the fist is turned on the handle
    const foot = pose[side === 'l' ? 'fl' : 'fr'],
      footHeight = foot[1] * CM,
      anklePoint = pointAt(-foot[0] * CM, foot[2] * CM, 11 + footHeight),
      footTurn = turnX(footHeight * 2.2 * (1 - lying) - 69 * lying);
    const hip = transform(bones.pelvis, JOINTS[named('thigh')]),
      thighLength = JOINTS[named('calf')].distanceTo(JOINTS[named('thigh')]),
      shinLength = JOINTS[named('foot')].distanceTo(JOINTS[named('calf')]),
      toe = turnRaw(footTurn, FORWARD);
    const [knee, ankle] = bendLimb(hip, anklePoint, thighLength, shinLength, add(toe, new Vector3(sign * 0.15, 0, 0)));
    bones[named('thigh')] = rigid(
      turnBetween(sub(JOINTS[named('calf')], JOINTS[named('thigh')]), FORWARD, sub(knee, hip), toe),
      JOINTS[named('thigh')],
      hip,
    );
    bones[named('calf')] = rigid(
      turnBetween(sub(JOINTS[named('foot')], JOINTS[named('calf')]), FORWARD, sub(ankle, knee), toe),
      JOINTS[named('calf')],
      knee,
    );
    bones[named('foot')] = bones[named('ball')] = rigid(footTurn, JOINTS[named('foot')], ankle);
  }
  bones.weapon_r = bones.hand_r;
  bones.w = lies.r;
  if (pose.ld) bones.w2 = lies.l;
  // Dash, roll and jump: carry the finished body along, turned and tumbled as a whole. A deep bend in those is a tuck.
  if (pose.go) {
    const pivot = toModel(TUMBLE_PIVOT),
      turn = turnZ(-pose.turn),
      whole = turn.clone().multiply(turnX(pose.flip)),
      target = transform(turn, add(pivot, new Vector3(0, 0, pose.rise * CM))).add(toModel(pose.go));
    whole.setPosition(target.sub(transform(whole, pivot)));
    for (const matrix of new Set(Object.values(bones))) if (matrix !== bones.root) matrix.premultiply(whole);
  }
  for (const matrix of new Set(Object.values(bones))) {
    const elements = matrix.elements;
    elements[12] *= MODEL_SCALE;
    elements[13] *= MODEL_SCALE;
    elements[14] *= MODEL_SCALE;
  } // positions in real centimetres
  return bones;
}

function turnRaw(matrix, vector) {
  const elements = matrix.elements;
  return new Vector3(
    elements[0] * vector.x + elements[4] * vector.y + elements[8] * vector.z,
    elements[1] * vector.x + elements[5] * vector.y + elements[9] * vector.z,
    elements[2] * vector.x + elements[6] * vector.y + elements[10] * vector.z,
  );
}

// Where the victory finger sits, in the resting model's space (real centimetres).
export const VICTORY_FINGER = (() => {
  const wrist = JOINTS.hand_l,
    direction = dirTo(JOINTS.hand_l, JOINTS.end_l),
    place = wrist
      .clone()
      .addScaledVector(direction, 8 + 4 + (3 + 9 / MODEL_SCALE) / 2)
      .addScaledVector(FORWARD, 4);
  return {
    m: basis(direction, FORWARD).setPosition(place.multiplyScalar(MODEL_SCALE)),
    size: [(3 + 9 / MODEL_SCALE) * MODEL_SCALE, 4.3 * MODEL_SCALE, 4.3 * MODEL_SCALE],
  };
})();
// Between two poses, share from 0 to 1.
export const mixPoses = (from, to, share) => {
  const mixed = {};
  for (const part in to) {
    const start = part in from ? from[part] : part === 'hy' ? 0 : to[part];
    mixed[part] = Array.isArray(to[part])
      ? to[part].map((value, i) => start[i] + (value - start[i]) * share)
      : start + (to[part] - start) * share;
  }
  if ('led' in from || 'led' in to) mixed.led = ruleShareBetween(from, to, share);
  if ('low' in from || 'low' in to) mixed.low = (from.low ?? 1) + ((to.low ?? 1) - (from.low ?? 1)) * share;
  return mixed;
};
