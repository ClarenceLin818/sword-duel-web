// The Wizard: a hooded mage of Sir Brightmane's kingdom, a player's size, with a staff that shoots fire. His size, moves, skeleton and the shape of his robe. No drawing and no rules here, only numbers, so that both games can use it.
// Laid out like troll-moves.js. Metres, seconds, degrees; [right, up, forward].
import { blows } from './numbers.js';
const HURT=blows('wizard'); // damage and posture of every attack
export const SCALE = 1;
export const BODY = { hip:.86, spine:.97, shoulder:[.185,1.27,0], neck:1.32, headZ:.02, upper:.30, fore:.32, thigh:.42, shin:.40, hipX:.095, ankle:.07, tip:1.00, butt:.80, mallow:.87, thick:.09 };
// upper, fore: arm lengths, the second up to the fist. tip, butt: how far the staff stands out before and behind the place where his right fist holds it. mallow: where on it the crystal is, which the fire comes out of. thick: how close the head of the staff has to come to hit.

// ---------- skeleton ----------
// Bones as [right, up, forward] columns: { at, x, y, z }, at a fighter's size and from his own middle on the floor.
// x points right, y up along the part (for arms, legs and the staff: from the joint outwards), z forwards.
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
// Where the staff and both fists really are. A pose that asks for more than his arms can reach moves the whole staff closer, so that a fist never leaves it.
function grip(q, chest) {
  const far=BODY.upper+BODY.fore-.006, R1=shoulder(chest,1), L1=shoulder(chest,-1), near=(v,at) => { const d=sub(v,at), n=len(d); return n>far?add(at,d,far/n):v; }, dir=unit(q.rd), [slide,gap,two]=q.hold;
  let r=near(add(put(chest,q.hand),q.r),R1); if (two>0) for (let i=0;i<30;i++) { const l=add(r,dir,gap), d=sub(near(l,L1),l); r=near(add(r,d,two),R1); }
  const on=add(r,dir,gap), free=near(add(put(chest,q.off),q.l),L1), l=near(free.map((v,i) => v+(on[i]-v)*two),L1); return { r, l, at:add(r,dir,-slide), dir }; }
// hand: his right fist, on his chest. rd: where the staff points; wd: which way its two prongs are. hold: [how far up the shaft from its usual place the right fist is, how far in front of it the left one is, how much the left one holds on, 0 to 1]. off: the left fist when it is free. r, l: how far each fist is moved from there, for his breathing.
export function bossBones(q) {
  const S=BODY, [pitch,yaw,roll]=q.c, L=trunk(q); L.head=frame(put(L.chest,[0,S.neck-S.spine,S.headZ]),pitch*.25+q.look,yaw*.25,roll*.5+q.tilt);
  const g=grip(q,L.chest), wide=unit(sub(q.wd,g.dir.map(v => v*dot(q.wd,g.dir)))); L.staff={ at:g.at, y:g.dir, x:wide, z:cross(wide,g.dir) };
  for (const [s,k] of [['r',1],['l',-1]]) {
    const sh=shoulder(L.chest,k), pole=add(add(L.chest.x.map(v => v*k*.75),[0,1,0],-.75),L.chest.z,-.45), [el,hand]=bend(sh,g[s],S.upper,S.fore,pole), y=unit(sub(hand,el)); L['arm_'+s]=pointing(sh,sub(el,sh),L.chest.z); L['fore_'+s]=pointing(el,y,L.chest.z);
    // a fist round the shaft: the fingers close across it; a free hand hangs on from the forearm
    const on=s==='r'?1:q.hold[2], along=unit(add(y,g.dir,-dot(y,g.dir)*on*.9)); L['hand_'+s]=pointing(hand,along,on>.5?g.dir:L.chest.z);
    const f=q['f'+s], hip=put(L.pelvis,[S.hipX*k,0,0]), [knee,ankle]=bend(hip,[f[0],f[1]+S.ankle,f[2]],S.thigh,S.shin,[k*.30,0,1]);
    L['thigh_'+s]=pointing(hip,sub(knee,hip),[0,0,1]); L['shin_'+s]=pointing(knee,sub(ankle,knee),[0,0,1]); L['foot_'+s]=frame(ankle,Math.min(50,f[1]*160),-k*12,0); }
  L.crest=frame(put(L.head,[0,.33,-.16]),pitch*.25+q.look-2.2*(q.late||0),yaw*.25,roll*.5+q.tilt); return L; }
// The staff in real metres: [fist, point]. This is what hits.
export function bossSticks(q, size=SCALE) { const b=bossBones(q).staff; return { staff:[b.at,add(b.at,b.y,BODY.tip)].map(v => v.map(x => x*size)) }; }
// How far each fist is from the place on the shaft it should hold.
export const bossStretch = q => { const B=bossBones(q), at=k => add(B['fore_'+k].at,B['fore_'+k].y,BODY.fore), on=x => add(B.staff.at,B.staff.y,q.hold[0]+x); return Math.max(len(sub(at('r'),on(0))),q.hold[2]>.99?len(sub(at('l'),on(q.hold[1]))):0); };

// ---------- poses out of tracks ----------
const ease = x => x<=0?0:x>=1?1:x*x*(3-2*x);
// Smooth through the keys without overshooting (a monotone cubic).
const track = (K, t) => { const n=K.length; if (t<=K[0][0]||n===1) return K[0].slice(1); if (t>=K[n-1][0]) return K[n-1].slice(1); let i=1; while (K[i][0]<t) i++; const a=K[i-2], b=K[i-1], c=K[i], d=K[i+1], h=c[0]-b[0], u=(t-b[0])/h, u2=u*u, u3=u2*u;
  return b.slice(1).map((_,j) => { j++; const y0=b[j], y1=c[j], s=(y1-y0)/h, sl=(p,q,r) => { const m0=(q[j]-p[j])/(q[0]-p[0]), m1=(r[j]-q[j])/(r[0]-q[0]); return m0*m1<=0?0:2*m0*m1/(m0+m1); }, m0=a?sl(a,b,c):0, m1=d?sl(b,c,d):0; return isFinite(s)?y0*(2*u3-3*u2+1)+h*m0*(u3-2*u2+u)+y1*(3*u2-2*u3)+h*m1*(u3-u2):y1; }); };
export const along = (go, t) => { if (t<=go[0][0]) return go[0][1]; for (let i=1;i<go.length;i++) if (t<=go[i][0]) return go[i-1][1]+(go[i][1]-go[i-1][1])*ease((t-go[i-1][0])/(go[i][0]-go[i-1][0])); return go.at(-1)[1]; };
const aimed = (side, up) => [Math.sin(side*R)*Math.cos(up*R),Math.sin(up*R),Math.cos(side*R)*Math.cos(up*R)];
// The way the prongs are apart: roll 0 level, 90 upright.
const flat = (side, up, roll) => { const x=[Math.cos(side*R),0,-Math.sin(side*R)], z=cross(x,aimed(side,up)); return add(x.map(v => v*Math.cos(roll*R)),z,Math.sin(roll*R)); };
// How he stands when he is ready: upright, the left foot in front, the staff in both hands across him with its crystal towards the player.
// Every part of him has a track of its own, a list of [time, values...]:
// hand: the right fist on his chest [right, up, forward]. staff: where it points [degrees to the right of straight ahead, degrees up, roll], whichever way he is turned. hold, off: as above.
// body: chest [bend, turn, lean]; the hips follow its turn, a little earlier. hips: [right, up, forward]. head: [nod, tilt, how far the mouth is open].
// right, left: steps as [foot leaves, foot lands, x, z, height], seen from his middle when it lands; in between it stays where it is on the floor.
const REST={ hand:[.16,-.02,.25], staff:[-16,50,0], hold:[0,.30,1], off:[-.26,.04,.22], body:[7,-22,0], hips:[0,-.035,-.01], head:[-5,0,0], fr:[.13,0,-.16], fl:[-.12,0,.17] }, LEAD=.08, LINES=['hand','staff','hold','off','body','hips','head'];
// size: how many times a fighter's size he is, for a bigger mage with the same skeleton (grandwizard-moves.js).
export function drawn(m, size=SCALE) {
  const K=m.tracks||{}, end=m.stays?null:m.total, start=m.after&&(name => track(m.after.lines[name],m.after.chain)), lines={};
  for (const name of LINES) lines[name]=[[0,...(m.from?.[name]||start?.(name)||REST[name])],...(K[name]||[]),...(end?[[end,...REST[name]]]:[])];
  const go=t => m.go?along(m.go,t)/size:0, feet=['right','left'].map((name,i) => { const rest=(m.after?m.after.feet[i]:m.from?.[name])||(i?REST.fl:REST.fr), steps=(K[name]||[]).map(([a,b,x,z,h=.08,y=0]) => ({ a, b, h, to:[x,y,z+go(b)] }));
    return t => { let at=rest; for (const s of steps) { if (t>=s.b) { at=s.to; continue; } if (t>s.a) { const u=(t-s.a)/(s.b-s.a), e=ease((u-.12)/.76); at=at.map((v,j) => v+(s.to[j]-v)*e); at[1]+=s.h*Math.sin(u*Math.PI); } break; } return [at[0],at[1],at[2]-go(t)]; }; });
  return { ...m, lines, footing:feet }; }
// The end of the shaft stands on the floor: it slides up through his fist.
const stands=q => { const b=bossBones(q).staff, low=(b.at[1]-b.y[1]*BODY.butt)-.01; if (low<0&&b.y[1]>.2) q.hold[0]+=low/b.y[1]; };
export function bossPose(clip, t) {
  t=Math.max(0,Math.min(clip.total,t)); const L=clip.lines, h=track(L.head,t), s=track(L.staff,t), was=track(L.head,Math.max(0,t-.09))[0]+track(L.body,Math.max(0,t-.09))[0]*.25;
  const q={ p:track(L.hips,t), c:track(L.body,t), turn:track(L.body,t+LEAD)[1]*.55, look:h[0], tilt:h[1], jaw:h[2], late:1.2*(h[0]+track(L.body,t)[0]*.25-was), spin:0, up:0, r:[0,0,0], l:[0,0,0], hand:track(L.hand,t), rd:aimed(s[0],s[1]), wd:flat(...s), hold:track(L.hold,t), off:track(L.off,t), fr:clip.footing[0](t), fl:clip.footing[1](t) };
  if (clip.props) stands(q);
  return q; }
export const mixPose = (a, b, k) => { const o={}; for (const c in b) o[c]=Array.isArray(b[c])?b[c].map((v,j) => a[c][j]+(v-a[c][j])*k):a[c]+(b[c]-a[c])*k; return o; };

// ---------- attacks ----------
// hits, go, aim, chain, front, near, tall: as in boss-moves.js.
// He lifts the staff over his shoulder, the crystal flares up, and he whips it forward: the fire leaves it at out. gather: when it begins to flare up.
export const THROWN={ out:.94, gather:.14 };
const bolt = { name:'Fire bolt', side:'parryL', calls:true, total:1.72, aim:0, chain:1.40, ...HURT.bolt, hits:[{ at:THROWN.out, end:THROWN.out+.02, by:'none' }], go:[[.76,0],[.95,.22]], tracks:{
  hand:[[.18,.27,.10,.10],[.42,.31,.28,-.05],[.62,.32,.32,-.10],[.78,.32,.35,-.11],[.86,.27,.36,.12],[.94,.17,.25,.42],[1.04,.14,.17,.47],[1.18,.15,.14,.42],[1.44,.17,.03,.28]],
  staff:[[.18,4,66,20],[.42,14,86,50],[.62,16,98,70],[.78,16,104,80],[.86,8,70,86],[.94,0,23,90],[1.04,-2,8,90],[1.18,-3,9,80],[1.44,-13,42,20]], hold:[[.14,.05,.30,.6],[.26,.06,.30,0],[1.14,.0,.30,0],[1.42,0,.30,1]],
  off:[[.18,-.18,.14,.36],[.40,-.10,.30,.42],[.60,-.02,.40,.36],[.78,-.06,.42,.34],[.88,-.26,.24,.28],[.96,-.40,.10,.02],[1.08,-.42,.06,-.06],[1.30,-.32,.02,.14]],
  body:[[.20,2,-32,2],[.44,-6,-46,5],[.62,-10,-52,6],[.78,-11,-54,6],[.87,8,-14,1],[.95,24,22,-3],[1.06,28,30,-3],[1.20,24,22,-2],[1.46,11,-14,0]], hips:[[.30,.02,-.02,-.05],[.62,.03,0,-.10],[.78,.03,-.02,-.11],[.94,0,-.12,.08],[1.08,0,-.15,.11],[1.24,0,-.12,.08],[1.5,0,-.05,0]], head:[[.44,-6,-4,.1],[.76,-2,-6,.3],[.92,-20,0,.9],[1.10,-20,0,.3],[1.40,-8,0,0]],
  left:[[.74,.93,-.13,.30,.09],[1.36,1.56,-.12,.17]], right:[[1.48,1.66,.13,-.16,.05]] } };
// Up close he takes the staff in both hands and swings its head round from his right to his left.
const crook = { name:'Staff swing', side:'parryL', total:1.42, aim:.36, ...HURT.crook, hits:[{ at:.54, end:.66, by:'staff', front:1.35 }], go:[[.28,0],[.58,.55]], tracks:{
  hand:[[.16,.26,.14,.10],[.34,.32,.26,-.10],[.44,.31,.25,-.08],[.52,.27,.17,.20],[.59,.13,.11,.40],[.66,-.03,.09,.42],[.80,-.12,.10,.34],[.98,-.02,.02,.30],[1.18,.12,-.02,.27]],
  staff:[[.16,50,58,0],[.34,118,46,0],[.44,112,34,0],[.52,68,12,0],[.59,8,0,0],[.66,-46,0,0],[.80,-88,10,0],[.98,-72,30,0],[1.18,-30,46,0]], hold:[[.20,-.10,.30,1],[.40,-.24,.28,1],[.90,-.22,.28,1],[1.18,0,.30,1]],
  body:[[.16,5,-38,2],[.34,3,-58,5],[.44,6,-50,4],[.53,15,-14,0],[.60,20,14,-2],[.67,20,34,-4],[.80,16,46,-5],[.98,13,30,-3],[1.20,8,-6,0]], hips:[[.34,.03,-.03,-.08],[.44,.02,-.06,-.05],[.56,0,-.12,.06],[.70,-.02,-.13,.07],[.98,0,-.08,.03],[1.24,0,-.04,0]], head:[[.34,-8,-4,.2],[.54,-12,0,.8],[.80,-10,5,.2]],
  left:[[.28,.54,-.13,.28,.09],[1.02,1.24,-.12,.17]], right:[[.60,.82,.15,-.06,.05],[1.14,1.34,.13,-.16]] } };
// He hops back out of reach, to shoot from there. It hurts nobody.
const retreat = { name:'Hop back', side:'parryL', calls:true, total:.80, aim:.44, chain:.46, ...HURT.retreat, hits:[{ at:.40, end:.41, by:'none' }], go:[[.10,0],[.42,-2.1]], tracks:{
  hand:[[.12,.18,-.04,.22],[.28,.24,.14,.18],[.46,.22,.04,.20]], staff:[[.12,-10,46,0],[.28,2,66,0],[.46,-8,52,0]], body:[[.12,20,-22,0],[.27,-4,-26,2],[.44,18,-26,1],[.62,8,-22,0]], hips:[[.10,0,-.17,.04],[.27,0,.05,-.03],[.44,0,-.18,-.04],[.62,0,-.05,-.02]], head:[[.12,-16,0,.2],[.28,2,0,.6],[.46,-12,0,.2]],
  left:[[.08,.37,-.13,.19,.18]], right:[[.12,.42,.14,-.19,.17]] } };

export const PLAIN={ bolt, crook, retreat }; // as written above
export const finished=(moves, size=SCALE) => Object.fromEntries(Object.entries(moves).map(([k,m]) => [k,drawn({ ...m, id:k, turns:0, hits:m.hits.map(h => ({ damage:m.damage, posture:m.posture, heavy:!!m.heavy, side:m.side, tall:1.8*size, ...h })) },size)]));
export const WIZARD_MOVES=finished(PLAIN);

const KNEEL={ body:[30,-6,0], hips:[0,-.45,.02], hand:[.20,.16,.32], staff:[4,85,0], hold:[.04,.24,1] }, DOWN={ ...KNEEL, right:[.14,.03,-.36], left:[-.14,0,.22], head:[14,0,.4] };
// How someone behind him has him, from the moment the critical strike can't be stopped until it lands: up on his toes, his hands off the staff but for two fingers. He doesn't turn round.
const CAUGHT={ body:[-8,-14,3], hips:[0,-.02,.05], hand:[.34,.12,.16], staff:[14,66,0], hold:[.02,.30,0], off:[-.42,.32,.12], head:[-26,5,.9] };
const at=(t, pose) => Object.fromEntries(Object.entries(pose).map(([k,v]) => [k,[[t,...v]]])), then=(a, b) => ({ ...a, ...Object.fromEntries(Object.entries(b).map(([k,v]) => [k,[...(a[k]||[]),...v]])) });
// While the weapon is in his back he is bent over it backwards, both arms thrown up in front of him.
const PIERCED={ hand:[[.08,.36,.30,.18],[.35,.34,.26,.20]], staff:[[.08,26,62,0],[.35,24,58,0]], hold:[[.35,.02,.30,0]], off:[[.08,-.38,.38,.20],[.35,-.36,.32,.22]], body:[[.08,-22,-14,5],[.22,-26,-12,4],[.35,-20,-12,5]], hips:[[.08,0,-.05,.12],[.35,0,-.07,.13]], head:[[.08,-30,8,1],[.35,-24,12,.8]] };
const REACTIONS={
  guard:{ total:1 },
  // thrown back by a parry, or shorter by a hit: the staff flies up, and he claps his free hand on his hood. Stretched to as long as he is held.
  recoil:{ total:.85, tracks:{ hand:[[.08,.22,.18,.26],[.20,.30,.38,.12],[.34,.32,.36,.06],[.56,.22,.08,.18]], staff:[[.08,8,62,0],[.20,40,84,0],[.34,46,86,0],[.56,0,58,0]], hold:[[.12,0,.30,.2],[.18,0,.30,0],[.48,0,.30,0],[.66,0,.30,1]], off:[[.10,-.24,.26,.28],[.24,-.18,.52,.12],[.38,-.18,.52,.10],[.58,-.20,.12,.28]], body:[[.10,-6,-28,4],[.24,-16,-36,7],[.38,-13,-34,6],[.60,4,-24,1]], hips:[[.14,.02,-.05,-.10],[.32,.03,-.08,-.14],[.60,0,-.06,-.04]], head:[[.10,-18,8,.8],[.32,-12,10,.4]], right:[[.03,.22,.17,-.32]], left:[[.18,.36,-.13,.04],[.62,.80,-.12,.17]] } },
  // on one knee after a posture break, both hands round his upright staff, his head hanging against it
  stagger:{ total:3, props:true, tracks:{ hand:[[.16,.28,.26,.16],[.42,...KNEEL.hand],[1.2,.20,.13,.32],[2.0,.21,.17,.32],[2.5,.20,.14,.32]], staff:[[.18,20,72,0],[.42,...KNEEL.staff],[1.2,7,83,0],[2.0,1,87,0],[2.5,...KNEEL.staff]], hold:[[.14,0,.28,.2],[.40,...KNEEL.hold],[2.6,...KNEEL.hold]], off:[[.16,-.38,.26,.18],[.40,-.10,.20,.34]],
    body:[[.14,-4,-24,7],[.42,...KNEEL.body],[1.2,36,-9,-3],[2.0,32,-2,3],[2.5,36,-6,0]], hips:[[.42,...KNEEL.hips],[2.55,...KNEEL.hips]], head:[[.16,-22,0,.8],[.46,14,0,.4],[1.0,20,12,.4],[1.6,14,-12,.4],[2.2,20,10,.4],[2.6,4,0,0]], right:[[.06,.34,.14,-.36,.05,.03],[2.60,2.86,.13,-.16]], left:[[.20,.42,-.14,.22]] } },
  // a critical strike from in front: he folds over it with one hand on the blade, and staggers back when it comes out (boss-view.js adds the pull of each weapon)
  struck:{ total:1.5, props:true, from:DOWN, tracks:{ hand:[[.14,.20,.06,.32],[.36,.19,.05,.32],[.56,.32,.30,.14],[.78,.32,.26,.12],[1.10,.22,.06,.20]], staff:[[.30,4,82,0],[.58,34,76,0],[.80,34,72,0],[1.12,0,58,0]], hold:[[.10,.04,.24,0],[1.00,0,.30,0],[1.20,0,.30,1]], off:[[.12,-.06,-.02,.28],[.36,-.05,-.01,.27],[.58,-.38,.34,.16],[.80,-.10,.04,.22],[1.05,-.10,.03,.22]],
    body:[[.12,42,-8,1],[.34,48,-10,2],[.48,12,-20,5],[.62,-16,-26,6],[.80,-6,-24,3],[1.10,16,-22,0]], hips:[[.14,0,-.42,.05],[.36,0,-.41,.07],[.58,0,-.20,-.12],[.80,0,-.14,-.13],[1.10,0,-.09,-.04]], head:[[.12,20,0,.8],[.36,22,0,.5],[.50,-6,0,1],[.66,-24,0,1],[.95,8,8,.4]], left:[[.40,.60,-.15,-.03],[1.10,1.32,-.12,.17]], right:[[.52,.74,.15,-.33],[1.34,1.46,.13,-.16]] } },
  seized:{ total:.85, stays:true, tracks:then(at(.10,CAUGHT),at(.85,CAUGHT)) },
  // struck from behind: when the weapon comes out he is thrown forwards, trips over the hem of his robe on to one hand, and pulls himself up by his staff. He keeps his back turned
  pierced:{ total:1.5, props:true, from:CAUGHT, go:[[.36,0],[.86,.90]], tracks:then(PIERCED,{ hand:[[.50,.32,.22,.26],[.68,.24,.32,.32],[.92,.22,.34,.30],[1.16,.20,.14,.30]], staff:[[.50,16,74,0],[.68,8,84,0],[.92,2,86,0],[1.16,-2,82,0],[1.36,-12,58,0]], hold:[[.52,.06,.28,0],[.68,.14,.28,0],[.96,.14,.28,0],[1.14,.08,.28,1],[1.34,0,.30,1]], off:[[.52,-.26,.16,.38],[.70,-.22,-.12,.42],[.90,-.22,-.12,.42],[1.10,-.06,.10,.36]],
    body:[[.46,8,-14,3],[.60,38,-4,-3],[.74,56,8,-6],[.92,52,8,-5],[1.16,26,-10,0]], hips:[[.48,0,-.10,.10],[.62,0,-.24,.06],[.76,0,-.40,.02],[.94,0,-.40,0],[1.20,0,-.12,-.01]], head:[[.48,-26,6,1],[.66,-14,0,.8],[.86,10,-6,.5],[1.04,4,-8,.6],[1.20,-20,0,.8]], right:[[.38,.60,.14,.24,.12],[.66,.84,.14,-.38,.04,.03],[1.10,1.36,.13,-.16]], left:[[.54,.76,-.14,.24,.12]] }) },
  // struck dead from behind: the staff drops out of his hand, he sinks on both knees, reaches out for it, and falls on his face next to it
  felled:{ total:2.3, stays:true, from:CAUGHT, tracks:then(PIERCED,{ hand:[[.54,.36,.14,.24],[.76,.38,-.06,.26],[1.02,.36,.04,.42],[1.26,.34,.16,.50],[1.62,.30,.58,.10],[2.3,.30,.58,.10]], staff:[[.52,30,48,0],[.76,34,8,0],[1.02,30,-8,0],[1.26,24,-10,0],[1.62,18,1,0],[2.3,18,1,0]], hold:[[.54,.02,.30,0],[2.3,.02,.30,0]], off:[[.54,-.30,.16,.24],[.80,-.24,-.12,.24],[1.10,-.26,-.10,.30],[1.36,-.32,.20,.30],[1.62,-.34,.10,.10],[2.3,-.34,.10,.10]],
    body:[[.48,2,-12,4],[.78,12,-4,2],[1.02,24,14,3],[1.24,40,18,3],[1.62,88,4,0],[2.3,88,4,0]], hips:[[.48,0,-.14,.10],[.78,0,-.48,.02],[1.24,0,-.47,.05],[1.62,0,-.725,.14],[2.3,0,-.725,.14]], head:[[.50,-22,8,1],[.80,10,4,.5],[1.04,-16,8,.6],[1.26,-20,8,.7],[1.64,-20,24,.2],[2.3,-20,26,.1]], right:[[.44,.76,.14,-.36,.05,.02],[1.28,1.60,.13,-.68,.02,.03]], left:[[.42,.74,-.13,-.38,.05,.02],[1.32,1.64,-.13,-.65,.02,.03]] }) },
  // struck dead on his knee: he lifts the staff for one more spell, the crystal goes out, and he sinks over backwards with it on his chest
  slain:{ total:2.3, props:true, stays:true, from:DOWN, tracks:{ hand:[[.14,.20,.06,.32],[.36,.19,.05,.32],[.60,.30,.26,.20],[.86,.26,.50,.16],[1.02,.24,.44,.22],[1.22,.16,.10,.30],[1.52,.12,-.05,.19],[2.3,.12,-.05,.19]], staff:[[.30,4,82,0],[.60,20,84,0],[.86,6,88,0],[1.02,0,80,0],[1.22,-30,70,0],[1.38,-60,46,0],[1.52,-82,6,0],[2.3,-82,5,0]], hold:[[.10,.10,.24,0],[2.3,.10,.24,0]], off:[[.12,-.06,-.02,.28],[.36,-.05,-.01,.27],[.60,-.20,.10,.30],[.86,-.08,.02,.24],[1.20,-.14,.04,.26],[1.52,-.44,.28,-.04],[2.3,-.44,.28,-.04]],
    body:[[.12,42,-8,1],[.34,48,-10,2],[.54,10,-16,4],[.86,-8,-20,2],[1.04,0,-14,-2],[1.24,-20,-6,-2],[1.52,-85,0,0],[1.60,-81,0,0],[1.70,-85,0,0],[2.3,-85,0,0]], hips:[[.14,0,-.42,.05],[.36,0,-.41,.07],[.60,0,-.42,-.06],[1.04,0,-.45,-.10],[1.26,0,-.54,-.20],[1.52,0,-.73,-.30],[2.3,0,-.73,-.30]], head:[[.12,20,0,.8],[.36,22,0,.5],[.56,-14,0,.8],[.86,-22,0,1],[1.06,8,8,.5],[1.24,4,10,.4],[1.54,-14,14,.4],[2.3,-14,18,.2]], right:[[1.10,1.50,.17,.46,.08,.02]], left:[[1.14,1.56,-.16,.51,.10,.02]] } },
  ignite:{ total:.2, burst:.1 }, // he has no second phase
  // his legs give way under the robe, he holds on to his staff for a moment, slides down it and rolls on to his side
  defeat:{ total:2.3, props:true, stays:true, tracks:{ hand:[[.22,.32,.28,.10],[.60,.20,.30,.30],[1.00,.20,.36,.30],[1.24,.26,.36,.26],[1.62,.34,.44,.16],[2.3,.34,.44,.16]], staff:[[.22,24,76,0],[.60,5,86,0],[1.00,9,82,0],[1.24,30,58,0],[1.62,44,1,0],[2.3,44,1,0]], hold:[[.16,0,.30,.2],[.56,.10,.22,1],[1.00,.10,.20,1],[1.18,.10,.24,0],[2.3,.10,.30,0]], off:[[.22,-.38,.28,.16],[.60,-.10,.24,.34],[1.04,-.10,.26,.34],[1.30,-.28,.14,.30],[1.62,-.36,.36,.14],[2.3,-.36,.36,.14]],
    body:[[.22,-14,-22,5],[.60,14,-8,2],[1.00,26,-4,4],[1.24,36,-6,8],[1.62,87,-8,0],[2.3,87,-8,0]], hips:[[.22,0,-.05,-.08],[.62,0,-.46,.02],[1.02,0,-.47,.03],[1.30,0,-.56,.05],[1.62,0,-.725,.12],[2.3,0,-.725,.12]], head:[[.22,-22,0,1],[.62,4,0,.6],[1.02,20,-8,.4],[1.26,18,-10,.3],[1.64,-22,-26,.2],[2.3,-22,-28,.1]], right:[[.28,.60,.14,-.36,.05,.02],[1.28,1.62,.13,-.69,.02,.03]], left:[[.34,.66,-.13,-.32,.05,.02],[1.32,1.66,-.13,-.65,.02,.03]] } },
  // he has won: he plants the staff in front of him and holds one hand up, as if to bless whoever he has beaten
  victory:{ total:2.0, stays:true, tracks:{ hand:[[.35,.26,.16,.24],[.60,.28,.06,.26],[2.0,.28,.06,.26]], staff:[[.35,4,84,0],[.60,2,88,0],[2.0,2,88,0]], hold:[[.16,0,.30,1],[.32,.16,.30,0],[2.0,.16,.30,0]], off:[[.40,-.32,.14,.24],[.80,-.42,.44,.26],[1.30,-.40,.50,.26],[1.70,-.43,.44,.26],[2.0,-.42,.45,.26]], body:[[.60,0,-6,0],[2.0,-2,-4,0]], hips:[[.60,0,-.01,0],[2.0,0,-.01,0]], head:[[.60,-4,0,0],[1.0,-8,4,.5],[1.5,-6,-3,.3],[2.0,-6,0,0]], right:[[.30,.50,.12,-.03]], left:[[.42,.62,-.12,.06]] } },
};
export const reactions=(size=SCALE) => Object.fromEntries(Object.entries(REACTIONS).map(([k,m]) => [k,drawn(m,size)]));
export const WIZARD_CLIPS=reactions();

// Short calm steps under a long robe, the staff held ready. phase 0..1 is one step with each foot; f and s are -1..1, how much of it goes forwards and to the right; k how fast.
// calm, 0 to 1: how much he holds it like a walking stick instead, upright beside him, because he suspects nothing. stoop, 0 to 1: how far he bends down to a dead ally.
export const STRIDE={ cycle:.70, speed:2.7 };
const CALM={ hand:[.29,-.13,.19], staff:[8,87], hold:[.15,.30,0], off:[-.21,-.25,.15], c:[4,-3,0], look:-2 };
export function bossWalk(phase, f, s, k, calm=0, stoop=0) {
  const o=bossPose(WIZARD_CLIPS.guard,0), foot=u => { u=((u%1)+1)%1; return u<.5?[.5-u*2,0]:[-.5+(u-.5)*2,Math.sin((u-.5)*2*Math.PI)]; }, L=.62*k, a=foot(phase), b=foot(phase+.5), w=Math.sin((phase+.25)*2*Math.PI), beat=Math.cos(phase*4*Math.PI), mix=(x,y,u) => Array.isArray(x)?x.map((v,i) => v+(y[i]-v)*u):x+(y-x)*u;
  o.fr=[.13-.03*k+a[0]*L*s,a[1]*.12*k,-.16*(1-k)*(1-.7*calm)+a[0]*L*f]; o.fl=[-.12+.02*k+b[0]*L*s,b[1]*.12*k,.17*(1-k)*(1-.7*calm)+b[0]*L*f];
  o.p=[.02*Math.sin(phase*2*Math.PI)*k,-.035*(1-.8*calm)-.03*k+.022*k*beat,-.01*(1-k)]; o.c=[7+5*k*Math.max(0,f),-22+7*w*k*f,-2*Math.sin(phase*2*Math.PI)*k]; o.turn=-12*(1-k)+9*w*k*f; o.look=-5-4*k*Math.max(0,f); o.late=4*k*beat; o.hand=[o.hand[0],o.hand[1]+.012*k*beat,o.hand[2]+.02*w*k*f];
  if (calm>0) { // the staff goes forwards with his left foot, a hand's breadth above the ground, and stands while he walks past it
    const step=a[1]>0?Math.sin(phase*2*Math.PI):0, swing=-b[0]*2*k*f; o.c=mix(o.c,[CALM.c[0]+3*k*f,CALM.c[1]+5*w*k*f,-1.5*Math.sin(phase*2*Math.PI)*k],calm); o.turn=mix(o.turn,5*w*k*f,calm); o.look=mix(o.look,CALM.look,calm); o.hand=mix(o.hand,[CALM.hand[0],CALM.hand[1]+.03*k*Math.max(0,-step),CALM.hand[2]+.05*swing],calm); o.rd=mix(o.rd,aimed(CALM.staff[0],CALM.staff[1]+7*swing),calm); o.hold=mix(o.hold,CALM.hold,calm); o.off=mix(o.off,[CALM.off[0],CALM.off[1],CALM.off[2]+.09*w*k*f],calm); }
  if (stoop>0) { o.c=mix(o.c,[40,-10,0],stoop); o.p=mix(o.p,[0,-.20,-.07],stoop); o.look=mix(o.look,10,stoop); o.off=mix(o.off,[-.16,-.06,.44],stoop); o.hand=mix(o.hand,[.27,.13,.24],stoop); o.rd=mix(o.rd,aimed(4,87),stoop); }
  if (calm>0||stoop>0) { o.hold=[...o.hold]; stands(o); }
  return o; }

// ---------- his robe ----------
// It hangs from his belt round both legs, wherever they are: rows of points from top to bottom, all going round the same way, in metres and from his own middle on the floor. The first five are the panel in front with its gold edges: ways says at what angle each is, a quarter turn being straight ahead.
// lag: how far the hem trails behind [right, forward]. fold: how deep its folds are.
const FRONT=[-.46,-.35,0,.35,.46];
export const ROBE={ round:16, ways:Array.from({ length:16 },(_,k) => Math.PI/2+(k<5?FRONT[k]:.46+(2*Math.PI-.92)*(k-4)/12)), fold:.010, rows:[[0,-.15,.072,.128],[0,.02,.095,.150],[0,.45,.118,.142],[1,0,.140,.145],[1,.50,.165,.165],[1,.87,.190,.190],[1,.96,.196,.196]] }; // [on the thigh or the shin, how far down it, half its width and depth there besides the distance between the legs]
export function robe(B, lag=[0,0]) {
  const N=ROBE.round, X=B.pelvis.x; return ROBE.rows.map(([low,u,wide,deep],i) => {
    const on=k => { const b=B[(low?'shin_':'thigh_')+k]; return add(b.at,b.y,u*(low?BODY.shin:BODY.thigh)); }, r=on('r'), l=on('l'), c=add(add(r,l).map(v => v/2),[lag[0],0,lag[1]],((i-1)/(ROBE.rows.length-2))**2*(i>1)), leg=low?'shin_':'thigh_';
    let y=unit(add(B[leg+'r'].y,B[leg+'l'].y)); if (dot(y,B.pelvis.y)>-.05) y=unit(add(y,B.pelvis.y,-.6)); const up=ease((-y[1]-.45)/.4); y=unit(add(y.map(v => v*(1-up)),[0,-1,0],up)); const x=unit(add(X,y,-dot(X,y))), z=cross(y,x), half=sub(r,l).map(v => v/2);
    return Array.from({ length:N },(_,k) => { const a=ROBE.ways[k], d=add(x.map(v => v*Math.cos(a)),z,Math.sin(a)), far=Math.abs(dot(half,d))+1/Math.hypot(Math.cos(a)/wide,Math.sin(a)/deep)+(i>1&&k>4?ROBE.fold*(k%2?1:-1):0), p=add(c,d,far); return [p[0],Math.max(.012,p[1]),p[2]]; }); }); }
// What poses are made with, for others who are drawn like him but hold something else (archer-moves.js).
export const tools={ add, sub, dot, len, unit, cross, frame, put, pointing, bend, ease, track, aimed, flat };
