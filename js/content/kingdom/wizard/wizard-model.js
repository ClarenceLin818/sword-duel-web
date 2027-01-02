// The Wizard's body and his staff, as flat triangles, one group per bone, at a fighter's size. Built like brightmane-model.js, in the colours of Sir Brightmane's kingdom. His robe below the belt is in wizard-fire.js, because it bends with his legs.
import { BODY as S } from './wizard-moves.js';
export const PAINT={ skin:'#F2B98A', shade:'#D9966B', cheek:'#E58F6E', nose:'#E9A57A', white:'#FFFDF6', ink:'#2B2636', beard:'#EDEFF4', beard2:'#C7CDDA', robe:'#2F5FB8', robe2:'#264E9C', deep:'#1F3F86', deep2:'#1A3573', cream:'#EFE6CF', lining:'#16264F', gold:'#F2B632', gold2:'#B97A1C', leather:'#6B4530', leather2:'#4A2F22', page:'#F3E7C8', wood:'#7A5236', wood2:'#5C3C29', crystal:'#FF9A3D', crystal2:'#FF6A2B', crystal3:'#FFD25E' };
export const FURY={};

// Turns every triangle of one convex piece outwards.
const outward=make => (...a) => { const p=P, from=p.c.length; make(...a); const m=[0,0,0], n=(p.c.length-from)*3; for (let i=from*9;i<p.v.length;i++) m[i%3]+=p.v[i]/n;
  for (let i=from;i<p.c.length;i++) { const [a,b,c]=[0,3,6].map(j => p.v.slice(i*9+j,i*9+j+3)), u=b.map((v,j) => v-a[j]), w=c.map((v,j) => v-a[j]), o=(u[1]*w[2]-u[2]*w[1])*(a[0]-m[0])+(u[2]*w[0]-u[0]*w[2])*(a[1]-m[1])+(u[0]*w[1]-u[1]*w[0])*(a[2]-m[2]); if (o<0) p.v.splice(i*9+3,6,...c,...b); } };
let T=[], P; // P: the part being built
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

const tube=(pts, col, n=6) => loft(pts.map(([x,y,z,r],i) => { const a=pts[Math.max(0,i-1)], b=pts[Math.min(pts.length-1,i+1)], d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], l=Math.hypot(...d)||1, u=d.map(v => v/l), s0=Math.abs(u[0])<.8?[1,0,0]:[0,0,1], k=s0[0]*u[0]+s0[1]*u[1]+s0[2]*u[2]; let s=s0.map((v,j) => v-u[j]*k); const m=Math.hypot(...s)||1; s=s.map(v => v/m); const t=[u[1]*s[2]-u[2]*s[1],u[2]*s[0]-u[0]*s[2],u[0]*s[1]-u[1]*s[0]];
  return Array.from({ length:n },(_,q) => { const g=(q+.5)/n*2*Math.PI, c=Math.cos(g)*r, e=Math.sin(g)*r; return [x+s[0]*c+t[0]*e,y+s[1]*c+t[1]*e,z+s[2]*c+t[2]*e]; }); }),col); // round pieces along a bent line: [x, y, z, radius]
// A triangle that faces the way it is told to.
const facing=(a, b, c, to, col) => { const u=b.map((v,i) => v-a[i]), w=c.map((v,i) => v-a[i]), n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]; n[0]*to[0]+n[1]*to[1]+n[2]*to[2]<0?tri(a,c,b,col):tri(a,b,c,col); };

// ---------- body ----------
part('pelvis'); blob([[.150,.130,.02],[.170,.142,.055],[.170,.142,.105],[.152,.132,.13]],'leather'); disc(0,.08,.138,.044,.044,.022,'gold',8); disc(0,.08,.158,.020,.020,.008,'gold2',6);
box(-.170,-.035,.035,.030,.075,.062,'leather2',.2); box(-.184,-.035,.035,.024,.062,.050,'page',.1); box(-.206,-.035,.035,.010,.078,.064,'leather',.3); box(-.218,-.035,.035,.004,.020,.018,'gold',.2); tube([[-.160,.075,.035,.012],[-.180,.035,.035,.010]],'leather',5); // his book of spells
for (const [x,l] of [[.040,.09],[-.026,.13]]) loft([[.10,.020],[.02,.022],[-l,.030],[-l-.03,.004]].map(([y,w]) => [[x-w,y,.150-y*.16],[x+w,y,.150-y*.16],[x+w,y,.162-y*.16],[x-w,y,.162-y*.16]]),(i) => i===2?'gold2':'gold'); // the ends of his sash
part('chest'); blob([[.145,.125,-.02],[.158,.132,.06],[.185,.150,.19],[.180,.142,.28],[.110,.095,.35]],(i,k) => k%2?'deep':'deep2',0,12);
box(0,.09,.140,.034,.090,.012,'cream',.2); for (const x of [-1,1]) box(x*.044,.09,.136,.010,.092,.012,'gold',.2);
// a short cape over his shoulders with a gold hem, and the thick collar his hood grows out of
loft([[.262,.205,.135],[.268,.212,.160],[.255,.198,.185],[.205,.165,.275],[.140,.125,.340],[.115,.110,.365]].map(([w,d,y]) => ring(w,d,y+(y<.2?0:0),0,-.004,14,.5,1)),(i,k) => i<2?'gold':k%2?'robe':'deep');
blob([[.150,.140,.325],[.172,.160,.350],[.160,.150,.385],[.125,.120,.405]],'robe2',0,12);
disc(0,.265,.186,.040,.040,.020,'gold',8); for (let i=0;i<7;i++) { const a=i/7*2*Math.PI+Math.PI/2; box(Math.cos(a)*.060,.265+Math.sin(a)*.060,.190,.010,.010,.008,'gold'); } disc(0,.265,.204,.020,.020,.006,'crystal3',6); // the kingdom's sun, as a clasp
// ---------- head ----------
part('head'); { const R=.172, n=8; loft(Array.from({ length:n+1 },(_,i) => { const a=(i/n-.5)*Math.PI*.985; return ring(R*Math.cos(a),R*Math.cos(a),.185+R*Math.sin(a),0,.012,16,.5,0); }),(i) => i>5?'shade':'skin'); }
for (const k of [-1,1]) disc(k*.105,.150,.128,.028,.019,.024,'cheek',8);
tube([[0,.205,.170,.014],[0,.172,.196,.024],[0,.150,.192,.018]],'nose',6);
// a beard down to his chest, in locks, and the ends of his moustache
loft([[-.215,.006,.010,.150],[-.150,.048,.030,.150],[-.060,.092,.048,.130],[.030,.118,.060,.110],[.078,.112,.055,.108]].map(([y,w,d,z]) => ring(w,d,y,0,z,10)),(i,k) => k%3?'beard':'beard2');
for (const k of [-1,1]) { loft([[-.110,.005,.090],[-.050,.030,.090],[.050,.036,.062],[.150,.024,.040]].map(([y,r,z]) => ring(r,r,y,k*(.112+(y+.11)*.12),z,6)),'beard'); tube([[k*.012,.128,.186,.016],[k*.050,.118,.176,.018],[k*.092,.092,.150,.013],[k*.112,.062,.128,.004]],'beard2',5); }
part('head','eyes'); for (const k of [-1,1]) disc(k*.060,.212,.146,.040,.048,.036,'white',12);
part('head','pupils'); for (const k of [-1,1]) disc(k*.054,.208,.181,.019,.026,.007,'ink',8);
part('head','brows'); for (const k of [-1,1]) loft([.150,.202].map(z => [[k*.012,.246,z],[k*.012,.272,z],[k*.112,.300,z-.028],[k*.116,.274,z-.028]]),'beard2');
part('head','mouth'); disc(0,.088,.160,.030,.012,.022,'ink',8);
part('head','grit'); disc(0,.088,.160,.036,.014,.022,'ink',8); box(0,.089,.183,.025,.006,.003,'white');
// The hood: arches from front to back, open towards his face, dark inside, with a gold hem. It overhangs his brow.
part('head'); { const N=14, C=.180, arch=([z,r,over,wide=2.42],thin=0) => Array.from({ length:N+1 },(_,i) => { const a=(i/N-.5)*2*wide, top=Math.max(0,Math.cos(a)); return [(r-thin)*Math.sin(a)*1.02,C+(r-thin)*Math.cos(a)*1.10+over*top*.4,z+over*top]; }), H=[[.116,.196,.060],[.092,.206,.058],[.040,.216,.040],[-.050,.216,.015],[-.130,.180,-.015],[-.195,.100,-.045],[-.225,.022,-.050]], out=H.map(h => arch(h)), inn=H.slice(0,5).map(h => arch(h,.020)), mid=[0,C,-.02], away=p => p.map((v,i) => v-mid[i]);
  for (let j=1;j<H.length;j++) for (let i=0;i<N;i++) { const [a,b,c,d]=[out[j-1][i],out[j-1][i+1],out[j][i+1],out[j][i]], col=j===1?'gold':i%2?'robe':'robe2'; facing(a,b,c,away(b),col); facing(a,c,d,away(a),col); if (j<5) { const [e,f,g,h]=[inn[j-1][i],inn[j-1][i+1],inn[j][i+1],inn[j][i]], to=away(e).map(v => -v); facing(e,f,g,to,'lining'); facing(e,g,h,to,'lining'); } }
  for (let i=0;i<N;i++) { const [a,b,c,d]=[out[0][i],out[0][i+1],inn[0][i+1],inn[0][i]]; facing(a,b,c,[0,0,1],'gold2'); facing(a,c,d,[0,0,1],'gold2'); } }
// its tip hangs down his back and swings after his head
part('crest'); loft([[.055,.110,.075,.005],[-.030,.088,.066,-.050],[-.130,.052,.044,-.085],[-.215,.026,.024,-.075],[-.255,.004,.004,-.060]].map(([y,w,d,z]) => ring(w,d,y,0,z,8)),(i,k) => i===3?'gold':k%2?'robe':'deep');
// ---------- limbs ----------
for (const [s,k] of [['r',1],['l',-1]]) {
  part('arm_'+s); loft([[-.045,.060],[.010,.086],[.080,.084],[.200,.070],[S.upper+.030,.068]].map(([y,w]) => ring(w,w,y,0,0,8)),(i,q) => q%2?'robe':'robe2');
  // a wide sleeve that opens towards his hand, dark inside
  part('fore_'+s); loft([[-.035,.062],[.060,.080],[.150,.100],[.205,.116],[.228,.120],[.232,.108]].map(([y,w]) => ring(w*.92,w*1.12,y,0,-(w-.06)*.55,10,.5,1)),(i,q) => i===3||i===4?'gold':q%2?'robe':'robe2'); loft([[.225,.100],[.236,.096]].map(([y,w]) => ring(w*.92,w*1.12,y,0,-(w-.06)*.55,10,.5,1)),'lining'); loft([[.16,.034],[S.fore-.03,.031]].map(([y,w]) => ring(w,w,y,0,0,6)),'skin');
  part('hand_'+s); box(0,.016,0,.034,.038,.040,'skin',.35); for (let i=0;i<4;i++) { const z=(i-1.5)*.021; tube([[-k*.020,.046,z,.012],[-k*.002,.060,z,.013],[k*.020,.050,z,.012],[k*.026,.028,z,.009]],'skin',5); } tube([[k*.020,.000,.022,.013],[k*.038,.018,.032,.013],[k*.028,.040,.036,.009]],'shade',5);
  part('thigh_'+s); loft([[0,.070],[.20,.066],[S.thigh+.02,.050]].map(([y,w]) => ring(w,w,y,0,0,6)),'lining');
  part('shin_'+s); loft([[-.02,.050],[.20,.052],[.23,.062],[S.shin,.050]].map(([y,w]) => ring(w,w,y,0,0,6)),(i) => i<1?'lining':'leather');
  part('foot_'+s); loft([[-S.ankle,.052,.108,.040],[-.040,.054,.112,.040],[.000,.046,.075,.020],[.040,.046,.050,0]].map(([y,w,d,z]) => ring(w,d,y,0,z,8)),(i) => i?'leather':'leather2'); loft([[.125,.030,.022],[.175,.018,.030],[.195,.004,.062]].map(([z,w,y]) => [[-w,-S.ankle+y*.3,z],[-w,-S.ankle+y+.012,z],[w,-S.ankle+y+.012,z],[w,-S.ankle+y*.3,z]]),'leather'); }
// ---------- his staff ----------
// A crooked shaft with a gold foot. At its head two gold horns close round a crystal of fire: the kingdom's rising sun.
part('staff','staff'); { const C=S.mallow;
  tube([[.004,-S.butt+.05,0,.017],[-.008,-.45,.005,.018],[.007,-.15,-.004,.019],[-.004,.15,.004,.019],[.006,.42,-.003,.021],[0,C-.150,0,.024]],(i) => i%2?'wood':'wood2',6); tube([[.004,-S.butt,0,.014],[.004,-S.butt+.03,0,.024],[.004,-S.butt+.08,0,.021]],'gold',6); tube([[0,-.07,0,.024],[0,0,0,.026],[0,.07,0,.024]],'leather2',6); tube([[0,.255,0,.023],[0,.30,0,.025],[0,.345,0,.023]],'leather2',6);
  tube([[0,C-.185,0,.027],[0,C-.160,0,.036],[0,C-.125,0,.034],[0,C-.105,0,.020]],'gold',8);
  for (const k of [-1,1]) tube([[k*.012,C-.130,0,.020],[k*.070,C-.095,0,.021],[k*.108,C-.025,0,.019],[k*.104,C+.050,0,.015],[k*.066,C+.110,0,.010],[k*.030,C+.130,0,.003]],(i) => i%2?'gold':'gold2',6);
  for (const k of [-1,1]) tube([[0,C-.120,k*.010,.014],[0,C-.075,k*.052,.012],[0,C-.030,k*.058,.003]],'gold2',5);
  loft([[-.074,.004],[-.030,.044],[.024,.048],[.084,.004]].map(([y,r]) => ring(r,r,C+y,0,0,6,.5,0)),(i,k) => ['crystal2','crystal','crystal3'][(i+k)%3]); }
export const PARTS=T;
// More pieces in the same style, for a mage who wears more than he does (grand-wizard-model.js).
export const more=make => { const was=T; T=[]; make({ part, loft, ring, blob, box, disc, cone, tube, facing }); const made=T; T=was; return made; };
