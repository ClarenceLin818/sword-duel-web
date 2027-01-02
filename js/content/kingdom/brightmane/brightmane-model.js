// Sir Brightmane's body as flat triangles, one group per bone, at a fighter's size (grow it by SCALE). Built like big-toast-model.js.
import { BODY as S } from './brightmane-moves.js';
export const PAINT={ skin:'#F2B98A', cheek:'#E58F6E', white:'#FFFDF6', ink:'#2B2636', hair:'#FFC93C', hair2:'#E8A21E', plate:'#D5DCE8', plate2:'#9AA6BC', gold:'#F2B632', gold2:'#B97A1C', cloth:'#2F5FB8', cloth2:'#1F3F86', leather:'#6B4530', stone:'#E9EDF5', stone2:'#B4BED0', gem:'#FFF0A0', halo:'#FFE66B' };
// What changes on him once he has sworn his vow at half health: his hair and hammer shine.
export const FURY={ hair:'#FFF0A0', hair2:'#FFD23C', stone:'#FFF3B8', stone2:'#FFD95E', gem:'#FFFFFF' };

// Turns every triangle of one convex piece outwards.
const outward=make => (...a) => { const p=P, from=p.c.length; make(...a); const m=[0,0,0], n=(p.c.length-from)*3; for (let i=from*9;i<p.v.length;i++) m[i%3]+=p.v[i]/n;
  for (let i=from;i<p.c.length;i++) { const [a,b,c]=[0,3,6].map(j => p.v.slice(i*9+j,i*9+j+3)), u=b.map((v,j) => v-a[j]), w=c.map((v,j) => v-a[j]), o=(u[1]*w[2]-u[2]*w[1])*(a[0]-m[0])+(u[2]*w[0]-u[0]*w[2])*(a[1]-m[1])+(u[0]*w[1]-u[1]*w[0])*(a[2]-m[2]); if (o<0) p.v.splice(i*9+3,6,...c,...b); } };
const T=[]; let P; // P: the part being built
const part=(bone, group='body') => { P={ bone, group, v:[], c:[] }; T.push(P); };
const tri=(a,b,c,col) => { P.v.push(...a,...b,...c); P.c.push(col); };
// Rings of points from bottom to top, closed at both ends. Every ring has the same number of points, going round the same way.
const loft=outward((rings, col, cap=[1,1]) => { const n=rings[0].length, mid=r => [0,1,2].map(j => r.reduce((a,p) => a+p[j],0)/n);
  for (let i=1;i<rings.length;i++) for (let k=0;k<n;k++) { const a=rings[i-1][k], b=rings[i-1][(k+1)%n], c=rings[i][(k+1)%n], d=rings[i][k], q=typeof col==='function'?col(i-1,k):col; tri(a,b,c,q); tri(a,c,d,q); }
  const lo=rings[0], hi=rings.at(-1), l=mid(lo), h=mid(hi), q0=typeof col==='function'?col(0,0):col, q1=typeof col==='function'?col(rings.length-2,0):col; for (let k=0;k<n;k++) { if (cap[0]) tri(l,lo[(k+1)%n],lo[k],q0); if (cap[1]) tri(h,hi[k],hi[(k+1)%n],q1); } });
const ring=(w, d, y, x=0, z=0, n=8, turn=.5, round=1) => Array.from({ length:n },(_,k) => { const a=(k+turn)/n*2*Math.PI, c=Math.cos(a), s=Math.sin(a), f=round===1?1/Math.max(Math.abs(c),Math.abs(s))**.55:1; return [x+w*c*f,y,z+d*s*f]; });
// A block with soft corners: rows of [half width, half depth, height, shift forwards].
const blob=(rows, col, x=0, n=8) => loft(rows.map(([w,d,y,z=0]) => ring(w,d,y,x,z,n)),col);
const box=(x,y,z,w,h,d,col,b=.25) => { const e=Math.min(w,h,d)*b; blobAt(x,y,z,[[w-e,d-e,-h],[w,d,-h+e],[w,d,h-e],[w-e,d-e,h]],col); };
const blobAt=(x,y,z,rows,col) => loft(rows.map(([w,d,u]) => { const e=.35, p=[[w,d*e],[w*e*1.6,d],[-w*e*1.6,d],[-w,d*e],[-w,-d*e],[-w*e*1.6,-d],[w*e*1.6,-d],[w,-d*e]]; return p.map(([a,b]) => [x+a,y+u,z+b]); }),col);
const disc=outward((x,y,z,w,h,d,col,n=10) => { const f=[], b=[]; for (let k=0;k<n;k++) { const a=k/n*2*Math.PI; f.push([x+w*Math.cos(a)*.86,y+h*Math.sin(a)*.86,z+d]); b.push([x+w*Math.cos(a),y+h*Math.sin(a),z]); } for (let k=0;k<n;k++) { const j=(k+1)%n; tri([x,y,z+d],f[j],f[k],col); tri(f[k],f[j],b[j],col); tri(f[k],b[j],b[k],col); } }); // a flat button facing forwards
const cone=outward((x,y,z,r,h,col,n=5) => { for (let k=0;k<n;k++) { const p=i => [x+r*Math.cos(i/n*2*Math.PI),y,z+r*Math.sin(i/n*2*Math.PI)]; tri(p(k),[x,y+h,z],p(k+1),col); tri([x,y-r*.5,z],p(k),p(k+1),col); } });

// ---------- body ----------
part('pelvis'); blob([[.17,.14,-.10],[.24,.19,-.06],[.25,.20,.06],[.23,.18,.12]],'plate2'); blob([[.25,.20,.07],[.265,.215,.085],[.265,.215,.125],[.25,.20,.135]],'leather'); box(0,.105,.215,.06,.05,.025,'gold');
box(0,-.13,.20,.10,.19,.022,'cloth'); box(0,-.30,.20,.10,.022,.026,'gold'); box(0,-.12,-.20,.13,.20,.022,'cloth'); for (const k of [-1,1]) box(k*.225,-.06,.02,.045,.13,.15,'plate');
part('chest'); blob([[.23,.18,-.04],[.27,.21,.04],[.32,.25,.24],[.30,.23,.36],[.19,.15,.45]],(i) => i===0?'plate2':'plate');
box(0,.17,.245,.10,.20,.022,'cloth'); 
// a rising sun on his chest, our own sign
disc(0,.20,.262,.062,.062,.022,'gold',8); for (let i=0;i<5;i++) { const a=(i+.5)/5*Math.PI, x=Math.cos(a)*.098, y=.20+Math.sin(a)*.098; box(x,y,.268,.016,.016,.012,'gold'); }
blob([[.19,.17,.37],[.25,.22,.41],[.22,.19,.47],[.15,.13,.52]],'gold');
// cape, on a bone of its own at his shoulders
part('cape'); loft([[-.86,.36,-.19],[-.54,.33,-.12],[-.19,.30,-.06],[.18,.24,0]].map(([y,w,z]) => [[-w,y,z+.03],[-w*.5,y,z-.03],[w*.5,y,z-.03],[w,y,z+.03],[w*.5,y,z+.02],[-w*.5,y,z+.02]]),(i,k) => i===0?'gold':k%2?'cloth2':'cloth');
// ---------- head ----------
part('head'); { const R=.27, n=8; loft(Array.from({ length:n+1 },(_,i) => { const a=(i/n-.5)*Math.PI*.985; return ring(R*Math.cos(a),R*Math.cos(a),.22+R*Math.sin(a),0,0,16,.5,0); }),'skin'); }
for (const k of [-1,1]) disc(k*.17,.15,.17,.045,.03,.04,'cheek',8);
// long golden hair: a cap over the skull, locks to his shoulder blades, two in front, and a short beard
blob([[.285,.20,.20,-.09],[.31,.235,.30,-.07],[.29,.25,.42,-.045],[.20,.19,.51,-.03],[.07,.07,.545,-.02]],(i,k) => k%3===0?'hair2':'hair',0,12);
for (const k of [-1,1]) loft([[.012,-.17,.17],[.045,-.08,.17],[.052,.08,.13],[.05,.30,.10],[.03,.42,.10]].map(([r,y,z]) => ring(r,r,y,k*.265,z,6)),'hair'); // locks beside his face
box(-.10,.445,.17,.12,.035,.06,'hair',.4); box(.10,.455,.165,.12,.035,.06,'hair2',.4);
loft([[.03,.045,-.13,.17],[.10,.07,-.07,.165],[.15,.07,.02,.15],[.17,.06,.075,.14]].map(([w,d,y,z]) => ring(w,d,y,0,z,8)),(i,k) => k%3?'hair':'hair2'); for (const k of [-1,1]) box(k*.055,.112,.262,.055,.020,.022,'hair2',.4);
part('head','eyes'); for (const k of [-1,1]) disc(k*.09,.25,.205,.062,.078,.066,'white',12);
part('head','pupils'); for (const k of [-1,1]) disc(k*.080,.243,.270,.030,.042,.008,'ink',8);
part('head','brows'); for (const k of [-1,1]) loft([.215,.292].map(z => [[k*.02,.300,z],[k*.02,.335,z],[k*.16,.372,z],[k*.16,.337,z]]),'hair2');
part('head','mouth'); disc(0,.066,.235,.048,.018,.03,'ink',8);
part('head','grit'); disc(0,.066,.235,.060,.022,.03,'ink',8); box(0,.067,.268,.042,.011,.004,'white');
// the long locks down his back swing after his head
part('hair'); for (const [x,z,w,l,c] of [[0,-.25,.10,.62,'hair'],[-.15,-.21,.085,.56,'hair2'],[.15,-.21,.085,.56,'hair2'],[-.26,-.10,.07,.48,'hair'],[.26,-.10,.07,.48,'hair']]) loft([[w*.25,.24-l,z-.05],[w,.24-l*.72,z-.04],[w*1.1,.24-l*.35,z-.02],[w*.9,.30,z]].map(([r,y,q]) => ring(r,r*.8,y-.30,x,q+.12,6)),c);
// ---------- limbs ----------
for (const [s,k] of [['r',1],['l',-1]]) {
  part('arm_'+s); blob([[.09,.10,-.15],[.17,.17,-.10],[.185,.185,.02],[.165,.165,.09]],(i) => i===2?'gold':'plate'); blob([[.145,.145,.07],[.15,.15,.13],[.125,.125,.16]],'plate2'); blob([[.072,.072,.13],[.075,.075,S.upper+.02]],'cloth2');
  part('fore_'+s); blob([[.065,.065,-.03],[.10,.10,.03],[.105,.105,.18],[.085,.085,.24]],'plate'); blob([[.108,.108,.17],[.115,.115,.185],[.115,.115,.215],[.10,.10,.23]],'gold');
  part('stick_'+s); box(0,0,0,.088,.078,.088,'plate2',.4); for (let i=0;i<3;i++) box(0,-.045+i*.045,.085,.057,.019,.022,'plate',.3);
  part('thigh_'+s); blob([[.105,.115,-.05],[.14,.145,.02],[.14,.145,.16],[.12,.12,.20]],'plate'); blob([[.08,.08,.17],[.08,.08,S.thigh+.02]],'cloth2');
  part('shin_'+s); blob([[.08,.08,-.05],[.115,.125,-.02],[.115,.125,.04],[.09,.09,.07]],'gold'); blob([[.095,.095,.05],[.11,.11,.10],[.10,.10,S.shin]],'plate');
  part('foot_'+s); box(0,-.04,.05,.11,.02,.19,'plate2',.2); blobAt(0,.005,.05,[[.10,.175,-.035],[.11,.185,-.01],[.10,.165,.045],[.075,.10,.08]],'plate'); box(0,.05,.16,.055,.025,.04,'gold',.3);
}
// ---------- hammer: a bone of its own in the right fist, so that it can turn there, a big block with two equal faces ----------
part('hammer','wood'); blob([[.026,.026,-.38],[.03,.03,-.36],[.03,.03,.80],[.026,.026,S.stick]],'leather',0,6); blob([[.03,.03,-.46],[.06,.06,-.42],[.06,.06,-.38],[.035,.035,-.34]],'gold',0,6); for (const y of [-.13,.16,.50]) blob([[.036,.036,y-.02],[.042,.042,y],[.036,.036,y+.02]],'gold2',0,6);
part('hammer','mallow'); { const m=S.mallow; const slab=(z0,z1,w,h,c) => loft([z0,z0+Math.sign(z1-z0)*.02,z1].map((z,i) => { const e=i?1:.97; return [[w*e,m+h*e*.6,z],[w*e*.6,m+h*e,z],[-w*e*.6,m+h*e,z],[-w*e,m+h*e*.6,z],[-w*e,m-h*e*.6,z],[-w*e*.6,m-h*e,z],[w*e*.6,m-h*e,z],[w*e,m-h*e*.6,z]]; }),c);
  slab(-.17,.17,.115,.135,'stone2'); for (const k of [-1,1]) { slab(k*.13,k*.20,.165,.185,'gold'); slab(k*.19,k*.34,.155,.175,'stone'); slab(k*.33,k*.38,.115,.135,'stone2'); }
  blob([[.07,.07,m+.10],[.085,.085,m+.15],[.05,.05,m+.21],[.015,.015,m+.27]],'gold',0,6); for (const k of [-1,1]) { const D=k*.112; loft([[D,.055],[D+k*.025,.03]].map(([x,r]) => Array.from({ length:6 },(_,i) => [x,m+r*Math.cos(i/6*2*Math.PI),r*Math.sin(i/6*2*Math.PI)])),'gem'); } }
export const PARTS=T;
