// The Scoutmaster's body, long dead and mostly bone, as flat triangles, one group per bone, at a fighter's size (grow it by SCALE). Built like big-toast-model.js.
import { BODY as S } from './scoutmaster-moves.js';
export const PAINT={ skin:'#A9B59C', skin2:'#75846F', hollow:'#39413F', rot:'#5E6B52', bone:'#E6DFC4', bone2:'#BFB491', nail:'#3B3A34', white:'#F6F1D2', ink:'#231F2B', throat:'#6E1F2B', shirt:'#8A8558', shirt2:'#646038', shorts:'#45412F', belt:'#33261F', scarf:'#A83A32', scarf2:'#C9A23C', hat:'#5F4735', hat2:'#443226', band:'#8E3029', sock:'#CFC6A8', sock2:'#A83A32', boot:'#40302B', sole:'#282024', badge:'#2F7F73' };
export const FURY={};

// Turns every triangle of one convex piece outwards.
const outward=make => (...a) => { const p=P, from=p.c.length; make(...a); const m=[0,0,0], n=(p.c.length-from)*3; for (let i=from*9;i<p.v.length;i++) m[i%3]+=p.v[i]/n;
  for (let i=from;i<p.c.length;i++) { const [a,b,c]=[0,3,6].map(j => p.v.slice(i*9+j,i*9+j+3)), u=b.map((v,j) => v-a[j]), w=c.map((v,j) => v-a[j]), o=(u[1]*w[2]-u[2]*w[1])*(a[0]-m[0])+(u[2]*w[0]-u[0]*w[2])*(a[1]-m[1])+(u[0]*w[1]-u[1]*w[0])*(a[2]-m[2]); if (o<0) p.v.splice(i*9+3,6,...c,...b); } };
const T=[]; let P; // P: the part being built
const part=(bone, group='body') => { P={ bone, group, v:[], c:[] }; T.push(P); };
const tri=(a,b,c,col) => { P.v.push(...a,...b,...c); P.c.push(col); };
// Rings of points from bottom to top, closed at both ends. Every ring has the same number of points, going round the same way.
const loft=outward((rings, col) => { const n=rings[0].length, mid=r => [0,1,2].map(j => r.reduce((a,p) => a+p[j],0)/n);
  for (let i=1;i<rings.length;i++) for (let k=0;k<n;k++) { const a=rings[i-1][k], b=rings[i-1][(k+1)%n], c=rings[i][(k+1)%n], d=rings[i][k], q=typeof col==='function'?col(i-1,k):col; tri(a,b,c,q); tri(a,c,d,q); }
  const lo=rings[0], hi=rings.at(-1), l=mid(lo), h=mid(hi), q0=typeof col==='function'?col(0,0):col, q1=typeof col==='function'?col(rings.length-2,0):col; for (let k=0;k<n;k++) { tri(l,lo[(k+1)%n],lo[k],q0); tri(h,hi[k],hi[(k+1)%n],q1); } });
const ring=(w, d, y, x=0, z=0, n=8, turn=.5, round=1) => Array.from({ length:n },(_,k) => { const a=(k+turn)/n*2*Math.PI, c=Math.cos(a), s=Math.sin(a), f=round===1?1/Math.max(Math.abs(c),Math.abs(s))**.55:1; return [x+w*c*f,y,z+d*s*f]; });
// A block with soft corners: rows of [half width, half depth, height, shift forwards].
const blob=(rows, col, x=0, n=8) => loft(rows.map(([w,d,y,z=0]) => ring(w,d,y,x,z,n)),col);
const blobAt=(x,y,z,rows,col) => loft(rows.map(([w,d,u]) => { const e=.35, p=[[w,d*e],[w*e*1.6,d],[-w*e*1.6,d],[-w,d*e],[-w,-d*e],[-w*e*1.6,-d],[w*e*1.6,-d],[w,-d*e]]; return p.map(([a,b]) => [x+a,y+u,z+b]); }),col);
const box=(x,y,z,w,h,d,col,b=.25) => { const e=Math.min(w,h,d)*b; blobAt(x,y,z,[[w-e,d-e,-h],[w,d,-h+e],[w,d,h-e],[w-e,d-e,h]],col); };
const disc=outward((x,y,z,w,h,d,col,n=10) => { const f=[], b=[]; for (let k=0;k<n;k++) { const a=k/n*2*Math.PI; f.push([x+w*Math.cos(a)*.86,y+h*Math.sin(a)*.86,z+d]); b.push([x+w*Math.cos(a),y+h*Math.sin(a),z]); } for (let k=0;k<n;k++) { const j=(k+1)%n; tri([x,y,z+d],f[j],f[k],col); tri(f[k],f[j],b[j],col); tri(f[k],b[j],b[k],col); } }); // a flat button facing forwards

// ---------- body ----------
const rod=(a, b, w, col, n=5) => { const d=b.map((v,j) => v-a[j]), l=Math.hypot(...d), y=d.map(v => v/l), q=Math.abs(y[1])<.8?[0,1,0]:[1,0,0], cross=(u,v) => [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]], x0=cross(y,q), m=Math.hypot(...x0), x=x0.map(v => v/m), z=cross(x,y); // a thin bone from a to b
  loft([a,b].map(p => Array.from({ length:n },(_,k) => { const t=k/n*2*Math.PI; return p.map((v,j) => v+w*(Math.cos(t)*x[j]+Math.sin(t)*z[j])); })),col); };
const knob=(x,y,z,w,col,h=w) => loft([[.45,-1],[1,-.35],[1,.35],[.45,1]].map(([k,u]) => ring(w*k,w*k,y+h*u,x,z,6,.5,0)),col); // the end of a bone
const rag=(x, y, z, w, h, col, seed, side=0) => { const n=3, P=[...Array(n*2+1)].map((_,i) => [i/(n*2)*2-1,i%2?-h*(.55+.45*Math.abs(Math.sin(seed+i*2.3))):-h*.12]), at=([u,v],d) => side?[x+d*side,y+v,z+u*w]:[x+u*w,y+v,z+d]; // a torn edge of cloth hanging down
  for (let i=0;i<n*2;i++) for (const d of [.006,-.006]) { const a=at([P[i][0],.02],d), b=at([P[i+1][0],.02],d), c=at(P[i+1],d), e=at(P[i],d); if (d>0) { tri(a,b,c,col); tri(a,c,e,col); } else { tri(a,c,b,col); tri(a,e,c,col); } } };
part('pelvis'); blob([[.10,.085,-.11],[.145,.115,-.07],[.150,.120,.03],[.135,.110,.08]],'shorts'); blob([[.142,.117,.055],[.148,.123,.065],[.148,.123,.095],[.140,.115,.105]],'belt'); box(0,.080,.128,.034,.024,.014,'scarf2'); for (const k of [-1,1]) knob(k*.105,.120,.045,.034,'bone2',.028); // hip bones over the belt
for (let i=0;i<2;i++) knob(0,.135+i*.05,-.045,.034,'bone',.022);
part('chest'); for (let i=0;i<3;i++) knob(0,-.055+i*.048,-.045,.033,'bone',.021); // his spine shows where his belly should be
blob([[.070,.055,.075,-.01],[.125,.090,.13],[.150,.108,.26],[.135,.095,.36]],'hollow'); for (const [y,w,d] of [[.115,.118,.095],[.170,.142,.114],[.225,.157,.125],[.280,.160,.127]]) loft([[-.014,.95],[-.007,1.03],[.007,1.03],[.014,.95]].map(([u,k]) => ring(w*k,d*k,y+u,0,0,12,.5,0).map(([a,b,c]) => [a,b-.045*(c/d),c])),'bone'); // ribs, lower in front
loft([[.020,.012,.085],[.026,.014,.15],[.030,.016,.30],[.044,.018,.345]].map(([w,d,y]) => ring(w,d,y,0,.118,6)),'bone'); for (const k of [-1,1]) rod([k*.02,.352,.112],[k*.185,.382,.030],.015,'bone'); // breastbone, collar bones
blob([[.142,.060,.02,-.090],[.172,.085,.10,-.070],[.186,.095,.27,-.055],[.186,.110,.35,-.035],[.120,.095,.41,-.010]],(i) => i===0?'shirt2':'shirt'); // the shirt is left on his back and shoulders
for (const k of [-1,1]) { loft([[.13,.022],[.22,.040],[.33,.048],[.385,.040]].map(([y,w]) => ring(w,.014,y,k*(.176-w*.6),.082+(y-.13)*.10,6)),'shirt'); rag(k*.150,.135,.084,.030,.09,'shirt2',k+2); rag(k*.172,.07,-.06,.07,.10,'shirt2',k*2+5,k); } rag(0,.04,-.150,.13,.11,'shirt2',4);
for (const [x,y,c] of [[.150,.300,'badge'],[.128,.255,'scarf'],[.158,.245,'white']]) disc(x,y,.100,.019,.019,.018,c,6); // the badges he still has
for (const k of [-1,1]) box(k*.160,.385,-.01,.048,.013,.060,'shirt2');
part('scarf'); blobAt(0,-.005,-.13,[[.085,.090,-.045],[.128,.125,-.015],[.118,.115,.030],[.072,.074,.060]],'scarf'); box(0,-.045,.018,.024,.022,.022,'scarf2'); loft([[-.23,.004,.020],[-.13,.030,.020],[-.055,.012,.012]].map(([y,w,z]) => ring(w,.010,y,(.012-y*.17),z,6)),'scarf'); loft([[-.145,.022,.022],[-.10,.027,.018],[-.055,.012,.012]].map(([y,w,z]) => ring(w,.010,y,-(.012-y*.17),z,6)),'scarf');
// ---------- head: a skull with a little skin on it, under a scout leader's wide hat ----------
part('head'); for (let i=0;i<4;i++) knob(0,-.12+i*.045,-.015,.036,'bone',.020); for (const k of [-1,1]) rod([k*.030,-.13,.035],[k*.075,.05,.030],.011,'skin2'); // neck bones and two cords
loft([[.060,.085,-.045,.055],[.092,.112,-.010,.045],[.108,.128,.050,.030],[.112,.135,.100,.022],[.140,.160,.155,.010],[.182,.182,.195,.0],[.176,.172,.245,.0],[.184,.180,.330,-.005],[.205,.205,.410,-.010],[.180,.185,.490,-.010],[.090,.095,.535,-.010]].map(([w,d,y,z]) => ring(w,d,y,0,z,16,.5,0)),(i) => i===3?'skin2':'skin'); // a narrow jaw, hollow cheeks, wide cheekbones, sunken temples
for (const k of [-1,1]) { loft([[.03,.012],[.085,.030],[.145,.018]].map(([y,w]) => [[k*(.094+.10*y),y,.100-w],[k*(.111+.12*y),y,.070],[k*(.094+.10*y),y,.050+w]].flatMap(p => [p,[p[0]-k*.05,p[1],p[2]]])),'hollow'); // cheeks fallen in
  rod([k*.070,.182,.166],[k*.178,.212,.055],.021,'skin'); disc(k*.088,.300,.128,.090,.100,.044,'hollow',10); rod([k*.012,.392,.176],[k*.165,.386,.110],.019,'skin2'); // cheekbone, eye socket, brow bone
  box(k*.186,.235,-.02,.014,.036,.024,'skin2',.4); } // what is left of his ears
{ const y=.195, z=.168; for (const k of [-1,1]) loft([[-.030,.013],[.010,.012],[.040,.003]].map(([u,w]) => ring(w,.012,y+u,k*.017,z,5)),'ink'); } // no nose any more
rod([-.150,.445,.105],[-.095,.395,.165],.006,'rot',4); rod([.060,.440,.172],[.095,.470,.130],.006,'rot',4); // cracks
{ const tip=([x,y,z]) => { const u=-.10, Y=y-.42; return [x,.42+Y*Math.cos(u)-z*Math.sin(u),z*Math.cos(u)+Y*Math.sin(u)]; }, r=(w,d,y,z=0) => ring(w,d,y,0,z,14,.5,0).map(tip), torn=(p,k) => [2,3,9].includes(k)?[p[0]*.84,p[1]+.012,p[2]*.84]:p;
  loft([r(.300,.320,.418).map(torn),r(.345,.365,.432).map(torn),r(.345,.365,.446).map(torn),r(.20,.21,.462)],(i,k) => i===0?'hat2':'hat'); loft([r(.198,.205,.45),r(.196,.203,.500)],'band'); loft([r(.192,.200,.495),r(.180,.185,.57),r(.135,.150,.625),r(.05,.07,.640)],(i,k) => k%7===3?'hat2':'hat'); disc(0,.472,.235,.030,.030,.014,'scarf2',6); }
part('head','eyes'); for (const k of [-1,1]) disc(k*.088,.300,.146,.068,.078,.050,'white',14);
part('head','pupils'); for (const k of [-1,1]) disc(k*.081,.296,.195,.015,.017,.007,'ink',8);
part('head','brows'); for (const k of [-1,1]) loft([.180,.222].map(z => [[k*.012,.352,z],[k*.012,.376,z],[k*.165,.412,z],[k*.165,.388,z]]),'hollow');
const teeth=(y, z, n, w, h) => { for (let i=0;i<n;i++) { const u=(i-(n-1)/2)/(n/2), k=1-.25*((i*7)%3===1); if ((i*5)%7!==4) box(u*w,y+h*(1-k),z-.030*u*u,w/n*.80,h*k,.007,i%3?'bone':'bone2',.3); } }; // long, uneven, and one is gone
part('head','mouth'); disc(0,.080,.095,.078,.036,.084,'ink',12); disc(0,.066,.176,.045,.012,.005,'throat',8); teeth(.100,.178,7,.062,.013);
part('head','grit'); disc(0,.082,.095,.086,.040,.078,'ink',12); teeth(.096,.172,8,.074,.014); teeth(.066,.170,7,.064,.012);
// ---------- limbs: long bones with knobs at both ends ----------
for (const [s,k] of [['r',1],['l',-1]]) {
  part('arm_'+s,'arms'); blob([[.045,.045,-.04],[.062,.062,0],[.066,.066,.10],[.070,.070,.12]],(i) => i===2?'shirt2':'shirt'); for (const [x,z,d] of [[0,.060,0],[0,-.060,0]]) loft([[.11,.040],[.150,.026],[.175+.02*k,.003]].map(([y,w]) => ring(w,.007,y,x,z,4)),'shirt2');
  rod([0,.08,0],[0,S.upper-.03,0],.021,'bone',6); loft([[.030,.13,.008],[.033,.20,.012],[.022,.32,.004]].map(([w,y,z]) => ring(w,w*.8,y,0,z,6)),'skin'); knob(0,S.upper-.012,0,.040,'bone',.030);
  part('fore_'+s,'arms'); knob(0,.028,-.022,.026,'bone2',.028); for (const [x,w] of [[-.022,.015],[.022,.018]]) { rod([x*.8,.03,0],[x*1.25,S.fore*.5,.004],w*.92,'bone',5); rod([x*1.25,S.fore*.5,.004],[x*.8,S.fore-.03,0],w*.92,'bone',5); } loft([[.012,.05],[.030,.11],[.026,.19],[.008,.27]].map(([w,y]) => ring(w,w*.9,y,k*.012,-.006,6)),'skin2'); knob(0,S.fore-.030,0,.034,'bone',.022); // two bones, a last strip of flesh between them
  if (k>0) blob([[.040,.040,S.fore-.085],[.044,.044,S.fore-.078],[.044,.044,S.fore-.055],[.038,.038,S.fore-.045]],'belt'); else rag(0,S.fore-.055,.040,.034,.07,'sock2',3);
  // the hand: thin bones across the palm, four long fingers and a thumb. Forwards is where the palm looks.
  part('hand_'+s,'arms'); knob(0,-.020,0,.030,'bone2',.022); box(0,.015,-.006,.040,.040,.009,'hollow',.3); for (let i=0;i<4;i++) { const x=(i-1.5)*.030, l=[.150,.185,.180,.140][i], X=y => x*(1+y), a=.062, b=a+l*.48, c=a+l*.84; rod([x*.55,-.020,0],[X(a),a,0],.0105,'bone'); knob(X(a),a,0,.0165,'bone2',.012); rod([X(a),a,0],[X(b),b,.012],.0100,'bone'); knob(X(b),b,.012,.0145,'bone2',.011); rod([X(b),b,.012],[X(c),c,.030],.0085,'bone'); loft([[c-.004,.0120,.028],[a+l,.0025,.050]].map(([y,w,z]) => ring(w,w,y,X(y),z,5)),'nail'); }
  { const t=y => -k*(.040+y*.38); rod([t(-.01),-.015,.006],[t(.045),.045,.032],.0115,'bone'); knob(t(.045),.045,.032,.0155,'bone2',.012); rod([t(.045),.045,.032],[t(.085),.090,.050],.0090,'bone'); loft([[.086,.0110,.049],[.122,.0025,.064]].map(([y,w,z]) => ring(w,w,y,t(y),z,5)),'nail'); }
  part('thigh_'+s); blob([[.065,.075,-.05],[.084,.090,.02],[.086,.092,.14],[.084,.090,.155]],'shorts'); rag(0,.150,.088,.060,-.075,'shorts',k+6); rag(0,.150,-.088,.060,-.060,'shorts',k+9); rod([0,.10,0],[0,S.thigh-.02,0],.024,'bone',6); loft([[.034,.13],[.036,.20],[.022,S.thigh-.05]].map(([w,y]) => ring(w,w,y,0,-.006,6)),'skin2'); knob(0,S.thigh,0,.040,'bone',.032);
  part('shin_'+s); knob(0,-.004,.030,.027,'bone2',.026); rod([.010*k,.02,.004],[.004*k,S.shin,0],.021,'bone',6); rod([-.024*k,.04,-.012],[-.018*k,S.shin,-.006],.010,'bone2',5); if (k>0) { blob([[.040,.040,.10],[.047,.047,.115],[.046,.046,.150],[.042,.042,.160]],'sock2'); blob([[.042,.042,.155],[.044,.044,S.shin]],'sock'); } else blob([[.046,.046,S.shin-.075],[.056,.056,S.shin-.060],[.054,.054,S.shin-.030],[.048,.048,S.shin]],'sock'); // one sock has slipped down
  part('foot_'+s); box(0,-.045,.045,.068,.015,.150,'sole',.2); blobAt(0,.005,.045,[[.060,.138,-.035],[.068,.146,-.01],[.060,.130,.035],[.045,.085,.060]],'boot'); blob([[.052,.052,.03],[.058,.058,.06],[.056,.056,.10],[.048,.048,.11]],'boot'); if (k<0) for (let i=0;i<3;i++) box((i-1)*.030,-.010,.186,.011,.011,.022,'bone',.3); // his toes come through this boot
}
export const PARTS=T;
