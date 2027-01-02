// The shockwave of a boss's rage: a ring that runs outwards over the floor from his feet, with a flash where it starts and stones thrown up
// as it passes.
// Only for show. It is drawn from how far the wave has come by the rules (shockwaveDistance in boss.js), so what is seen is what hurts.
import * as THREE from 'three';
import { shockwaveDistance } from '../engines/boss.js';
const RING_STEPS = 64,
  STONES = 26,
  easeInOut = share => (share <= 0 ? 0 : share >= 1 ? 1 : share * share * (3 - 2 * share)),
  randomOf = n => {
    const value = Math.sin(n * 127.1 + 3.7) * 43758.5453;
    return value - Math.floor(value);
  };
export class ShockwaveView {
  // numbers: those of the wave, from the boss's own (spec.shock)
  constructor(scene, view, numbers) {
    this.S = numbers;
    this.root = new THREE.Group();
    this.root.visible = false;
    scene.add(this.root);
    const paint = (color, opacity) => {
      const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });
      material.userData.a = opacity;
      return material;
    };
    // rings of a cross-section [how far behind the front, how high], in metres. The front keeps its thickness while the ring grows, so the
    // corners are moved every frame.
    this.rings = [
      [
        [
          [0.1, 0.03],
          [-0.04, 0.03],
        ],
        '#2b2636',
        0.85,
      ],
      [
        [
          [-0.04, 0.03],
          [-numbers.deep, 0.03],
        ],
        numbers.color,
        0.42,
      ],
      [
        [
          [0, 0.03],
          [-0.22, 0.62],
        ],
        numbers.color,
        0.85,
      ],
      [
        [
          [-0.22, 0.62],
          [-0.42, 0.98],
        ],
        '#fff4d6',
        0.8,
      ],
    ].map(([cut, color, opacity], n) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RING_STEPS * 18), 3));
      const mesh = new THREE.Mesh(geometry, paint(color, opacity));
      mesh.frustumCulled = false;
      mesh.renderOrder = n;
      this.root.add(mesh);
      return { M: mesh, cut };
    });
    this.flash = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, 2 * Math.PI, 0, Math.PI / 2), paint('#fff4d6', 0.55));
    this.root.add(this.flash);
    const rock = view.toon({ color: new THREE.Color(numbers.color).lerp(new THREE.Color('#6b5a4c'), 0.65) });
    this.stones = Array.from({ length: STONES }, (_, i) => {
      const size = 0.1 + 0.13 * randomOf(i),
        mesh = new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.8, size), rock);
      mesh.castShadow = true;
      this.root.add(mesh);
      return {
        M: mesh,
        a: ((i + randomOf(i + 50) * 0.8) / STONES) * 2 * Math.PI,
        r: 1.6 + (numbers.reach - 2.2) * randomOf(i + 100),
        up: 0.5 + 0.9 * randomOf(i + 150),
        spin: 5 + 7 * randomOf(i + 200),
      };
    });
  }
  hide() {
    this.root.visible = false;
  }
  draw(fighter, place, time) {
    const numbers = this.S,
      way = shockwaveDistance(fighter, time),
      start = fighter.state === 'ignite' ? way : -1;
    if (!(this.root.visible = start >= 0)) return;
    this.root.position.set(place.x, 0, place.z);
    const out = Math.min(1, way / numbers.reach),
      front = Math.min(way, numbers.reach),
      left = 1 - easeInOut((way - numbers.reach * 0.72) / (numbers.reach * 0.28 + numbers.deep)),
      tall = 0.75 + 0.45 * Math.sin(Math.PI * Math.min(1, out * 1.1));
    for (const { M: mesh, cut } of this.rings) {
      const positions = mesh.geometry.attributes.position.array,
        [[fromRadius, fromHeight], [toRadius, toHeight]] = cut.map(([offset, height]) => [
          Math.max(0.01, front + offset),
          height > 0.1 ? height * tall : height,
        ]);
      let n = 0;
      const put = (step, radius, height) => {
        positions[n++] = Math.sin((step * 2 * Math.PI) / RING_STEPS) * radius;
        positions[n++] = height;
        positions[n++] = Math.cos((step * 2 * Math.PI) / RING_STEPS) * radius;
      };
      for (let step = 0; step < RING_STEPS; step++) {
        const jag = toHeight > 0.1 ? 1 + 0.1 * Math.sin(step * 9.7) : 1,
          nextJag = toHeight > 0.1 ? 1 + 0.1 * Math.sin(((step + 1) % RING_STEPS) * 9.7) : 1;
        put(step, fromRadius, fromHeight);
        put(step, toRadius, toHeight * jag);
        put(step + 1, toRadius, toHeight * nextJag);
        put(step, fromRadius, fromHeight);
        put(step + 1, toRadius, toHeight * nextJag);
        put(step + 1, fromRadius, fromHeight);
      }
      mesh.geometry.attributes.position.needsUpdate = true;
      mesh.material.opacity = mesh.material.userData.a * left;
    }
    const share = Math.min(1, out / 0.45);
    this.flash.visible = share < 1;
    this.flash.scale.setScalar(1.2 + 2.6 * easeInOut(share));
    this.flash.material.opacity = 0.55 * (1 - share);
    for (const stone of this.stones) {
      const since = (way - stone.r) / numbers.speed,
        flown = since / 0.42;
      if (!(stone.M.visible = flown > 0 && flown < 1)) continue;
      const radius = stone.r + since * 2.5;
      stone.M.position.set(Math.sin(stone.a) * radius, 4 * stone.up * flown * (1 - flown) + 0.05, Math.cos(stone.a) * radius);
      stone.M.rotation.set(since * stone.spin, stone.a, since * stone.spin * 0.7);
      stone.M.scale.setScalar(flown < 0.7 ? 1 : (1 - flown) / 0.3 + 0.001);
    }
  }
}
