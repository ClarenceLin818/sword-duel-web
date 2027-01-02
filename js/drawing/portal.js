// The portal to the next map in a Run, and the light that takes everybody there. Only the drawing: when it opens and who is gone when is
// decided in run.js and level-rules.js.
import * as THREE from 'three';
import { PORTAL_RULES, teleportProgress } from '../rules/run.js';
const easeInOut = share => {
    share = Math.min(1, Math.max(0, share));
    return share * share * (3 - 2 * share);
  },
  glowPaint = (color, opacity) =>
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
const RING = 1.62,
  MIDDLE_HEIGHT = 1.95,
  STONES = 11; // how wide the ring of stones is, how high its middle stands, in metres, and of how many stones it is made
// The copy of three.js in vendor/ has few shapes, so these are made here. band: the strip between two rings of points. from, to: the
// place at an angle.
const shape = positions => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
};

const band = (count, from, to) => {
    const positions = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * 2 * Math.PI,
        nextAngle = ((i + 1) / count) * 2 * Math.PI;
      positions.push(...from(angle), ...to(angle), ...from(nextAngle), ...from(nextAngle), ...to(angle), ...to(nextAngle));
    }
    return shape(positions);
  },
  uprightRing = radius => angle => [Math.cos(angle) * radius, Math.sin(angle) * radius, 0],
  lyingRing = radius => angle => [Math.cos(angle) * radius, 0, Math.sin(angle) * radius];
const tube = (radius, count) =>
  band(
    count,
    angle => [Math.cos(angle) * radius, 0, Math.sin(angle) * radius],
    angle => [Math.cos(angle) * radius, 1, Math.sin(angle) * radius],
  );
// One arm of the whirl: a flat blade that winds from the middle to the rim, as one mesh.
const arm = (turn, wide) => {
  const steps = 9,
    positions = [];
  const cornerAt = (share, offset) => {
    const angle = share * turn + offset,
      radius = (RING - 0.12) * share;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius, 0];
  };
  for (let i = 0; i < steps; i++) {
    const share = i / steps,
      nextShare = (i + 1) / steps,
      halfWidthAt = along => wide * Math.sin(Math.PI * Math.min(1, 0.15 + along * 0.85)) + 0.02,
      a = cornerAt(share, -halfWidthAt(share)),
      b = cornerAt(share, halfWidthAt(share)),
      c = cornerAt(nextShare, -halfWidthAt(nextShare)),
      d = cornerAt(nextShare, halfWidthAt(nextShare));
    positions.push(...a, ...c, ...b, ...b, ...c, ...d);
  }
  return shape(positions);
};

export class PortalView {
  constructor(view) {
    const root = (this.root = new THREE.Group()),
      addMesh = (parent, geometry, material) => {
        const mesh = new THREE.Mesh(geometry, material);
        parent.add(mesh);
        return mesh;
      },
      stone = ['#8b8698', '#75708a', '#9c97a6'].map(color => view.toon({ color }));
    this.stones = [...Array(STONES)].map((_, i) => {
      const angle = -Math.PI / 2 + ((i + 0.5) / STONES) * Math.PI * 2,
        size = 1 + 0.16 * Math.sin(i * 5.3),
        group = new THREE.Group(),
        mesh = addMesh(group, new THREE.BoxGeometry(0.52 * size, 0.72, 0.5 + 0.1 * Math.sin(i * 3.1)), stone[i % 3]);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.rotation.z = 0.1 * Math.sin(i * 7.7);
      const gem = addMesh(group, new THREE.OctahedronGeometry(0.1, 0), new THREE.MeshBasicMaterial({ color: '#7ff3e4' }));
      gem.position.z = 0.31;
      const back = gem.clone();
      back.position.z = -0.31;
      group.add(back);
      root.add(group);
      return { g: group, a: angle, r: RING + 0.18 + 0.05 * Math.sin(i * 2.9) };
    });
    for (const [width, height, depth, y] of [
      [2.6, 0.16, 1.5, 0.08],
      [1.9, 0.15, 1.1, 0.235],
    ]) {
      const mesh = addMesh(root, new THREE.BoxGeometry(width, height, depth), stone[y > 0.1 ? 2 : 1]);
      mesh.position.y = y;
      mesh.receiveShadow = mesh.castShadow = true;
    } // the step in front of it
    const gate = (this.gate = new THREE.Group());
    gate.position.y = MIDDLE_HEIGHT;
    root.add(gate);
    addMesh(
      gate,
      band(14, uprightRing(0), uprightRing(RING - 0.05)),
      new THREE.MeshBasicMaterial({ color: '#173a63', side: THREE.DoubleSide }),
    );
    this.arms = [
      ['#2f8fb5', 3.4, 0.42, 0.9],
      ['#58d6cf', 2.8, 0.24, 1.5],
      ['#e6fff4', 2.3, 0.1, 2.2],
    ].map(([color, turn, wide, speed], k) => {
      const group = new THREE.Group(),
        blade = arm(turn, wide),
        armPaint = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
      for (const side of [1, -1])
        for (let n = 0; n < 4; n++) {
          const mesh = addMesh(group, blade, armPaint);
          mesh.rotation.z = (n * Math.PI) / 2 + k * 0.5;
          mesh.position.z = side * (0.02 + 0.02 * k);
        }
      gate.add(group);
      return { g: group, speed };
    });
    this.halo = addMesh(root, band(14, uprightRing(RING * 0.9), uprightRing(RING * 1.55)), glowPaint('#7ff3e4', 0.2));
    this.halo.position.set(0, MIDDLE_HEIGHT, -0.02);
    this.bits = [...Array(9)].map((_, i) => {
      const mesh = addMesh(
        root,
        new THREE.OctahedronGeometry(0.07 + 0.03 * (i % 3), 0),
        new THREE.MeshBasicMaterial({ color: i % 2 ? '#e6fff4' : '#58d6cf' }),
      );
      return mesh;
    });
    view.S.add(root);
  }
  // time: seconds since it began to open, or -1. looks: which way it faces, in radians.
  frame(time, x, y, z, looks, near, clock) {
    this.root.visible = time >= 0 && near;
    if (!this.root.visible) return;
    this.root.position.set(x, y, z);
    this.root.rotation.y = looks;
    for (const [i, { g: group, a: angle, r: radius }] of this.stones.entries()) {
      const share = easeInOut((time - 0.05 * i) / 0.75),
        out = 1 - share;
      group.position.set(
        Math.cos(angle) * radius * (1 + 0.6 * out),
        MIDDLE_HEIGHT + Math.sin(angle) * radius * (1 - out) - (MIDDLE_HEIGHT + 0.6) * out,
        0.7 * out * Math.sin(i * 2),
      );
      group.rotation.set(out * 2.4, out * 1.7, angle - Math.PI / 2 + out * 3);
    } // out of the ground and into their places
    const open = easeInOut((time - PORTAL_RULES.opens + 0.65) / 0.6),
      beat = 1 + 0.02 * Math.sin(clock * 2.2);
    this.gate.visible = open > 0;
    this.gate.scale.setScalar(Math.max(0.001, open * beat));
    for (const { g: group, speed } of this.arms) group.rotation.z = -clock * speed;
    this.halo.visible = open > 0;
    this.halo.material.opacity = 0.14 * open * (1 + 0.3 * Math.sin(clock * 2.2));
    this.halo.scale.setScalar(0.9 + 0.1 * open * beat);
    for (const [i, mesh] of this.bits.entries()) {
      const share = (clock * 0.35 + i / 9) % 1,
        angle = i * 2.4 + share * 2.6,
        radius = (RING + 1.0) * (1 - share) + 0.1;
      mesh.visible = open > 0.5;
      mesh.position.set(Math.cos(angle) * radius, MIDDLE_HEIGHT + Math.sin(angle) * radius, 0.35 * (1 - share) * (i % 2 ? 1 : -1));
      mesh.rotation.set(clock * 2 + i, clock * 3, 0);
      mesh.scale.setScalar(Math.sin(Math.PI * share));
    }
  } // sparks on their way in
}

// The light round everybody who is taken away. It is as long as they are, also round somebody who sits, kneels or lies there.
const HIGH = 9,
  headPlace = new THREE.Vector3(),
  hipPlace = new THREE.Vector3(),
  SIDES = 10;
export class TeleportBeams {
  constructor(view) {
    this.S = view.S;
    this.all = [];
  }
  one(n) {
    return (this.all[n] ??= (() => {
      const group = new THREE.Group(),
        column = (radius, opacity, color) => {
          const mesh = new THREE.Mesh(tube(radius, SIDES), glowPaint(color, opacity));
          mesh.renderOrder = 5;
          group.add(mesh);
          return mesh;
        },
        disc = new THREE.Mesh(band(SIDES, lyingRing(0), lyingRing(1.25)), glowPaint('#7ff3e4', 0.5));
      disc.position.y = 0.03;
      group.add(disc);
      const bits = [...Array(8)].map((_, i) => {
        const mesh = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.055 + 0.02 * (i % 3), 0),
          new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffffff' : '#7ff3e4' }),
        );
        group.add(mesh);
        return mesh;
      });
      this.S.add(group);
      return {
        g: group,
        core: column(0.8, 0.9, '#f4fffb'),
        mid: column(1, 0.4, '#a8fff0'),
        out: column(1.18, 0.16, '#58d6cf'),
        disc,
        bits,
      };
    })());
  }
  // time: seconds since it began, or -1. who: the bodies, one after the other. ground: how high each of them stands. Whoever is gone is
  // hidden
  // here, after they have been drawn.
  frame(time, who, ground, clock) {
    for (const beam of this.all) if (beam) beam.g.visible = false;
    if (time < 0) return;
    who.forEach((figure, n) => {
      const { light, wide, body } = teleportProgress(time, n);
      if (body < 0.35) figure.root.visible = figure.loose.visible = false;
      if (light <= 0) return;
      const beam = this.one(n),
        group = beam.g;
      group.visible = true;
      // Round the middle of the body, wherever the arms and the weapon are; whoever lies there gets a longer one, along the body.
      if (!beam.box || time < 0.1) {
        headPlace.copy(figure.head);
        hipPlace.set(0, 0, 92).applyMatrix4(figure.bones.pelvis.matrixWorld);
        const x = headPlace.x - hipPlace.x,
          z = headPlace.z - hipPlace.z,
          lies = Math.hypot(x, z) > 0.4;
        beam.box = lies
          ? { x: hipPlace.x, z: hipPlace.z, long: 1.2, turn: Math.atan2(x, z) }
          : { x: (headPlace.x + hipPlace.x) / 2, z: (headPlace.z + hipPlace.z) / 2, long: 0.62, turn: 0 };
      }
      const { x, z, long, turn } = beam.box;
      group.position.set(x, ground[n], z);
      group.rotation.y = turn;
      const width = Math.max(0.02, wide);
      for (const [mesh, strength] of [
        [beam.core, 0.9],
        [beam.mid, 0.45],
        [beam.out, 0.18],
      ]) {
        mesh.scale.set(0.62 * width, HIGH * Math.min(1, light * 1.6), long * width);
        mesh.material.opacity = strength * light;
      }
      beam.core.material.opacity = Math.min(1, light * (1.05 - 0.5 * body));
      beam.disc.scale.set(0.75 * (0.4 + 0.6 * wide), 1, (long + 0.15) * (0.4 + 0.6 * wide));
      beam.disc.material.opacity = 0.5 * light;
      for (const [i, mesh] of beam.bits.entries()) {
        const share = (clock * 0.9 + i / 8) % 1,
          angle = i * 2.4 + share * 3;
        mesh.position.set(Math.cos(angle) * 0.75, share * 4.2, Math.sin(angle) * (long + 0.15));
        mesh.rotation.set(clock * 3 + i, clock * 2, 0);
        mesh.scale.setScalar(light * Math.sin(Math.PI * share));
      }
    });
  }
}
