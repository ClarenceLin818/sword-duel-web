// Dust that heavy bodies stir up with their feet: a fixed number of small lumps that fly up, fall and shrink. It only reads the state.
// Who it belongs to extends FootDust with draw(), which says when to puff, and ends that with fly().
import * as THREE from 'three';
const LUMPS = 44;
export class FootDust {
  // Its places are on the ground of the arena, not round the body.
  static absolute = true;

  constructor(scene, view, giant) {
    this.view = view;
    this.giant = giant;
    this.time = 0;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.material = view.toon({ color: '#fff' });
    const shape = new THREE.OctahedronGeometry(1, 0);
    this.lumps = Array.from({ length: LUMPS }, () => {
      const lump = new THREE.Mesh(shape, this.material);
      lump.visible = false;
      lump.userData = { age: 9, life: 1 };
      this.root.add(lump);
      return lump;
    });
    this.next = 0;
  }

  happened() {}

  // One lump from this place, at this speed in metres per second.
  puff(x, z, speedX, speedZ, size = 1) {
    this.next = (this.next + 1) % LUMPS;
    const wave = Math.sin(this.next * 127.1 + this.time * 31.7) * 4375.5,
      chance = wave - Math.floor(wave),
      angle = chance * 6.283;
    this.lumps[this.next].userData = {
      age: 0,
      life: 0.4 + 0.35 * chance,
      x,
      z,
      speedX: speedX + Math.cos(angle) * 0.7,
      speedZ: speedZ + Math.sin(angle) * 0.7,
      speedUp: 0.9 + 1.3 * chance,
      size: size * (0.06 + 0.07 * ((chance * 7) % 1)),
    };
  }

  // Dust all round a foot that comes down.
  ring(x, z, count, speed, size) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * 2 * Math.PI,
        cos = Math.cos(angle),
        sin = Math.sin(angle);
      this.puff(x + cos * 0.2, z + sin * 0.2, cos * speed, sin * speed, size);
    }
  }

  // Where his right or left foot ('r' or 'l') is in the arena: [x, z].
  foot(at, fighter, side) {
    const bone = this.giant.bones['foot_' + side].matrix.elements,
      sin = Math.sin(fighter.facing),
      cos = Math.cos(fighter.facing),
      x = bone[12],
      z = bone[14];
    return [at.x + x * cos + z * sin, at.z - x * sin + z * cos];
  }

  // The colour of the ground he walks on, a little lighter.
  tint() {
    if (this.map === this.view.map) return;
    this.map = this.view.map;
    this.material.color.set(this.view.soil).lerp(new THREE.Color('#fff'), 0.3);
  }

  fly(seconds) {
    this.root.position.y = 0;
    for (const lump of this.lumps) {
      const dust = lump.userData;
      if (dust.age > dust.life) {
        lump.visible = false;
        continue;
      }
      dust.age += seconds;
      const age = dust.age,
        share = age / dust.life,
        height = Math.max(0, dust.speedUp * age - 2.6 * age * age),
        swell = share < 0.2 ? 0.6 + 2 * share : 1.25 * (1 - share);
      lump.visible = share < 1;
      lump.position.set(dust.x + dust.speedX * age, this.view.floor(dust.x, dust.z) + 0.04 + height, dust.z + dust.speedZ * age);
      lump.scale.setScalar(Math.max(0.001, dust.size * swell));
      lump.rotation.set(age * 5, dust.x, age * 3);
    }
  }

  hide() {
    for (const lump of this.lumps) {
      lump.visible = false;
      lump.userData.age = 9;
    }
  }
}
