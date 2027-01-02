// How a weapon may be held, for everybody: players, small enemies (solvePose in pose.js) and big ones (arm, heaved, shafted and hilted in
// large-body.js). One record, so that a rule about hands is written once and reaches the whole game.
// Asked for by Clarence, 31 Dec 2026 (steps 2c-2 and 2c-3 of the plan for weapon handling). The rules are switched on one after the other,
// each after Clarence has seen its clips; with `on:false` a rule changes nothing.
// No rule ever changes when a weapon hits. Where it travels, and on how long an arm, they may change, in the blow too (Clarence, 2 Jan
// 2027: "Yes, lower the blows too"); only the rule for the neck rests while a blow lands (ruleShareAt below).
// Lengths are shares of somebody's own arm, from the shoulder to the fist, so that they fit a Peasant and a Shogun alike. How the hands go
// in a player's swings, how far apart they are and how a weapon is held at rest is in its class (weapon-classes.js).
export const HANDLING_RULES = {
  // no hand on a weapon comes nearer to the base of the neck than this; from soft further out it is already led round, so that it never
  // jumps
  neck: { on: true, near: 0.4, soft: 0.12 },
  arm: { on: true, most: 0.97 }, // no arm is straighter than this
  // a weapon that lies level is swung in front of the waist or the middle of the body, not of the neck: see lowerWeapon. In shares of the
  // way
  // from the hip joints to the base of the neck. arms: and on arms as straight as this while it strikes
  level: { on: true, by: 0.5, from: -0.45, blow: -0.9, to: 0.8, flat: [0.4, 0.8], arms: 0.93 },
  // at the end of a chop the weapon is no further round than the arms: both make one straight line, see lineUpWeapon
  line: { on: true, past: 25, down: [0.05, 0.4] },
  body: { on: true, soft: 0.15 }, // no hand and no weapon goes through the own trunk or head, see keepHandsOffBody
  hand: { on: true },
}; // the fist is straight in line with its forearm, see rollWrist

const lengthOf = vector => Math.hypot(...vector);
// How far from the base of the neck a fist has to stay that is drawn at point, in the measure of `long`, his arm. 0 while the rule is off.
// It grows gently out of the distance that is drawn, and depends on the pose alone: so the same pose always gives the same hands, online
// too, and no fist jumps.
export function roomAtNeck(point, neck, long, rule = HANDLING_RULES.neck) {
  if (!rule.on) return 0;
  const distance = lengthOf(point.map((x, i) => x - neck[i])),
    nearest = rule.near * long,
    softEnd = nearest + rule.soft * long;
  return distance >= softEnd ? softEnd : nearest + (softEnd - nearest) * (distance / softEnd) ** (softEnd / (softEnd - nearest));
}

// The same for a hand that holds on only partly, on from 0 to 1, while it lets go or takes hold again: a hand that holds nothing may go
// where it likes, to a flask or to its own chin, and must not drag the weapon about.
export function reachWhileLettingGo(point, neck, long, on) {
  const far = roomAtNeck(point, neck, long),
    distance = lengthOf(point.map((x, i) => x - neck[i]));
  return far > distance ? distance + (far - distance) * on : far * on;
}

// A fist led out of the neck's zone, straight away from the neck, until it is so far from it. Gives back the point itself if it is far
// enough away.
export function awayFromNeck(point, neck, far) {
  const offset = point.map((x, i) => x - neck[i]),
    distance = lengthOf(offset);
  if (distance >= far) return point;
  const direction = distance > 1e-6 ? offset.map(x => x / distance) : [0, 0, 1];
  return neck.map((x, i) => x + direction[i] * far);
}

// Both for one fist on its own. led: how much of the rule counts now, see ruleShareAt.
export function clearOfNeck(point, neck, long, led = 1, rule = HANDLING_RULES.neck) {
  if (!rule.on || led <= 0) return point;
  const target = awayFromNeck(point, neck, roomAtNeck(point, neck, long, rule));
  return target === point ? point : point.map((x, i) => x + (target[i] - x) * led);
}

// How much the rules count at a time of a clip: 1, and 0 while a blow lands, for the rule for the neck; the rule for level blows counts the
// other way round, most while it lands. From EASE seconds before a blow the weapon glides back to where it is drawn, and as long after it
// away again. Every pose out of a clip carries it as `led`; one without it goes by the rules in full. A blow is hit to end, one of hits, or
// the moment a weapon is let go of; after a critical strike the weapon stays in the body until free.
const EASE = 0.14;
export function ruleShareAt(clip, time) {
  let share = 1;
  const countBlow = (from, to) => {
    const progress = Math.max(0, from - time, time - to) / EASE;
    if (progress < 1) share = Math.min(share, progress * progress * (3 - 2 * progress));
  };
  if (clip.hits) for (const hit of clip.hits) countBlow(hit.at, hit.end ?? hit.at);
  else if (clip.hit != null) countBlow(clip.hit, Math.max(clip.end ?? 0, clip.free ?? 0, clip.hit));
  if (clip.release != null) countBlow(clip.release, clip.release);
  return share;
}

// Whether the rule for level blows counts in a clip, 1 or 0: not for a throw, a spell or a critical strike, which go to a place of their
// own.
export const levelRuleCounts = clip =>
  clip.release != null || clip.critical || clip.jump || (clip.hits?.length && clip.hits.every(hit => hit.by === 'none')) ? 0 : 1;
// Whether his right hand only holds its sword still while the left one strikes, for whoever has one in each.
export const rightHandRests = clip => !!clip.hits?.length && clip.hits.every(hit => hit.by === 'l');
// Between two poses.
export const ruleShareBetween = (from, to, share) => {
  const fromLed = from.led ?? 1;
  return fromLed + ((to.led ?? 1) - fromLed) * share;
};

// How far an arm of this length may reach. far: where it ends without the rule.
export const limitReach = (long, far, rule = HANDLING_RULES.arm) => (rule.on ? Math.min(far, long * rule.most) : far);
// How far down the hands go with a weapon that lies level (Clarence, 1 Jan 2027: swings at "waist level" or "mid torso", "not neck
// height"). under: how far the middle between the hands is under the base of the neck, long: from the hip joints to there, up: how much the
// weapon points up or down, -1 to 1. high: how far they are over the floor, for whoever lies or kneels there.
// At the height of the neck it is most; low hands stay where they are, and so do hands over the head, where a weapon is drawn back. Higher
// hands always stay higher, so nothing jumps or turns back. Counts in the blow too.
export const smoothStep = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
// blow: 1 while it strikes, 0 long before and after: in the blow itself hands beside the face come down too, outside it they may be up
// there to draw back.
// how level a weapon lies, 0 to 1
export const levelness = (up, rule = HANDLING_RULES.level) =>
  rule.on ? 1 - smoothStep((Math.abs(up) - rule.flat[0]) / (rule.flat[1] - rule.flat[0])) : 0;
export function lowerWeapon(under, long, up, blow, high, rule = HANDLING_RULES.level) {
  if (!rule.on) return 0;
  const relativeHeight = under / long;
  return (
    smoothStep((high / long - 0.3) / 0.9) *
    rule.by *
    long *
    (relativeHeight < 0
      ? smoothStep(1 - relativeHeight / (rule.from + (rule.blow - rule.from) * blow))
      : 1 - smoothStep(relativeHeight / rule.to)) *
    levelness(up, rule)
  );
}

// How far a fist is turned on a handle, in radians, so that its back is in line with the forearm instead of bent back at the wrist.
// alongEdge, acrossEdge: how much the arm goes the way the edge points, and square to it. An arm that goes along the handle says nothing
// about it, and one that
// goes the other way than the edge can't be followed all the way round.
export function rollWrist(alongEdge, acrossEdge, rule = HANDLING_RULES.hand) {
  if (!rule.on) return 0;
  const angle = Math.atan2(acrossEdge, alongEdge),
    size = Math.hypot(alongEdge, acrossEdge);
  return angle * smoothStep(size / 0.35) * (1 - smoothStep((Math.abs(angle) - 2.4) / 0.7));
}

// Where an elbow points, for everybody: down, a little back and outwards, seen from the chest as [outwards, up, ahead], for an arm in a
// direction of the same kind. It is carried along from the arm held out to the front, so that it never snaps round.
const dotProduct = (first, second) => first[0] * second[0] + first[1] * second[1] + first[2] * second[2],
  carryAlong = (pole, from, to) => {
    const factor = dotProduct(pole, to) / Math.max(0.02, 1 + dotProduct(from, to));
    return pole.map((x, i) => x - (from[i] + to[i]) * factor);
  };
// It is carried along from an arm held out low in front and to the side. So the one direction in which it can't be told is the opposite
// one, behind the head on the other side, where no hand ever goes; straight back, where a spear is drawn, it stays calm.
const FRONT = [0, -0.2873, 0.9578],
  SIDE = (vector => vector.map(x => x / Math.hypot(...vector)))([0.6, -0.5, 0.62]),
  DOWN = carryAlong([0.53, -0.81, -0.243], FRONT, SIDE);
export const hangingEdge = direction => carryAlong(DOWN, SIDE, direction);
// The end of a chop (Clarence, 2 Jan 2027: "the weapon should be an extension of the characters hand", "the arms and club follow the same
// straight line instead of the club pointing further down than the forearm"). A wrist can hold a weapon back behind the arm, but hardly tip
// it on past the arm.
// So where a chop is drawn with the weapon pointing further down than the arms, the arms come down to it: long arms and the weapon in one
// line, with its head as high over the floor as it was drawn. All points are [sideways, up, ahead].
// origin: where the arms begin, between the shoulders, or the one shoulder for a weapon in one hand. arm: how long they are there. fist:
// the
// middle between the fists, direction, edge: where the weapon points and its edge, tip: how far its head is from there.
// Gives back [how far the fists move, where the weapon points], or null where there is nothing to do. It depends on the pose alone, and
// grows gently from nothing with how far the weapon is past the arms.
export function lineUpWeapon(origin, arm, fist, direction, edge, tip, rule = HANDLING_RULES.line) {
  if (!rule.on) return null;
  const toFist = fist.map((value, i) => value - origin[i]),
    distance = lengthOf(toFist) || 1,
    past = (Math.atan2(-dotProduct(toFist, edge) / distance, dotProduct(toFist, direction) / distance) * 180) / Math.PI,
    share =
      smoothStep(past / rule.past) *
      (1 - smoothStep((past - 110) / 50)) *
      smoothStep((-direction[1] - rule.down[0]) / (rule.down[1] - rule.down[0])) *
      smoothStep((-edge[1] - 0.2) / 0.4);
  if (share <= 0) return null;
  const horizontal = Math.hypot(direction[0], direction[2]);
  if (horizontal < 0.15) return null;
  const head = fist[1] + direction[1] * tip,
    sin = Math.max(-0.2, Math.min(0.95, (origin[1] - head) / (arm + tip))),
    cos = Math.sqrt(1 - sin * sin),
    line = [(direction[0] / horizontal) * cos, -sin, (direction[2] / horizontal) * cos];
  const newDirection = direction.map((value, i) => value + (line[i] - value) * share),
    size = lengthOf(newDirection);
  return [fist.map((value, i) => (origin[i] + line[i] * arm - value) * share), newDirection.map(value => value / size)];
}

// ---------- the own body ----------
// What no hand and no weapon goes through: a trunk from the hips to the neck, `thick` round its middle, and a head, a ball. Sizes of the
// players' model, in the centimetres of pose.js.
export const PLAYER_BODY_SIZE = { trunk: 13, head: 17 };
// The same for somebody big, out of his sizes and his skeleton (js/definitions/large-body.js).
export const bodySizeOf = (sizes, skeleton) => {
  const width = sizes.shoulder[0],
    headRadius = width * 0.62;
  return {
    trunk: [skeleton.pelvis.at, skeleton.head.at],
    ball: skeleton.head.at.map((value, i) => value + skeleton.head.y[i] * headRadius * 1.05),
    thick: width * 0.62,
    round: headRadius,
  };
};

// How far somebody has to hold his weapon further away, so that neither his fists nor the weapon go through his own body (Clarence, 2 Jan
// 2027: "the spear/hands clip through the model", for "all weapons, attacks and characters"). fists: the hands on it, lines: the weapon
// from end to end, as [from, to], limbs: forearms, as functions of how far all is moved. body: as above. front: which way his chest points,
// for something that lies right through his middle.
// The whole weapon moves with its hands, by as much as the deepest of them needs, always the nearest way out; from a little outside it is
// already led round, so that nothing jumps. It gives back null where there is nothing to do.
export function keepHandsOffBody(fists, lines, body, front, limbs = [], rule = HANDLING_RULES.body) {
  if (!rule.on) return null;
  const shift = [0, 0, 0],
    moved = point => point.map((x, i) => x + shift[i]),
    sub = (to, from) => to.map((x, i) => x - from[i]),
    [trunkStart, trunkEnd] = body.trunk,
    axis = sub(trunkEnd, trunkStart),
    axisSquared = dotProduct(axis, axis),
    clamp = x => Math.max(0, Math.min(1, x));
  const pushOut = (offset, far) => {
    const distance = lengthOf(offset),
      edge = far * (1 + rule.soft);
    if (distance >= edge) return 0;
    const need = distance < far * (1 - rule.soft) ? far - distance : (edge - distance) ** 2 / (4 * rule.soft * far),
      direction = offset.map((x, i) => x + front[i] * far * 1),
      size = lengthOf(direction) || 1;
    for (let i = 0; i < 3; i++) shift[i] += (direction[i] / size) * need;
    return need;
  };
  // Between the nearest points of a line and the trunk, and a line and the head.
  const toTrunk = (start, end) => {
    const line = sub(end, start),
      between = sub(start, trunkStart),
      lineSquared = dotProduct(line, line) || 1e-9,
      lineOnAxis = dotProduct(line, axis),
      lineOnBetween = dotProduct(line, between),
      axisOnBetween = dotProduct(axis, between),
      determinant = lineSquared * axisSquared - lineOnAxis * lineOnAxis;
    let onLine = determinant > 1e-9 ? clamp((lineOnAxis * axisOnBetween - axisSquared * lineOnBetween) / determinant) : 0.5,
      onAxis = clamp((lineOnAxis * onLine + axisOnBetween) / axisSquared);
    onLine = clamp((lineOnAxis * onAxis - lineOnBetween) / lineSquared);
    return sub(
      start.map((x, i) => x + line[i] * onLine),
      trunkStart.map((x, i) => x + axis[i] * onAxis),
    );
  };
  const toHead = (start, end) => {
    const line = sub(end, start),
      onLine = clamp(dotProduct(sub(body.ball, start), line) / (dotProduct(line, line) || 1e-9));
    return sub(
      start.map((x, i) => x + line[i] * onLine),
      body.ball,
    );
  };
  for (let i = 0; i < 10; i++) {
    let went = 0;
    for (const fist of fists) {
      const movedFist = moved(fist);
      went += pushOut(toTrunk(movedFist, movedFist), body.thick) + pushOut(sub(movedFist, body.ball), body.round);
    }
    for (const [start, end] of lines) {
      went += pushOut(toTrunk(moved(start), moved(end)), body.thick * 0.9) + pushOut(toHead(moved(start), moved(end)), body.round);
    }
    for (const limb of limbs) {
      const [start, end] = limb(shift);
      went += pushOut(toTrunk(start, end), body.thick * 0.8);
    }
    if (went < body.thick * 0.01) break;
  }
  return lengthOf(shift) > 0 ? shift : null;
}
