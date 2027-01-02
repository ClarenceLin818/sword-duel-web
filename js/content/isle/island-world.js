// Draws Scout Island: land, sea, cave, everything that stands on it, and Big Toast's island with the whole of Ember Isle. Pieces use the arenas' own format (centimetres, z up).
import * as T from 'three';
import { buildArena } from '../../drawing/arena.js';
import * as L from './island-map.js';
import { FORGET, WORLDS } from '../../definitions/registry.js';
import './island-barriers.js';
import './island-sound.js';
const { K, at, ground, shore, noise }=L, D=Math.PI/180;
const C={ sand:'#E0BC7F', sand2:'#D6AF71', wet:'#B8935F', path:'#CDAA6C', grass:'#64A23E', grass2:'#589637', hill:'#70AC45', rock:'#9C8A86', rock2:'#82727A', deep:'#6E6470', cave:'#91818F', caveFloor:'#95847A', cave2:'#7F7183' };
let s0=7; const R=() => { s0=Math.imul(s0^s0>>>15,1|s0)+0x6D2B79F5|0; return ((s0^s0>>>14)>>>0)/4294967296; }, rr=(a,b) => a+(b-a)*R();

function flat(tris, mat) { // tris: [a, b, c, colour]
  const pos=[], col=[], k=new T.Color(), cache={}; for (const [a,b,c,h,j=0] of tris) { pos.push(...a,...b,...c); k.copy(cache[h]??=new T.Color(h)).multiplyScalar(1+j); for (let i=0;i<3;i++) col.push(k.r,k.g,k.b); }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('color',new T.Float32BufferAttribute(col,3)); g.computeVertexNormals(); const m=new T.Mesh(g,mat); m.receiveShadow=true; return m; }

// ember: the layout of Ember Isle. Comes back with the group, and frame(dt, camera, since), which moves the sea and the sky; since: seconds after the cannon fired.
export function buildIsland(ember, ramp) { L.survey();
  // Its own sea, far islands and clouds are left out, because the level has them already.
  const isle={ ...ember, fog:{ ...ember.fog, fogDensity:0 }, pieces:ember.pieces.filter(p => p.visible&&p.group!=='far'&&!(p.group==='water'&&(p.material==='sea'||p.size.x===7000))) }; s0=7;
  const G=new T.Group(), toon=o => new T.MeshToonMaterial({ gradientMap:ramp, vertexColors:true, ...o });
  // ---------- land ----------
  const land=[]; for (const t of L.TRI) { const [a,b,c]=t.map(i => L.V[i]); if (Math.max(a[1],b[1],c[1])<=-3.2) continue;
    const x=(a[0]+b[0]+c[0])/3, z=(a[2]+b[2]+c[2])/3, y=(a[1]+b[1]+c[1])/3, ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2], vx=c[0]-a[0], vy=c[1]-a[1], vz=c[2]-a[2], nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx, up=Math.abs(ny)/Math.hypot(nx,ny,nz);
    const px=x/K, py=z/K, n=noise(px/22,py/22), way=L.pathDist(px,py), d=shore(x,z), cv=L.caveAt(x,z), j=(R()-.5)*.055; let col;
    if (cv.r<cv.edge+.2) col=C.caveFloor; else if (y<-.05) col=y<-1.2?C.deep:C.wet; else if (y<.22) col=C.wet;
    else if (up<.62) col=n>.5?C.rock:C.rock2; else if (y<2.15+(n-.5)*1.1&&px<330) col=n>.5?C.sand:C.sand2; else if (d<4.5&&y<1.9) col=C.sand;
    else if (way<1.25+(n-.5)*.9) col=C.path; else col=n>.62?C.hill:n>.34?C.grass:C.grass2;
    land.push([a,b,c,col,j]); }
  const ground0=flat(land,toon({})); ground0.castShadow=true; G.add(ground0);

  // ---------- sea ----------
  const sea=new T.Group(), wet=[], q=2.7, seaCol=d => d>-2.2?'#7FD8CB':d>-5.5?'#46BDB6':d>-10?'#2FA3B4':'#1D86AE', isleEdge=(x,z) => L.BOSS.beach-Math.hypot(x-L.BOSS.at[0]*K,z-L.BOSS.at[1]*K);
  const Vx=(i,j) => { const h=(a,b) => { const s=Math.sin(a*127.1+b*311.7)*43758.5453; return s-Math.floor(s)-.5; }; return [(i+h(i,j)*.6)*q,0,(j+h(j+9,i)*.6)*q]; };
  for (let i=-30;i<130;i++) for (let j=-34;j<58;j++) { const x=(i+.5)*q, z=(j+.5)*q, d=Math.max(shore(x,z),isleEdge(x,z)); if (d>6) continue; const col=seaCol(d+(noise(x/5,z/5)-.5)*2); for (const t of (i+j)%2?[[[0,0],[0,1],[1,1]],[[0,0],[1,1],[1,0]]]:[[[0,0],[0,1],[1,0]],[[1,0],[0,1],[1,1]]]) wet.push([...t.map(([a,b]) => Vx(i+a,j+b)),col,(R()-.5)*.03]); }
  sea.add(flat(wet,toon({}))); const wide=[]; for (let i=0;i<40;i++) { const p=(k,r) => [140+Math.cos(k*Math.PI/20)*r,-.35,32+Math.sin(k*Math.PI/20)*r]; wide.push([p(i,80),p(i+1,900),p(i,900),'#1D86AE'],[p(i,80),p(i+1,80),p(i+1,900),'#1D86AE']); } sea.add(flat(wide,toon({})));
  // foam in broken strips along both coasts, two sets that come and go in turn
  const foam=[[],[]]; const strip=(a,b,nx,nz,k) => { const o=rr(.1,.5), w=rr(.35,.8), y=.05; const A=[a[0]+nx*o,y,a[1]+nz*o], B=[b[0]+nx*o,y,b[1]+nz*o], M=[B[0]+nx*w,y,B[2]+nz*w], N=[A[0]+nx*w,y,A[2]+nz*w]; foam[k].push([A,M,B,'#F3FBF6'],[A,N,M,'#F3FBF6']); };
  for (const loop of [L.coast]) loop.forEach((p,i) => { const e=loop[(i+1)%loop.length], len=Math.hypot(e[0]-p[0],e[1]-p[1]), ux=(e[0]-p[0])/len, uz=(e[1]-p[1])/len; let nx=uz, nz=-ux; if (shore((p[0]+e[0])/2+nx*.5,(p[1]+e[1])/2+nz*.5)>0) nx=-nx, nz=-nz;
    for (let t=0;t<len;) { const l=Math.min(rr(1.4,3.4),len-t); if (R()<.8) strip([p[0]+ux*t,p[1]+uz*t],[p[0]+ux*(t+l),p[1]+uz*(t+l)],nx,nz,R()<.5?0:1); t+=l+rr(.2,.9); } });
  const foamy=foam.map(f => { const m=flat(f,new T.MeshBasicMaterial({ vertexColors:true, side:T.DoubleSide, transparent:true })); m.receiveShadow=false; sea.add(m); return m; }); G.add(sea);

  // ---------- cave ----------
  const N=88, stone=toon({ side:T.DoubleSide }), outer=[], inner=[], [cx,cz]=L.CAVE.mid, door=L.CAVE.door;
  const ang=[...Array(N)].map((_,i) => i/N*2*Math.PI-Math.PI/2); for (let i=-6;i<=6;i++) ang.push(((door.a+door.half*i/6+Math.PI/2)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI/2); ang.sort((a,b) => a-b); const A=ang.filter((a,i) => !i||a-ang[i-1]>.004);
  const rows=A.map((a,i) => { const e=L.caveEdge(a), P=(r,y) => [cx+Math.cos(a)*r,y,cz+Math.sin(a)*r], out=ground(...[cx+Math.cos(a)*(e+.6),cz+Math.sin(a)*(e+.6)]), lift=L.lintel(a), F=L.CAVE.floor, base=Math.min(out,F+5), w=k => 1+(noise(i*.45+k*5,k*3)-.5)*.13;
    const o=[[1.02,lift>0?F+lift:base-1.4]]; for (const [k,h] of [[.99,.20],[.93,.42],[.82,.63],[.64,.81],[.40,.94],[.14,1]]) o.push([k*w(k),Math.max(o.at(-1)[1]+.05,base+(L.CAVE.top-base)*h)]);
    const r0=e-L.CAVE.wall, inn=[[1,F+(lift||-.6)]]; for (const k of [.97,.86,.68,.42,.12]) inn.push([k*(1+(noise(i*.9,k*9)-.5)*.05),Math.max(F+lift,F+L.ceiling(k)+(noise(i*.6,k*7+3)-.5)*.6)]);
    return { o:o.map(([k,y]) => P(k*e,y)), n:inn.map(([k,y]) => P(k*r0,y)), lift }; });
  const quad=(list, a, b, c, d, col) => { const j=(R()-.5)*.09; list.push([a,b,c,col,j],[a,c,d,col,j+(R()-.5)*.04]); };
  rows.forEach((r,i) => { const s=rows[(i+1)%rows.length]; for (let k=1;k<r.o.length;k++) { const g=k>=4||(k===3&&noise(i*.35,k)<.6), hue=noise(r.o[k][0]/4,r.o[k][2]/4); quad(outer,r.o[k-1],r.o[k],s.o[k],s.o[k-1],g?(hue>.6?C.hill:hue>.35?C.grass:C.grass2):k%2?C.rock2:C.rock); } for (let k=1;k<r.n.length;k++) quad(inner,r.n[k-1],s.n[k-1],s.n[k],r.n[k],k%2?C.cave:C.cave2); quad(outer,r.o[0],s.o[0],s.n[0],r.n[0],C.rock2); });
  const tip=y => [cx,y,cz]; rows.forEach((r,i) => { const s=rows[(i+1)%rows.length]; outer.push([r.o.at(-1),tip(L.CAVE.top+.1),s.o.at(-1),C.hill,0]); inner.push([r.n.at(-1),s.n.at(-1),tip(L.CAVE.floor+L.CAVE.high),C.cave2,0]); });
  for (const l of [outer,inner]) { const m=flat(l,stone); m.castShadow=true; G.add(m); }

  // ---------- pieces ----------
  const M={ ...isle.materials, iron:{ hex:'#3E3B4C' }, iron2:{ hex:'#5A566B' }, brass:{ hex:'#E9B44C' }, bore:{ hex:'#17141E' }, plate:{ hex:'#A79FA8' }, plate2:{ hex:'#8B838F' }, red:{ hex:'#D8483A' }, crystal:{ hex:'#8FE3E0', unlit:true }, tuft:{ hex:'#7DB94C' }, bone:{ hex:'#EDE3CE' }, bush2:{ hex:'#4C8C42' } }, P=[];
  const add=(shape, [x,y,z], [pitch,yaw,roll], [sx,sy,sz], material, o={}) => P.push({ shape, sides:8, location:{ x:x*100, y:z*100, z:y*100 }, rotation:{ pitch, yaw, roll }, size:{ x:sx*100, y:sy*100, z:sz*100 }, material, visible:true, castShadow:true, ...o }); // place and size in metres, y up
  const px=(a, dy=0) => { const [x,z]=at(...a); return [x,ground(x,z)+dy,z]; };
  function fire([x,y,z], k=1) {
    add('cylinder',[x,y+.03,z],[0,0,0],[1.18*k,1.18*k,.1],'ash'); for (let i=0;i<9;i++) { const a=i*40*D, h=rr(.18,.3)*k; add('box',[x+Math.cos(a)*.62*k,y+h/2-.03,z+Math.sin(a)*.62*k],[0,i*40+rr(-9,9),0],[.27*k,.4*k,h+.06],'stone'); }
    for (let i=0;i<5;i++) { const a=i*72*D; add('box',[x+Math.cos(a)*.2*k,y+.24*k,z+Math.sin(a)*.2*k],[-52,i*72,0],[.86*k,.15*k,.15*k],'log'); }
    const mo=p => ({ castShadow:false, motion:{ kind:'flame', phase:p%1, base:(y+.08)*100 } }), p=R(), cone=(dx,dz,w,h,m,q) => add('cone',[x+dx*k,y+.08+h*k/2,z+dz*k],[0,q*90,0],[w*k,w*k,h*k],m,{ sides:5, ...mo(p+q) });
    cone(0,0,.78,1.05,'flameOut',0); cone(.27,.1,.42,.66,'flameOut',.3); cone(-.2,.24,.42,.58,'flameIn',.6); cone(-.05,-.24,.5,.72,'flameIn',.45); for (let i=0;i<4;i++) add('box',[x+rr(-.2,.2),y+.5,z+rr(-.2,.2)],[0,0,0],[.05,.05,.05],'spark',{ castShadow:false, motion:{ kind:'spark', phase:R(), base:0 } }); }
  function palm([x,y,z], H, lean, yaw, big) { const dx=Math.cos(yaw*D), dz=Math.sin(yaw*D), n=5, l=H/n; let X=x, Y=y-.4, Z=z;
    for (let i=0;i<n;i++) { const t=lean*(i+1)/n, ex=X+dx*l*Math.sin(t*D), ez=Z+dz*l*Math.sin(t*D), ey=Y+l*Math.cos(t*D), w=(.62-i*.07)*big; add('cylinder',[(X+ex)/2,(Y+ey)/2,(Z+ez)/2],[-t,yaw,0],[w,w,l+.14],'trunk',{ sides:6, top:.86 }); X=ex; Y=ey; Z=ez; }
    for (let i=0;i<8;i++) { const q=yaw+20+i*45+(i%2)*8, c=Math.cos(q*D), d=Math.sin(q*D), L1=(i%2?2.05:2.35)*big, up=i%2?8:24, o={ motion:{ kind:'sway', phase:(.13*i+.2)%1, x:X*100, y:Z*100 } }, m=i%2?'leafDark':'leaf', e=[L1*Math.cos(up*D),L1*Math.sin(up*D)], g=L1*.85, h=[g*Math.cos(-38*D),g*Math.sin(-38*D)];
      add('box',[X+c*e[0]/2,Y+e[1]/2+.08,Z+d*e[0]/2],[up,q,0],[L1+.12,.62*big,.09],m,o); add('box',[X+c*(e[0]+h[0]/2),Y+e[1]+h[1]/2+.08,Z+d*(e[0]+h[0]/2)],[-38,q,0],[g,.46*big,.08],m,o); }
    for (const q of [40,160,280]) add('box',[X+.24*big*Math.cos(q*D),Y-.16,Z+.24*big*Math.sin(q*D)],[0,q,0],[.28*big,.28*big,.28*big],'coconut'); }
  function round([x,y,z], k, a=0) { add('cylinder',[x,y+.7*k,z],[0,a,0],[.52*k,.52*k,1.8*k],'trunk',{ sides:6, top:.8 }); add('cylinder',[x,y+1.95*k,z],[0,a,0],[2.1*k,2.1*k,1.1*k],'bush',{ sides:7, top:1.18 }); add('cylinder',[x,y+3.05*k,z],[0,a,0],[2.48*k,2.48*k,1.15*k],'bush2',{ sides:7, top:.55 }); }
  const rockAt=([x,y,z], w, m='stone') => { const h=w*rr(.6,.95); add('cylinder',[x,y+h*.28,z],[rr(-8,8),rr(0,90),0],[w*1.4,w*1.15,h],m,{ sides:6, top:rr(.55,.75) }); }, bush=([x,y,z], w) => { add('cylinder',[x,y+w*.27,z],[0,rr(0,60),0],[w,w,w*.72],'bush',{ sides:6, top:.7 }); add('cylinder',[x+w*.45,y+w*.18,z+w*.25],[0,rr(0,60),0],[w*.7,w*.7,w*.5],'bush2',{ sides:6, top:.7 }); };

  for (const f of L.FIRES) fire(px(f.at),1.25);
  L.TREES.forEach((t,i) => { const p=px(t.at); if (t.kind==='palm') palm(p,i?7.2:7.8,[16,14][i],[215,70][i],1.25); else round(p,1.95,i*30); });
  // the cannon, on its five-cornered platform, points at Big Toast's island
  { const [x,z]=at(...L.CANNON.at), y=ground(x,z)-.55, a=L.SHOT.tilt, r=L.CANNON.r*K, c=Math.cos(a*D), s=Math.sin(a*D), piv=[x-.4,y+2.35,z], on=u => [piv[0]+c*u,piv[1]+s*u,piv[2]], tube=(u,l,w,m,top=1) => add('cylinder',on(u),[a-90,0,0],[w,w,l],m,{ sides:12, top });
    add('cylinder',[x,y-.1,z],[0,-90,0],[2*r,2*r,1.2],'plate2',{ sides:5 }); add('cylinder',[x,y+.27,z],[0,-90,0],[1.78*r,1.78*r,.56],'plate',{ sides:5 });
    tube(1.0,4.4,1.95,'iron',.80); tube(-1.35,.5,2.1,'iron2',.98); tube(-1.85,.5,1.3,'iron2',1.5); tube(-2.2,.35,.55,'brass'); tube(-.55,.3,2.14,'brass'); tube(1.15,.26,1.98,'brass'); tube(3.05,.5,1.86,'iron2',1.04); tube(3.30,.04,1.42,'bore');
    for (const e of [-1,1]) { add('cylinder',[x-.35,y+1.65,z+e*1.42],[0,0,90],[2.3,2.3,.34],'crate',{ sides:12 }); add('cylinder',[x-.35,y+1.65,z+e*1.46],[0,0,90],[1.7,1.7,.36],'log',{ sides:12 }); add('cylinder',[x-.35,y+1.65,z+e*1.52],[0,0,90],[.55,.55,.42],'brass',{ sides:8 }); add('box',[x-1.5,y+1.35,z+e*1.0],[18,0,0],[3.4,.3,.5],'log'); }
    add('box',[x-2.7,y+.95,z],[0,0,0],[.4,2.3,.35],'log');
    [[-3.6,-2.2],[-3.0,-2.6],[-3.4,2.7]].forEach(([u,v],i) => add('cylinder',[x+u,y+.95,z+v],[0,i*20,0],[.75,.75,.85],i<2?'crate':'red',{ sides:8 }));
    }
  // torches just inside the cave, crystals and bones further in
  for (const e of [-1,1]) { const a=L.CAVE.door.a+e*.30, r=L.caveEdge(a)-L.CAVE.wall-.45, x=cx+Math.cos(a)*r, z=cz+Math.sin(a)*r, y=L.CAVE.floor; add('box',[x,y+1.05,z],[0,0,0],[.16,.16,2.1],'log'); add('cylinder',[x,y+2.15,z],[0,0,0],[.42,.42,.26],'iron',{ sides:6 }); const mo={ castShadow:false, sides:5, motion:{ kind:'flame', phase:.3+e*.2, base:(y+2.2)*100 } }; add('cone',[x,y+2.62,z],[0,0,0],[.44,.44,.8],'flameOut',mo); add('cone',[x,y+2.5,z],[0,30,0],[.3,.3,.55],'flameIn',mo); }
  for (const [d,k] of [[15,1.3],[62,1],[118,.9],[-28,1.1],[-75,1.2],[-120,1]]) { const a=d*D, r=L.caveEdge(a)-L.CAVE.wall-.9, x=cx+Math.cos(a)*r, z=cz+Math.sin(a)*r; for (let i=0;i<4;i++) add('cone',[x+rr(-.7,.7),L.CAVE.floor+.7*k,z+rr(-.7,.7)],[rr(-16,16),rr(0,360),0],[.45*k,.45*k,rr(1.2,2.2)*k],'crystal',{ sides:5 }); }
  for (let i=0;i<9;i++) add('box',[cx+rr(-7,5),L.CAVE.floor+.06,cz+rr(-4.5,4.5)],[0,rr(0,180),0],[rr(.4,.8),.12,.12],'bone');
  // the hills past the edges of the picture have their own trees; inside it only the four that are drawn
  [[318,462,1.2],[395,470,1.45],[452,492,1.3],[540,476,1.5],[612,496,1.4],[690,500,1.5],[770,486,1.6],[845,500,1.35],[925,490,1.5],[1010,488,1.35],[1090,486,1.3],[955,-52,1.4],[1015,-62,1.5],[1085,-52,1.3],[1150,-34,1.2]].forEach(([a,b,k],i) => { const p=px([a,b],-.15); round(p,k,i*23); });
  // loose things on clear ground
  const free=(a,b,m) => { const [x,z]=at(a,b), d=L.shore(x,z), c=L.caveAt(x,z); return d>m&&L.pathDist(a,b)>2.2&&L.flatAt(a,b)<.15&&c.r>c.edge+1.6&&!L.TREES.some(t => Math.hypot(t.at[0]-a,t.at[1]-b)<22); }, drop=(n,lo,hi,m,f) => { for (let i=0,t=0;i<n&&t<n*40;t++) { const a=rr(lo,hi), b=rr(-80,540); if (free(a,b,m)) { f([a,b],i); i++; } } };
  drop(34,240,1290,1.8,(a) => { const w=rr(.5,1.5); rockAt(px(a),w); }); drop(46,290,1290,2,a => bush(px(a,-.05),rr(.8,1.7)));
  drop(330,300,1290,1.2,a => { const p=px(a), h=rr(.25,.5); for (let i=0;i<2;i++) add('cone',[p[0]+i*.17,p[1]+h/2-.03,p[2]+i*.1],[rr(-14,14),rr(0,360),0],[.16,.16,h],'tuft',{ sides:3, castShadow:false }); });
  drop(90,300,1290,1.5,(a,i) => { const p=px(a); add('box',[p[0],p[1]+.1,p[2]],[0,rr(0,90),0],[.2,.2,.2],i%2?'flowerA':'flowerB',{ castShadow:false }); });
  // things washed up on the beach
  [[60,110,30,2.6],[118,372,-15,2.9],[205,395,8,2.3],[22,330,70,1.9]].forEach(([a,b,r,l]) => { const p=px([a,b]); add('box',[p[0],p[1]+.12,p[2]],[3,r,0],[l,.38,.36],'log'); }); [[92,92,.8],[98,99,.65],[196,372,.8]].forEach(([a,b,w],i) => { const p=px([a,b]); add('box',[p[0],p[1]+w/2-.06,p[2]],[0,i*31+8,0],[w,w,w],'crate'); }); [[84,99],[188,381]].forEach(([a,b]) => { const p=px([a,b]); add('cylinder',[p[0],p[1]+.42,p[2]],[0,0,0],[.7,.7,.95],'crate'); add('cylinder',[p[0],p[1]+.42,p[2]],[0,0,0],[.74,.74,.16],'log'); });
  [[20,120,1.0],[112,85,1.3],[80,385,1.1],[172,58,1.2],[140,392,.9],[-22,250,1.1],[-34,150,1.3],[-16,372,1.2]].forEach(([a,b,w]) => rockAt(px([a,b]),w));
  // rocks in the water at the foot of the cliffs
  for (let i=0;i<26;i++) { const p=L.coast[12+Math.floor(R()*32)], x=p[0]+rr(-4,4), z=p[1]+rr(-4,4); if (shore(x,z)<-.6&&shore(x,z)>-4.5) rockAt([x,-.4,z],rr(1,2.2),'rock'); }
  // clouds and islets far away
  [[-60,-150,46,26,7],[60,-230,60,34,8],[190,-190,52,30,7],[350,-120,62,30,8],[400,110,60,26,7],[-140,60,48,26,7],[120,250,58,34,8]].forEach(([x,z,y,w,h],i) => { add('cylinder',[x,y,z],[0,i*40,0],[w*1.4,w,h],'cloud',{ sides:7, castShadow:false }); add('cylinder',[x+w*.5,y-2,z+4],[0,i*20,0],[w*.9,w*.6,h*.7],'cloud',{ sides:7, castShadow:false }); });
  [[60,-170,16,11],[250,-130,22,15],[430,-60,20,13],[300,190,14,9],[-120,-60,15,9]].forEach(([x,z,r,h]) => { add('cylinder',[x,-1,z],[0,0,0],[2.2*r,2.2*r,3.4],'rock',{ sides:9, castShadow:false }); add('cylinder',[x,h*.3+.5,z],[0,20,0],[2*r,2*r,h*.6],'hillLow',{ sides:9, top:.72, castShadow:false }); add('cylinder',[x,h*.8+.5,z],[0,20,0],[1.44*r,1.44*r,h*.4],'grass',{ sides:9, top:.45, castShadow:false }); });
  G.add(...pieces({ ...isle, materials:M, pieces:P },ramp,{ uErupt:{ value:0 } })); // the campfires on the way stay as they are when Big Toast's erupt

  // ---------- Big Toast's island: the whole of Ember Isle, turned so that its hills and waterfall stand behind him and its wreck lies between the islands ----------
  const I=new T.Group(), eye={ value:new T.Vector3() }; I.add(...pieces(isle,ramp,{ uEye:eye })); I.position.set(L.BOSS.at[0]*K,L.BOSS.up,L.BOSS.at[1]*K); I.rotation.y=Math.PI/2; G.add(I);
  // ---------- what moves ----------
  const smoke=[...Array(16)].map((_,i) => { const m=new T.Mesh(new T.OctahedronGeometry(1,0),new T.MeshToonMaterial({ gradientMap:ramp, color:i%4?'#F2EEE8':'#FFB52E' })); m.visible=false; G.add(m); return m; }), sky=buildArena({ ...isle, pieces:[] },ramp).children[0]; sky.scale.setScalar(3); G.add(sky);
  let time=0; const [bx,by,bz]=[L.BOSS.at[0]*K,L.BOSS.up,L.BOSS.at[1]*K];
  const frame=(dt, cam, since) => {
    time+=dt; sea.position.y=Math.sin(time*.7)*.09; foamy.forEach((m,i) => { m.material.opacity=.55+.4*Math.sin(time*.7+i*2.4); m.position.y=.02+i*.01; }); sky.position.copy(cam); eye.value.set(-(cam.z-bz),cam.y-by,cam.x-bx); // the camera as Ember Isle's own shaders know it
    const u=since<0?1:since/1.6, a=L.SHOT.tilt*D, s=Math.sin(a), c=Math.cos(a), [x,y,z]=L.SHOT.mouth; smoke.forEach((m,i) => { m.visible=u<1; if (u>=1) return; const q=i*2.4, o=1-(1-u)**3, l=(1+i%5)*o*1.1, r=(.4+(i%3)*.5)*o*1.6; m.position.set(x+c*l-s*Math.cos(q)*r,y+s*l+c*Math.cos(q)*r+u*.8,z+Math.sin(q)*r); m.scale.setScalar((.22+(i%4)*.10)*(1-u)*(1+o)); }); };
  return { group:G, frame, haze:['#5597C8',90,560], floor:Object.values(ember.materials)[0].hex }; }

// Everything of an arena but its sky, which stays round the camera here.
const pieces=(J, ramp, over) => buildArena(J,ramp,over).children.filter(m => m.renderOrder!==-1);

// For the view: how this level is drawn, out of the models of its arenas (by name, see data on its card). Its barriers and sounds come along with it.
FORGET.isle=L.forget;
WORLDS.isle=(M, ramp) => buildIsland(M.emberisle,ramp);
