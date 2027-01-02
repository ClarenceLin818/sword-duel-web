// Bullhorn's body and his log as flat triangles, one group per bone, at a fighter's size (grow it by SCALE). Metres, [right, up, forward]
// from the bone, as in bullhorn-moves.js. The same chunky pieces as the other opponents. Our own design. No drawing here, so that both games can use it.
import { BODY as S } from './bullhorn-moves.js';
export const PAINT={ fur:'#93603F', fur2:'#774A31', cream:'#EED3A8', cream2:'#D9B684', mane:'#4B2E27', mane2:'#5E3B2F', horn:'#F5E7C6', horn2:'#C9A877', tip:'#54423A', nose:'#C98274', white:'#FFFDF6', ink:'#2B2636', tongue:'#E5636B', gold:'#F4C542', gold2:'#C9952B', leather:'#6B4330', leather2:'#4F3128', cloth:'#C22F2B', wrap:'#EAD9B0', hoof:'#3B3036', hoof2:'#524249',
  bark:'#4A342A', bark2:'#3B2922', bark3:'#584034', wood:'#B08A5C', wood2:'#8F6B43', leaf:'#8CCB52', cap:'#E5533D' };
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

// ---------- body: a mountain of a chest on short strong legs ----------
part('pelvis'); blob([[.17,.16,-.12],[.25,.21,-.06],[.27,.22,.06],[.25,.20,.16]],'fur2'); blob([[.275,.225,.05],[.29,.24,.07],[.29,.24,.14],[.275,.225,.16]],'leather'); box(0,.105,.235,.075,.06,.025,'gold'); box(0,.105,.262,.042,.030,.008,'leather2');
loft([[-.30,.085],[-.25,.095],[.06,.135]].map(([y,w]) => [[w,y,.225],[w,y,.255],[-w,y,.255],[-w,y,.225]]),(i) => i?'cloth':'gold'); loft([[-.28,.10],[-.23,.108],[.06,.15]].map(([y,w]) => [[w,y,-.255],[w,y,-.225],[-w,y,-.225],[-w,y,-.255]]),(i) => i?'cloth':'gold');
for (const k of [-1,1]) blobAt(k*.235,-.03,.02,[[.045,.15,-.12],[.055,.17,-.09],[.05,.17,.10]],'leather2');
tube([[0,.0,-.20,.035],[.02,-.02,-.33,.028],[.05,-.14,-.42,.024],[.07,-.27,-.44,.024]],'fur'); tube([[.068,-.25,-.44,.030],[.075,-.33,-.44,.062],[.085,-.41,-.43,.050],[.095,-.50,-.41,.006]],'mane');
part('chest'); blob([[.24,.20,-.06],[.31,.25,.05],[.40,.29,.22,.01],[.43,.28,.36,0],[.33,.24,.47,0],[.20,.18,.54,.05]],(i) => i===0?'fur2':'fur'); blob([[.15,.05,-.05,.175],[.20,.06,.05,.215],[.20,.05,.15,.255]],'cream');
for (const k of [-1,1]) blobAt(k*.165,.27,.265,[[.11,.03,-.10],[.155,.055,-.05],[.155,.055,.06],[.11,.03,.10]],'fur');
// a thick mane round his neck and down his back
blob([[.27,.22,.38,-.03],[.34,.27,.44,-.03],[.29,.25,.53,-.01],[.19,.18,.58,.02]],(i,k) => k%2?'mane':'mane2'); for (let i=0;i<9;i++) { const a=(i-4)*.40+Math.PI, x=Math.sin(a), z=Math.cos(a); lock([x*.27,.46,z*.22-.03],[x*.37,.20-.05*(i%2),z*.33-.04],.075,1,i%2?'mane':'mane2'); }
for (const k of [-1,1]) for (let i=0;i<2;i++) lock([k*(.12+i*.12),.47,.20-.06*i],[k*(.10+i*.15),.27-.04*i,.33-.05*i],.065,1,i?'mane':'mane2');
// a leather strap round his neck with a cow bell
box(0,.335,.335,.095,.022,.018,'leather'); for (const k of [-1,1]) loft([[[k*.09,.357,.317],[k*.09,.357,.353],[k*.09,.313,.353],[k*.09,.313,.317]],[[k*.25,.50,.16],[k*.25,.50,.20],[k*.25,.455,.20],[k*.25,.455,.16]]],'leather'); { const b=(w,y) => [[w,y,.37+w*.62],[-w,y,.37+w*.62],[-w,y,.37-w*.62],[w,y,.37-w*.62]]; loft([b(.085,.165),b(.078,.185),b(.055,.285),b(.035,.305)],(i) => i===0?'gold2':'gold'); box(0,.155,.37,.020,.022,.020,'ink'); }
// one shoulder guard of stitched hide, on his left
for (const [y,w] of [[.41,.205],[.49,.165]]) blobAt(-.43,y,0,[[w,w*.95,-.07],[w*.98,w*.93,-.01],[w*.70,w*.68,.075]],y<.45?'leather2':'leather'); for (const z of [-.09,0,.09]) box(-.585,.43,z,.012,.022,.022,'gold',.3); blobAt(.43,.41,0,[[.13,.13,-.07],[.175,.17,-.01],[.12,.12,.07]],'fur');
// ---------- head: broad brow, long pale muzzle with a ring, horns that sweep out and up ----------
part('head'); blob([[.13,.13,-.10,.0],[.19,.18,-.02,.02],[.215,.20,.10,.03],[.215,.195,.24,.02],[.185,.175,.34,0],[.10,.10,.39,-.01]],(i) => i===0?'fur2':'fur');
loft([[.105,.065,-.075,.225],[.160,.105,-.035,.255],[.172,.115,.045,.265],[.145,.095,.125,.245],[.090,.060,.165,.215]].map(([w,d,y,z]) => ring(w,d,y,0,z,10)),(i) => i===0?'cream2':'cream'); blobAt(0,.118,.335,[[.085,.028,-.035],[.105,.040,-.005],[.080,.030,.035]],'nose'); for (const k of [-1,1]) disc(k*.050,.118,.368,.022,.018,.010,'ink',6);
{ const N=8, P=i => { const a=(-.12+i/N*1.24)*Math.PI; return [Math.cos(a)*.046,.082-Math.sin(a)*.050,.378+.020*Math.max(0,Math.sin(a)),.012]; }; for (let i=0;i<N;i++) tube([P(i),P(i+1)],'gold',5); } // the ring in his nose
for (const k of [-1,1]) {
  tube([[k*.13,.315,-.02,.070],[k*.25,.335,-.01,.064],[k*.37,.375,.03,.054],[k*.45,.460,.07,.041],[k*.475,.560,.09,.027],[k*.455,.655,.09,.006]],(i) => i===0?'horn2':i>=4?'tip':'horn',7); box(k*.305,.352,.005,.016,.066,.066,'gold',.3); // horns, each with a gold band
  loft([[.17,.032,.030],[.27,.058,.042],[.37,.045,.034],[.44,.006,.006]].map(([x,h,d],i) => { const y=.215-i*.030; return [[k*x,y+h,-.02-d],[k*x,y+h,-.02+d],[k*x,y-h,-.02+d],[k*x,y-h,-.02-d]]; }),'fur2'); loft([[.21,.026],[.28,.036],[.38,.012]].map(([x,h],i) => { const y=.203-i*.030; return [[k*x,y+h,.012],[k*x,y+h,.030],[k*x,y-h,.030],[k*x,y-h,.012]]; }),'nose'); }
// a shaggy fringe between the horns, a tuft under his chin
blob([[.15,.15,.33,-.02],[.165,.165,.37,-.02],[.09,.10,.44,-.03]],(i,k) => k%2?'mane':'mane2'); for (let i=0;i<5;i++) { const u=(i-2)/2; lock([u*.11,.415,.08],[u*.155+(i%2?.02:-.01),.300+.035*Math.abs(u)-(i%2?.0:.022),.225],.052,1,i%2?'mane2':'mane'); } lock([0,-.055,.225],[0,-.235,.235],.062,1,'mane'); box(0,-.135,.232,.040,.016,.038,'gold',.3);
part('head','eyes'); for (const k of [-1,1]) disc(k*.098,.215,.196,.055,.052,.040,'white',10);
part('head','pupils'); for (const k of [-1,1]) disc(k*.086,.210,.234,.023,.029,.008,'ink',8);
part('head','brows'); for (const k of [-1,1]) loft([.205,.262].map(z => [[k*.02,.232,z],[k*.17,.288,z],[k*.17,.318,z],[k*.02,.268,z]]),'mane');
part('head','mouth'); disc(0,-.012,.345,.078,.024,.042,'ink',8); disc(0,-.021,.384,.044,.010,.005,'tongue',6);
part('head','grit'); disc(0,-.012,.345,.092,.028,.042,'ink',8); box(0,-.012,.388,.066,.014,.004,'horn');
// ---------- limbs ----------
for (const [s,k] of [['r',1],['l',-1]]) {
  part('arm_'+s); blob([[.11,.11,-.09],[.165,.165,-.03],[.16,.16,.13],[.115,.115,S.upper-.02],[.10,.10,S.upper+.03]],'fur'); if (k>0) blob([[.150,.150,.15],[.157,.157,.17],[.147,.147,.21],[.135,.135,.23]],'cloth');
  part('fore_'+s); blob([[.09,.09,-.04],[.125,.125,.05],[.135,.135,.18],[.10,.10,.35]],'fur'); blob([[.137,.137,.14],[.150,.150,.16],[.136,.136,.29],[.120,.120,.31]],(i) => i===1?'leather':'gold2'); for (let i=0;i<5;i++) { const a=i/5*2*Math.PI; lock([Math.sin(a)*.10,.03,Math.cos(a)*.10],[Math.sin(a)*.150,-.05,Math.cos(a)*.150],.045,1,'fur2'); } // shaggy elbows
  blob([[.095,.095,.36],[.125,.125,.39],[.13,.13,.47],[.10,.10,.52]],'fur2'); for (let i=0;i<3;i++) box(-.068+i*.068,.45,.112,.030,.052,.028,'hoof2',.4);
  part('thigh_'+s); blob([[.14,.15,-.05],[.180,.19,.04],[.165,.17,.17],[.12,.12,S.thigh+.02]],'fur');
  part('shin_'+s); blob([[.105,.11,-.03],[.115,.12,.04],[.085,.09,S.shin-.06],[.085,.085,S.shin]],'fur'); for (let i=0;i<8;i++) { const a=(i+.5)/8*2*Math.PI, x=Math.sin(a), z=Math.cos(a); lock([x*.08,.12,z*.08],[x*.165,S.shin+.015-.03*(i%2),z*.175],.062,1,i%2?'cream':'cream2'); } // long hair over his hooves
  part('foot_'+s); blobAt(0,-.045,.03,[[.125,.150,-.016],[.120,.145,.02],[.085,.10,.095]],(i) => i?'hoof':'hoof2'); box(0,-.022,.172,.012,.042,.016,'ink',.2); // a cloven hoof
}
// ---------- the log: y along it, towards the thick end; z is the side that is up ----------
{ const L=S.log, w=S.thick, N=9, R=(r,y,rough=0,x=0,z=0) => Array.from({ length:N },(_,k) => { const a=k/N*2*Math.PI, q=r*(1+rough*Math.sin(k*2.4+y*3)); return [x+q*Math.cos(a),y,z+q*Math.sin(a)]; }), bark=(i,k) => ['bark','bark2','bark','bark3'][(k*5+i*3)%4];
  part('log','wood'); loft([R(.045,-S.butt),R(.058,-S.butt+.02),R(.056,-.10),R(.060,.12),R(.075,.20)],(i,k) => (k+i)%3?'wood':'wood2'); for (const [a,b] of [[-.36,-.17],[-.09,.09]]) loft([R(.060,a),R(.068,a+.015),R(.068,b-.015),R(.060,b)],'leather'); // the peeled part he holds, wrapped in leather
  loft([R(.085,.15,.10),R(.118,.24,.10),R(w*.93,.36,.07),R(w*.97,.60,.07),R(w,.85,.07),R(w*1.03,L-.02,.07),R(w*.98,L,.07)],bark);
  loft([R(w*.88,L-.005),R(w*.86,L+.012)],'wood'); loft([R(w*.62,L+.010),R(w*.60,L+.018)],'wood2'); loft([R(w*.42,L+.016),R(w*.40,L+.024)],'wood'); loft([R(w*.18,L+.022),R(w*.16,L+.030)],'wood2'); // the rings of its cut end
  const stub=(a,y,r,l,lean) => { const c=Math.cos(a), s=Math.sin(a), at=u => [c*(w*.7+u),y+u*lean,s*(w*.7+u)]; tube([[...at(0),r*1.25],[...at(l*.6),r],[...at(l),r*.95]],'bark2',6); tube([[...at(l-.002),r*.72],[...at(l+.010),r*.70]],'wood',6); return at(l); };
  stub(-.5,.52,.046,.150,.35); stub(2.7,.88,.038,.125,.5); { const t=stub(3.9,.44,.026,.150,.6); for (const [x,y,z] of [[-.07,.10,.03],[.03,.12,-.07],[-.09,.02,-.07]]) lock(t,[t[0]+x,t[1]+y,t[2]+z],.034,1,'leaf'); } // branches sawn off, one with a few leaves left
  for (const [y,a,q] of [[.74,-1.5,1],[.67,-1.25,.7],[.80,-1.15,.55]]) { const c=Math.cos(a), s=Math.sin(a), at=u => [c*(w*.9+u*q),y,s*(w*.9+u*q)]; tube([[...at(0),.020*q],[...at(.055),.016*q]],'cream',5); tube([[...at(.045),.050*q],[...at(.062),.048*q],[...at(.090),.020*q]],'cap',6); } } // toadstools
export const PARTS=T;
