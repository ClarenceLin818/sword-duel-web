// The Archer's bow, which bends as he draws it, the arrow in his hand, the arrows on their way, and those that stick in the ground for a
// while.
// Only for show: where an arrow is comes from the rules (ArcherSim in archer.js), the shape of the bow from archer-moves.js.
import { SPECIAL } from '../../../definitions/special-attacks.js';
import * as THREE from 'three';
import { BOW_SIZES, HEAVY, bowLine, arrowInHand, bossBones } from './archer-moves.js';
import { ARROW_FLIGHTS } from './archer.js';
import { FLIGHT_ENDINGS, spearPointAt } from '../../../engines/mob-abilities.js';
const clamp = x => Math.max(0, Math.min(1, x)),
  ease = x => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  },
  sub = (from, to) => from.map((value, i) => value - to[i]),
  unit = vector => {
    const length = Math.hypot(...vector) || 1;
    return vector.map(value => value / length);
  },
  cross = (first, second) => [
    first[1] * second[2] - first[2] * second[1],
    first[2] * second[0] - first[0] * second[2],
    first[0] * second[1] - first[1] * second[0],
  ];
const COLOURS = {
  lacquer: '#33242B',
  cane: '#E8D3A0',
  wrap: '#C8352E',
  tip: '#E9B44C',
  shaft: '#D9B277',
  head: '#C9D4DC',
  feather: '#FFFDF6',
  feather2: '#C8352E',
};
const SIDES = 6,
  DEEP = 0.16,
  STAY = 7,
  KEEP = 8; // STAY: seconds an arrow stands in the ground. KEEP: how many at once.

// An arrow along y, its point at 0 and its end at minus BOW_SIZES.arrow, big enough to be seen across an arena: [triangles, colours].
const ARROW = (() => {
  const positions = [],
    colours = [],
    tri = (first, second, third, col) => {
      positions.push(...first, ...second, ...third);
      colours.push(new THREE.Color(COLOURS[col]));
    },
    tube = (rows, col, count = 5) => {
      for (let i = 1; i < rows.length; i++)
        for (let index = 0; index < count; index++) {
          const pointAt = ([y, radius], corner) => [
              Math.cos((corner / count) * 2 * Math.PI) * radius,
              y,
              -Math.sin((corner / count) * 2 * Math.PI) * radius,
            ],
            first = pointAt(rows[i - 1], index),
            second = pointAt(rows[i - 1], index + 1),
            third = pointAt(rows[i], index + 1),
            fourth = pointAt(rows[i], index);
          tri(first, second, third, col);
          tri(first, third, fourth, col);
        }
    };
  tube(
    [
      [-BOW_SIZES.arrow, 0.001],
      [-BOW_SIZES.arrow, 0.013],
      [-0.09, 0.013],
    ],
    'shaft',
  );
  tube(
    [
      [-0.13, 0.018],
      [-0.1, 0.018],
    ],
    'wrap',
  );
  tube(
    [
      [-0.1, 0.012],
      [-0.085, 0.03],
      [0, 0.001],
    ],
    'head',
    4,
  );
  for (let index = 0; index < 3; index++) {
    const first = (index / 3) * 2 * Math.PI,
      at = (radius, y, side) => [Math.cos(first) * radius - Math.sin(first) * side, y, -Math.sin(first) * radius - Math.cos(first) * side],
      arrow = BOW_SIZES.arrow,
      thickness = 0.006,
      corner = [
        [0.01, -arrow + 0.04],
        [0.05, -arrow + 0.01],
        [0.05, -arrow + 0.15],
        [0.01, -arrow + 0.21],
      ],
      front = corner.map(([radius, y]) => at(radius, y, thickness)),
      back = corner.map(([radius, y]) => at(radius, y, -thickness)),
      col = index ? 'feather' : 'feather2';
    for (const [i, axis, last] of [
      [0, 1, 2],
      [0, 2, 3],
    ]) {
      tri(front[i], front[last], front[axis], col);
      tri(back[i], back[axis], back[last], col);
    }
  }
  return [positions, colours];
})();
const GOLD = SPECIAL.unparryable.yellow.color; // the charged arrow is a charged attack, see attack-types.js
const glowing = (color, opacity = 1, more = {}) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, ...more });

export class ArcherBow {
  static absolute = true;
  constructor(scene, view, giant) {
    this.giant = giant;
    this.view = view;
    this.stuck = [];
    this.up = new THREE.Vector3(0, 1, 0);
    // the bow: a tube round the points of bent, lacquered, with cane bindings and a red grip, and a dark outline like everything else
    const rings = (this.rings = 14),
      count = (rings - 1) * SIDES * 6,
      col = [];
    for (let i = 1; i < rings; i++) {
      const colour = new THREE.Color(
        COLOURS[i === 1 || i === rings - 1 ? 'tip' : i === 5 || i === 6 ? 'wrap' : i % 2 ? 'cane' : 'lacquer'],
      );
      for (let row = 0; row < SIDES * 6; row++) col.push(colour.r, colour.g, colour.b);
    }
    const geometry = (this.g = new THREE.BufferGeometry()),
      height = (this.h = new THREE.BufferGeometry());
    for (const x of [geometry, height]) x.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    this.paint = view.toon({ vertexColors: true }, giant.warn);
    const mesh = new THREE.Mesh(geometry, this.paint),
      ink = new THREE.Mesh(height, view.ink);
    mesh.castShadow = true;
    mesh.frustumCulled = ink.frustumCulled = false;
    giant.root.add(mesh, ink);
    this.strings = [0, 1].map(() => {
      const sin = new THREE.Mesh(new THREE.BoxGeometry(0.011, 1, 0.011), new THREE.MeshBasicMaterial({ color: '#FFFDF6' }));
      giant.root.add(sin);
      return sin;
    });
    this.held = this.arrow();
    giant.root.add(this.held);
    this.flying = this.arrow();
    scene.add(this.flying);
    this.rest = Array.from({ length: KEEP }, () => {
      const start = this.arrow();
      start.visible = false;
      scene.add(start);
      return start;
    });
    const tail = (width, long) => {
      const shot = new THREE.BufferGeometry();
      shot.setAttribute(
        'position',
        new THREE.Float32BufferAttribute([-width, 0, 0, width, 0, 0, 0, -long, 0, 0, 0, -width, 0, 0, width, 0, -long, 0], 3),
      );
      return shot;
    };
    this.streak = new THREE.Mesh(tail(0.03, 2.2), glowing('#fff1d6', 0.5, { side: THREE.DoubleSide }));
    this.flame = new THREE.Mesh(tail(0.085, 3.4), glowing(GOLD, 0.7, { side: THREE.DoubleSide }));
    this.flying.add(this.streak, this.flame);
    const cols = ['shaft', 'lacquer', 'feather'].map(third => view.toon({ color: COLOURS[third] }));
    this.chips = Array.from({ length: 8 }, (unused, i) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.1 + 0.04 * (i % 3)), cols[i % 3]);
      mesh.visible = false;
      scene.add(mesh);
      return { m: mesh, a: i * 2.4, v: 0.6 + ((i * 7) % 5) * 0.28, up: 0.6 + ((i * 5) % 7) * 0.32, spin: 5 + (i % 6), along: i / 7 };
    });
  }
  arrow() {
    const geometry = this.view.mesh(ARROW[0], ARROW[1], null, (this.shaft ??= this.view.toon({ vertexColors: true })), 0.008);
    return geometry;
  }
  hide() {
    this.flying.visible = false;
    for (const mesh of this.rest) mesh.visible = false;
    for (const chip of this.chips) chip.m.visible = false;
    this.stuck = [];
  }
  // Turns something that lies along y so that it goes from a to b, in his own space, where right is minus x.
  spans(mesh, start, end, thick) {
    const vector = new THREE.Vector3(-start[0], start[1], start[2]),
      offset = new THREE.Vector3(-end[0], end[1], end[2]).sub(vector),
      length = offset.length() || 1e-6;
    mesh.quaternion.setFromUnitVectors(this.up, offset.divideScalar(length));
    if (thick) {
      mesh.position.copy(vector).addScaledVector(offset, length / 2);
      mesh.scale.set(1, length, 1);
    } else mesh.position.copy(vector).addScaledVector(offset, length);
  }
  bend(pose, bones) {
    const { points, mid } = bowLine(pose, bones),
      array = this.g.attributes.position.array,
      outlines = this.h.attributes.position.array,
      side = bones.bow.x;
    let count = 0;
    const rows = [[], []];
    points.forEach((point, i) => {
      const direction = unit(sub(points[Math.min(points.length - 1, i + 1)], points[Math.max(0, i - 1)])),
        out = cross(side, direction),
        share = Math.abs(i - 5) / (i < 5 ? 5 : 8),
        radius = i === 5 ? 0.024 : 0.026 - 0.014 * share;
      [0, 0.012].forEach((fat, index) =>
        rows[index].push(
          Array.from({ length: SIDES }, (unused, index) => {
            const start = ((index + 0.5) / SIDES) * 2 * Math.PI,
              third = Math.cos(start) * (radius * 1.25 + fat),
              shot = Math.sin(start) * (radius + fat);
            return [
              -(point[0] + side[0] * third + out[0] * shot),
              point[1] + side[1] * third + out[1] * shot,
              point[2] + side[2] * third + out[2] * shot,
            ];
          }),
        ),
      );
    });
    [array, outlines].forEach((positions, index) => {
      count = 0;
      for (let i = 1; i < points.length; i++)
        for (let part = 0; part < SIDES; part++) {
          const next = (part + 1) % SIDES,
            ring = rows[index];
          for (const value of [ring[i - 1][part], ring[i - 1][next], ring[i][next], ring[i - 1][part], ring[i][next], ring[i][part]]) {
            positions[count++] = value[0];
            positions[count++] = value[1];
            positions[count++] = value[2];
          }
        }
    });
    this.g.attributes.position.needsUpdate = this.h.attributes.position.needsUpdate = true;
    this.g.computeVertexNormals();
    this.spans(this.strings[0], points[0], mid, true);
    this.spans(this.strings[1], mid, points.at(-1), true);
  }
  place(mesh, x, y, z, dir) {
    mesh.position.set(x, y, z);
    mesh.quaternion.setFromUnitVectors(this.up, dir);
  }
  draw(fighter, at, time) {
    const now = this.view.time,
      pose = this.giant.shown,
      bones = bossBones(pose);
    this.bend(pose, bones);
    const start = arrowInHand(pose, bones);
    this.held.visible = !!start;
    if (start) this.spans(this.held, start[0], start[1]);
    for (const chip of this.chips) chip.m.visible = false;
    this.flying.visible = false;
    if (fighter.spearTime >= 0) {
      const arrow = ARROW_FLIGHTS[fighter.spearIsCharged || 0],
        fly = fighter.spearTime + (fighter.spearEndTime < 0 ? Math.max(0, time - fighter.stateTime) * (fighter.state === 'attack') : 0),
        since = fighter.spearEndTime < 0 ? -1 : fighter.spearTime - fighter.spearEndTime,
        point = spearPointAt(fighter, fighter.spearEndTime >= 0 ? fighter.spearEndTime : fly, arrow),
        low = Math.cos(point.fall),
        dir = new THREE.Vector3(Math.sin(fighter.spearAngle) * low, -Math.sin(point.fall), Math.cos(fighter.spearAngle) * low).normalize(),
        first = this.last !== fighter.spearEndTime && since >= 0;
      this.last = fighter.spearEndTime;
      if (since < 0) {
        this.flying.visible = true;
        this.place(this.flying, point.x, point.y, point.z, dir);
        const share = clamp(fly / 0.06);
        this.streak.visible = !fighter.spearIsCharged;
        this.flame.visible = !!fighter.spearIsCharged;
        this.streak.scale.set(1, share, 1);
        this.flame.scale.set(1 + 0.2 * Math.sin(now * 50), share, 1);
      } else if (fighter.spearEnding === FLIGHT_ENDINGS.ground || fighter.spearEnding === FLIGHT_ENDINGS.edge) {
        if (first) {
          this.stuck.push({
            x: point.x + dir.x * DEEP,
            y: point.y + dir.y * DEEP,
            z: point.z + dir.z * DEEP,
            dir,
            at: now,
            turn: (this.stuck.length * 1.7) % 6,
          });
          if (this.stuck.length > KEEP) this.stuck.shift();
        }
      }
      // it breaks on whoever it strikes. Off a parry the pieces fly up
      else if (since < 0.5)
        for (const chip of this.chips) {
          const lift = fighter.spearEnding === FLIGHT_ENDINGS.parried ? 2.1 : 1;
          chip.m.visible = true;
          chip.m.position.set(
            point.x - dir.x * chip.along * 0.7 + Math.sin(chip.a) * chip.v * since,
            Math.max(this.view.floor(point.x, point.z) + 0.03, point.y + chip.up * lift * since - 4.9 * since * since),
            point.z - dir.z * chip.along * 0.7 + Math.cos(chip.a) * chip.v * since,
          );
          chip.m.rotation.set(chip.spin * since, fighter.spearAngle + chip.a * since, chip.spin * since * 0.7);
          chip.m.scale.setScalar(1 - clamp((since - 0.3) / 0.2));
        }
    }
    this.stuck = this.stuck.filter(sin => now - sin.at < STAY && now >= sin.at);
    this.rest.forEach((mesh, i) => {
      const sin = this.stuck[i];
      mesh.visible = !!sin;
      if (!sin) return;
      const age = now - sin.at,
        shake = Math.exp(-age / 0.1) * Math.sin(age * 85) * 0.09,
        fourth = sin.dir.clone();
      fourth.x += Math.cos(sin.turn) * shake;
      fourth.y += shake * 0.6;
      fourth.normalize();
      this.place(mesh, sin.x, sin.y, sin.z, fourth);
      mesh.scale.setScalar(1 - ease((age - STAY + 0.4) / 0.4));
    });
  }
}
