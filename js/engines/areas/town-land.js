// The land of a map in a kingdom: a hill with paved ways, walls along their edges, houses, a brook and a tower with floors above each
// other. It takes the same list as area-land.js and gives back the same names, so a map of areas (area.js) can be built on either; a look
// says which (LOOK.land). It is the way Kingsbell Road's ground was worked out, but for any list. No drawing here.
// Nobody is ever stopped by something that can't be seen: the edge of where one can walk is a line in the land itself (see cleave), and
// along that line stands a bank, a wall or a parapet (see edges).
// What it takes besides what area-land.js does:
// ways: with cut a way ends square, not round, so that it doesn't reach on to a stair that begins there.
// tower: { mid, floor, door, floors }, see area-tower.js; one at most. houses: [the middle of the front x, z, which way it looks, how wide
// and deep, how high the door is (null: as high as the hill there), how high the eaves are over that, how high the roof, whether its gable
// looks ahead, how far the roof reaches over the side walls].
// brooks: { back: from the world to the brook's own metres, where it runs along z, water: how high it is }. grounds: { is, holds(x, z, q)
// }: what the floor is made of there: meadow, cobble, sand, dirt or slab; the first that holds counts, otherwise what groundAt(x, z) says.
// styles: the same for what stands along the edge: field, cobble, parapet, town, yard, castle; otherwise what edgeAt(x, z) says.
// tracks: [from, to] as [x, z, 0]: where the trodden road goes on through a meadow that is no way, but a place.
// lows: lines [[x, z], ...] along which the walls and the ground beside them stay low, for the view. isle.town(x, z): how far from the
// middle of the hill that the boss's ground lies on, 50 at its foot. end: what opens once the boss is beaten, see kingdom-endzone.js: {
// from: past this x, floor(x, z): { d, h }, open(x, z, after, land), mouth(x, z), rock(x, y, z), names: what else the land has of it }.
import { heightAfterJump } from '../../rules/sim.js';
import { noise } from './area-land.js';
import { buildTowerLand, TOWER_SIZES, ROOF_WALL } from './area-tower.js';
// As distanceToSegment in area-land.js: how far x, z is from the line from start to end, and how high it is there.
const seg = (x, z, start, end) => {
  const alongX = end[0] - start[0],
    alongZ = end[1] - start[1],
    lengthSquared = alongX * alongX + alongZ * alongZ,
    past = lengthSquared ? ((x - start[0]) * alongX + (z - start[1]) * alongZ) / lengthSquared : 0,
    share = past < 0 ? 0 : past > 1 ? 1 : past,
    offX = x - start[0] - alongX * share,
    offZ = z - start[1] - alongZ * share;
  return [Math.sqrt(offX * offX + offZ * offZ), start[2] + (end[2] - start[2]) * share];
};

// How far x, z is past the end, for somebody who came from the start.
const ahead = (x, z, start, end) => {
  const alongX = end[0] - start[0],
    alongZ = end[1] - start[1];
  return ((x - end[0]) * alongX + (z - end[1]) * alongZ) / (Math.sqrt(alongX * alongX + alongZ * alongZ) || 1);
};

const DEGREE = Math.PI / 180,
  clamp = (x, low, high) => Math.min(high, Math.max(low, x)),
  lerp = (from, to, share) => from + (to - from) * share,
  step = (from, to, x) => {
    x = clamp((x - from) / (to - from), 0, 1);
    return x * x * (3 - 2 * x);
  },
  hash = (x, y) => {
    const wave = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return wave - Math.floor(wave);
  };
// The edge of where one can walk runs along the sides of triangles, and so do the foot and the top of the bank, EDGE_WIDTH and CANAL_EDGE
// metres further
// out. The wall that stands on the edge covers the ground up to EDGE_WIDTH, which stays as flat as the floor, so that the bank rises behind
// the
// wall and never through it.
export const EDGE_WIDTH = 0.6,
  CANAL_EDGE = 1.25;
const WALLS = {
  field: [0.55, 1.42],
  cobble: [0.8, 2.2],
  parapet: [0.55, 1.06],
  town: [0.65, 2.98],
  yard: [0.65, 2.75],
  castle: [1.05, 3.9],
}; // how wide the walls at the edge are, and how high

const BODY = 0.35;

export function townLandFrom({
  pads,
  ways = [],
  decks = [],
  gates = [],
  tower,
  houses = [],
  brooks = [],
  grounds = [],
  styles = [],
  lows = [],
  tracks = [],
  groundAt = () => '',
  edgeAt = () => '',
  wall = () => 2.5,
  views = [],
  cap,
  coast,
  low = -14,
  isle,
  far = Infinity,
  end,
  box: [minX, minZ, maxX, maxZ],
  solid = [],
}) {
  const PADS = pads,
    WAYS = [...ways],
    towerShape = tower && buildTowerLand(tower),
    CAVE = towerShape?.CAVE,
    LAST = towerShape?.LAST ?? 0,
    SOLID = solid,
    WILD = [],
    LOW = low,
    corners = [],
    TRI = [],
    triangleOwners = [],
    CELL = [],
    cellSize = 1.15,
    columns = Math.ceil((maxX - minX) / cellSize),
    rows = Math.ceil((maxZ - minZ) / cellSize),
    cornerAt = (i, row) => row * (columns + 1) + i;
  const away = (x, z) => (towerShape ? towerShape.away(x, z) : 1e9),
    atPit = (x, z) => (isle ? Math.hypot(x - isle.at[0], z - isle.at[1]) : 1e9);

  // ---------- where one can walk ----------
  // d: metres to the edge of where one can walk, less than 0 inside. h: how high the floor is there. kind: whose floor it is.
  function floorAt(x, z) {
    let nearest = 1e9,
      heightSum = 0,
      weightSum = 0,
      kind = '';
    const take = (distance, y, whose) => {
      if (distance < nearest) {
        nearest = distance;
        kind = whose;
      }
      let weight = distance > 0 ? distance + 0.12 : 0.12;
      weight *= weight;
      weight = 1 / (weight * weight);
      heightSum += y * weight;
      weightSum += weight;
    };
    for (const [padX, padZ, radius, y] of PADS) take(Math.sqrt((x - padX) * (x - padX) + (z - padZ) * (z - padZ)) - radius, y, 'pad');
    for (const way of WAYS) {
      let closest = 1e9,
        y = 0;
      for (let i = 1; i < way.p.length; i++) {
        const stretch = seg(x, z, way.p[i - 1], way.p[i]);
        if (stretch[0] < closest) [closest, y] = stretch;
      }
      take(
        way.cut ? Math.max(closest - way.w, ahead(x, z, way.p[1], way.p[0]), ahead(x, z, way.p.at(-2), way.p.at(-1))) : closest - way.w,
        y,
        way.kind,
      );
    }
    const fromTower = away(x, z);
    if (fromTower < 19) take(fromTower - TOWER_SIZES.r + TOWER_SIZES.wall, CAVE.floor, 'hall');
    return { d: nearest, h: heightSum / weightSum, kind };
  }

  // ---------- heights ----------
  const shore = coast || ((x, z) => 9 - floorAt(x, z).d),
    rough = (x, z) => shore(x, z) + (noise(x / 5, z / 5 + 9) - 0.5) * 3; // rough: the same, but not as smooth
  const seen = (x, z) => {
    let openness = 1;
    for (const [viewX, viewZ, radius] of views) openness = Math.min(openness, step(radius * 0.7, radius, Math.hypot(x - viewX, z - viewZ)));
    return openness;
  };
  const onPath = (x, z) => {
    let closest = 1e9;
    for (const line of lows)
      for (let i = 1; i < line.length; i++) closest = Math.min(closest, seg(x, z, [...line[i - 1], 0], [...line[i], 0])[0]);
    return closest;
  }; // metres from the middle of a way with low walls
  const ravine = (x, z) => {
      let closest = 99;
      for (const brook of brooks) {
        const [across, alongBrook] = brook.back(x, z);
        if (Math.abs(alongBrook) < 60) closest = Math.min(closest, Math.abs(across - 1.5 * Math.sin(alongBrook / 8)));
      }
      return closest;
    },
    water = brooks[0]?.water ?? low; // how far from the middle of the ravine that a bridge crosses
  const cliff = (level, distance) => {
    const tread = 2.4,
      drop = clamp((4.2 - distance) / 5.4, 0, 1) * (level - LOW),
      i = Math.floor(drop / tread),
      part = drop / tread - i;
    return Math.max(LOW, level - lerp(drop, (i + step(0.5, 1, part)) * tread, 0.8));
  };
  // The ground under a house and round it is level, so that it never runs through a wall or a roof. u: metres behind its front, v: to the
  // side of the middle.
  const HOUSES = houses.map(house => [...house]),
    within = ([frontX, frontZ, yaw], x, z) => {
      const cos = Math.cos(yaw * DEGREE),
        sin = Math.sin(yaw * DEGREE),
        offX = x - frontX,
        offZ = z - frontZ;
      return [-(offX * cos + offZ * sin), offZ * cos - offX * sin];
    },
    nigh = (house, x, z) => Math.abs(x - house[0]) < 14 && Math.abs(z - house[1]) < 14;
  // DOORWAYS: a paved path from the nearest way to every door, [from, to] as [x, z, height]. They are ways like the others.
  const DOORWAYS = HOUSES.map(house => {
    const [frontX, frontZ, yaw] = house,
      cos = Math.cos(yaw * DEGREE),
      sin = Math.sin(yaw * DEGREE),
      at = distance => [frontX + cos * distance, frontZ + sin * distance],
      main = distance => {
        const floor = floorAt(...at(distance));
        return floor.kind === 'main' && floor.d < -0.8;
      };
    let reach = 0;
    while (reach < 14 && floorAt(...at(reach)).d > -1.2) reach += 0.1;
    let to = reach;
    while (to < reach + 8 && !main(to)) to += 0.2;
    if (to >= reach + 8) to = reach + 2.5;
    const y = floorAt(...at(reach)).h;
    house[5] ??= Math.min(hill(frontX, frontZ), y + 0.18 * reach);
    return [
      [...at(to), floorAt(...at(to)).h],
      [...at(reach), y],
      [...at(-0.4), house[5]],
    ];
  });
  for (const path of DOORWAYS) WAYS.push({ kind: 'door', w: 1.25, p: path.slice(1) });
  const doorway = (x, z) => {
    let closest = 9;
    for (const path of DOORWAYS)
      if (Math.abs(x - path[1][0]) < 12 && Math.abs(z - path[1][1]) < 12)
        for (let i = 1; i < path.length; i++) closest = Math.min(closest, seg(x, z, path[i - 1], path[i])[0]);
    return closest;
  }; // metres from the middle of the nearest such path
  const housed = (x, z, margin = 0) =>
    HOUSES.some(house => {
      if (!nigh(house, x, z)) return false;
      const [behind, aside] = within(house, x, z);
      return Math.abs(aside) < house[3] / 2 + margin && behind > -margin && behind < house[4] + margin;
    });
  const plot = (x, z, level, past) => {
    if (past > EDGE_WIDTH)
      for (const house of HOUSES) {
        if (!nigh(house, x, z)) continue;
        const [behind, aside] = within(house, x, z),
          fromWalls = Math.max(Math.abs(aside) - house[3] / 2, -behind, behind - house[4]) - 0.7;
        if (fromWalls < 1.8)
          level = lerp(level, Math.min(level, house[5] - 0.05), (1 - step(0, 1.8, fromWalls)) * step(EDGE_WIDTH, EDGE_WIDTH + 0.35, past));
      }
    return level;
  };
  const height = (x, z, floor = floorAt(x, z)) => plot(x, z, hill(x, z, floor), floor.d);
  function hill(x, z, floor = floorAt(x, z)) {
    if (x > far) {
      const fromTown = isle.town(x, z),
        y = isle.up - 0.12;
      return atPit(x, z) < 40 && fromTown < 49 ? y : cliff(y, 53 - fromTown + (noise(x / 4, z / 4) - 0.5) * 2);
    }
    const { d: distance, h: floorHeight } = floor;
    if (distance <= 0) return floorHeight;
    const bank = wall(x, z),
      top = cap ? cap(x, z) : 1e9;
    const bumps = noise(x / 9 + 4, z / 9),
      openness = seen(x, z) * step(5, 12, onPath(x, z)),
      out = Math.max(0, distance - CANAL_EDGE);
    let level =
      floorHeight +
      openness * (bank * step(EDGE_WIDTH, CANAL_EDGE, distance) + step(0, 6, out) * (bumps - 0.25) * 2.4 + Math.min(out, 12) * 0.06);
    if (distance > CANAL_EDGE) level = Math.min(level, Math.max(floorHeight + openness * bank * 0.8, top));
    const fromRavine = ravine(x, z);
    if (fromRavine < 5) level = Math.min(level, lerp(water - 0.9 + noise(x, z) * 0.4, level, step(2.6, 4.4, fromRavine)));
    const toShore = rough(x, z);
    return toShore > 4.2 ? level : toShore < -2 ? LOW : cliff(level, toShore);
  }

  // What the floor of the ways is made of. Every area has one ground throughout, whatever ways and places meet in it.
  const ROADS = ways
    .filter(way => way.kind === 'main')
    .flatMap(way => way.p.slice(1).map((end, i) => [way.p[i], end, Math.min(way.w, 3.2)]))
    .concat(tracks.map(([start, end]) => [start, end, 3.2]));
  let FIRES = []; // set by area.js: the grass is gone round them
  function paving(x, z, floor = floorAt(x, z), bumps = noise(x / 3.3, z / 3.3)) {
    const is = grounds.find(patch => patch.holds(x, z, floor))?.is || groundAt(x, z) || 'cobble';
    if (is !== 'meadow') return is;
    if (floor.kind === 'door' || doorway(x, z) < 1.15) return 'cobble';
    const fire = Math.min(...FIRES.map(place => Math.hypot(x - place.at[0], z - place.at[1]))) < 3.6;
    if (!fire && ROADS.some(([start, end, width]) => seg(x, z, start, end)[0] < width - 0.7 + (bumps - 0.5) * 0.9)) return 'road';
    return fire ? 'dirt' : 'meadow';
  }

  // ---------- the land as triangles ----------
  const forget = () => {
    for (const list of [corners, TRI, CELL, triangleOwners]) list.length = 0;
  }; // the triangles are worked out again when somebody needs them
  function survey() {
    if (corners.length) return;
    const far = (x, z) => (x > far ? 9 : floorAt(x, z).d),
      points = [];
    for (let row = 0; row <= rows; row++)
      for (let i = 0; i <= columns; i++) {
        const x = minX + i * cellSize,
          z = minZ + row * cellSize,
          distance = far(x, z);
        let spot = [x + (hash(i, row * 1.7) - 0.5) * 0.55 * cellSize, z + (hash(i * 2.3, row) - 0.5) * 0.55 * cellSize];
        if (distance > -cellSize * 1.5 && distance < CANAL_EDGE + cellSize) spot = [x, z];
        for (const to of [0, EDGE_WIDTH, CANAL_EDGE])
          if (Math.abs(distance - to) < 0.17) {
            const gap = 0.02,
              slopeX = (far(x + gap, z) - far(x - gap, z)) / (2 * gap),
              slopeZ = (far(x, z + gap) - far(x, z - gap)) / (2 * gap),
              lengthSquared = slopeX * slopeX + slopeZ * slopeZ || 1;
            spot = [x - (slopeX * (distance - to)) / lengthSquared, z - (slopeZ * (distance - to)) / lengthSquared];
            break;
          }
        points.push(spot);
      }
    const distances = points.map(([x, z]) => {
        const distance = far(x, z);
        return [0, EDGE_WIDTH, CANAL_EDGE].find(to => Math.abs(distance - to) < 0.012) ?? distance;
      }),
      cuts = new Map();
    // Where the line at the distance `to` crosses the side between two corners.
    const cut = (one, other, to) => {
      if (one > other) [one, other] = [other, one];
      const key = one + '_' + other;
      if (cuts.has(key)) return cuts.get(key);
      let lowShare = 0,
        highShare = 1;
      const up = distances[other] > distances[one];
      for (let round = 0; round < 14; round++) {
        const middle = (lowShare + highShare) / 2,
          distance = far(lerp(points[one][0], points[other][0], middle), lerp(points[one][1], points[other][1], middle));
        if (distance > to === up) highShare = middle;
        else lowShare = middle;
      }
      const middle = (lowShare + highShare) / 2;
      points.push([lerp(points[one][0], points[other][0], middle), lerp(points[one][1], points[other][1], middle)]);
      distances.push(to);
      cuts.set(key, points.length - 1);
      return points.length - 1;
    };
    const cleave = (list, to) =>
      list.flatMap(triangle => {
        const sides = triangle.map(i => Math.sign(distances[i] - to));
        if (!sides.includes(1) || !sides.includes(-1)) return [triangle];
        if (sides.includes(0)) {
          const corner = sides.indexOf(0),
            first = triangle[corner],
            second = triangle[(corner + 1) % 3],
            third = triangle[(corner + 2) % 3],
            crossing = cut(second, third, to);
          return [
            [first, second, crossing],
            [first, crossing, third],
          ];
        }
        const corner = sides.findIndex((side, i) => sides[(i + 1) % 3] !== side && sides[(i + 2) % 3] !== side),
          first = triangle[corner],
          second = triangle[(corner + 1) % 3],
          third = triangle[(corner + 2) % 3],
          crossing = cut(first, second, to),
          otherCrossing = cut(first, third, to);
        return [
          [first, crossing, otherCrossing],
          [crossing, second, third],
          [crossing, third, otherCrossing],
        ];
      });
    for (let row = 0; row < rows; row++)
      for (let i = 0; i < columns; i++) {
        const nearLeft = cornerAt(i, row),
          nearRight = cornerAt(i + 1, row),
          farRight = cornerAt(i + 1, row + 1),
          farLeft = cornerAt(i, row + 1),
          from = TRI.length;
        for (const triangle of [0, EDGE_WIDTH, CANAL_EDGE].reduce(
          cleave,
          hash(i + 0.5, row + 0.5) < 0.5
            ? [
                [nearLeft, farRight, nearRight],
                [nearLeft, farLeft, farRight],
              ]
            : [
                [nearLeft, farLeft, nearRight],
                [nearRight, farLeft, farRight],
              ],
        ))
          TRI.push(triangle);
        CELL.push([from, TRI.length]);
      }
    points.forEach(([x, z], i) => {
      const floor = x > far ? { d: 9, h: 0 } : floorAt(x, z);
      corners.push([x, height(x, z, { ...floor, d: distances[i] }), z]);
    });
    // The grass beside the ways is smoothed, so that the hill rolls softly and has no sharp peaks. The cliffs, the ravine and everything up
    // to the back of the walls stay as they are, and right behind a wall the ground may only sink.
    const near = corners.map(() => new Set());
    for (const [first, second, third] of TRI) {
      near[first].add(second).add(third);
      near[second].add(first).add(third);
      near[third].add(first).add(second);
    }
    const soft = corners.map(
        ([x, , z], i) =>
          x < far - 8 && distances[i] > EDGE_WIDTH + 0.01 && shore(x, z) + (noise(x / 5, z / 5 + 9) - 0.5) * 3 > 4.4 && ravine(x, z) > 5.2,
      ),
      first = corners.map(corner => corner[1]);
    for (let round = 0; round < 14; round++) {
      const y = corners.map(corner => corner[1]);
      corners.forEach((corner, i) => {
        if (!soft[i]) return;
        let sum = 0;
        for (const neighbour of near[i]) sum += y[neighbour];
        let level = lerp(y[i], sum / near[i].size, 0.6);
        if (distances[i] <= CANAL_EDGE + 0.01) level = Math.max(first[i] - 1, Math.min(level, first[i]));
        corner[1] = Math.min(level, plot(corner[0], corner[2], level, distances[i]));
      });
    }
  }
  function land(x, z) {
    survey();
    const nearColumn = Math.floor((x - minX) / cellSize),
      nearRow = Math.floor((z - minZ) / cellSize);
    let last = null;
    for (const rowOff of [0, -1, 1])
      for (const columnOff of [0, -1, 1]) {
        const i = nearColumn + columnOff,
          row = nearRow + rowOff;
        if (i < 0 || row < 0 || i >= columns || row >= rows) continue;
        const [from, to] = CELL[row * columns + i];
        for (let index = from; index < to; index++) {
          const triangle = TRI[index],
            first = corners[triangle[0]],
            second = corners[triangle[1]],
            third = corners[triangle[2]],
            det = (second[2] - third[2]) * (first[0] - third[0]) + (third[0] - second[0]) * (first[2] - third[2]);
          if (Math.abs(det) < 1e-7) continue;
          const weightFirst = ((second[2] - third[2]) * (x - third[0]) + (third[0] - second[0]) * (z - third[2])) / det,
            weightSecond = ((third[2] - first[2]) * (x - third[0]) + (first[0] - third[0]) * (z - third[2])) / det;
          if (weightFirst >= -1e-6 && weightSecond >= -1e-6 && weightFirst + weightSecond <= 1 + 1e-6)
            return weightFirst * first[1] + weightSecond * second[1] + (1 - weightFirst - weightSecond) * third[1];
          if (!last && weightFirst >= -0.02 && weightSecond >= -0.02 && weightFirst + weightSecond <= 1.02)
            last = weightFirst * first[1] + weightSecond * second[1] + (1 - weightFirst - weightSecond) * third[1];
        }
      }
    return last ?? LOW;
  }
  // The land as it is drawn, with the platforms on it. up: the storey, for somebody in the tower.
  const planks = decks.map(deck => ({ ...deck, c: Math.cos(deck.turn * DEGREE), s: Math.sin(deck.turn * DEGREE), side: deck.side ?? 0.6 }));
  function ground(x, z, up = 0) {
    if (away(x, z) < (up === LAST ? ROOF_WALL.out : TOWER_SIZES.r - (up ? 0 : TOWER_SIZES.wall - 0.02))) return towerShape.deck(x, z, up);
    if (atPit(x, z) < isle?.r) return isle.up;
    if (end && x > end.from) {
      const floor = end.floor(x, z);
      if (floor.d <= 0.4) return floor.h;
    }
    for (const deck of planks) {
      const offX = x - deck.at[0],
        offZ = z - deck.at[1],
        forward = offX * deck.c + offZ * deck.s,
        across = Math.abs(offZ * deck.c - offX * deck.s);
      if (Math.abs(forward) < deck.long / 2 && across < deck.wide / 2) return deck.base + deck.up;
      if (forward <= -deck.long / 2 && forward > -deck.long / 2 - deck.ramp && across < deck.wide / 2 - deck.side)
        return deck.base + (deck.up * (forward + deck.long / 2 + deck.ramp)) / deck.ramp;
    }
    return land(x, z);
  }

  // ---------- what stops somebody ----------
  // SOLID holds round things as [x, z, radius] and square ones as [x, z, half along, half across, yaw], with the storey at the end. Is x,
  // z, for a body this wide, inside one of them?
  const inside = (x, z, margin, up) =>
    SOLID.some(([thingX, thingZ, radius, halfAcross, yaw, storey]) => {
      if ((storey || 0) !== up) return false;
      if (halfAcross == null) return Math.hypot(x - thingX, z - thingZ) < radius + margin;
      const cos = Math.cos(yaw * DEGREE),
        sin = Math.sin(yaw * DEGREE),
        offX = x - thingX,
        offZ = z - thingZ,
        pastAlong = Math.max(0, Math.abs(offX * cos + offZ * sin) - radius),
        pastAcross = Math.max(0, Math.abs(offZ * cos - offX * sin) - halfAcross);
      return Math.hypot(pastAlong, pastAcross) < margin;
    });
  const gated = (x, z) =>
    gates.some(
      ({ at: [gateX, gateZ], dir: [dirX, dirZ] }) =>
        Math.abs((x - gateX) * dirX + (z - gateZ) * dirZ) < 0.65 && Math.abs((x - gateX) * dirZ - (z - gateZ) * dirX) < 4.5,
    );
  // through: the gates are open. bare: as if no carts, stalls and the like stood there. after: how far what lies behind the boss is open,
  // as end.open wants it. up: the storey.
  function open(x, z, through, bare, after, up = 0) {
    if (up || away(x, z) < TOWER_SIZES.stairs.r[1] - 0.4) return towerShape.within(x, z, up) && (!!bare || !inside(x, z, BODY, up));
    if (end && after && x > end.from && end.open(x, z, after, floorAt)) return !!bare || !inside(x, z, BODY, 0);
    if (x > far) return atPit(x, z) < 12;
    if (floorAt(x, z).d > -0.4 && !end?.mouth(x, z)) return false;
    if (!through && gated(x, z)) return false;
    return !!bare || !inside(x, z, BODY, 0);
  }
  // For somebody in the air, with their feet this high, as in area-land.js. DEEP: below this height somebody is lost.
  const DEEP = Math.max(low, -3),
    TALL = 4;
  function bars(x, z, y, through, up = 0) {
    if (towerShape) {
      const fromTower = away(x, z);
      if (up === LAST) return inside(x, z, BODY, up);
      if (up) return !towerShape.within(x, z, up) || inside(x, z, BODY, up);
      if (fromTower < TOWER_SIZES.r + 0.35 && y < CAVE.top) {
        const lintel = towerShape.lintel(Math.atan2(z - CAVE.mid[1], x - CAVE.mid[0]));
        if (fromTower > TOWER_SIZES.r - TOWER_SIZES.wall - 0.35 ? !lintel || y > CAVE.floor + lintel - 1.6 : y > CAVE.floor + CAVE.storey)
          return true;
      }
    }
    return (!through && gated(x, z)) || (y < ground(x, z) + TALL && inside(x, z, BODY, 0));
  }
  // Is this place inside something, for sight and the camera?
  function rock(x, y, z) {
    if (
      HOUSES.some(house => {
        if (!nigh(house, x, z) || y >= house[5] + house[6]) return false;
        const [behind, aside] = within(house, x, z);
        return Math.abs(aside) < house[3] / 2 + 0.1 && behind > -0.1 && behind < house[4] + 0.1;
      })
    )
      return true;
    if (end?.rock(x, y, z)) return true;
    if (!towerShape || away(x, z) > TOWER_SIZES.r + 0.5) return false;
    if (towerShape.rock(x, y, z)) return true;
    const heightInside = y - CAVE.floor;
    for (const [thingX, thingZ, radius, halfAcross, yaw, storey] of SOLID)
      if (radius === 0.75 || halfAcross === 1.3 || halfAcross === 1.5) {
        const storeyFloor = (storey || 0) * CAVE.storey,
          sin = Math.sin((yaw || 0) * DEGREE),
          cos = Math.cos((yaw || 0) * DEGREE),
          offX = x - thingX,
          offZ = z - thingZ;
        if (
          Math.abs(offX) < 2.2 &&
          Math.abs(offZ) < 2.2 &&
          heightInside >= storeyFloor &&
          heightInside < storeyFloor + (halfAcross ? (halfAcross > 1.4 ? 3.6 : 2.8) : 5) &&
          (halfAcross
            ? Math.abs(offX * cos + offZ * sin) < radius + 0.2 && Math.abs(offZ * cos - offX * sin) < halfAcross + 0.2
            : Math.hypot(offX, offZ) < 0.75)
        )
          return true;
      }
    return false;
  } // the pillars and shelves in the tower

  // ---------- the land beside the ways ----------
  // Whoever comes down there from above can walk on over the hill, and hop over a wall back on to a way. From a way nobody gets out there.
  // It is over only where the hill ends, and in the brook.
  const lost = (x, z) => x > far - 8 || rough(x, z) < 3.6 || (ravine(x, z) < 5 && land(x, z) < water + 2),
    beside = (x, z) => (x > far - 8 ? 9 : floorAt(x, z).d); // beside: metres from the nearest way
  const roofAt = (x, z) => {
    for (const house of HOUSES) {
      if (!nigh(house, x, z)) continue;
      const [, , yaw, width, dep, y, eaves, roofHeight, front, side] = house,
        [behind, aside] = within(house, x, z),
        fromRidge = behind - dep / 2,
        outward = front ? Math.abs(aside) / (width / 2 + side) : Math.abs(fromRidge) / (dep / 2 + 0.65),
        cos = Math.cos(yaw * DEGREE),
        sin = Math.sin(yaw * DEGREE),
        sign = Math.sign(front ? aside : fromRidge) || 1;
      if (Math.abs(aside) > width / 2 + side || Math.abs(fromRidge) > dep / 2 + 0.65) continue;
      return {
        h: y + eaves + roofHeight * (1 - outward),
        low: y + eaves,
        inner: Math.abs(aside) < width / 2 + 0.3 && Math.abs(fromRidge) < dep / 2 + 0.3,
        way: front ? [-sin * sign, cos * sign] : [-cos * sign, -sin * sign],
      };
    }
    return null;
  };
  // What somebody whose feet are at height y stands on out there, 99 where something is in their way. slip: the way they slide, from a
  // roof, a rock or the top of a tower. WILD: what stands there: [x, z, radius, height of its top].
  function wild(x, z, y) {
    const floor = floorAt(x, z);
    let level = land(x, z),
      slip = null;
    if (floor.d > 0 && floor.d < 1.05) {
      const wallSize = WALLS[styleAt(x, z, floor.kind)];
      if (wallSize && floor.d < wallSize[0])
        level = Math.max(level, floor.h + (wallSize[0] === 0.8 ? Math.max(1.9, wall(x, z) + 0.3) : wallSize[1]));
    }
    const roof = roofAt(x, z);
    if (roof) {
      if (y > roof.h - 1) {
        if (roof.h > level) {
          level = roof.h;
          slip = roof.way;
        }
      } else if (roof.inner) level = 99;
    }
    for (const [thingX, thingZ, radius, top] of WILD) {
      const offX = x - thingX,
        offZ = z - thingZ,
        distance = Math.hypot(offX, offZ);
      if (distance > radius + 0.3) continue;
      if (y > top - 1) {
        if (top > level) {
          level = top;
          slip = distance > 0.01 ? [offX / distance, offZ / distance] : [1, 0];
        }
      } else level = 99;
    }
    return { h: level, slip };
  }
  // From the hill one can always get back over the wall beside one: where one lands who jumps off at x, z towards yaw, [x, z, how high the
  // wall in between is], or null where no way is near or a house or tower is in between.
  function over(x, z, yaw, through) {
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw),
      y = land(x, z);
    let top = y;
    for (let distance = 0.2; distance <= 3.4; distance += 0.2) {
      const landX = x + sin * distance,
        landZ = z + cos * distance;
      if (open(landX, landZ, through, false, null, 0)) return top > y + 7 ? null : [landX + sin * 0.3, landZ + cos * 0.3, top];
      const level = floorAt(landX, landZ).d <= 0 ? floorAt(landX, landZ).h : wild(landX, landZ, y + 8).slip ? 99 : wild(landX, landZ, y).h;
      if (level > 90) return null;
      top = Math.max(top, level);
    }
    return null;
  }
  // For the rules in level-rules.js: how high a fighter's ground is. f.storey: the storey they are on. f.outsideTower: they are on the land
  // beside the
  // ways, or falling on to it. In the air it counts how high their feet are: over a roof or a wall they come down on it, against its side
  // they are stopped (99).
  function stand(fighter, x = fighter.x, z = fighter.z) {
    const fromTower = away(x, z),
      up = fighter.storey || 0,
      off = up === LAST && fromTower >= ROOF_WALL.out;
    if (up && !off) return ground(x, z, up);
    if ((!off && !fighter.outsideTower) || fromTower < TOWER_SIZES.r) return ground(x, z, 0);
    if ((end && x > end.from && end.floor(x, z).d <= 0.4) || floorAt(x, z).d <= 0) return ground(x, z, 0);
    return wild(x, z, fighter.overLedges ? fighter.jumpedFromHeight + heightAfterJump(fighter) : -1e9).h;
  }

  // ---------- the edges ----------
  // What stands along the edge of where one can walk: [x, z, which way is out, length, how high the floor is, style].
  // field: a low wall of loose stones. cobble: a higher one of cobblestones. parapet: a waist-high wall to look over. yard: one with cloth.
  // town, castle: high walls.
  function styleAt(x, z, kind) {
    if (housed(x, z, 0.12)) return ''; // the house itself is the wall there
    if (away(x, z) < TOWER_SIZES.r + 0.4) return '';
    if (ravine(x, z) < 5.6 && floorAt(x, z).d < 1.5) return 'parapet';
    const floor = { kind },
      style = styles.find(patch => patch.holds(x, z, floor));
    if (style?.first) return style.is;
    if (seen(x, z) < 1 || (onPath(x, z) < 3.2 && ['ledge', 'side', 'hall', 'pad'].includes(kind))) return 'parapet';
    return style?.is || edgeAt(x, z) || 'parapet';
  }
  const all = [
      ...PADS.map(([x, z, radius]) => [x, z, radius]),
      ...WAYS.flatMap(way => way.p.map(([x, z]) => [x, z, way.w])),
      ...(towerShape ? [[...CAVE.mid, TOWER_SIZES.r]] : []),
    ],
    reach = [0, 1]
      .map(axis => Math.floor(Math.min(...all.map(circle => circle[axis] - circle[2]))) - 2)
      .concat([0, 1].map(axis => Math.ceil(Math.max(...all.map(circle => circle[axis] + circle[2]))) + 2));
  function edges(long = 2.1) {
    const grid = 0.5,
      [fromX, fromZ, toX, toZ] = reach,
      columnCount = Math.ceil((toX - fromX) / grid),
      rowCount = Math.ceil((toZ - fromZ) / grid),
      distances = new Float64Array((columnCount + 1) * (rowCount + 1)),
      out = [],
      links = new Map(),
      pts = new Map();
    for (let row = 0; row <= rowCount; row++)
      for (let i = 0; i <= columnCount; i++)
        distances[row * (columnCount + 1) + i] = floorAt(fromX + i * grid, fromZ + row * grid).d || 1e-9;
    const point = (one, other) => {
        const key = one < other ? one + '_' + other : other + '_' + one;
        if (!pts.has(key)) {
          const share = distances[one] / (distances[one] - distances[other]),
            placeOf = node => [fromX + (node % (columnCount + 1)) * grid, fromZ + Math.floor(node / (columnCount + 1)) * grid],
            [startX, startZ] = placeOf(one),
            [endX, endZ] = placeOf(other);
          pts.set(key, [lerp(startX, endX, share), lerp(startZ, endZ, share)]);
        }
        return key;
      },
      join = (one, other) => {
        for (const [source, target] of [
          [one, other],
          [other, one],
        ])
          links.has(source) ? links.get(source).push(target) : links.set(source, [target]);
      };
    for (let row = 0; row < rowCount; row++)
      for (let i = 0; i < columnCount; i++) {
        const nearLeft = row * (columnCount + 1) + i,
          square = [nearLeft, nearLeft + 1, nearLeft + columnCount + 2, nearLeft + columnCount + 1],
          cut = [0, 1, 2, 3]
            .filter(corner => distances[square[corner]] < 0 !== distances[square[(corner + 1) % 4]] < 0)
            .map(corner => point(square[corner], square[(corner + 1) % 4]));
        for (let index = 0; index + 1 < cut.length; index += 2) join(cut[index], cut[index + 1]);
      }
    const been = new Set();
    for (const startKey of links.keys()) {
      if (been.has(startKey)) continue;
      const line = [pts.get(startKey)];
      been.add(startKey);
      let current = startKey;
      for (;;) {
        const next = links.get(current).find(neighbour => !been.has(neighbour));
        if (!next) break;
        been.add(next);
        line.push(pts.get(next));
        current = next;
      }
      if (links.get(current).includes(startKey)) line.push(pts.get(startKey));
      let from = line[0],
        lastBend = 0;
      const off = bend => {
        const [startX, startZ] = from,
          alongX = line[bend][0] - startX,
          alongZ = line[bend][1] - startZ,
          length = Math.hypot(alongX, alongZ) || 1;
        let farthest = 0;
        for (let index = lastBend + 1; index < bend; index++)
          farthest = Math.max(farthest, Math.abs((line[index][0] - startX) * alongZ - (line[index][1] - startZ) * alongX) / length);
        return farthest;
      }; // a wall leaves the edge by no more than .13 m
      for (let i = 1; i < line.length; i++) {
        const length = Math.hypot(line[i][0] - from[0], line[i][1] - from[1]);
        if (length < long && i < line.length - 1 && !(length > 0.45 && off(i + 1) > 0.13)) continue;
        if (length < 0.1) continue;
        const to = line[i],
          x = (from[0] + to[0]) / 2,
          z = (from[1] + to[1]) / 2,
          alongX = (to[0] - from[0]) / length,
          alongZ = (to[1] - from[1]) / length,
          outSign = floorAt(x - alongZ * 0.4, z + alongX * 0.4).d > floorAt(x + alongZ * 0.4, z - alongX * 0.4).d ? 1 : -1,
          floor = floorAt(x - alongZ * outSign * -0.3, z + alongX * outSign * -0.3);
        out.push({
          a: from,
          b: to,
          x,
          z,
          ox: -alongZ * outSign,
          oz: alongX * outSign,
          l: length,
          h: floor.h,
          ha: floorAt(...from).h,
          hb: floorAt(...to).h,
          style: styleAt(x, z, floor.kind),
        });
        from = to;
        lastBend = i;
      }
    }
    return out;
  }
  return {
    ...end?.names,
    K: 1,
    at: (x, z) => [x, z],
    LIP: EDGE_WIDTH,
    EDGE: CANAL_EDGE,
    PADS,
    WAYS,
    CAVES: [],
    DECKS: decks,
    RIMS: [],
    ROPES: [],
    HOUSES,
    DOORWAYS,
    SOLID,
    WILD,
    LOW,
    DEEP,
    TALL,
    BOX: [minX, minZ, maxX, maxZ],
    FAR: far,
    TOWER: towerShape,
    BROOKS: brooks,
    water,
    floorAt,
    shore,
    rough,
    seen,
    ravine,
    height,
    V: corners,
    TRI,
    OF: triangleOwners,
    survey,
    forget,
    land,
    ground,
    open,
    bars,
    rock,
    more: !!end,
    end,
    stand,
    storey: towerShape ? towerShape.storey : () => 0,
    paving,
    doorway,
    styleAt,
    edges,
    lost,
    beside,
    wild,
    over,
    bank: wall,
    // everywhere one gets to once the boss is beaten and everything is open
    beyond: (x, z) => !!end && x > end.from && end.open(x, z, { bridge: 99, doors: 99 }, floorAt) && !inside(x, z, BODY, 0),
    light: list => {
      FIRES = list;
    },
    ...(towerShape
      ? {
          CAVE,
          STAIRS: towerShape.STAIRS,
          LAST,
          ROOF: towerShape.ROOF,
          RIM: ROOF_WALL,
          MERLON: towerShape.MERLON,
          deck: towerShape.deck,
          lintel: towerShape.lintel,
          round: towerShape.round,
          caveAt: (x, z) => ({ a: Math.atan2(z - CAVE.mid[1], x - CAVE.mid[0]), r: away(x, z), edge: TOWER_SIZES.r }),
        }
      : {}),
  };
}
