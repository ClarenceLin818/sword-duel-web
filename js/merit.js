// The Merit a player dropped where they fell on Scout Island: three badges on the ground, one turning over them, and a pale light to find them by. Our own design. The rules are in levels.js.
import * as T from 'three';
import { ground } from './island-map.js';
import { piece, round } from './shotgun.js';
const GOLD='#FFC93C', EDGE='#B9761B', RED='#D8483A';
export class Pile {
  constructor(view) {
    const root=this.root=new T.Group(), M={}, mat=hex => M[hex]??=view.toon({ color:hex }), disc=(to, r, h, hex, y=0) => { const m=new T.Mesh(piece([round(r,-h/2,8),round(r,h/2,8)]),mat(hex)); m.position.y=y; m.castShadow=true; to.add(m); };
    const badge=(size, x, y, z, tip, turn) => { const g=new T.Group(); disc(g,.2,.05,EDGE); disc(g,.165,.07,GOLD); disc(g,.075,.09,RED); g.scale.setScalar(size); g.position.set(x,y,z); g.rotation.set(tip,turn,0); root.add(g); return g; };
    badge(1.1,-.2,.05,.08,.12,0); badge(1.05,.2,.05,.1,-.1,1); badge(1.1,0,.13,-.08,.25,2); this.top=badge(1.5,0,.8,0,Math.PI/2,0);
    this.beam=new T.Mesh(piece([round(.42,-1.6,8),round(.22,1.6,8)]),new T.MeshBasicMaterial({ color:'#ffe08a', transparent:true, opacity:.28, depthWrite:false, side:T.DoubleSide })); this.beam.position.y=1.6; root.add(this.beam); root.visible=false; view.S.add(root); this.t=0; }
  // p: the player whose pile it is. Nobody else sees it.
  frame(p, dt) {
    const on=p.pile>0; this.root.visible=on; if (!on) return; this.t+=dt; this.root.position.set(p.pileX,ground(p.pileX,p.pileZ),p.pileZ);
    this.top.rotation.z=this.t*2.2; this.top.position.y=.8+.07*Math.sin(this.t*2.6); this.beam.material.opacity=.24+.07*Math.sin(this.t*3.1); this.beam.rotation.y=this.t*.4; }
}
