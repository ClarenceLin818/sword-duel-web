// Scout Island: what stands where, and the shape of the land. The rules (island.js) and the drawing (island-world.js) both go by this.
// It was made from a drawn picture, so places are given in that. Picture positions are in pixels of the 2000 x 430 version of the picture. x goes right and z goes down in it; y is up. One pixel is 0.15 m.
export const K=.15, at=(px,py) => [px*K,py*K];
const D=Math.PI/180, clamp=(x,a,b) => Math.min(b,Math.max(a,x)), lerp=(a,b,k) => a+(b-a)*k, step=(a,b,x) => { x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };

// ---------- what stands where ----------
export const SPAWN={ at:[40,213], size:[66,107] };
export const FIRES=[{ at:[464,291], name:'First campfire' },{ at:[945,248], name:'Second campfire' }];
export const TREES=[{ at:[251,82], kind:'palm' },{ at:[471,333], kind:'palm' },{ at:[1200,106], kind:'round' },{ at:[1220,317], kind:'round' }];
export const CANNON={ at:[1245,199], r:48 }, BOSS={ at:[1739,209], r:127, up:.95, beach:27 }; // beach: metres from the middle to the water, as on Ember Isle
// The chest with the spin attack, behind the Scoutmaster, and the place it faces. Asked for by Clarence.
export const CHEST={ holds:'spin', at:[882,20], face:[856,24], r:.55, size:[1.25,.78,.86] }; // size: wide, deep, high, in metres
// face: a place in the picture that he looks at.
export const MOBS=[
  { kind:'scout', at:[157,159], patrol:[[157,159],[157,247]] },
  { kind:'scout', at:[269,106], face:[265,128] }, { kind:'scout', at:[265,128], face:[269,106] },
  ...[[443,288],[477,272],[479,306]].map(a => ({ kind:'scout', at:a, face:FIRES[0].at })),
  ...[[955,213],[914,243],[936,284]].map(a => ({ kind:'scout', at:a, face:FIRES[1].at })),
  { kind:'sergeant', at:[977,261], face:FIRES[1].at },
  { kind:'depraved', at:[639,74], face:[590,150] }, { kind:'depraved', at:[669,77], face:[580,150] },
  { kind:'scoutmaster', at:[856,24], face:[694,57] },
  { kind:'toast', at:[1739,209], face:[1600,209] } ];

// ---------- the coast ----------
// The picture is cut off at the top and the bottom. Beyond its edges the land ends in a strip of hills and a coast of its own.
const COAST=[[0,130],[4,115],[15,100],[65,75],[130,50],[205,43],[235,33],[262,10],[330,0],[370,22],[415,33],[460,25],[530,27],[555,31],[590,31],[640,20],[676,4],[684,-40],[730,-88],[830,-100],[930,-92],[1010,-86],[1100,-84],[1180,-60],[1222,0],[1230,30],[1265,85],[1300,140],[1325,185],[1331,210],[1331,237],[1310,280],[1285,325],[1268,375],[1240,425],[1200,508],[1130,552],[1010,572],[880,566],[740,578],[590,564],[450,548],[350,508],[285,466],[225,430],[180,415],[150,400],[130,396],[65,396],[30,380],[5,350],[0,340]];
export const coast=COAST.map(([x,y]) => at(x,y));
// Metres from the water's edge: more than 0 on land.
export function shore(x, z) { let best=1e9, inside=false; const n=coast.length;
  for (let i=0,j=n-1;i<n;j=i++) { const [ax,az]=coast[j], [bx,bz]=coast[i], dx=bx-ax, dz=bz-az, t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1); best=Math.min(best,Math.hypot(x-ax-dx*t,z-az-dz*t)); if ((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside; }
  return inside?best:-best; }

// ---------- the cave ----------
const OUTLINE=[[673,5],[688,22],[695,45],[697,68],[690,90],[684,99],[674,107],[673,115],[677,121],[735,121],[765,124],[820,118],[850,100],[870,85],[895,55],[915,25],[930,0],[925,-25],[890,-48],[830,-60],[760,-58],[700,-35]].map(([x,y]) => at(x,y));
export const CAVE={ mid:at(805,45), floor:9.5, wall:3.2, high:7.2, top:19.6, door:{ a:Math.atan2(57-45,694-805), half:9.6*D, high:4.7 } };
export function caveEdge(a) { const [cx,cz]=CAVE.mid, ux=Math.cos(a), uz=Math.sin(a); let far=0;
  OUTLINE.forEach((p,i) => { const q=OUTLINE[(i+1)%OUTLINE.length], ex=q[0]-p[0], ez=q[1]-p[1], det=ex*uz-ez*ux; if (Math.abs(det)<1e-9) return; const wx=p[0]-cx, wz=p[1]-cz, t=(ex*wz-ez*wx)/det, s=(ux*wz-uz*wx)/det; if (s>=0&&s<=1&&t>far) far=t; }); return far; }
export const caveAt=(x, z) => { const dx=x-CAVE.mid[0], dz=z-CAVE.mid[1], a=Math.atan2(dz,dx); return { a, r:Math.hypot(dx,dz), edge:caveEdge(a) }; };
const turn=(a, b) => Math.atan2(Math.sin(a-b),Math.cos(a-b));
// How high the wall starts over the cave floor in this direction: 0 except over the door.
export const lintel=a => { const u=turn(a,CAVE.door.a)/CAVE.door.half; return Math.abs(u)<1?CAVE.door.high*Math.sqrt(1-u**4):0; };
// How high the inside is, r from the middle.
export const ceiling=k => CAVE.high*Math.sqrt(Math.max(0,1-(k*.80)**4));

// ---------- heights ----------
// Flat places with a slope between each two. [from x, to x, height]
const FLATS=[[-60,14,.35],[70,215,1.5],[245,300,2.3],[405,530,6],[612,715,9.5],[880,1015,14.6],[1172,1400,23.6]];
const climb=(px, steep) => { let h=FLATS[0][2]; for (let i=1;i<FLATS.length;i++) { let a=FLATS[i-1][1], b=FLATS[i][0]; if (steep&&i>2) { const m=(a+b)/2, w=(b-a)*.16; a=m-w; b=m+w; } h=lerp(h,FLATS[i][2],step(a,b,px)); } return h; };
export const PATHS=[[[40,213],[157,213],[300,215],[430,262],[530,255],[620,215],[740,195],[880,222],[905,260],[1000,290],[1060,235],[1200,205]],[[620,215],[640,130],[662,58],[700,58]],[[190,200],[262,140]]];
export function pathDist(px, py) { let d=1e9; for (const P of PATHS) for (let i=1;i<P.length;i++) { const [ax,ay]=P[i-1], [bx,by]=P[i], dx=bx-ax, dy=by-ay, t=clamp(((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy),0,1); d=Math.min(d,Math.hypot(px-ax-dx*t,py-ay-dy*t)); } return d*K; }
// Round hills on top of that: [x, y, radius, height]. The ones past the edges of the picture hide where it is cut off.
const HILLS=[[350,452,70,1.8],[470,462,75,3.0],[610,460,85,3.4],[770,468,85,3.0],[910,462,80,2.6],[1030,460,70,1.2],[985,-52,75,3.6],
  [560,140,60,2.0],[375,120,55,1.7],[600,385,62,2.6],[745,300,58,2.2],[840,390,60,2.4],[1055,100,58,.6],[1085,365,60,.4],[330,355,45,1.4]];
const hash=(x, y) => { const s=Math.sin(x*127.1+y*311.7)*43758.5453; return s-Math.floor(s); };
export const noise=(x, y) => { const i=Math.floor(x), j=Math.floor(y), u=step(0,1,x-i), v=step(0,1,y-j); return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v); };
// Kept level, because fights happen there: every mob, campfire, the start and the cannon.
const LEVEL=[...MOBS.filter(m => m.kind!=='toast').map(m => [...m.at,18]),...FIRES.map(f => [...f.at,52]),[...SPAWN.at,60],[...CANNON.at,66],[157,203,55],[660,60,45]];
export const flatAt=(px, py) => { let k=0; for (const [x,y,r] of LEVEL) k=Math.max(k,1-step(r,r*1.5,Math.hypot(px-x,py-y))); return k; };
// How high the land is without its coast, and how it ends there. high: 0 for a beach to 1 for a cliff. soft: 1 where the south side runs down to a beach, however high it is.
function inland(x, z, c) {
  const px=x/K, py=z/K;
  const flat=flatAt(px,py), way=step(3,8,pathDist(px,py))*(1-flat), bent=px+(noise(py/34+3,px/160)-.5)*74*way+(noise(py/11,7)-.5)*14*way, base=lerp(climb(px,false),climb(bent,true),way); let h=base;
  let up=0; for (const [hx,hy,r,t] of HILLS) { const u=Math.hypot(px-hx,py-hy)/r; if (u<1) up=Math.max(up,t*(1-u*u)**1.2); } h+=up*step(1.5,6,pathDist(px,py))*(1-flat);
  h+=(noise(px/38,py/38)-.5)*1.1*(1-flat)*step(1.5,4,base)*way;
  if (c.r<c.edge+2&&c.r>c.edge-3) h=Math.min(h,CAVE.floor+6);
  return { h, high:step(3,8,base), soft:step(300,400,py)*(1-step(1130,1215,px)) }; }
export function height(x, z) {
  const px=x/K, d=shore(x,z), c=caveAt(x,z); if (d>0&&c.r<c.edge-1.55) return CAVE.floor;
  const { h, high, soft }=inland(x,z,c), wide=lerp(px<120?6:8,lerp(1.7,22,soft),high); if (d<=0) return Math.max(-5,d*lerp(.22,1.6,high*(1-soft*.8))-.12*(d<0));
  return Math.max(soft>.5&&high>.5?lerp(clamp(d*.3,-.1,1.1),h,step(3,wide,d)):lerp(-.1,h,high>.5?step(0,wide,d+.55):Math.pow(clamp(d/wide,0,1),.8)),-.1); }

// ---------- the land as triangles ----------
// Worked out the first time someone needs it, because it takes a moment.
const S=1.45, X0=-14, Z0=-24, NX=Math.ceil((212-X0)/S), NZ=Math.ceil((98-Z0)/S), I=(i,j) => j*(NX+1)+i;
export const V=[], TRI=[]; const CELL=[];
export function survey() { if (V.length) return;
  for (let j=0;j<=NZ;j++) for (let i=0;i<=NX;i++) { const x=X0+(i+(hash(i,j*1.7)-.5)*.62)*S, z=Z0+(j+(hash(i*2.3,j)-.5)*.62)*S; V.push([x,height(x,z),z]); }
  for (let j=0;j<NZ;j++) for (let i=0;i<NX;i++) { const a=I(i,j), b=I(i+1,j), c=I(i+1,j+1), d=I(i,j+1), n=TRI.length; if (hash(i+.5,j+.5)<.5) TRI.push([a,c,b],[a,d,c]); else TRI.push([a,d,b],[b,d,c]); CELL.push([n,n+1]); } }
// The height of the land as it is drawn, so that feet stand on it. The step up to the cannon's platform is a slope this wide in metres, or nobody could walk up it: keep() in island.js lets nobody step up or down more than 0.4 m at once.
const EDGE=.7;
export function ground(x, z) { survey();
  const db=Math.hypot(x-BOSS.at[0]*K,z-BOSS.at[1]*K); if (db<BOSS.beach) return db<23?BOSS.up:lerp(BOSS.up,0,(db-23)/4);
  const [cx,cz]=at(...CANNON.at), up=.55*clamp(1-pentagon(x-cx,z-cz)/EDGE,0,1), i0=Math.floor((x-X0)/S), j0=Math.floor((z-Z0)/S);
  for (const dj of [0,-1,1]) for (const di of [0,-1,1]) { const i=i0+di, j=j0+dj; if (i<0||j<0||i>=NX||j>=NZ) continue;
    for (const t of CELL[j*NX+i]) { const [A,B,C]=TRI[t].map(k => V[k]), det=(B[2]-C[2])*(A[0]-C[0])+(C[0]-B[0])*(A[2]-C[2]), u=((B[2]-C[2])*(x-C[0])+(C[0]-B[0])*(z-C[2]))/det, v=((C[2]-A[2])*(x-C[0])+(A[0]-C[0])*(z-C[2]))/det; if (u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6) return u*A[1]+v*B[1]+(1-u-v)*C[1]+up; } }
  return -5; }
// The stone platform of the cannon, one corner pointing up in the picture: less than 0 on it.
export function pentagon(x, z) { let m=-1e9; for (let k=0;k<5;k++) { const a=(72*k-54)*D, n=[Math.cos(a),Math.sin(a)]; m=Math.max(m,x*n[0]+z*n[1]); } return m-CANNON.r*K*Math.cos(36*D); }
// Trees, rocks, crates, the campfires, the chest and the cannon, all round: [x, z, radius]. island-world.js draws them.
const SOLID=[[37.65,12.3,0.45],[70.65,49.95,0.45],[180,15.9,0.65],[183,47.55,0.65],[186.45,29.85,1.75],[47.7,69.3,0.48],[59.25,70.5,0.58],[67.8,73.8,0.52],[81,71.4,0.6],[91.8,74.4,0.56],[103.5,75,0.6],[115.5,72.9,0.64],[126.75,75,0.54],[138.75,73.5,0.6],[151.5,73.2,0.54],[163.5,72.9,0.52],[143.25,-7.8,0.56],[152.25,-9.3,0.6],[162.75,-7.8,0.52],[172.5,-5.1,0.48],[108.24,65.74,0.5],[126.33,43.43,0.57],[136.96,15.28,0.63],[62.68,7.9,0.5],[87.77,49.7,0.56],[158.76,18.52,0.52],[170.42,71.53,0.56],[161.45,-9.81,0.66],[48.16,41.68,0.56],[62.79,67.49,0.48],[124.83,55.41,0.72],[74.24,75.49,0.59],[94.68,78.59,0.75],[166.01,23.82,0.53],[80.34,19.03,0.67],[48.41,3.34,0.74],[90.41,56.92,0.79],[76.31,33.49,0.56],[178.03,8.66,0.69],[146.13,4.18,0.78],[173.76,49.16,0.58],[132.67,23.89,0.58],[132,64.54,0.78],[13.8,13.8,0.48],[14.7,14.85,0.39],[29.4,55.8,0.48],[12.6,14.85,0.45],[28.2,57.15,0.45],
  ...FIRES.map(f => [...at(...f.at),.62]), [...at(...CHEST.at),CHEST.r]];
// Has the ground begun to fall towards the sea here, at the top of a cliff? The rock below has small shelves that one could climb down to and never leave.
const LIP=.45, NICHE=[[176.2,71.8],[175.8,74.7],1.35]; // NICHE: a fold in the last steep bank in the south that one could fall into: from, to, half its width
const niche=(x, z) => { const [[a,b],[c,e],r]=NICHE, u=c-a, w=e-b, t=clamp(((x-a)*u+(z-b)*w)/(u*u+w*w),0,1); return Math.hypot(x-a-u*t,z-b-w*t)<r; };
function over(x, z, d, h) { if (d>4.5) return false; const c=caveAt(x,z); if (c.r<c.edge+.4) return false; const l=inland(x,z,c); return l.high>.5&&l.soft<=.5&&h<l.h-LIP&&!(l.soft>.05&&h<3); } // but the beach goes on a little round the last corner in the south
// Can someone stand here? bare: as if no trees, rocks and the like stood there.
export function open(x, z, bare) {
  const db=Math.hypot(x-BOSS.at[0]*K,z-BOSS.at[1]*K); if (x>205) return db<12;
  const d=shore(x,z), h=ground(x,z); if (h<-.45||(h>4&&d<.9)||d<-3||over(x,z,d,h)||niche(x,z)) return false;
  const c=caveAt(x,z); if (c.r<c.edge+.4&&c.r>c.edge-CAVE.wall-.5&&Math.abs(turn(c.a,CAVE.door.a))*c.r>CAVE.door.half*c.edge-.75) return false;
  return !!bare||!SOLID.some(([a,b,r]) => Math.hypot(x-a,z-b)<r+.35); }
// For someone in the air, with their feet this high: is something here that they can't jump over or on to? The land itself doesn't count.
export const DEEP=-.6; // whoever comes down lower than this has fallen into the sea
const TALL=4; // how high the things in SOLID count
export function bars(x, z, y) {
  const c=caveAt(x,z); if (y<CAVE.top&&c.r<c.edge+.4&&c.r>c.edge-CAVE.wall-.5&&Math.abs(turn(c.a,CAVE.door.a))*c.r>CAVE.door.half*c.edge-.75) return true;
  return SOLID.some(([a,b,r]) => Math.hypot(x-a,z-b)<r+.35&&y<ground(a,b)+TALL); }
// Is this point in the rock of the cave? For the camera.
export function rock(x, y, z) { const c=caveAt(x,z); if (c.r>c.edge+.3||y>CAVE.top) return false; const k=c.r/(c.edge-CAVE.wall-.45); if (k<1) return y-CAVE.floor>ceiling(k)-.35; const m=.55/c.r; return y-CAVE.floor>=Math.min(lintel(c.a-m),lintel(c.a+m))-.3; }

// ---------- the cannon shot ----------
// load: seconds from climbing in until it fires. fly: seconds in the air. mouth: where the barrel ends, which points up by tilt degrees. to: where the player comes down.
export const SHOT={ load:1.0, fly:3.3, pull:11, mouth:[188.73,28.09,29.85], tilt:42, to:[BOSS.at[0]*K-8.5,BOSS.up,BOSS.at[1]*K] };
// Where the player is t seconds after the shot, and how fast he moves along and up: [x, y, z, along, up].
export function flight(t) { const { fly, pull, mouth:[mx,my,mz], to }=SHOT, u=clamp(t/fly,0,1), vy=(to[1]-my+pull*fly*fly/2)/fly; return [lerp(mx,to[0],u),my+vy*t-pull*t*t/2,lerp(mz,to[2],u),(to[0]-mx)/fly,vy-pull*t]; }
