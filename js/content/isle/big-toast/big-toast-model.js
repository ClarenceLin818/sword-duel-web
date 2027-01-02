// Big Toast's body as flat triangles, one group per bone, at a fighter's size (grow it by SCALE). Metres, [right, up, forward]
// from the bone, as in big-toast-moves.js. Chunky pieces like the two duelists'. No drawing here, so that both games can use it.
import { BODY as S } from './big-toast-moves.js';
export const PAINT={ skin:'#93D250', cheek:'#5E9F3A', white:'#FFFDF6', ink:'#2B2636', shirt:'#E6CB8E', shirt2:'#C9A866', shorts:'#6B4F3C', scarf:'#E5533D', scarf2:'#F4C542', sash:'#2F7F73', sock:'#F4E8CF', boot:'#5A3A2E', sole:'#3A2A2A', pack:'#A8443A', pack2:'#E9B44C', stick:'#8B5A33', mallow:'#FFF3E2', toast:'#E0A254', burnt:'#6A3B22', ember:'#FF8A1F', flame:'#FFD23C', cap:'#FFFFFF', cap2:'#E3E6EE' };
// What changes on his body once he is furious.
export const FURY={ skin:'#E23A26', cheek:'#A81E1C' };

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
part('pelvis'); blob([[.17,.14,-.10],[.24,.19,-.06],[.25,.20,.06],[.23,.18,.12]],'shorts'); blob([[.245,.195,.075],[.25,.20,.085],[.25,.20,.125],[.24,.19,.135]],'boot'); box(0,.105,.205,.05,.035,.02,'scarf2');
part('chest'); blob([[.23,.18,-.04],[.27,.21,.04],[.29,.22,.22],[.27,.20,.36],[.18,.14,.44]],(i,k) => i===0?'shirt2':'shirt');
box(-.13,.27,.215,.07,.06,.02,'shirt2'); box(.13,.27,.215,.07,.06,.02,'shirt2'); for (const y of [.05,.15,.36]) disc(0,y,.20+(y<.3?.02:-.01),.018,.018,.02,'white',6);
// the sash runs from his right shoulder to his left hip, with badges on it
const strap=u => { const x=.215-.43*u, y=.415-.40*u, z=.195+.045*Math.sin(u*Math.PI); return [[x+.037,y-.04,z],[x+.037,y-.04,z+.028],[x-.037,y+.04,z+.028],[x-.037,y+.04,z]]; };
for (let i=0;i<4;i++) loft([strap(i/4),strap((i+1)/4)],'sash'); for (const [u,c] of [[.32,'scarf2'],[.55,'scarf'],[.78,'white']]) { const q=strap(u); disc((q[0][0]+q[2][0])/2,(q[0][1]+q[2][1])/2,q[1][2],.034,.034,.018,c,7); }
blob([[.17,.15,.36],[.235,.205,.40],[.22,.19,.455],[.13,.12,.50]],'scarf'); box(0,.40,.215,.038,.032,.035,'scarf2'); box(-.045,.32,.235,.035,.07,.016,'scarf'); box(.05,.31,.235,.035,.08,.016,'scarf');
// backpack with a rolled mat on top
box(0,.17,-.315,.21,.21,.12,'pack'); box(0,.10,-.44,.14,.09,.03,'pack2'); box(-.235,.12,-.30,.03,.09,.07,'pack2'); box(.235,.12,-.30,.03,.09,.07,'pack2');
loft([-.27,-.24,.24,.27].map((x,i) => { const r=i%3?.085:.06; return Array.from({ length:8 },(_,k) => { const a=k/8*2*Math.PI; return [x,.46+r*Math.sin(a),-.30+r*Math.cos(a)]; }); }),(i) => i===1?'scarf2':'pack2'); box(-.12,.46,-.30,.018,.092,.092,'boot'); box(.12,.46,-.30,.018,.092,.092,'boot');
// ---------- head ----------
part('head'); { const R=.31, n=9; loft(Array.from({ length:n+1 },(_,i) => { const a=(i/n-.5)*Math.PI*.985; return ring(R*Math.cos(a),R*Math.cos(a),.25+R*Math.sin(a),0,0,18,.5,0); }),'skin'); } for (const k of [-1,1]) disc(k*.20,.15,.185,.05,.034,.042,'cheek',8); // a ball, with nothing sticking out but the eyes
// a small white cap on top of the ball, tipped back a little, with a short peak and a button
{ const K=.65, tip=([x,y,z]) => { const u=-.16, Y=.281+(y-.485)*K, Z=z*K; return [x*K,.25+Y*Math.cos(u)-Z*Math.sin(u),Z*Math.cos(u)+Y*Math.sin(u)]; }, r=(w,y) => ring(w,w,y,0,0,12,.5,0).map(tip);
  loft([r(.198,.485),r(.206,.50),r(.206,.525)],'cap2'); loft([r(.200,.52),r(.188,.585),r(.140,.635),r(.060,.655)],'cap'); loft([r(.026,.65),r(.022,.672)],'cap2');
  const peak=(y,g) => Array.from({ length:9 },(_,i) => { const a=(.12+.76*i/8)*Math.PI; return [Math.cos(a)*(.185+g),y-.02*Math.abs(Math.cos(a)),.07+Math.sin(a)*(.225+g)]; }).map(tip); loft([peak(.488,0),peak(.508,.004)],'cap2'); }
part('head','eyes'); for (const k of [-1,1]) disc(k*.10,.285,.235,.078,.10,.082,'white',12);
part('head','pupils'); for (const k of [-1,1]) disc(k*.088,.275,.316,.036,.05,.008,'ink',8);
// eyelids half closed over the eyes, lower towards the middle, only while he is furious. The bone's name is from the eyebrows he once had.
part('head','brows'); for (const k of [-1,1]) { const edge=[]; for (let i=0;i<=8;i++) { const a=(-.02+i*.1175)*Math.PI; edge.push([.10+.086*Math.cos(a),.285+.108*Math.sin(a)]); } const cut=x => .298+(x-.02)*.38, E=edge.map(([x,y]) => [x,Math.max(y,cut(x))]); loft([.235,.324].map(z => E.map(([x,y]) => [k*x,y,z])),'skin'); }
part('head','mouth'); disc(0,.125,.245,.075,.030,.053,'ink',8); disc(0,.112,.297,.045,.013,.005,'scarf',6);
part('head','grit'); disc(0,.125,.240,.095,.036,.058,'ink',8); box(0,.127,.300,.066,.017,.004,'white');
// ---------- limbs ----------
for (const [s,k] of [['r',1],['l',-1]]) {
  part('arm_'+s); blob([[.075,.075,-.06],[.105,.105,-.01],[.105,.105,.13],[.09,.09,.16]],'shirt'); blob([[.066,.066,.13],[.070,.070,S.upper+.02]],'skin');
  part('fore_'+s); blob([[.058,.058,-.03],[.075,.075,.03],[.070,.070,.20],[.060,.060,.24]],'skin'); blob([[.074,.074,.185],[.078,.078,.195],[.078,.078,.225],[.070,.070,.235]],k>0?'scarf':'sash'); 
  part('stick_'+s); box(0,0,0,.085,.075,.085,'skin',.45); for (let i=0;i<3;i++) box(0,-.045+i*.045,.082,.055,.019,.022,'skin',.3); // the fist round the stick
  part('stick_'+s,'wood');  blob([[.012,.012,-.20],[.022,.022,-.18],[.022,.022,.45],[.018,.018,S.stick]],'stick',0,6);
  part('stick_'+s,'mallow'); const m=S.mallow, r=S.thick; blob([[r*.72,r*.72,m-.13],[r,r,m-.095],[r*1.03,r*1.03,m],[r,r,m+.095],[r*.72,r*.72,m+.13]],(i,q) => i===1&&q%5===2?'toast':i===2&&q%4===1?'toast':'mallow',0,10);
  part('stick_'+s,'burning'); blob([[r*.74,r*.74,m-.135],[r*1.02,r*1.02,m-.10],[r*1.05,r*1.05,m],[r*1.02,r*1.02,m+.10],[r*.74,r*.74,m+.135]],(i,q) => i===3||i===0||q%5===3?'burnt':q%5===1&&i===2?'ember':'toast',0,10);
  part('flame_'+s,'flames'); for (const [x,z,q,h,c] of [[0,0,.085,.30,'ember'],[.055,.02,.055,.20,'ember'],[-.05,-.03,.055,.22,'ember'],[.0,.055,.05,.17,'flame'],[-.01,-.06,.045,.16,'flame'],[0,.0,.06,.36,'flame']]) cone(x,.05,z,q,h,c);
  part('thigh_'+s); blob([[.105,.115,-.05],[.135,.14,.02],[.135,.14,.16],[.125,.13,.18]],'shorts'); blob([[.075,.075,.17],[.078,.078,S.thigh+.02]],'skin');
  part('shin_'+s); blob([[.070,.070,-.02],[.080,.080,.03],[.080,.080,.06]],'skin'); blob([[.088,.088,.05],[.092,.092,.07],[.092,.092,.10],[.085,.085,.11]],'scarf'); blob([[.080,.080,.10],[.085,.085,S.shin]],'sock');
  part('foot_'+s); box(0,-.045,.05,.105,.016,.185,'sole',.2); blobAt(0,.005,.05,[[.095,.17,-.035],[.105,.18,-.01],[.095,.16,.045],[.07,.10,.075]],'boot'); blob([[.085,.085,.03],[.095,.095,.06],[.092,.092,.10],[.08,.08,.115]],'boot'); box(0,.06,.15,.05,.012,.03,'sock',.3);
}
// Corners go anticlockwise seen from outside, in these left-handed axes turned to right-handed ones (right becomes minus x).
export const PARTS=T;
