// The Scout Sergeant's clips, with a stick in each hand: four swings, right, left, right, left, and then both sticks at once, a block with the
// sticks crossed, parries, and the fighters' reactions with his stance put in. The clips get twigs_ in front.
// Two more channels than the other weapons have: ld, where the left stick points, and le, its leading edge. The left hand is at l, and lw is always 0.
// A swing of the left stick is one of the right stick seen in a mirror. left and both tell which stick strikes.
import { REACT, FINISH, MOVE_SETS, walkPose, runPose } from '../../../definitions/moves.js';
import { NUMBERS } from '../../../definitions/numbers.js';
import { from, swing } from '../../../engines/small-enemies/key-poses.js';
import { attuned, enlist } from '../../../engines/small-enemies/small-enemy-moves.js';

// The same pose in a mirror: the hands, the feet and the turn of the body change sides.
const flip=v => [-v[0],v[1],v[2]], SWAP={ g:'l', l:'g', d:'ld', ld:'d', e:'le', le:'e', fr:'fl', fl:'fr' };
export const mirror=q => { const o={}; for (const k in q) o[SWAP[k]||k]=SWAP[k]||k==='p'?flip(q[k]):k==='c'?[q.c[0],-q.c[1],-q.c[2]]:q[k]; return o; };
const mirrored=c => ({ ...c, keys:c.keys.map(mirror) });
const R=(g,d,e) => ({ g, d, e }), L=(g,d,e) => ({ l:flip(g), ld:flip(d), le:flip(e) }); // a left hand is written down as if it were a right one

const two={ lw:0, hs:.17 }, FR=[.13,0,.20], FL=[-.15,0,-.20], feet=root => ({ fr:[FR[0],0,FR[2]+root], fl:[FL[0],0,FL[2]+root] });
// Ready like a drummer: arms hanging long at his sides and both sticks up in front, the left one a little further forward.
export const guard={ p:[0,-.07,0], c:[5,-6,0], ...R([.28,.62,.24],[-.08,.55,.83],[0,-.83,.55]), ...L([.26,.64,.30],[-.12,.55,.82],[0,-.83,.55]), ...two };
// The block: the sticks crossed in front of his face and chest, one just behind the other.
export const hold={ p:[0,-.11,-.03], c:[3,0,0], ...R([.17,.90,.46],[-.46,.88,.10],[.1,0,1]), ...L([.17,.90,.39],[-.46,.88,.12],[.1,0,1]), ...two };
const ready=(t, root) => ({ t, root, ...guard, ...feet(root) }), held=(t, root) => ({ t, root, ...hold, ...feet(root) });

// ---------- the combo ----------
// Where a stick is at the four points of a swing. The other one is on its way to UP meanwhile, so that it is wound up when this one is done: the turn of
// the body that ends one swing is the wind-up of the next.
const UP=[[.30,1.14,.08],[.22,.72,-.66],[0,.68,.74]], BACK=[[.31,1.17,.03],[.26,.60,-.76],[0,.78,.62]], ACROSS=[[-.16,.86,.34],[-.84,-.26,.47],[-.42,-.30,-.85]], LOW=[[-.18,.82,.31],[-.90,-.26,.34],[-.32,-.30,-.9]];
const blow=level => level?{ over:[[.24,1.06,.34],[.52,.24,.82],[-.75,.1,.6]], hit:[[.08,1.03,.55],[.24,.02,.97],[-.97,0,.24]], on:[[-.08,.99,.52],[-.38,-.06,.92],[-.9,-.2,-.38]], end:[[-.17,.94,.36],[-.90,-.10,.42],[-.42,-.1,-.9]] }
  :{ over:[[.23,1.17,.34],[.28,.74,.61],[-.3,-.5,.8]], hit:[[.08,1.02,.55],[.26,.10,.96],[-.75,-.6,.3]], on:[[-.07,.94,.52],[-.30,-.12,.95],[-.8,-.55,-.24]], end:ACROSS };
const first=[ ready(0,0),
  { t:.12, root:0, p:[.03,-.11,-.05], c:[1,-26,2], ...R([.27,1.02,.20],[.16,.92,-.36],[0,.37,.93]), ...L([.19,.91,.40],[-.24,.76,.60],[0,-.6,.8]) },
  { t:.26, root:0, p:[.04,-.13,-.09], c:[-3,-44,4], ...R(...UP), ...L([.14,.90,.43],[-.10,.70,.70],[0,-.7,.7]), fr:[.13,.05,.24], fl:[...FL] },
  { t:.33, root:.07, p:[.04,-.12,-.08], c:[-4,-47,4], ...R(...BACK), ...L([.13,.89,.43],[-.06,.66,.75],[0,-.75,.66]), fr:[.14,.10,.40], fl:[...FL] },
  { t:.38, root:.28, c:[4,-16,0], ...R(...blow().over), ...L([.17,.89,.38],[-.05,.78,.62],[0,-.6,.8]) },
  { t:.41, root:.38, p:[0,-.15,.04], c:[10,8,-3], ...R(...blow().hit), ...L([.23,.94,.28],[.05,.92,.38],[0,-.38,.92]), fr:[.13,0,.61], fl:[-.15,.07,.06] },
  { t:.45, root:.41, c:[13,25,-5], ...R(...blow().on), ...L([.27,1.03,.18],[.20,.98,-.05],[0,.05,1]) },
  { t:.51, root:.41, p:[-.02,-.17,.05], c:[13,37,-6], ...R(...ACROSS), ...L([.30,1.10,.10],[.20,.80,-.55],[0,.6,.8]), fr:[.13,0,.61], fl:[-.15,.07,.10] },
  { t:.55, root:.41, p:[-.02,-.17,.05], c:[12,40,-6], ...R(...LOW), ...L(...UP), fr:[.13,0,.61], fl:[-.15,.07,.12] },
  { t:.68, root:.41, c:[12,37,-5], ...R([-.18,.83,.32],[-.88,-.22,.42],[-.3,-.4,-.85]), ...L([.29,1.10,.12],[.20,.78,-.59],[0,.63,.77]), fr:[.13,0,.61], fl:[-.15,.07,.12] },
  ready(1.00,.41) ];
// The next swing with the right stick, out of the end of one with the left: that stick is across his body, this one is up, and his left foot is in front.
// was: the swing before it, as one of the right stick too, and chain: when this one takes over.
const next=(was, chain, level) => { const b=blow(level); return [ mirror(from(was,chain)),
  { t:.09, root:.01, p:[.03,-.14,.00], c:[6,-49,5], ...R(...BACK), ...L([-.12,.86,.33],[-.60,.10,.79],[-.3,-.7,.4]), fr:[.15,.09,-.18], fl:[-.13,0,.20] },
  { t:.17, root:.06, p:[.03,-.12,.02], c:[4,-46,4], ...R([.31,level?1.10:1.18,.03],level?[.44,.42,-.79]:[.28,.56,-.78],level?[-.75,0,-.66]:[0,.86,.5]), ...L([.02,.89,.35],[-.20,.66,.72],[0,-.74,.67]), fr:[.15,.11,.08], fl:[-.13,0,.20] },
  { t:.23, root:.17, c:[6,-18,1], ...R(...b.over), ...L([.13,.92,.34],[-.02,.86,.51],[0,-.5,.86]) },
  { t:.27, root:.23, p:[0,-.15,.05], c:[9,8,-2], ...R(...b.hit), ...L([.22,.96,.27],[.08,.95,.30],[0,-.3,.95]), fr:[.13,0,.43], fl:[-.14,.02,.17] },
  { t:.31, root:.24, c:[12,26,-4], ...R(...b.on), ...L([.27,1.04,.17],[.22,.97,-.08],[0,.08,1]) },
  { t:.37, root:.24, p:[-.02,-.16,.05], c:[12,37,-5], ...R(...b.end), ...L([.30,1.10,.10],[.20,.80,-.55],[0,.6,.8]), fr:[.13,0,.44], fl:[-.15,.06,.02] },
  { t:.41, root:.24, p:[-.02,-.17,.05], c:[12,40,-6], ...R(...LOW), ...L(...UP), fr:[.13,0,.44], fl:[-.15,.07,-.05] },
  { t:.55, root:.24, c:[11,36,-5], ...R([-.18,.84,.32],[-.88,-.20,.43],[-.3,-.4,-.85]), ...L([.29,1.09,.12],[.20,.79,-.58],[0,.62,.78]), fr:[.13,0,.44], fl:[-.15,.07,-.05] },
  ready(.90,.24) ]; };
const b2=next(first,.55), third=next(b2,.41,true), b4=next(third,.41,true), back=q => [...q.slice(0,-1).map(mirror),ready(.90,.24)], second=back(b2), fourth=back(b4);
// The last one: he goes up on his toes, both sticks behind his head, and brings them down together.
const both=(g,d,e) => ({ ...R(g,d,e), ...L(g,d,e) });
const drum=[ from(fourth,.41),
  { t:.16, root:.01, p:[0,-.10,0], c:[-2,-14,1], ...R([.23,1.27,.24],[.18,.90,-.40],[0,.4,.9]), ...L([.17,1.19,.35],[.02,.96,.28],[0,-.28,.96]), fr:[.14,.05,-.06], fl:[-.15,0,.22] },
  { t:.32, root:.04, p:[0,-.01,-.05], c:[-9,-2,0], ...both([.16,1.38,.24],[.10,.44,-.89],[0,.9,.44]), fr:[.14,.13,.10], fl:[-.15,0,.22] },
  { t:.42, root:.09, p:[0,.01,-.05], c:[-13,0,0], ...both([.15,1.40,.19],[.08,.26,-.96],[0,.96,.26]), fr:[.14,.19,.28], fl:[-.15,0,.22] },
  { t:.48, root:.33, c:[2,2,0], ...both([.14,1.36,.46],[.02,.88,.48],[0,-.48,.88]), fr:[.13,.06,.56] },
  { t:.51, root:.44, p:[0,-.17,.04], c:[14,4,0], ...both([.13,1.03,.56],[-.02,.22,.97],[0,-.97,.22]), fr:[.13,0,.68], fl:[-.15,.08,.18] },
  { t:.56, root:.48, c:[28,5,0], ...both([.13,.90,.57],[-.04,-.50,.86],[0,-.86,-.50]) },
  { t:.61, root:.48, p:[0,-.25,.03], c:[34,5,0], ...both([.14,.78,.50],[-.05,-.76,.65],[0,-.65,-.76]), fr:[.13,0,.68], fl:[-.15,.08,.20] },
  { t:.70, root:.48, p:[0,-.23,.03], c:[30,5,0], ...both([.14,.84,.50],[-.04,-.58,.81],[0,-.81,-.58]) }, // they bounce off the floor
  { t:.92, root:.48, p:[0,-.22,.03], c:[27,4,0], ...both([.15,.83,.49],[-.05,-.62,.78],[0,-.78,-.62]), fr:[.13,0,.68], fl:[-.15,.08,.20] },
  ready(1.35,.48) ];
const NEXT=[.27,.37,.41,.55,.90];
export const attacks=attuned('twigs','twigs',NUMBERS.sergeant,{
  slash1:swing('Right stick','High right to low left',[.41,.51,.55,.68,1.00],first,'parryL'),
  slash2:swing('Left stick','High left to low right',NEXT,second,'parryR',{ left:true }),
  slash3:swing('Right stick, level','Level, right to left',NEXT,third,'parryL',{ as:'slash1' }),
  slash4:swing('Left stick, level','Level, left to right',NEXT,fourth,'parryR',{ left:true, as:'slash2' }),
  slash5:swing('Drum roll','Both sticks straight down from overhead',[.51,.61,null,1.05,1.35],drum,'parryL',{ both:true, heavy:true, as:'slash3' }) });

// ---------- block, parry and reactions ----------
const cross=(t, root, more) => ({ ...held(t,root), ...more });
const parryL={ name:'Parry to the left', total:.34, act:.06, keys:[
  cross(0,0,{ p:[0,-.12,.02], c:[6,10,0] }),
  cross(.06,0,{ p:[0,-.12,.02], c:[6,14,0], ...L([.09,1.02,.45],[-.40,.90,.18],[.8,-.1,.5]) }),
  cross(.12,.06,{ p:[-.02,-.15,.05], c:[8,-18,-3], ...R([.22,.90,.40],[-.30,.90,.30],[0,-.3,.95]), ...L([.26,1.08,.42],[.56,.78,.27],[.75,-.55,0]), fr:[.13,0,.30] }),
  cross(.20,.07,{ p:[-.02,-.15,.05], c:[8,-22,-3], ...R([.23,.89,.38],[-.28,.90,.32],[0,-.3,.95]), ...L([.29,1.07,.39],[.66,.72,.21],[.65,-.7,0]), fr:[.13,0,.30] }), held(.34,.05) ] };
const clips={
  block:{ name:'Block, raise', total:.08, keys:[ ready(0,0), held(.08,0) ] },
  lower:{ name:'Block, lower', total:.15, keys:[ held(0,0), ready(.15,0) ] },
  jolt:{ name:'Block, take a hit', total:.30, keys:[ held(0,0),
    cross(.03,-.05,{ p:[0,-.16,-.09], c:[-6,0,0], ...R([.17,.98,.34],[-.46,.88,-.02],[.1,0,1]), ...L([.17,.98,.27],[-.46,.88,0],[.1,0,1]), ...feet(0) }),
    cross(.13,-.14,{ p:[0,-.18,-.07], c:[-3,0,0], ...R([.17,.95,.38],[-.46,.88,.04],[.1,0,1]), ...L([.17,.95,.31],[-.46,.88,.06],[.1,0,1]), ...feet(0) }), held(.30,-.15) ] },
  joltH:{ name:'Block, take a jump attack', total:.30, keys:[
    cross(0,-.04,{ p:[0,-.24,-.10], c:[8,0,0], fr:[.14,0,.20], fl:[-.16,0,-.24] }), cross(.10,-.12,{ p:[0,-.31,-.08], c:[14,0,0], ...R([.17,.90,.42],[-.48,.87,.10],[.1,0,1]), ...L([.17,.90,.35],[-.48,.87,.12],[.1,0,1]), fr:[.14,0,.14], fl:[-.16,.02,-.34] }),
    cross(.18,-.15,{ p:[0,-.27,-.07], c:[10,0,0], fr:[.13,0,.07], fl:[-.15,0,-.35] }), held(.30,-.15) ] },
  parryL, parryR:mirrored(parryL) };
// The feet of the mirrored parry stay as they are in the block.
clips.parryR.keys.forEach((k,i) => { k.fr=parryL.keys[i].fr; k.fl=parryL.keys[i].fl; });

// The fighters' own clips. Where they hold one weapon with one or both hands, his left hand does what the right one does, on its own side.
const plain=(q, own) => q.g[0]===own.g[0]&&q.g[1]===own.g[1]&&q.d[0]===own.d[0];
const START=REACT.hitL.keys[0], OFF=REACT.recoilL.keys[0];
const pair=(clip, patch={}) => ({ ...clip, keys:clip.keys.map(k => { const q={ ...k };
  if (k.g&&k.d&&plain(k,START)) { Object.assign(q,guard); if (k.look!=null) q.look=k.look; } else if (k.g&&k.d&&plain(k,OFF)) Object.assign(q,hold,{ c:k.c });
  else if (k.g) { q.l=k.lw===0&&k.l?k.l:flip(k.g); q.lw=0; q.hs=.17; if (k.d) q.ld=flip(k.d); if (k.e) q.le=flip(k.e); }
  return Object.assign(q,patch[k.t]); }) });
const patch={
  stagger:{ .38:both([.42,.88,.36],[.35,-.70,.62],[0,.6,.8]), .48:both([.30,.72,.40],[.14,-.95,.28],[0,.28,.95]), .76:both([.30,.73,.40],[.14,-.95,.28],[0,.28,.95]), 1.06:both([.30,.72,.40],[.14,-.95,.28],[0,.28,.95]), 1.28:both([.28,.90,.38],[.10,.10,.99],[0,-.99,.10]) }, // he props himself up on both
  // He has no empty hand to point with, so he points down with the left stick, and has the right one on his shoulder.
  victory:{ .30:{ ...R([.32,.98,.24],[.14,.86,-.48],[0,.5,.86]), ...L([.26,1.00,.34],[.10,.60,.79],[0,-.79,.6]) }, .46:{ ...R([.33,1.00,.20],[.12,.72,-.68],[0,.68,.73]), ...L([.22,1.02,.46],[-.02,.20,.98],[0,-.98,.2]) },
    .64:{ ...R([.32,1.00,.14],[.18,.66,-.73],[0,.73,.68]), l:[-.17,1.00,.58], ld:[.06,-.42,.90], le:[0,-.90,-.42], lw:0 }, .90:{ ...R([.32,1.00,.14],[.18,.64,-.75],[0,.75,.66]), l:[-.17,.97,.56], ld:[.06,-.55,.83], le:[0,-.83,-.55], lw:0 } } };
// Parried, the arm that struck is thrown out to its own side, while the other one covers him.
const thrown={ .09:L([.20,1.10,.40],[-.30,.85,.43],[0,-.45,.9]), .20:L([.22,1.04,.38],[-.28,.82,.50],[0,-.5,.85]), .34:L([.24,.98,.36],[-.20,.74,.64],[0,-.65,.75]), .52:L([.24,.98,.36],[-.20,.76,.62],[0,-.62,.76]), .67:L([.23,1.04,.39],[-.22,.80,.56],[0,-.57,.82]) };
for (const id in REACT) clips[id]=pair(REACT[id],id==='recoilR'?thrown:patch[id]); for (const id in FINISH) clips[id]=pair(FINISH[id],patch[id]);
{ const steps=clips.recoilR.keys; clips.recoilL={ ...mirrored(clips.recoilR), name:REACT.recoilL.name }; clips.recoilL.keys=clips.recoilL.keys.map((k,i) => ({ ...k, fr:steps[i].fr, fl:steps[i].fl, ...(i===0||i===steps.length-1?{ ...(i?guard:hold), c:steps[i].c }:{}) })); }
enlist('twigs',{ ...clips, ...attacks },{ guard, hold });

// Between fights he marches with both sticks low at his sides, each arm swinging against the leg on its side. relax goes from 0 (guard) to 1.
const mix=(a, b, k) => a.map((v,i) => v+(b[i]-v)*k), SIDE={ d:[.08,-.62,.78], e:[0,-.78,-.62] };
const arms=(q, s, k, h, w) => { const r={ ...R([.33,h,.05-w*s],SIDE.d,SIDE.e), ...L([.33,h,.05+w*s],SIDE.d,SIDE.e) }; for (const c in r) q[c]=mix(guard[c],r[c],k); q.lw=0; q.hs=.17; return q; };
const walk=(phase, vr, vf, relax=1) => { const q=walkPose(phase,vr,vf,relax), s=Math.cos(2*Math.PI*(phase-.05))*Math.max(-1,Math.min(1,vf/1.1));
  q.p[1]+=(guard.p[1]+.06)*(1-relax); q.c=q.c.map((v,i) => v+(guard.c[i]-[4,8,0][i])*(1-relax)); return arms(q,s,relax,.70,.13); };
const run=(phase, vr, vf) => { const q=runPose(phase,vr,vf), s=Math.cos(2*Math.PI*phase)*Math.max(-1,Math.min(1,vf/5)); return arms(q,s,1,.84,.20); };
MOVE_SETS.twigs={ name:'Two sticks', fits:['twigs'], guard, hold, attacks, walkPose:walk, runPose:run, sprintPose:run };
