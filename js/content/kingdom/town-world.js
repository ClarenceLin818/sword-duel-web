// Draws the land of a map in the kingdom's look (town-land.js), with everything that stands there: the ground, the walls along the ways, the tower, and what an area moves by itself. What only one map has it adds itself, see kingdom-world.js.
import * as T from 'three';
import { buildArena } from '../../drawing/arena.js';
import { noise } from '../../engines/areas/area-land.js';
import { props, inside, chance, seedOf } from '../../engines/areas/area-props.js';
import { walls, tower } from './town-build.js';
const D=Math.PI/180;
const C={ road:'#B79B6C', meadow:'#86AE52', cobble:['#A39B89','#99907F','#A89F8C'], sand:['#D3B87F','#CDB178'], slab:'#8B8C92', dirt:'#A58C62', grass:['#6F9A45','#79A54B','#668F3F'], stone:['#7D7B78','#6E6D70','#8A8680','#64636A'], low:'#6E9C48', low2:'#7DAA50', street:'#6F6A63', water:'#3F8FBF' };
export function flat(tris, mat) { // tris: [a, b, c, colour, how much lighter]
  const pos=[], col=[], k=new T.Color(), cache={}; for (const [a,b,c,h,j=0] of tris) { pos.push(...a,...b,...c); k.copy(cache[h]??=new T.Color(h)).multiplyScalar(1+j); for (let i=0;i<3;i++) col.push(k.r,k.g,k.b); }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('color',new T.Float32BufferAttribute(col,3)); g.computeVertexNormals(); const m=new T.Mesh(g,mat); m.receiveShadow=true; return m; }
// Everything of an arena file but its sky, which stays round the camera.
export const bodies=(J, ramp, over) => buildArena({ ...J, fog:{ ...J.fog, fogDensity:0 } },ramp,over).children.filter(m => m.renderOrder!==-1);

// map: from mapOf. sky: the model whose sky and materials it uses. What comes back: group, t: the things to build with, toon: a material for flat(), moving(at, fn): a group of its own of the pieces that fn adds, on(x, z, up): a place on the ground, draw(pieces), and frame(dt, cam, fired, now), as in area-world.js.
export function drawTown(map, sky, ramp) {
  const { land:L, look }=map, { R, pick }=chance(seedOf(map.seed+':ground')), G=new T.Group(), toon=o => new T.MeshToonMaterial({ gradientMap:ramp, vertexColors:true, ...o }), stone=sky.materials.stone; L.survey();
  const J={ ...sky, materials:{ ...sky.materials, ...look.paint, cobbles:{ hex:stone.hex, texture:{ ...stone.texture, world:false } } } }, draw=list => bodies({ ...J, pieces:list },ramp), sides=() => toon({ side:T.DoubleSide }); // cobbles: the arena's stone, but its texture runs along a wall
  // ---------- the ground ----------
  const all=[], strata=y => C.stone[(((Math.floor(y/1.5)%4)+4)%4)], B=L.BOSS, bx=B?.at[0], bz=B?.at[1];
  for (const t of L.TRI) { const [a,b,c]=t.map(i => L.V[i]); if (Math.max(a[1],b[1],c[1])<=L.LOW+.01) continue; const x=(a[0]+b[0]+c[0])/3, z=(a[2]+b[2]+c[2])/3, y=(a[1]+b[1]+c[1])/3; if (B&&Math.hypot(x-bx,z-bz)<B.r-1.8) continue;
    const ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2], vx=c[0]-a[0], vy=c[1]-a[1], vz=c[2]-a[2], nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx, up=Math.abs(ny)/Math.hypot(nx,ny,nz), n=noise(x/3.3,z/3.3), F=x<L.FAR?L.floorAt(x,z):{ d:9 }; let col;
    if (F.d<L.LIP) { const is=L.paving(x,z,F,n); col=is==='cobble'?pick(C.cobble):is==='sand'?pick(C.sand):C[is]; }
    else if (x>L.FAR) col=up<.8?strata(y):Math.hypot(x-bx,z-bz)<36&&x>bx-34?C.street:pick(C.grass); else if (L.ravine(x,z)<2.4&&y<L.water+1.6) col=C.stone[1];
    else col=up<.74?strata(y+(noise(x/11,z/11)-.5)*2):C.grass[n>.62?1:n>.3?0:2];
    all.push([a,b,c,col,(R()-.5)*.055]); }
  { const m=flat(all,toon({})); m.castShadow=true; G.add(m); }
  { const p=[], [x0,,x1]=map.box, X=(x0+Math.min(x1,L.FAR+96))/2, Z=0; for (let i=0;i<48;i++) for (const [r0,r1] of [[0,260],[260,520],[520,1150]]) { const q=(k, r) => [X+Math.cos(k*Math.PI/24)*r,L.LOW,Z+Math.sin(k*Math.PI/24)*r], c=noise(i*1.7,r0/90)>.5?C.low:C.low2; p.push([q(i,r0),q(i+1,r1),q(i,r1),c]); if (r0) p.push([q(i,r0),q(i+1,r0),q(i+1,r1),c]); }
    const river=look.river||[]; for (let i=1;i<river.length;i++) { const [a,b]=[river[i-1],river[i]], w=k => { const [u,v]=[river[Math.max(0,k-1)],river[Math.min(river.length-1,k+1)]], l=Math.hypot(v[0]-u[0],v[1]-u[1]); return [-(v[1]-u[1])/l*9,(v[0]-u[0])/l*9]; }, [m,n]=[w(i-1),w(i)], y=L.LOW+.12, P=[[a[0]-m[0],y,a[1]-m[1]],[a[0]+m[0],y,a[1]+m[1]],[b[0]+n[0],y,b[1]+n[1]],[b[0]-n[0],y,b[1]-n[1]]]; p.push([P[0],P[1],P[2],C.water],[P[0],P[2],P[3],C.water]); }
    G.add(flat(p,sides())); }
  for (const b of L.BROOKS) { const p=[], w=2.1, q=(u, v) => { const [x,z]=b.put(1.5*Math.sin(v/8)+u,v); return [x,b.water,z]; }; for (let v=-34;v<34;v+=2) p.push([q(-w,v),q(w,v+2),q(w,v),C.water],[q(-w,v),q(-w,v+2),q(w,v+2),C.water]); G.add(flat(p,sides())); }

  // ---------- what stands there ----------
  const use=word => props(L,seedOf(`${map.seed}:${word}`),...look.things), t=use('walls'), all_=[...map.pieces]; walls(t,L,true); if (L.TOWER) { const w=use('tower'), { decks, rim }=tower(w,L,true); all_.push(...w.pieces.filter(p => p.own)); /* the rest of it is in map.pieces */ for (const list of [decks,rim]) { const m=flat(list,sides()); m.castShadow=true; G.add(m); } } all_.push(...t.pieces);
  { const f=use('far'); look.far?.(f,map); all_.push(...f.pieces); } G.add(...draw(all_.filter(p => !p.floor)),...draw(all_.filter(p => p.floor)));
  const T_=use('moves'), moving=(at, fn) => { const g=new T.Group(); g.add(...draw(T_.apart(fn))); for (const m of g.children) { m.position.set(0,0,0); m.matrixAutoUpdate=true; } g.position.set(...at); g.userData.moves=true; G.add(g); return g; }, on=(x, z, up=0) => [x,L.ground(x,z)+up,z]; // userData.moves: the camera asks where it is now; userData.air: the camera goes through it
  const more=map.areas.flatMap(({ F, P }) => { const own=inside(T_,F); return (P.moves?.(own,P.v)||[]).map(({ at:[x,up,z], parts, frame }) => { const [X,Z]=F.put(x,z), g=moving([X,F.up(up),Z],parts); g.rotation.order='YXZ'; g.rotation.y=-F.yaw(0)*D; return { g, frame }; }); });
  const dust=L.SHOT?[...Array(14)].map(() => { const m=new T.Mesh(new T.OctahedronGeometry(1,1),new T.MeshBasicMaterial({ color:look.dust[0], transparent:true, opacity:.85 })); m.visible=false; m.userData.air=true; G.add(m); return m; }):[];
  const dome=buildArena({ ...sky, pieces:[] },ramp).children[0]; dome.scale.setScalar(3); dome.userData.air=true; G.add(dome); let time=20;
  const frame=(dt, cam, fired, now) => { time+=dt; dome.position.copy(cam); for (const m of more) m.frame?.(m.g,now,dt,fired,time);
    const u=!dust.length||now.ride<L.SHOT.load?1:(now.ride-L.SHOT.load)/1.4; dust.forEach((m,i) => { m.visible=u<1; if (u>=1) return; const [dx,dy,dz]=L.SHOT.mouth, q=i*2.4, l=(1+i%5)*(1-(1-u)**3), w=.5+(i%3)*.5; m.position.set(dx-1.5+l,dy-3+l*.7+Math.cos(q)*w,dz+Math.sin(q)*w); m.scale.setScalar((.22+(i%4)*.1)*(1-u)*(1+l*.4)); }); };
  return { group:G, frame, haze:look.haze, floor:look.floor, t:T_, use, toon, moving, on, draw }; }
