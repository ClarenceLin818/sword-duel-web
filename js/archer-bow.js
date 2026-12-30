// The Archer's bow, which bends as he draws it, the arrow in his hand, the arrows on their way, and those that stick in the ground for a while.
// Only for show: where an arrow is comes from the rules (ArcherSim in archer.js), the shape of the bow from archer-moves.js.
import { SPECIAL } from './moves.js';
import * as T from 'three';
import { BOW, HEAVY, bent, arrowOf, bossBones } from './archer-moves.js';
import { ARROWS } from './archer.js';
import { HOW, pointAt } from './blocks.js';
const clamp=x => Math.max(0,Math.min(1,x)), ease=x => { x=clamp(x); return x*x*(3-2*x); }, sub=(a,b) => a.map((v,i) => v-b[i]), unit=a => { const l=Math.hypot(...a)||1; return a.map(v => v/l); }, cross=(a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const COLOURS={ lacquer:'#33242B', cane:'#E8D3A0', wrap:'#C8352E', tip:'#E9B44C', shaft:'#D9B277', head:'#C9D4DC', feather:'#FFFDF6', feather2:'#C8352E' };
const SIDES=6, DEEP=.16, STAY=7, KEEP=8, ADD=2; // STAY: seconds an arrow stands in the ground. KEEP: how many at once. ADD: three's AdditiveBlending

// An arrow along y, its point at 0 and its end at minus BOW.arrow, big enough to be seen across an arena: [triangles, colours].
const ARROW=(() => { const P=[], C=[], tri=(a,b,c,col) => { P.push(...a,...b,...c); C.push(new T.Color(COLOURS[col])); }, tube=(rows,col,n=5) => { for (let i=1;i<rows.length;i++) for (let k=0;k<n;k++) { const p=([y,r],q) => [Math.cos(q/n*2*Math.PI)*r,y,-Math.sin(q/n*2*Math.PI)*r], a=p(rows[i-1],k), b=p(rows[i-1],k+1), c=p(rows[i],k+1), d=p(rows[i],k); tri(a,b,c,col); tri(a,c,d,col); } };
  tube([[-BOW.arrow,.001],[-BOW.arrow,.013],[-.09,.013]],'shaft'); tube([[-.13,.018],[-.10,.018]],'wrap'); tube([[-.10,.012],[-.085,.030],[0,.001]],'head',4);
  for (let k=0;k<3;k++) { const a=k/3*2*Math.PI, at=(r,y,s) => [Math.cos(a)*r-Math.sin(a)*s,y,-Math.sin(a)*r-Math.cos(a)*s], L=BOW.arrow, o=.006, q=[[.010,-L+.04],[.050,-L+.01],[.050,-L+.15],[.010,-L+.21]], f=q.map(([r,y]) => at(r,y,o)), g=q.map(([r,y]) => at(r,y,-o)), col=k?'feather':'feather2'; for (const [i,j,m] of [[0,1,2],[0,2,3]]) { tri(f[i],f[m],f[j],col); tri(g[i],g[j],g[m],col); } }
  return [P,C]; })();
const GOLD=SPECIAL.unparryable.yellow; // the charged arrow is a charged attack, see attack-types.js
const glowing=(color, opacity=1, more={}) => new T.MeshBasicMaterial({ color, transparent:true, opacity, depthWrite:false, ...more });

export class ArcherBow {
  static absolute=true;
  constructor(scene, view, giant) {
    this.giant=giant; this.view=view; this.stuck=[]; this.up=new T.Vector3(0,1,0);
    // the bow: a tube round the points of bent, lacquered, with cane bindings and a red grip, and a dark outline like everything else
    const rings=this.rings=14, n=(rings-1)*SIDES*6, col=[]; for (let i=1;i<rings;i++) { const c=new T.Color(COLOURS[i===1||i===rings-1?'tip':i===5||i===6?'wrap':i%2?'cane':'lacquer']); for (let j=0;j<SIDES*6;j++) col.push(c.r,c.g,c.b); }
    const g=this.g=new T.BufferGeometry(), h=this.h=new T.BufferGeometry(); for (const x of [g,h]) x.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3)); g.setAttribute('color',new T.Float32BufferAttribute(col,3)); g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*3),3));
    this.paint=view.toon({ vertexColors:true },giant.warn); const m=new T.Mesh(g,this.paint), ink=new T.Mesh(h,view.ink); m.castShadow=true; m.frustumCulled=ink.frustumCulled=false; giant.root.add(m,ink);
    this.strings=[0,1].map(() => { const s=new T.Mesh(new T.BoxGeometry(.011,1,.011),new T.MeshBasicMaterial({ color:'#FFFDF6' })); giant.root.add(s); return s; });
    this.held=this.arrow(); giant.root.add(this.held); this.flying=this.arrow(); scene.add(this.flying); this.rest=Array.from({ length:KEEP },() => { const a=this.arrow(); a.visible=false; scene.add(a); return a; });
    const tail=(w,long) => { const s=new T.BufferGeometry(); s.setAttribute('position',new T.Float32BufferAttribute([-w,0,0,w,0,0,0,-long,0,0,0,-w,0,0,w,0,-long,0],3)); return s; }; this.streak=new T.Mesh(tail(.030,2.2),glowing('#fff1d6',.5,{ side:T.DoubleSide })); this.flame=new T.Mesh(tail(.085,3.4),glowing(GOLD,.7,{ side:T.DoubleSide })); this.flying.add(this.streak,this.flame);
    this.spark=new T.Mesh(new T.OctahedronGeometry(1,0),glowing(GOLD,.9)); this.shine=new T.Mesh(new T.SphereGeometry(1,12,8),glowing(GOLD,.30,{ blending:ADD })); this.held.add(this.spark,this.shine);
    const cols=['shaft','lacquer','feather'].map(c => view.toon({ color:COLOURS[c] })); this.chips=Array.from({ length:8 },(_,i) => { const c=new T.Mesh(new T.BoxGeometry(.022,.022,.10+.04*(i%3)),cols[i%3]); c.visible=false; scene.add(c); return { m:c, a:i*2.4, v:.6+(i*7%5)*.28, up:.6+(i*5%7)*.32, spin:5+i%6, along:i/7 }; }); }
  arrow() { const g=this.view.mesh(ARROW[0],ARROW[1],null,this.shaft??=this.view.toon({ vertexColors:true }),.008); return g; }
  hide() { this.flying.visible=false; for (const m of this.rest) m.visible=false; for (const c of this.chips) c.m.visible=false; this.stuck=[]; }
  // Turns something that lies along y so that it goes from a to b, in his own space, where right is minus x.
  spans(m, a, b, thick) { const p=new T.Vector3(-a[0],a[1],a[2]), d=new T.Vector3(-b[0],b[1],b[2]).sub(p), l=d.length()||1e-6; m.quaternion.setFromUnitVectors(this.up,d.divideScalar(l)); if (thick) { m.position.copy(p).addScaledVector(d,l/2); m.scale.set(1,l,1); } else m.position.copy(p).addScaledVector(d,l); }
  bend(q, B) {
    const { points, mid }=bent(q,B), P=this.g.attributes.position.array, O=this.h.attributes.position.array, side=B.bow.x; let n=0; const rows=[[],[]];
    points.forEach((p,i) => { const d=unit(sub(points[Math.min(points.length-1,i+1)],points[Math.max(0,i-1)])), out=cross(side,d), u=Math.abs(i-5)/(i<5?5:8), r=(i===5?.024:.026-.014*u); [0,.012].forEach((fat,j) => rows[j].push(Array.from({ length:SIDES },(_,k) => { const a=(k+.5)/SIDES*2*Math.PI, c=Math.cos(a)*(r*1.25+fat), s=Math.sin(a)*(r+fat); return [-(p[0]+side[0]*c+out[0]*s),p[1]+side[1]*c+out[1]*s,p[2]+side[2]*c+out[2]*s]; }))); });
    [P,O].forEach((A,j) => { n=0; for (let i=1;i<points.length;i++) for (let k=0;k<SIDES;k++) { const l=(k+1)%SIDES, R=rows[j]; for (const v of [R[i-1][k],R[i-1][l],R[i][l],R[i-1][k],R[i][l],R[i][k]]) { A[n++]=v[0]; A[n++]=v[1]; A[n++]=v[2]; } } });
    this.g.attributes.position.needsUpdate=this.h.attributes.position.needsUpdate=true; this.g.computeVertexNormals(); this.spans(this.strings[0],points[0],mid,true); this.spans(this.strings[1],mid,points.at(-1),true); }
  place(m, x, y, z, dir) { m.position.set(x,y,z); m.quaternion.setFromUnitVectors(this.up,dir); }
  draw(f, at, t) {
    const now=this.view.time, q=this.giant.shown, B=bossBones(q); this.bend(q,B);
    const a=arrowOf(q,B); this.held.visible=!!a; if (a) this.spans(this.held,a[0],a[1]);
    // a charged arrow gathers a yellow light at its point
    const full=f.state==='attack'&&f.move==='longdraw'&&t<HEAVY.out?ease((t-.80)/(HEAVY.out-.95)):0; this.spark.visible=this.shine.visible=full>.01; this.spark.scale.setScalar(.055*full*(1+.2*Math.sin(now*40))); this.spark.rotation.set(now*7,now*5,0); this.shine.scale.setScalar(.20*full*(1+.12*Math.sin(now*23)));
    for (const c of this.chips) c.m.visible=false; this.flying.visible=false;
    if (f.spT>=0) {
      const F=ARROWS[f.spBig||0], fly=f.spT+(f.spEnd<0?Math.max(0,t-f.t)*(f.state==='attack'):0), since=f.spEnd<0?-1:f.spT-f.spEnd, p=pointAt(f,f.spEnd>=0?f.spEnd:fly,F), low=Math.cos(p.fall), dir=new T.Vector3(Math.sin(f.spA)*low,-Math.sin(p.fall),Math.cos(f.spA)*low).normalize(), first=this.last!==f.spEnd&&since>=0; this.last=f.spEnd;
      if (since<0) { this.flying.visible=true; this.place(this.flying,p.x,p.y,p.z,dir); const k=clamp(fly/.06); this.streak.visible=!f.spBig; this.flame.visible=!!f.spBig; this.streak.scale.set(1,k,1); this.flame.scale.set(1+.2*Math.sin(now*50),k,1); }
      else if (f.spHow===HOW.ground||f.spHow===HOW.edge) { if (first) { this.stuck.push({ x:p.x+dir.x*DEEP, y:p.y+dir.y*DEEP, z:p.z+dir.z*DEEP, dir, at:now, turn:(this.stuck.length*1.7)%6 }); if (this.stuck.length>KEEP) this.stuck.shift(); } }
      // it breaks on whoever it strikes. Off a parry the pieces fly up
      else if (since<.5) for (const c of this.chips) { const lift=f.spHow===HOW.parried?2.1:1; c.m.visible=true; c.m.position.set(p.x-dir.x*c.along*.7+Math.sin(c.a)*c.v*since,Math.max(this.view.floor(p.x,p.z)+.03,p.y+c.up*lift*since-4.9*since*since),p.z-dir.z*c.along*.7+Math.cos(c.a)*c.v*since); c.m.rotation.set(c.spin*since,f.spA+c.a*since,c.spin*since*.7); c.m.scale.setScalar(1-clamp((since-.3)/.2)); } }
    this.stuck=this.stuck.filter(s => now-s.at<STAY&&now>=s.at);
    this.rest.forEach((m,i) => { const s=this.stuck[i]; m.visible=!!s; if (!s) return; const age=now-s.at, shake=Math.exp(-age/.10)*Math.sin(age*85)*.09, d=s.dir.clone(); d.x+=Math.cos(s.turn)*shake; d.y+=shake*.6; d.normalize(); this.place(m,s.x,s.y,s.z,d); m.scale.setScalar(1-ease((age-STAY+.4)/.4)); }); }
}
