// A round tower with rooms above each other: a flight of stairs along the wall from each storey to the next, and a roof with a low wall
// that one can jump off. The shape only: how high its floors are, where one can stand on each and what stops somebody. No drawing here.
// Storeys: 0 is the ground floor, LAST the roof. An angle in here is in degrees from the door, seen from above; it grows the way the stairs
// climb. For the wizards' tower of Kingsbell Road, and for any map that has one (area.js).
const DEGREE = Math.PI / 180;
export const TOWER_SIZES = {
  r: 14,
  wall: 1.5,
  storey: 5.5,
  high: 5.05,
  door: { half: 9.5, high: 4.4 },
  stairs: { arc: 85, r: [9.95, 12.5] },
  roof: 12.9,
  least: 2,
  most: 5,
}; // in metres and degrees. r: to its outer side. roof: how far from the middle one can walk up there without climbing on to the wall

// the wall round the roof: low enough to jump on to, and wide enough to stand on
export const ROOF_WALL = { in: 12.9, out: 14.4, high: 0.7 };
// The blocks on that wall: [degrees from the door], how wide each is in degrees, from where to the wall's outer side, and how high. One can
// jump on to them too, and there is room to walk between them. Four turrets stand on it as well.
export const TURRET_ANGLES = [40, 130, 220, 310],
  MERLON = {
    at: Array.from({ length: 36 }, (_, i) => i * 10).filter(angle => !TURRET_ANGLES.some(turret => Math.abs(turret - angle) < 9)),
    wide: 4.2,
    in: 13.8,
    high: 0.5,
  };
// Where each flight begins. A flight ends far from where the next one begins, so one has to cross the room. The last one always comes out
// opposite the chest; a tower with fewer floors leaves out the first ones, and the first never begins at the door.
const FLIGHTS = [60, 230, 150, 345, 180];
export const flightsOf = floors => FLIGHTS.slice(-floors);
// How far round from the start of flight `from` an angle is, from 0 to 360.
export const angleFrom = (angle, from) => (((angle - from) % 360) + 360) % 360;
// Is this place along the wall of this storey free of stairs, for something so many degrees wide to each side? For what stands or hangs
// there.
export const isWallFree = (floors, storey, angle, wide = 0) => {
  const flights = flightsOf(floors);
  return [storey, storey - 1].every(
    flight => flight < 0 || flight >= floors || angleFrom(angle, flights[flight] - wide) > TOWER_SIZES.stairs.arc + 2 * wide,
  );
};

// A place in a tower that stands at 0, 0 with its door towards `door` degrees.
export const placeInTower = (door, deg, radius) => [Math.cos((door + deg) * DEGREE) * radius, Math.sin((door + deg) * DEGREE) * radius];

// mid: [x, z], floor: the height of the ground floor, door: which way it looks, in degrees, floors: how many rooms are above each other.
export function buildTowerLand({ mid, floor, door, floors }) {
  const SIZE = TOWER_SIZES,
    STOREY = SIZE.storey,
    LAST = floors,
    top = floor + LAST * STOREY,
    doorAngle = door * DEGREE,
    turn = (one, other) => Math.atan2(Math.sin(one - other), Math.cos(one - other)),
    away = (x, z) => Math.hypot(x - mid[0], z - mid[1]),
    angle = (x, z) => (Math.atan2(z - mid[1], x - mid[0]) - doorAngle) / DEGREE;
  const CAVE = {
      mid,
      floor,
      wall: SIZE.wall,
      high: SIZE.high,
      storey: STOREY,
      top,
      r: SIZE.r,
      door: { a: doorAngle, half: SIZE.door.half * DEGREE, high: SIZE.door.high },
    },
    STAIRS = { from: flightsOf(floors), ...SIZE.stairs },
    round = (deg, radius) => {
      const [x, z] = placeInTower(door, deg, radius);
      return [mid[0] + x, mid[1] + z];
    };
  const ROOF = {
    floor: top,
    r: SIZE.roof,
    home: round(85, 5.5),
    chest: round(85, 11),
    spots: [85, 130, 175, 220, 265, 310, 355, 40].map(angle => round(angle, 7.5)),
  };
  // How far up this flight one is at x, z, from 0 to 1, if one is on it at all. Otherwise -1.
  const flightAt = (flight, x, z) => {
    const distance = away(x, z);
    if (distance < STAIRS.r[0] || distance > STAIRS.r[1]) return -1;
    const share = angleFrom(angle(x, z), STAIRS.from[flight]) / STAIRS.arc;
    return share <= 1 ? share : -1;
  };
  // The storey somebody is on who was on storeyBefore and now stands at x, z: halfway up a flight it changes. For every place outside the
  // tower
  // it is 0.
  function storey(x, z, storeyBefore = 0) {
    if (away(x, z) > (storeyBefore === LAST ? ROOF_WALL.out : SIZE.r)) return 0;
    for (const flight of [storeyBefore, storeyBefore - 1])
      if (flight >= 0 && flight < LAST) {
        const share = flightAt(flight, x, z);
        if (share >= 0) return share > 0.5 ? flight + 1 : flight;
      }
    return storeyBefore;
  }
  function merlon(x, z) {
    const distance = away(x, z);
    if (distance < MERLON.in || distance > ROOF_WALL.out) return false;
    const bearing = angle(x, z);
    return MERLON.at.some(middle => Math.abs(((((bearing - middle) % 360) + 540) % 360) - 180) < MERLON.wide / 2);
  }
  // The floor of this level: a flight that goes up from it, and the one that comes up to it, are both part of it.
  function deck(x, z, level) {
    if (level === LAST && away(x, z) > ROOF_WALL.in) return top + ROOF_WALL.high + (merlon(x, z) ? MERLON.high : 0);
    for (const flight of [level, level - 1])
      if (flight >= 0 && flight < LAST) {
        const share = flightAt(flight, x, z);
        if (share >= 0) return floor + (flight + share) * STOREY;
      }
    return floor + level * STOREY;
  }
  // Can one be there on this level? The balustrades beside the flights, the wall under the upper end of one and the rail over the lower end
  // of one stop everybody.
  function within(x, z, level) {
    const distance = away(x, z),
      bearing = angle(x, z);
    if (level === LAST && distance > ROOF_WALL.in + 0.05 && distance < ROOF_WALL.out - 0.35) return true;
    if (distance > (level === LAST ? ROOF.r : STAIRS.r[1]) - 0.4) return false;
    for (const flight of [level, level - 1])
      if (flight >= 0 && flight < LAST) {
        const turned = angleFrom(bearing, STAIRS.from[flight]),
          on = turned <= STAIRS.arc,
          gap = 0.42 / Math.max(1, distance) / DEGREE;
        if (on && Math.abs(distance - STAIRS.r[0]) < 0.42) return false;
        if (on && distance > STAIRS.r[1] - 0.35) return false;
        if (distance > STAIRS.r[0] - 0.4 && (flight === level ? turned > STAIRS.arc && turned < STAIRS.arc + gap : turned > 360 - gap))
          return false;
      }
    return true;
  }
  const lintel = bearing => {
    const aside = turn(bearing, doorAngle) / CAVE.door.half;
    return Math.abs(aside) < 1 ? CAVE.door.high * Math.sqrt(1 - aside ** 4 * 0.55) : 0;
  };
  // Is this place inside its walls, floors or stairs, for sight and the camera?
  function rock(x, y, z) {
    const distance = away(x, z),
      height = y - floor,
      bearing = Math.atan2(z - mid[1], x - mid[0]);
    if (distance > SIZE.r + 0.5 || height < 0 || y > top + (distance > ROOF_WALL.in ? ROOF_WALL.high : 0)) return false;
    if (distance > SIZE.r - SIZE.wall - 0.15) {
      if (height > LAST * STOREY) return distance > ROOF_WALL.in;
      const margin = 0.45 / distance;
      return height >= Math.min(lintel(bearing - margin), lintel(bearing + margin)) - 0.3;
    }
    for (let flight = 0; flight < LAST; flight++) {
      const lean = distance > STAIRS.r[0] - 0.5 && distance < STAIRS.r[0] ? STAIRS.r[0] / distance + 0.001 : 1,
        share = flightAt(flight, mid[0] + (x - mid[0]) * lean, mid[1] + (z - mid[1]) * lean);
      if (lean > 1 && share >= 0 && height >= flight * STOREY && height < (flight + share) * STOREY + 1.1) return true;
      if (share >= 0 && height >= flight * STOREY && height < (flight + share) * STOREY) return true;
      const ceiling = (flight + 1) * STOREY;
      if (share < 0 && height > ceiling - 0.5 && height < ceiling) return true;
    }
    return false;
  }
  return { CAVE, STAIRS, LAST, ROOF, RIM: ROOF_WALL, MERLON, floors, door, round, away, angle, storey, deck, within, merlon, lintel, rock };
}
