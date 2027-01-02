// The Troll's spear while it is out of his hand: it flies with its point first, stays in the ground for a moment and then crumbles, or breaks on whoever it strikes.
// Only for show: where it is comes from the rules (TrollSim in troll.js).
import * as T from 'three';
import { SCALE, BODY } from './troll-moves.js';
import { HOW, pointAt } from '../../../engines/mob-abilities.js';
import { FLIGHT, flightOf, armed } from './troll.js';
const clamp=x => Math.max(0,Math.min(1,x)), DEEP=.22;
// The same for anybody who throws like him: his size, his measures, the flight and whether he holds a spear now.
export const spearsOf=({ SCALE, BODY, FLIGHT, flightOf=() => FLIGHT, armed }) => { const REACH=BODY.tip*SCALE; return class {
  static absolute=true;
  constructor(scene, view, giant) {
    this.giant=giant; this.view=view; this.spear=new T.Group(); for (const m of giant.bones.spear.children) this.spear.add(m.clone()); this.spear.visible=false; this.spear.matrixAutoUpdate=false; scene.add(this.spear);
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute([-.05,0,0,.05,0,0,0,-3.2,0,0,0,-.05,0,0,.05,0,-3.2,0],3)); this.streak=new T.Mesh(g,new T.MeshBasicMaterial({ color:'#fff1d6', transparent:true, opacity:.5, side:T.DoubleSide, depthWrite:false })); this.spear.add(this.streak);
    const cols=['#8B5E3A','#6A4328','#C9D4DC'].map(c => view.toon({ color:c })); this.chips=Array.from({ length:12 },(_,i) => { const m=new T.Mesh(new T.BoxGeometry(.035,.035,.14+.05*(i%4)),cols[i%3]); m.visible=false; scene.add(m); return { m, along:i/11, a:i*2.4, v:.6+(i*7%5)*.28, up:.6+(i*5%7)*.32, spin:5+i%6 }; }); this.to=new T.Vector3(); this.q=new T.Group().quaternion; this.up=new T.Vector3(0,1,0); }
  hide() { this.spear.visible=false; for (const c of this.chips) c.m.visible=false; }
  draw(f, at, t) {
    this.giant.bones.spear.visible=armed(f,t); if (f.spT<0) return this.hide();
    const now=f.spT+(f.spEnd<0?Math.max(0,t-f.t)*(f.state==='attack'):0), flown=f.spEnd>=0?f.spEnd:now, p=pointAt(f,flown,flightOf(f)), since=f.spEnd<0?-1:f.spT-f.spEnd, stuck=f.spHow===HOW.ground, k=stuck?DEEP:0, fall=p.fall;
    const dir=this.to.set(Math.sin(f.spA)*Math.cos(fall),-Math.sin(fall),Math.cos(f.spA)*Math.cos(fall)).normalize(), tip=new T.Vector3(p.x,p.y,p.z).addScaledVector(dir,k), breaks=stuck?FLIGHT.stays-.55:0, gone=since>=0?since-breaks:-1; this.spear.visible=gone<0;
    if (stuck&&since<.4) { const shake=Math.exp(-since/.09)*Math.sin(since*75)*.06; dir.x+=Math.cos(f.spA)*shake; dir.z-=Math.sin(f.spA)*shake; dir.y+=shake*.5; dir.normalize(); }
    if (this.spear.visible) { this.q.setFromUnitVectors(this.up,dir); this.spear.matrix.compose(tip.clone().addScaledVector(dir,-REACH),this.q,new T.Vector3(SCALE,SCALE,SCALE)); this.spear.matrixWorldNeedsUpdate=true; this.streak.visible=since<0; this.streak.material.opacity=(f.spBig?.8:.5)*clamp(now/.08); }
    // the pieces it breaks into: they fall where it was, and a parried spear is struck up and away
    for (const c of this.chips) { const u=gone; c.m.visible=u>=0&&u<.55; if (!c.m.visible) continue; const q=tip.clone().addScaledVector(dir,-c.along*REACH*1.35), out=c.v*(stuck?.5:1), lift=f.spHow===HOW.parried?2.2:stuck?.2:1; c.m.position.set(q.x+Math.sin(c.a)*out*u,Math.max(this.view.floor(q.x,q.z)+.03,q.y+c.up*lift*u-4.9*u*u),q.z+Math.cos(c.a)*out*u); c.m.rotation.set(c.spin*u,f.spA+c.a*u,c.spin*u*.7); c.m.scale.setScalar(1-clamp((u-.3)/.25)); } }
}; };
export const TrollSpears=spearsOf({ SCALE, BODY, FLIGHT, flightOf, armed });
