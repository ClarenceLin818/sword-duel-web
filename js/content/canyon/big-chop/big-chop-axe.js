// The orc's axe while it is out of his hands: spinning end over end, red because it can't be parried, with the way it will still go marked
// on the floor
// and splinters where it bounces off. Only for show: where it is comes from the rules (OrcSim in big-chop.js).
import * as THREE from 'three';
import { FootDust } from '../../../drawing/foot-dust.js';
import { AXE_THROW_TIMES, RAM_TIMES, BODY_SIZES, BODY_SCALE, bossPose, bossBones, BOSS_MOVES } from './big-chop-moves.js';
import { THROWN_AXE, thrownAxeSpeed, isRamming } from './big-chop.js';
const clamp = x => Math.max(0, Math.min(1, x)),
  wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle)),
  PARTS = 32,
  LANE = 0.75,
  HIGH = 2.65,
  TILT = (25 * Math.PI) / 180;
// How far the haft leans forwards from upright, and how high the point it spins about is, when it leaves his hands and when he catches it.
const held = (time, moveId = 'hurl') => {
    const { at, y } = bossBones(bossPose(BOSS_MOVES[moveId], time)).axe;
    return [Math.atan2(y[2], y[1]), (at[1] + y[1] * AXE_THROW_TIMES.pivot) * BODY_SCALE];
  },
  [LEAVES, UP] = held(AXE_THROW_TIMES.out),
  [LANDS, DOWN] = held(AXE_THROW_TIMES.back),
  LOW = held(AXE_THROW_TIMES.out, 'skim')[1],
  FLAT = 0.8,
  SLOPE = (7 * Math.PI) / 180,
  CATCH = bossBones(bossPose(BOSS_MOVES.hurl, AXE_THROW_TIMES.back)).axe;
const throwing = fighter => fighter.state === 'attack' && (fighter.move === 'hurl' || fighter.move === 'skim');
export class FlyingAxe {
  constructor(scene, view, giant) {
    this.giant = giant;
    this.turned = new THREE.Group();
    this.aim = new THREE.Group();
    this.axe = new THREE.Group();
    this.axe.visible = false;
    for (const mesh of giant.bones.axe.children) this.axe.add(mesh.clone());
    scene.add(this.axe);
    this.axe.matrixAutoUpdate = false;
    const see = (color, opacity) =>
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });
    // the two ways on the floor, out and back
    this.lanes = [0, 1].map(() => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PARTS * 18), 3));
      const mesh = new THREE.Mesh(geometry, see('#ff3b2f', 0.4));
      mesh.frustumCulled = false;
      mesh.visible = false;
      scene.add(mesh);
      return mesh;
    });
    // the blur round the spinning axe
    const positions = [],
      radius = BODY_SIZES.blade + BODY_SIZES.half - AXE_THROW_TIMES.pivot,
      sides = 36;
    for (let i = 0; i < sides; i++) {
      const pointAt = (scale, distance) => [
        0,
        Math.cos((scale * 2 * Math.PI) / sides) * distance,
        Math.sin((scale * 2 * Math.PI) / sides) * distance,
      ];
      positions.push(
        ...pointAt(i, radius * 0.62),
        ...pointAt(i, radius),
        ...pointAt(i + 1, radius),
        ...pointAt(i, radius * 0.62),
        ...pointAt(i + 1, radius),
        ...pointAt(i + 1, radius * 0.62),
      );
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    this.blur = new THREE.Mesh(geometry, see('#ffd9cf', 0.22));
    this.blur.position.y = AXE_THROW_TIMES.pivot;
    this.axe.add(this.blur);
    const wood = ['#6E4632', '#96603F', '#B9774C'].map(colour => view.toon({ color: colour }));
    this.chips = Array.from({ length: 16 }, (unused, i) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.28 + 0.05 * (i % 4)), wood[i % 3]);
      mesh.visible = false;
      scene.add(mesh);
      return { m: mesh, a: (i / 16 - 0.5) * 2.6, v: 2.2 + ((i * 7) % 5) * 0.7, up: 2.5 + ((i * 5) % 7) * 0.55, spin: 5 + (i % 6) };
    });
    this.since = 9;
  }
  happened(event) {
    if (event.kind === 'bounce') this.due = true;
  }
  hide() {
    this.axe.visible = false;
    for (const lane of this.lanes) lane.visible = false;
    for (const chip of this.chips) chip.m.visible = false;
    this.since = 9;
    this.due = false;
  }
  draw(fighter, at, time, dt) {
    const giant = this.giant,
      sim = giant.sim,
      out = fighter.axeTime >= 0;
    giant.bones.axe.visible = !out;
    if (throwing(fighter) && fighter.lastHitIndex < 0 && time > AXE_THROW_TIMES.out - 0.36 && time < AXE_THROW_TIMES.out + 0.1)
      giant.warn.value = Math.max(giant.warn.value, 0.75);
    this.axe.visible = out;
    this.since += dt;
    if (this.since < 1.2) this.scatter();
    else for (const chip of this.chips) chip.m.visible = false;
    if (!out) {
      for (const lane of this.lanes) lane.visible = false;
      return;
    }
    const course = sim.course(fighter),
      now = Math.max(0, Math.min(course.total, fighter.axeTime + (time - fighter.stateTime) * thrownAxeSpeed(fighter))),
      angle = sim.axeAt(fighter, now, course),
      live = throwing(fighter);
    if (live) giant.warn.value = 0.55 + 0.15 * Math.sin(now * 22);
    if (this.due) {
      this.due = false;
      this.since = 0;
      this.from = [course.x, course.z, Math.atan2(course.mx - course.x, course.mz - course.z)];
    }
    this.wide = fighter.axeFromSide ? THROWN_AXE.flat.wide : LANE;
    if (fighter.axeFromSide) this.disc(fighter, angle, now, course);
    else {
      // It keeps spinning the same way when it bounces off, so on the way back it is seen from its other side.
      const front = fighter.axeAngle,
        back = Math.atan2(-angle.dx, -angle.dz),
        scale = angle.leg ? clamp((now - course.out) / 0.18) : 0,
        turn = front + wrap(back - front) * scale,
        count = Math.max(1, Math.round(course.total / THROWN_AXE.turn - (LANDS - LEAVES) / (2 * Math.PI))),
        lean = LEAVES + ((LANDS - LEAVES + count * 2 * Math.PI) * now) / course.total;
      const ends = Math.min(1, now / 0.25),
        near = clamp((course.total - now) / 0.25),
        tilt = TILT * Math.min(ends, near),
        high = (UP + (HIGH - UP) * ends) * near + DOWN * (1 - near),
        forwards = new THREE.Vector3(Math.sin(turn), 0, Math.cos(turn)),
        upright = new THREE.Vector3(0, 1, 0).applyAxisAngle(forwards, tilt),
        axeUp = upright.clone().multiplyScalar(Math.cos(lean)).addScaledVector(forwards, Math.sin(lean)),
        axeAhead = forwards.clone().multiplyScalar(Math.cos(lean)).addScaledVector(upright, -Math.sin(lean)),
        axeRight = axeUp.clone().cross(axeAhead),
        pivot = AXE_THROW_TIMES.pivot * BODY_SCALE;
      this.axe.matrix
        .makeBasis(axeRight, axeUp, axeAhead)
        .scale(new THREE.Vector3(BODY_SCALE, BODY_SCALE, BODY_SCALE))
        .setPosition(angle.x - axeUp.x * pivot, high - axeUp.y * pivot, angle.z - axeUp.z * pivot);
      this.blur.visible = ends >= 1 && near >= 1;
    }
    this.axe.matrixWorldNeedsUpdate = true;
    this.lane(
      this.lanes[0],
      x => sim.axeAt(fighter, x, course),
      Math.min(now, course.out),
      course.out,
      live && now < course.out ? 0.42 : 0,
    );
    this.lane(
      this.lanes[1],
      x => sim.axeAt(fighter, x, course),
      Math.max(now, course.out + 1e-6),
      course.total,
      live ? (angle.leg ? 0.42 : 0.16) : 0,
    );
  }
  // Thrown from the side it spins like a disc, nearly level, the edge always first, and rises into his open hand at the end.
  disc(fighter, angle, now, course) {
    const pointOf = (right, up, ahead, face) => {
        const sin = Math.sin(face),
          cos = Math.cos(face);
        return new THREE.Vector3(ahead * sin - right * cos, up, ahead * cos + right * sin);
      },
      ends = clamp(now / 0.2),
      near = clamp((course.total - now) / 0.32),
      count = Math.max(1, Math.round(course.total / THROWN_AXE.turn)),
      turn = (count * 2 * Math.PI * now) / course.total + wrap(fighter.axeAngle - fighter.facing) * (-now / course.total),
      tilt = SLOPE * Math.min(ends, near);
    const axeUp = pointOf(-Math.sin(turn), 0, Math.cos(turn), fighter.axeAngle),
      axeAhead = pointOf(-Math.cos(turn), 0, -Math.sin(turn), fighter.axeAngle),
      lean = pointOf(0, 0, 1, fighter.axeAngle);
    for (const elements of [axeUp, axeAhead]) elements.applyAxisAngle(lean, tilt);
    const axeRight = axeUp.clone().cross(axeAhead),
      mesh = new THREE.Matrix4().makeBasis(axeRight, axeUp, axeAhead),
      turned = this.turned.quaternion.setFromRotationMatrix(mesh);
    if (near < 1) {
      const y = pointOf(...CATCH.y, fighter.facing),
        z = pointOf(...CATCH.z, fighter.facing);
      turned.slerp(this.aim.quaternion.setFromRotationMatrix(mesh.makeBasis(y.clone().cross(z), y, z)), 1 - near * near * (3 - 2 * near));
    }
    const high = (LOW + (FLAT - LOW) * ends) * near + DOWN * (1 - near),
      up = new THREE.Vector3(0, AXE_THROW_TIMES.pivot * BODY_SCALE, 0).applyQuaternion(turned);
    this.axe.matrix.compose(
      new THREE.Vector3(angle.x - up.x, high - up.y, angle.z - up.z),
      turned,
      new THREE.Vector3(BODY_SCALE, BODY_SCALE, BODY_SCALE),
    );
    this.blur.visible = ends >= 1 && near >= 1;
  }
  // A strip on the floor along the way the axe takes between two moments.
  lane(mesh, where, from, to, seen) {
    if (!(mesh.visible = seen > 0 && to - from > 0.02)) return;
    mesh.material.opacity = seen;
    const array = mesh.geometry.attributes.position.array;
    let count = 0,
      last = null;
    for (let i = 0; i <= PARTS; i++) {
      const angle = where(from + ((to - from) * i) / PARTS),
        elements = [
          [angle.x + angle.dz * this.wide, 0.04, angle.z - angle.dx * this.wide],
          [angle.x - angle.dz * this.wide, 0.04, angle.z + angle.dx * this.wide],
        ];
      if (last)
        for (const pointOf of [last[0], last[1], elements[1], last[0], elements[1], elements[0]]) {
          array[count++] = pointOf[0];
          array[count++] = pointOf[1];
          array[count++] = pointOf[2];
        }
      last = elements;
    }
    mesh.geometry.attributes.position.needsUpdate = true;
  }
  scatter() {
    const [x, z, way] = this.from,
      since = this.since;
    for (const chip of this.chips) {
      const height = Math.max(0.06, 1.9 + chip.up * since - 7 * since * since),
        angle = way + chip.a;
      chip.m.visible = true;
      chip.m.position.set(x + Math.sin(angle) * chip.v * since, height, z + Math.cos(angle) * chip.v * since);
      if (height > 0.07) chip.m.rotation.set(chip.spin * since, angle, chip.spin * since * 0.6);
      chip.m.scale.setScalar(1 - clamp((since - 0.8) / 0.4));
    }
  }
}

// The dust of the shoulder charge: under the foot that scrapes the ground, behind his feet while he runs, and in front of them while he
// slides. His whole body flashes red together with his axe, and both stay red until he can't hurt anybody any more.
export class Trample extends FootDust {
  draw(fighter, at, time, dt) {
    this.tint();
    this.time += dt;
    const giant = this.giant,
      sin = Math.sin(fighter.facing),
      cos = Math.cos(fighter.facing),
      kick = (footId, count, value, size) => {
        const [x, z] = this.foot(at, fighter, footId);
        for (let i = 0; i < count; i++) this.puff(x, z, sin * value, cos * value, size);
      };
    if (isRamming(fighter) || (fighter.move === 'shoulder' && fighter.state === 'attack' && time > RAM_TIMES.run - 0.15))
      giant.warn.value = Math.max(giant.warn.value, 0.8 + 0.2 * Math.cos(time * 16));
    if (fighter.state === 'attack' && (fighter.move === 'shoulder' || isRamming(fighter)))
      giant.hit.value = Math.max(giant.hit.value, giant.warn.value); // all of him hurts, so all of him turns red, asked for by Clarence
    if (dt > 0 && fighter.state === 'attack') {
      if (fighter.move === 'shoulder' && time > 0.68 && time < 0.88) kick('r', 1, -3, 1.6);
      if (fighter.move === 'shoulder' && time >= RAM_TIMES.run) {
        const beat = Math.floor(((time - RAM_TIMES.run) / RAM_TIMES.cycle) * 2);
        if (beat !== this.beat) {
          this.beat = beat;
          kick(beat % 2 ? 'r' : 'l', 6, -2.2, 2.6);
          giant.onStep?.(1);
          this.view.bump?.(0.45);
        }
      }
      if (fighter.move === 'halt' && fighter.runSpeed > 1.5) for (const footId of ['r', 'l']) kick(footId, 1, 2.4, 2.4);
    }
    this.fly(dt);
  }
}
