// The land of a map that is put together from areas (area.js): from a list of level places, ways, caves, platforms and fences to how high
// the ground is, where one can walk and what stops a player in the air. No drawing here.
// It is the way Orc Canyon's ground was worked out, but for any list, so nothing in here knows a map. Metres: x from the west, z across
// (minus is north), y up.
// What comes back has the names that the rules of a level ask for (level-rules.js, ledges.js, level-map.js), as if it were a <level>-map.js
// file.
const DEGREE = Math.PI / 180,
  clamp = (x, low, high) => Math.min(high, Math.max(low, x)),
  lerp = (from, to, share) => from + (to - from) * share,
  step = (from, to, x) => {
    x = clamp((x - from) / (to - from), 0, 1);
    return x * x * (3 - 2 * x);
  };
const hash = (x, y) => {
  const wave = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return wave - Math.floor(wave);
};

export const noise = (x, y) => {
  const i = Math.floor(x),
    cellY = Math.floor(y),
    shareX = step(0, 1, x - i),
    shareY = step(0, 1, y - cellY);
  return lerp(lerp(hash(i, cellY), hash(i + 1, cellY), shareX), lerp(hash(i, cellY + 1), hash(i + 1, cellY + 1), shareX), shareY);
};

// How far x, z is from the line from start to end, each [x, z, height], and how high the line is there.
export const distanceToSegment = (x, z, start, end) => {
  const alongX = end[0] - start[0],
    alongZ = end[1] - start[1],
    share = clamp(((x - start[0]) * alongX + (z - start[1]) * alongZ) / (alongX * alongX + alongZ * alongZ || 1), 0, 1);
  return [Math.hypot(x - start[0] - alongX * share, z - start[1] - alongZ * share), lerp(start[2], end[2], share)];
};

const turn = (one, other) => Math.atan2(Math.sin(one - other), Math.cos(one - other)),
  terraces = (height, flatness) => {
    const tread = 2.1,
      i = Math.floor(height / tread),
      part = height / tread - i;
    return lerp(height, (i + step(0.55, 1, part)) * tread, flatness);
  };
// The line round a cave with rounded walls: how far its outside is from the middle, wide and deep in metres, turned by so many degrees.
export const caveOutline = ([middleX, middleZ], wide, deep, by = 0) =>
  [...Array(24)].map((_, i) => {
    const angle = i * 15 * DEGREE,
      swell = 1 + 0.05 * Math.sin(i * 2.3),
      x = wide * swell * Math.cos(angle),
      z = deep * swell * Math.sin(angle),
      cos = Math.cos(by * DEGREE),
      sin = Math.sin(by * DEGREE);
    return [middleX + x * cos - z * sin, middleZ + x * sin + z * cos];
  });

const BODY = 0.35; // how far from things the middle of a body stays
// a palisade: how far outside its place it stands, how thick it is, and how far from a way it has to be
export const PALISADE_SIZES = { off: 0.75, thick: 0.72, clear: 0.45 };
// Someone can go as far as the rock itself: to where the ground is no longer level with a floor nearby. up, down: how much higher or lower
// it may be. near, far: how far that floor may be away, for any floor and for the nearest one.
const ROCK = { up: 0.9, down: 0.7, near: 1.6, far: 3.2 };

// What a land is made of:
// pads: level places [x, z, radius, height]. ways: { kind, w: half the width, p: [[x, z, height], ...] }.
// caves: { mid, line: see caveOutline, floor, wall: how thick, high: inside, top: the height of the roof, door:{ a: its angle, half: half
// its
// width as an angle, high }, shelf(x, z): how much higher the floor is there, near: [x, z], how far from the middle it still counts }.
// decks: platforms with a ramp: { at, turn: the way one walks up, long, wide, up: height over base, base, ramp: how long, side: how much
// narrower the ramp is on each side }.
// rims: palisades on an arc round a pad: [pad, from, to (degrees), height]. ropes: lines of posts [[x, z], ...]. flats: more level ground
// that is no floor of its own, as in pads. gates, gate: see <level>-places.js.
// wall(x, z): how high the rock is over the floor. views: places without rock, for the view: [x, z, radius]. cap(x, z): nothing may be
// higher than this. coast(x, z): how far inside the edge of the land that is, in metres. low: the plain below. isle: the boss's ground,
// past x = far. Pads and ways past far are what lies behind it: one gets there once he is beaten, see beyond.
// bridge: { from, to, w }: what lies across the gorge once he is beaten, see bridged.
// box: the part of the world that is worked out, [x0, z0, x1, z1]. solid: what nobody can walk through, [x, z, radius]; can be filled
// later.
export function landFrom({
  pads,
  ways = [],
  caves = [],
  decks = [],
  rims = [],
  ropes = [],
  flats = [],
  gates = [],
  wall = () => 5,
  views = [],
  cap,
  coast,
  low = -12,
  isle,
  bridge,
  far = Infinity,
  box: [minX, minZ, maxX, maxZ],
  solid = [],
}) {
  const domes = caves.map(cave => {
    const [middleX, middleZ] = cave.mid,
      most = Math.max(...cave.line.map(point => Math.hypot(point[0] - middleX, point[1] - middleZ)));
    const edge = angle => {
      const alongX = Math.cos(angle),
        alongZ = Math.sin(angle);
      let out = 0;
      cave.line.forEach((point, i) => {
        const next = cave.line[(i + 1) % cave.line.length],
          sideX = next[0] - point[0],
          sideZ = next[1] - point[1],
          det = sideX * alongZ - sideZ * alongX;
        if (Math.abs(det) < 1e-9) return;
        const toX = point[0] - middleX,
          toZ = point[1] - middleZ,
          reach = (sideX * toZ - sideZ * toX) / det,
          part = (alongX * toZ - alongZ * toX) / det;
        if (part >= 0 && part <= 1 && reach > out) out = reach;
      });
      return out;
    };
    const lintel = angle => {
        const share = turn(angle, cave.door.a) / cave.door.half;
        return Math.abs(share) < 1 ? cave.door.high * Math.sqrt(1 - share ** 4) : 0;
      },
      ceiling = share => cave.high * Math.sqrt(Math.max(0, 1 - (share * 0.8) ** 4));
    return {
      ...cave,
      most,
      edge,
      lintel,
      ceiling,
      near: cave.near || [most + 3, most + 3],
      shelf: cave.shelf || (() => 0),
      at: (x, z) => {
        const offX = x - middleX,
          offZ = z - middleZ,
          bearing = Math.atan2(offZ, offX);
        return { a: bearing, r: Math.hypot(offX, offZ), edge: edge(bearing) };
      },
    };
  });
  const under = (x, z, more) => domes.find(cave => Math.hypot(x - cave.mid[0], z - cave.mid[1]) < cave.most + more);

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
      const weight = 1 / (Math.max(0, distance) + 0.12) ** 4;
      heightSum += y * weight;
      weightSum += weight;
    };
    for (const [padX, padZ, radius, y] of pads) take(Math.hypot(x - padX, z - padZ) - radius, y, 'pad');
    for (const way of ways) {
      let closest = 1e9,
        y = 0;
      for (let i = 1; i < way.p.length; i++) {
        const stretch = distanceToSegment(x, z, way.p[i - 1], way.p[i]);
        if (stretch[0] < closest) [closest, y] = stretch;
      }
      take(closest - way.w, y, way.kind);
    }
    for (const cave of domes)
      if (Math.abs(x - cave.mid[0]) < cave.near[0] && Math.abs(z - cave.mid[1]) < cave.near[1]) {
        const place = cave.at(x, z);
        take(place.r - place.edge + cave.wall, cave.floor + cave.shelf(x, z), 'den');
      }
    return { d: nearest, h: heightSum / weightSum, kind };
  }

  // ---------- heights ----------
  const shore = coast || ((x, z) => 9 - floorAt(x, z).d); // without a coast of its own the rock goes on for 9 m past the last floor
  const more = pads.some(pad => pad[0] > far),
    // more: is there anything behind the boss's ground
    falls = (top, distance) => lerp(top, low, Math.min(1, terraces((distance / 7) * 28, 0.85) / 28));
  function height(x, z) {
    if (x > far) {
      const bossDistance = Math.hypot(x - isle.at[0], z - isle.at[1]),
        floor = more && floorAt(x, z);
      if (floor && floor.d <= 0.6) return floor.h;
      if (bossDistance < isle.r - 0.5) return isle.up - 0.7;
      const fromMiddle = bossDistance + (noise(x / 3, z / 3) - 0.5) * 2.4,
        own = fromMiddle < isle.r + 0.6 ? isle.up - 0.25 : falls(isle.up - 0.6, fromMiddle - isle.r - 0.6);
      if (!floor) return own;
      const outside = floor.d + (noise(x / 3, z / 3) - 0.5) * 1.4;
      return Math.max(own, outside < 1.9 ? floor.h - 0.1 : falls(floor.h - 0.4, outside - 1.9));
    }
    const { d: distance, h: floorHeight } = floorAt(x, z);
    if (distance <= 0.6) return floorHeight;
    const shoreDistance = shore(x, z);
    let openness = 1;
    for (const [viewX, viewZ, radius] of views)
      openness = Math.min(openness, step(radius * 0.62, radius, Math.hypot(x - viewX, z - viewZ)));
    const pastEdge = distance - 0.6,
      rough = noise(x / 9 + 4, z / 9),
      up = (wall(x, z) * (0.72 + 0.56 * rough) * step(-0.6, 3.1, pastEdge) * 1.06 + Math.max(0, pastEdge - 3) * 0.1) * openness;
    let raised = floorHeight + terraces(up, 0.75) + (noise(x / 3.1, z / 3.1) - 0.5) * 0.5 * step(0.4, 2, pastEdge);
    if (distance > 0.8 && cap) raised = Math.min(raised, Math.max(floorHeight, cap(x, z)));
    const cave = under(x, z, 2),
      place = cave && cave.at(x, z);
    if (cave && place.r < place.edge + 2) raised = Math.min(raised, cave.floor + 6);
    const toShore = shoreDistance + (noise(x / 5, z / 5 + 9) - 0.5) * 3;
    return toShore > 4.5
      ? raised
      : toShore < -2
        ? low
        : lerp(low, raised, Math.max(0, 1 - terraces(clamp((4.5 - toShore) / 6.5, 0, 1) * (raised - low), 0.85) / (raised - low || 1)));
  }

  // ---------- the land as triangles ----------
  const cellSize = 1.15,
    columns = Math.ceil((maxX - minX) / cellSize),
    rows = Math.ceil((maxZ - minZ) / cellSize),
    cornerAt = (i, row) => row * (columns + 1) + i,
    corners = [],
    TRI = [],
    CELL = [];
  const forget = () => {
    for (const list of [corners, TRI, CELL]) list.length = 0;
  }; // the triangles are worked out again when somebody needs them
  function survey() {
    if (corners.length) return;
    for (let row = 0; row <= rows; row++)
      for (let i = 0; i <= columns; i++) {
        const x = minX + (i + (hash(i, row * 1.7) - 0.5) * 0.6) * cellSize,
          z = minZ + (row + (hash(i * 2.3, row) - 0.5) * 0.6) * cellSize;
        corners.push([x, height(x, z), z]);
      }
    for (let row = 0; row < rows; row++)
      for (let i = 0; i < columns; i++) {
        const nearLeft = cornerAt(i, row),
          nearRight = cornerAt(i + 1, row),
          farRight = cornerAt(i + 1, row + 1),
          farLeft = cornerAt(i, row + 1),
          first = TRI.length;
        if (hash(i + 0.5, row + 0.5) < 0.5) TRI.push([nearLeft, farRight, nearRight], [nearLeft, farLeft, farRight]);
        else TRI.push([nearLeft, farLeft, nearRight], [nearRight, farLeft, farRight]);
        CELL.push([first, first + 1]);
      }
  }
  function land(x, z) {
    survey();
    const nearColumn = Math.floor((x - minX) / cellSize),
      nearRow = Math.floor((z - minZ) / cellSize);
    for (const rowOff of [0, -1, 1])
      for (const columnOff of [0, -1, 1]) {
        const i = nearColumn + columnOff,
          row = nearRow + rowOff;
        if (i < 0 || row < 0 || i >= columns || row >= rows) continue;
        for (const triangle of CELL[row * columns + i]) {
          const [first, second, third] = TRI[triangle].map(corner => corners[corner]),
            det = (second[2] - third[2]) * (first[0] - third[0]) + (third[0] - second[0]) * (first[2] - third[2]),
            weightFirst = ((second[2] - third[2]) * (x - third[0]) + (third[0] - second[0]) * (z - third[2])) / det,
            weightSecond = ((third[2] - first[2]) * (x - third[0]) + (first[0] - third[0]) * (z - third[2])) / det;
          if (weightFirst >= -1e-6 && weightSecond >= -1e-6 && weightFirst + weightSecond <= 1 + 1e-6)
            return weightFirst * first[1] + weightSecond * second[1] + (1 - weightFirst - weightSecond) * third[1];
        }
      }
    return low;
  }
  // The land as it is drawn, with the platforms on it.
  const planks = decks.map(deck => ({ ...deck, c: Math.cos(deck.turn * DEGREE), s: Math.sin(deck.turn * DEGREE), side: deck.side ?? 0.6 }));
  // The bridge that falls when the boss does: how far a place is from its edge, less than 0 on it, and how high it is. Before that nobody
  // gets on to it, on foot or in the air: area-level.js asks bridged and beside.
  const onto = bridge
    ? (x, z) => {
        const [start, end] = [bridge.from, bridge.to],
          length = Math.hypot(end[0] - start[0], end[1] - start[1]),
          along = ((x - start[0]) * (end[0] - start[0]) + (z - start[1]) * (end[1] - start[1])) / length;
        if (along < 0 || along > length) return null;
        return {
          e: Math.abs((x - start[0]) * (end[1] - start[1]) - (z - start[1]) * (end[0] - start[0])) / length - bridge.w,
          h: lerp(start[2], end[2], along / length),
        };
      }
    : () => null;
  const bridged = (x, z) => onto(x, z)?.e <= 0,
    beside = (x, z) => onto(x, z)?.e < 1.6;
  function ground(x, z) {
    if (isle && Math.hypot(x - isle.at[0], z - isle.at[1]) < isle.r) return isle.up;
    const onBridge = onto(x, z);
    if (onBridge && onBridge.e < BODY) return onBridge.h;
    for (const deck of planks) {
      const offX = x - deck.at[0],
        offZ = z - deck.at[1],
        ahead = offX * deck.c + offZ * deck.s,
        across = Math.abs(offZ * deck.c - offX * deck.s);
      if (Math.abs(ahead) < deck.long / 2 && across < deck.wide / 2) return deck.base + deck.up;
      if (ahead <= -deck.long / 2 && ahead > -deck.long / 2 - deck.ramp && across < deck.wide / 2 - deck.side)
        return deck.base + (deck.up * (ahead + deck.long / 2 + deck.ramp)) / deck.ramp;
    }
    return land(x, z);
  }

  // ---------- the fences, and what stops somebody ----------
  function fenced(x, z) {
    for (const [[padX, padZ, radius], from, to] of rims) {
      const off = Math.hypot(x - padX, z - padZ) - radius - PALISADE_SIZES.off;
      if (Math.abs(off) > PALISADE_SIZES.thick / 2 + BODY) continue;
      let angle = Math.atan2(z - padZ, x - padX) / DEGREE;
      while (angle < from - 2) angle += 360;
      while (angle - 360 >= from - 2) angle -= 360;
      if (
        angle <= to + 2 &&
        floorAt(
          padX + Math.cos(angle * DEGREE) * (radius + PALISADE_SIZES.off),
          padZ + Math.sin(angle * DEGREE) * (radius + PALISADE_SIZES.off),
        ).d >= PALISADE_SIZES.clear
      )
        return true;
    }
    return ropes.some(rope =>
      rope.some((point, i) =>
        i ? distanceToSegment(x, z, [...rope[i - 1], 0], [...point, 0])[0] < BODY : Math.hypot(x - point[0], z - point[1]) < BODY + 0.08,
      ),
    );
  }
  function level(x, z) {
    const y = ground(x, z),
      good = floorHeight => y <= floorHeight + ROCK.up && y >= floorHeight - ROCK.down;
    let nearest = 1e9,
      nearestHeight = 0;
    const fits = (distance, floorHeight) => {
      if (distance < nearest) {
        nearest = distance;
        nearestHeight = floorHeight;
      }
      return distance < ROCK.near && good(floorHeight);
    };
    for (const [padX, padZ, radius, floorHeight] of [...pads, ...flats])
      if (fits(Math.hypot(x - padX, z - padZ) - radius, floorHeight)) return true;
    for (const way of ways)
      for (let i = 1; i < way.p.length; i++) {
        const [distance, floorHeight] = distanceToSegment(x, z, way.p[i - 1], way.p[i]);
        if (fits(distance - way.w, floorHeight)) return true;
      }
    return nearest < ROCK.far && good(nearestHeight);
  }
  // For someone in the air, with their feet this high, as in isle-map.js. Nobody jumps over a palisade, a rope or a shut gate.
  const DEEP = Math.max(low, -3),
    TALL = 4,
    gated = (x, z) =>
      gates.some(
        ({ at: [gateX, gateZ], dir: [dirX, dirZ] }) =>
          Math.abs((x - gateX) * dirX + (z - gateZ) * dirZ) < 0.65 && Math.abs((x - gateX) * dirZ - (z - gateZ) * dirX) < 4.5,
      );
  function bars(x, z, y, through) {
    if (x > far) return false;
    if (beside(x, z) && floorAt(x, z).d > -BODY) return true;
    const cave = under(x, z, 0.4);
    if (cave && y < cave.top) {
      const place = cave.at(x, z);
      if (
        place.r < place.edge + 0.4 &&
        place.r > place.edge - cave.wall - BODY &&
        Math.abs(turn(place.a, cave.door.a)) > cave.door.half * 0.8
      )
        return true;
    }
    return (
      (!through && gated(x, z)) ||
      fenced(x, z) ||
      solid.some(([thingX, thingZ, radius]) => Math.hypot(x - thingX, z - thingZ) < radius + BODY && y < ground(thingX, thingZ) + TALL)
    );
  }
  // through: the shortcut is open. bare: as if no rocks, huts and the like stood there; the fences still count, because the land behind
  // them goes on.
  function open(x, z, through, bare) {
    if (x > far) return Math.hypot(x - isle.at[0], z - isle.at[1]) < 12;
    const floor = floorAt(x, z);
    if (floor.d > -BODY && (floor.d > 10 || floor.kind === 'den' || onto(x, z)?.e < BODY || !level(x, z) || fenced(x, z))) return false;
    if (!through && gated(x, z)) return false;
    return !!bare || !solid.some(([thingX, thingZ, radius]) => Math.hypot(x - thingX, z - thingZ) < radius + BODY);
  }
  // The same behind the boss's ground, once he is beaten.
  const beyond = (x, z) =>
    more &&
    x > far &&
    floorAt(x, z).d <= -BODY &&
    !fenced(x, z) &&
    !solid.some(([thingX, thingZ, radius]) => Math.hypot(x - thingX, z - thingZ) < radius + BODY);
  // Is this place inside the rock of a cave, for sight and the camera?
  function rock(x, y, z) {
    const cave = under(x, z, 0.3);
    if (!cave || y > cave.top) return false;
    const place = cave.at(x, z);
    if (place.r > place.edge + 0.3) return false;
    const share = place.r / (place.edge - cave.wall - 0.45);
    if (share < 1) return y - cave.floor > cave.ceiling(share) - 0.35;
    const margin = 0.55 / place.r;
    return y - cave.floor >= Math.min(cave.lintel(place.a - margin), cave.lintel(place.a + margin)) - 0.3;
  }
  return {
    K: 1,
    at: (x, z) => [x, z],
    PADS: pads,
    WAYS: ways,
    CAVES: domes,
    DECKS: decks,
    RIMS: rims,
    ROPES: ropes,
    SOLID: solid,
    LOW: low,
    DEEP,
    TALL,
    BOX: [minX, minZ, maxX, maxZ],
    FAR: far,
    floorAt,
    shore,
    height,
    V: corners,
    TRI,
    survey,
    forget,
    land,
    ground,
    fenced,
    open,
    bars,
    rock,
    more,
    beyond,
    bridge,
    bridged,
    beside,
  };
}

// A rope with posts along one side of a way (1: on its right), from one bend to another, by their numbers. It leaves a gap where another
// floor
// joins the way, and where skip says so. floorAt: of a land that has no ropes yet.
export function ropeAlong(line, floorAt, { from = 0, to = line.length - 1, side = 1, off = 1.2, skip = () => false } = {}) {
  const all = [];
  let last = null;
  for (let bend = from; bend < to; bend++) {
    const [start, end] = [line[bend], line[bend + 1]],
      length = Math.hypot(end[0] - start[0], end[1] - start[1]),
      alongX = (end[0] - start[0]) / length,
      alongZ = (end[1] - start[1]) / length;
    for (let distance = 0; distance < length; distance += 2.1) {
      const x = start[0] + alongX * distance - alongZ * off * side,
        z = start[1] + alongZ * distance + alongX * off * side;
      if (skip(x, z) || floorAt(x, z).d < -0.4) {
        last = null;
        continue;
      }
      if (!last) all.push((last = []));
      last.push([x, z]);
    }
  }
  return all;
}
