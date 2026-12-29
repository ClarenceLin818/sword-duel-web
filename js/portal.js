// The portal to the next map in a Run, and the light that takes everybody there. Only the drawing: when it opens and who is gone when is decided in run.js and island.js.
import * as T from 'three';
import { PORTAL, beamed } from './run.js';
const ease=x => { x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); }, glow=(color, opacity) => new T.MeshBasicMaterial({ color, transparent:true, opacity, depthWrite:false, side:T.DoubleSide });
const RING=1.62, UP=1.95, STONES=11; // how wide the ring of stones is, how high its middle stands, in metres, and of how many stones it is made
// The copy of three.js in vendor/ has few shapes, so these are made here. band: the strip between two rings of n points. from, to: the place at an angle.
const shape=p => { const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
const band=(n, from, to) => { const p=[]; for (let i=0;i<n;i++) { const a=i/n*2*Math.PI, b=(i+1)/n*2*Math.PI; p.push(...from(a),...to(a),...from(b),...from(b),...to(a),...to(b)); } return shape(p); }, flat=r => a => [Math.cos(a)*r,Math.sin(a)*r,0], lain=r => a => [Math.cos(a)*r,0,Math.sin(a)*r];
const tube=(r, n) => band(n,a => [Math.cos(a)*r,0,Math.sin(a)*r],a => [Math.cos(a)*r,1,Math.sin(a)*r]);
// One arm of the whirl: a flat blade that winds from the middle to the rim, as one mesh.
const arm=(turn, wide) => { const n=9, p=[]; const at=(u, w) => { const a=u*turn+w, r=(RING-.12)*u; return [Math.cos(a)*r,Math.sin(a)*r,0]; }; for (let i=0;i<n;i++) { const u=i/n, v=(i+1)/n, w=x => wide*Math.sin(Math.PI*Math.min(1,.15+x*.85))+.02, a=at(u,-w(u)), b=at(u,w(u)), c=at(v,-w(v)), d=at(v,w(v)); p.push(...a,...c,...b,...b,...c,...d); } return shape(p); };
export class Portal {
  constructor(view) {
    const root=this.root=new T.Group(), add=(to, g, m) => { const o=new T.Mesh(g,m); to.add(o); return o; }, stone=['#8b8698','#75708a','#9c97a6'].map(color => view.toon({ color }));
    this.stones=[...Array(STONES)].map((_,i) => { const a=-Math.PI/2+(i+.5)/STONES*Math.PI*2, k=1+.16*Math.sin(i*5.3), g=new T.Group(), m=add(g,new T.BoxGeometry(.52*k,.72,.50+.10*Math.sin(i*3.1)),stone[i%3]); m.castShadow=m.receiveShadow=true; m.rotation.z=.10*Math.sin(i*7.7); const gem=add(g,new T.OctahedronGeometry(.10,0),new T.MeshBasicMaterial({ color:'#7ff3e4' })); gem.position.z=.31; const back=gem.clone(); back.position.z=-.31; g.add(back); root.add(g); return { g, a, r:RING+.18+.05*Math.sin(i*2.9) }; });
    for (const [w,h,d,y] of [[2.6,.16,1.5,.08],[1.9,.15,1.1,.235]]) { const m=add(root,new T.BoxGeometry(w,h,d),stone[y>.1?2:1]); m.position.y=y; m.receiveShadow=m.castShadow=true; } // the step in front of it
    const gate=this.gate=new T.Group(); gate.position.y=UP; root.add(gate); add(gate,band(14,flat(0),flat(RING-.05)),new T.MeshBasicMaterial({ color:'#173a63', side:T.DoubleSide }));
    this.arms=[['#2f8fb5',3.4,.42,.9],['#58d6cf',2.8,.24,1.5],['#e6fff4',2.3,.10,2.2]].map(([color,turn,wide,speed],k) => { const g=new T.Group(), blade=arm(turn,wide), mat=new T.MeshBasicMaterial({ color, side:T.DoubleSide }); for (const s of [1,-1]) for (let n=0;n<4;n++) { const m=add(g,blade,mat); m.rotation.z=n*Math.PI/2+k*.5; m.position.z=s*(.02+.02*k); } gate.add(g); return { g, speed }; });
    this.halo=add(root,band(14,flat(RING*.9),flat(RING*1.55)),glow('#7ff3e4',.2)); this.halo.position.set(0,UP,-.02);
    this.bits=[...Array(9)].map((_,i) => { const m=add(root,new T.OctahedronGeometry(.07+.03*(i%3),0),new T.MeshBasicMaterial({ color:i%2?'#e6fff4':'#58d6cf' })); return m; }); view.S.add(root); }
  // t: seconds since it began to open, or -1. looks: which way it faces, in radians.
  frame(t, x, y, z, looks, near, clock) {
    this.root.visible=t>=0&&near; if (!this.root.visible) return; this.root.position.set(x,y,z); this.root.rotation.y=looks;
    for (const [i,{ g, a, r }] of this.stones.entries()) { const u=ease((t-.05*i)/.75), out=1-u; g.position.set(Math.cos(a)*r*(1+.6*out),UP+Math.sin(a)*r*(1-out)-(UP+.6)*out,.7*out*Math.sin(i*2)); g.rotation.set(out*2.4,out*1.7,a-Math.PI/2+out*3); } // out of the ground and into their places
    const open=ease((t-PORTAL.opens+.65)/.6), beat=1+.02*Math.sin(clock*2.2); this.gate.visible=open>0; this.gate.scale.setScalar(Math.max(.001,open*beat)); for (const { g, speed } of this.arms) g.rotation.z=-clock*speed; this.halo.visible=open>0; this.halo.material.opacity=.14*open*(1+.3*Math.sin(clock*2.2)); this.halo.scale.setScalar(.9+.1*open*beat);
    for (const [i,m] of this.bits.entries()) { const u=(clock*.35+i/9)%1, a=i*2.4+u*2.6, r=(RING+1.0)*(1-u)+.1; m.visible=open>.5; m.position.set(Math.cos(a)*r,UP+Math.sin(a)*r,.35*(1-u)*(i%2?1:-1)); m.rotation.set(clock*2+i,clock*3,0); m.scale.setScalar(Math.sin(Math.PI*u)); } } // sparks on their way in
}

// The light round everybody who is taken away. It is as long as they are, also round somebody who sits, kneels or lies there.
const HIGH=9, A=new T.Vector3(), B=new T.Vector3(), SIDES=10;
export class Beams {
  constructor(view) { this.S=view.S; this.all=[]; }
  one(n) { return this.all[n]??=(() => { const g=new T.Group(), column=(r,o,color) => { const m=new T.Mesh(tube(r,SIDES),glow(color,o)); m.renderOrder=5; g.add(m); return m; }, disc=new T.Mesh(band(SIDES,lain(0),lain(1.25)),glow('#7ff3e4',.5)); disc.position.y=.03; g.add(disc);
      const bits=[...Array(8)].map((_,i) => { const m=new T.Mesh(new T.OctahedronGeometry(.055+.02*(i%3),0),new T.MeshBasicMaterial({ color:i%2?'#ffffff':'#7ff3e4' })); g.add(m); return m; }); this.S.add(g); return { g, core:column(.80,.9,'#f4fffb'), mid:column(1,.4,'#a8fff0'), out:column(1.18,.16,'#58d6cf'), disc, bits }; })(); }
  // t: seconds since it began, or -1. who: the bodies, one after the other. ground: how high each of them stands. Whoever is gone is hidden here, after they have been drawn.
  frame(t, who, ground, clock) {
    for (const o of this.all) if (o) o.g.visible=false; if (t<0) return;
    who.forEach((v,n) => { const { light, wide, body }=beamed(t,n); if (body<.35) v.root.visible=v.loose.visible=false; if (light<=0) return; const o=this.one(n), g=o.g; g.visible=true;
      if (!o.box||t<.1) { let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,top=0; A.setFromMatrixPosition(v.bones.head.matrixWorld); const hx=A.x, hz=A.z; let far=0, tx=hx, tz=hz; for (const b of Object.values(v.bones)) { B.setFromMatrixPosition(b.matrixWorld); x0=Math.min(x0,B.x); x1=Math.max(x1,B.x); z0=Math.min(z0,B.z); z1=Math.max(z1,B.z); top=Math.max(top,B.y); const d=Math.hypot(B.x-hx,B.z-hz); if (d>far) { far=d; tx=B.x; tz=B.z; } } o.box={ x:far>.9?(hx+tx)/2:(x0+x1)/2, z:far>.9?(hz+tz)/2:(z0+z1)/2, long:Math.max(.62,far>.9?far/2+.35:.62), turn:far>.9?Math.atan2(hx-tx,hz-tz):0 }; }
      const { x, z, long, turn }=o.box; g.position.set(x,ground[n],z); g.rotation.y=turn; const w=Math.max(.02,wide); for (const [m,k] of [[o.core,.9],[o.mid,.45],[o.out,.18]]) { m.scale.set(.62*w,HIGH*Math.min(1,light*1.6),long*w); m.material.opacity=k*light; } o.core.material.opacity=Math.min(1,light*(1.05-.5*body)); o.disc.scale.set(.75*(.4+.6*wide),1,(long+.15)*(.4+.6*wide)); o.disc.material.opacity=.5*light;
      for (const [i,m] of o.bits.entries()) { const u=(clock*.9+i/8)%1, a=i*2.4+u*3; m.position.set(Math.cos(a)*.75,u*4.2,Math.sin(a)*(long+.15)); m.rotation.set(clock*3+i,clock*2,0); m.scale.setScalar(light*Math.sin(Math.PI*u)); } }); }
}
