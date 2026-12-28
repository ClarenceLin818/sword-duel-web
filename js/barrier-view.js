// Draws what stops the player though nothing stands there, as walls of light. Only in God mode, asked for by Clarence. The lines come from barriers.js, and the edge of an arena from the rules.
import * as T from 'three';
import { FLOORS } from './sim.js';
import { BARRIERS } from './barriers.js';

const TALL=2.4, LOW=.7, SHOWN=[26,38], INK={ edge:'#e14dff', hill:'#ff9d3c' }; // SHOWN: from how far they fade, and where they are gone, in metres. hill: too steep, but one can get over it at a slant
const VERTEX=`attribute float up; varying float vUp; varying vec3 vAt; void main() { vUp=up; vAt=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
// Brightest at the foot, with a line there, and gone at the top. Between the camera and the player only the line is left, or everything would be seen through it.
const FRAGMENT=`uniform vec3 ink, me; varying float vUp; varying vec3 vAt;
void main() {
  float near=1.-smoothstep(${SHOWN[0].toFixed(1)},${SHOWN[1].toFixed(1)},distance(vAt.xz,me.xz)), front=smoothstep(.8,1.15,distance(vAt,cameraPosition)/distance(me,cameraPosition)); if (near<=0.) discard;
  gl_FragColor=vec4(ink,(.48*(1.-vUp)*front+.45*(1.-smoothstep(.02,.05,vUp)))*near);
  #include <colorspace_fragment>
}`;
// The edge of an arena as a line: where the middle of a fighter comes to a stop.
export const ring=(r, x=0, y=0, z=0) => Array.from({ length:73 },(_,i) => { const a=i*Math.PI/36; return [x+Math.sin(a)*r,y,z+Math.cos(a)*r]; }).flat();

export class Barriers {
  constructor(scene) { this.scene=scene; this.made={}; this.me=new T.Vector3(); }
  // The foot of a wall is never under the sea, which lies at 0.
  wall(lines, tall, ink) {
    const at=[], up=[], index=[]; for (const l of lines) for (let i=0;i<l.length;i+=3) { const n=at.length/3; at.push(l[i],Math.max(0,l[i+1])-.1,l[i+2],l[i],Math.max(0,l[i+1])+tall,l[i+2]); up.push(0,1); if (i) index.push(n-2,n,n-1,n-1,n,n+1); }
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(at,3)); g.setAttribute('up',new T.Float32BufferAttribute(up,1)); g.setIndex(index);
    const m=new T.Mesh(g,new T.ShaderMaterial({ vertexShader:VERTEX, fragmentShader:FRAGMENT, uniforms:{ ink:{ value:new T.Color(ink) }, me:{ value:this.me } }, transparent:true, depthWrite:false, side:T.DoubleSide })); m.frustumCulled=false; m.renderOrder=2; return m; }
  build(sim, land) {
    const g=new T.Group(); if (!land) { g.add(this.wall([ring(FLOORS[sim.s.map].arena)],TALL,INK.edge)); return g; }
    const { edge, hill }=BARRIERS[sim.s.map===4?'isle':'canyon'], [x,z]=land.at(...land.BOSS.at); g.add(this.wall([...edge,ring(12,x,land.BOSS.up,z)],TALL,INK.edge),this.wall(hill,LOW,INK.hill)); return g; }
  // at: where the player is drawn.
  frame(sim, at) {
    const id=!sim.god?'':(sim.opts.island?'way':'arena')+sim.s.map; if (id&&!this.made[id]) this.scene.add(this.made[id]=this.build(sim,sim.opts.island?sim.land:null)); for (const k in this.made) this.made[k].visible=k===id; this.me.set(at.x,at.y+1,at.z); }
}
