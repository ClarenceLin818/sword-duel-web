// The boss of Ember Isle, "Big Toast": a giant scout with a marshmallow stick in each hand. His size, moves and skeleton.
// No drawing and no rules here, only numbers, so that both games can use it. Made to be copied as it is.
// Poses are drawn at a fighter's size and grown by SCALE. Metres, seconds, degrees; [right, up, forward], as in moves.js.
import { R, add, aimed, frame, put, pointing, shoulderOf, legs, arm, ease, smooth, track, along, blowsOf, feetOf, retimed, sharing, sub, dot, len, unit, elbow } from '../../../definitions/large-body.js';
import { ledAt, lowOf, restsOf } from '../../../definitions/handling.js';
export { along };
import { NUMBERS, blows } from '../../../definitions/numbers.js';
const HURT=blows('toast'); // damage and posture of every attack
export const SCALE = 3;
export const BODY = { hip:.56, spine:.66, shoulder:[.29,1.05,0], neck:1.13, head:1.43, upper:.30, fore:.32, thigh:.27, shin:.25, hipX:.13, ankle:.06, stick:1.00, mallow:.90, thick:.12 };
// upper, fore: arm lengths, the second up to the middle of the fist. stick: how far it stands out of the fist; mallow: the middle of the marshmallow; thick: its radius.

// turn: how far his hips are turned (his chest is c[1]).
const G = { p:[0,-.04,0], c:[6,0,0], r:[.46,.74,.30], rd:[.22,.62,.75], l:[-.46,.74,.30], ld:[-.22,.62,.75], fr:[.17,0,.08], fl:[-.17,0,-.06], turn:0, look:0, spin:0, up:0 };
// The same pose or move with left and right swapped.
const flip = v => [-v[0],v[1],v[2]];
const mirror = k => { const o={ ...k }; if (k.c) o.c=[k.c[0],-k.c[1],-k.c[2]]; if (k.p) o.p=flip(k.p); if (k.spin!=null) o.spin=-k.spin; if (k.turn!=null) o.turn=-k.turn; for (const [a,b] of [['r','l'],['rd','ld'],['fr','fl']]) { delete o[a]; delete o[b]; } for (const [a,b] of [['r','l'],['rd','ld'],['fr','fl']]) { if (k[a]) o[b]=flip(k[a]); if (k[b]) o[a]=flip(k[b]); } return o; };
const other = m => ({ ...m, side:m.side==='parryL'?'parryR':'parryL', keys:m.keys.map(mirror), hits:m.hits.map(h => ({ ...h, by:h.by==='r'?'l':h.by==='l'?'r':h.by })) });

// ---------- skeleton ----------
// Bones as [right, up, forward] columns: { at, x, y, z }, all still at a fighter's size and from his own middle on the floor.
// x points right, y up along the part (for arms, legs and sticks: from the joint outwards), z forwards.
export function bossBones(q) {
  const B={}, [pitch,yaw,roll]=q.c, S=BODY, whole=frame([0,q.up,0],0,q.spin,0), W=v => put(whole,v), D=v => sub(put(whole,v),whole.at);
  const local={}, L=local; L.pelvis=frame([q.p[0],S.hip+q.p[1],q.p[2]],pitch*.35,q.turn,roll*.4);
  const spine=put(L.pelvis,[0,S.spine-S.hip,0]); L.chest=frame(spine,pitch,yaw,roll);
  L.head=frame(put(L.chest,[0,S.neck-S.spine,0]),pitch*.35+q.look,yaw*.25,roll*.5);
  for (const [s,k] of [['r',1],['l',-1]]) {
    const sh=shoulderOf(S,L.chest,k), {hand}=arm(L,s,sh,q[s],S.upper,S.fore,elbow(L.chest,k,0),false,q.led);
    L['stick_'+s]=pointing(hand,q[s+'d'],Math.abs(q[s+'d'][1])>.9?[0,0,1]:[0,1,0]); }
  legs(L,S,q,.25,-8);
  for (const k in L) { const b=L[k]; B[k]={ at:W(b.at), x:D(b.x), y:D(b.y), z:D(b.z) }; } return B; }
// Where the sticks are, in real metres: [fist, middle of the marshmallow] for each hand. This is what hits.
export function bossSticks(q) { const B=bossBones(q), o={}; for (const s of ['r','l']) { const b=B['stick_'+s]; o[s]=[b.at,add(b.at,b.y,BODY.mallow)].map(v => v.map(x => x*SCALE)); } return o; }
// How far a pose asks a hand to be beyond the end of its arm. Zero for every move, or the sticks would not be where they are drawn.
export const bossStretch = q => { const B=bossBones(q); return Math.max(...['r','l'].map(s => len(sub(B['stick_'+s].at,put(frame([0,q.up,0],0,q.spin,0),q[s]))))); };

// ---------- sampling ----------
// far: how much further he goes in this attack than drawn, for one with backs; his feet go by it, see feetOf in large-body.js.
const feet = new WeakMap();
export function bossPose(clip, t, far=1) { const q=posed(clip,t); q.led=ledAt(clip,t); q.low=lowOf(clip); q.rests=restsOf(clip); if (far===1||!clip.backs) return q; let F=feet.get(clip); if (!F||F.far!==far) feet.set(clip,F={ far, at:clip.treads(far) }); [q.fr,q.fl]=F.at.map(f => f(t)); return q; }
function posed(clip, t) {
  const K=clip.keys, n=K.length; if (t<=K[0].t||n===1) return copy(K[0]); if (t>=K[n-1].t) return copy(K[n-1]);
  let i=1; while (K[i].t<t) i++; const a=K[i-2], b=K[i-1], c=K[i], d=K[i+1], o={}; for (const k in G) o[k]=Array.isArray(G[k])?G[k].map((_,j) => smooth(t,a,b,c,d,q => q[k][j])):smooth(t,a,b,c,d,q => q[k]);
  o.rd=unit(o.rd); o.ld=unit(o.ld); return o; }
const copy = k => { const o={}; for (const c in G) o[c]=Array.isArray(k[c])?[...k[c]]:k[c]; o.rd=unit(o.rd); o.ld=unit(o.ld); return o; };
export const mixPose = (a, b, k) => { const o={}; for (const c in G) o[c]=Array.isArray(G[c])?G[c].map((_,j) => a[c][j]+(b[c][j]-a[c][j])*k):a[c]+(b[c]-a[c])*k; o.rd=unit(o.rd); o.ld=unit(o.ld); return o; };
// Heavy steps. phase 0..1 is one step with each foot; f and s are -1..1, how much of it goes forwards and to the right.
export const STRIDE = { cycle:1.30, speed:2.6 };
export function bossWalk(phase, f, s, k) {
  const o=copy(G), foot=u => { u=((u%1)+1)%1; return u<.6?[.5-u/.6,0]:[-.5+(u-.6)/.4,Math.sin((u-.6)/.4*Math.PI)*.12]; }, L=.36*k, a=foot(phase), b=foot(phase+.5), w=Math.sin(phase*2*Math.PI);
  o.fr=[.17+a[0]*L*s,a[1]*k,.02+a[0]*L*f*1.5]; o.fl=[-.17+b[0]*L*s,b[1]*k,.02+b[0]*L*f*1.5]; o.p=[.04*w*k,-.05+.025*k*Math.cos(phase*4*Math.PI),0]; o.c=[6+4*k*Math.max(0,f),8*w*k,-4*w*k]; o.turn=.35*o.c[1];
  o.r=[.48,.74-.02*w*k,.28+.08*w*k]; o.l=[-.48,.74+.02*w*k,.28-.08*w*k]; return o; }

// ---------- swings ----------
// Attacks are drawn as arcs, not as poses: each part of him has its own keys, so that hips start a blow, then the chest, the arm, and the marshmallow comes last.
// Tracks, each a list of [time, value...]. r, l: a stick and its arm: where the stick points [to the right of straight ahead, up] in degrees, more than 90 up is behind his head; then where the fist is from the shoulder,
// as his chest is turned: [to the right, up] in degrees and how far. both: the same for r and, mirrored, for l. body: chest [bend, turn, lean]; the hips follow its turn LEAD seconds earlier. hips: [right, up, forward].
// right, left: steps as [foot leaves, foot lands, x, z, height] seen from his middle when it lands: in between it stays where it is on the floor, whatever go and spin do.
// air: true: these are plain [time, right, up, forward] keys instead. after: the move this one comes out of, with its speed.
const LEAD=.09, HIPS=.55, FPS=60, S1=ease;
const shoulder = (q, k) => { const [pitch,yaw,roll]=q.c, S=BODY, pelvis=frame([q.p[0],S.hip+q.p[1],q.p[2]],pitch*.35,q.turn,roll*.4), chest=frame(put(pelvis,[0,S.spine-S.hip,0]),pitch,yaw,roll); return { ...chest, at:put(chest,[S.shoulder[0]*k,S.shoulder[1]-S.spine,0]) }; };
const STAND = (() => { const sh=shoulder(G,1), d=sub(G.r,sh.at), n=len(d), v=[dot(d,sh.x),dot(d,sh.y),dot(d,sh.z)], y=unit(G.rd); return [Math.atan2(y[0],y[2])/R,Math.asin(y[1])/R,Math.atan2(v[0],v[2])/R,Math.asin(v[1]/n)/R,n]; })();
const swap = ([side,up,out,high,far]) => [-side,up,-out,high,far];
const turnBack = (v, s, k) => { const c=Math.cos(s*R), n=Math.sin(s*R)*k; return [v[0]*c-v[2]*n,v[1],v[2]*c+v[0]*n]; };
function flow(m, w) {
  const { total, turns=0 }=m, start=w.after?.pose, back=(K, name) => w.after?[...w.after.tracks[name].filter(k => k[0]<w.after.chain-.001).slice(-2).map(([t,...v]) => [t-w.after.chain,...v]),[0,...track(w.after.tracks[name],w.after.chain)],...K]:null;
  const ends=(name, v, K=w[name]||[]) => [...(back(K,name)||[[0,...v],...K]),[total,...v]], plain=(K=[], v) => [[0,v],...K,[total,v]], flipped=w.both?.map(([t,...v]) => [t,...swap(v)]);
  const tracks={ r:ends('r',STAND,w.r||w.both), l:ends('l',swap(STAND),w.l||flipped), body:ends('body',G.c), hips:ends('hips',G.p) }, look=plain(w.look,0), up=plain(w.up,0), spin=[[0,0],...(w.spin||[]),[total,turns]];
  const turned0=t => track(spin,t)[0], go=t => m.leap?0:along(m.go,t)/SCALE, n=Math.round(total*FPS);
  const { pacing, treads }=feetOf({ m, turns, steps:[w.right||[],w.left||[]], rest:[G.fr,G.fl], first:start?[start.right,start.left]:[G.fr,G.fl], turned:turned0, scale:SCALE, high:.06 });
  const feet=['right','left'].map((name,i) => { if (w.air) { const K=ends(name,i?G.fl:G.fr); return t => track(K,t); } return pacing(i); });
  const pose=t => { const q={ ...G, t:+t.toFixed(4), p:track(tracks.hips,t), c:track(tracks.body,t), turn:track(tracks.body,t+LEAD)[1]*HIPS*(start?1:S1(t/.12)), look:track(look,t)[0], spin:turned0(t), up:track(up,t)[0], fr:feet[0](t), fl:feet[1](t) };
    for (const [s,k] of [['r',1],['l',-1]]) { const [side,high,out,arm,far]=track(tracks[s],t), sh=shoulder(q,k); q[s+'d']=aimed(side,high); q[s]=put(sh,aimed(out,arm).map(v => v*far)); } return q; };
  return { keys:Array.from({ length:n+1 },(_,i) => pose(i/n*total)), tracks, treads, pose }; }

// His basic blows come at the times of every weapon of the class (weapon-classes.js); all his other attacks are his own and keep theirs. Clarence, 31 Dec 2026.
const share=sharing('mallows',NUMBERS.toast);
// hits: when each blow can land and with what. by: r, l or both sticks; ring: also hits everyone standing within this many metres of him;
// Nothing else hits: no strip in front of him and no circle round him.
// go: how far he travels, in real metres, by time. aim: until when he still turns to the player. chain: from here the next move of a string can start.
const swat = share({ name:'Swat', side:'parryL', total:1.45, aim:.55, chain:.92, ...HURT.swat, hits:[{ at:.68, end:.88, by:'r', full:true }], go:[[.45,0],[.78,1.1]], swing:{
  r:[[.27,108,54,48,2,.46],[.43,140,45,62,8,.50],[.51,133,33,60,4,.52],[.59,106,8,48,-6,.54],[.68,66,-20,32,-15,.54],[.78,3,-26,14,-27,.43],[.88,-61,-14,-12,-26,.32],[.96,-90,0,-21,-21,.31],[1.07,-106,11,-26,-17,.31],[1.20,-94,18,-18,-22,.33]],
  l:[[.43,-18,46,-42,-34,.42],[.62,-26,42,-48,-34,.42],[.80,-52,54,-62,-36,.43],[.94,-84,64,-78,-30,.44],[1.10,-92,66,-82,-28,.44],[1.24,-60,54,-60,-34,.42]],
  body:[[.26,0,-27,4],[.42,-4,-43,6],[.50,-3,-40,5],[.59,1,-31,3],[.68,6,-18,1],[.78,14,11,-3],[.88,16,37,-5],[.98,15,46,-6],[1.10,13,48,-5],[1.24,10,34,-3]],
  hips:[[.27,.03,-.07,-.05],[.43,.05,-.09,-.06],[.58,.02,-.10,-.02],[.72,-.01,-.13,.05],[.94,-.02,-.11,.05],[1.24,0,-.07,.01]],
  left:[[.36,.64,-.17,.26],[1.00,1.22,-.17,-.06]], right:[[.68,.90,.18,-.08],[1.22,1.42,.17,.08]] } },'slash1');
// The same blow with the other stick, out of the end of the first.
const swat2 = share({ name:'Back swat', side:'parryR', total:1.35, aim:.38, chain:.80, ...HURT.swat2, hits:[{ at:.52, end:.72, by:'l', full:true }], go:[[.30,0],[.62,1.0]], swing:{
  l:[[.14,-108,48,-52,0,.46],[.28,-140,45,-62,8,.50],[.35,-133,33,-60,4,.52],[.43,-106,8,-48,-6,.54],[.52,-68,-20,-32,-15,.54],[.62,-3,-26,-14,-27,.43],[.72,62,-14,12,-26,.32],[.80,90,0,21,-21,.31],[.91,106,11,26,-17,.31],[1.06,92,18,18,-22,.33]],
  r:[[.10,-106,18,-25,-18,.32],[.24,-66,36,0,-24,.36],[.38,-16,44,28,-32,.39],[.54,28,42,48,-34,.42],[.66,52,54,62,-36,.43],[.80,84,64,78,-30,.44],[.95,92,66,82,-28,.44],[1.10,60,54,60,-34,.42]],
  body:[[.12,11,50,-6],[.26,0,50,-6],[.34,-1,43,-5],[.43,2,32,-3],[.52,6,19,-1],[.62,14,-11,3],[.72,16,-37,5],[.82,15,-46,6],[.94,13,-48,5],[1.10,10,-32,3]],
  hips:[[.14,-.04,-.08,.01],[.28,-.05,-.09,-.05],[.42,-.02,-.10,-.02],[.56,.01,-.13,.05],[.78,.02,-.11,.05],[1.08,0,-.07,.01]],
  right:[[.20,.48,.18,.26],[1.08,1.30,.17,.08]], left:[[.54,.76,-.18,-.08]] } },'slash2');
// Both sticks from far behind his head. They stay on the ground for a moment.
const smash = { name:'Double smash', side:'parryL', heavy:true, slam:true, total:2.00, aim:.60, ...HURT.smash, hits:[{ at:.84, end:.94, by:'both' }], go:[[.60,0],[.86,1.2]], swing:{
  both:[[.26,-2,98,42,44,.51],[.44,-5,128,40,60,.54],[.53,-5,133,38,62,.55],[.60,-5,126,35,60,.55],[.67,-4,101,28,52,.53],[.74,-5,63,16,38,.49],[.81,-8,18,3,22,.375],[.865,-9,-17,-5,7,.355],[.905,-9,-31,-7,1,.41],[1.02,-8.5,-25,-7,4,.42],[1.18,-9,-31,-7,0,.41],[1.42,-9,-30,-7,0,.41],[1.62,2,0,8,-14,.41]],
  body:[[.26,-5,0,0],[.44,-13,0,0],[.60,-20,0,0],[.70,-8,0,0],[.80,14,0,0],[.90,33,0,0],[1.04,28,0,0],[1.20,31,0,0],[1.44,30,0,0],[1.70,16,0,0]],
  hips:[[.26,0,-.07,-.03],[.50,0,.005,-.06],[.62,0,.01,-.06],[.72,0,-.03,0],[.82,0,-.11,.05],[.91,0,-.18,.06],[1.05,0,-.145,.06],[1.22,0,-.165,.05],[1.44,0,-.16,.05],[1.72,0,-.09,.01]],
  right:[[.61,.80,.18,.26,.10],[1.44,1.66,.17,.08]], left:[[.86,1.08,-.17,-.14],[1.70,1.92,-.17,-.06]] } };
// Four quick knocks, right, left, right, then both: the drum solo. Every knock is a step.
const drum = { name:'Drum solo', side:'parryL', slam:true, total:2.55, aim:1.55, ...HURT.drum, hits:[{ at:.70, end:.80, by:'r' },{ at:1.02, end:1.12, by:'l', side:'parryR' },{ at:1.34, end:1.44, by:'r' },{ at:1.78, end:1.88, by:'both', ...HURT.drum_2, heavy:true }], go:[[.45,0],[.72,1.1]], swing:{
  r:[[.28,-2,92,26,34,.51],[.42,-5,112,20,46,.53],[.50,-5,112,19,45,.53],[.57,-5,94,17,38,.52],[.64,-6,48,15,20,.50],[.70,-11,2,13,0,.47],[.75,-12,-27,11,-13,.45],[.82,-11,-16,14,-10,.44],[.94,-4,34,27,16,.45],[1.07,-5,82,32,40,.50],[1.14,-5,88,30,42,.51],[1.21,-5,74,24,34,.51],[1.28,-6,36,17,16,.49],[1.34,-11,0,13,0,.47],[1.39,-12,-27,11,-13,.45],[1.45,-11,-14,14,-8,.45],[1.54,-6,44,24,22,.49],[1.61,-6,72,26,38,.51],[1.66,-6,72,24,38,.51],[1.72,-6,42,14,28,.48],[1.78,-6,0,2,14,.43],[1.83,-9,-27,-7,7,.40],[1.94,-9,-21,-5,9,.41],[2.10,-9,-26,-7,6,.40],[2.28,6,8,12,-16,.41]],
  l:[[.32,4,90,-34,40,.50],[.48,5,108,-43,56,.47],[.68,5,112,-46,58,.47],[.80,5,110,-38,54,.49],[.88,5,94,-28,42,.51],[.96,6,44,-17,18,.50],[1.02,11,0,-13,0,.47],[1.07,12,-27,-11,-13,.45],[1.14,11,-16,-14,-10,.44],[1.27,4,36,-27,16,.45],[1.43,5,84,-32,40,.50],[1.58,6,92,-27,42,.51],[1.65,6,78,-24,40,.51],[1.72,6,43,-14,28,.48],[1.78,6,0,-2,14,.43],[1.83,9,-27,7,7,.40],[1.94,9,-21,5,9,.41],[2.10,9,-26,7,6,.40],[2.28,-6,8,-12,-16,.41]],
  body:[[.30,-5,-9,0],[.48,-7,-15,0],[.57,-4,-11,0],[.66,8,3,0],[.76,18,15,0],[.83,15,16,0],[.93,6,8,0],[1.00,12,-5,0],[1.08,18,-14,0],[1.15,15,-15,0],[1.25,6,-7,0],[1.32,12,5,0],[1.40,18,14,0],[1.47,13,13,0],[1.60,-6,3,0],[1.67,-7,1,0],[1.76,10,0,0],[1.85,28,0,0],[1.96,24,0,0],[2.12,27,0,0],[2.32,14,0,0]],
  hips:[[.30,0,-.05,-.02],[.50,0,-.02,-.03],[.76,.02,-.09,.03],[.92,.01,-.06,.02],[1.08,-.02,-.09,.03],[1.24,-.01,-.06,.02],[1.40,.02,-.09,.03],[1.60,0,.005,-.04],[1.68,0,.005,-.04],[1.85,0,-.15,.05],[1.97,0,-.12,.05],[2.12,0,-.14,.05],[2.34,0,-.08,.01]],
  left:[[.44,.70,-.17,.12],[1.10,1.33,-.17,.14],[1.88,2.08,-.17,-.12],[2.36,2.52,-.17,-.06,.04]], right:[[.78,1.02,.17,.16],[1.52,1.77,.18,.24,.10],[2.12,2.34,.17,.08]] } };
// A long thrust. He bounds after his own stick.
const poke = { name:'Toasting poke', side:'parryL', total:1.65, aim:.62, ...HURT.poke, hits:[{ at:.80, end:.94, by:'r' }], go:[[.62,0],[.84,2.4]], swing:{
  r:[[.32,4,8,34,-25,.32],[.52,1,0,30,-19,.29],[.60,1,-1,29,-17,.29],[.70,0,-10,24,-6,.33],[.80,-5,-24,20,6,.40],[.90,-7,-27,27,8,.40],[.98,-7,-27,31,8,.405],[1.14,-5,-22,28,3,.41],[1.36,6,8,28,-18,.40]],
  l:[[.32,-24,44,-54,-24,.33],[.56,-26,44,-66,-18,.32],[.70,-50,46,-74,-16,.33],[.84,-104,40,-80,-15,.34],[.98,-126,32,-68,-10,.33],[1.16,-116,34,-66,-14,.34],[1.38,-50,42,-46,-30,.39]],
  body:[[.30,4,-28,2],[.50,3,-41,3],[.58,4,-38,3],[.68,8,-20,1],[.80,15,10,-1],[.90,18,31,-2],[1.00,18,37,-2],[1.16,16,33,-2],[1.40,10,12,0]],
  hips:[[.32,.02,-.08,-.06],[.54,.03,-.11,-.09],[.66,.01,-.11,-.05],[.80,0,-.14,.07],[.92,0,-.155,.10],[1.16,0,-.14,.08],[1.42,0,-.08,.02]],
  right:[[.12,.34,.19,-.14],[.60,.80,.17,.34,.08],[1.16,1.38,.17,.08]], left:[[.64,.88,-.17,-.20,.08],[1.38,1.58,-.17,-.06]] } };
// Clarence, 30 Dec 2026: "make his 2 marshmallows touch to complete the attack". Whoever stands in front of him is hit when they close, not before. Beside him the sticks hit on their way.
// Clarence, 31 Dec 2026: "make the marshmallows bounce back a bit after hitting together to simulate impact". They spring apart, his chest goes back with them, and swing once more before he lowers them.
const clap = { name:'Sandwich', side:'parryL', heavy:true, total:1.75, aim:.58, ...HURT.clap, hits:[{ at:.72, end:.92, by:'both' }], go:[[.52,0],[.80,.9]], swing:{
  both:[[.26,82,24,66,-4,.53],[.44,110,25,80,4,.55],[.52,111,22,80,4,.55],[.60,96,4,74,-3,.55],[.66,74,-12,64,-9,.55],[.72,46,-21,48,-13,.54],[.79,14,-25,18,-11,.49],[.86,-9,-25,-6.6,-9,.47],[.89,-8.6,-24.5,-6.4,-9,.47],[.98,-2,-20,-1,-11,.46],[1.07,-1,-19,0,-12,.46],[1.17,-5,-22,-4,-12,.46],[1.27,-3,-19,-2,-14,.46],[1.44,10,6,18,-22,.44]],
  body:[[.26,-5,0,0],[.48,-12,0,0],[.57,-9,0,0],[.66,1,0,0],[.75,12,0,0],[.87,21,0,0],[1.02,9,0,0],[1.18,14,0,0],[1.45,12,0,0]],
  hips:[[.26,0,-.05,-.03],[.50,0,-.015,-.06],[.60,0,-.04,-.03],[.74,0,-.10,.03],[.87,0,-.135,.06],[1.02,0,-.09,.01],[1.20,0,-.115,.03],[1.45,0,-.07,.01]],
  right:[[.46,.72,.17,.22,.08],[1.18,1.38,.17,.08]], left:[[.80,1.02,-.17,-.12],[1.44,1.62,-.17,-.06,.04]] } };
// Turns round on the spot with one stick out, for someone behind him: one foot opens, the body turns over it, the other foot swings round. He ends up facing the other way.
const behind = { name:'Look behind you', side:'parryL', total:1.60, aim:0, turns:-180, ...HURT.behind, hits:[{ at:.62, end:.92, by:'r' }], go:[[0,0],[1,0]], swing:{
  r:[[.20,-14,28,22,-24,.37],[.34,-46,12,12,-15,.32],[.42,-46,6,12,-14,.32],[.52,-20,-9,24,-13,.38],[.62,12,-20,34,-11,.46],[.76,50,-22,41,-12,.47],[.92,72,-21,46,-13,.48],[1.04,90,-13,52,-12,.48],[1.16,95,-5,54,-13,.48],[1.32,72,12,46,-22,.45]],
  l:[[.36,-16,40,-8,-28,.50],[.60,-46,22,-60,-34,.40],[.90,-74,12,-88,-34,.40],[1.10,-66,20,-78,-36,.40]],
  body:[[.20,4,20,-2],[.34,2,33,-4],[.44,4,26,-3],[.62,9,3,1],[.78,11,-17,4],[.94,10,-28,5],[1.08,9,-30,4],[1.30,8,-15,2]],
  hips:[[.32,-.03,-.09,0],[.60,0,-.11,0],[.92,.02,-.11,.02],[1.25,0,-.07,0]], look:[[.22,-8],[.60,0]],
  spin:[[.22,4],[.36,6],[.50,-6],[.62,-34],[.76,-98],[.90,-156],[1.02,-181],[1.12,-185],[1.30,-180]], right:[[.18,.42,.21,-.08],[.70,.92,.20,.02],[1.36,1.54,.17,.08,.04]], left:[[.46,.74,-.21,.06],[1.12,1.34,-.17,-.06]] } };
// Can't be parried: he leaps at the player and lands belly and sticks first. leap: [how far back, how far forward, how far in front of him the marshmallows come down]: he jumps so far that both come down on the player, and hops back for someone close.
const flop = { name:'Cannonball', side:'parryL', heavy:true, slam:true, leap:[-2.9,6.2,4.1], total:2.45, aim:.60, ...HURT.flop, hits:[{ at:1.20, end:1.28, by:'both', ring:3.6, low:.5 }], go:[[.62,0],[1.18,1]], swing:{ air:true,
  both:[[.24,-6,104,66,-14,.48],[.42,-16,166,126,-42,.51],[.55,-18,176,136,-43,.52],[.62,-20,160,112,-22,.51],[.72,-20,128,66,30,.48],[.82,-12,116,48,56,.49],[.90,-9,117,45,60,.50],[.97,-6,109,42,58,.50],[1.04,-4,84,30,48,.48],[1.12,-6,41,14,27,.43],[1.20,-9,-13,0,2,.38],[1.235,-9,-31,-4,-3,.37],[1.36,-9,-25,-4,1,.37],[1.54,-9,-31,-4,-1,.36],[1.80,-9,-30,-4,-1,.36],[2.08,16,2,26,-22,.36]],
  body:[[.24,15,0,0],[.44,25,0,0],[.57,28,0,0],[.68,6,0,0],[.82,-10,0,0],[.95,-13,0,0],[1.06,-3,0,0],[1.20,27,0,0],[1.26,34,0,0],[1.40,29,0,0],[1.60,32,0,0],[1.80,31,0,0],[2.12,16,0,0]],
  hips:[[.24,0,-.12,-.02],[.44,0,-.20,-.04],[.57,0,-.23,-.04],[.67,0,-.06,0],[.76,0,.02,0],[1.08,0,.02,0],[1.17,0,-.09,.03],[1.25,0,-.24,.05],[1.40,0,-.19,.04],[1.60,0,-.215,.04],[1.80,0,-.21,.04],[2.14,0,-.10,.01]],
  up:[[.62,0],...Array.from({ length:11 },(_,i) => { const u=(i+1)/12; return [.62+.58*u,.95*4*u*(1-u)]; }),[1.20,0]],
  right:[[.62,...G.fr],[.76,.18,.12,-.02],[.92,.20,.22,.02],[1.08,.20,.18,.10],[1.18,.20,.03,.16],[1.205,.20,0,.16],[2.10,.20,0,.16],[2.20,.185,.04,.12],[2.30,...G.fr]], left:[[.62,...G.fl],[.76,-.18,.12,-.16],[.92,-.20,.22,-.12],[1.08,-.20,.16,-.11],[1.18,-.20,.03,-.10],[1.205,-.20,0,-.10],[1.84,-.20,0,-.10],[1.94,-.185,.04,-.08],[2.04,...G.fl]] } };
// Can't be parried: three turns with both sticks out and his arms low, so that the sticks pass at the height of the players' chests from his legs outwards. Hits everything around him, on every side. Then he staggers, dizzy.
const whirl = (first, side) => Array.from({ length:6 },(_,i) => { const a=.98+(2*i+first)*.145, v=turnBack([side*.19,0,-side*.02],-38,1); return [a,a+.145,v[0],v[2],.05]; });
const spin = { name:'Campfire spin', side:'parryL', heavy:true, total:3.60, aim:.80, turns:-1080, keeps:true, follows:1.2, run:1.56, dizzy:[2.75,3.45], ...HURT.spin, hits:[0,1,2].map(i => ({ at:1.10+i*.50, end:1.59+i*.50, by:'both' })), go:[[1.0,0],[2.6,2.6]], swing:{
  r:[[.36,-30,16,29,-13,.36],[.70,-46,9,30,-9,.32],[.80,-32,5,34,-9,.34],[.94,20,-9,52,-11,.42],[1.08,72,-11,70,-44,.48],[1.26,93,-12,79,-47,.49],[2.46,93,-12,79,-47,.49],[2.70,70,-20,62,-30,.45],[2.92,44,-29,44,-18,.42],[3.14,52,-28,64,-34,.46],[3.34,36,4,46,-36,.43]],
  l:[[.36,-104,16,-90,-12,.39],[.72,-124,9,-90,-4,.37],[.86,-122,2,-94,-6,.40],[1.00,-104,-10,-102,-34,.47],[1.12,-90,-12,-107,-47,.51],[1.28,-86,-12,-107,-47,.51],[2.46,-86,-12,-107,-47,.51],[2.70,-98,-20,-104,-32,.50],[2.94,-86,-28,-80,-34,.46],[3.16,-62,-28,-55,-34,.40],[3.36,-32,6,-40,-36,.41]],
  body:[[.36,8,17,-2],[.70,9,28,-3],[.84,8,20,-2],[1.04,5,0,1],[1.26,2,-6,4],[2.40,2,-6,4],[2.66,8,-16,7],[2.90,13,-8,-3],[3.14,14,8,-8],[3.36,9,4,-2]],
  hips:[[.36,0,-.12,0],[.76,0,-.17,0],[1.06,0,-.09,0],[2.40,0,-.08,0],[2.64,.05,-.09,.01],[2.90,.03,-.12,.01],[3.14,-.05,-.12,.02],[3.36,-.01,-.07,0]],
  spin:[[.36,26],[.70,46],[.84,36],[.98,-6],[1.10,-62],[1.28,-164],[1.80,-484],[2.34,-816],[2.54,-928],[2.70,-1002],[2.86,-1060],[3.00,-1090],[3.12,-1096],[3.36,-1080]], right:[...whirl(0,1),[2.74,2.96,.23,.10],[3.18,3.38,.17,.08]], left:[...whirl(1,-1),[2.96,3.16,-.19,-.08],[3.40,3.56,-.17,-.06,.04]] } };

const ready = {}, drawn = ({ swing, ...m }, mirrored) => { if (m.id==='swat2') { const p=ready.swat.pose(swat.chain); swing={ ...swing, after:{ tracks:ready.swat.tracks, chain:swat.chain, pose:{ right:p.fr, left:p.fl } } }; }
  const f=ready[m.id]=flow(m,swing); return mirrored?other({ ...m, keys:f.keys, treads:far => { const [a,b]=f.treads(far); return [b,a].map(f => t => flip(f(t))); } }):{ ...m, keys:f.keys, treads:f.treads }; };

// Clarence, 30 Dec 2026: "Hold the double smash for longer and make it a yellow attack". It lands after 1.44 s instead of .82; meanwhile he leans further and further back.
// Clarence, 31 Dec 2026: "the marshmellows should both aim at the player model coming in a bit". So he judges his distance: he steps back from someone too close while he lifts them, or further up to someone far off, and both come down on the player. backs: when he may step back, in seconds, and BLOWS where they land.
// The same for his other blows, from the plan "Fair hits for every attack", approved by Clarence, 31 Dec 2026. The drum solo and the sandwich begin .22 s later, so that he has the time to step back.
// And for the rest, Clarence, 31 Dec 2026: "he should be aiming to hit the player with his marshmallows … it should apply to all his attacks". The first three times are how soon after the start he may step back in the two swats and the spin.
const BACKS = { swat:[.04,.42], swat2:[.02,.34], spin:[.36,1.00], smash:[.24,1.02], drum:[.10,.66], poke:[.08,.60], clap:[.10,.72], behind:[.08,.56], behindL:[.08,.56] };
export const BOSS_MOVES = Object.fromEntries(Object.entries({ swat, swat2, smash:retimed(smash,[[.44,.52],[.60,1.22],[.82,1.44]]), drum:retimed(drum,[[.42,.50],[.50,.72],[.70,.92]]), poke, clap:retimed(clap,[[.44,.54],[.52,.74],[.72,.94]]), behind, behindL:behind, flop, spin }).map(([k,m]) => [k,drawn({ ...m, id:k, ...(BACKS[k]&&{ backs:[...BACKS[k],1] }) },k==='behindL')]).map(([k,m]) => [k,{ ...m, hits:m.hits.map(h => ({ damage:m.damage, posture:m.posture, heavy:!!m.heavy, side:m.side, tall:1.7, ...h })), turns:k==='behindL'?180:m.turns||0 }]));
// Where the marshmallow of the first blow is, or the middle between both; two that come in from the sides land when they are close together.
export const BLOWS = blowsOf(Object.entries(BOSS_MOVES).filter(([,m]) => m.backs),(m,t) => { const S=bossSticks(bossPose(m,t)), by=m.hits[0].by; return by==='both'&&!m.turns?[Math.max(0,(S.r[1][0]-S.l[1][0])/2-.6),S.r[1][1],S.r[1][2]]:S[by==='both'?'l':by][1]; });
for (const k of ['swat','swat2']) BLOWS[k].reach+=.15; // these two come round from the side and touch the player a little before they are straight ahead, where they reach further
for (const k in BLOWS) BOSS_MOVES[k].backs[2]=BLOWS[k].share;

const fill = m => { let last={ ...G }; for (const k of m.keys) { k.turn??=(k.c||last.c)[1]*.35; for (const c in G) if (!(c in k)) k[c]=last[c]; last=k; } return m; };

const K1 = { p:[0,-.30,.02], fr:[.18,0,.22], fl:[-.17,.03,-.30] };
// A clip with a track for every part, as in the swings above.
const played = (total, tracks) => { const n=Math.round(total*FPS); return { total, keys:Array.from({ length:n+1 },(_,i) => { const t=i/n*total, q={ ...G, t:+t.toFixed(4) }; for (const k in tracks) { const v=track(tracks[k],t); q[k]=Array.isArray(G[k])?v:v[0]; } q.turn=track(tracks.c,t+LEAD)[1]*HIPS*S1(t/.12);
  for (const [s,k] of [['r',1],['l',-1]]) { const at=shoulder(q,k).at, d=sub(q[s],at), n=len(d), far=BODY.upper+BODY.fore-.01; if (n>far) q[s]=add(at,d,far/n); } return q; }) }; };
export const BOSS_CLIPS = Object.fromEntries(Object.entries({
  guard:{ total:1, keys:[{ t:0, ...G }] },
  // thrown back by a parry, stretched to as long as he is locked
  recoil:{ total:.85, keys:[{ t:0, ...G }, { t:.12, c:[-20,-14,0], p:[0,-.04,-.10], r:[.66,1.36,-.02], rd:[.40,.86,-.32], l:[-.66,1.18,.04], ld:[-.55,.80,-.20], fr:[.18,.06,-.10], fl:[-.18,0,-.28] }, { t:.55, c:[-14,-8,0], p:[0,-.06,-.10], r:[.66,1.10,.08], rd:[.50,.78,.10], l:[-.64,1.0,.10], ld:[-.55,.76,.10], fr:[.18,0,-.12], fl:[-.18,0,-.30] }, { t:.85, ...G }] },
  // on one knee after a posture break, holding himself up on both sticks
  stagger:{ total:3.0, keys:[{ t:0, ...G, c:[-16,10,0] }, { t:.35, ...K1, c:[20,6,3], r:[.44,.58,.34], rd:[.18,-.50,.84], l:[-.46,.58,.28], ld:[-.20,-.50,.84], look:14 }, { t:1.2, ...K1, c:[26,-3,-3], r:[.44,.56,.34], rd:[.18,-.48,.85], l:[-.46,.56,.28], ld:[-.20,-.48,.85], look:20 }, { t:2.0, ...K1, c:[23,4,2], look:17 }, { t:2.55, ...K1, c:[26,0,0], look:20 }, { t:3.0, ...G }] },
  // a critical strike lands: for 0.35 s the weapon is still in him. He folds over it and is dragged along (boss-view.js adds the pull of each weapon), then it is torn out and he topples back, his sticks flying up, and catches himself with two steps
  struck:played(1.5,{
    c:[[0,26,0,0],[.12,32,-2,1],[.26,37,-4,2],[.35,36,-5,2],[.41,24,-8,3],[.48,2,-13,5],[.57,-16,-17,6],[.68,-23,-15,5],[.80,-19,-8,0],[.94,-8,2,-4],[1.08,3,5,-4],[1.26,9,1,-1],[1.5,6,0,0]],
    p:[[0,0,-.30,.02],[.14,0,-.33,.05],[.30,0,-.34,.08],[.36,0,-.33,.08],[.46,0,-.24,0],[.57,0,-.17,-.09],[.70,0,-.15,-.13],[.82,0,-.13,-.13],[1.00,-.02,-.11,-.12],[1.22,0,-.08,-.04],[1.5,0,-.04,0]],
    look:[[0,20],[.14,28],[.34,30],[.44,12],[.55,-14],[.68,-26],[.82,-16],[1.0,-2],[1.2,6],[1.5,0]],
    r:[[0,.44,.56,.34],[.18,.43,.52,.40],[.35,.44,.52,.42],[.44,.56,.70,.44],[.52,.67,1.00,.32],[.61,.70,1.26,.10],[.72,.68,1.34,-.04],[.86,.70,1.22,-.06],[1.04,.66,.98,.10],[1.26,.52,.78,.26],[1.5,.46,.74,.30]],
    rd:[[0,.18,-.48,.85],[.18,.16,-.46,.87],[.35,.18,-.44,.87],[.44,.40,-.10,.90],[.52,.55,.45,.70],[.60,.52,.82,.22],[.72,.44,.84,-.32],[.88,.52,.80,-.28],[1.06,.50,.80,.30],[1.28,.30,.64,.70],[1.5,.22,.62,.75]],
    l:[[0,-.46,.56,.28],[.18,-.45,.52,.36],[.35,-.45,.52,.38],[.46,-.58,.72,.38],[.55,-.68,1.00,.24],[.65,-.70,1.18,.06],[.78,-.70,1.16,-.04],[.94,-.70,1.00,.04],[1.12,-.60,.84,.16],[1.32,-.48,.75,.28],[1.5,-.46,.74,.30]],
    ld:[[0,-.20,-.48,.85],[.18,-.18,-.46,.87],[.35,-.20,-.44,.87],[.46,-.45,-.05,.89],[.55,-.62,.45,.64],[.65,-.62,.76,.20],[.78,-.58,.80,-.18],[.96,-.62,.76,-.05],[1.14,-.50,.74,.42],[1.34,-.28,.64,.72],[1.5,-.22,.62,.75]],
    fl:[[0,-.17,.03,-.30],[.40,-.17,.03,-.30],[.49,-.18,.08,-.36],[.60,-.19,0,-.42],[1.12,-.19,0,-.42],[1.22,-.18,.07,-.24],[1.33,-.17,0,-.06]], fr:[[0,.18,0,.22],[.62,.18,0,.22],[.73,.18,.08,.04],[.84,.18,0,-.12],[1.32,.18,0,-.12],[1.41,.175,.05,-.02],[1.5,.17,0,.08]] }),
  // half his health gone: he hunches up shaking, then throws both sticks into the air and roars (burst), and stays that way for a moment
  ignite:{ total:2.4, burst:.75, keys:[{ t:0, ...G }, { t:.30, c:[24,0,0], p:[0,-.17,-.03], r:[.40,.66,.44], rd:[-.45,.55,.70], l:[-.40,.66,.44], ld:[.45,.55,.70], look:16 }, { t:.42, c:[26,-5,2], p:[0,-.18,-.03], look:18 }, { t:.52, c:[26,5,-2], p:[0,-.18,-.03], look:18 }, { t:.60, c:[27,0,0], p:[0,-.19,-.03], r:[.40,.62,.44], rd:[-.45,.55,.70], l:[-.40,.62,.44], ld:[.45,.55,.70], look:18 },
    { t:.75, c:[-18,0,0], p:[0,.03,0], r:[.62,1.50,.04], rd:[.34,.94,0], l:[-.62,1.50,.04], ld:[-.34,.94,0], look:-22, fr:[.26,0,.04], fl:[-.26,0,.04] }, { t:.95, c:[-20,-3,1], p:[0,.01,0], look:-25 }, { t:1.15, c:[-20,3,-1], p:[0,.01,0], look:-25 }, { t:1.35, c:[-20,-3,1], p:[0,.01,0], look:-25 }, { t:1.55, c:[-19,3,-1], p:[0,.01,0], look:-24 },
    { t:1.80, c:[-18,0,0], p:[0,.02,0], r:[.62,1.48,.04], rd:[.34,.94,0], l:[-.62,1.48,.04], ld:[-.34,.94,0], look:-20, fr:[.26,0,.04], fl:[-.26,0,.04] }, { t:2.4, ...G }] },
  // beaten: he drops to his knees and falls on his face
  defeat:{ total:2.4, keys:[{ t:0, ...G }, { t:.25, c:[-14,8,4], p:[0,-.04,-.06], r:[.70,1.0,.0], rd:[.7,.6,-.3], l:[-.70,.96,.0], ld:[-.7,.6,-.3], look:-12 }, { t:.90, p:[0,-.36,.02], c:[14,4,2], r:[.50,.42,.28], rd:[.55,-.28,.78], l:[-.50,.42,.28], ld:[-.55,-.28,.78], fr:[.18,.02,-.22], fl:[-.18,.02,-.26], look:14 }, { t:1.35, p:[0,-.35,.03], c:[20,0,-2], look:20 }, { t:1.75, p:[0,-.42,.16], c:[84,0,0], r:[.62,.20,.86], rd:[.62,-.08,.78], l:[-.62,.20,.86], ld:[-.62,-.08,.78], fr:[.18,.05,-.36], fl:[-.18,.05,-.36], look:-24 }, { t:2.4, p:[0,-.42,.16], c:[85,0,0], look:-24 }] },
  // the player is beaten: he toasts them
  victory:{ total:1.2, keys:[{ t:0, ...G }, { t:.5, c:[-8,0,0], r:[.52,1.50,.12], rd:[.24,.97,0], l:[-.46,.80,.26], ld:[-.4,.55,.73], look:-8 }, { t:1.2, c:[-6,0,0], r:[.52,1.52,.12], rd:[.20,.98,0], look:-6 }] },
}).map(([k,m]) => [k,fill(m)]));

