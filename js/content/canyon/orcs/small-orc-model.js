// The two orcs' bodies and weapons as flat triangles, at a fighter's size and on the fighters' own skeleton (pose.js). They are Big Chop's people: the head, the face and
// the chest are his own pieces (big-chop-model.js) made smaller, and hair, clothes and weapon are different for each. Real centimetres in the resting pose: x to his left,
// y backwards, z up, as in scout-model.js. No drawing here, so that both games can use it.
import { PARTS as CHOP, PAINT as HIS } from '../big-chop/big-chop-model.js';
import { kit } from '../../isle/scout/scout-model.js';
const { part, loft, ring, blob, box, limb, disc, drawn }=kit;

// Big Chop's own pieces, brought to this size. cut: up to where in the piece, by the first triangle of a colour.
const HEAD={ size:[.92,.90,.92], at:[0,2,126.5] }, CHEST={ size:[.72,.74,.78], at:[0,0,83] };
const smaller=(group, bone, { size:[w,d,h], at:[x,f,z] }, cut) => { const own=CHOP.find(P => P.bone===bone&&P.group===group), n=cut?own.c.indexOf(cut):own.c.length, v=[]; for (let i=0;i<n*9;i+=3) v.push(x-own.v[i]*100*w,-(f+own.v[i+2]*100*d),z+own.v[i+1]*100*h);
  // Left and right change places in the other game's axes, so every triangle is turned round.
  const o=[]; for (let i=0;i<v.length;i+=9) o.push(...v.slice(i,i+3),...v.slice(i+6,i+9),...v.slice(i+3,i+6)); return { bone:bone==='chest'?'spine_03':'head', group, v:o, c:own.c.slice(0,n) }; };
const face=() => [smaller('body','head',HEAD,'gold'),...['eyes','pupils','brows','mouth','grit'].map(g => smaller(g,'head',HEAD))], chest=(size=CHEST.size) => smaller('body','chest',{ ...CHEST, size },'leather');
// A point on his head, in Big Chop's own measures: right, up, forward.
const on=(x, y, z) => [HEAD.at[0]-x*100*HEAD.size[0],-(HEAD.at[1]+z*100*HEAD.size[1]),HEAD.at[2]+y*100*HEAD.size[2]];
// A tuft or a lock along points on his head: [point, half width, half depth].
const lock=(rows, col) => loft(rows.map(([p,w,d]) => { const [x,y,z]=on(...p); return [[w,d],[-w,d],[-w,-d],[w,-d]].map(([a,b]) => [x+a,y+b,z]); }),col);
const tooth=(a, b, r, col='tusk') => limb(a,b,[[0,r],[.45,r*.8],[1,.2]],col,6);

const OUT=2.6; // the legs are so thick that they stand a little further apart than their bones
const S=k => [22.3*k,0,119.8], E=k => [45.1*k,0,99.2], W=k => [66.4*k,0,80.1], H=k => [76.6*k,0,70.9], HIP=k => [(10.6+OUT)*k,0,70], KNEE=k => [(11.7+OUT)*k,-1,40.3], FOOT=k => [(12.7+OUT*.5)*k,0,11.7], both=make => { for (const [s,k] of [['l',1],['r',-1]]) make(s,k); };
// What all three have: a thick neck, heavy arms and big fists. more adds what they wear on them.
const arms=more => both((s, k) => {
  part('clavicle_'+s); limb([13*k,0,118],S(k),[[0,8],[.6,11.5],[1.25,10]],'skin');
  part('upperarm_'+s); limb(S(k),E(k),[[-.22,7.5],[0,11.6],[.34,11.4],[.75,8.6],[1.06,7.6]],'skin'); more.upper?.(s,k);
  part('lowerarm_'+s); limb(E(k),W(k),[[-.14,6.6],[.1,8.8],[.42,9.6],[.86,7.4],[1.02,7]],'skin'); more.lower?.(s,k);
  part('hand_'+s); limb(W(k),H(k),[[-.05,7],[.18,9.2],[.85,9.8],[1.14,6.8]],'skin'); limb([H(k)[0]-6.5*k,-7,79],[H(k)[0]-6.5*k,-11.4,75],[[0,3.4],[.6,3.8],[1,2.2]],'skin2',6); });
const neck=() => { part('neck_01'); blob([[11,10,117],[11.5,10.5,124],[10,9.5,133]],'skin2',0,8); };
const trousers=(col, col2) => { part('pelvis'); blob([[17,13.4,63],[24,18,69],[24.6,18.8,78],[22,17.2,86]],col); both((s,k) => { part('thigh_'+s); limb(HIP(k),KNEE(k),[[-.14,12],[.06,15.6],[.42,16],[.80,13.4],[1.08,11.6]],col); part('calf_'+s); limb(KNEE(k),FOOT(k),[[-.16,10],[.04,11.6],[.32,13.2],[.66,11.2],[1,9.8]],col2); }); };
const belt=(col, buckle) => { part('spine_01'); blob([[21,17,80],[23.6,19,81.6],[23.6,19,88],[21,17,89.6]],col); if (buckle) { disc(0,18.4,85,6.4,5.6,3,buckle,8); disc(0,21,85,3.2,2.9,1.2,'iron2',6); } };
// A skirt of dark hide down to his knees: a wide band that hangs from the belt, and under it long ragged strips. Those at the sides swing with his thighs, so that no leg comes through.
const kilt=(drop, cols) => { const n=drop.length, strip=(a, w, rows, col) => { const p=(t,g,z) => [26*g*Math.cos(t),-21.5*g*Math.sin(t),z]; const R=rows.map(([z,g,k]) => [p(a-w*k,g-.09,z),p(a+w*k,g-.09,z),p(a+w*k,g,z),p(a-w*k,g,z)]); for (let i=1;i<R.length;i++) loft([R[i-1],R[i]],col); }; // piece by piece: a bent strip isn't convex
  part('pelvis'); for (let i=0;i<12;i++) strip((i+.5)/12*2*Math.PI,Math.PI/12*1.12,[[84,.98,1],[74,1.17,1.02],[i%2?62:58,1.31,.8]],cols[2]);
  drop.forEach((h,i) => { const a=(i+.5)/n*2*Math.PI, x=Math.cos(a); part(Math.abs(x)<.3?'pelvis':x>0?'thigh_l':'thigh_r'); strip(a,Math.PI/n*1.16,[[78,1.0,1],[60,1.22,1.06],[84-h*.86,1.36,1.0],[84-h,1.40,.45]],cols[i%2]); }); };
const boots=(toe) => both((s,k) => { const x=(12.7+OUT*.5)*k; part('foot_'+s); blob([[10.8,10.8,3,1],[11.4,11.4,8,0],[11,11,15,-1]],'leather',x,8); part('ball_'+s); blob([[11.6,15.2,0,5],[12.2,16,1.2,5],[12.2,16,3,5]],'ink',x,8); blob([[11.6,15,2.8,5],[11.2,14.2,7.6,5],[8,10,12,3]],'leather',x,8); if (toe) blob([[10,5.6,1.6,17],[10.6,6,5.4,16.4],[7.4,4,10.4,14.2]],toe,x,8); });

// ---------- 1: the one with the club. Bare chest, a hide kilt and bare feet, hair in a topknot, a full beard. ----------
const brute=() => { const own=face(), c=chest(), more=drawn(() => {
    neck(); trousers('skin2','skin'); belt('rope'); kilt([44,48,42,47,43,48,42,46,45,49,42,46],['hide2','hide3','hide4']);
    part('spine_03'); { const n=9, q=i => { const a=(i/(n-1)-.5)*2.35; return [Math.sin(a)*19.5,-(10+15.4*Math.cos(a)),119.6-11.5*Math.cos(a)**2]; }; for (let i=1;i<n;i++) limb(q(i-1),q(i),[[-.05,1.1],[1.05,1.1]],'leather2',5); for (let i=1;i<n-1;i++) { const [x,y,z]=q(i), big=i===4?1.35:1; tooth([x,y-.8,z+1],[x*.97,y-2.2,z-8.6*big],2.1*big); } } // a string of teeth
    arms({ lower:(s,k) => { limb(E(k),W(k),[[.40,9.9],[.46,10.6],[.90,8.6],[.98,7.8]],'hide'); for (const t of [.55,.72,.88]) limb(E(k),W(k),[[t-.03,10.9-3.4*(t-.46)],[t+.03,10.7-3.4*(t-.46)]],'rope'); }, upper:(s,k) => { if (k<0) limb(S(k),E(k),[[.50,11.2],[.54,11.8],[.64,11.2],[.68,10.4]],'rope'); } });
    both((s,k) => { const x=(12.7+OUT*.5)*k; part('calf_'+s); limb(KNEE(k),FOOT(k),[[.32,13],[.38,14.4],[.86,12],[.92,10.6]],'hide'); limb(KNEE(k),FOOT(k),[[.48,14.6],[.54,14.2]],'rope'); limb(KNEE(k),FOOT(k),[[.70,13.3],[.76,12.9]],'rope');
      part('foot_'+s); blob([[10,10,2.5,1],[10.6,10.8,8,0],[10,10,15,-.5]],'skin',x,8); part('ball_'+s); blob([[11.4,14.2,0,4.5],[11.8,14.6,2,4.5],[9.6,11.6,8.6,2.6]],'skin',x,8); for (const o of [-7,0,7]) disc(x+o,17.4,3.2,3.6,3.3,3.6,'skin2',6); });
    // hair drawn tightly back into a knot, which falls over behind him
    part('head'); lock([[[0,.36,-.02],14,13],[[0,.435,-.03],9,9]],'hair'); lock([[[0,.42,-.03],5,5],[[0,.455,-.035],5.6,5.6]],'rope'); lock([[[0,.45,-.035],4.6,4.6],[[0,.52,-.05],8,7.6],[[0,.585,-.09],6.6,6.4],[[0,.61,-.13],2.4,2.4]],'hair'); lock([[[0,.56,-.12],4.6,3.4],[[0,.47,-.24],5,3],[[0,.33,-.30],3.6,2.4],[[0,.22,-.31],.6,.6]],'hair2');
    // the beard hangs from the jaw, between and beside the tusks
    for (const [x,w,h] of [[-.17,4,.10],[-.06,5.6,.15],[.06,5.6,.15],[.17,4,.10]]) lock([[[x,.015,.225],w,4.2],[[x*.95,-.03,.255],w*.96,4],[[x*.72,-.03-h*.55,.25],w*.66,2.8],[[x*.55,-.03-h,.235],.6,.6]],Math.abs(x)<.1?'hair':'hair2'); });
  return [c,...own,...more]; };
// ---------- 2: the one with the axe. Big Chop's young cousin: long dark brown hair, strap, one iron shoulder, leather trousers and boots. ----------
const raider=() => { const c=chest(), own=face(), more=drawn(() => {
    neck(); trousers('leather2','leather2'); belt('leather','gold'); part('pelvis'); box(0,17.6,71,7.6,2.2,12.5,'cloth',.3); box(0,-17.6,71,8,2.2,12.5,'cloth',.3); for (const k of [-1,1]) box(k*24.6,2,74,2.6,8,9,'fur2',.3);
    part('spine_03'); { const at=u => [19-37*u,18.6+7.6*Math.sin(Math.PI*Math.min(1,.06+u*.98))**.7,119-31*u], edge=u => { const [x,f,z]=at(u); return [[2.9,0,3.2],[2.9,2.6,3.2],[-2.9,2.6,-3.2],[-2.9,0,-3.2]].map(([a,b,h]) => [x+a,-(f+b),z+h]); }; for (let i=0;i<6;i++) loft([edge(i/6),edge((i+1)/6)],'leather'); const [x,f,z]=at(.5); disc(x,f+1.4,z,5.4,5.4,2.2,'iron',8); disc(x,f+3.4,z,2.6,2.6,1.2,'gold',6); }
    { const back=u => [19-37*u,-(-19-4*Math.sin(Math.PI*u)),119-31*u]; for (let i=0;i<4;i++) limb(back(i/4),back((i+1)/4),[[0,3.6],[1,3.6]],'leather',6,.5); }
    arms({ upper:(s,k) => { if (k>0) { limb(S(k),E(k),[[-.42,8],[-.30,14.4],[.14,15.6],[.22,14.8]],'iron2',8); limb(S(k),E(k),[[-.50,6],[-.34,12.4],[-.06,13.6],[.0,16.2],[.04,15.4]],'iron',8); for (const [a,f] of [[-.18,-6],[-.18,6]]) { const p=[S(k)[0]+(E(k)[0]-S(k)[0])*a+8,f,S(k)[2]+(E(k)[2]-S(k)[2])*a+9.5]; tooth(p,[p[0]+5.5,p[1]*1.25,p[2]+10],3.4); } }
        else limb(S(k),E(k),[[.52,10.8],[.56,11.4],[.68,10.8],[.72,10]],'wrap'); },
      lower:(s,k) => { limb(E(k),W(k),[[.44,9.8],[.50,10.6],[.92,8.8],[.98,8]],['iron2','leather','iron2']); } });
    boots('iron'); both((s,k) => { part('calf_'+s); limb(KNEE(k),FOOT(k),[[.34,12.8],[.42,14.8],[.66,14.2],[.74,12.2]],['fur2','fur','fur2']); });
    // Long hair, parted in the middle, falls down his back; a loose lock in front of each ear.
    part('head'); lock([[[0,.30,-.02],20.6,19.4],[[0,.375,-.02],17.4,16.4],[[0,.43,-.02],9.4,9.4]],'hair'); lock([[[0,.40,-.03],16,13],[[0,.25,-.13],21.4,11],[[0,.08,-.17],21,8.6],[[0,-.10,-.20],18.6,6.4],[[0,-.24,-.21],13,4]],'hair'); lock([[[0,.445,.05],1.1,13],[[0,.452,.05],.9,12]],'hair2');
    for (const k of [-1,1]) lock([[[k*.215,.29,.09],3.4,7],[[k*.245,.12,.08],3.6,6.4],[[k*.25,.0,.05],2.8,4.6],[[k*.245,-.08,.03],.8,1]],'hair');
    { const [x,y,z]=on(-.325,.12,.045); limb([x-1,y,z],[x+1,y,z],[[0,2.8],[1,2.8]],'gold',8); } }); // a ring in his left ear
  return [c,...own,...more]; };
export const BODIES={ orcclub:brute(), orcaxe:raider() };
const GREEN={ ...HIS, iron:'#7C8398', iron2:'#50566A', rope:'#D9BE8A', hide:'#A97F4E', hide2:'#5E3B24', hide3:'#4C2E1C', hide4:'#6E472C' };
export const PAINTS={
  orcclub:{ ...GREEN, skin:'#8DAE4B', skin2:'#6F8F38', lip:'#5C7A2E', hair:'#2F2A33', hair2:'#433B47' },
  orcaxe:{ ...GREEN, hair:'#4A2E1E', hair2:'#5F3D28' } };
export { HEAD };
// How open the eyes, how wide, how open the mouth, and gritted teeth instead, for each face (view.js, express).
export const MOODS={ focus:[1,1,0,1], shout:[1.05,1.05,2.1,0], grit:[.8,1,0,1], strain:[.7,1,0,1], smirk:[.8,1,0,1], dizzy:[.4,1,1.5,0], happy:[1,1.05,1.9,0], sad:[.6,1,1,0], ouch:[.2,1.05,0,1], out:[.08,1.05,1.1,0] };

// ---------- the weapons ----------
// y runs from the right hand to the tip, x towards the leading side, in centimetres. hit: from, to and how far to the side the part that strikes is.
export const TIMBER={ wood:'#8B5A33', wood2:'#6B4226', pale:'#D9AE74', wrap:'#D9BE8A', iron:'#6E7486', iron2:'#4B5062', steel:'#AEB6C6', edge:'#EEF2F8', gold:'#F4C542', cloth:'#A8443A' };
const around=(y, w, d=w, n=8, x=0, z=0) => Array.from({ length:n },(_,i) => { const a=(i+.5)/n*2*Math.PI; return [x+Math.cos(a)*w,y,z+Math.sin(a)*d]; });
const slab=(x, lo, hi, w) => [[x,lo,w],[x,hi,w],[x,hi,-w],[x,lo,-w]];
const [club,axe]=drawn(() => {
  // A young tree, torn out and trimmed: thin where he holds it, as thick as his thigh at the end, with knots and the stumps of branches.
  part('orcclub'); loft([around(-30,2.6),around(-28,3.9),around(-24,3.9),around(-21,2.9)],'wood2'); loft([around(-22,2.9),around(12,3.2)],'wood'); for (const y of [-18,-11,-4,3,10]) loft([around(y-2.6,3.5),around(y,4.1),around(y+2.6,3.5)],'wrap');
  loft([around(11,3.3),around(28,4.9,4.9,8,.4),around(46,7.4,7.2,8,.2),around(64,9.8,9.4,8,-.3),around(80,11,10.6,8,0),around(88,10.4,10)],['wood2','wood','wood','wood','wood']); loft([around(87.6,10.2,9.8),around(91,8.2,7.8)],'pale'); loft([around(90.8,4.6,4.4),around(91.6,4.2,4)],'wood');
  for (const [y,a,r,h] of [[42,.6,3.2,5],[58,3.4,4,5.5],[72,1.9,4.4,5],[76,5.0,4.2,5.5],[60,5.6,3.4,4.5]]) { const c=Math.cos(a), s=Math.sin(a), b=y*.128; limb([c*(b-2),y,s*(b-2)],[c*(b+h),y+3.4,s*(b+h)],[[0,r],[.7,r*.8],[1,r*.62]],'wood2',6); limb([c*(b+h-.4),y+3.2,s*(b+h-.4)],[c*(b+h+.7),y+3.6,s*(b+h+.7)],[[0,r*.56],[1,r*.5]],'pale',6); }
  // Big Chop's axe for one hand: a short haft and a single broad edge.
  part('orcaxe'); loft([around(-17,1.8),around(-15.5,3.4),around(-11.5,3.4),around(-9.5,2.6)],'iron2'); loft([around(-10,2.4,2.4,6),around(58,2.7,2.7,6)],'wood'); for (const y of [-6,0,6]) loft([around(y-2.8,2.9),around(y,3.4),around(y+2.8,2.9)],'cloth'); loft([around(57.5,2.6),around(59,3.8),around(63,1.4)],'iron');
  loft([around(38,4,3.6),around(39.6,5,4.4),around(54.4,5,4.4),around(56,4,3.6)],'iron2'); loft([slab(3.6,40,54,3.4),slab(10,36.6,56,2.8),slab(16,31,60.5,2.2),slab(19.4,28.5,62.5,1.7)],['iron','steel','iron']);
  { const c=[-1,-.55,0,.55,1]; loft(c.map(u => [[18.8,45.5+u*17,1.7],[24.8-4.4*u*u,45.5+u*19.5,0],[18.8,45.5+u*17,-1.7]]),'edge'); } loft([slab(-4,41.5,52.5,3.2),slab(-8,43,51,2.8),slab(-9.4,44.4,49.6,1.8)],'iron2'); for (const z of [-4.5,4.5]) box(0,-47,z,1.7,1.7,.9,'gold'); });
export const WEAPONS={ orcclub:{ name:'Wooden club', base:14, hit:[34,91,0], tip:91, butt:-30, part:club }, orcaxe:{ name:'Small axe', base:12, hit:[29,63,23], tip:63, butt:-17, part:axe } };
