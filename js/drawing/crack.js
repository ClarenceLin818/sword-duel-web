// The ground breaking where the orc lands: jagged cracks, tilted slabs, flying rocks and a ring of dust.
// Only for show. burst(x, z, time) starts it, update(time) draws it; the same time always gives the same picture.
import * as T from 'three';
const GROW=.12, HOLD=3.2, LIFE=6, REACH=4.6, clamp=x => Math.max(0,Math.min(1,x));
export class Cracks {
  constructor(scene, view, seed=7, tones=['#96603F','#B47A50','#774C37'], dust='#E3BC94') { // tones, dust: the colours of the ground
    this.now=0; this.at=-1e9; const G=this.root=new T.Group(); G.visible=false; scene.add(G);
    let s=seed; const R=() => { s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    // cracks: each a zigzag strip that narrows to a point, with a branch or two
    const P=[], D=[], strip=(a, r0, r1, w) => { const n=5, L=[]; for (let i=0;i<=n;i++) { const u=i/n, r=r0+(r1-r0)*u, b=a+(i&&i<n?(R()-.5)*.34:0), k=w*(1-u)+.012; L.push([r,b,k]); }
      for (let i=0;i<n;i++) { const c=([r,b,k],q) => [Math.sin(b)*r+Math.cos(b)*k*q,0,Math.cos(b)*r-Math.sin(b)*k*q], p=[c(L[i],-1),c(L[i],1),c(L[i+1],1),c(L[i+1],-1)]; for (const j of [0,1,2,0,2,3]) { P.push(...p[j]); D.push(Math.hypot(p[j][0],p[j][2])/REACH); } } return L; };
    for (let i=0;i<11;i++) { const a=(i+R()*.6)/11*2*Math.PI, r=REACH*(.72+.28*R()), L=strip(a,.2,r,.20+.08*R()); for (const j of [2,3]) if (R()<.75) strip(L[j][1]+(R()<.5?-1:1)*(.22+.2*R()),L[j][0],L[j][0]+.7+R()*.7,.09); }
    for (let i=0;i<9;i++) { const a=i/9*2*Math.PI; P.push(0,0,0,Math.sin(a)*.62,0,Math.cos(a)*.62,Math.sin(a+.7)*.62,0,Math.cos(a+.7)*.62); D.push(0,.1,.1); }
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('far',new T.Float32BufferAttribute(D,1));
    this.u={ grow:{ value:0 } }; const m=this.ink=new T.MeshBasicMaterial({ color:'#2B2636', transparent:true, side:T.DoubleSide, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2 });
    m.onBeforeCompile=q => { q.uniforms.grow=this.u.grow; q.vertexShader='attribute float far; varying float vFar;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFar=far;'); q.fragmentShader='uniform float grow; varying float vFar;\n'+q.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif (vFar>grow) discard;'); };
    const cr=new T.Mesh(g,m); cr.position.y=.025; G.add(cr);
    const tone=tones.map(c => view.toon({ color:c })), rough=(w,h,d) => { const b=new T.BoxGeometry(w,h,d), p=b.attributes.position, seen={}; for (let i=0;i<p.count;i++) { const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v => v>0?1:0).join(''), f=seen[k]??=[.75+R()*.4,.8+R()*.3,.75+R()*.4]; p.setXYZ(i,p.getX(i)*f[0],p.getY(i)*f[1],p.getZ(i)*f[2]); } b.computeVertexNormals(); return b; };
    this.slabs=[]; for (let i=0;i<13;i++) { const a=(i+R()*.5)/13*2*Math.PI, r=i%2?1.5+R()*.6:2.7+R()*1.1, M=new T.Mesh(rough(.55+R()*.5,.26,.45+R()*.45),tone[i%3]); M.castShadow=M.receiveShadow=true; M.rotation.order='YXZ'; G.add(M); this.slabs.push({ M, a, r, tilt:.35+R()*.45, late:r/REACH*GROW }); }
    this.rocks=[]; for (let i=0;i<22;i++) { const q=.09+R()*.17, M=new T.Mesh(rough(q,q,q),tone[i%3]); M.castShadow=true; G.add(M); this.rocks.push({ M, a:R()*2*Math.PI, r:.6+R()*1.6, v:1.5+R()*2.4, up:4+R()*4.5, spin:4+R()*8, q }); }
    this.puff=new T.MeshBasicMaterial({ color:dust, transparent:true, depthWrite:false }); this.dust=[]; for (let i=0;i<18;i++) { const M=new T.Mesh(new T.OctahedronGeometry(.42,1),this.puff); G.add(M); this.dust.push({ M, a:(i+R()*.6)/18*2*Math.PI, q:.7+R()*.7 }); }
  }
  // The view calls these three. The clock stands still with the fight.
  happened(e) { if (e.kind==='slam'&&e.move==='stomp') this.due=true; }
  draw(f, at, t, dt) { this.now+=dt; if (this.due) { this.due=false; this.burst(at.x,at.z,this.now); } this.update(this.now); }
  hide() { this.due=false; this.clear(); }
  burst(x, z, time) { this.root.position.set(x,0,z); this.at=time; }
  clear() { this.at=-1e9; this.root.visible=false; }
  update(time) {
    const t=time-this.at; if (!(this.root.visible=t>=0&&t<LIFE)) return; const fade=clamp((t-HOLD)/(LIFE-HOLD));
    this.u.grow.value=clamp(t/GROW)*1.05; this.ink.opacity=1-fade;
    for (const s of this.slabs) { const k=clamp((t-s.late)/.10), y=-.32+k*.44-fade*.6; s.M.visible=k>0; s.M.position.set(Math.sin(s.a)*s.r,y+.25*Math.max(0,Math.sin(clamp((t-s.late)/.3)*Math.PI)),Math.cos(s.a)*s.r); s.M.rotation.set(-s.tilt*k,s.a,0); }
    for (const p of this.rocks) { const floor=p.q*.4, land=2*p.up/14, h=Math.min(t,land), r=p.r+p.v*h; p.M.position.set(Math.sin(p.a)*r,floor+p.up*h-7*h*h-fade*.4,Math.cos(p.a)*r); p.M.rotation.set(p.spin*h,p.spin*h*.7,p.a); }
    const d=clamp(t/.9), e=1-(1-d)**3; this.puff.opacity=.8*(1-d); for (const p of this.dust) { const r=.8+4*e; p.M.visible=d<1; p.M.position.set(Math.sin(p.a)*r,.2+.5*e,Math.cos(p.a)*r); p.M.scale.setScalar(p.q*(.5+1.1*e)); p.M.rotation.set(t,p.a,0); }
  }
}
