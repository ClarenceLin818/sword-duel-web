// The Archer of the Shogun's army: a player's size, in samurai armor, with a long bow. His size, moves, skeleton and how the bow bends. No drawing and no rules here, only numbers.
// Laid out like wizard-moves.js. Metres, seconds, degrees; [right, up, forward]. His body has the fighters' own proportions (pose.js), so that he can wear what is made for them.
import { tools, along, mixPose } from './wizard-moves.js';
import { blows } from './numbers.js';
const HURT=blows('archer'); // damage and posture of every attack
export { along, mixPose };
const { add, sub, dot, len, unit, cross, frame, put, pointing, bend, ease, track, aimed, flat }=tools;
export const SCALE = 1;
export const BODY = { hip:.742, hipX:.106, hipY:-.042, spine:.86, shoulder:[.2226,.338,0], neck:.454, upper:.307, fore:.286, fist:.085, thigh:.298, shin:.286, ankle:.117, tip:1.02, butt:.62, mallow:.9, thick:.09 };
// upper, fore: arm lengths, the second up to the wrist, and the middle of the fist is that much further. tip: how much of the bow hits, from his left fist to its upper end.
// The bow. Like a Japanese one it is held well below its middle. up, low: how far its ends are from the fist. brace: how far the string is behind the fist at rest. curl: how far its ends bend back at rest.
export const BOW = { up:1.12, low:.62, brace:.17, arrow:1.10 };

// ---------- skeleton ----------
const trunk = q => { const [pitch,yaw,roll]=q.c, pelvis=frame([q.p[0],BODY.hip+q.p[1],q.p[2]],pitch*.30,q.turn,roll*.4); return { pelvis, chest:frame(put(pelvis,[0,BODY.spine-BODY.hip,0]),pitch,yaw,roll) }; };
const shoulder = (chest, k) => put(chest,[BODY.shoulder[0]*k,BODY.shoulder[1],0]), REACH=BODY.upper+BODY.fore+BODY.fist-.006;
const within = (v, at) => { const d=sub(v,at), n=len(d); return n>REACH?add(at,d,REACH/n):v; };
// Neither end of the bow goes into the ground: it turns level instead.
const level = (at, y) => { const up=Math.max(Math.min(1,(.03-at[1])/BOW.up),Math.min(y[1],Math.max(0,at[1]-.03)/BOW.low)); if (Math.abs(up-y[1])<1e-6) return y; const l=Math.hypot(y[0],y[2])||1, k=Math.sqrt(Math.max(0,1-up*up))/l; return [y[0]*k||(l===1&&!y[2]?k:0),up,y[2]*k]; };
// Where the bow and both fists really are. nocked, from 0 to 1: how far his right hand is on the string, where it sits exactly, draw metres behind its place at rest.
function grip(q, chest) {
  const l=within(add(put(chest,q.hand),q.l),shoulder(chest,-1)), y=level(l,unit(q.rd)), z=unit(sub(q.wd,y.map(v => v*dot(q.wd,y)))), [nocked,draw]=q.string, on=add(add(l,z,-(BOW.brace+draw)),y,.03), free=add(put(chest,q.off),q.r), r=within(free.map((v,i) => v+(on[i]-v)*nocked),shoulder(chest,1));
  return { l, r, bow:{ at:l, y, z, x:cross(y,z) } }; }
// hand: his left fist with the bow, on his chest. rd: where the upper end points; wd: which way the bow's front is. off: his right fist when it is free. string: see grip. arrow: where an arrow in his right hand points when it isn't on the string. elbow: 1 with the right elbow up. r, l: his breathing.
export function bossBones(q) {
  const S=BODY, [pitch,yaw,roll]=q.c, L=trunk(q); L.head=frame(put(L.chest,[0,S.neck,0]),pitch*.25+q.look,yaw*.14,roll*.5+q.tilt); const g=grip(q,L.chest); L.bow=g.bow;
  for (const [s,k] of [['r',1],['l',-1]]) {
    const sh=shoulder(L.chest,k), up=s==='r'?q.elbow:0, pole=add(add(L.chest.x.map(v => v*k*.75),[0,1,0],-.75+1.0*up),L.chest.z,-.45), [el,hand]=bend(sh,g[s],S.upper,S.fore+S.fist,pole), y=unit(sub(hand,el)), wrist=add(hand,y,-S.fist);
    L['arm_'+s]=pointing(sh,sub(el,sh),L.chest.z); L['fore_'+s]=pointing(el,y,L.chest.z); L['hand_'+s]=pointing(wrist,y,s==='l'?g.bow.y:L.chest.z); L['fist_'+s]={ ...L['hand_'+s], at:hand };
    const f=q['f'+s], toe=-k*12+(s==='r'?q.turn*.7:q.turn*.25), foot=frame([f[0],f[1]+S.ankle,f[2]],Math.min(50,f[1]*160)+(q.lie||0)*70,toe,0), hip=put(L.pelvis,[S.hipX*k,S.hipY,0]), [knee,ankle]=bend(hip,foot.at,S.thigh,S.shin,add([Math.sin(-toe*Math.PI/180),0,Math.cos(toe*Math.PI/180)],L.pelvis.x,k*.2));
    L['thigh_'+s]=pointing(hip,sub(knee,hip),foot.z); L['shin_'+s]=pointing(knee,sub(ankle,knee),foot.z); L['foot_'+s]={ ...foot, at:ankle }; }
  return L; }
// What hits: the upper part of the bow, [fist, end], in real metres.
export function bossSticks(q, size=SCALE) { const b=bossBones(q).bow; return { bow:[b.at,add(b.at,b.y,BODY.tip)].map(v => v.map(x => x*size)) }; }
// The bow as it is bent now, in bones B of pose q: points from its lower to its upper end, and where the string is held. The further the string is drawn, the more the ends come back and together.
export function bent(q, B) {
  const b=B.bow, [nocked,draw]=q.string, pull=Math.max(0,draw)*nocked, at=(u,v) => add(add(b.at,b.y,u),b.z,v), limb=(far,n) => Array.from({ length:n+1 },(_,i) => { const u=i/n, tight=1-.20*pull*u*u, back=(BOW.brace*1.02+.36*pull)*u*u-.10*Math.sin(u*Math.PI)*(1-.7*pull); return at(far*u*tight,-back); }), low=limb(-BOW.low,5).reverse(), up=limb(BOW.up,8);
  const rest=at(.03,-BOW.brace), mid=nocked>.5?rest.map((v,i) => v+(B.fist_r.at[i]-v)*ease((nocked-.5)*2)):rest; return { points:[...low,...up.slice(1)], mid }; }
// The arrow in his hand: [its end, its point], or nothing while he has none.
export function arrowOf(q, B) {
  if (q.none>.5) return null; const b=B.bow, n=ease(q.string[0]), rest=add(b.at,b.y,.03), a=B.fist_r.at, on=unit(sub(rest,a)), dir=unit(on.map((v,i) => q.arrow[i]+(v-q.arrow[i])*n)); return [a,add(a,dir,BOW.arrow)]; }
// How far the fist is from the string while it holds it.
export const bossStretch = q => { const B=bossBones(q), b=B.bow; return q.string[0]>.99?len(sub(B.fist_r.at,add(add(b.at,b.z,-(BOW.brace+q.string[1])),b.y,.03))):0; };

// ---------- poses out of tracks ----------
// Every part of him has a track of its own, a list of [time, values...]. hand, off: his left fist with the bow and his right one, measured from the middle of his feet and not turned with him: [right, up, forward].
// bow: where its upper end points [degrees to the right of straight ahead, degrees up, roll], 90 with the string towards him. string: [nocked, draw]. arrow: where it points while it is only in his hand [to the right, up].
// body: chest [bend, turn, lean]; the hips follow its turn. hips: [right, up, forward]. head: [nod, tilt, jaw]. elbow. right, left: steps as in wizard-moves.js. gone: [from, until], when he has no arrow.
const REST={ hand:[-.10,.98,.42], bow:[6,58,90], string:[1,0], off:[.10,1.0,.2], arrow:[0,-20], body:[5,-40,0], hips:[0,-.05,-.01], head:[-4,0,0], elbow:[0], fr:[.15,0,-.17], fl:[-.11,0,.17] }, LEAD=.08, LINES=['hand','bow','string','off','arrow','body','hips','head','elbow'];
const turnOf=body => body[1]*.55, chestOf=(body, hips) => trunk({ c:body, turn:turnOf(body), p:hips }).chest, inside=(chest, v) => { const d=sub(v,chest.at); return [dot(d,chest.x),dot(d,chest.y),dot(d,chest.z)]; };
export function drawn(m, size=SCALE) {
  const K=m.tracks||{}, end=m.stays?null:m.total, lines={}, start=name => m.after?track(m.after.plain[name],m.after.chain):m.from?.[name]||REST[name], plain={};
  for (const name of LINES) plain[name]=[[0,...start(name)],...(K[name]||[]),...(end?[[end,...REST[name]]]:[])];
  for (const name of LINES) lines[name]=name==='hand'||name==='off'?plain[name].map(([t,...v]) => [t,...inside(chestOf(track(plain.body,t),track(plain.hips,t)),v)]):plain[name];
  const go=t => m.go?along(m.go,t)/size:0, feet=['right','left'].map((name,i) => { const rest=m.after?m.after.feet[i]:m.from?.[name]||(i?REST.fl:REST.fr), steps=(K[name]||[]).map(([a,b,x,z,h=.08,y=0]) => ({ a, b, h, to:[x,y,z+go(b)] }));
    return t => { let at=rest; for (const s of steps) { if (t>=s.b) { at=s.to; continue; } if (t>s.a) { const e=ease(((t-s.a)/(s.b-s.a)-.12)/.76); at=at.map((v,j) => v+(s.to[j]-v)*e); at[1]+=s.h*Math.sin((t-s.a)/(s.b-s.a)*Math.PI); } break; } return [at[0],at[1],at[2]-go(t)]; }; });
  const made={ ...m, lines, plain, footing:feet }; if (m.chain!=null) made.feet=feet.map(f => f(m.chain)); return made; }
export function bossPose(clip, t) {
  t=Math.max(0,Math.min(clip.total,t)); const L=clip.lines, h=track(L.head,t), b=track(L.bow,t), c=track(L.body,t), a=track(L.arrow,t);
  return { p:track(L.hips,t), c, turn:track(L.body,t+LEAD)[1]*.55, look:h[0], tilt:h[1], jaw:h[2], spin:0, up:0, r:[0,0,0], l:[0,0,0], hand:track(L.hand,t), rd:aimed(b[0],b[1]), wd:flat(...b), string:track(L.string,t), off:track(L.off,t), arrow:aimed(a[0],a[1]), elbow:track(L.elbow,t)[0], none:+!!(clip.gone&&t>=clip.gone[0]&&t<clip.gone[1]), lie:ease((Math.abs(c[0])-45)/35)*Math.sign(c[0]), fr:clip.footing[0](t), fl:clip.footing[1](t) }; }

// ---------- attacks ----------
// Both shots end alike: his right hand flies back, takes the next arrow out of the quiver behind his right hip and lays it on the string. The times count from the moment the arrow leaves.
const TAKE=.50, reload=(o, base) => ({ string:[[o,1,base],[o+.03,0,-.02],[o+TAKE+.22,0,0],[o+TAKE+.36,1,0]], off:[[o,.30,1.34,-.18],[o+.07,.44,1.36,-.34],[o+.20,.46,1.26,-.34],[o+TAKE-.10,.27,1.18,-.32],[o+TAKE,.25,1.08,-.31],[o+TAKE+.12,.36,1.24,-.16],[o+TAKE+.26,.10,1.10,.22]], arrow:[[o,0,0],[o+TAKE,20,-62],[o+TAKE+.12,-6,-30],[o+TAKE+.26,-6,-16]], elbow:[[o,1],[o+.25,.5],[o+TAKE,0]] });
const joined=(a, b) => { const o={ ...a }; for (const k in b) o[k]=[...(a[k]||[]),...b[k]]; return o; };
// out: when the arrow leaves the string.
export const THROWN={ out:.96 }, HEAVY={ out:1.72, draws:.46 };
// The usual shot: up with the bow, draw to the cheek, a short look along the arrow.
const arrow={ name:'Arrow', side:'parryL', calls:true, total:2.06, aim:0, chain:1.84, ...HURT.arrow, hits:[{ at:THROWN.out, end:THROWN.out+.02, by:'none' }], gone:[THROWN.out,THROWN.out+TAKE], tracks:joined({
  hand:[[.16,.06,1.16,.50],[.34,.20,1.36,.62],[.60,.25,1.335,.74],[.94,.25,1.33,.75],[1.02,.24,1.32,.77],[1.30,.10,1.18,.62],[1.60,-.08,1.03,.46]], bow:[[.16,4,72,90],[.34,0,88,90],[.60,0,90,90],[.94,0,90,90],[1.04,0,83,90],[1.30,4,68,90],[1.62,6,58,90]],
  string:[[.18,1,.02],[.34,1,.16],[.62,1,.68]], elbow:[[.20,.3],[.50,1]], body:[[.20,2,-54,0],[.40,-1,-68,-1],[.62,-2,-76,-2],[.94,-2,-77,-2],[1.02,-3,-80,-2],[1.30,3,-62,0],[1.46,7,-42,3],[1.70,6,-42,0]], hips:[[.30,0,-.05,-.02],[.60,0,-.07,-.03],[.96,0,-.07,-.03],[1.05,0,-.065,-.02],[1.46,0,-.07,-.02]], head:[[.34,-4,2,0],[.62,-2,5,0],[.94,-2,5,0],[1.02,-5,2,.2],[1.40,4,-4,0],[1.66,-2,0,0]],
  left:[[.10,.34,-.05,.26,.06],[1.52,1.74,-.11,.17,.05]], right:[[.22,.46,.13,-.24,.05],[1.70,1.92,.15,-.17,.04]] },reload(THROWN.out,.69)) };
// The charged shot: a deep, wide stance, the string drawn far behind his ear and held there. The bow turns red before the arrow leaves, see warning in sim.js.
const O=HEAVY.out, longdraw={ name:'Charged arrow', side:'parryL', calls:true, heavy:true, total:O+1.20, aim:0, chain:O+.96, ...HURT.longdraw, hits:[{ at:O, end:O+.02, by:'none' }], gone:[O,O+TAKE], tracks:joined({
  hand:[[.18,.08,1.24,.46],[.40,.22,1.56,.50],[.62,.24,1.50,.60],[1.04,.27,1.29,.77],[O-.02,.27,1.285,.785],[O+.06,.25,1.27,.82],[O+.34,.10,1.14,.64],[O+.72,-.08,1.0,.46]], bow:[[.18,4,76,90],[.40,0,90,90],[1.04,0,90,90],[O-.02,0,90,90],[O+.07,0,74,90],[O+.34,4,62,90],[O+.74,6,58,90]],
  string:[[.20,1,.04],[.42,1,.16],[.64,1,.34],[1.10,1,.80],[O-.02,1,.83]], elbow:[[.24,.4],[.60,1]], body:[[.22,0,-54,0],[.42,-8,-66,-3],[.70,-5,-76,-3],[1.10,3,-84,-3],[O-.02,4,-86,-3],[O+.05,-2,-90,-4],[O+.30,4,-68,0],[O+.50,9,-44,4],[O+.76,6,-42,0]], hips:[[.40,0,-.04,-.04],[.70,0,-.10,-.04],[1.10,0,-.16,-.05],[O-.02,0,-.17,-.05],[O+.06,0,-.14,-.08],[O+.50,0,-.10,-.02],[O+.80,0,-.06,-.01]], head:[[.42,-10,2,0],[.70,-6,5,.1],[1.10,-4,6,0],[O-.02,-4,6,0],[O+.05,-10,2,.8],[O+.42,4,-4,.2],[O+.70,-2,0,0]],
  left:[[.36,.66,-.02,.34,.09],[O+.62,O+.86,-.11,.17,.06]], right:[[.62,.94,.14,-.34,.06],[O+.84,O+1.08,.15,-.17,.05]] },reload(O,.84)) };
// Up close: the arrow comes off the string into his right hand, and he swings the bow's long end round from his right to his left, and if that isn't enough back again with a step.
const ASIDE={ string:[[.06,1,0],[.14,0,0]], arrow:[[.14,-10,-20],[.30,50,-50]] };
const bowswipe={ name:'Bow swing', side:'parryL', total:1.30, aim:.32, chain:.74, ...HURT.bowswipe, hits:[{ at:.42, end:.54, by:'bow', front:1.15 }], go:[[.24,0],[.48,.50]], tracks:{ ...ASIDE,
  hand:[[.12,.02,1.10,.42],[.28,.26,1.30,.24],[.35,.26,1.28,.28],[.42,.16,1.20,.50],[.48,-.08,1.12,.62],[.54,-.34,1.08,.54],[.66,-.52,1.06,.26],[.82,-.48,1.04,.26],[1.06,-.18,1.0,.40]], bow:[[.12,40,60,110],[.28,122,40,170],[.35,116,30,180],[.42,62,10,180],[.48,2,4,180],[.54,-52,4,180],[.66,-104,14,180],[.82,-96,24,160],[1.06,-20,50,110]], string:[[.06,1,0],[.14,0,0],[1.02,0,0],[1.16,1,0]],
  off:[[.12,.10,1.04,.26],[.30,.34,.98,.06],[.50,.44,1.02,-.16],[.70,.42,.98,-.10],[.94,.28,.98,.12]], arrow:[[.14,-10,-20],[.30,40,-50],[.70,50,-40],[.96,0,-24]], body:[[.14,4,-58,2],[.30,0,-80,5],[.36,3,-78,4],[.43,12,-42,0],[.50,16,-4,-3],[.58,16,18,-5],[.68,13,24,-4],[.84,11,14,-2],[1.10,6,-34,0]], hips:[[.28,.02,-.05,-.06],[.44,0,-.10,.04],[.60,-.02,-.10,.05],[.90,0,-.07,.02]], head:[[.28,-6,-4,.2],[.46,-10,0,.8],[.70,-8,4,.2]],
  left:[[.24,.44,-.13,.26,.08],[1.02,1.22,-.11,.17,.05]], right:[[.50,.70,.17,-.12,.05],[.92,1.10,.15,-.17,.04]] } };
const bowreturn={ name:'Bow backswing', side:'parryR', total:1.36, aim:.26, ...HURT.bowreturn, hits:[{ at:.36, end:.48, by:'bow', front:1.15 }], go:[[.16,0],[.42,.55]], tracks:{ string:[[1.06,0,0],[1.20,1,0]],
  hand:[[.14,-.52,1.20,.12],[.26,-.54,1.24,.12],[.35,-.42,1.18,.44],[.41,-.16,1.12,.62],[.47,.10,1.08,.60],[.58,.26,1.06,.42],[.78,.24,1.04,.36],[1.10,-.06,1.0,.42]], bow:[[.14,-124,30,60],[.26,-128,26,10],[.35,-66,8,0],[.41,-6,3,0],[.47,52,2,0],[.58,98,8,0],[.78,92,22,40],[1.10,20,54,90]],
  off:[[.20,.34,1.06,.14],[.42,.46,1.08,-.08],[.62,.46,1.02,-.14],[.96,.26,.98,.12]], arrow:[[.30,40,-30],[.64,60,-30],[1.0,0,-24]], body:[[.14,8,34,-4],[.26,6,42,-5],[.35,13,12,-2],[.42,18,-22,1],[.50,17,-54,4],[.62,13,-66,4],[.82,10,-60,3],[1.12,6,-42,0]], hips:[[.24,-.02,-.07,-.03],[.40,0,-.13,.05],[.60,.02,-.13,.06],[.96,0,-.07,.01]], head:[[.24,-6,4,.2],[.42,-12,0,.9],[.70,-8,-4,.2]],
  right:[[.14,.36,.15,.10,.09],[.96,1.20,.15,-.17,.05]], left:[[.44,.64,-.14,.20,.05],[1.18,1.32,-.11,.17,.03]] } };
// He springs back out of reach, the arrow still on the string, to shoot from there. It hurts nobody.
const hopback={ name:'Spring back', side:'parryL', calls:true, total:.84, aim:.46, chain:.48, ...HURT.hopback, hits:[{ at:.40, end:.41, by:'none' }], go:[[.10,0],[.44,-2.7]], tracks:{
  hand:[[.12,-.10,.88,.40],[.28,.02,1.16,.44],[.46,-.04,.94,.44]], bow:[[.12,8,50,90],[.28,4,70,90],[.46,6,58,90]], body:[[.12,20,-44,0],[.27,-4,-50,3],[.46,18,-46,1],[.64,8,-42,0]], hips:[[.10,0,-.17,.04],[.27,0,.05,-.03],[.46,0,-.18,-.04],[.64,0,-.07,-.02]], head:[[.12,-14,0,.2],[.28,2,0,.6],[.46,-12,0,.2]], left:[[.08,.38,-.12,.20,.20]], right:[[.12,.43,.16,-.21,.19]] } };

export const ARCHER_UNPARRYABLE=['longdraw'];
const PLAIN={ arrow, longdraw, bowswipe, bowreturn, hopback }, finish=(k, m, more) => drawn({ go:[[0,0]], ...m, id:k, turns:0, ...more, hits:m.hits.map(h => ({ damage:m.damage, posture:m.posture, heavy:!!m.heavy, side:m.side, tall:1.8, ...h })) });
export const ARCHER_MOVES=Object.fromEntries(Object.entries(PLAIN).map(([k,m]) => [k,finish(k,m)])); ARCHER_MOVES.bowreturn=finish('bowreturn',bowreturn,{ after:ARCHER_MOVES.bowswipe });

// ---------- what happens to him ----------
const KNEEL={ body:[30,-14,0], hips:[0,-.27,0], hand:[-.26,.62,.34], bow:[0,74,90], off:[.20,.52,.34] }, DOWN={ ...KNEEL, string:[0,0], arrow:[20,-60], right:[.14,.02,-.34], left:[-.13,0,.20], head:[14,0,.4] }, FREE=[[.05,0,0]], NONE=[0,9];
// How someone behind him has him, from the moment the critical strike can't be stopped until it lands. He doesn't turn round.
const CAUGHT={ body:[-8,-16,3], hips:[0,-.02,.05], hand:[-.42,1.10,.20], bow:[-24,62,90], string:[0,0], off:[.42,1.12,.20], arrow:[0,-20], head:[-26,5,.9] };
const at=(t, pose) => Object.fromEntries(Object.entries(pose).map(([k,v]) => [k,[[t,...v]]])), PIERCED={ hand:[[.08,-.46,1.26,.26],[.35,-.44,1.20,.26]], bow:[[.08,-34,56,90],[.35,-30,54,90]], string:[[.08,0,0]], off:[[.08,.44,1.28,.26],[.35,.42,1.22,.28]], body:[[.08,-22,-14,5],[.22,-26,-12,4],[.35,-20,-12,5]], hips:[[.08,0,-.05,.12],[.35,0,-.07,.13]], head:[[.08,-30,8,1],[.35,-24,12,.8]] };
const LAST={ string:[[1.06,0,0],[1.30,1,0]] }; // the next arrow is on the string again
const CLIPS={
  guard:{ total:1 },
  // thrown back by a parry, or shorter by a hit: his arms fly apart and the arrow falls. Stretched to as long as he is held.
  recoil:{ total:.85, gone:[0,.60], tracks:{ string:[[.05,0,0],[.62,0,0],[.76,1,0]], hand:[[.10,-.34,1.20,.34],[.22,-.50,1.34,.10],[.38,-.48,1.24,.10],[.62,-.18,1.02,.36]], bow:[[.10,-16,66,90],[.22,-50,72,90],[.38,-46,68,90],[.62,0,60,90]], off:[[.10,.34,1.24,.20],[.22,.48,1.36,-.02],[.38,.46,1.20,-.06],[.60,.24,.98,.10]], body:[[.10,-6,-34,4],[.24,-16,-28,7],[.38,-13,-28,6],[.62,4,-38,1]], hips:[[.14,.02,-.05,-.08],[.32,.03,-.08,-.12],[.62,0,-.06,-.03]], head:[[.10,-18,8,.8],[.32,-12,10,.4]], right:[[.03,.22,.19,-.32]], left:[[.18,.36,-.12,.04],[.62,.80,-.11,.17]] } },
  // on one knee after a posture break, propped up on his bow
  stagger:{ total:3, gone:[0,2.72], tracks:{ string:[...FREE,[2.76,0,0],[2.92,1,0]], hand:[[.18,-.40,1.10,.24],[.42,...KNEEL.hand],[1.2,-.25,.60,.35],[2.0,-.27,.64,.34],[2.5,...KNEEL.hand]], bow:[[.18,-20,66,90],[.42,...KNEEL.bow],[1.2,2,72,90],[2.0,-2,76,90],[2.5,...KNEEL.bow]], off:[[.18,.40,1.12,.16],[.42,...KNEEL.off],[2.5,...KNEEL.off]], body:[[.14,-4,-30,7],[.42,...KNEEL.body],[1.2,36,-17,-3],[2.0,32,-10,3],[2.5,34,-14,0]], hips:[[.42,...KNEEL.hips],[2.5,...KNEEL.hips]], head:[[.16,-22,0,.8],[.46,14,0,.4],[1.0,20,12,.4],[1.6,14,-12,.4],[2.2,20,10,.4],[2.6,4,0,0]], right:[[.06,.34,.14,-.34,.05,.02],[2.58,2.84,.15,-.17]], left:[[.20,.42,-.13,.20],[2.70,2.90,-.11,.17]] } },
  // a critical strike from in front: he folds over the blade, his right hand on it, and staggers back when it comes out (boss-view.js adds the pull of each weapon)
  struck:{ total:1.5, gone:[0,1.28], from:DOWN, tracks:{ ...LAST, hand:[[.14,-.30,.66,.30],[.36,-.30,.64,.30],[.58,-.50,1.16,.08],[.80,-.46,1.10,.08],[1.12,-.20,1.0,.34]], bow:[[.14,-10,64,90],[.36,-12,62,90],[.58,-46,60,90],[.80,-40,60,90],[1.12,0,58,90]], off:[[.12,.08,.74,.34],[.36,.07,.74,.32],[.58,.40,1.10,.04],[.80,.14,.96,.20],[1.08,.12,.96,.22]],
    body:[[.12,42,-10,1],[.34,48,-12,2],[.48,12,-22,5],[.62,-16,-28,6],[.80,-6,-28,3],[1.12,14,-34,0]], hips:[[.14,0,-.26,.04],[.36,0,-.25,.05],[.58,0,-.16,-.12],[.80,0,-.12,-.13],[1.12,0,-.08,-.04]], head:[[.12,20,0,.8],[.36,22,0,.5],[.50,-6,0,1],[.66,-24,0,1],[.95,8,8,.4]], left:[[.40,.60,-.14,-.03],[1.10,1.32,-.11,.17]], right:[[.52,.74,.16,-.31],[1.34,1.46,.15,-.17]] } },
  seized:{ total:.85, stays:true, gone:NONE, tracks:joined(at(.10,CAUGHT),at(.85,CAUGHT)) },
  // struck from behind: when the weapon comes out he is thrown forwards, catches himself on one hand and gets up. He keeps his back turned
  pierced:{ total:1.5, gone:[0,1.28], from:CAUGHT, go:[[.36,0],[.86,.90]], tracks:joined(PIERCED,{ string:LAST.string, hand:[[.52,-.44,.96,.30],[.72,-.40,.44,.40],[.92,-.38,.42,.40],[1.16,-.24,.88,.36]], bow:[[.52,-24,40,90],[.72,-30,12,90],[.92,-28,12,90],[1.16,0,52,90]], off:[[.52,.30,.76,.42],[.70,.24,.16,.46],[.90,.24,.14,.44],[1.14,.18,.80,.28]], body:[[.46,8,-14,3],[.60,38,-4,-3],[.74,56,8,-6],[.92,52,4,-5],[1.16,24,-24,0]], hips:[[.48,0,-.10,.08],[.62,0,-.17,.04],[.76,0,-.25,0],[.94,0,-.25,-.02],[1.20,0,-.10,-.01]], head:[[.48,-26,6,1],[.66,-14,0,.8],[.86,10,-6,.5],[1.04,4,-8,.6],[1.20,-20,0,.8]], right:[[.38,.60,.14,.22,.10],[.66,.84,.14,-.34,.04,.02],[1.10,1.36,.15,-.17]], left:[[.54,.76,-.13,.22,.10],[1.24,1.42,-.11,.17]] }) },
  // struck dead from behind: he sinks on his knees, looks at the bow in his hand, and falls on his face
  felled:{ total:2.3, stays:true, gone:NONE, from:CAUGHT, tracks:joined(PIERCED,{ hand:[[.54,-.40,.94,.26],[.80,-.32,.56,.34],[1.10,-.26,.62,.38],[1.28,-.34,.50,.48],[1.62,-.42,.10,.86],[2.3,-.42,.09,.86]], bow:[[.54,-20,50,90],[.80,-10,60,90],[1.10,14,58,90],[1.28,0,36,90],[1.62,-24,2,170],[2.3,-24,0,180]], off:[[.54,.38,.94,.18],[.80,.30,.50,.20],[1.10,.30,.50,.24],[1.36,.38,.40,.46],[1.62,.44,.09,.72],[2.3,.44,.08,.72]],
    body:[[.48,2,-12,4],[.78,12,-4,2],[1.02,20,-14,3],[1.24,38,-6,3],[1.62,88,4,0],[2.3,88,4,0]], hips:[[.48,0,-.12,.08],[.78,0,-.33,.02],[1.24,0,-.33,.06],[1.62,0,-.57,.14],[2.3,0,-.57,.14]], head:[[.50,-22,8,1],[.80,10,4,.5],[1.04,16,-14,.5],[1.26,-20,-4,.7],[1.64,-14,24,.2],[2.3,-14,26,.1]], right:[[.44,.76,.14,-.30,.05,.02],[1.28,1.60,.13,-.42,.02,.02]], left:[[.42,.74,-.13,-.32,.05,.02],[1.32,1.64,-.13,-.40,.02,.02]] }) },
  // struck dead on his knee: he lifts the bow once more, his hand finds no string, and he sinks over backwards
  slain:{ total:2.3, stays:true, gone:NONE, from:DOWN, tracks:{ string:[[.05,0,0]], hand:[[.14,-.28,.66,.30],[.36,-.28,.64,.30],[.60,-.20,.90,.36],[.86,-.10,1.06,.40],[1.02,-.14,1.0,.38],[1.24,-.36,.66,.10],[1.52,-.60,.12,-.30],[2.3,-.60,.08,-.30]], bow:[[.36,-10,64,90],[.60,0,78,90],[.86,4,84,90],[1.02,0,80,90],[1.24,-40,50,90],[1.52,-70,6,170],[2.3,-70,2,180]], off:[[.12,.10,.74,.34],[.36,.08,.74,.32],[.60,.14,.92,.24],[.86,.18,1.02,.14],[1.04,.24,.90,.12],[1.26,.38,.70,-.06],[1.52,.52,.12,-.42],[2.3,.52,.08,-.42]],
    body:[[.12,42,-10,1],[.34,48,-12,2],[.54,10,-22,4],[.86,-6,-34,2],[1.04,0,-24,-2],[1.24,-24,-8,-2],[1.52,-86,0,0],[1.60,-82,0,0],[1.70,-86,0,0],[2.3,-86,0,0]], hips:[[.14,0,-.26,.04],[.36,0,-.25,.05],[.60,0,-.27,-.04],[1.04,0,-.29,-.08],[1.26,0,-.42,-.16],[1.52,0,-.57,-.22],[2.3,0,-.57,-.22]], head:[[.12,20,0,.8],[.36,22,0,.5],[.56,-10,0,.8],[.86,-6,4,.6],[1.06,8,8,.5],[1.24,4,10,.4],[1.54,-6,14,.4],[2.3,-6,18,.2]], right:[[1.10,1.50,.17,.30,.06,.02]], left:[[1.14,1.56,-.16,.33,.08,.02]] } },
  ignite:{ total:.2, burst:.1 }, // he has no second phase
  // he staggers, sinks against his bow and slides down it on to his side
  defeat:{ total:2.3, stays:true, gone:NONE, tracks:{ string:FREE, hand:[[.22,-.40,1.10,.16],[.60,-.22,.80,.36],[1.0,-.20,.66,.36],[1.26,-.28,.44,.40],[1.62,-.46,.10,.62],[2.3,-.46,.08,.62]], bow:[[.22,-24,66,90],[.60,0,82,90],[1.0,6,78,90],[1.26,-10,44,90],[1.62,-40,3,170],[2.3,-40,0,180]], off:[[.22,.42,1.14,.06],[.60,-.02,.90,.34],[1.0,-.02,.80,.34],[1.28,.24,.46,.38],[1.62,.42,.09,.66],[2.3,.42,.08,.66]],
    body:[[.22,-14,-28,5],[.60,14,-12,2],[1.0,24,-8,4],[1.26,38,-8,8],[1.62,87,-8,0],[2.3,87,-8,0]], hips:[[.22,0,-.05,-.08],[.62,0,-.31,.02],[1.02,0,-.33,.03],[1.30,0,-.40,.05],[1.62,0,-.57,.12],[2.3,0,-.57,.12]], head:[[.22,-22,0,1],[.62,4,0,.6],[1.02,18,-8,.4],[1.26,14,-10,.3],[1.64,-14,-24,.2],[2.3,-14,-26,.1]], right:[[.28,.60,.14,-.30,.05,.02],[1.28,1.62,.13,-.44,.02,.02]], left:[[.34,.66,-.13,-.28,.05,.02],[1.32,1.66,-.13,-.42,.02,.02]] } },
  // he has won: he stands the bow upright beside him and bows
  victory:{ total:2.2, stays:true, gone:[.12,9], tracks:{ string:[[.10,0,0]], hand:[[.40,-.36,.86,.14],[2.2,-.36,.86,.14]], bow:[[.40,0,87,90],[2.2,0,87,90]], off:[[.40,.32,.74,.06],[1.1,.26,.72,.16],[1.7,.26,.72,.16],[2.2,.32,.74,.06]], body:[[.50,0,-4,0],[1.1,34,0,0],[1.6,34,0,0],[2.2,-2,0,0]], hips:[[.50,0,0,0],[1.1,0,0,-.07],[1.6,0,0,-.07],[2.2,0,0,0]], head:[[.50,-4,0,0],[1.1,12,0,0],[1.6,12,0,0],[2.2,-6,0,0]], right:[[.24,.46,.13,0]], left:[[.40,.60,-.13,.02]] } } };
export const ARCHER_CLIPS=Object.fromEntries(Object.entries(CLIPS).map(([k,m]) => [k,drawn(m)]));

// ---------- walking ----------
// phase 0..1 is one step with each foot; f and s are -1..1, how much of it goes forwards and to the right; k how fast. calm, 0 to 1: he suspects nothing and carries the bow at his side. stoop, 0 to 1: how far he bends down to a dead ally.
export const STRIDE={ cycle:.60, speed:2.7 };
const CALM=(m => bossPose(drawn({ total:1, stays:true, from:m }),0))({ body:[2,-2,0], hips:[0,0,0], hand:[-.37,.80,.06], bow:[-4,68,90], string:[0,0], off:[.36,.72,.04], arrow:[0,-20], head:[-2,0,0] });
export function bossWalk(phase, f, s, k, calm=0, stoop=0) {
  const o=bossPose(ARCHER_CLIPS.guard,0), foot=u => { u=((u%1)+1)%1; return u<.5?[.5-u*2,0]:[-.5+(u-.5)*2,Math.sin((u-.5)*2*Math.PI)]; }, L=.56*k, a=foot(phase), b=foot(phase+.5), w=Math.sin((phase+.25)*2*Math.PI), beat=Math.cos(phase*4*Math.PI), mix=(x,y,u) => Array.isArray(x)?x.map((v,i) => v+(y[i]-v)*u):x+(y-x)*u, near=1-.75*calm;
  o.fr=[.15-.03*k+a[0]*L*s,a[1]*.10*k,-.17*(1-k)*near+a[0]*L*f]; o.fl=[-.11+b[0]*L*s,b[1]*.10*k,.17*(1-k)*near+b[0]*L*f];
  o.p=[.018*Math.sin(phase*2*Math.PI)*k,-.05*(1-.9*calm)-.02*k+.018*k*beat,-.01*(1-k)]; o.c=[5+5*k*Math.max(0,f),-40+7*w*k*f,-2*Math.sin(phase*2*Math.PI)*k]; o.turn=-22*(1-.5*k)+8*w*k*f; o.look=-4-4*k*Math.max(0,f); o.hand=[o.hand[0],o.hand[1]+.010*k*beat,o.hand[2]];
  if (calm>0) { const swing=.13*w*k*f; o.c=mix(o.c,[2+3*k*f,5*w*k*f,-1.5*Math.sin(phase*2*Math.PI)*k],calm); o.turn=mix(o.turn,6*w*k*f,calm); o.look=mix(o.look,-2,calm); o.hand=mix(o.hand,[CALM.hand[0],CALM.hand[1],CALM.hand[2]+swing*.4],calm); o.rd=mix(o.rd,CALM.rd,calm); o.wd=mix(o.wd,CALM.wd,calm); o.off=mix(o.off,[CALM.off[0],CALM.off[1]+Math.abs(swing)*.2,CALM.off[2]-swing],calm); o.string=mix(o.string,[0,0],Math.min(1,calm*2)); o.none=+(calm>.35); }
  if (stoop>0) { o.c=mix(o.c,[42,-8,0],stoop); o.p=mix(o.p,[0,-.16,-.08],stoop); o.look=mix(o.look,8,stoop); o.off=mix(o.off,[.18,-.06,.44],stoop); o.string=mix(o.string,[0,0],Math.min(1,stoop*2)); if (stoop>.2) o.none=1; }
  return o; }
