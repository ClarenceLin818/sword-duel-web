// The Peasant's body and his hoe as flat triangles, at a fighter's size and on the fighters' own skeleton (pose.js): a worn out farmer of the samurai level, in a patched
// and torn jacket, with a frayed straw hat pushed back so that his tired face shows. Our own design. Real centimetres in the resting pose: x to his left, y backwards,
// z up, as in small-body-kit.js. No drawing here.
import { kit } from '../../../engines/small-enemies/small-body-kit.js';
import { HEAD, roundHead } from '../../../engines/small-enemies/round-head.js';
const { part, parts, loft, ring, blob, box, limb, disc, drawn }=kit;
export const PAINT={ skin:'#D49C70', skin2:'#B9805A', bag:'#A8705A', cheek:'#C2845E', nose:'#C98D63', white:'#F6EFDC', ink:'#2B2430', tongue:'#B5564A', stubble:'#9C745C', hair:'#4A4246', hair2:'#6E6568',
  coat:'#9A8765', coat2:'#7F6D50', coat3:'#665640', lining:'#4B4036', patch:'#5F7391', patch2:'#A9614B', stitch:'#E2D6B4', trousers:'#6C6663', trousers2:'#524D4C', rope:'#CDB272', rope2:'#A88C4F', rag:'#CFC3A5', rag2:'#AFA283', straw:'#D9BA6A', straw2:'#BE9A4C', straw3:'#A07E3B' };
export { HEAD };

const S=k => [22.3*k,0,119.8], E=k => [45.1*k,0,99.2], W=k => [66.4*k,0,80.1], H=k => [76.6*k,0,70.9], HIP=k => [10.6*k,0,70], KNEE=k => [11.7*k,-1,40.3], FOOT=k => [12.7*k,0,11.7], between=(a, b, u) => a.map((v,i) => v+(b[i]-v)*u);
// A torn strip that hangs down from an edge: from its two upper corners to a point. in: the way to the inside, for its thickness.
const shred=(a, b, tip, inwards, col) => { const inn=p => p.map((v,i) => v+inwards[i]), m=u => between(between(a,b,u),tip,.62); loft([[a,b,inn(b),inn(a)],[m(.14),m(.92),inn(m(.92)),inn(m(.14))],[between(m(.3),tip,.8),between(m(.7),tip,.8),inn(between(m(.7),tip,.8)),inn(between(m(.3),tip,.8))]],col); };
// Torn cloth all the way round a sleeve or a trouser leg: long gives how far each strip hangs past the end, in centimetres.
const torn=(a, b, u, r, long, col) => { const d=between([0,0,0],b.map((v,i) => v-a[i]),1/Math.hypot(...b.map((v,i) => v-a[i]))), s=(() => { const v=[-d[2],0,d[0]], l=Math.hypot(...v); return v.map(x => x/l); })(), t=[d[1]*s[2]-d[2]*s[1],d[2]*s[0]-d[0]*s[2],d[0]*s[1]-d[1]*s[0]], c=between(a,b,u), n=long.length;
  const on=(g, far, q) => c.map((v,j) => v+d[j]*far+(s[j]*Math.cos(g)+t[j]*Math.sin(g))*q); long.forEach((l,i) => { const g=k => (i+k)/n*2*Math.PI, mid=on(g(.5),0,1).map((v,j) => c[j]-v); shred(on(g(-.04),-1,r),on(g(1.04),-1,r),on(g(.5),l,r*1.04),mid.map(v => v*1.5),col[i%col.length]); }); };
// A patch sewn on: x, f and z of its middle, how far it leans to the side, and stitches round it. back: on his back.
const patch=(x, f, z, w, h, turn, col, back=1) => { const c=Math.cos(turn), s=Math.sin(turn), at=(u, v, o) => [x+u*c-v*s,-(f+o*back),z+v*c+u*s]; loft([[-3,1],[1.1,.96]].map(([o,k]) => [at(-w*k,-h*k,o),at(w*k,-h*k,o),at(w*k*.9,h*k,o),at(-w*k,h*k*.94,o)]),col);
  const st=(u, v, du, dv) => loft([.9,1.9].map(o => [at(u-du-dv*.35,v-dv-du*.35,o),at(u+du-dv*.35,v+dv-du*.35,o),at(u+du+dv*.35,v+dv+du*.35,o),at(u-du+dv*.35,v-dv+du*.35,o)]),'stitch'); for (const k of [-.55,.05,.6]) { st(w*k,h*.92,0,1.3); st(w*k,-h*.94,0,1.3); st(-w*.96,h*k,1.3,0); st(w*.92,h*k,1.3,0); } };

const body=drawn(() => {
  // ---------- body: thin, in a short jacket tied with a rope ----------
  part('pelvis'); blob([[14,11.5,64],[18,14.5,68],[18.5,15,78],[17.5,14,84]],'trousers');
  { // The jacket's skirt has come apart into strips of all lengths.
    const at=(a, w, z) => [Math.cos(a)*w,-Math.sin(a)*w*.84,z], N=11, LONG=[14,7,17,5,13,19,6,16,9,18,6]; blob([[18.6,15.4,87],[20.6,17.2,81],[23,19.4,72.5],[21,17.4,72.5]],['coat','coat2']); LONG.forEach((l,i) => { const a=(i-.06)/N*2*Math.PI, b=(i+1.06)/N*2*Math.PI, m=(a+b)/2; shred(at(a,22.6,74.5),at(b,22.6,74.5),at(m,23.6+l*.16,73-l),[-Math.cos(m)*1.8,Math.sin(m)*1.8,0],i%3===1?['coat2','coat3']:['coat','coat2']); }); }
  part('spine_01'); blob([[18.6,14.8,79],[19.6,15.6,81],[19.6,15.6,86],[18.6,14.8,88]],'coat2');
  for (const [z,c] of [[81.4,'rope'],[84.8,'rope2']]) blob([[19.8,15.8,z-1.8],[21.2,17.2,z-.6],[21.2,17.2,z+.6],[19.8,15.8,z+1.8]],c); // the rope, twice round
  box(5.4,17.6,83,3.6,2.6,3.2,'rope'); limb([4.4,-18.6,82],[2.4,-20.6,67],[[0,1.7],[.8,1.6],[.9,2.4],[1,1]],'rope',6); limb([6.8,-18.4,82],[9.6,-20.4,71],[[0,1.7],[.76,1.5],[.88,2.4],[1,1]],'rope2',6);
  part('spine_03'); blob([[17.6,14,86],[19.4,15.4,92],[20.8,16.4,103],[20.4,15.8,113],[15.5,12.4,121.5]],['coat2','coat','coat','coat']);
  // His chest shows where the jacket gapes, with the collarbones, and the collar crosses his left side over his right.
  loft([[124,9.4,10.4],[116,8.8,15.4],[106,5,17.2],[97,.8,17]].map(([z,w,f]) => [[-w,-(f-4),z],[-w*.6,-f,z],[w*.6,-f,z],[w,-(f-4),z]]),'skin'); for (const k of [-1,1]) limb([k*1.8,-15.4,117.5],[k*8.2,-13.6,120],[[0,.7],[.5,1.2],[1,.7]],'skin2',5);
  const collar=(k, col, o, end) => loft([[k*9.6,11.6,124.5],[k*9.8,16.4,116],[k*5.6,18,106],[k*0,18.4,97],[-k*end,17,88.5]].map(([x,f,z]) => [[x-2.6,-(f+o-3.4),z],[x-2.6,-(f+o),z],[x+2.6,-(f+o),z],[x+2.6,-(f+o-3.4),z]]),col); collar(-1,'coat3',0,4.6); collar(1,'coat3',1.1,5.2);
  patch(-13,15.4,99,4.6,5,-.18,'patch'); patch(7.5,-15.8,99.5,6.6,6,.22,'patch2',-1); // one in front, and one on his back
  loft([[0,1],[1,1]].map(([o]) => [[-13,112],[-7.5,113.5],[-3.4,109],[-6,104.6],[-10.4,101.4],[-12.2,106.6]].map(([x,z]) => [x,15+o*1.2,z])),'skin2'); // a hole at the back, with skin under it
  for (const [x,z,l] of [[-12.6,112,6],[-8.6,113.4,5],[-5,111.4,4]]) shred([x-1.6,15.6,z+.8],[x+1.8,15.6,z+.8],[x+.4,18.6,z-l],[0,-1,0],['coat2','coat3']);
  part('spine_05'); blob([[18,14,113.5],[19.6,15,117.5],[15.5,12.4,122.5],[10.4,9.2,126]],['coat','coat2','coat3']);
  part('neck_01'); blob([[6.4,6.2,119],[6.4,6.2,134]],'skin2',0,8);
  for (const [s,k] of [['l',1],['r',-1]]) { const left=k>0;
    // One sleeve ends above the elbow, the other hangs in strips below it. A rag is wound round the right wrist.
    part('upperarm_'+s); limb(S(k),E(k),[[-.16,6],[-.02,8.4],[.30,8.8],[left?.55:.92,8.4]],['coat','coat',left?'coat2':'coat']); torn(S(k),E(k),left?.55:.92,8.4,left?[7,3,9,4,6,10,3]:[4,7,3,6,4,8,5],['coat2','coat3','coat2']); limb(S(k),E(k),[[.4,5.2],[1.06,5]],'skin');
    if (left) loft([[.02,8.7],[.36,9.6]].map(([u,r]) => { const c=between(S(k),E(k),u); return [[-3.6,2],[3.6,2],[3.6,5],[-3.6,5]].map(([y,z]) => [c[0]+z*.67+(r-5)*.67,y,c[2]+z*.74+(r-5)*.74]); }),'patch');
    part('lowerarm_'+s); limb(E(k),W(k),[[-.12,4.4],[.04,5.6],[.5,5.4],[1.02,4.8]],'skin'); if (!left) for (const [u,c] of [[.50,'rag'],[.66,'rag2'],[.82,'rag']]) limb(E(k),W(k),[[u-.09,5.4],[u-.05,6.5],[u+.06,6.3],[u+.10,5.4]],c);
    part('hand_'+s); limb(W(k),H(k),[[-.05,5.4],[.18,7.8],[.85,8.4],[1.12,5.8]],'skin'); limb([H(k)[0]-6.5*k,-6.2,79],[H(k)[0]-6.5*k,-10,75],[[0,2.8],[.6,3.2],[1,1.9]],'skin',6);
    // Short trousers, one leg torn off higher. Thin shins, one of them bandaged, and straw sandals on bare feet.
    const u=left?.74:.98; part('thigh_'+s); limb(HIP(k),KNEE(k),[[-.12,8.8],[.05,10.4],[.5,10.4],[u,9.8]],['trousers','trousers','trousers2']); torn(HIP(k),KNEE(k),u,9.8,left?[5,9,4,7,3,8,5]:[4,3,7,3,5,8,3],['trousers2']); limb(HIP(k),KNEE(k),[[.45,6.6],[1.06,6.2]],'skin'); if (!left) patch(HIP(k)[0]*1.04,10.2,53,4,4.4,.12,'patch2');
    part('calf_'+s); limb(KNEE(k),FOOT(k),[[-.16,4.8],[-.02,6.9],[.12,6.2],[.36,6.9],[1,5]],['skin2','skin','skin','skin']); if (left) for (const [v,c] of [[.40,'rag'],[.55,'rag2'],[.70,'rag'],[.84,'rag2']]) limb(KNEE(k),FOOT(k),[[v-.09,6.4],[v-.05,8.2],[v+.06,8],[v+.10,6]],c); else { limb(KNEE(k),FOOT(k),[[.80,5],[.84,6.6],[.90,6.6],[.94,5]],'rope'); }
    part('foot_'+s); blob([[6.8,7.8,2.8,.5],[7,7.8,8,0],[6,6.4,14.5,-1]],'skin',12.7*k,8);
    part('ball_'+s); blob([[8.8,13.8,0,5],[9.4,14.6,.9,5],[9.4,14.6,2.6,5]],['straw3','straw2'],12.7*k,8); blob([[7.6,11.8,2.4,5],[7.4,11.4,5.4,5],[5,7.6,8.6,3]],'skin',12.7*k,8); for (const e of [-1,1]) limb([12.7*k+e*8.2,1,3],[12.7*k,-13,8],[[0,1.7],[1,1.7]],'rope',5); limb([12.7*k,-13,8],[12.7*k,-17.5,2.6],[[0,1.6],[1,1.4]],'rope',5); }
  // ---------- head: tired eyes under heavy lids, bags below them, stubble, and brows that have given up ----------
  part('head'); for (const k of [-1,1]) { disc(k*8,16.4,HEAD.eyes-2.2,7.8,9.2,4.4,'bag',14); disc(k*8,16.9,HEAD.eyes-1,7.1,8.4,4.9,'skin2',14); disc(k*13.8,13,143.4,3.6,4.6,2.6,'cheek',8);
    loft([[1,16.6],[1,23.6],[.93,24.9]].map(([o,f]) => [[-7.3,-1.6],[-7.2,2.6],[-4.9,6.8],[0,9.2],[4.9,6.8],[7.2,3.6],[7.3,2],[0,.6]].map(([x,z]) => [k*8-k*x*o,-f,HEAD.eyes+1.2+(z-3)*o+3])),'skin'); } // the lids lie lower on the outside
  blob([[1,.6,143.4],[3.4,3,145.4],[2.7,2.8,149],[1.4,1,152]].map(([w,d,z]) => [w,d,z,22.6]),'nose',0,6);
  loft([[1,15.4],[.92,22.2]].map(([k,f]) => [[-9,140.6],[-5,138.6],[0,139.2],[5,138.6],[9,140.6],[8,134.4],[4,131.4],[-4,131.4],[-8,134.4]].map(([x,z]) => [x*k,-(f-Math.abs(x)*.22-(141-z)*.42),z])),'stubble');
  // thin hair that hangs out from under the hat, longest at the back
  for (const [a,l,c] of [[172,16,'hair'],[190,20,'hair2'],[208,24,'hair'],[226,27,'hair'],[246,25,'hair2'],[268,29,'hair'],[290,25,'hair'],[310,28,'hair2'],[330,23,'hair'],[350,19,'hair'],[8,14,'hair2']]) { const g=a*Math.PI/180, at=(r, z) => [Math.cos(g)*r,-Math.sin(g)*r,z]; limb(at(20,167),at(23.4,167-l),[[0,5],[.5,4.6],[.85,2.6],[1,.4]],c,6,.6); }
  // the hat: a wide cone of plaited straw, tipped back and a little to one side, with a bite out of its brim
  { const tip=([x,y,z]) => { const u=.33, w=-.10, f=-y, Z=z, a=f*Math.cos(u)-Z*Math.sin(u), b=Z*Math.cos(u)+f*Math.sin(u); return [x*Math.cos(w)+b*Math.sin(w),-(a-1),162.5+b*Math.cos(w)-x*Math.sin(w)]; }, n=20, ROUGH=[0,1.4,-.8,.8,-1.6,.4,1.6,-.4,-7,-9.5,-3,.8,1.2,-1.4,.4,1.8,-.8,0,1.2,-1.2];
    const row=(r, z, rough) => ROUGH.map((q,i) => { const a=(i+.5)/n*2*Math.PI; return tip([Math.cos(a)*(r+q*rough),-Math.sin(a)*(r+q*rough),z-Math.max(0,-q-2)*rough*-.3]); });
    loft([row(35.5,-1.2,1),row(36,.6,1),row(30,5,.35),row(29.6,6.2,.2),row(22,11.6,0),row(21.6,12.8,0),row(13.5,18.4,0),row(13,19.6,0),row(4,25,0),row(1.6,26,0)],['straw3','straw','straw3','straw2','straw3','straw','straw3','straw2','rope2']);
    for (const [i,l,h] of [[1,5,-2],[4,4,-4],[7,5,-1],[8.4,8,-3],[9.4,7,1],[10.6,6,-4],[13,5,-3],[16,4.5,-1],[18.4,5,-4]]) { const a=(i+.5)/n*2*Math.PI, r=i>7.5&&i<10.5?25:34; limb(tip([Math.cos(a)*(r-3),-Math.sin(a)*(r-3),.4]),tip([Math.cos(a+.05)*(r+l),-Math.sin(a+.05)*(r+l),h]),[[0,.9],[1,.5]],i%2?'straw':'straw2',4); }
    for (const k of [-1,1]) { limb([k*20.5,-8,161],[k*20.6,-7.4,146],[[0,.9],[1,.9]],'rope',5); limb([k*20.6,-7.4,146],[k*2,-15.6,129.4],[[0,.9],[1,.9]],'rope',5); } }
  part('head','brows'); for (const k of [-1,1]) limb([k*2.6,-22.4,167.4],[k*14,-19.4,162.4],[[0,1.3],[.4,1.8],[1,.7]],'hair',6);
  // a mouth pulled down at the corners
  part('head','mouth'); loft([[1,0],[1,.35],[.88,1]].map(([k,o]) => [[-5.9,-2.6],[-4.2,.8],[0,2.2],[4.2,.8],[5.9,-2.6],[4.4,-3.4],[0,-2.7],[-4.4,-3.4]].map(([x,z]) => [x*k,-(17+4.4*o-Math.abs(x)*.12),HEAD.mouth-1+z*k])),'ink'); disc(0,18.8,HEAD.mouth-2.4,2.9,1,2.9,'tongue',8);
  part('head','grit'); box(0,19.2,HEAD.mouth-1,6,1.6,2.3,'ink',.3); for (const [x,w] of [[-3.7,1.4],[-.7,1.3],[3.6,1.5]]) box(x,20.7,HEAD.mouth-1,w,.7,1.5,'white',.2); // one tooth is missing
});
// His head is the Scout's ball without the cap and the rosy cheeks, and with the Scout's eyes.
const ball=P => { const n=P.c.findIndex(c => c!=='skin'); return { ...P, v:P.v.slice(0,n*9), c:P.c.slice(0,n) }; };
export const PARTS=[...roundHead().filter(P => ['body','eyes','pupils'].includes(P.group)).map(P => P.group==='body'?ball(P):P),...body];
// How open the eyes, how wide, how open the mouth, and gritted teeth instead, for each face (view.js, express). He is never quite awake, not even when he shouts.
export const MOODS={ focus:[.86,1,.6,0], shout:[1,1,1.7,0], strain:[.55,1,0,1], smirk:[.5,1,.6,0], dizzy:[.4,1,1,0], tired:[.62,1,.5,0] };

// ---------- the hoe ----------
// y runs from the right hand to the head, x towards the leading side, in centimetres. hit: from, to and how far to the side the part that strikes is.
export const FARM={ wood:'#8C6A45', wood2:'#6E5033', wood3:'#A88359', iron:'#7F848C', iron2:'#5E626B', edge:'#C3C9D0', rust:'#9A5F3C', rag:PAINT.rag, rag2:PAINT.rag2, rope:PAINT.rope };
const [hoe]=drawn(() => { part('peasant'); const bend=y => 1.2*Math.sin((y+46)/30), X=y => bend(y)-bend(0), at=(y, r) => Array.from({ length:7 },(_,i) => { const a=(i+.5)/7*2*Math.PI; return [X(y)+Math.cos(a)*r,y,Math.sin(a)*r]; });
  loft([at(-50,2),at(-48.5,2.7),at(-20,2.5),at(-7,2.5)],'wood2'); loft([at(-7.5,3),at(-2,3.2),at(4,3),at(7,3.1)],['rag','rag2','rag']); loft([at(6,2.5),at(44,2.6),at(82,2.9),at(91,3)],['wood','wood3','wood']); loft([at(90.5,3),at(93,2.2)],'wood3');
  // The board sits on the end of the shaft and leans back a little towards the hand, with an iron shoe round its edge.
  const board=(u, w, t) => { const y=84-u*.24, x=X(84)+u; return [[x,y-t,-w],[x,y-t,w],[x,y+t,w],[x,y+t,-w]]; }; loft([board(-4.6,3.6,3.4),board(3,5.2,3.2),board(14,7.4,2.2)],['wood2','wood']); loft([board(11,8,2.7),board(14.5,8.4,2.6),board(22,9.2,1.7)],['iron2','iron']); loft([board(21.8,9.2,1.7),board(28,9.7,.4)],'edge'); for (const [u,w] of [[16.5,-4.6],[19,3.4]]) loft([-1,1].map(s => [[-1.7,-1.3],[1.5,-1.6],[1.9,1.2],[-1,1.7]].map(([a,b]) => [X(84)+u+a,84-(u+a)*.24+s*2.9,w+b])),'rust');
  for (const y of [77.5,80,90]) loft([at(y-1.1,3.2),at(y,3.9),at(y+1.1,3.2)],'rope'); }); // lashed on with cord
export const HOE={ name:'Hoe', base:10, hit:[74,90,26], tip:92, butt:-50, part:hoe };
