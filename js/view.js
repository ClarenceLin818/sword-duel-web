// Draws one moment of the duel: fighters, weapons, effects and camera. It only reads the state and never changes it.
import * as T from 'three';
import { MOVES, EXTRA, DEFENCE, REACT, FINISH, MOVE_SETS, WALK, RUN, walkPose, runPose, samplePose } from './moves.js';
import { ARMS, RULES, WEAPON_IDS } from './sim.js';
import { solve, FINGER } from './pose.js';
import { lights, buildArena } from './arena.js';

const TEAMS=['Rooster','Heron'], FACE={ focus:0, shout:1, grit:2, strain:3, smirk:4, dizzy:5, happy:6, sad:7, ouch:8, out:9 };
const lerp=(a,b,k) => a+(b-a)*k, ease=x => x*x*(3-2*x), clamp=(x,a,b) => Math.min(b,Math.max(a,x));
const mix=(a,b,k) => { const o={}; for (const c in b) { const x=c in a?a[c]:b[c]; o[c]=Array.isArray(b[c])?b[c].map((v,i) => lerp(x[i],v,k)):lerp(x,b[c],k); } return o; };
const linear=(ks,t) => { if (t<=ks[0][0]) return ks[0][1]; for (let i=1;i<ks.length;i++) if (t<=ks[i][0]) return lerp(ks[i-1][1],ks[i][1],(t-ks[i-1][0])/(ks[i][0]-ks[i-1][0])); return ks.at(-1)[1]; };

export class View {
  constructor(canvas, data, faces) {
    this.data=data; this.arenas={}; this.map=-1; this.shakeSize=1; this.flashSize=1; this.shake=0; this.sparks=[]; this.time=0; this.snap=true;
    const R=this.R=new T.WebGLRenderer({ canvas, antialias:true, powerPreference:'high-performance' }); R.shadowMap.enabled=true; R.shadowMap.type=T.BasicShadowMap;
    const S=this.S=new T.Scene(), L=lights(data.maps[0]); this.ramp=L.ramp; this.sun=L.sun; S.add(L.sun,L.ambient);
    this.cam=new T.PerspectiveCamera(50,1,.1,900); this.camPos=new T.Vector3(); this.dir=0; this.look=new T.Vector3();
    faces.colorSpace=T.SRGBColorSpace; faces.magFilter=T.NearestFilter; faces.minFilter=T.LinearFilter; faces.generateMipmaps=false; this.faces=faces;
    this.ink=new T.MeshBasicMaterial({ color:'#2b2636', side:T.BackSide });
    this.F=TEAMS.map(t => this.fighter(t)); this.effects(); this.quality('High');
  }
  // ---------- set up ----------
  toon(o, hit) { const m=new T.MeshToonMaterial({ gradientMap:this.ramp, ...o }); if (hit) m.onBeforeCompile=s => { s.uniforms.hit=hit; s.fragmentShader='uniform float hit;\n'+s.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.0052,.0194),hit);'); }; return m; }
  // flat triangles in, a mesh with a dark outline out
  mesh(P, col, uv, mat, fat=1.3) {
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); if (uv) g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    else g.setAttribute('color',new T.Float32BufferAttribute(col.flatMap(c => [c.r,c.g,c.b,c.r,c.g,c.b,c.r,c.g,c.b]),3)); g.computeVertexNormals();
    const m=new T.Mesh(g,mat), sum=new Map(), N=g.attributes.normal, n=P.length/3, key=i => P[i*3].toFixed(1)+','+P[i*3+1].toFixed(1)+','+P[i*3+2].toFixed(1), O=new Float32Array(P), v=new T.Vector3();
    m.castShadow=m.receiveShadow=true;
    for (let i=0;i<n;i++) { const k=key(i); if (!sum.has(k)) sum.set(k,new T.Vector3()); sum.get(k).add(v.fromBufferAttribute(N,i)); }
    for (let i=0;i<n;i++) { v.copy(sum.get(key(i))).normalize(); O[i*3]+=v.x*fat; O[i*3+1]+=v.y*fat; O[i*3+2]+=v.z*fat; }
    const h=new T.BufferGeometry(); h.setAttribute('position',new T.BufferAttribute(O,3)); const q=new T.Group(); q.add(m,new T.Mesh(h,this.ink)); return q;
  }
  fighter(team) {
    const { fighters:D, weapons:W }=this.data, hit={ value:0 }, tex=this.faces.clone(), colours={ ...W.shared, ...W.team[team] }, pal=W.swatches.map(s => new T.Color('#'+colours[s]));
    const paint=this.toon({ vertexColors:true },hit), steel=this.toon({ vertexColors:true }), face=this.toon({ map:tex },hit);
    const root=new T.Group(), up=new T.Group(); up.rotation.x=-Math.PI/2; up.scale.setScalar(.01); root.add(up); this.S.add(root);
    const bones={}; D.bones.forEach((b,i) => { const g=bones[b]=new T.Group(); g.matrixAutoUpdate=false; up.add(g); const f=D.fighters[team][i]; if (!f) return;
      const body=[], cols=[], skin=[]; f.c.forEach((c,j) => { const v=f.v.slice(j*9,j*9+9); if (c<0) skin.push(...v); else { body.push(...v); cols.push(pal[c]); } });
      if (body.length) g.add(this.mesh(body,cols,null,paint)); if (skin.length) g.add(this.mesh(skin,null,f.uv,face)); });
    const finger=new T.Mesh(new T.BoxGeometry(...FINGER.size),this.toon({ color:'#'+colours.light },hit)); finger.matrixAutoUpdate=false; finger.matrix.copy(FINGER.m); bones.hand_l.add(finger);
    const hand=new T.Group(); hand.matrixAutoUpdate=false; up.add(hand); const held={};
    for (const id of WEAPON_IDS) { const w=W.weapons[id]; held[id]=this.mesh(w.f.flatMap(i => [w.v[i*3],w.v[i*3+1],w.v[i*3+2]]),w.c.map(c => pal[c]),null,steel,1); hand.add(held[id]); }
    return { root, up, bones, hand, held, finger, hit, tex, phase:0, relax:1, vr:0, vf:0, id:'', blend:1, now:null, from:null, err:new T.Vector3(), head:new T.Vector3() };
  }
  effects() {
    const S=this.S, star=new T.OctahedronGeometry(.05,0), UP=new T.Vector3(0,1,0);
    for (let k=0;k<3;k++) { const g=new T.Group(), m=new T.MeshBasicMaterial(); g.visible=false; S.add(g);
      for (let i=0;i<14;i++) { const q=new T.Mesh(star,m), a=i*2.4, y=1-2*(i+.5)/14, h=Math.sqrt(1-y*y); q.userData.v=new T.Vector3(h*Math.cos(a),y,h*Math.sin(a)); q.quaternion.setFromUnitVectors(UP,q.userData.v); g.add(q); }
      this.sparks.push({ g, m, t:1 }); }
    this.glint=[0,1].map(() => { const m=new T.Mesh(new T.OctahedronGeometry(.13,0),new T.MeshBasicMaterial({ color:'#fff' })); m.visible=false; S.add(m); return m; });
    this.trails=[0,1].map(() => { const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(new Float32Array(8*18),3)); const m=new T.Mesh(g,new T.MeshBasicMaterial({ color:'#fff6c8', transparent:true, opacity:.7, side:T.DoubleSide, depthWrite:false })); m.frustumCulled=false; m.visible=false; S.add(m); return m; });
  }
  quality(q) { const k={ Low:[1,1024,false], Medium:[1.5,2048,true], High:[2,4096,true] }[q]||[2,4096,true]; this.ratio=k[0]; this.sun.shadow.mapSize.set(k[1],k[1]); this.sun.shadow.map?.dispose(); this.sun.shadow.map=null; this.sun.castShadow=k[2]; this.size=''; }
  setMap(i) { if (this.map===i) return; this.map=i; this.arenas[i]??=buildArena(this.data.maps[i],this.ramp); for (const k in this.arenas) { const g=this.arenas[k]; if (+k===i) this.S.add(g); else this.S.remove(g); } this.snap=true; }
  spark(kind, a, b) { const s=this.sparks.reduce((x,y) => y.t>x.t?y:x), big=kind==='parry'||kind==='break'; s.t=0; s.big=big; s.g.position.set((a.x+b.x)/2,1.15,(a.z+b.z)/2); s.m.color.set({ parry:'#ffd02e', break:'#ff7a1a', hit:'#ff1026', block:'#fff' }[kind]); }
  bump(size) { this.shake=Math.max(this.shake,size*this.shakeSize); }
  // the other player's late input moved a fighter: slide there instead of jumping
  nudge(i, dx, dz) { const e=this.F[i].err; if (Math.hypot(dx,dz)<1.5) e.x+=dx, e.z+=dz; if (e.length()>1.5) e.set(0,0,0); }

  // ---------- which pose ----------
  pose(sim, i, dt, extra) {
    const s=sim.s, f=s.f[i], v=this.F[i], type=ARMS[f.w].type, pre=type==='sword'?'':type+'_', clip=(id,t) => samplePose(pre+id,t), W=type==='sword'?{ walkPose, runPose }:MOVE_SETS[type];
    const n=Math.sin(f.face), c=Math.cos(f.face), k=1-Math.exp(-dt/.06); v.vf+=((f.vx*n+f.vz*c)-v.vf)*k; v.vr+=((-f.vx*c+f.vz*n)-v.vr)*k;
    const sp=Math.hypot(v.vr,v.vf), run=ease(clamp((sp-1.3)/2.2,0,1)), guard=sim.guarding(f), won=s.phase==='end'&&s.winner===i||s.phase==='over'&&s.last===i;
    v.phase=(v.phase+dt/lerp(WALK.cycle,RUN.cycle,run)*Math.min(1,sp/.3))%1; v.relax+=((sim.dist()>5&&f.state==='free'&&!f.block&&s.phase!=='count'?1:0)-v.relax)*(1-Math.exp(-dt/.12));
    const t=f.t+extra; let q, id=f.state, turns={};
    if (won&&f.state==='free') { const since=s.phase==='over'?9:s.t+extra-.5; if (since>0) { q=clip('victory',Math.min(.9,since)); id='victory'; v.point=since>.4; } }
    if (!q) { v.point=false;
      if (f.state==='attack') { q=samplePose(ARMS[f.w].M[f.move].clip,t*ARMS[f.w].speed); id=f.move; }
      else if (f.state==='hit') { q=clip(f.from,t); id=f.from; }
      else if (f.state==='recoil') { q=clip(f.from==='parryL'?'recoilR':'recoilL',t); }
      else if (f.state==='stagger') q=clip('stagger',t);
      else if (f.state==='dead') { q=clip('defeat',Math.min(1.1,t)); const b=FINISH.defeat.bones[TEAMS[i].toLowerCase()]; for (const x in b) turns[x.slice(0,-3)]=linear(b[x],t); }
      else if (f.clip.startsWith('parry')&&f.clipT<RULES.parryMove) { q=clip(f.clip,f.clipT+extra); id=f.clip; }
      else if (f.clip==='jolt'&&f.clipT<RULES.jolt&&guard) { q=clip('jolt',f.clipT+extra); id='jolt'; }
      else if (guard&&sp<.05) { q=clip('block',.08); id='guard'; }
      else { const cap=Math.min(1,1.6/(sp||1)); q=W.walkPose(v.phase,v.vr*cap,v.vf*cap,v.relax);
        if (run>0) { const r=RUN.speed/sp, fast=W.runPose(v.phase,v.vr*Math.min(1,r),v.vf*Math.min(1,r)); q=mix({ ...fast, ...q },{ ...q, ...fast },run); }
        if (guard) { const h=clip('block',.08); q={ ...h, p:[h.p[0],h.p[1]+q.p[1]*.3,h.p[2]], fr:q.fr, fl:q.fl }; id='guard'; } }
    }
    const r=q.root||0; if (r) q={ ...q, fr:[q.fr[0],q.fr[1],q.fr[2]-r], fl:[q.fl[0],q.fl[1],q.fl[2]-r] }; q.root=0;
    if (v.id!==id) { v.from=v.now; v.id=id; v.blend=0; } v.blend+=dt; if (v.from&&v.blend<.07) q=mix(v.from,q,ease(v.blend/.07)); v.now=q;
    const over=s.phase==='end'||s.phase==='over';
    v.face=id==='victory'?'smirk':{ attack:f.move==='thrust'?'grit':'shout', hit:'ouch', recoil:'strain', stagger:f.flash<.3?'ouch':'dizzy', dead:'out' }[f.state]||(f.clip.startsWith('parry')&&f.clipT<.5?'smirk':guard?'strain':over?'happy':'focus');
    return { q, turns };
  }
  // ---------- one frame ----------
  // alpha is how far we are between the previous state and this one. me is the fighter the camera follows, or -1 for the title.
  draw(sim, prev, alpha, me, dt, frozen) {
    const s=sim.s, extra=frozen||s.freeze>0?0:(alpha-1)/60; this.time+=dt; this.setMap(s.map); const fit=1-Math.exp(-dt/.08);
    const at=s.f.map((f,i) => { const p=prev?.f[i]||f, far=Math.hypot(p.x-f.x,p.z-f.z)>1, v=this.F[i]; v.err.multiplyScalar(1-fit); return { x:(far?f.x:lerp(p.x,f.x,alpha))+v.err.x, z:(far?f.z:lerp(p.z,f.z,alpha))+v.err.z }; });
    s.f.forEach((f,i) => { const v=this.F[i], { q, turns }=this.pose(sim,i,frozen||s.freeze>0?0:dt,extra), B=solve(q,turns);
      const jolt=s.freeze>0&&f.flash<.12?Math.sin(this.time*190)*.014:0; v.root.position.set(at[i].x+jolt,0,at[i].z); v.root.rotation.y=f.face;
      for (const b in v.bones) v.bones[b].matrix.copy(B[b]); v.hand.matrix.copy(B.w); for (const id in v.held) v.held[id].visible=id===f.w; v.finger.visible=v.point;
      v.root.updateMatrixWorld(true); v.head.set(0,0,131.4).applyMatrix4(v.bones.head.matrixWorld);
      v.hit.value=f.flash<.35?this.flashSize*clamp(1-(f.flash-.1)/.25,0,1):0; const c=FACE[v.face]; v.tex.offset.set(.25*(c%4),-.25*(c>>2));
      this.trail(sim,i,extra); });
    for (const k of this.sparks) { if (k.t>=1) { k.g.visible=false; continue; } k.t+=dt/.3; const u=Math.min(1,k.t), z=(k.big?1:.55)*(1-u); k.g.visible=u<1; for (const m of k.g.children) { m.position.copy(m.userData.v).multiplyScalar((k.big?.7:.3)*Math.sqrt(u)+.03); m.scale.set(z*.6,z*2.6,z*.6); } }
    this.camera(s,at,me,dt); const c=this.R.domElement, w=c.clientWidth, h=c.clientHeight, size=w+'x'+h+'x'+this.ratio; if (this.size!==size&&w&&h) { this.size=size; this.R.setPixelRatio(Math.min(devicePixelRatio||1,this.ratio)); this.R.setSize(w,h,false); }
    this.R.render(this.S,this.cam);
  }
  edge(id, q) { const [y0,y1,x]=this.data.weapons.weapons[id].hit, B=solve(q).w; return [[x,y0],[x,y1]].map(([a,b]) => new T.Vector3(a,b,0).applyMatrix4(B).multiplyScalar(.01)).map(p => new T.Vector3(p.x,p.z,-p.y)); }
  trail(sim, i, extra) {
    const f=sim.s.f[i], v=this.F[i], tr=this.trails[i], gl=this.glint[i], a=ARMS[f.w], m=f.state==='attack'&&a.M[f.move], t=f.t+extra;
    const g=m&&m.glint&&t>m.glint&&t<m.glint+.16; gl.visible=!!g;
    if (g) { const k=Math.sin((t-m.glint)/.16*Math.PI); gl.position.set(0,this.data.weapons.weapons[f.w].tip,0).applyMatrix4(v.hand.matrixWorld); gl.scale.set(k*.6,k*2.2,k*.6); }
    tr.visible=!!m&&!f.stopped&&t>m.hit-.06&&t<m.end+.05; if (!tr.visible) return;
    const p=tr.geometry.attributes.position.array, N=8, t1=Math.min(t,m.end), t0=Math.max(m.hit-.06,t1-.075); let n=0, last=null;
    const root=x => samplePose(m.clip,x*a.speed), z0=root(t).root;
    for (let j=0;j<=N;j++) { const q=root(t0+(t1-t0)*j/N), z=q.root-z0; q.fr[2]-=q.root; q.fl[2]-=q.root; const e=this.edge(f.w,q).map(x => { x.z+=z; return x.applyMatrix4(v.root.matrixWorld); });
      if (last) { const u=last[0].clone().lerp(last[1],.75*(1-(j-1)/N)), w=e[0].clone().lerp(e[1],.75*(1-j/N)); for (const x of [u,last[1],e[1],u,e[1],w]) { p[n++]=x.x; p[n++]=x.y; p[n++]=x.z; } } last=e; }
    tr.geometry.attributes.position.needsUpdate=true;
  }
  camera(s, at, me, dt) {
    const cam=this.cam, c=this.R.domElement, asp=c.clientWidth/(c.clientHeight||1); cam.aspect=asp; const tall=asp<1;
    if (me<0) { const a=this.time*.05+2.3; cam.fov=42; cam.position.set(Math.cos(a)*7.5,2.3,Math.sin(a)*7.5); cam.lookAt(tall?0:Math.sin(a)*1.9,1.15,tall?0:-Math.cos(a)*1.9); cam.updateProjectionMatrix(); this.snap=true; return; }
    const a=at[me], b=at[1-me], want=Math.atan2(b.x-a.x,b.z-a.z), d=Math.hypot(b.x-a.x,b.z-a.z); let turn=want-this.dir; turn=Math.atan2(Math.sin(turn),Math.cos(turn)); this.dir+=this.snap?turn:turn*(1-Math.exp(-dt*10));
    // Arena design's lock-on camera. Up close it swings further right and turns inward, so your own fighter doesn't cover the opponent.
    const near=1-clamp((d-1.8)/3,0,1), pitch=(-14-3*near)*Math.PI/180, arm=tall?5.4:4, side=lerp(tall?.75:1.2,tall?2.7:2.35,near), inward=(tall?.4:.2)*near, fx=Math.sin(this.dir), fz=Math.cos(this.dir), h=Math.cos(pitch);
    const k=this.snap?1:1-Math.exp(-dt*14); this.look.lerp(new T.Vector3(a.x,1.65+.15*near,a.z),k); this.snap=false;
    cam.position.set(this.look.x-fx*h*arm-fz*side,this.look.y-Math.sin(pitch)*arm,this.look.z-fz*h*arm+fx*side); this.shake*=Math.exp(-dt*11);
    cam.fov=tall?62:2*Math.atan(Math.tan(40*Math.PI/180)*9/16)*180/Math.PI; cam.rotation.set(pitch+Math.sin(this.time*71)*this.shake*.012,this.dir+inward+Math.PI+Math.sin(this.time*83)*this.shake*.012,0,'YXZ'); cam.updateProjectionMatrix();
  }
  // where to put the opponent's bar: 62 cm above the head joint, in fractions of the screen
  above(i) { const p=this.F[i].head.clone(); p.y+=.62; const d=p.distanceTo(this.cam.position); this.cam.updateMatrixWorld(); p.project(this.cam); return { x:(p.x+1)/2, y:(1-p.y)/2, d, seen:p.z<1&&Math.abs(p.x)<1.1 }; }
}
export { FACE };
