// Kingsbell Road, the way to Sir Brightmane, put together from its areas (kingdom-places.js): the land, what stands there, and what can hide a player. No drawing here.
// Metres: x from the west edge, z across (minus is north), y up. What comes out has the names that the rules know from every level; those of the drawbridge and the castle are in kingdom-castle.js.
import { mapOf } from './area.js';
import { AREAS, ROADS, FAR } from './kingdom-places.js';
import { LOOK } from './kingdom-look.js';
import * as CASTLE from './kingdom-castle.js';
const clamp=(x,a,b) => Math.min(b,Math.max(a,x)), lerp=(a,b,k) => a+(b-a)*k;
// How high the bank over the floor is, along the level.
const BANKS=[[-20,1.5],[50,1.6],[66,1.8],[90,2.4],[100,3.2],[118,2.8],[130,2.9],[178,3],[190,3.2],[216,3],[225,1.4],[232,0]];
const wall=x => { for (let i=1;i<BANKS.length;i++) if (x<BANKS[i][0]) return lerp(BANKS[i-1][1],BANKS[i][1],clamp((x-BANKS[i-1][0])/(BANKS[i][0]-BANKS[i-1][0]),0,1)); return 0; };
// Nothing may be higher than this between the start and the castle, or the castle could not be seen from there.
const cap=(x, z) => 2.6+.1*(x-6)+Math.max(0,Math.abs(z)-(1.5+.035*x))*1.4;
// Where the hill ends, and how far inside that line a place is.
const EDGE=[[-15,-15],[-5,-24],[12,-27],[36,-25],[60,-27],[80,-29],[104,-30],[140,-30],[172,-30],[198,-28],[220,-23],[246,-21],[259,-11],[261.4,0],[259,11],[248,20],[234,30],[216,33],[196,29],[172,24],[152,37],[139,50],[122,51],[105,44],[92,32],[70,29],[46,30],[18,25],[-5,19],[-15,9]];
const coast=(x, z) => { let best=1e9, inside=false; for (let i=0,j=EDGE.length-1;i<EDGE.length;j=i++) { const [ax,az]=EDGE[j], [bx,bz]=EDGE[i], dx=bx-ax, dz=bz-az, t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1); best=Math.min(best,Math.hypot(x-ax-dx*t,z-az-dz*t)); if ((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside; } return inside?best:-best; };
export const RECIPE={ id:'kingdom', seed:23, look:LOOK, far:FAR, wall, cap, coast, low:-14, box:[-28,-58,434,60], areas:AREAS, roads:ROADS };
export const KINGDOM_MAP=mapOf(RECIPE);
const { ROAD, BOXES, HALL, DOOR, PILLARS, THRONES, TABLES, BRIDGE, LEVER2, doorAt, handAt, bridgeAt, bridgeNow, bridgeStill }=CASTLE;
export const LAND=Object.assign(KINGDOM_MAP.land,{ ROAD, BOXES, HALL, DOOR, PILLARS, THRONES, TABLES, BRIDGE, LEVER2, doorAt, handAt, bridgeAt, bridgeNow, bridgeStill }), OBJECTS=KINGDOM_MAP.objects;
