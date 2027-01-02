// The Archer's body as flat triangles, one group per bone, laid out like wizard-model.js. His armor is made for the fighters' skeleton and turned here into the bones of archer-moves.js. The bow and the arrows are in archer-bow.js, because they bend and fly.
import { BODY as S } from './archer-moves.js';
import { pointing, frame, sub, dot } from '../../../definitions/large-body.js';
import { soldier, PAINT as ARMY, HEAD, on } from '../samurai/samurai-armor.js';
import { kit } from '../../../engines/small-enemies/small-body-kit.js';
const F=[0,0,1];
// The Samurai's armor in moss green with rust-coloured trousers, and arrows with white and red feathers.
export const PAINT={ ...ARMY, plate:'#4C7350', plate2:'#3B5C41', rib:'#6B9168', lace:'#EFE3C2', lace2:'#4C7350', cloth:'#8A5638', cloth2:'#6E422B', sash:'#D9A93B', guard:'#34322F', guard2:'#494640', hat:'#2E2A31', hat2:'#3B3640', quiver:'#5A3A2A', quiver2:'#432A20', shaft:'#D9B277', feather:'#FFFDF6', feather2:'#C8352E' }, FURY={};

// ---------- what only he wears, in centimetres on the fighters' skeleton: x to his left, y backwards, z up ----------
const { part, loft, ring, limb, blob }=kit;
// A wide flat hat of lacquered plates instead of the helmet. It leaves room for the string beside his cheek.
const HAT=() => { part('head'); const N=16, z=HEAD.z, back=(h, r) => Array.from({ length:13 },(_,i) => on(192+i*13,h,r)), hair=(h, r) => [...back(h,r),...back(h,.2).reverse()]; loft([hair(-26,.4),hair(-16,1.6),hair(6,2),hair(24,2)],'brow');
  const R=[[33,7.5],[33.6,9.2],[24,15.5],[13,22.5],[4,27.5]], r=([w,h]) => ring(w,w,z+h,0,0,N,0); loft([r([31,7.2]),r(R[0]),r(R[1])],'trim'); for (let i=2;i<R.length;i++) { const c=kit.parts.at(-1).c, from=c.length; loft([r(R[i-1]),r(R[i])],'hat'); for (let j=from;j<c.length;j++) if ((j-from>>1)%2) c[j]='hat2'; } blob([[4.4,4.4,z+26.4],[4,4,z+29],[1.6,1.6,z+31]],['trim','trim2'],0,8);
  for (const k of [-1,1]) { limb([k*21,-6,z+8],[k*16,-15,z-14],[[0,1.5],[1,1.5]],'cord',6); limb([k*16,-15,z-14],[k*2,-19.6,z-21],[[0,1.5],[1,1.5]],'cord',6); } limb([-4,-20,z-21],[4,-20,z-21],[[0,1.4],[.3,2.4],[.7,2.4],[1,1.4]],'cord',6);
  const f=h => -(33.4-(h-9.2)*1.52); loft([0,1.2].map(o => Array.from({ length:9 },(_,i) => { const a=i/9*2*Math.PI, h=14.2+Math.sin(a)*2.9; return [Math.cos(a)*3.6,f(h)-o,z+h+o*.8]; })),'mark'); };
// The quiver behind his right hip. It never gets empty.
const QUIVER=() => { part('spine_01'); const a=[-17,20,62], b=[-23,24,94], at=(t, x, y) => [a[0]+(b[0]-a[0])*t+x,a[1]+(b[1]-a[1])*t+y,a[2]+(b[2]-a[2])*t]; limb(a,b,[[0,6.2],[.06,7.4],[.9,8.4],[1,8.4]],['quiver2','quiver'],8,.8); limb(a,b,[[.30,8.2],[.32,9],[.40,9.1],[.42,8.3]],'trim',8,.8); limb(a,b,[[.90,8.9],[.92,9.5],[1.0,9.5],[1.02,8.6]],'trim',8,.8);
  [[-4,-2],[0,-3.4],[4,-1.4],[-2.4,2.4],[2.6,2.6]].forEach(([x,y],i) => { const p=t => at(t,x*(.6+.5*t),y*(.6+.5*t)); limb(p(.8),p(1.72),[[0,1.1],[1,1.1]],'shaft',5); for (const q of [0,1,2]) { const g=q*2.1+i, w=[Math.cos(g),Math.sin(g)], s=(t, r, o) => { const v=p(t); return [v[0]+w[0]*r-w[1]*o,v[1]+w[1]*r+w[0]*o,v[2]]; }; loft([-.5,.5].map(o => [s(1.22,.8,o),s(1.36,4,o),s(1.70,4,o),s(1.66,.8,o)]),q?'feather':'feather2'); } });
  limb([-20,21,84],[-14,-19,88],[[0,1.6],[1,1.6]],'quiver2',6); };
export const WORN=soldier({ crest:null, saya:false, helmet:false, more:() => { HAT(); QUIVER(); } });


// The fighters' bones in their resting pose, as [right, up, forward] in metres, and which of the Archer's bones each part belongs to.
const joint=(s, x, y, z=0) => [s==='l'?-x:x,y,z], REST={ pelvis:frame([0,S.hip,0],0,0,0), chest:frame([0,S.spine,0],0,0,0), head:frame([0,S.spine+S.neck,0],0,0,0) };
for (const s of ['r','l']) { const sh=joint(s,.2226,1.198), el=joint(s,.451,.992), wr=joint(s,.664,.801), hip=joint(s,.106,.70), kn=joint(s,.117,.403,.01), an=joint(s,.127,.117);
  Object.assign(REST,{ ['arm_'+s]:pointing(sh,sub(el,sh),F), ['fore_'+s]:pointing(el,sub(wr,el),F), ['hand_'+s]:pointing(wr,sub(wr,el),F), ['thigh_'+s]:pointing(hip,sub(kn,hip),F), ['shin_'+s]:pointing(kn,sub(an,kn),F), ['foot_'+s]:frame(an,0,0,0) }); }
const NAMES={ upperarm:'arm', lowerarm:'fore', hand:'hand', thigh:'thigh', calf:'shin', foot:'foot', ball:'foot' };
export const boneFor=b => { const [,part,s]=/^(.*)_([lr])$/.exec(b)||[]; return part?part==='clavicle'?'chest':`${NAMES[part]}_${s}`:b==='pelvis'||b==='spine_01'?'pelvis':/^(spine|neck)/.test(b)?'chest':'head'; };
// Centimetres with x to his left, y backwards and z up become metres along the bone. That mirrors them, so the corners go round the other way.
export const fitted=parts => parts.map(p => { const bone=boneFor(p.bone), b=REST[bone], v=[]; for (let i=0;i<p.c.length;i++) for (const j of [0,2,1]) { const k=i*9+j*3, d=sub([-p.v[k]/100,p.v[k+2]/100,-p.v[k+1]/100],b.at); v.push(dot(d,b.x),dot(d,b.y),dot(d,b.z)); } return { bone, group:p.group, v, c:p.c }; });
export const PARTS=fitted(WORN);
const up=z => z/100-S.spine-S.neck; export const FACE={ eyes:up(HEAD.eyes), pupils:up(HEAD.pupils), mouth:up(HEAD.mouth) };
