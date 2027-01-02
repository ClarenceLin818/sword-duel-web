// Draws a map that was put together from areas (area.js): its land, caves, everything that stands there, the gates and the lever of a shortcut, and what an area moves by itself. The colours and the sky come from the map's look.
// look.soil: the colours of the ground: path, pad, ring (round a fire), side (ways of the kind side, ledge and run), bank (edges), den, bands (steep rock, by height), tops (level rock), low (the plain), roof (inside a cave). look.paint: more materials. look.sky: the arena file whose sky and materials it uses. look.far(t): what stands on the plain, far away. look.puffs: the two colours of the smoke that shows where the boss is, look.dust: what flies up when one is thrown to him. look.haze, look.floor: as in the other worlds.
// An area's moves(t, v) gives a list of { at:[x, up, z], parts: a function that adds pieces round 0, frame(group, now, dt) }. now: see frame below.
import * as T from 'three';
import { buildArena } from './arena.js';
import { noise } from '../engines/areas/area-land.js';
import { props, inside, chance, seedOf } from '../engines/areas/area-props.js';
import { GATE } from '../engines/areas/area.js';
const D=Math.PI/180, ease=x => { x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); };

function flat(tris, mat) { // tris: [a, b, c, colour, how much lighter]
  const pos=[], col=[], k=new T.Color(), cache={}; for (const [a,b,c,h,j=0] of tris) { pos.push(...a,...b,...c); k.copy(cache[h]??=new T.Color(h)).multiplyScalar(1+j); for (let i=0;i<3;i++) col.push(k.r,k.g,k.b); }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('color',new T.Float32BufferAttribute(col,3)); g.computeVertexNormals(); const m=new T.Mesh(g,mat); m.receiveShadow=true; return m; }
// The skin of a cave, outside and in, with its door.
function cave(c, { ground }, C, strata, R) {
  const N=80, outer=[], inner=[], [cx,cz]=c.mid, door=c.door, F=c.floor, wrap=a => ((a+Math.PI/2)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI/2, A=[...[...Array(N)].map((_,i) => i/N*2*Math.PI-Math.PI/2),...[...Array(13)].map((_,i) => wrap(door.a+door.half*(i-6)/6))].sort((a,b) => a-b).filter((a,i,q) => !i||a-q[i-1]>.004);
  const rows=A.map((a,i) => { const e=c.edge(a), P=(r,y) => [cx+Math.cos(a)*r,y,cz+Math.sin(a)*r], out=ground(cx+Math.cos(a)*(e+.6),cz+Math.sin(a)*(e+.6)), lift=c.lintel(a), base=Math.min(out,F+5), w=k => 1+(noise(i*.45+k*5,k*3)-.5)*.13;
    const o=[[1.02,lift>0?F+lift:base-1.4]]; for (const [k,h] of [[.99,.20],[.93,.42],[.82,.63],[.64,.81],[.40,.94],[.14,1]]) o.push([k*w(k),Math.max(o.at(-1)[1]+.05,base+(c.top-base)*h)]);
    const r0=e-c.wall, n=[[1,F+(lift||-.6)]]; for (const k of [.97,.86,.68,.42,.12]) n.push([k*(1+(noise(i*.9,k*9)-.5)*.05),Math.max(F+lift,F+c.ceiling(k)+(noise(i*.6,k*7+3)-.5)*.6)]);
    return { o:o.map(([k,y]) => P(k*e,y)), n:n.map(([k,y]) => P(k*r0,y)) }; });
  const quad=(list, a, b, c, d, col) => { const j=(R()-.5)*.09; list.push([a,b,c,col,j],[a,c,d,col,j+(R()-.5)*.04]); };
  rows.forEach((r,i) => { const s=rows[(i+1)%rows.length]; for (let k=1;k<r.o.length;k++) quad(outer,r.o[k-1],r.o[k],s.o[k],s.o[k-1],k>=5?C.tops[1]:strata(r.o[k][1])); for (let k=1;k<r.n.length;k++) quad(inner,r.n[k-1],s.n[k-1],s.n[k],r.n[k],C.roof[k%2?0:1]); quad(outer,r.o[0],s.o[0],s.n[0],r.n[0],C.bands[1]); });
  const tip=y => [cx,y,cz]; rows.forEach((r,i) => { const s=rows[(i+1)%rows.length]; outer.push([r.o.at(-1),tip(c.top+.1),s.o.at(-1),C.tops[0],0]); inner.push([r.n.at(-1),s.n.at(-1),tip(F+c.high),C.roof[1],0]); });
  return [outer,inner]; }
// Everything of an arena file but its sky, which stays round the camera.
const bodies=(J, ramp, over) => buildArena({ ...J, fog:{ ...J.fog, fogDensity:0 } },ramp,over).children.filter(m => m.renderOrder!==-1);

// map: from mapOf. sky: the model whose sky and materials it uses, pit: that of the boss's arena, both from data/. What comes back is what view.js asks of a level's world.
export function drawMap(map, { sky, pit=sky }, ramp) {
  const { land, look, far }=map, C=look.soil, { R }=chance(seedOf(map.seed+':ground')), G=new T.Group(), toon=o => new T.MeshToonMaterial({ gradientMap:ramp, vertexColors:true, ...o }), M={ ...sky.materials, ...look.paint }, J={ ...sky, materials:M }; land.survey();
  // ---------- the ground ----------
  const all=[], strata=y => C.bands[((Math.floor(y/1.45)%C.bands.length)+C.bands.length)%C.bands.length], [b0,b1,b2,b3]=map.box;
  for (const t of land.TRI) { const [a,b,c]=t.map(i => land.V[i]); if (Math.max(a[1],b[1],c[1])<=land.LOW+.01) continue; const x=(a[0]+b[0]+c[0])/3, z=(a[2]+b[2]+c[2])/3, y=(a[1]+b[1]+c[1])/3; if (land.BOSS&&Math.hypot(x-land.BOSS.at[0],z-land.BOSS.at[1])<land.BOSS.r-1.5) continue;
    const ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2], vx=c[0]-a[0], vy=c[1]-a[1], vz=c[2]-a[2], nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx, up=Math.abs(ny)/Math.hypot(nx,ny,nz), n=noise(x/3.3,z/3.3), F=x<far||land.more?land.floorAt(x,z):{ d:9 }; let col;
    if (F.d<.5) { const fire=Math.min(...land.FIRES.map(f => Math.hypot(x-f.at[0],z-f.at[1]))); col=F.kind==='den'?C.den:F.kind!=='pad'&&F.kind!=='main'?C.side:fire>2.4&&fire<4.2?C.ring:F.kind==='main'&&F.d<-.8+(n-.5)?C.path:C.pad; if (F.d>-.7+(n-.5)*.9&&F.kind!=='ledge'&&F.kind!=='den') col=C.bank; }
    else col=up<.80?strata(y+(noise(x/11,z/11)-.5)*2.2):n>.66?C.tops[2]:n>.36?C.tops[1]:C.tops[0];
    all.push([a,b,c,col,(R()-.5)*.06]); }
  const soil=flat(all,toon({})); soil.castShadow=true; G.add(soil);
  { const p=[], X=(b0+b2)/2, Z=(b1+b3)/2; for (let i=0;i<48;i++) { const q=k => [X+Math.cos(k*Math.PI/24)*1100,land.LOW,Z+Math.sin(k*Math.PI/24)*1100]; p.push([[X,land.LOW,Z],q(i+1),q(i),C.low]); } G.add(flat(p,toon({}))); }
  const stone=toon({ side:T.DoubleSide }); for (const c of land.CAVES) for (const l of cave(c,land,C,strata,R)) { const m=flat(l,stone); m.castShadow=true; G.add(m); }

  // ---------- what stands there, and what moves ----------
  const t=props(land,seedOf(map.seed+':far'),...look.things); look.far?.(t); G.add(...bodies({ ...J, pieces:[...map.pieces,...t.pieces] },ramp));
  const moving=(at, fn) => { const g=new T.Group(), P=t.apart(fn); g.userData.moves=true; g.add(...bodies({ ...J, pieces:P },ramp)); for (const m of g.children) { m.position.set(0,0,0); m.matrixAutoUpdate=true; } g.position.set(...at); G.add(g); return g; }, on=([x,z], up=0) => [x,land.ground(x,z)+up,z];
  const gates=(land.GATES||[]).map(({ at, dir:[u,w] }) => moving(on(at),() => t.shutter(Math.atan2(w,u)/D,GATE))), shutAt=gates.map(g => g.position.y), lever=land.LEVER&&moving(on(land.LEVER.at,.7),() => t.leverArm());
  const more=map.areas.flatMap(({ F, P }) => (P.moves?.(inside(t,F),P.v)||[]).map(({ at:[x,up,z], parts, frame }) => { const [X,Z]=F.put(x,z), g=moving([X,F.up(up),Z],parts); g.rotation.y=-F.yaw(0)*D; g.rotation.order='YXZ'; return { g, frame }; }));

  // ---------- the boss's arena ----------
  const uEye={ value:new T.Vector3() }, B=land.BOSS, crowd=new T.Group(), gone=new T.Group(); // gone: the part of the stands that sinks away once he is beaten
   if (B) { const I=new T.Group(), K={ ...pit, fog:{ ...pit.fog, fogDensity:0 } }, part=f => bodies({ ...K, pieces:pit.pieces.filter(p => p.visible&&f(p)) },ramp,{ uEye }), X=land.EXIT, leaves=p => { const x=p.location.x/100, z=p.location.y/100; return !!X&&Math.hypot(x,z)>12&&X.some(e => (e.back?-x:x)>e.from&&Math.abs(z-(e.z||0))<e.half); }; I.add(...part(p => !p.crowd&&!leaves(p))); crowd.add(...part(p => p.crowd&&!leaves(p))); I.add(crowd);
    if (X) { gone.userData.moves=true; gone.add(...part(leaves)); for (const m of gone.children) m.matrixAutoUpdate=true; I.add(gone); } I.position.set(B.at[0],B.up,B.at[1]); G.add(I); }
  const puffs=map.smoke.flatMap(([x,z,k]) => [...Array(7)].map((_,i) => { const m=new T.Mesh(new T.OctahedronGeometry(1,1),new T.MeshBasicMaterial({ color:look.puffs?.[i%2]||'#999', transparent:true, opacity:.8 })); m.userData={ x, z, k, i }; G.add(m); return m; })); let time=20;
  const smokes=(on, t) => { for (const m of puffs) { m.visible=on; if (!on) continue; const { x, z, k, i }=m.userData, u=(t*.035+i/7)%1; m.position.set(x+u*9*k+Math.sin(i*2+t*.2),B.up+7+u*34*k,z+u*4); m.scale.setScalar((1+u*5.5)*k); m.material.opacity=.75*Math.min(1,u*8)*(1-u); m.rotation.y=i+t*.05; } };
  const dust=land.SHOT?[...Array(16)].map((_,i) => { const m=new T.Mesh(new T.OctahedronGeometry(1,0),new T.MeshToonMaterial({ gradientMap:ramp, color:look.dust?.[i%4?0:1]||'#ccc' })); m.visible=false; G.add(m); return m; }):[];
  const dome=buildArena({ ...sky, pieces:[] },ramp).children[0]; dome.scale.setScalar(3); G.add(dome);
  // dt: 0 while nothing may move. cam: where the camera is. fired: seconds since somebody was thrown to the boss. now: { x, y, z, top, lever, ride, now:{ past } }: past: seconds since the boss fell, or -1; the rest: where the player is, whether they are in the arena, seconds since the lever was pulled, or -1, and seconds since somebody climbed in, or -1.
  const frame=(dt, cam, fired, now) => { dome.position.copy(cam); if (B) { uEye.value.set(cam.x-B.at[0],cam.y-B.up,cam.z-B.at[1]); crowd.visible=now.x>far-80; }
    const pulled=now.lever??-1, past=now.now?.past??-1, o=pulled<0?0:ease((pulled-.15)/1.1); time+=dt; smokes(!now.top&&past<0,time); { const u=past<0?0:Math.min(1,Math.max(0,(past-.9)/2)); gone.position.y=-7*u*u; gone.visible=u<1; }
    gates.forEach((g,i) => { g.position.y=shutAt[i]-o*4.6; g.visible=o<1; }); if (lever) lever.rotation.z=.7-1.4*(pulled<0?0:ease(pulled/.35)); if (dust.length) { const u=fired<0?1:fired/1.6, [x,y,z]=land.SHOT.mouth; dust.forEach((m,i) => { m.visible=u<1; if (u>=1) return; const q=i*2.4, k=1-(1-u)**3, l=(1+i%5)*k*1.1, w=(.4+(i%3)*.5)*k*1.6; m.position.set(x-1.8+.62*l-.78*Math.cos(q)*w,y-3.2+.78*l+.62*Math.cos(q)*w+u*.8,z+Math.sin(q)*w); m.scale.setScalar((.22+(i%4)*.10)*(1-u)*(1+k)); }); } for (const m of more) m.frame?.(m.g,now,dt,fired); };
  return { group:G, frame, haze:look.haze, floor:look.floor }; }
