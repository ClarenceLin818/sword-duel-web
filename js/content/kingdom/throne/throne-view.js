// Draws the end of Kingsbell Road: how the players look who take the throne, fight for it and sit on it, the King himself, and where the camera stands meanwhile. When and where is in throne.js. The view makes one of these for the level (play in kingdom-world.js) and asks it.
import { mix } from '../../../definitions/pose.js';
import { ARMS } from '../../../rules/sim.js';
import { THRONE, ROAR, REAP, DROPS, place, playerPose, playerFace, playerStands, kneelPose, roarPose, roarFace, roarAt, stepsDown, downPose, downAt, lootPose, haulPose, draggedPose, lootShot, haulShot, front, shotAt, finaleAt } from './throne.js';
import { King } from './king-view.js';

export class Court {
  constructor(view) { this.view=view; this.king=null; }
  // How fighter i stands, or nothing if it is a state that everybody knows. t: how long he has been in it. walk: his own way to walk, for a phase and whatever way: walkPose.
  pose(sim, i, t, extra, walk) {
    const s=sim.s, f=s.f[i], steps=u => walk(u,0,1.3,1), type=ARMS[f.w].type;
    switch (f.state) {
      case 'crown': return playerPose(s.crown+extra,type,steps,mix,sim.how); // takes the throne
      case 'reign': { const q=playerPose(THRONE.total,type,null,mix,0); return { ...q, p:[q.p[0],q.p[1]+.004*Math.sin(this.view.time*1.8),q.p[2]] }; } // and sits there
      case 'roar': return roarPose(t); // before the fight for it
      case 'descend': return downPose(t,type,steps,mix); // the first player comes to it
      case 'loot': return lootPose(t,steps,mix); // and after it
      case 'haul': return haulPose(t,steps,mix,sim.felled.length);
      case 'dragged': return draggedPose(f.t<0||f.t>=REAP.haul?-1:t,sim.upturned(i),sim.felled.indexOf(i),DROPS[sim.felled.length-1]?.[sim.felled.indexOf(i)]);
      case 'kneel': return kneelPose(t); } }
  face(sim, f) {
    switch (f.state) { case 'crown': return playerFace(sim.s.crown,sim.how); case 'reign': return 'smirk'; case 'descend': return f.t<1.3?'smirk':'focus'; case 'loot': return f.t<2.4?'focus':'smirk';
      case 'haul': return f.t<2?'grit':'smirk'; case 'dragged': return 'out'; case 'roar': return roarFace(f.t); case 'kneel': return 'strain'; } }
  // How much higher than the floor a player stands on the steps and the plate of the throne.
  up(sim, f) {
    if (f.state==='crown') return playerStands(sim.s.crown,[...front(f.hx,f.hz),f.hy],ARMS[f.w].type,sim.how).up; return f.state==='reign'?THRONE.plate:f.state==='descend'?stepsDown(f.t).up:0; }
  // The king on his throne, and the crown.
  frame(sim, a, late) {
    const s=sim.s, F=this.view.F; if (!(s.crown>=-1)) return this.king?.hide();
    const t=s.crown<0?-1:Math.min(THRONE.total,s.crown+(s.act===0||s.act===3?late:0)), near=Math.hypot(a.x-place(0)[0],a.z-place(0)[1])<60,
      who=x => { const i=sim.crew.find(i => s.f[i].state===x); return i===undefined?null:F[i]; }, king=this.king??=new King(this.view);
    king.frame(s.act?THRONE.total:t,sim.dais,near,this.view.time); const [what,u]=sim.reaping, has=i => i<0||s.f[i].gone?'seat':F[i]; // who has the crown now
    if (what==='loot') king.crowned(u+late,near,2,has(s.reign),sim.dais,F[s.heir]); else if (what==='sits'&&s.prize===1) king.crowned(t,near,1,'seat',sim.dais,F[s.heir]); else if (s.act) king.crowned(-1,near,0,has(what&&s.prize>1?s.heir:s.reign),sim.dais); else king.crowned(t,near,0,null,sim.dais,who('crown')); }
  // In a Run whoever wears the crown takes it along through the portal. who: the players who are being taken there.
  leaves(sim, who) { if (this.king&&who.some(i => i===sim.s.reign&&!this.view.F[i].root.visible)) this.king.crown.visible=false; }
  // The camera while somebody takes his throne, for everyone: what films in view.js wants, and over which height.
  shot(sim) {
    const s=sim.s, across=([f,z,up]) => [...place(f,z),up], film=(S, y) => [{ at:across(S.at), look:across(S.look), knees:S.knees, high:S.high },y], [what,u]=sim.reaping, [i,t,n]=s.act===5?sim.roaring:[-1,0,0], F=this.view.F;
    if (i>=0&&i===s.reign) return film(downAt(t+ROAR.down),sim.dais); if (i>=0) { const f=s.f[i]; return [roarAt(t,f.x,f.z,f.face,n),F[i].stand]; }
    if (what==='loot') { const q=s.f[s.reign], [f,z]=front(q.x,q.z); return film(lootShot(u,f,z,z>0?-1:1,sim.upturned(s.reign)),F[s.reign].stand); }
    if (what==='haul') return film(haulShot(u),F[sim.felled[0]].stand);
    return film(sim.closing>=0?finaleAt(sim.closing):shotAt(Math.min(THRONE.total,s.crown),sim.how),sim.dais); }
  // What of all this the camera stays out of.
  bodies() { if (!this.king?.root.visible) return []; const p=this.king.root.position; return [{ x:p.x, y:p.y, z:p.z, r:.45, tall:1.6, big:false }]; }
  free() { this.king?.free(); this.king=null; }
}
