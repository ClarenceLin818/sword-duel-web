// The Mounted Knight's body, his horse and his sword as flat triangles, one group per bone. Metres, [right, up, forward] from the bone, as in mounted-moves.js.
// The army's steel, blue and gold and its rising sun come from the Knight (knight-model.js), and so does his whole head with the helmet and its plume, which is red here. Our own design. No drawing here.
import { BODY as S } from './mounted-moves.js';
import { PARTS as KNIGHT, PAINT as ARMY, HEAD } from '../knight/knight-model.js';
export const PAINT={ ...ARMY, coat:'#8A5636', coat2:'#744427', dark:'#4A2C1E', mane:'#35211B', mane2:'#4A3026', muzzle:'#5E3B2B', sock:'#F1E6D3', hoof:'#3A2F33', steel:'#C9D1DF', edge:'#F3F6FB', wrap:'#1F3F86', quilt:'#F1E6D3', plume:'#CF3A34', plume2:'#A82A2C', plume3:'#E65A4C' };
export const FURY={};

// Turns every triangle of one convex piece outwards.
const outward=make => (...a) => { const p=P, from=p.c.length; make(...a); const m=[0,0,0], n=(p.c.length-from)*3; for (let i=from*9;i<p.v.length;i++) m[i%3]+=p.v[i]/n;
  for (let i=from;i<p.c.length;i++) { const [a,b,c]=[0,3,6].map(j => p.v.slice(i*9+j,i*9+j+3)), u=b.map((v,j) => v-a[j]), w=c.map((v,j) => v-a[j]), o=(u[1]*w[2]-u[2]*w[1])*(a[0]-m[0])+(u[2]*w[0]-u[0]*w[2])*(a[1]-m[1])+(u[0]*w[1]-u[1]*w[0])*(a[2]-m[2]); if (o<0) p.v.splice(i*9+3,6,...c,...b); } };
const T=[]; let P; // P: the part being built
const part=(bone, group='body') => { P={ bone, group, v:[], c:[] }; T.push(P); };
const tri=(a,b,c,col) => { P.v.push(...a,...b,...c); P.c.push(col); };
// Rings of points, closed at both ends. Every ring has the same number of points, going round the same way.
const loft=outward((rings, col, cap=[1,1]) => { const n=rings[0].length, mid=r => [0,1,2].map(j => r.reduce((a,p) => a+p[j],0)/n), pick=(i,k) => typeof col==='function'?col(i,k):Array.isArray(col)?col[Math.min(i,col.length-1)]:col;
  for (let i=1;i<rings.length;i++) for (let k=0;k<n;k++) { const a=rings[i-1][k], b=rings[i-1][(k+1)%n], c=rings[i][(k+1)%n], d=rings[i][k], q=pick(i-1,k); tri(a,b,c,q); tri(a,c,d,q); }
  const lo=rings[0], hi=rings.at(-1), l=mid(lo), h=mid(hi); for (let k=0;k<n;k++) { if (cap[0]) tri(l,lo[(k+1)%n],lo[k],pick(0,k)); if (cap[1]) tri(h,hi[k],hi[(k+1)%n],pick(rings.length-2,k)); } });
const round=(w, d, n=8) => Array.from({ length:n },(_,k) => { const a=(k+.5)/n*2*Math.PI, c=Math.cos(a), s=Math.sin(a), f=1/Math.max(Math.abs(c),Math.abs(s))**.55; return [w*c*f,d*s*f]; });
// A block with soft corners along y: rows of [half width, half depth, y, shift forwards, shift right].
const blob=(rows, col, x=0, n=8) => loft(rows.map(([w,d,y,z=0,o=0]) => round(w,d,n).map(([a,b]) => [x+o+a,y,z+b])),col);
// The same along z, for the horse's trunk and head: rows of [half width, half height, z, shift up].
const barrel=(rows, col, n=10) => loft(rows.map(([w,h,z,y=0]) => round(w,h,n).map(([a,b]) => [a,y+b,z])),col);
const box=(x,y,z,w,h,d,col,b=.25) => { const e=Math.min(w,h,d)*b; loft([[w-e,d-e,-h],[w,d,-h+e],[w,d,h-e],[w-e,d-e,h]].map(([w,d,u]) => { const e=.35; return [[w,d*e],[w*.7,d],[-w*.7,d],[-w,d*e],[-w,-d*e],[-w*.7,-d],[w*.7,-d],[w,-d*e]].map(([a,b]) => [x+a,y+u,z+b]); }),col); };
const cross=(u,v) => [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
// A tube along a list of points, each [x, y, z, radius].
const tube=(L, col, n=6) => loft(L.map(([x,y,z,r],i) => { const a=L[Math.max(0,i-1)], b=L[Math.min(L.length-1,i+1)], d=[0,1,2].map(j => b[j]-a[j]), l=Math.hypot(...d), t=d.map(v => v/l), o=Math.abs(t[2])<.85?[0,0,1]:[0,1,0], u=cross(o,t), m=Math.hypot(...u), p=u.map(v => v/m), q=cross(t,p);
  return Array.from({ length:n },(_,k) => { const w=(k+.5)/n*2*Math.PI, c=Math.cos(w)*r, s=Math.sin(w)*r; return [x+p[0]*c+q[0]*s,y+p[1]*c+q[1]*s,z+p[2]*c+q[2]*s]; }); }),col);
const lock=(at, to, w, col) => tube([[...at,w*.8],[...at.map((v,j) => v+(to[j]-v)*.5),w],[...to,.006]],col,5);
// The army's sign, a rising sun, on something flat. at(u, v, o): the place u to the side, v up and o out of the surface.
const sun=(at, r) => { loft([[1,0],[.9,.012]].map(([k,o]) => Array.from({ length:9 },(_,i) => { const a=i/8*Math.PI; return at(Math.cos(a)*r*.5*k,Math.sin(a)*r*.5*k,o); })),'gold');
  for (let i=0;i<5;i++) { const a=(i+.5)/5*Math.PI, c=Math.cos(a), s=Math.sin(a), p=(u,w,o) => at((c*u-s*w)*r,(s*u+c*w)*r,o); loft([0,.012].map(o => [p(.64,.12,o),p(1,.05,o),p(1,-.05,o),p(.64,-.12,o)]),'gold'); } loft([0,.012].map(o => [at(-r,-.10*r,o),at(r,-.10*r,o),at(r,-.28*r,o),at(-r,-.28*r,o)]),'gold'); };

// ---------- the horse ----------
part('body'); barrel([[.10,.12,-.80,.06],[.24,.24,-.74,.05],[.31,.31,-.58,.04],[.31,.31,-.34,.01],[.29,.30,-.05,-.01],[.30,.32,.24,-.01],[.29,.33,.46,.01],[.23,.27,.62,.04],[.12,.14,.70,.06]],(i,k) => k>=5&&k<=9?'coat2':'coat');
// The blue cloth over its hindquarters and round its chest, with a gold hem: strips that hang from the back down over both sides, wider at the bottom.
{ const drape=(z1, low, out) => { const N=10, row=(z,w,g) => Array.from({ length:N+1 },(_,i) => { const u=i/N*2-1, s=Math.sign(u), a=Math.abs(u), top=a<.45; return top?[u/.45*w*.80,.375-.10*(a/.45)**2+g,z]:[s*(w*(.86+.14*Math.min(1,(a-.45)/.2))+out*(a-.45)/.55+g),.275-(a-.45)/.55*(.275-low),z]; });
    // One thin shell: outside, inside and rims. face() turns each triangle to look the way of "to".
    const n=z1.length-1, O=z1.map(([z,w]) => row(z,w,.018)), I=z1.map(([z,w]) => row(z,w,0));
    const face=(a,b,c,to,col) => { const o=cross(b.map((v,k) => v-a[k]),c.map((v,k) => v-a[k])); if (o[0]*to[0]+o[1]*to[1]+o[2]*to[2]<0) tri(a,c,b,col); else tri(a,b,c,col); };
    const quad=(a,b,c,d,to,col) => { face(a,b,c,to,col); face(a,c,d,to,col); };
    for (let j=0;j<n;j++) for (let i=0;i<N;i++) { const m=O[j][i].map((v,k) => (v+O[j+1][i+1][k])/2), to=[m[0]*2.5,m[1]>.22?1:0,0]; quad(O[j][i],O[j][i+1],O[j+1][i+1],O[j+1][i],to,i===0||i===N-1?'gold':'cloth'); quad(I[j][i],I[j][i+1],I[j+1][i+1],I[j+1][i],to.map(v => -v),'cloth2'); }
    for (const [j,d] of [[0,-1],[n,1]]) for (let i=0;i<N;i++) quad(O[j][i],O[j][i+1],I[j][i+1],I[j][i],[0,0,d],'gold');
    for (const i of [0,N]) for (let j=0;j<n;j++) quad(O[j][i],O[j+1][i],I[j+1][i],I[j][i],[0,-1,0],'gold2'); };
  drape([[-.83,.21],[-.72,.30],[-.54,.345],[-.36,.345],[-.22,.325]],-.36,.07);
  drape([[.22,.325],[.36,.335],[.52,.31],[.66,.23]],-.34,.06); }
for (const k of [-1,1]) { sun((u,v,o) => [k*(.383+o),.0+v*1,-.50+u*k],.115); } // the army's sun on both sides
// the back of the cloth, over its tail end
loft([[.13,.385,-.805],[.215,.30,-.825],[.24,.10,-.845],[.27,-.30,-.90],[.275,-.36,-.91]].map(([w,y,z]) => [[-w,y,z],[w,y,z],[w,y,z-.02],[-w,y,z-.02]]),['cloth2','cloth2','cloth2','gold']);
// a steel plate on its chest, with a gold rim
barrel([[.275,.27,.645,-.02],[.262,.26,.70,-.02],[.21,.21,.775,-.01],[.13,.13,.80,0]],['gold','plate','plate'],10); sun((u,v,o) => [u,-.03+v,.803+o],.115);
// the saddle: quilted cloth, dark leather, a high front and back
box(0,.300,-.08,.27,.045,.27,'quilt'); box(0,.340,-.08,.20,.035,.22,'leather'); loft([[.21,.32,.14],[.19,.46,.17],[.11,.50,.18]].map(([w,y,z]) => [[-w,y,z-.035],[w,y,z-.035],[w,y,z+.03],[-w,y,z+.03]]),['leather','gold2']); loft([[.22,.32,-.27],[.21,.50,-.31],[.13,.56,-.325]].map(([w,y,z]) => [[-w,y,z-.035],[w,y,z-.035],[w,y,z+.035],[-w,y,z+.035]]),['leather','gold2']);
for (const k of [-1,1]) { box(k*.325,.0,.03,.022,.24,.030,'leather'); box(k*.395,-.285,.17,.055,.014,.085,'gold2',.3); for (const s of [-1,1]) box(k*.395+s*.05,-.235,.17,.010,.055,.018,'gold2',.3); } // stirrups
part('hneck'); // y along it, z is its throat
loft([[.17,.24,-.10,-.02],[.165,.225,.08,-.01],[.135,.175,.28,0],[.115,.145,.46,.01],[.10,.12,.56,.03]].map(([w,d,y,z]) => round(w,d,8).map(([a,b]) => [a,y,z+b])),(i,k) => k>=1&&k<=2?'coat2':'coat');
for (let i=0;i<5;i++) { const y=.02+i*.115, w=.178-i*.013, d=.225-i*.022; loft([[1,0],[1.05,.10],[.96,.125]].map(([g,u]) => Array.from({ length:7 },(_,j) => { const a=(-.15+j/6*1.3)*Math.PI+Math.PI; return [Math.cos(a)*(w*g+.012),y+u,-.005+Math.sin(a)*(d*g+.016)+.02]; })),i%2?'plate2':'plate'); } // plates down the back of its neck
for (let i=0;i<7;i++) { const y=.02+i*.09, k=i%2?1:-1; lock([0,y+.05,-.20+i*.012],[k*(.17+.02*(i%3)),y-.10,-.13],.060,i%2?'mane':'mane2'); lock([0,y+.03,-.21+i*.012],[0,y+.15,-.31+i*.010],.055,i%2?'mane2':'mane'); }
part('hhead'); // z towards its nose
barrel([[.09,.12,-.13,0],[.135,.160,-.04,0],[.140,.165,.08,-.01],[.112,.130,.22,-.02],[.095,.105,.36,-.03],[.105,.105,.46,-.035],[.070,.070,.515,-.04]],['coat','coat','coat','coat','muzzle','muzzle'],10);
loft([[.10,.145,-.06],[.108,.160,.06],[.080,.115,.22],[.062,.082,.36],[.035,.068,.42]].map(([w,y,z]) => [[-w,y-.05,z],[-w*.55,y+.022,z],[w*.55,y+.022,z],[w,y-.05,z],[w*.8,y-.075,z],[-w*.8,y-.075,z]]),['plate','plate','plate','plate2']); // the steel on its face
loft([[.020,.180,.055],[.034,.195,.075],[.020,.180,.115]].map(([w,y,z]) => [[-w,y-.03,z],[0,y+.018,z],[w,y-.03,z]]),'gold'); tube([[0,.17,.085,.030],[0,.23,.105,.022],[0,.30,.125,.004]],'gold',6); // a gold boss and a short spike, so that the rider's plume stays the tallest
for (const k of [-1,1]) { loft([[.045,.030,.12],[.052,.034,.19],[.026,.018,.27],[.004,.004,.31]].map(([w,d,y]) => round(w,d,6).map(([a,b]) => [k*(.075+(y-.12)*.22)+a,y,-.075+b])),['coat','coat','dark']); // ears
  box(k*.108,-.045,.445,.010,.022,.022,'ink',.4); box(k*.112,-.10,.30,.014,.030,.030,'gold',.4); tube([[k*.112,-.09,.30,.012],[k*.142,.02,.12,.012],[k*.125,.10,-.09,.012]],'leather',5); box(k*.145,.045,.085,.012,.012,.050,'dark',.3); } // nostril, bit, bridle, a brow over the eye
for (const [i,x] of [[0,0],[1,-.04],[2,.04]]) lock([x,.17,-.08],[x*1.9,.20-.02*i,.07],.045,i?'mane2':'mane'); lock([0,-.125,.43],[0,-.19,.44],.030,'muzzle');
part('hhead','heyes'); for (const k of [-1,1]) { tube([[k*.120,.012,.085,.044],[k*.146,.012,.090,.038]],'white',9); tube([[k*.140,.008,.098,.025],[k*.154,.008,.100,.021]],'ink',8); }
part('tail'); tube([[0,-.03,0,.050],[0,.10,-.02,.075],[0,.34,-.01,.105],[0,.58,.02,.085],[0,.78,.04,.010]],(i,k) => k%2?'mane':'mane2',7); tube([[0,.02,-.004,.082],[0,.07,-.008,.086]],'gold',7);
for (const s of ['r','l']) {
  part('up_f'+s); blob([[.085,.10,-.16],[.115,.135,-.04],[.105,.115,.12],[.078,.082,.32],[.068,.074,S.upper[0]+.02]],'coat');
  part('low_f'+s); blob([[.074,.080,-.05],[.080,.086,.01],[.058,.064,.12],[.056,.060,.30],[.070,.074,S.lower[0]-.02]],['coat','coat','sock','sock']); blob([[.078,.078,.05,.018],[.092,.090,.075,.020],[.084,.082,.22,.018],[.066,.066,.26,.014]],['gold','plate','plate2']); // a greave
  part('up_h'+s); blob([[.10,.13,-.16],[.150,.205,-.05],[.140,.190,.10],[.095,.120,.30],[.070,.085,S.upper[1]+.02]],'coat');
  part('low_h'+s); blob([[.066,.092,-.05],[.074,.094,.01],[.058,.066,.14],[.056,.060,.34],[.070,.074,S.lower[1]-.02]],['coat','coat','sock','sock']);
  for (const e of ['f','h']) { part('low_'+e+s); const L=S.lower[e==='f'?0:1]; for (let i=0;i<7;i++) { const a=(i+.5)/7*2*Math.PI, x=Math.sin(a), z=Math.cos(a); lock([x*.050,L-.13,z*.052],[x*.112,L+.025-.02*(i%2),z*.122],.045,'sock'); }
    part('hoof_'+e+s); loft([[.088,.100,-.100],[.086,.096,-.070],[.064,.072,.010]].map(([w,d,y]) => round(w,d,8).map(([a,b]) => [a,y,.015+b])),['plate3','hoof']); } }
for (const s of ['r','l']) { part('rein_'+s); loft([0,1].map(y => [[.010,y,.018],[-.010,y,.018],[-.010,y,-.018],[.010,y,-.018]]),'leather'); }

// ---------- the rider ----------
// The Knight's head: from centimetres to his left, backwards and up, to metres to his right, up and forwards.
for (const q of KNIGHT) if (q.bone==='head') { part('head',q.group); for (let i=0;i<q.c.length;i++) { for (const j of [0,2,1]) { const [x,y,z]=q.v.slice(i*9+j*3,i*9+j*3+3); P.v.push(-x/100,(z-HEAD.z)/100+.245,-y/100); } P.c.push(q.c[i]); } }
export const EYES=(HEAD.eyes-HEAD.z)/100+.245;
part('pelvis'); blob([[.15,.13,-.09],[.185,.16,-.02],[.19,.165,.08],[.175,.155,.14]],'plate3'); for (const k of [-1,1]) loft([[.10,.13,.10],[.13,.145,-.02],[.115,.13,-.10]].map(([w,d,y]) => round(w*.7,d,6).map(([a,b]) => [k*.15+a,y,b])),['plate','plate2']);
loft([[.10,.09,.165],[.115,-.03,.185],[.125,-.12,.21],[.125,-.145,.215]].map(([w,y,z]) => [[-w,y,z-.02],[w,y,z-.02],[w,y,z+.01],[-w,y,z+.01]]),['cloth','cloth','gold']);
part('chest'); blob([[.185,.160,-.02],[.20,.170,.0],[.20,.170,.055],[.185,.160,.075]],'leather'); box(0,.028,.170,.048,.044,.018,'gold');
blob([[.180,.150,.06],[.215,.175,.12],[.240,.195,.25],[.225,.175,.36],[.150,.125,.43]],['plate2','plate','plate','plate']);
loft([[.105,.07,.172],[.120,.16,.196],[.122,.27,.202],[.108,.36,.176]].map(([w,y,z]) => [[-w,y,z-.03],[-w*.5,y,z+.012],[w*.5,y,z+.012],[w,y,z-.03],[w,y,z-.06],[-w,y,z-.06]]),'cloth'); sun((u,v,o) => [u,.195+v,.212+o-.10*Math.abs(u)],.080);
blob([[.17,.145,.355],[.195,.165,.385],[.165,.14,.43],[.115,.105,.475]],['gold2','gold','plate2']);
// a short cape, split over the saddle
for (const [y0,y1,w0,w1,z0,z1,c] of [[.40,.20,.19,.23,-.175,-.245,'cloth'],[.20,-.01,.23,.26,-.245,-.325,'cloth'],[-.01,-.085,.26,.28,-.325,-.395,'cloth'],[-.085,-.115,.28,.285,-.395,-.42,'gold']]) loft([[w0,y0,z0],[w1,y1,z1]].map(([w,y,z]) => [[-w,y,z+.05],[-w*.5,y,z],[w*.5,y,z],[w,y,z+.05],[w,y,z+.03],[w*.5,y,z-.02],[-w*.5,y,z-.02],[-w,y,z+.03]]),c);
for (const [s,k] of [['r',1],['l',-1]]) {
  // Bigger shoulders than a foot soldier's: three plates deep, with gold rims.
  part('arm_'+s); blob([[.070,.070,-.04],[.082,.082,.05],[.070,.070,S.arm]],'cloth2'); blob([[.05,.05,-.175],[.125,.125,-.14],[.175,.175,-.06],[.190,.190,.02],[.196,.196,.045],[.150,.150,.050]],['plate','plate','plate','gold','gold2'],k*.015,10); blob([[.150,.150,.04],[.155,.155,.09],[.150,.150,.105],[.120,.120,.11]],['plate2','gold2','gold2'],0,10); blob([[.128,.128,.10],[.128,.128,.15],[.110,.110,.17]],['plate2','gold2'],0,10);
  part('fore_'+s); blob([[.078,.078,-.05],[.096,.096,0],[.076,.076,.06]],'plate2'); blob([[.070,.070,.04],[.068,.068,S.fore]],'cloth2'); blob([[.108,.108,.10],[.116,.116,.13],[.108,.108,.155],[.084,.084,.29]],['gold','gold','plate']); blob([[.066,.066,S.fore-.055],[.090,.092,S.fore-.02],[.092,.094,S.fore+.05],[.066,.068,S.fore+.085]],'plate2');
  part('thigh_'+s); blob([[.105,.105,-.06],[.120,.120,.05],[.105,.105,.22],[.085,.085,.38]],'cloth2'); blob([[.118,.125,.10],[.130,.135,.13],[.118,.122,.27],[.100,.100,.31]],'plate');
  part('shin_'+s); blob([[.085,.085,-.08],[.118,.118,-.03],[.120,.120,.03],[.090,.090,.08]],['gold','gold','gold2']); blob([[.092,.092,.05],[.106,.106,.13],[.100,.100,.28],[.092,.092,.40]],['plate','plate','plate2']);
  part('foot_'+s); loft([[.085,.10,.03,.02],[.092,.135,-.02,.05],[.092,.140,-.05,.055]].map(([w,d,y,z]) => round(w,d,8).map(([a,b]) => [a,y,z+b])),['plate','plate2']); loft([[.090,.138,-.048,.055],[.090,.138,-.066,.055]].map(([w,d,y,z]) => round(w,d,8).map(([a,b]) => [a,y,z+b])),'ink'); box(0,.0,-.115,.012,.012,.05,'gold',.3); }
// ---------- the sword: y along the blade, z the side of the edge ----------
part('sword','spear'); { const L=S.blade, w=S.blade; tube([[0,-.17,0,.020],[0,-.155,0,.038],[0,-.12,0,.038],[0,-.105,0,.020]],'gold',7); tube([[0,-.11,0,.023],[0,.09,0,.024]],'wrap',6); for (const y of [-.07,-.01,.05]) tube([[0,y-.010,0,.026],[0,y,0,.029],[0,y+.010,0,.026]],'gold2',6);
  loft([[-.155,.115,.022],[-.07,.090,.030],[.07,.090,.030],[.155,.115,.022]].map(([z,y,r]) => [[r,y-.02,z],[r,y+.02,z],[-r,y+.02,z],[-r,y-.02,z]]),'gold');
  for (const k of [-1,1]) loft([[.10,.066,.019],[.80,.056,.016],[1.22,.050,.013],[L-.09,.040,.010],[L,.003,.002]].map(([y,z,t]) => [[t,y,0],[t*.8,y,k*z*.62],[0,y,k*z],[-t*.8,y,k*z*.62],[-t,y,0]]),k>0?'edge':'steel'); loft([[.12,.013],[.95,.008]].map(([y,z]) => [[.0205,y,z],[.0205,y,-z],[-.0205,y,-z],[-.0205,y,z]]),'plate2'); }
// ---------- the shield: z out of it ----------
part('shield'); { const OUT=[[0,-.38],[.11,-.28],[.195,-.14],[.225,.04],[.215,.22],[.11,.255],[0,.27],[-.11,.255],[-.215,.22],[-.225,.04],[-.195,-.14],[-.11,-.28]], at=(k,o) => OUT.map(([x,y]) => [x*k,(y+.01)*k-.01,o-1.1*x*x*k*k]);
  loft([at(.97,-.035),at(1,-.025),at(1,0),at(.95,.010)],['leather','gold','gold']); loft([at(.86,0),at(.85,.020),at(.5,.038)],'cloth'); sun((u,v,o) => [u,.0+v,.034+o-1.0*u*u],.125); }
export const PARTS=T;
