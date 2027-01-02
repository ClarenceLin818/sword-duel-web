// What only Kingsbell Road has: Kingsbell Square, where Sir Brightmane stands, and the Endzone behind it: the drawbridge back to the terrace, the road to the castle, its doors, its hall with the throne, and the third chest. The shape of it and its two kinds of areas; what it looks like: kingdom-world.js, the rules: kingdom.js. No drawing here.
// Its places are in the metres of the whole map, because this area never moves (Clarence, 31 Dec 2026). The names of its parts go on to the map's land, see END.
import { made } from '../../engines/areas/area.js';
import { seg } from '../../engines/areas/area-land.js';
const clamp=(x,a,b) => Math.min(b,Math.max(a,x)), lerp=(a,b,k) => a+(b-a)*k, step=(a,b,x) => { x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };
export const SQUARE=[321,0,17], UP=17; // the middle of the square, and how high it lies
// The drawbridge back from the square, once Sir Brightmane is beaten, and its lever.
export const BRIDGE={ z:7, w:2.2, from:263, hinge:[275,19.4], top:22, time:5.2, mouth:256.3 }, LEVER2={ at:[282.2,8.8] };

// The two wickets of the square open. To the west a road leads to a gatehouse, where a lever lowers the drawbridge to the terrace. To the east lies the castle, whose doors one pushes open. State, as `after`: { bridge, doors } in seconds since each began, or -1; nothing at all while he still stands.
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
// d: metres to the edge of the ways beyond the square, less than 0 inside. h: how high they are.
function floor(x, z) { if (x<252||x>411) return { d:9, h:17 }; let d=9, h=17; for (let i=1;i<ROAD.length;i++) { const [e,y]=seg(x,z,ROAD[i-1],ROAD[i]); if (e-BRIDGE.w<d) { d=e-BRIDGE.w; h=y; } } for (const [a,b,w] of BOXES) { const e=Math.max(a-x,x-b,Math.abs(z)-w); if (e<d) { d=e; h=17+(x>380?.5*step(403.4,404.6,x):0); } } return { d, h }; }
// Can one be there, as far as it is open? after: see above.
function opened(x, z, after, floorAt) { if (x<BRIDGE.mouth-.3&&floorAt(x,z).d<=-.4) return false; if (floor(x,z).d>-.4) return false; if (x<279&&bridgeNow(after)<1&&!(x>BRIDGE.hinge[0]+.9)) return false; if (x<300) return Math.hypot(x-LEVER2.at[0],z-LEVER2.at[1])>.5;
  if (x>370.6&&x<377) { const k=doorAt(after.doors); for (const e of [-1,1]) { const c=Math.cos(k), s=Math.sin(k), px=x-DOOR.x, pz=DOOR.half-e*z, u=clamp(px*s+pz*c,0,DOOR.long); if (Math.hypot(px-u*s,pz-u*c)<DOOR.thick/2+.3) return false; } if (k<.3&&x>DOOR.x-.7) return false; }
  return !PILLARS.some(([a,b,r]) => Math.hypot(x-a,z-b)<r+.35)&&![...THRONES,...TABLES].some(([a,b,u,v]) => Math.abs(x-a)<u+.35&&Math.abs(z-b)<v+.35); }
// The castle's walls and its roof, for sight and the camera.
const stone=(x, y, z) => { if (x<=369.6) return false; return x<411&&Math.abs(z)<17&&y<UP+14&&(x<HALL.x[0]?!(Math.abs(z)<DOOR.half&&y<UP+DOOR.high):Math.abs(z)>HALL.half-.15||y>UP+HALL.high-.2||x>HALL.x[1]-.15); };
// For town-land.js. names: what the land has of it, for the rules and the drawing. mouth: where the terrace reaches into the arch of the drawbridge.
const END={ from:252, floor, open:opened, rock:stone, mouth:(x, z) => x>252&&x<BRIDGE.mouth-.4&&Math.abs(z-BRIDGE.z)<BRIDGE.w-.1,
  names:{ ROAD, BOXES, HALL, DOOR, PILLARS, THRONES, TABLES, BRIDGE, LEVER2, doorAt, handAt, bridgeAt, bridgeNow, bridgeStill } };

// ---------- the two areas ----------
// Kingsbell Square: the boss's ground. Nothing in it may change.
made('square',{ name:'Kingsbell Square', of:'kingdom', free:{}, keeps:[['Sir Brightmane is there',P => P.spots[0].kind==='bright']],
  build:() => ({ arena:{ at:[0,0], r:13.2, up:0, boss:'Sir Brightmane', town:(x, z) => Math.hypot((x-16)/(x>16?86:57),z/48)*50 }, spots:[{ id:'Sir Brightmane', at:[0,0], face:[-16,0], kind:'bright' }] }) }); // town: the hill the town stands on
// The Endzone. The chest of tier 2 stands between the columns on the right-hand side of the hall, asked for by Clarence, and looks at the carpet.
export const TREASURE=[391.9,6.1];
made('castle',{ name:'Endzone: the castle', of:'kingdom', free:{}, keeps:[['the chest of tier 2 stands there',P => P.chests[0].tier===2&&P.chests[0].after],['nobody is there to fight',P => !P.spots],['a way leads back to the terrace',P => P.back]],
  build:() => ({ beyond:true, end:END, back:true, enter:[318-SQUARE[0],0], chests:[{ tier:2, after:true, at:[TREASURE[0]-SQUARE[0],TREASURE[1]], face:[TREASURE[0]-SQUARE[0],0], r:.55, size:[1.25,.78,.86] }] }) });
