// Geometry of the arena files in data/arenas/. Units cm, X forward, Y right, Z up (left-handed).
const DEGREE = Math.PI / 180;
export function axes(rotation) {
  // pitch, yaw and roll in degrees -> the three directions of a turned piece
  const sinPitch = Math.sin(rotation.pitch * DEGREE),
    cosPitch = Math.cos(rotation.pitch * DEGREE),
    sinYaw = Math.sin(rotation.yaw * DEGREE),
    cosYaw = Math.cos(rotation.yaw * DEGREE),
    sinRoll = Math.sin(rotation.roll * DEGREE),
    cosRoll = Math.cos(rotation.roll * DEGREE);
  return [
    [cosPitch * cosYaw, cosPitch * sinYaw, sinPitch],
    [sinRoll * sinPitch * cosYaw - cosRoll * sinYaw, sinRoll * sinPitch * sinYaw + cosRoll * cosYaw, -sinRoll * cosPitch],
    [-(cosRoll * sinPitch * cosYaw + sinRoll * sinYaw), cosYaw * sinRoll - cosRoll * sinPitch * sinYaw, cosRoll * cosPitch],
  ];
}

export function polys(piece) {
  // local convex polygons
  const [halfX, halfY, halfZ] = [piece.size.x / 2, piece.size.y / 2, piece.size.z / 2];
  if (piece.shape === 'box') {
    const corner = (a, b, c) => [a * halfX, b * halfY, c * halfZ],
      faces = [];
    for (const side of [-1, 1]) {
      faces.push(
        [corner(side, -1, -1), corner(side, 1, -1), corner(side, 1, 1), corner(side, -1, 1)],
        [corner(-1, side, -1), corner(1, side, -1), corner(1, side, 1), corner(-1, side, 1)],
        [corner(-1, -1, side), corner(1, -1, side), corner(1, 1, side), corner(-1, 1, side)],
      );
    }
    return piece.faces === '-x' ? [faces[0]] : faces; // '-x' draws only the face on the piece's own -X side
  }
  const count = piece.sides,
    ringAt = height =>
      Array.from({ length: count }, (_, k) => [
        halfX * Math.cos((2 * Math.PI * k) / count),
        halfY * Math.sin((2 * Math.PI * k) / count),
        height,
      ]);
  const base = ringAt(-halfZ),
    polygons = [base];
  if (piece.shape === 'cone') for (let k = 0; k < count; k++) polygons.push([base[k], base[(k + 1) % count], [0, 0, halfZ]]);
  else if (piece.shape === 'cylinder') {
    const top = piece.top ?? 1,
      topRing = ringAt(halfZ).map(([x, y, z]) => [x * top, y * top, z]);
    polygons.push(topRing);
    for (let k = 0; k < count; k++) polygons.push([base[k], base[(k + 1) % count], topRing[(k + 1) % count], topRing[k]]);
  } else throw Error('unknown shape ' + piece.shape);
  return polygons;
}

const sub = (a, b) => a.map((x, i) => x - b[i]),
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const normalized = vector => {
  const length = Math.hypot(...vector);
  return vector.map(x => x / length);
};

export function worldPolys(piece) {
  if (piece.own) return piece.own; // a shape of its own, already in its place: [{ verts, normal, uv }]
  const turned = axes(piece.rotation),
    origin = [piece.location.x, piece.location.y, piece.location.z];
  const rot = vector => [0, 1, 2].map(i => vector[0] * turned[0][i] + vector[1] * turned[1][i] + vector[2] * turned[2][i]);
  return polys(piece).map(poly => {
    let normal = normalized(cross(sub(poly[1], poly[0]), sub(poly[2], poly[0])));
    if (dot(normal, poly[0]) < 0) normal = normal.map(x => -x); // outward (every primitive is convex about its origin)
    const horiz = Math.abs(normal[2]) > 0.9;
    const across = horiz ? [1, 0, 0] : normalized([-normal[1], normal[0], 0]),
      upward = horiz ? [0, 1, 0] : cross(normal, across);
    return {
      verts: poly.map(vertex => rot(vertex).map((x, i) => x + origin[i])),
      normal: rot(normal),
      uv: poly.map(vertex => [dot(vertex, across), dot(vertex, upward)]),
    };
  });
}
