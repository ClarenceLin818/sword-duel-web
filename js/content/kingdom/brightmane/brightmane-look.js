// How Sir Brightmane looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see catalog.js.
import * as T from 'three';
import * as paladin from './brightmane-moves.js';
import * as PALADIN from './brightmane-model.js';
import { LIGHT, SPEARS, called } from './brightmane.js';
import { appears } from '../../../definitions/registry.js';

const ease=x => x<=0?0:x>=1?1:x*x*(3-2*x);
// A strip once round, from radius a at height y0 to radius b at height y1: a ring on the floor, a disc or an open tube.
const see=(color, opacity=1) => new T.MeshBasicMaterial({ color, transparent:true, opacity, side:T.DoubleSide, depthWrite:false });
const strip=(a, b, m, y0, y1=y0, N=48) => { const P=[], at=(i,r,y) => [Math.sin(i*2*Math.PI/N)*r,y,Math.cos(i*2*Math.PI/N)*r]; for (let i=0;i<N;i++) P.push(...at(i,a,y0),...at(i,b,y1),...at(i+1,b,y1),...at(i,a,y0),...at(i+1,b,y1),...at(i+1,a,y0)); const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); return new T.Mesh(g,m); };

// The spears he calls out of the sky. Each spot is marked by a dark-edged ring that closes in on its middle until the spear lands there.
class Spears {
  constructor(scene) { this.scene=scene; this.pool=[]; this.last=[]; this.t=0; this.fade=0; }
  one() {
    const r=SPEARS.reach, g=new T.Group(), add=(m,o=g) => { o.add(m); return m; }, o={ g };
    o.rim=add(strip(r-.05,r+.05,see('#2b2636'),.030)); o.edge=add(strip(r-.17,r-.05,see('#fff3b0'),.034)); o.fill=add(strip(0,r-.17,see('#ff9d1e'),.026)); o.close=add(strip(.86,1,see('#fff3b0'),.038));
    o.spear=add(new T.Group()); for (const [k,m] of [[1,see('#fffbe6')],[1.45,see('#ffd23c',.45)]]) { m.depthWrite=k===1; const w=.17*k; for (const [a,b,y0,y1] of [[.001,w,0,.9],[w,w*.42,.9,1.25],[w*.42,w*.30,1.25,4.2],[w*.30,.001,4.2,4.7]]) add(strip(a,b,m,y0,y1,6),o.spear); }
    o.shaft=[[.16,.75],[.42,.38],[.85,.18]].map(([w,a]) => { const m=add(strip(w*1.05,w,see('#ffe88a',a),0,24,20)); m.userData.a=a; return m; }); o.wave=add(strip(.80,1,see('#fff6c8'),.045)); g.visible=false; this.scene.add(g); return o; }
  hide() { for (const o of this.pool) o.g.visible=false; this.fade=0; this.last=[]; }
  draw(f, at, t, dt) {
    const on=f.state==='attack'&&f.move==='spears'; if (on) { this.t=t; this.last=f.marks; this.of=f; this.fade=1; } else this.fade=Math.max(0,this.fade-dt/.2); const L=this.fade>0?this.last:[], n=L.length/3;
    while (this.pool.length<n) this.pool.push(this.one());
    this.pool.forEach((o,i) => { const u=i<n?this.t-called(this.of,L[i*3]):-1, left=SPEARS.falls-u, k=this.fade; o.g.visible=u>=0&&left>-.6; if (!o.g.visible) return; o.g.position.set(L[i*3+1],0,L[i*3+2]);
      const seen=k*Math.min(1,u/.10), after=Math.max(0,-left), gone=Math.max(0,1-after/.35), before=left>0; o.rim.material.opacity=.85*seen*gone; o.edge.material.opacity=.95*seen*gone*(before&&left<.30?.6+.4*Math.sin(u*50):1); o.fill.material.opacity=seen*(before?.22+.30*u/SPEARS.falls:.75*gone);
      o.close.visible=before; { const w=SPEARS.reach*(.08+.92*left/SPEARS.falls); o.close.scale.set(Math.max(.01,w),1,Math.max(.01,w)); } o.close.material.opacity=.9*seen;
      const fall=.20; o.spear.visible=left<fall&&after<.30; o.spear.position.y=Math.max(0,left/fall)*20-.35*Math.min(1,after/.03); const thin=1-ease(Math.max(0,after-.12)/.18); o.spear.scale.set(Math.max(.01,thin),1,Math.max(.01,thin));
      const beam=before?.16*seen*ease(u/.5):Math.max(0,1-after/.45)*k; for (const m of o.shaft) { m.material.opacity=m.userData.a*beam; m.scale.set(before?.35:1,1,before?.35:1); }
      const w=after/.4; o.wave.visible=!before&&w<1; { const r=.4+2.0*ease(w); o.wave.scale.set(r,1,r); } o.wave.material.opacity=.8*(1-w)*k; }); }
}

// The light he calls down. While he holds the hammer up, a ring on the floor shows how far it will reach, and fills up until it comes.
class Light {
  constructor(scene) {
    this.root=new T.Group(); this.root.visible=false; scene.add(this.root); this.edge=strip(LIGHT.reach-.10,LIGHT.reach,see('#ffd23c',.9),.035); this.fill=strip(0,LIGHT.reach,see('#ffe88a',.25),.03); this.wave=strip(.86,1,see('#fff6c8',.8),.045);
    this.beam=new T.Group(); this.layers=[[1.2,.28],[2.4,.19],[LIGHT.reach,.11]].map(([r,a]) => { const m=strip(r*1.04,r,see('#ffe88a',a),0,26); m.userData.a=a; this.beam.add(m); return m; });
    this.root.add(this.edge,this.fill,this.wave,this.beam); this.shown=0; }
  hide() { this.root.visible=false; this.shown=0; }
  draw(f, at, t, dt) {
    const on=f.state==='attack'&&f.move==='light'; if (on) this.t=t; this.shown=on?Math.min(1,(t-LIGHT.raise)/.25):Math.max(0,this.shown-dt/.25); this.root.visible=this.shown>0; if (!this.root.visible) return;
    this.root.position.set(at.x,0,at.z); const since=this.t-LIGHT.at, k=this.shown, before=since<0, fade=Math.max(0,1-since/.9), full=Math.max(0,Math.min(1,(this.t-LIGHT.raise)/(LIGHT.at-LIGHT.raise)));
    this.edge.material.opacity=k*(before?.9:.9*fade); { const w=before?Math.max(.01,full):1; this.fill.scale.set(w,1,w); } this.fill.material.opacity=k*(before?.28:.5*fade);
    const b=before?Math.max(0,1+since/.12):fade; this.beam.visible=b>0; this.beam.scale.set(before?.3+.7*b:1,1,before?.3+.7*b:1); for (const m of this.layers) m.material.opacity=m.userData.a*b*k;
    const u=since/.45; this.wave.visible=u>0&&u<1; { const w=Math.max(.01,LIGHT.reach*Math.max(0,Math.min(1,u))); this.wave.scale.set(w,1,w); } this.wave.material.opacity=.8*(1-Math.min(1,u))*k; }
}

appears('hammer',{ moves:paladin, parts:PALADIN.PARTS, paint:PALADIN.PAINT, fury:PALADIN.FURY, trail:['#fff1d6','#ffe27a'], eyes:.250, pupils:.243, mouth:.066,
  hands:['r'], chest:2.2, brows:true, flows:true, glow:{ color:'#ffd21f', times:[.40,.80] }, blaze:{ color:'#fff3b0', move:'spears', from:.55, until:3.95, calls:called },
  extras:() => [Light,Spears] });
