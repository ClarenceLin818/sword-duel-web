// The Sumo: a wrestler half as tall again as a player and three times as wide, who fights with his bare hands. His size, moves and skeleton.
// No drawing and no rules here, only numbers. Laid out like scoutmaster-moves.js.
// Poses are drawn at a fighter's size and grown by SCALE. Metres, seconds, degrees; [right, up, forward].
import { blows, NUMBERS } from './numbers.js';
const HURT=blows('sumo'); // damage and posture of every attack
export const SCALE = 1.5;
export const BODY = { hip:.58, spine:.69, shoulder:[.31,1.13,0], neck:1.21, upper:.32, fore:.30, thigh:.27, shin:.25, hipX:.17, ankle:.06, hand:.12, mallow:.05, thick:.11 };
// upper, fore: arm lengths, the second up to the middle of the palm. hand: from there to the fingertips. thick: how fat the hand is when it hits.

// ---------- skeleton ----------
// Bones as [right, up, forward] columns: { at, x, y, z }, at a fighter's size and from his own middle on the floor.
// x points right, y up along the part (for arms and legs: from the joint outwards), z forwards.
const add=(a,b,k=1) => [a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k], sub=(a,b) => add(a,b,-1), dot=(a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len=a => Math.sqrt(dot(a,a)), unit=a => { const l=len(a)||1; return [a[0]/l,a[1]/l,a[2]/l]; };
const cross=(a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], R=Math.PI/180;
// yaw: right shoulder forwards; pitch: bending forwards; roll: leaning to his right
const turned = (v, pitch, yaw, roll) => { let [x,y,z]=v, c=Math.cos(roll*R), s=Math.sin(roll*R); [x,y]=[x*c+y*s,y*c-x*s]; c=Math.cos(pitch*R); s=Math.sin(pitch*R); [y,z]=[y*c-z*s,z*c+y*s]; c=Math.cos(yaw*R); s=Math.sin(yaw*R); return [x*c-z*s,y,z*c+x*s]; };
const frame = (at, p, y, r) => ({ at, x:turned([1,0,0],p,y,r), y:turned([0,1,0],p,y,r), z:turned([0,0,1],p,y,r) });
const put = (b, v) => add(add(add(b.at,b.x,v[0]),b.y,v[1]),b.z,v[2]);
const pointing = (at, dir, front) => { const y=unit(dir), z=unit(sub(front,y.map(q => q*dot(front,y)))); return { at, y, z, x:cross(y,z) }; };
const bend = (a, b, l1, l2, pole) => { let d=sub(b,a), L=len(d), far=l1+l2-.004; const y=unit(d); if (L>far) { b=add(a,y,far); L=far; } L=Math.max(L,Math.abs(l1-l2)+.01); const x=(l1*l1-l2*l2+L*L)/(2*L), h=Math.sqrt(Math.max(0,l1*l1-x*x)), n=unit(sub(pole,y.map(q => q*dot(pole,y)))); return [add(add(a,y,x),n,h),b]; };
const trunk = q => { const [pitch,yaw,roll]=q.c, S=BODY, pelvis=frame([q.p[0],S.hip+q.p[1],q.p[2]],pitch*.45,q.turn,roll*.4); return { pelvis, chest:frame(put(pelvis,[0,S.spine-S.hip,0]),pitch,yaw,roll) }; };
const turnedBy = (v, axis, a) => { const c=Math.cos(a), s=Math.sin(a), k=dot(axis,v)*(1-c), w=cross(axis,v); return v.map((x,j) => x*c+w[j]*s+axis[j]*k); };
// r, l: the palms. rc, lc: how far the hands bend towards his middle, degrees. re, le: how high the elbows are held, 0 to 1. rk, lk: how far the wrists are bent back, so that the palms look forwards. rf, lf: how far the fingers are closed, 1 is a fist.
// gut: how far the belly is pushed out, 0 is as it hangs. bob: how far it lags behind his hips, upwards. long: how much longer his arms are drawn, to go right round somebody.
export function bossBones(q) {
  const S=BODY, [pitch,yaw,roll]=q.c, L=trunk(q), G=1+q.long; L.head=frame(put(L.chest,[0,S.neck-S.spine,.02]),pitch*.3+q.look,yaw*.25,roll*.5+q.tilt);
  { const b=frame(put(L.pelvis,[0,.20+q.bob,.05]),pitch*.62,q.turn+(yaw-q.turn)*.4,roll*.6), w=1+.10*q.gut, h=1-.08*q.gut+.5*q.bob, d=1+.22*q.gut; L.belly={ at:b.at, x:b.x.map(v => v*w), y:b.y.map(v => v*h), z:b.z.map(v => v*d) }; }
  for (const [s,k] of [['r',1],['l',-1]]) {
    const sh=put(L.chest,[S.shoulder[0]*k,S.shoulder[1]-S.spine,0]), e=q[s+'e'], [el,hand]=bend(sh,q[s],S.upper*G,S.fore*G,add(L.chest.x.map(v => v*k*.9),[0,-.8+1.6*e,-.3])), y=unit(sub(hand,el)), a=q[s+'c']*R, back=q[s+'k']*R;
    const to=add(L.chest.x.map(v => -v*k),L.chest.z,.35), inner=unit(sub(to,y.map(v => v*dot(to,y)))), up=unit(add([0,1,0],y,-y[1]*.98)), bent=unit(add(y.map(v => v*Math.cos(back)),up,Math.sin(back))), front=unit(add(inner.map(v => v*Math.cos(back)),y,Math.sin(back)));
    L['arm_'+s]=pointing(sh,sub(el,sh),L.chest.z); L['fore_'+s]=pointing(el,y,L.chest.z); for (const b of [L['arm_'+s],L['fore_'+s]]) b.y=b.y.map(v => v*G); const H=L['hand_'+s]=pointing(hand,add(bent.map(v => v*Math.cos(a)),front,Math.sin(a)),add(front.map(v => v*Math.cos(a)),bent,-Math.sin(a)));
    { const w=q[s+'f']*1.9; L['fing_'+s]={ at:put(H,[0,.055,.005]), x:H.x, y:turnedBy(H.y,H.x,w), z:turnedBy(H.z,H.x,w) }; }
    const f=q['f'+s], hip=put(L.pelvis,[S.hipX*k,0,0]), [knee,ankle]=bend(hip,[f[0],f[1]+S.ankle,f[2]],S.thigh,S.shin,[k*1.1,0,1]);
    L['thigh_'+s]=pointing(hip,sub(knee,hip),[0,0,1]); L['shin_'+s]=pointing(knee,sub(ankle,knee),[0,0,1]); L['foot_'+s]=frame(ankle,Math.min(50,f[1]*160),k*24,0); }
  L.apron=frame(put(L.pelvis,[0,-.055,.325+.02*Math.max(0,pitch)/50]),-q.sway*.6,q.turn,0);
  return L; }
// Where his arms are, in real metres: [elbow, fingertips] for each. This is what hits.
export function bossSticks(q) { const B=bossBones(q), o={}; for (const s of ['r','l']) { const h=B['hand_'+s]; o[s]=[B['fore_'+s].at,add(h.at,h.y,.02)].map(v => v.map(x => x*SCALE)); } return o; }
// How far a pose asks a hand to be beyond the end of its arm. Zero for every move.
export const bossStretch = q => { const B=bossBones(q); return Math.max(...['r','l'].map(s => len(sub(B['hand_'+s].at,q[s])))); };

// ---------- poses out of tracks ----------
const ease = x => x<=0?0:x>=1?1:x*x*(3-2*x);
// Smooth through the keys without overshooting (a monotone cubic).
const track = (K, t) => { const n=K.length; if (t<=K[0][0]||n===1) return K[0].slice(1); if (t>=K[n-1][0]) return K[n-1].slice(1); let i=1; while (K[i][0]<t) i++; const a=K[i-2], b=K[i-1], c=K[i], d=K[i+1], h=c[0]-b[0], u=(t-b[0])/h, u2=u*u, u3=u2*u;
  return b.slice(1).map((_,j) => { j++; const y0=b[j], y1=c[j], s=(y1-y0)/h, sl=(p,q,r) => { const m0=(q[j]-p[j])/(q[0]-p[0]), m1=(r[j]-q[j])/(r[0]-q[0]); return m0*m1<=0?0:2*m0*m1/(m0+m1); }, m0=a?sl(a,b,c):0, m1=d?sl(b,c,d):0; return y0*(2*u3-3*u2+1)+h*m0*(u3-2*u2+u)+y1*(3*u2-2*u3)+h*m1*(u3-u2); }); };
export const along = (go, t) => { if (t<=go[0][0]) return go[0][1]; for (let i=1;i<go.length;i++) if (t<=go[i][0]) return go[i-1][1]+(go[i][1]-go[i-1][1])*ease((t-go[i-1][0])/(go[i][0]-go[i-1][0])); return go.at(-1)[1]; };
const aimed = (side, up) => [Math.sin(side*R)*Math.cos(up*R),Math.sin(up*R),Math.cos(side*R)*Math.cos(up*R)];
// How he stands: knees wide and bent, both palms ready in front of his belly.
// Every part of him has a track of its own, a list of [time, values...]:
// r, l, or both: an arm: where the palm is from the shoulder, as the chest is turned: [degrees outwards from straight ahead, degrees up (more than 90 is behind his head), how far, bend inwards, how high the elbow is, how far the wrist is bent back, how closed the fist is].
// body: chest [bend, turn, lean]; the hips follow its turn, a little earlier. hips: [right, up, forward]. head: [nod, tilt, how far the mouth is open].
// right, left: steps as [foot leaves, foot lands, x, z, height, how high it stays], seen from his middle when it lands; in between it stays where it is on the floor.
const REST={ arm:[26,-30,.42,0,.42,55,0], body:[8,0,0], hips:[0,-.115,0], head:[-5,0,0], fr:[.29,0,.05], fl:[-.29,0,-.03] }, LEAD=.08;
function drawn(m) {
  const K=m.tracks||{}, end=m.stays?null:m.total, start=m.after&&(name => track(m.after.lines[name],m.after.chain)), line=(name,rest,keys=K[name]||[]) => [[0,...(m.from?.[name]||start?.(name)||rest)],...keys,...(end?[[end,...rest]]:[])];
  const lines={ r:line('r',REST.arm,K.r||K.both), l:line('l',REST.arm,K.l||K.both), body:line('body',REST.body), hips:line('hips',REST.hips), head:line('head',REST.head) };
  const go=t => m.go?along(m.go,t)/SCALE:0, feet=['right','left'].map((name,i) => { const rest=(m.after?m.after.feet[i]:m.from?.[name])||(i?REST.fl:REST.fr), steps=(K[name]||[]).map(([a,b,x,z,h=.07,y=0]) => ({ a, b, h, to:[x,y,z+go(b)] }));
    return t => { let at=rest; for (const s of steps) { if (t>=s.b) { at=s.to; continue; } if (t>s.a) { const u=(t-s.a)/(s.b-s.a), e=ease((u-.12)/.76); at=at.map((v,j) => v+(s.to[j]-v)*e); at[1]+=s.h*Math.sin(u*Math.PI); } break; } return [at[0],at[1],at[2]-go(t)]; }; });
  return { ...m, lines, footing:feet }; }
// The legs of somebody that heavy at full speed: short, quick, stamping steps.
export const DASHING={ cycle:.30, long:.30, high:.13 };
const patter=(q, u, k) => { for (const [s,n,o] of [['fr',1,0],['fl',-1,.5]]) { const w=((u+o)%1+1)%1, z=w<.5?1-w*4:-1+(w-.5)*4, y=w<.5?0:Math.sin((w-.5)*2*Math.PI); q[s]=[q[s][0]+(n*.21-q[s][0])*k,q[s][1]*(1-k)+y*DASHING.high*k,q[s][2]*(1-k)+(z*DASHING.long-.06)*k]; } q.p[1]+=.02*k*Math.cos(u*4*Math.PI); q.c[1]+=7*k*Math.sin(u*2*Math.PI); q.c[2]+=4*k*Math.cos(u*2*Math.PI); };
const pressed=t => HOLD.squeezes.reduce((a,x) => a+(t<x-.14?0:t<x?ease((t-x+.14)/.14):Math.exp(-(t-x)/.13)),0); // how hard he squeezes right now, 0 to 1
export function bossPose(clip, t, far=1) {
  t=Math.max(0,Math.min(clip.total,t)); const L=clip.lines, h=track(L.head,t), hips=track(L.hips,t), late=track(L.hips,Math.max(0,t-.09)), q={ p:hips, c:track(L.body,t), turn:track(L.body,t+LEAD)[1]*.55, look:h[0], tilt:h[1], jaw:h[2], spin:0, up:0, gut:0, long:0, bob:Math.max(-.05,Math.min(.05,(late[1]-hips[1])*.45)), sway:Math.max(-30,Math.min(30,(late[2]-hips[2])*160)), fr:clip.footing[0](t), fl:clip.footing[1](t) };
  if (clip.run!=null) { const k=ease((t-clip.run)/.10); if (k>0) patter(q,(t-clip.run)/DASHING.cycle,k); q.sway-=30*k; }
  if (clip.holds) { const k=pressed(t); q.gut=1.1*k; q.c[0]-=7*k; q.look+=9*k; q.p[2]+=.02*k; q.jaw=Math.max(q.jaw,.7*k); }
  const chest=trunk(q).chest;
  for (const [s,k] of [['r',1],['l',-1]]) { const [out,up,far,curl,e,back,fist]=track(L[s],t); q[s]=add(put(chest,[BODY.shoulder[0]*k,BODY.shoulder[1]-BODY.spine,0]),(v => chest.x.map((_,j) => chest.x[j]*v[0]+chest.y[j]*v[1]+chest.z[j]*v[2]))(aimed(out*k,up)),far); q[s+'c']=curl; q[s+'e']=e; q[s+'k']=back; q[s+'f']=fist; }
  // Both arms go round whoever he has caught, and draw closer with every squeeze.
  if (clip.holds) { const k=ease(t/.16)*(1-ease((t-HOLD.release+.18)/.16)), [far0,lift]=carried(t), ahead=Math.min(far0,HOLD.ahead), tight=pressed(t); q.long=.34*k; if (k>0) for (const [s,n] of [['r',1],['l',-1]]) { const to=[n*(.07-.03*tight),(lift+(n>0?1.06:.86))/SCALE,(ahead+.27-.08*tight)/SCALE]; q[s]=q[s].map((v,j) => v+(to[j]-v)*k); q[s+'c']+=(58-q[s+'c'])*k; q[s+'e']+=(.50-q[s+'e'])*k; q[s+'k']*=1-k; } }
  return q; }
export const mixPose = (a, b, k) => { const o={}; for (const c in b) o[c]=Array.isArray(b[c])?b[c].map((v,j) => a[c][j]+(v-a[c][j])*k):a[c]+(b[c]-a[c])*k; return o; };

// ---------- the bear hug ----------
// Seconds into `hold`: against his belly by near, lifted off the ground from up[0] to up[1], crushed at each of squeezes, and dropped at release.
// ahead, lift: where the feet of whoever he holds are then, in real metres.
export const HOLD={ near:.16, up:[.20,.56], squeezes:[.86,1.28,1.78], release:2.14, ahead:.72, lift:.46, drop:1.02 };
export function carried(t, from=HOLD.ahead) { const k=ease((t-HOLD.up[0])/(HOLD.up[1]-HOLD.up[0])), out=ease((t-HOLD.release+.16)/.16); return [from+(HOLD.ahead-from)*ease(t/HOLD.near)-.05*pressed(t)+(HOLD.drop-HOLD.ahead)*out,HOLD.lift*k+.05*pressed(t)]; }
// What is drawn of whoever is in his arms: q is a fighter's pose, T a clock for the kicking. Arms pinned, legs kicking less and less, and every squeeze goes through the whole body.
export function squashed(q, t, T) {
  const up=ease((t-HOLD.up[0])/.3), hurt=pressed(t), faint=ease((t-HOLD.squeezes[0])/1.0), kick=up*(1-.6*faint)*(1-hurt), w=Math.sin(T*14), u=Math.sin(T*14+2.6), to=(a,b) => a.map((v,j) => v+(b[j]-v)*up);
  return { ...q, lw:0, g:[.33,.72+.05*hurt,.02], d:[.16,-.97,-.18], e:[0,-.18,.98], l:[-.31,.72+.05*hurt,.02], p:[0,-.02+.03*hurt,0], c:[-4-20*hurt+10*faint*(1-hurt),6*w*kick,5*u*kick], look:-22*hurt+16*faint*(1-hurt), fr:to(q.fr,[.10,-.04+.10*Math.max(0,w)*kick+.05*hurt,.02+.22*w*kick+.10*hurt]), fl:to(q.fl,[-.10,-.04+.10*Math.max(0,u)*kick+.05*hurt,.02+.22*u*kick+.06*hurt]) }; }

// ---------- attacks ----------
// hits, go, aim, chain, front, tall: as in boss-moves.js. An arm: out, up, far, bend inwards, elbow, wrist back, fist.
const palm = { name:'Palm strike', side:'parryL', total:1.20, aim:.40, chain:.70, ...HURT.palm, hits:[{ at:.48, end:.60, by:'r', front:2.0 }], go:[[.26,0],[.54,.75]], tracks:{
  r:[[.16,44,-40,.36,0,.45,80,0],[.32,50,-34,.34,0,.5,95,0],[.40,34,-20,.42,0,.45,95,0],[.48,4,6,.60,0,.35,92,0],[.56,-2,9,.615,0,.3,90,0],[.70,4,-2,.54,0,.35,75,0],[.92,20,-26,.44,0,.4,60,0]],
  l:[[.30,16,-16,.46,0,.4,70,0],[.50,46,-38,.36,0,.5,80,0],[.72,46,-36,.36,0,.5,80,0],[.95,30,-32,.40,0,.4,60,0]],
  body:[[.18,4,-20,3],[.33,2,-32,5],[.42,8,-14,2],[.50,18,22,-3],[.58,20,30,-4],[.74,16,24,-3],[.96,10,8,-1]], hips:[[.30,.03,-.10,-.06],[.50,-.01,-.16,.06],[.62,-.02,-.17,.07],[.95,0,-.11,.01]], head:[[.30,-6,4,.1],[.48,-14,0,.6],[.75,-10,0,.3]],
  left:[[.22,.48,-.24,.20,.10],[.90,1.10,-.29,-.03]], right:[[.56,.76,.24,.0]] } };
const palm2 = { name:'Other palm', side:'parryR', total:1.16, aim:.26, chain:.66, ...HURT.palm2, hits:[{ at:.40, end:.52, by:'l', front:2.0 }], go:[[.16,0],[.46,.75]], tracks:{
  l:[[.12,50,-36,.34,0,.5,90,0],[.24,50,-32,.34,0,.5,95,0],[.32,34,-18,.42,0,.45,95,0],[.40,4,6,.60,0,.35,92,0],[.48,-2,9,.615,0,.3,90,0],[.64,4,-2,.54,0,.35,75,0],[.88,20,-26,.44,0,.4,60,0]],
  r:[[.22,14,-10,.46,0,.4,75,0],[.42,46,-38,.36,0,.5,80,0],[.66,46,-36,.36,0,.5,80,0],[.90,30,-32,.40,0,.4,60,0]],
  body:[[.14,14,32,-4],[.25,8,32,-5],[.34,10,14,-2],[.42,18,-22,3],[.50,20,-30,4],[.68,16,-24,3],[.92,10,-8,1]], hips:[[.22,-.03,-.12,-.03],[.42,.01,-.16,.06],[.54,.02,-.17,.07],[.90,0,-.11,.01]], head:[[.22,-8,-4,.2],[.40,-14,0,.6],[.68,-10,0,.3]],
  right:[[.14,.40,.24,.20,.10],[.88,1.08,.29,.05]], left:[[.48,.66,-.24,.0]] } };
const palm3 = { name:'Both palms', side:'parryL', heavy:true, total:1.75, aim:.48, ...HURT.palm3, hits:[{ at:.66, end:.80, by:'both', front:2.15 }], go:[[.40,0],[.72,1.0]], tracks:{
  both:[[.20,40,-46,.34,0,.4,80,0],[.44,34,-54,.30,0,.5,95,0],[.54,28,-34,.38,0,.45,100,0],[.64,8,6,.60,0,.3,95,0],[.74,5,12,.615,0,.3,92,0],[1.02,8,4,.58,0,.3,80,0],[1.34,22,-24,.46,0,.4,60,0]],
  body:[[.22,2,0,0],[.46,-6,0,0],[.56,4,0,0],[.67,26,0,0],[.78,31,0,0],[1.04,26,0,0],[1.36,12,0,0]], hips:[[.24,0,-.16,-.04],[.46,0,-.22,-.09],[.58,0,-.18,.0],[.70,0,-.13,.09],[.84,0,-.16,.10],[1.10,0,-.17,.07],[1.40,0,-.11,.01]], head:[[.44,-4,0,.1],[.66,-22,0,.9],[1.00,-20,0,.5],[1.30,-8,5,.2]],
  right:[[.40,.66,.25,.24,.12],[1.36,1.60,.29,.05]], left:[[.72,.94,-.25,-.08]] } };
// Can't be blocked or parried. He rises, both arms spread as wide as they go and turn red; then he lunges, and they close.
const grab = { name:'Bear hug', side:'parryL', heavy:true, total:2.30, aim:.80, ...HURT.grab, hits:[{ at:1.08, end:1.22, by:'both', front:1.8 }], go:[[.84,0],[1.14,1.45]], tracks:{
  both:[[.20,40,-40,.44,0,.3,50,0],[.44,78,6,.58,-6,.5,45,0],[.62,92,20,.60,-10,.5,45,0],[.82,96,26,.60,-12,.5,45,0],[.94,92,22,.60,-10,.5,40,0],[1.04,64,6,.60,6,.6,25,0],[1.14,26,-4,.58,36,.7,5,0],[1.22,-2,-6,.50,60,.7,0,0],[1.34,-18,-8,.44,66,.7,0,.2],[1.62,-16,-10,.44,60,.6,0,.2],[1.92,14,-28,.42,10,.45,40,0]],
  body:[[.24,16,0,0],[.52,-8,0,0],[.72,-12,3,2],[.90,-13,-3,-2],[1.02,0,0,0],[1.14,20,0,0],[1.28,30,0,0],[1.58,28,0,0],[1.80,16,8,3],[2.05,10,0,0]], hips:[[.24,0,-.16,-.02],[.60,0,-.02,-.02],[.90,0,-.03,-.06],[1.14,0,-.15,.07],[1.30,0,-.17,.08],[1.60,0,-.16,.05],[2.00,0,-.10,0]], head:[[.40,-6,0,.3],[.64,2,-8,.5],[.86,4,8,.7],[1.12,-16,0,.9],[1.32,6,0,.1],[1.62,14,0,0],[1.76,6,14,0],[1.94,0,-10,0]],
  left:[[.30,.52,-.27,.03,.12],[.88,1.12,-.26,.24,.10],[1.84,2.08,-.29,-.03]], right:[[.52,.72,.27,-.02,.12],[1.14,1.34,.26,.0]] } };
// He has caught someone: up against his belly, three squeezes, each harder than the one before, and then he just opens his arms.
const hold = { name:'crushing squeeze', side:'parryL', heavy:true, holds:true, calls:true, total:2.60, chain:2.44, aim:0, ...HURT.hold, hits:HOLD.squeezes.map((at,i) => ({ at, end:at+.04, by:'both', damage:NUMBERS.sumo.squeezes[i] })), go:[[0,0],[1,0]], from:{ r:[-4,-8,.46,60,.6,0,.2], l:[-4,-8,.46,60,.6,0,.2], body:[22,0,0], hips:[0,-.16,.07], head:[-10,0,.5], right:[.26,0,.0], left:[-.26,0,.10] }, tracks:{
  both:[[HOLD.release-.10,14,-4,.44,30,.6,10,0],[HOLD.release+.04,58,0,.56,-8,.5,40,0],[2.40,52,-24,.54,0,.4,50,0]],
  body:[[.20,14,0,0],[.52,-3,0,0],[.72,0,4,2],[1.06,0,-5,-3],[1.54,-1,5,3],[2.02,-1,0,0],[2.18,8,0,0],[2.40,8,0,0]], hips:[[.18,0,-.19,.05],[.54,0,-.05,-.03],[1.06,-.03,-.07,-.03],[1.54,.03,-.07,-.03],[2.02,0,-.06,-.03],[2.20,0,-.12,.0],[2.44,0,-.10,0]],
  head:[[.40,-6,0,.1],[.70,6,-10,.1],[1.06,6,10,.1],[1.54,6,-10,.1],[2.00,4,0,.2],[2.18,16,0,.4],[2.44,6,0,.1]],
  left:[[.30,.50,-.27,-.02,.06]], right:[[.94,1.08,.27,.0,.07],[1.42,1.56,.26,.03,.07]] } };
// He stamps back out of reach, goes down with one fist on the ground, and charges. Nothing stops that: it can't be blocked or parried. run: when he sets off; from then on sumo.js moves him, for as long as it takes.
export const CROUCH={ down:.98, run:1.42 };
const tackle = { name:'Charge', side:'parryL', heavy:true, total:4, aim:1.30, alarm:1.42, run:CROUCH.run, ...HURT.tackle, hits:[{ at:CROUCH.run, end:3.95, by:'body' }], go:[[.06,0],[.54,-2.2]], tracks:{
  r:[[.24,58,-30,.46,0,.4,40,0],[.50,46,-40,.44,0,.4,40,.3],[.74,20,-30,.48,0,.2,20,1],[.94,-2,-30,.605,0,.1,0,1],[1.36,-2,-29,.605,0,.1,0,1],[1.46,14,-4,.44,0,.4,60,.3],[1.58,14,22,.50,0,.4,85,0],[4,14,22,.50,0,.4,85,0]],
  l:[[.24,58,-30,.46,0,.4,40,0],[.50,46,-40,.44,0,.4,40,.3],[.74,44,-6,.40,0,.5,20,1],[.94,38,-4,.38,0,.6,10,1],[1.36,40,-2,.38,0,.6,10,1],[1.46,20,8,.42,0,.4,60,.3],[1.58,14,22,.50,0,.4,85,0],[4,14,22,.50,0,.4,85,0]],
  body:[[.20,-4,6,3],[.38,-2,-6,-3],[.56,10,0,0],[.74,30,0,0],[.94,54,4,0],[1.10,52,4,0],[1.26,54,4,0],[1.36,57,4,0],[1.48,46,0,0],[1.62,40,0,0],[4,38,0,0]],
  hips:[[.20,.02,-.06,-.02],[.38,-.02,-.08,-.02],[.58,0,-.12,0],[.76,0,-.20,-.04],[.94,0,-.27,-.08],[1.10,0,-.262,-.08],[1.28,0,-.27,-.09],[1.38,0,-.27,-.13],[1.50,0,-.18,.04],[1.64,0,-.14,.04],[4,0,-.14,.04]], head:[[.40,-8,0,.1],[.76,-16,0,0],[.96,-36,0,0],[1.12,-36,6,0],[1.24,-36,-4,0],[1.36,-38,0,.3],[1.46,-30,0,1],[4,-26,0,.9]],
  right:[[.06,.22,.25,-.10,.10],[.38,.54,.28,-.06,.10],[.66,.82,.33,-.16,.09]], left:[[.20,.38,-.26,-.10,.10],[.54,.68,-.33,.08,.14]] } };
// How the charge ends: he digs his heels in and slides, with his arms going round, and needs a moment to get his balance and his breath back.
const skid = { name:'slide to a stop', side:'parryL', calls:true, total:1.55, aim:0, ...HURT.skid, hits:[{ at:98, end:99, by:'r' }], go:[[0,0],[1,0]], from:{ r:[14,22,.50,0,.4,85,0], l:[14,22,.50,0,.4,85,0], body:[38,0,0], hips:[0,-.14,.04], head:[-26,0,.9], right:[.21,0,.10], left:[-.21,0,-.10] }, tracks:{
  r:[[.16,60,20,.58,0,.5,40,0],[.34,80,50,.58,0,.5,30,0],[.50,86,0,.58,0,.5,30,0],[.80,28,-52,.50,0,.3,20,.4],[1.24,26,-50,.50,0,.3,20,.4]], l:[[.16,70,30,.58,0,.5,40,0],[.34,84,-10,.58,0,.5,30,0],[.50,84,44,.58,0,.5,30,0],[.80,28,-52,.50,0,.3,20,.4],[1.24,26,-50,.50,0,.3,20,.4]],
  body:[[.14,0,0,0],[.28,-16,4,5],[.42,-8,-4,-6],[.60,12,3,3],[.82,30,0,0],[1.02,26,0,0],[1.20,31,0,0],[1.36,20,0,0]], hips:[[.14,0,-.17,-.10],[.30,.02,-.19,-.14],[.46,-.02,-.15,-.06],[.80,0,-.13,.0],[1.02,0,-.11,0],[1.20,0,-.13,0]], head:[[.20,4,0,.8],[.50,-4,8,.5],[.84,8,0,.6],[1.02,2,0,.2],[1.20,8,0,.6]],
  right:[[0,.12,.27,.20,.04],[.58,.76,.25,.05]], left:[[.04,.18,-.27,.26,.05],[.72,.90,-.25,.0]] } };

export const SUMO_MOVES={}; for (const [k,m] of Object.entries({ palm, palm2, palm3, grab, hold, tackle, skid })) { const from={ palm2:'palm', palm3:'palm2' }[k], was=SUMO_MOVES[from];
  SUMO_MOVES[k]=drawn({ ...m, id:k, turns:0, stays:k==='tackle', ...(was?{ after:{ lines:was.lines, chain:was.chain, feet:was.footing.map(f => f(was.chain)) } }:{}), hits:m.hits.map(h => ({ damage:m.damage, posture:m.posture, heavy:!!m.heavy, side:m.side, tall:1.9, ...h })) }); }
export const SUMO_UNPARRYABLE=['grab','tackle'];

const KNEEL={ body:[30,0,0], hips:[0,-.30,-.02] }, PROP=[14,-52,.52,0,.3,60,0];
const KNELT={ body:KNEEL.body, hips:KNEEL.hips, right:[.27,0,.18], left:[-.24,.03,-.28], r:PROP, l:PROP, head:[14,0,.3] };
// How someone behind him has him, from the moment the critical strike can't be stopped until it lands: bolt upright, his arms stiff. He doesn't turn round.
const CAUGHT={ r:[84,4,.56,0,.5,40,0], l:[76,-14,.56,0,.5,40,0], body:[-10,-6,2], hips:[0,-.04,.05], head:[-20,6,1] };
const ONTO=(a, b) => ({ ...a, ...Object.fromEntries(Object.entries(b).map(([k,v]) => [k,[...(a[k]||[]),...v]])) });
const PIERCED={ r:[[.10,90,24,.58,0,.5,50,0],[.35,84,18,.57,0,.5,50,0]], l:[[.10,104,-24,.50,0,.6,20,0],[.22,120,-40,.44,10,.5,0,.4],[.35,122,-38,.44,10,.5,0,.4]], body:[[.08,-22,-6,3],[.22,-26,-10,5],[.35,-19,-10,5]], hips:[[.08,0,-.06,.12],[.35,0,-.08,.13]], head:[[.08,-26,8,1],[.35,-18,14,.8]] };
export const SUMO_CLIPS=Object.fromEntries(Object.entries({
  guard:{ total:1 },
  // thrown back by a parry, stretched to as long as he is locked: his palm is knocked up and he rocks back on his heels
  recoil:{ total:.85, tracks:{ r:[[.08,40,20,.56,0,.4,70,0],[.18,80,50,.60,0,.5,40,0],[.28,96,58,.60,0,.5,30,0],[.50,66,-6,.52,0,.4,40,0]], l:[[.12,64,-6,.54,0,.4,40,0],[.32,80,8,.57,0,.4,40,0],[.56,46,-30,.46,0,.4,50,0]], body:[[.12,-12,-22,5],[.28,-17,-26,7],[.54,0,-8,2]], hips:[[.14,.02,-.08,-.09],[.34,.02,-.11,-.11],[.60,0,-.09,-.03]], head:[[.12,-18,8,.6],[.34,-14,10,.4]], right:[[.04,.24,.25,-.24]], left:[[.46,.64,-.29,-.03]] } },
  // on one knee after a posture break, propped on both hands
  stagger:{ total:3, tracks:{ both:[[.18,56,0,.54,0,.4,40,0],[.42,14,-50,.53,0,.3,60,0],[1.2,...PROP],[2.0,13,-51,.53,0,.3,60,0],[2.5,...PROP]], body:[[.14,-12,10,0],[.42,...KNEEL.body],[1.2,35,-4,-3],[2.0,31,4,3],[2.5,35,0,0]], hips:[[.42,...KNEEL.hips],[2.55,...KNEEL.hips]], head:[[.16,-20,0,.6],[.46,14,0,.4],[1.0,18,16,.3],[1.6,14,-16,.4],[2.2,18,14,.3],[2.6,8,0,0]], left:[[.06,.34,-.24,-.28,.05,.03],[2.52,2.80,-.29,-.03]], right:[[.22,.42,.27,.18]] } },
  // a critical strike: he folds over it, and is thrown back when it comes out (boss-view.js adds the pull of each weapon)
  struck:{ total:1.5, from:KNELT, tracks:{ both:[[.12,8,-34,.44,20,.4,20,.3],[.34,4,-28,.42,24,.4,20,.3],[.46,40,0,.54,0,.5,40,0],[.60,70,40,.60,0,.5,40,0],[.78,78,24,.58,0,.5,40,0],[1.05,46,-28,.46,0,.4,50,0]], body:[[.12,40,-2,1],[.34,46,-5,2],[.48,6,-12,5],[.62,-22,-14,6],[.80,-16,-6,0],[1.05,8,4,-3]], hips:[[.14,0,-.32,.0],[.36,0,-.32,.02],[.58,0,-.19,-.10],[.80,0,-.15,-.12],[1.10,0,-.10,-.04]], head:[[.12,20,0,.6],[.36,22,0,.4],[.50,0,0,1],[.66,-22,0,.9],[.95,-6,8,.3]], left:[[.40,.60,-.25,-.32],[1.10,1.32,-.29,-.03]], right:[[.60,.84,.25,-.12],[1.30,1.44,.29,.05]] } },
  seized:{ total:.85, stays:true, tracks:Object.fromEntries(Object.entries(CAUGHT).map(([k,v]) => [k,[[.10,...v],[.85,...v]]])) },
  // struck from behind: when the weapon comes out he stumbles forwards, his arms going round, and just keeps his feet
  pierced:{ total:1.5, from:CAUGHT, go:[[.36,0],[.86,.95]], tracks:ONTO(PIERCED,{ r:[[.50,60,40,.60,0,.5,30,0],[.68,84,-20,.58,0,.4,30,0],[.88,30,-46,.52,0,.3,50,0],[1.16,28,-40,.44,0,.4,55,0]], l:[[.50,80,0,.58,0,.5,30,0],[.68,70,46,.60,0,.5,30,0],[.88,34,-44,.52,0,.3,50,0],[1.16,30,-38,.44,0,.4,55,0]],
    body:[[.46,6,-6,2],[.62,36,4,4],[.80,46,-4,-4],[.98,38,2,2],[1.20,18,0,0]], hips:[[.50,0,-.10,.08],[.66,0,-.18,.08],[.86,0,-.24,.02],[1.04,0,-.20,-.02],[1.24,0,-.10,0]], head:[[.48,-24,4,1],[.66,-24,0,.8],[.86,-16,0,.4],[1.04,-20,10,.6],[1.24,-8,0,.2]], left:[[.38,.60,-.24,.22,.10],[1.24,1.44,-.29,-.03]], right:[[.58,.82,.25,.16,.10]] }) },
  // struck dead from behind: down on both knees, and flat on his great belly, which rocks him once more
  felled:{ total:2.2, stays:true, from:CAUGHT, tracks:ONTO(PIERCED,{ r:[[.52,60,-10,.56,0,.2,30,0],[.78,26,-60,.58,0,0,10,.3],[1.14,20,-50,.56,0,.1,10,.3],[1.46,40,60,.58,0,.4,10,0],[1.60,44,78,.60,0,.5,0,0],[2.2,44,78,.60,0,.5,0,0]], l:[[.52,86,-20,.54,0,.3,30,0],[.78,30,-62,.58,0,0,10,.3],[1.14,34,-60,.56,0,0,10,.3],[1.46,70,-30,.58,0,.4,10,0],[1.60,74,-30,.60,0,.5,0,0],[2.2,74,-30,.60,0,.5,0,0]],
    body:[[.48,2,-8,4],[.78,10,-2,0],[1.00,16,2,-4],[1.20,26,4,-5],[1.56,84,0,0],[1.70,79,0,2],[1.86,84,0,0],[2.2,83,0,0]], hips:[[.48,0,-.12,.08],[.80,0,-.34,.0],[1.20,0,-.33,.02],[1.56,0,-.36,.12],[1.70,0,-.33,.12],[1.86,0,-.36,.12],[2.2,0,-.355,.12]], head:[[.50,-20,8,1],[.80,4,0,.6],[1.02,18,-12,.3],[1.24,20,-14,.3],[1.60,-20,-18,.2],[2.2,-20,-20,.2]], right:[[.42,.74,.25,-.24,.05,.02],[1.24,1.56,.25,-.36,.02,.03]], left:[[.46,.78,-.25,-.20,.05,.02],[1.28,1.60,-.25,-.36,.02,.03]] }) },
  // struck dead on his knee: he holds his belly, looks up once more, and goes over backwards like a tree
  slain:{ total:2.2, stays:true, from:KNELT, tracks:{ r:[[.12,8,-34,.44,20,.4,20,.3],[.34,4,-28,.42,24,.4,20,.3],[.48,36,-10,.52,0,.5,40,0],[.70,-8,-36,.38,50,.4,0,.2],[.96,-10,-38,.38,50,.4,0,.2],[1.16,44,20,.54,0,.5,30,0],[1.42,82,28,.60,0,.5,10,0],[2.2,82,28,.60,0,.5,10,0]], l:[[.12,8,-34,.44,20,.4,20,.3],[.34,4,-28,.42,24,.4,20,.3],[.48,40,-6,.52,0,.5,40,0],[.70,-4,-40,.38,48,.4,0,.2],[.96,-6,-42,.38,48,.4,0,.2],[1.16,50,10,.54,0,.5,30,0],[1.42,80,6,.60,0,.5,10,0],[2.2,80,6,.60,0,.5,10,0]],
    body:[[.12,40,-2,1],[.34,46,-5,2],[.48,8,-8,4],[.72,14,-2,-2],[.92,4,0,2],[1.12,-20,0,0],[1.42,-84,0,0],[1.54,-77,0,3],[1.68,-84,0,0],[2.2,-84,0,0]], hips:[[.14,0,-.32,.0],[.36,0,-.32,.02],[.60,0,-.32,-.08],[.96,0,-.34,-.12],[1.16,0,-.36,-.20],[1.42,0,-.38,-.28],[1.54,0,-.35,-.28],[1.68,0,-.38,-.28],[2.2,0,-.38,-.28]], head:[[.12,20,0,.6],[.36,22,0,.4],[.50,-10,0,1],[.72,18,0,.4],[.94,-18,8,.8],[1.16,-10,10,.5],[1.42,16,8,.3],[1.60,4,10,.3],[2.2,4,10,.3]], right:[[1.06,1.40,.30,.16,.10,.02]], left:[[1.10,1.46,-.30,.22,.12,.02]] } },
  ignite:{ total:.2, burst:.1 }, // he has no second phase
  defeat:{ total:2.4, stays:true, tracks:{ both:[[.25,80,30,.58,0,.5,40,0],[.80,40,-40,.54,0,.2,30,0],[1.25,34,-52,.54,0,.2,20,.2],[1.75,46,66,.60,0,.5,0,0],[2.4,46,66,.60,0,.5,0,0]], body:[[.25,-16,8,4],[.85,16,4,2],[1.30,24,0,-2],[1.72,84,0,0],[1.86,79,0,2],[2.02,84,0,0],[2.4,83,0,0]], hips:[[.25,0,-.06,-.06],[.85,0,-.34,.0],[1.30,0,-.33,.02],[1.72,0,-.36,.12],[1.86,0,-.33,.12],[2.02,0,-.36,.12],[2.4,0,-.355,.12]], head:[[.25,-20,0,1],[.85,10,0,.5],[1.35,18,10,.3],[1.8,-20,16,.2],[2.4,-20,18,.2]], right:[[.30,.70,.25,-.22,.05,.02],[1.40,1.72,.25,-.36,.02,.03]], left:[[.45,.85,-.25,-.24,.05,.02],[1.45,1.76,-.25,-.36,.02,.03]] } },
  // he has won: one leg high out to the side, a stamp that shakes the ground, and down into his low stand with his hands on his knees
  victory:{ total:2.4, stays:true, tracks:{ r:[[.35,20,-54,.42,0,.6,30,0],[.80,44,-46,.52,0,.6,30,0],[1.16,34,-56,.40,0,.7,30,0],[1.6,30,-58,.36,0,.8,30,0],[2.4,30,-58,.36,0,.8,30,0]], l:[[.35,20,-54,.42,0,.6,30,0],[.80,30,-58,.40,0,.7,30,0],[1.16,34,-56,.40,0,.7,30,0],[1.6,30,-58,.36,0,.8,30,0],[2.4,30,-58,.36,0,.8,30,0]],
    body:[[.30,24,0,0],[.80,12,0,-26],[.96,14,0,-24],[1.14,26,0,3],[1.40,20,0,0],[1.8,6,0,0],[2.4,6,0,0]], hips:[[.30,0,-.16,-.02],[.78,-.14,-.03,-.02],[.94,-.13,-.04,-.02],[1.14,0,-.24,-.02],[1.45,0,-.20,-.03],[2.4,0,-.20,-.03]], head:[[.30,-10,0,0],[.80,-6,12,.1],[1.14,-16,0,.9],[1.6,-10,0,0],[2.4,-8,0,0]], right:[[.34,.80,.52,0,.02,.36],[.94,1.10,.32,.02,.0]], left:[[.14,.30,-.24,0,.04],[1.18,1.34,-.32,.02,.05]] } },
}).map(([k,m]) => [k,drawn(m)]));

// A heavy waddle, his weight going from one foot to the other. phase 0..1 is one step with each foot; f and s are -1..1, how much of it goes forwards and to the right; k how fast.
// calm 1: he stands upright with his hands on his belt. stoop 1: he bends down to look at something on the ground.
export const STRIDE={ cycle:.78, speed:2.9 };
export function bossWalk(phase, f, s, k, calm=1, stoop=0) {
  calm=Math.max(0,Math.min(1,calm))*(1-stoop); const o=bossPose(SUMO_CLIPS.guard,0), foot=u => { u=((u%1)+1)%1; return u<.5?[.5-u*2,0]:[-.5+(u-.5)*2,Math.sin((u-.5)*2*Math.PI)]; }, L=.72*k, a=foot(phase), b=foot(phase+.5), w=Math.sin((phase+.25)*2*Math.PI), beat=Math.sin(phase*2*Math.PI);
  o.fr=[.29-.09*calm*(1-k)+a[0]*L*s,a[1]*.13*k,.05*(1-k)+a[0]*L*f]; o.fl=[-.29+.09*calm*(1-k)+b[0]*L*s,b[1]*.13*k,-.03*(1-k)+b[0]*L*f];
  o.p=[.055*beat*k,-.115+.085*calm-.01*k+.025*k*Math.cos(phase*4*Math.PI),0]; o.c=[8-6*calm+6*k*Math.max(0,f)+24*stoop,-9*w*k*f,-6*beat*k]; o.turn=8*w*k*f; o.tilt=4*beat*k; o.look=-5+4*calm-4*k*Math.max(0,f)+10*stoop; o.bob=-.022*k*Math.cos(phase*4*Math.PI-1.1); o.sway=10*k*f+8*k*Math.sin(phase*4*Math.PI);
  const chest=trunk(o).chest; for (const [h,n] of [['r',1],['l',-1]]) { const g=-n*w*k*f, mix=(x,y) => x+(y-x)*calm, v=aimed(mix(26-4*g,54)*n,mix(-30+12*g,-58+8*g)), far=mix(.42,.40); o[h]=add(put(chest,[BODY.shoulder[0]*n,BODY.shoulder[1]-BODY.spine,0]),chest.x.map((_,j) => chest.x[j]*v[0]+chest.y[j]*v[1]+chest.z[j]*v[2]),far); o[h+'c']=mix(0,30); o[h+'e']=mix(.42,.6); o[h+'k']=mix(55,0); o[h+'f']=mix(0,.5); }
  return o; }
