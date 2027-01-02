// The Depraved Scout's clips: a hunched stance, five flailing swings with one hand, and the fall at the end of them. Same format and tools as the
// other small enemies' (small-enemy-moves.js); the clips get splinter_ in front. He has no block and no parry, so there are none here.
import { G, HOLD, curve, prepare, walkPose, runPose, sprintPose, MOVE_SETS } from '../../../definitions/moves.js';
import { NUMBERS } from '../../../definitions/numbers.js';
import { swing } from '../../../engines/small-enemies/key-poses.js';
import { attuned, enlist } from '../../../engines/small-enemies/small-enemy-moves.js';

// Bent forward, the stick trailing low in one hand, the other hand clawing at the air.
export const guard={ p:[0,-.15,-.03], c:[27,-16,-5], g:[.38,.62,.26], d:[.42,-.14,.90], e:[.2,-.9,-.3], hs:.17, lw:0, l:[-.34,.98,.40], look:-20 };
const FR=[.16,0,.20], FL=[-.17,0,-.20], ready=(t, root) => ({ t, root, ...guard, fr:[FR[0],0,FR[2]+root], fl:[FL[0],0,FL[2]+root] });
const from=(keys, t) => { const k=keys.find(x => x.t===t); return { ...k, t:0, root:0, fr:[k.fr[0],k.fr[1],k.fr[2]-k.root], fl:[k.fl[0],k.fl[1],k.fl[2]-k.root] }; };

// Where a swing passes in front of him, and where it ends up. The body is thrown after the stick every time.
const flail=[ ready(0,0),
  { t:.14, root:0, p:[.05,-.15,-.10], c:[4,-46,8], g:[.46,1.16,-.02], d:[.60,.42,-.68], e:[-.3,.8,.5], lw:0, l:[-.30,1.22,.44], look:-10 },
  { t:.24, root:.04, p:[.06,-.12,-.12], c:[-6,-62,10], g:[.44,1.38,-.14], d:[.42,.52,-.74], e:[-.2,.8,.5], lw:0, l:[-.26,1.26,.46], fr:[.16,.12,.36], fl:[-.17,0,-.20], look:-4 },
  { t:.30, root:.28, p:[.03,-.13,-.02], c:[8,-26,2], g:[.42,1.26,.30], d:[.76,.36,.54], e:[-.6,.1,.8], lw:0, l:[-.40,1.18,.24], fr:[.16,.08,.60], look:-10 },
  { t:.36, root:.46, p:[0,-.19,.06], c:[19,8,-6], g:[.10,1.08,.57], d:[.10,.06,.99], e:[-1,0,.1], lw:0, l:[-.52,1.10,-.04], fr:[.16,0,.72], fl:[-.17,.05,.02], look:-16 },
  { t:.41, root:.50, p:[-.04,-.21,.07], c:[23,38,-12], g:[-.24,.96,.44], d:[-.76,-.08,.64], e:[-.6,0,-.7], lw:0, l:[-.54,1.02,-.20] },
  { t:.45, root:.50, p:[-.05,-.21,.06], c:[23,54,-14], g:[-.36,.94,.24], d:[-.97,-.06,.02], e:[0,0,-1], lw:0, l:[-.50,.98,-.30], fr:[.16,0,.72], fl:[-.17,.07,.10], look:-14 },
  { t:.49, root:.50, p:[-.05,-.20,.05], c:[21,60,-14], g:[-.39,.98,.14], d:[-.88,.08,-.46], e:[.4,0,-.9], lw:0, l:[-.48,.96,-.32], fr:[.16,0,.72], fl:[-.17,.07,.14], look:-12 },
  ready(1.0,.50) ];
const swipe=[ from(flail,.49),
  { t:.06, root:.05, p:[-.04,-.17,.04], c:[16,62,-10], g:[-.38,1.04,.14], d:[-.80,.16,-.56], e:[-.5,0,.8], lw:0, l:[-.50,1.06,-.24], fl:[-.17,.12,.10], look:-10 },
  { t:.12, root:.24, p:[-.01,-.17,.05], c:[15,30,-2], g:[-.26,1.12,.44], d:[-.74,.14,.66], e:[.7,0,.7], lw:0, l:[-.52,1.14,-.06], fl:[-.17,.08,.40] },
  { t:.17, root:.36, p:[.02,-.19,.06], c:[14,-2,6], g:[.06,1.14,.58], d:[-.02,.10,.99], e:[1,0,0], lw:0, l:[-.50,1.16,.10], fr:[.16,0,.22], fl:[-.17,0,.62], look:-14 },
  { t:.22, root:.40, p:[.04,-.20,.05], c:[14,-34,11], g:[.42,1.16,.38], d:[.82,.18,.54], e:[.5,0,-.8], lw:0, l:[-.42,1.16,.28] },
  { t:.26, root:.40, p:[.05,-.19,.04], c:[12,-52,13], g:[.54,1.20,.12], d:[.93,.28,-.22], e:[-.2,0,-1], lw:0, l:[-.34,1.14,.38], fr:[.16,.05,.24], fl:[-.17,0,.62], look:-12 },
  { t:.30, root:.40, p:[.05,-.17,.02], c:[8,-60,13], g:[.52,1.30,-.04], d:[.68,.48,-.56], e:[-.6,.2,-.7], lw:0, l:[-.30,1.14,.42], fr:[.16,.10,.30], fl:[-.17,0,.62], look:-8 },
  ready(.80,.40) ];
const hack=[ from(swipe,.30),
  { t:.06, root:.05, p:[.04,-.10,-.02], c:[-6,-44,9], g:[.36,1.52,-.02], d:[.36,.62,-.70], e:[-.1,.8,.6], lw:0, l:[-.34,1.24,.36], fr:[.16,.15,.24], look:-2 },
  { t:.12, root:.26, p:[.02,-.12,.02], c:[4,-16,2], g:[.22,1.46,.36], d:[.16,.80,.58], e:[-.2,-.6,.8], lw:0, l:[-.46,1.18,.18], fr:[.16,.10,.52], look:-10 },
  { t:.17, root:.38, p:[0,-.20,.07], c:[24,10,-6], g:[.06,1.06,.58], d:[-.04,.02,1], e:[-.2,-1,0], lw:0, l:[-.54,1.12,-.04], fr:[.16,0,.70], fl:[-.17,.04,.10], look:-18 },
  { t:.21, root:.42, p:[-.02,-.25,.08], c:[34,28,-10], g:[-.14,.80,.48], d:[-.36,-.56,.74], e:[-.4,-.8,-.4], lw:0, l:[-.56,1.00,-.18] },
  { t:.25, root:.42, p:[-.03,-.27,.07], c:[37,42,-13], g:[-.30,.70,.28], d:[-.74,-.40,.30], e:[-.4,-.5,-.7], lw:0, l:[-.52,.92,-.28], fr:[.16,0,.70], fl:[-.17,.07,.16], look:-20 },
  { t:.29, root:.42, p:[-.04,-.25,.06], c:[34,50,-13], g:[-.38,.74,.14], d:[-.86,-.22,-.36], e:[-.2,-.4,-.9], lw:0, l:[-.50,.90,-.30], fr:[.16,0,.70], fl:[-.17,.09,.22], look:-20 },
  ready(.80,.42) ];
const rake=[ from(hack,.29),
  { t:.07, root:.06, p:[-.03,-.22,.03], c:[30,58,-10], g:[-.36,.80,.12], d:[-.70,-.34,-.56], e:[-.6,.2,.7], lw:0, l:[-.48,1.00,-.26], fl:[-.17,.13,.20], look:-18 },
  { t:.14, root:.28, p:[0,-.18,.05], c:[20,26,-2], g:[-.22,.92,.46], d:[-.62,-.10,.76], e:[.6,.4,.6], lw:0, l:[-.52,1.12,-.06], fl:[-.17,.09,.52], look:-16 },
  { t:.19, root:.40, p:[.02,-.15,.06], c:[12,-4,6], g:[.06,1.10,.58], d:[0,.12,.99], e:[.7,.7,0], lw:0, l:[-.50,1.14,.12], fr:[.16,0,.18], fl:[-.17,0,.70], look:-12 },
  { t:.23, root:.44, p:[.04,-.10,.04], c:[2,-30,11], g:[.36,1.34,.40], d:[.58,.60,.56], e:[.5,.5,-.7], lw:0, l:[-.42,1.12,.28] },
  { t:.27, root:.44, p:[.05,-.06,.01], c:[-6,-46,13], g:[.46,1.50,.10], d:[.62,.74,-.26], e:[0,.4,-.9], lw:0, l:[-.34,1.10,.38], fr:[.16,.05,.20], fl:[-.17,0,.70], look:-4 },
  { t:.31, root:.44, p:[.05,-.05,-.02], c:[-10,-48,12], g:[.42,1.54,-.04], d:[.44,.60,-.67], e:[0,.7,-.7], lw:0, l:[-.30,1.12,.42], fr:[.16,.10,.26], fl:[-.17,0,.70], look:0 },
  ready(.80,.44) ];
// The last one: he throws himself after a blow with both hands, and there is nothing left to stop him. From .46 on he only falls. go, turn, flip and
// rise tumble the whole body as in a roll, and here go is really drawn (falls in depraved.js), so that he lies round the spot the rules have him at.
const on={ go:[0,0,0], turn:0, flip:0, rise:0 }, own=(t, root, pose, tumble={}) => { const { fr, fl, ...rest }=pose; return { t, root, ...rest, fr:[fr[0],fr[1],fr[2]+root], fl:[fl[0],fl[1],fl[2]+root], ...on, ...tumble }; };
const flat={ p:[0,-.02,0], c:[2,6,4], g:[.46,1.42,.13], d:[.90,.42,.06], e:[0,0,-1], hs:.17, lw:0, l:[-.40,1.50,.13], fr:[.18,.03,0], fl:[-.22,.04,-.02], look:-10 };
const down={ go:[.02,0,-.80], turn:8, flip:90, rise:-.30 };
const lunge=[ { ...from(rake,.31), ...on },
  { t:.12, root:.02, p:[.02,-.16,-.08], c:[-10,-22,4], g:[.14,1.56,-.02], d:[.10,.34,-.93], e:[0,.93,.34], lw:1, hs:.17, l:[-.1,1.1,.42], fr:[.16,0,-.18], fl:[-.17,0,.26], look:0 },
  { t:.22, root:.10, p:[0,-.10,-.08], c:[-16,-4,0], g:[.03,1.60,-.04], d:[.01,.16,-.98], e:[0,.98,.16], lw:1, hs:.17, l:[-.1,1.1,.42], fr:[.16,.16,.06], fl:[-.17,0,.26], look:4 },
  { t:.31, root:.54, p:[0,.04,.02], c:[0,2,0], g:[.02,1.60,.40], d:[0,.88,.47], e:[0,-.47,.88], lw:1, hs:.17, fr:[.16,.26,.74], fl:[-.17,.14,.40], look:-6 },
  { t:.36, root:.80, p:[0,-.14,.08], c:[24,4,0], g:[0,1.10,.62], d:[0,.12,.99], e:[0,-.99,.12], lw:1, hs:.17, fr:[.16,.02,1.02], fl:[-.17,.14,.66], look:-14 },
  { t:.41, root:.92, p:[0,-.25,.10], c:[42,6,0], g:[0,.78,.56], d:[0,-.56,.83], e:[0,-.83,-.56], lw:1, hs:.17, l:[-.1,1.1,.42], fr:[.16,0,1.14], fl:[-.17,.10,.86], look:-22 },
  { t:.46, root:.96, p:[0,-.26,.10], c:[46,8,0], g:[.04,.74,.50], d:[.06,-.62,.78], e:[0,-.78,-.62], lw:1, hs:.17, l:[-.1,1.1,.42], fr:[.16,0,1.14], fl:[-.17,.12,.98], look:-24, ...on },
  // two steps that never quite catch him, arms going round
  own(.60,1.16,{ p:[.04,-.16,.12], c:[34,-14,14], g:[.52,1.18,.34], d:[.80,.52,.30], e:[0,-.5,.8], lw:0, l:[-.58,1.20,.30], fr:[.12,0,-.10], fl:[.06,.14,.24], look:-24 }),
  own(.74,1.36,{ p:[-.05,-.18,.14], c:[44,16,-16], g:[.56,1.30,.02], d:[.62,.70,-.34], e:[0,-.4,-.9], lw:0, l:[-.60,1.34,.12], fr:[.06,.10,-.36], fl:[.10,0,.08], look:-28 },{ flip:4 }),
  own(.86,1.62,{ p:[0,-.12,.06], c:[30,8,-6], g:[.50,1.34,.30], d:[.84,.50,.20], e:[0,-.3,.9], lw:0, l:[-.48,1.38,.40], fr:[.16,.06,-.12], fl:[-.10,.04,-.10], look:-26 },{ go:[0,0,-.24], flip:42, rise:-.06, turn:3 }),
  own(.98,1.86,{ ...flat, look:-20 },{ ...down, go:[.02,0,-.76] }),
  own(1.06,1.90,{ ...flat, fr:[.18,.03,-.10], fl:[-.22,.12,-.30], look:-2 },{ ...down, flip:86, rise:-.24 }), // he bounces, legs up
  own(1.17,1.90,flat,down),
  own(1.40,1.90,{ ...flat, fl:[-.22,.14,-.32], look:-6 },down), // one leg kicks
  own(1.56,1.90,{ ...flat, c:[2,-4,-4], look:-16 },down),
  own(1.72,1.90,{ ...flat, g:[.40,1.24,.16], l:[-.36,1.26,.16], d:[.94,.30,.10], look:-20 },down),
  // up on his hands and knees, and up again, shaking
  own(1.94,1.90,{ p:[0,-.20,-.10], c:[24,4,4], g:[.30,1.02,.52], d:[.96,.20,.10], e:[0,0,-1], hs:.17, lw:0, l:[-.28,1.02,.54], fr:[.16,.10,-.02], fl:[-.17,.10,-.06], look:-24 },{ go:[0,0,-.46], turn:3, flip:46, rise:-.10 }),
  own(2.14,1.90,{ p:[0,-.34,-.06], c:[46,-10,6], g:[.36,.62,.40], d:[.60,-.46,.64], e:[0,-.8,-.5], hs:.17, lw:0, l:[-.24,.56,.44], fr:[.16,0,.14], fl:[-.17,.05,-.24], look:-20 }),
  own(2.30,1.90,{ p:[.02,-.24,-.04], c:[36,-20,-8], g:[.38,.72,.26], d:[.46,-.40,.78], e:[.1,-.9,-.4], hs:.17, lw:0, l:[-.34,.84,.36], fr:[.16,0,.18], fl:[-.17,0,-.20], look:-24 }),
  { ...ready(2.50,1.90), ...on } ];

const drawn={ from:.46, slam:.98, up:2.14 }; // seconds into the last blow: he loses his feet, hits the floor, and is off it again
const attacks=attuned('splinter','splinter',NUMBERS.depraved,{
  slash1:swing('Flail','High right to low left',[.36,.45,.49,.62,1.0],flail,'parryL'),
  slash2:swing('Swipe','Back again, left to right',[.17,.26,.30,.45,.80],swipe,'parryR'),
  slash3:swing('Hack','Down from the right shoulder',[.17,.25,.29,.45,.80],hack,'parryL',{ as:'slash1' }),
  slash4:swing('Rake','Low left to high right',[.19,.27,.31,.45,.80],rake,'parryR',{ as:'slash2' }),
  slash5:swing('Last blow, and the fall','Straight down with both hands',[.36,.46,null,2.40,2.50],lunge,'parryL',{ as:'slash3', heavy:true }) },true);
export const FALL=Object.fromEntries(Object.entries(drawn).map(([k,t]) => [k,+(t+attacks.slash5.end-drawn.from).toFixed(4)])); // the fall goes on from the end of the blow, whenever that is

const still={ ...flat, root:0, ...down };
const clips={
  // Beaten while he lies there: he lifts his head once more, and that is all.
  slump:{ name:'Beaten on the floor', total:1.10, keys:[ { t:0, ...still }, { t:.12, ...still, c:[-8,10,0], look:-24, fl:[-.22,.16,-.34] }, { t:.34, ...still, look:4 }, { t:1.10, ...still, look:4 } ] },
  // Nobody left to hit: he sways and stares.
  victory:{ name:'Victory', total:.90, keys:[ { ...ready(0,0) },
    { t:.34, root:0, p:[-.03,-.10,-.02], c:[6,10,8], g:[.40,.82,.06], d:[.30,-.62,.72], e:[0,-.7,-.7], lw:0, l:[-.40,.84,.08], look:-26, fr:[.16,0,.10], fl:[-.17,0,-.12] },
    { t:.64, root:0, p:[.03,-.11,-.02], c:[8,-8,-9], g:[.40,.80,.06], d:[.30,-.66,.68], e:[0,-.7,-.7], lw:0, l:[-.40,.82,.08], look:-24, fr:[.16,0,.10], fl:[-.17,0,-.12] },
    { t:.90, root:0, p:[0,-.12,-.02], c:[12,0,6], g:[.40,.80,.06], d:[.30,-.66,.68], e:[0,-.7,-.7], lw:0, l:[-.40,.82,.08], look:-26, fr:[.16,0,.10], fl:[-.17,0,-.12] }] } };
// His stagger: he leans on what is left of the stick.
const patch={ stagger:{ .38:{ g:[.46,.90,.34], d:[.40,-.62,.67] }, .48:{ g:[.32,.80,.42], d:[.10,-.92,.36] }, .76:{ g:[.32,.81,.42], d:[.10,-.92,.36] }, 1.06:{ g:[.32,.80,.42], d:[.10,-.92,.36] }, 1.28:{ g:[.36,.84,.32], d:[.40,-.30,.86] } } };
for (const id in attacks) prepare(attacks[id]);
enlist('splinter',{ ...clips, ...attacks },{ guard, hold:guard, patch });

// Until he notices somebody he is only tired: he hangs forward, arms dangling, the stick's end just off the floor, breathes slowly, and drags his feet when he
// walks. Then he shuffles bent over, jerking as he goes, and runs with the stick dragging behind and one arm stretched out at you. relax goes from 0 (on guard)
// to 1 (tired). time is only for what moves while he stands. Whatever belongs to a step fades out with it, or he would freeze halfway through a twitch.
const mix=(a, b, k) => a.map((v,i) => v+(b[i]-v)*k), TAU=Math.PI*2;
const walk=(phase, vr, vf, relax=1, time=0) => { const q=walkPose(phase,vr,vf,relax), go=Math.min(1,Math.hypot(vr,vf)/.8), s=Math.sin(TAU*phase)*go, swing=Math.cos(TAU*(phase-.12))*Math.max(-1,Math.min(1,vf/1.1)), jerk=Math.max(0,Math.sin(TAU*phase*2+.6))**4*go, g=guard;
  const air=Math.sin(time*1.7), lean=Math.sin(time*.55)*(1-go), drag=v => [v[0]*(1+.35*relax*(1-go)),v[1]*(1-.45*relax),v[2]]; // one breath takes 3.7 s; now and then he shifts his weight
  const wild={ p:[q.p[0],q.p[1]*.5+g.p[1]-.02*jerk,g.p[2]], c:[g.c[0]+3*s+5*jerk,g.c[1]+7*s,g.c[2]+6*s], g:g.g, d:g.d, e:g.e, l:g.l, look:g.look-8*jerk };
  const tired={ p:[.014*s+.022*lean,q.p[1]-.035+.004*air,.035], c:[29-1.8*air+2*go,-5*swing+3*lean,3.5*s+2.5*lean], g:[.25+.02*lean,.455+.008*air,.24-.05*swing], d:[.20,-.40,.89], e:[0,-.91,-.41], l:[-.23+.02*lean,.415+.008*air,.23+.09*swing], look:4+1.5*air+2*Math.abs(s) };
  for (const k of ['p','c','g','d','e','l']) q[k]=mix(wild[k],tired[k],relax); return Object.assign(q,{ look:wild.look+(tired.look-wild.look)*relax, lw:0, hs:g.hs, fr:drag(q.fr), fl:drag(q.fl) }); };
const rush=f => (phase, vr, vf) => { const q=f(phase,vr,vf), s=Math.sin(TAU*phase); return Object.assign(q,{ c:[Math.max(30,q.c[0]+8),q.c[1]+10*s,9*s], g:[.50,.92+.05*s,-.16], d:[.52,-.24,-.82], e:[0,-.9,.3], lw:0, l:[-.24+.08*s,1.18+.08*s,.54], hs:guard.hs, look:-30 }); };
MOVE_SETS.splinter={ name:'Broken stick', fits:['splinter'], guard, hold:guard, attacks, walkPose:walk, runPose:rush(runPose), sprintPose:rush(sprintPose) };
