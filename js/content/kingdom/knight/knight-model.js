// The Knight's body, his sword and his shield as flat triangles, at a fighter's size and on the fighters' own skeleton (pose.js). A foot soldier of Sir Brightmane's:
// his steel, gold and blue and his rising sun, under a helmet with cheek plates and a plume that sweeps back. Our own design. Real centimetres in the resting pose: x to his
// left, y backwards, z up, as in scout-model.js. No drawing here, so that both games can use it.
import { PARTS as SCOUT, HEAD as BALL, kit } from '../../isle/scout/scout-model.js';
import { PAINT as ARMY } from '../brightmane/brightmane-model.js';
const { part, parts, loft, ring, blob, box, limb, disc, drawn }=kit;
export const PAINT={ skin:ARMY.skin, cheek:ARMY.cheek, white:ARMY.white, ink:ARMY.ink, plate:ARMY.plate, plate2:ARMY.plate2, plate3:'#6F7B94', gold:ARMY.gold, gold2:ARMY.gold2, cloth:ARMY.cloth, cloth2:ARMY.cloth2, leather:ARMY.leather, plume:'#D9AC55', plume2:'#C2923F', plume3:'#E6C173', brow:'#7A4B2C', tongue:'#E5533D' };
export const HEAD=BALL;

const S=k => [22.3*k,0,119.8], E=k => [45.1*k,0,99.2], W=k => [66.4*k,0,80.1], H=k => [76.6*k,0,70.9], HIP=k => [10.6*k,0,70], KNEE=k => [11.7*k,-1,40.3], FOOT=k => [12.7*k,0,11.7], both=make => { for (const [s,k] of [['l',1],['r',-1]]) make(s,k); };
// The army's sign, a rising sun: half a disc and five rays, on something flat that faces forwards. r: how wide.
const sun=(x, f, z, r) => { loft([[1,0],[.9,1]].map(([k,o]) => Array.from({ length:9 },(_,i) => { const a=i/8*Math.PI; return [x+Math.cos(a)*r*.5*k,-(f+o),z+Math.sin(a)*r*.5*k]; })),'gold');
  for (let i=0;i<5;i++) { const a=(i+.5)/5*Math.PI, c=Math.cos(a), s=Math.sin(a), at=(u,w,o) => [x+c*u*r-s*w*r,-(f+o),z+s*u*r+c*w*r]; loft([0,1].map(o => [at(.64,.10,o),at(1,.05,o),at(1,-.05,o),at(.64,-.10,o)]),'gold'); } loft([0,1].map(o => [[x-r,-(f+o),z-.10*r],[x+r,-(f+o),z-.10*r],[x+r,-(f+o),z-.26*r],[x-r,-(f+o),z-.26*r]]),'gold'); };

const body=drawn(() => {
  // ---------- body: a rounded breastplate with a blue tabard over it ----------
  part('pelvis'); blob([[16,13,64],[21,17,69],[22.4,18.4,79],[21,17,85]],'plate3');
  for (const k of [-1,1]) { limb([13*k,-1,83],[22.5*k,-1,63],[[0,13],[.5,14.4],[1,12.6]],'plate',6,.86); limb([19.2*k,-1,69],[22.6*k,-1,61.5],[[0,14],[.3,15.2],[1,13.6]],'plate2',6,.86); } // plates over his hips
  { // The tabard hangs down to his knees, in front and behind.
    const flap=(f, dir, cols) => loft([[86,11.5,0],[70,12.5,2.2],[54,14,4.6],[47,14.2,5.4]].map(([z,w,o]) => [[-w,-(f+dir*o),z],[w,-(f+dir*o),z],[w,-(f+dir*(o+2)),z],[-w,-(f+dir*(o+2)),z]]),cols);
    flap(17.6,1,['cloth','cloth','gold']); flap(-17.6,-1,['cloth2','cloth2','gold']); }
  part('spine_01'); blob([[22,18,80],[24,20,82],[24,20,88],[22,18,90]],'leather'); disc(0,19.6,85,5.6,5.2,2.6,'gold',8); disc(0,21.8,85,2.6,2.4,1.2,'gold2',6);
  part('spine_03'); blob([[20.6,16.6,86],[23.6,19,91],[26,21.4,104],[24.6,19.4,114],[17,14,122]],['plate2','plate','plate','plate']);
  loft([[87.5,11.8,19.2],[97,13,21.6],[107,13.4,22.2],[116,12.4,19.4]].map(([z,w,f]) => [[-w,-(f-3.4),z],[-w*.5,-(f+.9),z],[w*.5,-(f+.9),z],[w,-(f-3.4),z],[w,-(f-6),z],[-w,-(f-6),z]]),'cloth'); loft([[87.5,-18.6],[104,-21.6],[116,-19]].map(([z,f]) => [[-12.6,-(f+3),z],[12.6,-(f+3),z],[12.6,-(f-1),z],[-12.6,-(f-1),z]]),'cloth2');
  sun(0,22.9,100.6,8.6);
  part('spine_05'); blob([[19,15.6,114],[21.6,18,117.5],[18.4,15.4,122],[13,11.6,127.5]],['gold2','gold','plate2']);
  part('neck_01'); blob([[9.6,9.2,118],[9.6,9.2,134]],'plate3',0,8);
  both((s,k) => {
    // Big round shoulders with a gold rim, two plates deep.
    part('clavicle_'+s); limb([12*k,0,118],S(k),[[0,8],[1.1,9.6]],'plate2');
    part('upperarm_'+s); limb(S(k),E(k),[[-.10,7.4],[.2,8.4],[1.06,7]],'cloth2'); limb(S(k),E(k),[[.16,15],[.34,15.2],[.52,13.4],[.56,11.4]],['plate2','plate2','gold2'],10); limb(S(k),E(k),[[-.52,5.4],[-.42,11.4],[-.18,16],[.10,17.6],[.18,18.4],[.26,18],[.27,15]],['plate','plate','plate','gold','gold','gold2'],10);
    // Gauntlets with a wide cuff.
    part('lowerarm_'+s); limb(E(k),W(k),[[-.18,7.6],[-.02,9.8],[.14,9.4],[.2,7.8]],'plate2'); limb(E(k),W(k),[[.12,7],[.40,7.2],[1.02,6.8]],'cloth2'); limb(E(k),W(k),[[.36,10.4],[.42,11.2],[.52,10.6],[.94,8.2],[1.0,7.6]],['gold','gold','plate','plate']);
    part('hand_'+s); limb(W(k),H(k),[[-.05,6.8],[.18,8.8],[.85,9.2],[1.12,6.6]],'plate2'); limb([H(k)[0]-6.5*k,-6.7,79],[H(k)[0]-6.5*k,-10.8,75],[[0,3.2],[.6,3.6],[1,2.1]],'plate',6);
    // Legs in steel: a thigh plate, a gold knee, a greave and a broad shoe.
    part('thigh_'+s); limb(HIP(k),KNEE(k),[[-.12,10],[.05,12],[.6,11.4],[1.06,8.6]],'cloth2'); limb(HIP(k),KNEE(k),[[.36,12.4],[.44,13.2],[.76,12],[.84,10.6]],'plate');
    part('calf_'+s); limb(KNEE(k),FOOT(k),[[-.24,8],[-.12,11.6],[.06,12.4],[.20,11],[.26,9.4]],['gold','gold','gold2','gold2']); limb(KNEE(k),FOOT(k),[[.18,9.8],[.36,11.4],[.7,10.4],[1.02,9.6]],['plate','plate','plate2']);
    part('foot_'+s); blob([[9.6,9.8,2.6,1],[10.2,10.4,8,0],[9.8,9.8,15,-1]],'plate2',12.7*k,8); part('ball_'+s); blob([[10.4,14.6,0,5],[10.9,15.2,1.2,5],[10.9,15.2,3,5]],'ink',12.7*k,8); blob([[10.4,14.4,2.8,5],[10,13.4,7.4,5],[7,8.6,11.6,3]],['plate','plate2'],12.7*k,8); });
  // ---------- the helmet ----------
  // A shell that follows his round head: open in front of the face, down over the ears, lowest at the neck. h and a in degrees: up from the middle of the head, and round it from his left.
  part('head'); const on=(a, h, r) => { const u=a*Math.PI/180, v=h*Math.PI/180, k=HEAD.r+r; return [k*Math.cos(v)*Math.cos(u),-k*Math.cos(v)*Math.sin(u),HEAD.z+1+k*Math.sin(v)]; };
  const smooth=x => { x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); }, N=32, open=a => { const off=Math.abs(((a-90+540)%360)-180); return 30-72*smooth((off-46)/16)+(off>100?-8*smooth((off-100)/50):0); }; // off: degrees away from straight ahead
  const round=(rows, col) => loft(rows.map(([u,r]) => Array.from({ length:N },(_,i) => { const a=(i+.5)/N*360, lo=open(a); return on(a,lo+(88-lo)*u,r); })),col);
  round([[0,.2],[0,3.0],[.25,3.2],[.55,3.4],[.8,3.4],[1,3.2]],['plate2','plate','plate','plate','plate']);
  const off=a => Math.abs(((a-90+540)%360)-180), dot=(p, q, r, col='plate') => limb(p,q,[[0,r],[.7,r],[1,r*.6]],col,6);
  for (let i=0;i<N;i++) { const a=[i+.5,i+1.5].map(x => x/N*360); if (Math.min(...a.map(off))>74) loft(a.map(x => [on(x,open(x)-3,1),on(x,open(x)-3,5.6),on(x,open(x)+5,5.8),on(x,open(x)+5,1)]),'gold'); } // a gold rim round the neck
  // a gold band over the brow that dips to a point in the middle, and rivets above it
  { const dip=o => 27-5*Math.max(0,1-Math.abs(o)/16), at=o => [on(90-o,dip(o),2),on(90-o,dip(o),7),on(90-o,dip(o)+8,7),on(90-o,dip(o)+8,2)], B=[-76,-60,-45,-30,-15,0,15,30,45,60,76]; for (let i=1;i<B.length;i++) loft([at(B[i-1]),at(B[i])],'gold'); for (const o of [-60,-36,-12,12,36,60]) dot(on(90-o,45,2.6),on(90-o,45,5),1.7,'plate2'); }
  // Two cheek plates that nearly meet in front of his mouth, with a slit between them. They hang from the brow at the sides, leave the eyes free and run down to a point at his chin.
  for (const k of [-1,1]) { const C=[4,16,28,40,50,60,72], top=[-19,-18,-15,-6,12,27,27], low=[-60,-56,-52,-49,-47,-45,-43], a=i => 90-k*C[i], slab=(i, u0, u1, r, col) => { const p=i => { const h=u => top[i]+(low[i]-top[i])*u, far=u => 4.4+4.2*u+r; return [on(a(i),h(u0),far(u0)),on(a(i),h((u0+u1)/2),far((u0+u1)/2)),on(a(i),h(u1),far(u1)),on(a(i),h(u1),1.5),on(a(i),h(u0),1.5)]; }; loft([p(i),p(i+1)],col); };
    for (let i=0;i<C.length-1;i++) { slab(i,.06,.94,0,'plate2'); slab(i,-.02,.13,1.3,'gold'); slab(i,.87,1.02,1.3,'gold'); } // gold along the top and the bottom
    { const edge=o => [0,.5,1].map(u => { const h=-19-41*u; return [on(90-k*o,h,4.4+4.2*u+1.6),on(90-k*o,h,1.5)]; }), A=edge(3), Z=edge(8); for (const i of [0,1]) loft([[A[i][0],A[i+1][0],A[i+1][1],A[i][1]],[Z[i][0],Z[i+1][0],Z[i+1][1],Z[i][1]]],'gold'); } // and beside the slit
    for (const i of [1,2,3,4]) { const h=top[i]+(low[i]-top[i])*.76; dot(on(a(i),h,6),on(a(i),h,9.6),1.4,'plate'); } }
  for (const k of [-1,1]) limb([k*24,1,HEAD.z+8],[k*31,1,HEAD.z+8],[[0,4],[.6,4],[1,1.6]],'plate',8); // a stud at each hinge
  // The plume: one smooth brush that leaves a gold socket at the back of the crown at a slant, widens as it rises, and bends over backwards into a drooping tip.
  limb([0,5,172],[0,11,182],[[0,6.4],[.45,4.6],[.55,5.4],[.9,5.4],[1,4.2]],'gold',10);
  { const K=[[9,179,2.8,2.8],[14,185,4,4.4],[21,190.5,5.8,6.8],[29,193.5,7.2,8.4],[37,192,7,8],[43.5,185.5,4.8,5.4],[47,176.5,.4,.4]], M=18, n=14, STREAK=['plume','plume3','plume','plume2','plume','plume3','plume2']; // how far back, how high, half as wide and half as thick
    const at=t => { const x=Math.min(K.length-1.0001,Math.max(0,t)), i=Math.floor(x), u=x-i, p=k => K[Math.min(K.length-1,Math.max(0,k))]; return K[0].map((_,c) => { const [a,b,d,e]=[p(i-1)[c],p(i)[c],p(i+1)[c],p(i+2)[c]]; return b+.5*u*(d-a+u*(2*a-5*b+4*d-e+u*(3*(b-d)+e-a))); }); };
    const slice=i => { const t=i/M*(K.length-1), [y,z,w,d]=at(t), a=at(t-.05), b=at(t+.05), l=Math.hypot(b[0]-a[0],b[1]-a[1]), u=(b[0]-a[0])/l, v=(b[1]-a[1])/l; return Array.from({ length:n },(_,k) => { const g=(k+.5)/n*2*Math.PI, q=Math.sin(g)*Math.max(.3,d); return [Math.cos(g)*Math.max(.3,w),y-v*q,z+u*q]; }); };
    for (let i=0;i<M;i++) { const c=parts.at(-1).c, from=c.length; loft([slice(i),slice(i+1)],'plume'); for (let k=0;k<n*2;k++) c[from+k]=STREAK[(k>>1)%7]; } } // the streaks run along it like feathers
  // ---------- the face ----------
  part('head','brows'); for (const k of [-1,1]) loft([[3.4,HEAD.eyes+7.0],[13,HEAD.eyes+9.6]].map(([x,z]) => [[k*x,-18,z],[k*x,-24.4,z],[k*x,-24.4,z+3],[k*x,-18,z+3]]),'brow');
});
// Where two pieces of a strip meet, both have a lid in the same place. Without those the dark outline runs on from one to the next.
for (const P of body) { const seen=new Map(), n=P.c.length, key=i => [0,3,6].map(j => P.v.slice(i*9+j,i*9+j+3).map(v => Math.round(v*20)).join()).sort().join('|'), gone=new Set(); for (let i=0;i<n;i++) { const k=key(i), o=seen.get(k); if (o!==undefined) { gone.add(o); gone.add(i); seen.delete(k); } else seen.set(k,i); }
  P.v=P.v.filter((_,i) => !gone.has(Math.floor(i/9))); P.c=P.c.filter((_,i) => !gone.has(i)); }
// His head is the Scout's ball with its rosy cheeks, up to where the cap begins, and so are his eyes and his mouth.
const bare=P => { const n=P.c.indexOf('cap2'); return { ...P, v:P.v.slice(0,n*9), c:P.c.slice(0,n) }; };
export const PARTS=[...SCOUT.filter(P => P.bone==='head').map(P => P.group==='body'?bare(P):{ ...P }),...body];
// How open the eyes, how wide, how open the mouth, and gritted teeth instead, for each face (view.js, express).
export const MOODS={ focus:[.85,1,.35,0], shout:[1,1,1.8,0], strain:[.62,1,0,1], smirk:[.8,1,.8,0] };

// ---------- the sword and the shield ----------
// y runs from the right hand to the tip, x towards the leading side, in centimetres. hit: from, to and how far to the side the part that strikes is.
export const STEEL={ ...PAINT, steel:'#C9D1DF', edge:'#F3F6FB', wrap:ARMY.cloth2 };
const around=(y, w, d=w, n=6) => Array.from({ length:n },(_,i) => { const a=(i+.5)/n*2*Math.PI; return [Math.cos(a)*w,y,Math.sin(a)*d]; });
const [sword,shield]=drawn(() => {
  // A broad, straight soldier's sword for one hand.
  part('knight'); loft([around(-17.5,2),around(-16,3.6),around(-13,3.6),around(-11.5,2)],'gold'); loft([around(-12,2.2),around(8,2.3)],'wrap'); for (const y of [-8,-2,4]) loft([around(y-1,2.5),around(y,2.8),around(y+1,2.5)],'gold2');
  loft([[-13,10.6,2.2],[-6,8.2,2.8],[6,8.2,2.8],[13,10.6,2.2]].map(([x,y,w]) => [[x,y-1.8,w],[x,y+2,w],[x,y+2,-w],[x,y-1.8,-w]]),'gold');
  for (const k of [-1,1]) loft([[9.5,5.4,1.7],[62,4.6,1.4],[73,3.4,1.1],[80,.3,.2]].map(([y,w,d]) => [[0,y,d],[k*w*.62,y,d*.8],[k*w,y,0],[k*w*.62,y,-d*.8],[0,y,-d]]),k>0?'edge':'steel');
  loft([[12,1.1],[50,.7]].map(([y,w]) => [[w,y,1.9],[w,y,-1.9],[-w,y,-1.9],[-w,y,1.9]]),'plate2');
  // The shield lies in his left hand like a second weapon: y is up along it and x points to its front. A broad one that ends in a point.
  part('shield'); const OUT=[[0,-37],[11,-27],[19,-13],[22,4],[21.5,22],[11,25.5],[0,27],[-11,25.5],[-21.5,22],[-22,4],[-19,-13],[-11,-27]], C=-1, bend=z => -.012*z*z, slice=(k, x) => OUT.map(([z,y]) => [x+bend(z*k),C+(y-C)*k,z*k]);
  loft([slice(.97,3.2),slice(1,4.2),slice(1,6.6),slice(.95,7.6)],['leather','gold','gold']); loft([slice(.86,6.6),slice(.85,8.4),slice(.5,10.2)],'cloth'); limb([0,-7,0],[0,7,0],[[0,1.8],[1,1.8]],'leather',6); for (const y of [-8,8]) limb([-.6,y,0],[5,y,0],[[0,1.8],[1,1.8]],'leather',6);
  // the sun on it, bigger than on his chest
  { const F=10.0, R=13, z0=-1.5, at=(z, y, o) => [F+o+(Math.hypot(z,y)>6?-.045*(Math.hypot(z,y)-6)**1.25:0),z0+y,z]; loft([[1,0],[1,1.6],[.8,2.6]].map(([k,o]) => Array.from({ length:9 },(_,i) => { const a=i/8*Math.PI; return at(Math.cos(a)*6.6*k,Math.sin(a)*6.6*k,o); })),'gold');
    for (let i=0;i<5;i++) { const a=(i+.5)/5*Math.PI, c=Math.cos(a), s=Math.sin(a), p=(u,w,o) => at(c*u-s*w,s*u+c*w,o); loft([-1.4,1.2].map(o => [p(8.4,1.7,o),p(R,.8,o),p(R,-.8,o),p(8.4,-1.7,o)]),'gold'); } loft([-1.4,1.2].map(o => [at(-R,-1.8,o),at(R,-1.8,o),at(R*.86,-4.6,o),at(-R*.86,-4.6,o)]),'gold'); }
});
export const SWORD={ name:'Sword and shield', base:12, hit:[12,80,0], tip:80, butt:-17, part:sword, left:shield };
