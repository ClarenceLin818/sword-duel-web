// Orc Canyon, the way to Big Chop, put together from its areas (canyon-places.js): the land, what stands there, and what can hide a player. No drawing here.
// Metres: x from the west edge, z across (minus is north), y up. What comes out has the names that the rules know from every level.
import { mapOf } from '../../engines/areas/area.js';
import { AREAS, ROADS, FAR } from './canyon-places.js';
import { LOOK } from './canyon-look.js';
const clamp=(x,a,b) => Math.min(b,Math.max(a,x)), lerp=(a,b,k) => a+(b-a)*k;
// How high the walls are over the floor, along the canyon.
const WALLS=[[-20,3.4],[14,3.8],[34,5.2],[56,5.6],[84,8.2],[106,8],[116,5.6],[140,7],[170,6.4],[196,4.2],[222,1.6]];
const wall=x => { for (let i=1;i<WALLS.length;i++) if (x<WALLS[i][0]) return lerp(WALLS[i-1][1],WALLS[i][1],clamp((x-WALLS[i-1][0])/(WALLS[i][0]-WALLS[i-1][0]),0,1)); return WALLS.at(-1)[1]; };
// Nothing may be higher than this between the start and the pit, or the pit could not be seen from there.
const cap=(x, z) => { const u=(x-6)/240; if (u<.05||u>1) return 99; const side=Math.abs(z)-(2+17*u); return 2.4+24.4*u+Math.max(0,side)*1.6; };
// Where the rock ends, and how far inside that line a place is.
const EDGE=[[-13,-20],[-4,-26],[10,-32],[40,-36],[75,-33],[92,-38],[104,-49],[122,-52],[137,-46],[150,-36],[176,-35],[196,-34],[212,-20],[220,-12],[221.5,0],[220,12],[214,21],[196,27],[165,26],[140,28],[110,26],[80,28],[40,26],[10,22],[-6,17],[-14,8]];
const coast=(x, z) => { let best=1e9, inside=false; for (let i=0,j=EDGE.length-1;i<EDGE.length;j=i++) { const [ax,az]=EDGE[j], [bx,bz]=EDGE[i], dx=bx-ax, dz=bz-az, t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1); best=Math.min(best,Math.hypot(x-ax-dx*t,z-az-dz*t)); if ((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside; } return inside?best:-best; };
export const RECIPE={ id:'canyon', seed:11, look:LOOK, far:FAR, wall, cap, coast, low:-12, box:[-26,-62,396,48], areas:AREAS, roads:ROADS };
export const CANYON=mapOf(RECIPE);
export const LAND=CANYON.land, OBJECTS=CANYON.objects;
