// The Hatamoto's body, his standard and his sword as flat triangles, at a fighter's size and on the fighters' own skeleton (pose.js). One of the Shogun's own bannermen: cream
// armour laced with red over blue-green cloth, a dark blue helmet with gold rivets and two golden blades on the brow, a red half mask, and a tall blue flag with a demon's face on
// his back. Our own design, after a picture from Clarence. Real centimetres in the resting pose: x to his left, y backwards, z up, as in scout-model.js. No drawing here.
import { PARTS as SCOUT, HEAD as BALL, kit } from '../../isle/scout/scout-model.js';
const { part, parts, loft, ring, blob, box, limb, disc, drawn }=kit;
export const PAINT={ skin:'#EDB98A', cheek:'#E69A78', white:'#FFFDF6', ink:'#2B2636', scale:'#F6E3AE', scale2:'#E2C486', rim:'#D9973A', lace:'#CF4335', cloth:'#2E8C86', cloth2:'#1F6467', bowl:'#35507F', bowl2:'#263A60', gold:'#F6C445', gold2:'#C98F2B',
  mask:'#C23A2C', mask2:'#8E2620', hair:'#F4F1E8', sash:'#F7F3EA', sash2:'#D5CDBB', sheath:'#C93B2E', guard:'#5A4632', pole:'#4A3527', flag:'#2F7CC6', flag2:'#1F5C9B', demon:'#D8432F', demon2:'#A62C22', tabi:'#3D74B8', straw:'#D9B566', tongue:'#E5533D' };
export const HEAD=BALL;

const S=k => [22.3*k,0,119.8], E=k => [45.1*k,0,99.2], W=k => [66.4*k,0,80.1], H=k => [76.6*k,0,70.9], HIP=k => [10.6*k,0,70], KNEE=k => [11.7*k,-1,40.3], FOOT=k => [12.7*k,0,11.7], both=make => { for (const [s,k] of [['l',1],['r',-1]]) make(s,k); };
// One row of scales between two sets of corners: cream, with a gold lower edge. a, b: the upper and the lower edge, each a line of points; out: how thick.
const lerp=(a, b, k) => a.map((v,i) => v+(b[i]-v)*k);
// Plates that hang from a line on his hips or shoulders. top, low: [left end, right end] of the upper and the lower edge, n: which way is out, rows: how many. Each row lies a little over the next one.
const hang=(top, low, n, rows, thick=2.6) => { for (let i=0;i<rows;i++) { const at=k => [0,1].map(j => lerp(top[j],low[j],k)), shift=(p, o) => p.map((v,j) => v+n[j]*o), slab=(k, o) => { const [p,q]=at(k); return [shift(p,o),shift(q,o),shift(q,o-thick),shift(p,o-thick)]; };
  const a=i/rows, b=(i+1.12)/rows; loft([slab(a,0),slab(a+(b-a)*.72,1.0)],'scale'); loft([slab(a+(b-a)*.70,1.2),slab(b,1.6)],i===rows-1?'rim':'scale2');
  const [p,q]=at(a+(b-a)*.35), w=.055; for (const u of [.2,.5,.8]) { const c=lerp(p,q,u), d=lerp(...at(a+(b-a)*.72),u), s=lerp(p,q,u+w).map((v,j) => v-c[j]); loft([.2,1.7].map(o => [shift(c,o),shift(lerp(c,s.map((v,j) => c[j]+v),1),o),shift(d.map((v,j) => v+s[j]),o+.8),shift(d,o+.8)]),'lace'); } } };

// Where two pieces of a strip meet, both have a lid in the same place. Without those the dark outline runs on from one to the next.
const pick=(P, ok) => ({ ...P, v:P.v.filter((_,i) => ok(i/9|0)), c:P.c.filter((_,i) => ok(i)) });
const clean=P => { const seen=new Map(), gone=new Set(); P.c.forEach((_,i) => { const k=[0,3,6].map(j => P.v.slice(i*9+j,i*9+j+3).map(v => Math.round(v*20)).join()).sort().join('|'), o=seen.get(k); if (o===undefined) seen.set(k,i); else { gone.add(o).add(i); seen.delete(k); } }); return pick(P,i => !gone.has(i)); };
const body=drawn(() => {
  part('pelvis'); blob([[15,12.4,64],[20.4,16.4,69],[21.6,17.4,79],[20.4,16.6,85]],'cloth2');
  // seven hanging plates round the hips, wide enough apart for his legs
  for (const a of [0,50,102,154,206,258,310]) { const u=a*Math.PI/180, c=Math.cos(u), s=Math.sin(u), out=[s,-c,0], side=[c,s,0], at=(r, w, z) => [s*r*1.06+side[0]*w,-c*r*.92+side[1]*w,z], w=a?8.6:8.2; hang([at(19.6,-w,83),at(19.6,w,83)],[at(28.5,-w-1.6,55),at(28.5,w+1.6,55)],out,3); }
  // the white sash with its knot, and both swords' scabbards through it on his left, edge up
  part('spine_01'); blob([[21.4,17.4,79],[23.8,19.6,81],[23.8,19.6,87],[21.6,17.6,89]],['sash2','sash','sash2']); box(3,20.4,84,4.6,2.6,3.4,'sash'); limb([1,-21,83],[-4,-24,70],[[0,1.6],[.5,3],[1,3.4]],'sash',6,.4); limb([5,-21,83],[9,-24,72],[[0,1.6],[.5,2.8],[1,3.2]],'sash2',6,.4);
  { const a=[21,-20,89], b=[36,46,72]; limb(a,b,[[0,2.9],[.94,2.7],[1,1.6]],'sheath',8,.62); limb(a,b,[[-.02,3.5],[.03,3.5]],'gold',8,.7); for (const k of [.28,.32,.62]) limb(a,b,[[k,3.4],[k+.025,3.4]],'gold',8,.7); limb(a,b,[[.955,3.2],[1.01,2.4]],'gold2',8,.7); }
  { const a=[17,-24,86], b=[30,16,78]; limb(a,b,[[0,2.3],[.95,2.1],[1,1.3]],'cloth2',8,.6); limb(a,b,[[-.36,2.1],[-.04,2.1]],'sash',6,.7); limb(a,b,[[-.06,3.6],[-.02,3.6]],'gold',8,.7); limb(a,b,[[-.40,2.5],[-.36,2.5]],'gold2',6,.7); }
  // ---------- the cuirass: rows of scales, laced with red ----------
  part('spine_03'); [[86,22.6,18.4],[93.5,24.2,19.8],[101,25.4,20.8],[108.5,25,20.4]].forEach(([z,w,d],i) => { blob([[w-1.2,d-1.2,z-.6],[w+1,d+1,z],[w+.2,d+.2,z+6.4],[w-2,d-2,z+8]],['scale2','scale','scale2'],0,12); for (const f of [1,-1]) for (const x of [-13.5,-8.1,-2.7,2.7,8.1,13.5]) if (i<3) box(x,f*(d+.5-Math.abs(x)*.045),z+4.4,.9,.9,2.7,'lace',.1); });
  loft([[112,9.6,20.6],[118.5,8.2,18.6]].map(([z,w,f]) => [[-w,-f-1.6,z],[w,-f-1.6,z],[w,-f+4,z],[-w,-f+4,z]]),'bowl'); loft([[111,10.6,20.8],[112.8,10.6,20.8]].map(([z,w,f]) => [[-w,-f-2,z],[w,-f-2,z],[w,-f+4,z],[-w,-f+4,z]]),'gold');
  part('spine_05'); blob([[20,16.4,114],[21.4,17.6,117],[18,15,121.5],[12.4,11.4,126.5]],['lace','cloth','cloth2'],0,12);
  // The great red bow on his back, and the wooden holder for the standard above it.
  for (const k of [-1,1]) { limb([0,22.5,111],[12*k,24.5,115.5],[[0,1.6],[.55,4.0],[1,1.2]],'lace',6,.45); limb([0,22.5,110],[9*k,24.5,98],[[0,1.4],[.8,2.4],[1,3.0]],'lace',6,.45); } box(0,-23.6,111,2.8,2.2,2.8,'mask2');
  box(-5,-23,118,4.4,4.2,3.2,'pole'); limb([-5,25,90],[-5,25,121],[[0,2.6],[1,2.6]],'guard',8);
  // ---------- the pole, a little to his right, with a tuft on top ----------
  limb([-5,25,112],[-5,27,262],[[0,1.7],[1,1.4]],'pole',8); limb([-5,27,260],[-5,27,267],[[0,2.4],[.5,3.1],[1,1.6]],'gold',8); blob([[2.4,2.4,266],[5.6,5.6,270],[4.8,4.8,275],[.8,.8,281]].map(([w,d,z]) => [w,d,z,-27]),['sash2','sash','sash'],-5,8);
  for (const z of [251,230,209]) limb([-5,27,z],[-5,27,z+2.4],[[0,2.4],[1,2.4]],'gold2',8);
  part('neck_01'); blob([[9,8.6,118],[9,8.6,134]],'cloth2',0,8);
  both((s,k) => {
    part('clavicle_'+s); limb([11*k,0,118.5],S(k),[[0,7.4],[1.05,8.8]],'cloth');
    // the big square shoulder plates hang on the outside of the arm
    part('upperarm_'+s); limb(S(k),E(k),[[-.12,7.2],[.2,8.8],[.7,8.4],[1.06,7]],['cloth','cloth','cloth2']); { const u=[Math.sin(48*Math.PI/180)*k,0,-Math.cos(48*Math.PI/180)], n=[Math.cos(48*Math.PI/180)*k,0,Math.sin(48*Math.PI/180)], at=(d, y, o) => S(k).map((v,j) => v+u[j]*d+n[j]*o+(j===1?y:0)); hang([at(-7,-12.4,10.4),at(-7,12.4,10.4)],[at(24.5,-14.6,14),at(24.5,14.6,14)],n,4); limb(at(-7.4,-12.6,10.6),at(-7.4,12.6,10.6),[[0,2.1],[1,2.1]],'gold',6); }
    // sleeves of cloth with dark splints, gloves with a plate
    part('lowerarm_'+s); limb(E(k),W(k),[[-.14,6.8],[.1,8.4],[.7,7.8],[1.02,6.6]],['cloth','cloth','cloth2']); for (const y of [-5.4,0,5.4]) limb([E(k)[0]+4.6*k,y,E(k)[2]+4.9],[W(k)[0]-.5*k+3.9*k,y*.86,W(k)[2]+5.2],[[.02,1.7],[.98,1.5]],'bowl2',6,1.1); limb(E(k),W(k),[[.78,8.6],[.92,8.4]],'gold',8);
    part('hand_'+s); limb(W(k),H(k),[[-.05,6.4],[.18,8.4],[.85,8.8],[1.12,6]],['bowl2','skin','skin']); limb([H(k)[0]-6.5*k,-6.5,79],[H(k)[0]-6.5*k,-10.4,75],[[0,3],[.6,3.4],[1,2]],'skin',6);
    part('thigh_'+s); limb(HIP(k),KNEE(k),[[-.10,9.8],[.05,11.8],[.7,11.8],[1.04,8.8]],['cloth','cloth','cloth2']); { const f=(x, z, o) => [11.2*k+x,-(11+o),z]; hang([f(-8,60,0),f(8,60,0)],[f(-7.6,44,1),f(7.6,44,1)],[0,-1,0],2,2.4); }
    part('calf_'+s); limb(KNEE(k),FOOT(k),[[-.20,7.4],[-.06,9.6],[.14,9.8],[.24,8.4]],'gold2'); limb(KNEE(k),FOOT(k),[[.14,9],[.36,10],[.8,8.8],[1,8]],'bowl2'); for (const x of [-4.4,0,4.4]) limb([12*k+x,-8.6,35],[12.5*k+x*.86,-8,16],[[0,1.7],[1,1.5]],'gold',6); limb(KNEE(k),FOOT(k),[[.86,9],[.96,9]],'sash',8);
    part('foot_'+s); blob([[8.4,8.6,3,1],[8.8,9,8,0],[8.4,8.4,14.5,-1]],'tabi',12.7*k,8); part('ball_'+s); blob([[10,14.4,0,5],[10.6,15,1.2,5],[10.6,15,3,5]],'straw',12.7*k,8); blob([[9.4,13.6,2.8,5],[9.2,13,6.5,5],[6.6,9,10.5,3]],'tabi',12.7*k,8); limb([12.7*k-9,-7,7],[12.7*k+9,-7,7],[[0,1.6],[.3,4.4],[.7,4.4],[1,1.6]],'straw',6,.5); });
  // ---------- the helmet ----------
  part('head'); const on=(o, h, r) => { const u=(90-o)*Math.PI/180, v=h*Math.PI/180, k=HEAD.r+r; return [k*Math.cos(v)*Math.cos(u),-k*Math.cos(v)*Math.sin(u),HEAD.z+1+k*Math.sin(v)]; }; // o: degrees from straight ahead to his left, h: degrees up
  const N=16, span=(h, r) => Array.from({ length:N },(_,i) => on((i+.5)/N*360,h,r)); loft([span(22,1),span(22,4.2),span(40,5),span(58,5),span(74,4.4),span(87,3.4)],['bowl2','bowl','bowl','bowl2','gold2']);
  for (let i=0;i<N;i++) for (const [h,r] of [[33,1.5],[49,1.4],[65,1.2]]) if (h<60||i%2) limb(on(i/N*360,h,4),on(i/N*360,h,6.6),[[0,r],[.7,r],[1,r*.5]],'gold',5); blob([[4.6,4.6,HEAD.z+26],[3.8,3.8,HEAD.z+29],[1.8,1.8,HEAD.z+30.6]],['gold','gold2'],0,8);
  { const arc=(o, i, z0, z1) => [on(o,z0,2),on(o,z1,2+i),on(o,z1+5,2+i),on(o,z0+7,2)], A=[-64,-44,-22,0,22,44,64]; for (let i=1;i<A.length;i++) loft([arc(A[i-1],9-Math.abs(A[i-1])*.05,24,17),arc(A[i],9-Math.abs(A[i])*.05,24,17)],'gold'); } // the peak over his brow
  // the neck guard: three rows that spread out behind him, with the ends turned back beside his face
  { const row=(o, z0, r0, z1, r1) => { const u=(90-o)*Math.PI/180, p=(z, r) => [r*Math.cos(u),-r*Math.sin(u),HEAD.z+z]; return [p(z0,r0),p(z1,r1),p(z1,r1-2.6),p(z0,r0-2.6)]; }, A=Array.from({ length:13 },(_,i) => 66+i*19); [[9,27.4,1.4,31],[2,30,-6,34],[-5.4,33,-13.4,37]].forEach(([z0,r0,z1,r1],n) => { for (let i=1;i<A.length;i++) { const cut=(f, g) => [A[i-1],A[i]].map(o => row(o,z0+(z1-z0)*f,r0+(r1-r0)*f,z0+(z1-z0)*g,r0+(r1-r0)*g)); loft(cut(0,.74),'scale'); loft(cut(.70,1),n===2?'rim':'lace'); } });
    for (const k of [-1,1]) { const p=on(66*k,10,6), q=[p[0]+9*k,p[1]-6,p[2]+3]; loft([[p,[p[0],p[1],p[2]-13],[q[0],q[1],q[2]-13],q],[p,[p[0],p[1],p[2]-13],[q[0],q[1],q[2]-13],q].map(([x,y,z]) => [x,y+2.4,z])],'bowl'); const m=lerp(p,[q[0],q[1],q[2]-13],.5); limb([m[0],m[1]+1,m[2]],[m[0]-1.6*k,m[1]-1.4,m[2]],[[0,3.4],[.8,3.4],[1,2.4]],'gold',8); } }
  // two golden blades on the brow, and a red jewel between them
  for (const k of [-1,1]) { const C=[[2.2,170,3.2],[6.4,178,4.2],[10.2,187,3.9],[11.6,196,2.6],[9.8,204,.3]], cut=([x,z,w]) => { const y=-(25.2-(z-170)*.07); return [[k*(x-w),y,z],[k*x,y-1.7,z],[k*(x+w),y,z],[k*x,y+1.5,z]]; }; for (let i=1;i<C.length;i++) loft([cut(C[i-1]),cut(C[i])],i%2?'gold':'gold'); } disc(0,25,172,4.6,4.6,2.6,'gold2',8); disc(0,27.4,172,2.8,2.8,1.4,'lace',8);
  // ---------- the half mask: over his nose, cheeks and chin, with white whiskers ----------
  { const A=[-74,-54,-36,-18,0,18,36,54,74], top=o => -15+Math.min(8,Math.abs(o)*.10)+(Math.abs(o)<9?7:0), slab=(o, u0, u1, r) => { const h=u => top(o)+(-62-top(o))*u; return [on(o,h(u0),r),on(o,h((u0+u1)/2),r+.7),on(o,h(u1),r),on(o,h(u1),.5),on(o,h(u0),.5)]; }; for (let i=1;i<A.length;i++) { loft([slab(A[i-1],.12,1,2.2),slab(A[i],.12,1,2.2)],'mask'); loft([slab(A[i-1],0,.16,3.2),slab(A[i],0,.16,3.2)],'mask2'); }
    loft([[[-2,-24,150],[2,-24,150],[2,-20,150],[-2,-20,150]],[[-3.6,-28.4,145.6],[3.6,-28.4,145.6],[3.6,-22,145.6],[-3.6,-22,145.6]],[[-3,-25.6,144.4],[3,-25.6,144.4],[3,-22,144.4],[-3,-22,144.4]]],'mask');
    for (const k of [-1,1]) { limb([1.8*k,-26,144.6],[14*k,-23.6,141.4],[[0,1.2],[.35,2.3],[.8,1.6],[1,.3]],'hair',6,.7); limb([k*10,-21.4,136],[k*15,-18.6,146],[[0,.8],[.5,1.3],[1,.6]],'mask2',6); } limb([0,-19,132.4],[0,-24.5,122],[[0,3.4],[.4,3.2],[1,.4]],'hair',6,.7); }
  part('head','brows'); for (const k of [-1,1]) loft([[1.8,HEAD.eyes+2.4],[8.4,HEAD.eyes+6.2],[15.4,HEAD.eyes+9.0]].map(([x,z],i) => { const h=[3.6,4.2,1.6][i]; return [[k*x,-17,z],[k*x,-27.2+i*1.3,z],[k*x,-27.2+i*1.3,z+h],[k*x,-17,z+h]]; }),'ink');
});

// ---------- the flag ----------
// Strips of cloth from the pole outwards, each on a hinge of its own, so that the view can let it blow (FLAG and wave in view.js). u: centimetres from the pole, v: from the top.
export const FLAG={ x:-7, y:27, top:256, wide:46, high:66, strips:6 };
const flag=drawn(() => {
  const F=FLAG, step=F.wide/F.strips, clip=(P, u, keep) => { const out=[]; P.forEach((a,i) => { const b=P[(i+1)%P.length], A=(a[0]-u)*keep>=0, B=(b[0]-u)*keep>=0; if (A) out.push(a); if (A!==B) { const k=(u-a[0])/(b[0]-a[0]); out.push([u,a[1]+(b[1]-a[1])*k]); } }); return out; };
  const c=[24,34], mirror=P => [P,P.map(([x,y]) => [-x,y]).reverse()], face=P => P.map(([x,y]) => [c[0]+x,c[1]+y]);
  const PICTURE=[ // convex pieces from the back to the front: [colour, how thick, corners from the middle of the face, down is plus], a second one mirrored if it says both
    ...[[-17,-7],[-14,2],[-15,11]].flatMap(([x,y]) => mirror([[x+7,y-4],[x-3,y-1.5],[x+6,y+5]]).map(P => ['ink',1.3,P])), ...mirror([[-13,-9],[-17,-19],[-13.5,-24],[-6,-12]]).map(P => ['white',1.5,P]),
    ['demon',1.8,[[-14,-8],[-8,-14],[8,-14],[14,-8],[15,4],[10,15],[4,19],[-4,19],[-10,15],[-15,4]]], ...mirror([[-13,-9],[-3,-4.5],[-2.5,-1],[-13,-5]]).map(P => ['ink',2.2,P]), ...mirror([[-12,-3.5],[-4,-1],[-5.5,3.5],[-10.5,3]]).map(P => ['gold',2.2,P]), ...mirror([[-8.6,-1],[-6,-.6],[-6.4,2.4],[-8.6,2]]).map(P => ['ink',2.6,P]),
    ['demon2',2.3,[[-2,-2],[2,-2],[5,6],[2.5,7.6],[-2.5,7.6],[-5,6]]], ['ink',2.2,[[-10,8.6],[10,8.6],[8,14],[4,16.4],[-4,16.4],[-8,14]]], ...mirror([[-8.6,8.4],[-5,8.4],[-6.6,13.6]]).map(P => ['white',2.7,P]), ...mirror([[-5.4,16.2],[-2.4,16.6],[-4,11.4]]).map(P => ['white',2.7,P]), ['white',2.5,[[-4,8.4],[4,8.4],[3.6,10.6],[-3.6,10.6]]] ];
  for (let i=0;i<F.strips;i++) { const u0=i*step, u1=u0+step; part('spine_05','flag'+i); parts.at(-1).mid=[F.x-u0,F.y,F.top]; // where its hinge is
    const slab=(P, o, col) => { let Q=clip(clip(P,u0,1),u1,-1); Q=Q.filter((p,k) => { const n=Q[(k+1)%Q.length]; return Math.hypot(p[0]-n[0],p[1]-n[1])>1e-3; }); if (Q.length>2) loft([-o,o].map(y => Q.map(([u,v]) => [F.x-u,F.y+y,F.top-v])),col); }, sheet=(v0, v1, o, col) => slab([[0,v0],[F.wide,v0],[F.wide,v1],[0,v1]],o,col);
    sheet(0,F.high,.8,'flag'); sheet(0,4,1.3,'flag2'); sheet(F.high-7,F.high-3,1.2,'white'); for (const [col,o,P] of PICTURE) slab(face(P),o,col); }
}).map((P, i) => { const n=FLAG.strips, seams=[i?i:-1,i<n-1?i+1:-1].filter(k => k>0).map(k => FLAG.x-k*FLAG.wide/n); return pick(P,t => !seams.some(x => [0,3,6].every(j => Math.abs(P.v[t*9+j]-x)<.01))); }); // no lids between the strips
// His head is the Scout's ball up to where the cap begins, and so are his eyes. His mouth is the mask's, further out.
const bare=P => { const n=P.c.indexOf('cap2'); return { ...P, v:P.v.slice(0,n*9), c:P.c.slice(0,n) }; }, out=P => ({ ...P, v:P.v.map((v,i) => i%3===1?v-3.4:i%3===2?v-1.6:v) });
export const PARTS=[...SCOUT.filter(P => P.bone==='head').map(P => P.group==='body'?bare(P):['mouth','grit'].includes(P.group)?out(P):{ ...P }),...body.map(clean),...flag];
export const MOODS={ focus:[.72,1,.6,0], shout:[1,1,1.7,0], grit:[.6,1,0,1], strain:[.55,1,0,1], smirk:[.66,1,.9,0] };

// ---------- the sword ----------
// y runs from the right hand to the tip, x towards the edge, in centimetres. hit: from, to and how far to the side the part that strikes is.
export const STEEL={ ...PAINT, steel:'#C9D1DF', edge:'#F6F8FC', back:'#8D97AD', wrap:'#CF4335', wrap2:'#F6E3AE' };
export const [KATANA]=drawn(() => {
  part('hatamoto'); const oval=(y, w, d, n=8) => Array.from({ length:n },(_,i) => { const a=(i+.5)/n*2*Math.PI; return [Math.cos(a)*w,y,Math.sin(a)*d]; });
  loft([oval(-24,2.6,2),oval(8,2.6,2)],'wrap2'); for (let y=-21;y<7;y+=5.6) loft([oval(y-1.5,2.9,2.3),oval(y,3.2,2.5),oval(y+1.5,2.9,2.3)],'wrap'); loft([oval(-26.5,2.6,2),oval(-25,3.2,2.6),oval(-23,3,2.4)],'gold'); loft([oval(8,7,6.2,10),oval(10.4,7,6.2,10)],'gold'); loft([oval(10.4,3.2,2.1),oval(14,2.9,1.7)],'gold2');
  const bow=y => -7.5*((y-12)/76)**2, C=[[13,3.1,1.3],[35,3,1.2],[58,2.8,1.1],[78,2.5,.9],[84,1.6,.6],[90,.15,.1]]; // the curve away from the edge
  for (let i=1;i<C.length;i++) { const cut=(f) => [C[i-1],C[i]].map(([y,w,d]) => { const x=bow(y); return f?[[x+w,y,0],[x+w*.35,y,d*.72],[x+w*.35,y,-d*.72]]:[[x+w*.35,y,d*.72],[x-w*.7,y,d],[x-w,y,0],[x-w*.7,y,-d],[x+w*.35,y,-d*.72]]; }); loft(cut(true),'edge'); loft(cut(false),'steel'); }
});
export const SWORD={ name:'Katana', base:12, hit:[14,88,0], tip:89, butt:-26, part:KATANA };
