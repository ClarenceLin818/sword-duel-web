// Draws the chests (chests.js): one model for each shape a look can have, the lid, the pulse, and the treasure that comes up out of it and goes to the player.
// It faces its front to z, in metres. The lid turns about its back edge.
import * as T from 'three';
import { BOX, lookOf } from '../rules/chests.js';
import { MODEL } from './item-view.js';
import { piece, round } from './shotgun-view.js';
const ease=x => { x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); };

// ---------- the shapes ----------
// Each builds one into root and gives back { wide: how wide it is as built, lid: what turns when it opens }. mat: the material of a colour. All of them pulse.
// box(to, w, h, d, x, y, z, colour): a box of that size with its middle there.
const SHAPE={
  // Boards with iron bands, and a lid like half of an eight-cornered barrel.
  barrel(root, mat, paint) {
    const box=(to, w, h, d, x, y, z, hex) => { const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(hex)); m.position.set(x,y,z); m.castShadow=m.receiveShadow=true; to.add(m); return m; };
    const W=1.25, D=.78, H=.52, { wood, back, iron, brass, dark, hole }=paint;
    box(root,W,.09,D,0,.045,0,back); for (const s of [-1,1]) { box(root,W,H,.09,0,H/2,s*(D/2-.045),s>0?wood:back); box(root,.09,H,D-.18,s*(W/2-.045),H/2,0,back); }
    for (const x of [-.44,.44]) box(root,.13,H+.02,D+.05,x,H/2,0,iron); box(root,W-.2,.02,D-.2,0,.40,0,dark); // iron bands, and the dark inside
    box(root,W+.04,.07,.05,0,H-.03,D/2+.01,iron); box(root,W+.04,.07,.05,0,H-.03,-D/2-.01,iron);
    const lid=new T.Group(); lid.position.set(0,H,-D/2); root.add(lid);
    const arch=(w, r, hex, x=0) => { const m=new T.Mesh(piece([-w/2,w/2].map(x => [0,1,2,3,4].map(i => [x,Math.sin(i*Math.PI/4)*r*.86,-Math.cos(i*Math.PI/4)*r]))),mat(hex)); m.position.set(x,0,D/2); m.castShadow=m.receiveShadow=true; lid.add(m); };
    arch(W,D/2,wood); for (const x of [-.44,.44]) arch(.13,D/2+.035,iron,x); box(lid,.24,.26,.09,0,-.02,D+.02,brass); box(lid,.07,.1,.03,0,-.03,D+.07,hole);
    return { wide:W, lid }; } };

// ---------- one chest ----------
export class ChestView {
  // land: where it stands. spot: its line in the map's CHESTS. road: the map's id.
  constructor(view, group, land, spot, road) {
    this.view=view; const L=this.look=lookOf(spot,road), root=this.root=new T.Group(), mats={}, { wide, lid }=SHAPE[L.shape](root,hex => mats[hex]??=view.toon({ color:hex }),L.paint); this.lid=lid;
    const gold=this.gold=new T.Mesh(piece([round(.18,-.55,8),round(.42,.55,8)]),new T.MeshBasicMaterial({ color:'#ffe08a', transparent:true, opacity:0, depthWrite:false, side:T.DoubleSide })); gold.position.set(0,1.0,0); root.add(gold);
    this.holder=new T.Group(); this.things={}; this.holder.visible=false; root.add(this.holder); this.clock=0;
    const [x,z]=land.at(...spot.at), [fx,fz]=land.at(...spot.face); root.scale.setScalar(spot.size[0]/wide*L.scale); this.mats=Object.values(mats); for (const m of this.mats) m.emissive?.set(L.glow.color); root.position.set(x,land.ground(x,z,spot.up||0),z); root.rotation.y=Math.atan2(fx-x,fz-z); group.add(root); }
  // t: seconds since it was opened, or -1. near: is it worth drawing. waits: what is in it is still there for this player. take: seconds since somebody picked it up, or -1. you: where they stand.
  // holds: what is in it for this player, which another game on the same map can change.
  frame(t, near, waits, take, you, dt, holds) {
    this.root.visible=near; if (!near) return; const { glow, opens }=this.look, M=MODEL[holds];
    if (!this.things[holds]) this.holder.add(this.things[holds]=M.make(this.view)); for (const k in this.things) this.things[k].visible=k===holds;
    for (const m of this.mats) m.emissiveIntensity=waits?glow.from+(glow.to-glow.from)*(.5+.5*Math.sin(this.clock*2*Math.PI/glow.every)):0;
    const o=t<0?0:ease(t/opens.takes), over=t<0?0:Math.sin(Math.min(1,Math.max(0,(t-.35)/.35))*Math.PI)*opens.over; this.lid.rotation.x=-(opens.far*o-over);
    // It comes up out of the chest and hovers there in a faint light until it is picked up. Then it goes to whoever did that.
    const up=t<0?0:ease((t-.12)/(BOX.shows-.12)), here=t>.12&&(waits||take>=0)&&take<BOX.gives; this.gold.material.opacity=Math.max(t<0||t>1.6?0:.3*ease((t-.1)/.3)*(1-ease((t-1.0)/.6)),here&&take<0?.11*up:0); this.gold.rotation.y=this.clock+=dt;
    const g=this.holder; g.visible=here; if (!here) return; const go=take<0?0:ease(take/BOX.gives), c=this.root.worldToLocal(new T.Vector3(you.x,you.y+1.1,you.z));
    g.position.set(c.x*go,.35+up*(.85+.04*Math.sin(this.clock*2.4))+(c.y-1.2)*go,c.z*go); g.rotation.set(M.tilt||0,this.clock*(M.turns||1.6),M.lies?-Math.PI/2+.35:0); g.scale.setScalar(1-.6*go); }
}
