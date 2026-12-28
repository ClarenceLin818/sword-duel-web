// Kingsbell Road, the way to Sir Brightmane: what stands where, and the shape of the land. No drawing here.
// Metres: x from the west edge, z across (minus is north), y up. The names are those of island-map.js and canyon-map.js, so that the rules can use any of them.
// Nobody is ever stopped by something that can't be seen: the edge of where one can walk is a line in the land itself (see cleave), and along that line stands a bank, a wall or a parapet (see edges).
import { SOLID, WILD } from './kingdom-objects.js';
import { soar } from './sim.js';
export const K=1, at=(x,z) => [x,z];
const D=Math.PI/180, clamp=(x,a,b) => Math.min(b,Math.max(a,x)), lerp=(a,b,k) => a+(b-a)*k, step=(a,b,x) => { x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };

// ---------- what stands where ----------
export const SPAWN={ at:[6,0] };
export const FIRES=[{ at:[76,-4], name:'Guard camp' },{ at:[205,0], name:'Barracks' }];
export const CANNON={ at:[253.6,0], r:5 }, BOSS={ at:[321,0], r:13.2, up:17 };
export const PLATFORM={ x:[212.5,216.5], z:[2,6], up:2.5, ramp:11.5 }; // the ramp goes up from z 11.5 to 6


// ---------- where one can walk ----------
// Level places: x, z, radius, height. The last four are the green at the foot of the Wizards' tower, where one lands who jumps off its roof. And ways between them: [x, z, height] at each bend, half their width, and what they are.
export const PADS=[[6,0,9,1],[28,0,9,1.6],[45,16,6.5,2.6],[76,-4,10,6],[90,0,5,6],[107,7.4,2.3,12],[120.5,0,4.2,12],[205,0,14,17],[214.5,13.6,3.6,17],[219,22.5,4.2,17],[244,0,14,22],[130,10,4.6,10.5],[134.5,13,5,10.5],[140.5,14.5,5.6,10.5],[136.5,8,4.5,10.2]];
export const WAYS=[
  { kind:'main', w:4, p:[[6,0,1],[16,0,1],[19,0,1.6],[37,0,1.6]] }, { kind:'main', w:3.2, p:[[37,0,1.6],[47,0,2.8],[54.5,0,5],[63.5,0,5],[68,-2,6],[76,-4,6]] }, { kind:'main', w:3.2, p:[[76,-4,6],[90,0,6]] },
  { kind:'main', w:3.2, p:[[90,0,6],[94,0,6],[116,0,11.4],[118,0,12],[123.6,0,12]] }, { kind:'main', w:3.2, p:[[123.6,0,12],[129.2,-1.4,10],[141,-3,10]] },
  { kind:'yard', w:12, p:[[141,-3,10],[165,-3,10]] },
  { kind:'main', w:3.2, p:[[165,-3,10],[177,-3,10],[182,-4,11.4],[186.5,9.5,15],[191.5,9.5,16.4],[195.5,5,17],[205,0,17]] },
  { kind:'main', w:4, p:[[205,0,17],[219.2,0,17],[230.8,0,22],[244,0,22]] },
  { kind:'side', w:2.6, p:[[37,1,1.6],[39,10,2.6],[45,16,2.6]] },
  { kind:'ledge', w:1.4, p:[[90,2,6],[90,6,6],[93,11.5,8.2],[103,14.4,10.9],[108.6,12.6,12],[112.4,12.6,12],[116.4,15.6,12],[120.3,10,12],[120.6,2,12]] },
  { kind:'side', w:1.9, p:[[116.4,15.6,12],[118.3,20.8,12],[121,24.4,12]] }, { kind:'side', w:1.4, p:[[107.6,12.4,12],[107,7.4,12]] },
  { kind:'run', w:2, p:[[90,-2,6],[91,-9.5,6],[93.4,-16,6],[99.5,-20.8,6.9],[112,-22.8,8.6],[140,-23.2,12.2],[170,-23,15.2],[185,-20,16.6],[193.6,-12.8,17],[198.4,-8,17]] },
  { kind:'lane', w:1.7, p:[[192,9.4,16.5],[196.4,14.4,17],[203,15.4,17],[209.6,15.4,17],[214.5,13.6,17]] }, { kind:'side', w:1.5, p:[[214.8,14.6,17],[219,21.5,17]] }, { kind:'side', w:1.8, p:[[214.5,13,17],[214.5,6,17]] } ];
const seg=(x,z,a,b) => { const dx=b[0]-a[0], dz=b[1]-a[1], t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1); return [Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t),lerp(a[2],b[2],t)]; };
// The Wizards' tower: three round rooms above each other, and a balcony on the roof. The door faces the ledge.
// Storeys: 0 to 2 are the rooms, 3 the roof. From each a flight of stairs goes up along the wall. STAIRS: at how many degrees from the door each begins, seen from above; how far round it goes. A flight ends far from where the next begins, so one has to cross the room.
export const CAVE={ mid:[126,31], floor:12, wall:1.5, high:5.05, storey:5.5, top:28.5, r:14, door:{ a:Math.atan2(-10.2,-7.6), half:9.5*D, high:4.4 } };
export const STAIRS={ from:[150,345,180], arc:85, r:[9.95,12.5] }, LAST=3;
export const round=(deg, r) => { const a=CAVE.door.a+deg*D; return [CAVE.mid[0]+Math.cos(a)*r,CAVE.mid[1]+Math.sin(a)*r]; }; // a place in the tower: degrees from the door, metres from the middle
export const ROOF={ floor:28.5, r:12.9, home:round(85,5.5), chest:round(85,11), spots:[...[85,130,175,220,265,310,355,40].map(k => round(k,7.5))] };
// How far up flight k one is at x, z, from 0 to 1, if one is on it at all. Otherwise -1.
const flightAt=(k, x, z) => { const dx=x-CAVE.mid[0], dz=z-CAVE.mid[1], r=Math.hypot(dx,dz); if (r<STAIRS.r[0]||r>STAIRS.r[1]) return -1; const u=((((Math.atan2(dz,dx)-CAVE.door.a)/D-STAIRS.from[k])%360+360)%360)/STAIRS.arc; return u<=1?u:-1; };
// The storey somebody is on who was on storey s and now stands at x, z: halfway up a flight it changes. For every place outside the tower it is 0.
export function storey(x, z, s=0) { if (Math.hypot(x-CAVE.mid[0],z-CAVE.mid[1])>(s===LAST?RIM.out:CAVE.r)) return 0; for (const k of [s,s-1]) if (k>=0&&k<LAST) { const u=flightAt(k,x,z); if (u>=0) return u>.5?k+1:k; } return s; }
// The floor of storey s: a flight that goes up from it, and the one that comes up to it, are both part of it.
export function deck(x, z, s) { if (s===LAST&&Math.hypot(x-CAVE.mid[0],z-CAVE.mid[1])>RIM.in) return ROOF.floor+RIM.high+(merlon(x,z)?MERLON.high:0); for (const k of [s,s-1]) if (k>=0&&k<LAST) { const u=flightAt(k,x,z); if (u>=0) return CAVE.floor+(k+u)*CAVE.storey; } return CAVE.floor+s*CAVE.storey; }
// Can one be there on storey s? The balustrades beside the flights, the wall under the upper end of one and the rail over the lower end of one stop everybody.
function within(x, z, s) { const dx=x-CAVE.mid[0], dz=z-CAVE.mid[1], r=Math.hypot(dx,dz), a=(Math.atan2(dz,dx)-CAVE.door.a)/D; if (s===LAST&&r>RIM.in+.05&&r<RIM.out-.35) return true; if (r>(s===LAST?ROOF.r:STAIRS.r[1])-.4) return false;
  for (const k of [s,s-1]) if (k>=0&&k<LAST) { const w=((a-STAIRS.from[k])%360+360)%360, on=w<=STAIRS.arc, gap=.42/Math.max(1,r)/D; if (on&&Math.abs(r-STAIRS.r[0])<.42) return false; if (on&&r>STAIRS.r[1]-.35) return false; if (r>STAIRS.r[0]-.4&&(k===s?w>STAIRS.arc&&w<STAIRS.arc+gap:w>360-gap)) return false; } return true; }
export const RIM={ in:12.9, out:14.4, high:.7 }; // the wall round the roof: low enough to jump on to, and wide enough to stand on
// The blocks on that wall: [degrees from the door], how wide each is in degrees, from where to the wall's outer side, and how high. One can jump on to them too, and there is room to walk between them.
export const MERLON={ at:Array.from({ length:36 },(_,i) => i*10).filter(a => ![40,130,220,310].some(t => Math.abs(t-a)<9)), wide:4.2, in:13.8, high:.5 };
export function merlon(x, z) { const dx=x-CAVE.mid[0], dz=z-CAVE.mid[1], r=Math.hypot(dx,dz); if (r<MERLON.in||r>RIM.out) return false; const a=(Math.atan2(dz,dx)-CAVE.door.a)/D; return MERLON.at.some(t => Math.abs(((a-t)%360+540)%360-180)<MERLON.wide/2); }
// holds: what is in it: the spin attack in the large chest on the roof, a healing pot in the small one in the hidden garden.
export const CHEST={ holds:'spin', at:ROOF.chest, face:[126,31], up:LAST, r:.55, size:[1.25,.78,.86] }, CHEST2={ holds:'pot', at:[220.6,24.4], face:[216,18], r:.45, size:[.9,.6,.62] };
// up: the storey of the tower.
const TOWER=[{ kind:'wizard', at:round(180,5.5), face:round(0,12), up:0 }, { kind:'knight', at:round(300,6.5), face:round(236,11), up:1 }, { kind:'wizard', at:round(20,5), face:round(236,11), up:1 }, { kind:'wizard', at:round(125,6), face:round(70,11), up:2 }, { kind:'wizard', at:round(205,6.5), face:round(180,11), up:2 }, { kind:'grandwizard', at:ROOF.home, face:round(265,11), up:LAST }];
export const MOBS=[
  { kind:'knight', at:[28,-7], patrol:[[28,-7],[28,7]] },
  { kind:'knight', at:[43.5,16], face:[46.5,16] }, { kind:'knight', at:[46.5,16], face:[43.5,16] },
  { kind:'knight', at:[73,-5.6], face:[76,-4] }, { kind:'knight', at:[73,-2.4], face:[76,-4] }, { kind:'knight', at:[84.2,-4], face:[76,-4] },
  { kind:'wizard', at:[106.6,6], face:[97,0] },
  ...TOWER,
  { kind:'mounted', at:[153,-3], patrol:[[139,-3],[167,-3]] },
  { kind:'knight', at:[202,0], face:[205,0] }, { kind:'knight', at:[206.5,2.6], face:[205,0] }, { kind:'knight', at:[206.5,-2.6], face:[205,0] },
  { kind:'wizard', at:[213.4,3.6], face:[205,0] },
  { kind:'mounted', at:[241,-2.7], patrol:[[235.5,-6.5],[245,0]] },
  { kind:'knight', at:[241.5,9], face:[244.5,9] }, { kind:'knight', at:[244.5,9], face:[241.5,9] },
  { kind:'bright', at:[321,0], face:[305,0] } ];
export const caveEdge=() => CAVE.r;
export const caveAt=(x, z) => { const dx=x-CAVE.mid[0], dz=z-CAVE.mid[1]; return { a:Math.atan2(dz,dx), r:Math.hypot(dx,dz), edge:CAVE.r }; };
const turn=(a, b) => Math.atan2(Math.sin(a-b),Math.cos(a-b));
export const lintel=a => { const u=turn(a,CAVE.door.a)/CAVE.door.half; return Math.abs(u)<1?CAVE.door.high*Math.sqrt(1-u**4*.55):0; };
// d: metres to the edge of where one can walk, less than 0 inside. h: how high the floor is there. kind: whose floor it is.
export function floorAt(x, z) { let d=1e9, h=0, n=0, kind='';
  const take=(e, y, k) => { if (e<d) { d=e; kind=k; } const w=1/(Math.max(0,e)+.12)**4; h+=y*w; n+=w; };
  for (const [a,b,r,y] of PADS) take(Math.hypot(x-a,z-b)-r,y,'pad');
  for (const W of WAYS) { let e=1e9, y=0; for (let i=1;i<W.p.length;i++) { const s=seg(x,z,W.p[i-1],W.p[i]); if (s[0]<e) [e,y]=s; } take(e-W.w,y,W.kind); }
  const r=Math.hypot(x-CAVE.mid[0],z-CAVE.mid[1]); if (r<19) take(r-CAVE.r+CAVE.wall,CAVE.floor,'hall');
  return { d, h:h/n, kind }; }

// ---------- heights ----------
export const LOW=-14, BROOK=1.1; // the plain under the hill, and the water in the ravine
const LAND=[[-15,-15],[-5,-24],[12,-27],[36,-25],[60,-27],[80,-29],[104,-32],[140,-33],[172,-33],[198,-28],[220,-23],[246,-21],[259,-11],[261.4,0],[259,11],[248,20],[234,30],[216,33],[196,29],[172,24],[152,37],[139,50],[122,51],[105,44],[92,32],[70,29],[46,30],[18,25],[-5,19],[-15,9]];
export function shore(x, z) { let best=1e9, inside=false; for (let i=0,j=LAND.length-1;i<LAND.length;j=i++) { const [ax,az]=LAND[j], [bx,bz]=LAND[i], dx=bx-ax, dz=bz-az, t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1); best=Math.min(best,Math.hypot(x-ax-dx*t,z-az-dz*t)); if ((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside; } return inside?best:-best; }
const hash=(x, y) => { const s=Math.sin(x*127.1+y*311.7)*43758.5453; return s-Math.floor(s); };
export const noise=(x, y) => { const i=Math.floor(x), j=Math.floor(y), u=step(0,1,x-i), v=step(0,1,y-j); return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v); };
// How high the bank over the floor is, along the level; and places without one, for the view: x, z, radius.
const BANKS=[[-20,1.5],[50,1.6],[66,1.8],[90,2.4],[100,3.2],[118,2.8],[130,2.9],[178,3],[190,3.2],[216,3],[225,1.4],[232,0]];
const VIEWS=[[107,4.4,3.2],[124.8,4.6,3.6],[124.8,-4.8,3.6],[220,27,6.5],[225,23,4.5],[259,7,5]];
// The path between the overlook and the Wizards' tower: its walls are low, and the ground beside it stays below them. onPath: metres from its middle.
const PATH=[[120.6,3],[120.3,10],[116.4,15.6],[118.3,20.8]], PATH2=[[116.4,15.6],[112.4,12.6],[110.6,12.6]];
const onPath=(x, z) => { let e=1e9; if (x<100||x>132||z<-6||z>34) return e; for (const P of [PATH,PATH2]) for (let i=1;i<P.length;i++) e=Math.min(e,seg(x,z,[...P[i-1],0],[...P[i],0])[0]); return e; };
export const bank=x => { for (let i=1;i<BANKS.length;i++) if (x<BANKS[i][0]) return lerp(BANKS[i-1][1],BANKS[i][1],clamp((x-BANKS[i-1][0])/(BANKS[i][0]-BANKS[i-1][0]),0,1)); return 0; };
export const seen=(x, z) => { let k=1; for (const [a,b,r] of VIEWS) k=Math.min(k,step(r*.7,r,Math.hypot(x-a,z-b))); return k; };
// The ravine that the bridge crosses: how far x, z is from its middle.
export const ravine=(x, z) => Math.abs(x-59-1.5*Math.sin(z/8));
// Nothing may be higher than this between the start and the castle, or the castle could not be seen from there.
const cap=(x, z) => 2.6+.1*(x-6)+Math.max(0,Math.abs(z)-(1.5+.035*x))*1.4;
// The hill the town stands on.
export const town=(x, z) => Math.hypot((x-337)/(x>337?86:57),z/48)*50;
const cliff=(h, e) => { const s=2.4, k=clamp((4.2-e)/5.4,0,1)*(h-LOW), i=Math.floor(k/s), f=k/s-i; return Math.max(LOW,h-lerp(k,(i+step(.5,1,f))*s,.8)); };
// The edge of where one can walk runs along the sides of triangles, and so do the foot and the top of the bank, LIP and EDGE metres further out. The wall that stands on the edge covers the ground up to LIP, which stays as flat as the floor, so that the bank rises behind the wall and never through it.
export const LIP=.6, EDGE=1.25;
// The houses: the middle of the front, which way it looks, how wide and deep, and how high the door is (without it: as high as the hill there), how high the eaves are over that, how high the roof, whether its gable looks ahead, and how far the roof reaches over the side walls. The ground under a house and round it is level, so that it never runs through a wall or a roof.
export const HOUSES=[[68,-19,90,6.4,5.4,null,5.1,3.2,0,.65],[77,-19.4,90,7,5.6,null,5.3,3.4,0,.65],[70.6,11,-90,6.6,5.6,null,5.3,3.4,0,.65],[79.2,10.6,-90,7,5.6,null,5.3,3.8,1,.65],[85,-19,90,5.6,5,null,5.3,3.4,0,.65],...[[101.6,-4.2,90,5.6,5.4],[108,-4.2,90,6,5.6],[114.6,-4.2,90,5.8,5.4],[101.4,4.2,-90,4.6,5]].map((h,i) => [...h,floorAt(h[0],h[1]).h,5.5,3.2,i===1?1:0,.25]),[204,-17.2,90,8.6,5.6,17,5.8,3.4,0,.25]];
// DOORWAYS: a paved path from the nearest way to every door, [from, to] as [x, z, height]. They are ways like the others.
export const DOORWAYS=HOUSES.map(h => { const [a,b,yaw]=h, f=Math.sin(yaw*D); let q=0; while (q<14&&floorAt(a,b+f*q).d>-1.2) q+=.1; let to=q; while (to<q+8&&!(floorAt(a,b+f*to).kind==='main'&&floorAt(a,b+f*to).d<-.8)) to+=.2; if (to>=q+8) to=q+2.5; const y=floorAt(a,b+f*q).h; h[5]??=Math.min(hill(a,b),y+.18*q); return [[a,b+f*to,floorAt(a,b+f*to).h],[a,b+f*q,y],[a,b-f*.4,h[5]]]; });
for (const p of DOORWAYS) WAYS.push({ kind:'door', w:1.25, p:p.slice(1) });
export const doorway=(x, z) => { let e=9; if (x>62&&x<212) for (const p of DOORWAYS) if (Math.abs(x-p[0][0])<3) for (let i=1;i<p.length;i++) e=Math.min(e,seg(x,z,p[i-1],p[i])[0]); return e; }; // metres from the middle of the nearest such path
const housed=(x, z, m=0) => HOUSES.some(([a,b,yaw,w,dep]) => { const u=(z-b)*-Math.sin(yaw*D); return Math.abs(x-a)<w/2+m&&u>-m&&u<dep+m; });
const plot=(x, z, h, d) => { if (x>62&&x<212&&d>LIP) for (const [a,b,yaw,w,dep,y] of HOUSES) { const s=Math.sin(yaw*D), u=(z-b)*-s, e=Math.max(Math.abs(x-a)-w/2,-u,u-dep)-.7; if (e<1.8) h=lerp(h,Math.min(h,y-.05),(1-step(0,1.8,e))*step(LIP,LIP+.35,d)); } return h; };
export const height=(x, z, q=floorAt(x,z)) => plot(x,z,hill(x,z,q),q.d);
function hill(x, z, q=floorAt(x,z)) {
  if (x>270) return Math.hypot(x-BOSS.at[0],z-BOSS.at[1])<40?(town(x,z)<49?BOSS.up-.12:cliff(BOSS.up-.12,53-town(x,z)+(noise(x/4,z/4)-.5)*2)):cliff(BOSS.up-.12,53-town(x,z)+(noise(x/4,z/4)-.5)*2);
  const { d, h:f }=q; if (d<=0) return f;
  const n=noise(x/9+4,z/9), k=seen(x,z)*step(5,12,onPath(x,z)), far=Math.max(0,d-EDGE); let h=f+k*(bank(x)*step(LIP,EDGE,d)+step(0,6,far)*(n-.25)*2.4+Math.min(far,12)*.06);
  if (d>EDGE) h=Math.min(h,Math.max(f+k*bank(x)*.8,cap(x,z)));
  const g=ravine(x,z); if (g<5) h=Math.min(h,lerp(.2+noise(x,z)*.4,h,step(2.6,4.4,g)));
  const e=shore(x,z)+(noise(x/5,z/5+9)-.5)*3; return e>4.2?h:e<-2?LOW:cliff(h,e); }

// What the floor of the ways is made of. Every area has one ground throughout, whatever ways and places meet in it, and it changes only at a gate, a bridge or the end of a street: the fields and the camp are meadow with a road, the back lane between its two gates is earth, the jousting yard is sand, the green under the tower is grass, everything else is cobblestone.
const ROADS=WAYS.filter(W => W.kind==='main').flatMap(W => W.p.slice(1).map((b,i) => [W.p[i],b,Math.min(W.w,3.2)])).filter(([a]) => a[0]<85);
export function paving(x, z, q=floorAt(x,z), n=noise(x/3.3,z/3.3)) { const past=({ at:[a,b], dir:[u,w] }) => (x-a)*u+(z-b)*w;
  if (Math.abs(x-59)<5) return 'slab'; if (x<85) { if (q.kind==='door'||doorway(x,z)<1.15) return 'cobble'; const fire=Math.min(...FIRES.map(f => Math.hypot(x-f.at[0],z-f.at[1])))<3.6; if (!fire&&ROADS.some(([a,b,w]) => seg(x,z,a,b)[0]<w-.7+(n-.5)*.9)) return 'road'; return fire?'dirt':'meadow'; }
  if (q.kind==='run'&&past(GATES[0])>0&&past(GATES[1])<0) return 'dirt'; if (q.kind==='hall') return 'cobble'; if (x>125&&x<147&&z>4.2&&q.kind==='pad') return 'meadow';
  return x>129&&x<177?'sand':'cobble'; }

// ---------- the land as triangles ----------
const S=1.15, X0=-28, Z0=-58, NX=Math.ceil((434-X0)/S), NZ=Math.ceil((60-Z0)/S), I=(i,j) => j*(NX+1)+i;
export const V=[], TRI=[], OF=[]; const CELL=[];
export function survey() { if (V.length) return;
  const far=(x,z) => x>270?9:floorAt(x,z).d, P=[]; for (let j=0;j<=NZ;j++) for (let i=0;i<=NX;i++) { const x=X0+i*S, z=Z0+j*S, d=far(x,z); let p=[x+(hash(i,j*1.7)-.5)*.55*S,z+(hash(i*2.3,j)-.5)*.55*S];
      if (d>-S*1.5&&d<EDGE+S) p=[x,z]; for (const to of [0,LIP,EDGE]) if (Math.abs(d-to)<.17) { const g=.02, u=(far(x+g,z)-far(x-g,z))/(2*g), v=(far(x,z+g)-far(x,z-g))/(2*g), l=u*u+v*v||1; p=[x-u*(d-to)/l,z-v*(d-to)/l]; break; } P.push(p); }
  const DS=P.map(([x,z]) => { const d=far(x,z); return [0,LIP,EDGE].find(to => Math.abs(d-to)<.012)??d; }), cuts=new Map();
  // Where the line d=to crosses the side from a to b.
  const cut=(a, b, to) => { if (a>b) [a,b]=[b,a]; const key=a+'_'+b; if (cuts.has(key)) return cuts.get(key); let lo=0, hi=1; const up=DS[b]>DS[a]; for (let n=0;n<14;n++) { const m=(lo+hi)/2, d=far(lerp(P[a][0],P[b][0],m),lerp(P[a][1],P[b][1],m)); if ((d>to)===up) hi=m; else lo=m; } const m=(lo+hi)/2; P.push([lerp(P[a][0],P[b][0],m),lerp(P[a][1],P[b][1],m)]); DS.push(to); cuts.set(key,P.length-1); return P.length-1; };
  const cleave=(list, to) => list.flatMap(t => { const s=t.map(i => Math.sign(DS[i]-to)); if (!s.includes(1)||!s.includes(-1)) return [t];
    if (s.includes(0)) { const k=s.indexOf(0), a=t[k], b=t[(k+1)%3], c=t[(k+2)%3], m=cut(b,c,to); return [[a,b,m],[a,m,c]]; }
    const k=s.findIndex((q,i) => s[(i+1)%3]!==q&&s[(i+2)%3]!==q), a=t[k], b=t[(k+1)%3], c=t[(k+2)%3], m=cut(a,b,to), n=cut(a,c,to); return [[a,m,n],[m,b,c],[m,c,n]]; });
  for (let j=0;j<NZ;j++) for (let i=0;i<NX;i++) { const a=I(i,j), b=I(i+1,j), c=I(i+1,j+1), d=I(i,j+1), from=TRI.length; for (const t of [0,LIP,EDGE].reduce(cleave,hash(i+.5,j+.5)<.5?[[a,c,b],[a,d,c]]:[[a,d,b],[b,d,c]])) TRI.push(t); CELL.push([from,TRI.length]); }
  P.forEach(([x,z],i) => { const q=x>270?{ d:9, h:0 }:floorAt(x,z); V.push([x,height(x,z,{ ...q, d:DS[i] }),z]); });
  // The grass beside the ways is smoothed, so that the hill rolls softly and has no sharp peaks. The cliffs, the ravine and everything up to the back of the walls stay as they are, and right behind a wall the ground may only sink.
  const near=V.map(() => new Set()); for (const [a,b,c] of TRI) { near[a].add(b).add(c); near[b].add(a).add(c); near[c].add(a).add(b); }
  const soft=V.map(([x,,z],i) => x<262&&DS[i]>LIP+.01&&shore(x,z)+(noise(x/5,z/5+9)-.5)*3>4.4&&ravine(x,z)>5.2), first=V.map(v => v[1]);
  for (let n=0;n<14;n++) { const y=V.map(v => v[1]); V.forEach((v,i) => { if (!soft[i]) return; let s=0; for (const k of near[i]) s+=y[k]; let h=lerp(y[i],s/near[i].size,.6); if (DS[i]<=EDGE+.01) h=Math.max(first[i]-1,Math.min(h,first[i])); v[1]=Math.min(h,plot(v[0],v[2],h,DS[i])); }); } }
export function land(x, z) { survey(); const i0=Math.floor((x-X0)/S), j0=Math.floor((z-Z0)/S); let last=null;
  for (const dj of [0,-1,1]) for (const di of [0,-1,1]) { const i=i0+di, j=j0+dj; if (i<0||j<0||i>=NX||j>=NZ) continue; const [from,to]=CELL[j*NX+i];
    for (let t=from;t<to;t++) { const T=TRI[t], A=V[T[0]], B=V[T[1]], C=V[T[2]], det=(B[2]-C[2])*(A[0]-C[0])+(C[0]-B[0])*(A[2]-C[2]); if (Math.abs(det)<1e-7) continue; const u=((B[2]-C[2])*(x-C[0])+(C[0]-B[0])*(z-C[2]))/det, v=((C[2]-A[2])*(x-C[0])+(A[0]-C[0])*(z-C[2]))/det; if (u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6) return u*A[1]+v*B[1]+(1-u-v)*C[1]; if (!last&&u>=-.02&&v>=-.02&&u+v<=1.02) last=u*A[1]+v*B[1]+(1-u-v)*C[1]; } }
  return last??LOW; }
// The land as it is drawn, with the watch platform on it.
// up: the storey, for somebody in the tower.
export function ground(x, z, up=0) { if (Math.hypot(x-CAVE.mid[0],z-CAVE.mid[1])<(up===LAST?RIM.out:CAVE.r-(up?0:CAVE.wall-.02))) return deck(x,z,up); if (Math.hypot(x-BOSS.at[0],z-BOSS.at[1])<BOSS.r) return BOSS.up; if (x>252) { const q=beyond(x,z); if (q.d<=.4) return q.h; } const P=PLATFORM, y=land(x,z);
  return x>P.x[0]&&x<P.x[1]&&z>P.z[0]&&z<P.z[1]?17+P.up:x>P.x[0]+.6&&x<P.x[1]-.6&&z>=P.z[1]&&z<P.ramp?17+P.up*(P.ramp-z)/(P.ramp-P.z[1]):y; }

// ---------- the shortcut ----------
// Barred until someone pulls the lever at the top. size: of each gate, along the way, across it and up. dir: which way the lane goes through the gate.
export const GATES=[{ at:[92.1,-12.5], dir:[.346,-.938] },{ at:[190.4,-15.5], dir:[.767,.642] }], GATE=[.55,4.4,3.6], LEVER={ at:[199.6,-10.6] };
// ---------- once Sir Brightmane is beaten ----------
// The two wickets of the square open. To the west a road leads to a gatehouse, where a lever lowers the drawbridge to the terrace. To the east lies the castle, whose doors one pushes open. State, as `after`: { bridge, doors } in seconds since each began, or -1; nothing at all while he still stands.
export const BRIDGE={ z:7, w:2.2, from:263, hinge:[275,19.4], top:22, time:5.2, mouth:256.3 }, LEVER2={ at:[282.2,8.8] };
export const ROAD=[[254,7,22],[263,7,22],[275,7,19.4],[285,7,17],[291,4.4,17],[297,.4,17],[312,0,17]];
export const BOXES=[[331,338,2.1],[336.5,375,4.2],[373.6,409,10]], HALL={ x:[372.6,409.4], half:10, high:12.4 }, DOOR={ x:371.9, half:4.25, long:4.2, high:8.6, thick:.7, strain:2.2, push:7, swing:5, slip:.65, wide:1.54 };
export const PILLARS=[379.4,384.4,389.4,394.4,399.4].flatMap(x => [[x,-6.2,.65],[x,6.2,.65]]), THRONES=[[407.2,0,.9,1.1],[407.4,-3.6,.68,.85],[407.4,3.6,.68,.85]], TABLES=[[386.9,-8.5,2.3,.5],[386.9,8.5,2.3,.5],[396.9,-8.5,2.3,.5],[396.9,8.5,2.3,.5]];
// How far the leaves have swung, in radians, t seconds after the player laid their hands on them: they strain and nothing moves, then they walk the doors open step by step, and after a last shove the leaves swing on by themselves.
export const doorAt=t => { const { strain:a, push:b, swing:c, slip, wide }=DOOR; if (t<=0) return 0; if (t<a) return .004*Math.max(0,Math.sin(t*9))*step(.7,1.6,t); if (t<a+b) { const u=(t-a)/b, s=u-Math.sin(u*Math.PI*10)/(Math.PI*10)*.75; return slip*s**1.4; } const v=slip*1.4*.25/b*2, w=clamp((t-a-b)/c,0,1); return slip*(2*w**3-3*w*w+1)+wide*(3*w*w-2*w**3)+v*c*(w**3-2*w*w+w); };
// Where a hand rests on its leaf, metres before the doors' line and from the middle.
export const handAt=k => { const { half, long, thick }=DOOR, h=Math.max(.27,half-long*Math.cos(k)+.12), s=(half-h)/Math.cos(k); return [s*Math.sin(k)-thick/2/Math.cos(k),h]; };
export const bridgeAt=t => { const u=clamp(t/BRIDGE.time,0,1); return t<0?0:u<.92?(u/.92)**2.2:1-.012*Math.sin((u-.92)/.08*Math.PI); }; // 0 raised, 1 down
// The lever works both ways. after.lift: seconds since it was pulled to raise the bridge again, or not there. It answers again once the bridge stands still.
export const bridgeNow=after => after.lift>=0?1-step(0,1,after.lift/BRIDGE.time):bridgeAt(after.bridge), bridgeStill=after => !(after.lift>=0)&&(after.bridge<0||after.bridge>=BRIDGE.time);
// d and h as in floorAt, for the ways beyond the square.
export function beyond(x, z) { if (x<252||x>411) return { d:9, h:17 }; let d=9, h=17; for (let i=1;i<ROAD.length;i++) { const [e,y]=seg(x,z,ROAD[i-1],ROAD[i]); if (e-BRIDGE.w<d) { d=e-BRIDGE.w; h=y; } } for (const [a,b,w] of BOXES) { const e=Math.max(a-x,x-b,Math.abs(z)-w); if (e<d) { d=e; h=17+(x>380?.5*step(403.4,404.6,x):0); } } return { d, h }; }
function past(x, z, after) { if (x<BRIDGE.mouth-.3&&floorAt(x,z).d<=-.4) return false; if (beyond(x,z).d>-.4) return false; if (x<279&&bridgeNow(after)<1&&!(x>BRIDGE.hinge[0]+.9)) return false; if (x<300) return Math.hypot(x-LEVER2.at[0],z-LEVER2.at[1])>.5;
  if (x>370.6&&x<377) { const k=doorAt(after.doors); for (const e of [-1,1]) { const c=Math.cos(k), s=Math.sin(k), px=x-DOOR.x, pz=DOOR.half-e*z, u=clamp(px*s+pz*c,0,DOOR.long); if (Math.hypot(px-u*s,pz-u*c)<DOOR.thick/2+.3) return false; } if (k<.3&&x>DOOR.x-.7) return false; }
  return !PILLARS.some(([a,b,r]) => Math.hypot(x-a,z-b)<r+.35)&&![...THRONES,...TABLES].some(([a,b,u,v]) => Math.abs(x-a)<u+.35&&Math.abs(z-b)<v+.35); }
// Is x, z, for a body this wide, inside something that stands there? SOLID holds round things as [x, z, radius] and square ones as [x, z, half along, half across, yaw].
const inside=(x, z, m, up) => SOLID.some(([a,b,r,w,yaw,q]) => { if ((q||0)!==up) return false; if (w==null) return Math.hypot(x-a,z-b)<r+m; const c=Math.cos(yaw*D), s=Math.sin(yaw*D), dx=x-a, dz=z-b, u=Math.max(0,Math.abs(dx*c+dz*s)-r), v=Math.max(0,Math.abs(dz*c-dx*s)-w); return Math.hypot(u,v)<m; });
// after: see above. through: the shortcut is open. bare: as if no carts, stalls and the like stood there.
// ---------- the land beside the ways ----------
// Whoever comes down there from above can walk on over the hill, and hop over a wall back on to a way. From a way nobody gets out there. It is over only where the hill ends, and in the brook.
export const lost=(x, z) => x>262||shore(x,z)+(noise(x/5,z/5+9)-.5)*3<3.6||ravine(x,z)<5&&land(x,z)<BROOK+2;
// How wide the walls at the edge are, and how high.
const WALLS={ field:[.55,1.42], cobble:[.8,2.2], parapet:[.55,1.06], town:[.65,2.98], yard:[.65,2.75], castle:[1.05,3.9] };
export const beside=(x, z) => x>262?9:floorAt(x,z).d; // metres from the nearest way
const roofAt=(x, z) => { for (const [a,b,yaw,w,dep,y,eaves,rh,front,side] of HOUSES) { const s=-Math.sin(yaw*D), u=(z-b)*s-dep/2, v=x-a, e=front?Math.abs(v)/(w/2+side):Math.abs(u)/(dep/2+.65); if (Math.abs(v)>w/2+side||Math.abs(u)>dep/2+.65) continue; return { h:y+eaves+rh*(1-e), low:y+eaves, inner:Math.abs(v)<w/2+.3&&Math.abs(u)<dep/2+.3, way:front?[Math.sign(v)||1,0]:[0,s*(Math.sign(u)||1)] }; } return null; };
// What somebody whose feet are at height y stands on out there, 99 where something is in their way. slip: the way they slide, from a roof, a rock or the top of a tower.
export function wild(x, z, y) { const q=floorAt(x,z); let h=land(x,z), slip=null; if (q.d>0&&q.d<1.05) { const s=WALLS[styleAt(x,z,q.kind)]; if (s&&q.d<s[0]) h=Math.max(h,q.h+(s[0]===.8?Math.max(1.9,bank(x)+.3):s[1])); }
  const r=roofAt(x,z); if (r) { if (y>r.h-1) { if (r.h>h) { h=r.h; slip=r.way; } } else if (r.inner) h=99; }
  for (const [a,b,w,top] of WILD) { const dx=x-a, dz=z-b, l=Math.hypot(dx,dz); if (l>w+.3) continue; if (y>top-1) { if (top>h) { h=top; slip=l>.01?[dx/l,dz/l]:[1,0]; } } else h=99; }
  return { h, slip }; }
// From the hill one can always get back over the wall beside one: where one lands who jumps off at x, z towards yaw, [x, z, how high the wall in between is], or null where no way is near or a house or tower is in between.
export function over(x, z, yaw, through) { const s=Math.sin(yaw), c=Math.cos(yaw), y=land(x,z); let top=y; for (let q=.2;q<=3.4;q+=.2) { const u=x+s*q, v=z+c*q; if (open(u,v,through,false,null,0)) return top>y+7?null:[u+s*.3,v+c*.3,top]; const h=floorAt(u,v).d<=0?floorAt(u,v).h:wild(u,v,y+8).slip?99:wild(u,v,y).h; if (h>90) return null; top=Math.max(top,h); } return null; }
export function open(x, z, through, bare, after, up=0) {
  if (up||Math.hypot(x-CAVE.mid[0],z-CAVE.mid[1])<STAIRS.r[1]-.4) return within(x,z,up)&&(!!bare||!inside(x,z,.35,up));
  if (after&&x>250&&past(x,z,after)) return true; if (x>272) return Math.hypot(x-BOSS.at[0],z-BOSS.at[1])<12; if (floorAt(x,z).d>-.4&&!(x>252&&x<BRIDGE.mouth-.4&&Math.abs(z-BRIDGE.z)<BRIDGE.w-.1)) return false;
  if (!through&&GATES.some(({ at:[a,b], dir:[u,w] }) => Math.abs((x-a)*u+(z-b)*w)<.65&&Math.abs((x-a)*w-(z-b)*u)<3)) return false;
  return !!bare||!inside(x,z,.35,0); }
export function rock(x, y, z) { if (x>62&&x<212&&housed(x,z,.1)&&HOUSES.some(h => Math.abs(x-h[0])<h[3]/2+.2&&Math.abs(z-h[1])<h[4]+.2&&y<h[5]+h[6])) return true; if (x>369.6) return x<411&&Math.abs(z)<17&&y<BOSS.up+14&&(x<HALL.x[0]?!(Math.abs(z)<DOOR.half&&y<BOSS.up+DOOR.high):Math.abs(z)>HALL.half-.15||y>BOSS.up+HALL.high-.2||x>HALL.x[1]-.15); const c=caveAt(x,z); if (c.r>CAVE.r+.5||y>ROOF.floor+RIM.high) return false; const h=y-CAVE.floor;
  if (c.r>CAVE.r-CAVE.wall-.15) { if (h>LAST*CAVE.storey) return c.r>RIM.in; const m=.45/c.r; return h>=Math.min(lintel(c.a-m),lintel(c.a+m))-.3; }
  for (const [a,b,r,w,yaw,q] of SOLID) if (r===.75||w===1.3||w===1.5) { const f=(q||0)*CAVE.storey, s=Math.sin((yaw||0)*D), e=Math.cos((yaw||0)*D), dx=x-a, dz=z-b; if (Math.abs(dx)<2.2&&Math.abs(dz)<2.2&&h>=f&&h<f+(w?w>1.4?3.6:2.8:5)&&(w?Math.abs(dx*e+dz*s)<r+.2&&Math.abs(dz*e-dx*s)<w+.2:Math.hypot(dx,dz)<.75)) return true; }
  for (let k=0;k<LAST;k++) { const lean=c.r>STAIRS.r[0]-.5&&c.r<STAIRS.r[0]?STAIRS.r[0]/c.r+.001:1, u=flightAt(k,CAVE.mid[0]+(x-CAVE.mid[0])*lean,CAVE.mid[1]+(z-CAVE.mid[1])*lean); if (lean>1&&u>=0&&h>=k*CAVE.storey&&h<(k+u)*CAVE.storey+1.1) return true; if (u>=0&&h>=k*CAVE.storey&&h<(k+u)*CAVE.storey) return true; const s=(k+1)*CAVE.storey; if (u<0&&h>s-.5&&h<s) return true; } return false; }

// For someone in the air, with their feet this high (see island-map.js): what stops them. DEEP: below this height somebody is lost.
export const DEEP=-3, TALL=4;
export function bars(x, z, y, through, up=0) { const c=caveAt(x,z); if (up===LAST) return inside(x,z,.35,up); if (up) return !within(x,z,up)||inside(x,z,.35,up); if (c.r<CAVE.r+.35&&y<ROOF.floor) { const h=lintel(c.a); if (c.r>CAVE.r-CAVE.wall-.35?!h||y>CAVE.floor+h-1.6:y>CAVE.floor+CAVE.storey) return true; }
  if (!through&&GATES.some(({ at:[a,b], dir:[u,w] }) => Math.abs((x-a)*u+(z-b)*w)<.65&&Math.abs((x-a)*w-(z-b)*u)<3)) return true; return y<ground(x,z)+TALL&&inside(x,z,.35,0); }

// ---------- the edges ----------
// What stands along the edge of where one can walk: [x, z, which way is out, length, how high the floor is, style]. Drawn in kingdom-world.js.
// field: a low wall of loose stones. cobble: a higher one of cobblestones. parapet: a waist-high wall to look over. town, castle: high walls.
export function styleAt(x, z, kind) { if (x>62&&x<212&&housed(x,z,.12)) return ''; // the house itself is the wall there
  if (Math.hypot(x-CAVE.mid[0],z-CAVE.mid[1])<CAVE.r+.4) return ''; if (ravine(x,z)<5.6&&Math.abs(z)<5) return 'parapet';
  if (x<54) return 'field'; if (seen(x,z)<1||onPath(x,z)<3.2&&(kind==='ledge'||kind==='side'||kind==='hall'||kind==='pad')) return 'parapet'; if (kind==='run') return x>184?'castle':'cobble'; if (x<92) return 'cobble'; if (kind==='yard') return 'yard'; if (x<131) return 'town'; if (x<186&&kind!=='main') return 'yard'; if (x>226) return 'parapet'; if (x>218&&kind==='main') return 'parapet'; return 'castle'; }
export function edges(long=2.1) { const G=.5, x0=-6, z0=-32, W=Math.ceil(268/G), H=Math.ceil(82/G), D0=new Float64Array((W+1)*(H+1)), out=[], links=new Map(), pts=new Map();
  for (let j=0;j<=H;j++) for (let i=0;i<=W;i++) D0[j*(W+1)+i]=floorAt(x0+i*G,z0+j*G).d||1e-9;
  const point=(a, b) => { const k=a<b?a+'_'+b:b+'_'+a; if (!pts.has(k)) { const u=D0[a]/(D0[a]-D0[b]), p=q => [x0+q%(W+1)*G,z0+Math.floor(q/(W+1))*G], [ax,az]=p(a), [bx,bz]=p(b); pts.set(k,[lerp(ax,bx,u),lerp(az,bz,u)]); } return k; }, join=(a, b) => { for (const [p,q] of [[a,b],[b,a]]) links.has(p)?links.get(p).push(q):links.set(p,[q]); };
  for (let j=0;j<H;j++) for (let i=0;i<W;i++) { const a=j*(W+1)+i, c=[a,a+1,a+W+2,a+W+1], cut=[0,1,2,3].filter(k => D0[c[k]]<0!==D0[c[(k+1)%4]]<0).map(k => point(c[k],c[(k+1)%4])); for (let k=0;k+1<cut.length;k+=2) join(cut[k],cut[k+1]); }
  const been=new Set(); for (const s of links.keys()) { if (been.has(s)) continue; const line=[pts.get(s)]; been.add(s); let p=s; for (;;) { const q=links.get(p).find(n => !been.has(n)); if (!q) break; been.add(q); line.push(pts.get(q)); p=q; } if (links.get(p).includes(s)) line.push(pts.get(s));
    let from=line[0], n0=0; const off=n => { const [ax,az]=from, dx=line[n][0]-ax, dz=line[n][1]-az, l=Math.hypot(dx,dz)||1; let w=0; for (let k=n0+1;k<n;k++) w=Math.max(w,Math.abs((line[k][0]-ax)*dz-(line[k][1]-az)*dx)/l); return w; }; // a wall leaves the edge by no more than .13 m
    for (let i=1;i<line.length;i++) { const l=Math.hypot(line[i][0]-from[0],line[i][1]-from[1]); if (l<long&&i<line.length-1&&!(l>.45&&off(i+1)>.13)) continue; if (l<.1) continue; const to=line[i], x=(from[0]+to[0])/2, z=(from[1]+to[1])/2, dx=(to[0]-from[0])/l, dz=(to[1]-from[1])/l, e=floorAt(x-dz*.4,z+dx*.4).d>floorAt(x+dz*.4,z-dx*.4).d?1:-1, q=floorAt(x-dz*e*-.3,z+dx*e*-.3); out.push({ a:from, b:to, x, z, ox:-dz*e, oz:dx*e, l, h:q.h, ha:floorAt(...from).h, hb:floorAt(...to).h, style:styleAt(x,z,q.kind) }); from=to; n0=i; } }
  return out; }

// ---------- the catapult ----------
// It stands on the terrace. The player climbs into the bowl of its arm and is thrown over the gorge into the square. ARM: its axle, how long it is, and how far it swings.
const ease=u => step(0,1,u); export const ARM={ x:253.5, y:24.1, long:4.4, up:1.75 };
export const SHOT={ load:.9, fly:3.4, pull:11, mouth:[ARM.x-Math.cos(ARM.up)*ARM.long,ARM.y+Math.sin(ARM.up)*ARM.long+1.3,0], to:[312.2,BOSS.up,0] };
export function flight(t) { const { fly, pull, mouth:[mx,my,mz], to }=SHOT, u=clamp(t/fly,0,1), vy=(to[1]-my+pull*fly*fly/2)/fly; return [lerp(mx,to[0],u),my+vy*t-pull*t*t/2,lerp(mz,to[2],u),(to[0]-mx)/fly,vy-pull*t]; }
// Climbing in, t seconds after it began, from this place: first into the bowl, then up with the arm. swing: how far the arm has come up, from 0 to 1.
export const swing=t => ease((t-.62)/.28)*(1-ease((t-1.8)/1.6));
export const ride=(t, [x,y,z]) => { const k=ease(t/.4), u=ease((t-.62)/.28), a=u*ARM.up; return [lerp(x,ARM.x-Math.cos(a)*ARM.long,k),lerp(y,ARM.y+Math.sin(a)*ARM.long+.4,k)+Math.sin(k*Math.PI)*1.6*(1-u),lerp(z,0,k)]; };

// ---------- how high a fighter's ground is ----------
// For the rules in island.js. f.up: the storey they are on. f.out: they are on the land beside the ways, or falling on to it. In the air it counts how high their feet are: over a roof or a wall they come down on it, against its side they are stopped (99).
export function stand(f, x=f.x, z=f.z) {
  const r=Math.hypot(x-CAVE.mid[0],z-CAVE.mid[1]), up=f.up||0, off=up===LAST&&r>=RIM.out; if (up&&!off) return ground(x,z,up); if (!off&&!f.out||r<CAVE.r) return ground(x,z,0);
  if (x>252&&beyond(x,z).d<=.4||floorAt(x,z).d<=0) return ground(x,z,0); return wild(x,z,f.aloft?f.base+soar(f):-1e9).h; }
