// Draws the boss: his body, his face, the trails of his sticks and the fire on them. It only reads the state.
import * as T from 'three';
import { SCALE, BOSS_MOVES, BOSS_CLIPS, STRIDE, BODY, bossPose, bossWalk, bossBones, bossSticks, mixPose } from './boss-moves.js';
import { PARTS, PAINT, FURY } from './boss-model.js';
import { BOSS, pace } from './boss.js';
import { warning, ARMS } from './sim.js';
const ease=x => x<=0?0:x>=1?1:x*x*(3-2*x), GLOWS=['flames'];

export class Giant {
  // view lends its toon paint, outline and scene
  constructor(view) {
    this.view=view; const skin=view.toon({ vertexColors:true },this.hit={ value:0 }), weapon=view.toon({ vertexColors:true },this.warn={ value:0 }), glow=new T.MeshBasicMaterial({ vertexColors:true });
    this.root=new T.Group(); this.bones={}; this.groups={}; this.phase=0; this.now=null; this.from=null; this.blend=1; this.id=''; this.head=new T.Vector3(); this.pull=0; this.paints=[]; this.fury=0;
    for (const p of PARTS) { const b=this.bones[p.bone]??=(() => { const g=new T.Group(); g.matrixAutoUpdate=false; this.root.add(g); return g; })(), P=[], cols=[];
      // right becomes minus x, so the corners go round the other way
      for (let i=0;i<p.c.length;i++) { for (const j of [0,2,1]) { const k=i*9+j*3; P.push(-p.v[k],p.v[k+1],p.v[k+2]); } cols.push(new T.Color(PAINT[p.c[i]])); }
      const m=view.mesh(P,cols,null,GLOWS.includes(p.group)?glow:['wood','mallow','burning'].includes(p.group)?weapon:skin,.011); if (GLOWS.includes(p.group)) m.remove(m.children[1]), m.children[0].castShadow=false;
      p.c.forEach((c,i) => { if (FURY[c]) this.paints.push({ at:m.children[0].geometry.attributes.color, i:i*3, calm:cols[i], mad:new T.Color(FURY[c]), mid:new T.Color('#F2A23A') }); });
      b.add(m); (this.groups[p.group]??=[]).push(m); }
    this.trails=['r','l'].map(() => { const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(new Float32Array(12*18),3)); const m=new T.Mesh(g,new T.MeshBasicMaterial({ color:'#fff1d6', transparent:true, opacity:.6, side:T.DoubleSide, depthWrite:false })); m.frustumCulled=false; m.visible=false; this.root.add(m); return m; });
  }
  pose(sim, f, dt, extra) {
    const s=sim.s, t=f.t+extra, sp=Math.hypot(f.vx,f.vz), n=Math.sin(f.face), c=Math.cos(f.face), won=(s.phase==='end'||s.phase==='over')&&sim.team.every(p => p.state==='dead'); let q, id=f.state;
    const foot=Math.floor(this.phase*2); this.phase=(this.phase+dt/STRIDE.cycle*Math.min(1.4,sp/STRIDE.speed+Math.min(.5,sp)))%1; if (Math.floor(this.phase*2)!==foot&&sp>.5&&f.state==='free') this.onStep?.();
    const C=BOSS_CLIPS;
    if (f.state==='attack') { q=bossPose(BOSS_MOVES[f.move],t); id=f.move; }
    else if (f.state==='dead') q=bossPose(C.defeat,Math.min(C.defeat.total,t));
    else if (f.state==='recoil') q=bossPose(C.recoil,t*C.recoil.total/f.lockFor);
    else if (f.state==='stagger') q=bossPose(C.stagger,Math.min(t,sim.team.some(p => sim.executes(p))?2.5:9)*C.stagger.total/BOSS.kneel);
    else if (f.state==='hit') q=bossPose(C.struck,t); else if (f.state==='ignite') q=bossPose(C.ignite,t);
    else if (won) { const since=s.phase==='over'?9:s.t+extra-.4; id=since>0?'victory':'free'; q=bossPose(since>0?C.victory:C.guard,Math.max(0,since)); }
    else q=bossWalk(this.phase,sp>.05?(f.vx*n+f.vz*c)/sp:0,0,Math.min(1,sp/1.2)), q.p[1]+=.008*Math.sin(this.view.time*2.2), q.r[1]+=.012*Math.sin(this.view.time*2.2), q.l[1]+=.012*Math.sin(this.view.time*2.2+.5);
    if (this.id!==id||this.move!==f.move+f.begun+(f.state==='attack'&&t<this.last)) { this.from=this.now; this.blend=0; this.fade=id==='struck'||id==='hit'||id==='stagger'?.05:id==='free'?.25:.12; if (this.from) this.from.spin=Math.abs(this.from.spin)<1?this.from.spin:((this.from.spin%360)+540)%360-180, this.from.spin=Math.abs(this.from.spin)>90?q.spin:this.from.spin; } this.id=id; this.last=t; this.move=f.move+f.begun+false;
    this.blend+=dt; const was=this.from; if (was&&this.blend<this.fade) q=mixPose(was,q,ease(this.blend/this.fade)); this.now=q;
    // a hit that doesn't stop him still jolts him a little
    if (f.flash<.25&&f.state!=='hit') { const k=1-f.flash/.25; q={ ...q, c:[q.c[0]-5*k,q.c[1]+4*k*Math.sin(f.flash*60),q.c[2]], look:q.look-6*k }; }
    return q; }
  draw(sim, f, at, dt, extra, flashSize) {
    const quick=pace(f); extra*=quick;
    const q=this.pose(sim,f,dt,extra), B=bossBones(q), R=this.root, s=sim.s; R.visible=true;
    const shake=(sim.opts.pair||s.freeze>0)&&f.flash<.14?Math.sin(this.view.time*190)*.03:0; R.position.set(at.x+shake,0,at.z); this.yaw=f.face; R.rotation.y=f.face; const set=(g,b) => { const k=SCALE; g.matrix.fromArray([b.x[0]*k,-b.x[1]*k,-b.x[2]*k,0,-b.y[0]*k,b.y[1]*k,b.y[2]*k,0,-b.z[0]*k,b.z[1]*k,b.z[2]*k,0,-b.at[0]*k,b.at[1]*k,b.at[2]*k,1]); g.matrixWorldNeedsUpdate=true; };
    for (const k in this.bones) { let b=B[k]; if (!b&&k.startsWith('flame')) { const a=B['stick_'+k.slice(-1)]; b={ at:a.at.map((v,i) => v+a.y[i]*BODY.mallow), x:[1,0,0], y:[0,1,0], z:[0,0,1] }; } set(this.bones[k],b); }
    const lit=f.hot&&(f.state!=='ignite'||f.t>BOSS_CLIPS.ignite.burst)&&f.state!=='dead', G=this.groups, show=(k,on) => { for (const m of G[k]) m.visible=on; }; show('mallow',!lit); show('burning',lit); show('flames',lit);
    if (lit) G.flames.forEach((m,i) => { const t=this.view.time*9+i*2; m.scale.set(1+.12*Math.sin(t*1.3),1+.22*Math.sin(t)+.1*Math.sin(t*2.7),1+.12*Math.cos(t*1.7)); m.rotation.y=t*.35; });
    // he turns red while he hunches up, and stays red
    const burst=BOSS_CLIPS.ignite.burst, fury=!f.hot?0:f.state==='ignite'?ease((f.t+extra-.10)/(burst-.10)):1; if (fury!==this.fury) { this.fury=fury; const c=new T.Color(); for (const p of this.paints) { fury<.5?c.lerpColors(p.calm,p.mid,fury*2):c.lerpColors(p.mid,p.mad,fury*2-1); for (let j=0;j<3;j++) p.at.setXYZ(p.i+j,c.r,c.g,c.b); p.at.needsUpdate=true; } }
    // face
    const st=f.state, dizzy=st==='stagger', dead=st==='dead', ouch=f.flash<.25||st==='hit', mad=fury>.5&&!dizzy&&!dead, roar=st==='ignite'&&f.t+extra>burst-.05&&f.t<1.9, angry=(st==='attack'||mad)&&!roar, blink=(this.view.time%3.7)<.12; for (const m of G.eyes) this.squash(m,.285,dead?.10:ouch?.45:blink?.12:angry?.86:1); for (const m of G.pupils) { this.squash(m,.275,dead||blink?.08:ouch?.5:1); m.position.x=dizzy?.02*Math.sin(this.view.time*9):0; if (dizzy) m.position.y+=.02*Math.cos(this.view.time*9); }
    show('brows',mad&&!blink); show('grit',angry&&!ouch); show('mouth',!angry||ouch); for (const m of G.mouth) this.squash(m,.125,roar?3.2:ouch||dizzy?1.7:dead?.4:.8);
    this.hit.value=f.flash<.35?flashSize*Math.max(0,Math.min(1,1-(f.flash-.1)/.25)):0; const hit=ARMS.sticks.M[f.move]?.hit; this.warn.value=warning(f,quick===1?f.t+extra:hit-(hit-f.t-extra)/quick); // before an attack that can't be parried the sticks turn red, never the body; as long before the blow when he is fast
    R.updateMatrixWorld(true); this.head.set(0,.72,0).applyMatrix4(this.bones.head.matrixWorld); this.trail(f,f.t+extra); }
  squash(m, y, k) { m.scale.y=k; m.position.y=y*(1-k); }
  mallow(i) { return new T.Vector3(0,BODY.mallow,0).applyMatrix4(this.bones['stick_'+'rl'[i]].matrixWorld); }
  trail(f, t) {
    const m=f.state==='attack'&&BOSS_MOVES[f.move], h=m&&m.hits.find(h => t>h.at-.08&&t<h.end+.06); ['r','l'].forEach((k,i) => { const M=this.trails[i], on=h&&(h.by==='both'||h.by===k); M.visible=!!on; if (!on) return; const p=M.geometry.attributes.position.array; let n=0, last=null; M.material.color.set(f.hot?'#ffb347':'#fff1d6');
      for (let j=0;j<=12;j++) { const u=j/12, [a,b]=bossSticks(bossPose(m,t-.12*(1-u)))[k], w=.35+.65*(1-u)*.0, at=x => [-(a[0]+(b[0]-a[0])*x),a[1]+(b[1]-a[1])*x,a[2]+(b[2]-a[2])*x], e=[at(1.08-.55*u*1),at(1.08)];
        if (last) for (const x of [last[0],last[1],e[1],last[0],e[1],e[0]]) { p[n++]=x[0]; p[n++]=x[1]; p[n++]=x[2]; } last=e; }
      M.geometry.attributes.position.needsUpdate=true; }); }
}
