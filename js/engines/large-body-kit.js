// The pieces that the bodies of mages and of others with bones of their own are built from, as flat triangles. Metres from the joint that a
// part hangs on: x to the right, y up, z forwards.
// Nothing is drawn here: a model is only a list of triangles and colours. A part is { bone, group, v, c }: v has nine numbers for each
// triangle, c its colour by name.

// Turns every triangle of one convex piece outwards.
const outward =
  make =>
  (...options) => {
    const built = currentPart,
      firstTriangle = built.c.length;
    make(...options);
    const middle = [0, 0, 0],
      corners = (built.c.length - firstTriangle) * 3;
    for (let i = firstTriangle * 9; i < built.v.length; i++) middle[i % 3] += built.v[i] / corners;
    for (let i = firstTriangle; i < built.c.length; i++) {
      const [first, second, third] = [0, 3, 6].map(axis => built.v.slice(i * 9 + axis, i * 9 + axis + 3)),
        toSecond = second.map((value, axis) => value - first[axis]),
        toThird = third.map((value, axis) => value - first[axis]),
        outwards =
          (toSecond[1] * toThird[2] - toSecond[2] * toThird[1]) * (first[0] - middle[0]) +
          (toSecond[2] * toThird[0] - toSecond[0] * toThird[2]) * (first[1] - middle[1]) +
          (toSecond[0] * toThird[1] - toSecond[1] * toThird[0]) * (first[2] - middle[2]);
      if (outwards < 0) built.v.splice(i * 9 + 3, 6, ...third, ...second);
    }
  };
let parts = [],
  currentPart;
const part = (bone, group = 'body') => {
  currentPart = { bone, group, v: [], c: [] };
  parts.push(currentPart);
};
const addTriangle = (first, second, third, colour) => {
  currentPart.v.push(...first, ...second, ...third);
  currentPart.c.push(colour);
};
// Rings of points from bottom to top, closed at both ends. Every ring has the same number of points, going round the same way.
const loft = outward((rings, colour, closed = [1, 1]) => {
  const count = rings[0].length,
    middleOf = points => [0, 1, 2].map(axis => points.reduce((sum, point) => sum + point[axis], 0) / count);
  for (let i = 1; i < rings.length; i++)
    for (let side = 0; side < count; side++) {
      const lowerLeft = rings[i - 1][side],
        lowerRight = rings[i - 1][(side + 1) % count],
        upperRight = rings[i][(side + 1) % count],
        upperLeft = rings[i][side],
        sideColour = typeof colour === 'function' ? colour(i - 1, side) : colour;
      addTriangle(lowerLeft, lowerRight, upperRight, sideColour);
      addTriangle(lowerLeft, upperRight, upperLeft, sideColour);
    }
  const lowest = rings[0],
    highest = rings.at(-1),
    lowMiddle = middleOf(lowest),
    highMiddle = middleOf(highest),
    lowColour = typeof colour === 'function' ? colour(0, 0) : colour,
    highColour = typeof colour === 'function' ? colour(rings.length - 2, 0) : colour;
  for (let side = 0; side < count; side++) {
    if (closed[0]) addTriangle(lowMiddle, lowest[(side + 1) % count], lowest[side], lowColour);
    if (closed[1]) addTriangle(highMiddle, highest[side], highest[(side + 1) % count], highColour);
  }
});
const ring = (width, depth, y, x = 0, z = 0, count = 8, turn = 0.5, round = 1) =>
  Array.from({ length: count }, (_, index) => {
    const angle = ((index + turn) / count) * 2 * Math.PI,
      cos = Math.cos(angle),
      sin = Math.sin(angle),
      swell = round === 1 ? 1 / Math.max(Math.abs(cos), Math.abs(sin)) ** 0.55 : 1;
    return [x + width * cos * swell, y, z + depth * sin * swell];
  });
// A block with soft corners: rows of [half width, half depth, height, shift forwards].
const blob = (rows, colour, x = 0, count = 8) =>
  loft(
    rows.map(([width, depth, y, z = 0]) => ring(width, depth, y, x, z, count)),
    colour,
  );
const box = (x, y, z, width, height, depth, colour, soft = 0.25) => {
  const edge = Math.min(width, height, depth) * soft;
  blobAt(
    x,
    y,
    z,
    [
      [width - edge, depth - edge, -height],
      [width, depth, -height + edge],
      [width, depth, height - edge],
      [width - edge, depth - edge, height],
    ],
    colour,
  );
};
const blobAt = (x, y, z, rows, colour) =>
  loft(
    rows.map(([width, depth, up]) => {
      const cut = 0.35,
        corners = [
          [width, depth * cut],
          [width * cut * 1.6, depth],
          [-width * cut * 1.6, depth],
          [-width, depth * cut],
          [-width, -depth * cut],
          [-width * cut * 1.6, -depth],
          [width * cut * 1.6, -depth],
          [width, -depth * cut],
        ];
      return corners.map(([across, ahead]) => [x + across, y + up, z + ahead]);
    }),
    colour,
  );
const disc = outward((x, y, z, width, height, depth, colour, count = 10) => {
  const front = [],
    back = [];
  for (let index = 0; index < count; index++) {
    const angle = (index / count) * 2 * Math.PI;
    front.push([x + width * Math.cos(angle) * 0.86, y + height * Math.sin(angle) * 0.86, z + depth]);
    back.push([x + width * Math.cos(angle), y + height * Math.sin(angle), z]);
  }
  for (let index = 0; index < count; index++) {
    const next = (index + 1) % count;
    addTriangle([x, y, z + depth], front[next], front[index], colour);
    addTriangle(front[index], front[next], back[next], colour);
    addTriangle(front[index], back[next], back[index], colour);
  }
}); // a flat button facing forwards
const cone = outward((x, y, z, radius, height, colour, count = 5) => {
  for (let index = 0; index < count; index++) {
    const footAt = i => [x + radius * Math.cos((i / count) * 2 * Math.PI), y, z + radius * Math.sin((i / count) * 2 * Math.PI)];
    addTriangle(footAt(index), [x, y + height, z], footAt(index + 1), colour);
    addTriangle([x, y - radius * 0.5, z], footAt(index), footAt(index + 1), colour);
  }
});

const tube = (line, colour, count = 6) =>
  loft(
    line.map(([x, y, z, radius], i) => {
      const before = line[Math.max(0, i - 1)],
        after = line[Math.min(line.length - 1, i + 1)],
        way = [after[0] - before[0], after[1] - before[1], after[2] - before[2]],
        length = Math.hypot(...way) || 1,
        along = way.map(value => value / length),
        start = Math.abs(along[0]) < 0.8 ? [1, 0, 0] : [0, 0, 1],
        share = start[0] * along[0] + start[1] * along[1] + start[2] * along[2];
      let sideways = start.map((value, axis) => value - along[axis] * share);
      const size = Math.hypot(...sideways) || 1;
      sideways = sideways.map(value => value / size);
      const across = [
        along[1] * sideways[2] - along[2] * sideways[1],
        along[2] * sideways[0] - along[0] * sideways[2],
        along[0] * sideways[1] - along[1] * sideways[0],
      ];
      return Array.from({ length: count }, (_, index) => {
        const angle = ((index + 0.5) / count) * 2 * Math.PI,
          right = Math.cos(angle) * radius,
          over = Math.sin(angle) * radius;
        return [
          x + sideways[0] * right + across[0] * over,
          y + sideways[1] * right + across[1] * over,
          z + sideways[2] * right + across[2] * over,
        ];
      });
    }),
    colour,
  ); // round pieces along a bent line: [x, y, z, radius]
// A triangle that faces the way it is told to.
const facing = (first, second, third, towards, colour) => {
  const toSecond = second.map((value, i) => value - first[i]),
    toThird = third.map((value, i) => value - first[i]),
    normal = [
      toSecond[1] * toThird[2] - toSecond[2] * toThird[1],
      toSecond[2] * toThird[0] - toSecond[0] * toThird[2],
      toSecond[0] * toThird[1] - toSecond[1] * toThird[0],
    ];
  normal[0] * towards[0] + normal[1] * towards[1] + normal[2] * towards[2] < 0
    ? addTriangle(first, third, second, colour)
    : addTriangle(first, second, third, colour);
};

// The parts that make() builds with these pieces.
export const build = make => {
  const outer = parts;
  parts = [];
  make({ part, loft, ring, blob, box, disc, cone, tube, facing });
  const built = parts;
  parts = outer;
  return built;
};
