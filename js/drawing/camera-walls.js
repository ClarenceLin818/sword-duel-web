// Keeps the camera out of everything that is drawn, in every arena and level: asked for by Clarence, "make it so the camera does not
// clip/see-through anything".
// It needs no list of walls. It takes the triangles of the scenery itself, so whatever is drawn stops the camera, and nothing has to be
// left out of the picture.
//
// A ball goes from the player's chest up to the head, from there to the shoulder and then back to where the camera wants to be, and stops
// at the first thing it touches.
// Where there is little room behind the player, the camera goes up and looks over them. Four kinds of scenery:
//   solid  everything that is at least CAMERA_RULES.thin wide: stops the ball.
//   thin   posts, ropes, wire, and things no bigger than CAMERA_RULES.small, such as crates and bushes: the camera may look past them, but
//   is never
//   inside one, and never where they hide the player.
//   moves  a THREE.Group with userData.moves: gates, doors, a bridge. It counts where it is now, and not at all while it is invisible.
//   air    userData.air, flames, water's edge, sky, and everything transparent: doesn't count.
import { Matrix4 } from 'three';
// ball: metres; the corners of the picture's near plane are .14 from the camera. crowd: how high the crowd hops
export const CAMERA_RULES = { ball: 0.2, thin: 0.45, small: 2.3, post: 0.16, lift: 0.27, tilt: 0.26, out: 5, body: 0.52, crowd: 0.35 };
const dot = (ax, ay, az, bx, by, bz) => ax * bx + ay * by + az * bz,
  clamp = (x, lowest, highest) => Math.min(highest, Math.max(lowest, x)),
  easeInOut = share => share * share * (3 - 2 * share);

// How far along the direction d (length 1) from the point o until it is radius away from the segment a to b, or Infinity. From inside:
// Infinity.
export function rayToCapsule(ox, oy, oz, dx, dy, dz, ax, ay, az, bx, by, bz, radius) {
  const ux = bx - ax,
    uy = by - ay,
    uz = bz - az,
    mx = ox - ax,
    my = oy - ay,
    mz = oz - az,
    uu = dot(ux, uy, uz, ux, uy, uz),
    ud = dot(ux, uy, uz, dx, dy, dz),
    um = dot(ux, uy, uz, mx, my, mz),
    md = dot(mx, my, mz, dx, dy, dz),
    mm = dot(mx, my, mz, mx, my, mz),
    a = uu - ud * ud,
    b = uu * md - um * ud,
    c = uu * mm - um * um - radius * radius * uu;
  if (a > 1e-9 * uu) {
    const root = b * b - a * c;
    if (root < 0) return Infinity;
    const distance = (-b - Math.sqrt(root)) / a,
      along = um + distance * ud;
    if (along > 0 && along < uu) return distance >= 0 ? distance : Infinity;
  }
  let best = Infinity;
  for (const end of [0, 1]) {
    const px = mx - end * ux,
      py = my - end * uy,
      pz = mz - end * uz,
      towards = dot(px, py, pz, dx, dy, dz),
      root = towards * towards - dot(px, py, pz, px, py, pz) + radius * radius;
    if (root >= 0) {
      const distance = -towards - Math.sqrt(root);
      if (distance >= 0 && distance < best) best = distance;
    }
  }
  return best;
}

const nearestPoint = [0, 0, 0]; // the point of the triangle corners[i..i+8] nearest to x, y, z
function nearest(corners, i, x, y, z) {
  const ax = corners[i],
    ay = corners[i + 1],
    az = corners[i + 2],
    abx = corners[i + 3] - ax,
    aby = corners[i + 4] - ay,
    abz = corners[i + 5] - az,
    acx = corners[i + 6] - ax,
    acy = corners[i + 7] - ay,
    acz = corners[i + 8] - az,
    apx = x - ax,
    apy = y - ay,
    apz = z - az,
    put = (v, w) => {
      nearestPoint[0] = ax + abx * v + acx * w;
      nearestPoint[1] = ay + aby * v + acy * w;
      nearestPoint[2] = az + abz * v + acz * w;
    };
  const d1 = dot(abx, aby, abz, apx, apy, apz),
    d2 = dot(acx, acy, acz, apx, apy, apz);
  if (d1 <= 0 && d2 <= 0) return put(0, 0);
  const ab = dot(abx, aby, abz, abx, aby, abz),
    ac = dot(acx, acy, acz, acx, acy, acz),
    bc = dot(abx, aby, abz, acx, acy, acz),
    d3 = d1 - ab,
    d4 = d2 - bc;
  if (d3 >= 0 && d4 <= d3) return put(1, 0);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return put(d1 / (d1 - d3 || 1), 0);
  const d5 = d1 - bc,
    d6 = d2 - ac;
  if (d6 >= 0 && d5 <= d6) return put(0, 1);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return put(0, d2 / (d2 - d6 || 1));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6) || 1);
    return put(1 - w, w);
  }
  const n = 1 / (va + vb + vc);
  put(vb * n, vc * n);
}

// Triangles, nine numbers each, sorted into a tree of boxes.
export class TriangleTree {
  constructor(corners) {
    const count = corners.length / 9,
      order = new Uint32Array(count),
      middles = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      order[i] = i;
      for (let j = 0; j < 3; j++) middles[i * 3 + j] = (corners[i * 9 + j] + corners[i * 9 + j + 3] + corners[i * 9 + j + 6]) / 3;
    }
    this.box = [];
    this.kids = [];
    this.size = count; // a box: six numbers. kids: [left, right] or [-1-first, how many]
    const make = (from, to) => {
      const index = this.kids.length / 2,
        low = [1e9, 1e9, 1e9],
        high = [-1e9, -1e9, -1e9],
        middleLow = [1e9, 1e9, 1e9],
        middleHigh = [-1e9, -1e9, -1e9];
      this.kids.push(0, 0);
      for (let i = from; i < to; i++) {
        const triangle = order[i];
        for (let j = 0; j < 3; j++) {
          for (let offset = j; offset < 9; offset += 3) {
            const value = corners[triangle * 9 + offset];
            if (value < low[j]) low[j] = value;
            if (value > high[j]) high[j] = value;
          }
          const middle = middles[triangle * 3 + j];
          if (middle < middleLow[j]) middleLow[j] = middle;
          if (middle > middleHigh[j]) middleHigh[j] = middle;
        }
      }
      this.box.push(...low, ...high);
      const axis = [0, 1, 2].reduce((x, y) => (middleHigh[y] - middleLow[y] > middleHigh[x] - middleLow[x] ? y : x));
      if (to - from <= 4 || middleHigh[axis] - middleLow[axis] < 1e-6) {
        this.kids[index * 2] = -1 - from;
        this.kids[index * 2 + 1] = to - from;
        return index;
      }
      const cut = (middleLow[axis] + middleHigh[axis]) / 2;
      let i = from,
        end = to;
      while (i < end)
        if (middles[order[i] * 3 + axis] < cut) i++;
        else {
          end--;
          const swapped = order[i];
          order[i] = order[end];
          order[end] = swapped;
        }
      if (i === from || i === to) i = (from + to) >> 1;
      const left = make(from, i),
        right = make(i, to);
      this.kids[index * 2] = left;
      this.kids[index * 2 + 1] = right;
      return index;
    };
    if (count) make(0, count);
    this.box = new Float32Array(this.box);
    this.kids = new Int32Array(this.kids);
    this.corners = new Float32Array(corners.length);
    for (let i = 0; i < count; i++) for (let j = 0; j < 9; j++) this.corners[i * 9 + j] = corners[order[i] * 9 + j];
    this.stack = new Int32Array(128);
  }
  // How far a ball gets from the point o along the direction d (length 1), at most longest. Whatever it touches already only stops it from
  // going further
  // in.
  sweep(ox, oy, oz, dx, dy, dz, longest, radius) {
    if (!this.size) return longest;
    const { box: boxes, kids, stack } = this;
    let waiting = 1,
      best = longest;
    stack[0] = 0;
    while (waiting) {
      const box = stack[--waiting],
        start = box * 6;
      let enter = 0,
        leave = best;
      {
        const from = [ox, oy, oz],
          direction = [dx, dy, dz];
        for (let axis = 0; axis < 3 && enter <= leave; axis++) {
          const low = boxes[start + axis] - radius - 1e-4,
            high = boxes[start + axis + 3] + radius + 1e-4;
          if (Math.abs(direction[axis]) < 1e-9) {
            if (from[axis] < low || from[axis] > high) leave = -1;
          } else {
            const first = (low - from[axis]) / direction[axis],
              second = (high - from[axis]) / direction[axis];
            enter = Math.max(enter, Math.min(first, second));
            leave = Math.min(leave, Math.max(first, second));
          }
        }
      }
      if (enter > leave) continue;
      const left = kids[box * 2];
      if (left >= 0) {
        stack[waiting++] = left;
        stack[waiting++] = kids[box * 2 + 1];
        continue;
      }
      for (let i = -1 - left, end = i + kids[box * 2 + 1]; i < end; i++) {
        const distance = this.tri(i * 9, ox, oy, oz, dx, dy, dz, radius);
        if (distance < best) best = distance;
        if (best <= 0) return 0;
      }
    }
    return best;
  }
  tri(i, ox, oy, oz, dx, dy, dz, radius) {
    const corners = this.corners,
      ax = corners[i],
      ay = corners[i + 1],
      az = corners[i + 2],
      bx = corners[i + 3],
      by = corners[i + 4],
      bz = corners[i + 5],
      cx = corners[i + 6],
      cy = corners[i + 7],
      cz = corners[i + 8],
      ux = bx - ax,
      uy = by - ay,
      uz = bz - az,
      vx = cx - ax,
      vy = cy - ay,
      vz = cz - az;
    let nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    const length = Math.hypot(nx, ny, nz);
    if (length < 1e-10) return Infinity;
    nx /= length;
    ny /= length;
    nz /= length;
    let off = dot(nx, ny, nz, ox - ax, oy - ay, oz - az);
    if (off < 0) {
      off = -off;
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    const approach = dot(nx, ny, nz, dx, dy, dz);
    if (off < radius) {
      nearest(corners, i, ox, oy, oz);
      const x = ox - nearestPoint[0],
        y = oy - nearestPoint[1],
        z = oz - nearestPoint[2];
      if (x * x + y * y + z * z < radius * radius) return dot(x, y, z, dx, dy, dz) >= -1e-6 ? Infinity : 0;
    } else {
      if (approach >= -1e-9) return Infinity;
      const distance = (radius - off) / approach,
        x = ox + dx * distance - nx * radius - ax,
        y = oy + dy * distance - ny * radius - ay,
        z = oz + dz * distance - nz * radius - az,
        uu = dot(ux, uy, uz, ux, uy, uz),
        uv = dot(ux, uy, uz, vx, vy, vz),
        vv = dot(vx, vy, vz, vx, vy, vz),
        pu = dot(x, y, z, ux, uy, uz),
        pv = dot(x, y, z, vx, vy, vz),
        determinant = uu * vv - uv * uv,
        shareU = (vv * pu - uv * pv) / determinant,
        shareV = (uu * pv - uv * pu) / determinant;
      if (shareU >= 0 && shareV >= 0 && shareU + shareV <= 1) return distance;
      if (!radius) return Infinity;
    }
    return Math.min(
      rayToCapsule(ox, oy, oz, dx, dy, dz, ax, ay, az, bx, by, bz, radius),
      rayToCapsule(ox, oy, oz, dx, dy, dz, bx, by, bz, cx, cy, cz, radius),
      rayToCapsule(ox, oy, oz, dx, dy, dz, cx, cy, cz, ax, ay, az, radius),
    );
  }
  // Is anything nearer than radius? Then the nearest point of it is in place.
  touches(x, y, z, radius, place) {
    let found = false;
    if (!this.size) return false;
    const { box: boxes, kids, stack, corners } = this;
    let waiting = 1;
    stack[0] = 0;
    while (waiting) {
      const box = stack[--waiting],
        start = box * 6;
      if (
        x < boxes[start] - radius ||
        y < boxes[start + 1] - radius ||
        z < boxes[start + 2] - radius ||
        x > boxes[start + 3] + radius ||
        y > boxes[start + 4] + radius ||
        z > boxes[start + 5] + radius
      )
        continue;
      const left = kids[box * 2];
      if (left >= 0) {
        stack[waiting++] = left;
        stack[waiting++] = kids[box * 2 + 1];
        continue;
      }
      for (let i = -1 - left, end = i + kids[box * 2 + 1]; i < end; i++) {
        nearest(corners, i * 9, x, y, z);
        const squared = (x - nearestPoint[0]) ** 2 + (y - nearestPoint[1]) ** 2 + (z - nearestPoint[2]) ** 2;
        if (squared < radius * radius) {
          if (!place) return true;
          found = true;
          radius = Math.sqrt(squared);
          place[0] = nearestPoint[0];
          place[1] = nearestPoint[1];
          place[2] = nearestPoint[2];
        }
      }
    }
    return found;
  }
}

// A piece of an arena file: is it thin? By the middle one of its three sizes, or because it is small all round.
export const isThinPiece = piece => {
  if (piece.motion?.kind === 'sway') return true;
  if (piece.crowd || !piece.size) return false;
  const [, middle, largest] = [piece.size.x, piece.size.y, piece.size.z].map(Math.abs).sort((x, y) => x - y);
  return middle < CAMERA_RULES.thin * 100 || largest < CAMERA_RULES.small * 100;
};

// The triangles of everything in a group that counts, as it stands now: [solid, thin]. moving: finds the groups with userData.moves, which
// are left out.
// A mesh can say which of its triangles are thin: userData.thin, true or one number per triangle.
function gather(root, moving, into) {
  const lists = [[], []],
    matrix = new Matrix4(),
    vertex = [0, 0, 0];
  const walk = object => {
    if (object.userData.moves && object !== root) return moving?.push(object);
    if (!object.visible || object.userData.air || object.renderOrder === -1) return;
    if (object.isMesh && object.material.side !== 1 && !object.material.transparent) {
      const geometry = object.geometry,
        positions = geometry.attributes.position,
        index = geometry.index,
        thin = object.userData.thin,
        hop = object.userData.hops || 0,
        count = (index ? index.count : positions.count) / 3,
        elements = (into ? matrix.multiplyMatrices(into, object.matrixWorld) : object.matrixWorld).elements;
      const from = index ? 0 : geometry.drawRange.start / 3,
        to = Math.min(count, index ? count : from + geometry.drawRange.count / 3);
      for (let i = from; i < to; i++) {
        const list = lists[thin === true || thin?.[i] ? 1 : 0];
        for (let j = 0; j < 3; j++) {
          const k = index ? index.getX(i * 3 + j) : i * 3 + j;
          vertex[0] = positions.getX(k);
          vertex[1] = positions.getY(k);
          vertex[2] = positions.getZ(k);
          for (let row = 0; row < 3; row++)
            list.push(
              elements[row] * vertex[0] +
                elements[row + 4] * vertex[1] +
                elements[row + 8] * vertex[2] +
                elements[row + 12] +
                (row === 1 ? hop : 0),
            );
        }
      }
    }
    for (const child of object.children) walk(child);
  };
  walk(root);
  return lists.map(list => new TriangleTree(list));
}

export class CameraWalls {
  // group: the whole scenery, as it is drawn.
  constructor(group) {
    group.updateMatrixWorld(true);
    const moving = [];
    this.still = gather(group, moving);
    this.moving = [];
    for (const thing of moving) this.add(thing);
    this.reset();
  }
  // A thing that moves as a whole, without changing its size.
  add(thing) {
    const shown = thing.visible;
    thing.visible = true;
    thing.updateMatrixWorld(true);
    const frame = thing.matrixWorld.clone();
    this.moving.push({ group: thing, frame, shells: gather(thing, null, this.rigid(frame).invert()) });
    thing.visible = shown;
  }
  rigid(matrix) {
    const result = matrix.clone(),
      scale = Math.hypot(result.elements[0], result.elements[1], result.elements[2]) || 1;
    for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) result.elements[i] /= scale;
    return result;
  }
  reset() {
    this.backShare = this.straightShare = 1;
    this.sideShare = 1;
    this.up = 0;
    this.fresh = true;
  }
  // Once for each frame, before place(): where the moving things are now.
  settle() {
    for (const thing of this.moving) {
      thing.on = true;
      for (let object = thing.group; object; object = object.parent) if (!object.visible) thing.on = false;
      if (thing.on) {
        thing.group.updateWorldMatrix(true, false);
        thing.to = this.rigid(thing.group.matrixWorld).invert().elements;
      }
    }
  }
  each(which, x, y, z, dx, dy, dz, run) {
    run(this.still[which], x, y, z, dx, dy, dz);
    for (const thing of this.moving)
      if (thing.on && thing.shells[which].size) {
        const toThing = thing.to;
        run(
          thing.shells[which],
          toThing[0] * x + toThing[4] * y + toThing[8] * z + toThing[12],
          toThing[1] * x + toThing[5] * y + toThing[9] * z + toThing[13],
          toThing[2] * x + toThing[6] * y + toThing[10] * z + toThing[14],
          toThing[0] * dx + toThing[4] * dy + toThing[8] * dz,
          toThing[1] * dx + toThing[5] * dy + toThing[9] * dz,
          toThing[2] * dx + toThing[6] * dy + toThing[10] * dz,
        );
      }
  }
  // How far a ball gets from a point in a direction (length 1). bodies: { x, y, z, r, tall, big }, upright, of which only the big ones stop
  // it.
  reach(from, direction, longest, radius = CAMERA_RULES.ball, bodies = [], which = 0) {
    let distance = longest;
    this.each(which, ...from, ...direction, (shell, ...args) => {
      distance = shell.sweep(...args, distance, radius);
    });
    for (const body of bodies) if (body.big) distance = Math.min(distance, this.past(body, from, direction, radius));
    return Math.max(0, distance);
  }
  // The nearest place to point where the ball touches nothing solid: somebody close to a leaning post can have it at their head.
  clear(point) {
    point = [...point];
    const touched = [0, 0, 0];
    for (let tries = 0; tries < 4; tries++) {
      let hit = false;
      for (const [thing, shell] of [
        [null, this.still[0]],
        ...this.moving.filter(thing => thing.on).map(thing => [thing, thing.shells[0]]),
      ]) {
        let local = point;
        const toThing = thing?.to;
        if (toThing)
          local = [0, 1, 2].map(i => toThing[i] * point[0] + toThing[i + 4] * point[1] + toThing[i + 8] * point[2] + toThing[i + 12]);
        if (!shell.touches(...local, CAMERA_RULES.ball, touched)) continue;
        let away = local.map((value, i) => value - touched[i]);
        const length = Math.hypot(...away);
        if (length < 1e-4) continue;
        if (toThing) away = [0, 1, 2].map(i => toThing[i * 4] * away[0] + toThing[i * 4 + 1] * away[1] + toThing[i * 4 + 2] * away[2]);
        point = point.map((value, i) => value + (away[i] / length) * (CAMERA_RULES.ball + 0.004 - length));
        hit = true;
      }
      if (!hit) break;
    }
    return point;
  }
  past(body, from, direction, radius) {
    const reach = body.r + radius,
      low = body.y + body.r,
      high = Math.max(low + 0.01, body.y + body.tall - body.r),
      y = clamp(from[1], low, high);
    return Math.hypot(from[0] - body.x, from[1] - y, from[2] - body.z) < reach
      ? Infinity
      : rayToCapsule(...from, ...direction, body.x, low, body.z, body.x, high, body.z, reach);
  }
  // Is the camera inside something thin here, or inside somebody?
  inside(point, bodies) {
    let yes = false;
    this.each(1, ...point, 0, 0, 0, (shell, x, y, z) => {
      yes ||= shell.touches(x, y, z, CAMERA_RULES.post);
    });
    return (
      yes ||
      bodies.some(
        body =>
          Math.hypot(
            point[0] - body.x,
            point[1] - clamp(point[1], body.y + body.r, Math.max(body.y + body.r, body.y + body.tall - body.r)),
            point[2] - body.z,
          ) <
          body.r + CAMERA_RULES.post,
      )
    );
  }
  // Does one straight line lead from one point to the other? thin: through thin things too.
  sees(from, to, thin) {
    const direction = to.map((value, i) => value - from[i]),
      length = Math.hypot(...direction);
    if (length < 0.01) return true;
    direction.forEach((value, i) => (direction[i] = value / length));
    return (
      this.reach(from, direction, length, 0) >= length - 0.001 && (!thin || this.reach(from, direction, length, 0, [], 1) >= length - 0.001)
    );
  }
  // The camera of one frame. chest and head: points of the player that are always in the open. knees: down to there the player should be
  // seen. look: the point the camera turns about, near the head. dir, pitch: which way it looks.
  // long, side: how far back and how far to the right of look it wants to be. bodies: everybody else who can be seen.
  // Comes back with at: [x, y, z], side: how much of the way to the right it got, 0 to 1, or less than 0 on the left, tilt: how much
  // further down it looks, in radians.
  place({ chest, head, knees = chest, look, dir, pitch, long, side, bodies = [], dt: deltaSeconds = 0, snap }) {
    this.settle();
    if (snap) this.fresh = true;
    const fresh = this.fresh,
      ball = CAMERA_RULES.ball,
      right = [-Math.cos(dir), 0, Math.sin(dir)],
      back = [-Math.sin(dir) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(dir) * Math.cos(pitch)],
      step = (point, direction, distance) => [
        point[0] + direction[0] * distance,
        point[1] + direction[1] * distance,
        point[2] + direction[2] * distance,
      ];
    const way = (from, to, radius = ball) => {
        const direction = to.map((value, i) => value - from[i]),
          length = Math.hypot(...direction);
        if (length < 1e-4) return from;
        direction.forEach((value, i) => (direction[i] = value / length));
        return step(from, direction, this.reach(from, direction, length, radius));
      },
      origin = this.clear(way(way(this.clear(chest), head), look)),
      left = right.map(value => -value),
      wantedSide = side;
    // How far to the side leaves the most room behind? Less than all of it only where that is clearly better, as beside a wall or in a
    // doorway, and the left side only where the right one has next to nothing.
    const most = [this.reach(origin, right, wantedSide, ball)];
    let pick = 0,
      room = 0,
      score = -1,
      shown = true;
    for (const share of [1, 0.7, 0.4, 0.15, -0.5, -1]) {
      if (share < 0 && score > 0.45) break;
      if (share < 0) most[1] ??= this.reach(origin, left, wantedSide, ball);
      const offset = share < 0 ? -Math.min(most[1], -wantedSide * share) : Math.min(most[0], wantedSide * share),
        point = step(origin, right, offset),
        distance = this.reach(point, back, long, ball, bodies),
        points =
          (distance / long) * (this.sees(origin, step(point, back, distance)) ? 1 : 0.4) +
          0.28 * (wantedSide ? Math.abs(offset) / wantedSide : 0) -
          (share < 0 ? 0.1 : 0) +
          (Math.abs(offset - this.sideShare * wantedSide) < 0.3 * wantedSide + 0.01 ? 0.04 : 0);
      if (points > score) {
        score = points;
        pick = offset;
        room = distance / long;
        shown = this.sees(knees, step(point, back, distance));
      }
    }
    const slow = rate => (fresh ? 1 : 1 - Math.exp(-deltaSeconds * rate));
    this.sideShare += ((wantedSide ? pick / wantedSide : 1) - this.sideShare) * slow(7);
    // Little room, or a low wall in front of the player: over it. The higher point has a way back of its own.
    const want = shown ? easeInOut(clamp((0.72 - room) / 0.6, 0, 1)) : 1;
    this.up += (want - this.up) * slow(6);
    const lift = long * CAMERA_RULES.lift * this.up,
      raised = lift > 0.001 ? step(origin, [0, 1, 0], this.reach(origin, [0, 1, 0], lift, ball)) : origin,
      aside = wanted => {
        const offset = this.reach(raised, wanted < 0 ? left : right, Math.abs(wanted), ball) * (wanted < 0 ? -1 : 1),
          point = step(raised, right, offset);
        return { offset, point, far: this.reach(point, back, long, ball, bodies) };
      };
    let { offset, point, far } = aside(this.sideShare * wantedSide);
    if (!this.sees(origin, step(point, back, far)) || (pick / (wantedSide || 1) - this.sideShare && far < 0.3 * long && room > 0.6)) {
      const better = aside(pick);
      if (better.far > far && this.sees(origin, step(better.point, back, better.far))) ({ offset, point, far } = better);
    }
    if (wantedSide) this.sideShare = offset / wantedSide; // at once to a better side, where the way there would lead behind a corner
    for (let i = 0; i < 14 && far > 0.02 && !this.sees(origin, step(point, back, far)); i++) far *= 0.8; // not round a corner
    let share = Math.min(far / long, this.backShare + (far / long - this.backShare) * slow(CAMERA_RULES.out)),
      distance = share * long;
    // Past a post or a rope in one go, and never behind a fence that hides the player.
    if (this.inside(step(point, back, distance), bodies)) {
      let before = distance,
        after = distance;
      while (before > 0 && this.inside(step(point, back, before), bodies)) before -= 0.06;
      while (after <= far && this.inside(step(point, back, after), bodies)) after += 0.06;
      distance = after <= far && (after - distance < distance - before || far - distance > 0.8) ? after : Math.max(0, before);
    }
    if (
      [-0.32, 0, 0.32].every(
        shoulder => !this.sees(step(step(point, back, distance), right, shoulder * 0.3), step(origin, right, shoulder), true),
      )
    ) {
      const camera = step(point, back, distance),
        direction = camera.map((value, i) => value - origin[i]),
        length = Math.hypot(...direction);
      if (length > 0.05) {
        const reached = this.reach(
          origin,
          direction.map(value => value / length),
          length,
          ball,
          [],
          1,
        );
        distance = Math.min(distance, Math.max(0, (distance * (reached - 0.05)) / length));
        while (distance > 0 && this.inside(step(point, back, distance), bodies)) distance = Math.max(0, distance - 0.06);
      }
    }
    let eye = step(point, back, distance);
    for (let tried = offset; distance <= 0 && Math.abs(tried) > 0.05 && this.inside(eye, bodies);) {
      tried *= 0.8;
      eye = step(raised, right, tried);
    }
    this.backShare = distance / long;
    this.fresh = false;
    return {
      at: eye,
      side: wantedSide ? offset / wantedSide : 1,
      tilt: -CAMERA_RULES.tilt * this.up * clamp(lift ? (raised[1] - origin[1]) / lift : 1, 0, 1),
    };
  }
  // Straight from the head to a place that somebody else has chosen, as while the player is held or flies. from: metres to leave out at
  // first.
  straight(origin, to, deltaSeconds, snap, from = 0) {
    this.settle();
    const direction = to.map((value, i) => value - origin[i]),
      length = Math.hypot(...direction) || 1;
    direction.forEach((value, i) => (direction[i] = value / length));
    const skipped = Math.min(from, length),
      share =
        (skipped +
          this.reach(
            origin.map((value, i) => value + direction[i] * skipped),
            direction,
            length - skipped,
          )) /
        length;
    this.straightShare = Math.min(
      share,
      snap ? share : this.straightShare + (share - this.straightShare) * (1 - Math.exp(-deltaSeconds * CAMERA_RULES.out)),
    );
    return origin.map((value, i) => value + direction[i] * length * this.straightShare);
  }
}
