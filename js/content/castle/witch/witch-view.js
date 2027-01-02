// What bends, flies and smokes about the Mountain Witch: her kimono and long hair, the smoke she changes in, her knives, the flask and its
// clouds.
// Only for show: where everything is comes from the rules (witch.js), the shape of the kimono from witch-moves.js.
import * as THREE from 'three';
import { BODY_SIZES, ROBE_SHAPE, MAUL_TIMES, BODY_SCALE, WITCH_THROWS, WITCH_CLIPS, robePoints, bossBones } from './witch-moves.js';
import { PAINT_COLORS, OLD_CLOTHES_PAINT } from './witch-model.js';
import { FLASK_FLIGHT, KNIFE_ENDINGS, knifeAt, flaskAt, cloudRadius } from './witch.js';
const clamp = x => Math.max(0, Math.min(1, x)),
  ease = x => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  },
  GREEN = '#7ED348',
  BURST = WITCH_CLIPS.ignite.burst;
// Is she the old one at this moment?
export const isOldWitch = (fighter, time = fighter.stateTime) => fighter.enraged && (fighter.state !== 'ignite' || time > BURST);
const buffer = (count, colours) => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  if (colours) geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  return geometry;
};
const plain = (color, opacity = 1, more = {}) =>
  new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1, ...more });
const triangles = points => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.computeVertexNormals();
  return geometry;
};
const turned = (rings, count) => {
  const points = [],
    pointAt = ([radius, y], index) => [
      radius * Math.cos((index / count) * 2 * Math.PI),
      y,
      radius * Math.sin((index / count) * 2 * Math.PI),
    ];
  for (let i = 1; i < rings.length; i++)
    for (let index = 0; index < count; index++) {
      const point = pointAt(rings[i - 1], index),
        bones = pointAt(rings[i - 1], index + 1),
        colour = pointAt(rings[i], index + 1),
        corner = pointAt(rings[i], index);
      points.push(...point, ...colour, ...bones, ...point, ...corner, ...colour);
    }
  return triangles(points);
}; // a shape turned round the upright line: [how wide, how high]

// Her kimono below the sash, drawn anew every frame with a dark outline: long when she is young, rags when she is old.
class Skirt {
  constructor(giant, view, old) {
    this.giant = giant;
    this.old = old;
    this.lag = [0, 0];
    const round = ROBE_SHAPE.round,
      rows = ROBE_SHAPE[old ? 'old' : 'young'].rows,
      rings = rows.length - 1,
      count = round * rings * 6,
      col = [],
      points = { ...PAINT_COLORS, ...(old ? OLD_CLOTHES_PAINT : {}) };
    for (let i = 0; i < rings; i++)
      for (let index = 0; index < round; index++) {
        const flower = !old && i >= 2 && i < 5 && (i * 5 + index * 3) % 13 === 0,
          colour = new THREE.Color(
            flower ? '#C9364B' : points[i === rings - 1 ? 'gold' : index < 2 ? 'cream' : index % 2 ? 'deep' : 'deep2'],
          );
        for (let row = 0; row < 6; row++) col.push(colour.r, colour.g, colour.b);
      }
    this.g = buffer(count, col);
    this.h = buffer(count);
    const mesh = new THREE.Mesh(this.g, view.toon({ vertexColors: true, side: THREE.DoubleSide }, giant.hit)),
      ink = new THREE.Mesh(this.h, view.ink);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = ink.frustumCulled = false;
    this.both = [mesh, ink];
    giant.root.add(mesh, ink);
  }
  draw(fighter, dt, on) {
    for (const mesh of this.both) mesh.visible = on;
    if (!on) return;
    const sin = Math.sin(fighter.facing),
      cos = Math.cos(fighter.facing),
      scale = 1 - Math.exp(-dt / 0.09),
      dash = fighter.state === 'attack' && fighter.move === 'flit' ? 5 : 0,
      acrossX = fighter.velocityX + Math.sin(fighter.dashAngle) * dash,
      acrossZ = fighter.velocityZ + Math.cos(fighter.dashAngle) * dash,
      to = [-0.042 * (acrossZ * sin - acrossX * cos), -0.042 * (acrossX * sin + acrossZ * cos)];
    this.lag = this.lag.map((value, i) => value + (Math.max(-0.22, Math.min(0.22, to[i])) - value) * scale);
    const body = BODY_SCALE,
      rows = robePoints(bossBones(this.giant.shown), this.lag, this.old),
      round = ROBE_SHAPE.round,
      array = this.g.attributes.position.array,
      nextArray = this.h.attributes.position.array;
    let count = 0;
    const mid = rows.map(row =>
        row.reduce((sum, point) => [sum[0] + point[0] / round, sum[1] + point[1] / round, sum[2] + point[2] / round], [0, 0, 0]),
      ),
      fat = (point, i) => {
        const way = point.map((value, axis) => value - mid[i][axis]),
          length = Math.hypot(...way) || 1;
        return point.map((value, axis) => value + (way[axis] / length) * 0.011);
      };
    for (let i = 1; i < rows.length; i++)
      for (let index = 0; index < round; index++) {
        const next = (index + 1) % round;
        for (const [radius, turned] of [
          [i - 1, index],
          [i, next],
          [i - 1, next],
          [i - 1, index],
          [i, index],
          [i, next],
        ]) {
          const point = rows[radius][turned],
            bones = fat(point, radius);
          array[count] = -point[0] * body;
          array[count + 1] = point[1] * body;
          array[count + 2] = point[2] * body;
          nextArray[count] = -bones[0] * body;
          nextArray[count + 1] = bones[1] * body;
          nextArray[count + 2] = bones[2] * body;
          count += 3;
        }
      }
    this.g.attributes.position.needsUpdate = this.h.attributes.position.needsUpdate = true;
    this.g.computeVertexNormals();
  }
}

// The young one's hair: locks that hang from the back of her head to her hips and swing after her. Each is a chain of points that keep
// their distance, pulled down by their weight and pushed out of her back.
const LOCKS = [
    [-0.15, 0.02],
    [-0.115, -0.075],
    [-0.06, -0.125],
    [0, -0.14],
    [0.06, -0.125],
    [0.115, -0.075],
    [0.15, 0.02],
  ],
  LINKS = 7,
  LINK = 0.125 * BODY_SCALE;
class Hair {
  constructor(giant, view) {
    this.giant = giant;
    this.fresh = true;
    const count = LOCKS.length * (LINKS - 1) * 4 * 6,
      col = [];
    LOCKS.forEach((unused, i) => {
      for (let row = 0; row < (LINKS - 1) * 4; row++) {
        const colour = new THREE.Color((i + (row >> 2)) % 3 === 0 ? PAINT_COLORS.hair2 : PAINT_COLORS.hair);
        for (let index = 0; index < 6; index++) col.push(colour.r, colour.g, colour.b);
      }
    });
    this.g = buffer(count, col);
    this.h = buffer(count);
    const mesh = new THREE.Mesh(this.g, view.toon({ vertexColors: true, side: THREE.DoubleSide }, giant.hit)),
      ink = new THREE.Mesh(this.h, view.ink);
    mesh.castShadow = true;
    mesh.frustumCulled = ink.frustumCulled = false;
    this.both = [mesh, ink];
    giant.root.add(mesh, ink);
    this.P = LOCKS.map(() => Array.from({ length: LINKS }, () => ({ p: new THREE.Vector3(), o: new THREE.Vector3() })));
    this.v = new THREE.Vector3();
  }
  draw(fighter, dt, on) {
    for (const mesh of this.both) mesh.visible = on;
    if (!on) {
      this.fresh = true;
      return;
    }
    const bones = this.giant.bones,
      root = this.giant.root,
      head = bones.head.matrixWorld,
      chest = bones.chest.matrixWorld,
      entry = this.v,
      colour = new THREE.Vector3(0, 0.16, 0).applyMatrix4(chest),
      up = new THREE.Vector3(0, 1, 0).transformDirection(chest),
      steps = Math.min(4, Math.max(1, Math.ceil(dt / 0.012))),
      height = Math.min(dt, 0.05) / steps,
      floor = root.position.y;
    LOCKS.forEach(([x, z], i) => {
      const frames = this.P[i],
        root = new THREE.Vector3(-x, 0.215 - Math.abs(x) * 0.25, z - 0.015).applyMatrix4(head);
      if (this.fresh || frames[0].p.distanceTo(root) > 1.6)
        frames.forEach((frame, index) => {
          frame.p.copy(root);
          frame.p.y -= index * LINK;
          frame.o.copy(frame.p);
        });
      for (let index = 0; index < steps; index++) {
        frames.forEach((frame, index) => {
          if (!index) {
            frame.p.copy(root);
            return;
          }
          entry.copy(frame.p).sub(frame.o).multiplyScalar(Math.pow(0.004, height));
          frame.o.copy(frame.p);
          frame.p.add(entry);
          frame.p.y -= 15 * height * height;
        });
        for (let index = 0; index < 3; index++)
          for (let row = 1; row < LINKS; row++) {
            const item = frames[row - 1].p,
              bones = frames[row].p;
            entry.copy(bones).sub(item);
            const distance = entry.length() || 1;
            if (row === 1) bones.copy(item).addScaledVector(entry, LINK / distance);
            else {
              item.addScaledVector(entry, ((distance - LINK) / distance) * 0.5 * (row > 1));
              bones.addScaledVector(entry, (-(distance - LINK) / distance) * 0.5);
            }
            // out of her back, which is a round post along her chest, and not into the floor
            entry.copy(bones).sub(colour);
            const along = Math.max(-0.75, Math.min(0.35, entry.dot(up)));
            entry.addScaledVector(up, -along);
            const out = entry.length() || 0.001,
              thick = 0.215 + 0.05 * (along < -0.3);
            if (out < thick) bones.addScaledVector(entry, (thick - out) / out);
            if (bones.y < floor + 0.03) bones.y = floor + 0.03;
          }
      }
    });
    this.fresh = false;
    const array = this.g.attributes.position.array,
      nextArray = this.h.attributes.position.array,
      inv = root.matrixWorld.clone().invert(),
      side = new THREE.Vector3(1, 0, 0).transformDirection(chest),
      back = new THREE.Vector3(0, 0, -1).transformDirection(chest);
    let count = 0;
    LOCKS.forEach((unused, i) => {
      const frames = this.P[i],
        angle = ((i - 3) / 3) * 0.9,
        wide = side.clone().multiplyScalar(-Math.cos(angle)).addScaledVector(back, Math.sin(angle)),
        deep = wide.clone().cross(up).normalize(),
        ring = (axis, fat) => {
          const width = [0.06, 0.062, 0.062, 0.06, 0.054, 0.044, 0.008][axis] * BODY_SCALE + fat,
            distance = [0.03, 0.028, 0.026, 0.024, 0.022, 0.018, 0.004][axis] * BODY_SCALE + fat;
          return [
            [1, 0],
            [0, 1],
            [-1, 0],
            [0, -1],
          ].map(([x, z]) =>
            entry
              .copy(frames[axis].p)
              .addScaledVector(wide, x * width)
              .addScaledVector(deep, z * distance)
              .applyMatrix4(inv)
              .toArray(),
          );
        };
      for (const [starts, fat] of [
        [array, 0],
        [nextArray, 0.018],
      ]) {
        let mesh = count;
        let was = ring(0, fat);
        for (let row = 1; row < LINKS; row++) {
          const now = ring(row, fat);
          for (let index = 0; index < 4; index++) {
            const next = (index + 1) % 4;
            for (const point of [was[index], now[next], was[next], was[index], now[index], now[next]]) {
              starts[mesh++] = point[0];
              starts[mesh++] = point[1];
              starts[mesh++] = point[2];
            }
          }
          was = now;
        }
        if (starts === nextArray) count = mesh;
      }
    });
    this.g.attributes.position.needsUpdate = this.h.attributes.position.needsUpdate = true;
    this.g.computeVertexNormals();
  }
}

const BLADE = turned(
  [
    [0, -0.19],
    [0.02, -0.17],
    [0.022, -0.03],
    [0.034, -0.02],
    [0.034, 0],
    [0.026, 0.01],
    [0.018, 0.16],
    [0, 0.24],
  ],
  4,
);
const FLASKS = () => {
  const group = new THREE.Group(),
    add = (rings, mesh, count = 9) => group.add(new THREE.Mesh(turned(rings, count), mesh));
  add(
    [
      [0, -0.13],
      [0.085, -0.12],
      [0.125, -0.04],
      [0.115, 0.04],
      [0.05, 0.095],
      [0.042, 0.1],
    ],
    plain(GREEN),
  );
  add(
    [
      [0.044, 0.085],
      [0.046, 0.155],
      [0.06, 0.165],
      [0.058, 0.185],
      [0.03, 0.185],
    ],
    plain('#cfe6c8'),
  );
  add(
    [
      [0, 0.225],
      [0.034, 0.22],
      [0.038, 0.18],
    ],
    plain('#8a5a3a'),
    6,
  );
  add(
    [
      [0.138, -0.055],
      [0.14, -0.035],
      [0.134, -0.01],
    ],
    plain('#4f9a2c'),
  );
  const mesh = new THREE.Mesh(
    turned(
      [
        [0, -0.15],
        [0.1, -0.142],
        [0.146, -0.045],
        [0.134, 0.052],
        [0.066, 0.1],
        [0.066, 0.2],
        [0.046, 0.245],
        [0, 0.25],
      ],
      9,
    ),
    plain('#1b2a14', 1, { side: THREE.BackSide }),
  );
  group.add(mesh);
  return group;
};

export class WitchThings {
  static absolute = true;
  constructor(scene, view, giant) {
    this.giant = giant;
    this.view = view;
    this.young = new Skirt(giant, view, false);
    this.old = new Skirt(giant, view, true);
    this.hair = new Hair(giant, view);
    this.look = new THREE.Vector3();
    this.up = new THREE.Vector3(0, 1, 0);
    this.sway = [0, 0, 0];
    const add = mesh => {
      mesh.visible = false;
      scene.add(mesh);
      return mesh;
    };
    const steel = plain('#EDF1F7'),
      dark = plain('#2b2636', 1, { side: THREE.BackSide }),
      poisoned = plain(GREEN);
    this.steel = steel;
    this.knives = Array.from({ length: 18 }, () => {
      const group = new THREE.Group(),
        mesh = new THREE.Mesh(BLADE, steel),
        shape = new THREE.Mesh(BLADE, dark);
      shape.scale.set(1.7, 1.08, 1.7);
      group.add(mesh, shape);
      group.streak = new THREE.Mesh(
        turned(
          [
            [0, -1.1],
            [0.022, -0.2],
            [0, 0],
          ],
          4,
        ),
        plain('#ffffff', 0.35),
      );
      group.add(group.streak);
      return add(group);
    });
    this.flask = add(FLASKS());
    this.inhand = FLASKS();
    this.inhand.scale.setScalar((0.82 / BODY_SCALE) * 1.15);
    this.inhand.visible = false;
    giant.bones.hand_r.add(this.inhand);
    this.inhand.position.set(0, 0.1, 0.035);
    this.drops = Array.from({ length: 10 }, (unused, i) => ({ m: add(new THREE.Mesh(new THREE.OctahedronGeometry(0.045), poisoned)), i }));
    const puff = new THREE.SphereGeometry(1, 9, 6),
      PUFFS = [plain('#8fd65a', 0.34), plain('#5fae38', 0.34), plain('#c4ee8a', 0.3)],
      flat = turned(
        [
          [0, 0],
          [1, 0],
        ],
        40,
      ),
      rim = turned(
        [
          [0.955, 0],
          [1, 0],
        ],
        56,
      );
    this.clouds = Array.from({ length: FLASK_FLIGHT.cloud.most }, () => {
      const group = new THREE.Group();
      group.fill = new THREE.Mesh(flat, plain('#6cc23a', 0.3, { side: THREE.DoubleSide }));
      group.rim = new THREE.Mesh(rim, plain('#e9ffc0', 0.95, { side: THREE.DoubleSide }));
      group.ink = new THREE.Mesh(rim, plain('#21401a', 0.9, { side: THREE.DoubleSide }));
      group.ink.scale.setScalar(1.035);
      group.fill.position.y = 0.03;
      group.ink.position.y = 0.034;
      group.rim.position.y = 0.04;
      group.add(group.fill, group.ink, group.rim);
      group.puffs = Array.from({ length: 18 }, (unused, i) => {
        const mesh = new THREE.Mesh(puff, PUFFS[i % 3]);
        mesh.renderOrder = 3;
        group.add(mesh);
        return mesh;
      });
      group.bubbles = Array.from({ length: 8 }, () => {
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.05, 7, 5), plain('#d8ff9a', 0.85));
        group.add(mesh);
        return mesh;
      });
      return add(group);
    });
    this.smoke = Array.from({ length: 36 }, (unused, i) => ({
      m: add(new THREE.Mesh(puff, plain(['#2a2233', '#43305f', '#5b4a72', '#1d1826'][i % 4], 0.92))),
      i,
    }));
    this.drips = Array.from({ length: 8 }, (unused, i) => ({ m: add(new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 4), poisoned)), i }));
    this.all = [...this.knives, this.flask, ...this.clouds, ...[...this.drops, ...this.smoke, ...this.drips].map(options => options.m)];
  }
  hide() {
    for (const mesh of this.all) mesh.visible = false;
  }
  draw(fighter, at, time, dt) {
    this.hide();
    const now = this.view.time,
      old = isOldWitch(fighter, time),
      groups = this.giant.groups,
      floor = (x, z) => this.view.floor(x, z),
      cast = fighter.state === 'attack' ? fighter.move : '';
    for (const [name, on] of [
      ['young', !old],
      ['old', old],
      ['nails', old],
      [
        'knife',
        !old &&
          ((cast === 'cut' && time < 0.8) ||
            cast === 'sleeveup' ||
            cast === 'sleeveturn' ||
            (cast === 'knives' && time > 0.22 && time < WITCH_THROWS.knives.out)),
      ],
    ])
      for (const mesh of groups[name] || []) mesh.visible = on;
    this.young.draw(fighter, dt, !old);
    this.old.draw(fighter, dt, old);
    this.hair.draw(fighter, dt, !old);
    // her white hair shakes after every move of her head
    if (old) {
      const pose = this.giant.shown,
        scale = 1 - Math.exp(-dt / 0.1);
      this.sway = [pose.c[0] + pose.look, pose.c[1], pose.tilt].map((value, i) => this.sway[i] + (value - this.sway[i]) * scale);
      const point = [pose.c[0] + pose.look - this.sway[0], pose.c[1] - this.sway[1], pose.tilt - this.sway[2]].map(
          value => (Math.max(-22, Math.min(22, value)) * Math.PI) / 180,
        ),
        grow =
          fighter.state === 'ignite'
            ? ease((time - BURST) / 0.22) * (1 + 0.22 * Math.exp(-(time - BURST) * 5) * Math.sin((time - BURST) * 26))
            : 1;
      const bite = MAUL_TIMES.at.at(-1),
        bare =
          fighter.state === 'attack' && fighter.move === 'maul'
            ? ease((time - bite + 0.24) / 0.18) * (1 - ease((time - MAUL_TIMES.until) / 0.25))
            : 0;
      /* her hair falls back while she bites, so that both faces are seen */ for (const mesh of groups.old)
        if (mesh.parent === this.giant.bones.mane) {
          mesh.position.set(0, 0, -0.02 * bare);
          mesh.rotation.set(
            -point[0] * 0.55 * (1 - bare) - 0.42 * bare + 0.02 * Math.sin(now * 7),
            point[1] * 0.55,
            point[2] * 0.55 + 0.02 * Math.sin(now * 5.3),
          );
          mesh.scale.set(
            Math.max(0.05, grow) * (1 + 0.012 * Math.sin(now * 9)),
            Math.max(0.05, grow),
            Math.max(0.05, grow) * (1 + 0.012 * Math.cos(now * 8)),
          );
        }
    }
    this.changes(fighter, at, time);
    this.flies(fighter, time, floor, cast);
    this.fumes(fighter, now);
    this.oozes(fighter, time, old, now);
  }
  // Smoke wells up from the hem, closes over her, and is blown apart when she shrieks.
  changes(fighter, at, time) {
    if (fighter.state !== 'ignite' || time < 0.35) return;
    const gather = ease((time - 0.4) / 0.75),
      gone = clamp((time - BURST - 0.04) / 0.85);
    if (gone >= 1) return;
    const y = at.y || 0,
      lean = 0.55 * gather * (1 - gone); // she bends forward in it

    for (const { m: mesh, i } of this.smoke) {
      const angle = i * 2.39996 + time * (3.2 - 1.5 * gone),
        height = (i % 12) / 12,
        radius = (0.95 - 0.35 * gather) * (1 - 0.35 * height) + gone * (1.6 + 0.5 * (i % 3)),
        size = (0.18 + 0.32 * gather * (0.7 + 0.3 * Math.sin(i * 4.1))) * (1 - ease(gone));
      if (size < 0.02) continue;
      mesh.visible = true;
      mesh.position.set(
        at.x + Math.sin(angle) * radius + Math.sin(fighter.facing) * lean,
        y + 0.2 + height * (2.1 * gather) + gone * (0.5 + 0.7 * height),
        at.z + Math.cos(angle) * radius + Math.cos(fighter.facing) * lean,
      );
      mesh.scale.setScalar(size);
      mesh.rotation.set(angle, i, time * 2);
    }
  }
  flies(fighter, time, floor, cast) {
    const more = fighter.state === 'attack' ? Math.max(0, Math.min(1 / 60, time - fighter.stateTime)) : 0,
      keys = fighter.knives || [];
    for (let i = 0; i * 9 < keys.length && i < this.knives.length; i++) {
      const axis = i * 9,
        group = this.knives[i],
        end = keys[axis + 7],
        since = end >= 0 ? keys[axis + 6] - end : -1,
        knife = knifeAt(keys, axis, end >= 0 ? end : keys[axis + 6] + more),
        sin = Math.sin(keys[axis + 4]),
        cos = Math.cos(keys[axis + 4]);
      group.visible = true;
      group.streak.visible = since < 0 && keys[axis + 6] > 0.05;
      group.scale.setScalar(1.25);
      if (since < 0) {
        group.position.set(knife.x, knife.y, knife.z);
        this.look.set(sin, -keys[axis + 5], cos).normalize();
        group.quaternion.setFromUnitVectors(this.up, this.look);
      } else if (keys[axis + 8] === KNIFE_ENDINGS.ground || keys[axis + 8] === KNIFE_ENDINGS.edge) {
        group.position.set(knife.x, Math.max(knife.y, floor(knife.x, knife.z) + 0.06), knife.z);
        this.look.set(sin, -0.9, cos).normalize();
        group.quaternion.setFromUnitVectors(this.up, this.look);
        group.scale.setScalar(1.25 * (1 - ease((since - 0.8) / 0.4)));
      } else if (keys[axis + 8] === KNIFE_ENDINGS.struck) group.visible = false;
      else {
        const share = since / 0.45,
          side = (i % 3) - 1;
        group.position.set(
          knife.x - sin * 2.2 * share + cos * side * 1.1 * share,
          Math.max(floor(knife.x, knife.z) + 0.05, knife.y + 2.6 * share - 4.6 * share * share),
          knife.z - cos * 2.2 * share - sin * side * 1.1 * share,
        );
        group.rotation.set(since * 31, keys[axis + 4], since * 17);
        group.scale.setScalar(1.25 * (1 - ease((share - 0.7) / 0.3)));
      }
    } // knocked away by a guard
    this.inhand.visible = cast === 'potion' && time > 0.22 && time < WITCH_THROWS.potion.out;
    if (!(fighter.flaskTime >= 0)) return;
    const since = fighter.flaskEndTime >= 0 ? fighter.flaskTime - fighter.flaskEndTime : -1,
      flask = flaskAt(fighter, fighter.flaskEndTime >= 0 ? fighter.flaskEndTime : fighter.flaskTime + more);
    if (since < 0) {
      this.flask.visible = true;
      this.flask.position.set(flask.x, flask.y, flask.z);
      this.flask.rotation.set(
        Math.cos(fighter.flaskAngle) * fighter.flaskTime * 9,
        0,
        -Math.sin(fighter.flaskAngle) * fighter.flaskTime * 9,
      );
      this.flask.scale.setScalar(1.15);
      for (const { m: drop, i } of this.drops) {
        const share = (fighter.flaskTime * 3 + i / 10) % 1,
          then = fighter.flaskTime - share * 0.35;
        if (then < 0) continue;
        const flask = flaskAt(fighter, then);
        drop.visible = true;
        drop.position.set(flask.x + Math.sin(i * 2.4) * 0.07, flask.y - 0.25 * share * share, flask.z + Math.cos(i * 2.4) * 0.07);
        drop.scale.setScalar(1.1 * (1 - share));
      }
    } else {
      const share = since / FLASK_FLIGHT.stays,
        y = floor(flask.x, flask.z);
      for (const { m: drop, i } of this.drops) {
        if (share >= 1) break;
        const angle = i * 2.4,
          value = 1.4 + ((i * 7) % 5) * 0.4;
        drop.visible = true;
        drop.position.set(
          flask.x + Math.sin(angle) * value * since,
          Math.max(y + 0.03, flask.y + (1.6 + (i % 3) * 0.6) * since - 5 * since * since),
          flask.z + Math.cos(angle) * value * since,
        );
        drop.scale.setScalar(1.7 * (1 - share));
      }
    }
  }
  // The edge on the ground is exactly as far as it reaches.
  fumes(fighter, now) {
    const colours = fighter.clouds || [];
    this.clouds.forEach((cloud, i) => {
      if (i * 4 >= colours.length) return;
      const [x, z, y, age] = colours.slice(i * 4, i * 4 + 4),
        radius = cloudRadius(age),
        last = FLASK_FLIGHT.cloud.lasts - age,
        scale = ease(age / 0.18) * ease(last / 0.5);
      cloud.visible = true;
      cloud.position.set(x, y, z);
      for (const mesh of [cloud.fill, cloud.rim]) mesh.scale.set(radius, 1, radius);
      cloud.ink.scale.set(radius * 1.03, 1, radius * 1.03);
      cloud.fill.material.opacity = 0.32 * scale;
      cloud.rim.material.opacity = 0.95 * scale * (last < 1 && Math.sin(age * 26) < 0 ? 0.35 : 1);
      cloud.ink.material.opacity = 0.8 * scale;
      cloud.puffs.forEach((puff, index) => {
        const angle = index * 2.39996 + age * 0.35 * (index % 2 ? 1 : -1),
          distance = radius * 0.9 * Math.sqrt((index + 0.5) / 18),
          sin = (0.42 + 0.2 * Math.sin(index * 5.1)) * scale * (0.92 + 0.1 * Math.sin(now * 2 + index));
        puff.position.set(
          Math.sin(angle) * distance,
          0.22 + 0.3 * (1 - distance / radius) + 0.1 * Math.sin(now * 1.6 + index * 1.7),
          Math.cos(angle) * distance,
        );
        puff.scale.set(sin * 1.15, sin * 0.72, sin * 1.15);
        puff.rotation.y = index;
      });
      cloud.bubbles.forEach((bubble, index) => {
        const share = (now * 0.7 + index * 0.137) % 1,
          angle = index * 2.1 + Math.floor(now * 0.7 + index * 0.137) * 1.7,
          distance = radius * (0.2 + 0.65 * ((index * 0.37) % 1));
        bubble.position.set(Math.sin(angle) * distance, 0.15 + 1.15 * share, Math.cos(angle) * distance);
        bubble.scale.setScalar(scale * (1 - share * share) * (0.7 + 0.6 * ((index * 0.61) % 1)) + 0.001);
      });
    });
  }
  // Poison drips from the old one's nails.
  oozes(fighter, time, old, now) {
    if (!old || fighter.state === 'dead') return;
    for (const { m: drip, i } of this.drips) {
      const sin = i % 2 ? 'l' : 'r',
        share = (now * (0.8 + 0.07 * i) + i * 0.31) % 1;
      this.look
        .set((i % 2 ? 1 : -1) * 0.02, BODY_SIZES.hand + 0.16, (((i >> 1) % 4) - 1.5) * 0.035)
        .applyMatrix4(this.giant.bones['hand_' + sin].matrixWorld);
      drip.visible = true;
      drip.position.copy(this.look);
      drip.position.y -= 0.9 * share * share;
      drip.scale.setScalar(1.5 * (1 - share * 0.7));
      if (drip.position.y < this.view.floor(drip.position.x, drip.position.z) + 0.02) drip.visible = false;
    }
  }
}
