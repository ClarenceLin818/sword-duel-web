// What a rider needs besides his poses: the horse's legs, how he stands at ease and on his guard, and the dust under the hooves. It only reads the state.
import * as T from 'three';
import { G, EASE, SNIFF, HOOVES, MOUNTED_MOVES, MOUNTED_CLIPS, bossPose, mixPose, tread, paceOf } from './mounted-moves.js';
const ease=x => x<=0?0:x>=1?1:x*x*(3-2*x), clamp=(x,a,b) => Math.min(b,Math.max(a,x)), wrap=a => Math.atan2(Math.sin(a),Math.cos(a)), PAIR=[3,2,1,0]; // PAIR: the hoof across from each

// The horse's legs. Riding, they go by its gait; standing, turning and in a blow each hoof stays where it trod, and takes a step once it is too far from where it belongs. So none of them ever slides.
export class Gait {
  constructor(view, giant) { this.view=view; this.giant=giant; this.phase=0; this.ease=0; this.sniff=0; this.w=0; this.v=0; this.face=null; this.hoof=null; this.felt=[0,0]; }
  // How fast it goes forwards and turns, measured from what is drawn. dt is 0 while a blow holds the fight.
  start(f, at, dt) {
    this.ground=(x,z) => this.view.floor(x,z)-this.view.floor(at.x,at.z); this.at=at; this.f=f; if (dt<=0) return;
    if (this.face===null||Math.hypot(at.x-this.x,at.z-this.z)>2) { this.face=f.face; this.hoof=null; } else { const w=wrap(f.face-this.face)/dt, v=((at.x-this.x)*Math.sin(f.face)+(at.z-this.z)*Math.cos(f.face))/dt, k=1-Math.exp(-dt/.05); this.w+=(clamp(w,-5,5)-this.w)*k; this.v+=(clamp(v,-14,14)-this.v)*k; this.face=f.face; }
    this.x=at.x; this.z=at.z; this.phase=(this.phase+dt*paceOf(this.v,this.w))%1; }
  // How he rides and stands while he does nothing else. ready: on his guard, because he has seen an enemy or a dead ally. bends: he is looking at one.
  rides(f, dt) {
    const ready=f.mood===undefined||f.mood==='after'||f.mood==='alert', bends=f.mood==='alert'&&f.task===3; // mood: only in a level (island.js)
    this.ease+=((ready?0:1)-this.ease)*(1-Math.exp(-dt/.16)); this.sniff+=((bends?1:0)-this.sniff)*(1-Math.exp(-dt/.28)); let q=mixPose(G,EASE,ease(this.ease)); if (this.sniff>.002) q=mixPose(q,SNIFF,ease(this.sniff));
    const v=Math.abs(this.v), fast=ease((v-3.6)/2.4), t=this.view.time, still=1-clamp(v/1.2,0,1), calm=still*(1-this.sniff); q.c[0]+=16*fast; q.n[0]-=16*fast; q.n[1]-=8*fast; q.tl[0]+=34*fast+8*clamp(v/3,0,1); q.look-=5*fast;
    q.n[0]+=calm*(2*Math.sin(t*1.1)+(1+2*this.ease)*Math.sin(t*.43)); q.n[2]+=calm*5*Math.sin(t*.37); q.tl[1]+=still*(9*Math.sin(t*1.7)+7*Math.sin(t*.9)); q.r[1]+=.006*Math.sin(t*2.2); q.l[1]+=.006*Math.sin(t*2.2+.4); q.c[0]+=.8*Math.sin(t*2.2);
    q.n[2]-=clamp(this.w,-2.5,2.5)*9; q.lean-=clamp(this.w*this.v,-14,14)*.75; q.side-=clamp(this.w,-2.5,2.5)*8; return q; } // it looks into a turn, and leans into a fast one
  // The charge: how long it lasts depends on where everybody is.
  attack(f, t) { if (f.move!=='ridedown') return null; const M=MOUNTED_MOVES.ridedown, q=bossPose(M,Math.min(t,1.1)); if (f.stopAt<0) return q; const u=t-f.stopAt, H=MOUNTED_CLIPS.halt; return mixPose(q,bossPose(H,Math.min(H.total,u)),ease(u/.16)); }
  // Puts the hooves on the floor, and lets the body go up and down with them. q is his pose without them.
  treads(q, dt) {
    const f=this.f, at=this.at, s=Math.sin(f.face), c=Math.cos(f.face), place=(x,z) => [at.x+s*z-c*x,at.z+c*z+s*x], local=(X,Z) => { const x=X-at.x, z=Z-at.z; return [z*s-x*c,x*s+z*c]; }, v=Math.abs(this.v), down=f.state==='dead', slides=f.stopAt>=0;
    const go=down||slides?0:ease((v-.35)/.7), T=tread(this.phase,this.v,this.w), H=this.hoof??=HOOVES.map(n => { const [X,Z]=place(G[n][0],G[n][2]); return { x:X, z:Z, t:-1, fx:X, fz:Z, on:true }; }), feet=[];
    HOOVES.forEach((n,k) => { const h=H[k], home=G[n], [hx,hz]=place(home[0]+clamp(this.w*home[2]*.10,-.14,.14),home[2]+clamp(this.v*.10,-.2,.2));
      if (go>.98||slides) { const p=slides?[q[n][0],0,q[n][2]]:T.feet[k]; [h.x,h.z]=place(p[0],p[2]); h.t=-1; } // in step with the gait, so that it can take over again anywhere
      else if (h.t<0&&Math.hypot(hx-h.x,hz-h.z)>(H[PAIR[k]].t>=0||H.every(o => o.t<0)?.12:.24)&&H.filter(o => o.t>=0).length<2) { h.t=0; h.fx=h.x; h.fz=h.z; }
      let y=0; if (h.t>=0) { h.t+=dt/.22; const e=ease(h.t); h.x=h.fx+(hx-h.fx)*e; h.z=h.fz+(hz-h.fz)*e; y=.11*Math.sin(Math.PI*Math.min(1,h.t)); if (h.t>=1) { h.t=-1; this.falls(k,.5); } }
      const [a,b]=local(h.x,h.z), p=[a+(T.feet[k][0]-a)*go,y+(T.feet[k][1]-y)*go,b+(T.feet[k][2]-b)*go], w=q.hold[k>1?1:0], g=down?0:this.ground(...place(p[0],p[2]))*(1-w); p[1]+=g;
      const o=q[n].map((x,j) => p[j]+(x-p[j])*w), on=w>.5?q[n][1]<.03:go>.5?T.feet[k][3]:h.t<0; if (on&&!h.on&&(go>.5||w>.5)) this.falls(k,go>.5?clamp(v/6,.5,1.4)*[.8,1,.75,.65][k]:1.3); h.on=on; feet.push(o); });
    const o={ ...q, p:[...q.p], n:[...q.n], c:[...q.c] }; HOOVES.forEach((n,k) => { o[n]=feet[k]; });
    o.p[1]+=T.up*go; o.rear+=T.rear*go; o.n[0]+=T.nod*go; o.lean+=T.sway*go; o.c[0]-=T.rear*go*.4; o.r[1]-=T.up*go*.5; o.l[1]-=T.up*go*.4;
    if (!down) { const [fx,fz]=place(0,.46), [bx,bz]=place(0,-.56), a=clamp(this.ground(fx,fz),-.5,.5), b=clamp(this.ground(bx,bz),-.5,.5); this.felt[0]+=((a+b)/2-this.felt[0])*(1-Math.exp(-dt/.06)); this.felt[1]+=(Math.atan2(a-b,1.02)*180/Math.PI-this.felt[1])*(1-Math.exp(-dt/.06)); } // up and down hills the body lies along the slope
    o.p[1]+=this.felt[0]; o.rear+=this.felt[1]; return o; }
  falls(k, loud) { this.giant.onStep?.(loud); this.giant.dust?.kick(k,this.v,this.f,this.at); }
}

// Lumps of earth under the hooves: a few at a canter, many in a charge and where it ends.
export class Dust {
  constructor(scene, view, giant) { giant.dust=this; this.view=view; this.giant=giant; this.t=0; this.root=new T.Group(); scene.add(this.root); this.m=view.toon({ color:'#fff' }); const g=new T.OctahedronGeometry(1,0); this.bits=Array.from({ length:36 },() => { const m=new T.Mesh(g,this.m); m.visible=false; m.userData={ t:9, life:1 }; this.root.add(m); return m; }); this.next=0; }
  kick(k, v, f, at, n=Math.abs(v)>9?3:Math.abs(v)>4.6?1:0) { const s=Math.sin(f.face), c=Math.cos(f.face), z=k>1?-.6:.4, x=k%2?-.19:.19; for (let i=0;i<n;i++) this.puff(at.x+s*z-c*x,at.z+c*z+s*x,-s*Math.sign(v||1)*1.4,-c*Math.sign(v||1)*1.4); }
  puff(x, z, vx, vz) { const m=this.bits[this.next=(this.next+1)%this.bits.length], r=(n => n-Math.floor(n))(Math.sin(this.next*127.1+this.t*31.7)*4375.5), a=r*6.283; m.userData={ t:0, life:.42+.3*r, x, z, vx:vx+Math.cos(a)*.8, vz:vz+Math.sin(a)*.8, up:1.0+1.3*r, size:.05+.075*((r*7)%1) }; }
  draw(f, at, t, dt) {
    if (this.map!==this.view.map) { this.map=this.view.map; const V=this.view; this.m.color.set(V.land?V.world.floor:Object.values(V.data.maps[V.map].materials)[0].hex).lerp(new T.Color('#fff'),.3); } this.t+=dt; this.root.position.y=0;
    if (dt>0&&f.move==='ridedown'&&f.stopAt>=0&&f.gait>1.5) this.kick(Math.floor(this.t*60)%4,-f.gait,f,at,1); // it slides to a stop
    for (const m of this.bits) { const u=m.userData; if (u.t>u.life) { m.visible=false; continue; } u.t+=dt; const k=u.t/u.life; m.visible=k<1; m.position.set(u.x+u.vx*u.t,this.view.floor(u.x,u.z)+.04+Math.max(0,u.up*u.t-2.6*u.t*u.t),u.z+u.vz*u.t); m.scale.setScalar(Math.max(.001,u.size*(k<.2?.6+2*k:1.25*(1-k)))); m.rotation.set(u.t*5,u.x,u.t*3); }
    // the horse shuts its eyes when the two are down, and when it is struck
    const shut=f.state==='dead'?.12:f.flash<.18||f.state==='hit'?.35:(this.view.time%4.3)<.12?.1:1; for (const m of this.giant.groups.heyes||[]) { m.scale.y=shut; m.position.y=.012*(1-shut); } }
  hide() { for (const m of this.bits) { m.visible=false; m.userData.t=9; } }
}
Dust.absolute=true;
