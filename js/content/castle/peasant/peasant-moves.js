// The Peasant's clips with his hoe: a sweep, a tired backhand, and the blow with which he breaks the ground, after which the hoe is stuck and he has to tug it out. A block
// he ducks away behind, two parries, and the fighters' own reactions with his stance put in. Same format, bones and tools as the other small enemies' (small-enemy-moves.js); the clips get
// peasant_ in front. Asked for by Clarence, who wants him like the Scout, so the blows come at the Scout's moments.
import { G, MOVE_SETS, walkPose, curve, prepare, addMomentum } from '../../../definitions/moves.js';
import { NUMBERS } from '../../../definitions/numbers.js';
import { swing } from '../../../engines/small-enemies/key-poses.js';
import { enlist, wield } from '../../../engines/small-enemies/small-enemy-moves.js';

const two={ lw:1, l:[-.1,1.1,.42] }, FR=[.13,0,.20], FL=[-.15,0,-.20], TAU=Math.PI*2;
const at=(pose, t, root, more) => ({ t, root, ...two, ...pose, fr:[FR[0],0,FR[2]+root], fl:[FL[0],0,FL[2]+root], ...more });
const from=(keys, t) => { const k=keys.find(x => x.t===t); return { ...two, ...k, t:0, root:0, fr:[k.fr[0],k.fr[1],k.fr[2]-k.root], fl:[k.fl[0],k.fl[1],k.fl[2]-k.root] }; };
const mix=(a, b, k) => a.map((v,i) => v+(b[i]-v)*k);

// Ready: bent over, the hoe held out in front of him to keep you away. The block holds the shaft across in front of his face, and he shrinks behind it.
export const guard={ p:[0,-.10,-.02], c:[15,-18,0], g:[.14,.62,.44], d:[-.10,.36,.93], e:[0,-.93,.36], hs:.30, look:-6 };
export const hold={ p:[0,-.17,-.07], c:[10,-6,0], g:[.25,1.02,.42], d:[.93,.33,.10], e:[-.1,-.02,.99], hs:.46, look:6 };

// ---------- the combo ----------
// As he has done all his life: up over the head, and down into the ground. It sticks, and he hangs on it for a moment before he jerks it free.
const till=[ {},
  { t:.18, root:0, p:[0,-.13,0], c:[4,-20,2], g:[.21,1.34,.30], d:[.44,.80,-.41], e:[0,.46,.89], hs:.26, fr:[.13,.04,-.06], fl:[-.16,0,.14] },
  { t:.36, root:.03, p:[0,-.03,-.05], c:[-8,-4,0], g:[.05,1.52,.20], d:[.03,.46,-.89], e:[0,.89,.46], fr:[.14,.10,.10], fl:[-.16,0,.14] },
  { t:.46, root:.08, p:[0,0,-.06], c:[-13,-2,0], g:[.02,1.55,.14], d:[.01,.24,-.97], e:[0,.97,.24], fr:[.14,.16,.26], fl:[-.16,0,.14] },
  { t:.52, root:.36, c:[4,2,0], g:[.02,1.47,.46], d:[0,.86,.51], e:[0,-.51,.86], fr:[.13,.06,.58] },
  { t:.55, root:.48, p:[0,-.18,.04], c:[17,6,0], g:[0,1.12,.55], d:[0,.22,.98], e:[0,-.98,.22], fr:[.13,0,.72], fl:[-.16,.06,.18] },
  { t:.60, root:.52, c:[31,8,0], g:[0,.88,.56], d:[0,-.44,.90], e:[0,-.90,-.44] },
  { t:.65, root:.52, p:[0,-.27,.03], c:[38,8,0], g:[0,.74,.48], d:[0,-.58,.81], e:[0,-.81,-.58], fr:[.13,0,.72], fl:[-.16,.06,.22] },
  { t:.84, root:.52, p:[0,-.27,.02], c:[37,8,0], g:[0,.74,.47], d:[0,-.58,.81], e:[0,-.81,-.58], look:12, fr:[.13,0,.72], fl:[-.16,.06,.22] },
  { t:.98, root:.52, p:[0,-.29,-.05], c:[30,6,0], g:[0,.75,.45], d:[0,-.59,.81], e:[0,-.81,-.59], look:-4, fr:[.13,0,.72], fl:[-.16,.02,.18] },  // he leans back against it
  { t:1.08, root:.52, p:[0,-.20,-.06], c:[14,0,2], g:[.06,.94,.40], d:[.02,-.10,.99], e:[0,-.99,-.10], look:-8, fr:[.13,0,.72], fl:[-.16,.02,.18], ...two, hs:.28 }, at(guard,1.42,.52) ];
// The first two are the blows of every club, with his hands as far apart as he always has them.
export const attacks=wield('peasant','hoe',NUMBERS.peasant,{ guard, own:{ slash3:swing('Break the ground','Straight down from overhead, and it sticks',[.55,.65,null,1.12,1.42],till,'parryL',{ heavy:true }) }, hand:k => k.hs?{ ...k, hs:.26 }:k }); addMomentum('sword',attacks,{ curve, prepare });

// ---------- block and parry ----------
const give=(t, root, dy, dz, lean, more) => at({ ...hold, p:[hold.p[0],hold.p[1]+dy,hold.p[2]+dz], c:[hold.c[0]+lean,hold.c[1],0], g:[hold.g[0],hold.g[1]+dy*.9,hold.g[2]+dz] },t,root,{ fr:FR, fl:FL, ...more }), step={ fr:[FR[0],0,.30], fl:FL };
// He shoves the shaft to one side, upright, with both hands.
const shove=(name, a, b) => ({ name, total:.34, act:.06, keys:[ at({ ...hold, ...a[0] },0,0), at({ ...hold, ...a[1] },.06,0), at({ ...hold, p:[0,-.18,.04], ...b[0] },.12,.06,step), at({ ...hold, p:[0,-.18,.04], ...b[1] },.20,.07,step), at(hold,.34,.05) ] });
const clips={ ...attacks,
  block:{ name:'Block, raise', total:.08, keys:[ at(guard,0,0), at(hold,.08,0) ] }, lower:{ name:'Block, lower', total:.15, keys:[ at(hold,0,0), at(guard,.15,0) ] },
  jolt:{ name:'Block, take a hit', total:.30, keys:[ at(hold,0,0), give(.03,-.05,-.05,-.06,-9), give(.13,-.14,-.08,-.04,-4), at(hold,.30,-.15) ] },
  joltH:{ name:'Block, take a jump attack', total:.30, keys:[ give(0,-.04,-.12,-.06,6,{ fl:[FL[0],0,-.24] }), give(.10,-.12,-.20,-.04,12,{ fr:[FR[0],0,.14], fl:[FL[0],.02,-.34] }), give(.18,-.15,-.15,-.03,8,{ fr:[FR[0],0,.07], fl:[FL[0],0,-.35] }), at(hold,.30,-.15) ] },
  parryL:shove('Parry to the left',[{ c:[10,2,0], g:[.20,1.22,.42], d:[.62,.76,.18], e:[-.7,.5,.5] },{ c:[10,6,0], g:[.16,1.22,.44], d:[.48,.85,.20], e:[-.8,.4,.45] }],[{ c:[12,36,-3], g:[-.08,1.22,.48], d:[-.36,.90,.26], e:[-.9,-.4,.2] },{ c:[12,40,-3], g:[-.11,1.21,.46], d:[-.44,.86,.24], e:[-.86,-.46,.2] }]),
  parryR:shove('Parry to the right',[{ c:[10,-8,0], g:[.24,1.20,.42], d:[.80,.58,.16], e:[.5,-.7,.5] },{ c:[10,-12,0], g:[.26,1.20,.43], d:[.76,.62,.18], e:[.6,-.7,.4] }],[{ c:[12,-34,3], g:[.37,1.18,.34], d:[.84,.50,.20], e:[.5,-.84,0] },{ c:[12,-38,3], g:[.39,1.17,.31], d:[.86,.48,.14], e:[.48,-.87,0] }]) };

// On one knee he holds himself up by his hoe. He doesn't cheer when he has won: he sets the hoe down, leans on it and wipes his forehead.
const lean={ g:[.30,.94,.34], d:[.04,-.99,.10], e:[0,.10,.99], hs:.24 }, patch={
  stagger:{ .38:{ g:[.44,.94,.36], d:[.36,-.66,.66] }, .48:{ g:[.30,.84,.42], d:[.08,-.94,.33] }, .76:{ g:[.30,.85,.42], d:[.08,-.94,.33] }, 1.06:{ g:[.30,.84,.42], d:[.08,-.94,.33] }, 1.28:{ g:[.24,.92,.38], d:[.0,.10,.99] } },
  victory:{ .30:{ ...lean, p:[.02,-.05,0], c:[12,-6,0], lw:0, l:[-.24,1.14,.36], look:4 }, .46:{ ...lean, p:[.03,-.06,.01], c:[13,-8,-4], lw:0, l:[-.14,1.45,.36], look:-4 }, .64:{ ...lean, p:[.03,-.06,.01], c:[13,-9,-4], lw:0, l:[.02,1.47,.37], look:0 }, .90:{ ...lean, p:[.04,-.07,.02], c:[17,-8,-5], lw:0, l:[-.28,.84,.18], look:6 } } };
enlist('peasant',clips,{ guard, hold, patch });

// Between fights he trudges home from the field: bent forwards, the hoe over his shoulder, one arm hanging, feet hardly off the ground. relax goes from 0 (guard) to 1.
const drag=(v, k) => [v[0],v[1]*(1-.45*k),v[2]], CARRY={ g:[.27,.96,.27], d:[.08,.74,-.67], e:[-.1,.67,.74] };
const walk=(phase, vr, vf, relax=1, time=0) => { const q=walkPose(phase,vr,vf,relax), go=Math.min(1,Math.hypot(vr,vf)/.8), s=Math.cos(TAU*(phase-.05))*Math.max(-1,Math.min(1,vf/1.1)), air=Math.sin(time*1.5);
  q.p[1]+=(guard.p[1]-G.p[1])*(1-relax)-.05*relax; const own=[guard.c[0]+(q.c[0]-G.c[0]),guard.c[1]+(q.c[1]-G.c[1]),q.c[2]]; q.c=mix(own,[19-1.4*air+1.5*go,q.c[1]*.7-4,q.c[2]+2.5*Math.sin(TAU*phase)*go],relax);
  q.g=mix(guard.g,[CARRY.g[0],CARRY.g[1]+.012*s+.004*air,CARRY.g[2]],relax); q.d=mix(guard.d,CARRY.d,relax); q.e=mix(guard.e,CARRY.e,relax); q.hs=guard.hs; q.look=guard.look+(7+1.2*air-guard.look)*relax;
  // his left hand lets go of the hoe once he is at ease
  const grip=guard.g.map((v,i) => v-guard.d[i]*guard.hs); q.lw=relax>.02?0:1; q.l=mix(grip,[-.33,.53,.18-.10*s],relax); q.fr=drag(q.fr,relax); q.fl=drag(q.fl,relax); return q; };
MOVE_SETS.peasant={ name:'Hoe', fits:['peasant'], guard, hold, attacks, walkPose:walk, runPose:walk, sprintPose:walk, walks:true }; // walks: he never runs, so the view never shows it
