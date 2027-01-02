// Draws what stops the player though nothing stands there, as walls of light. Only in God mode, asked for by Clarence. The lines come from
// barrier-lines.js, and the edge of a boss fight's arena from the rules.
import * as THREE from 'three';
import { ARENA_FLOORS } from '../rules/sim.js';
import { BARRIER_COLORS, circleLine, barrierLinesOf } from '../engines/barrier-lines.js';

const TALL = 2.4,
  LOW = 0.7,
  SHOWN = [26, 38]; // SHOWN: from how far they fade, and where they are gone, in metres
const VERTEX = `attribute float up; varying float vUp; varying vec3 vAt;
void main() { vUp=up; vAt=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
// Brightest at the foot, with a line there, and gone at the top. Between the camera and the player only the line is left, or everything
// would be seen through it.
const FRAGMENT = `uniform vec3 ink, me; varying float vUp; varying vec3 vAt;
void main() {
  float near=1.-smoothstep(${SHOWN[0].toFixed(1)},${SHOWN[1].toFixed(1)},distance(vAt.xz,me.xz));
  float front=smoothstep(.8,1.15,distance(vAt,cameraPosition)/distance(me,cameraPosition));
  if (near<=0.) discard;
  gl_FragColor=vec4(ink,(.48*(1.-vUp)*front+.45*(1.-smoothstep(.02,.05,vUp)))*near);
  #include <colorspace_fragment>
}`;

export class BarrierView {
  constructor(scene) {
    this.scene = scene;
    this.made = {};
    this.me = new THREE.Vector3();
  }
  // The foot of a wall is never under the sea, which lies at 0.
  wall(lines, tall, ink) {
    const positions = [],
      heights = [],
      index = [];
    for (const line of lines)
      for (let i = 0; i < line.length; i += 3) {
        const start = positions.length / 3;
        positions.push(line[i], Math.max(0, line[i + 1]) - 0.1, line[i + 2], line[i], Math.max(0, line[i + 1]) + tall, line[i + 2]);
        heights.push(0, 1);
        if (i) index.push(start - 2, start, start - 1, start - 1, start, start + 1);
      }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('up', new THREE.Float32BufferAttribute(heights, 1));
    geometry.setIndex(index);
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: { ink: { value: new THREE.Color(ink) }, me: { value: this.me } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    return mesh;
  }
  build(sim, land, levelId) {
    const group = new THREE.Group();
    if (!land) {
      group.add(this.wall([circleLine(ARENA_FLOORS[sim.state.map].arena)], TALL, BARRIER_COLORS.edge));
      return group;
    }
    const { edge, hill } = barrierLinesOf(levelId, land);
    group.add(this.wall(edge, TALL, BARRIER_COLORS.edge), this.wall(hill, LOW, BARRIER_COLORS.hill));
    return group;
  }
  // place: where the player is drawn.
  // off: in Jump Testing they would only be in the way. level: the id of the level, if it is one.
  frame(sim, playerPlace, hidden, level) {
    const shownId = hidden || !sim.god ? '' : (sim.opts.island ? 'way' : 'arena') + sim.state.map;
    if (shownId && !this.made[shownId]) this.scene.add((this.made[shownId] = this.build(sim, sim.opts.island ? sim.land : null, level)));
    for (const key in this.made) this.made[key].visible = key === shownId;
    this.me.set(playerPlace.x, playerPlace.y + 1, playerPlace.z);
  }
  free() {
    for (const key in this.made) {
      const group = this.made[key];
      group.removeFromParent();
      for (const mesh of group.children) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    }
    this.made = {};
  }
}
