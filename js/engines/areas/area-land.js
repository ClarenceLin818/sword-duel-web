// The land of a map that is put together from areas (area.js): from a list of level places, ways, caves, platforms and fences to how high the ground is, where one can walk and what stops a player in the air. No drawing here.
// It is the way Orc Canyon's ground was worked out, but for any list, so nothing in here knows a map. Metres: x from the west, z across (minus is north), y up.
// What comes back has the names that the rules of a level ask for (level-rules.js, ledges.js, level-map.js), as if it were a <level>-map.js file.
const D=Math.PI/180, clamp=(x,a,b) => Math.min(b,Math.max(a,x)), lerp=(a,b,k) => a+(b-a)*k, step=(a,b,x) => { x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };
const hash=(x, y) => { const s=Math.sin(x*127.1+y*311.7)*43758.5453; return s-Math.floor(s); };
export const noise=(x, y) => { const i=Math.floor(x), j=Math.floor(y), u=step(0,1,x-i), v=step(0,1,y-j); return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v); };
// How far x, z is from the line from a to b, each [x, z, height], and how high the line is there.
export const seg=(x,z,a,b) => { const dx=b[0]-a[0], dz=b[1]-a[1], t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1); return [Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t),lerp(a[2],b[2],t)]; };
const turn=(a, b) => Math.atan2(Math.sin(a-b),Math.cos(a-b)), terraces=(h, k) => { const s=2.1, i=Math.floor(h/s), f=h/s-i; return lerp(h,(i+step(.55,1,f))*s,k); };
// The line round a cave with rounded walls: how far its outside is from the middle, wide and deep in metres, turned by so many degrees.
export const round=([cx,cz], wide, deep, by=0) => [...Array(24)].map((_,i) => { const a=i*15*D, k=1+.05*Math.sin(i*2.3), x=wide*k*Math.cos(a), z=deep*k*Math.sin(a), c=Math.cos(by*D), s=Math.sin(by*D); return [cx+x*c-z*s,cz+x*s+z*c]; });

const BODY=.35; // how far from things the middle of a body stays
export const RIM={ off:.75, thick:.72, clear:.45 }; // a palisade: how far outside its place it stands, how thick it is, and how far from a way it has to be
// Someone can go as far as the rock itself: to where the ground is no longer level with a floor nearby. up, down: how much higher or lower it may be. near, far: how far that floor may be away, for any floor and for the nearest one.
const ROCK={ up:.9, down:.7, near:1.6, far:3.2 };

// What a land is made of:
// pads: level places [x, z, radius, height]. ways: { kind, w: half the width, p: [[x, z, height], ...] }.
// caves: { mid, line: see round, floor, wall: how thick, high: inside, top: the height of the roof, door:{ a: its angle, half: half its width as an angle, high }, shelf(x, z): how much higher the floor is there, near: [x, z], how far from the middle it still counts }.
// decks: platforms with a ramp: { at, turn: the way one walks up, long, wide, up: height over base, base, ramp: how long, side: how much narrower the ramp is on each side }.
// rims: palisades on an arc round a pad: [pad, from, to (degrees), height]. ropes: lines of posts [[x, z], ...]. flats: more level ground that is no floor of its own, as in pads. gates, gate: see <level>-places.js.
// wall(x, z): how high the rock is over the floor. views: places without rock, for the view: [x, z, radius]. cap(x, z): nothing may be higher than this. coast(x, z): how far inside the edge of the land that is, in metres. low: the plain below. isle: the boss's ground, past x = far. Pads and ways past far are what lies behind it: one gets there once he is beaten, see beyond.
// bridge: { from, to, w }: what lies across the gorge once he is beaten, see bridged.
// box: the part of the world that is worked out, [x0, z0, x1, z1]. solid: what nobody can walk through, [x, z, radius]; can be filled later.
export function landFrom({ pads, ways=[], caves=[], decks=[], rims=[], ropes=[], flats=[], gates=[], wall=() => 5, views=[], cap, coast, low=-12, isle, bridge, far=Infinity, box:[X0,Z0,X1,Z1], solid=[] }) {
  const domes=caves.map(c => { const [cx,cz]=c.mid, most=Math.max(...c.line.map(p => Math.hypot(p[0]-cx,p[1]-cz)));
    const edge=a => { const ux=Math.cos(a), uz=Math.sin(a); let out=0; c.line.forEach((p,i) => { const q=c.line[(i+1)%c.line.length], ex=q[0]-p[0], ez=q[1]-p[1], det=ex*uz-ez*ux; if (Math.abs(det)<1e-9) return; const wx=p[0]-cx, wz=p[1]-cz, t=(ex*wz-ez*wx)/det, s=(ux*wz-uz*wx)/det; if (s>=0&&s<=1&&t>out) out=t; }); return out; };
    const lintel=a => { const u=turn(a,c.door.a)/c.door.half; return Math.abs(u)<1?c.door.high*Math.sqrt(1-u**4):0; }, ceiling=k => c.high*Math.sqrt(Math.max(0,1-(k*.80)**4));
    return { ...c, most, edge, lintel, ceiling, near:c.near||[most+3,most+3], shelf:c.shelf||(() => 0), at:(x, z) => { const dx=x-cx, dz=z-cz, a=Math.atan2(dz,dx); return { a, r:Math.hypot(dx,dz), edge:edge(a) }; } }; });
  const under=(x, z, more) => domes.find(c => Math.hypot(x-c.mid[0],z-c.mid[1])<c.most+more);

  // ---------- where one can walk ----------
  // d: metres to the edge of where one can walk, less than 0 inside. h: how high the floor is there. kind: whose floor it is.
  function floorAt(x, z) { let d=1e9, h=0, n=0, kind='';
    const take=(e, y, k) => { if (e<d) { d=e; kind=k; } const w=1/(Math.max(0,e)+.12)**4; h+=y*w; n+=w; };
    for (const [a,b,r,y] of pads) take(Math.hypot(x-a,z-b)-r,y,'pad');
    for (const W of ways) { let e=1e9, y=0; for (let i=1;i<W.p.length;i++) { const s=seg(x,z,W.p[i-1],W.p[i]); if (s[0]<e) [e,y]=s; } take(e-W.w,y,W.kind); }
    for (const c of domes) if (Math.abs(x-c.mid[0])<c.near[0]&&Math.abs(z-c.mid[1])<c.near[1]) { const q=c.at(x,z); take(q.r-q.edge+c.wall,c.floor+c.shelf(x,z),'den'); }
    return { d, h:h/n, kind }; }

  // ---------- heights ----------
  const shore=coast||((x, z) => 9-floorAt(x,z).d); // without a coast of its own the rock goes on for 9 m past the last floor
  const more=pads.some(p => p[0]>far), falls=(top, e) => lerp(top,low,Math.min(1,terraces(e/7*28,.85)/28)); // more: is there anything behind the boss's ground
  function height(x, z) {
    if (x>far) { const db=Math.hypot(x-isle.at[0],z-isle.at[1]), F=more&&floorAt(x,z); if (F&&F.d<=.6) return F.h; if (db<isle.r-.5) return isle.up-.7; const e=db+(noise(x/3,z/3)-.5)*2.4, own=e<isle.r+.6?isle.up-.25:falls(isle.up-.6,e-isle.r-.6); if (!F) return own;
      const q=F.d+(noise(x/3,z/3)-.5)*1.4; return Math.max(own,q<1.9?F.h-.1:falls(F.h-.4,q-1.9)); }
    const { d, h:f }=floorAt(x,z); if (d<=.6) return f; const dl=shore(x,z);
    let k=1; for (const [a,b,r] of views) k=Math.min(k,step(r*.62,r,Math.hypot(x-a,z-b)));
    const u=d-.6, n=noise(x/9+4,z/9), up=(wall(x,z)*(.72+.56*n)*step(-.6,3.1,u)*1.06+Math.max(0,u-3)*.10)*k; let h=f+terraces(up,.75)+(noise(x/3.1,z/3.1)-.5)*.5*step(.4,2,u);
    if (d>.8&&cap) h=Math.min(h,Math.max(f,cap(x,z))); const c=under(x,z,2), q=c&&c.at(x,z); if (c&&q.r<q.edge+2) h=Math.min(h,c.floor+6);
    const e=dl+(noise(x/5,z/5+9)-.5)*3; return e>4.5?h:e<-2?low:lerp(low,h,Math.max(0,1-terraces(clamp((4.5-e)/6.5,0,1)*(h-low),.85)/(h-low||1))); }

  // ---------- the land as triangles ----------
  const S=1.15, NX=Math.ceil((X1-X0)/S), NZ=Math.ceil((Z1-Z0)/S), I=(i,j) => j*(NX+1)+i, V=[], TRI=[], CELL=[];
  const forget=() => { for (const list of [V,TRI,CELL]) list.length=0; }; // the triangles are worked out again when somebody needs them
  function survey() { if (V.length) return;
    for (let j=0;j<=NZ;j++) for (let i=0;i<=NX;i++) { const x=X0+(i+(hash(i,j*1.7)-.5)*.6)*S, z=Z0+(j+(hash(i*2.3,j)-.5)*.6)*S; V.push([x,height(x,z),z]); }
    for (let j=0;j<NZ;j++) for (let i=0;i<NX;i++) { const a=I(i,j), b=I(i+1,j), c=I(i+1,j+1), d=I(i,j+1), n=TRI.length; if (hash(i+.5,j+.5)<.5) TRI.push([a,c,b],[a,d,c]); else TRI.push([a,d,b],[b,d,c]); CELL.push([n,n+1]); } }
  function land(x, z) { survey(); const i0=Math.floor((x-X0)/S), j0=Math.floor((z-Z0)/S);
    for (const dj of [0,-1,1]) for (const di of [0,-1,1]) { const i=i0+di, j=j0+dj; if (i<0||j<0||i>=NX||j>=NZ) continue;
      for (const t of CELL[j*NX+i]) { const [A,B,C]=TRI[t].map(k => V[k]), det=(B[2]-C[2])*(A[0]-C[0])+(C[0]-B[0])*(A[2]-C[2]), u=((B[2]-C[2])*(x-C[0])+(C[0]-B[0])*(z-C[2]))/det, v=((C[2]-A[2])*(x-C[0])+(A[0]-C[0])*(z-C[2]))/det; if (u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6) return u*A[1]+v*B[1]+(1-u-v)*C[1]; } }
    return low; }
  // The land as it is drawn, with the platforms on it.
  const planks=decks.map(P => ({ ...P, c:Math.cos(P.turn*D), s:Math.sin(P.turn*D), side:P.side??.6 }));
  // The bridge that falls when the boss does: how far a place is from its edge, less than 0 on it, and how high it is. Before that nobody gets on to it, on foot or in the air: area-level.js asks bridged and beside.
  const onto=bridge?(x, z) => { const [a,b]=[bridge.from,bridge.to], l=Math.hypot(b[0]-a[0],b[1]-a[1]), u=((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/l; if (u<0||u>l) return null; return { e:Math.abs((x-a[0])*(b[1]-a[1])-(z-a[1])*(b[0]-a[0]))/l-bridge.w, h:lerp(a[2],b[2],u/l) }; }:() => null;
  const bridged=(x, z) => onto(x,z)?.e<=0, beside=(x, z) => onto(x,z)?.e<1.6;
  function ground(x, z) { if (isle&&Math.hypot(x-isle.at[0],z-isle.at[1])<isle.r) return isle.up; const b=onto(x,z); if (b&&b.e<BODY) return b.h;
    for (const P of planks) { const dx=x-P.at[0], dz=z-P.at[1], f=dx*P.c+dz*P.s, r=Math.abs(dz*P.c-dx*P.s); if (Math.abs(f)<P.long/2&&r<P.wide/2) return P.base+P.up; if (f<=-P.long/2&&f>-P.long/2-P.ramp&&r<P.wide/2-P.side) return P.base+P.up*(f+P.long/2+P.ramp)/P.ramp; }
    return land(x,z); }

  // ---------- the fences, and what stops somebody ----------
  function fenced(x, z) {
    for (const [[a,b,r],from,to] of rims) { const u=Math.hypot(x-a,z-b)-r-RIM.off; if (Math.abs(u)>RIM.thick/2+BODY) continue; let w=Math.atan2(z-b,x-a)/D; while (w<from-2) w+=360; while (w-360>=from-2) w-=360; if (w<=to+2&&floorAt(a+Math.cos(w*D)*(r+RIM.off),b+Math.sin(w*D)*(r+RIM.off)).d>=RIM.clear) return true; }
    return ropes.some(l => l.some((p,i) => i?seg(x,z,[...l[i-1],0],[...p,0])[0]<BODY:Math.hypot(x-p[0],z-p[1])<BODY+.08)); }
  function level(x, z) {
    const y=ground(x,z), good=w => y<=w+ROCK.up&&y>=w-ROCK.down; let d=1e9, h=0; const fits=(e, w) => { if (e<d) { d=e; h=w; } return e<ROCK.near&&good(w); };
    for (const [a,b,r,w] of [...pads,...flats]) if (fits(Math.hypot(x-a,z-b)-r,w)) return true;
    for (const W of ways) for (let i=1;i<W.p.length;i++) { const [e,w]=seg(x,z,W.p[i-1],W.p[i]); if (fits(e-W.w,w)) return true; }
    return d<ROCK.far&&good(h); }
  // For someone in the air, with their feet this high, as in isle-map.js. Nobody jumps over a palisade, a rope or a shut gate.
  const DEEP=Math.max(low,-3), TALL=4, gated=(x, z) => gates.some(({ at:[a,b], dir:[u,w] }) => Math.abs((x-a)*u+(z-b)*w)<.65&&Math.abs((x-a)*w-(z-b)*u)<4.5);
  function bars(x, z, y, through) {
    if (x>far) return false; if (beside(x,z)&&floorAt(x,z).d>-BODY) return true; const d=under(x,z,.4); if (d&&y<d.top) { const c=d.at(x,z); if (c.r<c.edge+.4&&c.r>c.edge-d.wall-BODY&&Math.abs(turn(c.a,d.door.a))>d.door.half*.8) return true; }
    return !through&&gated(x,z)||fenced(x,z)||solid.some(([a,b,r]) => Math.hypot(x-a,z-b)<r+BODY&&y<ground(a,b)+TALL); }
  // through: the shortcut is open. bare: as if no rocks, huts and the like stood there; the fences still count, because the land behind them goes on.
  function open(x, z, through, bare) {
    if (x>far) return Math.hypot(x-isle.at[0],z-isle.at[1])<12; const f=floorAt(x,z); if (f.d>-BODY&&(f.d>10||f.kind==='den'||onto(x,z)?.e<BODY||!level(x,z)||fenced(x,z))) return false;
    if (!through&&gated(x,z)) return false;
    return !!bare||!solid.some(([a,b,r]) => Math.hypot(x-a,z-b)<r+BODY); }
  // The same behind the boss's ground, once he is beaten.
  const beyond=(x, z) => more&&x>far&&floorAt(x,z).d<=-BODY&&!fenced(x,z)&&!solid.some(([a,b,r]) => Math.hypot(x-a,z-b)<r+BODY);
  // Is this place inside the rock of a cave, for sight and the camera?
  function rock(x, y, z) { const d=under(x,z,.3); if (!d||y>d.top) return false; const c=d.at(x,z); if (c.r>c.edge+.3) return false; const k=c.r/(c.edge-d.wall-.45); if (k<1) return y-d.floor>d.ceiling(k)-.35; const m=.55/c.r; return y-d.floor>=Math.min(d.lintel(c.a-m),d.lintel(c.a+m))-.3; }
  return { K:1, at:(x, z) => [x,z], PADS:pads, WAYS:ways, CAVES:domes, DECKS:decks, RIMS:rims, ROPES:ropes, SOLID:solid, LOW:low, DEEP, TALL, BOX:[X0,Z0,X1,Z1], FAR:far, floorAt, shore, height, V, TRI, survey, forget, land, ground, fenced, open, bars, rock, more, beyond, bridge, bridged, beside }; }

// A rope with posts along one side of a way (1: on its right), from bend number a to bend number b. It leaves a gap where another floor joins the way, and where skip says so. floorAt: of a land that has no ropes yet.
export function ropeAlong(p, floorAt, { from=0, to=p.length-1, side=1, off=1.2, skip=() => false }={}) { const all=[]; let last=null;
  for (let s=from;s<to;s++) { const [a,b]=[p[s],p[s+1]], l=Math.hypot(b[0]-a[0],b[1]-a[1]), dx=(b[0]-a[0])/l, dz=(b[1]-a[1])/l; for (let u=0;u<l;u+=2.1) { const x=a[0]+dx*u-dz*off*side, z=a[1]+dz*u+dx*off*side; if (skip(x,z)||floorAt(x,z).d<-.4) { last=null; continue; } if (!last) all.push(last=[]); last.push([x,z]); } } return all; }
