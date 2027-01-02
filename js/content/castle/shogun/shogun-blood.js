// What else belongs to the Shogun: the sky that turns red and everything made of blood.
// Only for show: where the lance and the waves are comes from the rules (shogun.js).
import * as THREE from 'three';
import { SHOGUN_MOVES, LANCE, TIDES, OATH, THROW, BODY, SCALE } from './shogun-moves.js';
import { bloody, wave } from './shogun.js';
import { Cracks } from '../../../drawing/ground-cracks.js';
const clamp = x => Math.max(0, Math.min(1, x)),
  ease = x => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  },
  rnd = i => {
    const sin = Math.sin(i * 127.1 + 11.7) * 43758.5453;
    return sin - Math.floor(sin);
  };

// Turns the world of a view red, as far as k says, and back again at 0. It works in any arena made by arena.js and in the levels with a
// haze of their own.
const RED = { a: '#D42A1C', m: '#9C1218', b: '#3A070E', fog: '#7A1A1C', haze: '#7A1A1C', sun: '#F0907E', ambient: '#B9868E' };
export class RedSky {
  constructor(view) {
    this.view = view;
    this.k = 0;
    this.was = null;
  }
  // The colours to change, with what they were before.
  find() {
    const view = this.view,
      mood = view.arena?.userData.mood,
      frames = [];
    if (mood) {
      for (const share of ['a', 'b', 'm']) frames.push([mood.sky[share].value, RED[share]]);
      frames.push([mood.fog.value, RED.fog]);
    }
    if (view.S.fog?.color) frames.push([view.S.fog.color, RED.haze]);
    for (const length of view.S.children) if (length.isLight) frames.push([length.color, length === view.sun ? RED.sun : RED.ambient]);
    return frames.map(([colour, to]) => ({ c: colour, was: colour.clone(), to: new THREE.Color(to) }));
  }
  set(index) {
    if (index === this.k && this.map === this.view.map) return;
    if (this.was && (index <= 0 || this.map !== this.view.map)) {
      for (const options of this.was) options.c.copy(options.was);
      this.was = null;
    }
    this.k = index;
    this.map = this.view.map;
    if (index <= 0) return;
    this.was ??= this.find();
    for (const options of this.was) options.c.lerpColors(options.was, options.to, index);
  }
}

// The ground breaks under the player he steps on: the orc's cracks, smaller and in the colours of the camp's gravel.
export class Trampled extends Cracks {
  constructor(scene, view) {
    super(scene, view, 11, ['#B8A682', '#CDBE9C', '#8F7F60'], '#E2D6B8');
    this.root.scale.setScalar(0.6);
  }
  happened() {}
  draw(fighter, at, time, dt) {
    const on = fighter.state === 'attack' && fighter.move === 'cast';
    if (on && this.last < THROW.stomp && time >= THROW.stomp) this.due = true;
    this.last = on ? time : 9;
    super.draw(fighter, { x: at.x + Math.sin(fighter.face) * THROW.mid, z: at.z + Math.cos(fighter.face) * THROW.mid }, time, dt);
  }
}

const see = (color, opacity = 1, more) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, ...more });
const mesh = (points, mesh) => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const shape = new THREE.Mesh(geometry, mesh);
  shape.visible = false;
  shape.frustumCulled = false;
  return shape;
};
// A streak along z from 0 to 1, thick in the middle and pointed in front, with a few thorns, six-sided.
const streak = (wide, nextMesh) => {
  const rows = [
      [0, 0.35],
      [0.06, 1],
      [0.45, 0.8],
      [0.7, 0.95],
      [0.93, 0.55],
      [1, 0.001],
    ],
    points = [],
    at = ([z, radius], i) => {
      const angle = (i / 6) * 2 * Math.PI,
        scale = radius * wide * (1 + 0.25 * (i % 2));
      return [Math.cos(angle) * scale, Math.sin(angle) * scale, z];
    };
  for (let row = 1; row < rows.length; row++)
    for (let i = 0; i < 6; i++) {
      const angle = at(rows[row - 1], i),
        bones = at(rows[row - 1], i + 1),
        colour = at(rows[row], i + 1),
        distance = at(rows[row], i);
      points.push(...angle, ...bones, ...colour, ...angle, ...colour, ...distance);
    }
  return mesh(points, nextMesh);
};
// A crescent, its middle ahead and its ends behind, that stands up a little like the edge of a blade. half: how far it reaches to each
// side.
const crescent = (half, deep, high, back, nextMesh) => {
  const points = [],
    sides = 12,
    at = i => {
      const share = (i / sides) * 2 - 1,
        thin = Math.sqrt(Math.max(0, 1 - share * share)),
        z = back - 0.75 * share * share;
      return { x: share * half, tip: z + deep * thin, tail: z - deep * 0.35 * thin, y: high * thin };
    };
  for (let i = 0; i < sides; i++) {
    const angle = at(i),
      bones = at(i + 1);
    for (const y of [1, -1]) {
      points.push(
        angle.x,
        0,
        angle.tip,
        bones.x,
        0,
        bones.tip,
        bones.x,
        y * bones.y,
        bones.tail,
        angle.x,
        0,
        angle.tip,
        bones.x,
        y * bones.y,
        bones.tail,
        angle.x,
        y * angle.y,
        angle.tail,
      );
    }
    points.push(
      angle.x,
      angle.y,
      angle.tail,
      bones.x,
      bones.y,
      bones.tail,
      bones.x,
      -bones.y,
      bones.tail,
      angle.x,
      angle.y,
      angle.tail,
      bones.x,
      -bones.y,
      bones.tail,
      angle.x,
      -angle.y,
      angle.tail,
    );
  }
  return mesh(points, nextMesh);
};

const DROPS = 60;
export class Blood {
  constructor(scene, view, giant) {
    this.scene = scene;
    this.view = view;
    this.giant = giant;
    this.sky = new RedSky(view);
    this.p = new THREE.Vector3();
    this.q = new THREE.Vector3();
    this.n = 0;
    this.trickle = 0;
    this.shot = 9;
    this.lance = new THREE.Group();
    this.core = streak(0.1, see('#ff5a4a', 0.95));
    this.skin = streak(0.19, see('#a30d18', 0.8));
    this.lance.add(this.skin, this.core);
    this.lance.visible = false;
    scene.add(this.lance);
    this.waves = TIDES.calls.map(() => {
      const group = new THREE.Group(),
        layers = [
          [1.0, 0.34, 0.2, 0, '#c4121c', 0.92],
          [0.9, 0.16, 0.09, 0.16, '#ff6a58', 0.95],
          [0.94, 0.3, 0.15, -0.42, '#8e0a14', 0.45],
        ].map(([width, distance, height, bones, colour, angle]) => {
          const mesh = crescent(TIDES.wide * width, distance, height, bones, see(colour, angle));
          mesh.visible = true;
          mesh.userData.a = angle;
          group.add(mesh);
          return mesh;
        });
      group.visible = false;
      scene.add(group);
      return { g: group, layers };
    });
    const drop = new THREE.OctahedronGeometry(1, 0);
    const wet = ['#c4121c', '#8e0a14', '#e02a30'].map(colour => new THREE.MeshBasicMaterial({ color: colour }));
    this.drops = Array.from({ length: DROPS }, (unused, i) => {
      const mesh = new THREE.Mesh(drop, wet[i % 3]);
      mesh.visible = false;
      scene.add(mesh);
      return { m: mesh, t: 9, v: new THREE.Vector3(), from: new THREE.Vector3(), size: 0.04 };
    });
    // the rope of blood that follows the sword out of the wound and into his left hand
    this.rope = mesh(Array(14 * 6 * 18).fill(0), new THREE.MeshBasicMaterial({ color: '#b10f1a', side: THREE.DoubleSide }));
    scene.add(this.rope);
  }
  happened() {}
  hide() {
    this.sky.set(0);
    this.lance.visible = this.rope.visible = false;
    for (const wave of this.waves) wave.g.visible = false;
    for (const drop of this.drops) {
      drop.t = 9;
      drop.m.visible = false;
    }
    this.shot = 9;
  }
  // A place on one of his bones, y metres along it, over the floor he stands on.
  on(bone, y, to = this.p) {
    return to.set(0, y, 0).applyMatrix4(this.giant.bones[bone].matrixWorld).sub(this.scene.position);
  }
  drip(at, value, size = 0.045) {
    const options = this.drops[this.n++ % DROPS];
    options.t = 0;
    options.size = size * (0.7 + 0.7 * rnd(this.n));
    options.from.copy(at);
    options.v.copy(value);
  }
  spurt(at, count, face, wide, fast, size) {
    for (let i = 0; i < count; i++) {
      const share = this.n + i,
        angle = face + (rnd(share + 0.1) - 0.5) * wide,
        sin = fast * (0.4 + 0.8 * rnd(share + 0.2));
      this.drip(at, this.q.set(Math.sin(angle) * sin, 1.2 + 3.2 * rnd(share + 0.3), Math.cos(angle) * sin), size);
    }
  }
  draw(fighter, at, time, dt) {
    const mesh = fighter.state === 'attack' ? SHOGUN_MOVES[fighter.move] : null,
      giant = this.giant,
      last = this.last ?? time,
      passed = x => this.id === fighter.state + fighter.move && last < x && time >= x;
    this.sky.set(this.view.calm.matches && fighter.hot ? Math.min(1, bloody(fighter, time)) : bloody(fighter, time));
    this.oath(fighter, time, passed);
    this.thrust(fighter, at, time, dt, passed);
    TIDES.calls.forEach((unused, i) => {
      const width = this.waves[i],
        share = i * 4,
        way = fighter.move === 'tides' && share < fighter.waves.length ? wave(fighter, share, time) : -1;
      width.g.visible = way >= 0;
      if (way < 0) return;
      const [, x, z, angle] = fighter.waves.slice(share, share + 4),
        grown = ease((way - TIDES.from) / 1.6),
        gone = clamp((TIDES.far - way) / 2.5);
      width.g.position.set(x + Math.sin(angle) * way, 1.12, z + Math.cos(angle) * way);
      width.g.rotation.set(0, angle, (TIDES.tilt[i] * Math.PI) / 180, 'YXZ');
      width.g.scale.set(0.45 + 0.55 * grown, 0.6 + 0.4 * grown, 0.5 + 0.5 * grown);
      for (const layer of width.layers) layer.material.opacity = layer.userData.a * gone;
      if (dt > 0 && rnd(this.n + time) < dt * 26)
        this.drip(width.g.position, this.q.set((rnd(this.n) - 0.5) * 2, 0.6, (rnd(this.n + 0.4) - 0.5) * 2), 0.04);
    });
    if (mesh?.two && fighter.move === 'tides')
      for (const call of TIDES.calls) if (passed(call)) this.spurt(this.on('wakizashi', BODY.short), 5, fighter.face, 1.6, 3, 0.045);
    if (fighter.hot && fighter.state !== 'dead' && fighter.state !== 'ignite' && (this.trickle += dt) > 0.16) {
      this.trickle = 0;
      if (this.giant.shown?.d > 0.8) this.drip(this.on('wakizashi', BODY.short * (0.5 + 0.5 * rnd(this.n))), this.q.set(0, 0, 0), 0.032);
    }
    for (const drop of this.drops) {
      drop.t += dt;
      const y = drop.from.y + drop.v.y * drop.t - 4.9 * drop.t * drop.t,
        down = y < 0.03;
      drop.m.visible = drop.t < 1.3;
      if (!drop.m.visible) continue;
      if (down && !drop.lies) drop.lies = drop.t;
      if (!down) drop.lies = 0;
      const sin = drop.lies || drop.t;
      drop.m.position.set(drop.from.x + drop.v.x * sin, Math.max(0.03, y), drop.from.z + drop.v.z * sin);
      const scale = drop.size * clamp((1.3 - drop.t) / 0.3);
      down ? drop.m.scale.set(scale * 1.8, scale * 0.25, scale * 1.8) : drop.m.scale.set(scale, scale * 1.5, scale);
    }
    this.last = time;
    this.id = fighter.state + fighter.move;
  }
  // He stabs himself: blood out of the wound, and then a rope of it from the sword's point to his left hand, where it draws together to a
  // blade.
  oath(fighter, time, passed) {
    const on = fighter.state === 'ignite';
    if (on && passed(OATH.stab)) this.spurt(this.on('chest', 0.05), 22, fighter.face + Math.PI, 2.6, 2.6, 0.06);
    if (on && passed(OATH.out)) this.spurt(this.on('chest', 0.05), 16, fighter.face, 2.2, 2.2, 0.06);
    if (on && passed(OATH.burst)) {
      this.spurt(this.on('wakizashi', BODY.short * 0.6), 10, fighter.face - 1.2, 2.4, 4, 0.05);
    }
    if (on && time > OATH.stab && time < OATH.out && rnd(this.n + time * 7) < 0.35)
      this.drip(this.on('chest', -0.02), this.q.set((rnd(this.n) - 0.5) * 0.6, 0.2, (rnd(this.n + 0.5) - 0.5) * 0.6), 0.045);
    const from = OATH.out + 0.08;
    if (!(this.rope.visible = on && time > from && time < OATH.hard)) return;
    const angle = this.on('katana', BODY.stick * 0.96).clone(),
      bones = this.on('stick_l', 0).clone(),
      grow = ease((time - from) / 0.22),
      end = ease((time - OATH.hand - 0.25) / (OATH.hard - OATH.hand - 0.25)),
      sag = 0.55 * (1 - end) + 0.1,
      array = this.rope.geometry.attributes.position.array;
    let count = 0,
      last = null;
    bones.lerpVectors(angle, bones, grow);
    angle.lerp(bones, end);
    const way = bones.clone().sub(angle),
      side = way
        .clone()
        .cross(this.q.set(0, 1, 0))
        .normalize(),
      up = side.clone().cross(way).normalize();
    for (let i = 0; i <= 14; i++) {
      const share = i / 14,
        colour = angle.clone().lerp(bones, share);
      colour.y -= sag * 4 * share * (1 - share);
      colour.addScaledVector(side, 0.07 * Math.sin(share * 9 + time * 11) * (1 - end));
      const radius = (0.03 + 0.022 * Math.sin(share * 14 - time * 16) + 0.05 * share * end) * (1 - 0.3 * end),
        row = Array.from({ length: 6 }, (unused, index) => {
          const angle = (index / 6) * 2 * Math.PI;
          return colour
            .clone()
            .addScaledVector(side, Math.cos(angle) * radius)
            .addScaledVector(up, Math.sin(angle) * radius);
        });
      if (last)
        for (let inner = 0; inner < 6; inner++) {
          const next = (inner + 1) % 6;
          for (const value of [last[inner], last[next], row[next], last[inner], row[next], row[inner]]) {
            array[count++] = value.x;
            array[count++] = value.y;
            array[count++] = value.z;
          }
        }
      last = row;
    }
    this.rope.geometry.attributes.position.needsUpdate = true;
  }
  // The lance: it is there at once along its whole way, stays as long as it can hurt, and then falls to drops.
  thrust(fighter, at, time, dt, passed) {
    const on = fighter.state === 'attack' && fighter.move === 'lance';
    if (on && time < LANCE.out && time > LANCE.out - 0.42 && rnd(this.n + time * 9) < dt * 60) {
      const scale = 1 - (LANCE.out - time) / 0.42;
      this.drip(this.on('wakizashi', BODY.short * scale), this.q.set(0, 0.5, 0), 0.05);
    }
    if (on && time >= LANCE.out) {
      if (this.shot > 5) {
        this.shot = 0;
        this.spurt(this.on('wakizashi', BODY.short), 8, fighter.face, 0.8, 5, 0.05);
        const place = this.on('wakizashi', BODY.short * 0.8);
        this.lance.position.set(at.x + Math.sin(fighter.face) * 0.6, place.y, at.z + Math.cos(fighter.face) * 0.6);
        this.lance.position.copy(place);
        this.lance.rotation.y = fighter.face;
      }
      this.shot = time - LANCE.out;
    } else if (this.shot < 9) this.shot += dt;
    const shot = this.shot,
      stays = LANCE.lasts + 0.03,
      over = stays + 0.14;
    this.lance.visible = shot < over && (on || shot > 0);
    if (!this.lance.visible) {
      if (!on) this.shot = 9;
      return;
    }
    const long = LANCE.long * Math.min(1, 0.25 + shot / 0.05),
      thin = 1 - ease((shot - stays) / 0.14),
      beat = 1 + 0.12 * Math.sin(shot * 90);
    this.lance.scale.set(Math.max(0.01, thin * beat), Math.max(0.01, thin * beat), long);
    this.core.visible = this.skin.visible = true;
    if (shot > stays && !this.broke) {
      this.broke = true;
      for (let i = 0; i < 16; i++) {
        const distance = ((i + rnd(i)) * LANCE.long) / 16;
        this.drip(
          this.p.set(
            this.lance.position.x + Math.sin(fighter.face) * distance,
            this.lance.position.y,
            this.lance.position.z + Math.cos(fighter.face) * distance,
          ),
          this.q.set((rnd(i + 0.2) - 0.5) * 1.2, 0.4, (rnd(i + 0.6) - 0.5) * 1.2),
          0.055,
        );
      }
    }
    if (shot <= stays) this.broke = false;
  }
}
