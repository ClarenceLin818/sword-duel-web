// What stands in the areas of a map, as pieces: boxes, cylinders and cones with a place, a size and a material's name, in the arenas' own
// format (centimetres, z up), so that an engine can get them the same way as the other maps. No drawing here, so the rules can use it too:
// what stands in the way comes out of the same words that draw it.
// placeProps() has the tools every look needs. The things themselves, huts and gates and so on, belong to a look: a file such as
// orc-props.js.
const DEGREE = Math.PI / 180;
// A stream of chance that is the same everywhere. seed: a whole number. Every area has its own, so that what one of them needs changes
// nothing in the others.
export const seededRandom = seed => {
  let state = seed | 0;
  const random = () => {
    state = (Math.imul(state ^ (state >>> 15), 1 | state) + 0x6d2b79f5) | 0;
    return ((state ^ (state >>> 14)) >>> 0) / 4294967296;
  };
  return { R: random, rr: (low, high) => low + (high - low) * random(), pick: list => list[(random() * list.length) | 0] };
};

export const seedFromWord = word => {
  let hash = 2166136261;
  for (const letter of String(word)) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619);
  return hash | 0;
};

// land: from area-land.js, or a <level>-map.js. looks: functions such as orcProps in orc-props.js; each gets the tools and gives back its
// things by name. Everything made with one of these lands in pieces and solid ([x, z, radius, height] of what stands in the way).
export function placeProps(land, seed, ...looks) {
  const { ground, floorAt } = land,
    pieces = [],
    solid = [],
    random = seededRandom(seed),
    tools = { ...random, land, ground, floorAt, pieces, solid };
  tools.add = (shape, [x, y, z], [pitch, yaw, roll], [sizeX, sizeY, sizeZ], material, options = {}) => {
    const piece = {
      shape,
      sides: 8,
      location: { x: x * 100, y: z * 100, z: y * 100 },
      rotation: { pitch, yaw, roll },
      size: { x: sizeX * 100, y: sizeY * 100, z: sizeZ * 100 },
      material,
      visible: true,
      castShadow: true,
      ...options,
    };
    (tools.into || pieces).push(piece);
    return piece;
  }; // place and size in metres, y up
  const { add } = tools;
  const on = (x, z, above = 0) => [x, ground(x, z) + above, z];
  // A thing of its own: pieces given as [ahead, up, to the right], turned by yaw degrees.
  const thing = ([x, y, z], yaw) => {
    const cos = Math.cos(yaw * DEGREE),
      sin = Math.sin(yaw * DEGREE);
    return (shape, [ahead, above, right], [pitch, turn, lean], size, mat, options) =>
      add(shape, [x + ahead * cos - right * sin, y + above, z + ahead * sin + right * cos], [pitch, yaw + turn, lean], size, mat, options);
  };
  const block = (x, z, radius, height = 2) => solid.push([x, z, radius, height]);
  // A beam between two places.
  const beam = (start, end, width, mat, options = {}) => {
    const way = end.map((value, i) => value - start[i]),
      length = Math.hypot(...way);
    add(
      'box',
      start.map((value, i) => value + way[i] / 2),
      [Math.asin(way[1] / length) / DEGREE, Math.atan2(way[2], way[0]) / DEGREE, 0],
      [length, width, width],
      mat,
      options,
    );
  };
  // Torches and the like stand just beside the way: goes from a point on it to the side until the way ends.
  const beside = (x, z, stepX, stepZ, margin = 0.25) => {
    const length = Math.hypot(stepX, stepZ);
    for (let i = 0; i < 60; i++) {
      if (floorAt(x, z).d > margin) break;
      x += (stepX / length) * 0.15;
      z += (stepZ / length) * 0.15;
    }
    return [x, z];
  };
  // Makes pieces that are kept apart, such as a gate that moves, and gives them back.
  const apart = make => {
    const was = tools.into,
      all = (tools.into = []);
    make();
    tools.into = was;
    return all;
  };
  Object.assign(tools, { on, thing, block, beam, beside, apart });
  for (const look of looks) Object.assign(tools, look(tools));
  return tools;
}

// A place on the line, this share of its length from its start, from 0 to 1: [x, z, and which way is across it].
export const placeAlongLine = (line, share) => {
  const lengths = line.map((point, i) => (i ? Math.hypot(point[0] - line[i - 1][0], point[1] - line[i - 1][1]) : 0));
  let rest = share * lengths.reduce((sum, length) => sum + length, 0),
    i = 1;
  while (i < line.length - 1 && rest > lengths[i]) rest -= lengths[i++];
  const part = rest / (lengths[i] || 1),
    start = line[i - 1],
    end = line[i];
  return [start[0] + (end[0] - start[0]) * part, start[1] + (end[1] - start[1]) * part, -(end[1] - start[1]), end[0] - start[0]];
};

// The things of a look for somebody who works inside one area: places and turns as if the area stood at 0, 0 and looked along x. frame: see
// areaFrame in area.js. placed: which things are placed by x and z, and which of their words is a turn, or -1.
// world: the same things, by the places of the whole map.
export function insideArea(tools, frame) {
  const own = { ...tools, frame, world: tools };
  for (const [name, turnAt] of Object.entries(tools.placed || {}))
    own[name] = (x, z, ...rest) => {
      if (turnAt >= 0 && (rest[turnAt - 2] !== undefined || turnAt === 2)) rest[turnAt - 2] = frame.yaw(rest[turnAt - 2] ?? 0);
      return tools[name](...frame.put(x, z), ...rest);
    };
  // things between two places, or along a way
  for (const [name, make] of Object.entries(tools.own || {})) own[name] = (...options) => make(frame, ...options);
  own.beside = (x, z, stepX, stepZ, margin) => frame.back(...tools.beside(...frame.put(x, z), ...frame.way(stepX, stepZ), margin));
  own.floorAt = (x, z) => tools.floorAt(...frame.put(x, z));
  own.ground = (x, z) => tools.ground(...frame.put(x, z));
  own.block = (x, z, radius, height) => tools.block(...frame.put(x, z), radius, height);
  own.wallOff = (x, z, sizeA, sizeB, yaw = 0) => tools.wallOff(...frame.put(x, z), sizeA, sizeB, frame.yaw(yaw));
  own.thing = (x, z, yaw = 0, above = 0) => tools.thing(tools.on(...frame.put(x, z), above), frame.yaw(yaw));
  return own;
} // for something that only this area has: gives a function that adds pieces as [ahead, up, to the right]
