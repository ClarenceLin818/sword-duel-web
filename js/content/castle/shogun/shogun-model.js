// The Shogun's body as flat triangles, one group per bone, at a fighter's size (grow it by SCALE). Built like big-toast-model.js.
import { BODY as S } from './shogun-moves.js';
export const PAINT={ skin:'#D9A47C', white:'#FFFDF6', ink:'#1B1720', plate:'#262029', plate2:'#15121A', edge:'#3A3240', lace:'#A3161A', lace2:'#7C1015', mask:'#6E1219', mask2:'#4C0C12', hair:'#EFEAE0', gold:'#D9A93B', gold2:'#9A7222', coat:'#E6DCC6', coat2:'#CDBF9F', mark:'#A3161A', cloth:'#2B2731', cloth2:'#201C26', cord:'#A3161A', saya:'#1C1820', steel:'#E3E8EE', steel2:'#AEB7C2', hilt:'#201C24', wound:'#262029', wound2:'#E6DCC6', blood:'#C4121C', blood2:'#8E0A14', blood3:'#F0444A' };
// What changes on him once he has given his oath: his eyes burn, and the wound he gave himself bleeds through his armour.
export const FURY={ white:'#FF3B30', ink:'#FFF1C2', wound:'#C4121C', wound2:'#C4121C', lace:'#C4161C', lace2:'#96121A', mask:'#8E121B' };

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

// A flat shape with an edge: its outline as [x, y] and from where to where it is deep.
const plate=(pts, z0, z1, col) => loft([z0,z1].map(z => pts.map(([x,y]) => [x,y,z])),col);
// The sign of his house, a drop of blood, one and a half times as high as it is wide. y: the middle of its round part.
const drop=(x, y, r, z0, z1, col='mark') => plate([[0,2*r],...Array.from({ length:9 },(_,i) => { const a=(30-i*30)*Math.PI/180; return [r*Math.cos(a),r*Math.sin(a)]; })].map(([a,b]) => [x+a,y+b]),z0,z1,col);
// Rows of lacquered plates laced together: each a little wider than the one above it, and hanging over it.
const rows=(n, top, h, w, d, grow, x=0, z=0, sides=8) => { for (let i=0;i<n;i++) { const y=top-i*h, a=w+grow*i, b=d+grow*i; blob([[a*.985,b*.985,y-h*1.04,z],[a,b,y-h*.80,z],[a*.97,b*.97,y,z]],i%2?'plate2':'plate',x,sides); blob([[a+.004,b+.004,y-h*.70,z],[a+.002,b+.002,y-h*.46,z]],'lace',x,sides); } };

// The same for a shape that bends: one piece after the other, because outward only knows convex ones.
const bent=(R, col) => { for (let i=1;i<R.length;i++) loft([R[i-1],R[i]],typeof col==='function'?(_,k) => col(i-1,k):col,[+(i===1),+(i===R.length-1)]); };

// ---------- body ----------
part('pelvis'); blob([[.17,.14,-.10],[.215,.17,-.04],[.215,.17,.06],[.20,.16,.12]],'cloth'); blob([[.225,.18,.045],[.235,.19,.06],[.235,.19,.105],[.225,.18,.12]],'coat2'); box(.03,.08,.19,.05,.035,.03,'coat'); for (const k of [-1,1]) loft([[-.20,.030],[-.02,.026],[.07,.022]].map(([y,w]) => ring(w,.012,y,.03+k*.028,.205-y*.05,4)),'coat');
// the skirt of plates, in five pieces, so that his legs have room
for (const [x,z,w,d,yaw] of [[0,.19,.095,.030,0],[.17,.10,.09,.030,1.05],[-.17,.10,.09,.030,-1.05],[.15,-.13,.095,.030,2.3],[-.15,-.13,.095,.030,-2.3]]) { const c=Math.cos(yaw), s=Math.sin(yaw); for (let i=0;i<3;i++) for (const [y0,y1,o,col] of [[-.075,.004,0,i%2?'plate2':'plate'],[-.052,-.028,.005,'lace']]) { const Y=.03-i*.075, out=i*.022; loft([y0,y1].map((y,n) => { const q=out+(n?0:.010)+o, W=w+i*.010+o; return [[W,d],[W*.5,d*1.25],[-W*.5,d*1.25],[-W,d],[-W,-d*.3],[W,-d*.3]].map(([a,b]) => [x+a*c+(b*.8+q)*s,Y+y,z+(b*.8+q)*c-a*s]); }),col); } }
part('chest'); blob([[.205,.165,-.05],[.245,.20,.04],[.285,.235,.20],[.275,.225,.32],[.18,.15,.41]],(i) => i===0?'plate2':'plate'); for (const [y,w,d] of [[.045,.252,.206],[.125,.272,.224],[.205,.290,.239]]) blob([[w,d,y-.012],[w+.004,d+.004,y],[w,d,y+.022]],'lace');
plate([[-.10,-.005],[-.03,-.03],[.05,-.02],[.09,.03],[.06,.09],[.00,.115],[-.07,.08]].map(([x,y]) => [x-.05,y+.05]),.170,.236,'wound'); // where the sword goes in later: nothing to be seen until then
plate([[-.075,.255],[.075,.255],[.085,.335],[-.085,.335]],.16,.248,'gold2'); drop(0,.277,.022,.24,.256);
blob([[.16,.15,.36],[.19,.17,.40],[.15,.14,.46],[.11,.11,.49]],'lace2'); // a scarf round his neck
// the coat: two fronts and stiff shoulders over the armour
for (const k of [-1,1]) { bent([[-.09,.235,.105,.190],[.05,.275,.110,.215],[.20,.310,.115,.245],[.33,.300,.095,.225],[.42,.235,.100,.10]].map(([y,o,i,z]) => [[k*o,y,z*.55],[k*(o-.02),y,z],[k*i,y,z+.022],[k*i,y,z-.02],[k*(o-.05),y,z-.05]]),'coat'); bent([[-.09,.105,.212],[.05,.110,.237],[.20,.115,.267],[.33,.095,.247],[.42,.100,.122]].map(([y,i,z]) => [[k*(i+.022),y,z+.004],[k*(i+.022),y,z+.012],[k*(i-.012),y,z+.012],[k*(i-.012),y,z+.004]]),'lace');
  bent([[.30,.225],[.37,.245],[.44,.20],[.465,.14]].map(([y,d],i) => [[k*.13,y,d*.8],[k*(.33-i*.02),y+.01,d*.55],[k*(.355-i*.03),y+.01,0],[k*(.33-i*.02),y+.01,-d*.55],[k*.13,y,-d*.9]]),'coat'); }
// its back and its tails, on a bone of their own, with the sign of his house
part('coat'); { const R=[[-.74,.31,-.20],[-.70,.31,-.19],[-.42,.285,-.125],[-.12,.265,-.055],[.18,.285,-.06],[.36,.24,-.01]]; for (const k of [-1,1]) bent(R.map(([y,w,z]) => { const slit=y<-.1?.012:0; return [[k*w,y,z+.075],[k*w*.55,y,z-.015],[k*slit,y,z-.03],[k*slit,y,z+.005],[k*w*.55,y,z+.02],[k*w,y,z+.10]]; }),(i,j) => i===0?'lace':'coat'); }
drop(0,.045,.085,-.105,-.055);

for (const [s,k] of [['r',1],['l',-1]]) { part('sode_'+s); // the big square shoulder plates
  for (let i=0;i<4;i++) { const y=.075-i*.075, o=k*(.030+i*.006); for (const [y0,y1,w,t,col] of [[-.078,.004,.125,.022,i%2?'plate2':'plate'],[-.054,-.028,.129,.027,'lace']]) loft([y0,y1].map(q => [[o+k*t,y+q,w*.55],[o+k*t*.4,y+q,w],[o-k*.012,y+q,w],[o-k*.012,y+q,-w],[o+k*t*.4,y+q,-w],[o+k*t,y+q,-w*.55]]),col); }
  loft([[.07,.128],[.105,.118]].map(([y,w]) => [[k*.055,y,w*.55],[k*.04,y,w],[k*.012,y,w],[k*.012,y,-w],[k*.04,y,-w],[k*.055,y,-w*.55]]),'gold'); }
// ---------- head ----------
part('head'); { const R=.205, n=7; loft(Array.from({ length:n+1 },(_,i) => { const a=(i/n-.5)*Math.PI*.985; return ring(R*Math.cos(a),R*Math.cos(a),.20+R*Math.sin(a),0,0,14,.5,0); }),'skin'); }
// the mask over nose, cheeks and chin, with a white moustache and beard
loft([[.075,.10,-.005,.075],[.135,.115,.030,.085],[.165,.115,.080,.085],[.172,.105,.122,.085],[.165,.095,.142,.085]].map(([w,d,y,z]) => [[w,y,z-.06],[w*.92,y,z+d*.55],[w*.45,y,z+d*1.08],[-w*.45,y,z+d*1.08],[-w*.92,y,z+d*.55],[-w,y,z-.06]]),(i) => i===0?'mask2':'mask');
loft([[.034,.118,.028],[.028,.150,.020],[.014,.180,.004]].map(([w,y,d]) => [[w,y,.185],[w*.5,y,.200+d],[-w*.5,y,.200+d],[-w,y,.185]]),'mask2'); // its nose
for (const k of [-1,1]) { loft([[.010,.105,.215,.014],[.075,.098,.208,.020],[.135,.062,.170,.014],[.165,.010,.140,.005]].map(([x,y,z,r]) => Array.from({ length:5 },(_,i) => [k*x,y+r*Math.cos(i*1.2566),z+r*Math.sin(i*1.2566)])),'hair'); }
loft([[.006,-.155,.150],[.030,-.10,.165],[.045,-.03,.165],[.040,.012,.160]].map(([r,y,z]) => ring(r,r*.7,y,0,z,6)),'hair');
// the helmet: a ribbed bowl, a brim, a neck guard of four rows with its ends turned out, a golden crescent and the drop
loft([[.226,.250],[.232,.285],[.215,.345],[.165,.400],[.085,.432],[.030,.440]].map(([r,y]) => ring(r,r*1.04,y,0,-.008,12,.5,0)),(i,k) => i===0?'gold2':k%2?'plate':'edge'); blob([[.030,.030,.432,-.008],[.040,.040,.446,-.008],[.022,.022,.462,-.008]],'gold',0,6);
loft([[.262,.105],[.246,.122]].map(([y,d],n) => [[.205,y-n*0+.012,.115],[.150,y,.185+d*.45],[.055,y-.004,.215+d*.6],[-.055,y-.004,.215+d*.6],[-.150,y,.185+d*.45],[-.205,y+.012,.115]].map(([a,b,c]) => [a,b+(n?.030:0),c-(n?.045:0)])),'plate2');
for (let i=0;i<4;i++) { const y=.262-i*.052, r=.232+i*.030, arc=(R,Y,col0) => { const N=9, a=[]; for (let j=0;j<=N;j++) { const t=(38+j*284/N)*Math.PI/180; a.push([R*Math.sin(t),Y,R*Math.cos(t)-.01]); } return a; }; const band=(r0,y0,r1,y1,th,col) => { const A=arc(r0,y0), B=arc(r1,y1), C=arc(r1-th,y1), D=arc(r0-th,y0); for (let j=0;j<A.length-1;j++) loft([[A[j],A[j+1],D[j+1],D[j]],[B[j],B[j+1],C[j+1],C[j]]],col); }; band(r+.034,y-.056,r,y,.016,i%2?'plate2':'plate'); band(r+.030,y-.040,r+.019,y-.022,.018,'lace'); }
for (const k of [-1,1]) loft([[.150,.196],[.268,.190]].map(([y,x]) => [[k*x,y,.130],[k*(x+.085),y+.015,.160],[k*(x+.080),y+.015,.135],[k*x,y,.105]]),(i,j) => 'lace');
{ const N=10, out=[], inn=[]; for (let i=0;i<=N;i++) { const t=(-128+i*256/N)*Math.PI/180; out.push([.200*Math.sin(t),.485-.150*Math.cos(t)]); const u=t*.96; inn.push([.172*Math.sin(u),.512-.122*Math.cos(u)]); } for (let i=0;i<N;i++) plate([out[i],out[i+1],inn[i+1],inn[i]],.222,.246,i%2?'gold':'gold'); drop(0,.358,.030,.240,.262); }
part('head','eyes'); for (const k of [-1,1]) disc(k*.074,.200,.155,.054,.034,.056,'white',10);
part('head','pupils'); for (const k of [-1,1]) disc(k*.064,.200,.209,.019,.025,.008,'ink',8);
part('head','brows'); for (const k of [-1,1]) loft([.185,.226].map(z => [[k*.010,.208,z],[k*.010,.236,z],[k*.140,.272,z],[k*.140,.236,z]]),'hair');
part('head','mouth'); disc(0,.060,.190,.052,.018,.026,'ink',8);
part('head','grit'); disc(0,.060,.190,.060,.022,.026,'ink',8); box(0,.061,.219,.044,.011,.004,'white');
// ---------- limbs ----------
for (const [s,k] of [['r',1],['l',-1]]) {
  part('arm_'+s); blob([[.075,.08,-.05],[.095,.10,0],[.092,.095,.16],[.080,.082,S.upper+.02]],'cloth'); blob([[.099,.104,.13],[.101,.106,.15],[.094,.098,.17]],'lace2');
  part('fore_'+s,'gloves'); blob([[.080,.080,-.03],[.088,.088,.03],[.074,.074,.20],[.062,.062,.28]],'plate'); for (const y of [.05,.13]) blob([[.090-y*.05,.090-y*.05,y-.012],[.093-y*.05,.093-y*.05,y],[.089-y*.05,.089-y*.05,y+.014]],'lace'); box(0,.18,.068,.030,.070,.014,'gold2',.3);
  part('stick_'+s,'gloves'); box(0,0,0,.060,.056,.062,'plate2',.4); for (let i=0;i<3;i++) box(0,-.032+i*.032,.058,.040,.014,.016,'edge',.3);
  // wide trousers down to the greaves
  part('thigh_'+s); blob([[.105,.115,-.05],[.135,.145,.06],[.150,.158,.20],[.135,.140,S.thigh+.03]],(i,j) => j%2?'cloth':'cloth2');
  part('shin_'+s); blob([[.135,.140,-.06],[.125,.130,.02],[.085,.088,.07]],(i,j) => j%2?'cloth':'cloth2'); blob([[.082,.088,.04],[.086,.094,.10],[.068,.072,S.shin]],'plate'); for (const x of [-.034,0,.034]) box(x,.13,.082,.012,.080,.012,'edge',.2); blob([[.087,.094,.072],[.091,.098,.084],[.087,.094,.098]],'lace');
  part('foot_'+s); box(0,-.043,.035,.078,.016,.155,'coat2',.2); blobAt(0,-.005,.035,[[.066,.135,-.028],[.072,.142,-.008],[.060,.120,.030],[.048,.060,.058]],'plate2'); box(0,.012,.10,.074,.012,.016,'cord',.3);
}
// ---------- the swords, each a bone of its own: y along the blade from the fist, z its edge ----------
// A blade that curves back from its edge. a, b: from where to where; n pieces.
const blade=(a, b, wide, thick, curve, tip, cols) => { const N=10, at=u => { const y=a+(b-a)*u, w=wide*(1-.22*u), z=curve*(4*u*(1-u))-curve*.4, end=u>1-tip?(u-1+tip)/tip:0; return { y, w:w*(1-end*.98), z:z-end*w*.50+(end*w*.0), t:thick*(1-.3*u)*(1-end*.9) }; }; const rings=[]; for (let i=0;i<=N+2;i++) { const u=i<N-1?i/(N-1)*(1-tip):1-tip+tip*(i-N+1)/3, q=at(Math.min(1,u)); rings.push([[0,q.y,q.z+q.w*.5],[-q.t,q.y,q.z+q.w*.05],[-q.t*.7,q.y,q.z-q.w*.5],[q.t*.7,q.y,q.z-q.w*.5],[q.t,q.y,q.z+q.w*.05]]); } loft(rings,(i,k) => k===0||k===4?cols[0]:cols[1]); };
part('katana','spear'); blade(.075,S.stick,.066,.011,-.035,.10,['steel','steel2']);
part('katana'); blob([[.020,.027,-.235],[.022,.030,-.215],[.021,.028,-.06],[.021,.029,.060]],(i,k) => k%2?'hilt':'lace2',0,8); blob([[.024,.032,-.250],[.026,.034,-.235],[.023,.030,-.215]],'gold',0,8); blob([[.050,.055,.060],[.058,.064,.066],[.050,.055,.074]],'gold',0,8); blob([[.017,.036,.072],[.014,.034,.100]],'gold2',0,6);
part('scabbard'); blob([[.020,.034,-.90,-.010],[.024,.040,-.88,-.008],[.026,.042,-.45,.012],[.027,.044,-.02,0],[.030,.047,0,0]].map(([w,d,y,z]) => [w,d,y,z]),'saya',0,8); blob([[.028,.045,-.915,-.010],[.029,.046,-.86,-.006],[.027,.043,-.82,-.004]],'gold2',0,8); for (const y of [-.14,-.20]) blob([[.031,.049,y-.012],[.036,.054,y],[.031,.049,y+.012]],'cord',0,8); loft([[-.30,.040,-.055],[-.20,.050,-.045],[-.14,.040,-.035]].map(([y,x,z]) => ring(.013,.013,y,-x,z,5)),'cord');
part('wakizashi','staff'); blade(.055,S.short,.074,.017,-.022,.16,['blood3','blood']); blob([[.018,.024,-.14],[.030,.038,-.10],[.024,.030,-.04],[.032,.040,.055]],(i,k) => (i+k)%3?'blood':'blood2',0,7); blob([[.040,.046,.045],[.060,.068,.060],[.034,.040,.082]],'blood2',0,7); for (const [x,y,z,r] of [[.02,.20,-.045,.016],[-.015,.33,-.040,.013],[.0,.11,.050,.015]]) cone(x,y,z,r,.05,'blood',4);
export const PARTS=T;
