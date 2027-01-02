// The Scout's body and his stick as flat triangles, at a fighter's size and on the fighters' own skeleton (pose.js), so that he moves with the
// same kind of clips. Real centimetres in the resting pose: x to his left, y backwards, z up. Our own design, a small cousin of Big Toast:
// the same round head, uniform and big eyes, but blue, with a cap and one plain stick. No drawing here, so that both games can use it.
export const PAINT={ skin:'#5DB4F0', cheek:'#83CDFB', white:'#FFFDF6', ink:'#2B2636', shirt:'#E6CB8E', shirt2:'#C9A866', shorts:'#4F5B3A', shorts2:'#3C472C', belt:'#5A3A2E', scarf:'#F4C542', scarf2:'#D99A2B', sash:'#D8483A', sock:'#F4E8CF', stripe:'#D8483A', boot:'#7A4B32', sole:'#3A2A2A', pack:'#5E8C4A', pack2:'#E9B44C', mat:'#D98A4A', cap:'#D8483A', cap2:'#F4E8CF', tongue:'#E5533D' };
// The stick's colours.
export const WOOD={ wood:'#9A6A3E', wood2:'#7C5230', pale:'#E2BD85', wrap:'#D8483A', leaf:'#6FA84A' };

let P; const parts=[];
const part=(bone, group='body') => { P={ bone, group, v:[], c:[] }; parts.push(P); };
const sub=(a,b) => a.map((v,i) => v-b[i]), cross=(a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], dot=(a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], unit=a => { const l=Math.hypot(...a)||1; return a.map(v => v/l); };
// One convex piece: its triangles are collected, and turned outwards from its middle.
const solid=make => (...a) => { const T=[]; make((...t) => T.push(t),...a); const m=[0,0,0]; for (const t of T) for (let j=0;j<3;j++) for (let i=0;i<3;i++) m[i]+=t[j][i]/T.length/3;
  for (const [p,q,r,col] of T) { const n=cross(sub(q,p),sub(r,p)); if (Math.hypot(...n)<1e-6) continue; const out=dot(n,sub(p,m))>=0; P.v.push(...p,...(out?q:r),...(out?r:q)); P.c.push(col); } };
// Rings of points one after the other, closed at both ends.
const loft=solid((tri, rings, col) => { const n=rings[0].length, mid=r => [0,1,2].map(j => r.reduce((a,p) => a+p[j],0)/n), pick=i => Array.isArray(col)?col[Math.min(i,col.length-1)]:col;
  for (let i=1;i<rings.length;i++) for (let k=0;k<n;k++) { const a=rings[i-1][k], b=rings[i-1][(k+1)%n], c=rings[i][(k+1)%n], d=rings[i][k]; tri(a,b,c,pick(i-1)); tri(a,c,d,pick(i-1)); }
  for (const [r,i] of [[rings[0],0],[rings.at(-1),rings.length-2]]) for (let k=0;k<n;k++) tri(mid(r),r[k],r[(k+1)%n],pick(i)); });
// A level ring: half width, half depth, height, shifted to the left and forwards. square: how boxy, 0 is round.
const ring=(w, d, z, x=0, f=0, n=10, square=.5) => Array.from({ length:n },(_,k) => { const a=(k+.5)/n*2*Math.PI, c=Math.cos(a), s=Math.sin(a), g=1/Math.max(Math.abs(c),Math.abs(s))**square; return [x+w*c*g,-(f+d*s*g),z]; });
const blob=(rows, col, x=0, n=10) => loft(rows.map(([w,d,z,f=0]) => ring(w,d,z,x,f,n)),col);
const box=(x, f, z, w, d, h, col, soft=.25) => { const e=Math.min(w,d,h)*soft; loft([ring(w-e,d-e,z-h,x,f,8,.8),ring(w,d,z-h+e,x,f,8,.8),ring(w,d,z+h-e,x,f,8,.8),ring(w-e,d-e,z+h,x,f,8,.8)],col); };
// Round pieces along a line from a to b: [how far along, radius], and the same across.
const limb=(a, b, rows, col, n=8, flat=1) => { const u=unit(sub(b,a)), s=unit(cross(u,Math.abs(u[1])>.9?[1,0,0]:[0,1,0])), t=cross(u,s); loft(rows.map(([k,r]) => Array.from({ length:n },(_,i) => { const g=(i+.5)/n*2*Math.PI, x=Math.cos(g)*r, y=Math.sin(g)*r*flat; return a.map((v,j) => v+(b[j]-v)*k+s[j]*x+t[j]*y); })),col); };
// A flat button facing forwards.
const disc=(x, f, z, w, h, d, col, n=12) => loft([[1,0],[1,.35],[.82,1]].map(([k,o]) => Array.from({ length:n },(_,i) => { const a=(i+.5)/n*2*Math.PI; return [x+w*k*Math.cos(a),-(f+d*o),z+h*k*Math.sin(a)]; })),col);

// ---------- body ----------
part('pelvis'); blob([[15,12,66],[20,16,69],[21,17,78],[20,16,84]],'shorts');
part('spine_01'); blob([[20.6,16.6,80],[21.4,17.4,81.5],[21.4,17.4,86.5],[20.6,16.6,88]],'belt'); box(0,18,84,4.2,1.6,3.2,'pack2');
part('spine_03'); blob([[20,16,86],[22,17.6,90],[23,18,102],[21.5,17,114],[16,13,122]],['shirt2','shirt']);
for (const x of [-10.5,10.5]) box(x,17.6,106,5,1.2,4.2,'shirt2'); for (const z of [93,100]) disc(0,17.4,z,1.5,1.5,1.4,'white',8);
// The sash runs from his right shoulder to his left hip, with badges on it.
{ const at=k => [-15+30*k,17.2+2.2*Math.sin(Math.PI*k),117-27*k], edge=k => { const [x,f,z]=at(k); return [[3.2,0,2.9],[3.2,1.7,2.9],[-3.2,1.7,-2.9],[-3.2,0,-2.9]].map(([a,b,c]) => [x+a,-(f+b),z+c]); }; for (let i=0;i<4;i++) loft([edge(i/4),edge((i+1)/4)],'sash');
  for (const [k,c] of [[.30,'pack2'],[.54,'white'],[.78,'pack']]) { const [x,f,z]=at(k); disc(x,f+1.5,z,2.7,2.7,1.3,c,8); } }
part('spine_05'); blob([[19,15,115],[23,18.4,118.5],[20,16,123],[12,10.5,127]],['scarf2','scarf']); box(0,18.4,117.5,3.4,2.6,3,'scarf2'); // the neckerchief and its knot
limb([-2,-19,116],[-7,-20.5,104],[[0,2],[.6,4.2],[1,.6]],'scarf',6,.35); limb([2,-19,116],[6.5,-20.5,105.5],[[0,2],[.6,4.2],[1,.6]],'scarf',6,.35);
// a small pack with a rolled mat on top
box(0,-24,106,15,8.5,13,'pack'); box(0,-32.8,101,9.5,2.4,6,'pack2'); limb([-20,26,122],[20,26,122],[[0,4.4],[.06,6.2],[.94,6.2],[1,4.4]],'mat',8); for (const x of [-10,10]) limb([x-1.4,26,122],[x+1.4,26,122],[[0,6.8],[1,6.8]],'belt',8);
part('neck_01'); blob([[7.4,7.2,119],[7.4,7.2,134]],'skin',0,8);
for (const [s,k] of [['l',1],['r',-1]]) {
  const S=[22.3*k,0,119.8], E=[45.1*k,0,99.2], W=[66.4*k,0,80.1], H=[76.6*k,0,70.9];
  part('upperarm_'+s); limb(S,E,[[-.18,6],[-.04,8.6],[.30,9.2],[.62,8.8],[.68,7.4]],['shirt','shirt','shirt','shirt2']); limb(S,E,[[.55,6.2],[1.06,6]],'skin');
  part('lowerarm_'+s); limb(E,W,[[-.14,5],[0,6.4],[.75,6.6],[1.02,6]],'skin'); limb(E,W,[[.80,7.3],[.86,7.8],[1.0,7.8],[1.05,7.2]],'stripe');
  part('hand_'+s); limb(W,H,[[-.05,6.4],[.18,8.4],[.85,8.8],[1.12,6]],'skin'); limb([H[0]-6.5*k,-6.5,79],[H[0]-6.5*k,-10.4,75],[[0,3],[.6,3.4],[1,2]],'skin',6);
  part('thigh_'+s); limb([10.6*k,0,70],[11.7*k,-1,40.3],[[-.10,9.6],[.05,11.4],[.52,11.9],[.60,10.6]],['shorts','shorts','shorts2']); limb([10.6*k,0,70],[11.7*k,-1,40.3],[[.45,7.8],[1.08,7]],'skin');
  part('calf_'+s); limb([11.7*k,-1,40.3],[12.7*k,0,11.7],[[-.12,6],[.02,7.4],[.30,7.4]],'skin'); limb([11.7*k,-1,40.3],[12.7*k,0,11.7],[[.22,7.6],[.28,8.6],[.36,8.6],[.44,8.6],[1,7.8]],['sock','stripe','sock']);
  part('foot_'+s); blob([[8.2,8.4,3,1],[8.6,8.8,8,0],[8.2,8.2,14.5,-1]],'boot',12.7*k,8);
  part('ball_'+s); blob([[9.4,14,0,5],[10,14.6,1.2,5],[10,14.6,3,5]],'sole',12.7*k,8); blob([[9.4,13.6,2.8,5],[9.2,13,6.5,5],[6.6,9,10.5,3]],'boot',12.7*k,8); }
// ---------- head ----------
// A ball. The eyes and the mouth are groups of their own, so that the view can close, squash and swap them.
export const HEAD={ z:152.6, r:22.4, eyes:154.5, pupils:154, mouth:142.4 };
part('head'); loft(Array.from({ length:10 },(_,i) => { const a=(i/9-.5)*Math.PI*.985; return ring(HEAD.r*Math.cos(a),HEAD.r*Math.cos(a),HEAD.z+HEAD.r*Math.sin(a),0,0,18,0); }),'skin'); for (const k of [-1,1]) disc(k*14.4,13.4,145,3.7,2.5,3,'cheek',8);
// his cap, pushed back and a little to one side, with a short peak in front and a button on top
{ const tip=([x,y,z]) => { const u=-.20, w=.10, Z=z-172, f=-y, a=f*Math.cos(u)+Z*Math.sin(u), b=Z*Math.cos(u)-f*Math.sin(u); return [x*Math.cos(w)+b*Math.sin(w),-a,172+b*Math.cos(w)-x*Math.sin(w)]; }, r=(w,z) => ring(w,w,z,0,0,14,0).map(tip);
  loft([r(16.6,164.5),r(17.3,165.5),r(17.3,168)],'cap2'); loft([r(16.8,167.5),r(16,172.5),r(12.2,177),r(5.5,179)],'cap'); loft([r(2.3,178.6),r(1.9,180.6)],'cap2');
  const peak=(z,g) => Array.from({ length:9 },(_,i) => { const a=(.12+.76*i/8)*Math.PI; return [Math.cos(a)*(15.6+g),-(5+Math.sin(a)*(20+g)),z-1.8*Math.abs(Math.cos(a))]; }).map(tip); loft([peak(164.6,0),peak(166.3,.4)],'cap2'); }
part('head','eyes'); for (const k of [-1,1]) disc(k*8,17.2,HEAD.eyes,6.6,8.2,6,'white',14);
part('head','pupils'); for (const k of [-1,1]) disc(k*7.1,22.6,HEAD.pupils,3,4.2,1.4,'ink',10);
part('head','mouth'); disc(0,17.2,HEAD.mouth,5,2.4,3.6,'ink',10); disc(0,18.6,HEAD.mouth-.9,2.9,1.1,2.8,'tongue',8);
part('head','grit'); box(0,19.2,HEAD.mouth,6.2,1.6,2.6,'ink',.3); for (const x of [-3.6,0,3.6]) box(x,20.7,HEAD.mouth,1.55,.7,1.8,'white',.2);
export const PARTS=[...parts];

// ---------- the stick ----------
// As data/weapons/models.json has weapons, with the line they strike along (hit): y runs from the right hand to the tip, x towards the leading side, in centimetres. A stout branch, longer behind
// the hand than a sword, because he holds it with both hands apart. hit: from, to and how far to the side the part that strikes is.
part('stick'); { const bend=y => 1.7*Math.sin((y+44)/26), at=(y,r) => Array.from({ length:7 },(_,i) => { const a=(i+.5)/7*2*Math.PI; return [bend(y)-bend(0)+Math.cos(a)*r,y,Math.sin(a)*r]; });
  loft([at(-46,2.4),at(-44,3.2),at(-24,2.9),at(-9,2.8)],'wood2'); loft([at(-9.5,3.4),at(8.5,3.4)],'wrap'); loft([at(8,2.9),at(34,3.3)],'wood'); loft([at(33,3.4),at(60,3.9)],'wood'); loft([at(59,3.9),at(76,4.8),at(86,5.2)],'wood'); loft([at(85.5,5.2),at(89,4.3)],'pale');
  limb([bend(58)-bend(0),58,0],[-9,68,1.5],[[0,2.2],[.75,1.8],[1,1.2]],'wood2',6); limb([-8.4,67.4,1.4],[-15.5,74.5,2],[[0,.6],[.5,3.4],[1,.3]],'leaf',6,.3); // the stub of a twig that still has a leaf
}
export const STICK={ name:'Stick', base:10, hit:[14,88,0], tip:89, butt:-46, part:parts.pop() };
// What the pieces above are made with, for a variant of him that brings a body of its own. drawn(fn) takes the pieces that fn makes back out of the list.
export const kit={ part, parts, loft, ring, blob, box, limb, disc, drawn:fn => { const n=parts.length; fn(); return parts.splice(n); } };
