// The Scout Sergeant's looks: the Scout's body with a buzz cut and a stern face in place of the cap and the smile, a row of gold medals in place of the sash, and a short stick for each hand.
// Real centimetres in the resting pose, as in small-body-kit.js. No drawing here.
import { kit } from '../../../engines/small-enemies/small-body-kit.js';
import { HEAD } from '../../../engines/small-enemies/round-head.js';
import { PARTS as SCOUT, PAINT as HIS } from '../scout/scout-model.js';
export { WOOD } from '../scout/scout-model.js';
const { part, loft, limb, disc, drawn }=kit;
export const PAINT={ ...HIS, gold:'#F7B52C', gold2:'#FFE07A', red:'#D8483A', blue:'#3F6FD0', hair:'#4A3A36', stubble:'#4A5F7C' };
export { HEAD };

// The chest is the Scout's up to where his sash begins, and without the pocket flaps, which would show between the medals.
const chest=P => { const cut=P.c.indexOf('sash'), o={ ...P, v:[], c:[] }; P.c.slice(0,cut<0?P.c.length:cut).forEach((c,i) => { const v=P.v.slice(i*9,i*9+9), flap=c==='shirt2'&&Math.max(v[1],v[4],v[7])<-16.3&&Math.min(v[2],v[5],v[8])>101; if (!flap) { o.v.push(...v); o.c.push(c); } }); return o; };
// How far forward the shirt is at x, on the front of his chest.
const front=x => 17.7-.013*x*x;
// One medal: a ribbon in two colours, a bar on top of it, and a thick gold disc with a pale star. big: how large.
const star=(x, f, z, r, col) => { const at=(a,k,g) => [x+Math.sin(a)*k,-g,z+Math.cos(a)*k]; for (let i=0;i<5;i++) { const a=i*2*Math.PI/5, n=2*Math.PI/10; loft([[at(a,r,f),at(a+n,r*.5,f),[x,-f,z],at(a-n,r*.5,f)],[at(a,r*.86,f+.7),at(a+n,r*.43,f+.7),[x,-f-.7,z],at(a-n,r*.43,f+.7)]],col); } };
const medal=(x, top, big, a, b) => { const w=2.5*big, long=6.2*big, f=front(x)-.4, r=3.7*big, z=top-long-r*.72;
  for (const [s,c] of [[-1,a],[0,b],[1,a]]) loft([[top,.0],[top-long,.5]].map(([y,o]) => [[s*w*.667-w*.334,0],[s*w*.667+w*.334,0],[s*w*.667+w*.334,1.7],[s*w*.667-w*.334,1.7]].map(([u,d]) => [x+u,-(f+d+o),y])),c);
  limb([x-w*1.25,-f-1.1,top+.2],[x+w*1.25,-f-1.1,top+.2],[[0,1.2],[1,1.2]],'gold',6);
  disc(x,f+.3,z,r,r,2.6,'gold',14); star(x,f+2.7,z,r*.78,'gold2'); };
const medals=drawn(() => { part('spine_03','medals'); medal(-8.6,113.6,1.5,'red','white'); medal(4.4,113.6,1.1,'blue','white'); medal(13.6,113,1.1,'red','gold2'); medal(9,100.6,1.0,'white','blue'); });
// His neckerchief has a knot but no long ends, which would hang over the medals.
const collar=P => { const o={ ...P, v:[], c:[] }; P.c.forEach((c,i) => { const v=P.v.slice(i*9,i*9+9); if (Math.min(v[2],v[5],v[8])>=112) { o.v.push(...v); o.c.push(c); } }); return o; };
// His head is the Scout's up to where the cap begins, without its rosy cheeks. The view closes and squashes the eyes and the mouth, as it does the Scout's.
const bald=P => { const o={ ...P, v:[], c:[] }; P.c.slice(0,P.c.indexOf('cap2')).forEach((c,i) => { if (c!=='cheek') { o.v.push(...P.v.slice(i*9,i*9+9)); o.c.push(c); } }); return o; };
// Hair cut so short that it follows the skull: dark on top, and a paler band that runs out over the ears and the neck. front: 1 at his forehead, -1 at the back.
const shell=(low, high, r, col, rows) => loft(Array.from({ length:rows+1 },(_,j) => Array.from({ length:18 },(_,i) => { const a=(i+.5)/18*2*Math.PI, front=Math.sin(a), lift=low(front)+(high(front)-low(front))*j/rows, h=lift*Math.PI/180, k=HEAD.r+r*(j?1:.2);
  return [k*Math.cos(h)*Math.cos(a),-k*Math.cos(h)*front,HEAD.z+k*Math.sin(h)]; })),col);
const line=front => 14+30*front, fade=front => line(front)+8-4*front;
// The flat upper lids and the brows both run down towards the nose.
const lid=(x, k) => 3.0+.34*(x*k-8), eye=k => loft([[1,0],[1,.35],[.82,1]].map(([m,o]) => Array.from({ length:16 },(_,i) => { const a=(i+.5)/16*2*Math.PI, x=k*8+6.6*m*Math.cos(a); return [x,-(17.2+6*o),HEAD.eyes+Math.min(lid(x,k)-(1-m)*2,7.6*m*Math.sin(a))]; })),'white');
const brow=k => loft([[1.2,2.5],[5,3.1],[10.5,3.0],[16,1.7]].map(([x,h],i) => { const z=HEAD.eyes+lid(x*k,k)-.5, f=[25.2,25.4,24.2,19.5][i]; return [[0,-f],[h,-f+.5],[h,-13],[0,-13]].map(([u,y]) => [x*k,y,z+u]); }),'hair');
const sulk=(w, h, f, d, z, col) => loft([[1,0],[1,.35],[.82,1]].map(([m,o]) => Array.from({ length:12 },(_,i) => { const a=(i+.5)/12*2*Math.PI, x=w*m*Math.cos(a); return [x,-(f+d*o),z+h*m*Math.sin(a)-.055*x*x]; })),col);
const head=drawn(() => { part('head'); shell(line,fade,.35,'stubble',2); shell(front => fade(front)-1,() => 89,.8,'hair',6); for (const k of [-1,1]) brow(k);
  part('head','eyes'); for (const k of [-1,1]) eye(k);
  part('head','pupils'); for (const k of [-1,1]) disc(k*6.9,22.6,HEAD.pupils-.9,2.9,3.1,1.4,'ink',10);
  part('head','mouth'); sulk(5.6,2.2,17.2,3.6,HEAD.mouth+.4,'ink'); });
// How open his eyes and mouth are in each mood, as in express in view.js. He doesn't smile when he wins either.
export const MOODS={ focus:[1,1,.55,0], shout:[1,1,1.35,0], smirk:[.9,1,.55,0], happy:[.95,1,.55,0], sad:[.8,1,.55,0] };
export const PARTS=[...SCOUT.filter(P => !['eyes','pupils','mouth'].includes(P.group)).map(P => P.bone==='spine_03'?chest(P):P.bone==='spine_05'?collar(P):P.bone==='head'&&P.group!=='grit'?bald(P):P),...head,...medals];

// One stick, made for one hand: y runs from the hand to the tip. hit and tip: as for the other weapons.
const [stick]=drawn(() => { part('stick'); const bend=y => 1.1*Math.sin((y+10)/19), at=(y,r) => Array.from({ length:7 },(_,i) => { const a=(i+.5)/7*2*Math.PI; return [bend(y)-bend(0)+Math.cos(a)*r,y,Math.sin(a)*r]; });
  loft([at(-15,2.6),at(-13,3.5),at(-8,3.0)],'wood2'); loft([at(-8.5,3.4),at(8.5,3.4)],'wrap'); loft([at(8,2.9),at(30,3.3)],'wood'); loft([at(29,3.4),at(52,4.1)],'wood'); loft([at(51,4.1),at(64,4.9),at(70,5.0)],'wood'); loft([at(69.5,5.0),at(73,4.1)],'pale'); });
export const STICKS={ name:'Two sticks', base:10, hit:[14,72,0], tip:73, butt:-15, part:stick };
