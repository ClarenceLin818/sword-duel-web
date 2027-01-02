// Draws where every mob on the way to a boss sees, as a cone of light on the ground. Only in God mode. What he sees comes from sight.js.
import * as T from 'three';
import { ISLAND } from '../engines/level-rules.js';
import { RAYS, RINGS, along, watches } from '../rules/sight.js';

const SHOWN=45, LIFT=.13, MOST=1.5, CELL=.5; // how near a mob has to be for his cone to be drawn and how far it lies above the ground, in metres. MOST: how long a frame may take over looking, in milliseconds. CELL: the ground's height is remembered every so many metres
const INK={ calm:'#ffe14a', after:'#ff3b30' }; // after: he is after somebody

const VERTEX=`attribute float seen; attribute vec2 polar; varying float vSeen; varying vec2 vPolar; void main() { vSeen=seen; vPolar=polar; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
// Clear in the middle and with a line along its edge, wherever that is.
const FRAGMENT=`uniform vec3 ink; uniform float full; varying float vSeen; varying vec2 vPolar;
void main() {
  if (vSeen<.5) discard;
  float rim=min((${ISLAND.sees.toFixed(1)}-vPolar.x),(${ISLAND.cone.toFixed(5)}-abs(vPolar.y))*vPolar.x), cut=(vSeen-.5)/max(fwidth(vSeen),1e-4);
  float line=max(1.-smoothstep(.06,.10,rim),vSeen<.999?1.-smoothstep(1.5,2.5,cut):0.);
  gl_FragColor=vec4(ink,mix(.26,.9,line)*full);
  #include <colorspace_fragment>
}`;

class Cone {
  constructor(scene) {
    const n=RAYS*(RINGS+1), g=new T.BufferGeometry(), polar=new Float32Array(n*2), index=[]; this.keys=Array(RAYS).fill(''); this.next=0;
    for (let i=0;i<RAYS;i++) for (let j=0;j<=RINGS;j++) { const k=i*(RINGS+1)+j; polar[k*2]=j?ISLAND.sees*j/RINGS:0; polar[k*2+1]=ISLAND.cone*(2*i/(RAYS-1)-1); if (i&&j) { const o=k-RINGS-1; index.push(o-1,o,k,o-1,k,k-1); } }
    g.setIndex(index); g.setAttribute('polar',new T.BufferAttribute(polar,2)); this.at=new T.BufferAttribute(new Float32Array(n*3),3); this.seen=new T.BufferAttribute(new Float32Array(n),1); g.setAttribute('position',this.at); g.setAttribute('seen',this.seen);
    this.mesh=new T.Mesh(g,new T.ShaderMaterial({ vertexShader:VERTEX, fragmentShader:FRAGMENT, uniforms:{ ink:{ value:new T.Color(INK.calm) }, full:{ value:1 } }, transparent:true, depthWrite:false, side:T.DoubleSide, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2 }));
    this.mesh.frustumCulled=false; this.mesh.renderOrder=1; scene.add(this.mesh); }
  // Looks along one ray that is out of date. False when there is none. whole: every ray has been looked along at least once; until then nothing is drawn.
  look(sim, m, low) {
    const key=[m.x.toFixed(2),m.z.toFixed(2),m.face.toFixed(2),low,!!sim.through].join(); for (let n=0;n<RAYS;n++) { const i=(this.next+n)%RAYS; if (this.keys[i]===key) continue;
      const to=i*(RINGS+1), a=along(sim,m,i,low); this.seen.array[to]=1; a.forEach((v,j) => { this.seen.array[to+1+j]=v; }); this.seen.needsUpdate=true; this.keys[i]=key; this.next=(i+5)%RAYS; this.whole||=this.keys.every(k => k); return true; }
    this.whole=true; return false; }
  // Lays it on the ground in front of him.
  lay(x, z, face, floor) {
    const P=this.at.array, D=this.mesh.geometry.attributes.polar.array; for (let k=0;k<P.length/3;k++) { const r=D[k*2], a=face+D[k*2+1], X=x+Math.sin(a)*r, Z=z+Math.cos(a)*r; P[k*3]=X; P[k*3+1]=floor(X,Z)+LIFT; P[k*3+2]=Z; } this.at.needsUpdate=true; }
}

export class Cones {
  constructor(scene) { this.scene=scene; this.all=new Map(); this.high=new Map(); this.first=0; }
  // The ground's height between the four nearest places where it is known. Asking the land itself every time would be too slow.
  floor=(x, z, up=0) => {
    const X=x/CELL, Z=z/CELL, i=Math.floor(X), j=Math.floor(Z), u=X-i, w=Z-j, at=(a,b) => { const k=(a*4096+b)*4+up; let y=this.high.get(k); if (y===undefined) this.high.set(k,y=this.land.ground(a*CELL,b*CELL,up)); return y; };
    return (at(i,j)*(1-u)+at(i+1,j)*u)*(1-w)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*w; };
  // at: where everyone is drawn. me: whose screen this is.
  frame(sim, at, me, dt) {
    const on=!!sim?.opts.island&&!!sim.god, F=sim?.s.f, p=F?.[me], near=[]; if (!on&&!this.all.size) return;
    if (on&&this.land!==sim.land) { this.land=sim.land; this.high.clear(); for (const c of this.all.values()) { c.keys.fill(''); c.whole=false; } }
    if (on&&p.shot<0&&!p.top) for (let i=1;i<F.length;i++) if (watches(sim,i)&&Math.hypot(at[i].x-at[me].x,at[i].z-at[me].z)<SHOWN) near.push(i);
    for (const [i,c] of this.all) if (!near.includes(i)) { c.mesh.visible=false; c.face=null; }
    if (!near.length) return;
    let fresh=0; for (const i of near) {
      let c=this.all.get(i); if (!c) { if (fresh++) continue; this.all.set(i,c=new Cone(this.scene)); } // one new one a frame
      const f=F[i], turn=c.face==null?0:Math.atan2(Math.sin(f.face-c.face),Math.cos(f.face-c.face)); c.face=c.face==null?f.face:c.face+turn*(1-Math.exp(-dt*32));
      const { mesh }=c, { ink, full }=mesh.material.uniforms, place=[at[i].x,at[i].z,c.face].map(v => v.toFixed(3)).join(); mesh.visible=!!c.whole; ink.value.set(f.mood==='after'?INK.after:INK.calm); full.value=Math.min(1,(SHOWN-Math.hypot(at[i].x-at[me].x,at[i].z-at[me].z))/6); if (c.place!==place) { c.place=place; c.lay(at[i].x,at[i].z,c.face,(x,z) => this.floor(x,z,f.up||0)); } }
    // First whoever isn't drawn yet, the nearest first, then a ray for each in turn, until the time is up.
    const start=performance.now(), much=i => Math.hypot(at[i].x-at[me].x,at[i].z-at[me].z), todo=near.filter(i => this.all.has(i)), look=i => this.all.get(i).look(sim,F[i],!!p.low), late=todo.filter(i => !this.all.get(i).whole).sort((a,b) => much(a)-much(b)), over=() => performance.now()-start>=MOST;
    for (const i of late) while (!over()&&!this.all.get(i).whole) look(i);
    while (todo.length&&!over()) { const i=todo[this.first++%todo.length]; if (!look(i)) todo.splice(todo.indexOf(i),1); } }
}
