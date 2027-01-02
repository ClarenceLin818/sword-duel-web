// Draws the king on his throne on Kingsbell Road and what becomes of him, and the crown, on whoever's head or in whoever's hand it is. When and where is in throne.js.
import * as T from 'three';
import { solve, FINGER } from '../../../definitions/pose.js';
import { PARTS, PAINT, CROWN, SCEPTRE, MOODS } from './king-model.js';
import { THRONE, LIES, place, kingStands, kingPose, kingFace, crownGoes } from './throne.js';

const MID=new T.Vector3(0,-2,172), one=() => ({ at:new T.Vector3(), axes:[0,1,2].map(() => new T.Vector3()) }), A=one(), B_=one(), M=new T.Matrix4(), BACK=new T.Matrix4().makeTranslation(-MID.x,-MID.y,-MID.z), V=new T.Vector3();
export class King {
  constructor(view) {
    this.view=view; const v=this.v=view.stranger('King',{ parts:PARTS, paint:PAINT, held:{ sceptre:SCEPTRE }, wood:PAINT, moods:MOODS }); v.nod=2; this.root=v.root; const paint=view.toon({ vertexColors:true },v.hit), pal={};
    this.crown=view.mesh(CROWN.v,CROWN.c.map(c => pal[c]??=new T.Color(PAINT[c])),null,paint,1); this.crown.matrixAutoUpdate=false; this.crown.frustumCulled=false; view.S.add(this.crown); }
  hide() { this.root.visible=this.crown.visible=false; }
  free() { this.view.scrap(this.v.root,this.v.loose,this.crown); }
  // t: seconds since the player began, -1 before that, or -2 once he is no longer there. y: how high the dais is. near: is the player near enough to see him?
  frame(t, y, near, time) {
    const v=this.v; this.root.visible=near&&t>-2; if (!this.root.visible) return; const k=kingStands(t), [x,z]=place(k.f,k.z), q=kingPose(t); if (t<0) q.p=[q.p[0],q.p[1]+.006*Math.sin(time*1.7),q.p[2]]; // he breathes
    const B=solve(q,{}); for (const b in v.bones) v.bones[b].matrix.copy(B[b]); v.hand.matrix.copy(B.w); v.root.position.set(x,y+k.up,z); v.root.rotation.y=k.yaw; v.root.updateMatrixWorld(true); v.face=kingFace(t); this.view.express(v);
    v.hit.value=t>=THRONE.stab&&t<THRONE.stab+.3?this.view.flashSize*(1-(t-THRONE.stab)/.3):0; }
  // Where the crown is on somebody's head, or in the left hand: its middle and its three axes, as long as it is large.
  worn(v, o) { o.axes.forEach((x,n) => x.setFromMatrixColumn(v.bones.head.matrixWorld,n)); o.at.copy(MID).applyMatrix4(v.bones.head.matrixWorld); return o; }
  held(v, o) { this.worn(v,o); const yaw=v.root.rotation.y; V.setFromMatrixPosition(FINGER.m).applyMatrix4(v.bones.hand_l.matrixWorld); o.at.set(V.x+Math.sin(yaw)*.13-Math.cos(yaw)*.13,V.y+.05,V.z+Math.cos(yaw)*.13+Math.sin(yaw)*.13); return o; }
  // On the seat of the empty throne, upright.
  lying(y, o) { this.worn(this.v,o); const [x,z]=place(LIES[0],LIES[1]), long=o.axes.map(a => a.length()); o.axes[0].set(0,0,long[0]); o.axes[1].set(long[1],0,0); o.axes[2].set(0,long[2],0); o.at.set(x,y+LIES[2],z); return o; }
  // loot: which way it is taken, see crownGoes, and t: seconds since then, or -1 if it stays where it is. old: who wears it before, a player or, without one, the king, or 'seat': it lies on the empty throne. y: how high the dais is. v: the player who takes it.
  crowned(t, near, loot, old, y, v) {
    this.crown.visible=near; if (!near) return; let [from,to,k,high]=t<0||!v?['old','old',0,0]:crownGoes(t,loot);
    const at=(w, o) => w==='hand'?this.held(v,o):w==='old'&&old==='seat'?this.lying(y,o):this.worn(w==='head'?v:old||this.v,o); at(from,A); if (to!==from) { at(to,B_); const e=high>.2?k:k*k*(3-2*k); A.at.lerp(B_.at,e); A.at.y+=high*4*k*(1-k); A.axes.forEach((x,n) => { const long=x.length(); x.lerp(B_.axes[n],e).setLength(long); }); }
    M.makeBasis(...A.axes).setPosition(A.at); this.crown.matrix.copy(M).multiply(BACK); this.crown.matrixWorldNeedsUpdate=true; }
}
