// The Scout's clips with his stick: three swings, a block with the stick held across, parries, and the fighters' own reactions with his stance put in.
// Same format, bones and tools as the fighters' weapons in moves.js; the clips get stick_ in front. He has no other attacks, so there are none here.
import { G, MOVE_SETS, walkPose, runPose, curve, prepare, addMomentum } from '../../../definitions/moves.js';
import { NUMBERS } from '../../../definitions/numbers.js';
import { CLASSES } from '../../../definitions/weapon-classes.js';
import { at } from '../../../engines/small-enemies/key-poses.js';
import { enlist, wield } from '../../../engines/small-enemies/small-enemy-moves.js';

// Ready like a batter: the stick up beside the right shoulder. The block holds it across the body with the hands far apart.
const guard=CLASSES.stick.rest.guard;
const hold=CLASSES.stick.rest.block;
const ready=(t, root) => at(guard,t,root), held=(t, root) => at(hold,t,root);

const attacks=wield('stick','stick',NUMBERS.scout,{ guard });
addMomentum('sword',attacks,{ curve, prepare });

const clips={
  block:{ name:'Block, raise', total:.08, keys:[ ready(0,0), held(.08,0) ] },
  lower:{ name:'Block, lower', total:.15, keys:[ held(0,0), ready(.15,0) ] },
  jolt:{ name:'Block, take a hit', total:.30, keys:[ held(0,0),
    { t:.03, root:-.05, p:[0,-.15,-.09], c:[-6,-8,0], g:[.18,1.24,.31], d:[.76,.64,.06], e:[-.1,-.1,1], hs:.42 },
    { t:.13, root:-.14, p:[0,-.17,-.07], c:[-3,-7,0], g:[.18,1.22,.34], d:[.75,.65,.10] }, held(.30,-.15) ] },
  joltH:{ name:'Block, take a jump attack', total:.30, keys:[
    { ...held(0,-.04), p:[0,-.24,-.10], c:[8,-6,0], g:[.18,1.20,.34], fr:[.14,0,.20], fl:[-.16,0,-.24] },
    { t:.10, root:-.12, p:[0,-.31,-.08], c:[14,-6,0], g:[.18,1.10,.36], fr:[.14,0,.14], fl:[-.16,.02,-.34] },
    { t:.18, root:-.15, p:[0,-.27,-.07], c:[10,-6,0], g:[.18,1.14,.37], fr:[.13,0,.07], fl:[-.15,0,-.35] }, held(.30,-.15) ] },
  // The stick is snapped to one side with both hands, like a door.
  parryL:{ name:'Parry to the left', total:.34, act:.06, keys:[
    { ...held(0,0), p:[0,-.12,.02], c:[6,8,0], g:[.08,1.30,.44], d:[.34,.90,.28], e:[-.8,-.1,.5] },
    { ...held(.06,0), p:[0,-.12,.02], c:[6,12,0], g:[.07,1.30,.46], d:[.30,.91,.28], e:[-.8,-.1,.5] },
    { t:.12, root:.06, p:[-.02,-.15,.05], c:[8,38,-3], g:[-.12,1.30,.48], d:[-.34,.90,.28], e:[-.9,-.3,.2], fr:[.13,0,.30] },
    { t:.20, root:.07, p:[-.02,-.15,.05], c:[8,41,-3], g:[-.14,1.29,.47], d:[-.40,.88,.26], e:[-.9,-.3,.2], fr:[.13,0,.30] }, held(.34,.05) ] },
  parryR:{ name:'Parry to the right', total:.34, act:.06, keys:[
    { ...held(0,0), p:[0,-.12,.02], c:[6,-6,0], g:[.22,1.24,.44], d:[.62,.74,.26], e:[.8,-.5,.3] },
    { ...held(.06,0), p:[0,-.12,.02], c:[6,-10,0], g:[.24,1.24,.45], d:[.64,.72,.26], e:[.8,-.5,.3] },
    { t:.12, root:.06, p:[.02,-.15,.05], c:[8,-32,3], g:[.36,1.22,.36], d:[.88,.40,.24], e:[.4,-.8,0], fr:[.13,0,.30] },
    { t:.20, root:.07, p:[.02,-.15,.05], c:[8,-35,3], g:[.37,1.21,.34], d:[.90,.36,.20], e:[.4,-.8,0], fr:[.13,0,.30] }, held(.34,.05) ] } };

// The rest are the fighters' own clips with his stance in place of theirs, and a few keys changed.
const patch={
  stagger:{ .38:{ g:[.46,.95,.34], d:[.40,-.62,.67] }, .48:{ g:[.31,.86,.42], d:[.10,-.92,.36] }, .76:{ g:[.31,.87,.42], d:[.10,-.92,.36] }, 1.06:{ g:[.31,.86,.42], d:[.10,-.92,.36] }, 1.28:{ g:[.26,.96,.38], d:[.30,.30,.90] } }, // he leans on the stick
  victory:{ .30:{ g:[.32,.98,.24], d:[.14,.86,-.48], e:[0,.5,.86] }, .46:{ g:[.33,1.00,.20], d:[.12,.72,-.68], e:[0,.68,.73] }, .64:{ g:[.32,1.00,.14], d:[.18,.66,-.73], e:[0,.73,.68] }, .90:{ g:[.32,1.00,.14], d:[.18,.64,-.75], e:[0,.75,.66] } } }; // on his shoulder
enlist('stick',{ ...clips, ...attacks },{ guard, hold, patch });

// Between fights he marches with the stick on his shoulder. relax goes from 0 (guard) to 1, as for the other weapons.
const mix=(a, b, k) => a.map((v,i) => v+(b[i]-v)*k), carry={ d:[.16,.60,-.78], e:[0,.79,.61] };
const walk=(phase, vr, vf, relax=1) => { const q=walkPose(phase,vr,vf,relax), s=Math.cos(2*Math.PI*(phase-.05))*Math.max(-1,Math.min(1,vf/1.1));
  q.p[1]+=(guard.p[1]-G.p[1])*(1-relax); q.c=q.c.map((v,i) => v+(guard.c[i]-G.c[i])*(1-relax)); q.g=mix(guard.g,[.31,1.00+.012*s,.17],relax); q.d=mix(guard.d,carry.d,relax); q.e=mix(guard.e,carry.e,relax); q.hs=guard.hs; return q; };
const run=(phase, vr, vf) => { const q=runPose(phase,vr,vf); return Object.assign(q,{ g:[.31,.98,.22], d:[.18,.70,-.69], e:[0,.70,.71], hs:guard.hs }); };
MOVE_SETS.stick={ name:'Stick', fits:['stick'], guard, hold, attacks, walkPose:walk, runPose:run, sprintPose:run };
