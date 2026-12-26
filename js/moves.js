// Move data for every weapon: poses, timings, walking and running. Joined from the game's animation files
// (moves.js, moves-axe.js, moves-spear.js, weapon-moves.js) by hand; edit those first if a move changes.
// Attack animation data. Units: metres, seconds, degrees. Axes: [right, up, forward].
// Pelvis, chest, grip and off-hand positions are relative to the moving root; feet are relative to where the move starts.
// Channels: root forward travel | p pelvis offset | c chest [pitch, yaw, roll] (yaw + = right shoulder forward)
//   g right-hand grip | d blade direction | e cutting edge | fr/fl feet | l free left-hand position | lw left hand on grip (1) or free (0)
const G = { p:[0,-.06,0], c:[4,8,0], g:[.04,.97,.42], d:[-.02,.45,.89], e:[0,-.89,.45], lw:1, l:[-.1,1.1,.42] };
const guard = (t, root) => ({ t, root, ...G, fr:[.13,0,.20+root], fl:[-.15,0,-.20+root] });
const gather = { t:.15, root:0, p:[.02,-.1,-.05], c:[2,-14,0], g:[.15,1.13,.3], d:[.14,.9,.41], e:[0,-.4,.9], lw:1, l:[-.1,1.1,.42] };

const MOVES = {
  slash1: {
    name:'Slash 1', cut:'High right to low left', hit:.40, end:.50, chain:.55, guard:.65, total:.95, damage:8, posture:12, next:'slash2',
    keys:[
      guard(0,0), gather,
      { t:.27, root:0, p:[.04,-.12,-.09], c:[-3,-40,3], g:[.35,1.36,.04], d:[.26,.80,-.54], e:[0,.5,.8] },
      { t:.33, root:.06, p:[.04,-.11,-.09], c:[-4,-44,4], g:[.36,1.38,0], d:[.29,.72,-.63], e:[0,.6,.75], fr:[.14,.09,.34], fl:[-.15,0,-.20] },
      { t:.37, root:.30, c:[4,-16,0], g:[.27,1.33,.33], d:[.2,.86,.46], e:[-.3,-.4,.86] },
      { t:.40, root:.42, p:[0,-.15,.04], c:[10,8,-3], g:[.06,1.09,.52], d:[.02,.24,.97], e:[-.5,-.85,.2], fr:[.13,0,.65], fl:[-.15,.07,.08] },
      { t:.44, root:.45, c:[14,26,-5], g:[-.14,.98,.48], d:[-.44,-.28,.85], e:[-.7,-.7,-.3] },
      { t:.50, root:.45, p:[-.02,-.17,.05], c:[15,38,-6], g:[-.26,.86,.30], d:[-.80,-.44,.40], e:[-.4,-.4,-.8], fl:[-.15,.07,.12] },
      { t:.55, root:.45, p:[-.02,-.17,.05], c:[15,40,-6], g:[-.27,.86,.27], d:[-.86,-.42,.28], e:[-.3,-.4,-.85], fr:[.13,0,.65], fl:[-.15,.07,.12], lw:1, l:[-.1,1.1,.42] },
      { t:.66, root:.45, c:[14,38,-5], g:[-.26,.87,.28], d:[-.84,-.40,.36], e:[-.3,-.5,-.8], fr:[.13,0,.65], fl:[-.15,.07,.12] },
      guard(.95,.45) ] },
  slash2: {
    name:'Slash 2', cut:'Level, left to right', hit:.30, end:.40, chain:.45, guard:.55, total:.85, damage:8, posture:12, next:'slash3',
    keys:[
      { t:0, root:0, p:[-.02,-.17,.05], c:[15,40,-6], g:[-.27,.86,.27], d:[-.86,-.42,.28], e:[-.3,-.4,-.85], fr:[.13,0,.20], fl:[-.15,.07,-.33], lw:1, l:[-.1,1.1,.42] },
      { t:.11, root:.02, p:[-.03,-.13,.02], c:[8,52,-4], g:[-.31,.98,.17], d:[-.86,-.06,-.5], e:[-.5,.1,.86], fl:[-.17,.08,-.2] },
      { t:.21, root:.08, p:[-.03,-.12,.02], c:[6,56,-3], g:[-.32,1.02,.13], d:[-.76,.04,-.65], e:[-.65,0,.76], fl:[-.17,.09,.08] },
      { t:.27, root:.25, c:[8,28,0], g:[-.2,1.10,.40], d:[-.74,.08,.67], e:[.67,0,.74] },
      { t:.30, root:.29, p:[0,-.14,.05], c:[8,6,0], g:[0,1.06,.53], d:[-.14,.10,.98], e:[1,0,.1], fr:[.13,0,.20], fl:[-.16,0,.44] },
      { t:.34, root:.30, c:[7,-16,2], g:[.24,1.10,.44], d:[.62,.18,.76], e:[.76,0,-.62] },
      { t:.40, root:.30, p:[.02,-.12,.03], c:[4,-32,3], g:[.41,1.13,.27], d:[.93,.32,.18], e:[.2,0,-.98] },
      { t:.45, root:.30, p:[.02,-.11,.03], c:[3,-34,3], g:[.42,1.15,.24], d:[.93,.36,.06], e:[.1,0,-1], fr:[.13,0,.20], fl:[-.16,0,.44], lw:1, l:[-.1,1.1,.42] },
      { t:.56, root:.30, c:[3,-32,3], g:[.41,1.14,.26], d:[.93,.34,.12], e:[.1,0,-1], fr:[.13,0,.20], fl:[-.16,0,.44] },
      { t:.72, fr:[.13,.05,.38], fl:[-.16,0,.36] },
      guard(.85,.30) ] },
  slash3: {
    name:'Slash 3', cut:'Straight down from overhead', hit:.45, end:.55, chain:null, guard:.95, total:1.15, damage:12, posture:12, next:null,
    keys:[
      { t:0, root:0, p:[.02,-.11,.03], c:[3,-34,3], g:[.42,1.15,.24], d:[.93,.36,.06], e:[.1,0,-1], fr:[.13,0,-.10], fl:[-.16,0,.14], lw:1, l:[-.1,1.1,.42] },
      { t:.15, root:0, p:[0,-.06,0], c:[-4,-18,1], g:[.18,1.50,.32], d:[.42,.82,-.38], e:[0,.4,.9], fr:[.13,.04,-.06] },
      { t:.30, root:.04, p:[0,-.02,-.04], c:[-7,-4,0], g:[.02,1.55,.28], d:[.02,.70,-.71], e:[0,.71,.70], fr:[.14,.14,.12] },
      { t:.38, root:.10, p:[0,-.01,-.04], c:[-8,-3,0], g:[.02,1.56,.26], d:[.01,.64,-.77], e:[0,.77,.64], fr:[.14,.17,.28], fl:[-.16,0,.14] },
      { t:.42, root:.34, c:[2,2,0], g:[.02,1.50,.47], d:[0,.90,.43], e:[0,-.43,.9], fr:[.13,.06,.58] },
      { t:.45, root:.46, p:[0,-.16,.04], c:[13,6,0], g:[0,1.08,.56], d:[0,.30,.95], e:[0,-.95,.3], fr:[.13,0,.70], fl:[-.16,.08,.16] },
      { t:.50, root:.50, c:[27,8,0], g:[0,.86,.58], d:[0,-.36,.93], e:[0,-.93,-.36] },
      { t:.55, root:.50, p:[0,-.23,.03], c:[31,8,0], g:[0,.78,.50], d:[0,-.52,.85], e:[0,-.85,-.52], fr:[.13,0,.70], fl:[-.16,.08,.2] },
      { t:.82, root:.50, p:[0,-.22,.03], c:[29,8,0], g:[0,.79,.50], d:[0,-.48,.88], e:[0,-.88,-.48], fr:[.13,0,.70], fl:[-.16,.08,.2], lw:1, l:[-.1,1.1,.42] },
      guard(1.15,.50) ] },
  thrust: {
    name:'Charged thrust', cut:'Level lunge, one-handed', hit:.80, end:.90, chain:null, guard:1.30, total:1.55, glint:.50, damage:25, posture:30, next:null,
    keys:[
      guard(0,0), gather,
      { t:.34, root:0, p:[.03,-.15,-.12], c:[5,-52,0], g:[.31,1.05,-.04], d:[-.05,.03,1], e:[0,-1,0], lw:0, l:[-.06,1.18,.46] },
      { t:.60, root:0, p:[.04,-.19,-.17], c:[7,-60,0], g:[.33,1.04,-.14], d:[-.05,.02,1], e:[0,-1,0], lw:0, l:[-.05,1.17,.47], fr:[.13,0,.20], fl:[-.15,0,-.20] },
      { t:.65, root:.05, p:[.04,-.20,-.18], c:[8,-62,0], g:[.33,1.04,-.17], d:[-.05,.02,1], e:[0,-1,0], fr:[.13,.07,.32], fl:[-.15,0,-.20] },
      { t:.71, root:.47, c:[8,-52,0], g:[.33,1.04,-.12], d:[-.05,.02,1], e:[0,-1,0], lw:0, l:[-.12,1.12,.38], fr:[.13,.14,.80], fl:[-.15,.09,.12] },
      { t:.76, root:.94, c:[10,-20,0], g:[.27,1.05,.22], d:[-.04,.02,1], e:[0,-1,0], lw:0, l:[-.24,1.06,.20], fr:[.13,.11,1.28], fl:[-.15,.14,.62] },
      { t:.80, root:1.36, p:[0,-.24,.05], c:[15,34,0], g:[.03,1.07,.62], d:[-.02,.03,1], e:[0,-1,0], lw:0, l:[-.36,.92,-.22], fr:[.13,0,1.7], fl:[-.15,.08,.96] },
      { t:.90, root:1.45, p:[0,-.25,.05], c:[17,40,0], g:[.02,1.07,.64], d:[-.02,.02,1], e:[0,-1,0], lw:0, l:[-.37,.92,-.24], fr:[.13,0,1.7], fl:[-.15,.08,1.04] },
      { t:1.18, root:1.45, p:[0,-.24,.04], c:[16,37,0], g:[.02,1.07,.61], d:[-.02,0,1], e:[0,-1,0], lw:0, l:[-.36,.94,-.2], fr:[.13,0,1.7], fl:[-.15,.08,1.04] },
      guard(1.55,1.45) ] },
};

// Defence. Every clip starts and ends in the guard stance or the block hold, so they join up in any order.
const HOLD = { p:[0,-.10,-.04], c:[2,-6,0], g:[.04,.98,.38], d:[-.42,.88,.2], e:[.1,-.2,1], lw:1, l:[-.1,1.1,.42] };
const hold = (t, root) => ({ t, root, ...HOLD, fr:[.13,0,.20+root], fl:[-.15,0,-.20+root] });
const DEFENCE = {
  block: { name:'Block, raise', total:.08, keys:[ guard(0,0), hold(.08,0) ] },
  lower: { name:'Block, lower', total:.15, keys:[ hold(0,0), guard(.15,0) ] },
  jolt: { name:'Block, take a hit', total:.30, keys:[
    hold(0,0),
    { t:.03, root:-.05, p:[0,-.15,-.09], c:[-6,-10,0], g:[.05,1.01,.31], d:[-.44,.89,.1], e:[.1,-.1,1] },
    { t:.13, root:-.14, p:[0,-.17,-.07], c:[-3,-9,0], g:[.05,.98,.33], d:[-.43,.89,.13] },
    hold(.30,-.15) ] },
  parryL: { name:'Parry to the left', total:.34, act:.06, keys:[
    { ...hold(0,0), p:[0,-.12,.02], c:[6,8,0], g:[0,1.05,.45], d:[-.32,.80,.50], e:[-.8,-.3,.4] },
    { ...hold(.06,0), p:[0,-.12,.02], c:[6,10,0], g:[-.01,1.05,.46], d:[-.34,.80,.50], e:[-.8,-.3,.4] },
    { t:.12, root:.06, p:[-.02,-.15,.05], c:[8,36,-3], g:[-.20,1.08,.42], d:[-.86,.44,.26], e:[-.4,-.8,0], fr:[.13,0,.30] },
    { t:.20, root:.07, p:[-.02,-.15,.05], c:[8,39,-3], g:[-.22,1.08,.40], d:[-.89,.41,.19], e:[-.4,-.8,0], fr:[.13,0,.30] },
    hold(.34,.05) ] },
  parryR: { name:'Parry to the right', total:.34, act:.06, keys:[
    { ...hold(0,0), p:[0,-.12,.02], c:[6,-4,0], g:[.12,1.05,.45], d:[.24,.83,.50], e:[.8,-.3,.4] },
    { ...hold(.06,0), p:[0,-.12,.02], c:[6,-6,0], g:[.13,1.05,.46], d:[.26,.82,.50], e:[.8,-.3,.4] },
    { t:.12, root:.06, p:[.02,-.15,.05], c:[8,-26,3], g:[.32,1.08,.38], d:[.86,.44,.26], e:[.4,-.8,0], fr:[.13,0,.30] },
    { t:.20, root:.07, p:[.02,-.15,.05], c:[8,-29,3], g:[.34,1.08,.36], d:[.89,.41,.19], e:[.4,-.8,0], fr:[.13,0,.30] },
    hold(.34,.05) ] },
};
// Reactions. Times start after the 0.06 s parry freeze for the recoil, and at contact for the rest.
const off = () => ({ ...hold(0,0), lw:0, l:[-.2,1.05,.34] });
const REACT = {
  // block = can block or parry from, act = can attack, dash, roll, jump and walk from. Both are for a winner with the
  // sword. With other weapons the lock is as long as lockAfterParry says, and the clip is slowed down to fill it.
  recoilR: { name:'Recoil, sword thrown right', total:.80, block:.80, act:.80, keys:[
    { ...off(), c:[8,0,0] },
    { t:.09, root:-.10, p:[0,-.03,-.10], c:[-16,-30,4], g:[.48,1.30,.10], d:[.62,.70,-.35], e:[.6,-.7,-.3], lw:0, l:[-.45,1.18,.24], fr:[.13,.08,.08], fl:[-.15,0,-.24] },
    { t:.20, root:-.20, p:[0,-.09,-.10], c:[-12,-34,4], g:[.52,1.16,.02], d:[.80,.45,-.40], e:[.4,-.9,-.2], lw:0, l:[-.47,1.05,.18], fr:[.13,0,-.02], fl:[-.17,.07,-.36] },
    { t:.34, root:-.24, p:[0,-.12,-.09], c:[-4,-32,2], g:[.53,1.00,.08], d:[.86,.05,-.20], e:[.2,-1,0], lw:0, l:[-.45,.94,.20], fr:[.13,.05,-.03], fl:[-.17,0,-.45] },
    { t:.52, root:-.25, p:[.01,-.13,-.02], c:[12,-24,0], g:[.47,.90,.25], d:[.66,-.20,.70], e:[.1,-.9,-.2], lw:0, l:[-.32,.88,.32], fr:[.13,0,-.05], fl:[-.15,0,-.45] },
    { t:.67, root:-.25, p:[0,-.10,0], c:[9,-6,0], g:[.22,.93,.41], d:[.24,.18,.95], e:[0,-.95,.18], lw:0, l:[-.10,.96,.36], fr:[.13,0,-.05], fl:[-.15,0,-.45] },
    guard(.80,-.25) ] },
  recoilL: { name:'Recoil, sword thrown left', total:.80, block:.80, act:.80, keys:[
    { ...hold(0,0), c:[8,0,0] },
    { t:.09, root:-.10, p:[0,-.03,-.10], c:[-12,16,-4], g:[-.12,1.12,.36], d:[-.74,.62,-.2], e:[-.6,-.7,-.3], lw:1, fr:[.13,.08,.08], fl:[-.15,0,-.24] },
    { t:.20, root:-.20, p:[0,-.09,-.10], c:[-11,40,-4], g:[-.27,1.08,.24], d:[-.86,.40,-.3], e:[-.4,-.9,-.2], lw:1, fr:[.13,0,-.02], fl:[-.17,.07,-.36] },
    { t:.34, root:-.24, p:[0,-.12,-.09], c:[-4,42,-2], g:[-.28,.99,.24], d:[-.93,.10,.05], e:[-.1,-1,0], lw:1, fr:[.13,.05,-.03], fl:[-.17,0,-.45] },
    { t:.52, root:-.25, p:[-.01,-.13,-.02], c:[12,32,0], g:[-.21,.90,.36], d:[-.66,-.16,.73], e:[-.1,-.9,-.2], lw:1, fr:[.13,0,-.05], fl:[-.15,0,-.45] },
    { t:.67, root:-.25, p:[0,-.10,0], c:[9,16,0], g:[-.04,.94,.42], d:[-.24,.20,.95], e:[0,-.95,.2], lw:1, fr:[.13,0,-.05], fl:[-.15,0,-.45] },
    guard(.80,-.25) ] },
  stagger: { name:'Posture break', total:1.50, keys:[
    { ...off(), c:[4,0,0] },
    { t:.09, root:-.06, p:[0,-.03,-.10], c:[-20,-20,7], g:[.46,1.28,.08], d:[.70,.65,-.30], e:[.6,-.7,-.3], lw:0, l:[-.46,1.22,.12], fr:[.13,.05,.06], fl:[-.15,0,-.20] },
    { t:.27, root:-.16, p:[.02,-.12,-.06], c:[-6,-28,9], g:[.48,.98,.14], d:[.86,.10,.50], e:[.1,-1,0], lw:0, l:[-.46,.95,.18], fr:[.13,.05,.06], fl:[-.17,0,-.40] },
    { t:.38, g:[.47,.99,.36], d:[.55,-.55,.62], e:[.2,-.5,.8] },
    { t:.48, root:-.20, p:[0,-.35,-.02], c:[23,-6,5], g:[.33,.92,.42], d:[.12,-.90,.40], e:[0,.4,.9], lw:0, l:[-.24,.52,.26], fr:[.16,0,.04], fl:[-.14,.07,-.46] },
    { t:.76, root:-.20, p:[-.02,-.34,-.02], c:[20,5,-6], g:[.33,.93,.42], d:[.12,-.90,.40], e:[0,.4,.9], lw:0, l:[-.25,.54,.24], fr:[.16,0,.04], fl:[-.14,.07,-.46] },
    { t:1.06, root:-.20, p:[.02,-.35,-.02], c:[22,-5,5], g:[.33,.92,.42], d:[.12,-.90,.40], e:[0,.4,.9], lw:0, l:[-.24,.51,.26], fr:[.16,0,.04], fl:[-.14,.07,-.46] },
    { t:1.28, root:-.20, p:[0,-.18,-.02], c:[14,0,0], g:[.20,.92,.42], d:[.10,-.25,.95], e:[0,-.95,-.25], lw:0, l:[-.1,.85,.34], fr:[.15,0,.03], fl:[-.15,.05,-.42] },
    guard(1.50,-.20) ] },
  hitL: { name:'Hit from the left', total:.30, act:.20, keys:[
    guard(0,0),
    { t:.05, root:-.08, p:[.05,-.13,-.07], c:[-6,-26,-13], g:[.24,.92,.34], d:[.44,.30,.85], e:[0,-.9,.3], fr:[.13,0,.15], fl:[-.15,0,-.22] },
    { t:.13, root:-.18, p:[.04,-.13,-.05], c:[2,-22,-9], g:[.22,.92,.36], d:[.36,.32,.87], e:[0,-.9,.3], fr:[.13,0,.06], fl:[-.15,.04,-.34] },
    guard(.30,-.20) ] },
  hitR: { name:'Hit from the right', total:.30, act:.20, keys:[
    guard(0,0),
    { t:.05, root:-.08, p:[-.05,-.13,-.07], c:[-6,38,13], g:[-.14,.92,.38], d:[-.46,.30,.83], e:[0,-.9,.3], fr:[.13,0,.15], fl:[-.15,0,-.22] },
    { t:.13, root:-.18, p:[-.04,-.13,-.05], c:[2,34,9], g:[-.12,.92,.38], d:[-.38,.32,.86], e:[0,-.9,.3], fr:[.13,0,.06], fl:[-.15,.04,-.34] },
    guard(.30,-.20) ] },
  hitH: { name:'Heavy hit', total:.45, act:.30, keys:[
    guard(0,0),
    { t:.06, root:-.10, p:[0,-.16,-.16], c:[30,2,0], g:[.10,.80,.44], d:[.10,-.10,.99], e:[0,-1,-.1], fr:[.13,0,.14], fl:[-.15,0,-.22] },
    { t:.17, root:-.24, p:[0,-.18,-.10], c:[22,0,3], g:[.12,.80,.44], d:[.14,-.02,.99], e:[0,-1,0], fr:[.13,.05,-.02], fl:[-.16,0,-.42] },
    guard(.45,-.30) ] },
};
// Round end. Both clips hold their last pose until the next round.
const FINISH = {
  // From 0.48 s the whole pose is 6 cm higher than a flat pose, so the real models' collars and feet stay above the floor.
  // bones: extra turns in degrees for loose parts the stand-ins don't have [time, angle].
  // Tails: plus is up towards the spine, minus is forward under the legs. Crest: up and over the crown. See characters/rev3/MODEL_NOTES.md.
  defeat: { name:'Defeat', total:1.10, bones:{
      rooster:{ tail_01:[[.28,0],[.48,30]] },
      heron:{ crest_01:[[.28,0],[.48,52]], tail_01:[[.28,0],[.48,-60],[.60,-60],[.70,-14]] } }, keys:[
    guard(0,0),
    { t:.07, root:-.08, p:[0,-.10,-.10], c:[-20,-8,6], g:[.34,1.05,.24], d:[.40,.55,.73], e:[0,-.8,.5], lw:0, l:[-.40,1.10,.22], fr:[.13,0,.14], fl:[-.15,0,-.24] },
    { t:.28, root:-.20, p:[0,-.24,-.04], c:[-8,-14,10], g:[.46,.72,.12], d:[.45,-.30,.84], e:[0,-1,-.3], lw:0, l:[-.42,.72,.10], fr:[.15,0,.04], fl:[-.17,0,-.34] },
    { t:.48, root:-.26, p:[0,-.34,-.10], c:[-38,-10,6], g:[.56,.56,-.12], d:[.62,-.18,.76], e:[.7,0,-.6], lw:0, l:[-.56,.61,-.10], fr:[.18,.06,.08], fl:[-.20,.06,-.10] },
    { t:.66, root:-.30, p:[0,-.45,-.12], c:[-86,-4,0], g:[.66,.15,-.42], d:[.74,.0,.67], e:[.67,0,-.74], lw:0, l:[-.64,.15,-.50], fr:[.24,.06,.12], fl:[-.26,.06,.08] },
    { t:.74, root:-.31, p:[0,-.40,-.12], c:[-78,-4,0], g:[.66,.21,-.40], l:[-.64,.23,-.46], fr:[.24,.11,.10], fl:[-.26,.09,.06] },
    { t:.86, root:-.32, p:[0,-.45,-.12], c:[-86,-4,0], g:[.66,.15,-.42], d:[.74,0,.67], e:[.67,0,-.74], lw:0, l:[-.64,.15,-.50], fr:[.24,.06,.10], fl:[-.27,.06,.05] },
    { t:1.10, root:-.32, p:[0,-.45,-.12], c:[-86,-4,0], g:[.66,.15,-.42], d:[.74,0,.67], e:[.67,0,-.74], lw:0, l:[-.64,.15,-.50], fr:[.24,.06,.10], fl:[-.27,.06,.05] } ] },
  victory: { name:'Victory', total:.90, point:.40, keys:[
    { ...guard(0,0), look:0 },
    { t:.30, root:0, p:[.01,-.018,0], c:[0,-10,0], g:[.33,.70,.12], d:[.55,-.40,.73], e:[0,-.92,-.38], lw:0, l:[-.30,.82,.20], fr:[.14,0,.06], fl:[-.13,.05,.02], look:4 },
    { t:.46, g:[.36,.68,.02], d:[.87,-.48,.05], e:[-.45,-.88,0] },
    { t:.64, p:[-.01,-.02,.01], c:[3,-42,0], g:[.34,.66,-.07], d:[.58,-.52,-.63], e:[-.35,-.85,.38], lw:0, l:[-.15,.98,.68], fr:[.16,0,-.09], fl:[-.10,0,.13], look:14 },
    { t:.90, root:0, p:[-.01,-.02,.01], c:[2,-38,0], g:[.33,.65,-.07], d:[.50,-.53,-.68], e:[-.31,-.85,.43], lw:0, l:[-.15,.88,.645], fr:[.16,0,-.09], fl:[-.10,0,.13], look:16 } ] },
};
// Walking is worked out from speed instead of keyed, so one cycle covers every direction. vr and vf are metres per
// second to the right and forward; phase runs 0 to 1 over WALK.cycle seconds. The feet stay planted while on the ground.
// relax goes from 0 (guard stance) to 1 (upright, sword hanging at the right side).
const WALK = { cycle:.68, planted:.58, forward:1.3, back:1.0, side:.9, leg:.565 };
function walkPose(phase, vr, vf, relax=1) {
  const sp = Math.hypot(vr,vf), k0 = Math.min(1, sp/.8), k = k0*k0*(3-2*k0), D = WALK.planted, half = WALK.cycle*D/2, TAU = Math.PI*2;
  const mix = (a,b) => a.map((v,i)=>v+(b[i]-v)*relax);
  // Along the step, s goes 1 to -1 at a steady rate while planted, then swings back on a curve that leaves and lands at
  // that same rate, so the foot never changes speed suddenly. The lift is one smooth bump that starts as the heel peels off.
  const foot = (off, r, f) => { const u=((phase+off)%1+1)%1; let s;
    if (u<D) s=1-2*u/D;
    else { const x=(u-D)/(1-D), m=-2/D*(1-D); s=(2*x**3-3*x*x+1)*-1+(x**3-2*x*x+x)*m+(3*x*x-2*x**3)+(x**3-x*x)*m; }
    const y=(u-D+.16)/(1-D+.16), lift=y>0?.115*(y**1.5*(1-y)**2)/.1347*.9:0;
    return [r+vr*half*s, lift*k, f+vf*half*s]; };
  const sway=Math.sin(TAU*phase), swing=Math.cos(TAU*(phase-.05))*Math.max(-1,Math.min(1,vf/1.1));
  const fr=foot(0,...mix([.13,.20],[.10,.01])), fl=foot(.5,...mix([-.15,-.20],[-.10,-.01]));
  // The hips rise and fall on a plain wave: highest over the standing leg, lowest when both feet are down.
  const high=-.022, low=Math.min(high, Math.sqrt(WALK.leg**2-(half*sp)**2)-.572), bob=(high+low)/2+(low-high)/2*Math.cos(TAU*2*(phase-.04));
  return { root:0, p:[.016*sway*k, bob*relax+(-.06+(bob-high)*.6)*(1-relax), 0], c:[...mix([4,8],[1+1.2*vf*k,-6*swing]), (-1.5*sway+2*vr)*k],
    g:mix([.04,.97,.42],[.32,.64,.05-.06*swing]), d:mix([-.02,.45,.89],[.10,-.41,.91]), e:mix([0,-.89,.45],[0,-.91,-.41]),
    lw:1-relax, l:mix([.04,.89,.26],[-.32,.65,.03+.15*swing]), fr, fl };
}
// Running: same arguments and foot timing as walkPose (right foot lands at phase 0, left at 0.5), so walk and run clips
// blend at a shared phase. It keeps the walk's relaxed carry: sword low at the right side, only the free arm pumps.
// Between cycles both feet leave the ground. speed is what the loops were drawn for, in every direction.
// loops lists the eight directions to export, as [right, forward] in metres per second. The diagonals need their own
// loops: mixing the backward and sideways ones would make the knees meet.
const RUN = { cycle:.44, planted:.22, speed:5, hips:-.066, lean:13, twist:9, pump:0, knees:.27, cross:1, wide:.04, loops:{
  runForward:[0,5], runForwardRight:[3.536,3.536], runRight:[5,0], runBackRight:[3.536,-3.536],
  runBack:[0,-5], runBackLeft:[-3.536,-3.536], runLeft:[-5,0], runForwardLeft:[-3.536,3.536] } };
const runPose = (phase, vr, vf) => stride(RUN, phase, vr, vf);
function stride(P, phase, vr, vf) {
  const sp = Math.hypot(vr,vf), k = Math.min(1, sp/P.speed), D = P.planted, TAU = Math.PI*2, travel = P.cycle*D;
  const r = vr/P.speed, f = vf/P.speed, side = Math.abs(r), fwd = Math.max(0,f), back = Math.max(0,-f);
  // reach runs from 1 (landing) to -1 (push-off) at a steady rate, then the leg folds and swings through.
  // The foot lands closer to the hips than it leaves, which is what makes the push visible.
  const foot = (off, x, z, height) => { const u=((phase+off)%1+1)%1; let s;
    if (u<D) s=1-2*u/D;
    else { const w=(u-D)/(1-D), m=-2/D*(1-D)*(.45-.2*side); s=(2*w**3-3*w*w+1)*-1+(w**3-2*w*w+w)*m+(3*w*w-2*w**3)+(w**3-w*w)*m; }
    const y=(u-D+.07)/(1-D+.07), lift=y>0?y**1.4*(1-y)**2.2/(.3889**1.4*.6111**2.2):0;
    return [x+vr*travel/2*s-.05*r, height*lift, z+vf*travel/2*s-.05*f]; };
  // Which leg passes in front when moving sideways. It evens out on the backward diagonals, where the feet run on two lines.
  const front = r*(1-2.4*back*back)*P.cross, wide = .10+P.wide*back;
  const swing = Math.cos(TAU*phase)*(fwd-back*.6+side*.5), sway = Math.sin(TAU*phase);
  // Lowest over the standing leg, highest in the air.
  const bob = P.hips-.018*Math.cos(TAU*2*(phase-D/2));
  return { root:0, p:[.01*sway*k+.02*r, bob*k, .02*f], c:[P.lean*fwd+2*back+5*side, -P.twist*swing-48*r*(1-back), 3*r],
    g:[.35, .72+P.pump*.05*swing+.015*Math.cos(TAU*2*(phase-D/2)), .06-(.07+.05*P.pump)*swing], d:[.14,-.24,.96], e:[0,-.96,-.24], lw:0,
    l:[-.33+(.06+.03*P.pump)*swing, .84+(.09+.05*P.pump)*swing, .12+.05*P.pump*fwd*(1-side)+(.19+.07*P.pump)*swing],
    // Sideways, one leg always passes in front, lifted high, and the other behind, kept low, so the knees never meet.
    fr:foot(0, wide, .01-.14*front, P.knees*fwd+.17*back+.15*side-.09*front), fl:foot(.5, -wide, -.01+.14*front, P.knees*fwd+.17*back+.15*side+.09*front) };
}
// Sprinting: the run again, faster, leaning further, with higher knees and arms that pump harder. Same foot timing, so it
// blends with the run at a shared phase between RUN.speed and SPRINT.full. Forwards is the fastest: whoever backs away or
// circles at a sprint is still slower than whoever chases.
const SPRINT = { cycle:.40, planted:.20, speed:7, hips:-.085, lean:27, twist:13, pump:.7, knees:.34, cross:1.12, wide:.09, full:5.8, forward:7, other:6, loops:{
  sprintForward:[0,7], sprintForwardRight:[4.95,4.95], sprintRight:[6,0], sprintBackRight:[4.243,-4.243],
  sprintBack:[0,-6], sprintBackLeft:[-4.243,-4.243], sprintLeft:[-6,0], sprintForwardLeft:[-4.95,4.95] } };
const sprintPose = (phase, vr, vf) => stride(SPRINT, phase, vr, vf);
// A parry guarantees a hit. The parried fighter can do nothing until the winner's first attack has had time to land, even
// if it starts window seconds after the parry freeze. An attack started within the lock also steps up to step metres
// further than usual, just enough to reach. reach = how far apart two fighters can stand for the first attack to land.
const RIPOSTE = { window:.40, step:.70, spare:.05, reach:{ quillblade:2.28, talon:2.16, broadwing:2.46, longbill:2.94 } };
const lockAfterParry = firstHit => firstHit+RIPOSTE.window; // firstHit = the winner's first attack, press to hit, at its own speed
const riposteStep = (weapon, gap) => Math.min(RIPOSTE.step, Math.max(0, gap-RIPOSTE.reach[weapon]+RIPOSTE.spare));
const RECOIL_SIDE = { slash1:'recoilR', slash2:'recoilL', slash3:'recoilR', thrust:'recoilR' };
const HIT_SIDE = { slash1:'hitL', slash2:'hitR', slash3:'hitH', thrust:'hitH' };
const PARRY_SIDE = { slash1:'parryL', slash2:'parryR', slash3:'parryL', thrust:'parryL' };

// Smooth interpolation that never overshoots a key, so held poses stay held (monotone cubic).
function curve(ks, t) {
  const n = ks.length;
  if (t <= ks[0][0]) return ks[0][1];
  if (t >= ks[n-1][0]) return ks[n-1][1];
  let i = 0; while (t > ks[i+1][0]) i++;
  const h = k => ks[k+1][0]-ks[k][0], s = k => (ks[k+1][1]-ks[k][1])/h(k);
  const m = k => { if (k===0||k===n-1) return 0; const a=s(k-1), b=s(k); if (a*b<=0) return 0;
    const w1=2*h(k)+h(k-1), w2=h(k)+2*h(k-1); return (w1+w2)/(w1/a+w2/b); };
  const H=h(i), x=(t-ks[i][0])/H, x2=x*x, x3=x2*x;
  return (2*x3-3*x2+1)*ks[i][1]+(x3-2*x2+x)*H*m(i)+(3*x2-2*x3)*ks[i+1][1]+(x3-x2)*H*m(i+1);
}
// Dash, roll and jump. They use four more channels, so that the whole body can travel, turn and tumble:
//   go [right, up, forward] travel of the whole fighter | turn body turned about the vertical, degrees, + to the right
//   flip body tumbling about its own sideways axis, degrees, + forwards | rise lifts the body while it tumbles
// Every other channel is relative to that moving body, the feet included, and root stays 0. bodyToWorld puts it together.
// A clip lasts total seconds. act = can attack from, block = can block from, safe = [from, to] cannot be hit.
const PIVOT = [0,.42,.12];
const HEADINGS = { Forward:0, ForwardRight:45, Right:90, BackRight:135, Back:180, BackLeft:-135, Left:-90, ForwardLeft:-45 };
const DASH = { total:.36, distance:2.4, from:.02, to:.30, act:.26, block:.22, safe:[.04,.20], blur:.05 }; // blur: the fighter is smeared over the path of the last .05 s
const ROLL = { total:.70, distance:3.2, act:.58, block:.54, safe:[.05,.35] };
const JUMP = { total:1.05, leave:.10, land:.814, height:1.25, gravity:19.6, launch:7.0, act:.95, block:.91 };
const spinY = (v,a) => { const s=Math.sin(a*Math.PI/180), c=Math.cos(a*Math.PI/180); return [v[0]*c+v[2]*s, v[1], v[2]*c-v[0]*s]; };
const spinX = (v,a) => { const s=Math.sin(a*Math.PI/180), c=Math.cos(a*Math.PI/180); return [v[0], v[1]*c-v[2]*s, v[1]*s+v[2]*c]; };
const bodyToWorld = (q, v) => { const u = spinX(v.map((x,i)=>x-PIVOT[i]), q.flip).map((x,i)=>x+PIVOT[i]); u[1] += q.rise; return spinY(u, q.turn).map((x,i)=>x+q.go[i]); };
const worldToBody = (q, v) => { const u = spinY(v.map((x,i)=>x-q.go[i]), -q.turn); u[1] -= q.rise; return spinX(u.map((x,i)=>x-PIVOT[i]), -q.flip).map((x,i)=>x+PIVOT[i]); };
// tuck is how the weapon is held in a roll: level and pointing right, along the axis the body turns about, so it never digs in.
const TUCK = { g:[.13,.12,.32], d:[1,.02,.0], e:[0,.3,-1], hs:.18 };
// How far the tucked body is lifted so that it touches the floor without sinking in, by time.
const RISE = { forward:[[0,0],[.067,0],[.10,.17],[.133,.37],[.167,.42],[.20,.32],[.217,.19],[.233,.02],[.25,-.17],[.27,-.215],[.30,-.155],[.333,-.10],[.367,-.035],[.39,.015],[.42,0]],
  back:[[0,0],[.05,0],[.083,.03],[.10,.03],[0.133,-0.03],[0.167,-0.1],[0.2,-0.15],[0.233,-0.18],[0.267,0.14],[0.3,0.36],[0.333,0.43],[0.367,0.39],[0.4,0.31],[0.433,0.17],[0.467,0]] };
const mobility = (G, tuck) => {
  const out = {}, step = (x,a,b) => { x=Math.min(1,Math.max(0,(x-a)/(b-a))); return x*x*(3-2*x); };
  const mix = (a,b,k) => a.map((v,i)=>v+(b[i]-v)*k), FR = [.13,0,.20], FL = [-.15,0,-.20], hs = G.hs ?? .18, l = [-.1,1.1,.42];
  const bake = (total, pose) => { const n = Math.round(total*60), keys = []; for (let i=0;i<=n;i++) { const t=Math.min(total,i/60); keys.push({ t, root:0, ...pose(t) }); } return keys; };
  for (const [name, a] of Object.entries(HEADINGS)) {
    const dir = spinY([0,0,1], a), right = dir[0], fwd = dir[2];
    // The foot on the side it is going leaves first, and the other pushes off and catches up. The guard stays up throughout.
    const rightLeads = fwd > .1 || (Math.abs(fwd) <= .1 && right > 0);
    out['dash'+name] = { name:'Dash', ...DASH, go:dir.map(x=>x*DASH.distance), keys:bake(DASH.total, t => {
      const along = x => DASH.distance*step(x, DASH.from, DASH.to), s = along(t), low = step(t,0,.08)*(1-step(t,.24,.36)), drive = step(t,.01,.09)*(1-step(t,.17,.30)), stop = step(t,.18,.27)*(1-step(t,.28,.36));
      const foot = (home, leads) => { const lag = leads ? -.008 : .014, q = along(t-lag)-s, u = Math.min(1,Math.max(0,(t-lag-DASH.from)/(DASH.to-DASH.from))); return [home[0]+right*q, (leads?.07:.10)*Math.sin(Math.PI*u), home[2]+fwd*q]; };
      return { go:[right*s,0,fwd*s], turn:0, flip:0, rise:0, p:[G.p[0]+right*(.07*drive-.06*stop), G.p[1]-.10*low, G.p[2]+fwd*(.07*drive-.06*stop)],
        c:[G.c[0]+fwd*((fwd>0?13:5)*drive-(fwd>0?7:3)*stop)+4*low, G.c[1]-right*(right>0?8:2)*drive, 0], g:[G.g[0]+right*(.06*drive-.05*stop), G.g[1]-.08*low, G.g[2]+fwd*((fwd>0?.13:.08)*drive-(fwd>0?.09:.05)*stop)], d:G.d, e:G.e, l, lw:1, hs, look:-fwd*4*drive,
        fr:foot(FR,rightLeads), fl:foot(FL,!rightLeads) }; }) };
    // Sideways and forwards it dives over in the direction it is going. The three backward ones go over the shoulders instead.
    const over = Math.abs(a) > 100 ? -1 : 1, face = over > 0 ? a : a-180*Math.sign(a), D = ROLL.distance;
    const go = [[0,0],[.05,.08],[.12,.62],[.20,1.25],[.30,1.98],[.40,2.62],[.48,2.98],[.58,3.17],[.64,D]], TOUCH = .42;
    const body = t => { const s = curve(go,t); return { go:[right*s,0,fwd*s], turn:face*step(t,.01,.12)*(1-step(t,.44,.62)), flip:over*curve([[0,0],[.04,0],[.12,42],[.20,130],[.30,245],[.38,322],[.46,360]],t), rise:curve(RISE[over>0?'forward':'back'],t) }; };
    // The back uncurls as the tumble ends, so the fighter comes up without bowing a second time.
    const uncurl = over > 0 ? [[0,G.c[0]],[.06,45],[.12,90],[.16,96],[.30,96],[.38,60],[.46,32],[.56,20],[.70,G.c[0]]] : [[0,G.c[0]],[.06,18],[.12,58],[.20,96],[.36,96],[.46,60],[.56,26],[.70,G.c[0]]];
    const bend = t => curve(uncurl, t);
    const tucked = { fr:[.11,.02,.14], fl:[-.11,.02,.06] }, settled = body(TOUCH);
    const foot = (t, q, home, tuckFoot, lift, down) => {
      if (t < lift) return worldToBody(q, home);
      const end = [home[0]+right*D, 0, home[2]+fwd*D], first = bodyToWorld(settled, tuckFoot); first[1] = 0;
      const k = step(t, down, down+.12), late = [...mix(first,end,k)]; late[1] = .06*Math.sin(Math.PI*k);
      const early = worldToBody(q, home), landed = worldToBody(q, late), hold = mix(early, tuckFoot, step(t,lift,lift+.08));
      return mix(hold, landed, step(t,TOUCH-.06,TOUCH)); };
    out['roll'+name] = { name:'Roll', ...ROLL, go:dir.map(x=>x*D), keys:bake(ROLL.total, t => {
      const q = body(t), k = step(t,.0,.11)*(1-step(t,.40,.64)), w = step(t,.0,.10)*(1-step(t,.44,.64)), rightFirst = over > 0 || right > 0;
      return { ...q, p:mix(G.p,[0,-.37,-.06],k), c:[bend(t), G.c[1]*(1-k), 0], look:(bend(t)-G.c[0]*(1-k))*.72*k, g:mix(G.g,[tuck.g[0], tuck.g[1]+.36*(1-Math.min(1,bend(t)/96)), tuck.g[2]+.06*(1-Math.min(1,bend(t)/96))],w), d:mix(G.d,tuck.d,w), e:mix(G.e,tuck.e,w), l, lw:1, hs:hs+(tuck.hs-hs)*w,
        fr:foot(t,q,FR,tucked.fr,.075,rightFirst?.43:.50), fl:foot(t,q,FL,tucked.fl,.06,rightFirst?.50:.43) }; }) };
  }
  const at = (t, p, c, g, fr, fl) => ({ t, p:[G.p[0],p,G.p[2]], c:[c,G.c[1],0], g:G.g.map((v,i)=>v+g[i]), fr, fl });
  const j = [ at(0,G.p[1],G.c[0],[0,0,0],FR,FL), at(.065,-.20,14,[0,-.12,0],FR,FL), at(.10,-.035,6,[0,.02,.01],FR,FL),
    at(.24,-.03,3,[0,.07,0],[.13,.17,.24],[-.15,.20,-.30]), at(.457,-.05,9,[0,.05,0],[.13,.26,.26],[-.15,.26,-.24]), at(.70,-.03,6,[0,.03,0],[.13,.05,.21],[-.15,.07,-.21]),
    at(.814,-.05,6,[0,0,0],FR,FL), at(.885,-.24,15,[0,-.12,.01],FR,FL), at(1.05,G.p[1],G.c[0],[0,0,0],FR,FL) ];
  const ch = (c,t) => Array.isArray(j[0][c]) ? j[0][c].map((_,i)=>curve(j.map(k=>[k.t,k[c][i]]),t)) : 0;
  out.jump = { name:'Jump', ...JUMP, keys:bake(JUMP.total, t => { const u = Math.min(JUMP.land,Math.max(JUMP.leave,t))-JUMP.leave;
    return { go:[0,Math.max(0,JUMP.launch*u-JUMP.gravity*u*u/2),0], turn:0, flip:0, rise:0, p:ch('p',t), c:ch('c',t), g:ch('g',t), fr:ch('fr',t), fl:ch('fl',t), d:G.d, e:G.e, l, lw:1, hs, look:0 }; }) };
  return out;
};
const MOBILITY = mobility(G, TUCK);
const EXTRA = {}; // clips for the other weapons, filled in by weapon-moves.js
const prepare = mv => {
  mv.ch = {};
  for (const c of ['root','p','c','g','d','e','fr','fl','l','lw','look','hs','go','turn','flip','rise']) {
    const ks = mv.keys.filter(k => c in k); if (!ks.length) continue; const v = ks[0][c];
    mv.ch[c] = Array.isArray(v) ? v.map((_,i)=>ks.map(k=>[k.t,k[c][i]])) : ks.map(k=>[k.t,k[c]]);
  }
};
[MOVES, DEFENCE, REACT, FINISH, MOBILITY].forEach(set => Object.values(set).forEach(prepare));
function samplePose(id, t) {
  const o = {};
  for (const [c,k] of Object.entries((MOVES[id] || DEFENCE[id] || REACT[id] || FINISH[id] || MOBILITY[id] || EXTRA[id]).ch)) o[c] = Array.isArray(k[0][0]) ? k.map(a=>curve(a,t)) : curve(k,t);
  return o;
}

// Axe moves. See weapon-moves.js for the format; it loads this file and joins everything up.
const AXE = ({ ready, from, free, attack, L, R }) => {
const guard = { p:[0,-.08,0], c:[5,10,0], g:[.09,.98,.46], d:[-.12,.84,.53], e:[-.2,-.53,.82], hs:.18 };
const AG = { t:.15, root:0, p:[.02,-.12,-.05], c:[3,-14,0], g:[.20,1.14,.32], d:[.14,.94,.30], e:[-.2,-.3,.9], ...free, hs:.18 };
// The left hand slides along the shaft: together for the swing, apart for control.
const axe1 = [ ready(guard,0,0), AG,
  { t:.36, root:0, p:[.06,-.14,-.13], c:[-3,-52,5], g:[.37,1.27,-.03], d:[.60,.56,-.57], e:[.3,.6,.7], hs:.25 },
  { t:.50, root:.06, p:[.06,-.14,-.13], c:[-5,-60,7], g:[.37,1.28,-.09], d:[.60,.48,-.64], e:[.3,.7,.6], hs:.25, fr:[.13,.10,.35], fl:[-.15,0,-.20] },
  { t:.53, d:[.83,.52,-.20], e:[-.05,.4,.92] },
  { t:.565, root:.38, c:[6,-24,2], g:[.33,1.17,.36], d:[.78,.36,.51], e:[-.55,-.1,.85], hs:.20 },
  { t:.60, root:.54, p:[0,-.19,.05], c:[14,6,-3], g:[.10,1.08,.55], d:[.12,.10,.99], e:[-.95,-.3,.1], hs:.18, fr:[.13,0,.78], fl:[-.15,.08,.12] },
  { t:.65, root:.58, c:[18,26,-6], g:[-.13,.97,.50], d:[-.50,-.14,.85], e:[-.80,-.4,-.4] },
  { t:.72, root:.58, p:[-.03,-.22,.06], c:[20,42,-8], g:[-.27,.90,.30], d:[-.88,-.24,.42], e:[-.4,-.4,-.8], fl:[-.15,.08,.20] },
  { t:.78, root:.58, p:[-.03,-.22,.06], c:[20,44,-8], g:[-.28,.90,.27], d:[-.90,-.24,.36], e:[-.35,-.4,-.85], fr:[.13,0,.78], fl:[-.15,.08,.20], ...free, hs:.18 },
  { t:.98, root:.58, c:[19,42,-7], g:[-.27,.91,.29], d:[-.88,-.20,.42], e:[-.35,-.4,-.85], fr:[.13,0,.78], fl:[-.15,.08,.20] },
  ready(guard,1.30,.58) ];
const axe2 = [ from(axe1,.78),
  { t:.11, e:[0,-1,0] },
  { t:.22, root:.02, p:[-.05,-.19,.02], c:[12,60,-6], g:[-.31,1.02,.10], d:[-.84,.10,-.53], e:[-.5,.2,.8], hs:.22, fl:[-.17,.10,-.12] },
  { t:.38, root:.10, p:[-.05,-.18,.02], c:[10,66,-6], g:[-.30,1.05,.07], d:[-.72,.14,-.68], e:[-.65,.1,.75], hs:.22, fl:[-.17,.10,.20] },
  { t:.415, d:[-.98,.13,-.17], e:[-.17,.1,.98] },
  { t:.46, root:.36, c:[10,32,-1], g:[-.17,1.08,.42], d:[-.76,.11,.64], e:[.64,.1,.76] },
  { t:.50, root:.44, p:[0,-.17,.05], c:[10,4,1], g:[.03,1.07,.55], d:[-.10,.10,.99], e:[1,.1,.1], hs:.18, fr:[.13,0,.20], fl:[-.16,0,.60] },
  { t:.55, root:.46, c:[8,-20,3], g:[.27,1.10,.44], d:[.64,.16,.75], e:[.75,0,-.64] },
  { t:.62, root:.46, p:[.03,-.14,.03], c:[4,-38,4], g:[.41,1.14,.24], d:[.94,.30,.14], e:[.15,0,-.98] },
  { t:.68, root:.46, p:[.03,-.14,.03], c:[4,-40,4], g:[.42,1.16,.20], d:[.93,.36,.02], e:[.05,0,-1], fr:[.13,0,.20], fl:[-.16,0,.60], ...free, hs:.18 },
  { t:.86, root:.46, c:[4,-37,4], g:[.41,1.14,.23], d:[.94,.33,.10], e:[.1,0,-1], fr:[.13,0,.20], fl:[-.16,0,.60] },
  { t:1.04, fr:[.13,.05,.46], fl:[-.16,0,.46] },
  ready(guard,1.20,.46) ];
const axe3 = [ from(axe2,.68),
  { t:.11, e:[.6,-.8,0] },
  { t:.26, root:0, p:[0,-.08,-.03], c:[-5,-18,1], g:[.17,1.48,.28], d:[.36,.80,-.48], e:[0,.5,.8], hs:.25, fr:[.13,.05,-.06] },
  { t:.48, root:.03, p:[0,-.02,-.05], c:[-9,-4,0], g:[.03,1.52,.26], d:[.02,.70,-.71], e:[0,.71,.70], hs:.17, fr:[.14,.19,.10] },
  { t:.61, root:.08, p:[0,-.01,-.05], c:[-11,-3,0], g:[.03,1.53,.23], d:[.01,.62,-.78], e:[0,.78,.62], hs:.16, fr:[.14,.23,.24], fl:[-.16,0,.14] },
  { t:.637, d:[0,.95,-.31], e:[0,.31,.95] },
  { t:.667, root:.42, c:[3,2,0], g:[.02,1.43,.495], d:[0,.88,.47], e:[0,-.47,.88], hs:.18, fr:[.13,.08,.66] },
  { t:.70, root:.56, p:[0,-.20,.04], c:[18,6,0], g:[0,1.07,.56], d:[0,.22,.98], e:[0,-.98,.22], hs:.18, fr:[.13,0,.80], fl:[-.16,.08,.22] },
  { t:.75, root:.60, c:[32,8,0], g:[0,.80,.58], d:[0,-.36,.93], e:[0,-.93,-.36] },
  { t:.80, root:.60, p:[0,-.28,.03], c:[38,8,0], g:[0,.70,.50], d:[0,-.44,.90], e:[0,-.90,-.44], fr:[.13,0,.80], fl:[-.16,.08,.26] },
  { t:.86, root:.60, p:[0,-.26,.03], c:[35,8,0], g:[0,.73,.50], d:[0,-.38,.92], e:[0,-.92,-.38] },
  { t:1.18, root:.60, p:[0,-.27,.03], c:[36,8,0], g:[0,.71,.50], d:[0,-.41,.91], e:[0,-.91,-.41], fr:[.13,0,.80], fl:[-.16,.08,.26], ...free, hs:.18 },
  ready(guard,1.55,.60) ];
// Charged: a crouch, a leap with both feet off the ground, and the axe comes down with the landing.
const axeC = [ ready(guard,0,0), AG,
  { t:.40, root:-.04, p:[.03,-.24,-.12], c:[12,-34,3], g:[.34,1.12,-.02], d:[.42,.50,-.75], e:[0,.8,.55], hs:.25, fr:[.13,0,.20], fl:[-.15,0,-.20] },
  { t:.78, root:-.05, p:[.03,-.30,-.13], c:[17,-40,3], g:[.34,1.08,-.08], d:[.40,.34,-.85], e:[0,.9,.4], hs:.25, fr:[.13,0,.20], fl:[-.15,0,-.20] },
  { t:.88, root:0.24, p:[.02,-.04,0], c:[0,-18,1], g:[.27,1.42,.24], d:[.34,.72,-.60], e:[0,.64,.77], hs:.22, fr:[.14,.12,0.44], fl:[-.15,.05,0.04] },
  { t:.98, root:0.86, p:[0,.27,0], c:[-12,-4,0], g:[.03,1.80,.24], d:[.02,.64,-.77], e:[0,.77,.64], hs:.18, fr:[.14,.46,1.08], fl:[-.15,.40,0.6] },
  { t:1.02, d:[.01,.94,-.34], e:[0,.34,.94] },
  { t:1.06, root:1.36, p:[0,.09,.02], c:[4,2,0], g:[.02,1.54,.50], d:[0,.86,.51], e:[0,-.51,.86], hs:.18, fr:[.13,.17,1.63], fl:[-.16,.22,1.07] },
  { t:1.10, root:1.58, p:[0,-.20,.04], c:[20,6,0], g:[0,1.06,.56], d:[0,.20,.98], e:[0,-.98,.20], hs:.18, fr:[.13,0,1.82], fl:[-.16,.08,1.3] },
  { t:1.15, root:1.62, c:[36,8,0], g:[0,.76,.58], d:[0,-.36,.93], e:[0,-.93,-.36] },
  { t:1.20, root:1.62, p:[0,-.32,.03], c:[42,8,0], g:[0,.68,.50], d:[0,-.38,.925], e:[0,-.925,-.38], fr:[.13,0,1.82], fl:[-.16,.08,1.3] },
  { t:1.28, root:1.62, p:[0,-.29,.03], c:[38,8,0], g:[0,.72,.50], d:[0,-.32,.95], e:[0,-.95,-.32] },
  { t:1.54, root:1.62, p:[0,-.30,.03], c:[39,8,0], g:[0,.70,.50], d:[0,-.35,.94], e:[0,-.94,-.35], fr:[.13,0,1.82], fl:[-.16,.08,1.3], ...free, hs:.18 },
  ready(guard,1.95,1.62) ];
// Weapon type: its stance and block, and how it hangs when walking and running.
return { name:'Axe', fits:['talon','broadwing'],
  guard,
    tuck:{ g:[.13,.12,.32], d:[1,.02,0], e:[0,.3,1], hs:.18 },
    hold:{ g:[.05,.99,.40], d:[-.42,.88,.22], e:[.1,-.2,1], hs:.18 },
    carry:{ d:[.10,-.12,.99], e:[.2,-.97,-.12] }, runCarry:{ d:[.14,-.10,.98], e:[.2,-.97,-.10] },
  attacks: {
    slash1: attack('Side chop','Right to left',[.60,.70,.78,.92,1.30],axe1,L),
    slash2: attack('Backhand hook','Level, left to right',[.50,.60,.68,.85,1.20],axe2,R),
    slash3: attack('Overhead chop','Straight down from overhead',[.70,.80,null,1.30,1.55],axe3,L,{ heavy:true }),
    thrust: attack('Charged leaping chop','Down from a jump',[1.10,1.20,null,1.65,1.95],axeC,L,{ heavy:true, glint:.80 }) },
  // Changes to the shared defence, reaction and round-end clips, by clip and time in seconds.
  patch: {
    stagger:{ .27:{ e:[.9,0,-.3] }, .38:{ g:[.47,.80,.32], d:[.45,-.10,.88], e:[.9,0,-.45] }, .48:{ g:[.44,.60,.26], d:[.42,-.12,.90], e:[.9,0,-.42] }, .76:{ g:[.44,.61,.26], d:[.42,-.12,.90], e:[.9,0,-.42] },
      1.06:{ g:[.44,.60,.26], d:[.42,-.12,.90], e:[.9,0,-.42] }, 1.28:{ g:[.30,.80,.40], d:[.15,.25,.95], e:[.4,-.9,.2] } },
    defeat:{ .28:{ d:[.45,-.10,.88], e:[.9,0,-.45] } },
    victory:{ .30:{ d:[.50,-.12,.85], e:[.85,-.3,-.5] }, .46:{ g:[.49,.86,.08], d:[.76,-.50,.20], e:[-.1,-.3,-.95] }, .64:{ d:[.62,-.16,-.76], e:[-.7,-.4,-.5] }, .90:{ d:[.54,-.16,-.82], e:[-.75,-.4,-.45] } } } };
};

// Spear moves. See weapon-moves.js for the format; it loads this file and joins everything up.
const SPEAR = ({ ready, from, free, attack, L, R }) => {
const guard = { p:[0,-.08,0], c:[4,42,0], g:[-.20,.95,.39], d:[.16,.20,.96], e:[0,-.96,.20], hs:.42 };
// The spear is held with the right hand leading and the shaft past the left hip, so the body stays turned.
const SG = { t:.15, root:0, p:[-.01,-.11,-.06], c:[4,38,0], g:[-.24,1.00,.27], d:[.14,.11,.98], e:[0,-.98,.11], ...free, hs:.42 };
const spear1 = [ ready(guard,0,0), SG,
  // Coiled low: hands drawn back to the left hip, weight on the rear leg, front foot off the ground.
  { t:.27, root:0, p:[-.03,-.20,-.17], c:[-3,16,0], g:[-.30,.91,.06], d:[.12,.12,.98], e:[0,-.98,.12], hs:.38 },
  { t:.38, root:.02, p:[-.03,-.22,-.19], c:[-4,12,0], g:[-.31,.90,.02], d:[.12,.11,.98], e:[0,-.98,.11], hs:.38, fr:[.13,.10,.30], fl:[-.15,0,-.20] },
  { t:.42, root:.23, c:[5,40,0], g:[-.24,.99,.40], d:[.11,.07,.99], e:[0,-1,.07] },
  { t:.45, root:.38, p:[0,-.19,.05], c:[12,56,0], g:[-.15,1.04,.66], d:[.07,.03,.99], e:[0,-1,.03], hs:.42, fr:[.13,0,.62], fl:[-.15,.06,-.02] },
  { t:.52, root:.40, c:[13,62,0], g:[-.14,1.04,.70], d:[.06,.02,.99], e:[0,-1,.02] },
  { t:.60, root:.40, p:[0,-.17,.04], c:[10,52,0], g:[-.18,1.05,.54], d:[.09,.04,.99], e:[0,-1,.04], fr:[.13,0,.62], fl:[-.15,.05,.04], ...free, hs:.42 },
  { t:.74, root:.40, c:[9,49,0], g:[-.19,1.05,.50], d:[.11,.06,.99], e:[0,-1,.06], fr:[.13,0,.62], fl:[-.15,.05,.06] },
  ready(guard,1.05,.40) ];
const spear2 = [ from(spear1,.60),
  // Drawn high beside the head, point tipped down, then driven at the face.
  { t:.14, root:.02, p:[-.02,-.11,-.09], c:[-2,26,-2], g:[-.30,1.22,.14], d:[.12,-.04,.99], e:[0,-1,-.04], hs:.38, fl:[-.15,.07,-.22] },
  { t:.27, root:.05, p:[-.02,-.09,-.13], c:[-4,20,-2], g:[-.31,1.27,.07], d:[.12,-.07,.99], e:[0,-1,-.07], hs:.38, fr:[.13,.08,.32], fl:[-.15,0,-.14] },
  { t:.32, root:.25, c:[6,44,0], g:[-.24,1.24,.42], d:[.11,-.01,.99], e:[0,-1,0] },
  { t:.35, root:.34, p:[0,-.15,.05], c:[12,57,0], g:[-.16,1.13,.65], d:[.07,.05,.99], e:[0,-1,.05], hs:.42, fr:[.13,0,.56], fl:[-.15,.06,-.02] },
  { t:.42, root:.35, c:[13,62,0], g:[-.15,1.12,.68], d:[.06,.07,.99], e:[0,-1,.06] },
  { t:.52, root:.35, p:[0,-.15,.04], c:[9,54,0], g:[-.19,1.11,.54], d:[.09,.06,.99], e:[0,-1,.06], fr:[.13,0,.56], fl:[-.15,.05,.02], ...free, hs:.42 },
  { t:.65, root:.35, c:[8,50,0], g:[-.19,1.09,.50], d:[.11,.08,.99], e:[0,-1,.08], fr:[.13,0,.56], fl:[-.15,.05,.02] },
  ready(guard,.95,.35) ];
const spear3 = [ from(spear2,.52),
  // The spear is carried round to the left until it points a little behind, then swings past the front to behind the right.
  { t:.18, root:.02, p:[-.03,-.14,0], c:[6,68,-3], g:[-.38,1.08,.44], d:[-.55,.10,.83], e:[.83,0,.55], hs:.26, fl:[-.17,.08,-.14] },
  { t:.33, root:.06, p:[-.03,-.17,-.02], c:[8,82,-4], g:[-.42,1.06,.33], d:[-.97,.10,-.10], e:[-.10,0,.97], hs:.18, fl:[-.17,.09,.08] },
  { t:.43, root:.08, p:[-.03,-.18,-.02], c:[8,85,-4], g:[-.41,1.05,.30], d:[-.97,.10,-.20], e:[-.20,0,.97], hs:.18, fl:[-.17,.10,.14] },
  { t:.50, root:.29, c:[8,68,-1], g:[-.38,1.04,.42], d:[-.93,.06,.36], e:[.36,0,.93], hs:.24 },
  { t:.55, root:.38, p:[0,-.17,.05], c:[9,42,1], g:[-.19,1.03,.54], d:[.14,.03,.99], e:[.99,0,-.14], hs:.40, fr:[.13,0,.21], fl:[-.16,0,.46] },
  { t:.61, root:.40, c:[8,-8,2], g:[.14,1.07,.48], d:[.96,.03,.26], e:[.26,0,-.96] },
  { t:.68, root:.40, p:[.03,-.17,.04], c:[6,-44,3], g:[.36,1.07,.24], d:[.90,.05,-.43], e:[-.43,0,-.90] },
  { t:.74, root:.40, c:[6,-48,3], g:[.38,1.07,.20], d:[.87,.06,-.49], e:[-.49,0,-.87] },
  { t:.90, root:.40, p:[.03,-.16,.04], c:[6,-46,3], g:[.37,1.07,.22], d:[.89,.06,-.45], e:[-.45,0,-.89], fr:[.13,0,.21], fl:[-.16,0,.46], ...free, hs:.42 },
  { t:1.08, c:[5,8,1], g:[.08,1.05,.48], d:[.70,.10,.70], e:[.5,-.8,0], fr:[.13,.05,.46], fl:[-.16,0,.36] },
  ready(guard,1.25,.40) ];
// Charged: the back foot slides back into a deep, wide crouch, then a running lunge behind the point.
const spearC = [ ready(guard,0,0), SG,
  { t:.27, fl:[-.15,.06,-.36] },
  { t:.40, root:-.03, p:[-.04,-.24,-.23], c:[-2,8,0], g:[-.32,.97,-.01], d:[.13,.03,.99], e:[0,-1,.03], hs:.36, fr:[.13,0,.20], fl:[-.15,0,-.50] },
  { t:.68, root:-.04, p:[-.04,-.27,-.24], c:[-4,3,0], g:[-.33,.94,-.07], d:[.13,.03,.99], e:[0,-1,.03], hs:.36, fr:[.13,0,.20], fl:[-.15,0,-.50] },
  { t:.77, root:.02, p:[-.04,-.26,-.23], c:[0,4,0], g:[-.33,.94,-.06], d:[.13,.03,.99], e:[0,-1,.03], hs:.36, fr:[.13,.10,.28], fl:[-.15,0,-.50] },
  { t:.84, root:0.77, c:[11,34,0], g:[-.25,1.00,.36], d:[.11,.05,.99], e:[0,-1,.05], fr:[.13,.12,1.18], fl:[-.15,.12,0.3] },
  { t:.90, root:1.5, p:[0,-.24,.06], c:[16,58,0], g:[-.15,.97,.68], d:[.07,.06,.99], e:[0,-1,.06], hs:.42, fr:[.13,0,1.86], fl:[-.15,.08,1.08] },
  { t:1.00, root:1.6, p:[0,-.25,.06], c:[17,62,0], g:[-.15,.96,.70], d:[.07,.06,.99], e:[0,-1,.06], fr:[.13,0,1.88], fl:[-.15,.08,1.16] },
  { t:1.26, root:1.6, p:[0,-.24,.05], c:[15,59,0], g:[-.17,.96,.64], d:[.08,.06,.99], e:[0,-1,.06], fr:[.13,0,1.88], fl:[-.15,.08,1.18], ...free, hs:.42 },
  ready(guard,1.65,1.60) ];
// Weapon type: its stance and block, and how it hangs when walking and running.
return { name:'Spear', fits:['longbill'],
  guard,
    tuck:{ g:[.18,.12,.32], d:[1,.02,0], e:[0,.3,-1], hs:.36 },
    hold:{ c:[2,10,0], g:[.08,1.10,.42], d:[.46,.87,.14], e:[0,-.14,.98], hs:.42 },
    carry:{ d:[.08,.06,.99], e:[0,-.99,.06] }, runCarry:{ d:[.10,.02,.99], e:[0,-.99,.02] },
  attacks: {
    slash1: attack('First thrust','Straight, chest high',[.45,.55,.60,.75,1.05],spear1,L),
    slash2: attack('Second thrust','Straight, a little higher',[.35,.45,.52,.65,.95],spear2,L),
    slash3: attack('Wide sweep','Level, from far left to far right',[.50,.70,null,1.05,1.25],spear3,R,{ heavy:true, ahead:.55 }),
    thrust: attack('Charged lunge','Long straight lunge',[.90,1.00,null,1.40,1.65],spearC,L,{ heavy:true, glint:.60 }) },
  // Changes to the shared defence, reaction and round-end clips, by clip and time in seconds.
  patch: {
    jolt:{ .03:{ c:[-6,6,0], g:[.09,1.13,.35], d:[.42,.90,.04], e:[0,-.04,1] }, .13:{ c:[-3,7,0], g:[.09,1.10,.37], d:[.43,.89,.07], e:[0,-.07,1] } },
    parryL:{ 0:{ c:[6,20,0], g:[-.02,1.12,.46], d:[-.10,.99,.06], e:[-.6,-.1,.8] }, .06:{ c:[6,22,0], g:[-.03,1.12,.47], d:[-.12,.99,.06], e:[-.6,-.1,.8] },
      .12:{ c:[8,44,-3], g:[-.21,1.12,.42], d:[-.62,.78,.04], e:[-.3,-.3,.9] }, .20:{ c:[8,48,-3], g:[-.23,1.12,.40], d:[-.66,.75,.02], e:[-.3,-.3,.9] } },
    parryR:{ 0:{ c:[6,10,0], g:[.10,1.10,.46], d:[.34,.88,.33], e:[.8,-.5,.2] }, .06:{ c:[6,8,0], g:[.11,1.10,.46], d:[.36,.87,.33], e:[.8,-.5,.2] },
      .12:{ c:[8,-12,3], g:[.26,1.10,.40], d:[.87,.45,.18], e:[.4,-.9,0] }, .20:{ c:[8,-15,3], g:[.28,1.10,.38], d:[.90,.40,.16], e:[.4,-.9,0] } },
    // Between the right side and the left hip the shaft goes upright, so the butt swings round the body.
    recoilR:{ .09:{ d:[.55,.80,.05] }, .20:{ g:[.55,1.14,.14], d:[.24,.97,.08] }, .34:{ c:[-4,-28,2], g:[.54,1.08,.18], d:[.28,.95,-.10], e:[.2,-.1,1] },
      .52:{ c:[10,-12,0], g:[.36,1.07,.39], d:[.34,.94,.00], e:[0,-.1,1], l:[-.32,.92,.30] }, .67:{ c:[8,18,0], g:[.06,1.00,.45], d:[.36,.88,.30], e:[0,-.3,.9], l:[-.28,.92,.28] } },
    recoilL:{ .09:{ g:[-.07,1.12,.37], d:[-.62,.76,.15], lw:0, l:[-.42,1.05,.20] }, .20:{ c:[-11,46,-4], g:[-.16,1.10,.40], d:[-.66,.74,.10], lw:0, l:[-.43,.95,.16] }, .34:{ c:[-4,46,-2], g:[-.18,1.10,.40], d:[-.62,.78,.06], lw:0, l:[-.43,.92,.16] },
      .52:{ c:[10,42,0], g:[-.16,1.07,.44], d:[-.20,.97,.08], e:[0,-.2,1], lw:0, l:[-.40,.88,.14] }, .67:{ c:[8,42,0], g:[-.14,.99,.44], d:[.22,.86,.46], e:[0,-.5,.9], lw:0, l:[-.38,.88,.10] } },
    // Kneeling, the fighter hangs on to the upright spear with its butt on the ground.
    stagger:{ .09:{ d:[.18,.98,.02] }, .27:{ g:[.46,.86,.28], d:[.12,.99,.04], e:[0,-.1,1] }, .38:{ g:[.42,.76,.34], d:[.14,.98,.10], e:[0,-.1,1] }, .48:{ g:[.38,.74,.38], d:[.06,.99,.08], e:[0,-.1,1] }, .76:{ g:[.38,.74,.38], d:[.09,.99,.10], e:[0,-.1,1] },
      1.06:{ g:[.38,.74,.38], d:[.05,.99,.08], e:[0,-.1,1] }, 1.28:{ c:[12,18,0], g:[.06,.95,.47], d:[.32,.95,.02], e:[0,-.1,1], l:[-.28,.85,.24] }, 1.38:{ g:[-.14,.96,.44], d:[.32,.74,.59], e:[0,-.6,.7] } },
    hitL:{ .05:{ c:[-6,18,-13], g:[-.14,.93,.38], d:[.34,.20,.92], e:[0,-1,.2] }, .13:{ c:[2,22,-9], g:[-.15,.93,.38], d:[.28,.20,.94], e:[0,-1,.2] } },
    hitR:{ .05:{ c:[-6,60,13], g:[-.27,.93,.40], d:[-.02,.20,.98], e:[0,-1,.2] }, .13:{ c:[2,58,9], g:[-.26,.93,.40], d:[.04,.20,.98], e:[0,-1,.2] } },
    hitH:{ .06:{ c:[30,40,0], g:[-.25,.83,.42], d:[.14,.02,.99], e:[0,-1,0] }, .17:{ c:[22,40,3], g:[-.25,.84,.42], d:[.14,.08,.99], e:[0,-1,0] } },
    defeat:{ .07:{ g:[.20,1.05,.34], d:[.28,.96,-.06], e:[0,.1,1] }, .15:{ g:[.38,.98,.36], d:[.06,.99,-.14], e:[0,.14,.99] }, .28:{ g:[.48,.80,.14], d:[.16,.52,.84], e:[0,-.84,.5] }, .48:{ g:[.58,.60,-.12], d:[.22,.14,.97], e:[.97,0,-.22] }, .66:{ d:[.25,0,.97], e:[.97,0,-.25] }, .74:{ d:[.25,.03,.97], e:[.97,0,-.25] },
      .86:{ d:[.25,0,.97], e:[.97,0,-.25] }, 1.10:{ d:[.25,0,.97], e:[.97,0,-.25] } },
    // The winner stands the spear on its butt and points with the empty hand.
    victory:{ .15:{ g:[-.20,1.00,.44], d:[.30,.78,.55], e:[0,-.6,.8] }, .30:{ g:[.10,.98,.42], d:[.35,.93,.10], e:[0,-.1,1] }, .46:{ g:[.34,.80,.28], d:[.10,.99,.08], e:[0,-.1,1] }, .64:{ g:[.38,.745,.06], d:[.03,1,.02], e:[0,0,1] }, .90:{ g:[.37,.74,.02], d:[.03,1,.02], e:[0,0,1] } } } };
};

// Moves for the axe and spear, in the same format as moves.js. Load moves.js first.
// Sizes and meshes come from weapons/weapons.json. Each set is drawn for the first weapon named under fits. A second
// weapon of the type plays the same clips at its own speed.
// One channel is new: hs, how far the left hand sits behind the right along the shaft, in metres (0.18 on the sword).
// Clip ids are the weapon type, an underscore and the sword clip's name, such as axe_slash1 or spear_parryL.
const sets = [AXE, SPEAR];
const weaponMoves = ({ G, HOLD, EXTRA, prepare, MOVES, DEFENCE, REACT, FINISH, walkPose, runPose, sprintPose, mobility }) => {
// Tools for the weapon files. Every attack leaves the guard the same way for its first 0.15 s, so a tap and a hold look alike.
const free = { lw:1, l:[-.1,1.1,.42] };
const ready = (guard, t, root) => ({ t, root, ...guard, ...free, fr:[.13,0,.20+root], fl:[-.15,0,-.20+root] });
// The next attack in a combo starts in the exact pose the last one chains from.
const from = (keys, t) => { const k = keys.find(x => x.t === t); return { ...k, t:0, root:0, fr:[k.fr[0],k.fr[1],k.fr[2]-k.root], fl:[k.fl[0],k.fl[1],k.fl[2]-k.root] }; };
const attack = (name, cut, [hit,end,chain,guard,total], keys, side, more) => ({ name, cut, hit, end, chain, guard, total, side, ...more, keys });
const WEAPONS = {};
['axe','spear'].forEach((type,i) => { WEAPONS[type] = sets[i]({ ready, from, free, attack, L:'parryL', R:'parryR' }); });
// Everything else is the sword's clip with this weapon's guard and block put in, plus the weapon's own patch keys.
const same = (a, b) => a && b && a.every((v,i) => v === b[i]);
const refit = (clip, type, id) => {
  const { guard, hold, patch:all } = WEAPONS[type], patch = all[id] || {};
  const keys = clip.keys.map(k => { const n = { ...k };
    if (same(k.g,G.g) && same(k.d,G.d)) Object.assign(n, guard);
    else if (same(k.g,HOLD.g) && same(k.d,HOLD.d)) Object.assign(n, hold);
    if ('g' in n || 'lw' in n) n.hs = guard.hs;
    return Object.assign(n, patch[k.t]); });
  for (const t in patch) if (!keys.some(k => k.t === +t)) keys.push({ t:+t, ...patch[t] }); // a time the sword clip has no key at
  keys.sort((a,b) => a.t-b.t);
  return { ...clip, keys };
};
for (const type in WEAPONS) {
  const w = WEAPONS[type];
  Object.values(w.attacks).forEach((m,i) => { m.next = i<2 ? type+'_slash'+(i+2) : null; });
  const clips = { ...w.attacks };
  for (const set of [DEFENCE, REACT, FINISH]) for (const id in set) clips[id] = refit(set[id], type, id);
  Object.assign(clips, mobility(w.guard, w.tuck)); // dash, roll and jump
  for (const id in clips) { prepare(clips[id]); EXTRA[type+'_'+id] = clips[id]; }
  // Walking, running and sprinting keep the sword's steps. Only the way the weapon hangs at the right side changes.
  const mix = (a, b, k) => a.map((v,i) => v+(b[i]-v)*k);
  w.walkPose = (phase, vr, vf, relax=1) => { const q = walkPose(phase, vr, vf, relax), s = walkPose(phase, vr, vf, 1), g = w.guard;
    q.p[1] += (g.p[1]-G.p[1])*(1-relax); q.c = q.c.map((v,i) => v+(g.c[i]-G.c[i])*(1-relax));
    q.g = mix(g.g, s.g, relax); q.d = mix(g.d, w.carry.d, relax); q.e = mix(g.e, w.carry.e, relax); q.hs = g.hs; return q; };
  w.runPose = (phase, vr, vf) => Object.assign(runPose(phase, vr, vf), w.runCarry, { hs:w.guard.hs });
  w.sprintPose = (phase, vr, vf) => Object.assign(sprintPose(phase, vr, vf), w.runCarry, { hs:w.guard.hs });
}
return WEAPONS;
};
const WEAPONS = weaponMoves({ G, HOLD, EXTRA, prepare, MOVES, DEFENCE, REACT, FINISH, walkPose, runPose, sprintPose, mobility });

export { G, HOLD, EXTRA, MOVES, DEFENCE, REACT, FINISH, WALK, RUN, SPRINT, RIPOSTE, lockAfterParry, riposteStep, walkPose, runPose, sprintPose, samplePose, curve, HEADINGS, PIVOT, DASH, ROLL, JUMP, WEAPONS as MOVE_SETS };
