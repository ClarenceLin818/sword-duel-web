// Is a map that was put together from areas (area.js) fit to be played? Everything comes back as a list of what is wrong, in words; an
// empty list is a good map. It looks at one map in about a second and draws nothing, so it can run in a test, in a tool, or before a map is
// played.
import { AREA_KINDS, buildMap, extremeValues } from './area.js';
import { TOWER_SIZES } from './area-tower.js';
export const WALK_RULES = { step: 0.4, rise: 0.6, near: 0.7, box: 1.8, ride: 3.5, slope: 0.55, sill: 0.25, quiet: 12, flat: 0.3 };
// step: between two places that are looked at, metres. rise: how much higher or lower the next one may be. near: how close one has to get
// to somebody's place, box: to a chest or a lever, ride: to what takes one to the boss. slope: the steepest road, up per metre. sill: a
// step that is never too steep. quiet: nobody waits this close to the start. flat: how uneven it may be where an enemy stands.

// Every place one can walk to from there, up the stairs of a tower too. through: the gates are open. may(x, z, up): which places count, if
// not the land's own. up: the storey of a tower.
export function placesReachedFrom(
  land,
  [x, z],
  through = false,
  may = (placeX, placeZ, up) => land.open(placeX, placeZ, through, false, null, up),
) {
  const STEP = WALK_RULES.step,
    seen = new Map(),
    key = (i, row, up = 0) => (i * 8192 + row) * 8 + up,
    startColumn = Math.round(x / STEP),
    startRow = Math.round(z / STEP),
    todo = [[startColumn, startRow, 0]];
  seen.set(key(startColumn, startRow), [startColumn * STEP, startRow * STEP]);
  while (todo.length) {
    const [i, row, storey] = todo.pop(),
      y = land.ground(i * STEP, row * STEP, storey);
    for (const [stepColumn, stepRow] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nextX = (i + stepColumn) * STEP,
        nextZ = (row + stepRow) * STEP,
        up = land.TOWER ? land.storey(nextX, nextZ, storey) : 0,
        nextKey = key(i + stepColumn, row + stepRow, up);
      if (seen.has(nextKey) || !may(nextX, nextZ, up) || Math.abs(land.ground(nextX, nextZ, up) - y) > WALK_RULES.rise) continue;
      seen.set(nextKey, [nextX, nextZ]);
      todo.push([i + stepColumn, row + stepRow, up]);
    }
  }
  return {
    size: seen.size,
    near: ([goalX, goalZ], far, up = 0) => {
      const reach = Math.ceil(far / STEP),
        i = Math.round(goalX / STEP),
        nearRow = Math.round(goalZ / STEP);
      for (let columnsOff = -reach; columnsOff <= reach; columnsOff++)
        for (let rowsOff = -reach; rowsOff <= reach; rowsOff++) {
          const place = seen.get(key(i + columnsOff, nearRow + rowsOff, up));
          if (place && Math.hypot(place[0] - goalX, place[1] - goalZ) <= far) return true;
        }
      return false;
    },
  };
}
const say = place => place.map(value => value.toFixed(1)).join(', '),
  even = (land, [x, z], up) => {
    const y = land.ground(x, z, up);
    for (let angle = 0; angle < 6.28; angle += 0.8)
      if (Math.abs(land.ground(x + Math.cos(angle) * 0.6, z + Math.sin(angle) * 0.6, up) - y) > WALK_RULES.flat) return false;
    return true;
  };
// What has to be true inside one area, wherever it stands. on: the places one can get to there.
function insideOf(map, area, on, bad) {
  const { land } = map,
    { P: place } = area,
    no = words => bad.push(`${area.id}: ${words}`),
    at = local => area.F.put(...local);
  for (const [words, is] of place.kind.keeps) if (!is(place, place.v)) no(`not true any more: ${words}`);
  for (const spot of place.spots || [])
    if (spot.id !== place.arena?.boss)
      for (const stand of (spot.patrol || [spot.at]).map(at)) {
        if (!land.open(...stand, false, false, null, spot.up)) no(`${spot.id} stands in something at ${say(stand)}`);
        else if (!spot.high && !on.near(stand, WALK_RULES.near, spot.up)) no(`nobody can get to ${spot.id} at ${say(stand)}`);
        if (!even(land, stand, spot.up)) no(`the ground under ${spot.id} is uneven`);
      }
  for (const chest of place.chests || []) if (!on.near(at(chest.at), WALK_RULES.box, chest.up)) no('nobody can get to the chest');
  if (place.lever && !on.near(at(place.lever.at), WALK_RULES.box)) no('nobody can get to the lever');
  for (const fire of place.fires || []) if (!on.near(at(fire.at), 3)) no(`nobody can get to ${fire.name || 'the fire'}`);
  if (place.launch && !on.near(at(place.launch.at), WALK_RULES.ride)) no('nobody can get to what takes one to the boss');
  for (const kind of ['npcs', 'scenes'])
    for (const x of place[kind] || []) if (!on.near(at(x.at), WALK_RULES.near)) no(`nobody can get to ${x.id}`);
  for (const x of place.anchors || []) {
    const hook = at(x.at);
    if (!(x.up > 2) || land.rock(hook[0], land.ground(...hook) + x.up, hook[1])) no(`a hook can't reach ${x.id}`);
  }
  if (place.duel)
    for (let distance = 0; distance <= place.duel.r; distance += 1)
      for (let turn = 0; turn < 12; turn++) {
        const spot = at([place.duel.at[0] + Math.cos(turn * 0.5236) * distance, place.duel.at[1] + Math.sin(turn * 0.5236) * distance]);
        if (!land.open(...spot) || Math.abs(land.ground(...spot) - land.ground(...at(place.duel.at))) > 0.5) {
          no(`the ground for the duel isn't free at ${say(spot)}`);
          return;
        }
      }
}

export function findMapFaults(map) {
  const bad = [],
    { land, areas, doors, roads, far } = map,
    no = words => bad.push(words);
  for (const [what, is] of [
    ['a start', land.SPAWN],
    ['a way to the boss', land.CANNON || land.DOOR],
    ['an arena', land.BOSS],
    ['enemies', land.MOBS.length > 1],
  ])
    if (!is) no(`it has no ${what.replace(/^an? /, '')}`);
  if (!land.SPAWN) return bad;
  // Clarence's rules for every map (30 Dec 2026): three chests, two of tier 1 on the way and one of tier 2 behind the boss; no shortcuts,
  // see the gates below
  const tiers = map.chests
    .map(chest => (chest.after ? 'after ' : '') + 'tier ' + chest.tier)
    .sort()
    .join(', ');
  if (tiers !== 'after tier 2, tier 1, tier 1')
    no(`a map has two chests of tier 1 and one of tier 2 behind the boss, but here are: ${tiers || 'none'}`);
  if (!!land.GATES !== !!land.LEVER) no('a lever needs gates, and gates a lever');
  if (land.CANNON) {
    const area = areas.find(x => x.P.launch);
    if (Math.abs(((area.F.turn % 360) + 360) % 360) > 1e-6)
      no(`${area.id}: what throws one to the boss always throws along x, so it can't be turned`);
  }
  const parts = areas.flatMap(area => [
    ...(area.P.pads || []).map(([x, z, road, y = 0]) => [area, ...area.F.put(x, z), road, area.F.up(y)]),
    ...(area.P.caves || []).map(cave => [area, ...area.F.put(...cave.mid), Math.max(cave.wide, cave.deep), area.F.up(cave.floor || 0)]),
    ...(area.P.tower ? [[area, ...area.F.put(...area.P.tower.mid), TOWER_SIZES.r, area.F.up(area.P.tower.floor || 0)]] : []),
  ]);
  const joined = (one, other) =>
      AREA_KINDS[one.is].pairs === other.is ||
      AREA_KINDS[other.is].pairs === one.is ||
      roads.some(road => {
        const joins = [doors[road.from].area, doors[road.to].area];
        return joins.includes(one.id) && joins.includes(other.id);
      }),
    count = {};
  for (const area of areas) count[area.is] = (count[area.is] || 0) + 1;
  for (const kind in count)
    if (count[kind] > 1 && AREA_KINDS[kind].free && !AREA_KINDS[kind].free.many)
      no(`${kind} is there ${count[kind]} times, but it comes only once`);
  parts.forEach(([area, x, z, radius], i) => {
    if (land.BOSS && !area.P.arena && !area.P.beyond && x + radius > far)
      no(`${area.id} reaches past x ${far}, where the boss's ground begins`);
    for (const [other, otherX, otherZ, otherRadius] of parts.slice(i + 1))
      if (area !== other && Math.hypot(x - otherX, z - otherZ) < radius + otherRadius + (joined(area, other) ? -1 : 1))
        no(`${area.id} and ${other.id} stand in each other`);
  });
  if (land.BOSS && land.BOSS.at[0] - land.BOSS.r < far) no('the boss’s ground begins before far');
  for (const road of roads) {
    const line = road.way.p,
      name = `the road from ${road.from} to ${road.to}`;
    line.forEach((point, i) => {
      if (i) {
        const length = Math.hypot(point[0] - line[i - 1][0], point[1] - line[i - 1][1]),
          up = Math.abs(point[2] - line[i - 1][2]);
        if (up > Math.max(WALK_RULES.sill, length * WALK_RULES.slope))
          no(`${name} is too steep: ${up.toFixed(1)} m up in ${length.toFixed(1)}`);
      }
    });
    for (const [doorName, door] of [
      [road.from, doors[road.from]],
      [road.to, doors[road.to]],
    ])
      if (Math.abs(land.floorAt(...door.at).h - door.y) > 0.5) no(`${name} meets ${doorName} at another height`);
    const mine = [doors[road.from].area, doors[road.to].area];
    for (const [area, x, z, radius] of parts)
      if (
        !mine.includes(area.id) &&
        line.some((point, i) => {
          if (!i) return false;
          const before = line[i - 1],
            stepX = point[0] - before[0],
            stepZ = point[1] - before[1],
            share = Math.min(1, Math.max(0, ((x - before[0]) * stepX + (z - before[1]) * stepZ) / (stepX * stepX + stepZ * stepZ || 1)));
          return Math.hypot(x - before[0] - stepX * share, z - before[1] - stepZ * share) < radius + road.way.w;
        })
      )
        no(`${name} runs through ${area.id}`);
  }
  const on = placesReachedFrom(land, land.SPAWN.at),
    later = land.GATES ? placesReachedFrom(land, land.SPAWN.at, true) : on,
    behind = land.more
      ? placesReachedFrom(
          land,
          land.BOSS.at,
          false,
          (x, z) =>
            land.beyond(x, z) ||
            land.bridged?.(x, z) ||
            (x > far ? Math.hypot(x - land.BOSS.at[0], z - land.BOSS.at[1]) < 12 : land.open(x, z)),
        )
      : null;
  // Clarence, 31 Dec 2026: a way back to the section before the boss, open only once he is beaten
  if (land.CANNON && !areas.some(area => area.P.back)) no('there is no way back once the boss is beaten');
  else if (land.CANNON && !behind?.near(land.CANNON.at, WALK_RULES.ride)) no('the way back from the boss leads nowhere');
  if (land.CANNON && later.near(land.BOSS.at, 10)) no('one can walk to the boss without being thrown there');
  if (land.LEVER && !on.near(land.LEVER.at, WALK_RULES.box)) no('the lever stands behind its own gate');
  for (const area of areas) {
    if (area.P.arena) continue;
    if (area.P.beyond) {
      insideOf(map, area, behind, bad);
      if (area.P.enter && !behind.near(area.F.put(...area.P.enter), 1.5)) bad.push(`${area.id}: nobody can get there`);
      if (area.P.portal && !behind.near(area.F.put(...area.P.portal.at), 1.5)) bad.push(`${area.id}: nobody can get to the portal`);
      continue;
    }
    const own = area.apart ? placesReachedFrom(land, area.F.put(...(area.P.duel?.at || [0, 0]))) : later;
    if (area.apart && on.near(area.F.put(...(area.P.duel?.at || [0, 0])), 2))
      bad.push(`${area.id} should be apart, but one can walk there`);
    if (
      !area.apart &&
      !Object.values(doors).some(
        door =>
          door.area === area.id &&
          later.near([door.at[0] - Math.cos((door.out * Math.PI) / 180), door.at[1] - Math.sin((door.out * Math.PI) / 180)], 1),
      ) &&
      !area.P.start
    )
      no(`no road leads to ${area.id}`);
    insideOf(map, area, own, bad);
  }
  for (const {
    at: [x, z],
    dir: [alongX, alongZ],
  } of land.GATES || []) {
    if (land.open(x, z)) no(`the gate at ${say([x, z])} doesn't shut`);
    for (const off of [-2, 2])
      if (!later.near([x + alongX * off, z + alongZ * off], 1)) no(`the open gate at ${say([x, z])} leads nowhere`);
  }
  for (const {
    at: [x, z],
    dir: [alongX, alongZ],
  } of land.GATES || [])
    if ([-2, 2].every(off => on.near([x + alongX * off, z + alongZ * off], 0.8)))
      no(`one can walk round the gate at ${say([x, z])}, so it only opens a shortcut`);
  for (const mob of land.MOBS)
    if (mob.at[0] < far && Math.hypot(mob.at[0] - land.SPAWN.at[0], mob.at[1] - land.SPAWN.at[1]) < WALK_RULES.quiet)
      no(`${mob.spot} in ${mob.area} stands too close to the start`);
  return bad;
}

// One kind of area by itself: as it is on its own map, and at the ends of everything that may change. look: the look it is drawn in.
export function findKindFaults(id, look) {
  const kind = AREA_KINDS[id],
    all = [];
  for (const values of extremeValues(kind))
    for (const flip of kind.sided ? [false] : [false, true]) {
      const what = `${id} ${JSON.stringify(values)}${flip ? ' flipped' : ''}`;
      let map;
      try {
        map = buildMap({ id, seed: 1, look, areas: [{ id, is: id, at: [0, 0, 0], v: values, flip }], roads: [] });
      } catch (error) {
        all.push(`${what}: ${error.message}`);
        continue;
      }
      const area = map.areas[0],
        doors = Object.values(map.doors),
        bad = [];
      if (!area.P.arena) {
        const from = area.P.beyond
            ? [area.F.put(area.P.ways[0].p[0][0] + 2, area.P.ways[0].p[0][1])]
            : doors.length
              ? doors.map(door => [door.at[0] - Math.cos((door.out * Math.PI) / 180), door.at[1] - Math.sin((door.out * Math.PI) / 180)])
              : [area.F.put(...(area.P.duel?.at || area.P.start || [0, 0]))],
          on = placesReachedFrom(map.land, from[0]);
        if (!area.P.gates)
          from.forEach((place, i) => {
            if (!Object.values(map.doors)[i]?.high && !on.near(place, 0.8))
              bad.push(`its doors aren't joined (${Object.keys(map.doors)[i]})`);
          });
        insideOf(map, area, area.P.gates ? placesReachedFrom(map.land, from[0], true) : on, bad);
      }
      all.push(...bad.map(fault => `${what}: ${fault}`));
    }
  return all;
}
