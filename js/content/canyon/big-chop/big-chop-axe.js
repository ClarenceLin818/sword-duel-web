// The orc's axe while it is out of his hands: spinning end over end, red because it can't be parried, with the way it will still go marked on the floor
// and splinters where it bounces off. Only for show: where it is comes from the rules (OrcSim in big-chop.js).
import * as T from 'three';
import { Stamps } from '../../castle/sumo/sumo-view.js';
import { HURL, RAMS, BODY, SCALE, bossPose, bossBones, BOSS_MOVES } from './big-chop-moves.js';
import { THROWN, flies, ramming } from './big-chop.js';
const clamp=x => Math.max(0,Math.min(1,x)), wrap=a => Math.atan2(Math.sin(a),Math.cos(a)), PARTS=32, LANE=.75, HIGH=2.65, TILT=25*Math.PI/180;
// How far the haft leans forwards from upright, and how high the point it spins about is, when it leaves his hands and when he catches it.
const held=(t, k='hurl') => { const { at, y }=bossBones(bossPose(BOSS_MOVES[k],t)).axe; return [Math.atan2(y[2],y[1]),(at[1]+y[1]*HURL.pivot)*SCALE]; }, [LEAVES,UP]=held(HURL.out), [LANDS,DOWN]=held(HURL.back), LOW=held(HURL.out,'skim')[1], FLAT=.80, SLOPE=7*Math.PI/180, CATCH=bossBones(bossPose(BOSS_MOVES.hurl,HURL.back)).axe;
const throwing=f => f.state==='attack'&&(f.move==='hurl'||f.move==='skim');
export class FlyingAxe {
  constructor(scene, view, giant) {
    this.giant=giant; this.turned=new T.Group(); this.aim=new T.Group(); this.axe=new T.Group(); this.axe.visible=false; for (const m of giant.bones.axe.children) this.axe.add(m.clone()); scene.add(this.axe); this.axe.matrixAutoUpdate=false;
    const see=(color, opacity) => new T.MeshBasicMaterial({ color, transparent:true, opacity, side:T.DoubleSide, depthWrite:false });
    // the two ways on the floor, out and back
    this.lanes=[0,1].map(() => { const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(new Float32Array(PARTS*18),3)); const m=new T.Mesh(g,see('#ff3b2f',.4)); m.frustumCulled=false; m.visible=false; scene.add(m); return m; });
    // the blur round the spinning axe
    const P=[], r=BODY.blade+BODY.half-HURL.pivot, N=36; for (let i=0;i<N;i++) { const q=(k,d) => [0,Math.cos(k*2*Math.PI/N)*d,Math.sin(k*2*Math.PI/N)*d]; P.push(...q(i,r*.62),...q(i,r),...q(i+1,r),...q(i,r*.62),...q(i+1,r),...q(i+1,r*.62)); }
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); this.blur=new T.Mesh(g,see('#ffd9cf',.22)); this.blur.position.y=HURL.pivot; this.axe.add(this.blur);
    const wood=['#6E4632','#96603F','#B9774C'].map(c => view.toon({ color:c })); this.chips=Array.from({ length:16 },(_,i) => { const m=new T.Mesh(new T.BoxGeometry(.07,.07,.28+.05*(i%4)),wood[i%3]); m.visible=false; scene.add(m); return { m, a:(i/16-.5)*2.6, v:2.2+(i*7%5)*.7, up:2.5+(i*5%7)*.55, spin:5+i%6 }; }); this.since=9; }
  happened(e) { if (e.kind==='bounce') this.due=true; }
  hide() { this.axe.visible=false; for (const m of this.lanes) m.visible=false; for (const c of this.chips) c.m.visible=false; this.since=9; this.due=false; }
  draw(f, at, t, dt) {
    const G=this.giant, sim=G.sim, out=f.axeT>=0; G.bones.axe.visible=!out; if (throwing(f)&&f.hitN<0&&t>HURL.out-.36&&t<HURL.out+.1) G.warn.value=Math.max(G.warn.value,.75); this.axe.visible=out; this.since+=dt; if (this.since<1.2) this.scatter(); else for (const c of this.chips) c.m.visible=false; if (!out) { for (const m of this.lanes) m.visible=false; return; }
    const w=sim.course(f), now=Math.max(0,Math.min(w.total,f.axeT+(t-f.t)*flies(f))), a=sim.axeAt(f,now,w), live=throwing(f); if (live) G.warn.value=.55+.15*Math.sin(now*22); if (this.due) { this.due=false; this.since=0; this.from=[w.x,w.z,Math.atan2(w.mx-w.x,w.mz-w.z)]; }
    this.wide=f.axeFlat?THROWN.flat.wide:LANE; if (f.axeFlat) this.disc(f,a,now,w); else {
    // It keeps spinning the same way when it bounces off, so on the way back it is seen from its other side.
    const front=f.axeA, back=Math.atan2(-a.dx,-a.dz), k=a.leg?clamp((now-w.out)/.18):0, turn=front+wrap(back-front)*k, n=Math.max(1,Math.round((w.total/THROWN.turn-(LANDS-LEAVES)/(2*Math.PI)))), lean=LEAVES+(LANDS-LEAVES+n*2*Math.PI)*now/w.total;
    const ends=Math.min(1,now/.25), near=clamp((w.total-now)/.25), tilt=TILT*Math.min(ends,near), high=(UP+(HIGH-UP)*ends)*near+DOWN*(1-near), F=new T.Vector3(Math.sin(turn),0,Math.cos(turn)), U=new T.Vector3(0,1,0).applyAxisAngle(F,tilt), Y=U.clone().multiplyScalar(Math.cos(lean)).addScaledVector(F,Math.sin(lean)), Z=F.clone().multiplyScalar(Math.cos(lean)).addScaledVector(U,-Math.sin(lean)), X=Y.clone().cross(Z), q=HURL.pivot*SCALE;
    this.axe.matrix.makeBasis(X,Y,Z).scale(new T.Vector3(SCALE,SCALE,SCALE)).setPosition(a.x-Y.x*q,high-Y.y*q,a.z-Y.z*q); this.blur.visible=ends>=1&&near>=1; }
    this.axe.matrixWorldNeedsUpdate=true;
    this.lane(this.lanes[0],x => sim.axeAt(f,x,w),Math.min(now,w.out),w.out,live&&now<w.out?.42:0); this.lane(this.lanes[1],x => sim.axeAt(f,x,w),Math.max(now,w.out+1e-6),w.total,live?(a.leg?.42:.16):0); }
  // Thrown from the side it spins like a disc, nearly level, the edge always first, and rises into his open hand at the end.
  disc(f, a, now, w) {
    const v=(right, up, ahead, face) => { const s=Math.sin(face), c=Math.cos(face); return new T.Vector3(ahead*s-right*c,up,ahead*c+right*s); }, ends=clamp(now/.2), near=clamp((w.total-now)/.32), n=Math.max(1,Math.round(w.total/THROWN.turn)), turn=n*2*Math.PI*now/w.total+wrap(f.axeA-f.face)*(-now/w.total), tilt=SLOPE*Math.min(ends,near);
    const Y=v(-Math.sin(turn),0,Math.cos(turn),f.axeA), Z=v(-Math.cos(turn),0,-Math.sin(turn),f.axeA), lean=v(0,0,1,f.axeA); for (const e of [Y,Z]) e.applyAxisAngle(lean,tilt); const X=Y.clone().cross(Z), m=new T.Matrix4().makeBasis(X,Y,Z), q=this.turned.quaternion.setFromRotationMatrix(m);
    if (near<1) { const y=v(...CATCH.y,f.face), z=v(...CATCH.z,f.face); q.slerp(this.aim.quaternion.setFromRotationMatrix(m.makeBasis(y.clone().cross(z),y,z)),1-near*near*(3-2*near)); }
    const high=(LOW+(FLAT-LOW)*ends)*near+DOWN*(1-near), up=new T.Vector3(0,HURL.pivot*SCALE,0).applyQuaternion(q); this.axe.matrix.compose(new T.Vector3(a.x-up.x,high-up.y,a.z-up.z),q,new T.Vector3(SCALE,SCALE,SCALE)); this.blur.visible=ends>=1&&near>=1; }
  // A strip on the floor along the way the axe takes between two moments.
  lane(m, where, from, to, seen) { if (!(m.visible=seen>0&&to-from>.02)) return; m.material.opacity=seen; const p=m.geometry.attributes.position.array; let n=0, last=null;
    for (let i=0;i<=PARTS;i++) { const a=where(from+(to-from)*i/PARTS), e=[[a.x+a.dz*this.wide,.04,a.z-a.dx*this.wide],[a.x-a.dz*this.wide,.04,a.z+a.dx*this.wide]]; if (last) for (const v of [last[0],last[1],e[1],last[0],e[1],e[0]]) { p[n++]=v[0]; p[n++]=v[1]; p[n++]=v[2]; } last=e; } m.geometry.attributes.position.needsUpdate=true; }
  scatter() { const [x,z,way]=this.from, t=this.since; for (const c of this.chips) { const h=Math.max(.06,1.9+c.up*t-7*t*t), a=way+c.a; c.m.visible=true; c.m.position.set(x+Math.sin(a)*c.v*t,h,z+Math.cos(a)*c.v*t); if (h>.07) c.m.rotation.set(c.spin*t,a,c.spin*t*.6); c.m.scale.setScalar(1-clamp((t-.8)/.4)); } }
}

// The dust of the shoulder charge: under the foot that scrapes the ground, behind his feet while he runs, and in front of them while he slides. His whole body flashes red together with his axe, and both stay red until he can't hurt anybody any more.
export class Trample extends Stamps {
  happened() {}
  draw(f, at, t, dt) {
    this.tint(); this.t+=dt; const g=this.giant, s=Math.sin(f.face), c=Math.cos(f.face), kick=(k, n, v, size) => { const [x,z]=this.foot(at,f,k); for (let i=0;i<n;i++) this.puff(x,z,s*v,c*v,size); }; if (ramming(f)||f.move==='shoulder'&&f.state==='attack'&&t>RAMS.run-.15) g.warn.value=Math.max(g.warn.value,.80+.20*Math.cos(t*16));
    if (f.state==='attack'&&(f.move==='shoulder'||ramming(f))) g.hit.value=Math.max(g.hit.value,g.warn.value); // all of him hurts, so all of him turns red, asked for by Clarence
    if (dt>0&&f.state==='attack') {
      if (f.move==='shoulder'&&t>.68&&t<.88) kick('r',1,-3,1.6);
      if (f.move==='shoulder'&&t>=RAMS.run) { const beat=Math.floor((t-RAMS.run)/RAMS.cycle*2); if (beat!==this.beat) { this.beat=beat; kick(beat%2?'r':'l',6,-2.2,2.6); g.onStep?.(1); this.view.bump?.(.45); } }
      if (f.move==='halt'&&f.gait>1.5) for (const k of ['r','l']) kick(k,1,2.4,2.4); }
    this.fly(dt); }
}
