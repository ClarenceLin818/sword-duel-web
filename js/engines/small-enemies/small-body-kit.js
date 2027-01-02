// The pieces that bodies and weapons of a fighter's size are built from, as flat triangles on the fighters' own skeleton (pose.js).
// Centimetres in the resting pose: x to the left, y backwards, z up. Nothing is drawn here: a model is only a list of triangles and
// colours.
// A part is { bone, group, v, c }: v has nine numbers for each triangle, c its colour by name.

const parts = [];
let currentPart;
// Begins a new part: everything built after this belongs to it.
const part = (bone, group = 'body') => {
  currentPart = { bone, group, v: [], c: [] };
  parts.push(currentPart);
};

const subtract = (one, other) => one.map((value, axis) => value - other[axis]);
const cross = (one, other) => [
  one[1] * other[2] - one[2] * other[1],
  one[2] * other[0] - one[0] * other[2],
  one[0] * other[1] - one[1] * other[0],
];

const dot = (one, other) => one[0] * other[0] + one[1] * other[1] + one[2] * other[2];
const unit = vector => {
  const length = Math.hypot(...vector) || 1;
  return vector.map(value => value / length);
};

// One convex piece: its triangles are collected, and turned outwards from its middle.
const solid =
  make =>
  (...options) => {
    const triangles = [];
    make((...triangle) => triangles.push(triangle), ...options);
    const middle = [0, 0, 0];
    for (const triangle of triangles) {
      for (let corner = 0; corner < 3; corner++) {
        for (let axis = 0; axis < 3; axis++) middle[axis] += triangle[corner][axis] / triangles.length / 3;
      }
    }
    for (const [first, second, third, colour] of triangles) {
      const normal = cross(subtract(second, first), subtract(third, first));
      if (Math.hypot(...normal) < 1e-6) continue;
      const facesOut = dot(normal, subtract(first, middle)) >= 0;
      currentPart.v.push(...first, ...(facesOut ? second : third), ...(facesOut ? third : second));
      currentPart.c.push(colour);
    }
  };

// Rings of points one after the other, closed at both ends. colour: one for all of it, or a list with one for each stretch between two
// rings.
const loft = solid((addTriangle, rings, colour) => {
  const count = rings[0].length;
  const middleOf = points => [0, 1, 2].map(axis => points.reduce((sum, point) => sum + point[axis], 0) / count);
  const colourOf = index => (Array.isArray(colour) ? colour[Math.min(index, colour.length - 1)] : colour);
  for (let i = 1; i < rings.length; i++) {
    for (let side = 0; side < count; side++) {
      const next = (side + 1) % count;
      addTriangle(rings[i - 1][side], rings[i - 1][next], rings[i][next], colourOf(i - 1));
      addTriangle(rings[i - 1][side], rings[i][next], rings[i][side], colourOf(i - 1));
    }
  }
  const ends = [
    [rings[0], 0],
    [rings.at(-1), rings.length - 2],
  ];
  for (const [points, index] of ends) {
    for (let side = 0; side < count; side++) {
      addTriangle(middleOf(points), points[side], points[(side + 1) % count], colourOf(index));
    }
  }
});

// A level ring: half width, half depth, height, shifted to the left and forwards. square: how boxy, 0 is round.
const ring = (width, depth, height, left = 0, forward = 0, count = 10, square = 0.5) =>
  Array.from({ length: count }, (_, index) => {
    const angle = ((index + 0.5) / count) * 2 * Math.PI;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const swell = 1 / Math.max(Math.abs(cos), Math.abs(sin)) ** square;
    return [left + width * cos * swell, -(forward + depth * sin * swell), height];
  });

// A round body part: rows of [half width, half depth, height, shift forwards].
const blob = (rows, colour, left = 0, count = 10) =>
  loft(
    rows.map(([width, depth, height, forward = 0]) => ring(width, depth, height, left, forward, count)),
    colour,
  );

// A block with soft edges, given by its middle and half its sizes.
const box = (x, forward, z, width, depth, height, colour, soft = 0.25) => {
  const edge = Math.min(width, depth, height) * soft;
  loft(
    [
      ring(width - edge, depth - edge, z - height, x, forward, 8, 0.8),
      ring(width, depth, z - height + edge, x, forward, 8, 0.8),
      ring(width, depth, z + height - edge, x, forward, 8, 0.8),
      ring(width - edge, depth - edge, z + height, x, forward, 8, 0.8),
    ],
    colour,
  );
};

// Round pieces along a line between two points: rows of [how far along, radius]. flat: how thick across, as a share of the radius.
const limb = (from, to, rows, colour, count = 8, flat = 1) => {
  const along = unit(subtract(to, from));
  const sideways = unit(cross(along, Math.abs(along[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const across = cross(along, sideways);
  loft(
    rows.map(([share, radius]) =>
      Array.from({ length: count }, (_, index) => {
        const angle = ((index + 0.5) / count) * 2 * Math.PI;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius * flat;
        return from.map((value, axis) => value + (to[axis] - value) * share + sideways[axis] * x + across[axis] * y);
      }),
    ),
    colour,
  );
};

// A flat button facing forwards.
const DISC_RINGS = [
  [1, 0],
  [1, 0.35],
  [0.82, 1],
];

const disc = (x, forward, z, width, height, depth, colour, count = 12) =>
  loft(
    DISC_RINGS.map(([size, out]) =>
      Array.from({ length: count }, (_, index) => {
        const angle = ((index + 0.5) / count) * 2 * Math.PI;
        return [x + width * size * Math.cos(angle), -(forward + depth * out), z + height * size * Math.sin(angle)];
      }),
    ),
    colour,
  );

// Gives back the parts that make() builds, and keeps none of them.
const drawn = make => {
  const before = parts.length;
  make();
  return parts.splice(before);
};

export const modelKit = { part, parts, loft, ring, blob, box, limb, disc, drawn };
