// What flashes about the Grand Wizard: the crystal of his staff, his bolt, the lightning out of the sky, and how he disappears and comes
// back.
// Only for show: where everything is comes from the rules (grand-wizard.js). Lightning is a chain of thin blocks along a crooked line,
// bright inside with a blue coat, that jumps to another shape about twenty times a second.
import * as THREE from 'three';
import { BODY_SIZES, BOLT_TIMES, STORM_TIMES, STREAM_TIMES, TELEPORT_MOVE_TIMES } from './grand-wizard-moves.js';
import { LIGHTNING_FLIGHT, hasVanished, isStreamFlowing, streamAt } from './grand-wizard.js';
import { FLIGHT_ENDINGS, spearPointAt } from '../../../engines/mob-abilities.js';
const clamp = x => Math.max(0, Math.min(1, x)),
  ease = x => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  },
  ADD = 2; // three's AdditiveBlending
const paint = (color, opacity = 1, more = {}) =>
  new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1, side: THREE.DoubleSide, ...more });
const noise = count => {
  const x = Math.sin(count * 127.1 + 311.7) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
};
const UP = new THREE.Vector3(0, 1, 0),
  CORE = '#F3FBFF',
  COAT = '#4F8DFF';
const strip = (start, end, material, low, high = low, sides = 40) => {
  const positions = [],
    at = (i, row, y) => [Math.sin((i * 2 * Math.PI) / sides) * row, y, Math.cos((i * 2 * Math.PI) / sides) * row];
  for (let i = 0; i < sides; i++)
    positions.push(
      ...at(i, start, low),
      ...at(i, end, high),
      ...at(i + 1, end, high),
      ...at(i, start, low),
      ...at(i + 1, end, high),
      ...at(i + 1, start, low),
    );
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return new THREE.Mesh(geometry, material);
};

const rod = strip(1, 1, null, -0.5, 0.5, 5).geometry; // a round piece of the line, one long and one thick
// One crooked line of n pieces.
class Arc {
  constructor(scene, count, order = 3) {
    this.core = paint(CORE);
    this.coat = paint(COAT, 0.75, { side: 0 }); // 0: the inside of the tube, seen only round the core, like an outline
    this.n = count;
    this.g = new THREE.Group();
    this.g.visible = false;
    scene.add(this.g);
    this.rods = [this.core, this.coat].map(mesh =>
      Array.from({ length: count }, () => {
        const shape = new THREE.Mesh(rod, mesh);
        shape.frustumCulled = false;
        shape.renderOrder = mesh === this.coat ? order : 0;
        this.g.add(shape);
        return shape;
      }),
    );
    this.a = new THREE.Vector3();
    this.b = new THREE.Vector3();
    this.d = new THREE.Vector3();
    this.w = new THREE.Vector3();
  }
  // from, to: its ends. wild: how far it strays. thick: at its beginning, and thin: at its end. seed: another number is another shape.
  set(from, to, { wild = 0.2, thick = 0.03, thin = thick, seed = 0, fade = 1 } = {}) {
    this.g.visible = fade > 0.02 && from.distanceToSquared(to) > 1e-6;
    if (!this.g.visible) return;
    const far = from.distanceTo(to),
      dir = this.d.subVectors(to, from).normalize(),
      x = new THREE.Vector3().crossVectors(dir, Math.abs(dir.y) < 0.9 ? UP : new THREE.Vector3(1, 0, 0)).normalize(),
      z = new THREE.Vector3().crossVectors(dir, x);
    const at = (i, row) => {
      const share = i / this.n,
        width = i && i < this.n ? wild : 0;
      return row
        .copy(from)
        .addScaledVector(dir, far * share)
        .addScaledVector(x, width * noise(seed * 17 + i * 3))
        .addScaledVector(z, width * noise(seed * 31 + i * 7 + 5));
    };
    this.coat.opacity = 0.75 * fade;
    for (let i = 0; i < this.n; i++) {
      at(i, this.a);
      at(i + 1, this.b);
      const length = this.a.distanceTo(this.b),
        width = (thick + ((thin - thick) * i) / this.n) * (0.35 + 0.65 * fade),
        way = this.w.subVectors(this.b, this.a).normalize();
      this.rods.forEach((rod, share) => {
        const mesh = rod[i],
          fighter = width * (share ? 2.2 : 1);
        mesh.position.lerpVectors(this.a, this.b, 0.5);
        mesh.quaternion.setFromUnitVectors(UP, way);
        mesh.scale.set(fighter, length + fighter * 0.6, fighter);
      });
    }
  }
  hide() {
    this.g.visible = false;
  }
}

export class GrandStorm {
  static absolute = true;
  constructor(scene, view, giant) {
    this.giant = giant;
    this.view = view;
    const add = mesh => {
        mesh.visible = false;
        scene.add(mesh);
        return mesh;
      },
      arcs = (count, share) => Array.from({ length: count }, () => new Arc(scene, share));
    this.shell = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), paint('#D5EEFF'));
    this.shell.scale.y = 1.4;
    this.halo = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10), paint(COAT, 0.09, { blending: ADD }));
    this.shell.position.y = this.halo.position.y = BODY_SIZES.mallow;
    giant.bones.staff.add(this.shell, this.halo);
    this.shards = Array.from({ length: 4 }, (unused, i) => ({
      m: add(new THREE.Mesh(new THREE.OctahedronGeometry(0.03, 0), paint(i % 2 ? '#8FD0FF' : '#D5EEFF'))),
      a: (i * Math.PI) / 2,
    })); // slivers of the same crystal that go round his staff
    this.wild = arcs(4, 4);
    this.bolt = arcs(2, 9);
    this.pour = arcs(4, 18);
    this.splash = arcs(7, 3);
    this.ball = add(new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), paint(CORE)));
    this.glow = add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), paint(COAT, 0.16, { blending: ADD })));
    this.flash = add(new THREE.Mesh(new THREE.OctahedronGeometry(1, 1), paint(CORE)));
    this.wave = add(new THREE.Mesh(new THREE.OctahedronGeometry(1, 1), paint(COAT, 0.5)));
    this.burst = arcs(6, 4);
    this.spots = STORM_TIMES.calls.map(() => {
      const nextRing = STORM_TIMES.ring,
        geometry = add(new THREE.Group()),
        parts = { g: geometry },
        ring = mesh => {
          geometry.add(mesh);
          return mesh;
        };
      parts.rim = ring(strip(nextRing - 0.04, nextRing + 0.05, paint('#1B1E3A', 0.9), 0.03));
      parts.edge = ring(strip(nextRing - 0.16, nextRing - 0.04, paint('#CFEBFF', 0.9), 0.034));
      parts.fill = ring(strip(0, nextRing - 0.16, paint('#3E6BFF', 0.4), 0.026));
      parts.close = ring(strip(0.86, 1, paint('#F3FBFF', 0.9), 0.038));
      parts.wave = ring(strip(0.8, 1, paint('#CFEBFF', 0.8), 0.045));
      parts.arcs = [new Arc(scene, 14), new Arc(scene, 8), new Arc(scene, 8)];
      parts.feet = arcs(4, 3);
      return parts;
    });
    this.doors = [0, 1].map(() => {
      const geometry = add(new THREE.Group()),
        parts = { g: geometry };
      parts.tube = [
        [0.3, 0.7],
        [0.55, 0.28],
      ].map(([width, opacity]) => {
        const mesh = strip(width, width * 0.9, paint(opacity > 0.5 ? CORE : COAT, opacity), 0, 3.4, 14);
        mesh.userData.a = opacity;
        geometry.add(mesh);
        return mesh;
      });
      parts.ring = strip(0.84, 1, paint('#CFEBFF', 0.9), 0.04);
      geometry.add(parts.ring);
      parts.arcs = arcs(3, 6);
      return parts;
    });
    this.all = [
      ...this.shards.map(shard => shard.m),
      this.ball,
      this.glow,
      this.flash,
      this.wave,
      ...this.spots.map(spot => spot.g),
      ...this.doors.map(door => door.g),
    ];
    this.lines = [
      ...this.wild,
      ...this.bolt,
      ...this.pour,
      ...this.splash,
      ...this.burst,
      ...this.spots.flatMap(spot => [...spot.arcs, ...spot.feet]),
      ...this.doors.flatMap(door => door.arcs),
    ];
    this.from = [0, 0];
    this.v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  }
  hide() {
    for (const mesh of this.all) mesh.visible = false;
    for (const line of this.lines) line.hide();
    this.shell.visible = this.halo.visible = false;
  }
  draw(fighter, at, time) {
    this.hide();
    const now = this.view.time,
      beat = Math.floor(now * 20),
      [point, turned, entry] = this.v,
      on = share => fighter.state === 'attack' && fighter.move === share,
      gone = hasVanished(fighter, time),
      floor = (x, z) => this.view.floor(x, z);
    if (gone) this.giant.root.visible = false;
    const casts = on('zap'),
      storms = on('storm'),
      pours = on('stream'),
      rise =
        casts && time < BOLT_TIMES.out
          ? ease((time - BOLT_TIMES.gather) / (BOLT_TIMES.out - 0.12 - BOLT_TIMES.gather))
          : storms
            ? ease((time - 0.3) / 0.4) * (1 - ease((time - 2.75) / 0.3))
            : pours
              ? ease((time - 0.3) / 0.5) * (1 - ease((time - STREAM_TIMES.to) / 0.3))
              : 0,
      spent = casts && time >= BOLT_TIMES.out ? 1 - ease((time - BOLT_TIMES.out - 0.1) / 0.5) : 0,
      live = fighter.state === 'dead' ? 1 - ease((time - 0.35) / 0.7) : 1,
      SIZE = this.giant.is.moves.BODY_SCALE;
    this.shell.visible = !gone && live > 0.02;
    this.shell.scale.set(1, 1.4, 1).multiplyScalar(Math.max(0.01, live * (1 + 0.1 * Math.sin(now * 7) + 0.55 * rise - 0.4 * spent)));
    this.shell.rotation.y = now * 1.6;
    this.halo.visible = !gone && live > 0.02;
    this.halo.scale.setScalar(Math.max(0.01, live * (0.8 + 0.7 * rise + 0.08 * Math.sin(now * 17))));
    const matrixWorld = this.giant.bones.staff.matrixWorld,
      head = entry.set(0, BODY_SIZES.mallow, 0).applyMatrix4(matrixWorld).clone();
    if (!gone && live > 0.05) {
      for (const { m: shard, a: nextShard } of this.shards) {
        const angle = nextShard + now * (1.7 + 3 * rise),
          radius = (0.2 + 0.03 * Math.sin(now * 2 + nextShard)) * (1 - 0.35 * rise) * SIZE;
        shard.visible = true;
        shard.position.set(
          head.x + Math.sin(angle) * radius,
          head.y + 0.05 * Math.sin(now * 2.3 + nextShard * 2),
          head.z + Math.cos(angle) * radius,
        );
        shard.scale.set(0.8, 1.5, 0.8).multiplyScalar(live);
        shard.rotation.y = angle;
      }
      // now and then a little spark, all the time while he is casting
      const busy = rise > 0.05 ? 1 : fighter.state !== 'dead' && noise(Math.floor(now * 6)) > 0.45 ? 0.35 : 0;
      if (busy)
        this.wild.forEach((arc, i) => {
          if (busy < 1 && i) return;
          const angle = noise(beat * 3 + i) * Math.PI,
            radius = (0.22 + 0.4 * rise) * (0.7 + 0.3 * noise(beat + i * 5));
          arc.set(
            head,
            point.set(head.x + Math.sin(angle) * radius, head.y + noise(beat * 5 + i) * radius, head.z + Math.cos(angle) * radius),
            { wild: 0.06 + 0.05 * rise, thick: 0.01 + 0.01 * rise, thin: 0.004, seed: beat + i * 9 },
          );
        });
    }
    if (storms) this.storm(fighter, time, head, beat);
    if (pours) this.stream(fighter, at, time, head, beat);
    if (on('blink')) this.door(fighter, at, time, beat);
    if (fighter.spearTime < 0) return;
    const fly = fighter.spearTime + (fighter.spearEndTime < 0 ? Math.max(0, time - fighter.stateTime) * (fighter.state === 'attack') : 0),
      since = fighter.spearEndTime < 0 ? -1 : fighter.spearTime - fighter.spearEndTime,
      nextPoint = spearPointAt(fighter, fighter.spearEndTime >= 0 ? fighter.spearEndTime : fly, LIGHTNING_FLIGHT);
    turned.set(nextPoint.x, nextPoint.y, nextPoint.z);
    // The bolt hangs on to the staff while it is young, and drags a tail behind it later.
    const tail = spearPointAt(fighter, Math.max(0, (fighter.spearEndTime >= 0 ? fighter.spearEndTime : fly) - 0.15), LIGHTNING_FLIGHT),
      fade = since < 0 ? 1 : 1 - since / 0.16;
    point.set(tail.x, tail.y, tail.z);
    if (fade > 0)
      this.bolt.forEach((arc, i) =>
        arc.set(point, turned, { wild: 0.13 + 0.1 * i, thick: i ? 0.01 : 0.018, thin: i ? 0.018 : 0.045, seed: beat + i * 13, fade }),
      );
    if (since < 0) {
      this.ball.visible = this.glow.visible = true;
      this.ball.position.copy(turned);
      this.ball.rotation.set(now * 9, now * 13, 0);
      this.glow.position.copy(turned);
      this.glow.scale.setScalar(1 + 0.15 * Math.sin(now * 40));
      return;
    }
    const share = since / LIGHTNING_FLIGHT.stays,
      back = fighter.spearEnding === FLIGHT_ENDINGS.parried ? -1 : 0.3,
      y = floor(nextPoint.x, nextPoint.z);
    if (share >= 1) return;
    this.flash.visible = since < 0.08;
    this.flash.position.copy(turned);
    this.flash.scale.setScalar(0.16 + 0.22 * clamp(since / 0.05));
    this.flash.rotation.set(since * 20, 1, 0);
    this.wave.visible = since < 0.24;
    this.wave.position.copy(turned);
    this.wave.scale.setScalar(0.15 + 0.55 * ease(since / 0.18));
    this.wave.material.opacity = 0.45 * (1 - ease(since / 0.24));
    this.burst.forEach((arc, i) => {
      const angle = i * 2.4 + noise(beat + i),
        radius = (0.35 + 0.75 * ease(since / 0.12)) * (1 + 0.3 * noise(beat * 3 + i));
      point.set(
        turned.x + Math.sin(angle) * radius + Math.sin(fighter.spearAngle) * radius * back,
        Math.max(y + 0.03, turned.y + noise(i * 3 + beat) * radius * 0.8),
        turned.z + Math.cos(angle) * radius + Math.cos(fighter.spearAngle) * radius * back,
      );
      arc.set(turned, point, { wild: 0.1, thick: 0.018, thin: 0.004, seed: beat + i * 7, fade: 1 - ease(share) });
    });
  }
  // A thin line shows where the stream will go. Then a thick crooked rope of lightning, with two thinner ones round it, that jumps all the
  // time; it splashes where it ends, and off whoever stands in it.
  stream(fighter, at, time, head, beat) {
    const [point, turned] = this.v,
      y = this.view.floor(at.x, at.z),
      geometry = time < STREAM_TIMES.from ? 0 : clamp((time - STREAM_TIMES.from) / 0.12) * (1 - clamp((time - STREAM_TIMES.to) / 0.18)),
      far = fighter.beamLength || 12,
      put = (distance, entry) => {
        const stream = streamAt({ ...fighter, x: at.x, z: at.z }, distance);
        return entry.set(stream.x, y + stream.up, stream.z);
      };
    put(far, turned);
    if (time >= 0.55 && time < STREAM_TIMES.from)
      this.pour[3].set(head, turned, { wild: 0.03, thick: 0.006, thin: 0.004, seed: beat, fade: 0.35 + 0.5 * ease((time - 0.55) / 0.5) });
    if (geometry <= 0.02 || time > STREAM_TIMES.to + 0.18) return;
    [
      [0.1, 0.06, 0.05],
      [0.24, 0.022, 0.018],
      [0.34, 0.014, 0.012],
    ].forEach(([wild, thick, thin], i) =>
      this.pour[i].set(head, turned, { wild, thick: thick * (1 + 0.2 * noise(beat + i)), thin, seed: beat + i * 29, fade: geometry }),
    );
    this.ball.visible = this.glow.visible = true;
    this.ball.position.copy(turned);
    this.ball.rotation.set(beat, beat * 2, 0);
    this.glow.position.copy(turned);
    this.glow.scale.setScalar(1.3 + 0.2 * noise(beat));
    const spray = (from, arc, count, radius) => {
      const angle = count * 2.4 + noise(beat + count) * 1.5;
      arc.set(
        from,
        point.set(
          from.x + Math.sin(angle) * radius,
          Math.max(y + 0.03, from.y + noise(beat * 3 + count) * radius),
          from.z + Math.cos(angle) * radius,
        ),
        { wild: 0.1, thick: 0.016, thin: 0.004, seed: beat + count * 7, fade: geometry },
      );
    };
    this.splash.slice(0, 4).forEach((arc, index) => spray(turned, arc, index, 0.7));
    const hurt = this.giant.sim.team.find(player => player.sinceHit < 0.2 && player.state !== 'dead');
    if (hurt && time < STREAM_TIMES.to) {
      put(Math.max(0.3, Math.min(far, Math.hypot(hurt.x - at.x, hurt.z - at.z) - 1.2)), turned);
      this.splash.slice(4).forEach((arc, index) => spray(turned, arc, index + 5, 0.6));
    }
  }
  // Each spot is marked by a ring that closes in on its middle until the lightning is there.
  storm(fighter, time, head, beat) {
    const [point, turned] = this.v;
    for (let share = 0; share < fighter.strikeSpots.length; share += 3) {
      const i = fighter.strikeSpots[share],
        parts = this.spots[i],
        x = fighter.strikeSpots[share + 1],
        z = fighter.strikeSpots[share + 2],
        y = this.view.floor(x, z),
        along = time - STORM_TIMES.calls[i],
        left = STORM_TIMES.falls - along,
        after = Math.max(0, -left),
        before = left > 0,
        seen = clamp(along / 0.1),
        out = clamp(1 - after / 0.4);
      if (along < 0 || after > 0.5) continue;
      parts.g.visible = true;
      parts.g.position.set(x, y, z);
      parts.rim.material.opacity = 0.85 * seen * out;
      parts.edge.material.opacity = 0.95 * seen * out * (before && left < 0.3 ? 0.6 + 0.4 * Math.sin(along * 50) : 1);
      parts.fill.material.opacity = seen * (before ? 0.2 + (0.34 * along) / STORM_TIMES.falls : 0.8 * out);
      parts.close.visible = before;
      parts.close.scale.set(
        Math.max(0.01, STORM_TIMES.ring * (0.08 + (0.92 * left) / STORM_TIMES.falls)),
        1,
        Math.max(0.01, STORM_TIMES.ring * (0.08 + (0.92 * left) / STORM_TIMES.falls)),
      );
      parts.close.material.opacity = 0.9 * seen;
      parts.wave.visible = !before && after < 0.4;
      const radius = 0.4 + 2.2 * ease(after / 0.4);
      parts.wave.scale.set(radius, 1, radius);
      parts.wave.material.opacity = 0.8 * (1 - after / 0.4);
      turned.set(x, y, z);
      if (along < 0.16)
        parts.arcs[1].set(head, point.set(head.x + noise(beat) * 0.6, head.y + 7, head.z + noise(beat + 4) * 0.6), {
          wild: 0.35,
          thick: 0.035,
          thin: 0.012,
          seed: beat + i,
          fade: 1 - ease(along / 0.16),
        }); // it goes up from his staff first
      if (!before && after < 0.3) {
        const fade = 1 - ease((after - 0.08) / 0.22);
        point.set(x + noise(i + 3) * 2.2, y + 17, z + noise(i + 8) * 2.2);
        const shape = i * 5 + Math.floor(after * 24);
        parts.arcs[0].set(point, turned, { wild: 0.75, thick: 0.1, thin: 0.085, seed: shape, fade });
        if (along > 0.2) parts.arcs[1].set(point, turned, { wild: 1.2, thick: 0.03, thin: 0.02, seed: shape + 40, fade });
        parts.arcs[2].set(
          point.set(x + noise(i + 3) * 2.2, y + 9, z + noise(i + 8) * 2.2),
          turned.set(x + noise(shape) * 2.2, y + 3.5, z + noise(shape + 2) * 2.2),
          { wild: 0.5, thick: 0.035, thin: 0.006, seed: shape + 80, fade },
        );
        turned.set(x, y + 0.05, z);
      }
      if (!before && after < 0.36)
        parts.feet.forEach((foot, index) => {
          const angle = index * 1.57 + noise(beat + index),
            size = STORM_TIMES.ring * (0.6 + 0.4 * ease(after / 0.1));
          foot.set(turned.set(x, y + 0.05, z), point.set(x + Math.sin(angle) * size, y + 0.06, z + Math.cos(angle) * size), {
            wild: 0.16,
            thick: 0.022,
            thin: 0.005,
            seed: beat + index * 3,
            fade: 1 - ease(after / 0.36),
          });
        });
    }
  }
  // A pillar of light where he goes, and soon after one where he will be, so that one can turn round in time.
  door(fighter, at, time, beat) {
    const [point, turned] = this.v;
    if (time < TELEPORT_MOVE_TIMES.moves - 0.02) this.from = [at.x, at.z];
    [
      [...this.from, TELEPORT_MOVE_TIMES.out, -0.1],
      [fighter.teleportX, fighter.teleportZ, TELEPORT_MOVE_TIMES.back, -0.24],
    ].forEach(([x, z, when, first], i) => {
      const parts = this.doors[i],
        share = time - when;
      if (share < first || share > 0.34) return;
      const y = this.view.floor(x, z),
        grown = share < 0 ? ease((share - first) / -first) : 1 - ease(share / 0.34);
      parts.g.visible = true;
      parts.g.position.set(x, y, z);
      for (const mesh of parts.tube) {
        mesh.material.opacity = mesh.userData.a * grown * (i && share < 0 ? 0.45 : 0.85);
        mesh.scale.set(
          Math.max(0.02, share < 0 ? grown * (i ? 0.7 : 1) : grown),
          1 + 0.25 * (1 - grown),
          Math.max(0.02, share < 0 ? grown * (i ? 0.7 : 1) : grown),
        );
      }
      const size = share < 0 ? 1.1 - 0.5 * grown : 0.6 + 1.5 * ease(share / 0.34);
      parts.ring.scale.set(size, 1, size);
      parts.ring.material.opacity = 0.9 * grown;
      parts.arcs.forEach((arc, index) => {
        const angle = index * 2.1 + noise(beat + index) * 0.8,
          bearing = angle + 1.2;
        arc.set(
          point.set(x + Math.sin(angle) * 0.55, y + 0.05, z + Math.cos(angle) * 0.55),
          turned.set(x + Math.sin(bearing) * 0.45, y + 2.5 + 0.4 * noise(beat + index * 4), z + Math.cos(bearing) * 0.45),
          { wild: 0.22, thick: 0.022, thin: 0.01, seed: beat + index * 11, fade: grown },
        );
      });
    });
  }
}
