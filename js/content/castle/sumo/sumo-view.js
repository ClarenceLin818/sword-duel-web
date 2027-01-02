// What the Sumo stirs up besides his own body: dust under his feet when he stamps and runs, and round whoever he drops. It only reads the state.
import { FootDust } from '../../../drawing/foot-dust.js';
import { SUMO_MOVES as M, DASHING } from './sumo-moves.js';
const STAMPS=[['victory',1.10],['tackle',.66]];
export class Stamps extends FootDust {
  was=0; id='';
  happened(e) { if (e.kind==='drop') this.fell=true; }
  draw(f, at, t, dt) {
    const V=this.view; this.tint(); this.time+=dt; const g=this.giant, id=g.id, now=id==='victory'?this.id===id?this.was+dt:0:t;
    if (dt>0) {
      for (const [k,when] of STAMPS) if (id===k&&this.id===k&&this.was<when&&now>=when) { this.ring(...this.foot(at,f,k==='victory'?'r':'l'),9,1.6,1.2); V.bump?.(k==='victory'?.9:.35); }
      if (id==='tackle'&&t>M.tackle.run) { const beat=Math.floor((t-M.tackle.run)/DASHING.cycle*2); if (beat!==this.beat) { this.beat=beat; const [x,z]=this.foot(at,f,beat%2?'l':'r'); for (let i=0;i<3;i++) this.puff(x,z,-Math.sin(f.face)*1.6,-Math.cos(f.face)*1.6,1.25); g.onStep?.(1); } }
      if (id==='skid'&&f.gait>1) for (const s of ['r','l']) { const [x,z]=this.foot(at,f,s); this.puff(x,z,Math.sin(f.face)*1.8,Math.cos(f.face)*1.8,1.3); }
      if (this.fell) this.ring(at.x+Math.sin(f.face)*1.2,at.z+Math.cos(f.face)*1.2,8,1.3,1); } this.fell=false; this.id=id; this.was=now; this.fly(dt); }
}
