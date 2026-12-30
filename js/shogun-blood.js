// What else belongs to the Shogun: the sky that turns red, the yellow glow of his draw, and everything made of blood.
// Only for show: where the lance and the waves are comes from the rules (shogun.js).
import * as T from 'three';
import { SHOGUN_MOVES as M, LANCE, TIDES, OATH, THROW, BODY, SCALE } from './shogun-moves.js';
import { bloody, wave } from './shogun.js';
import { SPECIAL } from './moves.js';
import { Cracks } from './crack.js';
const clamp=x => Math.max(0,Math.min(1,x)), ease=x => { x=clamp(x); return x*x*(3-2*x); }, rnd=i => { const v=Math.sin(i*127.1+11.7)*43758.5453; return v-Math.floor(v); };

// Turns the world of a view red, as far as k says, and back again at 0. It works in any arena made by arena.js and in the levels with a haze of their own.
const RED={ a:'#D42A1C', m:'#9C1218', b:'#3A070E', fog:'#7A1A1C', haze:'#7A1A1C', sun:'#F0907E', ambient:'#B9868E' };
export class RedSky {
  constructor(view) { this.view=view; this.k=0; this.was=null; }
  // The colours to change, with what they were before.
  find() { const v=this.view, mood=v.arenas[v.map]?.userData.mood, L=[]; if (mood) { for (const k of ['a','b','m']) L.push([mood.sky[k].value,RED[k]]); L.push([mood.fog.value,RED.fog]); } if (v.S.fog?.color) L.push([v.S.fog.color,RED.haze]); for (const l of v.S.children) if (l.isLight) L.push([l.color,l===v.sun?RED.sun:RED.ambient]); return L.map(([c,to]) => ({ c, was:c.clone(), to:new T.Color(to) })); }
  set(k) { if (k===this.k&&this.map===this.view.map) return; if (this.was&&(k<=0||this.map!==this.view.map)) { for (const o of this.was) o.c.copy(o.was); this.was=null; } this.k=k; this.map=this.view.map; if (k<=0) return; this.was??=this.find(); for (const o of this.was) o.c.lerpColors(o.was,o.to,k); }
}

// The ground breaks under the player he steps on: the orc's cracks, smaller and in the colours of the camp's gravel.
export class Trampled extends Cracks {
  constructor(scene, view) { super(scene,view,11,['#B8A682','#CDBE9C','#8F7F60'],'#E2D6B8'); this.root.scale.setScalar(.6); }
  happened() {}
  draw(f, at, t, dt) { const on=f.state==='attack'&&f.move==='cast'; if (on&&this.last<THROW.stomp&&t>=THROW.stomp) this.due=true; this.last=on?t:9; super.draw(f,{ x:at.x+Math.sin(f.face)*THROW.mid, z:at.z+Math.cos(f.face)*THROW.mid },t,dt); }
}

// How yellow the sword is before the draw, from 0 to 1: it is a charged attack, see attack-types.js.
const GOLD=SPECIAL.unparryable.yellow;
export const glowing=(f, t) => { const g=f.state==='attack'&&M[f.move]?.glows; return g?Math.min(1,clamp((t-g[0])/.14),clamp((g[1]-t)/.10)):0; };
const see=(color, opacity=1, more) => new T.MeshBasicMaterial({ color, transparent:true, opacity, side:T.DoubleSide, depthWrite:false, ...more });
const mesh=(P, m) => { const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); const q=new T.Mesh(g,m); q.visible=false; q.frustumCulled=false; return q; };
// A streak along z from 0 to 1, thick in the middle and pointed in front, with a few thorns, six-sided.
const streak=(wide, m) => { const rows=[[0,.35],[.06,1],[.45,.80],[.70,.95],[.93,.55],[1,.001]], P=[], at=([z,r],i) => { const a=i/6*2*Math.PI, k=r*wide*(1+.25*(i%2)); return [Math.cos(a)*k,Math.sin(a)*k,z]; }; for (let j=1;j<rows.length;j++) for (let i=0;i<6;i++) { const a=at(rows[j-1],i), b=at(rows[j-1],i+1), c=at(rows[j],i+1), d=at(rows[j],i); P.push(...a,...b,...c,...a,...c,...d); } return mesh(P,m); };
// A crescent, its middle ahead and its ends behind, that stands up a little like the edge of a blade. half: how far it reaches to each side.
const crescent=(half, deep, high, back, m) => { const P=[], N=12, at=i => { const u=i/N*2-1, thin=Math.sqrt(Math.max(0,1-u*u)), z=back-.75*u*u; return { x:u*half, tip:z+deep*thin, tail:z-deep*.35*thin, y:high*thin }; }; for (let i=0;i<N;i++) { const a=at(i), b=at(i+1); for (const y of [1,-1]) { P.push(a.x,0,a.tip,b.x,0,b.tip,b.x,y*b.y,b.tail,a.x,0,a.tip,b.x,y*b.y,b.tail,a.x,y*a.y,a.tail); } P.push(a.x,a.y,a.tail,b.x,b.y,b.tail,b.x,-b.y,b.tail,a.x,a.y,a.tail,b.x,-b.y,b.tail,a.x,-a.y,a.tail); } return mesh(P,m); };

// A tube along y, from a to b.
const ADD=2, tube=(a, b, r, m) => { const P=[], q=(i,y,k) => [Math.cos(i*Math.PI/4)*r*k,y,Math.sin(i*Math.PI/4)*r*k]; for (let i=0;i<8;i++) P.push(...q(i,a,.7),...q(i+1,a,.7),...q(i+1,b,1),...q(i,a,.7),...q(i+1,b,1),...q(i,b,1)); return mesh(P,m); }; // ADD: three's AdditiveBlending, which our small copy of it doesn't name
const DROPS=60;
export class Blood {
  constructor(scene, view, giant) {
    this.scene=scene; this.view=view; this.giant=giant; this.sky=new RedSky(view); this.p=new T.Vector3(); this.q=new T.Vector3(); this.n=0; this.trickle=0; this.shot=9;
    this.lance=new T.Group(); this.core=streak(.10,see('#ff5a4a',.95)); this.skin=streak(.19,see('#a30d18',.80)); this.lance.add(this.skin,this.core); this.lance.visible=false; scene.add(this.lance);
    this.waves=TIDES.calls.map(() => { const g=new T.Group(), layers=[[1.0,.34,.20,0,'#c4121c',.92],[.90,.16,.09,.16,'#ff6a58',.95],[.94,.30,.15,-.42,'#8e0a14',.45]].map(([w,d,h,b,c,a]) => { const m=crescent(TIDES.wide*w,d,h,b,see(c,a)); m.visible=true; m.userData.a=a; g.add(m); return m; }); g.visible=false; scene.add(g); return { g, layers }; });
    const drop=new T.OctahedronGeometry(1,0);
    const wet=['#c4121c','#8e0a14','#e02a30'].map(c => new T.MeshBasicMaterial({ color:c })); this.drops=Array.from({ length:DROPS },(_,i) => { const m=new T.Mesh(drop,wet[i%3]); m.visible=false; scene.add(m); return { m, t:9, v:new T.Vector3(), from:new T.Vector3(), size:.04 }; });
    // the rope of blood that follows the sword out of the wound and into his left hand
    this.rope=mesh(Array(14*6*18).fill(0),new T.MeshBasicMaterial({ color:'#b10f1a', side:T.DoubleSide })); scene.add(this.rope);
    // the glow round the scabbard and the sword
    this.halo=[['scabbard',-.92,.06,.075],['katana',-.24,BODY.stick+.03,.085]].map(([bone,a,b,r]) => { const m=tube(a,b,r,see(GOLD,0,{ blending:ADD })); giant.bones[bone].add(m); return { m, bone }; });
    // and a star at its hilt, big enough to be seen from the far side of the arena
    this.star=new T.Group(); for (const [w,l,c,a] of [[.10,.62,GOLD,.55],[.05,.40,'#fff3c4',.95]]) for (const turn of [0,Math.PI/2]) { const m=new T.Mesh(new T.OctahedronGeometry(1,0),see(c,a,{ blending:ADD, depthTest:false })); m.scale.set(w,l,w); m.rotation.z=turn; m.userData.a=a; this.star.add(m); } const ball=new T.Mesh(new T.SphereGeometry(.34,10,8),see(GOLD,.30,{ blending:ADD })); ball.userData.a=.30; this.star.add(ball); this.star.visible=false; scene.add(this.star); }
  happened() {}
  hide() { this.sky.set(0); this.lance.visible=this.rope.visible=this.star.visible=false; for (const w of this.waves) w.g.visible=false; for (const o of this.drops) { o.t=9; o.m.visible=false; } for (const h of this.halo) h.m.visible=false; this.shot=9; }
  // A place on one of his bones, y metres along it, over the floor he stands on.
  on(bone, y, to=this.p) { return to.set(0,y,0).applyMatrix4(this.giant.bones[bone].matrixWorld).sub(this.scene.position); }
  drip(at, v, size=.045) { const o=this.drops[this.n++%DROPS]; o.t=0; o.size=size*(.7+.7*rnd(this.n)); o.from.copy(at); o.v.copy(v); }
  spurt(at, n, face, wide, fast, size) { for (let i=0;i<n;i++) { const k=this.n+i, a=face+(rnd(k+.1)-.5)*wide, s=fast*(.4+.8*rnd(k+.2)); this.drip(at,this.q.set(Math.sin(a)*s,1.2+3.2*rnd(k+.3),Math.cos(a)*s),size); } }
  draw(f, at, t, dt) {
    const m=f.state==='attack'?M[f.move]:null, G=this.giant, last=this.last??t, passed=x => this.id===f.state+f.move&&last<x&&t>=x; this.sky.set(this.view.calm.matches&&f.hot?Math.min(1,bloody(f,t)):bloody(f,t));
    // the draw
    const red=glowing(f,t); for (const { m:h } of this.halo) { h.visible=red>.01; h.material.opacity=.55*red*(.85+.15*Math.sin(this.view.time*40)); } { const k=red*(m&&t>m.hits[0].at-.04?0:1), S=this.star; S.visible=k>.01; if (S.visible) { S.position.copy(this.on('stick_r',.02)); S.quaternion.copy(this.view.cam.quaternion); S.scale.setScalar((.5+.7*k)*(1+.10*Math.sin(this.view.time*32))); for (const o of S.children) o.material.opacity=o.userData.a*k; } } if (m?.glows) G.trails[0].material.color.set(GOLD);
    this.oath(f,t,passed); this.thrust(f,at,t,dt,passed);
    TIDES.calls.forEach((_,i) => { const w=this.waves[i], k=i*4, way=f.move==='tides'&&k<f.waves.length?wave(f,k,t):-1; w.g.visible=way>=0; if (way<0) return; const [,x,z,a]=f.waves.slice(k,k+4), grown=ease((way-TIDES.from)/1.6), gone=clamp((TIDES.far-way)/2.5);
      w.g.position.set(x+Math.sin(a)*way,1.12,z+Math.cos(a)*way); w.g.rotation.set(0,a,TIDES.tilt[i]*Math.PI/180,'YXZ'); w.g.scale.set(.45+.55*grown,.6+.4*grown,.5+.5*grown); for (const l of w.layers) l.material.opacity=l.userData.a*gone;
      if (dt>0&&rnd(this.n+t)<dt*26) this.drip(w.g.position,this.q.set((rnd(this.n)-.5)*2,.6,(rnd(this.n+.4)-.5)*2),.04); });
    if (m?.two&&f.move==='tides') for (const c of TIDES.calls) if (passed(c)) this.spurt(this.on('wakizashi',BODY.short),5,f.face,1.6,3,.045);
    if (f.hot&&f.state!=='dead'&&f.state!=='ignite'&&(this.trickle+=dt)>.16) { this.trickle=0; if (this.giant.shown?.d>.8) this.drip(this.on('wakizashi',BODY.short*(.5+.5*rnd(this.n))),this.q.set(0,0,0),.032); }
    for (const o of this.drops) { o.t+=dt; const y=o.from.y+o.v.y*o.t-4.9*o.t*o.t, down=y<.03; o.m.visible=o.t<1.3; if (!o.m.visible) continue; if (down&&!o.lies) o.lies=o.t; if (!down) o.lies=0; const s=o.lies||o.t; o.m.position.set(o.from.x+o.v.x*s,Math.max(.03,y),o.from.z+o.v.z*s); const k=o.size*clamp((1.3-o.t)/.3); down?o.m.scale.set(k*1.8,k*.25,k*1.8):o.m.scale.set(k,k*1.5,k); }
    this.last=t; this.id=f.state+f.move; }
  // He stabs himself: blood out of the wound, and then a rope of it from the sword's point to his left hand, where it draws together to a blade.
  oath(f, t, passed) {
    const on=f.state==='ignite'; if (on&&passed(OATH.stab)) this.spurt(this.on('chest',.05),22,f.face+Math.PI,2.6,2.6,.06); if (on&&passed(OATH.out)) this.spurt(this.on('chest',.05),16,f.face,2.2,2.2,.06); if (on&&passed(OATH.burst)) { this.spurt(this.on('wakizashi',BODY.short*.6),10,f.face-1.2,2.4,4,.05); }
    if (on&&t>OATH.stab&&t<OATH.out&&rnd(this.n+t*7)<.35) this.drip(this.on('chest',-.02),this.q.set((rnd(this.n)-.5)*.6,.2,(rnd(this.n+.5)-.5)*.6),.045);
    const from=OATH.out+.08; if (!(this.rope.visible=on&&t>from&&t<OATH.hard)) return; const a=this.on('katana',BODY.stick*.96).clone(), b=this.on('stick_l',0).clone(), grow=ease((t-from)/.22), end=ease((t-OATH.hand-.25)/(OATH.hard-OATH.hand-.25)), sag=.55*(1-end)+.1, p=this.rope.geometry.attributes.position.array; let n=0, last=null; b.lerpVectors(a,b,grow); a.lerp(b,end);
    const way=b.clone().sub(a), side=way.clone().cross(this.q.set(0,1,0)).normalize(), up=side.clone().cross(way).normalize(); for (let i=0;i<=14;i++) { const u=i/14, c=a.clone().lerp(b,u); c.y-=sag*4*u*(1-u); c.addScaledVector(side,.07*Math.sin(u*9+t*11)*(1-end)); const r=(.030+.022*Math.sin(u*14-t*16)+.05*u*end)*(1-.3*end), row=Array.from({ length:6 },(_,j) => { const w=j/6*2*Math.PI; return c.clone().addScaledVector(side,Math.cos(w)*r).addScaledVector(up,Math.sin(w)*r); });
      if (last) for (let j=0;j<6;j++) { const k=(j+1)%6; for (const v of [last[j],last[k],row[k],last[j],row[k],row[j]]) { p[n++]=v.x; p[n++]=v.y; p[n++]=v.z; } } last=row; } this.rope.geometry.attributes.position.needsUpdate=true; }
  // The lance: it is there at once along its whole way, stays as long as it can hurt, and then falls to drops.
  thrust(f, at, t, dt, passed) {
    const on=f.state==='attack'&&f.move==='lance'; if (on&&t<LANCE.out&&t>LANCE.out-.42&&rnd(this.n+t*9)<dt*60) { const k=1-(LANCE.out-t)/.42; this.drip(this.on('wakizashi',BODY.short*k),this.q.set(0,.5,0),.05); }
    if (on&&t>=LANCE.out) { if (this.shot>5) { this.shot=0; this.spurt(this.on('wakizashi',BODY.short),8,f.face,.8,5,.05); const p=this.on('wakizashi',BODY.short*.8); this.lance.position.set(at.x+Math.sin(f.face)*.6,p.y,at.z+Math.cos(f.face)*.6); this.lance.position.copy(p); this.lance.rotation.y=f.face; } this.shot=t-LANCE.out; } else if (this.shot<9) this.shot+=dt; const s=this.shot, stays=LANCE.lasts+.03, over=stays+.14; this.lance.visible=s<over&&(on||s>0); if (!this.lance.visible) { if (!on) this.shot=9; return; }
    const long=LANCE.long*Math.min(1,.25+s/.05), thin=1-ease((s-stays)/.14), beat=1+.12*Math.sin(s*90); this.lance.scale.set(Math.max(.01,thin*beat),Math.max(.01,thin*beat),long); this.core.visible=this.skin.visible=true;
    if (s>stays&&!this.broke) { this.broke=true; for (let i=0;i<16;i++) { const d=(i+rnd(i))*LANCE.long/16; this.drip(this.p.set(this.lance.position.x+Math.sin(f.face)*d,this.lance.position.y,this.lance.position.z+Math.cos(f.face)*d),this.q.set((rnd(i+.2)-.5)*1.2,.4,(rnd(i+.6)-.5)*1.2),.055); } } if (s<=stays) this.broke=false; }
}
