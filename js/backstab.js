// The backstab: attack pressed close behind someone becomes the critical strike. Asked for by Clarence. The rule itself is backs() in sim.js; here are its numbers and what it looks like for whoever is struck.
import { EXTRA, REACT, MOVE_SETS, G, HAUL, prepare, hurt } from './moves.js';

export const BACKSTAB={
  from:{ quillblade:1.9, broadwing:2.0, longbill:2.5 }, // how near, in metres between the two. A little less than for someone on one knee
  behind:Math.PI/3,           // how far to either side of straight behind them the attacker may stand
  turn:12, back:.50, mob:.85, // once they are free of the weapon they turn round, from back seconds after the pause, this many radians a second. mob: the same for a mob, who gets over it first. The bigger ones keep their back turned until they are over it
};

// Everyone struck from behind faces the same way as the attacker, so right is right for both, and forward is away from the weapon.
const flip=v => [-v[0],v[1],v[2]], EACH=['sword','axe','spear'];
const arms=(g, d, e, l) => ({ g, d, e, lw:0, l });
const wide=arms([.47,1.10,.12],[.78,.50,.36],[.4,-.86,.3],[-.46,1.12,.12]), loose=arms([.40,.84,.36],[.52,-.30,.80],[0,-.94,-.35],[-.36,.82,.40]);
const stand={ fr:[.13,0,.18], fl:[-.15,0,-.18] };
const stumble=[ // thrown off the weapon, two long steps to stay on their feet
  { t:.44, root:.32, p:[0,-.15,.05], c:[20,-8,0], ...loose, look:-6, fr:[.14,.08,.42], fl:[-.16,0,-.14] },
  { t:.58, root:.78, p:[0,-.23,.06], c:[31,-4,2], ...loose, look:-12, fr:[.15,0,1.02], fl:[-.16,.09,.46] },
  { t:.74, root:1.0, p:[0,-.25,.02], c:[24,4,0], ...loose, look:-10, fr:[.15,0,1.10], fl:[-.17,0,.86] },
  { t:.92, root:1.0, p:[0,-.16,0], c:[12,0,0], look:0, fr:[.13,0,1.18], fl:[-.15,0,.82] } ];
const THROUGH=[
  { t:0, root:0, p:[0,-.09,.11], c:[-24,4,4], ...wide, look:-10, ...stand },
  { t:.12, root:.04, p:[0,-.11,.14], c:[-30,2,3], ...wide, look:-16, ...stand },
  { t:.35, root:.05, p:[0,-.13,.12], c:[-23,4,4], ...wide, look:-8, ...stand }, ...stumble ];
const DOWN=[
  { t:0, root:0, p:[0,-.24,.02], c:[30,0,-6], ...loose, look:-20, ...stand },
  { t:.08, root:.03, p:[0,-.36,.03], c:[50,0,-7], ...loose, g:[.40,.62,.44], l:[-.38,.56,.46], look:-26, fr:[.16,0,.22], fl:[-.15,.05,-.26] },
  { t:.35, root:.05, p:[0,-.35,.03], c:[46,0,-6], ...loose, g:[.40,.64,.44], l:[-.38,.58,.46], look:-20, fr:[.16,0,.22], fl:[-.15,.05,-.26] }, ...stumble.map((k,i) => i?k:{ ...k, p:[0,-.24,.05], c:[34,-6,0] }) ];
const flat={ ...arms([.42,.20,.62],[.62,.02,.78],[.78,0,-.62],[-.36,.20,.68]), look:-6 };
const FELLED=[ // onto their face, and there they stay
  { t:0, root:0, p:[0,-.10,.11], c:[-22,4,4], ...wide, look:-10, ...stand },
  { t:.16, root:.04, p:[0,-.18,.06], c:[8,4,2], ...loose, look:4, ...stand },
  { t:.34, root:.14, p:[0,-.36,.02], c:[34,6,0], ...loose, g:[.40,.56,.48], l:[-.36,.54,.50], look:8, fr:[.15,.03,.02], fl:[-.16,.06,-.24] },
  { t:.54, root:.26, p:[0,-.50,.06], c:[84,4,0], ...flat, fr:[.17,.06,-.20], fl:[-.18,.06,-.26] },
  { t:.62, root:.28, p:[0,-.46,.07], c:[78,4,0], ...flat, fr:[.17,.09,-.18], fl:[-.18,.08,-.24] },
  { t:.74, root:.30, p:[0,-.50,.07], c:[84,4,0], ...flat, fr:[.17,.06,-.18], fl:[-.18,.06,-.24] },
  { t:1.10, root:.30, p:[0,-.50,.07], c:[84,4,0], ...flat, fr:[.17,.06,-.18], fl:[-.18,.06,-.24] } ];
// Rooted to the spot, from the moment it can't be stopped any more until it lands.
const SEIZED=guard => [ { t:0, root:0, ...guard, p:[0,-.07,0], c:[0,6,0], ...stand }, { t:.09, root:0, p:[0,-.05,.05], c:[-13,8,4], ...wide, look:-8, ...stand }, { t:.45, root:0, p:[0,-.06,.05], c:[-10,7,3], ...wide, look:-5, ...stand }, { t:.85, root:0, p:[0,-.05,.05], c:[-13,8,4], ...wide, look:-8, ...stand } ];

// How each of the small mobs dies of a critical strike, from behind and from in front, once the weapon comes out of him (0.35 s after the pause). Before that he goes along with it, like everyone else.
// The bigger ones have theirs in their own files: seized, pierced, felled and slain.
const KNEES={ p:[0,-.37,.02], fr:[.15,.05,-.26], fl:[-.15,.05,-.24] }, HEELS={ p:[0,-.36,-.12], fr:[.16,0,.20], fl:[-.15,.06,-.28] };
const prone=more => ({ p:[0,-.50,.06], c:[84,4,0], ...flat, fr:[.17,.06,-.20], fl:[-.18,.06,-.26], ...more });
const supine=more => ({ p:[0,-.45,-.14], c:[-86,-4,0], ...arms([.62,.15,-.42],[.74,0,.67],[.67,0,-.74],[-.62,.15,-.50]), look:-4, fr:[.22,.06,.14], fl:[-.24,.06,.08], ...more });
const slack=arms([.36,.50,.26],[.40,-.34,.85],[0,-.93,-.37],[-.36,.50,.24]), hurtBelly={ l:[-.04,.72,.34] };
export const ENDS={
  stick:{ // the Scout drops to his knees with his arms hanging, and falls like a plank; from in front he feels for the hole and sinks over backwards
    felled:[ { t:.50, root:.10, p:[0,-.26,.04], c:[4,2,2], ...loose, look:-14, fr:[.14,.02,-.02], fl:[-.15,.04,-.18] }, { t:.70, root:.12, ...KNEES, c:[10,0,3], ...slack, look:6 }, { t:.98, root:.12, ...KNEES, c:[13,0,-3], ...slack, look:18 }, { t:1.28, root:.18, ...prone({ ...arms([.44,.16,-.02],[.30,0,-.95],[.95,0,.30],[-.44,.16,-.02]) }) }, { t:1.36, root:.18, ...prone({ p:[0,-.47,.06], c:[79,3,0], ...arms([.44,.20,-.02],[.30,.05,-.95],[.95,0,.30],[-.44,.20,-.02]) }) }, { t:1.46, root:.18, ...prone({ ...arms([.44,.16,-.02],[.30,0,-.95],[.95,0,.30],[-.44,.16,-.02]) }) } ],
    slain:[ { t:.50, root:-.10, ...HEELS, c:[-6,-6,4], ...loose, look:-14 }, { t:.68, root:-.12, ...HEELS, c:[20,-4,-3], ...slack, ...hurtBelly, look:20 }, { t:.94, root:-.12, ...HEELS, c:[8,0,3], ...slack, ...hurtBelly, look:-10 }, { t:1.26, root:-.30, ...supine({ l:[-.10,.36,-.34] }) }, { t:1.34, root:-.30, ...supine({ p:[0,-.41,-.14], c:[-79,-4,0], l:[-.12,.38,-.32], fr:[.22,.12,.14], fl:[-.24,.10,.08] }) }, { t:1.44, root:-.30, ...supine({ l:[-.10,.36,-.34] }) } ] },
  splinter:{ // the Depraved Scout jerks and claws at the air, and one leg goes on kicking when he is down
    felled:[ { t:.46, root:.10, p:[-.03,-.14,.06], c:[26,20,-12], ...wide, look:-34, fr:[.14,0,.22], fl:[-.16,.08,-.10] }, { t:.58, root:.16, p:[.04,-.20,.02], c:[-14,-24,14], ...loose, l:[-.30,1.46,.24], look:-30, fr:[.16,.06,.24], fl:[-.17,0,.06] }, { t:.72, root:.22, p:[-.02,-.28,.04], c:[34,18,-14], ...wide, g:[.50,.90,.10], l:[-.34,1.02,.46], look:-36, fr:[.16,0,.30], fl:[-.17,.05,-.06] }, { t:.94, root:.34, ...prone({ c:[84,16,-6], look:-28 }) }, { t:1.04, root:.34, ...prone({ p:[0,-.44,.08], c:[70,14,-6], look:-40, fl:[-.20,.26,-.34] }) }, { t:1.14, root:.34, ...prone({ c:[84,14,-6], look:-10, fl:[-.20,.07,-.26] }) }, { t:1.26, root:.34, ...prone({ c:[83,14,-6], look:-18, fl:[-.21,.18,-.34] }) }, { t:1.38, root:.34, ...prone({ c:[84,14,-6], look:-4 }) } ],
    slain:[ { t:.46, root:-.08, ...HEELS, c:[-22,-18,12], ...wide, look:-34 }, { t:.60, root:-.12, ...HEELS, c:[18,22,-14], ...loose, l:[-.24,1.00,.52], look:-30 }, { t:.74, root:-.16, ...HEELS, p:[0,-.26,-.10], c:[-26,-20,12], ...wide, l:[-.40,1.36,.16], look:-24 }, { t:1.00, root:-.36, ...supine({ c:[-86,-12,8], look:-14 }) }, { t:1.10, root:-.36, ...supine({ p:[0,-.38,-.12], c:[-66,-10,8], look:20, fr:[.22,.26,.24] }) }, { t:1.20, root:-.36, ...supine({ c:[-86,-12,6], look:-14 }) }, { t:1.32, root:-.36, ...supine({ c:[-85,-12,6], look:-8, fr:[.24,.20,.20] }) }, { t:1.44, root:-.36, ...supine({ c:[-86,-12,6], look:-14 }) } ] },
  twigs:{ // the Sergeant won't lie down: he props himself up on both sticks, and only then does his head sink
    felled:[ { t:.50, root:.12, p:[0,-.26,.06], c:[22,2,2], ...loose, look:-16, fr:[.14,0,.22], fl:[-.16,.04,-.16] }, { t:.66, root:.14, p:[0,-.35,.02], c:[26,0,0], ...arms([.30,.72,.44],[.10,-.96,.26],[0,.26,.96],[-.30,.72,.44]), look:-24, fr:[.16,0,.24], fl:[-.15,.06,-.28] }, { t:.92, root:.14, p:[0,-.31,.03], c:[16,0,2], ...arms([.30,.78,.42],[.10,-.96,.26],[0,.26,.96],[-.30,.78,.42]), look:-26, fr:[.16,0,.24], fl:[-.15,.06,-.28] }, { t:1.10, root:.14, p:[0,-.36,.02], c:[30,0,-3], ...arms([.30,.68,.44],[.12,-.94,.32],[0,.32,.94],[-.30,.68,.44]), look:18, fr:[.16,0,.20], fl:[-.15,.06,-.28] }, { t:1.38, root:.22, ...prone() }, { t:1.45, root:.22, ...prone({ p:[0,-.47,.06], c:[79,4,0] }) }, { t:1.54, root:.22, ...prone() } ],
    slain:[ { t:.50, root:-.10, ...HEELS, c:[-8,-6,3], ...loose, look:-20 }, { t:.68, root:-.10, ...HEELS, c:[24,0,0], ...arms([.30,.70,.42],[.12,-.95,.28],[0,.28,.95],[-.30,.70,.42]), look:4 }, { t:.94, root:-.12, p:[0,-.24,-.06], c:[14,0,-2], ...arms([.30,.82,.38],[.12,-.96,.24],[0,.24,.96],[-.30,.82,.38]), look:-20, fr:[.16,0,.20], fl:[-.15,.04,-.26] }, { t:1.08, root:-.16, p:[0,-.28,-.12], c:[-16,-4,3], ...loose, look:-8, fr:[.16,0,.16], fl:[-.16,.05,-.24] }, { t:1.36, root:-.36, ...supine() }, { t:1.43, root:-.36, ...supine({ p:[0,-.41,-.14], c:[-79,-4,0], fr:[.22,.12,.14] }) }, { t:1.52, root:-.36, ...supine() } ] },
  knight:{ // he props himself up on his shield and sinks down behind it; from in front he gets the shield up once more, and it ends up lying on his chest
    felled:[ { t:.50, root:.12, p:[0,-.24,.06], c:[22,6,0], ...loose, l:[-.26,.86,.44], look:-14, fr:[.15,.02,.24], fl:[-.17,.03,-.14] }, { t:.68, root:.14, p:[0,-.36,.02], c:[26,14,2], ...slack, l:[-.12,.50,.52], look:-18, fr:[.17,0,.26], fl:[-.16,.06,-.28] }, { t:.94, root:.14, p:[0,-.32,.03], c:[14,10,3], ...slack, l:[-.12,.52,.52], look:-26, fr:[.17,0,.26], fl:[-.16,.06,-.28] }, { t:1.14, root:.16, p:[0,-.37,.03], c:[34,8,-3], ...slack, l:[-.20,.46,.52], look:16, fr:[.17,0,.22], fl:[-.16,.06,-.28] }, { t:1.40, root:.26, ...prone({ c:[84,8,0], l:[-.52,.16,.44] }) }, { t:1.48, root:.26, ...prone({ p:[0,-.46,.06], c:[78,8,0], l:[-.52,.20,.43] }) }, { t:1.58, root:.26, ...prone({ c:[84,8,0], l:[-.52,.16,.44] }) } ],
    slain:[ { t:.50, root:-.10, ...HEELS, c:[-4,-8,4], ...loose, look:-14 }, { t:.72, root:-.10, ...HEELS, p:[0,-.31,-.08], c:[4,-14,3], ...slack, l:[-.10,1.02,.38], look:-6 }, { t:.94, root:-.12, ...HEELS, c:[14,-4,-3], ...slack, l:[-.16,.68,.40], look:16 }, { t:1.08, root:-.18, ...HEELS, p:[0,-.37,-.14], c:[-24,-4,2], ...loose, l:[-.14,.80,.18], look:-10 }, { t:1.34, root:-.34, ...supine({ l:[-.12,.44,-.40] }) }, { t:1.42, root:-.34, ...supine({ p:[0,-.41,-.14], c:[-79,-4,0], l:[-.12,.50,-.38], fr:[.22,.12,.14], fl:[-.24,.10,.08] }) }, { t:1.54, root:-.34, ...supine({ l:[-.12,.44,-.40] }) } ] },
  orcclub:{ // he comes down on his club, bellows once more and slides off it; from in front he bellows with his arms wide and goes over backwards, and the ground feels it
    felled:[ { t:.50, root:.12, p:[0,-.24,.06], c:[30,4,0], ...loose, g:[.20,.96,.50], look:-10, fr:[.15,.03,.24], fl:[-.17,.03,-.14] }, { t:.64, root:.14, p:[0,-.37,.02], c:[34,2,-3], ...arms([.12,.86,.46],[.02,-.98,.18],[0,.18,.98],[-.14,.80,.46]), look:-4, fr:[.17,0,.24], fl:[-.16,.06,-.28] }, { t:.88, root:.14, p:[0,-.33,.02], c:[10,-2,2], ...arms([.14,.90,.42],[.02,-.98,.18],[0,.18,.98],[-.44,.80,.24]), look:-30, fr:[.17,0,.24], fl:[-.16,.06,-.28] }, { t:1.10, root:.16, p:[0,-.38,.03], c:[40,2,-5], ...arms([.18,.66,.50],[.20,-.86,.47],[0,.47,.86],[-.38,.52,.40]), look:14, fr:[.17,0,.20], fl:[-.16,.06,-.28] }, { t:1.36, root:.26, ...prone({ c:[84,-6,0], g:[.34,.22,.62] }) }, { t:1.44, root:.26, ...prone({ p:[0,-.45,.06], c:[76,-6,0], g:[.34,.26,.60] }) }, { t:1.55, root:.26, ...prone({ c:[84,-6,0], g:[.34,.22,.62] }) } ],
    slain:[ { t:.48, root:-.08, ...HEELS, c:[-10,-6,4], ...wide, g:[.50,.90,.22], l:[-.50,.90,.22], look:-18 }, { t:.76, root:-.10, ...HEELS, p:[0,-.32,-.08], c:[-20,0,-2], ...arms([.58,.96,.10],[.86,.10,.50],[.5,-.2,-.84],[-.58,1.00,.10]), look:-26 }, { t:.94, root:-.12, ...HEELS, c:[2,2,3], ...slack, look:10 }, { t:1.24, root:-.34, ...supine() }, { t:1.33, root:-.34, ...supine({ p:[0,-.38,-.14], c:[-74,-4,0], look:8, fr:[.24,.18,.18], fl:[-.26,.20,.12], g:[.62,.22,-.38], l:[-.62,.24,-.44] }) }, { t:1.46, root:-.34, ...supine() } ] },
  orcaxe:{ // he reels a step to the side, feeling for the hole in his back, and goes down round his own axe arm; from in front he lifts the axe for one more blow and doesn't get it down
    felled:[ { t:.50, root:.14, p:[.05,-.18,.06], c:[20,24,8], ...loose, l:[-.34,.92,-.12], look:-14, fr:[.20,.05,.24], fl:[-.14,0,-.14] }, { t:.66, root:.22, p:[.08,-.22,.04], c:[12,34,14], ...loose, g:[.52,.82,.20], l:[-.22,.92,-.26], look:-18, fr:[.26,0,.42], fl:[-.14,.05,-.06] }, { t:.86, root:.26, p:[.06,-.36,.02], c:[28,30,10], ...slack, l:[-.24,.72,-.20], look:10, fr:[.24,0,.34], fl:[-.14,.06,-.26] }, { t:1.16, root:.36, ...prone({ c:[84,24,0], g:[.50,.20,.58], l:[-.42,.18,-.02] }) }, { t:1.24, root:.36, ...prone({ p:[0,-.46,.06], c:[78,24,0], g:[.50,.24,.56], l:[-.42,.22,-.02] }) }, { t:1.36, root:.36, ...prone({ c:[84,24,0], g:[.50,.20,.58], l:[-.42,.18,-.02] }) } ],
    slain:[ { t:.50, root:-.10, ...HEELS, c:[2,-14,4], ...loose, ...hurtBelly, look:-10 }, { t:.78, root:-.10, ...HEELS, p:[0,-.30,-.08], c:[-6,-30,6], ...arms([.46,1.30,-.02],[.30,.86,-.42],[0,.44,.90],[-.06,.78,.36]), look:-16 }, { t:.96, root:-.12, ...HEELS, p:[0,-.32,-.10], c:[-12,-22,8], ...arms([.52,1.14,.02],[.62,.40,-.67],[.1,.83,.55],[-.08,.76,.34]), look:-10 }, { t:1.26, root:-.32, ...supine({ c:[-86,-16,0], g:[.66,.15,-.62], d:[.60,0,-.80], e:[.80,0,.60] }) }, { t:1.34, root:-.32, ...supine({ p:[0,-.41,-.14], c:[-79,-16,0], g:[.66,.20,-.58], d:[.60,.05,-.80], e:[.80,0,.60] }) }, { t:1.44, root:-.32, ...supine({ c:[-86,-16,0], g:[.66,.15,-.62], d:[.60,0,-.80], e:[.80,0,.60] }) } ] } };

// Adds the clips for one set of moves: seized, back_sword, back_axe, back_spear and felled, and for the small mobs felled_ and slain_ by each weapon. type: the weapon type of whoever is struck.
// A set of moves can have a rule of its own, off, for how he holds what is in his left hand.
export function behind(type) {
  const pre=type==='sword'?'':type+'_', own=type==='sword'?G:MOVE_SETS[type].guard, free={ hs:.18, lw:1, l:[-.1,1.1,.42] }, guard={ ...free, ...own }, both=!!own.ld;
  const add=(id, name, keys, total) => { const c={ name, total, keys:keys.map(k => { const q={ hs:guard.hs, ...k }; if (both&&k.g&&!k.ld) Object.assign(q,MOVE_SETS[type].off?.(q)||{ ld:flip(k.d), le:flip(k.e) }); return q; }) }; prepare(c); EXTRA[pre+id]=c; };
  add('seized','Caught from behind',SEIZED(guard),.85); add('felled','Defeat, struck from behind',FELLED,1.10);
  const end={ t:1.15, root:1.0, ...guard, look:0, fr:[.13,0,1.20], fl:[-.15,0,.80] };
  // While the weapon is in, the body goes where it goes, as in the critical strike from the front.
  for (const by of EACH) { const J=hurt.JOINED, haul=HAUL[by], soft=(v, m) => m*Math.tanh(v/m), off=t => t<=0?1:t>=1?0:1-t*t*(3-2*t);
    add('back_'+by,'Critical strike from behind',[...(by==='axe'?DOWN:THROUGH),end].flatMap((k,i,all) => { // more keys while it is in, to follow it closely
      const next=all[i+1], many=next&&k.t<J.fade[0]?Math.round((next.t-k.t)/.03):1; return Array.from({ length:many },(_,n) => ({ k, next, u:n/many })); }).map(({ k, next, u }) => {
      const mix=(a, b) => Array.isArray(a)?a.map((v,i) => v+(b[i]-v)*u):typeof a==='number'?a+(b-a)*u:a, q=u?Object.fromEntries(Object.keys(k).map(c => [c,c in next?mix(k[c],next[c]):k[c]])):{ ...k };
      const on=off((q.t-J.fade[0])/(J.fade[1]-J.fade[0])), h=haul(q.t), most=J.most; if (q.g&&q.p) { const m=[soft(h[0],most[0])*on,by==='axe'?0:soft(h[1],most[1])*on,soft(h[2],most[2])*on]; for (const c of ['p','g','l']) q[c]=q[c].map((v,i) => v+m[i]); }
      return q; }),REACT.struck.total);
    for (const [id,way] of [['felled','back_'],['slain','struck_']]) { const K=ENDS[type]?.[id]; if (!K) continue; // the weapon goes in and out as if they lived, and then they don't
      add(id+'_'+by,id==='felled'?'Struck dead from behind':'Struck dead on one knee',[...EXTRA[pre+way+by].keys.filter(k => k.t<=J.fade[0]+1e-6),...K],K.at(-1).t); } } }
for (const type of [...EACH,'bare']) behind(type);
