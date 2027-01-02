// The ground breaking where the orc lands: jagged cracks, tilted slabs, flying rocks and a ring of dust.
// Only for show. burst(x, z, time) starts it, update(time) draws it; the same time always gives the same picture.
import * as THREE from 'three';
const GROW = 0.12,
  HOLD = 3.2,
  LIFE = 6,
  REACH = 4.6,
  clamp = value => Math.max(0, Math.min(1, value));
export class GroundCracks {
  constructor(scene, view, seed = 7, tones = ['#96603F', '#B47A50', '#774C37'], dust = '#E3BC94') {
    // tones, dust: the colours of the ground
    this.now = 0;
    this.at = -1e9;
    const group = (this.root = new THREE.Group());
    group.visible = false;
    scene.add(group);
    let state = seed;
    const random = () => {
      state = (state + 0x6d2b79f5) | 0;
      let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
      mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
      return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
    // cracks: each a zigzag strip that narrows to a point, with a branch or two
    const positions = [],
      distances = [],
      strip = (angle, fromRadius, toRadius, width) => {
        const steps = 5,
          line = [];
        for (let i = 0; i <= steps; i++) {
          const share = i / steps,
            radius = fromRadius + (toRadius - fromRadius) * share,
            bend = angle + (i && i < steps ? (random() - 0.5) * 0.34 : 0),
            halfWidth = width * (1 - share) + 0.012;
          line.push([radius, bend, halfWidth]);
        }
        for (let i = 0; i < steps; i++) {
          const corner = ([radius, bend, halfWidth], side) => [
              Math.sin(bend) * radius + Math.cos(bend) * halfWidth * side,
              0,
              Math.cos(bend) * radius - Math.sin(bend) * halfWidth * side,
            ],
            corners = [corner(line[i], -1), corner(line[i], 1), corner(line[i + 1], 1), corner(line[i + 1], -1)];
          for (const j of [0, 1, 2, 0, 2, 3]) {
            positions.push(...corners[j]);
            distances.push(Math.hypot(corners[j][0], corners[j][2]) / REACH);
          }
        }
        return line;
      };
    for (let i = 0; i < 11; i++) {
      const angle = ((i + random() * 0.6) / 11) * 2 * Math.PI,
        radius = REACH * (0.72 + 0.28 * random()),
        line = strip(angle, 0.2, radius, 0.2 + 0.08 * random());
      for (const j of [2, 3])
        if (random() < 0.75)
          strip(line[j][1] + (random() < 0.5 ? -1 : 1) * (0.22 + 0.2 * random()), line[j][0], line[j][0] + 0.7 + random() * 0.7, 0.09);
    }
    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * 2 * Math.PI;
      positions.push(
        0,
        0,
        0,
        Math.sin(angle) * 0.62,
        0,
        Math.cos(angle) * 0.62,
        Math.sin(angle + 0.7) * 0.62,
        0,
        Math.cos(angle + 0.7) * 0.62,
      );
      distances.push(0, 0.1, 0.1);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('far', new THREE.Float32BufferAttribute(distances, 1));
    this.u = { grow: { value: 0 } };
    const material = (this.ink = new THREE.MeshBasicMaterial({
      color: '#2B2636',
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }));
    material.onBeforeCompile = shader => {
      shader.uniforms.grow = this.u.grow;
      shader.vertexShader =
        'attribute float far; varying float vFar;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFar=far;');
      shader.fragmentShader =
        'uniform float grow; varying float vFar;\n' +
        shader.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\nif (vFar>grow) discard;',
        );
    };
    const crackMesh = new THREE.Mesh(geometry, material);
    crackMesh.position.y = 0.025;
    group.add(crackMesh);
    const tone = tones.map(colour => view.toon({ color: colour })),
      rough = (width, height, depth) => {
        const box = new THREE.BoxGeometry(width, height, depth),
          places = box.attributes.position,
          seen = {};
        for (let i = 0; i < places.count; i++) {
          const corner = [places.getX(i), places.getY(i), places.getZ(i)].map(value => (value > 0 ? 1 : 0)).join(''),
            factors = (seen[corner] ??= [0.75 + random() * 0.4, 0.8 + random() * 0.3, 0.75 + random() * 0.4]);
          places.setXYZ(i, places.getX(i) * factors[0], places.getY(i) * factors[1], places.getZ(i) * factors[2]);
        }
        box.computeVertexNormals();
        return box;
      };
    this.slabs = [];
    for (let i = 0; i < 13; i++) {
      const angle = ((i + random() * 0.5) / 13) * 2 * Math.PI,
        radius = i % 2 ? 1.5 + random() * 0.6 : 2.7 + random() * 1.1,
        mesh = new THREE.Mesh(rough(0.55 + random() * 0.5, 0.26, 0.45 + random() * 0.45), tone[i % 3]);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.rotation.order = 'YXZ';
      group.add(mesh);
      this.slabs.push({ M: mesh, a: angle, r: radius, tilt: 0.35 + random() * 0.45, late: (radius / REACH) * GROW });
    }
    this.rocks = [];
    for (let i = 0; i < 22; i++) {
      const size = 0.09 + random() * 0.17,
        mesh = new THREE.Mesh(rough(size, size, size), tone[i % 3]);
      mesh.castShadow = true;
      group.add(mesh);
      this.rocks.push({
        M: mesh,
        a: random() * 2 * Math.PI,
        r: 0.6 + random() * 1.6,
        v: 1.5 + random() * 2.4,
        up: 4 + random() * 4.5,
        spin: 4 + random() * 8,
        q: size,
      });
    }
    this.puff = new THREE.MeshBasicMaterial({ color: dust, transparent: true, depthWrite: false });
    this.dust = [];
    for (let i = 0; i < 18; i++) {
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 1), this.puff);
      group.add(mesh);
      this.dust.push({ M: mesh, a: ((i + random() * 0.6) / 18) * 2 * Math.PI, q: 0.7 + random() * 0.7 });
    }
  }
  // The view calls these three. The clock stands still with the fight.
  happened(event) {
    if (event.kind === 'slam' && event.move === 'stomp') this.due = true;
  }
  draw(fighter, place, time, deltaSeconds) {
    this.now += deltaSeconds;
    if (this.due) {
      this.due = false;
      this.burst(place.x, place.z, this.now);
    }
    this.update(this.now);
  }
  hide() {
    this.due = false;
    this.clear();
  }
  burst(x, z, time) {
    this.root.position.set(x, 0, z);
    this.at = time;
  }
  clear() {
    this.at = -1e9;
    this.root.visible = false;
  }
  update(time) {
    const age = time - this.at;
    if (!(this.root.visible = age >= 0 && age < LIFE)) return;
    const fade = clamp((age - HOLD) / (LIFE - HOLD));
    this.u.grow.value = clamp(age / GROW) * 1.05;
    this.ink.opacity = 1 - fade;
    for (const slab of this.slabs) {
      const risen = clamp((age - slab.late) / 0.1),
        y = -0.32 + risen * 0.44 - fade * 0.6;
      slab.M.visible = risen > 0;
      slab.M.position.set(
        Math.sin(slab.a) * slab.r,
        y + 0.25 * Math.max(0, Math.sin(clamp((age - slab.late) / 0.3) * Math.PI)),
        Math.cos(slab.a) * slab.r,
      );
      slab.M.rotation.set(-slab.tilt * risen, slab.a, 0);
    }
    for (const rock of this.rocks) {
      const floor = rock.q * 0.4,
        land = (2 * rock.up) / 14,
        flightTime = Math.min(age, land),
        radius = rock.r + rock.v * flightTime;
      rock.M.position.set(
        Math.sin(rock.a) * radius,
        floor + rock.up * flightTime - 7 * flightTime * flightTime - fade * 0.4,
        Math.cos(rock.a) * radius,
      );
      rock.M.rotation.set(rock.spin * flightTime, rock.spin * flightTime * 0.7, rock.a);
    }
    const spread = clamp(age / 0.9),
      eased = 1 - (1 - spread) ** 3;
    this.puff.opacity = 0.8 * (1 - spread);
    for (const puff of this.dust) {
      const radius = 0.8 + 4 * eased;
      puff.M.visible = spread < 1;
      puff.M.position.set(Math.sin(puff.a) * radius, 0.2 + 0.5 * eased, Math.cos(puff.a) * radius);
      puff.M.scale.setScalar(puff.q * (0.5 + 1.1 * eased));
      puff.M.rotation.set(age, puff.a, 0);
    }
  }
}
