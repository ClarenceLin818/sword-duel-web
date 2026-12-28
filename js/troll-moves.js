// The Troll: a tall, stooping spearman, a quarter taller than a player. His size, moves and skeleton. No drawing and no rules here, only numbers, so that both games can use it.
// Laid out like scoutmaster-moves.js. Poses are drawn at a fighter's size and grown by SCALE. Metres, seconds, degrees; [right, up, forward].
import { blows } from './numbers.js';
const HURT=blows('troll'); // damage and posture of every attack
export const SCALE = 1.25;
export const BODY = { hip:.90, spine:1.01, shoulder:[.255,1.46,0], neck:1.49, headZ:.07, upper:.39, fore:.41, thigh:.46, shin:.42, hipX:.12, ankle:.07, tip:1.30, butt:.62, mallow:1.12, thick:.09, quiver:[.05,.22,-.17] };
// upper, fore: arm lengths, the second up to the fist. tip, butt: how far the spear stands out before and behind the place where his right fist holds it. thick: how close the point has to come to hit. quiver: where the spears on his back are, on his chest.

// ---------- skeleton ----------
// Bones as [right, up, forward] columns: { at, x, y, z }, at a fighter's size and from his own middle on the floor.
// x points right, y up along the part (for arms, legs and the spear: from the joint outwards), z forwards.
const add=(a,b,k=1) => [a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k], sub=(a,b) => add(a,b,-1), dot=(a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len=a => Math.sqrt(dot(a,a)), unit=a => { const l=len(a)||1; return [a[0]/l,a[1]/l,a[2]/l]; };
const cross=(a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], R=Math.PI/180;
// yaw: right shoulder forwards; pitch: bending forwards; roll: leaning to his right
const turned = (v, pitch, yaw, roll) => { let [x,y,z]=v, c=Math.cos(roll*R), s=Math.sin(roll*R); [x,y]=[x*c+y*s,y*c-x*s]; c=Math.cos(pitch*R); s=Math.sin(pitch*R); [y,z]=[y*c-z*s,z*c+y*s]; c=Math.cos(yaw*R); s=Math.sin(yaw*R); return [x*c-z*s,y,z*c+x*s]; };
const frame = (at, p, y, r) => ({ at, x:turned([1,0,0],p,y,r), y:turned([0,1,0],p,y,r), z:turned([0,0,1],p,y,r) });
const put = (b, v) => add(add(add(b.at,b.x,v[0]),b.y,v[1]),b.z,v[2]);
const pointing = (at, dir, front) => { const y=unit(dir), z=unit(sub(front,y.map(q => q*dot(front,y)))); return { at, y, z, x:cross(y,z) }; };
const bend = (a, b, l1, l2, pole) => { let d=sub(b,a), L=len(d), far=l1+l2-.004; const y=unit(d); if (L>far) { b=add(a,y,far); L=far; } L=Math.max(L,Math.abs(l1-l2)+.01); const x=(l1*l1-l2*l2+L*L)/(2*L), h=Math.sqrt(Math.max(0,l1*l1-x*x)), n=unit(sub(pole,y.map(q => q*dot(pole,y)))); return [add(add(a,y,x),n,h),b]; };
const trunk = q => { const [pitch,yaw,roll]=q.c, S=BODY, pelvis=frame([q.p[0],S.hip+q.p[1],q.p[2]],pitch*.30,q.turn,roll*.4); return { pelvis, chest:frame(put(pelvis,[0,S.spine-S.hip,0]),pitch,yaw,roll) }; };
const shoulder = (chest, k) => put(chest,[BODY.shoulder[0]*k,BODY.shoulder[1]-BODY.spine,0]);
// Where the spear and both fists really are. A pose that asks for more than his arms can reach moves the whole spear closer, so that a fist never leaves it.
function grip(q, chest) {
  const far=BODY.upper+BODY.fore-.006, R1=shoulder(chest,1), L1=shoulder(chest,-1), near=(v,at) => { const d=sub(v,at), n=len(d); return n>far?add(at,d,far/n):v; }, dir=unit(q.rd), [slide,gap,two]=q.hold;
  let r=near(add(put(chest,q.hand),q.r),R1); if (two>0) for (let i=0;i<30;i++) { const l=add(r,dir,gap), d=sub(near(l,L1),l); r=near(add(r,d,two),R1); }
  const on=add(r,dir,gap), free=near(add(put(chest,q.off),q.l),L1), l=near(free.map((v,i) => v+(on[i]-v)*two),L1); return { r, l, at:add(r,dir,-slide), dir }; }
// hand: his right fist, on his chest. rd: where the spear points; wd: which way the flat of its blade is wide. hold: [how far up the shaft from its usual place the right fist is, how far in front of it the left one is, how much the left one holds on, 0 to 1]. off: the left fist when it is free. r, l: how far each fist is moved from there, for his breathing.
export function bossBones(q) {
  const S=BODY, [pitch,yaw,roll]=q.c, L=trunk(q); L.head=frame(put(L.chest,[0,S.neck-S.spine,S.headZ]),pitch*.25+q.look,yaw*.25,roll*.5+q.tilt);
  const g=grip(q,L.chest), wide=unit(sub(q.wd,g.dir.map(v => v*dot(q.wd,g.dir)))); L.spear={ at:g.at, y:g.dir, x:wide, z:cross(wide,g.dir) };
  for (const [s,k] of [['r',1],['l',-1]]) {
    const sh=shoulder(L.chest,k), pole=add(add(L.chest.x.map(v => v*k*.75),[0,1,0],-.75),L.chest.z,-.45), [el,hand]=bend(sh,g[s],S.upper,S.fore,pole), y=unit(sub(hand,el)); L['arm_'+s]=pointing(sh,sub(el,sh),L.chest.z); L['fore_'+s]=pointing(el,y,L.chest.z);
    // a fist round the shaft: the fingers close across it; a free hand hangs on from the forearm
    const on=s==='r'?1:q.hold[2], along=unit(add(y,g.dir,-dot(y,g.dir)*on*.9)); L['hand_'+s]=pointing(hand,along,on>.5?g.dir:L.chest.z);
    const f=q['f'+s], hip=put(L.pelvis,[S.hipX*k,0,0]), [knee,ankle]=bend(hip,[f[0],f[1]+S.ankle,f[2]],S.thigh,S.shin,[k*.45,0,1]);
    L['thigh_'+s]=pointing(hip,sub(knee,hip),[0,0,1]); L['shin_'+s]=pointing(knee,sub(ankle,knee),[0,0,1]); L['foot_'+s]=frame(ankle,Math.min(50,f[1]*160),-k*12,0); }
  L.crest=frame(put(L.head,[0,.30,.02]),pitch*.25+q.look-(q.late||0),yaw*.25,roll*.5+q.tilt); return L; }
// The spear in real metres: [fist, point]. This is what hits.
export function bossSticks(q) { const b=bossBones(q).spear; return { spear:[b.at,add(b.at,b.y,BODY.tip)].map(v => v.map(x => x*SCALE)) }; }
// How far each fist is from the place on the shaft it should hold.
export const bossStretch = q => { const B=bossBones(q), at=k => add(B['fore_'+k].at,B['fore_'+k].y,BODY.fore), on=x => add(B.spear.at,B.spear.y,q.hold[0]+x); return Math.max(len(sub(at('r'),on(0))),q.hold[2]>.99?len(sub(at('l'),on(q.hold[1]))):0); };

// ---------- poses out of tracks ----------
const ease = x => x<=0?0:x>=1?1:x*x*(3-2*x);
// Smooth through the keys without overshooting (a monotone cubic).
const track = (K, t) => { const n=K.length; if (t<=K[0][0]||n===1) return K[0].slice(1); if (t>=K[n-1][0]) return K[n-1].slice(1); let i=1; while (K[i][0]<t) i++; const a=K[i-2], b=K[i-1], c=K[i], d=K[i+1], h=c[0]-b[0], u=(t-b[0])/h, u2=u*u, u3=u2*u;
  return b.slice(1).map((_,j) => { j++; const y0=b[j], y1=c[j], s=(y1-y0)/h, sl=(p,q,r) => { const m0=(q[j]-p[j])/(q[0]-p[0]), m1=(r[j]-q[j])/(r[0]-q[0]); return m0*m1<=0?0:2*m0*m1/(m0+m1); }, m0=a?sl(a,b,c):0, m1=d?sl(b,c,d):0; return isFinite(s)?y0*(2*u3-3*u2+1)+h*m0*(u3-2*u2+u)+y1*(3*u2-2*u3)+h*m1*(u3-u2):y1; }); };
export const along = (go, t) => { if (t<=go[0][0]) return go[0][1]; for (let i=1;i<go.length;i++) if (t<=go[i][0]) return go[i-1][1]+(go[i][1]-go[i-1][1])*ease((t-go[i-1][0])/(go[i][0]-go[i-1][0])); return go.at(-1)[1]; };
const aimed = (side, up) => [Math.sin(side*R)*Math.cos(up*R),Math.sin(up*R),Math.cos(side*R)*Math.cos(up*R)];
// The way the blade is wide: roll 0 level, 90 upright.
const flat = (side, up, roll) => { const x=[Math.cos(side*R),0,-Math.sin(side*R)], z=cross(x,aimed(side,up)); return add(x.map(v => v*Math.cos(roll*R)),z,Math.sin(roll*R)); };
// How he stands: knees bent, his back round, the left foot in front, the spear low across him with its point at the player.
// Every part of him has a track of its own, a list of [time, values...]:
// hand: the right fist on his chest [right, up, forward]. spear: where it points [degrees to the right of straight ahead, degrees up, roll of the blade], whichever way he is turned. hold, off: as above.
// body: chest [bend, turn, lean]; the hips follow its turn, a little earlier. hips: [right, up, forward]. head: [nod, tilt, how far the mouth is open].
// right, left: steps as [foot leaves, foot lands, x, z, height], seen from his middle when it lands; in between it stays where it is on the floor.
const REST={ hand:[.27,.02,.10], spear:[-15,13,0], hold:[0,.46,1], off:[-.30,.10,.30], body:[24,-20,0], hips:[0,-.090,-.02], head:[-12,0,0], fr:[.17,0,-.17], fl:[-.14,0,.19] }, LEAD=.08, LINES=['hand','spear','hold','off','body','hips','head'];
function drawn(m) {
  const K=m.tracks||{}, end=m.stays?null:m.total, start=m.after&&(name => track(m.after.lines[name],m.after.chain)), lines={};
  for (const name of LINES) lines[name]=[[0,...(m.from?.[name]||start?.(name)||REST[name])],...(K[name]||[]),...(end?[[end,...REST[name]]]:[])];
  const go=t => m.go?along(m.go,t)/SCALE:0, feet=['right','left'].map((name,i) => { const rest=(m.after?m.after.feet[i]:m.from?.[name])||(i?REST.fl:REST.fr), steps=(K[name]||[]).map(([a,b,x,z,h=.08,y=0]) => ({ a, b, h, to:[x,y,z+go(b)] }));
    return t => { let at=rest; for (const s of steps) { if (t>=s.b) { at=s.to; continue; } if (t>s.a) { const u=(t-s.a)/(s.b-s.a), e=ease((u-.12)/.76); at=at.map((v,j) => v+(s.to[j]-v)*e); at[1]+=s.h*Math.sin(u*Math.PI); } break; } return [at[0],at[1],at[2]-go(t)]; }; });
  return { ...m, lines, footing:feet }; }
export function bossPose(clip, t) {
  t=Math.max(0,Math.min(clip.total,t)); const L=clip.lines, h=track(L.head,t), s=track(L.spear,t), was=track(L.head,Math.max(0,t-.09))[0]+track(L.body,Math.max(0,t-.09))[0]*.25;
  const q={ p:track(L.hips,t), c:track(L.body,t), turn:track(L.body,t+LEAD)[1]*.55, look:h[0], tilt:h[1], jaw:h[2], late:.8*(h[0]+track(L.body,t)[0]*.25-was), spin:0, up:0, r:[0,0,0], l:[0,0,0], hand:track(L.hand,t), rd:aimed(s[0],s[1]), wd:flat(...s), hold:track(L.hold,t), off:track(L.off,t), fr:clip.footing[0](t), fl:clip.footing[1](t) };
  if (clip.props) { const b=bossBones(q).spear, low=(b.at[1]-b.y[1]*BODY.butt)-.01; if (low<0&&b.y[1]>.2) q.hold[0]+=low/b.y[1]; } // the end of the shaft stands on the floor: it slides up through his fist
  return q; }
export const mixPose = (a, b, k) => { const o={}; for (const c in b) o[c]=Array.isArray(b[c])?b[c].map((v,j) => a[c][j]+(v-a[c][j])*k):a[c]+(b[c]-a[c])*k; return o; };

// ---------- attacks ----------
// hits, go, aim, chain, front, near, tall: as in boss-moves.js.
const stab = { name:'Long stab', side:'parryL', total:1.45, aim:.46, chain:.80, ...HURT.stab, hits:[{ at:.56, end:.66, by:'spear', front:1.5 }], go:[[.30,0],[.60,.95]], tracks:{
  hand:[[.18,.31,.08,-.06],[.36,.34,.13,-.27],[.44,.33,.14,-.29],[.52,.22,.17,.18],[.58,.16,.21,.56],[.66,.14,.21,.60],[.82,.12,.17,.48],[1.10,.26,.06,.12]],
  spear:[[.20,-10,7,0],[.36,-7,3,30],[.46,-6,2,50],[.56,-3,0,90],[.68,2,-1,96],[.86,-6,3,80],[1.12,-14,11,20]], hold:[[.36,0,.52,1],[.48,0,.46,1],[.58,0,.17,1],[.70,0,.15,1],[.92,0,.30,1],[1.15,0,.46,1]],
  body:[[.20,24,-32,2],[.40,16,-50,4],[.48,20,-40,3],[.58,33,24,-2],[.68,36,36,-3],[.86,33,28,-2],[1.14,27,-12,0]], hips:[[.36,.02,-.13,-.11],[.52,0,-.17,.05],[.64,-.01,-.20,.12],[.86,0,-.17,.08],[1.16,0,-.12,0]], head:[[.36,-12,-6,.2],[.56,-20,0,.8],[.80,-18,0,.3]],
  left:[[.30,.54,-.15,.36,.11],[1.02,1.24,-.14,.19]], right:[[.10,.28,.19,-.24,.05],[1.20,1.40,.17,-.17]] } };
// The point swings on past his left side and comes back level, from left to right.
const sweep = { name:'Wide sweep', side:'parryR', total:1.50, aim:.38, chain:.90, ...HURT.sweep, hits:[{ at:.56, end:.72, by:'spear', front:1.6 }], go:[[.26,0],[.60,.60]], tracks:{
  hand:[[.16,.10,.20,.34],[.34,.02,.22,.32],[.44,.04,.21,.36],[.56,.14,.18,.44],[.68,.26,.14,.42],[.80,.33,.12,.30],[.96,.35,.10,.18],[1.20,.29,.05,.12]],
  spear:[[.14,-48,14,40],[.28,-108,22,8],[.38,-128,20,0],[.46,-114,10,-4],[.56,-62,1,0],[.64,-4,-3,0],[.72,46,0,0],[.84,86,8,4],[.96,92,12,6],[1.20,30,20,2]], hold:[[.20,0,.36,1],[.56,0,.40,1],[.90,0,.40,1],[1.20,0,.46,1]],
  body:[[.16,26,46,-4],[.32,18,58,-6],[.44,20,46,-4],[.56,28,12,0],[.68,32,-26,4],[.80,30,-46,5],[.98,27,-50,5],[1.24,26,-28,1]], hips:[[.32,-.04,-.13,-.02],[.56,0,-.19,.06],[.76,.03,-.18,.06],[1.24,0,-.12,0]], head:[[.32,-12,6,.2],[.56,-16,0,.7],[.86,-14,-6,.2]],
  left:[[.04,.24,-.20,.14],[1.20,1.42,-.14,.19]], right:[[.28,.52,.22,.10,.10],[.98,1.18,.17,-.17]] } };
// He springs up with the spear over his head and drives it down into the ground.
const plunge = { name:'Leaping plunge', side:'parryL', heavy:true, slam:true, total:2.00, aim:.56, ...HURT.plunge, hits:[{ at:.78, end:.88, by:'spear', front:2.1, tall:2.0 }], go:[[.40,0],[.78,1.50]], tracks:{
  hand:[[.16,.30,.14,.02],[.34,.30,.52,-.02],[.50,.26,.76,-.06],[.62,.25,.80,-.08],[.70,.22,.74,.10],[.78,.18,.52,.40],[.86,.14,.32,.52],[1.02,.14,.29,.50],[1.24,.16,.31,.44],[1.40,.22,.16,.30],[1.70,.27,.04,.12]],
  spear:[[.16,14,30,20],[.36,2,22,50],[.52,-4,2,80],[.62,-5,-10,90],[.70,-6,-22,90],[.78,-6,-36,90],[.86,-5,-46,90],[1.02,-5,-47,90],[1.24,-6,-45,90],[1.40,-10,-18,70],[1.70,-14,10,10]], hold:[[.30,0,.38,1],[.60,0,.34,1],[.86,0,.36,1],[1.24,0,.36,1],[1.60,0,.46,1]],
  body:[[.18,34,-26,0],[.36,22,-24,2],[.52,2,-22,2],[.64,-4,-18,1],[.74,18,-4,0],[.86,48,10,-1],[1.02,46,10,-1],[1.24,47,9,-1],[1.42,30,-6,0],[1.70,27,-18,0]], hips:[[.22,0,-.24,-.04],[.36,0,-.22,0],[.50,0,.03,.02],[.62,0,.09,.02],[.72,0,-.01,.03],[.84,0,-.27,.05],[1.02,0,-.24,.04],[1.24,0,-.25,.04],[1.50,0,-.14,0]], head:[[.40,-18,0,.3],[.62,-20,0,1],[.84,-30,0,.9],[1.10,-28,0,.2],[1.30,-24,5,.1]],
  left:[[.38,.76,-.17,.30,.30],[1.46,1.70,-.14,.19]], right:[[.42,.82,.20,-.16,.28],[1.68,1.88,.17,-.17]] } };
// He draws the spear back over his shoulder, aims with his free hand and throws; then he reaches behind him for the next one. There always is a next one.
// out: when it leaves his hand. next: when he has the new one in his hand.
export const THROWN={ out:.80, next:1.26 };
const javelin = { name:'Thrown spear', side:'parryL', total:1.95, aim:0, ...HURT.javelin, hits:[{ at:THROWN.out, end:THROWN.out+.02, by:'none' }], go:[[.46,0],[.80,.40]], tracks:{
  hand:[[.18,.36,.24,.02],[.34,.40,.50,-.14],[.52,.38,.58,-.28],[.64,.37,.60,-.30],[.72,.33,.66,-.02],[.80,.22,.62,.46],[.90,.04,.30,.60],[1.00,.02,.10,.42],[1.14,.32,.52,.10],[1.26,.20,.60,-.17],[1.38,.30,.76,-.02],[1.52,.36,.50,.16],[1.72,.29,.08,.12]],
  spear:[[.18,-4,22,10],[.36,-2,14,60],[.52,-1,9,90],[.66,-1,7,90],[.80,-1,3,90],[1.00,-2,-4,90],[1.10,10,108,90],[1.26,10,112,90],[1.38,8,96,80],[1.54,-2,50,50],[1.74,-14,16,10]], hold:[[.16,.12,.40,1],[.30,.26,.36,0],[.60,.30,.36,0],[.90,.30,.36,0],[1.05,.50,.40,0],[1.26,.50,.40,0],[1.40,.44,.40,0],[1.62,.08,.46,.7],[1.72,0,.46,1]],
  off:[[.16,-.10,.18,.42],[.36,-.16,.44,.60],[.54,-.10,.50,.64],[.66,-.12,.48,.62],[.78,-.36,.20,.24],[.92,-.42,.12,-.08],[1.20,-.38,.14,.18],[1.50,-.20,.20,.44]],
  body:[[.20,22,-34,3],[.40,8,-56,7],[.56,2,-62,8],[.66,2,-58,8],[.76,18,-6,2],[.88,36,32,-3],[1.00,38,36,-3],[1.18,22,-6,2],[1.34,18,-22,2],[1.72,26,-20,0]], hips:[[.30,.03,-.14,-.10],[.56,.03,-.10,-.14],[.74,0,-.15,.04],[.90,-.01,-.20,.12],[1.10,0,-.16,.06],[1.50,0,-.11,0]], head:[[.40,-6,-6,.1],[.64,-4,-8,.3],[.80,-20,0,.9],[1.00,-20,0,.3],[1.24,-10,8,0]],
  left:[[.48,.72,-.16,.36,.14],[1.30,1.52,-.14,.19]], right:[[.10,.32,.22,-.30],[.84,1.08,.19,-.10],[1.56,1.76,.17,-.17]] } };

// He springs back out of reach, to throw from there. It hurts nobody.
const skip = { name:'Spring back', side:'parryL', calls:true, total:.85, aim:.44, chain:.46, ...HURT.skip, hits:[{ at:.40, end:.41, by:'none' }], go:[[.10,0],[.42,-2.2]], tracks:{
  hand:[[.12,.28,.04,.06],[.28,.34,.22,.02],[.46,.36,.26,.02]], spear:[[.12,-12,16,0],[.46,-5,20,10]], body:[[.12,34,-22,0],[.26,16,-26,0],[.44,32,-32,2],[.60,26,-24,0]], hips:[[.10,0,-.24,.05],[.26,0,.02,-.02],[.44,0,-.24,-.04],[.60,0,-.13,-.02]], head:[[.12,-22,0,.2],[.30,-8,0,.6],[.46,-20,0,.2]],
  left:[[.08,.38,-.15,.22,.22]], right:[[.12,.43,.18,-.22,.20]] } };

export const TROLL_MOVES={}; for (const [k,m] of Object.entries({ stab, sweep, plunge, javelin, skip })) { const was=TROLL_MOVES[{ sweep:'stab', plunge:'sweep' }[k]];
  TROLL_MOVES[k]=drawn({ ...m, id:k, turns:0, ...(was?{ after:{ lines:was.lines, chain:was.chain, feet:was.footing.map(f => f(was.chain)) } }:{}), hits:m.hits.map(h => ({ damage:m.damage, posture:m.posture, heavy:!!m.heavy, side:m.side, tall:1.8, ...h })) }); }

const KNEEL={ body:[38,-6,0], hips:[0,-.47,.02], hand:[.30,.26,.34], spear:[6,84,0], hold:[.10,.40,0] };
// How someone behind him has him, from the moment the critical strike can't be stopped until it lands: up on his toes, the spear out of one hand. He doesn't turn round.
const CAUGHT={ body:[-6,-20,3], hips:[0,-.05,.05], hand:[.36,.16,.16], spear:[16,52,0], hold:[.04,.42,0], off:[-.50,.34,.08], head:[-30,4,.9] };
const at=(t, pose) => Object.fromEntries(Object.entries(pose).map(([k,v]) => [k,[[t,...v]]])), then=(a, b) => ({ ...a, ...Object.fromEntries(Object.entries(b).map(([k,v]) => [k,[...(a[k]||[]),...v]])) });
// While the weapon is in his back he is bent over it backwards, his arms thrown wide.
const PIERCED={ hand:[[.08,.42,.30,.02],[.35,.40,.26,.04]], spear:[[.08,34,58,0],[.35,30,54,0]], hold:[[.35,.04,.42,0]], off:[[.08,-.54,.40,-.06],[.35,-.50,.34,-.02]], body:[[.08,-20,-24,5],[.22,-24,-22,4],[.35,-18,-20,5]], hips:[[.08,0,-.07,.13],[.35,0,-.09,.14]], head:[[.08,-34,8,1],[.35,-26,12,.8]] };
export const TROLL_CLIPS=Object.fromEntries(Object.entries({
  guard:{ total:1 },
  // thrown back by a parry, or shorter by a hit: the spear flies up and takes his arms along. Stretched to as long as he is held.
  recoil:{ total:.85, tracks:{ hand:[[.08,.26,.26,.24],[.20,.34,.54,.10],[.34,.36,.52,.04],[.56,.30,.16,.10]], spear:[[.08,10,28,20],[.20,34,62,30],[.34,40,68,30],[.56,4,30,10]], hold:[[.18,0,.32,1],[.36,0,.32,1],[.60,0,.46,1]], body:[[.10,4,-34,5],[.24,-8,-44,8],[.38,-6,-42,7],[.60,18,-26,2]], hips:[[.14,.02,-.08,-.12],[.32,.03,-.12,-.16],[.60,0,-.12,-.05]], head:[[.10,-26,8,.8],[.32,-18,10,.4]], right:[[.03,.22,.22,-.34]], left:[[.18,.36,-.16,.08],[.62,.80,-.14,.19]] } },
  // on one knee after a posture break, hanging on to his upright spear
  stagger:{ total:3, props:true, tracks:{ hand:[[.16,.34,.34,.12],[.42,...KNEEL.hand],[1.2,.29,.22,.34],[2.0,.31,.27,.34],[2.5,.29,.23,.34]], spear:[[.18,24,60,0],[.42,...KNEEL.spear],[1.2,9,82,0],[2.0,4,85,0],[2.5,...KNEEL.spear]], hold:[[.14,0,.36,.3],[.30,...KNEEL.hold],[2.6,...KNEEL.hold]], off:[[.16,-.46,.34,.14],[.44,-.22,-.02,.36],[1.2,-.21,-.06,.38],[2.0,-.23,-.01,.36],[2.5,-.21,-.06,.38]],
    body:[[.14,2,-30,8],[.42,...KNEEL.body],[1.2,44,-9,-3],[2.0,40,-2,3],[2.5,44,-6,0]], hips:[[.42,...KNEEL.hips],[2.55,...KNEEL.hips]], head:[[.16,-26,0,.8],[.46,14,0,.4],[1.0,18,14,.4],[1.6,14,-14,.4],[2.2,18,12,.4],[2.6,4,0,0]], right:[[.06,.34,.17,-.36,.05,.03],[2.60,2.86,.17,-.17]], left:[[.20,.42,-.17,.26]] } },
  // a critical strike: he folds over it, and is thrown back when it comes out (boss-view.js adds the pull of each weapon)
  struck:{ total:1.5, props:true, from:{ ...KNEEL, off:[-.21,-.06,.38], right:[.17,.03,-.36], left:[-.17,0,.26], head:[14,0,.4] }, tracks:{ hand:[[.14,.26,.12,.36],[.36,.24,.10,.36],[.56,.40,.40,.14],[.78,.42,.36,.10],[1.10,.32,.12,.12]], spear:[[.30,4,78,0],[.58,40,66,0],[.80,44,58,0],[1.12,0,26,0]], hold:[[.60,.06,.40,0],[1.00,0,.46,0],[1.20,0,.46,1]], off:[[.12,-.10,.02,.38],[.36,-.08,.04,.36],[.58,-.50,.42,.10],[.80,-.48,.34,.10],[1.05,-.32,.14,.28]],
    body:[[.12,50,-8,1],[.34,56,-10,2],[.48,16,-22,5],[.62,-14,-30,6],[.80,-10,-28,3],[1.10,18,-22,0]], hips:[[.14,0,-.44,.05],[.36,0,-.43,.07],[.58,0,-.22,-.12],[.80,0,-.17,-.14],[1.10,0,-.13,-.04]], head:[[.12,20,0,.8],[.36,22,0,.5],[.50,-6,0,1],[.66,-28,0,1],[.95,-16,8,.3]], left:[[.40,.60,-.18,-.02],[1.10,1.32,-.14,.19]], right:[[.52,.74,.19,-.34],[1.34,1.46,.17,-.17]] } },
  seized:{ total:.85, stays:true, tracks:then(at(.10,CAUGHT),at(.85,CAUGHT)) },
  // struck from behind: when the weapon comes out he is thrown forwards, runs two long steps after his own head and catches himself on the spear he has rammed into the ground
  pierced:{ total:1.5, props:true, from:CAUGHT, go:[[.36,0],[.86,.95]], tracks:then(PIERCED,{ hand:[[.50,.40,.30,.22],[.66,.32,.30,.42],[.92,.29,.24,.38],[1.16,.29,.20,.34]], spear:[[.50,20,70,0],[.66,10,76,0],[.92,3,86,0],[1.16,-2,78,0],[1.34,-12,34,0]], hold:[[.52,.10,.34,0],[.68,.20,.30,1],[1.10,.16,.32,1],[1.30,.02,.44,1]], off:[[.52,-.36,.24,.34],[.66,-.10,.20,.44]],
    body:[[.46,10,-20,3],[.60,46,-6,-2],[.76,58,4,-4],[.94,50,2,-2],[1.16,34,-10,0]], hips:[[.48,0,-.12,.10],[.64,0,-.20,.06],[.80,0,-.27,-.02],[.98,0,-.25,-.02],[1.20,0,-.14,-.01]], head:[[.48,-30,6,1],[.66,-8,0,.7],[.86,12,-6,.5],[1.04,-6,-10,.7],[1.20,-26,0,.9]],
    right:[[.38,.58,.19,.34,.13],[1.22,1.44,.17,-.17]], left:[[.56,.80,-.17,.34,.13]] }) },
  // struck dead from behind: his legs go first. He hangs on to his spear for a moment, slides down it and falls on his face.
  felled:{ total:2.2, props:true, stays:true, from:CAUGHT, tracks:then(PIERCED,{ hand:[[.52,.34,.34,.24],[.80,.28,.40,.34],[1.10,.28,.46,.32],[1.38,.36,.50,.24],[1.62,.42,.58,.10],[2.2,.42,.58,.10]], spear:[[.52,14,74,0],[.80,5,86,0],[1.10,8,82,0],[1.36,22,56,0],[1.62,30,1,0],[2.2,30,1,0]], hold:[[.54,.10,.36,.2],[.76,.24,.24,1],[1.10,.30,.22,1],[1.28,.30,.24,0],[2.2,.24,.40,0]], off:[[.54,-.34,.26,.28],[.80,-.12,.36,.40],[1.14,-.14,.36,.40],[1.40,-.38,.40,.20],[1.62,-.46,.44,.04],[2.2,-.46,.44,.04]],
    body:[[.48,4,-20,4],[.76,16,-6,2],[1.02,24,2,3],[1.24,38,6,5],[1.62,88,2,0],[2.2,88,2,0]], hips:[[.48,0,-.16,.10],[.78,0,-.56,.04],[1.22,0,-.55,.05],[1.62,0,-.755,.12],[2.2,0,-.755,.12]], head:[[.50,-24,8,1],[.78,-4,4,.7],[1.04,16,-8,.4],[1.26,22,-10,.3],[1.64,-26,-16,.2],[2.2,-26,-18,.2]], right:[[.44,.76,.16,-.36,.05,.02],[1.28,1.60,.17,-.62,.02,.03]], left:[[.40,.72,-.15,-.40,.05,.02],[1.32,1.64,-.16,-.58,.02,.03]] }) },
  // struck dead on his knee: the spear falls out of his hand, he sinks back on his heels and over on to his back
  slain:{ total:2.2, stays:true, from:{ ...KNEEL, off:[-.21,-.06,.38], right:[.17,.03,-.36], left:[-.17,0,.26], head:[14,0,.4] }, tracks:{ hand:[[.14,.26,.12,.36],[.36,.24,.10,.36],[.54,.44,.30,.20],[.80,.46,.10,.22],[1.10,.48,.20,.12],[1.42,.52,.50,-.10],[2.2,.52,.50,-.10]], spear:[[.30,4,78,0],[.54,30,66,0],[.80,62,20,0],[1.00,70,4,0],[1.42,58,2,0],[2.2,58,1,0]], hold:[[.54,.10,.40,0],[.84,.30,.40,0],[2.2,.30,.40,0]], off:[[.12,-.10,.02,.38],[.36,-.08,.04,.36],[.56,-.40,.26,.24],[.84,-.12,.02,.34],[1.10,-.30,.20,.30],[1.42,-.52,.36,-.08],[2.2,-.52,.36,-.08]],
    body:[[.12,50,-8,1],[.34,56,-10,2],[.50,14,-18,6],[.72,-4,-14,-3],[.94,6,-6,-5],[1.12,-22,-4,-2],[1.42,-84,0,0],[1.52,-80,0,0],[1.62,-84,0,0],[2.2,-84,0,0]], hips:[[.14,0,-.44,.05],[.36,0,-.43,.07],[.60,0,-.46,-.10],[.96,0,-.52,-.16],[1.16,0,-.58,-.24],[1.42,0,-.76,-.34],[2.2,0,-.76,-.34]], head:[[.12,20,0,.8],[.36,22,0,.5],[.52,-24,0,1],[.74,-10,10,.7],[.96,16,14,.4],[1.16,4,14,.5],[1.42,-48,16,.6],[1.60,-58,20,.3],[2.2,-58,20,.3]], right:[[1.06,1.40,.24,.26,.10,.02]], left:[[1.10,1.46,-.22,.38,.12,.02]] } },
  ignite:{ total:.2, burst:.1 }, // he has no second phase
  // his knees give way, then he falls on his face, the spear beside him
  defeat:{ total:2.3, props:true, stays:true, tracks:{ hand:[[.25,.40,.40,.10],[.80,.32,.20,.28],[1.25,.36,.24,.26],[1.70,.42,.56,.10],[2.3,.42,.56,.10]], spear:[[.25,30,62,0],[.80,14,74,0],[1.20,22,60,0],[1.70,24,1,0],[2.3,24,1,0]], hold:[[.20,0,.36,0],[.9,.10,.40,0],[2.3,.20,.40,0]], off:[[.25,-.48,.34,.10],[.80,-.32,.02,.26],[1.25,-.36,.10,.30],[1.70,-.44,.50,.06],[2.3,-.44,.50,.06]],
    body:[[.25,-10,-26,6],[.80,20,-10,2],[1.25,28,-6,-3],[1.70,86,-4,0],[2.3,87,-4,0]], hips:[[.25,0,-.08,-.08],[.80,0,-.56,.02],[1.25,0,-.55,.03],[1.70,0,-.755,.10],[2.3,0,-.755,.10]], head:[[.25,-24,0,1],[.80,10,0,.6],[1.3,16,10,.4],[1.72,-30,14,.3],[2.3,-30,16,.3]], right:[[.30,.72,.16,-.40,.05,.02],[1.36,1.70,.17,-.62,.02,.03]], left:[[.40,.80,-.15,-.36,.05,.02],[1.40,1.74,-.16,-.60,.02,.03]] } },
  // he has won: he shakes the spear over his head and howls
  victory:{ total:2.0, stays:true, tracks:{ hand:[[.30,.32,.10,.04],[.60,.40,.78,.04],[.90,.40,.70,.06],[1.15,.40,.78,.04],[1.40,.40,.70,.06],[1.65,.40,.78,.04],[2.0,.40,.76,.04]], spear:[[.30,-10,30,0],[.60,-80,12,0],[1.15,-82,8,0],[2.0,-80,12,0]], hold:[[.20,0,.46,1],[.36,.20,.46,0],[2.0,.34,.46,0]], off:[[.30,-.34,.10,.22],[.60,-.52,.30,.20],[2.0,-.52,.30,.20]], body:[[.30,34,-10,0],[.62,-4,0,0],[2.0,-5,0,0]], hips:[[.30,0,-.20,0],[.62,0,-.05,0],[2.0,0,-.05,0]], head:[[.30,-6,0,0],[.64,-22,0,1],[1.1,-22,6,.9],[1.5,-22,-6,1],[2.0,-18,0,.5]] } },
}).map(([k,m]) => [k,drawn(m)]));

// Long springy strides with bent knees, the spear held ready. phase 0..1 is one step with each foot; f and s are -1..1, how much of it goes forwards and to the right; k how fast.
export const STRIDE={ cycle:.78, speed:3.4 };
export function bossWalk(phase, f, s, k) {
  const o=bossPose(TROLL_CLIPS.guard,0), foot=u => { u=((u%1)+1)%1; return u<.5?[.5-u*2,0]:[-.5+(u-.5)*2,Math.sin((u-.5)*2*Math.PI)]; }, L=.84*k, a=foot(phase), b=foot(phase+.5), w=Math.sin((phase+.25)*2*Math.PI), beat=Math.cos(phase*4*Math.PI);
  o.fr=[.17-.05*k+a[0]*L*s,a[1]*.19*k,-.17*(1-k)+a[0]*L*f]; o.fl=[-.14+.03*k+b[0]*L*s,b[1]*.19*k,.19*(1-k)+b[0]*L*f];
  o.p=[.03*Math.sin(phase*2*Math.PI)*k,-.090-.055*k+.040*k*beat,-.02*(1-k)]; o.c=[24+8*k*Math.max(0,f),-20+10*w*k*f,-3*Math.sin(phase*2*Math.PI)*k]; o.turn=-11*(1-k)+12*w*k*f; o.look=-12-6*k*Math.max(0,f); o.late=6*k*beat; o.hand=[o.hand[0],o.hand[1]+.02*k*beat,o.hand[2]+.03*w*k*f];
  return o; }
