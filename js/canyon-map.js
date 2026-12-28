// Orc Canyon, the way to Big Chop: what stands where, and the shape of the land. No drawing here.
// Metres: x from the west edge, z across (minus is north), y up. The names are those of island-map.js, so that the rules can use either.
import { SOLID } from './canyon-objects.js';
export const K=1, at=(x,z) => [x,z];
const D=Math.PI/180, clamp=(x,a,b) => Math.min(b,Math.max(a,x)), lerp=(a,b,k) => a+(b-a)*k, step=(a,b,x) => { x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };

// ---------- what stands where ----------
export const SPAWN={ at:[6,0] };
export const FIRES=[{ at:[70,6], name:'Skinners’ fire' },{ at:[172,0], name:'War camp' }];
export const CANNON={ at:[214,0], r:5 }, BOSS={ at:[266,0], r:21, up:22 };
export const CHEST={ at:[124.6,-34.6], face:[118,-28], r:.55, size:[1.25,.78,.86] }, CHEST2={ at:[185.6,-22.4], face:[181,-17], r:.45, size:[.9,.6,.62] };
export const PLATFORM={ x:[179,183], z:[-6,-2], up:2.5, ramp:-11.5 }; // the ramp goes up from z -11.5 to -6
export const MOBS=[
  { kind:'orcclub', at:[26,-7], patrol:[[26,-7],[26,7]] },
  { kind:'orcaxe', at:[40.5,-15], face:[43.5,-15] }, { kind:'orcclub', at:[43.5,-15], face:[40.5,-15] },
  { kind:'orcclub', at:[67,4.5], face:[70,6] }, { kind:'orcaxe', at:[67,7.5], face:[70,6] }, { kind:'orcclub', at:[78,6], face:[70,6] },
  { kind:'troll', at:[100,-7], face:[90,0] },
  { kind:'troll', at:[121,-33], face:[110.5,-20.5] }, { kind:'troll', at:[126,-30], face:[110.5,-20.5] },
  { kind:'bullhorn', at:[125,4], patrol:[[125,4],[139,4]] },
  { kind:'orcaxe', at:[169,0], face:[172,0] }, { kind:'orcclub', at:[173.5,2.6], face:[172,0] }, { kind:'orcaxe', at:[173.5,-2.6], face:[172,0] },
  { kind:'troll', at:[181,-4], face:[172,0] },
  { kind:'bullhorn', at:[200,-5], patrol:[[200,-5],[210,3]] },
  { kind:'orcclub', at:[203,7], face:[206,7] }, { kind:'orcaxe', at:[206,7], face:[203,7] },
  { kind:'chop', at:[266,0], face:[250,0] } ];

// ---------- where one can walk ----------
// Level places: x, z, radius, height. And ways between them: [x, z, height] at each bend, half their width, and what they are.
export const PADS=[[6,0,9,1],[26,0,8.6,1.5],[42,-15,6,2.5],[70,6,9,6],[82,0,5,6],[100,-7,2.2,12],[112.6,0,4,12],[132,4,12,10],[172,0,13,17],[180.5,-13,3.2,17],[184.5,-21,4,17],[205,0,12,21]];
export const WAYS=[
  { kind:'main', w:4, p:[[6,0,1],[15,0,1],[17.5,0,1.5],[34.5,0,1.5]] }, { kind:'main', w:3.2, p:[[34.5,0,1.5],[44,0,2.8],[56,0,5],[61.5,3,6],[70,6,6]] }, { kind:'main', w:3.2, p:[[70,6,6],[82,0,6],[87,0,6]] },
  { kind:'main', w:3, p:[[86,0,6],[108,0,11.4],[110,0,12],[113,0,12],[116.4,0,12]] }, { kind:'main', w:3, p:[[116.4,0,12],[121.6,2.2,10],[132,4,10]] },
  { kind:'main', w:3, p:[[132,4,10],[143.6,5,10],[149,8,11.2],[152,-9,14.2],[157.5,-10,15.6],[162,-5,17],[172,0,17]] },
  { kind:'main', w:4, p:[[172,0,17],[184.6,0,17],[196,0,21],[205,0,21]] },
  { kind:'side', w:2.4, p:[[35,-1,1.5],[37,-10,2.5],[42,-15,2.5]] },
  { kind:'ledge', w:1.25, p:[[82,-2,6],[82,-5,6],[85,-10.5,8.2],[95,-13.5,10.8],[101,-10.4,12],[104,-10.6,12],[108,-15.5,12],[112.6,-9,12],[112.8,-2,12]] },
  { kind:'side', w:1.9, p:[[108,-15.5,12],[110.6,-20.6,12],[113.2,-24,12]] },
  { kind:'run', w:2, p:[[81,2,6],[80,12,6],[82,17.5,6],[88,21.5,6.9],[100,23.5,8.5],[140,26.5,13.9],[157,20,16.4],[163,12.5,17],[166,8,17]] },
  { kind:'lane', w:1.7, p:[[160,-9,16.6],[163.4,-11.9,17],[168.5,-13.6,17],[176,-14.6,17],[180.5,-13,17]] }, { kind:'side', w:1.3, p:[[180.5,-14,17],[184.5,-20,17]] },
  { kind:'side', w:1.5, p:[[100.4,-10.2,12],[100,-7,12]] }, { kind:'side', w:1.8, p:[[181,-13,17],[181,-6,17]] } ]; // to the Troll above the Gullet from behind, and to the foot of the watch platform's ramp
const seg=(x,z,a,b) => { const dx=b[0]-a[0], dz=b[1]-a[1], t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1); return [Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t),lerp(a[2],b[2],t)]; };
// The den: a dome over a level floor, with a door towards the ledge.
const OUTLINE=[...Array(24)].map((_,i) => { const a=i*15*D, k=1+.05*Math.sin(i*2.3); return [118+15.2*k*Math.cos(a),-30+11.4*k*Math.sin(a)]; });
export const CAVE={ mid:[118,-30], floor:12, wall:3, high:7.2, top:22, door:{ a:Math.atan2(9.4,-7.4), half:11.5*D, high:4.4 } };
export function caveEdge(a) { const [cx,cz]=CAVE.mid, ux=Math.cos(a), uz=Math.sin(a); let far=0;
  OUTLINE.forEach((p,i) => { const q=OUTLINE[(i+1)%OUTLINE.length], ex=q[0]-p[0], ez=q[1]-p[1], det=ex*uz-ez*ux; if (Math.abs(det)<1e-9) return; const wx=p[0]-cx, wz=p[1]-cz, t=(ex*wz-ez*wx)/det, s=(ux*wz-uz*wx)/det; if (s>=0&&s<=1&&t>far) far=t; }); return far; }
export const caveAt=(x, z) => { const dx=x-CAVE.mid[0], dz=z-CAVE.mid[1], a=Math.atan2(dz,dx); return { a, r:Math.hypot(dx,dz), edge:caveEdge(a) }; };
const turn=(a, b) => Math.atan2(Math.sin(a-b),Math.cos(a-b));
export const lintel=a => { const u=turn(a,CAVE.door.a)/CAVE.door.half; return Math.abs(u)<1?CAVE.door.high*Math.sqrt(1-u**4):0; };
export const ceiling=k => CAVE.high*Math.sqrt(Math.max(0,1-(k*.80)**4));
const shelf=(x, z) => .9*step(-.4,2.6,(x-118)*.64-(z+30)*.77); // the back of the den lies a little higher
// d: metres to the edge of where one can walk, less than 0 inside. h: how high the floor is there. kind: whose floor it is.
export function floorAt(x, z) { let d=1e9, h=0, n=0, kind='';
  const take=(e, y, k) => { if (e<d) { d=e; kind=k; } const w=1/(Math.max(0,e)+.12)**4; h+=y*w; n+=w; };
  for (const [a,b,r,y] of PADS) take(Math.hypot(x-a,z-b)-r,y,'pad');
  for (const W of WAYS) { let e=1e9, y=0; for (let i=1;i<W.p.length;i++) { const s=seg(x,z,W.p[i-1],W.p[i]); if (s[0]<e) [e,y]=s; } take(e-W.w,y,W.kind); }
  if (Math.abs(x-118)<18&&Math.abs(z+30)<15) { const c=caveAt(x,z); take(c.r-c.edge+CAVE.wall,CAVE.floor+shelf(x,z),'den'); }
  return { d, h:h/n, kind }; }

// ---------- heights ----------
export const LOW=-12; // the plain under the rock
const LAND=[[-13,-20],[-4,-26],[10,-32],[40,-36],[75,-33],[92,-38],[104,-49],[122,-52],[137,-46],[150,-36],[176,-35],[196,-34],[212,-20],[220,-12],[221.5,0],[220,12],[214,21],[196,30],[165,33],[140,37],[110,34],[80,30],[40,26],[10,22],[-6,17],[-14,8]];
export function shore(x, z) { let best=1e9, inside=false; for (let i=0,j=LAND.length-1;i<LAND.length;j=i++) { const [ax,az]=LAND[j], [bx,bz]=LAND[i], dx=bx-ax, dz=bz-az, t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1); best=Math.min(best,Math.hypot(x-ax-dx*t,z-az-dz*t)); if ((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside; } return inside?best:-best; }
const hash=(x, y) => { const s=Math.sin(x*127.1+y*311.7)*43758.5453; return s-Math.floor(s); };
export const noise=(x, y) => { const i=Math.floor(x), j=Math.floor(y), u=step(0,1,x-i), v=step(0,1,y-j); return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v); };
// How high the walls are over the floor, along the level; and places where there is no wall, for the view: x, z, radius.
const WALLS=[[-20,3.4],[14,3.8],[34,5.2],[56,5.6],[84,8.2],[106,8],[116,5.6],[140,7],[170,6.4],[196,4.2],[222,1.6]];
const VIEWS=[[97,-6.5,6],[107,-7,6.5],[92,-7.5,5],[118.5,-3,4],[123,-5,5],[118.5,5,4],[176,-22.5,7],[222,0,13],[219,-10,8],[219,10,8]];
const wall=x => { for (let i=1;i<WALLS.length;i++) if (x<WALLS[i][0]) return lerp(WALLS[i-1][1],WALLS[i][1],clamp((x-WALLS[i-1][0])/(WALLS[i][0]-WALLS[i-1][0]),0,1)); return WALLS.at(-1)[1]; };
// Nothing may be higher than this between the start and the pit, or the pit could not be seen from there.
const cap=(x, z) => { const u=(x-6)/240; if (u<.05||u>1) return 99; const side=Math.abs(z)-(2+17*u); return 2.4+24.4*u+Math.max(0,side)*1.6; };
const terraces=(h, k) => { const s=2.1, i=Math.floor(h/s), f=h/s-i; return lerp(h,(i+step(.55,1,f))*s,k); };
export function height(x, z) {
  const db=Math.hypot(x-BOSS.at[0],z-BOSS.at[1]); if (x>232) { if (db<20.5) return BOSS.up-.7; const e=db+(noise(x/3,z/3)-.5)*2.4; return e<21.6?BOSS.up-.25:lerp(BOSS.up-.6,LOW,Math.min(1,terraces((e-21.6)/7*28,.85)/28)); }
  const { d, h:f }=floorAt(x,z), c=caveAt(x,z), dl=shore(x,z); if (d<=.6) return f;
  let k=1; for (const [a,b,r] of VIEWS) k=Math.min(k,step(r*.62,r,Math.hypot(x-a,z-b)));
  const u=d-.6, n=noise(x/9+4,z/9), up=(wall(x)*(.72+.56*n)*step(-.6,3.1,u)*1.06+Math.max(0,u-3)*.10)*k; let h=f+terraces(up,.75)+(noise(x/3.1,z/3.1)-.5)*.5*step(.4,2,u);
  if (d>.8) h=Math.min(h,Math.max(f,cap(x,z))); if (c.r<c.edge+2) h=Math.min(h,CAVE.floor+6);
  const e=dl+(noise(x/5,z/5+9)-.5)*3; return e>4.5?h:e<-2?LOW:lerp(LOW,h,Math.max(0,1-terraces(clamp((4.5-e)/6.5,0,1)*(h-LOW),.85)/(h-LOW||1))); }

// ---------- the land as triangles ----------
const S=1.15, X0=-26, Z0=-62, NX=Math.ceil((300-X0)/S), NZ=Math.ceil((48-Z0)/S), I=(i,j) => j*(NX+1)+i;
export const V=[], TRI=[]; const CELL=[];
export function survey() { if (V.length) return;
  for (let j=0;j<=NZ;j++) for (let i=0;i<=NX;i++) { const x=X0+(i+(hash(i,j*1.7)-.5)*.6)*S, z=Z0+(j+(hash(i*2.3,j)-.5)*.6)*S; V.push([x,height(x,z),z]); }
  for (let j=0;j<NZ;j++) for (let i=0;i<NX;i++) { const a=I(i,j), b=I(i+1,j), c=I(i+1,j+1), d=I(i,j+1), n=TRI.length; if (hash(i+.5,j+.5)<.5) TRI.push([a,c,b],[a,d,c]); else TRI.push([a,d,b],[b,d,c]); CELL.push([n,n+1]); } }
export function land(x, z) { survey(); const i0=Math.floor((x-X0)/S), j0=Math.floor((z-Z0)/S);
  for (const dj of [0,-1,1]) for (const di of [0,-1,1]) { const i=i0+di, j=j0+dj; if (i<0||j<0||i>=NX||j>=NZ) continue;
    for (const t of CELL[j*NX+i]) { const [A,B,C]=TRI[t].map(k => V[k]), det=(B[2]-C[2])*(A[0]-C[0])+(C[0]-B[0])*(A[2]-C[2]), u=((B[2]-C[2])*(x-C[0])+(C[0]-B[0])*(z-C[2]))/det, v=((C[2]-A[2])*(x-C[0])+(A[0]-C[0])*(z-C[2]))/det; if (u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6) return u*A[1]+v*B[1]+(1-u-v)*C[1]; } }
  return LOW; }
// The land as it is drawn, with the watch platform on it.
export function ground(x, z) { if (Math.hypot(x-BOSS.at[0],z-BOSS.at[1])<BOSS.r) return BOSS.up; const P=PLATFORM, y=land(x,z);
  return x>P.x[0]&&x<P.x[1]&&z<P.z[1]&&z>P.z[0]?17+P.up:x>P.x[0]+.6&&x<P.x[1]-.6&&z<=P.z[0]&&z>P.ramp?17+P.up*(z-P.ramp)/(P.z[0]-P.ramp):y; }

// ---------- the shortcut ----------
// Barred until someone pulls the lever at the top. size: of each gate, along the way, across it and up. dir: which way the ravine goes through the gate.
export const GATES=[{ at:[80.3,13.4], dir:[.34,.94] },{ at:[162.2,13.6], dir:[.62,-.78] }], GATE=[.55,4.8,3.9], LEVER={ at:[168.2,10.6] };
// Palisades behind the camps, on an arc OFF metres outside a level place: [place, from, to (degrees), height]. None where a way passes. And the rope along the drop of the goat ledge, from post to post.
const place=(x, z) => PADS.find(p => p[0]===x&&p[1]===z), CAMP=place(70,6), TOTEM=place(42,-15), YARD=place(132,4), WAR=place(172,0), YONDER=place(205,0);
export const RIMS=[[CAMP,20,160,3.2],[CAMP,200,340,3.0],[TOTEM,180,360,2.8],[YARD,-150,-30,3.4],[WAR,-175,-60,3.6],[WAR,30,150,3.4],[YONDER,-160,-25,3.6],[YONDER,25,160,3.6]], RIM={ off:.75, thick:.72, clear:.45 };
export const ROPES=[]; { const W=WAYS.find(w => w.kind==='ledge').p; let last=null;
  for (let s=2;s<6;s++) { const [a,b]=[W[s],W[s+1]], l=Math.hypot(b[0]-a[0],b[1]-a[1]), dx=(b[0]-a[0])/l, dz=(b[1]-a[1])/l; for (let u=0;u<l;u+=2.1) { const x=a[0]+dx*u-dz*1.2, z=a[1]+dz*u+dx*1.2; if (Math.hypot(x-100,z+7)<2.9||floorAt(x,z).d<-.4) { last=null; continue; } if (!last) ROPES.push(last=[]); last.push([x,z]); } } }
const BODY=.35; // how far from things the middle of a body stays
function fenced(x, z) {
  for (const [[a,b,r],from,to] of RIMS) { const u=Math.hypot(x-a,z-b)-r-RIM.off; if (Math.abs(u)>RIM.thick/2+BODY) continue; let w=Math.atan2(z-b,x-a)/D; while (w<from-2) w+=360; if (w<=to+2&&floorAt(a+Math.cos(w*D)*(r+RIM.off),b+Math.sin(w*D)*(r+RIM.off)).d>=RIM.clear) return true; }
  return ROPES.some(l => l.some((p,i) => i?seg(x,z,[...l[i-1],0],[...p,0])[0]<BODY:Math.hypot(x-p[0],z-p[1])<BODY+.08)); }
// Someone can go as far as the rock itself: to where the ground is no longer level with a floor nearby. up, down: how much higher or lower it may be. near, far: how far that floor may be away, for any floor and for the nearest one.
const ROCK={ up:.9, down:.7, near:1.6, far:3.2 }, FLAT=[[175.5,-22.5,5.5,17]]; // FLAT: level ground beside the secret ledge that is no floor of its own, as in PADS
function level(x, z) {
  const y=ground(x,z), good=w => y<=w+ROCK.up&&y>=w-ROCK.down; let d=1e9, h=0; const fits=(e, w) => { if (e<d) { d=e; h=w; } return e<ROCK.near&&good(w); };
  for (const [a,b,r,w] of [...PADS,...FLAT]) if (fits(Math.hypot(x-a,z-b)-r,w)) return true;
  for (const W of WAYS) for (let i=1;i<W.p.length;i++) { const [e,w]=seg(x,z,W.p[i-1],W.p[i]); if (fits(e-W.w,w)) return true; }
  return d<ROCK.far&&good(h); }
// For someone in the air, with their feet this high, as in island-map.js. Nobody jumps over a palisade, a rope or a shut gate.
export const DEEP=-3, TALL=4;
const gated=(x, z) => GATES.some(({ at:[a,b], dir:[u,w] }) => Math.abs((x-a)*u+(z-b)*w)<.65&&Math.abs((x-a)*w-(z-b)*u)<4.5);
export function bars(x, z, y, through) {
  if (x>232) return false; const c=caveAt(x,z); if (y<CAVE.top&&c.r<c.edge+.4&&c.r>c.edge-CAVE.wall-BODY&&Math.abs(turn(c.a,CAVE.door.a))>CAVE.door.half*.8) return true;
  return !through&&gated(x,z)||fenced(x,z)||SOLID.some(([a,b,r]) => Math.hypot(x-a,z-b)<r+BODY&&y<ground(a,b)+TALL); }
// through: the shortcut is open. bare: as if no rocks, huts and the like stood there; the fences still count, because the land behind them goes on.
export function open(x, z, through, bare) {
  if (x>232) return Math.hypot(x-BOSS.at[0],z-BOSS.at[1])<12; const f=floorAt(x,z); if (f.d>-BODY&&(f.d>10||f.kind==='den'||!level(x,z)||fenced(x,z))) return false;
  if (!through&&gated(x,z)) return false;
  return !!bare||!SOLID.some(([a,b,r]) => Math.hypot(x-a,z-b)<r+BODY); }
export function rock(x, y, z) { const c=caveAt(x,z); if (c.r>c.edge+.3||y>CAVE.top) return false; const k=c.r/(c.edge-CAVE.wall-.45); if (k<1) return y-CAVE.floor>ceiling(k)-.35; const m=.55/c.r; return y-CAVE.floor>=Math.min(lintel(c.a-m),lintel(c.a+m))-.3; }

// ---------- the catapult ----------
export const SHOT={ load:.9, fly:3.2, pull:11, mouth:[214.75,28.75,0], to:[257.5,BOSS.up,0] };
export function flight(t) { const { fly, pull, mouth:[mx,my,mz], to }=SHOT, u=clamp(t/fly,0,1), vy=(to[1]-my+pull*fly*fly/2)/fly; return [lerp(mx,to[0],u),my+vy*t-pull*t*t/2,lerp(mz,to[2],u),(to[0]-mx)/fly,vy-pull*t]; }
// Climbing into the arm of the catapult, t seconds after it began, from this place: first into the cup, then up with the arm. swing: how far the arm has come up, from 0 to 1.
const ease=u => step(0,1,u), ARM={ x:213.9, y:23.1, long:4.4, up:1.75 };
export const swing=t => ease((t-.62)/.28)*(1-ease((t-1.8)/1.6));
export const ride=(t, [x,y,z]) => { const k=ease(t/.4), u=ease((t-.62)/.28), a=u*ARM.up; return [lerp(x,ARM.x-Math.cos(a)*ARM.long,k),lerp(y,ARM.y+Math.sin(a)*ARM.long+.4,k)+Math.sin(k*Math.PI)*1.6*(1-u),lerp(z,0,k)]; };
