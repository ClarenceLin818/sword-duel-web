// What bends, burns and flies about the Wizard: his robe, the crystal of his staff, and the bolt of fire on its way.
// Only for show: where the bolt is comes from the rules (WizardSim in wizard.js), the shape of the robe from wizard-moves.js.
import * as T from 'three';
import { BODY, THROWN, ROBE, robe, bossBones } from './wizard-moves.js';
import { FIRE } from './wizard.js';
import { HOW, pointAt } from '../../../engines/mob-abilities.js';
import { PAINT } from './wizard-model.js';
const clamp=x => Math.max(0,Math.min(1,x)), ease=x => { x=clamp(x); return x*x*(3-2*x); };

// Rows of points round both of his legs, drawn anew every frame, with a dark outline like everything else.
export class Robe {
  static absolute=true;
  constructor(scene, view, giant) {
    this.giant=giant; this.lag=[0,0]; const N=ROBE.round, R=ROBE.rows.length-1, n=N*R*6, col=[]; for (let i=0;i<R;i++) for (let k=0;k<N;k++) { const c=new T.Color((giant.is.paint||PAINT)[i===R-1?'gold':k===1||k===2?'cream':k===0||k===3?'gold':k%2?'deep':'deep2']); for (let j=0;j<6;j++) col.push(c.r,c.g,c.b); }
    const g=this.g=new T.BufferGeometry(), h=this.h=new T.BufferGeometry(); for (const x of [g,h]) x.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3)); g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*3),3)); g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    const m=new T.Mesh(g,view.toon({ vertexColors:true, side:T.DoubleSide },giant.hit)); m.castShadow=m.receiveShadow=true; const ink=new T.Mesh(h,view.ink); m.frustumCulled=ink.frustumCulled=false; giant.root.add(m,ink); }
  hide() {}
  draw(f, at, t, dt) {
    const sn=Math.sin(f.face), cs=Math.cos(f.face), k=1-Math.exp(-dt/.09), to=[-.030*(f.vz*sn-f.vx*cs),-.030*(f.vx*sn+f.vz*cs)]; this.lag=this.lag.map((v,i) => v+(to[i]-v)*k);
    const S=this.giant.is.moves.SCALE, rows=robe(bossBones(this.giant.shown),this.lag), N=ROBE.round, P=this.g.attributes.position.array, O=this.h.attributes.position.array; let n=0;
    const mid=rows.map(r => r.reduce((a,p) => [a[0]+p[0]/N,a[1]+p[1]/N,a[2]+p[2]/N],[0,0,0])), fat=(p,i) => { const d=p.map((v,j) => v-mid[i][j]), l=Math.hypot(...d)||1; return p.map((v,j) => v+d[j]/l*.013); };
    for (let i=1;i<rows.length;i++) for (let k=0;k<N;k++) { const j=(k+1)%N; for (const [r,q] of [[i-1,k],[i,j],[i-1,j],[i-1,k],[i,k],[i,j]]) { const a=rows[r][q], b=fat(a,r); P[n]=-a[0]*S; P[n+1]=a[1]*S; P[n+2]=a[2]*S; O[n]=-b[0]*S; O[n+1]=b[1]*S; O[n+2]=b[2]*S; n+=3; } }
    this.g.attributes.position.needsUpdate=this.h.attributes.position.needsUpdate=true; this.g.computeVertexNormals(); }
}

// A flame out of a few flat-sided pieces: a bright heart, an orange coat and a wide faint glow. Its tail points along minus y.
const triangles=P => { const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); return g; };
const drop=(r, long, n=7) => { const R=[[0,r],[r*.62,r*.74],[r,0],[r*.80,-long*.30],[r*.42,-long*.66],[0,-long]], P=[], p=([x,y],k) => [x*Math.cos(k/n*2*Math.PI),y,x*Math.sin(k/n*2*Math.PI)]; for (let i=1;i<R.length;i++) for (let k=0;k<n;k++) { const a=p(R[i-1],k), b=p(R[i-1],k+1), c=p(R[i],k+1), d=p(R[i],k); P.push(...a,...b,...c,...a,...c,...d); } return triangles(P); };
const round=(r, n) => { const P=[]; for (let k=0;k<n;k++) P.push(0,0,0,...[k+1,k].flatMap(i => [r*Math.cos(i/n*2*Math.PI),0,r*Math.sin(i/n*2*Math.PI)])); return triangles(P); }; // lies on the ground
const ADD=2; // three's AdditiveBlending
const glowing=(color, opacity=1, more={}) => new T.MeshBasicMaterial({ color, transparent:opacity<1, opacity, depthWrite:opacity===1, ...more });
const blaze=() => { const g=new T.Group(), add=(geo, mat) => { const m=new T.Mesh(geo,mat); g.add(m); return m; }; g.coat=add(drop(.135,.52),glowing('#FF7A1F',.62,{ side:T.DoubleSide })); g.heart=add(drop(.088,.30),glowing('#FFE27A',1,{ side:T.DoubleSide })); g.halo=add(new T.SphereGeometry(.25,16,10),glowing('#FF9A3D',.08,{ blending:ADD })); g.coat.renderOrder=1; return g; };

export class WizardFire {
  static absolute=true;
  constructor(scene, view, giant) {
    this.giant=giant; this.view=view; const add=m => { m.visible=false; scene.add(m); return m; };
    this.crystal=new T.Group(); this.crystal.position.set(0,BODY.mallow,0); giant.bones.staff.add(this.crystal); // sits on his staff
    this.flame=blaze(); this.flame.halo.visible=true; this.crystal.add(this.flame); this.shell=new T.Mesh(new T.OctahedronGeometry(.062,0),glowing('#FFC04D')); this.crystal.add(this.shell);
    this.bolt=add(blaze()); this.glow=add(new T.Mesh(round(1,20),glowing('#FF7A1F',.15,{ blending:ADD })));
    const coal=['#FFE27A','#FF9A3D','#FF6A2B','#D8412F'].map(c => glowing(c)), smoke=glowing('#4A4350',.55), chip=new T.OctahedronGeometry(.04), puff=new T.SphereGeometry(.10,6,4);
    this.tail=Array.from({ length:9 },(_,i) => ({ m:add(new T.Mesh(chip,coal[i%4])), i })); // sparks behind the bolt
    this.sparks=Array.from({ length:16 },(_,i) => ({ m:add(new T.Mesh(chip,coal[i%4])), a:i*2.4, v:1.1+(i*7%5)*.55, up:1.0+(i*5%7)*.45, spin:6+i%7 })); this.puffs=Array.from({ length:5 },(_,i) => ({ m:add(new T.Mesh(puff,smoke)), a:i*2.4+.7, v:.35+.12*(i%3), up:.7+.2*(i%2) }));
    this.burst=add(new T.Mesh(new T.SphereGeometry(1,8,6),glowing('#FFB347',.8))); this.flash=add(new T.Mesh(new T.SphereGeometry(1,6,4),glowing('#FFF3B0'))); this.mark=add(new T.Mesh(round(.42,11),glowing('#241d22',.5)));
    this.gathering=Array.from({ length:7 },(_,i) => ({ m:add(new T.Mesh(chip,coal[i%3])), i })); this.to=new T.Vector3(); this.up=new T.Vector3(0,1,0); this.all=[this.bolt,this.glow,this.burst,this.flash,this.mark,...[...this.tail,...this.sparks,...this.puffs,...this.gathering].map(o => o.m)]; }
  hide() { for (const m of this.all) m.visible=false; }
  flicker(g, k, now) { g.coat.scale.set(1+.10*Math.sin(now*31),1+.16*Math.sin(now*23+1),1+.10*Math.cos(now*27)); g.heart.scale.set(1,1+.14*Math.sin(now*37),1); g.halo.scale.setScalar(1+.12*Math.sin(now*19)); g.scale.setScalar(k); }
  draw(f, at, t) {
    this.hide(); const now=this.view.time, casts=f.state==='attack'&&f.move==='bolt', rise=casts?t<THROWN.out?ease((t-THROWN.gather)/(THROWN.out-.12-THROWN.gather)):0:0, spent=casts&&t>=THROWN.out?1-ease((t-THROWN.out-.15)/.6):0, out=f.state==='dead'?1-ease((t-.35)/.7):1;
    // the crystal: a small flame that grows until he lets it go. When he dies it goes out, and so it does for a moment after every bolt
    const k=out*(.34*(1-spent)+1.05*rise); this.crystal.rotation.set(0,0,0); this.flame.visible=k>.02; this.shell.visible=out*(1-.8*spent)>.05; this.shell.scale.setScalar(Math.max(.01,out*(1-.5*spent)*(1+.12*Math.sin(now*6)+.5*rise))); this.flicker(this.flame,Math.max(.01,k),now);
    // its tip always burns upwards, however he holds the staff
    const Q=this.giant.bones.staff.matrixWorld, e=Q.elements; this.flame.quaternion.setFromUnitVectors(this.up,this.to.set(-e[1],-e[5],-e[9]).normalize());
    if (casts&&t<THROWN.out) { const c=new T.Vector3(0,BODY.mallow,0).applyMatrix4(Q); for (const { m, i } of this.gathering) { const u=((t*1.9+i/7)%1), r=.62*(1-u), a=i*2.4+t*5; if (t<THROWN.gather||rise>=1&&u<.3) continue; m.visible=true; m.position.set(c.x+Math.cos(a)*r,c.y+(i%3-1)*.35*(1-u),c.z+Math.sin(a)*r); m.scale.setScalar(.25+.7*u); m.rotation.set(a,u*9,0); } }
    if (f.spT<0) return; const fly=f.spT+(f.spEnd<0?Math.max(0,t-f.t)*(f.state==='attack'):0), since=f.spEnd<0?-1:f.spT-f.spEnd, p=pointAt(f,f.spEnd>=0?f.spEnd:fly,FIRE), low=Math.cos(p.fall), dir=this.to.set(Math.sin(f.spA)*low,-Math.sin(p.fall),Math.cos(f.spA)*low).normalize();
    if (since<0) {
      this.bolt.visible=true; this.bolt.position.set(p.x,p.y,p.z); this.flicker(this.bolt,ease(.45+fly/.10),now); this.bolt.quaternion.setFromUnitVectors(this.up,dir); const y=this.view.floor(p.x,p.z); this.glow.visible=p.y-y<3; this.glow.position.set(p.x,y+.03,p.z); this.glow.scale.setScalar(.48+.05*Math.sin(now*21)); this.glow.renderOrder=2;
      for (const { m, i } of this.tail) { const u=((fly*3.2+i/9)%1), then=fly-u*.32; if (then<0) continue; const o=pointAt(f,then,FIRE), a=i*2.4; m.visible=true; m.position.set(o.x+Math.cos(a)*.12*u,o.y+.10*u+Math.sin(a)*.08,o.z+Math.sin(a)*.12*u); m.scale.setScalar(1.1*(1-u)+.1); m.rotation.set(a+u*8,u*6,0); } }
    else { // it bursts. Off a parry the sparks fly up and back to where they came from
      const y=this.view.floor(p.x,p.z), away=f.spHow===HOW.parried?-2.6:f.spHow===HOW.ground||f.spHow===HOW.edge?-.7:.6, lift=f.spHow===HOW.parried?1.9:1, u=since/FIRE.stays, big=f.spHow===HOW.parried?.7:1;
      this.flash.visible=since<.09; this.flash.position.set(p.x,p.y,p.z); this.flash.scale.setScalar(.20+.22*big*clamp(since/.05)); this.burst.visible=since<.26; this.burst.position.copy(this.flash.position); this.burst.scale.setScalar(big*(.18+.42*ease(since/.16))); this.burst.material.opacity=.8*(1-ease((since-.05)/.21)); this.burst.rotation.set(since*3,since*5,0);
      for (const c of this.sparks) { const s=Math.min(1,u*1.15); if (s>=1) continue; c.m.visible=true; c.m.position.set(p.x+(Math.sin(c.a)*c.v+dir.x*away)*since,Math.max(y+.04,p.y+c.up*lift*since-4.2*since*since),p.z+(Math.cos(c.a)*c.v+dir.z*away)*since); c.m.scale.setScalar(1.5*(1-s)); c.m.rotation.set(c.spin*since,c.a,c.spin*since*.7); }
      for (const c of this.puffs) { const s=clamp((since-.08)/(FIRE.stays-.08)); if (s<=0||s>=1) continue; c.m.visible=true; c.m.position.set(p.x+Math.sin(c.a)*c.v*(.3+s),p.y+c.up*s*.8,p.z+Math.cos(c.a)*c.v*(.3+s)); c.m.scale.setScalar((.6+1.1*s)*(1-ease((s-.5)/.5))); }
      this.mark.visible=f.spHow===HOW.ground; this.mark.position.set(p.x,y+.02,p.z); this.mark.material.opacity=.5*(1-ease((u-.5)/.5)); } }
}
