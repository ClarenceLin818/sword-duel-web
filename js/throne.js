// The end of Kingsbell Road: the player stabs the king on his throne, throws him aside, sits down in his place and puts on his crown. Asked for as a cutscene that begins with the button in front of the king, or with any attack on him.
// With friends there can be a second one, when the last one standing takes the crown off the first one's head and the throne from them. Both have the same second half, from the hand on the collar on. The very last shot goes from the new king's face slowly back through the hall.
// Here is what happens when: where the player and the king are, how they hold themselves and where the camera is. The rules around it are in kingdom.js, the king's body in king-model.js, his drawing in king-view.js.
// Everything is measured from the middle of the throne on its dais: f metres in front of it, z metres to its side as on the map, up metres above the dais. t: seconds since it began.
import { EXTRA, prepare, samplePose } from './moves.js';
import { THRONES } from './kingdom-map.js';

const [X,Z]=THRONES[0], clamp=(x, a=0, b=1) => Math.min(b,Math.max(a,x)), ease=x => { x=clamp(x); return x*x*(3-2*x); }, lerp=(a, b, k) => a+(b-a)*k, over=(t, a, b) => ease((t-a)/(b-a));
// comes: the player stands before the king. stab: the weapon hits. grab: a hand on his collar. flings: he is let go of. falls: he hits the floor. sits: the player is on the seat. total: then the result shows.
export const THRONE={ comes:1.2, stab:2.05, frees:3.1, grab:3.55, flings:4.15, falls:4.72, turns:[5.2,6.2], sits:7.1, total:9.8, near:3, sword:1.42, axe:1.42, spear:1.9, second:.85, plate:.18, finale:10 }; // sword, axe, spear: how far in front of the king the player stands to stab him. second: how far in front of the first player to take the crown. finale: how long the last shot is
export const place=(f, z=0) => [X-f,Z+z];
export const front=(x, z) => [X-x,z-Z]; // the other way round

// ---------- the player ----------
// from: [f, z, yaw] where they stood, type: of their weapon. Gives { f, z, yaw, up }. Yaw as in the rules: towards the throne is a quarter turn.
const IN=Math.PI/2;
// again: it is the second cutscene.
export function playerStands(t, from, type, again) {
  const T=THRONE, long=again?T.second:T[type], [a,b]=T.turns, k=over(t,0,T.comes), turn=Math.atan2(Math.sin(IN-from[2]),Math.cos(IN-from[2])), close=over(t,T.frees,T.grab);
  const f=t<T.comes?lerp(from[0],long,k):lerp(lerp(lerp(long,1.08,close),.70,over(t,a,b)),0,over(t,b+.15,T.sits));
  return { f, z:t<T.comes?lerp(from[1],0,k):0, yaw:from[2]+turn*over(t,0,.7)-Math.PI*over(t,a,b), up:T.plate*over(t,a+.1,a+.45) }; }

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
// Instead of that, the second time: the left hand takes the crown off the other one's head and puts it on their own.
const rest=grip([.42,.72,-.06],[.55,-.42,-.72]), feet={ fr:[.17,0,-.12], fl:[-.15,0,.16] }, crowns=[
  { t:1.2, p:[0,-.02,0], c:[3,0,0], ...rest, l:[-.33,.70,.08], look:-4, ...feet },
  { t:1.62, p:[0,-.03,.05], c:[10,14,0], ...rest, l:[-.14,1.42,.54], look:-4, ...feet },
  { t:1.92, p:[0,-.02,.09], c:[13,20,0], ...rest, l:[-.09,1.66,.72], look:-4, ...feet },
  { t:2.18, p:[0,-.01,.03], c:[3,10,0], ...rest, l:[-.15,1.94,.50], look:2, ...feet },
  { t:2.48, p:[0,-.01,0], c:[-3,2,0], ...rest, l:[-.21,1.80,.20], look:4, ...feet },
  { t:2.72, p:[0,-.01,0], c:[-4,0,0], ...rest, l:[-.22,1.79,.18], look:4, ...feet },
  { t:3.12, p:[0,-.05,0], c:[4,-10,0], ...rest, l:[-.24,.98,.30], look:0, ...feet } ];
// And then, both times. The first time the crown flies off the king's head into the left hand, which puts it on when the player sits.
const hold=(first, l) => first?{ l }:{}, clip=(first, planted) => [...(first?stab:crowns),
  { t:3.55, p:[0,-.07,.17], c:[20,-28,0], ...grip([.46,.74,-.10],[.62,-.34,-.70]), lw:0, l:[-.06,1.0,.72], look:-6, fr:[.17,0,-.16], fl:[-.15,0,.19] },
  { t:3.74, p:[0,-.10,.08], c:[15,-28,0], ...grip([.46,.72,-.12],[.55,-.36,-.75]), lw:0, l:[-.06,.98,.66], look:-4, fr:[.17,0,-.20], fl:[-.15,0,.19] },
  { t:4.15, p:[-.04,-.10,-.04], c:[8,44,-6], ...grip([.48,.80,.02],[.62,-.26,-.74]), lw:0, l:[-.60,1.02,.20], look:0, fr:[.18,0,.16], fl:[-.24,0,-.12] },
  { t:4.40, p:[-.05,-.11,-.05], c:[13,66,-8], ...grip([.48,.78,.04],[.60,-.32,-.73]), lw:0, l:[-.62,.74,-.16], ...hold(first,[-.66,1.16,.12]), look:4, fr:[.18,.02,.18], fl:[-.25,0,-.14] },
  { t:4.95, p:[-.02,-.04,-.01], c:[4,40,-2], ...grip([.42,.72,-.04],[.45,-.46,-.76]), lw:0, l:[-.36,.68,.04], ...hold(first,[-.58,1.30,.30]), look:3, fr:[.16,0,.08], fl:[-.17,0,-.06] },
  { t:5.20, p:[0,-.02,0], c:[2,14,0], ...grip([.40,.71,-.04],[.45,-.50,-.74]), lw:0, l:[-.33,.67,.05], ...hold(first,[-.36,1.00,.36]), look:0, fr:[.14,0,.05], fl:[-.15,0,-.03] },
  { t:5.38, p:[.02,-.02,.02], c:[5,6,2], ...grip([.42,.71,.0],[.66,-.60,-.42]), lw:0, l:[-.32,.68,.14], ...hold(first,[-.37,.99,.35]), look:0, fr:[.14,.14,.10], fl:[-.15,0,-.03] },
  { t:5.60, p:[-.02,-.02,0], c:[3,2,-2], ...grip([.42,.72,.06],[.62,-.62,.42]), lw:0, l:[-.33,.67,.02], ...hold(first,[-.37,.98,.34]), look:0, fr:[.15,0,.04], fl:[-.15,.12,.04] },
  { t:5.82, p:[.02,-.01,0], c:[2,-2,2], ...grip([.38,.73,.12],[.30,-.58,.75]), lw:0, l:[-.33,.67,.06], ...hold(first,[-.37,.98,.34]), look:0, fr:[.14,.10,.03], fl:[-.16,0,.02] },
  { t:6.04, p:[-.01,-.01,0], c:[2,0,-1], ...grip([.38,.73,.10],[.30,-.58,.75]), lw:0, l:[-.33,.67,.05], ...hold(first,[-.37,.98,.34]), look:0, fr:[.14,0,.02], fl:[-.15,.07,.02] },
  { t:6.25, p:[0,-.02,0], c:[4,0,0], ...grip([.38,.74,.12],[.30,-.55,.78]), lw:0, l:[-.34,.67,.07], ...hold(first,[-.37,.98,.34]), look:0, fr:[.15,0,.03], fl:[-.15,0,.03] },
  { t:6.70, p:[0,-.12,-.05], c:[30,0,0], ...grip([.46,.86,.32],[.24,-.60,.76]), lw:0, l:[-.52,.80,.20], ...hold(first,[-.40,.94,.42]), look:-16, fr:[.16,0,.24], fl:[-.16,0,.24] },
  { t:7.10, p:[0,-.225,0], c:[16,0,0], ...planted, lw:0, l:[-.72,.80,.26], ...hold(first,[-.36,.98,.42]), look:-8, ...seat },
  { t:7.45, p:[0,-.20,0], c:[-7,0,0], ...planted, lw:0, l:[-.74,.79,.22], ...hold(first,[-.30,1.30,.42]), look:4, ...seat },
  { t:7.85, p:[0,-.20,0], c:[-3,1,0], ...planted, lw:0, l:[-.74,.79,.22], ...hold(first,[-.22,1.64,.22]), look:-4, ...seat },
  { t:8.20, p:[0,-.20,0], c:[-3,2,0], ...planted, lw:0, l:[-.74,.79,.22], ...hold(first,[-.22,1.62,.18]), look:-4, ...seat },
  { t:8.80, p:[0,-.205,0], c:[-5,3,0], ...planted, lw:0, l:[-.74,.79,.22], look:0, ...seat },
  { t:9.80, p:[0,-.20,0], c:[-6,0,0], ...planted, lw:0, l:[-.74,.79,.22], look:-3, ...seat } ].map(k => ({ root:0, ...k }));
const tip=grip([.47,.98,.40],[.20,-.85,.50],[0,.5,.85]), butt=grip([.52,.84,.42],[.05,1,0],[0,0,1]);
const add=(name, keys) => { const c={ name:'The throne', total:THRONE.total, keys }; prepare(c); EXTRA[name]=c; };
for (const [type,planted] of [['sword',tip],['axe',tip],['spear',butt]]) { add('throne_'+type,clip(true,planted)); add('throne2_'+type,clip(false,planted)); }
// walk(phase): the walking pose. mix: blends two poses.
export const playerPose=(t, type, walk, mix, again) => { const q=samplePose((again?'throne2_':'throne_')+type,t), k=over(t,THRONE.comes-.35,THRONE.comes); return k<1?mix(walk(t*1.25%1),q,k):q; };
export const playerFace=(t, again) => { const T=THRONE; return again&&t<T.frees?t<1.9?'focus':'smirk':t<T.stab-.35?'focus':t<T.frees?'shout':t<T.falls?'grit':t<T.sits+.3?'focus':'smirk'; };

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
  { t:3.60, p:[0,-.20,0], c:[14,4,-2], ...hangs, l:[-.18,.80,.28], look:12, ...seat },
  { t:3.80, p:[0,-.12,.04], c:[24,10,-4], ...hangs, l:[-.34,.80,.28], look:-8, fr:[.15,0,.26], fl:[-.15,0,.22] },
  { t:4.15, p:[0,-.02,.05], c:[44,0,-4], ...grip([.42,.92,.40],[.6,.1,.8]), l:[-.40,.92,.42], look:-20, fr:[.14,.10,-.16], fl:[-.14,.16,-.28] },
  { t:4.45, p:[0,-.12,.05], c:[70,-6,4], ...grip([.44,.56,.60],[.7,.05,.7],[.7,0,-.7]), l:[-.42,.60,.60], look:-26, fr:[.17,.34,-.42], fl:[-.18,.42,-.40] },
  { t:4.72, p:[0,-.42,.06], c:[85,-4,0], ...flat, l:[-.42,.22,.56], look:-10, fr:[.17,.20,-.46], fl:[-.17,.28,-.42] },
  { t:4.86, p:[0,-.37,.06], c:[78,-4,2], ...flat, l:[-.42,.22,.56], look:-2, fr:[.17,.20,-.46], fl:[-.17,.16,-.44] },
  { t:5.05, p:[0,-.42,.06], c:[85,-4,0], ...flat, l:[-.42,.20,.56], look:4, fr:[.18,.08,-.48], fl:[-.18,.08,-.44] },
  { t:9.80, p:[0,-.42,.06], c:[85,-4,0], ...flat, l:[-.42,.20,.56], look:4, fr:[.18,.08,-.48], fl:[-.18,.08,-.44] } ].map(k => ({ root:0, lw:0, ...k })));
export const kingPose=t => samplePose('throne_king',Math.max(0,t));
export const kingFace=t => { const T=THRONE; return t<.4?'focus':t<T.stab?'shout':t<T.stab+.5?'ouch':t<T.grab+.2?'strain':t<T.falls?'shout':'out'; };
// He sits, is pulled out of the throne past the player's left side, flies and slides a little further.
export function kingStands(t) {
  const T=THRONE, pull=ease((t-T.grab-.12)/(T.flings-T.grab-.12)), fly=clamp((t-T.flings)/(T.falls-T.flings)), slide=1-(1-clamp((t-T.falls)/.45))**2, yaw=-IN-.62*over(t,T.grab,T.falls);
  return { f:-.03+.62*pull+1.10*fly+.24*slide, z:-.62*pull-1.62*fly-.30*slide, yaw, up:T.plate*(1-pull)+.30*pull*(1-fly)**2+1.1*fly*(1-fly) }; }
// ---------- the first player, when somebody takes the throne from them ----------
// Sits there, looks up, is thrown as the king was, and stays where they fall.
export const castStands=t => t<THRONE.grab?{ f:0, z:0, yaw:-IN, up:THRONE.plate }:kingStands(t);
export const castPose=(t, type, mix) => { const sits=samplePose('throne_'+type,THRONE.total), k=over(t,2.3,3.2); return k<=0?sits:mix(sits,samplePose('throne_king',Math.max(3.15,t)),k); };
export const castFace=t => { const T=THRONE; return t<1.1?'smirk':t<1.9?'focus':t<T.grab+.2?'strain':t<T.falls?'shout':'out'; };

// ---------- the crown ----------
// Where it is: [on whose head or in whose hand it was, where it goes, how far it has got, how high it flies on the way]. old: the one who loses it. hand, head: of the one who takes it.
export function crownGoes(t, again) {
  const steps=again?[[1.90,2.02,'old','hand',0],[2.42,2.62,'hand','head',.04]]:[[4.2,4.95,'old','hand',.42],[7.86,8.12,'hand','head',.05]];
  let at='old'; for (const [a,b,from,to,high] of steps) { if (t<a) return [at,at,0,0]; if (t<b) return [from,to,clamp((t-a)/(b-a)),high]; at=to; } return [at,at,0,0]; }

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
export const SHOTS=[
  [0,1.62,[4.3,1.55,1.75],[3.55,1.35,1.6],[.3,-.05,1.0],[.3,-.05,1.0]],            // over the player's shoulder at the king
  [1.62,3.35,[1.35,3.35,1.3],[1.2,3.0,1.25],[.62,0,1.0],[.5,0,1.0]],             // the stab, from the side
  [3.35,5.5,[3.6,1.9,1.6],[4.1,1.7,1.7],[.6,-.4,.85],[1.1,-1.1,.6]],               // he is thrown
  [5.5,THRONE.total,[3.5,-.95,1.35],[5.3,0,1.5],[.2,0,1.05],[.1,0,1.4]] ];          // the player sits down, and the camera draws back
// The second time the stab's shot shows how the crown is taken, from the side where nobody kneels.
const AGAIN=[[0,1.25,...SHOTS[0].slice(2)],[1.25,3.35,[1.5,-3.0,1.65],[1.3,-2.55,1.7],[.42,0,1.35],[.45,0,1.42]],...SHOTS.slice(2)];
export function shotAt(t, again) { const L=again?AGAIN:SHOTS, S=L.find(s => t<s[1])||L.at(-1), k=clamp((t-S[0])/(S[1]-S[0])), u=S===L.at(-1)?ease(k):k; return { n:L.indexOf(S), at:S[2].map((v,i) => lerp(v,S[3][i],u)), look:S[4].map((v,i) => lerp(v,S[5][i],u)) }; }
// The last shot, asked for: from close to the new king's face slowly backwards down the hall, past whoever kneels beside the throne and whoever lies in the middle.
export function finaleAt(t) { const T=THRONE.finale, k=clamp((t-.7)/(T-.9)), u=k*k*(3-2*k), far=1.0*28**u; return { n:9, at:[far,.10*(1-u),lerp(1.62,3.3,u)], look:[0,0,lerp(1.60,1.15,u)] }; }
// Where friends stand and watch, by their number.
export const WATCH=[[4.6,2.9],[5.4,-2.9],[5.8,3.2],[6.4,-3.2]];
