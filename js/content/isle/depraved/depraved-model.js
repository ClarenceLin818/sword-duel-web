// The Depraved Scout's body and his broken stick, in the same format and with the same tools as the Scout's (small-body-kit.js): plainly the same boy, with
// the same round head, big eyes and cap, after far too long out there. Everything about him is a little darker, his uniform is in rags, one boot is gone,
// and his face has come apart: tiny pupils, tired eyes, pleading brows and a mouth that never stops wailing. No drawing here.
import { kit } from '../../../engines/small-enemies/small-body-kit.js';
import { HEAD } from '../../../engines/small-enemies/round-head.js';
import { PAINT, WOOD } from '../scout/scout-model.js';
const { part, parts, loft, ring, blob, box, limb, disc }=kit, first=parts.length;
// The Scout's own colours, a little darker, but for his skin, which has gone grey.
const darker=(c, k=.84) => '#'+[1,3,5].map(i => Math.round(parseInt(c.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('');
export const GRIME={ ...Object.fromEntries(Object.entries(PAINT).map(([k,c]) => [k,darker(c)])), ink:PAINT.ink, skin:'#7F95A3', cheek:'#A2B5C0', white:'#F6EFDC', bag:'#4B4862', brow:'#41525F', lid:'#6C808E', sore:'#C4574F', tooth:'#EFE3BE', cloth:'#CFC5AC' };
export const ROT={ ...Object.fromEntries(Object.entries(WOOD).map(([k,c]) => [k,darker(c)])), pit:'#4A4654' };

// Torn cloth: a band round the body whose lower edge hangs in points. rows as for blob, from the top down; hang: how far each point of the edge drops.
const rag=(rows, hang, col, x=0) => { const n=hang.length, R=rows.map(([w,d,z,f=0]) => ring(w,d,z,x,f,n)), [w,d,z,f=0]=rows.at(-1); loft([...R,ring(w,d,z,x,f,n).map((p,i) => [p[0],p[1],p[2]-hang[i]])],col); };
// A loose strip of cloth that narrows to a point.
const strip=(a, b, w, col) => limb(a,b,[[0,w],[.5,w*.85],[.85,w*.5],[1,.3]],col,4,.3);

// ---------- body ----------
part('pelvis'); blob([[14,11.4,66],[18.6,15,69],[19.6,15.8,78],[18.6,15,84]],'shorts');
part('spine_01'); blob([[17,13.6,80],[17.4,14,92]],'skin'); blob([[19.4,15.8,80],[20.2,16.6,81.5],[20.2,16.6,86.5],[19.4,15.8,88]],'belt'); box(0,17.2,84,4.2,1.6,3.2,'pack2');
part('spine_03'); blob([[16.6,13.4,86],[18.4,14.6,94],[19,15,104],[17,14,116]],'skin'); // bare where the shirt has gone
rag([[15.8,12.8,122],[21,16.6,114],[22,17.4,103],[21.4,17,97]],[5,1,-6,-2,-8,0,4,9,5,10,3,8,4,9],'shirt');
box(10.5,17.2,108,5,1.2,4.2,'shirt2'); strip([15,-16.5,99],[17.5,-17.5,86],3,'shirt2'); strip([-16.5,-14.5,98],[-19.5,-15.5,84],2.8,'shirt');
// What is left of the sash
{ const at=k => [-15+30*k,17.2+2.2*Math.sin(Math.PI*k),117-27*k], edge=k => { const [x,f,z]=at(k); return [[3.2,0,2.9],[3.2,1.7,2.9],[-3.2,1.7,-2.9],[-3.2,0,-2.9]].map(([a,b,c]) => [x+a,-(f+b),z+c]); }; for (let i=0;i<2;i++) loft([edge(i*.29),edge((i+1)*.29)],'sash'); const [x,f,z]=at(.58); strip([x,-f-1,z+1],[x-2,-f-3,z-13],3.2,'sash'); const [a,b,c]=at(.28); disc(a,b+1.5,c,2.7,2.7,1.3,'pack2',8); }
part('spine_05'); blob([[18.2,14.4,115],[22,17.6,118.5],[19,15.2,123],[11.4,10,127]],['scarf2','scarf']); box(0,17.6,117.5,3.4,2.6,3,'scarf2'); strip([-2,-18.4,116],[-8,-20.5,98],3.8,'scarf'); strip([2,-18.4,116],[6.5,-20,106],3.4,'scarf');
// the pack hangs open and crooked, its mat half unrolled
box(-1,-23,105,14.4,8,12.6,'pack'); box(-1,-31.4,101,9,2.2,5.6,'pack2'); limb([-19,24,119],[19,25,124],[[0,4.4],[.06,6],[.94,6],[1,4.4]],'mat',8); strip([13,30.5,121],[15,33,98],5,'mat'); limb([-11.4,24.6,120],[-8.6,24.6,120.4],[[0,6.6],[1,6.6]],'belt',8);
part('neck_01'); blob([[6.8,6.6,119],[6.8,6.6,134]],'skin',0,8);
for (const [s,k] of [['l',1],['r',-1]]) {
  const S=[22.3*k,0,119.8], E=[45.1*k,0,99.2], W=[66.4*k,0,80.1], H=[76.6*k,0,70.9], torn=k<0;
  part('upperarm_'+s); limb(S,E,[[-.18,5.4],[0,7],[.3,5.8],[1.06,5.5]],'skin'); limb(S,E,torn?[[-.18,6],[-.04,8.4],[.16,8.9],[.26,8]]:[[-.18,6],[-.04,8.4],[.30,9],[.56,8.6],[.62,7.4]],torn?'shirt2':'shirt');
  for (const [a,b,w] of torn?[[.18,.50,3],[.2,.40,2.4]]:[[.54,.92,3.2],[.52,.78,2.6]]) { const p=j => S.map((v,i) => v+(E[i]-v)*j), A=p(a), B=p(b), o=w>2.9?-6:6; strip([A[0],A[1]+o,A[2]-4],[B[0],B[1]+o,B[2]-9],w,torn?'shirt2':'shirt'); }
  part('lowerarm_'+s); limb(E,W,[[-.14,4.8],[0,5.9],[.75,5.8],[1.02,5.5]],'skin'); if (torn) limb(E,W,[[.80,6.7],[.86,7.2],[1.0,7.2],[1.05,6.6]],'stripe'); else limb(E,W,[[.38,6],[.42,6.8],[.86,6.8],[.92,6]],'cloth'); // a dirty bandage
  part('hand_'+s); limb(W,H,[[-.05,6],[.18,8],[.85,8.4],[1.12,5.7]],'skin'); limb([H[0]-6.5*k,-6.5,79],[H[0]-6.5*k,-10.4,75],[[0,2.9],[.6,3.2],[1,1.9]],'skin',6);
  part('thigh_'+s); limb([10.6*k,0,70],[11.7*k,-1,40.3],[[.1,7],[.5,6.8],[1.08,6.4]],'skin'); limb([10.6*k,0,70],[11.7*k,-1,40.3],[[-.10,9],[.05,10.8],[torn?.36:.48,11.2]],'shorts'); { const z=torn?59.5:56, n=[6,1,8,3,9,2,5,7]; loft([ring(11.2,11.2,z,11*k,0,8),ring(11.4,11.4,z-2,11.1*k,0,8).map((p,i) => [p[0],p[1],p[2]-n[(i+(torn?3:0))%8]])],'shorts2'); }
  part('calf_'+s); limb([11.7*k,-1,40.3],[12.7*k,0,11.7],[[-.12,5.6],[.02,6.9],[.30,6.6],[1.05,5.4]],'skin'); if (torn) limb([11.7*k,-1,40.3],[12.7*k,0,11.7],[[.52,7],[.58,8],[.66,8],[.74,7.8],[1,7.4]],['sock','stripe','sock']); else limb([11.7*k,-1,40.3],[12.7*k,0,11.7],[[.16,7],[.2,7.5],[.42,7.4],[.46,6.8]],'cloth');
  // one boot, and one bare foot
  part('foot_'+s); if (torn) blob([[8.2,8.4,3,1],[8.6,8.8,8,0],[8.2,8.2,14.5,-1]],'boot',12.7*k,8); else blob([[6.4,6.8,2.5,1],[6.4,6.8,8,0],[5.4,5.6,14,-.5]],'skin',12.7*k,8);
  part('ball_'+s); if (torn) { blob([[9.4,14,0,5],[10,14.6,1.2,5],[10,14.6,3,5]],'sole',12.7*k,8); blob([[9.4,13.6,2.8,5],[9.2,13,6.5,5],[6.6,9,10.5,3]],'boot',12.7*k,8); }
  else { blob([[7.6,12.6,0,4.5],[8,13,1.8,4.5],[6.6,10.4,7,3]],'skin',12.7*k,8); for (const o of [-4.6,0,4.6]) disc(12.7*k+o,15.6,2.6,2.3,2.4,2.6,'cheek',6); } }
// ---------- head ----------
// The Scout's own ball, with the eyes and the mouth where his are. Only the look on it is different.
export const SKULL=HEAD;
part('head'); loft(Array.from({ length:10 },(_,i) => { const a=(i/9-.5)*Math.PI*.985; return ring(HEAD.r*Math.cos(a),HEAD.r*Math.cos(a),HEAD.z+HEAD.r*Math.sin(a),0,0,18,0); }),'skin'); for (const k of [-1,1]) { disc(k*14.4,13.4,144.2,3.7,2.5,3,'cheek',8);
  disc(k*8.3,16.4,HEAD.eyes-1.5,8.3,9.7,4,'bag',14); disc(k*8,17,HEAD.eyes-.9,7.1,8.4,4.6,'sore',14); // sleepless eyes, sunk in and sore underneath
  limb([k*2.4,-23,k>0?166.4:164.6],[k*13.4,-20.2,k>0?163:161.4],[[0,1.2],[.4,1.6],[1,.6]],'brow',6); } // brows that rise to the middle, as when someone pleads
// the Scout's cap, knocked further to the side, with a rip in the crown
{ const tip=([x,y,z]) => { const u=-.20, w=-.16, Z=z-172, f=-y, a=f*Math.cos(u)+Z*Math.sin(u), b=Z*Math.cos(u)-f*Math.sin(u); return [x*Math.cos(w)+b*Math.sin(w),-a,172.6+b*Math.cos(w)-x*Math.sin(w)]; }, r=(w,z) => ring(w,w,z,0,0,14,0).map(tip);
  loft([r(16.6,164.5),r(17.3,165.5),r(17.3,168)],'cap2'); loft([r(16.8,167.5),r(16,172.5),r(12.2,177),r(5.5,179)],'cap'); for (const [x,y,z] of [[9.6,-7,176.6],[12.4,-3.4,174.6]]) limb(tip([x,y,z]),tip([x+3.4,y-1,z+5]),[[0,2.4],[.6,1.7],[1,.3]],'cap',4,.4);
  const peak=(z,g) => Array.from({ length:9 },(_,i) => { const a=(.12+.76*i/8)*Math.PI; return [Math.cos(a)*(15.6+g),-(5+Math.sin(a)*(20+g)),z-1.8*Math.abs(Math.cos(a))]; }).map(tip); loft([peak(164.6,0),peak(166.3,.4)],'cap2'); }
part('head','eyes'); for (const k of [-1,1]) disc(k*8,17.2,HEAD.eyes,6.6,8.2,6,'white',14);
part('head','pupils'); disc(6.4,22.6,HEAD.pupils-.6,1.9,2.5,1.4,'ink',10); disc(-7.4,22.6,HEAD.pupils+.5,1.3,1.7,1.4,'ink',10); // tiny, and not quite looking at the same thing
// a howl, pulled down at the corners and crooked, with the few teeth he has left
part('head','mouth'); loft([[1,0],[1,.35],[.88,1]].map(([k,o]) => [[-8.4,-3.4],[-5,1.4],[0,2.8],[5.2,2.2],[8.6,-1.8],[5.6,-5],[0,-6],[-5.4,-5.4]].map(([x,z]) => [x*k,-(15.4+5*o-Math.abs(x)*.12),HEAD.mouth+z*k])),'ink'); disc(.6,17.6,HEAD.mouth-3.6,3.9,1.5,3.2,'tongue',8);
const fang=(x, z, w, h) => loft([[1,0],[.35,h]].map(([k,d]) => ring(w*k,.7,HEAD.mouth+z-d,x,20.5,6,.8)),'tooth'); fang(-4.2,1.1,1.5,2.2); fang(-1.1,2.1,1.3,1.5); fang(3.9,1.9,1.5,2.6); fang(-2.6,-4.9,1.2,-1.7); fang(4,-4.6,1.2,-1.5);
part('head','grit'); loft([[1,0],[1,.35],[.9,1]].map(([k,o]) => [[-8.4,-3.2],[-4.6,1],[0,2.2],[4.8,1.8],[8.6,-1.6],[4.8,-3],[0,-3],[-4.6,-3.8]].map(([x,z]) => [x*k,-(15.6+4.6*o-Math.abs(x)*.12),HEAD.mouth+z*k])),'ink'); for (const [x,z,h] of [[-4.6,-1.4,1.7],[-1.6,-.5,2],[1.6,-.4,1.8],[4.8,-.6,1.6]]) box(x,20.2,HEAD.mouth+z-.3,1.35,.7,h*.8,'tooth',.2);
// For when nobody is about: heavy lids that hang from above the eyes, lower on the outside, and a mouth that has given up. mid: what the lids are pulled down from.
part('head','lids'); for (const k of [-1,1]) loft([[1,16.6],[1,23.4],[.93,24.6]].map(([o,f]) => [[-7,-1.2],[-6.9,2.6],[-4.8,6.6],[0,8.9],[4.8,6.6],[6.9,3.4],[7,1],[0,.2]].map(([x,z]) => [k*8-k*x*o,-f,HEAD.eyes+(z-3)*o+3])),'lid'); parts.at(-1).mid=[0,-20,HEAD.eyes+8.9];
part('head','slack'); loft([[1,0],[1,.35],[.88,1]].map(([k,o]) => [[-5.4,-3],[-2.8,-.5],[.2,.3],[3.2,-.4],[5.6,-2.6],[2.8,-2.5],[0,-2],[-2.8,-2.6]].map(([x,z]) => [x*k,-(16.6+4*o-Math.abs(x)*.12),HEAD.mouth+z*k])),'ink'); fang(-1.4,-.2,1.2,1.3);
export const RAGS=parts.slice(first);
// How open the eyes, how wide, how open the mouth, and gritted teeth instead, for each face (view.js, express). He is never calm, only tired: that one is for when nobody is about, and then the lids and the slack mouth show too.
export const MOODS={ focus:[1,1,.75,0], shout:[1.08,1.03,1.15,0], grit:[1,1,0,1], strain:[.7,1,0,1], dizzy:[.4,1,1.1,0], happy:[1.06,1.03,1.15,0], sad:[.8,1,.9,0], ouch:[.3,1.05,1.1,0], out:[.1,1.05,.9,0], tired:[1,1,0,0] };

// ---------- the stick ----------
// The Scout's stick, broken off short of its end and splintered. Same axes as STICK.
part('stick'); { const bend=y => 2.2*Math.sin((y+30)/21), at=(y,r) => Array.from({ length:6 },(_,i) => { const a=(i+.5)/6*2*Math.PI; return [bend(y)-bend(0)+Math.cos(a)*r,y,Math.sin(a)*r]; }), b=y => bend(y)-bend(0);
  loft([at(-22,1.8),at(-20,3),at(-8,2.8)],'wood2'); loft([at(-8.5,3.3),at(5,3.3)],'wrap'); strip([b(-6),-6,3],[b(-6)-5,-20,8],2.4,'wrap'); loft([at(4.5,2.8),at(30,3.4),at(58,4.1),at(70,4.6)],'wood');
  for (const [x,z,y,r] of [[-2,0,86,2.1],[1.8,1.6,80,1.9],[1.4,-2,89,1.9]]) limb([b(68)+x,67,z],[b(80)+x*1.7,y,z*1.7],[[0,r+.6],[.4,r],[1,.2]],'pale',5); limb([b(44),44,0],[b(44)+9,52,2],[[0,2],[.7,1.5],[1,.3]],'wood2',5); for (const y of [38,54]) limb([b(y),y,0],[b(y)-6.5,y+3,1.5],[[0,1],[.9,.9],[1,.2]],'pit',5); } // two bent nails
export const SPLINTER={ name:'Broken stick', base:5, hit:[14,86,0], tip:87, butt:-22, part:parts.pop() };
