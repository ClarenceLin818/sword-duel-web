// The Scoutmaster: a tall, thin opponent who fights with nothing but his very long arms. His size, moves and skeleton.
// No drawing and no rules here, only numbers, so that both games can use it. Same layout as boss-moves.js.
// Poses are drawn at a fighter's size and grown by SCALE. Metres, seconds, degrees; [right, up, forward].
import { blows } from './numbers.js';
const HURT=blows('scoutmaster'); // damage and posture of every attack
export const SCALE = 1.5;
export const BODY = { hip:.64, spine:.74, shoulder:[.20,1.13,0], neck:1.20, head:1.46, upper:.46, fore:.50, thigh:.32, shin:.29, hipX:.10, ankle:.06, hand:.18, mallow:.10, thick:.08 };
// upper, fore: arm lengths, the second up to the palm. hand: from there to the fingertips. thick: how fat the hand is when it hits.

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
const trunk = q => { const [pitch,yaw,roll]=q.c, S=BODY, pelvis=frame([q.p[0],S.hip+q.p[1],q.p[2]],pitch*.35,q.turn,roll*.4); return { pelvis, chest:frame(put(pelvis,[0,S.spine-S.hip,0]),pitch,yaw,roll) }; };
// r, l: the palms. rc, lc: how far the fingers bend towards his middle, degrees. re, le: how high the elbows are held, 0 to 1.
export function bossBones(q) {
  const S=BODY, [pitch,yaw,roll]=q.c, L=trunk(q); L.head=frame(put(L.chest,[0,S.neck-S.spine,0]),pitch*.3+q.look,yaw*.25,roll*.5+q.tilt);
  for (const [s,k] of [['r',1],['l',-1]]) {
    const sh=put(L.chest,[S.shoulder[0]*k,S.shoulder[1]-S.spine,0]), e=q[s+'e'], [el,hand]=bend(sh,q[s],S.upper,S.fore,add(L.chest.x.map(v => v*k*.9),[0,-.8+1.6*e,-.3])), y=unit(sub(hand,el)), a=q[s+'c']*R;
    const inner=unit(sub(add(L.chest.x.map(v => -v*k),L.chest.z,.35),y.map(v => v*dot(add(L.chest.x.map(v => -v*k),L.chest.z,.35),y)))), palm=add(inner.map(v => v*Math.cos(a)),y,-Math.sin(a)); // the palms face each other
    L['arm_'+s]=pointing(sh,sub(el,sh),L.chest.z); L['fore_'+s]=pointing(el,y,L.chest.z); L['hand_'+s]=pointing(hand,add(y.map(v => v*Math.cos(a)),inner,Math.sin(a)),palm);
    const f=q['f'+s], hip=put(L.pelvis,[S.hipX*k,0,0]), [knee,ankle]=bend(hip,[f[0],f[1]+S.ankle,f[2]],S.thigh,S.shin,[k*.35,0,1]);
    L['thigh_'+s]=pointing(hip,sub(knee,hip),[0,0,1]); L['shin_'+s]=pointing(knee,sub(ankle,knee),[0,0,1]); L['foot_'+s]=frame(ankle,Math.min(50,f[1]*160),-k*10,0); }
  L.scarf=frame(put(L.chest,[0,.40,.14]),pitch*.3+q.c[0]*.1+Math.max(-12,-q.look*.2),yaw+(q.turn-yaw)*.4,roll*.2);
  return L; }
// Where his arms are, in real metres: [elbow, fingertips] for each. This is what hits.
export function bossSticks(q) { const B=bossBones(q), o={}; for (const s of ['r','l']) { const h=B['hand_'+s]; o[s]=[B['fore_'+s].at,add(h.at,h.y,BODY.hand)].map(v => v.map(x => x*SCALE)); } return o; }
// How far a pose asks a hand to be beyond the end of its arm. Zero for every move.
export const bossStretch = q => { const B=bossBones(q); return Math.max(...['r','l'].map(s => len(sub(B['hand_'+s].at,q[s])))); };

// ---------- poses out of tracks ----------
const ease = x => x<=0?0:x>=1?1:x*x*(3-2*x);
// Smooth through the keys without overshooting (a monotone cubic).
const track = (K, t) => { const n=K.length; if (t<=K[0][0]||n===1) return K[0].slice(1); if (t>=K[n-1][0]) return K[n-1].slice(1); let i=1; while (K[i][0]<t) i++; const a=K[i-2], b=K[i-1], c=K[i], d=K[i+1], h=c[0]-b[0], u=(t-b[0])/h, u2=u*u, u3=u2*u;
  return b.slice(1).map((_,j) => { j++; const y0=b[j], y1=c[j], s=(y1-y0)/h, sl=(p,q,r) => { const m0=(q[j]-p[j])/(q[0]-p[0]), m1=(r[j]-q[j])/(r[0]-q[0]); return m0*m1<=0?0:2*m0*m1/(m0+m1); }, m0=a?sl(a,b,c):0, m1=d?sl(b,c,d):0; return y0*(2*u3-3*u2+1)+h*m0*(u3-2*u2+u)+y1*(3*u2-2*u3)+h*m1*(u3-u2); }); };
export const along = (go, t) => { if (t<=go[0][0]) return go[0][1]; for (let i=1;i<go.length;i++) if (t<=go[i][0]) return go[i-1][1]+(go[i][1]-go[i-1][1])*ease((t-go[i-1][0])/(go[i][0]-go[i-1][0])); return go.at(-1)[1]; };
const aimed = (side, up) => [Math.sin(side*R)*Math.cos(up*R),Math.sin(up*R),Math.cos(side*R)*Math.cos(up*R)];
// How he stands: stooped, his hands hanging in front of his knees.
// Every part of him has a track of its own, a list of [time, values...]:
// r, l, or both: an arm: where the palm is from the shoulder, as the chest is turned: [degrees outwards from straight ahead, degrees up (more than 90 is behind his head), how far, bend of the fingers inwards, how high the elbow is].
// body: chest [bend, turn, lean]; the hips follow its turn, a little earlier. hips: [right, up, forward]. head: [nod, tilt, how far the mouth is open].
// right, left: steps as [foot leaves, foot lands, x, z, height], seen from his middle when it lands; in between it stays where it is on the floor.
const REST={ arm:[24,-66,.86,14,.10], body:[15,0,0], hips:[0,-.045,0], head:[-9,0,0], fr:[.13,0,.05], fl:[-.13,0,-.05] }, LEAD=.08;
// hold: he has someone in his hands: [from, to] in between his palms follow them, see HOLD.
function drawn(m) {
  const K=m.tracks||{}, end=m.stays?null:m.total, start=m.after&&(name => track(m.after.lines[name],m.after.chain)), line=(name,rest,keys=K[name]||[]) => [[0,...(m.from?.[name]||start?.(name)||rest)],...keys,...(end?[[end,...rest]]:[])];
  const lines={ r:line('r',REST.arm,K.r||K.both), l:line('l',REST.arm,K.l||K.both), body:line('body',REST.body), hips:line('hips',REST.hips), head:line('head',REST.head) };
  const go=t => m.go?along(m.go,t)/SCALE:0, feet=['right','left'].map((name,i) => { const rest=(m.after?m.after.feet[i]:m.from?.[name])||(i?REST.fl:REST.fr), steps=(K[name]||[]).map(([a,b,x,z,h=.07,y=0]) => ({ a, b, h, to:[x,y,z+go(b)] }));
    return t => { let at=rest; for (const s of steps) { if (t>=s.b) { at=s.to; continue; } if (t>s.a) { const u=(t-s.a)/(s.b-s.a), e=ease((u-.12)/.76); at=at.map((v,j) => v+(s.to[j]-v)*e); at[1]+=s.h*Math.sin(u*Math.PI); } break; } return [at[0],at[1],at[2]-go(t)]; }; });
  return { ...m, lines, footing:feet }; }
export function bossPose(clip, t, far=1) {
  t=Math.max(0,Math.min(clip.total,t)); const L=clip.lines, h=track(L.head,t), q={ p:track(L.hips,t), c:track(L.body,t), turn:track(L.body,t+LEAD)[1]*.55, look:h[0], tilt:h[1], jaw:h[2], spin:0, up:0, fr:clip.footing[0](t), fl:clip.footing[1](t) }, chest=trunk(q).chest;
  if (clip.shakes) { const [a,b,much]=clip.shakes, k=ease((t-a)/.08)*(1-ease((t-b+.12)/.12)); q.look+=much*k*Math.sin(t*61); q.tilt+=much*1.3*k*Math.sin(t*47); q.c[2]+=much*.35*k*Math.sin(t*53); }
  for (const [s,k] of [['r',1],['l',-1]]) { const [out,up,far,curl,e]=track(L[s],t); q[s]=add(put(chest,[BODY.shoulder[0]*k,BODY.shoulder[1]-BODY.spine,0]),(v => chest.x.map((_,j) => chest.x[j]*v[0]+chest.y[j]*v[1]+chest.z[j]*v[2]))(aimed(out*k,up)),far); q[s+'c']=curl; q[s+'e']=e; }
  if (clip.holds) { const k=ease(t/.16)*(1-ease((t-HOLD.release)/.10)), [ahead,lift]=carried(t); if (k>0) for (const [s,n] of [['r',1],['l',-1]]) { const to=[n*.175,(lift+1.02)/SCALE,ahead/SCALE-.01]; q[s]=q[s].map((v,j) => v+(to[j]-v)*k); q[s+'c']+=(38-q[s+'c'])*k; q[s+'e']+=(.12-q[s+'e'])*k; } }
  return q; }
export const mixPose = (a, b, k) => { const o={}; for (const c in b) o[c]=Array.isArray(b[c])?b[c].map((v,j) => a[c][j]+(v-a[c][j])*k):a[c]+(b[c]-a[c])*k; return o; };

// ---------- the hug ----------
// Seconds into `hold`: in his arms by near, lifted from up[0] to up[1], he screams from scream[0] to scream[1], and it hurts at hurts. At release he throws them down.
// ahead, lift: where the feet of whoever he holds are then, in real metres: their face is just in front of his eyes.
export const HOLD={ near:.20, up:[.26,.72], scream:[1.00,2.10], hurts:1.10, release:2.28, ahead:.88, lift:.68 };
export function carried(t, from=HOLD.ahead) { const k=ease((t-HOLD.up[0])/(HOLD.up[1]-HOLD.up[0])), down=ease((t-HOLD.scream[1])/(HOLD.release-HOLD.scream[1])); return [from+(HOLD.ahead-from)*ease(t/HOLD.near)+.10*down,HOLD.lift*k-.16*down]; }

// ---------- attacks ----------
// hits, go, aim, chain, front, tall: as in boss-moves.js.
const swipe = { name:'Long swipe', side:'parryL', total:1.45, aim:.46, chain:.86, ...HURT.swipe, hits:[{ at:.60, end:.78, by:'r' }], go:[[.34,0],[.68,.95]], tracks:{
  r:[[.18,78,-22,.80,0,.3],[.34,122,8,.88,-14,.5],[.44,132,14,.92,-24,.5],[.52,116,4,.945,-28,.4],[.60,76,-3,.95,-20,.3],[.68,20,-3,.95,0,.3],[.77,-34,-4,.90,22,.4],[.88,-62,-14,.76,30,.4],[1.04,-54,-34,.72,26,.3],[1.24,-4,-58,.80,18,.2]],
  l:[[.30,40,-44,.70,10,.3],[.56,70,-34,.80,-4,.4],[.76,100,-28,.86,-10,.4],[1.00,84,-40,.86,0,.3]],
  body:[[.20,8,-24,4],[.40,3,-46,7],[.50,6,-40,5],[.60,13,-14,1],[.70,18,16,-3],[.82,19,40,-6],[.96,18,42,-6],[1.20,16,16,-2]], hips:[[.36,.04,-.07,-.06],[.62,0,-.11,.03],[.84,-.03,-.10,.05],[1.20,0,-.06,.01]], head:[[.40,-12,8,.2],[.62,-10,-4,.5],[.90,-10,-6,.2]],
  left:[[.30,.60,-.15,.22,.09],[1.12,1.34,-.13,-.05]], right:[[.72,.98,.13,.0]] } };
const swipe2 = { name:'Other hand', side:'parryR', total:1.40, aim:.34, chain:.82, ...HURT.swipe2, hits:[{ at:.54, end:.72, by:'l' }], go:[[.26,0],[.62,.95]], tracks:{
  l:[[.14,112,-6,.90,-10,.4],[.28,130,12,.92,-22,.5],[.38,132,15,.93,-26,.5],[.46,116,4,.945,-28,.4],[.54,76,-3,.95,-20,.3],[.62,20,-3,.95,0,.3],[.71,-34,-4,.90,22,.4],[.82,-62,-14,.76,30,.4],[.98,-54,-34,.72,26,.3],[1.20,-4,-58,.80,18,.2]],
  r:[[.16,-30,-38,.70,20,.3],[.42,50,-36,.78,0,.4],[.70,100,-28,.86,-10,.4],[.94,84,-40,.86,0,.3]],
  body:[[.14,12,50,-7],[.32,4,50,-7],[.44,6,40,-5],[.54,13,14,-1],[.64,18,-16,3],[.76,19,-40,6],[.90,18,-42,6],[1.16,16,-16,2]], hips:[[.28,-.04,-.07,-.05],[.56,0,-.11,.03],[.78,.03,-.10,.05],[1.14,0,-.06,.01]], head:[[.32,-12,-8,.2],[.56,-10,4,.5],[.86,-10,6,.2]],
  right:[[.24,.54,.15,.22,.09],[1.12,1.32,.13,.05]], left:[[.66,.92,-.13,-.05]] } };
const slam = { name:'Both arms down', side:'parryL', heavy:true, slam:true, total:2.00, aim:.60, ...HURT.slam, hits:[{ at:.84, end:.93, by:'both', tall:1.5, front:2.45 }], go:[[.52,0],[.84,1.0]], tracks:{
  both:[[.18,34,-30,.70,0,.4],[.34,30,40,.80,-6,.7],[.50,16,112,.90,-20,.8],[.60,12,126,.93,-26,.8],[.68,11,112,.95,-26,.7],[.74,9,76,.95,-16,.5],[.81,8,34,.95,-6,.4],[.88,7,2,.95,-14,.3],[.94,7,-7,.93,-22,.3],[1.08,8,-4,.91,-20,.3],[1.40,9,-7,.92,-20,.2],[1.66,18,-44,.84,0,.1]],
  body:[[.20,18,0,0],[.50,-10,0,0],[.62,-14,0,0],[.71,-6,0,0],[.80,18,0,0],[.89,46,0,0],[1.02,42,0,0],[1.38,45,0,0],[1.66,26,0,0]], hips:[[.20,0,-.10,-.02],[.54,0,.03,-.04],[.70,0,.01,.0],[.82,0,-.09,.05],[.91,0,-.19,.03],[1.04,0,-.16,.02],[1.38,0,-.18,.02],[1.70,0,-.08,0]], head:[[.50,-16,0,.5],[.82,-14,0,.8],[1.10,-26,0,.2],[1.40,-22,6,0]],
  right:[[.40,.72,.15,.20,.10],[1.44,1.70,.13,.05]], left:[[.80,1.02,-.15,-.10]] } };
// Can't be blocked or parried. Both arms spread as wide as they go and turn red, then they close.
const grab = { name:'Scoutmaster’s hug', side:'parryL', heavy:true, total:2.65, aim:1.02, ...HURT.grab, hits:[{ at:1.20, end:1.34, by:'both', front:2.05 }], go:[[.92,0],[1.24,1.35]], tracks:{
  both:[[.20,46,-44,.80,6,.2],[.44,80,-4,.92,-8,.4],[.62,94,14,.95,-16,.5],[.84,100,20,.95,-22,.5],[1.00,106,22,.95,-26,.5],[1.10,96,14,.95,-24,.5],[1.18,62,0,.93,-6,.5],[1.26,18,-10,.82,24,.5],[1.34,-14,-13,.66,48,.5],[1.46,-26,-14,.58,56,.4],[1.70,-24,-17,.58,54,.4],[1.94,-20,-20,.60,48,.3],[2.24,14,-48,.74,24,.2]],
  body:[[.24,20,0,0],[.60,-4,0,0],[.86,-9,3,2],[1.02,-12,0,0],[1.14,0,0,0],[1.26,20,0,0],[1.40,27,0,0],[1.70,25,0,0],[1.94,22,6,3],[2.24,18,0,0]], hips:[[.24,0,-.10,0],[.64,0,.02,-.02],[1.00,0,.03,-.05],[1.26,0,-.09,.05],[1.44,0,-.12,.04],[1.90,0,-.10,.03],[2.24,0,-.06,0]], head:[[.40,-4,10,.1],[.70,6,-12,.3],[1.00,8,8,.5],[1.24,-12,0,.7],[1.46,4,0,.1],[1.74,18,0,0],[1.90,12,14,0],[2.10,-4,-10,0]],
  right:[[.30,.54,.20,-.04],[.94,1.22,.17,.24,.10],[2.10,2.32,.13,.05]], left:[[.52,.74,-.20,.02],[1.24,1.46,-.16,-.06],[2.34,2.54,-.13,-.05]] } };
// He has caught someone: he lifts them to his eyes, tilts his head, draws breath and screams.
const hold = { name:'scream', side:'parryL', heavy:true, holds:true, calls:true, total:3.10, aim:0, ...HURT.hold, hits:[{ at:HOLD.hurts, end:HOLD.hurts+.05, by:'both' }], go:[[0,0],[1,0]], shakes:[HOLD.scream[0],HOLD.scream[1],3.4], from:{ r:[-6,-12,.66,40,.4], l:[-6,-12,.66,40,.4], body:[20,0,0], hips:[0,-.10,.04], head:[-12,0,.5], right:[.17,0,.05], left:[-.16,0,-.10] }, tracks:{
  both:[[2.10,10,2,.62,30,.2],[HOLD.release,14,-6,.90,-6,.3],[2.44,22,-22,.93,-14,.2],[2.70,26,-48,.88,4,.1]],
  body:[[.24,16,0,0],[.70,-2,0,0],[.90,-9,0,0],[1.06,7,0,0],[1.40,8,0,0],[1.80,7,0,0],[2.08,4,0,0],[2.16,-3,0,0],[2.32,24,0,0],[2.50,26,0,0],[2.80,18,0,0]], hips:[[.26,0,-.12,.03],[.72,0,.01,-.02],[.92,0,.02,-.05],[1.06,0,-.02,.0],[2.10,0,-.01,0],[2.32,0,-.10,.03],[2.70,0,-.07,0]],
  head:[[.40,-8,0,.1],[.66,-2,16,0],[.80,-2,18,0],[.94,-12,0,.25],[1.03,5,0,1],[1.50,6,0,.92],[1.96,5,0,1],[2.12,0,0,.5],[2.30,-14,0,.1],[2.70,-10,8,0]],
  left:[[2.12,2.30,-.16,.16],[2.76,2.98,-.13,-.05]], right:[[2.50,2.72,.13,.05]] } };

export const SCOUTMASTER_MOVES={}; for (const [k,m] of Object.entries({ swipe, swipe2, slam, grab, hold })) { const from={ swipe2:'swipe', slam:'swipe2' }[k], was=SCOUTMASTER_MOVES[from];
  SCOUTMASTER_MOVES[k]=drawn({ ...m, id:k, turns:0, ...(was?{ after:{ lines:was.lines, chain:was.chain, feet:was.footing.map(f => f(was.chain)) } }:{}), hits:m.hits.map(h => ({ damage:m.damage, posture:m.posture, heavy:!!m.heavy, side:m.side, tall:1.9, ...h })) }); }
export const SCOUTMASTER_UNPARRYABLE=['grab'];

const KNEEL={ body:[34,0,0], hips:[0,-.33,.02] };
// How someone behind him has him, from the moment the critical strike can't be stopped until it lands: bolt upright, his long arms stiff. He doesn't turn round.
const CAUGHT={ r:[86,4,.90,-26,.5], l:[74,-14,.90,-26,.5], body:[-10,-6,2], hips:[0,-.02,.05], head:[-20,6,1] };
const ONTO=(a, b) => ({ ...a, ...Object.fromEntries(Object.entries(b).map(([k,v]) => [k,[...(a[k]||[]),...v]])) });
// While the weapon is in his back he is bent over it, and one hand gropes behind him for it.
const PIERCED={ r:[[.10,96,30,.94,-30,.5],[.35,90,22,.92,-26,.5]], l:[[.10,110,-24,.84,10,.6],[.22,142,-46,.70,30,.5],[.35,146,-44,.68,34,.5]], body:[[.08,-24,-6,3],[.22,-28,-10,5],[.35,-20,-10,5]], hips:[[.08,0,-.04,.12],[.35,0,-.06,.13]], head:[[.08,-26,8,1],[.35,-18,14,.8]] };
export const SCOUTMASTER_CLIPS=Object.fromEntries(Object.entries({
  guard:{ total:1 },
  // thrown back by a parry, stretched to as long as he is locked: his arm flies up and pulls him round
  recoil:{ total:.85, tracks:{ r:[[.08,50,-10,.88,0,.4],[.18,92,44,.91,-20,.5],[.28,112,56,.92,-24,.5],[.50,80,-6,.88,-6,.4]], l:[[.12,70,-10,.86,-10,.4],[.32,86,8,.90,-14,.4],[.56,56,-34,.86,0,.2]], body:[[.12,-14,-24,5],[.28,-19,-30,7],[.54,0,-10,2]], hips:[[.14,.02,-.05,-.10],[.34,.02,-.08,-.12],[.60,0,-.05,-.03]], head:[[.12,-22,8,.6],[.34,-16,10,.4]], right:[[.04,.24,.17,-.26]], left:[[.46,.64,-.13,-.05]] } },
  // on one knee after a posture break, propped on his long arms
  stagger:{ total:3, tracks:{ both:[[.18,60,0,.86,-10,.4],[.42,26,-50,.84,-14,.3],[1.2,28,-53,.80,-14,.3],[2.0,25,-50,.83,-14,.3],[2.5,28,-54,.80,-14,.3]], body:[[.14,-12,10,0],[.42,...KNEEL.body],[1.2,39,-4,-3],[2.0,35,4,3],[2.5,39,0,0]], hips:[[.42,...KNEEL.hips],[2.55,...KNEEL.hips]], head:[[.16,-20,0,.6],[.46,14,0,.3],[1.0,18,16,.3],[1.6,14,-16,.3],[2.2,18,14,.3],[2.6,8,0,0]], left:[[.06,.34,-.14,-.34,.05,.03],[2.52,2.80,-.13,-.05]], right:[[.22,.42,.15,.20]] } },
  // a critical strike: he folds over it, and is thrown back when it comes out (boss-view.js adds the pull of each weapon)
  struck:{ total:1.5, from:{ body:KNEEL.body, hips:KNEEL.hips, right:[.15,0,.20], left:[-.14,.03,-.34], r:[28,-53,.80,-14,.3], l:[28,-53,.80,-14,.3], head:[14,0,.3] }, tracks:{ both:[[.12,14,-40,.78,10,.4],[.34,8,-34,.74,16,.4],[.46,40,0,.88,-10,.5],[.60,72,40,.93,-22,.5],[.78,80,24,.90,-18,.5],[1.05,54,-30,.86,0,.2]], body:[[.12,44,-2,1],[.34,50,-5,2],[.48,6,-12,5],[.62,-24,-16,6],[.80,-18,-6,0],[1.05,8,4,-3]], hips:[[.14,0,-.35,.05],[.36,0,-.34,.07],[.58,0,-.17,-.10],[.80,0,-.13,-.12],[1.10,0,-.08,-.04]], head:[[.12,22,0,.6],[.36,24,0,.4],[.50,0,0,1],[.66,-24,0,.9],[.95,-6,8,.3]], left:[[.40,.60,-.15,-.40],[1.10,1.32,-.13,-.05]], right:[[.60,.84,.15,-.14],[1.30,1.44,.13,.05]] } },
  seized:{ total:.85, stays:true, tracks:Object.fromEntries(Object.entries(CAUGHT).map(([k,v]) => [k,[[.10,...v],[.85,...v]]])) },
  // struck from behind: when the weapon comes out he pitches forwards and catches himself on both hands, like something with four legs, before he pushes himself up again
  pierced:{ total:1.5, from:CAUGHT, go:[[.36,0],[.84,.95]], tracks:ONTO(PIERCED,{ r:[[.50,40,30,.92,-20,.4],[.64,16,8,.92,-40,.2],[.76,15,-24,.88,-46,.2],[.96,16,-26,.82,-46,.3],[1.16,24,-40,.86,-10,.2]], l:[[.50,60,10,.90,-10,.4],[.66,16,10,.92,-40,.2],[.78,17,-24,.88,-46,.2],[.96,18,-26,.82,-46,.3],[1.16,26,-44,.86,-10,.2]],
    body:[[.46,8,-6,2],[.62,48,2,0],[.76,72,4,-2],[.96,70,-2,2],[1.16,38,0,0]], hips:[[.50,0,-.08,.08],[.66,0,-.13,.02],[.80,0,-.17,-.10],[.98,0,-.15,-.10],[1.20,0,-.07,-.02]], head:[[.48,-26,4,1],[.66,-28,0,.8],[.80,-20,0,.3],[1.00,-34,10,.7],[1.20,-24,0,.4]], left:[[.38,.60,-.14,.26,.12],[1.24,1.44,-.13,-.05]], right:[[.58,.82,.14,.12,.12]] }) },
  // struck dead from behind: down on both knees with his arms hanging, then flat on his face with one hand stretched out
  felled:{ total:2.2, stays:true, from:CAUGHT, tracks:ONTO(PIERCED,{ r:[[.52,60,-10,.92,0,.2],[.78,24,-62,.92,0,0],[1.14,18,-50,.92,0,.1],[1.46,10,60,.95,-6,.4],[1.60,8,84,.95,-4,.5],[2.2,8,84,.95,10,.5]], l:[[.52,90,-20,.88,0,.3],[.78,30,-66,.92,0,0],[1.14,34,-64,.90,0,0],[1.46,60,-50,.90,0,.2],[1.60,64,-52,.90,0,.3],[2.2,64,-52,.90,0,.3]],
    body:[[.48,2,-8,4],[.78,12,-2,0],[1.00,18,2,-4],[1.20,26,4,-5],[1.58,87,0,0],[2.2,87,0,0]], hips:[[.48,0,-.10,.08],[.80,0,-.40,.04],[1.20,0,-.39,.05],[1.58,0,-.50,.14],[2.2,0,-.50,.14]], head:[[.50,-20,8,1],[.80,4,0,.6],[1.02,20,-12,.3],[1.24,22,-14,.3],[1.60,-14,-20,.2],[2.2,-14,-22,.2]], right:[[.42,.74,.14,-.28,.05,.02],[1.24,1.56,.14,-.42,.02,.03]], left:[[.46,.78,-.14,-.24,.05,.02],[1.28,1.60,-.14,-.42,.02,.03]] }) },
  // struck dead on his knee: he paws at the hole, looks up once more and tips over on to his back, his arms wide
  slain:{ total:2.2, stays:true, from:{ body:KNEEL.body, hips:KNEEL.hips, right:[.15,0,.20], left:[-.14,.03,-.34], r:[28,-53,.80,-14,.3], l:[28,-53,.80,-14,.3], head:[14,0,.3] }, tracks:{ r:[[.12,14,-40,.78,10,.4],[.34,8,-34,.74,16,.4],[.48,46,-10,.88,-14,.5],[.70,-10,-34,.54,50,.4],[.96,-12,-36,.54,50,.4],[1.16,40,20,.80,0,.5],[1.42,84,28,.93,-10,.5],[2.2,84,28,.93,-4,.5]], l:[[.12,14,-40,.78,10,.4],[.34,8,-34,.74,16,.4],[.48,50,-6,.88,-14,.5],[.70,-6,-38,.56,48,.4],[.96,-8,-40,.56,48,.4],[1.16,50,10,.80,0,.5],[1.42,82,6,.93,-10,.5],[2.2,82,6,.93,-4,.5]],
    body:[[.12,44,-2,1],[.34,50,-5,2],[.48,8,-8,4],[.72,16,-2,-2],[.92,4,0,2],[1.12,-20,0,0],[1.42,-86,0,0],[1.52,-81,0,0],[1.62,-86,0,0],[2.2,-86,0,0]], hips:[[.14,0,-.35,.05],[.36,0,-.34,.07],[.60,0,-.35,-.08],[.96,0,-.38,-.12],[1.16,0,-.42,-.20],[1.42,0,-.52,-.28],[2.2,0,-.52,-.28]], head:[[.12,22,0,.6],[.36,24,0,.4],[.50,-10,0,1],[.72,20,0,.4],[.94,-18,8,.8],[1.16,-10,10,.5],[1.42,-46,12,.3],[1.60,-56,14,.3],[2.2,-56,14,.3]], right:[[1.06,1.40,.18,.22,.10,.02]], left:[[1.10,1.46,-.18,.30,.12,.02]] } },
  ignite:{ total:.2, burst:.1 }, // he has no second phase
  defeat:{ total:2.4, stays:true, tracks:{ both:[[.25,80,30,.90,-16,.5],[.80,40,-40,.88,-6,.2],[1.25,34,-52,.84,-6,.2],[1.75,28,72,.88,-6,.5],[2.4,28,72,.88,-6,.5]], body:[[.25,-16,8,4],[.85,16,4,2],[1.30,24,0,-2],[1.75,85,0,0],[2.4,86,0,0]], hips:[[.25,0,-.04,-.06],[.85,0,-.40,.02],[1.30,0,-.39,.03],[1.75,0,-.50,.14],[2.4,0,-.50,.14]], head:[[.25,-20,0,1],[.85,10,0,.5],[1.35,18,10,.3],[1.8,-18,16,.2],[2.4,-18,18,.2]], right:[[.30,.70,.14,-.26,.05,.02],[1.40,1.75,.14,-.42,.02,.03]], left:[[.45,.85,-.14,-.30,.05,.02],[1.45,1.78,-.14,-.42,.02,.03]] } },
  // he has won: a stiff salute with one endless arm, his head on one side
  victory:{ total:1.4, stays:true, tracks:{ r:[[.40,60,20,.74,20,.8],[.70,52,38,.60,34,1],[1.4,52,38,.60,34,1]], l:[[.50,70,-80,.94,0,0],[1.4,70,-80,.94,0,0]], body:[[.35,8,0,0],[.70,-6,0,0],[1.4,-5,0,0]], hips:[[.35,0,-.07,0],[.70,0,.01,0],[1.4,0,.01,0]], head:[[.60,-2,0,0],[1.0,2,18,.35],[1.4,2,20,.35]] } },
}).map(([k,m]) => [k,drawn(m)]));

// Long loping strides, his arms swinging loose behind the beat. phase 0..1 is one step with each foot; f and s are -1..1, how much of it goes forwards and to the right; k how fast.
export const STRIDE={ cycle:.86, speed:3.2 };
export function bossWalk(phase, f, s, k) {
  const o=bossPose(SCOUTMASTER_CLIPS.guard,0), foot=u => { u=((u%1)+1)%1; return u<.5?[.5-u*2,0]:[-.5+(u-.5)*2,Math.sin((u-.5)*2*Math.PI)]; }, L=.84*k, a=foot(phase), b=foot(phase+.5), w=Math.sin((phase+.25)*2*Math.PI), late=Math.sin((phase+.25)*2*Math.PI-.8);
  o.fr=[.13-.04*k+a[0]*L*s,a[1]*.17*k,.05*(1-k)+a[0]*L*f]; o.fl=[-.13+.04*k+b[0]*L*s,b[1]*.17*k,-.05*(1-k)+b[0]*L*f];
  o.p=[.03*Math.sin(phase*2*Math.PI)*k,-.045-.05*k+.035*k*Math.cos(phase*4*Math.PI),0]; o.c=[15+9*k*Math.max(0,f),-13*w*k*f,-3*Math.sin(phase*2*Math.PI)*k]; o.turn=9*w*k*f; o.tilt=5*late*k; o.look=-9-6*k*Math.max(0,f);
  const chest=trunk(o).chest; for (const [h,n] of [['r',1],['l',-1]]) { const q=-n*late*k*f, v=aimed((24-6*k)*n,-66+26*q+8*k); o[h]=add(put(chest,[BODY.shoulder[0]*n,BODY.shoulder[1]-BODY.spine,0]),chest.x.map((_,j) => chest.x[j]*v[0]+chest.y[j]*v[1]+chest.z[j]*v[2]),.88-.03*Math.abs(q)); o[h+'c']=14+10*q; }
  return o; }
