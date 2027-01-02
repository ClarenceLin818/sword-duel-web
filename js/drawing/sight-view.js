// Draws where every mob on the way to a boss sees, as a cone of light on the ground. Only in God mode. What he sees comes from sight.js.
import * as THREE from 'three';
import { LEVEL_ENGINE_RULES } from '../engines/level-rules.js';
import { SIGHT_RAYS, SIGHT_RINGS, visibleAlongRay, isWatching } from '../rules/sight.js';

const SHOWN = 45,
  LIFT = 0.13,
  MOST = 1.5,
  // how near a mob has to be for his cone to be drawn and how far it lies above the ground, in metres. MOST: how long a frame may take over
  // looking, in milliseconds. CELL: the ground's height is remembered every so many metres
  CELL = 0.5;
const INK = { calm: '#ffe14a', after: '#ff3b30' }; // after: he is after somebody

const VERTEX = `attribute float seen; attribute vec2 polar; varying float vSeen; varying vec2 vPolar;
void main() { vSeen=seen; vPolar=polar; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
// Clear in the middle and with a line along its edge, wherever that is.
const FRAGMENT = `uniform vec3 ink; uniform float full; varying float vSeen; varying vec2 vPolar;
void main() {
  if (vSeen<.5) discard;
  float rim=min((${LEVEL_ENGINE_RULES.sees.toFixed(1)}-vPolar.x),(${LEVEL_ENGINE_RULES.cone.toFixed(5)}-abs(vPolar.y))*vPolar.x);
  float cut=(vSeen-.5)/max(fwidth(vSeen),1e-4);
  float line=max(1.-smoothstep(.06,.10,rim),vSeen<.999?1.-smoothstep(1.5,2.5,cut):0.);
  gl_FragColor=vec4(ink,mix(.26,.9,line)*full);
  #include <colorspace_fragment>
}`;

class Cone {
  constructor(scene) {
    const count = SIGHT_RAYS * (SIGHT_RINGS + 1),
      geometry = new THREE.BufferGeometry(),
      polar = new Float32Array(count * 2),
      index = [];
    this.keys = Array(SIGHT_RAYS).fill('');
    this.next = 0;
    for (let i = 0; i < SIGHT_RAYS; i++)
      for (let j = 0; j <= SIGHT_RINGS; j++) {
        const corner = i * (SIGHT_RINGS + 1) + j;
        polar[corner * 2] = j ? (LEVEL_ENGINE_RULES.sees * j) / SIGHT_RINGS : 0;
        polar[corner * 2 + 1] = LEVEL_ENGINE_RULES.cone * ((2 * i) / (SIGHT_RAYS - 1) - 1);
        if (i && j) {
          const before = corner - SIGHT_RINGS - 1;
          index.push(before - 1, before, corner, before - 1, corner, corner - 1);
        }
      }
    geometry.setIndex(index);
    geometry.setAttribute('polar', new THREE.BufferAttribute(polar, 2));
    this.at = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
    this.seen = new THREE.BufferAttribute(new Float32Array(count), 1);
    geometry.setAttribute('position', this.at);
    geometry.setAttribute('seen', this.seen);
    this.mesh = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: { ink: { value: new THREE.Color(INK.calm) }, full: { value: 1 } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    scene.add(this.mesh);
  }
  // Looks along one ray that is out of date. False when there is none. whole: every ray has been looked along at least once; until then
  // nothing is drawn.
  look(sim, mob, low) {
    const key = [mob.x.toFixed(2), mob.z.toFixed(2), mob.facing.toFixed(2), low, !!sim.through].join();
    for (let n = 0; n < SIGHT_RAYS; n++) {
      const ray = (this.next + n) % SIGHT_RAYS;
      if (this.keys[ray] === key) continue;
      const start = ray * (SIGHT_RINGS + 1),
        sights = visibleAlongRay(sim, mob, ray, low);
      this.seen.array[start] = 1;
      sights.forEach((sight, j) => {
        this.seen.array[start + 1 + j] = sight;
      });
      this.seen.needsUpdate = true;
      this.keys[ray] = key;
      this.next = (ray + 5) % SIGHT_RAYS;
      this.whole ||= this.keys.every(key => key);
      return true;
    }
    this.whole = true;
    return false;
  }
  // Lays it on the ground in front of him.
  lay(x, z, face, floor) {
    const positions = this.at.array,
      polar = this.mesh.geometry.attributes.polar.array;
    for (let corner = 0; corner < positions.length / 3; corner++) {
      const radius = polar[corner * 2],
        angle = face + polar[corner * 2 + 1],
        cornerX = x + Math.sin(angle) * radius,
        cornerZ = z + Math.cos(angle) * radius;
      positions[corner * 3] = cornerX;
      positions[corner * 3 + 1] = floor(cornerX, cornerZ) + LIFT;
      positions[corner * 3 + 2] = cornerZ;
    }
    this.at.needsUpdate = true;
  }
}

export class SightCones {
  constructor(scene) {
    this.scene = scene;
    this.all = new Map();
    this.high = new Map();
    this.first = 0;
  }
  // The ground's height between the four nearest places where it is known. Asking the land itself every time would be too slow.
  floor = (x, z, storey = 0) => {
    const cellX = x / CELL,
      cellZ = z / CELL,
      i = Math.floor(cellX),
      j = Math.floor(cellZ),
      shareX = cellX - i,
      shareZ = cellZ - j,
      heightAt = (column, row) => {
        const key = (column * 4096 + row) * 4 + storey;
        let height = this.high.get(key);
        if (height === undefined) this.high.set(key, (height = this.land.ground(column * CELL, row * CELL, storey)));
        return height;
      };
    return (
      (heightAt(i, j) * (1 - shareX) + heightAt(i + 1, j) * shareX) * (1 - shareZ) +
      (heightAt(i, j + 1) * (1 - shareX) + heightAt(i + 1, j + 1) * shareX) * shareZ
    );
  };
  // places: where everyone is drawn. me: whose screen this is.
  frame(sim, places, me, deltaSeconds) {
    const isOn = !!sim?.opts.island && !!sim.god,
      fighters = sim?.state.fighters,
      player = fighters?.[me],
      near = [];
    if (!isOn && !this.all.size) return;
    if (isOn && this.land !== sim.land) {
      this.land = sim.land;
      this.high.clear();
      for (const cone of this.all.values()) {
        cone.keys.fill('');
        cone.whole = false;
      }
    }
    if (isOn && player.cannonTime < 0 && !player.onBossIsland)
      for (let i = 1; i < fighters.length; i++)
        if (isWatching(sim, i) && Math.hypot(places[i].x - places[me].x, places[i].z - places[me].z) < SHOWN) near.push(i);
    for (const [i, cone] of this.all)
      if (!near.includes(i)) {
        cone.mesh.visible = false;
        cone.face = null;
      }
    if (!near.length) return;
    let fresh = 0;
    for (const i of near) {
      let cone = this.all.get(i);
      if (!cone) {
        if (fresh++) continue;
        this.all.set(i, (cone = new Cone(this.scene)));
      } // one new one a frame
      const fighter = fighters[i],
        turn = cone.face == null ? 0 : Math.atan2(Math.sin(fighter.facing - cone.face), Math.cos(fighter.facing - cone.face));
      cone.face = cone.face == null ? fighter.facing : cone.face + turn * (1 - Math.exp(-deltaSeconds * 32));
      const { mesh } = cone,
        { ink, full } = mesh.material.uniforms,
        place = [places[i].x, places[i].z, cone.face].map(value => value.toFixed(3)).join();
      mesh.visible = !!cone.whole;
      ink.value.set(fighter.mood === 'after' ? INK.after : INK.calm);
      full.value = Math.min(1, (SHOWN - Math.hypot(places[i].x - places[me].x, places[i].z - places[me].z)) / 6);
      if (cone.place !== place) {
        cone.place = place;
        cone.lay(places[i].x, places[i].z, cone.face, (x, z) => this.floor(x, z, fighter.storey || 0));
      }
    }
    // First whoever isn't drawn yet, the nearest first, then a ray for each in turn, until the time is up.
    const start = performance.now(),
      much = i => Math.hypot(places[i].x - places[me].x, places[i].z - places[me].z),
      todo = near.filter(i => this.all.has(i)),
      look = i => this.all.get(i).look(sim, fighters[i], !!player.crouching),
      late = todo.filter(i => !this.all.get(i).whole).sort((one, other) => much(one) - much(other)),
      over = () => performance.now() - start >= MOST;
    for (const i of late) while (!over() && !this.all.get(i).whole) look(i);
    while (todo.length && !over()) {
      const i = todo[this.first++ % todo.length];
      if (!look(i)) todo.splice(todo.indexOf(i), 1);
    }
  }
}
