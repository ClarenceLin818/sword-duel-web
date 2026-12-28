// Draws Orc Canyon: the land, the Troll den, everything that stands there, and The Bonepit. The rules know nothing of this but what tools/canyon-objects.mjs takes from it, so run that after changing what stands there.
// Pieces use the arenas' own format (centimetres, z up), so that Unreal can get them the same way as the other maps.
import * as T from 'three';
import { buildArena } from './arena.js';
import * as L from './canyon-map.js';
const { ground, noise, floorAt }=L, D=Math.PI/180;
const C={ path:'#C08153', pad:'#B9774C', ring:'#96593A', ledge:'#A4694A', run:'#A86C49', bank:'#8A5239', top:'#8E5138', top2:'#985A3E', dry:'#A5834F', bands:['#8A4835','#753E30','#9A5539','#683629'], low:'#C98A62', caveFloor:'#6E4A40', cave:'#6B4640', cave2:'#5B3B39' };
let s0=11; const R=() => { s0=Math.imul(s0^s0>>>15,1|s0)+0x6D2B79F5|0; return ((s0^s0>>>14)>>>0)/4294967296; }, rr=(a,b) => a+(b-a)*R(), pick=a => a[R()*a.length|0];

function flat(tris, mat) { // tris: [a, b, c, colour]
  const pos=[], col=[], k=new T.Color(), cache={}; for (const [a,b,c,h,j=0] of tris) { pos.push(...a,...b,...c); k.copy(cache[h]??=new T.Color(h)).multiplyScalar(1+j); for (let i=0;i<3;i++) col.push(k.r,k.g,k.b); }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('color',new T.Float32BufferAttribute(col,3)); g.computeVertexNormals(); const m=new T.Mesh(g,mat); m.receiveShadow=true; return m; }

// pit: the layout of The Bonepit. Without a ramp nothing is drawn, and what comes back is every piece, and solid: [x, z, radius, height] of everything that stands in the way.
export function buildCanyon(pit, ramp) { L.survey();
  const G=new T.Group(), toon=o => new T.MeshToonMaterial({ gradientMap:ramp, vertexColors:true, ...o }), solid=[];
  // ---------- land ----------
  const land=[], strata=y => C.bands[(((Math.floor(y/1.45)%4)+4)%4)];
  for (const t of L.TRI) { const [a,b,c]=t.map(i => L.V[i]); if (Math.max(a[1],b[1],c[1])<=L.LOW+.01) continue; const x=(a[0]+b[0]+c[0])/3, z=(a[2]+b[2]+c[2])/3, y=(a[1]+b[1]+c[1])/3; if (Math.hypot(x-L.BOSS.at[0],z)<19.5) continue;
    const ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2], vx=c[0]-a[0], vy=c[1]-a[1], vz=c[2]-a[2], nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx, up=Math.abs(ny)/Math.hypot(nx,ny,nz), n=noise(x/3.3,z/3.3), F=x<232?floorAt(x,z):{ d:9 }; let col;
    if (F.d<.5) { const fire=Math.min(...L.FIRES.map(f => Math.hypot(x-f.at[0],z-f.at[1]))); col=F.kind==='den'?C.caveFloor:F.kind==='ledge'?C.ledge:F.kind==='run'?C.run:fire>2.4&&fire<4.2?C.ring:F.kind==='main'&&F.d<-.8+(n-.5)?C.path:C.pad; if (F.d>-.7+(n-.5)*.9&&F.kind!=='ledge'&&F.kind!=='den') col=C.bank; }
    else col=up<.80?strata(y+(noise(x/11,z/11)-.5)*2.2):n>.66?C.dry:n>.36?C.top:C.top2;
    land.push([a,b,c,col,(R()-.5)*.06]); }
  const ground0=flat(land,toon({})); ground0.castShadow=true; G.add(ground0);
  { const p=[]; for (let i=0;i<48;i++) { const q=(k,r) => [140+Math.cos(k*Math.PI/24)*r,L.LOW,Math.sin(k*Math.PI/24)*r]; p.push([[140,L.LOW,0],q(i+1,1100),q(i,1100),C.low]); } const m=flat(p,toon({})); G.add(m); }

  // ---------- the den ----------
  const N=80, stone=toon({ side:T.DoubleSide }), outer=[], inner=[], [cx,cz]=L.CAVE.mid, door=L.CAVE.door, F=L.CAVE.floor;
  const wrap=a => ((a+Math.PI/2)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI/2, A=[...[...Array(N)].map((_,i) => i/N*2*Math.PI-Math.PI/2),...[...Array(13)].map((_,i) => wrap(door.a+door.half*(i-6)/6))].sort((a,b) => a-b).filter((a,i,q) => !i||a-q[i-1]>.004);
  const rows=A.map((a,i) => { const e=L.caveEdge(a), P=(r,y) => [cx+Math.cos(a)*r,y,cz+Math.sin(a)*r], out=ground(cx+Math.cos(a)*(e+.6),cz+Math.sin(a)*(e+.6)), lift=L.lintel(a), base=Math.min(out,F+5), w=k => 1+(noise(i*.45+k*5,k*3)-.5)*.13;
    const o=[[1.02,lift>0?F+lift:base-1.4]]; for (const [k,h] of [[.99,.20],[.93,.42],[.82,.63],[.64,.81],[.40,.94],[.14,1]]) o.push([k*w(k),Math.max(o.at(-1)[1]+.05,base+(L.CAVE.top-base)*h)]);
    const r0=e-L.CAVE.wall, inn=[[1,F+(lift||-.6)]]; for (const k of [.97,.86,.68,.42,.12]) inn.push([k*(1+(noise(i*.9,k*9)-.5)*.05),Math.max(F+lift,F+L.ceiling(k)+(noise(i*.6,k*7+3)-.5)*.6)]);
    return { o:o.map(([k,y]) => P(k*e,y)), n:inn.map(([k,y]) => P(k*r0,y)) }; });
  const quad=(list, a, b, c, d, col) => { const j=(R()-.5)*.09; list.push([a,b,c,col,j],[a,c,d,col,j+(R()-.5)*.04]); };
  rows.forEach((r,i) => { const s=rows[(i+1)%rows.length]; for (let k=1;k<r.o.length;k++) quad(outer,r.o[k-1],r.o[k],s.o[k],s.o[k-1],k>=5?C.top:strata(r.o[k][1])); for (let k=1;k<r.n.length;k++) quad(inner,r.n[k-1],s.n[k-1],s.n[k],r.n[k],k%2?C.cave:C.cave2); quad(outer,r.o[0],s.o[0],s.n[0],r.n[0],C.bands[1]); });
  const tip=y => [cx,y,cz]; rows.forEach((r,i) => { const s=rows[(i+1)%rows.length]; outer.push([r.o.at(-1),tip(L.CAVE.top+.1),s.o.at(-1),C.top2,0]); inner.push([r.n.at(-1),s.n.at(-1),tip(F+L.CAVE.high),C.cave2,0]); });
  for (const l of [outer,inner]) { const m=flat(l,stone); m.castShadow=true; G.add(m); }

  // ---------- pieces ----------
  const M={ ...pit.materials, brass:{ hex:'#E9B44C' }, rockA:{ hex:'#8A4835' }, rockB:{ hex:'#753E30' }, rockC:{ hex:'#5F3A38' }, hide:{ hex:'#C49A6A' }, hide2:{ hex:'#A87B50' }, rope:{ hex:'#D3B27E' }, straw:{ hex:'#D9A94E' }, sage:{ hex:'#8C8A4C' }, sage2:{ hex:'#6F7344' }, ash:{ hex:'#4A3B3C' }, smoke:{ hex:'#8E6E6C', unlit:true }, dead:{ hex:'#7C5A48' }, mesa:{ hex:'#C27E5C', unlit:true }, mesa2:{ hex:'#D08E68', unlit:true }, spark:{ hex:'#FFD45A', unlit:true }, dark:{ hex:'#33222A' } };
  let P=[]; const add=(shape, [x,y,z], [pitch,yaw,roll], [sx,sy,sz], material, o={}) => P.push({ shape, sides:8, location:{ x:x*100, y:z*100, z:y*100 }, rotation:{ pitch, yaw, roll }, size:{ x:sx*100, y:sy*100, z:sz*100 }, material, visible:true, castShadow:true, ...o }); // place and size in metres, y up
  const on=(x, z, dy=0) => [x,ground(x,z)+dy,z];
  // A thing of its own: pieces given as [ahead, up, to the right], turned by yaw degrees.
  const thing=([x,y,z], yaw) => { const c=Math.cos(yaw*D), s=Math.sin(yaw*D); return (shape, [f,u,r], [p,w,l], size, mat, o) => add(shape,[x+f*c-r*s,y+u,z+f*s+r*c],[p,yaw+w,l],size,mat,o); };
  const block=(x, z, r, h=2) => solid.push([x,z,r,h]);
  // A beam between two places
  const beam=(a, b, w, mat, o={}) => { const d=b.map((v,i) => v-a[i]), l=Math.hypot(...d); add('box',a.map((v,i) => v+d[i]/2),[Math.asin(d[1]/l)/D,Math.atan2(d[2],d[0])/D,0],[l,w,w],mat,o); };
  const flames=([x,y,z], k) => { const p=R(), mo=q => ({ sides:5, castShadow:false, motion:{ kind:'flame', phase:(p+q)%1, base:y*100 } }); for (const [f,r,w,h,m,q] of [[0,0,.70,1.35,'flame',0],[-.1,.12,.42,.95,'flameCore',.3],[.18,-.2,.44,.9,'flame',.6]]) add('cone',[x+f*k,y+h*k/2,z+r*k],[0,q*90,0],[w*k,w*k,h*k],m,mo(q)); };
  function fire([x,y,z], k) {
    add('cylinder',[x,y+.04,z],[0,0,0],[1.7*k,1.7*k,.12],'ash'); for (let i=0;i<10;i++) add('box',[x+Math.cos(i*36*D)*.85*k,y+.14*k,z+Math.sin(i*36*D)*.85*k],[0,i*36+rr(-9,9),0],[.34*k,.44*k,rr(.3,.46)*k],i%3?'rockC':'rockB');
    for (let i=0;i<6;i++) add('box',[x+Math.cos(i*60*D)*.3*k,y+.34*k,z+Math.sin(i*60*D)*.3*k],[-50,i*60,0],[1.15*k,.2*k,.2*k],i%2?'log':'logDark'); flames([x,y+.2*k,z],1.25*k); flames([x+.2*k,y+.15*k,z-.25*k],.8*k); block(x,z,.9*k,.4); }
  const torch=(x, z, h=2.5) => { const [,y]=on(x,z); add('cylinder',[x,y+h/2-.3,z],[0,R()*60,0],[.24,.24,h+.6],'log',{ sides:6, top:.8 }); add('cylinder',[x,y+h+.1,z],[0,0,0],[.56,.56,.42],'iron',{ sides:6, top:1.25 }); flames([x,y+h+.25,z],.72); };
  // Torches and the like stand just beside the way: goes from a point on it to the side until the way ends.
  const beside=(x, z, dx, dz, m=.25) => { const l=Math.hypot(dx,dz); for (let i=0;i<60;i++) { if (floorAt(x,z).d>m) break; x+=dx/l*.15; z+=dz/l*.15; } return [x,z]; };
  function skull(t, [f,u,r], q, w=0) { t('box',[f,u,r],[0,w,0],[q*.9,q,q*.72],'bone'); t('box',[f+q*.12,u-q*.5,r],[0,w,0],[q*.66,q*.6,q*.34],'bone'); for (const e of [-1,1]) { t('box',[f+q*.46,u-q*.02,r+e*q*.24],[0,w,0],[q*.06,q*.24,q*.26],'ink',{ castShadow:false }); t('cone',[f+q*.44,u-q*.16,r+e*q*.5],[0,w,e*24],[q*.3,q*.3,q*1.05],'tusk',{ sides:5 }); } } // looks ahead
  const pike=(x, z, yaw, h=3, q=.62) => { const p=on(x,z), t=thing(p,yaw); t('cylinder',[0,h/2-.3,0],[rr(-3,3),0,rr(-3,3)],[.22,.22,h+.6],'log',{ sides:6, top:.6 }); skull(t,[0,h+q*.3,0],q); };
  // A pair of great tusks with a red banner between them, over a way that goes towards yaw
  function gate(x, z, yaw, half, h, banner=true) { const y=ground(x,z), t=thing([x,y,z],yaw); for (const e of [-1,1]) { const c=half+.55; t('cylinder',[0,h*.32-.4,e*c],[0,0,e*8],[1.1,1.1,h*.68+.8],'bone',{ sides:6, top:.72 }); t('cone',[0,h*.86,e*(c-.72*h*.17)],[0,0,-e*36],[.8,.8,h*.52],'bone',{ sides:6 }); t('cylinder',[0,.1,e*c],[0,0,0],[1.6,1.6,.9],'rockC',{ sides:7, top:.8 }); }
    if (banner) { const b=h*.70; t('box',[0,b+.75,0],[0,0,0],[.2,2*half+1.4,.24],'log'); t('box',[0,b-.1,0],[0,0,0],[.08,Math.min(2.4,half),1.6],'clothA'); for (const [r,l] of [[-.36,.8],[0,1.1],[.36,.8]]) for (const e of [-1,1]) t('box',[e*.05,b-.1,r],[0,0,10],[.03,.16,l],'bone',{ castShadow:false }); } }
  const banner=(x, z, yaw, h=5) => { const t=thing(on(x,z),yaw); t('cylinder',[0,h/2-.3,0],[0,0,0],[.26,.26,h+.6],'log',{ sides:6, top:.7 }); t('box',[.1,h-.25,0],[0,0,0],[.16,1.7,.16],'logDark'); t('box',[.12,h-1.45,0],[0,0,0],[.07,1.3,2.2],'clothA'); for (const [r,l] of [[-.3,.7],[0,1.0],[.3,.7]]) t('box',[.18,h-1.4,r],[0,0,12],[.03,.14,l],'bone',{ castShadow:false }); skull(t,[0,h+.2,0],.5); };
  const rock=(x, z, w, h=w*rr(.7,1), m=pick(['rockA','rockB','rockC']), stop=true) => { const p=on(x,z); add('cylinder',[p[0],p[1]+h*.42,p[2]],[rr(-6,6),rr(0,90),0],[w*1.2,w,h*1.15],m,{ sides:6, top:rr(.55,.75) }); if (stop) block(x,z,w*.52,h); };
  const boulder=(x, z, w=2, h=2.6) => { rock(x,z,w,h,'rockA'); rock(x+w*.42,z+w*.3,w*.6,h*.5,'rockB',false); };
  // Round hide huts with a low, flat topped roof: pointed ones were taken out of the pit.
  function hut(x, z, yaw, r=2.2) { const t=thing(on(x,z),yaw), h=r*.95; t('cylinder',[0,h/2-.2,0],[0,0,0],[2*r,2*r,h+.4],'hide2',{ sides:10, top:.93 }); t('cylinder',[0,h+.32,0],[0,18,0],[2.25*r,2.25*r,.75],'hide',{ sides:10, top:.72 }); t('cylinder',[0,h+.95,0],[0,18,0],[1.62*r,1.62*r,.6],'hide2',{ sides:10, top:.5 }); t('cylinder',[0,h+1.3,0],[0,0,0],[.7,.7,.25],'dark',{ sides:8 });
    t('box',[r*.95,h*.40,0],[-4,0,0],[.25,1.15,h*.86],'dark'); for (const e of [-1,1]) { t('box',[r*1.0,h*.42,e*.68],[0,0,0],[.26,.24,h*.95],'log'); t('cone',[r*1.08,h*.95,e*.8],[0,0,e*30],[.2,.2,.9],'tusk',{ sides:5 }); } for (let i=0;i<5;i++) { const a=(60+i*60)*D; t('box',[Math.cos(a)*r*.96,h/2,Math.sin(a)*r*.96],[0,60+i*60,0],[.16,.2,h],'log'); } block(x,z,r*1.02,h+1); }
  function rack(x, z, yaw, kind='hide') { const t=thing(on(x,z),yaw); for (const e of [-1,1]) { t('box',[0,1.15,e*1.25],[14,0,0],[.16,.16,2.7],'log'); t('box',[0,1.15,e*1.25],[-14,0,0],[.16,.16,2.7],'log'); block(x-Math.sin(yaw*D)*e*.8,z+Math.cos(yaw*D)*e*.8,.55,2.3); } t('box',[0,2.3,0],[0,0,0],[.17,3.0,.17],'logDark'); block(x,z,.5,2.3);
    if (kind==='hide') { t('box',[0,1.35,0],[0,0,0],[.09,1.9,1.6],'hide'); t('box',[0,1.45,-.95],[0,0,0],[.08,.5,.5],'hide2'); t('box',[0,1.45,.95],[0,0,0],[.08,.5,.5],'hide2'); t('box',[0,.5,.5],[0,0,0],[.08,.4,.5],'hide2'); }
    else for (let i=0;i<4;i++) { const r=-.95+i*.63; t('box',[.16,1.2,r],[-6,0,0],[.09,.09,2.1],'log'); if (i%2) { t('box',[.05,2.0,r],[0,0,0],[.09,.75,.5],'steel'); } else { t('box',[.05,2.05,r],[0,0,0],[.34,.5,.34],'iron'); } } }
  const logs=(x, z, yaw) => { const t=thing(on(x,z),yaw); for (const [u,f] of [[.32,-.68],[.32,0],[.32,.68],[.9,-.34],[.9,.34],[1.48,0]]) { t('cylinder',[f,u,0],[0,0,90],[.66,.66,3+f*.3],u>1?'log':'logDark',{ sides:7 }); for (const e of [-1,1]) t('cylinder',[f,u,e*(1.5+f*.15)],[0,0,90],[.5,.5,.06],'hide',{ sides:7, castShadow:false }); } for (const e of [-1.2,-.4,.4,1.2]) block(x-Math.sin(yaw*D)*e,z+Math.cos(yaw*D)*e,.8,1.8); };
  const post=(x, z, yaw) => { const t=thing(on(x,z),yaw); t('cylinder',[0,1.1,0],[0,0,0],[.5,.5,2.6],'log',{ sides:7 }); t('box',[0,1.55,0],[0,0,0],[.26,1.7,.26],'logDark'); t('cylinder',[0,1.2,0],[0,0,0],[.74,.74,.9],'straw',{ sides:8 }); t('box',[.2,1.35,.05],[0,0,40],[.5,.1,.7],'dark'); skull(t,[0,2.65,0],.5); block(x,z,.4,2); };
  const crate=(x, z, w=.9, yaw=rr(0,90)) => { const t=thing(on(x,z),yaw); t('box',[0,w/2,0],[0,0,0],[w,w,w],'plank'); for (const u of [.12,.88]) t('box',[0,w*u,0],[0,0,0],[w*1.06,w*1.06,w*.14],'logDark'); block(x,z,w*.6,w); };
  const barrel=(x, z) => { const t=thing(on(x,z),rr(0,60)); t('cylinder',[0,.55,0],[0,0,0],[.85,.85,1.1],'plank',{ sides:9 }); for (const u of [.25,.85]) t('cylinder',[0,u,0],[0,0,0],[.92,.92,.12],'iron',{ sides:9 }); block(x,z,.46,1.1); };
  const bones=(x, z) => { const [,y]=on(x,z); for (let i=0;i<4;i++) add('box',[x+rr(-.4,.4),y+.08,z+rr(-.4,.4)],[rr(-8,8),rr(0,180),0],[rr(.5,.9),.13,.13],'bone'); const t=thing([x,y,z],rr(0,360)); skull(t,[0,.3,0],.42); };
  // Half of a great rib cage over the way
  function ribs(x, z, yaw, n, half, h) { const t=thing(on(x,z),yaw); for (let i=0;i<n;i++) { const f=(i-(n-1)/2)*2.1, k=1-.10*Math.abs(i-(n-1)/2); for (const e of [-1,1]) { let p=[f,-.6,e*half*1.02]; for (const [u,r,w] of [[h*.42*k,1.10,.62],[h*.80*k,.86,.52],[h*1.0*k,.42,.40],[h*1.03*k,.06,.26]]) { const q=[f+.12*u,u,e*half*r], d=q.map((v,j) => v-p[j]), l=Math.hypot(...d); t('box',p.map((v,j) => v+d[j]/2),[0,0,Math.atan2(d[2],d[1])/D],[w*.8,w,l+.16],'bone'); p=q; } } } }
  function shrub(x, z, k=1) { const [,y]=on(x,z,-.05); for (let i=0;i<4;i++) add('cone',[x+rr(-.25,.25)*k,y+.35*k,z+rr(-.25,.25)*k],[rr(-26,26),rr(0,360),0],[.36*k,.36*k,rr(.6,1)*k],i%2?'sage':'sage2',{ sides:4 }); }
  function dead(x, z, h=4) { const p=on(x,z,-.3), a=rr(0,360), top=[x+Math.cos(a)*.6,p[1]+h,z+Math.sin(a)*.6]; beam(p,top,.38,'dead'); for (let i=0;i<4;i++) { const b=a+i*95, u=.45+i*.14, q=p.map((v,j) => v+(top[j]-v)*u), l=h*.36*(1.2-u*.5); beam(q,[q[0]+Math.cos(b*D)*l,q[1]+l*.8,q[2]+Math.sin(b*D)*l],.2,'dead'); } }

  // ---- camps: palisades behind them, knee-high logs along their edge ----
  const rim=(pad, from, to, h, every=1) => { const [x,z,r]=pad; for (let a=from,i=0;a<to;a+=.82/r/D*every,i++) { const X=x+Math.cos(a*D)*(r+.75), Z=z+Math.sin(a*D)*(r+.75), F0=floorAt(X,Z); if (F0.d<.45) continue; const l=h*rr(.86,1.12), y=pad[3]; add('cylinder',[X,y+l/2-.4,Z],[rr(-3,3),a,rr(-3,3)],[.72,.72,l+.8],i%3?'log':'logDark',{ sides:6 }); add('cone',[X,y+l+.35,Z],[0,a,0],[.70,.70,.7],i%3?'log':'logDark',{ sides:6 }); } };
  const edge=pad => { const [x,z,r,y]=pad; for (let a=0;a<360;a+=360/Math.round(r*2.1)) { const X=x+Math.cos(a*D)*(r+.12), Z=z+Math.sin(a*D)*(r+.12); if ([-1.35,0,1.35].some(e => floorAt(X-Math.sin(a*D)*e,Z+Math.cos(a*D)*e).d<-.2)) continue; add('box',[X,y+.14,Z],[0,a+rr(-3,3),0],[.42,3.0,.42],R()<.5?'log':'plank'); } };
  const pad=(x,z) => L.PADS.find(p => p[0]===x&&p[1]===z), CAMP=pad(70,6), YARD=pad(132,4), WAR=pad(172,0), GATE=pad(205,0), TOTEM=pad(42,-15);
  rim(CAMP,20,160,3.2); rim(CAMP,200,340,3.0); rim(TOTEM,180,360,2.8); rim(YARD,-150,-30,3.4); rim(WAR,-175,-60,3.6); rim(WAR,30,150,3.4); rim(GATE,-160,-25,3.6); rim(GATE,25,160,3.6); for (const p of [CAMP,YARD,WAR,GATE,TOTEM]) edge(p);

  // ---- 1 Dry Ford ----
  ribs(16,0,0,4,5.2,6.4); for (const [x,z,w] of [[-3,-8,2.2],[2,8.5,1.7],[-4,6,1.4]]) rock(x,z,w,undefined,undefined,false); bones(9,-6); bones(2,5.5); skull(thing(on(10.5,6.6),205),[0,.75,0],1.9); block(10.5,6.6,1.2,1.4);
  // ---- 2 sentry: two boulders to hide behind ----
  boulder(19.5,3.6,2.1,2.7); boulder(20.5,-4,2.0,2.6); banner(...beside(26,-6,.2,-1,.5),90,5.2); for (const [x,z] of [[31,7.6],[22,-8]]) bones(x,z);
  // ---- 3 totem ----
  { const [x,z]=[42,-18.6], t=thing(on(x,z),90); t('cylinder',[0,.3,0],[0,0,0],[2.4,2.4,.8],'rockC',{ sides:7, top:.85 }); t('cylinder',[0,3,0],[0,0,0],[.95,.95,5.4],'log',{ sides:7, top:.8 }); for (const [u,q] of [[1.9,1.5],[3.5,1.3],[5.1,1.5]]) skull(t,[.35,u,0],q); t('box',[0,4.4,0],[0,0,0],[.35,3.4,.35],'logDark'); for (const e of [-1,1]) { t('box',[0,3.6,e*1.45],[0,0,0],[.08,.7,1.4],'clothA'); t('cone',[0,6.4,e*.55],[0,0,e*22],[.4,.4,1.7],'tusk',{ sides:5 }); } block(x,z,1.25,5); } boulder(37.6,-12.6,1.7,2.3);
  // ---- 4 crest ----
  { const [x,z]=beside(56,2,0,1,.6); pike(x,z,-60,3.2,.8); const [a,b]=beside(56,-1,0,-1,.6); pike(a,b,60,3.2,.8); } rock(58.6,-1.6,1.5,1.0);
  // ---- 5 skinners' fire ----
  fire(on(70,6),1.15); hut(73.6,12.6,-105,1.9); rack(63.6,11.2,35); rack(66.2,-.4,-20); rack(75.4,-.6,20,'arms'); crate(63.2,8.8,.8); barrel(77.2,11.6);
  // ---- 6 fork ----
  pike(86.6,-4.6,150,3,.7); for (const [x,z,yaw] of [[80.2,-4.4,-90]]) { const t=thing(on(x,z),yaw); t('box',[0,.9,0],[0,0,0],[.18,.18,2],'log'); t('box',[0,1.6,.4],[0,0,8],[.12,1.4,.4],'plank'); }
  // ---- 7 the Gullet ----
  gate(88.2,0,0,3.1,6.6); boulder(91.6,1.4,1.9,2.5); boulder(98.4,-.9,1.9,2.5); boulder(105,1.3,1.8,2.4);
  for (let i=0;i<5;i++) { const t=thing(on(98.4+i*.8,-4.6),90+rr(-5,5)); t('box',[0,.25,0],[0,0,rr(-6,6)],[.2,.24,1.0],'log'); } pike(97.4,-9,130,3,.75);
  // ---- 8 goat ledge: planks to begin with, a rope along the drop ----
  { const W=L.WAYS.find(w => w.kind==='ledge').p; for (let i=0;i<9;i++) { const u=i/8, x=82+u*2.4, z=-4.6-u*4.6, p=on(x,z,.06); add('box',p,[0,-62+rr(-4,4),0],[.42,2.3,.12],i%2?'plank':'log'); }
    let last=null; for (let s=2;s<6;s++) { const [a,b]=[W[s],W[s+1]], l=Math.hypot(b[0]-a[0],b[1]-a[1]), dx=(b[0]-a[0])/l, dz=(b[1]-a[1])/l; for (let u=0;u<l;u+=2.1) { const x=a[0]+dx*u-dz*1.2, z=a[1]+dz*u+dx*1.2, f=floorAt(x,z); if (Math.hypot(x-100,z+7)<2.9||f.d<-.4) { last=null; continue; } const p=on(x,z); add('cylinder',[p[0],p[1]+.5,p[2]],[0,0,0],[.16,.16,1.4],'log',{ sides:5 }); const top=[p[0],p[1]+1,p[2]]; if (last) beam(last,top,.07,'rope'); last=top; } } }
  // ---- 9 den ----
  { const dx=Math.cos(door.a), dz=Math.sin(door.a); for (const e of [-1,1]) { const x=cx+dx*(L.caveEdge(door.a)+.8)-dz*e*2.7, z=cz+dz*(L.caveEdge(door.a)+.8)+dx*e*2.7; pike(x,z,door.a/D,3.4,.9); } for (const e of [-1,1]) { const a=door.a+e*.42, r=L.caveEdge(a)-L.CAVE.wall-.45; torch(cx+Math.cos(a)*r,cz+Math.sin(a)*r,2); }
    for (const [x,z,w,h] of [[114.4,-27.4,1.3,2.6],[118.6,-25.6,1.4,3],[114.6,-32.6,1.3,2.8],[119.4,-29.2,1.1,2.4]]) { const p=on(x,z); add('cone',[x,p[1]+h/2-.1,z],[0,rr(0,60),0],[w*1.25,w*1.25,h+.2],'rockC',{ sides:6 }); add('cone',[x+w*.5,p[1]+h*.25,z+w*.2],[0,20,0],[w*.7,w*.7,h*.55],'rockB',{ sides:5 }); block(x,z,w*.55,h*.7); }
    for (const [x,z,h] of [[112,-29,1.8],[121,-27,2],[123,-34,1.5],[116.5,-34.5,1.7],[127,-28,1.4]]) add('cone',[x,F+L.ceiling(Math.hypot((x-cx)/12,(z-cz)/8.4))-h/2+.4,z],[180,0,0],[.9,.9,h],'rockC',{ sides:5 }); torch(128.4,-32.2,1.9); torch(119.6,-36.6,1.9); bones(116,-30); bones(122.5,-27.6); bones(124,-31.6); }
  for (const { at:[x,z], r, size } of [L.CHEST,L.CHEST2]) block(x,z,r,size[2]); // the chests themselves open, so they are drawn in shotgun.js
  // ---- 10 overlook ----
  { const [x,z]=beside(113,1,0,1,.4); banner(x,z,180,4.6); rock(116.6,-2.9,1,.7); }
  // ---- 11 the Yard ----
  post(127.5,-4.6,70); post(132,-5.6,90); post(136.6,-4.6,110); rack(140.6,-2.6,150,'arms'); logs(125.6,11.2,65); logs(132.4,12.2,90); logs(139,11,110); skull(thing(on(121.6,-1.6),-20),[0,.7,0],1.7); block(121.6,-1.6,1,1.2);
  // ---- 12 switchback ----
  gate(145.6,6,30,3.1,6.2); { const [x,z]=beside(151.6,-10,-1,-.6,.5); pike(x,z,20,3.4,.9); dead(156,2,4.4); }
  // ---- 13 war camp ----
  fire(on(172,0),1.6); hut(164.6,-7.8,40,1.9); hut(170.2,-9.7,80,2.0); hut(175.8,-9.4,100,1.7); rack(162.6,5.4,-12); rack(172,10.6,-90,'arms'); crate(176.6,9.6); crate(177.7,9,.75); barrel(175.4,10.6); banner(161.2,-1.6-3,0,5.4); barrel(180.4,7);
  { const B=L.PLATFORM, [a,b]=B.x, [c,d]=B.z, y=17, h=B.up; for (const x of [a+.25,b-.25]) for (const z of [c+.25,d-.25]) { add('cylinder',[x,y+h/2+.45,z],[0,0,0],[.46,.46,h+1.7],'log',{ sides:6 }); add('cone',[x,y+h+1.5,z],[0,0,0],[.44,.44,.5],'log',{ sides:6 }); } for (let i=0;i<7;i++) add('box',[a+.3+i*(b-a-.6)/6,y+h-.09,(c+d)/2],[0,0,0],[.52,d-c,.16],i%2?'plank':'log'); for (const u of [1,-1]) beam([a+.2,y+(u>0?.2:h-.3),d-.2],[b-.2,y+(u>0?h-.3:.2),d-.2],.2,'logDark'); beam([a+.2,y+.2,c+.3],[a+.2,y+h-.3,d-.3],.2,'logDark'); beam([b-.2,y+.2,c+.3],[b-.2,y+h-.3,d-.3],.2,'logDark'); add('box',[(a+b)/2,y+h+.75,d-.25],[0,0,0],[b-a,.18,.24],'log'); add('box',[a+.25,y+h+.75,(c+d)/2],[0,90,0],[d-c,.18,.24],'log'); add('box',[b-.25,y+h+.75,(c+d)/2],[0,90,0],[d-c,.18,.24],'log');
    const l=c-B.ramp, n=12; for (let i=0;i<n;i++) add('box',[(a+b)/2,y+h*(i+.5)/n-.08,B.ramp+l*(i+.5)/n],[0,90,0],[l/n+.06,b-a-1.3,.18],i%2?'plank':'log'); for (const e of [a+.7,b-.7]) { beam([e,y-.1,B.ramp],[e,y+h-.1,c],.24,'logDark'); } for (const z of [c+1,d-1]) { solid.push([a-.1,z,.3,3],[b+.1,z,.3,3]); } for (const x of [a+.5,a+1.5,b-1.5,b-.5]) solid.push([x,d+.1,.3,3]); }
  // the lever of the shortcut stands beside its upper gate; its arm is in the part that moves
  { const [x,z]=L.LEVER.at, p=on(x,z); add('box',[x,p[1]+.35,z],[0,-35,0],[.9,.6,.8],'logDark'); add('box',[x,p[1]+.72,z],[0,-35,0],[.7,.3,.12],'iron'); block(x,z,.4,.7); }
  // ---- 14 the secret ledge ----
  for (const [x,z] of [[178.4,-15],[181.6,-15.4]]) bones(x,z); pike(187,-19.4,150,2.6,.7);
  // ---- 15 Tusk Stair ----
  for (let i=0;i<9;i++) { const x=185.4+i*1.2, y=ground(x,0); add('box',[x,y-.05,0],[0,0,0],[.5,7.4,.42],i%2?'log':'plank'); } gate(186.6,0,0,4.2,7.6); gate(191,0,0,4.2,7.6); gate(195.4,0,0,4.2,7.6);
  // ---- 16 and 17 gate terrace, with the catapult ----
  crate(204.5,7,1.1,12); crate(204.3,9.6,.9); barrel(202.6,10); rack(197.6,8,-35,'arms'); hut(202.6,-8.8,75,1.9); banner(210.8,-10.8,160,6); banner(210.8,10.8,200,6); logs(209.4,8.6,120);
  { const y=ground(214,0), t=thing([213.4,y,0],0); for (const e of [-1,1]) { t('box',[0,.75,e*1.25],[0,0,0],[5.2,.42,.5],'log'); for (const f of [-1.9,1.9]) { t('cylinder',[f,.7,e*1.72],[0,0,90],[1.5,1.5,.34],'plank',{ sides:10 }); t('cylinder',[f,.7,e*1.80],[0,0,90],[.5,.5,.36],'iron',{ sides:8 }); } t('box',[.5,2.0,e*1.15],[0,0,0],[.5,.42,2.9],'logDark'); t('box',[-.7,1.9,e*1.15],[-44,0,0],[.36,.32,3.1],'log'); t('cone',[2.9,1.1,e*1.25],[-70,0,0],[.5,.5,1.9],'tusk',{ sides:6 }); } for (const f of [-2.3,0,2.3]) t('box',[f,.75,0],[0,0,0],[.4,2.5,.4],'logDark'); t('box',[.5,3.4,0],[0,0,0],[.56,2.9,.5],'log'); skull(t,[.95,3.5,0],.95); t('cylinder',[.5,2.1,0],[0,0,90],[.4,.4,2.3],'iron',{ sides:8 }); block(213.4,-1.3,.9,1.2); block(213.4,1.3,.9,1.2); block(215.2,0,1.2,3); block(213.2,0,.8,2.5); block(211.6,-1.4,.7,1.2); block(211.6,1.4,.7,1.2); }

  // ---- torches in pairs along the main way only ----
  for (const [x,z,dx,dz] of [[34.6,0,0,1],[48,0,0,1],[62,2,-.3,1],[86.4,0,0,1],[94.6,0,0,1],[102,0,0,1],[109,0,0,1],[118.6,.8,-.4,1],[147.4,7,-.5,1],[151,-3,1,.2],[160,-7,.7,1],[199,0,0,1]]) for (const e of [-1,1]) { const [a,b]=beside(x,z,dx*e,dz*e,.32); if (Math.hypot(a-x,b-z)<7.5) torch(a,b); } torch(214.6,-6.2); torch(214.6,6.2); torch(161,4.6); torch(183.4,5.9);
  // ---- loose things on the walls and beside the ways ----
  const free=(x, z, m) => { const f=floorAt(x,z), c=L.caveAt(x,z); return f.d>m&&L.shore(x,z)>4.5&&c.r>c.edge+1; }, drop=(n, m, f) => { for (let i=0,t=0;i<n&&t<n*40;t++) { const x=rr(-6,214), z=rr(-46,34); if (free(x,z,m)) { f(x,z,i); i++; } } };
  drop(70,2.4,(x,z) => rock(x,z,rr(.6,1.9),undefined,undefined,false)); drop(120,1.2,(x,z) => shrub(x,z,rr(.7,1.3))); drop(16,4,(x,z) => dead(x,z,rr(2.6,4.4))); drop(18,1,(x,z) => bones(x,z)); drop(22,3,(x,z,i) => pike(x,z,rr(0,360),rr(2.2,3.6),.7));
  for (let i=0;i<150;i++) { const x=rr(-2,214), z=rr(-24,28), f=floorAt(x,z); if (f.d<-.4&&f.d>-1.6&&x<215) { const p=on(x,z); add('box',[x,p[1]+.05,z],[0,rr(0,90),0],[rr(.18,.4),rr(.18,.34),.16],pick(['rockA','rockB','bank']),{ castShadow:false }); } } M.bank={ hex:C.bank };
  // ---- far mesas on the plain, and the rubble at the foot of the rock ----
  for (const [x,z,r,h,m] of [[60,-260,38,46,'mesa2'],[210,-300,52,60,'mesa2'],[400,-190,40,54,'mesa'],[470,60,48,62,'mesa2'],[330,250,42,44,'mesa'],[120,280,50,50,'mesa2'],[-120,190,40,42,'mesa'],[-190,-60,46,56,'mesa2'],[-60,-220,30,36,'mesa']]) { add('cylinder',[x,L.LOW+h*.22,z],[0,x%50,0],[r*2.7,r*2.5,h*.44],m,{ sides:9, top:.82, castShadow:false }); add('cylinder',[x,L.LOW+h*.68,z],[0,x%70,0],[r*2,r*1.8,h*.62],m,{ sides:8, top:.84, castShadow:false }); }
  if (!ramp) return { pieces:P, solid };
  const OFF={ uClear:{ value:new T.Vector4(0,0,0,0) }, uSee:{ value:new T.Vector4(0,0,0,0) } }; G.add(...pieces({ ...pit, materials:M, pieces:P },ramp,OFF)); // a post or a wall between the camera and the player isn't drawn there

  // ---------- what moves: the gates, the lever and the catapult's arm ----------
  const moving=(at, fn) => { const keep=P, g=new T.Group(); P=[]; fn(); g.add(...pieces({ ...pit, materials:M, pieces:P },ramp,OFF)); for (const m of g.children) { m.position.set(0,0,0); m.matrixAutoUpdate=true; } P=keep; g.position.set(...at); G.add(g); return g; };
  const gates=L.GATES.map(({ at:[x,z], dir:[u,w] }) => moving(on(x,z),() => { const t=thing([0,0,0],Math.atan2(w,u)/D); for (let i=0;i<8;i++) { const r=-2.1+i*.6; t('cylinder',[0,1.6,r],[0,0,0],[.52,.52,3.8],i%2?'log':'logDark',{ sides:6 }); t('cone',[0,3.75,r],[0,0,0],[.5,.5,.6],i%2?'log':'logDark',{ sides:6 }); } for (const y of [.9,2.5]) t('box',[-.3,y,0],[0,0,0],[.2,4.7,.36],'iron'); skull(t,[.42,2.3,0],.95); const b=thing([0,0,0],Math.atan2(w,u)/D+180); skull(b,[.42,2.3,0],.95); }));
  L.GATES.forEach(({ at:[x,z], dir:[u,w] },i) => { const keep=P; P=[]; const t=thing(on(x,z),Math.atan2(w,u)/D); for (const e of [-1,1]) { t('cylinder',[0,2.1,e*2.75],[0,0,0],[.9,.9,5],'log',{ sides:7 }); t('cone',[0,5,e*2.75],[0,0,0],[.9,.9,.9],'log',{ sides:7 }); } t('box',[0,4.3,0],[0,0,0],[.5,6.2,.5],'logDark'); G.add(...pieces({ ...pit, materials:M, pieces:P },ramp,OFF)); P=keep; });
  const lever=moving([L.LEVER.at[0],ground(...L.LEVER.at)+.7,L.LEVER.at[1]],() => { add('box',[0,.65,0],[0,0,0],[.14,.14,1.4],'log'); add('box',[0,1.4,0],[0,0,0],[.26,.26,.3],'clothA'); });
  const arm=moving([213.9,ground(214,0)+2.1,0],() => { add('box',[-1.6,0,0],[0,0,0],[5.4,.36,.42],'log'); add('cylinder',[-4.4,.14,0],[0,0,0],[1.9,1.9,.44],'plank',{ sides:9, top:1.15 }); add('cylinder',[-4.4,.30,0],[0,0,0],[1.6,1.6,.16],'dark',{ sides:9 }); add('box',[1.3,-.1,0],[0,0,0],[1.1,1.3,1.1],'rockC'); });

  // ---------- The Bonepit ----------
  const uEye={ value:new T.Vector3() }, MID={ value:new T.Vector3(L.BOSS.at[0],L.BOSS.up,L.BOSS.at[1]) }, I=new T.Group(), J={ ...pit, fog:{ ...pit.fog, fogDensity:0 } }, part=f => pieces({ ...J, pieces:pit.pieces.filter(p => p.visible&&f(p)) },ramp,{ uEye, uMid:MID }), crowd=new T.Group(); I.add(...part(p => !p.crowd)); crowd.add(...part(p => p.crowd)); I.add(crowd); I.position.set(L.BOSS.at[0],L.BOSS.up,L.BOSS.at[1]); G.add(I);
  // What shows from far away where the pit is: tall standards and smoke. They stand outside the palisade and go away once the player has been thrown in.
  const sign=(() => { const keep=P; P=[]; for (const [a,h] of [[158,17],[202,17],[128,14],[232,14]]) { const x=266+Math.cos(a*D)*21, z=Math.sin(a*D)*21, t=thing([x,L.BOSS.up-1,z],180); t('cylinder',[0,h/2,0],[0,0,0],[.55,.55,h],'log',{ sides:6, top:.7 }); t('box',[.2,h-.4,0],[0,0,0],[.3,4.4,.3],'logDark'); t('box',[.25,h-3.2,0],[0,0,0],[.12,3.4,5.2],'clothA'); for (const [r,l] of [[-.8,2],[0,2.8],[.8,2]]) t('box',[.36,h-3,r],[0,0,12],[.05,.34,l],'bone',{ castShadow:false }); skull(t,[0,h+.6,0],1.5); } const g=new T.Group(); g.add(...pieces({ ...pit, materials:M, pieces:P },ramp,OFF)); P=keep; G.add(g); return g; })();
  const puffs=[]; for (const [x,z,k] of [[262,-9,1.2],[272,10,1]]) for (let i=0;i<7;i++) { const m=new T.Mesh(new T.OctahedronGeometry(1,1),new T.MeshBasicMaterial({ color:i%2?'#93716E':'#A47F78', transparent:true, opacity:.8 })); m.userData={ x, z, k, i }; sign.add(m); puffs.push(m); }
  const smoke=t => { for (const m of puffs) { const { x, z, k, i }=m.userData, u=(t*.035+i/7)%1; m.position.set(x+u*9*k+Math.sin(i*2+t*.2),L.BOSS.up+7+u*34*k,z+u*4); m.scale.setScalar((1+u*5.5)*k); m.material.opacity=.75*Math.min(1,u*8)*(1-u); m.rotation.y=i+t*.05; } };
  // dt: 0 while nothing may move. cam: where the camera is. now: { x, y, z, top, lever, ride }: where the player is, whether they are in the pit, seconds since the lever was pulled, or -1, and seconds since somebody climbed into the catapult, or -1.
  const sky=buildArena({ ...pit, pieces:[] },ramp).children[0]; sky.scale.setScalar(3); G.add(sky); const ease=x => { x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); }, shutAt=gates.map(g => g.position.y);
  const dust=[...Array(16)].map((_,i) => { const m=new T.Mesh(new T.OctahedronGeometry(1,0),new T.MeshToonMaterial({ gradientMap:ramp, color:i%4?'#D9A57C':'#B9774C' })); m.visible=false; G.add(m); return m; });
  let time=20; smoke(time);
  const frame=(dt, cam, fired, now) => {
    OFF.uSee.value.set(now.x,now.y+1.35,now.z,now.top?0:1.2); if (dt) { time+=dt; if (sign.visible) smoke(time); } sky.position.copy(cam); uEye.value.set(cam.x-L.BOSS.at[0],cam.y-L.BOSS.up,cam.z-L.BOSS.at[1]); crowd.visible=now.x>150; sign.visible=!now.top;
    const o=now.lever<0?0:ease((now.lever-.15)/1.1); gates.forEach((g,i) => { g.position.y=shutAt[i]-o*4.6; g.visible=o<1; }); lever.rotation.z=.7-1.4*(now.lever<0?0:ease(now.lever/.35)); arm.rotation.z=now.ride<0?0:-L.swing(now.ride)*1.75;
    const u=fired<0?1:fired/1.6, [x,y,z]=L.SHOT.mouth; dust.forEach((m,i) => { m.visible=u<1; if (u>=1) return; const q=i*2.4, k=1-(1-u)**3, l=(1+i%5)*k*1.1, w=(.4+(i%3)*.5)*k*1.6; m.position.set(x-1.8+.62*l-.78*Math.cos(q)*w,y-3.2+.78*l+.62*Math.cos(q)*w+u*.8,z+Math.sin(q)*w); m.scale.setScalar((.22+(i%4)*.10)*(1-u)*(1+k)); }); };
  return { group:G, frame, haze:['#F0B98A',45,520], floor:C.bank }; }

// Everything of an arena file but its sky, which stays round the camera.
function pieces(J, ramp, over) { const g=buildArena({ ...J, fog:{ ...J.fog, fogDensity:0 } },ramp,over); return g.children.filter(m => m.renderOrder!==-1); }
