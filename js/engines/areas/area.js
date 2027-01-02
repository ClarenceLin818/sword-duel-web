// Maps that are put together from areas. An area is a piece of a map that is made once and can stand anywhere: a camp, a cave, a tower.
// This file knows how to describe one and how to join several into a map; which areas there are is in files of their own, by what Clarence
// says counts as one.
//
// A kind of area, defineAreaKind(id, { ... }):
//   name: what it is called. may: what can differ from one to the next, by name: { least, most, base } for a whole number, or { of:[...],
//   base } for a choice. base: how it is on the map that Clarence approved.
//   keeps: what is always true of it, as [words, (parts, v) => yes or no]. It is checked whenever one is built (area-check.js).
//   needs: what not every look's land can do: caves, rocks one climbs, storeys (a tower). A look says what it lacks.
//   free: { place, many, skip }: may it stand elsewhere, come more than once, be left out. of: the id of the map it belongs to, if it
//   belongs to one alone. pairs: the kind it goes with.
//   build(v, chance): its parts, with v: a value for everything in may. Everything in metres as if it stood at 0, 0, on the ground 0, and
//   looked along x; z is to the right.
// Its parts, all of them optional:
//   pads, ways, caves, decks, flats, views: as in area-land.js. rims: [number of the pad, from, to, height]. edges: numbers of the pads
//   with something along their edge. ropes: [number of the way, options of ropeAlong, and gaps: [[x, z, radius]] without a rope]. wall: how
//   high the rock round it is.
//   doors: where a road can join it, by name: { at:[x, z], y, out: which way it leads out, in degrees, w: half its width, high: only a
//   ledge or a leap leads there }.
//   spots: places for enemies: { id, at, face or patrol, fits: what kinds of enemy belong there, in one's own words, kind: who stands there
//   if the map says nothing, high: only a weapon or a leap gets there if no ledge leads to it }.
//   start: [x, z], where players begin. fires: [{ at, name }]. chests: [{ at, face, r, size, tier, small, after }]: three on every map, two
//   of tier 1 and behind the boss one of tier 2 (after). lever: { at }, gates: [{ at, dir }].
//   beyond: true: this area lies behind the boss's ground, and one gets there once he is beaten. portal: { at, looks }: where the way to
//   the next map opens.
//   launch: what takes one to the boss: { at, r, mouth:[x, up, z], load, fly, pull, swing, ride }. arena: the boss's ground: { at, r, up,
//   boss: the spot, exit:[{ half, from, z, back }]: where the stands open along x once he is beaten: how wide to each side, how far from
//   the middle that begins, how far to the side of it, and back: towards where one came from }. smoke: [[x, z, size]], seen from far away
//   until one is with the boss.
//   features, for what comes later: anchors (a hook holds there) [{ id, at, up }], npcs [{ id, at, face }], scenes [{ id, at, face }],
//   duel: { at, r }, a ground for a fight apart from everybody.
//   bridge: { from:[x, z, height], to:[x, z, height], w: half its width }: what falls across the gorge before the boss's ground once he is
//   beaten, and is the way back. Nobody can get on to it before. Drawn by the area's moves.
//   back: true: this area holds the way back to the section before the boss, open only once he is beaten. Every map has one (Clarence, 31
//   Dec 2026). enter: a place inside, for an area behind the boss without ways of its own.
//   tower: { mid:[x, z], floor, door: which way it looks, floors: how many }: a round tower with floors above each other, see
//   area-tower.js. Its places say the storey they are on with up: in spots and chests. An area with one can be turned, but not flipped,
//   because its stairs go one way round (sided on the kind).
//   for a look whose land is town-land.js: houses, brooks: [{ at, turn, y }], grounds and styles: [{ is, x:[from, to], z:[from, to], kinds,
//   first }], a box in the area's own metres, ground, edge: the same for all of the area and what lies nearest to it, lows; end: what opens
//   behind the boss.
//   sound: { phrase, loops, singles } as in level-sound.js, heard in this area.
//   A look can add to the parts of a kind, or take their place, and dress it in its own way: look.areas[kind]={ parts(v, P), dress(t, v, P)
//   }.
//   dress(t, v, P): what stands there, with the things of the map's look, see insideArea() in area-props.js. moves(t, v): what moves by
//   itself,
//   see area-world.js.
//
// A map, buildMap({ ... }): id, seed, look (see orc-look in the tests, or a map's own), far: the arena lies past this x.
//   areas: [{ id, is: the kind, at:[x, z, height], turn: in degrees, flip: left and right the other way round, v: values other than base,
//   who: { spot: enemy, or '' for nobody }, apart: no road leads there, fire: what the place it gathers round is called }].
//   roads: [{ from:'area.door', to:'area.door', via:[[x, z, height]], w, kind, plain: nothing along it, cut: it ends square, for a road to
//   a stair, torches, pikes: how far along it they stand, from 0 to 1 }]. A height that isn't said lies on the line between the two ends.
//   wall, cap, coast, low, views: for the whole map, as in area-land.js.
import { landFrom, caveOutline, ropeAlong } from './area-land.js';
import { TOWER_SIZES } from './area-tower.js';
import { placeProps, insideArea, seededRandom, seedFromWord } from './area-props.js';
const DEGREE = Math.PI / 180;
export const AREA_KINDS = {},
  defineAreaKind = (id, kind) => (AREA_KINDS[id] = { id, may: {}, keeps: [], ...kind });

// Where things in an area are in the world. put: a place, back: the other way round, way: a direction, yaw: a turn in degrees, up: a
// height.
export function areaFrame({ at: [originX, originZ, originY = 0], turn = 0, flip = false }) {
  const degrees = ((turn % 360) + 360) % 360,
    cos = degrees % 90 ? Math.cos(degrees * DEGREE) : [1, 0, -1, 0][degrees / 90],
    sin = degrees % 90 ? Math.sin(degrees * DEGREE) : [0, 1, 0, -1][degrees / 90],
    mirror = flip ? -1 : 1; // quarter turns are exact
  return {
    way: (x, z) => [x * cos - z * mirror * sin, x * sin + z * mirror * cos],
    put: (x, z) => [originX + x * cos - z * mirror * sin, originZ + x * sin + z * mirror * cos],
    back: (x, z) => {
      const offX = x - originX,
        offZ = z - originZ;
      return [offX * cos + offZ * sin, (offZ * cos - offX * sin) * mirror];
    },
    yaw: angle => turn + angle * mirror,
    up: height => originY + height,
    flip,
    turn,
  };
}

// The values of one area: what it says, on top of base. Says so if there is no such value.
export function areaValues(kind, values = {}) {
  for (const name in values) if (!(name in kind.may)) throw Error(`${kind.id}: nothing called ${name} may change`);
  return Object.fromEntries(
    Object.entries(kind.may).map(([name, range]) => {
      const x = values[name] ?? range.base;
      if (range.of ? !range.of.includes(x) : !Number.isInteger(x) || x < range.least || x > range.most)
        throw Error(`${kind.id}: ${name} can't be ${x}`);
      return [name, x];
    }),
  );
}
// The ends of what may change: base, everything at its least, everything at its most, and each choice. For the checks and for pictures of a
// kind.
export const extremeValues = kind => {
  const ranges = Object.entries(kind.may),
    all = pick => Object.fromEntries(ranges.map(([name, range]) => [name, pick(range)])),
    list = [
      all(range => range.base),
      all(range => (range.of ? range.of[0] : range.least)),
      all(range => (range.of ? range.of.at(-1) : range.most)),
      ...ranges.flatMap(([name, range]) => (range.of || []).map(x => ({ ...all(other => other.base), [name]: x }))),
    ];
  return [...new Map(list.map(values => [JSON.stringify(values), values])).values()];
};

// The parts of one area, still in its own metres.
export const partsInArea = (area, seed = 0, look) => {
  const kind = AREA_KINDS[area.is];
  if (!kind) throw Error(`no kind of area called ${area.is}`);
  if (look?.lacks?.includes(kind.needs)) throw Error(`${area.is} needs ${kind.needs}, which this look has none of`);
  if (kind.sided && area.flip) throw Error(`${area.is} can't be flipped`);
  const values = areaValues(kind, area.v),
    parts = { v: values, kind, ...kind.build(values, seededRandom(seedFromWord(`${seed}:${area.id}:build`))) },
    own = look?.areas?.[area.is];
  return { ...parts, ...own?.parts?.(values, parts), ...(own?.dress ? { dress: own.dress } : {}) };
};

export function buildMap(recipe) {
  const areas = recipe.areas.map(area => {
      const frame = areaFrame(area),
        areaParts = partsInArea(area, recipe.seed, recipe.look);
      return { ...area, F: frame, P: areaParts };
    }),
    by = Object.fromEntries(areas.map(area => [area.id, area]));
  if (areas.length > Object.keys(by).length) throw Error('two areas with one name');
  const lists = {
      pads: [],
      ways: [],
      caves: [],
      decks: [],
      rims: [],
      flats: [],
      gates: [],
      views: [...(recipe.views || [])],
      houses: [],
      brooks: [],
      grounds: [],
      styles: [],
      lows: [],
      tracks: [],
    },
    edges = [],
    ropes = [],
    doors = {},
    one = {},
    only = (what, x) => {
      if (one[what]) throw Error(`two areas with ${what}`);
      one[what] = x;
    };
  const MOBS = [],
    FIRES = [],
    chests = [],
    smoke = [],
    features = { anchors: [], npcs: [], scenes: [], duels: [] };
  for (const { id, is, F: frame, P: areaParts, fire, who = {} } of areas) {
    if (areaParts.kind.of && areaParts.kind.of !== recipe.id) throw Error(`${is} belongs to the map ${areaParts.kind.of}`);
    const heightened = ([x, z, y = 0]) => [...frame.put(x, z), frame.up(y)],
      at = local => frame.put(...local),
      pads = (areaParts.pads || []).map(([x, z, radius, y = 0]) => [...frame.put(x, z), radius, frame.up(y)]),
      arc = (fromAngle, toAngle) => (frame.flip ? [frame.yaw(toAngle), frame.yaw(fromAngle)] : [frame.yaw(fromAngle), frame.yaw(toAngle)]);
    lists.pads.push(...pads);
    const ways = (areaParts.ways || []).map(way => ({ ...way, p: way.p.map(heightened) }));
    lists.ways.push(...ways);
    lists.flats.push(...(areaParts.flats || []).map(([x, z, radius, y = 0]) => [...frame.put(x, z), radius, frame.up(y)]));
    lists.views.push(...(areaParts.views || []).map(([x, z, radius]) => [...frame.put(x, z), radius]));
    for (const cave of areaParts.caves || []) {
      const [dirX, dirZ] = frame.way(Math.cos(cave.door.a * DEGREE), Math.sin(cave.door.a * DEGREE)),
        low = cave.floor || 0;
      lists.caves.push({
        ...cave,
        ...(cave.shelf
          ? {
              shelf: (x, z) => {
                const [caveX, caveZ] = frame.back(x, z);
                return cave.shelf(caveX - cave.mid[0], caveZ - cave.mid[1]);
              },
            }
          : {}),
        area: id,
        mid: at(cave.mid),
        line: caveOutline(at(cave.mid), cave.wide, cave.deep, frame.turn),
        floor: frame.up(low),
        top: frame.up(low + (cave.top ?? cave.high + 3)),
        door: { a: Math.atan2(dirZ, dirX), half: cave.door.half * DEGREE, high: cave.door.high },
      });
    }
    for (const house of areaParts.houses || [])
      lists.houses.push([
        ...frame.put(house[0], house[1]),
        frame.yaw(house[2]),
        house[3],
        house[4],
        house[5] == null ? null : frame.up(house[5]),
        ...house.slice(6),
      ]);
    for (const brook of areaParts.brooks || []) {
      const brookFrame = areaFrame({ at: at(brook.at), turn: frame.yaw(brook.turn || 0), flip: frame.flip });
      lists.brooks.push({ back: brookFrame.back, put: brookFrame.put, water: frame.up(brook.y) });
    }
    for (const what of ['grounds', 'styles'])
      for (const { is, x = [-1e9, 1e9], z = [-1e9, 1e9], kinds, first } of areaParts[what] || [])
        lists[what].push({
          is,
          first,
          holds: (worldX, worldZ, floor) => {
            if (kinds && !kinds.includes(floor.kind)) return false;
            const [localX, localZ] = frame.back(worldX, worldZ);
            return localX >= x[0] && localX <= x[1] && localZ >= z[0] && localZ <= z[1];
          },
        });
    for (const hollow of areaParts.lows || []) lists.lows.push(hollow.map(at));
    if (areaParts.tower)
      only('a tower', {
        ...areaParts.tower,
        mid: at(areaParts.tower.mid),
        floor: frame.up(areaParts.tower.floor || 0),
        door: frame.yaw(areaParts.tower.door || 0),
      });
    if (areaParts.end) only('an end', areaParts.end);
    if (areaParts.bridge)
      only('a bridge', { from: heightened(areaParts.bridge.from), to: heightened(areaParts.bridge.to), w: areaParts.bridge.w });
    for (const deck of areaParts.decks || [])
      lists.decks.push({ ...deck, at: at(deck.at), turn: frame.yaw(deck.turn || 0), base: frame.up(deck.base || 0) });
    for (const [padNo, from, to, high] of areaParts.rims || []) lists.rims.push([pads[padNo], ...arc(from, to), high]);
    for (const padNo of areaParts.edges || []) edges.push([id, pads[padNo]]);
    for (const [wayNo, options = {}] of areaParts.ropes || [])
      ropes.push([
        ways[wayNo].p,
        {
          ...options,
          skip: (x, z) =>
            (options.gaps || []).some(([gapX, gapZ, radius]) => {
              const [worldX, worldZ] = frame.put(gapX, gapZ);
              return Math.hypot(x - worldX, z - worldZ) < radius;
            }),
          side: (options.side || 1) * (frame.flip ? -1 : 1),
        },
      ]);
    for (const [name, door] of Object.entries(areaParts.doors || {}))
      doors[`${id}.${name}`] = {
        area: id,
        at: at(door.at),
        y: frame.up(door.y || 0),
        out: frame.yaw(door.out || 0),
        w: door.w || 3,
        ...(door.high ? { high: true } : {}),
      };
    {
      const { in: entry, out: exit } = areaParts.doors || {},
        from = entry?.at || areaParts.start,
        line = (start, end) => lists.tracks.push([start, end].map(([x, z]) => [...at([x, z]), 0]));
      if (from && exit && !areaParts.ways?.some(way => way.kind === 'main')) {
        const middle = areaParts.fires?.[0]?.at || [0, 0];
        line(from, middle);
        line(middle, exit.at);
      }
    }
    const spots = new Set((areaParts.spots || []).map(spot => spot.id));
    for (const name in who) if (!spots.has(name)) throw Error(`${id} has no place called ${name}`);
    for (const spot of areaParts.spots || []) {
      const kind = who[spot.id] ?? spot.kind;
      if (!kind) continue;
      const mob = { kind, at: at(spot.patrol?.[0] || spot.at), area: id, spot: spot.id };
      if (spot.patrol) mob.patrol = spot.patrol.map(at);
      if (spot.face) mob.face = at(spot.face);
      if (spot.up) mob.up = spot.up;
      if (spot.id === areaParts.arena?.boss) only('a boss', mob);
      else MOBS.push(mob);
    }
    for (const place of areaParts.fires || []) FIRES.push({ ...place, name: fire || place.name, at: at(place.at) });
    for (const chest of areaParts.chests || []) chests.push({ ...chest, at: at(chest.at), face: at(chest.face), area: id });
    if (areaParts.start) only('a start', { at: at(areaParts.start) });
    if (areaParts.lever) only('a lever', { at: at(areaParts.lever.at) });
    for (const gate of areaParts.gates || []) lists.gates.push({ at: at(gate.at), dir: frame.way(...gate.dir) });
    if (areaParts.portal)
      only('a portal', { at: at(areaParts.portal.at), looks: areaParts.portal.looks + (frame.flip ? 180 : 0) - frame.turn });
    for (const [x, z, size] of areaParts.smoke || []) smoke.push([...at([x, z]), size]);
    if (areaParts.launch) only('a launch', { ...areaParts.launch, F: frame, at: at(areaParts.launch.at) });
    if (areaParts.arena)
      only('an arena', { ...areaParts.arena, F: frame, at: at(areaParts.arena.at), up: frame.up(areaParts.arena.up || 0) });
    for (const feature of ['anchors', 'npcs', 'scenes'])
      for (const x of areaParts[feature] || [])
        features[feature].push({ ...x, area: id, at: at(x.at), ...(x.face ? { face: at(x.face) } : {}) });
    if (areaParts.duel) features.duels.push({ ...areaParts.duel, area: id, at: at(areaParts.duel.at) });
  }
  if (one['a boss']) MOBS.push(one['a boss']);
  // The roads: from inside one area's door to inside the other's, so that no gap is left.
  const roads = (recipe.roads || []).map(road => {
    const [startDoor, endDoor] = [road.from, road.to].map(
        doorName =>
          doors[doorName] ||
          (() => {
            throw Error(`no door called ${doorName}`);
          })(),
      ),
      into = door => [door.at[0] - Math.cos(door.out * DEGREE), door.at[1] - Math.sin(door.out * DEGREE), door.y],
      line = [into(startDoor), [...startDoor.at, startDoor.y], ...(road.via || []), [...endDoor.at, endDoor.y], into(endDoor)].map(
        point => [...point],
      );
    const lengths = line.map((point, i) => (i ? Math.hypot(point[0] - line[i - 1][0], point[1] - line[i - 1][1]) : 0)),
      far = lengths.map((_, i) => lengths.slice(0, i + 1).reduce((sum, x) => sum + x, 0)),
      known = line.map((point, i) => (point.length > 2 ? i : -1)).filter(i => i >= 0);
    line.forEach((point, i) => {
      if (point.length > 2) return;
      const before = known.filter(index => index < i).at(-1),
        after = known.find(index => index > i);
      point[2] = line[before][2] + ((line[after][2] - line[before][2]) * (far[i] - far[before])) / (far[after] - far[before]);
    });
    return {
      ...road,
      way: { kind: road.kind || 'main', w: road.w || Math.min(startDoor.w, endDoor.w), p: line, ...(road.cut ? { cut: true } : {}) },
    };
  });
  lists.ways.push(...roads.map(road => road.way));

  // Whose ground a place is, or what lies nearest to it.
  const parts = areas.flatMap(({ id, F: frame, P: areaParts }) => [
    ...(areaParts.pads || []).map(([x, z, radius]) => [id, ...frame.put(x, z), radius]),
    ...(areaParts.caves || []).map(cave => [id, ...frame.put(...cave.mid), Math.max(cave.wide, cave.deep)]),
    ...(areaParts.ways || []).flatMap(way => way.p.map(([x, z]) => [id, ...frame.put(x, z), way.w])),
    ...(areaParts.arena ? [[id, ...frame.put(...areaParts.arena.at), areaParts.arena.r]] : []),
    ...(areaParts.tower ? [[id, ...frame.put(...areaParts.tower.mid), TOWER_SIZES.r]] : []),
  ]);
  const areaAt = (x, z) => {
    let best = 1e9,
      id = '';
    for (const [partId, partX, partZ, radius] of parts) {
      const distance = Math.hypot(x - partX, z - partZ) - radius;
      if (distance < best) {
        best = distance;
        id = partId;
      }
    }
    return { id, d: best };
  };
  const wallOf = recipe.wall || 5,
    tall = areas.map(area => [...area.F.put(0, 0), area.P.wall ?? (typeof wallOf === 'number' ? wallOf : 5)]),
    wall =
      typeof wallOf === 'function'
        ? wallOf
        : (x, z) => {
            let heightSum = 0,
              weightSum = 0;
            for (const [areaX, areaZ, y] of tall) {
              const weight = 1 / (Math.hypot(x - areaX, z - areaZ) + 4) ** 3;
              heightSum += y * weight;
              weightSum += weight;
            }
            return heightSum / weightSum;
          };
  const isle = one['an arena'],
    far = recipe.far ?? Infinity,
    all = [
      ...lists.pads.map(([x, z, radius]) => [x, z, radius]),
      ...lists.ways.flatMap(way => way.p.map(([x, z]) => [x, z, way.w])),
      ...lists.caves.map(cave => [...cave.mid, Math.max(cave.wide, cave.deep)]),
      ...(isle ? [[...isle.at, isle.r]] : []),
    ],
    margin = 26,
    box =
      recipe.box ||
      [0, 1]
        .map(axis => Math.floor(Math.min(...all.map(circle => circle[axis] - circle[2])) - margin))
        .concat([0, 1].map(axis => Math.ceil(Math.max(...all.map(circle => circle[axis] + circle[2])) + margin)));
  const spec = {
      ...lists,
      wall,
      box,
      far,
      cap: recipe.cap,
      coast: recipe.coast,
      low: recipe.low ?? -12,
      isle: isle && { at: isle.at, r: isle.r, up: isle.up, town: isle.town && ((x, z) => isle.town(...isle.F.back(x, z))) },
      tower: one['a tower'],
      end: one['an end'],
      bridge: one['a bridge'],
      groundAt: (x, z) => by[areaAt(x, z).id]?.P.ground,
      edgeAt: (x, z) => by[areaAt(x, z).id]?.P.edge,
    },
    build = recipe.look.land || landFrom;
  if (ropes.length) {
    const bare = build(spec);
    spec.ropes = ropes.flatMap(([line, options]) => ropeAlong(line, bare.floorAt, options));
  }
  const land = build({ ...spec, solid: [] });
  land.light?.(FIRES);

  // ---------- what stands there ----------
  const look = recipe.look,
    pieces = [],
    solid = [],
    wilds = [],
    use = (word, frame) => {
      const tools = placeProps(land, seedFromWord(`${recipe.seed}:${word}`), ...look.things),
        own = frame ? insideArea(tools, frame) : tools;
      own.done = () => {
        for (const piece of tools.pieces) if (piece.tag) piece.tag = word + ', ' + piece.tag;
        pieces.push(...tools.pieces);
        solid.push(...tools.solid);
        wilds.push(...(tools.wilds || []));
      };
      return own;
    };
  for (const { id, F: frame, P: areaParts } of areas) {
    const tools = use(id, frame),
      world = use(id + ':fence');
    land.RIMS.forEach(rim => {
      if (areaAt(rim[0][0], rim[0][1]).id === id) world.rim?.(...rim);
    });
    for (const [who, pad] of edges) if (who === id) world.edge?.(pad);
    world.done();
    areaParts.dress?.(tools, areaParts.v, areaParts);
    tools.done();
  }
  {
    const tools = use('ropes');
    for (const rope of land.ROPES) tools.rope?.(rope);
    tools.done();
  }
  {
    const tools = use('roads');
    for (const road of roads) if (!road.plain) look.road?.(tools, road.way, road);
    tools.done();
  }
  {
    const tools = use('shut');
    lists.gates.forEach(gate => tools.jambs?.(tools.on(...gate.at), Math.atan2(gate.dir[1], gate.dir[0]) / DEGREE, GATE_SIZE));
    if (one['a lever']) tools.leverBase?.(...one['a lever'].at);
    tools.done();
  }
  for (const chest of chests)
    solid.push(land.WILD ? [...chest.at, chest.r, null, 0, chest.up || 0] : [...chest.at, chest.r, chest.size[2]]);
  {
    const tools = use('loose');
    look.scatter?.(tools, { land, box, areaAt, solid, wilds, start: one['a start']?.at });
    tools.done();
  }
  const near = value => Math.round(value * 100) / 100 + 0,
    tenth = value => Math.round(value * 10) / 10 + 0,
    big = piece => Math.max(piece.size.x, piece.size.y, piece.size.z),
    thin = new Set(look.thin || []);
  if (land.WILD) {
    land.SOLID.push(...solid.map(thing => thing.map(value => (value === null ? null : near(value)))));
    land.WILD.push(...wilds.filter(([x, z]) => x < far - 8 && land.shore(x, z) > 0).map(wild => wild.map(near)));
  } // town-land.js: square things and storeys too, and what stands on the hill
  else
    land.SOLID.push(
      ...solid.filter(([x, z, radius]) => land.floorAt(x, z).d < radius + 3).map(([x, z, radius]) => [near(x), near(z), near(radius)]),
    );
  // What a mob can't look through, as in isle-objects.js.
  const objects = pieces
    .filter(
      piece =>
        piece.motion?.kind !== 'flame' &&
        !piece.trim &&
        !piece.over &&
        !thin.has(piece.material) &&
        big(piece) > 50 &&
        piece.location.x / 100 < far &&
        land.floorAt(piece.location.x / 100, piece.location.y / 100).d < Math.max(3, big(piece) / 200),
    )
    .map(piece => [
      piece.shape === 'box' ? 0 : piece.shape === 'cone' ? -piece.sides : piece.sides,
      piece.top ?? 1,
      near(piece.location.x / 100),
      near(piece.location.z / 100),
      near(piece.location.y / 100),
      tenth(piece.rotation.pitch),
      tenth(piece.rotation.yaw),
      tenth(piece.rotation.roll),
      near(piece.size.x / 100),
      near(piece.size.y / 100),
      near(piece.size.z / 100),
    ]);

  // ---------- by the names that the rules of a level know ----------
  const own = chests.filter(chest => !chest.after),
    first = own.find(chest => !chest.small),
    launch = one['a launch'],
    extra = { MOBS, FIRES, SPAWN: one['a start'] };
  // the large one first, and last what stands behind the boss
  extra.CHESTS = [first, ...own.filter(chest => chest !== first), ...chests.filter(chest => chest.after)].filter(Boolean);
  if (lists.gates.length) Object.assign(extra, { GATES: lists.gates, GATE: GATE_SIZE });
  if (one['a lever']) extra.LEVER = one['a lever'];
  if (isle) {
    extra.BOSS = { at: isle.at, r: isle.r, up: isle.up };
    if (isle.exit) extra.EXIT = isle.exit;
  }
  if (one['a portal']) extra.PORTAL = one['a portal'];
  if (launch && isle) {
    const inWorld = (x, up, z) => {
        const [worldX, worldZ] = launch.F.put(x, z);
        return [worldX, launch.F.up(up), worldZ];
      },
      SHOT = {
        load: launch.load,
        fly: launch.fly,
        pull: launch.pull,
        mouth: inWorld(...launch.mouth),
        to: [isle.at[0] - 8.5, isle.up, isle.at[1]],
      };
    extra.CANNON = { at: launch.at, r: launch.r };
    extra.SHOT = SHOT;
    extra.flight = time => {
      const {
          fly,
          pull,
          mouth: [mouthX, mouthY, mouthZ],
          to,
        } = SHOT,
        share = Math.min(1, Math.max(0, time / fly)),
        speedY = (to[1] - mouthY + (pull * fly * fly) / 2) / fly;
      return [
        mouthX + (to[0] - mouthX) * share,
        mouthY + speedY * time - (pull * time * time) / 2,
        mouthZ + (to[2] - mouthZ) * share,
        (to[0] - mouthX) / fly,
        speedY - pull * time,
      ];
    };
    if (launch.swing) extra.swing = launch.swing;
    if (launch.ride) extra.ride = (time, from) => launch.ride(time, from, inWorld);
  }
  Object.assign(land, extra);
  return {
    id: recipe.id,
    look,
    land,
    objects,
    pieces,
    areas,
    by,
    doors,
    roads,
    chests,
    smoke,
    features,
    areaAt,
    box,
    far,
    picture: { x: box[0] + 4, z: box[1] + 4, w: box[2] - box[0] - 8, h: box[3] - box[1] - 8, sea: look.sea },
    plan: soundPlanOf(areas, areaAt, far),
  };
}
export const GATE_SIZE = [0.55, 4.8, 3.9]; // the size of a gate of a shortcut: along the way, across it and up

// What the map sounds like, for level-sound.js: every area has its own background, and its phrase.
export function soundPlanOf(areas, areaAt, far = Infinity) {
  const loops = {},
    singles = [],
    phrases = {},
    names = areas.filter(area => area.P.sound).map(area => area.id),
    whose = (x, z) => areaAt(x, z).id;
  for (const { id, F: frame, P: areaParts } of areas) {
    const sound = areaParts.sound;
    if (!sound) continue;
    if (sound.phrase) phrases[id] = sound.phrase;
    for (const [name, loop] of Object.entries(sound.loops || {}))
      (loops[name] ??= { ...loop, at: [] }).at.push(...loop.at.map(([x, z, near, to]) => [...frame.put(x, z), near, to]));
    for (const single of sound.singles || [])
      singles.push(single.from ? { ...single, from: frame.put(...single.from) } : { ...single, parts: [id] });
  }
  return { parts: [...names.map(id => [id, (x, z) => whose(x, z) === id]), ['', () => true]], loops, singles, phrases };
}
