// The flash of a weapon before an attack that no block stops: red if only a dodge helps, yellow if a parry does too. When it comes is in warning and gleam in sim.js, which attacks have it in attack-types.js, the colours and the rhythm in SPECIAL.unparryable in moves.js.
// Both views, of the fighters and of the big enemies, draw it from here: one change reaches every attack of everybody.
import * as T from 'three';
import { SPECIAL, yellows } from './sim.js';
export const RED=new T.Color(SPECIAL.unparryable.flash.color), YELLOW=new T.Color(SPECIAL.unparryable.yellow.color);
// For the toon paint of a weapon (see toon in view.js): how strongly, 0 to 1, and in which colour.
export const warner=() => ({ value:0, tone:{ value:RED } });
export function tones(warn, f) { warn.tone.value=yellows(f)?YELLOW:RED; }

// The glow round a weapon in a yellow attack: soft light along it that always faces the camera, with a burst at its tip in each flash. Nothing hides it, neither his own body nor the player who stands in front, because it has to be seen in time.
const SIZE={ wide:.20, more:.06, burst:2.6 }; // how far the light reaches from the weapon, how much further for each metre of its length, and the burst against that
export class Gleam {
  constructor(parent) {
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute([0,-1,0, 1,-1,0, 1,1,0, 0,-1,0, 1,1,0, 0,1,0],3));
    this.u={ a:{ value:new T.Vector3() }, b:{ value:new T.Vector3() }, tone:{ value:YELLOW }, wide:{ value:.2 }, k:{ value:0 }, burst:{ value:0 } };
    this.mesh=new T.Mesh(g,new T.ShaderMaterial({ uniforms:this.u, transparent:true, depthWrite:false, depthTest:false, side:T.DoubleSide,
      vertexShader:`uniform vec3 a; uniform vec3 b; uniform float wide; varying vec2 at; varying float len;
        void main() { vec4 p=viewMatrix*vec4(a,1.), q=viewMatrix*vec4(b,1.); vec2 d=q.xy-p.xy; len=max(length(d),.001); d/=len; float r=wide*${SIZE.burst.toFixed(1)};
          at=vec2(mix(-r,len+r,position.x),position.y*r); vec4 m=mix(p,q,clamp(at.x/len,0.,1.)); m.xy=p.xy+d*at.x+vec2(-d.y,d.x)*at.y; gl_Position=projectionMatrix*m; }`,
      fragmentShader:`uniform vec3 tone; uniform float wide; uniform float k; uniform float burst; varying vec2 at; varying float len;
        void main() { float near=max(0.,1.-length(vec2(at.x-clamp(at.x,0.,len),at.y))/wide), tip=max(0.,1.-length(at-vec2(len,0.))/(wide*${SIZE.burst.toFixed(1)}));
          float all=max(pow(near,1.5)*.9*k,tip*tip*burst); if (all<.004) discard; gl_FragColor=vec4(mix(tone,vec3(1.,.93,.62),smoothstep(.55,1.,all)),min(1.,all)); 
          #include <colorspace_fragment>
        }` }));
    this.mesh.frustumCulled=false; this.mesh.renderOrder=6; this.mesh.visible=false; parent.add(this.mesh); }
  // Along the weapon from a to b, its tip, in the world. k: how strong the glow is, flash: how strong the flash.
  show(k, flash, a, b) { this.mesh.visible=k>.01; if (!this.mesh.visible) return; const u=this.u; u.a.value.copy(a); u.b.value.copy(b); u.wide.value=SIZE.wide+SIZE.more*a.distanceTo(b); u.k.value=k; u.burst.value=flash; }
  hide() { this.mesh.visible=false; }
}
