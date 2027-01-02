// What stands in the areas of a map, as pieces: boxes, cylinders and cones with a place, a size and a material's name, in the arenas' own format (centimetres, z up), so that an engine can get them the same way as the other maps. No drawing here, so the rules can use it too: what stands in the way comes out of the same words that draw it.
// props() has the tools every look needs. The things themselves, huts and gates and so on, belong to a look: a file such as orc-props.js.
const D=Math.PI/180;
// A stream of chance that is the same everywhere. seed: a whole number. Every area has its own, so that what one of them needs changes nothing in the others.
export const chance=seed => { let s=seed|0; const R=() => { s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0; return ((s^s>>>14)>>>0)/4294967296; }; return { R, rr:(a,b) => a+(b-a)*R(), pick:a => a[R()*a.length|0] }; };
export const seedOf=word => { let h=2166136261; for (const c of String(word)) h=Math.imul(h^c.charCodeAt(0),16777619); return h|0; };

// land: from area-land.js, or a <level>-map.js. looks: functions such as orcs in orc-props.js; each gets the tools and gives back its things by name. Everything made with one of these lands in pieces and solid ([x, z, radius, height] of what stands in the way).
export function props(land, seed, ...looks) {
  const { ground, floorAt }=land, pieces=[], solid=[], C=chance(seed), t={ ...C, land, ground, floorAt, pieces, solid };
  t.add=(shape, [x,y,z], [pitch,yaw,roll], [sx,sy,sz], material, o={}) => { const p={ shape, sides:8, location:{ x:x*100, y:z*100, z:y*100 }, rotation:{ pitch, yaw, roll }, size:{ x:sx*100, y:sy*100, z:sz*100 }, material, visible:true, castShadow:true, ...o }; (t.into||pieces).push(p); return p; }; // place and size in metres, y up
  const { add }=t;
  const on=(x, z, dy=0) => [x,ground(x,z)+dy,z];
  // A thing of its own: pieces given as [ahead, up, to the right], turned by yaw degrees.
  const thing=([x,y,z], yaw) => { const c=Math.cos(yaw*D), s=Math.sin(yaw*D); return (shape, [f,u,r], [p,w,l], size, mat, o) => add(shape,[x+f*c-r*s,y+u,z+f*s+r*c],[p,yaw+w,l],size,mat,o); };
  const block=(x, z, r, h=2) => solid.push([x,z,r,h]);
  // A beam between two places.
  const beam=(a, b, w, mat, o={}) => { const d=b.map((v,i) => v-a[i]), l=Math.hypot(...d); add('box',a.map((v,i) => v+d[i]/2),[Math.asin(d[1]/l)/D,Math.atan2(d[2],d[0])/D,0],[l,w,w],mat,o); };
  // Torches and the like stand just beside the way: goes from a point on it to the side until the way ends.
  const beside=(x, z, dx, dz, m=.25) => { const l=Math.hypot(dx,dz); for (let i=0;i<60;i++) { if (floorAt(x,z).d>m) break; x+=dx/l*.15; z+=dz/l*.15; } return [x,z]; };
  // Makes pieces that are kept apart, such as a gate that moves, and gives them back.
  const apart=fn => { const was=t.into, all=t.into=[]; fn(); t.into=was; return all; };
  Object.assign(t,{ on, thing, block, beam, beside, apart }); for (const look of looks) Object.assign(t,look(t)); return t; }

// A place on the line p, u of its length from its start, from 0 to 1: [x, z, and which way is across it].
export const along=(p, u) => { const l=p.map((q,i) => i?Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]):0); let d=u*l.reduce((a,b) => a+b,0), i=1; while (i<p.length-1&&d>l[i]) d-=l[i++]; const k=d/(l[i]||1), a=p[i-1], b=p[i]; return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,-(b[1]-a[1]),b[0]-a[0]]; };

// The things of a look for somebody who works inside one area: places and turns as if the area stood at 0, 0 and looked along x. frame: see frameOf in area.js. placed: which things are placed by x and z, and which of their words is a turn, or -1.
// world: the same things, by the places of the whole map.
export function inside(t, frame) {
  const own={ ...t, frame, world:t }; for (const [name,n] of Object.entries(t.placed||{})) own[name]=(x, z, ...rest) => { if (n>=0&&(rest[n-2]!==undefined||n===2)) rest[n-2]=frame.yaw(rest[n-2]??0); return t[name](...frame.put(x,z),...rest); };
  for (const [name,fn] of Object.entries(t.own||{})) own[name]=(...a) => fn(frame,...a); // things between two places, or along a way
  own.beside=(x, z, dx, dz, m) => frame.back(...t.beside(...frame.put(x,z),...frame.way(dx,dz),m)); own.floorAt=(x, z) => t.floorAt(...frame.put(x,z)); own.ground=(x, z) => t.ground(...frame.put(x,z)); own.block=(x, z, r, h) => t.block(...frame.put(x,z),r,h);
  own.wallOff=(x, z, a, b, yaw=0) => t.wallOff(...frame.put(x,z),a,b,frame.yaw(yaw)); own.thing=(x, z, yaw=0, dy=0) => t.thing(t.on(...frame.put(x,z),dy),frame.yaw(yaw)); return own; } // for something that only this area has: gives a function that adds pieces as [ahead, up, to the right]
