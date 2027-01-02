// The end of Kingsbell Road: the player stabs the king on his throne, takes his crown, throws him aside, puts the crown on, turns round and sits down in his place with a smirk. Asked for as a cutscene that begins with the button in front of the king, or with any attack on him.
// With friends who want the crown too there is more, all asked for by Clarence: the challengers roar into the camera one after the other, then the first player steps down from the throne with the crown on and roars last. After the fight whoever is left takes the crown off the first player's body, unless they are that player, drags everyone they have beaten to the foot of the platform, and sits down with a smirk. The very last shot goes from the new king's face slowly back through the hall.
// Here is what happens when: where the player and the king are, how they hold themselves and where the camera is. The rules around it are in kingdom.js, the king's body in king-model.js, his drawing in king-view.js.
// Everything is measured from the middle of the throne on its dais: f metres in front of it, z metres to its side as on the map, up metres above the dais. t: seconds since it began.
import { EXTRA, prepare, samplePose } from '../../../definitions/moves.js';
import { THRONES } from '../kingdom-endzone.js';

const [X,Z]=THRONES[0], clamp=(x, a=0, b=1) => Math.min(b,Math.max(a,x)), ease=x => { x=clamp(x); return x*x*(3-2*x); }, lerp=(a, b, k) => a+(b-a)*k, over=(t, a, b) => ease((t-a)/(b-a));
// comes: the player stands before the king. stab: the weapon hits. takes: the crown comes off his head. grab: a fist on his collar. flings: he is let go of. falls: he hits the floor. crowns: the crown sits on the player's head. sits: the player is on the seat. total: then the result shows.
export const THRONE={ comes:1.2, stab:2.05, frees:3.1, takes:3.5, grab:3.8, flings:4.35, falls:4.92, crowns:5.55, turns:[5.7,6.7], sits:7.6, total:10.2, near:3, sword:1.42, axe:1.42, spear:1.9, plate:.18, finale:10, // sword, axe, spear: how far in front of the king the player stands to stab him. finale: how long the last shot is
  from:6, walks:3, lifts:3.6, second:.92, // if the first player has left the game, their crown lies on the seat: how far off the winner starts, when they are there, when they lift it, and how far in front of it they stand
  back:3.1, walk:4.6 }; // if the winner wears it already: when this begins, because they only have to turn round and sit, and how far off they start
// how: 0 the king is killed, 1 the winner takes the crown off the empty seat, 2 the winner wears it already and only sits down.
export const place=(f, z=0) => [X-f,Z+z];
export const front=(x, z) => [X-x,z-Z]; // the other way round

// ---------- the player ----------
// from: [f, z, yaw] where they stood, type: of their weapon. Gives { f, z, yaw, up }. Yaw as in the rules: towards the throne is a quarter turn.
const IN=Math.PI/2;
export function playerStands(t, from, type, how) {
  const T=THRONE, long=how?how>1?.70:T.second:T[type], starts=how>1?T.back:0, there=how?how>1?T.turns[0]:T.walks:T.comes, [a,b]=T.turns, u=clamp((t-starts)/(there-starts)), k=how?lerp(u,ease(u),.5):ease(u), turn=Math.atan2(Math.sin(IN-from[2]),Math.cos(IN-from[2])), close=how?0:over(t,T.frees,T.takes-.05);
  const f=t<there?lerp(from[0],long,k):lerp(lerp(lerp(long,1.08,close),.70,over(t,a,b)),0,over(t,b+.15,T.sits));
  return { f, z:t<there?lerp(from[1],0,k):0, yaw:from[2]+turn*over(t,0,.7)-Math.PI*over(t,a,b), up:T.plate*over(t,a+.1,a+.45) }; }

const grip=(g, d, e=[0,1,0]) => ({ g, d, e }), seat={ fr:[.17,0,.40], fl:[-.17,0,.40] };
// The clip after they have walked up. planted: how the weapon is held on the throne.
const stab=[
  { t:1.2, p:[0,-.03,0], c:[6,-12,0], ...grip([.20,.95,.28],[-.05,.12,1]), lw:1, l:[-.3,.8,.25], look:0, fr:[.16,0,-.18], fl:[-.14,0,.20] },
  { t:1.72, p:[.02,-.10,-.11], c:[3,-44,0], ...grip([.31,1.0,-.04],[-.06,.03,1]), lw:1, l:[-.3,.8,.25], look:2, fr:[.18,0,-.34], fl:[-.14,0,.24] },
  { t:1.94, p:[.02,-.11,-.13], c:[2,-47,0], ...grip([.32,1.0,-.08],[-.06,.03,1]), lw:1, l:[-.3,.8,.25], look:2, fr:[.18,0,-.34], fl:[-.14,0,.24] },
  { t:2.06, p:[0,-.14,.16], c:[17,20,0], ...grip([.05,.98,.60],[0,.03,1]), lw:1, l:[-.3,.8,.25], look:-8, fr:[.18,.02,-.42], fl:[-.14,0,.36] },
  { t:2.25, p:[0,-.15,.19], c:[19,24,1], ...grip([.04,.99,.64],[0,.04,1]), lw:1, l:[-.3,.8,.25], look:-8, fr:[.18,.03,-.42], fl:[-.14,0,.36] },
  { t:2.85, p:[0,-.13,.18], c:[16,20,2], ...grip([.04,1.0,.62],[0,.05,1]), lw:1, l:[-.3,.8,.25], look:-6, fr:[.18,.02,-.40], fl:[-.14,0,.36] },
  { t:3.12, p:[0,-.09,-.03], c:[5,-20,0], ...grip([.32,.92,.10],[.06,.02,1]), lw:0, l:[-.20,.92,.34], look:0, fr:[.18,0,-.30], fl:[-.14,0,.20] } ];
// Then the left hand takes his crown and holds it up, out of the way, while the right fist has him by the collar and throws him past the player's left side.
const throws=[
  { t:3.34, p:[0,-.06,.06], c:[14,-16,0], ...grip([.34,.88,.12],[.50,.55,.67]), l:[-.10,1.50,.62], look:-4, fr:[.18,0,-.26], fl:[-.14,0,.20] },
  { t:3.52, p:[0,-.06,.09], c:[17,-20,0], ...grip([.34,.92,.20],[.50,.75,.43]), l:[-.05,1.55,.74], look:-4, fr:[.17,0,-.20], fl:[-.15,0,.19] },
  { t:3.80, p:[0,-.07,.12], c:[14,6,0], ...grip([.10,1.02,.66],[.45,.86,.25]), l:[-.42,1.74,.30], look:-6, fr:[.17,0,-.16], fl:[-.15,0,.19] },
  { t:3.96, p:[0,-.10,.06], c:[10,-10,0], ...grip([.16,1.00,.56],[.45,.86,.25]), l:[-.46,1.80,.14], look:-4, fr:[.17,0,-.20], fl:[-.15,0,.19] },
  { t:4.35, p:[-.04,-.10,-.02], c:[8,50,-6], ...grip([-.22,1.02,.50],[.30,.88,.36]), l:[-.52,1.80,-.06], look:0, fr:[.18,0,.16], fl:[-.24,0,-.12] },
  { t:4.60, p:[-.05,-.11,-.03], c:[13,62,-8], ...grip([-.30,.90,.42],[.10,.70,.70]), l:[-.54,1.78,-.08], look:4, fr:[.18,.02,.18], fl:[-.25,0,-.14] },
  { t:4.90, p:[-.02,-.05,-.01], c:[5,34,-3], ...grip([.26,.80,.30],[.80,.10,.58]), l:[-.42,1.86,.08], look:2, fr:[.16,0,.08], fl:[-.17,0,-.06] } ];
// Instead of all that, the second time: they bend down, take the crown off the seat and look at it.
const rest=grip([.42,.72,-.06],[.55,-.42,-.72]), feet={ fr:[.17,0,-.12], fl:[-.15,0,.16] }, lifts=[
  { t:3.0, p:[0,-.02,0], c:[4,0,0], ...rest, l:[-.33,.70,.10], look:4, ...feet },
  { t:3.45, p:[0,-.20,-.04], c:[40,-12,0], ...rest, l:[-.10,.80,.72], look:-6, ...feet },
  { t:3.64, p:[0,-.20,-.04], c:[40,-12,0], ...rest, l:[-.09,.78,.74], look:-6, ...feet },
  { t:4.15, p:[0,-.02,0], c:[2,-6,0], ...rest, l:[-.12,1.36,.52], look:6, ...feet },
  { t:4.70, p:[0,-.02,0], c:[0,-4,0], ...rest, l:[-.13,1.40,.50], look:4, ...feet },
  { t:5.05, p:[0,-.01,0], c:[-4,0,0], ...rest, l:[-.24,1.82,.36], look:2, ...feet } ];
// And then, both times: the crown goes on, and they turn round and sit.
const crowns=[
  { t:5.30, p:[0,-.02,0], c:[-2,4,0], ...grip([.42,.72,-.04],[.52,-.46,-.72]), l:[-.22,1.92,.18], look:4, fr:[.15,0,.05], fl:[-.15,0,-.03] },
  { t:5.56, p:[0,-.02,0], c:[-3,0,0], ...grip([.41,.71,-.04],[.48,-.49,-.73]), l:[-.22,1.80,.18], look:4, fr:[.14,0,.05], fl:[-.15,0,-.03] },
  { t:5.72, p:[0,-.02,0], c:[-2,2,0], ...grip([.41,.71,-.04],[.48,-.49,-.73]), l:[-.24,1.72,.24], look:2, fr:[.14,0,.05], fl:[-.15,0,-.03] } ], ready={ t:5.7, ...crowns[1], c:[2,0,0], l:[-.33,.68,.08], look:0 };
const clip=(how, planted) => [...[[...stab,...throws,...crowns],[...lifts,...crowns],[{ ...ready, t:0 },{ ...ready, t:5.7 }]][how].map(k => ({ lw:0, ...k })),
  { t:5.88, p:[.02,-.02,.02], c:[4,6,2], ...grip([.42,.71,.0],[.66,-.60,-.42]), l:[-.33,1.10,.28], look:0, fr:[.14,.14,.10], fl:[-.15,0,-.03] },
  { t:6.10, p:[-.02,-.02,0], c:[3,2,-2], ...grip([.42,.72,.06],[.62,-.62,.42]), l:[-.33,.67,.02], look:0, fr:[.15,0,.04], fl:[-.15,.12,.04] },
  { t:6.32, p:[.02,-.01,0], c:[2,-2,2], ...grip([.38,.73,.12],[.30,-.58,.75]), l:[-.33,.67,.06], look:0, fr:[.14,.10,.03], fl:[-.16,0,.02] },
  { t:6.54, p:[-.01,-.01,0], c:[2,0,-1], ...grip([.38,.73,.10],[.30,-.58,.75]), l:[-.33,.67,.05], look:0, fr:[.14,0,.02], fl:[-.15,.07,.02] },
  { t:6.75, p:[0,-.02,0], c:[4,0,0], ...grip([.38,.74,.12],[.30,-.55,.78]), l:[-.34,.67,.07], look:0, fr:[.15,0,.03], fl:[-.15,0,.03] },
  { t:7.20, p:[0,-.12,-.05], c:[30,0,0], ...grip([.46,.86,.32],[.24,-.60,.76]), l:[-.52,.80,.20], look:-16, fr:[.16,0,.24], fl:[-.16,0,.24] },
  { t:7.60, p:[0,-.225,0], c:[16,0,0], ...planted, l:[-.72,.80,.26], look:-8, ...seat },
  { t:7.98, p:[0,-.20,0], c:[-7,0,0], ...planted, l:[-.74,.79,.22], look:4, ...seat },
  { t:8.60, p:[0,-.205,0], c:[-5,3,0], ...planted, l:[-.74,.79,.22], look:0, ...seat },
  { t:THRONE.total, p:[0,-.20,0], c:[-6,0,0], ...planted, l:[-.74,.79,.22], look:-3, ...seat } ].map(k => ({ root:0, lw:0, ...k }));
const tip=grip([.47,.98,.40],[.20,-.85,.50],[0,.5,.85]), butt=grip([.52,.84,.42],[.05,1,0],[0,0,1]);
const CLIPS=['throne_','throne2_','throne3_'], add=(name, keys) => { const c={ name:'The throne', total:THRONE.total, keys }; prepare(c); EXTRA[name]=c; };
for (const [type,planted] of [['sword',tip],['axe',tip],['spear',butt]]) { for (const how of [0,1,2]) add(CLIPS[how]+type,clip(how,planted)); }
// walk(phase): the walking pose. mix: blends two poses.
export const playerPose=(t, type, walk, mix, how) => { const q=samplePose(CLIPS[how||0]+type,t), there=how?how>1?THRONE.turns[0]:THRONE.walks:THRONE.comes, k=over(t,there-.35,there); return k<1?mix(walk(t*(how?1.45:1.25)%1),q,k):q; };
export const playerFace=(t, how) => { const T=THRONE; return how?how<2&&t<T.lifts+.3?'focus':'smirk':t<T.stab-.35?'focus':t<T.frees?'shout':t<T.falls?'grit':t<T.crowns?'focus':'smirk'; };

// ---------- the king ----------
const sceptre=grip([.60,.84,.26],[.10,1,.12],[0,0,1]), hangs=grip([.44,.62,.10],[.3,-.6,.7],[0,.6,.6]), flat=grip([.44,.20,.52],[.7,.02,.7],[.7,0,-.7]);
add('throne_king',[
  { t:0, p:[0,-.20,0], c:[-6,0,0], ...sceptre, l:[-.66,.80,.24], look:0, ...seat },
  { t:.60, p:[0,-.20,.01], c:[-2,4,0], ...sceptre, l:[-.66,.80,.24], look:-4, ...seat },
  { t:1.35, p:[0,-.20,-.02], c:[-13,0,0], ...sceptre, l:[-.52,.94,.34], look:4, ...seat },
  { t:1.95, p:[0,-.19,-.05], c:[-18,-6,2], ...sceptre, l:[-.24,1.10,.42], look:6, ...seat },     // he raises a hand and leans away
  { t:2.10, p:[0,-.20,-.10], c:[4,0,0], ...hangs, l:[-.20,.92,.36], look:-16, fr:[.18,.10,.46], fl:[-.18,.12,.46] }, // the hit
  { t:2.35, p:[0,-.20,-.09], c:[12,2,0], ...hangs, l:[-.16,.90,.34], look:-14, ...seat },
  { t:2.85, p:[0,-.21,-.08], c:[8,-2,1], ...hangs, l:[-.14,.88,.30], look:-6, ...seat },
  { t:3.15, p:[0,-.21,-.03], c:[17,0,-2], ...hangs, l:[-.12,.84,.30], look:10, ...seat },
  { t:3.80, p:[0,-.20,0], c:[14,4,-2], ...hangs, l:[-.18,.80,.28], look:12, ...seat },
  { t:4.00, p:[0,-.12,.04], c:[24,10,-4], ...hangs, l:[-.34,.80,.28], look:-8, fr:[.15,0,.26], fl:[-.15,0,.22] },
  { t:4.35, p:[0,-.02,.05], c:[44,0,-4], ...grip([.42,.92,.40],[.6,.1,.8]), l:[-.40,.92,.42], look:-20, fr:[.14,.10,-.16], fl:[-.14,.16,-.28] },
  { t:4.65, p:[0,-.12,.05], c:[70,-6,4], ...grip([.44,.56,.60],[.7,.05,.7],[.7,0,-.7]), l:[-.42,.60,.60], look:-26, fr:[.17,.34,-.42], fl:[-.18,.42,-.40] },
  { t:4.92, p:[0,-.42,.06], c:[85,-4,0], ...flat, l:[-.42,.22,.56], look:-10, fr:[.17,.20,-.46], fl:[-.17,.28,-.42] },
  { t:5.06, p:[0,-.37,.06], c:[78,-4,2], ...flat, l:[-.42,.22,.56], look:-2, fr:[.17,.20,-.46], fl:[-.17,.16,-.44] },
  { t:5.25, p:[0,-.42,.06], c:[85,-4,0], ...flat, l:[-.42,.20,.56], look:4, fr:[.18,.08,-.48], fl:[-.18,.08,-.44] },
  { t:10.20, p:[0,-.42,.06], c:[85,-4,0], ...flat, l:[-.42,.20,.56], look:4, fr:[.18,.08,-.48], fl:[-.18,.08,-.44] } ].map(k => ({ root:0, lw:0, ...k })));
export const kingPose=t => samplePose('throne_king',Math.max(0,t));
export const kingFace=t => { const T=THRONE; return t<.4?'focus':t<T.stab?'shout':t<T.stab+.5?'ouch':t<T.grab+.2?'strain':t<T.falls?'shout':'out'; };
// He sits, is pulled out of the throne past the player's left side, flies and slides a little further.
export function kingStands(t) {
  const T=THRONE, pull=ease((t-T.grab-.12)/(T.flings-T.grab-.12)), fly=clamp((t-T.flings)/(T.falls-T.flings)), slide=1-(1-clamp((t-T.falls)/.45))**2, yaw=-IN-.62*over(t,T.grab,T.falls);
  return { f:-.03+.62*pull+1.10*fly+.24*slide, z:-.62*pull-1.62*fly-.30*slide, yaw, up:T.plate*(1-pull)+.30*pull*(1-fly)**2+1.1*fly*(1-fly) }; }
// ---------- the crown ----------
// Where it is: [on whose head or in whose hand it was, where it goes, how far it has got, how high it flies on the way]. old: where it is taken from, the king's head, the seat of the empty throne, or with loot the head of the first player. hand, head: of the one who takes it.
export function crownGoes(t, loot) {
  const T=THRONE, off=loot===2?REAP.lifts:loot?T.lifts:T.takes, on=loot===2?REAP.crowns:T.crowns, steps=[[off,off+.12,'old','hand',0],[on-.12,on+.04,'hand','head',.02]];
  let at='old'; for (const [a,b,from,to,high] of steps) { if (t<a) return [at,at,0,0]; if (t<b) return [from,to,clamp((t-a)/(b-a)),high]; at=to; } return [at,at,0,0]; }
export const LIES=[-.02,0,.70]; // where it lies on the seat if whoever wore it has left the game, as [f, z, up]

// ---------- everyone who fights for it roars ----------
// each: how long everybody has, one after the other. bursts: they draw breath until then. down: how long the first player takes to step down from the throne before their own turn, which is the last one. rises: how much of that they need to get up. pace: how fast they walk. All whole ticks.
export const ROAR={ each:2, bursts:.5, down:4.2, rises:1.1, pace:2 };
{ const legs={ fr:[.24,0,-.10], fl:[-.24,0,.14] }, loud=(t, by) => ({ t, p:[0,-.09,.03], c:[-11+by,by*2,by], ...grip([.60,1.22,.06+by*.01],[.42,.88,-.20]), l:[-.60,1.06+by*.008,.20], look:-7+by, ...legs });
  add('throne_roar',[ { t:0, p:[0,-.08,0], c:[10,0,0], ...grip([.42,.84,.20],[.30,-.35,.88]), l:[-.38,.84,.22], look:2, ...legs }, { t:.34, p:[0,-.14,-.03], c:[24,0,0], ...grip([.40,.80,.16],[.36,-.30,.88]), l:[-.34,.82,.24], look:4, ...legs },
    loud(.58,0), loud(.70,2), loud(.84,-1), loud(.98,2), loud(1.12,-1), loud(1.28,1.5), loud(1.46,-1), loud(1.66,1), loud(THRONE.total,0) ].map(k => ({ root:0, lw:0, ...k }))); }
export const roarPose=t => samplePose('throne_roar',Math.max(0,t));
export const roarFace=t => t<ROAR.bursts-.04?'grit':'roar';
// Close to one of them, from a little below, and closer still while they roar. x, z, face: where they stand. n: which of them it is, because the camera changes sides. Gives where it is and where it looks, as [x, z, over the ground].
export function roarAt(t, x, z, face, n) {
  const k=clamp(t/ROAR.each), far=lerp(1.95,1.5,1-(1-k)**2), a=face+(n%2?-1:1)*lerp(.42,.30,k); return { at:[x+Math.sin(a)*far,z+Math.cos(a)*far,1.28], look:[x,z,1.5] }; }
// The first player gets up, which is sitting down played backwards, and walks down the steps to the others. t: seconds since they began.
const upright=t => lerp(7.98,6.85,clamp(t/ROAR.rises));
export function stepsDown(t) { const R=ROAR, w=Math.max(0,t-R.rises), left=Math.max(0,R.down-t), whole=R.down-R.rises, f=t<R.rises?playerStands(upright(t),[0,0,IN],'sword',2).f:.70+R.pace*(w<.4?w*w/.8:left<.4?whole-.4-left*left/.8:w-.2); return { f, z:0, yaw:-IN, up:THRONE.plate*(1-over(f,.8,1.1)) }; }
export const downPose=(t, type, walk, mix) => { const q=samplePose('throne_'+type,upright(t)), k=over(t,ROAR.rises-.1,ROAR.rises+.25), stops=over(t,ROAR.down-.35,ROAR.down); return stops>0?mix(walk(t*1.45%1),roarPose(0),stops):k>0?mix(q,walk(t*1.45%1),k):q; };
// All of that and the first player's own roar in one single movement, asked for by Clarence: in front of the throne, backwards down the steps ahead of them, and up to their face. t goes on to ROAR.down+ROAR.each. [f, z, up] over the platform, which is .5 above the hall.
export function downAt(t) {
  const { f }=stepsDown(Math.min(t,ROAR.down)), k=ease(t/(ROAR.down+.4)), ends=stepsDown(ROAR.down).f; return { at:[lerp(3.1,ends+1.75,k)-.3*over(t,ROAR.down-.2,ROAR.down+ROAR.each),lerp(1.0,.55,k),lerp(1.15,.78,k)], look:[f,0,lerp(1.15,1.5,over(t,0,1.5))-.5*over(f,2.2,4.6)] }; }

// ---------- after the fight ----------
// Whoever is left takes the crown off the first player's body, and drags everyone they have beaten to the foot of the platform, all in one trip, asked for by Clarence. loot, haul: seconds for the one and the other. comes: they stand over the body. lifts: the crown comes off. crowns: it is on their head. drops: they let go of whom they drag.
// apart: from the crown to where they stand when they reach for it, and pull: from the neck to where they walk when they drag somebody. from, to: how far in front of the throne they walk meanwhile, straight down the middle of the hall. drops: when the last one is let go.
// LANES: for one, two or three bodies, how far beside the winner each one is. Below zero is the left hand, and a hand takes up to two. DROPS: when each of them is let go, one after the other. SPOTS: where they lie from the next picture on, [f, z, and how far they are turned], spread out before the throne: beside the carpet on the side of the hand that let them go, and whoever fell first lies furthest out. Nobody sees them get there, both asked for by Clarence.
export const REAP={ loot:4.4, comes:1.2, lifts:1.85, crowns:3.4, apart:.66, far:4.3, haul:5, drops:4, pull:.40, from:12, to:4.7, falls:.3, under:-2.2 };
export const LANES=[[-.34],[-.42,.42],[-.40,.42,-.96]], DROPS=[[REAP.drops],[2,REAP.drops],[2.7,REAP.drops,1.4]], SPOTS=[[6.1,-2.3,-.4],[5.7,2.4,.5],[7.5,-3.9,.45]];
// What the winner does t seconds after the fight was decided. loots: they take the crown off a body. n: how many they drag. Gives ['loot' or 'haul' or 'sits', seconds since that began].
export function reapAt(t, loots, n) { const R=REAP; t+=1e-6; if (loots) { if (t<R.loot) return ['loot',t]; t-=R.loot; } const long=n?R.haul:0; return t<long?['haul',t]:['sits',t-long]; }
export const looter=(t, f, up) => f-lerp(REAP.far,LIMP[+up].crown+REAP.apart,over(t,-.3,REAP.comes)); // f: where the body is. They come from the side of the throne and stand at its head
// Where the winner walks, and where a body is: its neck in their hand, in the lane beside them, until it is let go. Then it falls and waits below the picture, falls: seconds after that, under: how far to the side the camera is on.
export const hauled=t => lerp(REAP.from,REAP.to,clamp(t/REAP.haul));
export function dragged(t, n, k, up) { const drop=DROPS[n-1][k], f=hauled(Math.min(t,drop))+REAP.pull+LIMP[+up].neck; return { f, z:t<drop+REAP.falls?LANES[n-1][k]:REAP.under, yaw:up?-IN:IN, fell:t-drop }; }
export function rests(k, up) { const [f,z,turn]=SPOTS[k]; return { f, z, yaw:(up?-IN:IN)+turn }; }
{ const wide={ fr:[.20,0,-.20], fl:[-.18,0,.18] };
  add('throne_loot',[ { t:0, p:[0,-.02,0], c:[4,0,0], ...rest, l:[-.33,.70,.10], look:4, ...feet }, { t:1.2, p:[0,-.02,0], c:[6,0,0], ...rest, l:[-.33,.70,.12], look:6, ...feet },
    { t:1.68, p:[0,-.36,-.08], c:[52,-14,0], ...grip([.46,.56,.02],[.62,-.10,-.78]), l:[-.08,.36,.72], look:-10, ...wide }, { t:1.90, p:[0,-.36,-.08], c:[52,-14,0], ...grip([.46,.56,.02],[.62,-.10,-.78]), l:[-.08,.36,.72], look:-10, ...wide },
    { t:2.45, p:[0,-.02,0], c:[2,-6,0], ...rest, l:[-.12,1.36,.52], look:6, ...feet }, { t:2.90, p:[0,-.02,0], c:[0,-4,0], ...rest, l:[-.13,1.40,.50], look:4, ...feet }, { t:3.20, p:[0,-.01,0], c:[-3,2,0], ...rest, l:[-.22,1.92,.20], look:4, ...feet }, { t:3.42, p:[0,-.01,0], c:[-3,0,0], ...rest, l:[-.22,1.80,.18], look:4, ...feet },
    { t:3.56, p:[0,-.01,0], c:[-3,0,0], ...rest, l:[-.24,1.72,.24], look:2, ...feet }, { t:3.95, p:[0,-.02,0], c:[-3,0,0], ...rest, l:[-.33,.72,.10], look:0, ...feet }, { t:THRONE.total, p:[0,-.02,0], c:[-3,0,0], ...rest, l:[-.33,.70,.08], look:0, ...feet } ].map(k => ({ root:0, lw:0, ...k })));
}
// Whoever is dragged hangs from a hand at their neck, face down or face up, their feet on the floor, and then falls flat. up: face up, and then they look away from the throne. Both ways the head points towards it. neck: from the middle of the body to their neck, and crown: to the crown on their head, lying flat.
export const LIMP=[
  { neck:.63, crown:1.16, hangs:{ flip:66, rise:-.25, look:16 }, flat:{ flip:88, rise:-.35, look:-4 }, ...grip([.30,.74,.26],[.10,-1,.06],[0,0,1]), l:[-.27,.78,.28] },
  { neck:.55, crown:.98, hangs:{ flip:-66, rise:-.07, look:-22 }, flat:{ flip:-88, rise:-.12, look:0 }, ...grip([.40,.80,-.16],[.14,-1,-.02],[0,0,1]), l:[-.42,.84,-.14] } ];
export function draggedPose(t, up, n=0, drop=REAP.drops) { // n: which of them, so that they don't all sway together. drop: when they are let go
  const { hangs:H, flat:F, g, d, e, l }=LIMP[+up], k=t<0?1:clamp((t-drop)/.24)**2, sways=(1-k)*Math.sin(t*8.5+n*2.1);
  return { root:0, p:[0,-.02,0], c:[0,4*sways,3*sways], g, d, e, lw:0, l, look:lerp(H.look+5*sways,F.look,k), fr:[.13,0,.03], fl:[-.11,0,-.03], go:[0,0,0], turn:0, flip:lerp(H.flip,F.flip,k), rise:lerp(H.rise+.012*sways,F.rise,k)-(t<REAP.haul?.6*over(t,drop,drop+REAP.falls):0) }; } // let go, they drop right out of the picture, even through the floor, which nobody sees
export const lootPose=(t, walk, mix) => { const q=samplePose('throne_loot',t), k=over(t,REAP.comes-.35,REAP.comes); return k<1?mix(walk(t*1.6%1),q,k):q; };
// n: how many. With more than one the right hand pulls as well, and the weapon is on their back meanwhile, see stowed in pose.js.
export function haulPose(t, walk, mix, n=1) {
  const D=DROPS[n-1], frees=side => { const L=D.filter((_,k) => LANES[n-1][k]*side>0); return L.length?over(t,Math.max(...L),Math.max(...L)+.35):1; };
  const right=n>1?1-frees(1):0, left=1-frees(-1), pair=n>2?1-over(t,D[2],D[2]+.3):0, both=(a, b, k) => a.map((v,i) => lerp(v,b[i],k)), hold=grip([.41,.55,-.34],[0,.62,-.78],[.1,-.78,-.62]), q=walk(t*1.35%1), swing=Math.sin(t*1.35*2*Math.PI)*.16, free=n>1?grip([.36,.58,.02+swing],[0,.5,.86],[.1,-.86,.5]):rest;
  return { ...q, gaze:24, ...(n>1?{ g:both(free.g,hold.g,right), d:both(free.d,hold.d,right), e:both(free.e,hold.e,right) }:rest), lw:0, c:[q.c[0]+lerp(4,n>1?20:15,Math.max(left,right)),(right-left)*(n>1?10:16),0], l:both([-.34,.60,.06-swing],[n>1?lerp(-.41,-.62,pair):-.33,.55,-.36],left) }; }
// The camera meanwhile, as [f, z, up] over the floor. f, z: where the body lies. side: 1 or -1, towards the middle of the hall.
export function lootShot(t, f, z, side, up) {
  if (t<2.2) { const k=ease(t/2.2); return { at:[f-1.0,z+side*lerp(2.9,2.4,k),lerp(1.15,.95,k)], look:[f-1.2,z,lerp(.85,.65,k)] }; }
  const w=looter(9,f,up), k=ease((t-2.2)/2.2); return { at:[w+lerp(1.75,1.5,k),z+side*.75,1.35], look:[w,z,lerp(1.45,1.6,k)] }; }
// Level, from the side, with the winner in the middle all the way and the picture ending at their knees, so that nobody sees the bodies touch the floor, asked for by Clarence. knees: how high the lower edge is, and high: how much of the winner's height above that is in the picture. The view raises the camera to fit.
export function haulShot(t) { const f=hauled(t)-.12; return { at:[f,-4.5,1.4], look:[f,0,1.4], knees:.31, high:2.0 }; }

// ---------- those who bend the knee ----------
{ const down={ root:0, p:[0,-.37,0], ...grip([.35,.92,.40],[.10,-.92,.36],[0,.4,.9]), lw:0, fr:[.16,0,.22], fl:[-.14,.07,-.30] };
  add('throne_kneel',[ { t:0, root:0, p:[0,-.02,0], c:[4,0,0], ...grip([.40,.74,.10],[.30,-.55,.78]), lw:0, l:[-.34,.67,.07], look:0, fr:[.14,0,.03], fl:[-.14,0,-.02] }, { t:.7, ...down, c:[24,0,0], l:[-.05,.66,.34], look:14 }, { t:1.2, ...down, c:[20,0,0], l:[-.04,.66,.34], look:20 }, { t:THRONE.total, ...down, c:[20,0,0], l:[-.04,.66,.34], look:20 } ]); }
export const kneelPose=t => samplePose('throne_kneel',Math.min(1.2,t));
// Their places on the platform beside the throne, on the side the king isn't thrown to.
export const KNEEL=[[1.5,2.15],[1.9,3.25],[1.5,4.75]];
// Where they fight for it: the middle of the hall between the pillars. f from and to, and how far to the sides.
export const RING={ from:6.4, to:26, wide:5 };

// ---------- the camera ----------
// Four shots, each a little in motion: [begins, ends, from where, to where, looks at, and at the end], as [f, z, up].
const SITS=[[5.05,6.2,[-.1,1.7,1.65],[.1,1.75,1.6],[.8,0,1.5],[.7,0,1.45]],    // the crown goes on, and the player turns round
  [6.2,THRONE.total,[4.6,-.5,1.45],[1.0,.10,1.62],[.2,0,1.05],[0,0,1.60]]];           // sits down, and the camera comes all the way to their face, where the last shot goes on from
export const SHOTS=[
  [0,1.62,[4.3,1.55,1.75],[3.55,1.35,1.6],[.3,-.05,1.0],[.3,-.05,1.0]],            // over the player's shoulder at the king
  [1.62,3.2,[1.35,3.35,1.3],[1.2,3.0,1.25],[.62,0,1.0],[.5,0,1.0]],              // the stab, from the side
  [3.2,3.98,[1.25,-2.4,1.75],[1.2,-2.15,1.75],[.5,0,1.35],[.55,0,1.45]],             // the crown comes off his head
  [3.98,5.05,[3.9,1.9,1.7],[4.2,1.7,1.75],[.8,-.5,1.0],[1.2,-1.0,.9]],              // he is thrown
  ...SITS ];
// The last one standing, if the crown lies on the seat: from behind them on the way there, from beside the throne as they come, and close to the crown.
const AGAIN=[[0,1.7,[8.2,1.0,1.7],[6.0,.9,1.6],[.6,0,1.0],[.4,0,.95]],[1.7,2.4,[1.4,-1.0,1.35],[1.3,-1.05,1.4],[3.2,0,1.4],[2.3,0,1.4]],[2.4,3.95,[1.5,1.8,1.3],[1.45,1.7,1.35],[.3,0,.85],[.4,0,1.0]],[3.95,5.05,[-.15,1.9,1.6],[-.1,1.7,1.65],[.8,0,1.45],[.8,0,1.5]],...SITS];
// And if they wear it already: past those they have beaten, and then from the front.
const HOME=[[THRONE.back,5.35,[9.2,1.3,1.7],[7.2,.9,1.6],[2.5,0,.7],[1.4,0,.95]],[5.35,...SITS[1].slice(1)]];
export function shotAt(t, how) { const L=[SHOTS,AGAIN,HOME][how||0], S=L.find(s => t<s[1])||L.at(-1), k=clamp((t-S[0])/(S[1]-S[0])), u=S===L.at(-1)?ease(k):k; return { n:L.indexOf(S), at:S[2].map((v,i) => lerp(v,S[3][i],u)), look:S[4].map((v,i) => lerp(v,S[5][i],u)) }; }
// The last shot, asked for: from close to the new king's face slowly backwards down the hall, past whoever kneels beside the throne and whoever lies in front of it. It begins exactly where the shot before ends and as slowly, so that the two are one movement, asked for as well.
export function finaleAt(t) { const T=THRONE.finale, k=clamp(t/(T-.2)), u=k*k*(3-2*k), far=1.0*28**u; return { n:9, at:[far,.10*(1-u),lerp(1.62,3.3,u)], look:[0,0,lerp(1.60,1.15,u)] }; }
// Where friends stand and watch, by their number.
export const WATCH=[[4.6,2.9],[5.4,-2.9],[5.8,3.2],[6.4,-3.2]];
