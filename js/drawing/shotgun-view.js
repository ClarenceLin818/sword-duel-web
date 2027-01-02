// The shotgun on Scout Island: how it looks, the arm that fires it, and the shot itself. Our own design. The rules are in level-rules.js
// and player-tools.js.
import * as THREE from 'three';
import { LEVEL_ENGINE_RULES } from '../engines/level-rules.js';
import { modelKit } from '../engines/small-enemies/small-body-kit.js';
const { part, loft, limb, disc, drawn } = modelKit,
  GUN_RULES = LEVEL_ENGINE_RULES.gun;
const PAINT = { steel: '#5A566B', dark: '#3E3B4C', bore: '#17141E', brass: '#E9B44C', wood: '#9A5B31', wood2: '#7A4426', band: '#D8483A' };

// ---------- the model ----------
// Centimetres, as the weapons have it: y runs from the hand to the muzzle, x is up, and z to the side. Two short fat barrels, sawn off at
// both ends.
const MUZZLE = 47,
  HIGH = 7,
  START = 0.85; // START: metres from the middle of the player to the muzzle
const [GUN] = drawn(() => {
  part('gun');
  const slab = (rows, col) =>
    loft(
      rows.map(([y, low, high, halfWidth]) =>
        [
          [low, -halfWidth],
          [high, -halfWidth * 0.8],
          [high, halfWidth * 0.8],
          [low, halfWidth],
        ].map(([x, z]) => [x, y, z]),
      ),
      col,
    );
  slab(
    [
      [4, -5, 4, 3.4],
      [-5, -9, 0, 3.8],
      [-17, -15, -6, 3.6],
    ],
    'wood2',
  );
  slab(
    [
      [-16.5, -15.5, -5.5, 4.1],
      [-19.5, -17, -7.5, 3.6],
    ],
    'brass',
  ); // the grip, bent down
  slab(
    [
      [1, -1, 11, 5.4],
      [15, -1, 12, 6.4],
    ],
    'dark',
  );
  slab(
    [
      [14, -2.5, 4, 5.8],
      [33, -1, 4, 5],
    ],
    'wood',
  ); // where it breaks open, and the fore-end
  for (const side of [-1, 1]) {
    limb(
      [HIGH, 13, side * 4.4],
      [HIGH, MUZZLE, side * 4.4],
      [
        [0, 4.9],
        [1, 4.7],
      ],
      'steel',
      8,
    );
    limb(
      [HIGH, MUZZLE - 6, side * 4.4],
      [HIGH, MUZZLE, side * 4.4],
      [
        [0, 5.6],
        [1, 5.9],
      ],
      'brass',
      8,
    );
    limb(
      [HIGH, MUZZLE - 0.5, side * 4.4],
      [HIGH, MUZZLE + 0.4, side * 4.4],
      [
        [0, 3.7],
        [1, 3.7],
      ],
      'bore',
      8,
    );
  }
  slab(
    [
      [24, 1.5, 12.6, 10],
      [27.5, 1.5, 12.6, 10],
    ],
    'band',
  );
  limb(
    [13, 42, 0],
    [15.5, 42, 0],
    [
      [0, 1.5],
      [1, 1],
    ],
    'brass',
    6,
  );
  for (const side of [-1.6, 1.8])
    limb(
      [11, 3, side],
      [15, 0.5, side],
      [
        [0, 1.5],
        [1, 1.7],
      ],
      'brass',
      6,
    ); // a red band, the bead and the hammers
  limb(
    [-2.5, 3, 0],
    [-2.5, 9, 0],
    [
      [0, 1.1],
      [1, 1.1],
    ],
    'brass',
    5,
  );
});

export const makeShotgun = view => {
  const pal = {};
  return view.mesh(
    GUN.v,
    GUN.c.map(colour => (pal[colour] ??= new THREE.Color(PAINT[colour]))),
    null,
    view.toon({ vertexColors: true }),
    1,
  );
};

// Any convex piece from its rings of points, flat shaded. round: a ring about the y axis.
export const roundPiece = rings => {
  const [built] = drawn(() => {
      part('piece');
      loft(rings, '');
    }),
    geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(built.v, 3));
  geometry.computeVertexNormals();
  return geometry;
};

export const ringOfPoints = (radius, y, count) =>
  Array.from({ length: count }, (_, i) => [
    Math.cos(((i + 0.5) / count) * 2 * Math.PI) * radius,
    y,
    Math.sin(((i + 0.5) / count) * 2 * Math.PI) * radius,
  ]);

// ---------- the arm ----------
const easeInOut = share => {
    share = Math.min(1, Math.max(0, share));
    return share * share * (3 - 2 * share);
  },
  between = (from, to, share) => from.map((value, j) => value + (to[j] - value) * share);
// How far the arm is up this many seconds after the button, from 0 to 1, and how hard it is thrown up by the shot.
export const armRaised = time =>
  easeInOut(time / (GUN_RULES.at * 0.85)) * (1 - easeInOut((time - GUN_RULES.free - 0.02) / (GUN_RULES.total - GUN_RULES.free - 0.02)));
const kicked = time => {
  const since = time - GUN_RULES.at;
  return since < 0 ? 0 : since < 0.045 ? since / 0.045 : Math.exp(-(since - 0.045) / 0.11);
};

// The pose with the shotgun in the left hand, stretched out in front, the left shoulder forwards. The other weapon stays in the right
// hand, held out of the way.
export const shootingPose = (pose, time) => {
  const share = armRaised(time),
    kick = kicked(time),
    free = pose.l && (pose.lw ?? 1) < 0.5,
    direction = pose.d || [0, 1, 0],
    length = Math.hypot(...direction),
    span = pose.hs ?? 0.18,
    from = free ? pose.l : pose.g.map((value, j) => value - (direction[j] / length) * span),
    away = from[0] > 0.05 ? between(from, [-0.2, 0.9, 0.2], easeInOut(share * 1.6)) : from;
  return {
    ...pose,
    l: between(away, [-0.1, 1.12 + 0.13 * kick, 0.6 - 0.12 * kick], share),
    lw: pose.lw ?? 1,
    ld: between([-0.2, -0.75, 0.6], [0.1, 0.02 + 0.55 * kick, 1], share),
    le: between([0, 0.6, 0.8], [0, 1, -0.02 - 0.55 * kick], share),
    p: [pose.p[0], pose.p[1] - 0.05 * share, pose.p[2] - 0.05 * kick * share],
    c: [pose.c[0] + (5 - 15 * kick) * share, pose.c[1] - (pose.c[1] + 34) * share, pose.c[2] * (1 - share)],
    g: between(pose.g, [0.4, 0.84, 0.02], share * 0.85),
    d: between(
      direction.map(value => value / length),
      [0.3, 0.52, -0.55],
      share * 0.85,
    ),
  };
};

// ---------- in the hand, on the back, and the shot ----------
export class ShotgunView {
  constructor(view) {
    this.view = view;
    this.hand = new THREE.Group();
    this.hand.matrixAutoUpdate = false;
    this.gun = makeShotgun(view);
    this.hand.add(this.gun);
    this.back = makeShotgun(view);
    this.shots = [];
    this.tip = new THREE.Vector3();
    // On the back it hangs across, muzzle down to the right.
    this.back.matrixAutoUpdate = false;
    this.back.matrix
      .makeBasis(new THREE.Vector3(0.64, 0, 0.77), new THREE.Vector3(-0.77, 0, 0.64), new THREE.Vector3(0, -1, 0))
      .setPosition(12, 21, 97);
    this.build();
  }
  // figure: the player's, bones: his bones now, time: seconds since the button, or less than 0. has: the shotgun is his.
  hold(figure, bones, time, has) {
    if (this.worn !== figure) {
      this.worn = figure;
      figure.up.add(this.hand);
      figure.bones.spine_03.add(this.back);
    }
    const out = has && time >= 0 && !!bones.w2 && armRaised(time) > 0.02;
    this.hand.visible = out;
    this.back.visible = has && !out;
    if (out) this.hand.matrix.copy(bones.w2);
  }
  build() {
    const scene = this.view.S,
      paint = options => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, ...options });
    this.fx = new THREE.Group();
    this.fx.visible = false;
    scene.add(this.fx);
    // the flash: a star of long spikes, pale inside
    this.flash = new THREE.Group();
    for (const [colour, size] of [
      ['#ff8a1f', 1],
      ['#ffe27a', 0.72],
      ['#ffffff', 0.42],
    ]) {
      const material = paint({ color: colour });
      for (let i = 0; i < 9; i++) {
        const angle = i * 2.4,
          spread = i ? 0.32 + 0.12 * (i % 3) : 0,
          spike = new THREE.Mesh(
            roundPiece([
              ringOfPoints(0.02 * size, 0, 4),
              ringOfPoints(0.13 * size, 0.12 * size, 4),
              ringOfPoints(0.004, (i ? 0.75 + 0.25 * (i % 2) : 1.35) * size, 4),
            ]),
            material,
          );
        spike.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3(Math.sin(angle) * spread * 1.8, Math.cos(angle) * spread * 1.8, 1).normalize(),
        );
        spike.renderOrder = 3 - size;
        this.flash.add(spike);
      }
    }
    this.fx.add(this.flash);
    this.shotMat = paint({ color: '#ffd76a' });
    this.pellets = [...Array(16)].map((_, i) => {
      const radius = Math.sqrt((i + 0.5) / 16),
        angle = i * 2.39996,
        pellet = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), this.shotMat);
      pellet.userData = {
        side: Math.sin(angle) * radius * GUN_RULES.arc,
        up: Math.cos(angle) * radius * GUN_RULES.arc * 0.62,
        far: GUN_RULES.far * (0.86 + 0.14 * ((i * 0.618) % 1)),
      };
      this.fx.add(pellet);
      return pellet;
    });
    // what the shot covers: a cone of light as long and as wide as the rules count. Only in God mode, asked for by Clarence
    this.sprayMat = paint({ color: '#ffb52e', side: THREE.DoubleSide });
    this.rimMat = paint({ color: '#fff1b0', side: THREE.DoubleSide });
    const width = Math.tan(GUN_RULES.arc),
      length = GUN_RULES.far - START,
      flatness = 0.62,
      oval = (depth, factor = 1) =>
        Array.from({ length: 12 }, (_, i) => {
          const angle = (i * Math.PI) / 6,
            radius = (depth + START) * width * factor;
          return [Math.cos(angle) * radius, Math.sin(angle) * radius * flatness, depth];
        });
    const skin = rows => {
      const positions = [];
      for (let j = 0; j + 1 < rows.length; j++)
        for (let i = 0; i < 12; i++) {
          const next = (i + 1) % 12,
            [a, b, c, d] = [rows[j][i], rows[j][next], rows[j + 1][next], rows[j + 1][i]];
          positions.push(...a, ...b, ...c, ...a, ...c, ...d);
        }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      return geometry;
    };
    this.spray = new THREE.Group();
    this.spray.add(
      new THREE.Mesh(skin([oval(0, 0.4), oval(length)]), this.sprayMat),
      new THREE.Mesh(skin([oval(length - 0.1), oval(length)]), this.rimMat),
    );
    for (let i = 0; i < 8; i++) {
      const angle = ((i + 0.5) * Math.PI) / 4,
        radius = GUN_RULES.far * width,
        ray = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), this.rimMat);
      ray.position.set(Math.cos(angle) * radius * 0.55, Math.sin(angle) * radius * 0.55 * flatness, length * 0.55);
      ray.lookAt(Math.cos(angle) * radius, Math.sin(angle) * radius * flatness, length);
      ray.scale.set(0.018, 0.018, length * 0.42);
      this.spray.add(ray);
    }
    for (const ray of this.spray.children) ray.renderOrder = 1;
    this.fx.add(this.spray);
    this.smoke = [...Array(12)].map((_, i) => {
      const puff = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), this.view.toon({ color: i % 3 ? '#efe9e0' : '#cfc6c0' }));
      puff.userData = {
        side: (((i * 0.618) % 1) - 0.5) * 0.75,
        up: (((i * 0.382) % 1) - 0.3) * 0.4,
        far: 0.5 + 1.5 * ((i * 0.754) % 1),
        size: 0.13 + 0.13 * ((i * 0.29) % 1),
      };
      this.fx.add(puff);
      return puff;
    });
    this.t = 9;
  }
  fire(face, cone) {
    this.t = 0;
    this.cone = cone;
    this.face = face;
    this.fresh = true;
  }
  frame(deltaSeconds) {
    if (this.fresh) {
      this.fresh = false;
      if (this.hand.visible) this.tip.set(HIGH, MUZZLE, 0).applyMatrix4(this.gun.matrixWorld);
      else this.tip.copy(this.worn.root.position).add(new THREE.Vector3(Math.sin(this.face) * 0.8, 1.2, Math.cos(this.face) * 0.8));
      this.fx.position.copy(this.tip);
      this.fx.rotation.y = this.face;
    } else this.t += deltaSeconds;
    const time = this.t;
    this.fx.visible = time < 0.8;
    if (time >= 0.8) return;
    const flashShare = time / 0.085;
    this.flash.visible = flashShare < 1;
    this.flash.scale.setScalar(
      Math.max(0.01, 0.7 + 0.6 * Math.sin(Math.min(1, flashShare) * Math.PI * 0.6)) * (flashShare > 0.6 ? 1 - (flashShare - 0.6) * 1.6 : 1),
    );
    // The cone shoots out to its full length, stays for a moment and fades.
    const grown = Math.min(1, time / 0.07),
      strength = 1 - easeInOut((time - 0.16) / 0.34);
    this.spray.visible = !!this.cone && strength > 0;
    this.spray.scale.set(grown, grown, grown);
    this.sprayMat.opacity = 0.34 * strength;
    this.rimMat.opacity = 0.85 * strength;
    // The pellets fly out along it.
    const flown = Math.min(1, time / 0.13);
    this.shotMat.opacity = 1 - Math.max(0, (flown - 0.6) / 0.4);
    for (const pellet of this.pellets) {
      const course = pellet.userData,
        distance = 0.35 + (course.far - 0.35) * flown;
      pellet.visible = flown < 1;
      pellet.position.set(Math.sin(course.side) * distance, Math.sin(course.up) * distance, Math.cos(course.side) * distance);
      pellet.rotation.set(-course.up, course.side, 0, 'YXZ');
      pellet.scale.set(0.045, 0.045, 0.55);
    }
    const faded = time / 0.8,
      eased = 1 - (1 - faded) ** 3;
    for (const puff of this.smoke) {
      const course = puff.userData;
      puff.position.set(
        Math.sin(course.side) * course.far * eased * 1.3,
        course.up * eased + 0.55 * faded * faded,
        Math.cos(course.side) * course.far * eased,
      );
      puff.scale.setScalar(Math.max(0.001, course.size * (0.5 + 1.2 * eased) * (1 - faded) ** 0.7));
      puff.rotation.set(faded * 3 + course.side * 9, course.far * 5, 0);
    }
  }
}

// ---------- the Gods' gift ----------
// The shotgun as it waits to be picked up, see helping-hand.js: it drops out of the sky, then turns slowly in a pillar of light. Everyone
// sees only their own.
export class GiftView {
  constructor(view) {
    const light = (radius, height, opacity) => {
      const mesh = new THREE.Mesh(
        roundPiece([ringOfPoints(radius, 0, 10), ringOfPoints(radius * 0.8, height, 10)]),
        new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }),
      );
      this.root.add(mesh);
      return mesh;
    };
    this.t = 0;
    this.root = new THREE.Group();
    this.gun = makeShotgun(view);
    this.gun.scale.setScalar(0.018);
    this.spin = new THREE.Group();
    this.spin.add(this.gun);
    this.root.add(this.spin);
    this.gun.rotation.set(0, 0, 1.25);
    this.gun.position.set(0.25, -0.1, 0);
    this.rays = [light(0.5, 7, 0.16), light(0.24, 7, 0.26)];
    this.ring = light(0.62, 0.05, 0.7);
    view.S.add(this.root);
  }
  frame(isOn, x, y, z, deltaSeconds) {
    if (!isOn) {
      this.root.visible = false;
      this.t = 0;
      return;
    }
    this.t = (this.root.visible ? this.t : 0) + deltaSeconds;
    this.root.visible = true;
    this.root.position.set(x, y, z);
    const fallen = Math.min(1, this.t / 0.45);
    this.spin.position.y = 0.75 + 6 * (1 - fallen * fallen) + 0.06 * Math.sin(this.t * 2.4) * fallen;
    this.spin.rotation.y = this.t * 1.5;
    for (const [i, ray] of this.rays.entries()) ray.material.opacity = (i ? 0.26 : 0.16) * (1 + 0.25 * Math.sin(this.t * 3 + i));
  }
}
