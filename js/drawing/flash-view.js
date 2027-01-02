// The flash of a weapon before an attack that no block stops: red if only a dodge helps, yellow if a parry does too. When it comes is in
// warning and flashStrength in sim.js, which attacks have it in attack-types.js, the colours and the rhythm in SPECIAL.unparryable in
// moves.js.
// Both views, of the fighters and of the big enemies, draw it from here: one change reaches every attack of everybody.
import * as THREE from 'three';
import { SPECIAL, flashesYellow } from '../rules/sim.js';
export const RED_FLASH = new THREE.Color(SPECIAL.unparryable.flash.color),
  YELLOW_FLASH_COLOR = new THREE.Color(SPECIAL.unparryable.yellow.color);
// For the toon paint of a weapon (see toon in view.js): how strongly, 0 to 1, and in which colour.
export const newWarning = () => ({ value: 0, tone: { value: RED_FLASH } });
export function chooseWarningTone(warn, fighter) {
  warn.tone.value = flashesYellow(fighter) ? YELLOW_FLASH_COLOR : RED_FLASH;
}

// The glow round a weapon in a yellow attack: soft light along it that always faces the camera, with a burst at its tip in each flash.
// Clarence, 31 Dec 2026: "the character models should fully block the glow nothing should be translucent". So it is only ever drawn round
// the figures, never over one: every figure leaves a mark in the stencil where it is seen (solid), and the light keeps off those marks.
// What stands in front of it hides it as usual.
// So that it is still seen from the front, the weapon itself stays a little yellow between the flashes (painted).
export const flashPaint = (flash, shine) => Math.max(flash, 0.6 * shine);
const MARK = 1,
  REPLACE = 7681,
  NOT_EQUAL = 517,
  markedMaterials = new WeakSet(); // three's ReplaceStencilOp and NotEqualStencilFunc, which our small copy of it doesn't name
export const markSolid = root =>
  root.traverseVisible(object => {
    for (const material of object.material ? [object.material].flat() : [])
      if (!markedMaterials.has(material) && material.depthWrite) {
        markedMaterials.add(material);
        material.stencilWrite = true;
        material.stencilRef = MARK;
        material.stencilZPass = REPLACE;
      }
  });
// how far the light reaches from the weapon, how much further for each metre of its length, and the burst against that
const SIZE = { wide: 0.2, more: 0.06, burst: 2.6 };
// The same for the streak behind a yellow blow (material: what it is drawn with), so that it passes behind the figures instead of tinting
// them.
export const drawAround = (material, isYellow) => {
  material.stencilWrite = isYellow;
  material.stencilRef = MARK;
  material.stencilFunc = NOT_EQUAL;
};

export class WeaponGleam {
  constructor(parent) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, -1, 0, 1, 1, 0, 0, 1, 0], 3));
    this.u = {
      a: { value: new THREE.Vector3() },
      b: { value: new THREE.Vector3() },
      tone: { value: YELLOW_FLASH_COLOR },
      wide: { value: 0.2 },
      k: { value: 0 },
      burst: { value: 0 },
    };
    this.mesh = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        uniforms: this.u,
        transparent: true,
        depthWrite: false,
        stencilWrite: true,
        stencilRef: MARK,
        stencilFunc: NOT_EQUAL,
        side: THREE.DoubleSide,
        vertexShader: `uniform vec3 a; uniform vec3 b; uniform float wide; varying vec2 at; varying float len;
        void main() { vec4 p=viewMatrix*vec4(a,1.), q=viewMatrix*vec4(b,1.);
          vec2 d=q.xy-p.xy; len=max(length(d),.001); d/=len; float r=wide*${SIZE.burst.toFixed(1)};
          at=vec2(mix(-r,len+r,position.x),position.y*r);
          vec4 m=mix(p,q,clamp(at.x/len,0.,1.)); m.xy=p.xy+d*at.x+vec2(-d.y,d.x)*at.y;
          gl_Position=projectionMatrix*m; }`,
        fragmentShader: `uniform vec3 tone; uniform float wide; uniform float k; uniform float burst; varying vec2 at; varying float len;
        void main() { float near=max(0.,1.-length(vec2(at.x-clamp(at.x,0.,len),at.y))/wide);
          float tip=max(0.,1.-length(at-vec2(len,0.))/(wide*${SIZE.burst.toFixed(1)}));
          float all=max(pow(near,1.5)*.9*k,tip*tip*burst); if (all<.004) discard;
          gl_FragColor=vec4(mix(tone,vec3(1.,.93,.62),smoothstep(.55,1.,all)),min(1.,all));
          #include <colorspace_fragment>
        }`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
    this.mesh.visible = false;
    parent.add(this.mesh);
  }
  // Along the weapon from start to tip, in the world. strength: how strong the glow is, flash: how strong the flash.
  show(strength, flash, start, tip) {
    this.mesh.visible = strength > 0.01;
    if (!this.mesh.visible) return;
    const uniforms = this.u;
    uniforms.a.value.copy(start);
    uniforms.b.value.copy(tip);
    uniforms.wide.value = SIZE.wide + SIZE.more * start.distanceTo(tip);
    uniforms.k.value = strength;
    uniforms.burst.value = flash;
  }
  hide() {
    this.mesh.visible = false;
  }
}
