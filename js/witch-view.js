// What bends, flies and smokes about the Mountain Witch: her kimono and long hair, the smoke she changes in, her knives, the flask and its clouds, and the bubbles over whoever is poisoned.
// Only for show: where everything is comes from the rules (witch.js), the shape of the kimono from witch-moves.js.
import * as T from 'three';
import { BODY, ROBE, MAUL, SCALE, THROWS, WITCH_CLIPS, robe, bossBones } from './witch-moves.js';
import { PAINT, RAGS } from './witch-model.js';
import { FLASK, HOW, knifeAt, flaskAt, spreads } from './witch.js';
const clamp=x => Math.max(0,Math.min(1,x)), ease=x => { x=clamp(x); return x*x*(3-2*x); }, GREEN='#7ED348', BURST=WITCH_CLIPS.ignite.burst;
// Is she the old one at this moment?
export const aged=(f, t=f.t) => f.hot&&(f.state!=='ignite'||t>BURST);
const buffer=(n, colours) => { const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3)); g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*3),3)); if (colours) g.setAttribute('color',new T.Float32BufferAttribute(colours,3)); return g; };
const plain=(color, opacity=1, more={}) => new T.MeshBasicMaterial({ color, transparent:opacity<1, opacity, depthWrite:opacity===1, ...more });
const triangles=P => { const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.computeVertexNormals(); return g; };
const turned=(R, n) => { const P=[], p=([r,y],k) => [r*Math.cos(k/n*2*Math.PI),y,r*Math.sin(k/n*2*Math.PI)]; for (let i=1;i<R.length;i++) for (let k=0;k<n;k++) { const a=p(R[i-1],k), b=p(R[i-1],k+1), c=p(R[i],k+1), d=p(R[i],k); P.push(...a,...c,...b,...a,...d,...c); } return triangles(P); }; // a shape turned round the upright line: [how wide, how high]

// Her kimono below the sash, drawn anew every frame with a dark outline: long when she is young, rags when she is old.
class Skirt {
  constructor(giant, view, old) {
    this.giant=giant; this.old=old; this.lag=[0,0]; const N=ROBE.round, rows=ROBE[old?'old':'young'].rows, R=rows.length-1, n=N*R*6, col=[], P={ ...PAINT, ...(old?RAGS:{}) };
    for (let i=0;i<R;i++) for (let k=0;k<N;k++) { const flower=!old&&i>=2&&i<5&&(i*5+k*3)%13===0, c=new T.Color(flower?'#C9364B':P[i===R-1?'gold':k<2?'cream':k%2?'deep':'deep2']); for (let j=0;j<6;j++) col.push(c.r,c.g,c.b); }
    this.g=buffer(n,col); this.h=buffer(n); const m=new T.Mesh(this.g,view.toon({ vertexColors:true, side:T.DoubleSide },giant.hit)), ink=new T.Mesh(this.h,view.ink); m.castShadow=m.receiveShadow=true; m.frustumCulled=ink.frustumCulled=false; this.both=[m,ink]; giant.root.add(m,ink); }
  draw(f, dt, on) {
    for (const m of this.both) m.visible=on; if (!on) return; const sn=Math.sin(f.face), cs=Math.cos(f.face), k=1-Math.exp(-dt/.09), dash=f.state==='attack'&&f.move==='flit'?5:0, vx=f.vx+Math.sin(f.veer)*dash, vz=f.vz+Math.cos(f.veer)*dash, to=[-.042*(vz*sn-vx*cs),-.042*(vx*sn+vz*cs)]; this.lag=this.lag.map((v,i) => v+(Math.max(-.22,Math.min(.22,to[i]))-v)*k);
    const S=SCALE, rows=robe(bossBones(this.giant.shown),this.lag,this.old), N=ROBE.round, P=this.g.attributes.position.array, O=this.h.attributes.position.array; let n=0;
    const mid=rows.map(r => r.reduce((a,p) => [a[0]+p[0]/N,a[1]+p[1]/N,a[2]+p[2]/N],[0,0,0])), fat=(p,i) => { const d=p.map((v,j) => v-mid[i][j]), l=Math.hypot(...d)||1; return p.map((v,j) => v+d[j]/l*.011); };
    for (let i=1;i<rows.length;i++) for (let k=0;k<N;k++) { const j=(k+1)%N; for (const [r,q] of [[i-1,k],[i,j],[i-1,j],[i-1,k],[i,k],[i,j]]) { const a=rows[r][q], b=fat(a,r); P[n]=-a[0]*S; P[n+1]=a[1]*S; P[n+2]=a[2]*S; O[n]=-b[0]*S; O[n+1]=b[1]*S; O[n+2]=b[2]*S; n+=3; } }
    this.g.attributes.position.needsUpdate=this.h.attributes.position.needsUpdate=true; this.g.computeVertexNormals(); }
}

// The young one's hair: locks that hang from the back of her head to her hips and swing after her. Each is a chain of points that keep their distance, pulled down by their weight and pushed out of her back.
const LOCKS=[[-.150,.02],[-.115,-.075],[-.060,-.125],[0,-.140],[.060,-.125],[.115,-.075],[.150,.02]], LINKS=7, LINK=.125*SCALE;
class Hair {
  constructor(giant, view) {
    this.giant=giant; this.fresh=true; const n=LOCKS.length*(LINKS-1)*4*6, col=[]; LOCKS.forEach((_,i) => { for (let j=0;j<(LINKS-1)*4;j++) { const c=new T.Color((i+(j>>2))%3===0?PAINT.hair2:PAINT.hair); for (let q=0;q<6;q++) col.push(c.r,c.g,c.b); } });
    this.g=buffer(n,col); this.h=buffer(n); const m=new T.Mesh(this.g,view.toon({ vertexColors:true, side:T.DoubleSide },giant.hit)), ink=new T.Mesh(this.h,view.ink); m.castShadow=true; m.frustumCulled=ink.frustumCulled=false; this.both=[m,ink]; giant.root.add(m,ink); this.P=LOCKS.map(() => Array.from({ length:LINKS },() => ({ p:new T.Vector3(), o:new T.Vector3() }))); this.v=new T.Vector3(); }
  draw(f, dt, on) {
    for (const m of this.both) m.visible=on; if (!on) { this.fresh=true; return; } const B=this.giant.bones, R=this.giant.root, head=B.head.matrixWorld, chest=B.chest.matrixWorld, v=this.v, c=new T.Vector3(0,.16,0).applyMatrix4(chest), up=new T.Vector3(0,1,0).transformDirection(chest), steps=Math.min(4,Math.max(1,Math.ceil(dt/.012))), h=Math.min(dt,.05)/steps, floor=R.position.y;
    LOCKS.forEach(([x,z],i) => { const L=this.P[i], root=new T.Vector3(-x,.215-Math.abs(x)*.25,z-.015).applyMatrix4(head); if (this.fresh||L[0].p.distanceTo(root)>1.6) L.forEach((q,j) => { q.p.copy(root); q.p.y-=j*LINK; q.o.copy(q.p); });
      for (let n=0;n<steps;n++) { L.forEach((q,j) => { if (!j) { q.p.copy(root); return; } v.copy(q.p).sub(q.o).multiplyScalar(Math.pow(.004,h)); q.o.copy(q.p); q.p.add(v); q.p.y-=15*h*h; });
        for (let r=0;r<3;r++) for (let j=1;j<LINKS;j++) { const a=L[j-1].p, b=L[j].p; v.copy(b).sub(a); const d=v.length()||1; if (j===1) b.copy(a).addScaledVector(v,LINK/d); else { a.addScaledVector(v,(d-LINK)/d*.5*(j>1)); b.addScaledVector(v,-(d-LINK)/d*.5); }
          // out of her back, which is a round post along her chest, and not into the floor
          v.copy(b).sub(c); const along=Math.max(-.75,Math.min(.35,v.dot(up))); v.addScaledVector(up,-along); const out=v.length()||.001, thick=.215+.05*(along<-.3); if (out<thick) b.addScaledVector(v,(thick-out)/out); if (b.y<floor+.03) b.y=floor+.03; } } });
    this.fresh=false; const P=this.g.attributes.position.array, O=this.h.attributes.position.array, inv=R.matrixWorld.clone().invert(), side=new T.Vector3(1,0,0).transformDirection(chest), back=new T.Vector3(0,0,-1).transformDirection(chest); let n=0;
    LOCKS.forEach((_,i) => { const L=this.P[i], a=(i-3)/3*.9, wide=side.clone().multiplyScalar(-Math.cos(a)).addScaledVector(back,Math.sin(a)), deep=wide.clone().cross(up).normalize(), ring=(j,fat) => { const w=[.060,.062,.062,.060,.054,.044,.008][j]*SCALE+fat, d=[.030,.028,.026,.024,.022,.018,.004][j]*SCALE+fat; return [[1,0],[0,1],[-1,0],[0,-1]].map(([x,z]) => v.copy(L[j].p).addScaledVector(wide,x*w).addScaledVector(deep,z*d).applyMatrix4(inv).toArray()); };
      for (const [A,fat] of [[P,0],[O,.018]]) { let m=n; let was=ring(0,fat); for (let j=1;j<LINKS;j++) { const now=ring(j,fat); for (let k=0;k<4;k++) { const q=(k+1)%4; for (const p of [was[k],now[q],was[q],was[k],now[k],now[q]]) { A[m++]=p[0]; A[m++]=p[1]; A[m++]=p[2]; } } was=now; } if (A===O) n=m; } });
    this.g.attributes.position.needsUpdate=this.h.attributes.position.needsUpdate=true; this.g.computeVertexNormals(); }
}

const BLADE=turned([[0,-.19],[.020,-.17],[.022,-.03],[.034,-.02],[.034,0],[.026,.01],[.018,.16],[0,.24]],4);
const FLASKS=() => { const g=new T.Group(), add=(R,m,n=9) => g.add(new T.Mesh(turned(R,n),m)); add([[0,-.13],[.085,-.12],[.125,-.04],[.115,.04],[.050,.095],[.042,.10]],plain(GREEN)); add([[.044,.085],[.046,.155],[.060,.165],[.058,.185],[.030,.185]],plain('#cfe6c8')); add([[0,.225],[.034,.22],[.038,.18]],plain('#8a5a3a'),6); add([[.138,-.055],[.140,-.035],[.134,-.01]],plain('#4f9a2c')); const s=new T.Mesh(turned([[0,-.150],[.100,-.142],[.146,-.045],[.134,.052],[.066,.10],[.066,.20],[.046,.245],[0,.25]],9),plain('#1b2a14',1,{ side:T.BackSide })); g.add(s); return g; };

export class WitchThings {
  static absolute=true;
  constructor(scene, view, giant) {
    this.giant=giant; this.view=view; this.young=new Skirt(giant,view,false); this.old=new Skirt(giant,view,true); this.hair=new Hair(giant,view); this.look=new T.Vector3(); this.up=new T.Vector3(0,1,0); this.sway=[0,0,0]; const add=m => { m.visible=false; scene.add(m); return m; };
    const steel=plain('#EDF1F7'), dark=plain('#2b2636',1,{ side:T.BackSide }), poisoned=plain(GREEN); this.steel=steel;
    this.knives=Array.from({ length:18 },() => { const g=new T.Group(), a=new T.Mesh(BLADE,steel), b=new T.Mesh(BLADE,dark); b.scale.set(1.7,1.08,1.7); g.add(a,b); g.streak=new T.Mesh(turned([[0,-1.1],[.022,-.2],[0,0]],4),plain('#ffffff',.35)); g.add(g.streak); return add(g); });
    this.flask=add(FLASKS()); this.inhand=FLASKS(); this.inhand.scale.setScalar(.82/SCALE*1.15); this.inhand.visible=false; giant.bones.hand_r.add(this.inhand); this.inhand.position.set(0,.10,.035);
    this.drops=Array.from({ length:10 },(_,i) => ({ m:add(new T.Mesh(new T.OctahedronGeometry(.045),poisoned)), i }));
    const puff=new T.SphereGeometry(1,9,6), PUFFS=[plain('#8fd65a',.34),plain('#5fae38',.34),plain('#c4ee8a',.30)], flat=turned([[0,0],[1,0]],40), rim=turned([[.955,0],[1,0]],56);
    this.clouds=Array.from({ length:FLASK.cloud.most },() => { const g=new T.Group(); g.fill=new T.Mesh(flat,plain('#6cc23a',.30,{ side:T.DoubleSide })); g.rim=new T.Mesh(rim,plain('#e9ffc0',.95,{ side:T.DoubleSide })); g.ink=new T.Mesh(rim,plain('#21401a',.9,{ side:T.DoubleSide })); g.ink.scale.setScalar(1.035); g.fill.position.y=.030; g.ink.position.y=.034; g.rim.position.y=.040; g.add(g.fill,g.ink,g.rim); g.puffs=Array.from({ length:18 },(_,i) => { const m=new T.Mesh(puff,PUFFS[i%3]); m.renderOrder=3; g.add(m); return m; }); g.bubbles=Array.from({ length:8 },() => { const m=new T.Mesh(new T.SphereGeometry(.05,7,5),plain('#d8ff9a',.85)); g.add(m); return m; }); return add(g); });
    this.smoke=Array.from({ length:36 },(_,i) => ({ m:add(new T.Mesh(puff,plain(['#2a2233','#43305f','#5b4a72','#1d1826'][i%4],.92))), i }));
    this.drips=Array.from({ length:8 },(_,i) => ({ m:add(new T.Mesh(new T.SphereGeometry(.022,6,4),poisoned)), i })); this.sick=Array.from({ length:4 },() => Array.from({ length:7 },(_,i) => ({ m:add(new T.Mesh(new T.SphereGeometry(.055,7,5),plain(i%2?GREEN:'#b7ee7a',.9))), i })));
    this.all=[...this.knives,this.flask,...this.clouds,...[...this.drops,...this.smoke,...this.drips,...this.sick.flat()].map(o => o.m)]; }
  hide() { for (const m of this.all) m.visible=false; }
  draw(f, at, t, dt) {
    this.hide(); const now=this.view.time, old=aged(f,t), G=this.giant.groups, floor=(x,z) => this.view.floor(x,z), cast=f.state==='attack'?f.move:'';
    for (const [k,on] of [['young',!old],['old',old],['nails',old],['knife',!old&&(cast==='cut'&&t<.80||cast==='knives'&&t>.22&&t<THROWS.knives.out)]]) for (const m of G[k]||[]) m.visible=on;
    this.young.draw(f,dt,!old); this.old.draw(f,dt,old); this.hair.draw(f,dt,!old);
    // her white hair shakes after every move of her head
    if (old) { const q=this.giant.shown, k=1-Math.exp(-dt/.10); this.sway=[q.c[0]+q.look,q.c[1],q.tilt].map((v,i) => this.sway[i]+(v-this.sway[i])*k); const d=[q.c[0]+q.look-this.sway[0],q.c[1]-this.sway[1],q.tilt-this.sway[2]].map(v => Math.max(-22,Math.min(22,v))*Math.PI/180), grow=f.state==='ignite'?ease((t-BURST)/.22)*(1+.22*Math.exp(-(t-BURST)*5)*Math.sin((t-BURST)*26)):1; const bite=MAUL.at.at(-1), bare=f.state==='attack'&&f.move==='maul'?ease((t-bite+.24)/.18)*(1-ease((t-MAUL.until)/.25)):0; /* her hair falls back while she bites, so that both faces are seen */ for (const m of G.old) if (m.parent===this.giant.bones.mane) { m.position.set(0,0,-.02*bare); m.rotation.set(-d[0]*.55*(1-bare)-.42*bare+.02*Math.sin(now*7),d[1]*.55,d[2]*.55+.02*Math.sin(now*5.3)); m.scale.set(Math.max(.05,grow)*(1+.012*Math.sin(now*9)),Math.max(.05,grow),Math.max(.05,grow)*(1+.012*Math.cos(now*8))); } }
    this.changes(f,at,t); this.flies(f,t,floor,cast); this.fumes(f,now); this.oozes(f,t,old,now); this.ill(now); }
  // Smoke wells up from the hem, closes over her, and is blown apart when she shrieks.
  changes(f, at, t) {
    if (f.state!=='ignite'||t<.35) return; const gather=ease((t-.40)/.75), gone=clamp((t-BURST-.04)/.85); if (gone>=1) return; const y=at.y||0, lean=.55*gather*(1-gone); // she bends forward in it
   
    for (const { m, i } of this.smoke) { const a=i*2.39996+t*(3.2-1.5*gone), h=(i%12)/12, r=(.95-.35*gather)*(1-.35*h)+gone*(1.6+.5*(i%3)), size=(.18+.32*gather*(.7+.3*Math.sin(i*4.1)))*(1-ease(gone)); if (size<.02) continue; m.visible=true; m.position.set(at.x+Math.sin(a)*r+Math.sin(f.face)*lean,y+.2+h*(2.1*gather)+gone*(.5+.7*h),at.z+Math.cos(a)*r+Math.cos(f.face)*lean); m.scale.setScalar(size); m.rotation.set(a,i,t*2); } }
  flies(f, t, floor, cast) {
    const more=f.state==='attack'?Math.max(0,Math.min(1/60,t-f.t)):0, K=f.knives||[]; for (let i=0;i*9<K.length&&i<this.knives.length;i++) { const j=i*9, g=this.knives[i], end=K[j+7], since=end>=0?K[j+6]-end:-1, p=knifeAt(K,j,end>=0?end:K[j+6]+more), sn=Math.sin(K[j+4]), cs=Math.cos(K[j+4]); g.visible=true; g.streak.visible=since<0&&K[j+6]>.05; g.scale.setScalar(1.25);
      if (since<0) { g.position.set(p.x,p.y,p.z); this.look.set(sn,-K[j+5],cs).normalize(); g.quaternion.setFromUnitVectors(this.up,this.look); }
      else if (K[j+8]===HOW.ground||K[j+8]===HOW.edge) { g.position.set(p.x,Math.max(p.y,floor(p.x,p.z)+.06),p.z); this.look.set(sn,-.9,cs).normalize(); g.quaternion.setFromUnitVectors(this.up,this.look); g.scale.setScalar(1.25*(1-ease((since-.8)/.4))); }
      else if (K[j+8]===HOW.struck) g.visible=false; else { const u=since/.45, side=i%3-1; g.position.set(p.x-sn*2.2*u+cs*side*1.1*u,Math.max(floor(p.x,p.z)+.05,p.y+2.6*u-4.6*u*u),p.z-cs*2.2*u-sn*side*1.1*u); g.rotation.set(since*31,K[j+4],since*17); g.scale.setScalar(1.25*(1-ease((u-.7)/.3))); } } // knocked away by a guard
    this.inhand.visible=cast==='potion'&&t>.22&&t<THROWS.potion.out;
    if (!(f.flT>=0)) return; const since=f.flEnd>=0?f.flT-f.flEnd:-1, p=flaskAt(f,f.flEnd>=0?f.flEnd:f.flT+more);
    if (since<0) { this.flask.visible=true; this.flask.position.set(p.x,p.y,p.z); this.flask.rotation.set(Math.cos(f.flA)*f.flT*9,0,-Math.sin(f.flA)*f.flT*9); this.flask.scale.setScalar(1.15); for (const { m, i } of this.drops) { const u=((f.flT*3+i/10)%1), then=f.flT-u*.35; if (then<0) continue; const o=flaskAt(f,then); m.visible=true; m.position.set(o.x+Math.sin(i*2.4)*.07,o.y-.25*u*u,o.z+Math.cos(i*2.4)*.07); m.scale.setScalar(1.1*(1-u)); } }
    else { const u=since/FLASK.stays, y=floor(p.x,p.z); for (const { m, i } of this.drops) { if (u>=1) break; const a=i*2.4, v=1.4+(i*7%5)*.4; m.visible=true; m.position.set(p.x+Math.sin(a)*v*since,Math.max(y+.03,p.y+(1.6+(i%3)*.6)*since-5*since*since),p.z+Math.cos(a)*v*since); m.scale.setScalar(1.7*(1-u)); } } }
  // The edge on the ground is exactly as far as it reaches.
  fumes(f, now) { const C=f.clouds||[]; this.clouds.forEach((g,i) => { if (i*4>=C.length) return; const [x,z,y,age]=C.slice(i*4,i*4+4), r=spreads(age), last=FLASK.cloud.lasts-age, k=ease(age/.18)*ease(last/.5); g.visible=true; g.position.set(x,y,z); for (const m of [g.fill,g.rim]) m.scale.set(r,1,r); g.ink.scale.set(r*1.03,1,r*1.03); g.fill.material.opacity=.32*k; g.rim.material.opacity=.95*k*(last<1&&Math.sin(age*26)<0?.35:1); g.ink.material.opacity=.8*k;
      g.puffs.forEach((m,j) => { const a=j*2.39996+age*.35*(j%2?1:-1), d=r*.90*Math.sqrt((j+.5)/18), s=(.42+.20*Math.sin(j*5.1))*k*(.92+.10*Math.sin(now*2+j)); m.position.set(Math.sin(a)*d,.22+.30*(1-d/r)+.10*Math.sin(now*1.6+j*1.7),Math.cos(a)*d); m.scale.set(s*1.15,s*.72,s*1.15); m.rotation.y=j; });
      g.bubbles.forEach((m,j) => { const u=((now*.7+j*.137)%1), a=j*2.1+Math.floor(now*.7+j*.137)*1.7, d=r*(.2+.65*((j*.37)%1)); m.position.set(Math.sin(a)*d,.15+1.15*u,Math.cos(a)*d); m.scale.setScalar(k*(1-u*u)*(.7+.6*((j*.61)%1))+.001); }); }); }
  // Poison drips from the old one's nails.
  oozes(f, t, old, now) { if (!old||f.state==='dead') return; for (const { m, i } of this.drips) { const s=i%2?'l':'r', u=((now*(.8+.07*i)+i*.31)%1); this.look.set((i%2?1:-1)*.02,BODY.hand+.16,(((i>>1)%4)-1.5)*.035).applyMatrix4(this.giant.bones['hand_'+s].matrixWorld); m.visible=true; m.position.copy(this.look); m.position.y-=.9*u*u; m.scale.setScalar(1.5*(1-u*.7)); if (m.position.y<this.view.floor(m.position.x,m.position.z)+.02) m.visible=false; } }
  // Bubbles rise from everybody who is poisoned, so that friends see it too.
  ill(now) { const sim=this.giant.sim; if (!sim) return; const F=sim.s.f; let n=0; F.forEach((p,i) => { if (p.giant||p.gone||!(p.ill>0)||p.state==='dead'||n>=4) return; const v=this.view.F[i], at=v?.root.position; if (!at) return; for (const { m, i:j } of this.sick[n]) { const u=((now*.62+j/7)%1), a=j*2.39996+now*.8; m.visible=v.root.visible; m.position.set(at.x+Math.sin(a)*(.30+.12*u),at.y+.85+1.05*u,at.z+Math.cos(a)*(.30+.12*u)); m.scale.setScalar(ease(u/.15)*(1-ease((u-.75)/.25))*(.8+.5*((j*.61)%1))); } n++; }); }
}
