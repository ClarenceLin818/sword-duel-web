// What bends, burns and flies about the Wizard: his robe, the crystal of his staff, and the bolt of fire on its way.
// Only for show: where the bolt is comes from the rules (WizardSim in wizard.js), the shape of the robe from wizard-moves.js.
import * as THREE from 'three';
import { BODY_SIZES, THROW_TIMES, ROBE_SHAPE, robePoints, bossBones } from './wizard-moves.js';
import { BOLT_FLIGHT } from './wizard.js';
import { FLIGHT_ENDINGS, spearPointAt } from '../../../engines/mob-abilities.js';
import { PAINT_COLORS } from './wizard-model.js';
const clamp = x => Math.max(0, Math.min(1, x)),
  ease = x => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  };

// Rows of points round both of his legs, drawn anew every frame, with a dark outline like everything else.
export class Robe {
  static absolute = true;
  constructor(scene, view, giant) {
    this.giant = giant;
    this.lag = [0, 0];
    const round = ROBE_SHAPE.round,
      rings = ROBE_SHAPE.rows.length - 1,
      count = round * rings * 6,
      col = [];
    for (let i = 0; i < rings; i++)
      for (let size = 0; size < round; size++) {
        const colour = new THREE.Color(
          (giant.is.paint || PAINT_COLORS)[
            i === rings - 1 ? 'gold' : size === 1 || size === 2 ? 'cream' : size === 0 || size === 3 ? 'gold' : size % 2 ? 'deep' : 'deep2'
          ],
        );
        for (let row = 0; row < 6; row++) col.push(colour.r, colour.g, colour.b);
      }
    const geometry = (this.g = new THREE.BufferGeometry()),
      height = (this.h = new THREE.BufferGeometry());
    for (const x of [geometry, height]) x.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const mesh = new THREE.Mesh(geometry, view.toon({ vertexColors: true, side: THREE.DoubleSide }, giant.hit));
    mesh.castShadow = mesh.receiveShadow = true;
    const ink = new THREE.Mesh(height, view.ink);
    mesh.frustumCulled = ink.frustumCulled = false;
    giant.root.add(mesh, ink);
  }
  hide() {}
  draw(fighter, at, time, dt) {
    const sin = Math.sin(fighter.facing),
      cos = Math.cos(fighter.facing),
      size = 1 - Math.exp(-dt / 0.09),
      to = [-0.03 * (fighter.velocityZ * sin - fighter.velocityX * cos), -0.03 * (fighter.velocityX * sin + fighter.velocityZ * cos)];
    this.lag = this.lag.map((value, i) => value + (to[i] - value) * size);
    const scale = this.giant.is.moves.BODY_SCALE,
      rows = robePoints(bossBones(this.giant.shown), this.lag),
      round = ROBE_SHAPE.round,
      array = this.g.attributes.position.array,
      outlinePositions = this.h.attributes.position.array;
    let count = 0;
    const mid = rows.map(row =>
        row.reduce((sum, point) => [sum[0] + point[0] / round, sum[1] + point[1] / round, sum[2] + point[2] / round], [0, 0, 0]),
      ),
      fat = (point, i) => {
        const way = point.map((value, axis) => value - mid[i][axis]),
          length = Math.hypot(...way) || 1;
        return point.map((value, axis) => value + (way[axis] / length) * 0.013);
      };
    for (let i = 1; i < rows.length; i++)
      for (let size = 0; size < round; size++) {
        const next = (size + 1) % round;
        for (const [rowNo, corner] of [
          [i - 1, size],
          [i, next],
          [i - 1, next],
          [i - 1, size],
          [i, size],
          [i, next],
        ]) {
          const first = rows[rowNo][corner],
            second = fat(first, rowNo);
          array[count] = -first[0] * scale;
          array[count + 1] = first[1] * scale;
          array[count + 2] = first[2] * scale;
          outlinePositions[count] = -second[0] * scale;
          outlinePositions[count + 1] = second[1] * scale;
          outlinePositions[count + 2] = second[2] * scale;
          count += 3;
        }
      }
    this.g.attributes.position.needsUpdate = this.h.attributes.position.needsUpdate = true;
    this.g.computeVertexNormals();
  }
}

// A flame out of a few flat-sided pieces: a bright heart, an orange coat and a wide faint glow. Its tail points along minus y.
const triangles = positions => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
};
const drop = (radius, long, count = 7) => {
  const rings = [
      [0, radius],
      [radius * 0.62, radius * 0.74],
      [radius, 0],
      [radius * 0.8, -long * 0.3],
      [radius * 0.42, -long * 0.66],
      [0, -long],
    ],
    positions = [],
    pointAt = ([x, y], size) => [x * Math.cos((size / count) * 2 * Math.PI), y, x * Math.sin((size / count) * 2 * Math.PI)];
  for (let i = 1; i < rings.length; i++)
    for (let size = 0; size < count; size++) {
      const first = pointAt(rings[i - 1], size),
        second = pointAt(rings[i - 1], size + 1),
        third = pointAt(rings[i], size + 1),
        fourth = pointAt(rings[i], size);
      positions.push(...first, ...second, ...third, ...first, ...third, ...fourth);
    }
  return triangles(positions);
};
const round = (radius, count) => {
  const positions = [];
  for (let size = 0; size < count; size++)
    positions.push(
      0,
      0,
      0,
      ...[size + 1, size].flatMap(i => [radius * Math.cos((i / count) * 2 * Math.PI), 0, radius * Math.sin((i / count) * 2 * Math.PI)]),
    );
  return triangles(positions);
}; // lies on the ground
const ADD = 2; // three's AdditiveBlending
const glowing = (color, opacity = 1, more = {}) =>
  new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1, ...more });
const blaze = () => {
  const group = new THREE.Group(),
    add = (geo, mat) => {
      const mesh = new THREE.Mesh(geo, mat);
      group.add(mesh);
      return mesh;
    };
  group.coat = add(drop(0.135, 0.52), glowing('#FF7A1F', 0.62, { side: THREE.DoubleSide }));
  group.heart = add(drop(0.088, 0.3), glowing('#FFE27A', 1, { side: THREE.DoubleSide }));
  group.halo = add(new THREE.SphereGeometry(0.25, 16, 10), glowing('#FF9A3D', 0.08, { blending: ADD }));
  group.coat.renderOrder = 1;
  return group;
};

export class WizardFire {
  static absolute = true;
  constructor(scene, view, giant) {
    this.giant = giant;
    this.view = view;
    const add = mesh => {
      mesh.visible = false;
      scene.add(mesh);
      return mesh;
    };
    this.crystal = new THREE.Group();
    this.crystal.position.set(0, BODY_SIZES.mallow, 0);
    giant.bones.staff.add(this.crystal); // sits on his staff
    this.flame = blaze();
    this.flame.halo.visible = true;
    this.crystal.add(this.flame);
    this.shell = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), glowing('#FFC04D'));
    this.crystal.add(this.shell);
    this.bolt = add(blaze());
    this.glow = add(new THREE.Mesh(round(1, 20), glowing('#FF7A1F', 0.15, { blending: ADD })));
    const coal = ['#FFE27A', '#FF9A3D', '#FF6A2B', '#D8412F'].map(third => glowing(third)),
      smoke = glowing('#4A4350', 0.55),
      chip = new THREE.OctahedronGeometry(0.04),
      puff = new THREE.SphereGeometry(0.1, 6, 4);
    this.tail = Array.from({ length: 9 }, (unused, i) => ({ m: add(new THREE.Mesh(chip, coal[i % 4])), i })); // sparks behind the bolt
    this.sparks = Array.from({ length: 16 }, (unused, i) => ({
      m: add(new THREE.Mesh(chip, coal[i % 4])),
      a: i * 2.4,
      v: 1.1 + ((i * 7) % 5) * 0.55,
      up: 1.0 + ((i * 5) % 7) * 0.45,
      spin: 6 + (i % 7),
    }));
    this.puffs = Array.from({ length: 5 }, (unused, i) => ({
      m: add(new THREE.Mesh(puff, smoke)),
      a: i * 2.4 + 0.7,
      v: 0.35 + 0.12 * (i % 3),
      up: 0.7 + 0.2 * (i % 2),
    }));
    this.burst = add(new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), glowing('#FFB347', 0.8)));
    this.flash = add(new THREE.Mesh(new THREE.SphereGeometry(1, 6, 4), glowing('#FFF3B0')));
    this.mark = add(new THREE.Mesh(round(0.42, 11), glowing('#241d22', 0.5)));
    this.gathering = Array.from({ length: 7 }, (unused, i) => ({ m: add(new THREE.Mesh(chip, coal[i % 3])), i }));
    this.to = new THREE.Vector3();
    this.up = new THREE.Vector3(0, 1, 0);
    this.all = [
      this.bolt,
      this.glow,
      this.burst,
      this.flash,
      this.mark,
      ...[...this.tail, ...this.sparks, ...this.puffs, ...this.gathering].map(piece => piece.m),
    ];
  }
  hide() {
    for (const mesh of this.all) mesh.visible = false;
  }
  flicker(group, size, now) {
    group.coat.scale.set(1 + 0.1 * Math.sin(now * 31), 1 + 0.16 * Math.sin(now * 23 + 1), 1 + 0.1 * Math.cos(now * 27));
    group.heart.scale.set(1, 1 + 0.14 * Math.sin(now * 37), 1);
    group.halo.scale.setScalar(1 + 0.12 * Math.sin(now * 19));
    group.scale.setScalar(size);
  }
  draw(fighter, at, time) {
    this.hide();
    const now = this.view.time,
      casts = fighter.state === 'attack' && fighter.move === 'bolt',
      rise = casts ? (time < THROW_TIMES.out ? ease((time - THROW_TIMES.gather) / (THROW_TIMES.out - 0.12 - THROW_TIMES.gather)) : 0) : 0,
      spent = casts && time >= THROW_TIMES.out ? 1 - ease((time - THROW_TIMES.out - 0.15) / 0.6) : 0,
      out = fighter.state === 'dead' ? 1 - ease((time - 0.35) / 0.7) : 1;
    // the crystal: a small flame that grows until he lets it go. When he dies it goes out, and so it does for a moment after every bolt
    const size = out * (0.34 * (1 - spent) + 1.05 * rise);
    this.crystal.rotation.set(0, 0, 0);
    this.flame.visible = size > 0.02;
    this.shell.visible = out * (1 - 0.8 * spent) > 0.05;
    this.shell.scale.setScalar(Math.max(0.01, out * (1 - 0.5 * spent) * (1 + 0.12 * Math.sin(now * 6) + 0.5 * rise)));
    this.flicker(this.flame, Math.max(0.01, size), now);
    // its tip always burns upwards, however he holds the staff
    const matrixWorld = this.giant.bones.staff.matrixWorld,
      elements = matrixWorld.elements;
    this.flame.quaternion.setFromUnitVectors(this.up, this.to.set(-elements[1], -elements[5], -elements[9]).normalize());
    if (casts && time < THROW_TIMES.out) {
      const third = new THREE.Vector3(0, BODY_SIZES.mallow, 0).applyMatrix4(matrixWorld);
      for (const { m: mesh, i } of this.gathering) {
        const share = (time * 1.9 + i / 7) % 1,
          radius = 0.62 * (1 - share),
          first = i * 2.4 + time * 5;
        if (time < THROW_TIMES.gather || (rise >= 1 && share < 0.3)) continue;
        mesh.visible = true;
        mesh.position.set(
          third.x + Math.cos(first) * radius,
          third.y + ((i % 3) - 1) * 0.35 * (1 - share),
          third.z + Math.sin(first) * radius,
        );
        mesh.scale.setScalar(0.25 + 0.7 * share);
        mesh.rotation.set(first, share * 9, 0);
      }
    }
    if (fighter.spearTime < 0) return;
    const fly = fighter.spearTime + (fighter.spearEndTime < 0 ? Math.max(0, time - fighter.stateTime) * (fighter.state === 'attack') : 0),
      since = fighter.spearEndTime < 0 ? -1 : fighter.spearTime - fighter.spearEndTime,
      point = spearPointAt(fighter, fighter.spearEndTime >= 0 ? fighter.spearEndTime : fly, BOLT_FLIGHT),
      low = Math.cos(point.fall),
      dir = this.to.set(Math.sin(fighter.spearAngle) * low, -Math.sin(point.fall), Math.cos(fighter.spearAngle) * low).normalize();
    if (since < 0) {
      this.bolt.visible = true;
      this.bolt.position.set(point.x, point.y, point.z);
      this.flicker(this.bolt, ease(0.45 + fly / 0.1), now);
      this.bolt.quaternion.setFromUnitVectors(this.up, dir);
      const y = this.view.floor(point.x, point.z);
      this.glow.visible = point.y - y < 3;
      this.glow.position.set(point.x, y + 0.03, point.z);
      this.glow.scale.setScalar(0.48 + 0.05 * Math.sin(now * 21));
      this.glow.renderOrder = 2;
      for (const { m: mesh, i } of this.tail) {
        const share = (fly * 3.2 + i / 9) % 1,
          then = fly - share * 0.32;
        if (then < 0) continue;
        const point = spearPointAt(fighter, then, BOLT_FLIGHT),
          first = i * 2.4;
        mesh.visible = true;
        mesh.position.set(
          point.x + Math.cos(first) * 0.12 * share,
          point.y + 0.1 * share + Math.sin(first) * 0.08,
          point.z + Math.sin(first) * 0.12 * share,
        );
        mesh.scale.setScalar(1.1 * (1 - share) + 0.1);
        mesh.rotation.set(first + share * 8, share * 6, 0);
      }
    } else {
      // it bursts. Off a parry the sparks fly up and back to where they came from
      const y = this.view.floor(point.x, point.z),
        away =
          fighter.spearEnding === FLIGHT_ENDINGS.parried
            ? -2.6
            : fighter.spearEnding === FLIGHT_ENDINGS.ground || fighter.spearEnding === FLIGHT_ENDINGS.edge
              ? -0.7
              : 0.6,
        lift = fighter.spearEnding === FLIGHT_ENDINGS.parried ? 1.9 : 1,
        share = since / BOLT_FLIGHT.stays,
        big = fighter.spearEnding === FLIGHT_ENDINGS.parried ? 0.7 : 1;
      this.flash.visible = since < 0.09;
      this.flash.position.set(point.x, point.y, point.z);
      this.flash.scale.setScalar(0.2 + 0.22 * big * clamp(since / 0.05));
      this.burst.visible = since < 0.26;
      this.burst.position.copy(this.flash.position);
      this.burst.scale.setScalar(big * (0.18 + 0.42 * ease(since / 0.16)));
      this.burst.material.opacity = 0.8 * (1 - ease((since - 0.05) / 0.21));
      this.burst.rotation.set(since * 3, since * 5, 0);
      for (const spark of this.sparks) {
        const shrunk = Math.min(1, share * 1.15);
        if (shrunk >= 1) continue;
        spark.m.visible = true;
        spark.m.position.set(
          point.x + (Math.sin(spark.a) * spark.v + dir.x * away) * since,
          Math.max(y + 0.04, point.y + spark.up * lift * since - 4.2 * since * since),
          point.z + (Math.cos(spark.a) * spark.v + dir.z * away) * since,
        );
        spark.m.scale.setScalar(1.5 * (1 - shrunk));
        spark.m.rotation.set(spark.spin * since, spark.a, spark.spin * since * 0.7);
      }
      for (const puff of this.puffs) {
        const share = clamp((since - 0.08) / (BOLT_FLIGHT.stays - 0.08));
        if (share <= 0 || share >= 1) continue;
        puff.m.visible = true;
        puff.m.position.set(
          point.x + Math.sin(puff.a) * puff.v * (0.3 + share),
          point.y + puff.up * share * 0.8,
          point.z + Math.cos(puff.a) * puff.v * (0.3 + share),
        );
        puff.m.scale.setScalar((0.6 + 1.1 * share) * (1 - ease((share - 0.5) / 0.5)));
      }
      this.mark.visible = fighter.spearEnding === FLIGHT_ENDINGS.ground;
      this.mark.position.set(point.x, y + 0.02, point.z);
      this.mark.material.opacity = 0.5 * (1 - ease((share - 0.5) / 0.5));
    }
  }
}
