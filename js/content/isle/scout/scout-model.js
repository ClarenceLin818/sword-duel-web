// The Scout's body and his stick as flat triangles, at a fighter's size and on the fighters' own skeleton (pose.js), so that he moves with the
// same kind of clips. Real centimetres in the resting pose: x to his left, y backwards, z up. Our own design, a small cousin of Big Toast:
// the same round head, uniform and big eyes, but blue, with a cap and one plain stick.
import { kit } from '../../../engines/small-enemies/small-body-kit.js';
import { roundHead } from '../../../engines/small-enemies/round-head.js';
export const PAINT={ skin:'#5DB4F0', cheek:'#83CDFB', white:'#FFFDF6', ink:'#2B2636', shirt:'#E6CB8E', shirt2:'#C9A866', shorts:'#4F5B3A', shorts2:'#3C472C', belt:'#5A3A2E', scarf:'#F4C542', scarf2:'#D99A2B', sash:'#D8483A', sock:'#F4E8CF', stripe:'#D8483A', boot:'#7A4B32', sole:'#3A2A2A', pack:'#5E8C4A', pack2:'#E9B44C', mat:'#D98A4A', cap:'#D8483A', cap2:'#F4E8CF', tongue:'#E5533D' };
// The stick's colours.
export const WOOD={ wood:'#9A6A3E', wood2:'#7C5230', pale:'#E2BD85', wrap:'#D8483A', leaf:'#6FA84A' };

const { part, loft, ring, blob, box, limb, disc, drawn }=kit;

// ---------- body ----------
const body=drawn(() => {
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
});
// ---------- head ----------
// The round head (round-head.js), and on it his cap, which belongs to the same part.
const cap=drawn(() => { part('head');
// his cap, pushed back and a little to one side, with a short peak in front and a button on top
{ const tip=([x,y,z]) => { const u=-.20, w=.10, Z=z-172, f=-y, a=f*Math.cos(u)+Z*Math.sin(u), b=Z*Math.cos(u)-f*Math.sin(u); return [x*Math.cos(w)+b*Math.sin(w),-a,172+b*Math.cos(w)-x*Math.sin(w)]; }, r=(w,z) => ring(w,w,z,0,0,14,0).map(tip);
  loft([r(16.6,164.5),r(17.3,165.5),r(17.3,168)],'cap2'); loft([r(16.8,167.5),r(16,172.5),r(12.2,177),r(5.5,179)],'cap'); loft([r(2.3,178.6),r(1.9,180.6)],'cap2');
  const peak=(z,g) => Array.from({ length:9 },(_,i) => { const a=(.12+.76*i/8)*Math.PI; return [Math.cos(a)*(15.6+g),-(5+Math.sin(a)*(20+g)),z-1.8*Math.abs(Math.cos(a))]; }).map(tip); loft([peak(164.6,0),peak(166.3,.4)],'cap2'); }
});
const [ball,...face]=roundHead(); ball.v.push(...cap[0].v); ball.c.push(...cap[0].c);
export const PARTS=[...body,ball,...face];

// ---------- the stick ----------
// As data/weapons/models.json has weapons, with the line they strike along (hit): y runs from the right hand to the tip, x towards the leading side, in centimetres. A stout branch, longer behind
// the hand than a sword, because he holds it with both hands apart. hit: from, to and how far to the side the part that strikes is.
const [stick]=drawn(() => { part('stick'); const bend=y => 1.7*Math.sin((y+44)/26), at=(y,r) => Array.from({ length:7 },(_,i) => { const a=(i+.5)/7*2*Math.PI; return [bend(y)-bend(0)+Math.cos(a)*r,y,Math.sin(a)*r]; });
  loft([at(-46,2.4),at(-44,3.2),at(-24,2.9),at(-9,2.8)],'wood2'); loft([at(-9.5,3.4),at(8.5,3.4)],'wrap'); loft([at(8,2.9),at(34,3.3)],'wood'); loft([at(33,3.4),at(60,3.9)],'wood'); loft([at(59,3.9),at(76,4.8),at(86,5.2)],'wood'); loft([at(85.5,5.2),at(89,4.3)],'pale');
  limb([bend(58)-bend(0),58,0],[-9,68,1.5],[[0,2.2],[.75,1.8],[1,1.2]],'wood2',6); limb([-8.4,67.4,1.4],[-15.5,74.5,2],[[0,.6],[.5,3.4],[1,.3]],'leaf',6,.3); // the stub of a twig that still has a leaf
});
export const STICK={ name:'Stick', base:10, hit:[14,88,0], tip:89, butt:-46, part:stick };
