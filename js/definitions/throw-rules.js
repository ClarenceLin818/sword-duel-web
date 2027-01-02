// How a thrown weapon flies, sticks and is picked up again, and what a punch does in the meantime. Numbers and rules only: the clips of
// throwing are in moves.js. Seconds, metres and degrees.
import { forEachWeapon } from './weapons.js';

export const PUNCH_NUMBERS = { damage: 3, posture: 4 };

export const THROW_NUMBERS = {
  held: 0.15, // block must have been held this long before the attack press
  quiet: 0.6, // and no hit blocked or parried for this long; otherwise the press is the normal first attack
  // Where the flight begins, above the floor and in front of the thrower: the hand lets go at the top of its swing, see LETGO in moves.js.
  height: 1.6,
  ahead: 0.6,
  join: 0.15, // seconds in which the weapon comes from the hand onto that line
  // Holding the attack button keeps the weapon drawn back from at seconds on the clip: full after full seconds, let go by itself after
  // most. Fully drawn it leaves speed faster and flies range further (shares of the weapon's own).
  draw: { at: 0.45, full: 0.8, most: 3, speed: 0.35, range: 0.5 },
  // A hit on the head does head times the damage; the head begins headFrom up a body, and a throw that isn't aimed higher goes for the
  // chest, this far up.
  head: 1.5,
  headFrom: 0.7,
  chest: 0.56,
  back: 5, // seconds on the floor after which the weapon is back in its owner's hand
  size: 0.2, // radius of the flying weapon for the hit test
  pick: 1.2, // the owner picks it up from this far away
  inside: 1, // it always comes to rest at least this far inside the edge a fighter can reach
  pull: 20, // how fast a weapon thrown upwards comes down once it is past its range, m/s2
  // How far a miss slides on: not at all, it sticks where it comes down. After a hit, block or parry it takes fall seconds to reach the
  // floor.
  skid: 0,
  fall: 0.4,
  // How it sticks in the floor: tilt, how steeply it points down; deep, how far its tip is in; in, seconds from touching the floor until it
  // stands; and how it trembles then, in radians.
  stick: { tilt: { sword: 62, axe: 50, spear: 52 }, deep: 0.14, in: 0.1, shakes: 0.11 },
  rest: { hit: -0.9, block: -1.1, parry: 2.5, lie: 0.06 }, // where it lies then, beyond the defender as seen from the thrower
  ...forEachWeapon(weapon => weapon.throw), // how each weapon flies
};

// How a weapon flies when it was drawn back. power: how far, 0 to 1.
const thrownWith = (weapon, power = 0) => {
  const flying = THROW_NUMBERS[weapon],
    { draw } = THROW_NUMBERS,
    further = 1 + draw.range * power;
  if (!(power > 0)) return flying;
  return {
    ...flying,
    speed: flying.speed * (1 + draw.speed * power),
    fast: flying.fast * further,
    range: flying.range * further,
  };
};
const brakeOf = flying => (flying.speed ** 2 - flying.slow ** 2) / (2 * (flying.range - flying.fast));

// How long the flight takes to cover some metres, counted from the release, and the whole flight without them.
export const flightTime = (weapon, metres, power = 0) => {
  const flying = thrownWith(weapon, power),
    { speed, fast } = flying,
    distance = Math.min(metres ?? flying.range, flying.range),
    brake = brakeOf(flying);
  if (distance <= fast) return Math.max(0, distance) / speed;
  return fast / speed + (speed - Math.sqrt(Math.max(0, speed ** 2 - 2 * brake * (distance - fast)))) / brake;
};

// Where the thrown weapon is, some seconds after release: distance along the floor, height, turns, tilt and speed. lift: how far up it
// was aimed, in radians. y: the height without the floor in its way, for ground that is lower than where it was thrown; up and done are
// for level ground. It goes straight where it was aimed and sinks more and more: thrown level it reaches the floor at range. Thrown
// upwards it is still in the air then, goes on at its last speed and comes down with THROW_NUMBERS.pull.
export const flight = (weapon, seconds, lift = 0, power = 0) => {
  const flying = thrownWith(weapon, power),
    whole = flightTime(weapon, undefined, power),
    time = Math.max(0, seconds),
    on = Math.min(time, whole),
    over = time - on,
    drop = THROW_NUMBERS.height - 0.06,
    brake = brakeOf(flying),
    late = Math.max(0, on - flying.fast / flying.speed),
    far = flying.speed * on - (brake * late * late) / 2 + flying.slow * over,
    speed = flying.speed - brake * late,
    sunk = drop * (on / whole) ** 2 + ((2 * drop) / whole) * over + (THROW_NUMBERS.pull * over * over) / 2,
    sinking = (2 * drop * on) / (whole * whole) + THROW_NUMBERS.pull * over,
    up = THROW_NUMBERS.height + far * Math.sin(lift) - sunk;
  return {
    along: THROW_NUMBERS.ahead + far * Math.cos(lift),
    up: Math.max(0.06, up),
    y: up,
    turn: (flying.spin / flying.speed) * 360 * far,
    fall: (Math.atan2(sinking - speed * Math.sin(lift), speed * Math.cos(lift)) * 180) / Math.PI,
    speed,
    done: up <= 0.06 + 1e-9,
  };
};
