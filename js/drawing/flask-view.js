// The healing pot on Scout Island: how it looks, and the arm that lifts it. Centimetres in the figures' own space: z up, facing -y.
import { Color } from 'three';
import { ISLAND } from '../engines/level-rules.js';
const COLOURS={ glass:'#f2e6c8', red:'#e5394f', dark:'#b4233c', cork:'#8a5a34' }, SIDES=7;
// Rings from the bottom to the top: radius, height, and the colour of the band above it. The hand holds it at the origin, and the neck is up.
const RINGS=[[0,-9,'dark'],[5.5,-9,'dark'],[8.6,-3.5,'red'],[8,2.5,'red'],[3.2,7,'glass'],[3.2,12,'glass'],[4.3,12,'glass'],[4.3,14.5,'cork'],[0,14.5]];
const tris=[], cols=[], at=(k,[r,z]) => [Math.cos(k*2*Math.PI/SIDES)*r,Math.sin(k*2*Math.PI/SIDES)*r,z];
RINGS.slice(1).forEach((b,n) => { const a=RINGS[n], c=new Color(COLOURS[a[2]]); for (let k=0;k<SIDES;k++) { if (a[0]) { tris.push(...at(k,a),...at(k+1,a),...at(k+1,b)); cols.push(c); } if (b[0]) { tris.push(...at(k,a),...at(k+1,b),...at(k,b)); cols.push(c); } } });
export const FLASK={ tris, cols };
const ease=x => { x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); };
// How far the pot is lifted t seconds into the drink, from 0 to 1.
export const raised=t => ease(t/.24)*(1-ease((t-ISLAND.pot.total+.2)/.2));
// The pose q with the left hand at the mouth and the head tipped back a little.
export const sipping=(q, t) => { const k=raised(t), to=(a,b) => a.map((x,j) => x+(b[j]-x)*k); return { ...q, lw:(q.lw??1)*(1-k), l:to(q.l||[-.1,1.1,.42],[-.05,1.30,.40]), c:[q.c[0]-7*k,...q.c.slice(1)] }; };
