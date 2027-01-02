// Aiming a throw with the free camera, asked for by Clarence: the weapon goes to whatever is under the reticle, near or far.
// Three questions, answered from the rules' own numbers and without ever changing the fight: what is under the reticle (under), which way
// and how far up to throw so that the flight passes through it (solve), and where a throw really ends (lands).
// The buttons carry the answer to the rules, see LIFT_RANGE in sim.js. The dotted line and its ring are drawn from lands, so they show the
// flight
// itself and not the wish.
import {
  WEAPON_STATS,
  THROW_RULES,
  LIFT_RANGE,
  STEP_SECONDS,
  TICK_SECONDS,
  FIGHT_RULES,
  DIVE_RULES,
  diveTipDistance,
  heightOf,
} from './sim.js';
import { curveAt } from '../definitions/moves.js';
import { flight, flightTime } from '../definitions/throw-rules.js';

// far, step: how far the line through the reticle is followed, and how finely, in metres. near: nothing is aimed at from closer than this.
// sky: with nothing under the reticle the throw crosses it at this share of its range. arc: a throw never goes more than this much steeper
// than straight at the place, in radians: a high lob would leave the reticle. over: whoever is aimed at is hit at least this far above
// their feet
export const AIM_RULES = { far: 40, step: 0.25, near: 0.65, over: 0.1, sky: 0.7, arc: 0.35 };
const {
    ahead,
    height: from,
    rest: { lie },
  } = THROW_RULES,
  clamp = (x, least, most) => Math.max(least, Math.min(most, x));

// How far the thrower still steps forward before the weapon leaves the hand.
export const throwStepLeft = fighter =>
  Math.max(0, curveAt(WEAPON_STATS[fighter.weapon].M.throw.root, THROW_RULES.release - STEP_SECONDS) - fighter.rootMoved);
const foes = (sim, me) =>
  sim.quarry(me).map(index => {
    const target = sim.state.fighters[index],
      fighter = sim.state.fighters[me];
    return { who: index, x: target.x, z: target.z, feet: sim.liesAt(fighter, target.x, target.z) + heightOf(target), ...sim.bulk(index) };
  });

// Fallen friends whom a thrown weapon brings back, in a Run: low and wide, and only for a throw. See bonks in level-rules.js.
const lying = (sim, me) =>
  (sim.downed?.(me) || []).map(index => {
    const target = sim.state.fighters[index];
    return { who: index, x: target.x, z: target.z, feet: sim.liesAt(sim.state.fighters[me], target.x, target.z), ...sim.lies };
  });

// What the line through the middle of the screen meets first, not counting what is nearer to the camera than the thrower. eye: [x, y, z,
// which way, how far up] of the camera. on: 'ground', 'body' (who: whose), 'edge' (where a weapon can't go on) or 'air'. reach: from how
// many metres on nobody asks for an edge.
export function findAimPoint(
  sim,
  me,
  eye,
  thrown,
  reach = THROW_RULES[sim.state.fighters[me].weapon].range * (1 + THROW_RULES.draw.range * sim.state.fighters[me].drawPower),
) {
  const fighter = sim.state.fighters[me],
    [x0, y0, z0, yaw, tip] = eye,
    flat = Math.cos(tip),
    dx = Math.sin(yaw) * flat,
    dy = Math.sin(tip),
    dz = Math.cos(yaw) * flat,
    at = along => ({ x: x0 + dx * along, y: y0 + dy * along, z: z0 + dz * along });
  const start = flat > 1e-3 ? Math.max(0, ((fighter.x - x0) * Math.sin(yaw) + (fighter.z - z0) * Math.cos(yaw)) / flat) : 0;
  let best = { t: AIM_RULES.far, on: 'air' };
  // Somebody: the place on the line that is closest to the middle of them, because that is how high the weapon will be when it reaches
  // them.
  for (const target of thrown ? [...foes(sim, me), ...lying(sim, me)] : foes(sim, me)) {
    const toX = target.x - x0,
      toZ = target.z - z0,
      along = (toX * dx + toZ * dz) / (flat * flat || 1),
      side = Math.abs(toX * Math.cos(yaw) - toZ * Math.sin(yaw));
    if (flat < 1e-3 || along <= start || side > target.wide) continue;
    const deep = Math.sqrt(target.wide * target.wide - side * side) / flat,
      y = along => y0 + dy * along; // the line is over their place from along-deep to along+deep
    if (
      Math.max(y(along - deep), y(along + deep)) < target.feet ||
      Math.min(y(along - deep), y(along + deep)) > target.feet + target.tall ||
      along - deep >= best.t
    )
      continue;
    best = {
      t: along - deep,
      on: 'body',
      who: target.who,
      p: { ...at(along), y: clamp(y(along), target.feet + AIM_RULES.over, target.feet + target.tall - 0.02) },
    };
  }
  let inside = false;
  // beside the thrower the line may still be outside the edge, and only comes in further on. Where the weapon can't get to anyway nobody
  // asks for the edge: that is slow in a level. A jump goes over the steep side of a ledge to the ground below it, a thrown weapon doesn't
  const meets = along => {
    const place = at(along);
    if (place.y <= sim.liesAt(fighter, place.x, place.z)) return 'ground';
    if (along > start + reach + 2) return '';
    const free =
      sim.airy(fighter, place.x, place.z) ||
      (!thrown &&
        [0.4, 0.8, 1.2, 1.6, 2].some(further => {
          const x = place.x + Math.sin(yaw) * further,
            z = place.z + Math.cos(yaw) * further;
          return (
            sim.airy(fighter, x, z) &&
            sim.liesAt(fighter, x, z) < sim.liesAt(fighter, place.x, place.z) &&
            place.y > sim.liesAt(fighter, x, z)
          );
        }));
    inside ||= free;
    return free || !inside ? '' : 'edge';
  };
  const first = meets(start); // it may begin in the ground, right beside the thrower
  for (let near = start, far = start, on; near < best.t; near = far) {
    far = Math.min(best.t, near + AIM_RULES.step);
    on = (near === start && first) || meets(far);
    if (!on) continue;
    if (near > start || !first)
      while (far - near > 0.02) {
        const middle = (near + far) / 2,
          met = meets(middle);
        if (met) {
          far = middle;
          on = met;
        } else near = middle;
      }
    else far = near;
    const place = at(far),
      y = sim.liesAt(fighter, place.x, place.z);
    if (on === 'ground' && y - place.y > 0.5 && far > start) on = 'edge'; // the side of something steep
    return { ...place, y: on === 'ground' ? y : place.y, on };
  }
  if (best.p) return { ...best.p, on: 'body', who: best.who };
  // Nothing there: the sky. The weapon crosses the middle of the screen well within its range, and goes on from there.
  return { ...at(start + AIM_RULES.sky * reach), on: 'air' };
}

// How high the weapon is, over the ground where it was thrown, once it is this many metres away.
const high = (weapon, metres, lift, power) => {
  const far = (metres - ahead) / Math.cos(lift),
    stretch = 1 + THROW_RULES.draw.range * power,
    numbers = THROW_RULES[weapon],
    more = far - numbers.range * stretch;
  return flight(weapon, flightTime(weapon, far, power) + Math.max(0, more) / numbers.slow, lift, power).y;
};

// The flattest throw that is as high as up after so many metres, or null if there is none.
const through = (weapon, metres, up, power) => {
  const top = Math.min(LIFT_RANGE.most, Math.atan2(up - from, metres - ahead) + AIM_RULES.arc);
  let lower = -LIFT_RANGE.least,
    upper = lower;
  if (high(weapon, metres, lower, power) >= up) return lower;
  do {
    lower = upper;
    upper = Math.min(top, lower + 0.05);
    if (high(weapon, metres, upper, power) >= up) {
      while (upper - lower > 1e-4) {
        const middle = (lower + upper) / 2;
        if (high(weapon, metres, middle, power) >= up) upper = middle;
        else lower = middle;
      }
      return upper;
    }
  } while (upper < top);
  return null;
};

// How far up to throw so that the weapon passes a place metres away and up metres above the thrower's ground. reaches: whether it gets
// there. If not, it is the throw that gets furthest towards it.
export function liftToReach(weapon, metres, up, power = 0) {
  const lift = through(weapon, Math.max(ahead + 0.05, metres), up, power);
  if (lift !== null) return { lift, reaches: true };
  let near = ahead + 0.05,
    far = metres,
    best = through(weapon, near, up, power);
  if (best === null)
    return { lift: clamp(Math.atan2(up - from, Math.max(0.1, metres - ahead)), -LIFT_RANGE.least, LIFT_RANGE.most), reaches: false };
  while (far - near > 0.02) {
    const middle = (near + far) / 2,
      tried = through(weapon, middle, up, power);
    if (tried === null) far = middle;
    else {
      near = middle;
      best = tried;
    }
  }
  return { lift: best, reaches: false };
}

// The whole of it: the direction and the lift to send for this camera.
export function aimThrow(sim, me, eye) {
  const fighter = sim.state.fighters[me],
    to = findAimPoint(sim, me, eye, true),
    x = to.x - fighter.x,
    z = to.z - fighter.z,
    far = Math.hypot(x, z),
    yaw = far > 0.05 ? Math.atan2(x, z) : eye[3],
    up = to.y - sim.liesAt(fighter, fighter.x, fighter.z) + (to.on === 'ground' ? lie : 0);
  return {
    yaw,
    ...liftToReach(fighter.weapon, Math.max(AIM_RULES.near, far - throwStepLeft(fighter)), up, fighter.drawPower),
    ...(to.on === 'air' && { reaches: true }),
    to,
  };
}

// Where a throw that leaves now, with this lift, ends: the same questions as fly and meets in sim.js. along: metres from where it leaves,
// at x0, z0, over ground as high as y0.
export function landingPlace(sim, me, lift) {
  const fighter = sim.state.fighters[me],
    sin = Math.sin(fighter.facing),
    cos = Math.cos(fighter.facing),
    go = throwStepLeft(fighter),
    x0 = fighter.x + sin * go,
    z0 = fighter.z + cos * go,
    y0 = sim.liesAt(fighter, x0, z0),
    all = [...foes(sim, me), ...lying(sim, me)];
  let was = null;
  const out = (on, place) => ({ ...place, on, x0, y0, z0 });
  for (let time = 0; time <= 8; time += 2 * STEP_SECONDS) {
    const flown = flight(fighter.weapon, time, lift, fighter.drawPower),
      place = { along: flown.along, x: x0 + sin * flown.along, z: z0 + cos * flown.along, y: y0 + flown.y },
      floor = sim.liesAt(fighter, place.x, place.z),
      over = place.y - floor - lie;
    if (
      all.some(
        target =>
          Math.hypot(target.x - place.x, target.z - place.z) <= THROW_RULES.size + target.wide &&
          place.y - THROW_RULES.size <= target.feet + target.tall,
      )
    )
      return out('body', place);
    if (over <= 0) {
      const share = was && was.over > 0 ? was.over / (was.over - over) : 1,
        start = was || place,
        between = axis => start[axis] + (place[axis] - start[axis]) * share,
        x = between('x'),
        z = between('z');
      return out('ground', { along: between('along'), x, z, y: sim.liesAt(fighter, x, z) });
    }
    if (!sim.airy(fighter, place.x, place.z)) {
      let near = was || place,
        beyond = place;
      const halfway = () => Object.fromEntries(['along', 'x', 'y', 'z'].map(axis => [axis, (near[axis] + beyond[axis]) / 2]));
      for (let round = 0; round < 5; round++) {
        const middle = halfway();
        if (sim.airy(fighter, middle.x, middle.z)) near = middle;
        else beyond = middle;
      }
      return out('edge', near);
    }
    was = { ...place, over };
  }
  return out('air', was);
}

const stout = target => Math.max(0, target.wide - FIGHT_RULES.radius); // how much further out than a fighter's somebody's body starts
// Where a jump attack has to go for this camera: the direction from the fighter and how many metres the dive has to carry them, so that the
// weapon comes down on the place under the reticle. later: how many ticks from now the buttons count, online.
// Whoever is aimed at is struck where they stand. Close to the reticle is enough, as for every attack, but only for somebody who is about
// as far away as the place: the reticle on the ground in front of an enemy means the ground.
export function aimLeap(sim, me, eye, later = 0) {
  const fighter = sim.state.fighters[me],
    startX = fighter.x + fighter.velocityX * later * TICK_SECONDS,
    startZ = fighter.z + fighter.velocityZ * later * TICK_SECONDS,
    tip = diveTipDistance(fighter),
    all = foes(sim, me),
    to = findAimPoint(sim, me, eye, false, DIVE_RULES.far[1] + 3),
    sin = Math.sin(eye[3]),
    cos = Math.cos(eye[3]);
  let x = to.x - startX,
    z = to.z - startZ,
    wide = 0,
    on = all.find(target => target.who === to.who);
  if (to.on === 'air') {
    const side = (eye[0] - startX) * cos - (eye[2] - startZ) * sin,
      far = DIVE_RULES.far[1] + tip;
    x = sin * far + cos * side;
    z = cos * far - sin * side;
  } // nothing there: as far as it goes, on the line through the reticle
  else if (!on) {
    const far = Math.hypot(x, z) || 1e-6,
      near = target => {
        const toX = target.x - startX,
          toZ = target.z - startZ,
          distance = Math.hypot(toX, toZ),
          front = (toX * x + toZ * z) / far,
          beside = Math.abs(toX * z - toZ * x) / far,
          more = stout(target);
        return front > 0 &&
          Math.abs(distance - more - far) <= 1 &&
          (front >= distance * Math.cos(FIGHT_RULES.aimArc) || beside <= FIGHT_RULES.aimLine + more)
          ? distance
          : Infinity;
      };
    on = all.filter(target => near(target) < Infinity).sort((first, second) => near(first) - near(second))[0];
  }
  if (on) {
    x = on.x - startX;
    z = on.z - startZ;
    wide = stout(on);
  }
  const distance = Math.hypot(x, z);
  return { yaw: distance > 0.05 ? Math.atan2(x, z) : eye[3], far: Math.max(0, distance - tip - wide), tip, to };
}
