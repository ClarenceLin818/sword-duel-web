// The way to the Shogun: what stands where, and the shape of the land. No drawing here.
// Metres: x from the west edge, z across (minus is north), y up. The names are those of island-map.js and canyon-map.js, so that the rules can use any of them.
// Here one can walk wherever the ground isn't too steep. What stops the player is rock, a drop, or something that stands there; there is no line of any other kind.
import { SOLID } from './samurai-objects.js';
export const K=1, at=(x, z) => [x,z];
const D=Math.PI/180, clamp=(x, a, b) => Math.min(b,Math.max(a,x)), lerp=(a, b, k) => a+(b-a)*k, step=(a, b, x) => { x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };

// ---------- who and what stands where ----------
export const SPAWN={ at:[6,0] };
export const FIRES=[{ at:[52,3], name:'Village' },{ at:[206,0], name:'Castle court' }];
export const BOSS={ at:[289,0], r:14, up:23 };
export const RING={ at:[150,0], r:5.2, up:.32 }; // the sumo ring
export const HUT={ at:[111,-104], half:[6.6,4.6], floor:26.25, wall:.4, door:1.5, high:3.3 }; // the witch's hut; its door looks south
export const CHEST={ holds:'spin', at:[111,-107], face:[111,-100], r:.55, size:[1.25,.78,.86] }, CHEST2={ holds:'pot', at:[196.5,22], face:[204,21], r:.45, size:[.9,.6,.62] };
export const MOBS=[
  { kind:'peasant', at:[31,-3.5], patrol:[[31,-3.5],[31,6.5]] },
  { kind:'peasant', at:[25,14.2], face:[25,18] }, { kind:'peasant', at:[29.5,13], face:[33,13] },
  { kind:'peasant', at:[50,1], face:[52,3] }, { kind:'peasant', at:[50.4,5], face:[52,3] }, { kind:'peasant', at:[54.6,3.6], face:[52,3] },
  { kind:'samurai', at:[84,0], face:[74,0] },
  { kind:'samurai', at:[113.5,-1.3], face:[116.5,-1.3] }, { kind:'samurai', at:[116.5,-1.3], face:[113.5,-1.3] },
  { kind:'archer', at:[131.5,-7], face:[121,-1] },
  { kind:'sumo', at:[150,0], face:[140,0] },
  { kind:'witch', at:[111,-92], face:[108,-80] },
  { kind:'hatamoto', at:[175.5,13], face:[169,5] },
  { kind:'samurai', at:[204,-2.6], face:[206,0] }, { kind:'samurai', at:[204,2.6], face:[206,0] }, { kind:'hatamoto', at:[209.4,0], face:[206,0] }, { kind:'archer', at:[218,-11], face:[207,-1] },
  { kind:'sumo', at:[247,-7], patrol:[[247,-7],[247,7]] }, { kind:'samurai', at:[257,9], face:[260,9] }, { kind:'samurai', at:[260,9], face:[257,9] }, { kind:'archer', at:[261.6,-10.6], face:[251,-2] },
  { kind:'shogun', at:[293,0], face:[280,0] } ];

// ---------- floors ----------
// PADS: round level places, [x, z, radius, height]. WAYS: [x, z, height] at each bend, w: half their width. PLOTS: level squares for houses and rice fields, [x, z, half along x, half along z, height, kind]. HILLS: only shape the land between them.
export const PADS=[[6,0,8,1],[52,3,9,2.2],[92,0,5.5,5],[134.5,-7,4.4,9.2],[111,-90,13.5,26],[150,0,12.5,10],[175.5,13,4.8,13.4],[200,-36.5,2.6,20]];
export const WAYS=[
  { kind:'main', w:2.6, p:[[6,0,1],[20,0,1.2],[38,2,1.8],[50,2.5,2.2]] }, { kind:'main', w:2.6, p:[[52,3,2.2],[59,0,2.7],[66,0,3]] },
  { kind:'main', w:3, p:[[78,0,4],[92,0,5],[103,0,5.6]] }, { kind:'street', w:3.4, p:[[103,0,5.6],[118,0,7.2],[136,0,9.2]] }, { kind:'main', w:3, p:[[136,0,9.2],[143,0,10],[150,0,10]] },
  { kind:'steps', w:2.3, p:[[92,0,5],[92,-12,5.8],[90,-38,13.5],[94,-62,21],[102,-76,25.7],[106,-81,26]] },
  { kind:'track', w:1.7, p:[[94,2,5],[97,14,5.6],[106,21,6.4],[120,23.4,7.6],[132,20.5,9],[140.5,11,10]] },
  { kind:'steps', w:2.6, p:[[160,0,10],[166,0,10.4],[173,9.5,12.9],[175.5,13,13.4]] }, { kind:'steps', w:2.6, p:[[175.5,13,13.4],[180.4,4,16.2],[182.5,-1,17],[189,-2,17]] },
  { kind:'track', w:1.9, p:[[122,-92,26],[142,-84,25],[160,-70,23.4],[176,-54,21.8],[190,-42.5,20.4],[200,-36.5,20]] } ];
export const FIELDS=[[24,-11.5,7,4.6,1.35],[24,-20.8,7,4,1.05],[20.5,12.4,5.5,4.8,1.2],[33.5,13,5.5,4.8,1.45],[27,22.6,9,4,1.0]];
// HOUSES: the middle, half along the front, half the depth, which way the front looks (degrees from east, towards the south), height, kind.
export const HOUSES=[[42.5,-10.5,3.6,2.8,90,2.1,'farm'],[52,-11.5,3.9,3,90,2.3,'farm'],[60.5,-9,2.8,2.4,120,2.6,'farm'],[45,15.6,3.4,2.8,-90,2.1,'farm'],[56.5,15,3.6,2.8,-105,2.3,'farm'],
  [108.4,-8.2,3.4,2.9,90,6.2,'shop'],[116.2,-8.4,3.6,2.9,90,7,'shop'],[124,-8.4,3.3,2.9,90,7.9,'shop'],[109.4,8.4,3.6,2.9,-90,6.3,'shop'],[117.6,8.4,3.6,2.9,-90,7.2,'shop'],[125.6,8.4,3.4,2.9,-90,8.1,'shop']];
export const PLOTS=[...FIELDS.map(([x,z,a,b,y]) => [x,z,a+.5,b+.5,y,'paddy']),...HOUSES.map(([x,z,a,b,yaw,y]) => { const c=Math.abs(Math.cos(yaw*D)), s=Math.abs(Math.sin(yaw*D)); return [x,z,a*s+b*c+.9,b*s+a*c+.9,y,'yard']; }),[...HUT.at,HUT.half[0]+.8,HUT.half[1]+.6,26,'yard']];
const HILLS=[[224,-36,12],[240,-31,14],[262,-31,17],[290,-34,17],[330,-34,18],[366,0,18],[330,34,18],[290,34,17],[262,32,17],[240,31,14],[224,39,12],[206,42,12],[190,36,12.5],[186,20,13],[184,-14,14.5],[166,16,10.6],[78,-14,3.6],[78,12,3.6],[66,-14,2.6],[66,12,2.6],[84,-30,8.5],[178,-8,13]];
// ---------- the castle: level places on walls of stone, the highest first ----------
// Each side of a zone goes from its corner to the next. wall: a white wall stands on it. drop: only the stones, one can step off. none: open, because the next zone is as high. gate: open for the way.
export const ZONES=[
  { h:28, name:'keep', p:[[313,-19],[346,-19],[346,19],[313,19]], side:['coping','coping','coping','coping'] },
  { h:23, name:'arena', p:[[270,-20],[280,-26],[300,-27],[313,-19],[313,19],[300,27],[280,26],[270,20]], side:['wall','wall','wall','none','wall','wall','wall','none'] },
  { h:23, name:'terrace', p:[[238,-20],[252,-23],[270,-20],[270,20],[252,23],[238,20],[238,4],[238,-4]], side:['wall','wall','none','wall','wall','drop','none','drop'] },
  { h:17, name:'court', p:[[187,-12],[191,-29],[196,-30.18],[204,-32.06],[208,-33],[225,-28],[238,-20],[238,20],[225,29],[208,32],[191,27],[187,12],[187,.6],[187,-4.6]], side:['wall','wall','drop','wall','wall','wall','none','wall','wall','wall','wall','wall','gate','wall'] } ];
const segd=(x, z, a, b) => { const dx=b[0]-a[0], dz=b[1]-a[1], t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1); return [Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t),t]; };
const signed=(x, z, P) => { let best=1e9, inside=false; for (let i=0,j=P.length-1;i<P.length;j=i++) { const [ax,az]=P[j], [bx,bz]=P[i]; best=Math.min(best,segd(x,z,P[j],P[i])[0]); if ((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside; } return inside?-best:best; };
for (const Z of ZONES) { const xs=Z.p.map(q => q[0]), zs=Z.p.map(q => q[1]); Z.box=[Math.min(...xs)-3,Math.max(...xs)+3,Math.min(...zs)-3,Math.max(...zs)+3]; }
// Metres from the edge of a zone, less than 0 inside.
export const zoned=(x, z, Z) => { const b=Z.box; return x<b[0]||x>b[1]||z<b[2]||z>b[3]?9:signed(x,z,Z.p); };
export const zoneAt=(x, z) => ZONES.find(Z => zoned(x,z,Z)<=0);
export const FOOT=[.4,1.2]; // the land goes from the zone's height to the height outside between these two distances, inside the wall's stones

// d: metres to the edge of the nearest floor, less than 0 on it. h: how high the land would be there. kind: whose floor it is.
export function floorAt(x, z) { let d=1e9, h=0, n=0, kind=''; const take=(e, y, k) => { if (e<d) { d=e; kind=k; } const w=1/(Math.max(0,e)+.12)**4; h+=y*w; n+=w; };
  for (const [a,b,r,y] of PADS) take(Math.hypot(x-a,z-b)-r,y,'pad');
  for (const W of WAYS) { let e=1e9, y=0; for (let i=1;i<W.p.length;i++) { const [q,t]=segd(x,z,W.p[i-1],W.p[i]); if (q<e) { e=q; y=lerp(W.p[i-1][2],W.p[i][2],t); } } take(e-W.w,y,W.kind); }
  for (const [a,b,u,v,y,k] of PLOTS) { const p=Math.abs(x-a)-u, q=Math.abs(z-b)-v; take(Math.max(p,q)<0?Math.max(p,q):Math.hypot(Math.max(0,p),Math.max(0,q)),y,k); }
  const f=d; for (const [a,b,y] of HILLS) { const w=1/(Math.hypot(x-a,z-b)+1)**4; h+=y*w; n+=w; } return { d:f, h:h/n, kind }; }

// What the ground of the floors is made of. Every area has one ground throughout, whatever ways and places meet in it, and the land is cut along the line where it changes.
const ROUNDS=[[150,0,12.5,'sand'],[92,0,5.5,'road'],[111,-90,13.5,'road']]; // these round places come before the ways that lead into them
export function paving(x, z, q=floorAt(x,z)) { if (q.kind==='paddy') return 'mud'; for (const [a,b,r,k] of ROUNDS) if (Math.hypot(x-a,z-b)<r) return k; if (q.kind==='steps'||q.kind==='pad'&&x>170&&x<182) return 'stair'; if (q.kind==='track'||q.kind==='pad'&&x>190) return 'track'; if (z<-60) return 'road'; return x>103?'street':'road'; }

// ---------- the shape of the land ----------
export const LOW=-16, BROOK=-5.2, DEEP=-3.6; // the valley under the hills, the water in the gorge, and below what height somebody is lost
const LAND=[[-11,-9],[-3,-20],[10,-30],[36,-31],[52,-25],[64,-22],[80,-20],[82,-40],[81,-62],[88,-80],[91,-104],[98,-126],[124,-126],[134,-103],[147,-93],[167,-78],[184,-61],[198,-49],[209,-43],[211,-35.4],[226,-30.4],[239.5,-22.6],[252,-25.5],[269,-22.7],[279,-28.4],[301,-29.4],[314,-21.6],[348.4,-21.4],[348.4,21.4],[314,21.6],[301,29.4],[279,28.4],[269,22.7],[252,25.5],[239.5,22.6],[226,31.4],[208,34.5],[189.6,29.5],[178,25.5],[164,21],[151,20.5],[143,29],[128,32],[110,31],[98,25],[84,17],[66,21],[57,27],[42,31],[22,34],[8,24],[-4,15],[-12,2]];
const VALE=[[102,-20],[98.5,-38],[103,-58],[118,-68],[136,-77],[153,-66],[168,-50],[185,-38],[188.7,-30],[184.7,-12.5],[179,-13],[166,-17],[150,-20],[138,-19],[126,-20],[112,-20]]; // the deep valley between the witch's mountain and the town
export const shore=(x, z) => Math.min(-signed(x,z,LAND),x>90&&x<192&&z<-8&&z>-86?signed(x,z,VALE):99); // metres to the edge of the land
const hash=(x, y) => { const s=Math.sin(x*127.1+y*311.7)*43758.5453; return s-Math.floor(s); };
export const noise=(x, y) => { const i=Math.floor(x), j=Math.floor(y), u=step(0,1,x-i), v=step(0,1,y-j); return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v); };
export const gorge=(x, z) => Math.abs(x-72-1.5*Math.sin(z/8)); // how far from the middle of the gorge
export const edge=(x, z) => shore(x,z)+(noise(x/6,z/6+9)-.5)*2;
export const CLIFF=[3.4,-1.6]; // between these distances from the edge the land falls to the valley
const peak=(x, z) => 21*step(0,7,-111.5-z+(noise(x/4,z/4)-.5)*3+Math.max(0,Math.abs(x-111)-12)*.55); // the rock behind the witch's hut
function outside(x, z, q=floorAt(x,z)) { const { d, h:f }=q; let h=f; if (d>0) h+=step(.4,6,d)*(noise(x/13+4,z/13)-.4)*1.5;
  if (z<-106&&z>-140) h+=peak(x,z)*step(-.2,1.2,d);
  const g=gorge(x,z); if (g<6.4) h=lerp(BROOK-.8,h,step(3.2,5.4,g));
  const e=edge(x,z); return e>CLIFF[0]?h:e<CLIFF[1]?LOW:lerp(LOW,h,((e-CLIFF[1])/(CLIFF[0]-CLIFF[1]))**.8); }
export function height(x, z) { let k=1, h=0; for (const Z of ZONES) { const g=zoned(x,z,Z); if (g>=FOOT[1]) continue; const u=g<=FOOT[0]?1:1-(g-FOOT[0])/(FOOT[1]-FOOT[0]); h+=k*u*Z.h; k*=1-u; if (k<1e-6) return h; } return h+k*outside(x,z); }

// ---------- the land as triangles ----------
const S=1.15, X0=-24, Z0=-136, NX=Math.ceil((376-X0)/S), NZ=Math.ceil((52-Z0)/S), I=(i, j) => j*(NX+1)+i;
export const V=[], TRI=[]; const CELL=[];
// The triangles are cut along the edges of the floors and the feet of the castle walls, so that both are straight clean lines.
export function survey() { if (V.length) return;
  const P=[]; for (let j=0;j<=NZ;j++) for (let i=0;i<=NX;i++) P.push([X0+(i+(hash(i,j*1.7)-.5)*.45)*S,Z0+(j+(hash(i*2.3,j)-.5)*.45)*S]);
  const inland=P.map(([x,z]) => shore(x,z)>-4), lines=[{ f:(x,z) => floorAt(x,z).d, to:0 },...ROUNDS.map(([a,b,q]) => ({ f:(x,z) => Math.hypot(x-a,z-b)-q, to:0 })),{ f:(x,z) => Math.abs(z)<13&&Math.abs(x-103)<6?x-103:9, to:0 },...ZONES.flatMap(Z => FOOT.map(to => ({ f:(x,z) => zoned(x,z,Z), to })))];
  let T=[]; for (let j=0;j<NZ;j++) for (let i=0;i<NX;i++) { const a=I(i,j), b=I(i+1,j), c=I(i+1,j+1), d=I(i,j+1), k=j*NX+i; for (const t of hash(i+.5,j+.5)<.5?[[a,c,b],[a,d,c]]:[[a,d,b],[b,d,c]]) T.push([...t,k]); }
  for (const { f, to } of lines) { const val=P.map(([x,z],i) => inland[i]?f(x,z)-to:9); for (const v of val.keys()) if (Math.abs(val[v])<.03) val[v]=0; const cuts=new Map();
    const cut=(a, b) => { if (a>b) [a,b]=[b,a]; const key=a*1e7+b; if (cuts.has(key)) return cuts.get(key); let lo=0, hi=1; const up=val[b]>val[a], A=P[a], B=P[b]; for (let n=0;n<16;n++) { const m=(lo+hi)/2; if ((f(lerp(A[0],B[0],m),lerp(A[1],B[1],m))>to)===up) hi=m; else lo=m; } const m=(lo+hi)/2; P.push([lerp(A[0],B[0],m),lerp(A[1],B[1],m)]); val.push(0); inland.push(true); cuts.set(key,P.length-1); return P.length-1; };
    const out=[]; for (const t of T) { const s=[0,1,2].map(i => Math.sign(val[t[i]])), q=t[3]; if (!s.includes(1)||!s.includes(-1)) { out.push(t); continue; }
      if (s.includes(0)) { const k=s.indexOf(0), a=t[k], b=t[(k+1)%3], c=t[(k+2)%3], m=cut(b,c); out.push([a,b,m,q],[a,m,c,q]); continue; }
      const k=s.findIndex((v,i) => s[(i+1)%3]!==v&&s[(i+2)%3]!==v), a=t[k], b=t[(k+1)%3], c=t[(k+2)%3], m=cut(a,b), n=cut(a,c); out.push([a,m,n,q],[m,b,c,q],[m,c,n,q]); } T=out; }
  for (const [x,z] of P) V.push([x,height(x,z),z]);
  T.sort((a,b) => a[3]-b[3]); let k=0; for (let c=0;c<NX*NZ;c++) { const from=TRI.length; while (k<T.length&&T[k][3]===c) { const [a,b,d]=T[k++], A=V[a], B=V[b], C=V[d]; if (Math.abs((B[0]-A[0])*(C[2]-A[2])-(B[2]-A[2])*(C[0]-A[0]))>1e-5) TRI.push([a,b,d]); } CELL.push([from,TRI.length]); } }
// The triangle at x, z: [height, how level it is, from 0 to 1].
function spot(x, z) { survey(); const i0=Math.floor((x-X0)/S), j0=Math.floor((z-Z0)/S); let last=null;
  for (const dj of [0,-1,1]) for (const di of [0,-1,1]) { const i=i0+di, j=j0+dj; if (i<0||j<0||i>=NX||j>=NZ) continue; const [from,to]=CELL[j*NX+i];
    for (let t=from;t<to;t++) { const [A,B,C]=TRI[t].map(k => V[k]), det=(B[2]-C[2])*(A[0]-C[0])+(C[0]-B[0])*(A[2]-C[2]), u=((B[2]-C[2])*(x-C[0])+(C[0]-B[0])*(z-C[2]))/det, v=((C[2]-A[2])*(x-C[0])+(A[0]-C[0])*(z-C[2]))/det, w=1-u-v; const on=u>=-1e-6&&v>=-1e-6&&w>=-1e-6; if (on||!last&&u>=-.03&&v>=-.03&&w>=-.03) { const ux=B[0]-A[0], uy=B[1]-A[1], uz=B[2]-A[2], vx=C[0]-A[0], vy=C[1]-A[1], vz=C[2]-A[2], nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx; last=[u*A[1]+v*B[1]+w*C[1],Math.abs(ny)/Math.hypot(nx,ny,nz)]; if (on) return last; } } }
  return last??[LOW,1]; }
export const land=(x, z) => spot(x,z)[0];

// ---------- what is built on it and carries people ----------
// SLABS: [x, z, half along, half across, yaw, height at the near end, at the far end]. Stairs and slopes as well as level floors. Drawn from the same numbers in samurai-world.js.
export const BRIDGE={ from:65, to:79, w:2.1, y:[3,4], rise:1.7, parts:12 };
const arch=u => lerp(BRIDGE.y[0],BRIDGE.y[1],u)+BRIDGE.rise*Math.sin(Math.PI*u);
export const TOWERS=[{ at:[131.5,-7], y:9.2, up:2.6, half:1.7, yaw:0, ramp:5 },{ at:[218,-11], y:17, up:2.6, half:1.7, yaw:0, ramp:5 },{ at:[261.6,-10.6], y:23, up:2.6, half:1.7, yaw:0, ramp:4.6 }]; // archers' platforms: solid, with stairs on the far side
export const STAIR={ from:225, to:236.7, w:4, y:[17,23] };
export const SLABS=[...Array.from({ length:BRIDGE.parts },(_,i) => { const l=(BRIDGE.to-BRIDGE.from)/BRIDGE.parts, u=i/BRIDGE.parts; return [BRIDGE.from+l*(i+.5),0,l/2,BRIDGE.w,0,arch(u),arch(u+1/BRIDGE.parts)]; }),
  ...TOWERS.flatMap(({ at:[x,z], y, up, half, ramp }) => [[x,z,half,half,0,y+up,y+up],[x+half+ramp/2,z,ramp/2,1.1,0,y+up,y]]),
  [(STAIR.from+STAIR.to)/2,0,(STAIR.to-STAIR.from)/2,STAIR.w,0,...STAIR.y], [237.6,0,.9,STAIR.w,0,23,23], [HUT.at[0],HUT.at[1],HUT.half[0],HUT.half[1],0,HUT.floor,HUT.floor] ];
// The banks between the rice fields.
export const BANKS=FIELDS.flatMap(([x,z,a,b,y]) => [[x,z-b,a+.35,.35,0,y+.14,y+.14],[x,z+b,a+.35,.35,0,y+.14,y+.14],[x-a,z,.35,b-.35,0,y+.14,y+.14],[x+a,z,.35,b-.35,0,y+.14,y+.14]]); SLABS.push(...BANKS);
// Walls and fences that stand by themselves: from a place to a place, or on until the land ends. h: how high.
export const FENCES=[{ style:'palisade', p:[[103,-4.6],[103,-30]], h:2.8 },{ style:'palisade', p:[[103,4.6],[103,15]], h:2.8 },
  { style:'palisade', p:[[127.32,-86.52],[121.4,-71.6]], h:2.8 },{ style:'palisade', p:[[129.68,-92.48],[136,-108.4]], h:2.8 },
  { style:'white', p:[[188.4,14],[220.6,14]], h:2.3 },{ style:'white', p:[[224.6,14],[236.6,14]], h:2.3 }];
for (const F of FENCES) { const [a,b]=F.p, n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.25); for (let i=1;i<=n;i++) { const x=lerp(a[0],b[0],i/n), z=lerp(a[1],b[1],i/n); if (!zoneAt(x,z)&&edge(x,z)<1.6) { F.p=[a,[x,z]]; break; } } }
export const slabAt=(x, z) => { let best=null; for (const [a,b,u,v,,p,q] of SLABS) { const dx=x-a; if (Math.abs(dx)<=u&&Math.abs(z-b)<=v) { const h=lerp(p,q,(dx/u+1)/2); if (best===null||h>best) best=h; } } if (Math.hypot(x-RING.at[0],z-RING.at[1])<RING.r) best=10+RING.up; return best; };
export function ground(x, z) { const y=land(x,z), s=slabAt(x,z); return s!==null&&s>y-.3?s:y; }

// ---------- gates ----------
// GATE: the way behind the witch's hut, shut while she lives. DOOR: the great gate of the Shogun, pushed open by hand.
export const GATES=[{ at:[128.5,-89.5], dir:[.93,.37], half:3.2 }], GATE=[.4,6.4,3];
export const DOOR={ x:270.9, half:3, long:2.96, high:5.8, thick:.42, strain:1.4, push:4.6, swing:3, slip:.65, wide:1.5 };
export const doorAt=t => { const { strain:a, push:b, swing:c, slip, wide }=DOOR; if (t<=0) return 0; if (t<a) return .004*Math.max(0,Math.sin(t*9))*step(.5,1.2,t); if (t<a+b) { const u=(t-a)/b, s=u-Math.sin(u*Math.PI*8)/(Math.PI*8)*.75; return slip*s**1.4; } const v=slip*1.4*.25/b*2, w=clamp((t-a-b)/c,0,1); return slip*(2*w**3-3*w*w+1)+wide*(3*w*w-2*w**3)+v*c*(w**3-2*w*w+w); };
// Where a hand rests on its leaf, metres before the doors' line and from the middle.
export const handAt=k => { const { half, long, thick }=DOOR, h=Math.max(.27,half-long*Math.cos(k)+.12), s=(half-h)/Math.cos(k); return [s*Math.sin(k)-thick/2/Math.cos(k),h]; };
const barred=(x, z, m) => GATES.some(({ at:[a,b], dir:[u,w], half }) => Math.abs((x-a)*u+(z-b)*w)<GATE[0]/2+m&&Math.abs((x-a)*w-(z-b)*u)<half+m);
const leaves=(x, z, k, m) => [-1,1].some(e => { const c=Math.cos(k), s=Math.sin(k), px=x-DOOR.x, pz=DOOR.half-e*z, u=clamp(px*s+pz*c,0,DOOR.long); return Math.hypot(px-u*s,pz-u*c)<DOOR.thick/2+m; });

// ---------- where one can walk ----------
export const BODY=.35, STEEP=.56, TALL=4; // STEEP: ground less level than this is rock that nobody can stand on (about 56 degrees)
// SOLID: [x, z, radius, null, 0, top] or [x, z, half along, half across, yaw, top]. top: how high it reaches; without it TALL over the ground.
const inside=(x, z, m, y) => SOLID.some(([a,b,r,w,yaw,top]) => { const dx=x-a, dz=z-b; if (Math.abs(dx)>r+(w||0)+m||Math.abs(dz)>r+(w||0)+m) return false; if (y!=null&&y>(top??ground(a,b)+TALL)-.3) return false; if (w==null) return dx*dx+dz*dz<(r+m)**2; const c=Math.cos(yaw*D), s=Math.sin(yaw*D), u=Math.max(0,Math.abs(dx*c+dz*s)-r), v=Math.max(0,Math.abs(dz*c-dx*s)-w); return u*u+v*v<m*m; });
export const lost=(x, z) => slabAt(x,z)===null&&(edge(x,z)<CLIFF[0]-.4&&!ZONES.some(Z => zoned(x,z,Z)<.4)||gorge(x,z)<5&&land(x,z)<1);
// Is this rock too steep to stand on? A steep strip that is only a low step, where two floors meet, doesn't count.
const sheer=(x, z) => { const [y,flat]=spot(x,z); return flat<STEEP&&[[.3,0],[-.3,0],[0,.3],[0,-.3]].some(([u,v]) => Math.abs(land(x+u,z+v)-y)>.33); };
// through: the witch is beaten and her gate open. bare: as if nothing stood there. doors: seconds since the great gate was pushed, or nothing.
export function open(x, z, through, bare, doors) { if (lost(x,z)) return false; if (slabAt(x,z)===null&&sheer(x,z)) return false; if (!through&&barred(x,z,BODY)) return false; if (Math.abs(x-DOOR.x)<4&&leaves(x,z,doorAt(doors??-1),BODY)) return false; return !!bare||!inside(x,z,BODY,ground(x,z)); }
// For somebody in the air, with their feet at y.
export function bars(x, z, y, through, doors) { if (!through&&y<ground(x,z)+TALL&&barred(x,z,BODY)) return true; if (Math.abs(x-DOOR.x)<4&&leaves(x,z,doorAt(doors??-1),BODY)) return true; return inside(x,z,BODY,y); }
export const caveAt=() => ({ r:99, edge:0 }), rock=() => false;
