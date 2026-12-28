// What the Sumo stirs up besides his own body: dust under his feet when he stamps and runs, and round whoever he drops. It only reads the state.
import * as T from 'three';
import { SUMO_MOVES as M, DASHING } from './sumo-moves.js';
const BITS=44, STAMPS=[['victory',1.10],['tackle',.66]];
export class Stamps {
  constructor(scene, view, giant) { this.view=view; this.giant=giant; this.t=0; this.root=new T.Group(); scene.add(this.root); this.m=view.toon({ color:'#fff' }); const g=new T.OctahedronGeometry(1,0); this.bits=Array.from({ length:BITS },() => { const m=new T.Mesh(g,this.m); m.visible=false; m.userData={ t:9, life:1 }; this.root.add(m); return m; }); this.next=0; this.was=0; this.id=''; }
  puff(x, z, vx, vz, size=1) { const m=this.bits[this.next=(this.next+1)%BITS], r=(n => n-Math.floor(n))(Math.sin(this.next*127.1+this.t*31.7)*4375.5), a=r*6.283; m.userData={ t:0, life:.40+.35*r, x, z, vx:vx+Math.cos(a)*.7, vz:vz+Math.sin(a)*.7, up:.9+1.3*r, size:size*(.06+.07*((r*7)%1)) }; }
  // Dust all round a foot that comes down.
  ring(x, z, n, v, size) { for (let i=0;i<n;i++) { const a=i/n*2*Math.PI; this.puff(x+Math.cos(a)*.2,z+Math.sin(a)*.2,Math.cos(a)*v,Math.sin(a)*v,size); } }
  foot(at, f, side) { const b=this.giant.bones['foot_'+side].matrix.elements, s=Math.sin(f.face), c=Math.cos(f.face), x=b[12], z=b[14]; return [at.x+x*c+z*s,at.z-x*s+z*c]; }
  happened(e) { if (e.kind==='drop') this.fell=true; }
  tint() { const V=this.view; if (this.map!==V.map) { this.map=V.map; this.m.color.set(V.land?V.world.floor:Object.values(V.data.maps[V.map].materials)[0].hex).lerp(new T.Color('#fff'),.3); } }
  draw(f, at, t, dt) {
    const V=this.view; this.tint(); this.t+=dt; const g=this.giant, id=g.id, now=id==='victory'?this.id===id?this.was+dt:0:t;
    if (dt>0) {
      for (const [k,when] of STAMPS) if (id===k&&this.id===k&&this.was<when&&now>=when) { this.ring(...this.foot(at,f,k==='victory'?'r':'l'),9,1.6,1.2); V.bump?.(k==='victory'?.9:.35); }
      if (id==='tackle'&&t>M.tackle.run) { const beat=Math.floor((t-M.tackle.run)/DASHING.cycle*2); if (beat!==this.beat) { this.beat=beat; const [x,z]=this.foot(at,f,beat%2?'l':'r'); for (let i=0;i<3;i++) this.puff(x,z,-Math.sin(f.face)*1.6,-Math.cos(f.face)*1.6,1.25); g.onStep?.(1); } }
      if (id==='skid'&&f.gait>1) for (const s of ['r','l']) { const [x,z]=this.foot(at,f,s); this.puff(x,z,Math.sin(f.face)*1.8,Math.cos(f.face)*1.8,1.3); }
      if (this.fell) this.ring(at.x+Math.sin(f.face)*1.2,at.z+Math.cos(f.face)*1.2,8,1.3,1); } this.fell=false; this.id=id; this.was=now; this.fly(dt); }
  fly(dt) { const V=this.view;
    this.root.position.y=0; for (const m of this.bits) { const u=m.userData; if (u.t>u.life) { m.visible=false; continue; } u.t+=dt; const k=u.t/u.life; m.visible=k<1; m.position.set(u.x+u.vx*u.t,V.floor(u.x,u.z)+.04+Math.max(0,u.up*u.t-2.6*u.t*u.t),u.z+u.vz*u.t); m.scale.setScalar(Math.max(.001,u.size*(k<.2?.6+2*k:1.25*(1-k)))); m.rotation.set(u.t*5,u.x,u.t*3); } }
  hide() { for (const m of this.bits) { m.visible=false; m.userData.t=9; } }
}
Stamps.absolute=true;
