// The land of a map in a kingdom: a hill with paved ways, walls along their edges, houses, a brook and a tower with floors above each other. It takes the same list as area-land.js and gives back the same names, so a map of areas (area.js) can be built on either; a look says which (LOOK.land). It is the way Kingsbell Road's ground was worked out, but for any list. No drawing here.
// Nobody is ever stopped by something that can't be seen: the edge of where one can walk is a line in the land itself (see cleave), and along that line stands a bank, a wall or a parapet (see edges).
// What it takes besides what area-land.js does:
// ways: with cut a way ends square, not round, so that it doesn't reach on to a stair that begins there.
// tower: { mid, floor, door, floors }, see area-tower.js; one at most. houses: [the middle of the front x, z, which way it looks, how wide and deep, how high the door is (null: as high as the hill there), how high the eaves are over that, how high the roof, whether its gable looks ahead, how far the roof reaches over the side walls].
// brooks: { back: from the world to the brook's own metres, where it runs along z, water: how high it is }. grounds: { is, holds(x, z, q) }: what the floor is made of there: meadow, cobble, sand, dirt or slab; the first that holds counts, otherwise what groundAt(x, z) says. styles: the same for what stands along the edge: field, cobble, parapet, town, yard, castle; otherwise what edgeAt(x, z) says.
// tracks: [from, to] as [x, z, 0]: where the trodden road goes on through a meadow that is no way, but a place.
// lows: lines [[x, z], ...] along which the walls and the ground beside them stay low, for the view. isle.town(x, z): how far from the middle of the hill that the boss's ground lies on, 50 at its foot. end: what opens once the boss is beaten, see kingdom-endzone.js: { from: past this x, floor(x, z): { d, h }, open(x, z, after, land), mouth(x, z), rock(x, y, z), names: what else the land has of it }.
import { soar } from '../../rules/sim.js';
import { noise } from './area-land.js';
import { towerOf, TOWER, RIM } from './area-tower.js';
// As seg in area-land.js: how far x, z is from the line from a to b, and how high it is there.
const seg=(x,z,a,b) => { const dx=b[0]-a[0], dz=b[1]-a[1], l=dx*dx+dz*dz, u=l?((x-a[0])*dx+(z-a[1])*dz)/l:0, t=u<0?0:u>1?1:u, p=x-a[0]-dx*t, q=z-a[1]-dz*t; return [Math.sqrt(p*p+q*q),a[2]+(b[2]-a[2])*t]; };
// How far x, z is past b, for somebody who came from a.
const ahead=(x,z,a,b) => { const dx=b[0]-a[0], dz=b[1]-a[1]; return ((x-b[0])*dx+(z-b[1])*dz)/(Math.sqrt(dx*dx+dz*dz)||1); };
const D=Math.PI/180, clamp=(x,a,b) => Math.min(b,Math.max(a,x)), lerp=(a,b,k) => a+(b-a)*k, step=(a,b,x) => { x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); }, hash=(x, y) => { const s=Math.sin(x*127.1+y*311.7)*43758.5453; return s-Math.floor(s); };
// The edge of where one can walk runs along the sides of triangles, and so do the foot and the top of the bank, LIP and EDGE metres further out. The wall that stands on the edge covers the ground up to LIP, which stays as flat as the floor, so that the bank rises behind the wall and never through it.
export const LIP=.6, EDGE=1.25;
const WALLS={ field:[.55,1.42], cobble:[.8,2.2], parapet:[.55,1.06], town:[.65,2.98], yard:[.65,2.75], castle:[1.05,3.9] }; // how wide the walls at the edge are, and how high
const BODY=.35;

export function townFrom({ pads, ways=[], decks=[], gates=[], tower, houses=[], brooks=[], grounds=[], styles=[], lows=[], tracks=[], groundAt=() => '', edgeAt=() => '', wall=() => 2.5, views=[], cap, coast, low=-14, isle, far=Infinity, end, box:[X0,Z0,X1,Z1], solid=[] }) {
  const PADS=pads, WAYS=[...ways], tw=tower&&towerOf(tower), CAVE=tw?.CAVE, LAST=tw?.LAST??0, SOLID=solid, WILD=[], LOW=low, V=[], TRI=[], OF=[], CELL=[], S=1.15, NX=Math.ceil((X1-X0)/S), NZ=Math.ceil((Z1-Z0)/S), I=(i,j) => j*(NX+1)+i;
  const away=(x, z) => tw?tw.away(x,z):1e9, atPit=(x, z) => isle?Math.hypot(x-isle.at[0],z-isle.at[1]):1e9;

  // ---------- where one can walk ----------
  // d: metres to the edge of where one can walk, less than 0 inside. h: how high the floor is there. kind: whose floor it is.
  function floorAt(x, z) { let d=1e9, h=0, n=0, kind='';
    const take=(e, y, k) => { if (e<d) { d=e; kind=k; } let w=e>0?e+.12:.12; w*=w; w=1/(w*w); h+=y*w; n+=w; };
    for (const [a,b,r,y] of PADS) take(Math.sqrt((x-a)*(x-a)+(z-b)*(z-b))-r,y,'pad');
    for (const W of WAYS) { let e=1e9, y=0; for (let i=1;i<W.p.length;i++) { const s=seg(x,z,W.p[i-1],W.p[i]); if (s[0]<e) [e,y]=s; } take(W.cut?Math.max(e-W.w,ahead(x,z,W.p[1],W.p[0]),ahead(x,z,W.p.at(-2),W.p.at(-1))):e-W.w,y,W.kind); }
    const r=away(x,z); if (r<19) take(r-TOWER.r+TOWER.wall,CAVE.floor,'hall');
    return { d, h:h/n, kind }; }

  // ---------- heights ----------
  const shore=coast||((x, z) => 9-floorAt(x,z).d), rough=(x, z) => shore(x,z)+(noise(x/5,z/5+9)-.5)*3; // rough: the same, but not as smooth
  const seen=(x, z) => { let k=1; for (const [a,b,r] of views) k=Math.min(k,step(r*.7,r,Math.hypot(x-a,z-b))); return k; };
  const onPath=(x, z) => { let e=1e9; for (const P of lows) for (let i=1;i<P.length;i++) e=Math.min(e,seg(x,z,[...P[i-1],0],[...P[i],0])[0]); return e; }; // metres from the middle of a way with low walls
  const ravine=(x, z) => { let e=99; for (const b of brooks) { const [u,v]=b.back(x,z); if (Math.abs(v)<60) e=Math.min(e,Math.abs(u-1.5*Math.sin(v/8))); } return e; }, water=brooks[0]?.water??low; // how far from the middle of the ravine that a bridge crosses
  const cliff=(h, e) => { const s=2.4, k=clamp((4.2-e)/5.4,0,1)*(h-LOW), i=Math.floor(k/s), f=k/s-i; return Math.max(LOW,h-lerp(k,(i+step(.5,1,f))*s,.8)); };
  // The ground under a house and round it is level, so that it never runs through a wall or a roof. u: metres behind its front, v: to the side of the middle.
  const HOUSES=houses.map(h => [...h]), within=([a,b,yaw], x, z) => { const c=Math.cos(yaw*D), s=Math.sin(yaw*D), dx=x-a, dz=z-b; return [-(dx*c+dz*s),dz*c-dx*s]; }, nigh=(h, x, z) => Math.abs(x-h[0])<14&&Math.abs(z-h[1])<14;
  // DOORWAYS: a paved path from the nearest way to every door, [from, to] as [x, z, height]. They are ways like the others.
  const DOORWAYS=HOUSES.map(h => { const [a,b,yaw]=h, c=Math.cos(yaw*D), s=Math.sin(yaw*D), at=q => [a+c*q,b+s*q], main=q => { const f=floorAt(...at(q)); return f.kind==='main'&&f.d<-.8; }; let q=0; while (q<14&&floorAt(...at(q)).d>-1.2) q+=.1; let to=q; while (to<q+8&&!main(to)) to+=.2; if (to>=q+8) to=q+2.5; const y=floorAt(...at(q)).h; h[5]??=Math.min(hill(a,b),y+.18*q); return [[...at(to),floorAt(...at(to)).h],[...at(q),y],[...at(-.4),h[5]]]; });
  for (const p of DOORWAYS) WAYS.push({ kind:'door', w:1.25, p:p.slice(1) });
  const doorway=(x, z) => { let e=9; for (const p of DOORWAYS) if (Math.abs(x-p[1][0])<12&&Math.abs(z-p[1][1])<12) for (let i=1;i<p.length;i++) e=Math.min(e,seg(x,z,p[i-1],p[i])[0]); return e; }; // metres from the middle of the nearest such path
  const housed=(x, z, m=0) => HOUSES.some(h => { if (!nigh(h,x,z)) return false; const [u,v]=within(h,x,z); return Math.abs(v)<h[3]/2+m&&u>-m&&u<h[4]+m; });
  const plot=(x, z, h, d) => { if (d>LIP) for (const H of HOUSES) { if (!nigh(H,x,z)) continue; const [u,v]=within(H,x,z), e=Math.max(Math.abs(v)-H[3]/2,-u,u-H[4])-.7; if (e<1.8) h=lerp(h,Math.min(h,H[5]-.05),(1-step(0,1.8,e))*step(LIP,LIP+.35,d)); } return h; };
  const height=(x, z, q=floorAt(x,z)) => plot(x,z,hill(x,z,q),q.d);
  function hill(x, z, q=floorAt(x,z)) {
    if (x>far) { const t=isle.town(x,z), y=isle.up-.12; return atPit(x,z)<40&&t<49?y:cliff(y,53-t+(noise(x/4,z/4)-.5)*2); }
    const { d, h:f }=q; if (d<=0) return f; const bank=wall(x,z), top=cap?cap(x,z):1e9;
    const n=noise(x/9+4,z/9), k=seen(x,z)*step(5,12,onPath(x,z)), out=Math.max(0,d-EDGE); let h=f+k*(bank*step(LIP,EDGE,d)+step(0,6,out)*(n-.25)*2.4+Math.min(out,12)*.06);
    if (d>EDGE) h=Math.min(h,Math.max(f+k*bank*.8,top));
    const g=ravine(x,z); if (g<5) h=Math.min(h,lerp(water-.9+noise(x,z)*.4,h,step(2.6,4.4,g)));
    const e=rough(x,z); return e>4.2?h:e<-2?LOW:cliff(h,e); }

  // What the floor of the ways is made of. Every area has one ground throughout, whatever ways and places meet in it.
  const ROADS=ways.filter(W => W.kind==='main').flatMap(W => W.p.slice(1).map((b,i) => [W.p[i],b,Math.min(W.w,3.2)])).concat(tracks.map(([a,b]) => [a,b,3.2]));
  let FIRES=[]; // set by area.js: the grass is gone round them
  function paving(x, z, q=floorAt(x,z), n=noise(x/3.3,z/3.3)) { const is=grounds.find(g => g.holds(x,z,q))?.is||groundAt(x,z)||'cobble'; if (is!=='meadow') return is;
    if (q.kind==='door'||doorway(x,z)<1.15) return 'cobble'; const fire=Math.min(...FIRES.map(f => Math.hypot(x-f.at[0],z-f.at[1])))<3.6; if (!fire&&ROADS.some(([a,b,w]) => seg(x,z,a,b)[0]<w-.7+(n-.5)*.9)) return 'road'; return fire?'dirt':'meadow'; }

  // ---------- the land as triangles ----------
  const forget=() => { for (const list of [V,TRI,CELL,OF]) list.length=0; }; // the triangles are worked out again when somebody needs them
  function survey() { if (V.length) return;
    const far=(x,z) => x>far?9:floorAt(x,z).d, P=[]; for (let j=0;j<=NZ;j++) for (let i=0;i<=NX;i++) { const x=X0+i*S, z=Z0+j*S, d=far(x,z); let p=[x+(hash(i,j*1.7)-.5)*.55*S,z+(hash(i*2.3,j)-.5)*.55*S];
        if (d>-S*1.5&&d<EDGE+S) p=[x,z]; for (const to of [0,LIP,EDGE]) if (Math.abs(d-to)<.17) { const g=.02, u=(far(x+g,z)-far(x-g,z))/(2*g), v=(far(x,z+g)-far(x,z-g))/(2*g), l=u*u+v*v||1; p=[x-u*(d-to)/l,z-v*(d-to)/l]; break; } P.push(p); }
    const DS=P.map(([x,z]) => { const d=far(x,z); return [0,LIP,EDGE].find(to => Math.abs(d-to)<.012)??d; }), cuts=new Map();
    // Where the line d=to crosses the side from a to b.
    const cut=(a, b, to) => { if (a>b) [a,b]=[b,a]; const key=a+'_'+b; if (cuts.has(key)) return cuts.get(key); let lo=0, hi=1; const up=DS[b]>DS[a]; for (let n=0;n<14;n++) { const m=(lo+hi)/2, d=far(lerp(P[a][0],P[b][0],m),lerp(P[a][1],P[b][1],m)); if ((d>to)===up) hi=m; else lo=m; } const m=(lo+hi)/2; P.push([lerp(P[a][0],P[b][0],m),lerp(P[a][1],P[b][1],m)]); DS.push(to); cuts.set(key,P.length-1); return P.length-1; };
    const cleave=(list, to) => list.flatMap(t => { const s=t.map(i => Math.sign(DS[i]-to)); if (!s.includes(1)||!s.includes(-1)) return [t];
      if (s.includes(0)) { const k=s.indexOf(0), a=t[k], b=t[(k+1)%3], c=t[(k+2)%3], m=cut(b,c,to); return [[a,b,m],[a,m,c]]; }
      const k=s.findIndex((q,i) => s[(i+1)%3]!==q&&s[(i+2)%3]!==q), a=t[k], b=t[(k+1)%3], c=t[(k+2)%3], m=cut(a,b,to), n=cut(a,c,to); return [[a,m,n],[m,b,c],[m,c,n]]; });
    for (let j=0;j<NZ;j++) for (let i=0;i<NX;i++) { const a=I(i,j), b=I(i+1,j), c=I(i+1,j+1), d=I(i,j+1), from=TRI.length; for (const t of [0,LIP,EDGE].reduce(cleave,hash(i+.5,j+.5)<.5?[[a,c,b],[a,d,c]]:[[a,d,b],[b,d,c]])) TRI.push(t); CELL.push([from,TRI.length]); }
    P.forEach(([x,z],i) => { const q=x>far?{ d:9, h:0 }:floorAt(x,z); V.push([x,height(x,z,{ ...q, d:DS[i] }),z]); });
    // The grass beside the ways is smoothed, so that the hill rolls softly and has no sharp peaks. The cliffs, the ravine and everything up to the back of the walls stay as they are, and right behind a wall the ground may only sink.
    const near=V.map(() => new Set()); for (const [a,b,c] of TRI) { near[a].add(b).add(c); near[b].add(a).add(c); near[c].add(a).add(b); }
    const soft=V.map(([x,,z],i) => x<far-8&&DS[i]>LIP+.01&&shore(x,z)+(noise(x/5,z/5+9)-.5)*3>4.4&&ravine(x,z)>5.2), first=V.map(v => v[1]);
    for (let n=0;n<14;n++) { const y=V.map(v => v[1]); V.forEach((v,i) => { if (!soft[i]) return; let s=0; for (const k of near[i]) s+=y[k]; let h=lerp(y[i],s/near[i].size,.6); if (DS[i]<=EDGE+.01) h=Math.max(first[i]-1,Math.min(h,first[i])); v[1]=Math.min(h,plot(v[0],v[2],h,DS[i])); }); } }
  function land(x, z) { survey(); const i0=Math.floor((x-X0)/S), j0=Math.floor((z-Z0)/S); let last=null;
    for (const dj of [0,-1,1]) for (const di of [0,-1,1]) { const i=i0+di, j=j0+dj; if (i<0||j<0||i>=NX||j>=NZ) continue; const [from,to]=CELL[j*NX+i];
      for (let t=from;t<to;t++) { const T=TRI[t], A=V[T[0]], B=V[T[1]], C=V[T[2]], det=(B[2]-C[2])*(A[0]-C[0])+(C[0]-B[0])*(A[2]-C[2]); if (Math.abs(det)<1e-7) continue; const u=((B[2]-C[2])*(x-C[0])+(C[0]-B[0])*(z-C[2]))/det, v=((C[2]-A[2])*(x-C[0])+(A[0]-C[0])*(z-C[2]))/det; if (u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6) return u*A[1]+v*B[1]+(1-u-v)*C[1]; if (!last&&u>=-.02&&v>=-.02&&u+v<=1.02) last=u*A[1]+v*B[1]+(1-u-v)*C[1]; } }
    return last??LOW; }
  // The land as it is drawn, with the platforms on it. up: the storey, for somebody in the tower.
  const planks=decks.map(P => ({ ...P, c:Math.cos(P.turn*D), s:Math.sin(P.turn*D), side:P.side??.6 }));
  function ground(x, z, up=0) { if (away(x,z)<(up===LAST?RIM.out:TOWER.r-(up?0:TOWER.wall-.02))) return tw.deck(x,z,up); if (atPit(x,z)<isle?.r) return isle.up; if (end&&x>end.from) { const q=end.floor(x,z); if (q.d<=.4) return q.h; }
    for (const P of planks) { const dx=x-P.at[0], dz=z-P.at[1], f=dx*P.c+dz*P.s, r=Math.abs(dz*P.c-dx*P.s); if (Math.abs(f)<P.long/2&&r<P.wide/2) return P.base+P.up; if (f<=-P.long/2&&f>-P.long/2-P.ramp&&r<P.wide/2-P.side) return P.base+P.up*(f+P.long/2+P.ramp)/P.ramp; }
    return land(x,z); }

  // ---------- what stops somebody ----------
  // SOLID holds round things as [x, z, radius] and square ones as [x, z, half along, half across, yaw], with the storey at the end. Is x, z, for a body this wide, inside one of them?
  const inside=(x, z, m, up) => SOLID.some(([a,b,r,w,yaw,q]) => { if ((q||0)!==up) return false; if (w==null) return Math.hypot(x-a,z-b)<r+m; const c=Math.cos(yaw*D), s=Math.sin(yaw*D), dx=x-a, dz=z-b, u=Math.max(0,Math.abs(dx*c+dz*s)-r), v=Math.max(0,Math.abs(dz*c-dx*s)-w); return Math.hypot(u,v)<m; });
  const gated=(x, z) => gates.some(({ at:[a,b], dir:[u,w] }) => Math.abs((x-a)*u+(z-b)*w)<.65&&Math.abs((x-a)*w-(z-b)*u)<4.5);
  // through: the gates are open. bare: as if no carts, stalls and the like stood there. after: how far what lies behind the boss is open, as end.open wants it. up: the storey.
  function open(x, z, through, bare, after, up=0) {
    if (up||away(x,z)<TOWER.stairs.r[1]-.4) return tw.within(x,z,up)&&(!!bare||!inside(x,z,BODY,up));
    if (end&&after&&x>end.from&&end.open(x,z,after,floorAt)) return !!bare||!inside(x,z,BODY,0); if (x>far) return atPit(x,z)<12; if (floorAt(x,z).d>-.4&&!end?.mouth(x,z)) return false;
    if (!through&&gated(x,z)) return false; return !!bare||!inside(x,z,BODY,0); }
  // For somebody in the air, with their feet this high, as in area-land.js. DEEP: below this height somebody is lost.
  const DEEP=Math.max(low,-3), TALL=4;
  function bars(x, z, y, through, up=0) { if (tw) { const r=away(x,z); if (up===LAST) return inside(x,z,BODY,up); if (up) return !tw.within(x,z,up)||inside(x,z,BODY,up); if (r<TOWER.r+.35&&y<CAVE.top) { const h=tw.lintel(Math.atan2(z-CAVE.mid[1],x-CAVE.mid[0])); if (r>TOWER.r-TOWER.wall-.35?!h||y>CAVE.floor+h-1.6:y>CAVE.floor+CAVE.storey) return true; } }
    return !through&&gated(x,z)||y<ground(x,z)+TALL&&inside(x,z,BODY,0); }
  // Is this place inside something, for sight and the camera?
  function rock(x, y, z) { if (HOUSES.some(h => { if (!nigh(h,x,z)||y>=h[5]+h[6]) return false; const [u,v]=within(h,x,z); return Math.abs(v)<h[3]/2+.1&&u>-.1&&u<h[4]+.1; })) return true; if (end?.rock(x,y,z)) return true; if (!tw||away(x,z)>TOWER.r+.5) return false; if (tw.rock(x,y,z)) return true;
    const h=y-CAVE.floor; for (const [a,b,r,w,yaw,q] of SOLID) if (r===.75||w===1.3||w===1.5) { const f=(q||0)*CAVE.storey, s=Math.sin((yaw||0)*D), e=Math.cos((yaw||0)*D), dx=x-a, dz=z-b; if (Math.abs(dx)<2.2&&Math.abs(dz)<2.2&&h>=f&&h<f+(w?w>1.4?3.6:2.8:5)&&(w?Math.abs(dx*e+dz*s)<r+.2&&Math.abs(dz*e-dx*s)<w+.2:Math.hypot(dx,dz)<.75)) return true; } return false; } // the pillars and shelves in the tower

  // ---------- the land beside the ways ----------
  // Whoever comes down there from above can walk on over the hill, and hop over a wall back on to a way. From a way nobody gets out there. It is over only where the hill ends, and in the brook.
  const lost=(x, z) => x>far-8||rough(x,z)<3.6||ravine(x,z)<5&&land(x,z)<water+2, beside=(x, z) => x>far-8?9:floorAt(x,z).d; // beside: metres from the nearest way
  const roofAt=(x, z) => { for (const H of HOUSES) { if (!nigh(H,x,z)) continue; const [,,yaw,w,dep,y,eaves,rh,front,side]=H, [q,v]=within(H,x,z), u=q-dep/2, e=front?Math.abs(v)/(w/2+side):Math.abs(u)/(dep/2+.65), c=Math.cos(yaw*D), s=Math.sin(yaw*D), k=Math.sign(front?v:u)||1; if (Math.abs(v)>w/2+side||Math.abs(u)>dep/2+.65) continue; return { h:y+eaves+rh*(1-e), low:y+eaves, inner:Math.abs(v)<w/2+.3&&Math.abs(u)<dep/2+.3, way:front?[-s*k,c*k]:[-c*k,-s*k] }; } return null; };
  // What somebody whose feet are at height y stands on out there, 99 where something is in their way. slip: the way they slide, from a roof, a rock or the top of a tower. WILD: what stands there: [x, z, radius, height of its top].
  function wild(x, z, y) { const q=floorAt(x,z); let h=land(x,z), slip=null; if (q.d>0&&q.d<1.05) { const s=WALLS[styleAt(x,z,q.kind)]; if (s&&q.d<s[0]) h=Math.max(h,q.h+(s[0]===.8?Math.max(1.9,wall(x,z)+.3):s[1])); }
    const r=roofAt(x,z); if (r) { if (y>r.h-1) { if (r.h>h) { h=r.h; slip=r.way; } } else if (r.inner) h=99; }
    for (const [a,b,w,top] of WILD) { const dx=x-a, dz=z-b, l=Math.hypot(dx,dz); if (l>w+.3) continue; if (y>top-1) { if (top>h) { h=top; slip=l>.01?[dx/l,dz/l]:[1,0]; } } else h=99; }
    return { h, slip }; }
  // From the hill one can always get back over the wall beside one: where one lands who jumps off at x, z towards yaw, [x, z, how high the wall in between is], or null where no way is near or a house or tower is in between.
  function over(x, z, yaw, through) { const s=Math.sin(yaw), c=Math.cos(yaw), y=land(x,z); let top=y; for (let q=.2;q<=3.4;q+=.2) { const u=x+s*q, v=z+c*q; if (open(u,v,through,false,null,0)) return top>y+7?null:[u+s*.3,v+c*.3,top]; const h=floorAt(u,v).d<=0?floorAt(u,v).h:wild(u,v,y+8).slip?99:wild(u,v,y).h; if (h>90) return null; top=Math.max(top,h); } return null; }
  // For the rules in level-rules.js: how high a fighter's ground is. f.up: the storey they are on. f.out: they are on the land beside the ways, or falling on to it. In the air it counts how high their feet are: over a roof or a wall they come down on it, against its side they are stopped (99).
  function stand(f, x=f.x, z=f.z) {
    const r=away(x,z), up=f.up||0, off=up===LAST&&r>=RIM.out; if (up&&!off) return ground(x,z,up); if (!off&&!f.out||r<TOWER.r) return ground(x,z,0);
    if (end&&x>end.from&&end.floor(x,z).d<=.4||floorAt(x,z).d<=0) return ground(x,z,0); return wild(x,z,f.aloft?f.base+soar(f):-1e9).h; }

  // ---------- the edges ----------
  // What stands along the edge of where one can walk: [x, z, which way is out, length, how high the floor is, style].
  // field: a low wall of loose stones. cobble: a higher one of cobblestones. parapet: a waist-high wall to look over. yard: one with cloth. town, castle: high walls.
  function styleAt(x, z, kind) { if (housed(x,z,.12)) return ''; // the house itself is the wall there
    if (away(x,z)<TOWER.r+.4) return ''; if (ravine(x,z)<5.6&&floorAt(x,z).d<1.5) return 'parapet'; const q={ kind }, s=styles.find(g => g.holds(x,z,q)); if (s?.first) return s.is;
    if (seen(x,z)<1||onPath(x,z)<3.2&&['ledge','side','hall','pad'].includes(kind)) return 'parapet'; return s?.is||edgeAt(x,z)||'parapet'; }
  const all=[...PADS.map(([x,z,r]) => [x,z,r]),...WAYS.flatMap(w => w.p.map(([x,z]) => [x,z,w.w])),...(tw?[[...CAVE.mid,TOWER.r]]:[])], reach=[0,1].map(k => Math.floor(Math.min(...all.map(p => p[k]-p[2])))-2).concat([0,1].map(k => Math.ceil(Math.max(...all.map(p => p[k]+p[2])))+2));
  function edges(long=2.1) { const G=.5, [x0,z0,x1,z1]=reach, W=Math.ceil((x1-x0)/G), H=Math.ceil((z1-z0)/G), D0=new Float64Array((W+1)*(H+1)), out=[], links=new Map(), pts=new Map();
    for (let j=0;j<=H;j++) for (let i=0;i<=W;i++) D0[j*(W+1)+i]=floorAt(x0+i*G,z0+j*G).d||1e-9;
    const point=(a, b) => { const k=a<b?a+'_'+b:b+'_'+a; if (!pts.has(k)) { const u=D0[a]/(D0[a]-D0[b]), p=q => [x0+q%(W+1)*G,z0+Math.floor(q/(W+1))*G], [ax,az]=p(a), [bx,bz]=p(b); pts.set(k,[lerp(ax,bx,u),lerp(az,bz,u)]); } return k; }, join=(a, b) => { for (const [p,q] of [[a,b],[b,a]]) links.has(p)?links.get(p).push(q):links.set(p,[q]); };
    for (let j=0;j<H;j++) for (let i=0;i<W;i++) { const a=j*(W+1)+i, c=[a,a+1,a+W+2,a+W+1], cut=[0,1,2,3].filter(k => D0[c[k]]<0!==D0[c[(k+1)%4]]<0).map(k => point(c[k],c[(k+1)%4])); for (let k=0;k+1<cut.length;k+=2) join(cut[k],cut[k+1]); }
    const been=new Set(); for (const s of links.keys()) { if (been.has(s)) continue; const line=[pts.get(s)]; been.add(s); let p=s; for (;;) { const q=links.get(p).find(n => !been.has(n)); if (!q) break; been.add(q); line.push(pts.get(q)); p=q; } if (links.get(p).includes(s)) line.push(pts.get(s));
      let from=line[0], n0=0; const off=n => { const [ax,az]=from, dx=line[n][0]-ax, dz=line[n][1]-az, l=Math.hypot(dx,dz)||1; let w=0; for (let k=n0+1;k<n;k++) w=Math.max(w,Math.abs((line[k][0]-ax)*dz-(line[k][1]-az)*dx)/l); return w; }; // a wall leaves the edge by no more than .13 m
      for (let i=1;i<line.length;i++) { const l=Math.hypot(line[i][0]-from[0],line[i][1]-from[1]); if (l<long&&i<line.length-1&&!(l>.45&&off(i+1)>.13)) continue; if (l<.1) continue; const to=line[i], x=(from[0]+to[0])/2, z=(from[1]+to[1])/2, dx=(to[0]-from[0])/l, dz=(to[1]-from[1])/l, e=floorAt(x-dz*.4,z+dx*.4).d>floorAt(x+dz*.4,z-dx*.4).d?1:-1, q=floorAt(x-dz*e*-.3,z+dx*e*-.3); out.push({ a:from, b:to, x, z, ox:-dz*e, oz:dx*e, l, h:q.h, ha:floorAt(...from).h, hb:floorAt(...to).h, style:styleAt(x,z,q.kind) }); from=to; n0=i; } }
    return out; }
  return { ...end?.names, K:1, at:(x, z) => [x,z], LIP, EDGE, PADS, WAYS, CAVES:[], DECKS:decks, RIMS:[], ROPES:[], HOUSES, DOORWAYS, SOLID, WILD, LOW, DEEP, TALL, BOX:[X0,Z0,X1,Z1], FAR:far, TOWER:tw, BROOKS:brooks, water, floorAt, shore, rough, seen, ravine, height, V, TRI, OF, survey, forget, land, ground, open, bars, rock, more:!!end, end, stand, storey:tw?tw.storey:() => 0, paving, doorway, styleAt, edges, lost, beside, wild, over, bank:wall,
    beyond:(x, z) => !!end&&x>end.from&&end.open(x,z,{ bridge:99, doors:99 },floorAt)&&!inside(x,z,BODY,0), // everywhere one gets to once the boss is beaten and everything is open
    light:list => { FIRES=list; }, ...(tw?{ CAVE, STAIRS:tw.STAIRS, LAST, ROOF:tw.ROOF, RIM, MERLON:tw.MERLON, deck:tw.deck, lintel:tw.lintel, round:tw.round, caveAt:(x, z) => ({ a:Math.atan2(z-CAVE.mid[1],x-CAVE.mid[0]), r:away(x,z), edge:TOWER.r }) }:{}) }; }
