// The Troll's body, his spear and the bundle of them on his back, as flat triangles, one group per bone, at a fighter's size (grow it by SCALE). Built like scoutmaster-model.js.
// Our own design: a lanky, stooping hunter of the marsh with a tall crest of hair, long ears, a drooping nose and two tusks.
import { BODY } from './troll-moves.js';
export const PAINT={ skin:'#3FA79A', skin2:'#2C7F7C', pale:'#8FD3BE', mark:'#F4EBD0', nose:'#5CBBA8', ink:'#231F2B', throat:'#8E2F3C', tongue:'#E0637A', white:'#FFE98A', tusk:'#FBF3D9', tusk2:'#D9C79A', hair:'#F2622E', hair2:'#C93B2B', hair3:'#FF9A3D', hide:'#8A5A36', hide2:'#5F3B26', fur:'#D8B988', cloth:'#B3261E', cloth2:'#841A16', band:'#7B3FA0', wrap:'#E8D9B0', wrap2:'#C2AC7A', bead:'#F6C445', bead2:'#E5533D', nail:'#2F3B3F', wood:'#8B5E3A', wood2:'#6A4328', stone:'#C9D4DC', stone2:'#93A3B0', feather:'#F6C445' };
export const FURY={};

// The model of one of the hunters: the Troll, or the Chieftain with parts of his own (chieftain-model.js). S: his measures. own: functions that draw a part of him in place of the Troll's, each with the tools below: pelvis, trunk, crest, spear, and more for what comes on top.
export function modelOf(S, own={}) {
// Turns every triangle of one convex piece outwards.
const outward=make => (...a) => { const p=P, from=p.c.length; make(...a); const m=[0,0,0], n=(p.c.length-from)*3; for (let i=from*9;i<p.v.length;i++) m[i%3]+=p.v[i]/n;
  for (let i=from;i<p.c.length;i++) { const [a,b,c]=[0,3,6].map(j => p.v.slice(i*9+j,i*9+j+3)), u=b.map((v,j) => v-a[j]), w=c.map((v,j) => v-a[j]), o=(u[1]*w[2]-u[2]*w[1])*(a[0]-m[0])+(u[2]*w[0]-u[0]*w[2])*(a[1]-m[1])+(u[0]*w[1]-u[1]*w[0])*(a[2]-m[2]); if (o<0) p.v.splice(i*9+3,6,...c,...b); } };
const T=[]; let P; // P: the part being built
const part=(bone, group='body') => { P={ bone, group, v:[], c:[] }; T.push(P); };
const tri=(a,b,c,col) => { P.v.push(...a,...b,...c); P.c.push(col); };
// Rings of points one after the other, closed at both ends. Every ring has the same number of points, going round the same way.
const loft=outward((rings, col) => { const n=rings[0].length, mid=r => [0,1,2].map(j => r.reduce((a,p) => a+p[j],0)/n), of=typeof col==='function'?col:() => col;
  for (let i=1;i<rings.length;i++) for (let k=0;k<n;k++) { const a=rings[i-1][k], b=rings[i-1][(k+1)%n], c=rings[i][(k+1)%n], d=rings[i][k], q=of(i-1,k); tri(a,b,c,q); tri(a,c,d,q); }
  const lo=rings[0], hi=rings.at(-1), l=mid(lo), h=mid(hi); for (let k=0;k<n;k++) { tri(l,lo[(k+1)%n],lo[k],of(0,k)); tri(h,hi[k],hi[(k+1)%n],of(rings.length-2,k)); } });
const ring=(w, d, y, x=0, z=0, n=8, turn=.5, boxy=.55) => Array.from({ length:n },(_,k) => { const a=(k+turn)/n*2*Math.PI, c=Math.cos(a), s=Math.sin(a), f=1/Math.max(Math.abs(c),Math.abs(s))**boxy; return [x+w*c*f,y,z+d*s*f]; });
// Rows of [half width, half depth, height, shift forwards].
const blob=(rows, col, x=0, n=8) => loft(rows.map(([w,d,y,z=0]) => ring(w,d,y,x,z,n)),col);
const box=(x,y,z,w,h,d,col,b=.25) => { const e=Math.min(w,h,d)*b; loft([[w-e,d-e,-h],[w,d,-h+e],[w,d,h-e],[w-e,d-e,h]].map(([a,c,u]) => ring(a,c,y+u,x,z,8,.5,.8)),col); };
// Round pieces along a bent line: [x, y, z, radius], and how flat they are across.
const tube=(pts, col, n=6, squash=1) => { let side=null; loft(pts.map(([x,y,z,r],i) => { const a=pts[Math.max(0,i-1)], b=pts[Math.min(pts.length-1,i+1)], d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], l=Math.hypot(...d)||1, u=d.map(v => v/l), cr=(p,q) => [p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
  let s=side||(Math.abs(u[0])<.8?[1,0,0]:[0,0,1]); const k=s[0]*u[0]+s[1]*u[1]+s[2]*u[2]; s=s.map((v,j) => v-u[j]*k); const m=Math.hypot(...s)||1; s=side=s.map(v => v/m); const t=cr(u,s); return Array.from({ length:n },(_,q) => { const g=(q+.5)/n*2*Math.PI, c=Math.cos(g)*r*squash, e=Math.sin(g)*r; return [x+s[0]*c+t[0]*e,y+s[1]*c+t[1]*e,z+s[2]*c+t[2]*e]; }); }),col); };
const disc=outward((x,y,z,w,h,d,col,n=10) => { const f=[], b=[]; for (let k=0;k<n;k++) { const a=k/n*2*Math.PI; f.push([x+w*Math.cos(a)*.86,y+h*Math.sin(a)*.86,z+d]); b.push([x+w*Math.cos(a),y+h*Math.sin(a),z]); } for (let k=0;k<n;k++) { const j=(k+1)%n; tri([x,y,z+d],f[j],f[k],col); tri(f[k],f[j],b[j],col); tri(f[k],b[j],b[k],col); } }); // a flat button facing forwards
// The spear along y from where his right fist holds it: a crooked shaft with a long chipped stone blade, tied on, with two feathers. thin: only what shows in the bundle.
let spear=(at, thin) => { const Q=(pts,...o) => tube(pts.map(([x,y,z,r]) => [...at([x,y,z]),r]),...o), T1=S.tip;
  if (!thin) { Q([[.004,-S.butt,0,.012],[.006,-S.butt+.03,0,.020],[-.006,-.25,.004,.019],[0,0,0,.020],[.006,.35,-.004,.019],[0,T1-.34,0,.021]],(i) => i%2?'wood':'wood2',6); Q([[-.005,-.10,.002,.024],[0,0,0,.026],[.003,.10,-.001,.024]],'wrap',6); }
  else Q([[0,T1-.86,0,.019],[0,T1-.34,0,.020]],'wood',5);
  const w=thin?.78:1; loft([[T1-.36,.024,.016],[T1-.27,.062*w,.022],[T1-.20,.078*w,.022],[T1-.11,.050*w,.017],[T1,.002,.002]].map(([y,a,b]) => [[a,y,0],[a*.3,y,b],[-a*.3,y,b],[-a,y+.012,0],[-a*.3,y,-b],[a*.3,y,-b]].map(at)),(i,k) => (i+k)%3?'stone':'stone2');
  Q([[0,T1-.42,0,.027],[0,T1-.36,0,.031],[0,T1-.30,0,.027]],'hide2',6);
  if (!thin) for (const k of [1,-1]) loft([[0,.006],[.09,.022],[.17,.003]].map(([d,a]) => [[k*(.020+d*.45),T1-.42-d*.9,-a],[k*(.026+d*.45),T1-.42-d*.9,a],[k*(.014+d*.45),T1-.425-d*.9,a],[k*(.010+d*.45),T1-.425-d*.9,-a]].map(at)),k>0?'feather':'bead2'); };

const TOOLS={ S, part, tri, loft, ring, blob, box, tube, disc };
if (own.spear) spear=own.spear(TOOLS); TOOLS.spear=spear;
// ---------- body ----------
if (own.pelvis) own.pelvis(TOOLS); else {
part('pelvis'); blob([[.105,.090,-.10],[.135,.110,-.04],[.130,.105,.05],[.108,.090,.13]],'hide2'); blob([[.140,.118,.020],[.148,.124,.032],[.146,.122,.070],[.136,.114,.080]],'hide'); box(0,.045,.122,.042,.036,.018,'tusk'); for (const k of [-1,1]) disc(k*.016,.052,.138,.009,.011,.006,'ink',6); // the little skull on his belt
for (const [z,k] of [[.112,1],[-.112,-1]]) loft([[.03,.080,0],[-.14,.092,.020],[-.29,.070,.030],[-.33,.030,.032]].map(([y,w,d]) => [[-w,y,z+k*d-.008],[w,y,z+k*d-.008],[w,y,z+k*d+.008],[-w,y,z+k*d+.008]]),(i) => i===1?'cloth':'cloth2'); // his loincloth, front and back
for (const k of [-1,1]) loft([[.03,.052],[-.09,.060],[-.15,.012]].map(([y,w],i) => [[k*.130,y,-w],[k*(.146+i*.012),y,-w],[k*(.146+i*.012),y,w],[k*.130,y,w]]),'fur');
}
if (own.trunk) own.trunk(TOOLS); else {
part('chest'); blob([[.100,.080,-.05],[.112,.088,.04],[.118,.092,.10],[.158,.118,.21],[.200,.138,.33],[.205,.132,.41],[.150,.110,.475],[.075,.075,.500]],'skin',0,10);
blob([[.070,.034,.06,.066],[.078,.036,.14,.076],[.070,.030,.19,.092]],'pale'); for (const k of [-1,1]) loft([[.23,.040,.108],[.27,.080,.122],[.34,.086,.128],[.385,.050,.112]].map(([y,w,z]) => ring(w,.026,y,k*.088,z,8)),'pale'); // belly and chest
for (const k of [-1,1]) for (const [y,a] of [[.150,.075],[.195,.100]]) tube([[k*.055,y+.012,.118+(y-.15)*.4,.007],[k*a*1.10,y,.106+(y-.15)*.4,.010],[k*(a*1.10+.035),y+.022,.070+(y-.15)*.4,.006]],'mark',5); // war paint
tube([[-.150,.455,.050,.010],[-.105,.400,.128,.012],[0,.350,.172,.013],[.105,.400,.128,.012],[.150,.455,.050,.010]],'hide2',5); for (const [x,y,z,c] of [[0,.336,.182,'bead2'],[.058,.362,.168,'tusk'],[-.058,.362,.168,'tusk'],[.100,.386,.142,'bead'],[-.100,.386,.142,'bead']]) c==='tusk'?tube([[x,y+.008,z,.013],[x*1.05,y-.030,z+.010,.010],[x*1.02,y-.060,z+.006,.002]],c,5):box(x,y,z,.017,.017,.012,c,.3); // a necklace of teeth and beads
// The quiver on his back with the spears that never run out: a hide tube and its strap. Its opening is over his right shoulder.
{ const [qx,qy,qz]=S.quiver, a=24*Math.PI/180, b=-10*Math.PI/180, at=(dx,dz) => ([x,y,z]) => { const X=x+dx, Z=z+dz, v=y-.62; const y1=v*Math.cos(b)-Z*Math.sin(b), z1=Z*Math.cos(b)+v*Math.sin(b); return [qx+X*Math.cos(a)+y1*Math.sin(a),qy+y1*Math.cos(a)-X*Math.sin(a),qz+z1]; }, Q=at(0,0);
  loft([[.36,.052],[.40,.072],[.70,.080],[.90,.084]].map(([y,r]) => Array.from({ length:8 },(_,k) => { const g=(k+.5)/8*2*Math.PI; return Q([Math.cos(g)*r,y,Math.sin(g)*r]); })),(i) => i===0?'hide2':'hide'); for (const y of [.46,.86]) loft([[y-.022,.086],[y+.022,.088]].map(([y,r]) => Array.from({ length:8 },(_,k) => { const g=(k+.5)/8*2*Math.PI; return Q([Math.cos(g)*r,y,Math.sin(g)*r]); })),'fur');
  for (const [dx,dz,down] of [[-.036,.022,0],[.038,.018,-.07],[0,-.038,-.03]]) { const p=at(dx,dz); spear(([x,y,z]) => p([x,y+down,z]),true); } }
tube([[.170,.440,-.090,.014],[.176,.468,.020,.015],[.110,.410,.125,.015],[-.010,.290,.150,.015],[-.115,.170,.108,.015],[-.150,.110,.000,.014]],'hide2',5,1.7); // the strap
for (const k of [-1,1]) if (k>0) { blob([[.050,.075,.395],[.085,.095,.420],[.082,.090,.455],[.040,.050,.485]],'fur',k*.215); } // fur on the shoulder that carries the quiver
}
// ---------- head ----------
part('head'); tube([[0,-.10,-.06,.078],[0,.02,-.02,.074],[0,.10,0,.070]],'skin2',8);
loft([[.045,.050,-.030,.135],[.085,.085,.000,.105],[.108,.112,.045,.080],[.118,.128,.095,.060],[.150,.146,.140,.045],[.158,.156,.200,.030],[.150,.156,.260,.012],[.128,.140,.315,-.005],[.070,.085,.350,-.012]].map(([w,d,y,z]) => ring(w,d,y,0,z,12,.5,.30)),(i) => i<3?'skin':'skin'); // long jaw, wide cheekbones, sloping brow
for (const k of [-1,1]) { loft([.150,.196].map(z => [[k*.012,.246,z],[k*.012,.272,z],[k*.135,.286,z-.055],[k*.135,.254,z-.055]]),'skin2'); // heavy brow bones
  // ears: long, thin, swept out and back, with a ring in the right one
  loft([[.140,.180,.02,.052,.022],[.230,.215,-.03,.056,.016],[.340,.262,-.10,.036,.010],[.450,.318,-.17,.003,.003]].map(([x,y,z,h,d]) => [[k*x,y-h,z],[k*x,y,z+d],[k*x,y+h,z],[k*x,y,z-d]]),'skin'); loft([[.165,.186,.036,.026],[.250,.218,-.014,.030],[.350,.262,-.084,.012]].map(([x,y,z,h]) => [[k*x,y-h,z],[k*x,y,z+.010],[k*x,y+h,z],[k*x,y,z-.006]]),'pale');
  // tusks out of the lower jaw, curving out and up
  tube([[k*.062,.030,.170,.026],[k*.100,.012,.232,.027],[k*.142,.038,.286,.023],[k*.164,.100,.312,.015],[k*.160,.160,.312,.003]],(i) => i===0?'tusk2':'tusk',6); box(k*.080,.020,.200,.032,.026,.026,'bead',.3);
  tube([[k*.112,.158,.120,.009],[k*.128,.110,.098,.010],[k*.110,.062,.098,.004]],'mark',5); } // painted cheeks
for (const [y,x] of [[.150,.300],[.128,.300]]) tube([[x,y+.065,-.080,.007],[x+.018,y+.040,-.076,.007],[x+.004,y+.015,-.072,.007]],'bead',4);
tube([[0,.262,.168,.024],[0,.205,.222,.036],[0,.150,.262,.044],[0,.108,.272,.036],[0,.080,.256,.012]],'nose',7,1.05); // a long drooping nose
for (const k of [-1,1]) tube([[k*.034,.128,.236,.012],[k*.046,.116,.244,.017],[k*.038,.104,.236,.010]],'nose',5);
part('head','eyes'); for (const k of [-1,1]) disc(k*.076,.212,.150,.046,.040,.030,'white',10);
part('head','pupils'); for (const k of [-1,1]) disc(k*.070,.210,.179,.014,.019,.008,'ink',8);
part('head','brows'); for (const k of [-1,1]) loft([.158,.200].map(z => [[k*.010,.226,z+.004],[k*.010,.256,z+.004],[k*.134,.282,z-.048],[k*.134,.256,z-.048]]),'hair2');
part('head','mouth'); disc(0,.042,.150,.058,.022,.056,'ink',10); disc(0,.034,.200,.032,.010,.010,'tongue',8);
part('head','grit'); disc(0,.044,.150,.064,.024,.050,'ink',10); for (let i=0;i<5;i++) box((i-2)*.022,.048,.198-.004*(i-2)**2,.009,.013,.008,'tusk',.2);
// His crest: a fan of thick locks from brow to neck. A bone of its own, because it swings behind.
if (own.crest) own.crest(TOOLS); else {
part('crest'); for (const [z,y,h,w,lean,c] of [[.085,-.010,.20,.034,.10,'hair3'],[.040,.030,.30,.042,.04,'hair'],[-.015,.040,.36,.046,-.05,'hair3'],[-.070,.020,.35,.046,-.15,'hair'],[-.115,-.025,.29,.042,-.23,'hair2'],[-.140,-.085,.21,.036,-.26,'hair']]) loft([[0,w,.040],[.35,w*1.05,.046],[.75,w*.62,.030],[1,.004,.004]].map(([u,a,d]) => ring(a,d,y-.04+u*h,0,z+lean*u*u,6,.5,.3)),c);
loft([[-.050,.030,.120],[-.020,.040,.125]].map(([y,w,d]) => ring(w,d,y,0,-.025,8,.5,.3)),'hair2');
}
// ---------- limbs ----------
for (const [s,k] of [['r',1],['l',-1]]) {
  part('arm_'+s); loft([[-.040,.050],[.000,.076],[.070,.080],[.170,.060],[S.upper-.03,.048],[S.upper+.020,.042]].map(([y,w]) => ring(w,w*.96,y,0,0,8)),'skin'); loft([[.145,.066],[.160,.072],[.195,.069],[.208,.062]].map(([y,w]) => ring(w,w,y,0,0,8)),k>0?'band':'bead'); tube([[k*.070,.045,.034,.007],[k*.050,.060,.072,.009],[k*.016,.050,.084,.005]],'mark',5);
  part('fore_'+s); loft([[-.020,.042],[.050,.060],[.140,.064],[.260,.050],[S.fore-.020,.042]].map(([y,w]) => ring(w,w*.94,y,0,0,8)),'skin'); for (let i=0;i<4;i++) { const y=.165+i*.044; loft([[y-.021,.063-i*.003],[y,.069-i*.003],[y+.021,.063-i*.003]].map(([y,w]) => ring(w,w*.96,y,0,0,8,.5+i*.3)),i%2?'wrap2':'wrap'); }
  // a big hand with three fingers and a thumb, closed round what it holds. The shaft runs through z.
  part('hand_'+s); box(0,.022,0,.050,.052,.052,'skin',.35); for (let i=0;i<3;i++) { const z=(i-1)*.036; tube([[-k*.030,.066,z,.020],[-k*.004,.088,z,.021],[k*.030,.070,z,.019],[k*.034,.040,z,.014]],'skin',5); box(k*.040,.040,z,.007,.014,.012,'nail',.2); } tube([[k*.030,.000,.030,.020],[k*.056,.028,.044,.019],[k*.040,.056,.050,.013]],'pale',5);
  part('thigh_'+s); loft([[-.050,.074],[.020,.096],[.120,.090],[.250,.066],[S.thigh-.02,.054],[S.thigh+.02,.048]].map(([y,w]) => ring(w,w,y,0,0,8)),'skin'); loft([[.215,.074],[.235,.079],[.262,.076]].map(([y,w]) => ring(w,w,y,0,0,8)),'hide');
  part('shin_'+s); loft([[-.020,.050],[.050,.066],[.130,.066],[.260,.046],[S.shin,.042]].map(([y,w]) => ring(w,w,y,0,-.008,8)),'skin'); box(0,-.005,.052,.036,.044,.020,'tusk',.35); for (let i=0;i<4;i++) { const y=.165+i*.046; loft([[y-.022,.064-i*.004],[y,.070-i*.004],[y+.022,.064-i*.004]].map(([y,w]) => ring(w,w,y,0,-.006,8,.5+i*.3)),i%2?'wrap2':'wrap'); }
  // broad bare feet with two big toes in front and one behind
  part('foot_'+s); blob([[.050,.070,-S.ankle,.030],[.062,.090,-.045,.030],[.054,.072,-.005,.018],[.044,.046,.040,0]],'skin'); for (const x of [-1,1]) { loft([[.060,.040,.030],[.130,.046,.032],[.185,.036,.026],[.205,.022,.018]].map(([z,w,h]) => [[x*.036-w,-S.ankle,z],[x*.036-w*.8,-S.ankle+h*1.6,z],[x*.036+w*.8,-S.ankle+h*1.6,z],[x*.036+w,-S.ankle,z]]),'skin'); loft([[.176,.024,.030],[.232,.006,.008]].map(([z,w,h]) => [[x*.036-w,-S.ankle+.004,z],[x*.036-w*.7,-S.ankle+h*1.5,z],[x*.036+w*.7,-S.ankle+h*1.5,z],[x*.036+w,-S.ankle+.004,z]]),'nail'); }
  loft([[-.050,.030,.030],[-.105,.022,.020]].map(([z,w,h]) => [[-w,-S.ankle,z],[-w*.7,-S.ankle+h*1.5,z],[w*.7,-S.ankle+h*1.5,z],[w,-S.ankle,z]]),'skin'); }
part('spear','spear'); spear(p => p);
own.more?.(TOOLS);
return T; }
export const PARTS=modelOf(BODY);
