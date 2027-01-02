// How the items look (items.js) when they come up out of a chest: one entry for each that can be in one, under its name. Our own designs.
import * as THREE from 'three';
import { FLASK_MODEL } from './flask-view.js';
import { makeShotgun, roundPiece } from './shotgun-view.js';

// What stands for the spin attack: three curved blades round a golden core. It turns flat, a little tilted, the way the attack goes.
const PINWHEEL = view => {
  const group = new THREE.Group(),
    mats = ['#FFE9A8', '#E9B44C', '#D8483A'].map(colour => view.toon({ color: colour, side: THREE.DoubleSide })),
    core = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), mats[1]);
  core.castShadow = true;
  group.add(core);
  for (let blade = 0; blade < 3; blade++) {
    const arm = new THREE.Group(),
      steps = 7,
      rings = [...Array(steps)].map((_, i) => {
        const share = i / (steps - 1),
          angle = share * 1.75,
          radius = 0.1 + 0.33 * share,
          halfWidth = 0.085 * Math.sin(Math.PI * Math.min(1, 0.18 + share * 0.82)) + 0.004,
          halfHeight = 0.03 * (1 - share) + 0.004,
          x = Math.cos(angle),
          z = -Math.sin(angle);
        return [
          [radius - halfWidth, 0],
          [radius, halfHeight],
          [radius + halfWidth, 0],
          [radius, -halfHeight],
        ].map(([across, y]) => [x * across, y, z * across]);
      });
    const mesh = new THREE.Mesh(roundPiece(rings), mats[blade ? 0 : 2]);
    mesh.castShadow = true;
    arm.add(mesh);
    arm.rotation.y = (blade * 2 * Math.PI) / 3;
    group.add(arm);
  }
  return group;
};

// make: the model, in metres, its middle at the origin. While it hovers it turns about the upright. tilt: how far it leans, in radians.
// turns: how fast it goes round, radians a second. lies: it lies on its side.
export const ITEM_MODELS = {
  spin: { make: PINWHEEL, tilt: 0.55, turns: 4 },
  gun: {
    lies: true,
    make: view => {
      const group = makeShotgun(view);
      group.scale.setScalar(0.0135);
      group.position.y = -0.2;
      return group;
    },
  },
  morepots: {
    make: view => {
      const mesh = view.mesh(FLASK_MODEL.tris, FLASK_MODEL.cols, null, view.toon({ vertexColors: true }));
      mesh.scale.setScalar(0.022);
      mesh.rotation.x = -Math.PI / 2;
      return mesh;
    },
  },
  souls: {
    make: view => {
      const group = new THREE.Group();
      [
        [0, 0, 1],
        [0.16, -0.14, 0.7],
        [-0.15, -0.12, 0.75],
        [0.04, 0.2, 0.6],
      ].forEach(([x, y, size], i) => {
        const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.13 * size, 0), view.toon({ color: i % 2 ? '#fff1c2' : '#ffc93c' }));
        mesh.position.set(x, y, (i % 2) * 0.06);
        mesh.castShadow = true;
        group.add(mesh);
      });
      return group;
    },
  },
};
