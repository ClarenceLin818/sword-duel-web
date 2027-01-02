// The orc boss's body and axe as flat triangles, one group per bone, at a fighter's size (grow it by SCALE). Metres, [right, up, forward]
// from the bone, as in big-chop-moves.js. The same chunky pieces as Big Toast and the duelists. Our own design. No drawing here, so that both games can use it.
import { BODY as S } from './big-chop-moves.js';
export const PAINT={ skin:'#6FA84A', skin2:'#588A3B', lip:'#4C7833', white:'#FFFDF6', ink:'#2B2636', tusk:'#FFF1CF', hair:'#E5533D', hair2:'#F08A3C', leather:'#7A4B32', leather2:'#5A3A2E', fur:'#C9A06A', fur2:'#A97F4E', iron:'#6E7486', iron2:'#4B5062', gold:'#F4C542', cloth:'#A8443A', wrap:'#E6CB8E', wood:'#8B5A33', steel:'#AEB6C6', edge:'#EEF2F8', tongue:'#E5533D' };
// What changes on his body once he is furious.
export const FURY={ skin:'#D9472B', skin2:'#A92E20', lip:'#8E211A' };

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

// ---------- body: a huge chest over short legs ----------
part('pelvis'); blob([[.19,.16,-.12],[.27,.21,-.06],[.28,.22,.06],[.26,.20,.13]],'leather2'); blob([[.285,.225,.05],[.30,.235,.07],[.30,.235,.13],[.285,.225,.15]],'leather');
disc(0,.10,.225,.085,.075,.05,'gold',8); disc(0,.10,.27,.045,.04,.02,'iron2',6); box(0,-.13,.20,.11,.16,.025,'cloth'); box(0,-.13,-.21,.12,.16,.025,'cloth'); for (const k of [-1,1]) { box(k*.20,-.06,.17,.065,.11,.03,'fur2'); box(k*.27,-.06,0,.03,.11,.10,'fur2'); }
part('chest'); blob([[.25,.20,-.04],[.31,.25,.05],[.38,.28,.22,.02],[.40,.27,.36,.02],[.30,.22,.47],[.18,.15,.53,.02]],(i) => i===0?'skin2':'skin');
for (const k of [-1,1]) { blobAt(k*.155,.29,.265,[[.10,.03,-.09],[.145,.055,-.045],[.145,.055,.05],[.10,.03,.09]],'skin'); box(k*.075,.09,.255,.06,.035,.02,'skin2'); box(k*.075,.01,.225,.055,.03,.02,'skin2'); }
// a strap from his left shoulder to his right hip with an iron ring on it
const strap=u => { const x=-.27+.52*u, y=.45-.43*u, z=.235+.09*Math.sin(u*Math.PI); return [[x+.045,y+.045,z],[x+.045,y+.045,z+.03],[x-.045,y-.045,z+.03],[x-.045,y-.045,z]]; };
for (let i=0;i<5;i++) loft([strap(i/5),strap((i+1)/5)],'leather'); { const q=strap(.5); disc(-.01,.235,q[1][2]-.005,.075,.075,.035,'iron',8); disc(-.01,.235,q[1][2]+.028,.035,.035,.015,'gold',6); }
box(0,.24,-.27,.30,.045,.03,'leather'); blob([[.22,.18,.40],[.31,.25,.45],[.27,.22,.53],[.17,.14,.56]],(i,k) => k%2?'fur':'fur2');
// one iron shoulder plate with blunt studs, on his left
for (const [y,w] of [[.42,.20],[.50,.16]]) blobAt(-.40,y,0,[[w,w*.95,-.07],[w*.98,w*.93,-.01],[w*.72,w*.7,.075]],y<.45?'iron2':'iron'); for (const [x,z] of [[-.40,0],[-.50,.07],[-.50,-.07]]) cone(x,.555-(x<-.45?.03:0),z,.042,.13,'tusk',6);
blobAt(.40,.42,0,[[.13,.13,-.07],[.17,.17,-.01],[.12,.12,.07]],(i,k) => k%2?'fur':'fur2');
// ---------- head: low brow, big jaw, tusks and the mohawk ----------
part('head'); blob([[.13,.12,-.06,.04],[.215,.20,-.01,.05],[.235,.215,.09,.05],[.215,.20,.20,.02],[.205,.195,.30,0],[.15,.15,.38,-.01],[.07,.07,.41,-.01]],(i) => i===0?'skin2':'skin');
box(0,.265,.205,.175,.035,.045,'skin2',.4); blobAt(0,.165,.245,[[.045,.035,-.04],[.065,.055,-.015],[.04,.03,.05]],'skin2'); box(0,.015,.235,.165,.055,.055,'skin',.45);
for (const k of [-1,1]) { loft([[.20,.05,.06],[.30,.035,.045],[.40,.012,.012]].map(([x,h,d],i) => [[k*x,.20+i*.035+h,-d],[k*x,.20+i*.035+h,d],[k*x,.20+i*.035-h,d],[k*x,.20+i*.035-h,-d]]),'skin2');
  loft([[.036,.03],[.040,.09],[.028,.15],[.006,.21]].map(([r,y],i) => ring(r,r,y,k*(.115+[0,.012,.016,.008][i]),.285+[0,.012,.012,0][i],6,.5,0)),'tusk'); }
{ const n=[-.325,.13,.045,.035]; box(n[0],n[1],n[2],.018,n[3],.018,'gold',.3); } // a ring in his left ear
// a tall crest of chunky tufts from the forehead down to the neck
for (let i=0;i<8;i++) { const a=(-.32+i*.265), y=.21+.20*Math.cos(a), z=-.01-.20*Math.sin(a), h=[.20,.31,.38,.40,.37,.31,.23,.15][i], uy=Math.cos(a+.22), uz=-Math.sin(a+.22), R=(w,l,u) => [[w,l],[-w,l],[-w,-l],[w,-l]].map(([x,q]) => [x,y+uy*u+uz*q,z+uz*u-uy*q]);
  loft([R(.048,.062,-.05),R(.055,.068,h*.45),R(.022,.030,h)],(j) => j?(i%2?'hair2':'gold'):'hair'); }
part('head','eyes'); for (const k of [-1,1]) disc(k*.092,.205,.212,.052,.046,.040,'white',10);
part('head','pupils'); for (const k of [-1,1]) disc(k*.082,.203,.250,.022,.028,.008,'ink',8);
part('head','brows'); for (const k of [-1,1]) loft([.215,.285].map(z => [[k*.02,.212,z],[k*.16,.262,z],[k*.16,.292,z],[k*.02,.250,z]]),'lip');
part('head','mouth'); disc(0,.085,.255,.085,.030,.036,'ink',8); disc(0,.072,.288,.05,.012,.006,'tongue',6);
part('head','grit'); disc(0,.085,.255,.095,.034,.036,'ink',8); box(0,.085,.292,.068,.016,.004,'tusk');
// ---------- limbs ----------
for (const [s,k] of [['r',1],['l',-1]]) {
  part('arm_'+s); blob([[.10,.10,-.09],[.155,.155,-.03],[.15,.15,.12],[.105,.105,S.upper-.02],[.09,.09,S.upper+.03]],'skin'); if (k>0) blob([[.140,.140,.13],[.147,.147,.15],[.140,.140,.19],[.128,.128,.21]],'wrap');
  part('fore_'+s); blob([[.08,.08,-.04],[.115,.115,.05],[.125,.125,.17],[.095,.095,.32]],'skin'); blob([[.128,.128,.13],[.142,.142,.15],[.128,.128,.28],[.110,.110,.30]],(i) => i===1?'leather':'iron2'); if (k<0) for (const a of [0,1,2]) box(Math.sin(a*1.1-1.1)*.13,.215,Math.cos(a*1.1-1.1)*.13,.028,.03,.028,'gold',.4);
  blob([[.09,.09,.32],[.115,.115,.35],[.12,.12,.43],[.09,.09,.48]],'skin'); for (let i=0;i<3;i++) box(-.065+i*.065,.41,.105,.028,.05,.025,'skin2',.4);
  part('thigh_'+s); blob([[.13,.14,-.05],[.165,.17,.03],[.155,.155,.15],[.12,.12,S.thigh+.02]],'leather2');
  part('shin_'+s); blob([[.10,.10,-.03],[.115,.115,.03],[.11,.11,S.shin-.04],[.10,.10,S.shin]],'leather2'); blob([[.12,.12,.08],[.135,.135,.10],[.13,.13,.19],[.115,.115,.21]],(i,q) => q%2?'fur':'fur2');
  part('foot_'+s); box(0,-.042,.05,.135,.018,.21,'ink',.2); blobAt(0,.015,.05,[[.12,.20,-.04],[.135,.21,-.01],[.12,.18,.05],[.08,.10,.09]],'leather'); blobAt(0,.02,.215,[[.10,.055,-.045],[.115,.065,-.01],[.085,.045,.05]],'iron');
}
// ---------- the axe: y along the haft, z towards the only edge ----------
part('axe','axe'); blob([[.030,.030,-S.butt],[.036,.036,-S.butt+.03],[.032,.032,.3],[.034,.034,S.axe]],'wood',0,6); blob([[.034,.034,-S.butt-.07],[.055,.055,-S.butt-.05],[.055,.055,-S.butt+.02],[.040,.040,-S.butt+.04]],'iron2',0,6);
blob([[.040,.040,-.12],[.043,.043,-.11],[.043,.043,.11],[.040,.040,.12]],'cloth',0,6); blob([[.040,.040,-.42],[.043,.043,-.41],[.043,.043,-.21],[.040,.040,-.20]],'cloth',0,6);
{ const B=S.blade, H=S.half, E=S.edge; blob([[.055,.075,B-.19],[.075,.095,B-.16],[.075,.095,B+.16],[.055,.075,B+.19]],'iron2',0,8); blob([[.036,.036,S.axe-.01],[.05,.05,S.axe+.02],[.015,.015,S.axe+.12]],'iron',0,6);
  // slabs from the haft to the edge: [forward, bottom, top, half thickness]
  const slab=([z,lo,hi,w]) => [[w,B+lo,z],[w,B+hi,z],[-w,B+hi,z],[-w,B+lo,z]];
  loft([[.06,-.13,.13,.060],[.17,-.17,.16,.052],[.27,-.29,.24,.042],[.35,-.36,.30,.032]].map(slab),(i) => i===1?'steel':'iron'); 
  const cut=[-1,-.55,0,.55,1], edge=cut.map(u => [0,B+u*H,E-.10*u*u]); // the curved bright cutting edge
  loft(cut.map((u,i) => [[.034,B+(u*.33-.03),.335],[0,...edge[i].slice(1)],[-.034,B+(u*.33-.03),.335]]),'edge');
  loft([[-.07,.09,.085,.055],[-.15,.075,.07,.05],[-.17,.055,.05,.035]].map(([z,a,b,w]) => slab([z,-a,b,w])),'iron2'); // a blunt hammer lump behind: only one side cuts
  for (const y of [-.09,.09]) for (const k of [-1,1]) box(k*.078,B+y,0,.012,.025,.025,'gold',.3); }
export const PARTS=T;
