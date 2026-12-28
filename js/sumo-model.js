// The Sumo's body as flat triangles, one group per bone, at a fighter's size (grow it by SCALE). Metres, [right, up, forward] from the bone, as in sumo-moves.js.
// The same chunky pieces as the other opponents. Our own design. No drawing here.
import { BODY as S } from './sumo-moves.js';
export const PAINT={ skin:'#EDB388', skin2:'#D9976C', skin3:'#F5C49C', blush:'#E5836B', hair:'#29242F', hair2:'#3B3442', tie:'#FFFDF6', belt:'#4A3A8C', belt2:'#372A6B', belt3:'#6351AE', gold:'#F4C542', white:'#FFFDF6', ink:'#2B2636', tongue:'#C94F4B', tape:'#F3EBDA', nail:'#F9D9BC' };
export const FURY={};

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
// A tube along a list of points, each [x, y, z, radius]: horns, the tail, a ring.
const tube=(L, col, n=6) => loft(L.map(([x,y,z,r],i) => { const a=L[Math.max(0,i-1)], b=L[Math.min(L.length-1,i+1)], d=[0,1,2].map(j => b[j]-a[j]), l=Math.hypot(...d), t=d.map(v => v/l), o=Math.abs(t[2])<.85?[0,0,1]:[0,1,0], cr=(u,v) => [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]], u=cr(o,t), m=Math.hypot(...u), p=u.map(v => v/m), q=cr(t,p);
  return Array.from({ length:n },(_,k) => { const w=(k+.5)/n*2*Math.PI, c=Math.cos(w)*r, s=Math.sin(w)*r; return [x+p[0]*c+q[0]*s,y+p[1]*c+q[1]*s,z+p[2]*c+q[2]*s]; }); }),col);
// A shaggy lock of hair from a place to its tip, flat like a leaf.
const lock=(at, to, w, d, col) => tube([[...at,w*.8],[...at.map((v,j) => v+(to[j]-v)*.45),w],[...to,.004]].map(([x,y,z,r]) => [x,y,z,r*(d||1)]),col,5);


// ---------- body: a great round belly on short thick legs, with nothing on but his belt ----------
part('pelvis'); blob([[.17,.15,-.13],[.235,.205,-.07],[.25,.22,.02],[.245,.215,.09]],'skin2');
loft([[.300,.285,-.085],[.330,.318,-.068],[.338,.330,.040],[.305,.295,.060]].map(([w,d,y]) => ring(w,d,y,0,0,12,.5,0)),(i,k) => i===1&&k%3===0?'belt3':'belt'); // the belt, wound round him several times
loft([[.268,.238,-.150],[.272,.242,-.060]].map(([w,d,y]) => ring(w*.55,d*.98,y,0,-.012,10,.5,0)),'belt2'); box(0,.0,-.345,.085,.070,.045,'belt',.35); box(0,.066,-.350,.058,.034,.034,'belt3',.35); // between the legs, and the big knot at the back
part('apron'); blob([[.070,.018,-.150],[.074,.022,-.02],[.070,.026,.075]],'belt2'); for (let i=0;i<9;i++) { const x=(i-4)*.047, l=.20-.012*Math.abs(i-4), z=.030-.0045*(i-4)**2; loft([[.0135,-l],[.0125,-.02],[.0105,.05]].map(([w,y]) => ring(w,w,y,x,z,5)),i%2?'belt3':'belt'); box(x,-l-.006,z,.0150,.012,.0150,'gold',.3); } // the stiff cords that hang from it
part('belly'); loft([[.16,.13,-.165,.10],[.275,.245,-.135,.090],[.355,.320,-.065,.088],[.388,.352,.030,.080],[.375,.335,.125,.060],[.325,.280,.215,.030],[.22,.18,.285,.0]].map(([w,d,y,z]) => ring(w,d,y,0,z,14,.5,0)),i => i===0?'skin2':i===3||i===2?'skin3':'skin'); disc(0,-.010,.424,.022,.026,.010,'skin2',7);
part('chest'); loft([[.24,.20,.02,.0],[.290,.225,.12,.0],[.325,.225,.26,-.005],[.330,.205,.36,-.015],[.255,.165,.455,-.020],[.135,.125,.505,-.010]].map(([w,d,y,z]) => ring(w,d,y,0,z,14,.5,0)),i => i===0?'skin2':'skin');
for (const k of [-1,1]) { blobAt(k*.140,.225,.150,[[.085,.060,-.105],[.145,.115,-.070],[.150,.110,.020],[.095,.045,.090]],'skin3'); disc(k*.165,.185,.262,.020,.020,.010,'blush',7); } // his chest hangs a little
blobAt(0,.32,-.135,[[.12,.05,-.16],[.21,.075,-.05],[.21,.075,.07],[.12,.05,.14]],'skin2'); // the roll of his back
// ---------- head: round cheeks, no neck to speak of, and a topknot ----------
part('head'); blob([[.150,.140,-.060],[.170,.155,-.010],[.150,.140,.030]],'skin2');
loft([[.125,.125,-.030,.030],[.185,.175,.000,.026],[.222,.202,.060,.020],[.226,.206,.125,.014],[.206,.196,.200,.004],[.190,.188,.270,-.004],[.150,.152,.330,-.010],[.070,.075,.360,-.012]].map(([w,d,y,z]) => ring(w,d,y,0,z,16,.5,0)),'skin'); // cheeks wider than his forehead
blobAt(0,-.012,.105,[[.075,.050,-.030],[.105,.075,-.005],[.090,.060,.026]],'skin3'); // a second chin
loft([[.210,.150,.150,-.075],[.216,.196,.215,-.024],[.206,.202,.268,-.016],[.170,.172,.338,-.018],[.085,.090,.378,-.018]].map(([w,d,y,z]) => ring(w,d,y,0,z,16,.5,0)).map((r,i) => r.map(p => i<2&&p[2]>.02?[p[0]*.95,p[1]+.085*Math.min(1,p[2]/.15),Math.min(p[2],.150)]:p)),(i,k) => k%4===1?'hair2':'hair'); // combed back smooth
tube([[0,.355,-.135,.052],[0,.408,-.110,.046],[0,.430,-.060,.040]],'hair',7); loft([ring(.050,.048,.392,0,-.118,8),ring(.050,.048,.414,0,-.104,8)],'tie'); tube([[0,.428,-.070,.040],[0,.436,.000,.046],[0,.428,.066,.056],[0,.420,.082,.040]],'hair2',7); // the knot: tied at the back and folded forwards over his head
for (const k of [-1,1]) { box(k*.218,.150,-.005,.018,.036,.026,'skin2',.4); disc(k*.142,.098,.152,.040,.030,.018,'blush',9); }
blobAt(0,.140,.208,[[.030,.018,-.026],[.040,.028,-.008],[.026,.020,.022]],'skin3'); // a flat nose
part('head','eyes'); for (const k of [-1,1]) disc(k*.080,.205,.166,.046,.050,.036,'white',14);
part('head','pupils'); for (const k of [-1,1]) disc(k*.072,.202,.200,.026,.030,.009,'ink',10);
part('head','brows'); for (const k of [-1,1]) loft([.176,.210].map(z => [[k*.022,.240,z],[k*.022,.266,z],[k*.140,.294,z],[k*.140,.270,z]]),'hair');
part('head','mouth'); disc(0,.070,.205,.046,.018,.022,'ink',12); disc(0,.062,.225,.028,.008,.005,'tongue',8);
part('head','grit'); disc(0,.072,.203,.064,.024,.022,'ink',12); for (let i=0;i<4;i++) for (const y of [.081,.063]) box((i-1.5)*.027,y,.225,.0118,.0076,.004,'white',.2);
// ---------- limbs ----------
for (const [s,k] of [['r',1],['l',-1]]) {
  part('arm_'+s,'arms'); blob([[.085,.090,-.075],[.118,.120,-.02],[.122,.122,.06],[.110,.112,.17],[.096,.098,S.upper-.02],[.075,.078,S.upper+.03]],(i) => i===0?'skin2':'skin');
  part('fore_'+s,'arms'); blob([[.078,.080,-.04],[.098,.100,.02],[.098,.100,.09],[.076,.078,.20],[.068,.066,S.fore-.02]],'skin'); if (k>0) blob([[.074,.072,S.fore-.115],[.080,.078,S.fore-.105],[.076,.074,S.fore-.045],[.070,.068,S.fore-.038]],'tape'); // one wrist is taped
  part('hand_'+s,'arms'); blobAt(0,.010,0,[[.052,.030,-.060],[.074,.042,-.035],[.078,.042,.025],[.070,.034,.052]],'skin'); disc(0,.005,.034,.050,.040,.010,'skin3',9); tube([[-k*.050,-.030,.012,.026],[-k*.090,.006,.024,.028],[-k*.104,.046,.030,.022]],'skin',6); // the palm looks forwards
  part('fing_'+s,'arms'); for (let i=0;i<4;i++) { const x=(i-1.5)*.037, l=[.080,.096,.094,.076][k>0?3-i:i]; tube([[x,-.012,0,.021],[x*1.05,l*.5,.002,.0215],[x*1.1,l,.006,.016]],i%2?'skin3':'skin',6); }
  part('thigh_'+s); blob([[.130,.140,-.09],[.176,.186,-.02],[.176,.182,.08],[.146,.152,.19],[.118,.122,S.thigh]],i => i===0?'skin2':'skin');
  part('shin_'+s); blob([[.100,.108,-.045],[.118,.124,.01],[.126,.130,.08],[.092,.094,.17],[.080,.084,S.shin+.01]],'skin'); blobAt(0,-.005,.085,[[.045,.022,-.040],[.062,.032,0],[.045,.022,.040]],'skin3'); // a knee
  part('foot_'+s); blobAt(0,-.025,.030,[[.082,.135,-.035],[.092,.145,-.015],[.082,.125,.025],[.062,.075,.060]],'skin'); for (let i=0;i<5;i++) { const x=(i-2)*.034, big=(k>0?i===0:i===4)?1.35:1; box(x,-.040,.172-.010*Math.abs(i-(k>0?.5:3.5)),.0165*big,.017*big,.024,'skin3',.35); } }
export const PARTS=T;
