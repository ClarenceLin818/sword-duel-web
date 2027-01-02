// A round tower with rooms above each other: a flight of stairs along the wall from each storey to the next, and a roof with a low wall that one can jump off. The shape only: how high its floors are, where one can stand on each and what stops somebody. No drawing here.
// Storeys: 0 is the ground floor, LAST the roof. An angle in here is in degrees from the door, seen from above; it grows the way the stairs climb. For the wizards' tower of Kingsbell Road, and for any map that has one (area.js, docs/AREAS.md).
const D=Math.PI/180;
export const TOWER={ r:14, wall:1.5, storey:5.5, high:5.05, door:{ half:9.5, high:4.4 }, stairs:{ arc:85, r:[9.95,12.5] }, roof:12.9, least:2, most:5 }; // in metres and degrees. r: to its outer side. roof: how far from the middle one can walk up there without climbing on to the wall
export const RIM={ in:12.9, out:14.4, high:.7 }; // the wall round the roof: low enough to jump on to, and wide enough to stand on
// The blocks on that wall: [degrees from the door], how wide each is in degrees, from where to the wall's outer side, and how high. One can jump on to them too, and there is room to walk between them. Four turrets stand on it as well.
export const TURRETS=[40,130,220,310], MERLON={ at:Array.from({ length:36 },(_,i) => i*10).filter(a => !TURRETS.some(t => Math.abs(t-a)<9)), wide:4.2, in:13.8, high:.5 };
// Where each flight begins. A flight ends far from where the next one begins, so one has to cross the room. The last one always comes out opposite the chest; a tower with fewer floors leaves out the first ones, and the first never begins at the door.
const FLIGHTS=[60,230,150,345,180]; export const flightsOf=floors => FLIGHTS.slice(-floors);
// How far round from the start of flight `from` an angle is, from 0 to 360.
export const past=(a, from) => ((a-from)%360+360)%360;
// Is this place along the wall of storey k free of stairs, for something so many degrees wide to each side? For what stands or hangs there.
export const freeAt=(floors, k, a, wide=0) => { const F=flightsOf(floors); return [k,k-1].every(n => n<0||n>=floors||past(a,F[n]-wide)>TOWER.stairs.arc+2*wide); };
// A place in a tower that stands at 0, 0 with its door towards `door` degrees.
export const roundAt=(door, deg, r) => [Math.cos((door+deg)*D)*r,Math.sin((door+deg)*D)*r];

// mid: [x, z], floor: the height of the ground floor, door: which way it looks, in degrees, floors: how many rooms are above each other.
export function towerOf({ mid, floor, door, floors }) {
  const T=TOWER, U=T.storey, LAST=floors, top=floor+LAST*U, a0=door*D, turn=(a, b) => Math.atan2(Math.sin(a-b),Math.cos(a-b)), away=(x, z) => Math.hypot(x-mid[0],z-mid[1]), angle=(x, z) => (Math.atan2(z-mid[1],x-mid[0])-a0)/D;
  const CAVE={ mid, floor, wall:T.wall, high:T.high, storey:U, top, r:T.r, door:{ a:a0, half:T.door.half*D, high:T.door.high } }, STAIRS={ from:flightsOf(floors), ...T.stairs }, round=(deg, r) => { const [x,z]=roundAt(door,deg,r); return [mid[0]+x,mid[1]+z]; };
  const ROOF={ floor:top, r:T.roof, home:round(85,5.5), chest:round(85,11), spots:[85,130,175,220,265,310,355,40].map(k => round(k,7.5)) };
  // How far up flight k one is at x, z, from 0 to 1, if one is on it at all. Otherwise -1.
  const flightAt=(k, x, z) => { const r=away(x,z); if (r<STAIRS.r[0]||r>STAIRS.r[1]) return -1; const u=past(angle(x,z),STAIRS.from[k])/STAIRS.arc; return u<=1?u:-1; };
  // The storey somebody is on who was on storey s and now stands at x, z: halfway up a flight it changes. For every place outside the tower it is 0.
  function storey(x, z, s=0) { if (away(x,z)>(s===LAST?RIM.out:T.r)) return 0; for (const k of [s,s-1]) if (k>=0&&k<LAST) { const u=flightAt(k,x,z); if (u>=0) return u>.5?k+1:k; } return s; }
  function merlon(x, z) { const r=away(x,z); if (r<MERLON.in||r>RIM.out) return false; const a=angle(x,z); return MERLON.at.some(t => Math.abs(((a-t)%360+540)%360-180)<MERLON.wide/2); }
  // The floor of storey s: a flight that goes up from it, and the one that comes up to it, are both part of it.
  function deck(x, z, s) { if (s===LAST&&away(x,z)>RIM.in) return top+RIM.high+(merlon(x,z)?MERLON.high:0); for (const k of [s,s-1]) if (k>=0&&k<LAST) { const u=flightAt(k,x,z); if (u>=0) return floor+(k+u)*U; } return floor+s*U; }
  // Can one be there on storey s? The balustrades beside the flights, the wall under the upper end of one and the rail over the lower end of one stop everybody.
  function within(x, z, s) { const r=away(x,z), a=angle(x,z); if (s===LAST&&r>RIM.in+.05&&r<RIM.out-.35) return true; if (r>(s===LAST?ROOF.r:STAIRS.r[1])-.4) return false;
    for (const k of [s,s-1]) if (k>=0&&k<LAST) { const w=past(a,STAIRS.from[k]), on=w<=STAIRS.arc, gap=.42/Math.max(1,r)/D; if (on&&Math.abs(r-STAIRS.r[0])<.42) return false; if (on&&r>STAIRS.r[1]-.35) return false; if (r>STAIRS.r[0]-.4&&(k===s?w>STAIRS.arc&&w<STAIRS.arc+gap:w>360-gap)) return false; } return true; }
  const lintel=a => { const u=turn(a,a0)/CAVE.door.half; return Math.abs(u)<1?CAVE.door.high*Math.sqrt(1-u**4*.55):0; };
  // Is this place inside its walls, floors or stairs, for sight and the camera?
  function rock(x, y, z) { const r=away(x,z), h=y-floor, a=Math.atan2(z-mid[1],x-mid[0]); if (r>T.r+.5||h<0||y>top+(r>RIM.in?RIM.high:0)) return false;
    if (r>T.r-T.wall-.15) { if (h>LAST*U) return r>RIM.in; const m=.45/r; return h>=Math.min(lintel(a-m),lintel(a+m))-.3; }
    for (let k=0;k<LAST;k++) { const lean=r>STAIRS.r[0]-.5&&r<STAIRS.r[0]?STAIRS.r[0]/r+.001:1, u=flightAt(k,mid[0]+(x-mid[0])*lean,mid[1]+(z-mid[1])*lean); if (lean>1&&u>=0&&h>=k*U&&h<(k+u)*U+1.1) return true; if (u>=0&&h>=k*U&&h<(k+u)*U) return true; const s=(k+1)*U; if (u<0&&h>s-.5&&h<s) return true; } return false; }
  return { CAVE, STAIRS, LAST, ROOF, RIM, MERLON, floors, door, round, away, angle, storey, deck, within, merlon, lintel, rock }; }
