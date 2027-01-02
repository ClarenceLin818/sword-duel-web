// What flashes about the Grand Wizard: the crystal of his staff, his bolt, the lightning out of the sky, and how he disappears and comes back.
// Only for show: where everything is comes from the rules (grand-wizard.js). Lightning is a chain of thin blocks along a crooked line, bright inside with a blue coat, that jumps to another shape about twenty times a second.
import * as T from 'three';
import { BODY, CAST, STORM, STREAM, BLINK } from './grand-wizard-moves.js';
import { LIGHTNING, vanished, flows, streamAt } from './grand-wizard.js';
import { HOW, pointAt } from '../../../engines/mob-abilities.js';
const clamp=x => Math.max(0,Math.min(1,x)), ease=x => { x=clamp(x); return x*x*(3-2*x); }, ADD=2; // three's AdditiveBlending
const paint=(color, opacity=1, more={}) => new T.MeshBasicMaterial({ color, transparent:opacity<1, opacity, depthWrite:opacity===1, side:T.DoubleSide, ...more });
const noise=n => { const x=Math.sin(n*127.1+311.7)*43758.5453; return (x-Math.floor(x))*2-1; };
const UP=new T.Vector3(0,1,0), CORE='#F3FBFF', COAT='#4F8DFF';
const strip=(a, b, m, y0, y1=y0, N=40) => { const P=[], at=(i,r,y) => [Math.sin(i*2*Math.PI/N)*r,y,Math.cos(i*2*Math.PI/N)*r]; for (let i=0;i<N;i++) P.push(...at(i,a,y0),...at(i,b,y1),...at(i+1,b,y1),...at(i,a,y0),...at(i+1,b,y1),...at(i+1,a,y0)); const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); return new T.Mesh(g,m); };

const rod=strip(1,1,null,-.5,.5,5).geometry; // a round piece of the line, one long and one thick
// One crooked line of n pieces.
class Arc {
  constructor(scene, n, order=3) { this.core=paint(CORE); this.coat=paint(COAT,.75,{ side:0 }); // 0: the inside of the tube, seen only round the core, like an outline
    this.n=n; this.g=new T.Group(); this.g.visible=false; scene.add(this.g); this.rods=[this.core,this.coat].map(m => Array.from({ length:n },() => { const r=new T.Mesh(rod,m); r.frustumCulled=false; r.renderOrder=m===this.coat?order:0; this.g.add(r); return r; })); this.a=new T.Vector3(); this.b=new T.Vector3(); this.d=new T.Vector3(); this.w=new T.Vector3(); }
  // from, to: its ends. wild: how far it strays. thick: at its beginning, and thin: at its end. seed: another number is another shape.
  set(from, to, { wild=.2, thick=.03, thin=thick, seed=0, fade=1 }={}) {
    this.g.visible=fade>.02&&from.distanceToSquared(to)>1e-6; if (!this.g.visible) return; const far=from.distanceTo(to), dir=this.d.subVectors(to,from).normalize(), x=new T.Vector3().crossVectors(dir,Math.abs(dir.y)<.9?UP:new T.Vector3(1,0,0)).normalize(), z=new T.Vector3().crossVectors(dir,x);
    const at=(i,v) => { const u=i/this.n, w=i&&i<this.n?wild:0; return v.copy(from).addScaledVector(dir,far*u).addScaledVector(x,w*noise(seed*17+i*3)).addScaledVector(z,w*noise(seed*31+i*7+5)); };
    this.coat.opacity=.75*fade; for (let i=0;i<this.n;i++) { at(i,this.a); at(i+1,this.b); const l=this.a.distanceTo(this.b), w=(thick+(thin-thick)*i/this.n)*(.35+.65*fade), way=this.w.subVectors(this.b,this.a).normalize();
      this.rods.forEach((R,k) => { const r=R[i], f=w*(k?2.2:1); r.position.lerpVectors(this.a,this.b,.5); r.quaternion.setFromUnitVectors(UP,way); r.scale.set(f,l+f*.6,f); }); } }
  hide() { this.g.visible=false; } }

export class GrandStorm {
  static absolute=true;
  constructor(scene, view, giant) {
    this.giant=giant; this.view=view; const add=m => { m.visible=false; scene.add(m); return m; }, arcs=(n,k) => Array.from({ length:n },() => new Arc(scene,k));
    this.shell=new T.Mesh(new T.OctahedronGeometry(.075,0),paint('#D5EEFF')); this.shell.scale.y=1.4; this.halo=new T.Mesh(new T.SphereGeometry(.19,14,10),paint(COAT,.09,{ blending:ADD })); this.shell.position.y=this.halo.position.y=BODY.mallow; giant.bones.staff.add(this.shell,this.halo);
    this.shards=Array.from({ length:4 },(_,i) => ({ m:add(new T.Mesh(new T.OctahedronGeometry(.030,0),paint(i%2?'#8FD0FF':'#D5EEFF'))), a:i*Math.PI/2 })); // slivers of the same crystal that go round his staff
    this.wild=arcs(4,4); this.bolt=arcs(2,9); this.pour=arcs(4,18); this.splash=arcs(7,3); this.ball=add(new T.Mesh(new T.OctahedronGeometry(.13,0),paint(CORE))); this.glow=add(new T.Mesh(new T.SphereGeometry(.30,14,10),paint(COAT,.16,{ blending:ADD })));
    this.flash=add(new T.Mesh(new T.OctahedronGeometry(1,1),paint(CORE))); this.wave=add(new T.Mesh(new T.OctahedronGeometry(1,1),paint(COAT,.5))); this.burst=arcs(6,4);
    this.spots=STORM.calls.map(() => { const r=STORM.ring, g=add(new T.Group()), o={ g }, ring=(m) => { g.add(m); return m; }; o.rim=ring(strip(r-.04,r+.05,paint('#1B1E3A',.9),.030)); o.edge=ring(strip(r-.16,r-.04,paint('#CFEBFF',.9),.034)); o.fill=ring(strip(0,r-.16,paint('#3E6BFF',.4),.026)); o.close=ring(strip(.86,1,paint('#F3FBFF',.9),.038)); o.wave=ring(strip(.80,1,paint('#CFEBFF',.8),.045)); o.arcs=[new Arc(scene,14),new Arc(scene,8),new Arc(scene,8)]; o.feet=arcs(4,3); return o; });
    this.doors=[0,1].map(() => { const g=add(new T.Group()), o={ g }; o.tube=[[.30,.70],[.55,.28]].map(([w,a]) => { const m=strip(w,w*.9,paint(a>.5?CORE:COAT,a),0,3.4,14); m.userData.a=a; g.add(m); return m; }); o.ring=strip(.84,1,paint('#CFEBFF',.9),.04); g.add(o.ring); o.arcs=arcs(3,6); return o; });
    this.all=[...this.shards.map(o => o.m),this.ball,this.glow,this.flash,this.wave,...this.spots.map(o => o.g),...this.doors.map(o => o.g)]; this.lines=[...this.wild,...this.bolt,...this.pour,...this.splash,...this.burst,...this.spots.flatMap(o => [...o.arcs,...o.feet]),...this.doors.flatMap(o => o.arcs)]; this.from=[0,0]; this.v=[new T.Vector3(),new T.Vector3(),new T.Vector3()]; }
  hide() { for (const m of this.all) m.visible=false; for (const a of this.lines) a.hide(); this.shell.visible=this.halo.visible=false; }
  draw(f, at, t) {
    this.hide(); const now=this.view.time, beat=Math.floor(now*20), [p,q,w]=this.v, on=k => f.state==='attack'&&f.move===k, gone=vanished(f,t), floor=(x,z) => this.view.floor(x,z);
    if (gone) this.giant.root.visible=false;
    const casts=on('zap'), storms=on('storm'), pours=on('stream'), rise=casts&&t<CAST.out?ease((t-CAST.gather)/(CAST.out-.12-CAST.gather)):storms?ease((t-.3)/.4)*(1-ease((t-2.75)/.3)):pours?ease((t-.3)/.5)*(1-ease((t-STREAM.to)/.3)):0, spent=casts&&t>=CAST.out?1-ease((t-CAST.out-.1)/.5):0, live=f.state==='dead'?1-ease((t-.35)/.7):1, SIZE=this.giant.is.moves.SCALE;
    this.shell.visible=!gone&&live>.02; this.shell.scale.set(1,1.4,1).multiplyScalar(Math.max(.01,live*(1+.10*Math.sin(now*7)+.55*rise-.4*spent))); this.shell.rotation.y=now*1.6; this.halo.visible=!gone&&live>.02; this.halo.scale.setScalar(Math.max(.01,live*(.8+.7*rise+.08*Math.sin(now*17))));
    const Q=this.giant.bones.staff.matrixWorld, head=w.set(0,BODY.mallow,0).applyMatrix4(Q).clone();
    if (!gone&&live>.05) {
      for (const { m, a } of this.shards) { const b=a+now*(1.7+3*rise), r=(.20+.03*Math.sin(now*2+a))*(1-.35*rise)*SIZE; m.visible=true; m.position.set(head.x+Math.sin(b)*r,head.y+.05*Math.sin(now*2.3+a*2),head.z+Math.cos(b)*r); m.scale.set(.8,1.5,.8).multiplyScalar(live); m.rotation.y=b; }
      const busy=rise>.05?1:f.state!=='dead'&&noise(Math.floor(now*6))>.45?.35:0; // now and then a little spark, all the time while he is casting
      if (busy) this.wild.forEach((A,i) => { if (busy<1&&i) return; const a=noise(beat*3+i)*Math.PI, r=(.22+.40*rise)*(.7+.3*noise(beat+i*5)); A.set(head,p.set(head.x+Math.sin(a)*r,head.y+noise(beat*5+i)*r,head.z+Math.cos(a)*r),{ wild:.06+.05*rise, thick:.010+.010*rise, thin:.004, seed:beat+i*9 }); }); }
    if (storms) this.storm(f,t,head,beat);
    if (pours) this.stream(f,at,t,head,beat);
    if (on('blink')) this.door(f,at,t,beat);
    if (f.spT<0) return; const fly=f.spT+(f.spEnd<0?Math.max(0,t-f.t)*(f.state==='attack'):0), since=f.spEnd<0?-1:f.spT-f.spEnd, o=pointAt(f,f.spEnd>=0?f.spEnd:fly,LIGHTNING); q.set(o.x,o.y,o.z);
    // The bolt hangs on to the staff while it is young, and drags a tail behind it later.
    const tail=pointAt(f,Math.max(0,(f.spEnd>=0?f.spEnd:fly)-.15),LIGHTNING), fade=since<0?1:1-since/.16; p.set(tail.x,tail.y,tail.z);
    if (fade>0) this.bolt.forEach((A,i) => A.set(p,q,{ wild:.13+.10*i, thick:i?.010:.018, thin:i?.018:.045, seed:beat+i*13, fade }));
    if (since<0) { this.ball.visible=this.glow.visible=true; this.ball.position.copy(q); this.ball.rotation.set(now*9,now*13,0); this.glow.position.copy(q); this.glow.scale.setScalar(1+.15*Math.sin(now*40)); return; }
    const u=since/LIGHTNING.stays, back=f.spHow===HOW.parried?-1:.3, y=floor(o.x,o.z); if (u>=1) return;
    this.flash.visible=since<.08; this.flash.position.copy(q); this.flash.scale.setScalar(.16+.22*clamp(since/.05)); this.flash.rotation.set(since*20,1,0); this.wave.visible=since<.24; this.wave.position.copy(q); this.wave.scale.setScalar(.15+.55*ease(since/.18)); this.wave.material.opacity=.45*(1-ease(since/.24));
    this.burst.forEach((A,i) => { const a=i*2.4+noise(beat+i), r=(.35+.75*ease(since/.12))*(1+.3*noise(beat*3+i)); p.set(q.x+Math.sin(a)*r+Math.sin(f.spA)*r*back,Math.max(y+.03,q.y+noise(i*3+beat)*r*.8),q.z+Math.cos(a)*r+Math.cos(f.spA)*r*back); A.set(q,p,{ wild:.10, thick:.018, thin:.004, seed:beat+i*7, fade:1-ease(u) }); }); }
  // A thin line shows where the stream will go. Then a thick crooked rope of lightning, with two thinner ones round it, that jumps all the time; it splashes where it ends, and off whoever stands in it.
  stream(f, at, t, head, beat) {
    const [p,q]=this.v, y=this.view.floor(at.x,at.z), g=t<STREAM.from?0:clamp((t-STREAM.from)/.12)*(1-clamp((t-STREAM.to)/.18)), far=f.beam||12, put=(d,v) => { const o=streamAt({ ...f, x:at.x, z:at.z },d); return v.set(o.x,y+o.up,o.z); }; put(far,q);
    if (t>=.55&&t<STREAM.from) this.pour[3].set(head,q,{ wild:.03, thick:.006, thin:.004, seed:beat, fade:.35+.5*ease((t-.55)/.5) }); if (g<=.02||t>STREAM.to+.18) return;
    [[.10,.060,.050],[.24,.022,.018],[.34,.014,.012]].forEach(([wild,thick,thin],i) => this.pour[i].set(head,q,{ wild, thick:thick*(1+.2*noise(beat+i)), thin, seed:beat+i*29, fade:g }));
    this.ball.visible=this.glow.visible=true; this.ball.position.copy(q); this.ball.rotation.set(beat,beat*2,0); this.glow.position.copy(q); this.glow.scale.setScalar(1.3+.2*noise(beat));
    const spray=(from, A, n, r) => { const a=n*2.4+noise(beat+n)*1.5; A.set(from,p.set(from.x+Math.sin(a)*r,Math.max(y+.03,from.y+noise(beat*3+n)*r),from.z+Math.cos(a)*r),{ wild:.10, thick:.016, thin:.004, seed:beat+n*7, fade:g }); };
    this.splash.slice(0,4).forEach((A,n) => spray(q,A,n,.7)); const hurt=this.giant.sim.team.find(o => o.flash<.2&&o.state!=='dead'); if (hurt&&t<STREAM.to) { put(Math.max(.3,Math.min(far,Math.hypot(hurt.x-at.x,hurt.z-at.z)-1.2)),q); this.splash.slice(4).forEach((A,n) => spray(q,A,n+5,.6)); } }
  // Each spot is marked by a ring that closes in on its middle until the lightning is there.
  storm(f, t, head, beat) {
    const [p,q]=this.v; for (let k=0;k<f.marks.length;k+=3) { const i=f.marks[k], o=this.spots[i], x=f.marks[k+1], z=f.marks[k+2], y=this.view.floor(x,z), u=t-STORM.calls[i], left=STORM.falls-u, after=Math.max(0,-left), before=left>0, seen=clamp(u/.1), out=clamp(1-after/.4); if (u<0||after>.5) continue;
      o.g.visible=true; o.g.position.set(x,y,z); o.rim.material.opacity=.85*seen*out; o.edge.material.opacity=.95*seen*out*(before&&left<.3?.6+.4*Math.sin(u*50):1); o.fill.material.opacity=seen*(before?.20+.34*u/STORM.falls:.8*out); o.close.visible=before; o.close.scale.set(Math.max(.01,STORM.ring*(.08+.92*left/STORM.falls)),1,Math.max(.01,STORM.ring*(.08+.92*left/STORM.falls))); o.close.material.opacity=.9*seen;
      o.wave.visible=!before&&after<.4; const r=.4+2.2*ease(after/.4); o.wave.scale.set(r,1,r); o.wave.material.opacity=.8*(1-after/.4);
      q.set(x,y,z); if (u<.16) o.arcs[1].set(head,p.set(head.x+noise(beat)*.6,head.y+7,head.z+noise(beat+4)*.6),{ wild:.35, thick:.035, thin:.012, seed:beat+i, fade:1-ease(u/.16) }); // it goes up from his staff first
      if (!before&&after<.30) { const fade=1-ease((after-.08)/.22); p.set(x+noise(i+3)*2.2,y+17,z+noise(i+8)*2.2); const shape=i*5+Math.floor(after*24); o.arcs[0].set(p,q,{ wild:.75, thick:.10, thin:.085, seed:shape, fade }); if (u>.2) o.arcs[1].set(p,q,{ wild:1.2, thick:.03, thin:.02, seed:shape+40, fade }); o.arcs[2].set(p.set(x+noise(i+3)*2.2,y+9,z+noise(i+8)*2.2),q.set(x+noise(shape)*2.2,y+3.5,z+noise(shape+2)*2.2),{ wild:.5, thick:.035, thin:.006, seed:shape+80, fade }); q.set(x,y+.05,z); }
      if (!before&&after<.36) o.feet.forEach((A,n) => { const a=n*1.57+noise(beat+n), s=STORM.ring*(.6+.4*ease(after/.1)); A.set(q.set(x,y+.05,z),p.set(x+Math.sin(a)*s,y+.06,z+Math.cos(a)*s),{ wild:.16, thick:.022, thin:.005, seed:beat+n*3, fade:1-ease(after/.36) }); }); } }
  // A pillar of light where he goes, and soon after one where he will be, so that one can turn round in time.
  door(f, at, t, beat) {
    const [p,q]=this.v; if (t<BLINK.moves-.02) this.from=[at.x,at.z]; [[...this.from,BLINK.out,-.10],[f.toX,f.toZ,BLINK.back,-.24]].forEach(([x,z,when,first],i) => { const o=this.doors[i], u=t-when; if (u<first||u>.34) return; const y=this.view.floor(x,z), k=u<0?ease((u-first)/-first):1-ease(u/.34);
      o.g.visible=true; o.g.position.set(x,y,z); for (const m of o.tube) { m.material.opacity=m.userData.a*k*(i&&u<0?.45:.85); m.scale.set(Math.max(.02,u<0?k*(i?.7:1):k),1+.25*(1-k),Math.max(.02,u<0?k*(i?.7:1):k)); } const r=u<0?1.1-.5*k:.6+1.5*ease(u/.34); o.ring.scale.set(r,1,r); o.ring.material.opacity=.9*k;
      o.arcs.forEach((A,n) => { const a=n*2.1+noise(beat+n)*.8, b=a+1.2; A.set(p.set(x+Math.sin(a)*.55,y+.05,z+Math.cos(a)*.55),q.set(x+Math.sin(b)*.45,y+2.5+.4*noise(beat+n*4),z+Math.cos(b)*.45),{ wild:.22, thick:.022, thin:.010, seed:beat+n*11, fade:k }); }); }); }
}
