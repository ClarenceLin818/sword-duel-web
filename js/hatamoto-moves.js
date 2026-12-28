// The Hatamoto's clips with his long sword: a combo of three, a charged sweep out of each, a grab with the left hand and the throw over his shoulder, a block, parries, and the
// fighters' own reactions with his stance put in. Same format, bones and tools as the Scout's (scout-moves.js); the clips get hatamoto_ in front.
// At the end: how somebody he throws goes over his shoulder, and how they get up again.
import { EXTRA, MOVE_SETS, samplePose, G, walkPose, runPose, curve, prepare, addMomentum } from './moves.js';
import { free, swing, enlist } from './scout-moves.js';
import { ENDS } from './backstab.js';

const ease=x => x<=0?0:x>=1?1:x*x*(3-2*x), FR=[.13,0,.20], FL=[-.15,0,-.20], hs=.20;
const at=(pose, t, root, more) => ({ t, root, ...pose, ...free, fr:[FR[0],0,FR[2]+root], fl:[FL[0],0,FL[2]+root], ...more });
const from=(keys, t) => { const k=keys.find(x => x.t===t); return { ...k, t:0, root:0, fr:[k.fr[0],k.fr[1],k.fr[2]-k.root], fl:[k.fl[0],k.fl[1],k.fl[2]-k.root] }; };
const one=(g, d, e, l) => ({ g, d, e, lw:0, l }); // the sword in the right hand alone, the left one at l

// Ready: the sword upright beside his right shoulder. The block brings it down in front of him.
export const guard={ p:[0,-.09,0], c:[4,-20,0], g:[.31,1.09,.27], d:[.20,.95,-.10], e:[0,.10,.99], hs };
export const hold={ p:[0,-.13,-.03], c:[3,-6,0], g:[.20,1.10,.46], d:[-.42,.86,.22], e:[-.2,-.34,.92], hs };

// ---------- the combo ----------
const cut=[ at(guard,0,0),
  { t:.15, root:0, p:[.03,-.10,-.06], c:[0,-34,3], g:[.33,1.24,.12], d:[.28,.84,-.46], e:[0,.48,.87], ...free, hs },
  { t:.31, root:0, p:[.05,-.12,-.10], c:[-5,-50,5], g:[.36,1.38,-.04], d:[.36,.60,-.70], e:[0,.76,.65], hs, fr:[.13,.06,.26], fl:[-.15,0,-.20] },
  { t:.38, root:.08, p:[.05,-.12,-.08], c:[-6,-52,5], g:[.37,1.39,-.06], d:[.38,.54,-.75], e:[0,.81,.58], fr:[.14,.12,.46], fl:[-.15,0,-.20] },
  { t:.43, root:.34, c:[4,-18,1], g:[.27,1.34,.33], d:[.30,.74,.60], e:[-.3,-.5,.8] },
  { t:.46, root:.48, p:[0,-.17,.05], c:[12,8,-3], g:[.08,1.13,.56], d:[.24,.14,.96], e:[-.75,-.6,.3], fr:[.13,0,.74], fl:[-.15,.07,.10] },
  { t:.50, root:.52, c:[17,28,-6], g:[-.10,1.00,.52], d:[-.28,-.14,.95], e:[-.8,-.55,-.24] },
  { t:.56, root:.52, p:[-.02,-.20,.06], c:[19,41,-7], g:[-.26,.86,.30], d:[-.80,-.38,.46], e:[-.42,-.3,-.85], fr:[.13,0,.74], fl:[-.15,.07,.16] },
  { t:.63, root:.52, p:[-.02,-.20,.06], c:[18,44,-7], g:[-.28,.86,.26], d:[-.88,-.32,.34], e:[-.3,-.3,-.9], fr:[.13,0,.74], fl:[-.15,.07,.16], ...free, hs },
  { t:.78, root:.52, c:[16,40,-6], g:[-.27,.87,.28], d:[-.86,-.30,.42], e:[-.3,-.4,-.85], fr:[.13,0,.74], fl:[-.15,.07,.16] }, at(guard,1.14,.52) ];
// The edge turns over at his left knee and comes up again across the body.
const rise=[ from(cut,.63),
  { t:.12, root:.02, p:[-.04,-.23,.03], c:[17,54,-7], g:[-.31,.82,.16], d:[-.80,-.42,-.42], e:[-.5,.86,.1], hs, fl:[-.17,.07,-.18] },
  { t:.24, root:.08, p:[-.04,-.23,.02], c:[14,58,-5], g:[-.31,.83,.12], d:[-.70,-.46,-.54], e:[-.5,.86,-.1], fr:[.13,0,.22], fl:[-.17,.10,.10] },
  { t:.31, root:.28, c:[12,28,0], g:[-.18,.92,.44], d:[-.60,-.36,.71], e:[.2,.8,.56] },
  { t:.35, root:.35, p:[0,-.16,.06], c:[8,6,1], g:[.02,1.06,.56], d:[-.08,.06,.99], e:[.62,.78,0], fr:[.13,0,.22], fl:[-.16,0,.54] },
  { t:.39, root:.36, c:[3,-16,3], g:[.22,1.24,.46], d:[.46,.50,.73], e:[.6,.5,-.6] },
  { t:.45, root:.36, p:[.02,-.10,.02], c:[-3,-32,5], g:[.35,1.40,.22], d:[.62,.77,.12], e:[.5,-.25,-.8], fr:[.13,0,.22], fl:[-.16,0,.54] },
  { t:.53, root:.36, p:[.02,-.09,.01], c:[-4,-35,5], g:[.35,1.43,.16], d:[.56,.82,-.08], e:[.3,-.12,-.95], fr:[.13,0,.22], fl:[-.16,0,.54], ...free, hs },
  { t:.68, root:.36, c:[-2,-32,4], g:[.34,1.40,.18], d:[.52,.85,-.06], e:[.3,-.12,-.95], fr:[.13,0,.22], fl:[-.16,0,.54] }, { t:.86, fr:[.13,.05,.44], fl:[-.16,0,.44] }, at(guard,1.04,.36) ];
// From high over his right shoulder straight down, with a stamp.
const fall=[ from(rise,.53),
  { t:.18, root:0, p:[0,-.06,-.02], c:[-6,-18,2], g:[.17,1.50,.24], d:[.40,.78,-.48], e:[.1,.5,.86], hs, fr:[.13,.04,-.04], fl:[-.16,0,.18] },
  { t:.36, root:.03, p:[0,-.01,-.06], c:[-11,-6,0], g:[.08,1.56,.18], d:[.26,.60,-.76], e:[.1,.77,.63], fr:[.14,.14,.12], fl:[-.16,0,.18] },
  { t:.48, root:.08, p:[0,.01,-.06], c:[-13,-5,0], g:[.07,1.57,.14], d:[.24,.54,-.81], e:[.1,.81,.57], fr:[.14,.22,.30], fl:[-.16,0,.18] },
  { t:.54, root:.42, c:[2,0,0], g:[.03,1.50,.46], d:[.02,.88,.48], e:[0,-.48,.88], fr:[.13,.06,.68] },
  { t:.57, root:.56, p:[0,-.18,.05], c:[15,4,0], g:[0,1.13,.58], d:[0,.24,.97], e:[0,-.97,.24], fr:[.13,0,.82], fl:[-.16,.08,.24] },
  { t:.61, root:.60, c:[27,6,0], g:[0,.92,.58], d:[0,-.30,.95], e:[0,-.95,-.30] },
  { t:.67, root:.60, p:[0,-.25,.04], c:[33,6,0], g:[0,.80,.50], d:[0,-.48,.88], e:[0,-.88,-.48], fr:[.13,0,.82], fl:[-.16,.08,.30] },
  { t:.80, root:.60, p:[0,-.25,.04], c:[32,6,0], g:[0,.80,.50], d:[0,-.46,.89], e:[0,-.89,-.46] },
  { t:1.02, root:.60, p:[0,-.24,.03], c:[29,4,0], g:[.02,.82,.50], d:[.04,-.38,.92], e:[0,-.92,-.38], fr:[.13,0,.82], fl:[-.16,.07,.30], ...free, hs }, at(guard,1.44,.60) ];

// ---------- the charged sweep ----------
// He sinks down with the sword drawn back over his left hip, as if out of its scabbard, waits, and goes through the enemy with one long level cut. On his left the player's own fighter
// doesn't cover the red flash. It is the same blow out of every attack of the combo.
const CHARGE={ hit:1.06, end:1.17, back:1.62, total:1.95 };
const coil=(t, k=0, more) => ({ t, p:[-.05,-.23-.03*k,-.06-.03*k], c:[13+3*k,54+6*k,-5], g:[-.30,.86-.02*k,.12-.04*k], d:[-.82,-.08,-.56], e:[-.56,.1,.82], ...free, hs, look:-8, ...more });
const sweep=[ coil(.46,0,{ root:-.02, fr:[.17,0,.14], fl:[-.17,0,-.30] }), coil(.70,.6,{ root:-.03, fr:[.17,0,.14], fl:[-.17,0,-.30] }), coil(.90,1,{ root:-.03, fr:[.17,.05,.20], fl:[-.17,0,-.30] }),
  { t:.98, root:.62, p:[-.03,-.22,.02], c:[13,44,-3], g:[-.28,.92,.30], d:[-.98,-.02,.20], e:[.2,0,.98], look:-4, fr:[.15,.10,1.20], fl:[-.16,.03,-.12] },
  { t:1.02, root:1.16, c:[13,18,-1], g:[-.14,1.00,.50], d:[-.72,.06,.69], e:[.69,0,.72], fr:[.14,.05,1.62], fl:[-.16,.10,.50] },
  { t:1.06, root:1.50, p:[0,-.22,.07], c:[13,-8,1], g:[.10,1.06,.58], d:[-.12,.10,.99], e:[.99,0,.12], look:0, fr:[.14,0,1.78], fl:[-.16,.10,1.06] },
  { t:1.11, root:1.62, c:[13,-32,4], g:[.34,1.12,.42], d:[.70,.16,.70], e:[.7,0,-.7] },
  { t:1.17, root:1.66, p:[.03,-.22,.07], c:[12,-50,6], g:[.46,1.18,.14], d:[.95,.24,-.18], e:[-.18,0,-.98], fr:[.14,0,1.78], fl:[-.17,.05,1.24] },
  { t:1.26, root:1.67, p:[.03,-.22,.06], c:[11,-55,6], g:[.46,1.20,.05], d:[.86,.30,-.42], e:[-.42,0,-.9], fr:[.14,0,1.78], fl:[-.17,0,1.30], ...free, hs },
  { t:1.48, root:1.67, p:[.02,-.20,.05], c:[10,-50,5], g:[.45,1.17,.08], d:[.80,.44,-.41], e:[-.42,0,-.9], fr:[.14,0,1.78], fl:[-.17,0,1.30] },
  { t:1.72, root:1.67, c:[7,-28,1], g:[.36,1.11,.22], d:[.34,.92,-.18], e:[-.1,.2,.97], look:0 }, at(guard,CHARGE.total,1.67,{ look:0 }) ];
const charged=(name, keys) => ({ name, cut:'Level, from his left hip to the right', hit:CHARGE.hit, end:CHARGE.end, chain:null, guard:CHARGE.back, total:CHARGE.total, glint:CHARGE.hit-.30, side:'parryR', heavy:true, next:null, keys:[...keys,...sweep] });

const attacks={ slash1:swing('Shoulder cut','High right to low left',[.46,.56,.63,.78,1.14],cut,'parryL'), slash2:swing('Rising cut','Low left to high right',[.35,.45,.53,.68,1.04],rise,'parryR'), slash3:swing('Straight cut','Straight down from overhead',[.57,.67,null,1.12,1.44],fall,'parryL',{ heavy:true }) };
attacks.slash1.next='hatamoto_slash2'; attacks.slash2.next='hatamoto_slash3';
// Their first keys are put in further down.
const across={ t:.31, root:0, p:[0,-.15,0], c:[6,12,0], g:[.06,1.08,.42], d:[-.42,.84,.34], e:[-.2,-.3,.9], hs, look:0, fr:[.15,.04,.10], fl:[-.16,0,-.10] };
const others={
  thrust:charged('Charged sweep',[ at(guard,0,0,{ look:0 }), across ]), charge2:charged('Charged sweep, out of the shoulder cut',[ { ...from(cut,.63), look:0 } ]), charge3:charged('Charged sweep, out of the rising cut',[ { ...from(rise,.53), look:0 }, across ]) };

// ---------- the grab ----------
// The sword goes down behind his right side, the open left hand comes back beside his ear, and then he lunges for the collar. A miss leaves him stretched out.
const low=(t, root, more) => ({ t, root, ...one([.50,.86,-.02],[.84,-.34,-.42],[.3,-.9,.1],[-.40,1.24,.02]), hs, ...more });
const grab={ name:'Grab', cut:'With the open left hand', hit:.80, end:.92, chain:null, guard:1.72, total:2.00, glint:.42, side:'parryL', heavy:true, next:null, keys:[ at(guard,0,0,{ look:0 }),
  { t:.14, root:0, p:[0,-.10,-.02], c:[6,-4,0], ...one([.38,.98,.24],[.62,.40,.40],[0,-.7,.7],[-.24,1.10,.40]), hs, look:0 },
  low(.34,-.02,{ p:[-.03,-.14,-.08], c:[0,26,-4], l:[-.42,1.20,.10], fr:[.15,0,.20], fl:[-.17,0,-.24], look:0 }), low(.56,-.03,{ p:[-.04,-.17,-.12], c:[-4,38,-5], l:[-.44,1.30,-.06], fr:[.15,0,.20], fl:[-.17,0,-.24], look:2 }),
  low(.66,.06,{ p:[-.03,-.17,-.08], c:[0,34,-4], l:[-.43,1.30,.00], fr:[.15,0,.20], fl:[-.17,.10,.10] }),
  low(.74,.72,{ p:[0,-.18,.03], c:[13,-6,0], l:[-.24,1.26,.46], fr:[.15,.04,.30], fl:[-.16,.07,1.06] }),
  low(.80,1.02,{ p:[0,-.20,.08], c:[18,-34,3], g:[.50,.88,-.16], l:[-.02,1.18,.72], fr:[.15,.07,.60], fl:[-.16,0,1.30], look:-6 }),
  low(.92,1.10,{ p:[0,-.21,.09], c:[20,-42,4], g:[.52,.90,-.18], l:[.06,1.10,.72], fr:[.15,.05,.72], fl:[-.16,0,1.30], look:-6 }),
  low(1.06,1.14,{ p:[0,-.25,.10], c:[31,-34,3], l:[.10,.90,.66], fr:[.15,.08,1.00], fl:[-.16,0,1.30], look:-10 }),
  low(1.22,1.18,{ p:[.02,-.26,.06], c:[33,-22,2], l:[-.10,.82,.56], fr:[.16,0,1.46], fl:[-.16,0,1.30], look:-8 }),
  low(1.50,1.18,{ p:[.01,-.22,.03], c:[24,-14,1], g:[.44,.82,.10], d:[.56,-.34,.40], l:[-.22,.82,.42], fr:[.16,0,1.46], fl:[-.16,0,1.10], look:-4 }), at(guard,2.00,1.18,{ look:0 }) ] };

// ---------- the throw ----------
// Seconds into the clip hold: near: until he has pulled them against him. turn: from when to when he turns his back to them. free: they leave his hand. slam: they hit the ground, and it hurts.
// lies: until when they stay down. up: they stand again and can act.
export const TOSS={ near:.20, turn:[.10,.42], free:.72, slam:1.05, lies:1.40, up:2.10, reach:2.90, slides:.45, aside:.34 };
// Where the one he throws is, t seconds in: along: metres from him the way they are thrown, less than 0 before they go over his shoulder. aside: metres to his left once he has turned. lift: metres up.
// flip: degrees that they have tumbled forwards. from: how far away they were when he caught them.
const line=(K, t) => { if (t<=K[0][0]) return K[0][1]; for (let i=1;i<K.length;i++) if (t<=K[i][0]) return curve(K,t); return K.at(-1)[1]; };
export function tossed(t, from=1) {
  const T=TOSS, along=t<T.slam?line([[0,-from],[T.near,-.58],[.42,-.42],[.57,.02],[T.free,.92],[T.slam,T.reach]],t):T.reach+T.slides*(u => u*(2-u))(Math.min(1,(t-T.slam)/.30));
  return { along, aside:T.aside*ease((t-.18)/.24)*(1-.6*ease((t-T.free)/.4)), lift:t<T.slam?line([[0,0],[.18,.02],[.42,.24],[.57,1.06],[T.free,1.24],[.86,1.06],[T.slam,-.10]],t):0, flip:line([[0,0],[.18,0],[.42,48],[.57,112],[T.free,182],[T.slam,268]],t) }; }
export const turned=t => ease((t-TOSS.turn[0])/(TOSS.turn[1]-TOSS.turn[0])); // how far he has turned round, 0 to 1
const back=[-.34,1.26,-.02], blade={ hs };
const heave={ name:'Throw', cut:'Over his left shoulder', hit:TOSS.slam, end:TOSS.slam+.05, chain:null, guard:2.12, total:2.40, side:'parryL', heavy:true, next:null, sure:true, keys:[
  { t:0, root:0, p:[0,-.20,.08], c:[18,-34,3], ...one([.50,.88,-.16],[.84,-.34,-.42],[.4,-.8,.4],[-.02,1.18,.72]), ...blade, look:-6, fr:[.15,.05,-.30], fl:[-.16,0,.20] },
  { t:.12, root:0, p:[0,-.16,-.02], c:[2,-14,2], ...one([.50,.92,-.06],[.60,-.42,-.68],[.4,-.8,.4],[-.10,1.14,.40]), look:0, fr:[.16,.05,.02], fl:[-.16,0,.14] },
  { t:.28, root:0, p:[0,-.24,.04], c:[16,16,-4], ...one([.50,.92,.10],[.72,-.36,-.50],[.4,-.8,.4],[-.30,1.18,.12]), fr:[.18,.05,.10], fl:[-.18,.03,-.02] },
  { t:.42, root:0, p:[-.02,-.30,.06], c:[28,18,-8], ...one([.50,.86,.22],[.84,-.30,-.30],[.3,-.9,.1],back), look:4, fr:[.20,0,.16], fl:[-.20,0,-.10] },
  { t:.57, root:0, p:[-.02,-.17,.02], c:[30,2,-5], ...one([.56,.98,.18],[.88,.10,-.30],[.1,-.9,.1],[-.24,1.42,.34]), fr:[.20,0,.16], fl:[-.20,0,-.10] },
  { t:.72, root:0, p:[0,-.20,.02], c:[46,-26,2], ...one([.58,1.02,-.04],[.70,.40,-.55],[.1,-.8,-.5],[-.10,.92,.72]), look:-14, fr:[.20,0,.16], fl:[-.20,.02,-.12] },
  { t:.86, root:.10, p:[0,-.24,.03], c:[50,-34,3], ...one([.56,.98,-.12],[.62,.44,-.62],[.1,-.8,-.5],[.04,.66,.60]), look:-22, fr:[.20,0,.16], fl:[-.20,.08,.02] },
  { t:1.05, root:.24, p:[0,-.22,.03], c:[34,-22,2], ...one([.52,.90,-.02],[.60,.10,-.60],[.3,-.9,.2],[-.10,.72,.52]), look:-18, fr:[.18,0,.16], fl:[-.18,0,.40] },
  { t:1.40, root:.26, p:[0,-.10,0], c:[8,-6,0], ...one([.44,.82,.12],[.56,-.44,.60],[.2,-.8,-.5],[-.34,.84,.16]), look:0, fr:[.15,0,.16], fl:[-.17,0,.40] },
  { t:1.80, root:.26, p:[0,-.05,0], c:[0,-8,0], ...one([.42,.84,.14],[.50,-.40,.70],[.2,-.8,-.5],[-.32,.82,.14]), look:3, fr:[.15,0,.16], fl:[-.17,0,.40] }, { t:2.12, fr:[.14,.04,.36], fl:[-.17,0,.20] }, at(guard,2.40,.26,{ look:0 }) ] };

// ---------- block and parry ----------
const held=(t, root, more) => at(hold,t,root,more);
const clips={
  block:{ name:'Block, raise', total:.08, keys:[ at(guard,0,0), held(.08,0) ] }, lower:{ name:'Block, lower', total:.15, keys:[ held(0,0), at(guard,.15,0) ] },
  jolt:{ name:'Block, take a hit', total:.30, keys:[ held(0,0), { t:.03, root:-.05, p:[0,-.17,-.09], c:[-6,-9,0], g:[.20,1.10,.36], d:[-.46,.84,.06], e:[-.2,-.2,.95], hs }, { t:.13, root:-.14, p:[0,-.19,-.07], c:[-2,-8,0], g:[.20,1.08,.39], d:[-.44,.86,.14], hs }, held(.30,-.15) ] },
  joltH:{ name:'Block, take a jump attack', total:.30, keys:[ held(0,-.04,{ p:[0,-.26,-.10], c:[8,-6,0], g:[.20,1.08,.38] }), { t:.10, root:-.12, p:[0,-.33,-.08], c:[14,-6,0], g:[.20,.98,.40], fr:[.14,0,.14], fl:[-.16,.02,-.34] }, held(.30,-.15) ] },
  // The sword sweeps the blow aside with its back.
  parryL:{ name:'Parry to the left', total:.34, act:.06, keys:[ held(0,0,{ p:[0,-.13,.02], c:[6,0,0], g:[.18,1.16,.44], d:[.02,.96,.26], e:[-.8,-.1,.5] }), held(.06,0,{ p:[0,-.13,.02], c:[6,4,0], g:[.16,1.16,.46], d:[-.04,.96,.26], e:[-.8,-.1,.5] }), held(.12,.06,{ p:[-.02,-.16,.05], c:[8,32,-3], g:[-.08,1.14,.50], d:[-.52,.80,.30], e:[-.85,-.45,.2], fr:[.13,0,.30] }), held(.20,.07,{ p:[-.02,-.16,.05], c:[8,36,-3], g:[-.11,1.12,.49], d:[-.60,.75,.26], e:[-.8,-.5,.2], fr:[.13,0,.30] }), held(.34,.05) ] },
  parryR:{ name:'Parry to the right', total:.34, act:.06, keys:[ held(0,0,{ p:[0,-.13,.02], c:[6,0,0], g:[.12,1.14,.46], d:[-.34,.88,.32], e:[.8,.2,.4] }), held(.06,0,{ p:[0,-.13,.02], c:[6,-4,0], g:[.13,1.14,.47], d:[-.28,.90,.32], e:[.8,.2,.4] }), held(.12,.06,{ p:[.02,-.16,.05], c:[8,-30,3], g:[.34,1.16,.40], d:[.52,.82,.24], e:[.7,-.5,.2], fr:[.13,0,.30] }), held(.20,.07,{ p:[.02,-.16,.05], c:[8,-34,3], g:[.36,1.15,.38], d:[.62,.76,.18], e:[.7,-.6,.1], fr:[.13,0,.30] }), held(.34,.05) ] } };
addMomentum('sword',attacks,{ curve, prepare });
const lean=(t) => [t,{ g:[.31,.92,.42], d:[.06,-.98,.18], e:[0,.18,.98] }];
const patch={
  stagger:Object.fromEntries([[.38,{ g:[.46,.98,.34], d:[.40,-.72,.56] }],lean(.48),lean(.76),lean(1.06),[1.28,{ g:[.26,.98,.38], d:[.20,.20,.95] }]]), // he leans on the sword
  // He has won: he flicks the blade clean and stands with it at his side, his left hand on his belt.
  victory:{ .30:{ c:[0,-14,0], g:[.46,1.08,.30], d:[.72,.52,.46], e:[.5,-.8,.2], l:[-.26,.90,.20], look:0 }, .46:{ c:[0,-8,0], g:[.48,.78,.22], d:[.62,-.60,.50], e:[.2,-.7,-.6], l:[-.26,.90,.20] }, .64:{ c:[-2,-4,0], g:[.44,.74,.14], d:[.40,-.72,.56], e:[0,-.6,-.8], l:[-.26,.90,.20], look:-3 }, .90:{ c:[-2,-4,0], g:[.43,.74,.13], d:[.38,-.73,.56], e:[0,-.6,-.8], l:[-.26,.90,.20], look:-3 } } };
// ---------- his end ----------
// He never falls on his back, because of the standard. He goes down on his knees, holds himself up on his sword once more, and then falls forward, and the flag comes down over him.
const loose=one([.40,.84,.36],[.52,-.30,.80],[0,-.94,-.35],[-.36,.82,.40]), knees={ p:[0,-.37,.02], fr:[.15,.05,-.26], fl:[-.15,.05,-.24] }, prop=one([.22,.72,.46],[.04,-.98,.19],[0,.19,.98],[-.30,.52,.36]);
const flat=more => ({ p:[0,-.50,.06], c:[84,4,0], ...one([.46,.18,.50],[.82,.02,.57],[.57,0,-.82],[-.40,.18,.56]), look:-6, fr:[.17,.06,-.20], fl:[-.18,.06,-.26], ...more });
const falls=(t, root, c=4) => [{ t, root, ...flat({ c:[84,c,0] }) },{ t:t+.08, root, ...flat({ p:[0,-.46,.06], c:[78,c,0] }) },{ t:t+.18, root, ...flat({ c:[84,c,0] }) }];
const defeat={ name:'Defeat', total:1.10, keys:[ { t:0, root:0, p:[0,-.10,-.06], c:[-12,-10,4], ...loose, hs, look:6, fr:FR, fl:FL }, { t:.12, root:-.04, p:[0,-.18,-.06], c:[-6,-12,5], ...loose, look:-8, fr:FR, fl:FL }, { t:.32, root:0, ...knees, c:[12,-4,0], ...prop, look:-10 }, { t:.58, root:0, ...knees, p:[0,-.35,.02], c:[14,-2,0], ...prop, look:-16 }, { t:.72, root:.02, ...knees, c:[24,0,2], ...prop, look:14 }, ...falls(.92,.14).slice(0,2), { t:1.10, root:.14, ...flat() } ] };
ENDS.hatamoto={
  felled:[ { t:.50, root:.10, p:[0,-.24,.05], c:[18,4,0], ...loose, look:-14, fr:[.15,.02,.10], fl:[-.17,.03,-.16] }, { t:.68, root:.12, ...knees, c:[22,2,0], ...prop, look:-18 }, { t:.98, root:.12, ...knees, p:[0,-.34,.02], c:[12,-2,0], ...prop, look:-24 }, { t:1.16, root:.12, ...knees, c:[26,0,2], ...prop, look:16 }, ...falls(1.40,.24) ],
  slain:[ { t:.50, root:-.10, ...knees, c:[-6,-6,4], ...loose, l:[-.04,.74,.34], look:-14 }, { t:.74, root:-.12, ...knees, c:[20,-4,-2], ...prop, l:[-.04,.66,.34], look:12 }, { t:1.00, root:-.12, ...knees, p:[0,-.35,.02], c:[10,-2,0], ...prop, l:[-.04,.70,.34], look:-14 }, { t:1.18, root:-.12, ...knees, c:[26,2,0], ...prop, l:[-.04,.62,.34], look:18 }, ...falls(1.42,-.02,-6) ] };
enlist('hatamoto',{ ...clips, defeat, ...attacks, ...others, grab, hold:heave },{ guard, hold, patch });
// The first 0.15 s of a charge are the attack's that it comes out of, because nobody knows yet which of the two it will be.
for (const [from, to] of [['slash1','thrust'],['slash2','charge2'],['slash3','charge3']]) { const c=EXTRA['hatamoto_'+to]; c.keys=[...[0,.05,.10,.15].map(t => ({ look:0, ...samplePose('hatamoto_'+from,t), t })),...c.keys.filter(k => k.t>.20)]; prepare(c); }

// Between fights he walks slowly upright, the sword low at his right side, his left hand on the scabbard. relax goes from 0 (guard) to 1.
const mix=(a, b, k) => a.map((v,i) => v+(b[i]-v)*k), LOW={ g:[.42,.76,.12], d:[.26,-.44,.86], e:[0,-.88,-.44] };
const walk=(phase, vr, vf, relax=1) => { const q=walkPose(phase,vr,vf,relax), s=Math.cos(2*Math.PI*(phase-.05))*Math.max(-1,Math.min(1,vf/1.1)); q.p[1]+=(guard.p[1]-G.p[1])*(1-relax); q.c=q.c.map((v,i) => v+(guard.c[i]-G.c[i])*(1-relax)); const to={ ...LOW, g:[LOW.g[0],LOW.g[1]+.012*Math.abs(s),LOW.g[2]-.05*s] }; for (const c in to) q[c]=mix(guard[c],to[c],relax); q.l=[-.27,.90+.01*s,.20]; q.lw=1-relax; q.hs=hs; return q; };
const run=(phase, vr, vf) => { const q=runPose(phase,vr,vf), s=Math.cos(2*Math.PI*phase)*Math.max(-1,Math.min(1,vf/5)); return Object.assign(q,{ g:[.40,.90,.02-.05*s], d:[.34,.08,-.94], e:[.3,-.95,0], hs }); };
MOVE_SETS.hatamoto={ name:'Long sword', fits:['hatamoto'], guard, hold, attacks, walkPose:walk, runPose:run, sprintPose:run };

// ---------- whoever he throws ----------
// On the way over his shoulder they are limp and upside down (thrownPose). From the slam on there is a clip: flat on their back, then up over one knee, turning round to him (the rules do the turning).
const arms=(g, d, e, l) => ({ g, d, e, lw:0, hs:.18, l }), wide=arms([.66,.15,-.42],[.74,0,.67],[.67,0,-.74],[-.64,.15,-.50]), knee=arms([.40,.56,.36],[.55,-.10,.83],[0,-.99,-.12],[-.20,.50,.36]);
export const DOWN=.66; // where in the fighters' clip of defeat they lie like this, for someone the throw has killed
const RISING=[
  { t:0, p:[0,-.45,-.12], c:[-86,-4,0], ...wide, look:0, fr:[.24,.06,.12], fl:[-.26,.06,.08] }, { t:.08, p:[0,-.38,-.12], c:[-76,-4,0], ...wide, g:[.66,.24,-.36], l:[-.64,.26,-.42], fr:[.24,.20,.10], fl:[-.26,.16,.06] },
  { t:.20, p:[0,-.45,-.12], c:[-86,-4,0], ...wide, look:0, fr:[.24,.06,.10], fl:[-.27,.06,.05] }, { t:TOSS.lies-TOSS.slam, p:[0,-.445,-.12], c:[-84,-4,0], ...wide, look:8, fr:[.22,.03,.10], fl:[-.24,.03,.05] },
  { t:.55, p:[0,-.44,-.12], c:[-30,8,0], ...arms([.44,.36,-.06],[.72,-.12,.68],[0,-.98,-.18],[-.46,.16,-.36]), look:18, fr:[.18,0,.16], fl:[-.20,0,.12] },
  { t:.72, p:[0,-.36,-.06], c:[22,12,2], ...knee, l:[-.42,.12,.02], look:-6, fr:[.16,0,.20], fl:[-.18,.05,-.26] }, { t:.88, p:[0,-.22,.02], c:[24,2,0], ...knee, g:[.38,.74,.36], l:[-.22,.66,.32], look:-10, fr:[.14,0,.20], fl:[-.16,.03,-.24] },
  { t:TOSS.up-TOSS.slam, p:[0,-.08,0], c:[5,6,0], ...arms([.12,.94,.42],[.08,.40,.91],[0,-.91,.40],[-.12,.92,.34]), look:0, fr:FR, fl:FL } ];
for (const pre of ['','axe_','spear_','bare_']) { const c={ name:'Getting up after the throw', total:TOSS.up-TOSS.slam, keys:RISING.map(k => ({ root:0, ...k })) }; prepare(c); EXTRA[pre+'tossed']=c; }
// q: a pose of theirs to take the rest from. t: seconds into his clip.
export function thrownPose(q, t, from) {
  const { flip }=tossed(t,from), k=ease(t/.20), over=ease((t-.30)/.30), land=ease((t-.82)/.20), lerp=(a, b, u) => a.map((v,i) => v+(b[i]-v)*u), kick=Math.sin(t*19)*over*(1-land);
  const limp={ lw:0, p:[0,-.04,0], c:[lerp([10],[26],over)[0]*(1-land)-6*land,0,0], ...arms(lerp([.36,.92,.30],[.44,1.52,.30],over),[.52,.30,.80],[0,-.94,.35],lerp([-.34,.98,.34],[-.42,1.56,.26],over)), look:-10*over, fr:[.14,.10*over,.06-.26*over+.12*kick+.30*land], fl:[-.14,.06*over,-.04-.22*over-.12*kick+.30*land] };
  const o={ ...q }; for (const c in limp) o[c]=Array.isArray(limp[c])&&q[c]?lerp(q[c],limp[c],k):limp[c]; return { ...o, go:[0,0,.16*land], rise:0, turn:0, flip }; }
