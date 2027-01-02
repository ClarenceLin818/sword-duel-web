// Samurai armour as flat triangles, at a fighter's size and on the fighters' own skeleton (pose.js): laced rows of lacquered plates, shoulder boards, a skirt of plates, a ribbed
// helmet and a neck guard. The Samurai wears all of it; the other foot soldiers of the Shogun can wear it in other colours, with another crest, or only parts of it.
// Our own design, in the style of the Shogun's (shogun-model.js). Real centimetres in the resting pose: x to his left, y backwards, z up, as in scout-model.js. No drawing here.
import { PARTS as SCOUT, HEAD as BALL, kit } from '../../isle/scout/scout-model.js';
const { part, parts, loft, ring, blob, box, limb, disc, drawn }=kit;
export const HEAD=BALL;
// Every colour the armour uses. For another soldier: { ...PAINT, plate:'…', lace:'…' }.
export const PAINT={ skin:'#DDAA80', cheek:'#D3906C', white:'#FFFDF6', ink:'#1F1A22', tongue:'#C8503F', brow:'#241D22',
  plate:'#3B4568', plate2:'#2E3653', rib:'#4D5982', lace:'#EADFC4', lace2:'#3B4568', trim:'#D9A93B', trim2:'#A97E28', cord:'#B5231F', cord2:'#8C171A', mark:'#B5231F',
  cloth:'#5A5F72', cloth2:'#474B5D', sash:'#EADFC4', guard:'#262B40', guard2:'#353C57', tabi:'#2A2730', straw:'#CBB07A', saya:'#201C26' };

const S=k => [22.3*k,0,119.8], E=k => [45.1*k,0,99.2], W=k => [66.4*k,0,80.1], H=k => [76.6*k,0,70.9], HIP=k => [10.6*k,0,70], KNEE=k => [11.7*k,-1,40.3], FOOT=k => [12.7*k,0,11.7];
const both=make => { for (const [s,k] of [['l',1],['r',-1]]) make(s,k); };
// Cords seen between the plates: every other side of a strip gets the lace's colour. n: how many sides the strip has.
const laced=(make, n) => { const c=parts.at(-1).c, from=c.length; make(); for (let i=from;i<c.length;i++) if (((i-from>>1)%n)%2) c[i]='lace2'; };
// Rows of plates round the body, each hanging over the one below. rows from the top: how high, half as wide, half as deep, where the next begins.
const hoops=(rows, n=20, f=0) => rows.forEach(([z,w,d,low],i) => { blob([[w+.6,d+.6,low-1.2,f],[w+1.1,d+1.1,low+.6,f],[w,d,z,f]],i%2?'plate2':'plate',0,n); laced(() => blob([[w+1.5,d+1.5,low+1.6,f],[w+1.0,d+1.0,low+4.4,f]],'lace',0,n),n); });
// A hanging board of plates. at(across, along, out) turns its own measures into places: across from -1 to 1. rows: how many, w: half as wide, h: how high each is.
const board=(at, rows, h, w, grow=.6, flare=1.1) => { const C=[-1,-.6,-.2,.2,.6,1], bulge=c => 2.4*(1-c*c), row=(a0, a1, o, wide, deep, col) => loft([a0,a1].map(([a,x]) => [...C.map(c => at(c*wide,a,o+x+bulge(c)+deep)),...[...C].reverse().map(c => at(c*wide,a,o+x+bulge(c)-1.2))]),col);
  for (let i=0;i<rows;i++) { const o=i*flare, wide=w+i*grow; row([i*h,0],[(i+1)*h+1,flare+.4],o,wide,1.1,i%2?'plate2':'plate'); laced(() => row([(i+.42)*h,.42*flare+.3],[(i+.82)*h,.82*flare+.3],o,wide*.985,1.7,'lace'),2*C.length); } };
// The army's sign, the Shogun's drop of blood, on something that faces forwards.
const drop=(x, f, z, r, col='mark') => loft([[1,0],[.86,1.2]].map(([k,o]) => [[0,2.1*r],...Array.from({ length:9 },(_,i) => { const a=(25-i*28.75)*Math.PI/180; return [r*Math.cos(a),r*Math.sin(a)]; })].map(([a,b]) => [x+a*k,-(f+o),z+b*k])),col);

// ---------- the sword at his side ----------
// Where the katana is while it is in its scabbard: the hand's place on the hilt, which way the blade points from there, and which way its edge looks (upwards). The moves use it too.
const unit=v => { const l=Math.hypot(...v); return v.map(x => x/l); }, along=unit([.50,.80,-.27]), up=(() => { const d=along[2]; return unit([0,0,1].map((v,i) => v-along[i]*d)); })();
export const SAYA={ mouth:[15.5,-20.5,85.5], along, up, hilt:9.6 }; // hilt: how far the hand is from the mouth when the sword is all the way in
export const sori=y => -6.2*Math.max(0,(y-6)/76)**1.7; // the blade's curve: how far it bends back from its edge, y centimetres from the hand
const scabbard=() => { const o=SAYA.mouth.map((v,i) => v-along[i]*SAYA.hilt), side=[along[1]*up[2]-along[2]*up[1],along[2]*up[0]-along[0]*up[2],along[0]*up[1]-along[1]*up[0]];
  const cut=(y, w, d) => Array.from({ length:8 },(_,i) => { const a=(i+.5)/8*2*Math.PI, x=sori(y)+.2+Math.cos(a)*w, z=Math.sin(a)*d; return o.map((v,j) => v+along[j]*y+up[j]*x+side[j]*z); });
  const Y=[10,22,34,46,58,70,80]; for (let i=1;i<Y.length;i++) loft([cut(Y[i-1],4.1,2.7),cut(Y[i],4.1,2.7)],'saya'); loft([cut(9.4,4.7,3.3),cut(12.5,4.7,3.3)],'trim'); loft([cut(77,4.6,3.2),cut(85,4.3,2.9),cut(86.5,3,2)],'trim');
  for (const y of [18,21.6]) loft([cut(y,4.4,3),cut(y+1.3,5.4,4),cut(y+2.8,4.4,3)],'cord'); };

// ---------- the pieces ----------
export const LEGS=() => { both((s,k) => {
  part('thigh_'+s); limb(HIP(k),KNEE(k),[[-.14,11],[.05,13.4],[.55,14.2],[.92,12.6],[1.04,9.6]],['cloth','cloth','cloth','cloth2'],10); // wide trousers, gathered under the knee
  { const f=[-.02,-1,-.08]; board((c, a, o) => [HIP(k)[0]+k*2+c,-(11.5+o),60-a],2,9.5,9.4,.5,1.0); } // the plates over his thighs go along with them
  part('calf_'+s); limb(KNEE(k),FOOT(k),[[-.26,9.6],[-.05,12.4],[.16,11.8],[.26,9]],['cloth','cloth','cloth2'],10); limb(KNEE(k),FOOT(k),[[.2,9],[.36,10],[.74,8.8],[1.02,8]],'guard',10);
  for (const a of [-.62,0,.62]) { const p=(t, r) => { const b=KNEE(k), e=FOOT(k), x=b.map((v,i) => v+(e[i]-v)*t); return [x[0]+Math.sin(a)*r,x[1]-Math.cos(a)*r,x[2]]; }; limb(p(.24,9.2),p(.90,8.4),[[0,1.6],[.1,2.3],[.9,2.1],[1,1.4]],'guard2',6); } // splints on his shins
  for (const t of [.42,.78]) limb(KNEE(k),FOOT(k),[[t,10.3],[t+.02,11.4],[t+.07,11.4],[t+.09,10.2]],'cord',10);
  part('foot_'+s); blob([[8.2,8.4,3,1],[8.8,9,8,0],[8.4,8.4,14.5,-1]],'tabi',12.7*k,8);
  part('ball_'+s); blob([[10,14.8,0,5],[10.6,15.4,1.3,5],[10.6,15.4,3.2,5]],'straw',12.7*k,8); blob([[9.2,13.4,3,5],[8.8,12.6,7,5],[6.4,8.6,10.6,3]],'tabi',12.7*k,8); for (const q of [-1,1]) limb([12.7*k+q*9.4,-2,4],[12.7*k,-13,9.4],[[0,1.3],[1,1.3]],'straw',6); }); };
export const SKIRT=() => { part('pelvis'); blob([[15,12,64],[20.6,16.6,69],[21.6,17.6,80],[20.4,16.4,86]],'cloth2');
  // Five boards hang from his waist, so that his legs have room. The one on the left is behind the scabbard.
  for (const [yaw,r,w,n] of [[0,16.4,7.6,2],[62,20.6,8.6,2],[-62,20.6,8.6,2],[128,18.8,10,3],[-128,18.8,10,3]]) { const a=yaw*Math.PI/180, s=Math.sin(a), c=Math.cos(a); board((x, down, o) => { const R=r+o; return [s*R+c*x,-(c*R-s*x),82.5-down]; },n,7.2,w,.7,2.0); } };
export const SASH=() => { part('spine_01'); blob([[21.6,17.8,79],[23.2,19.4,80.6],[23.2,19.4,87],[21.6,17.8,88.6]],'sash',0,12); limb([-3,-20.5,84],[-3,-23,84],[[0,3.4],[.5,3.8],[1,2.6]],'sash',8); for (const [x,z,t] of [[-6.6,71,'sash'],[-.6,68,'sash']]) limb([-3.4,-21.6,83],[x,-23.4,z],[[0,1.8],[.5,2.9],[1,2.6]],t,6,.45); };
export const CUIRASS=({ mark=true }={}) => { part('spine_03'); hoops([[122,17,14.4,113.6],[115.4,22.8,18.6,106],[108,24.6,20.4,98],[100,24.4,20.2,89.6]]); if (mark) drop(0,21.6,106.4,3.7);
  part('spine_05'); blob([[18.6,15.4,115],[21,17.6,118.4],[18,15,122.4],[12.8,11.4,127]],['plate2','trim','cloth2'],0,12);
  both((s,k) => { limb([k*13,-15.5,113],[k*14.4,-2,125.4],[[0,3],[.2,3.6],[1,3.6]],'plate2',6); limb([k*13,-15.8,113.5],[k*13,-19.6,113],[[0,2],[.6,2.2],[1,1.4]],'cord',6); }); // the straps and their toggles
  part('neck_01'); blob([[8.4,8,118],[8.4,8,134]],'skin',0,8); };
export const SLEEVES=({ boards=true }={}) => both((s,k) => { const a=S(k), b=E(k), u=unit(b.map((v,i) => v-a[i])), n=[-u[2]*k,0,u[0]*k];
  part('clavicle_'+s); limb([10*k,0,118],a,[[0,8],[1.05,9.2]],'cloth2');
  part('upperarm_'+s); limb(a,b,[[-.16,7],[-.02,9.8],[.34,10.6],[.86,10],[1.04,7]],'cloth',10);
  if (boards) { board((c, d, o) => a.map((v,i) => v+u[i]*(d-5)+n[i]*(9.8+o)+[0,-c,0][i]),4,7.2,12,.5,.8); limb(a.map((v,i) => v+u[i]*-5.4+n[i]*10.6+[0,-11.5,0][i]),a.map((v,i) => v+u[i]*-5.4+n[i]*10.6+[0,11.5,0][i]),[[0,1.6],[.05,2.2],[.95,2.2],[1,1.6]],'trim',6); }
  part('lowerarm_'+s); limb(b,W(k),[[-.18,7.4],[-.02,9.6],[.3,9.2],[.62,7.6],[1.02,6.6]],'cloth',10); limb(b,W(k),[[.30,9.4],[.38,10.2],[.88,8.4],[.98,7.2]],['cord','guard','guard'],10); for (const o of [-3.4,0,3.4]) { const q=t => b.map((v,i) => v+(W(k)[i]-v)*t+n[i]*8.4+[0,-o,0][i]); limb(q(.42),q(.92),[[0,1.2],[.1,1.7],[.9,1.4],[1,1]],'guard2',6); }
  part('hand_'+s); limb(W(k),H(k),[[-.05,6.4],[.18,8.4],[.85,8.8],[1.12,6]],'skin'); limb([H(k)[0]-6.5*k,-6.5,79],[H(k)[0]-6.5*k,-10.4,75],[[0,3],[.6,3.4],[1,2]],'skin',6); limb(W(k).map((v,i) => v+n[i]*4),H(k).map((v,i) => v+n[i]*4.6),[[.1,5],[.3,6.4],[.7,6],[.9,3.6]],'guard2',8,1.1); });

// A place on his head: a degrees round it from his left (90 is straight ahead), h degrees up from its middle, r centimetres off the skin.
export const on=(a, h, r) => { const u=a*Math.PI/180, v=h*Math.PI/180, k=HEAD.r+r; return [k*Math.cos(v)*Math.cos(u),-k*Math.cos(v)*Math.sin(u),HEAD.z+1+k*Math.sin(v)]; };
// Crests for the front of the helmet. o: degrees up at which they stand.
export const CRESTS={
  blades:() => { for (const k of [-1,1]) { const P=[[2.2,176,1.6],[7.4,182,2.7],[11.4,190,2.5],[13.2,199,.4]], f=i => 23.6+i*.6; for (let i=1;i<P.length;i++) loft([P[i-1],P[i]].map(([x,z,w],j) => { const F=f(i-1+j); return [[k*(x-w),-F,z+w*.4],[k*(x+w),-F,z-w*.4],[k*(x+w),-F-1.8,z-w*.4],[k*(x-w),-F-1.8,z+w*.4]]; }),'trim'); } disc(0,23.4,174.6,4.4,4.4,2.6,'trim2',10); drop(0,25.8,173.6,1.7); }, // two short blades
  drop:() => { drop(0,23.6,176,4.4,'trim'); } };
export const HELMET=({ crest=CRESTS.blades, turned=true }={}) => { part('head'); const N=24, off=a => Math.abs(((a-90+540)%360)-180), low=a => off(a)<62?30:off(a)<84?30-24*(off(a)-62)/22:6;
  loft([[0,.3],[0,3.2],[.3,4],[.62,4.2],[.86,3.9],[1,3.4]].map(([u,r]) => Array.from({ length:N },(_,i) => { const a=(i+.5)/N*360, l=low(a); return on(a,l+(87-l)*u,r); })),['plate2','plate2','plate','plate','plate']);
  for (let i=0;i<12;i++) { const a=15+i*30, l=low(a)+5, h=u => l+(82-l)*u; for (const [x,y] of [[0,.34],[.34,.68],[.68,1]]) limb(on(a,h(x),4),on(a,h(y),x===.68?3.6:4),[[-.03,1.25],[1.03,1.05]],'rib',6); } // its ribs
  blob([[5.6,5.6,HEAD.z+26.2,0],[5.2,5.2,HEAD.z+28.6,0],[3,3,HEAD.z+30.4,0]],['trim','trim2'],0,10);
  { const at=(o, r, h) => on(90-o,h,r), B=[-66,-50,-34,-17,0,17,34,50,66], slab=o => { const k=1-Math.abs(o)/80; return [at(o,2,31),at(o,6+6.5*k,28.5),at(o,6+6.5*k,31.5),at(o,3,37)]; }; for (let i=1;i<B.length;i++) loft([slab(B[i-1]),slab(B[i])],'guard'); for (let i=1;i<B.length;i++) loft([B[i-1],B[i]].map(o => { const k=1-Math.abs(o)/80; return [at(o,5.6+6.5*k,28),at(o,7.4+6.5*k,28.2),at(o,7.4+6.5*k,31.6),at(o,5.6+6.5*k,32)]; }),'trim'); } // the brim with a gilded edge
  // the neck guard: three rows of plates that hang from behind one temple round to the other
  { const M=14, from=66, arc=(r, z) => Array.from({ length:M+1 },(_,i) => { const o=(from+i*(360-2*from)/M)*Math.PI/180; return [r*Math.sin(o),-r*Math.cos(o)*.98+.5,z]; });
    const band=(r0, z0, r1, z1, th, col) => { const A=arc(r0,z0), B=arc(r1,z1), C=arc(r1-th,z1), D=arc(r0-th,z0); for (let j=0;j<M;j++) loft([[A[j],A[j+1],D[j+1],D[j]],[B[j],B[j+1],C[j+1],C[j]]],typeof col==='function'?col(j):col); };
    for (let i=0;i<3;i++) { const z=HEAD.z+4.5-i*7, r=26.6+i*3; band(r+4.6,z-8,r,z,1.8,i%2?'plate2':'plate'); band(r+4.1,z-6,r+2.1,z-2.6,1.6,j => j%2?'lace2':'lace'); } }
  if (turned) for (const k of [-1,1]) { loft([[0,[24.5,-9,HEAD.z+13]],[1,[35,-14,HEAD.z+13.5]]].map(([u,[x,y,z]]) => [[k*x,y,z],[k*(x-.6),y-3,z],[k*(x-1.4),y-2.6-u,z-14],[k*(x-.8),y+.6-u,z-14]]),'plate2'); drop(k*29.6,14.3,HEAD.z+4.4,2.1,'trim'); } // the turned-out ends
  for (const k of [-1,1]) for (const [p,q] of [[[21.6,-7,150],[17.6,-14.4,139]],[[17.6,-14.4,139],[5,-19.6,131.6]]]) limb([k*p[0],p[1],p[2]],[k*q[0],q[1],q[2]],[[-.03,1.5],[1.03,1.5]],'cord',6); limb([-5,-20.4,131.4],[5,-20.4,131.4],[[0,1.6],[.3,2.6],[.7,2.6],[1,1.6]],'cord',6); for (const k of [-1,1]) limb([k*1.4,-21,131],[k*4,-21.6,123.6],[[0,1.1],[.7,1.5],[1,1.8]],'cord',6); // the cord under his chin
  crest?.(); };
// His head is the Scout's ball up to where the cap begins, with the Scout's eyes and mouth; brows and beard come on top.
const bare=P => { const n=P.c.indexOf('cap2'); return { ...P, v:P.v.slice(0,n*9), c:P.c.slice(0,n) }; };
export const FACE=SCOUT.filter(P => P.bone==='head').map(P => P.group==='body'?bare(P):{ ...P });
const STERN=() => { part('head'); for (const k of [-1,1]) { loft([[1.6,HEAD.mouth+5,1.5],[6.4,HEAD.mouth+4,1.6],[10,HEAD.mouth+.6,.7]].map(([x,z,w]) => { const f=Math.sqrt(HEAD.r**2-x*x-(z-HEAD.z)**2); return [[k*x,-f+1,z-w],[k*x,-f-2.2,z-w],[k*x,-f-2.2,z+w],[k*x,-f+1,z+w]]; }),'brow'); } limb([0,-20.4,136.4],[0,-20.6,130],[[0,2.6],[.5,3.2],[1,.8]],'brow',6,.6);
  part('head','brows'); for (const k of [-1,1]) loft([[2.4,HEAD.eyes+5.2,2.0],[8,HEAD.eyes+8.0,2.3],[15,HEAD.eyes+9.4,1.2]].map(([x,z,w]) => [[k*x,-17,z-w],[k*x,-25+x*.16,z-w],[k*x,-25+x*.16,z+w],[k*x,-17,z+w]]),'brow'); };
// Where two pieces of a strip meet, both have a lid in the same place. Without those the dark outline runs on from one to the next.
export const clean=P => { const seen=new Map(), n=P.c.length, key=i => [0,3,6].map(j => P.v.slice(i*9+j,i*9+j+3).map(v => Math.round(v*20)).join()).sort().join('|'), gone=new Set(); for (let i=0;i<n;i++) { const k=key(i), o=seen.get(k); if (o!==undefined) { gone.add(o); gone.add(i); seen.delete(k); } else seen.set(k,i); } return { ...P, v:P.v.filter((_,i) => !gone.has(Math.floor(i/9))), c:P.c.filter((_,i) => !gone.has(i)) }; };
// A whole soldier. crest: one of CRESTS, a function that draws another, or null. saya: with a scabbard at his left hip. boards: with shoulder boards. face: draws his brows and beard. more: draws whatever else he wears.
export const soldier=({ crest, saya=true, boards=true, helmet=true, face=STERN, more }={}) => [...FACE,...drawn(() => { LEGS(); SKIRT(); if (saya) scabbard(); SASH(); CUIRASS(); SLEEVES({ boards }); if (helmet) HELMET({ crest }); face?.(); more?.(); }).map(clean)];
// How open the eyes, how wide, how open the mouth, and gritted teeth instead, for each face (view.js, express).
export const MOODS={ focus:[.66,1,.3,0], shout:[.95,1,1.7,0], strain:[.5,1,0,1], smirk:[.5,1,.35,0], happy:[.6,1,.5,0] };

// ---------- the katana ----------
// y runs from the right hand to the tip, x towards the edge, in centimetres. hit: from, to and how far to the side the part that strikes is.
export const STEEL={ ...PAINT, steel:'#B4BECC', edge:'#F1F5FA', wrap:'#2A3150', wrap2:'#EADFC4' };
const [katana]=drawn(() => { part('samurai'); const around=(y, w, d, n=8) => Array.from({ length:n },(_,i) => { const a=(i+.5)/n*2*Math.PI; return [Math.cos(a)*w,y,Math.sin(a)*d]; });
  loft([around(-25,2.4,1.9),around(-24,3.2,2.5),around(-21,3.1,2.4)],'trim'); for (let i=0;i<7;i++) loft([around(-21.4+i*4,2.7,2.1),around(-19.4+i*4,3.1,2.4),around(-17.4+i*4,2.7,2.1)],i%2?'wrap2':'wrap'); loft([around(6,6,5.2,10),around(6.4,6.8,6,10),around(8,6.8,6,10),around(8.4,6,5.2,10)],'trim'); loft([around(8,3.3,1.7),around(11,3.1,1.6)],'trim2');
  const Y=[10,22,34,46,58,68,74,79,81.5], W=y => y<74?1:Math.max(.04,1-((y-74)/7.6)**1.5), T=y => 1.05*(1-.25*y/80)*(y>78?.35:1), at=y => { const s=sori(y), e=s+3*(y<74?1:W(y)*1.6-.6), b=s-2.4, m=Math.max(b+.05,Math.min(e-.02,s+.7)); return { e:Math.max(e,b+.1), b, m, t:T(y) }; };
  for (let i=1;i<Y.length;i++) { const cut=(y, half) => { const { e, b, m, t }=at(y); return half?[[e,y,0],[m,y,t],[m,y,-t]]:[[m,y,t],[b,y,t*.8],[b,y,-t*.8],[m,y,-t]]; }; loft([cut(Y[i-1],1),cut(Y[i],1)],'edge'); loft([cut(Y[i-1],0),cut(Y[i],0)],'steel'); } });
export const KATANA={ name:'Katana', base:12, hit:[12,81,0], tip:81, butt:-25, part:clean(katana) };
