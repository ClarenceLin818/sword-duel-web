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
    name:'Charged thrust', cut:'Level lunge, one-handed', hit:.80, end:.90, chain:null, guard:1.30, total:1.55, glint:.50, damage:25, posture:24, next:null,
    keys:[
      guard(0,0), gather,
      { t:.34, root:0, p:[.03,-.15,-.12], c:[5,-52,0], g:[.31,1.05,-.04], d:[-.05,.03,1], e:[0,-1,0], lw:0, l:[-.06,1.18,.46] },
      { t:.55, root:0, p:[.04,-.19,-.17], c:[7,-60,0], g:[.33,1.04,-.14], d:[-.05,.02,1], e:[0,-1,0], lw:0, l:[-.05,1.17,.47], fr:[.13,0,.20], fl:[-.15,0,-.20] },
      { t:.60, root:.20, p:[.04,-.21,-.15], c:[8,-62,0], g:[.33,1.04,-.17], d:[-.05,.02,1], e:[0,-1,0], fr:[.13,.09,.46], fl:[-.15,0,-.20] },
      { t:.66, root:.80, p:[.03,-.09,-.07], c:[7,-58,0], g:[.33,1.07,-.14], d:[-.05,.02,1], e:[0,-1,0], lw:0, l:[-.10,1.14,.42], fr:[.13,.25,1.16], fl:[-.15,.12,.40] },
      { t:.72, root:1.45, p:[.02,-.05,0], c:[7,-40,0], g:[.32,1.09,-.02], d:[-.04,.02,1], e:[0,-1,0], lw:0, l:[-.16,1.12,.34], fr:[.13,.26,1.84], fl:[-.15,.24,1.08] },
      { t:.77, root:1.95, p:[.01,-.14,.03], c:[11,-10,0], g:[.22,1.06,.30], d:[-.03,.02,1], e:[0,-1,0], lw:0, l:[-.27,1.03,.10], fr:[.13,.11,2.30], fl:[-.15,.17,1.56] },
      { t:.80, root:2.20, p:[0,-.24,.05], c:[15,34,0], g:[.03,1.07,.62], d:[-.02,.03,1], e:[0,-1,0], lw:0, l:[-.36,.92,-.22], fr:[.13,0,2.55], fl:[-.15,.08,1.81] },
      { t:.90, root:2.30, p:[0,-.25,.05], c:[17,40,0], g:[.02,1.07,.64], d:[-.02,.02,1], e:[0,-1,0], lw:0, l:[-.37,.92,-.24], fr:[.13,0,2.55], fl:[-.15,.08,1.89] },
      { t:1.18, root:2.30, p:[0,-.24,.04], c:[16,37,0], g:[.02,1.07,.61], d:[-.02,0,1], e:[0,-1,0], lw:0, l:[-.36,.94,-.2], fr:[.13,0,2.55], fl:[-.15,.08,1.89] },
      guard(1.55,2.30) ] },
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
  // Blocking a jump attack: the knees give way and the guard is driven down. Starts in the struck pose, so fade in over 0.03 s.
  joltH: { name:'Block, take a jump attack', total:.30, keys:[
    { ...hold(0,-.04), p:[0,-.24,-.10], c:[8,-8,0], g:[.05,.98,.32], d:[-.46,.87,.12], e:[.1,-.1,1], fr:[.14,0,.20], fl:[-.16,0,-.24] },
    { t:.10, root:-.12, p:[0,-.31,-.08], c:[14,-8,0], g:[.05,.92,.34], d:[-.46,.87,.12], fr:[.14,0,.14], fl:[-.16,.02,-.34] },
    { t:.18, root:-.15, p:[0,-.27,-.07], c:[10,-7,0], g:[.05,.94,.35], fr:[.13,0,.07], fl:[-.15,0,-.35] },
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
  // The last three start in the struck pose, so that the hit pause already shows it. Fade them in over 0.03 s, also during the pause.
  hitS: { name:'Slammed by a jump attack', total:.45, act:.30, keys:[
    { t:0, root:-.04, p:[0,-.30,-.12], c:[42,0,0], g:[.14,.72,.46], d:[.14,-.12,.98], e:[0,-.99,-.12], lw:1, l:[-.1,1.1,.42], fr:[.14,0,.18], fl:[-.16,0,-.22] },
    { t:.09, root:-.14, p:[0,-.38,-.10], c:[48,0,4], g:[.16,.62,.46], d:[.16,-.14,.98], e:[0,-.99,-.14], fr:[.15,0,.12], fl:[-.16,.05,-.32] },
    { t:.20, root:-.27, p:[0,-.32,-.08], c:[34,2,3], g:[.14,.72,.46], d:[.14,-.02,.99], e:[0,-1,-.02], fr:[.14,.04,-.04], fl:[-.16,0,-.48] },
    { t:.32, root:-.30, p:[0,-.18,-.04], c:[16,4,1], g:[.09,.86,.44], d:[.06,.24,.97], e:[0,-.97,.24], fr:[.13,0,-.09], fl:[-.15,0,-.49] },
    guard(.45,-.30) ] },
  // On one knee when a critical strike lands. free is when the weapon comes out again; push back CRITICAL.push in all.
  struck: { name:'Critical strike, run through', total:1.15, block:.70, act:.80, free:.35, keys:[
    { t:0, root:0, p:[0,-.33,-.12], c:[36,-4,0], g:[.38,.80,.38], d:[.45,-.42,.79], e:[0,-.88,-.47], lw:0, l:[-.34,.74,.36], fr:[.16,0,.24], fl:[-.14,.07,-.26] },
    { t:.12, root:-.04, p:[0,-.30,-.14], c:[42,-2,0], g:[.40,.76,.40], d:[.45,-.38,.81], e:[0,-.9,-.42], lw:0, l:[-.32,.72,.42], fr:[.16,0,.24], fl:[-.14,.07,-.26] },
    { t:.35, root:-.05, p:[0,-.32,-.13], c:[38,-3,2], g:[.39,.76,.39], d:[.45,-.38,.81], e:[0,-.9,-.42], lw:0, l:[-.33,.70,.40], fr:[.16,0,.24], fl:[-.14,.07,-.26] },
    { t:.44, root:-.32, p:[0,-.18,-.12], c:[-16,-10,4], g:[.47,1.10,.16], d:[.72,.52,.20], e:[.5,-.8,0], lw:0, l:[-.47,1.12,.18], fr:[.15,.08,.02], fl:[-.16,.04,-.50] },
    { t:.58, root:-.78, p:[0,-.26,-.10], c:[-4,-14,3], g:[.48,.96,.20], d:[.80,.10,.45], e:[.2,-.95,0], lw:0, l:[-.45,.94,.24], fr:[.16,.05,-.50], fl:[-.17,0,-1.08] },
    { t:.74, root:-1.0, p:[0,-.27,-.04], c:[20,-8,0], g:[.38,.84,.36], d:[.45,-.12,.88], e:[0,-1,-.1], lw:0, l:[-.30,.82,.36], fr:[.15,0,-.78], fl:[-.16,0,-1.24] },
    { t:.92, root:-1.0, p:[0,-.16,0], c:[12,0,0], g:[.18,.92,.41], d:[.16,.20,.96], e:[0,-.96,.2], lw:1, l:[-.1,1.1,.42], fr:[.13,0,-.80], fl:[-.15,0,-1.21] },
    guard(1.15,-1.0) ] },
  struckDown: { name:'Critical strike, driven down', total:1.15, block:.70, act:.80, free:.35, keys:[
    { t:0, root:0, p:[0,-.38,-.10], c:[44,-4,8], g:[.38,.70,.36], d:[.55,-.35,.76], e:[0,-.9,-.4], lw:0, l:[-.36,.56,.36], fr:[.16,0,.24], fl:[-.14,.07,-.26] },
    { t:.08, root:-.03, p:[0,-.44,-.12], c:[66,0,8], g:[.40,.42,.36], d:[.75,-.22,.62], e:[0,-.94,-.33], lw:0, l:[-.34,.12,.44], fr:[.17,0,.24], fl:[-.15,.07,-.26] },
    { t:.17, root:-.04, p:[0,-.41,-.12], c:[58,0,7], g:[.40,.46,.38], d:[.75,-.22,.62], e:[0,-.94,-.33], lw:0, l:[-.34,.10,.44], fr:[.17,0,.24], fl:[-.15,.07,-.26] },
    { t:.38, root:-.05, p:[0,-.42,-.12], c:[60,0,6], g:[.40,.45,.38], d:[.75,-.22,.62], e:[0,-.94,-.33], lw:0, l:[-.34,.10,.44], fr:[.17,0,.24], fl:[-.15,.07,-.26] },
    { t:.50, root:-.34, p:[0,-.26,-.12], c:[14,-10,3], g:[.46,.84,.24], d:[.80,.16,.40], e:[.2,-.9,0], lw:0, l:[-.45,.84,.24], fr:[.16,.07,.0], fl:[-.16,.03,-.56] },
    { t:.64, root:-.84, p:[0,-.28,-.10], c:[0,-14,2], g:[.48,.92,.20], d:[.80,.10,.45], e:[.2,-.95,0], lw:0, l:[-.45,.92,.24], fr:[.16,.05,-.56], fl:[-.17,0,-1.14] },
    { t:.78, root:-1.0, p:[0,-.27,-.04], c:[20,-8,0], g:[.38,.84,.36], d:[.45,-.12,.88], e:[0,-1,-.1], lw:0, l:[-.30,.82,.36], fr:[.15,0,-.78], fl:[-.16,0,-1.24] },
    { t:.94, root:-1.0, p:[0,-.16,0], c:[12,0,0], g:[.18,.92,.41], d:[.16,.20,.96], e:[0,-.96,.2], lw:1, l:[-.1,1.1,.42], fr:[.13,0,-.80], fl:[-.15,0,-1.21] },
    guard(1.15,-1.0) ] },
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
const SPRINT = { cycle:.36, planted:.17, speed:9, hips:-.095, lean:30, twist:14, pump:.8, knees:.37, cross:1.12, wide:.09, full:5.8, forward:9, other:7.5, loops:{
  sprintForward:[0,9], sprintForwardRight:[6.364,6.364], sprintRight:[7.5,0], sprintBackRight:[5.303,-5.303],
  sprintBack:[0,-7.5], sprintBackLeft:[-5.303,-5.303], sprintLeft:[-7.5,0], sprintForwardLeft:[-6.364,6.364] } };
const sprintPose = (phase, vr, vf) => stride(SPRINT, phase, vr, vf);
// A parry guarantees a hit. The parried fighter can do nothing until the winner's first attack has had time to land, even
// if it starts window seconds after the parry freeze. An attack started within the lock also steps up to step metres
// further than usual, just enough to reach. reach = how far apart two fighters can stand for the first attack to land.
const RIPOSTE = { window:.40, step:.70, spare:.05, reach:{ quillblade:2.28, broadwing:2.46, longbill:2.94 } };
const lockAfterParry = firstHit => firstHit+RIPOSTE.window; // firstHit = the winner's first attack, press to hit, at its own speed
const riposteStep = (weapon, gap) => Math.min(RIPOSTE.step, Math.max(0, gap-RIPOSTE.reach[weapon]+RIPOSTE.spare));
const RECOIL_SIDE = { slash1:'recoilR', slash2:'recoilL', slash3:'recoilR', thrust:'recoilR', charge2:'recoilR', charge3:'recoilR' };
const HIT_SIDE = { slash1:'hitL', slash2:'hitR', slash3:'hitH', thrust:'hitH', charge2:'hitH', charge3:'hitH' };
const PARRY_SIDE = { slash1:'parryL', slash2:'parryR', slash3:'parryL', thrust:'parryL', charge2:'parryL', charge3:'parryL' };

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
const ROLL = { total:.70, distance:4.5, act:.58, block:.54, safe:[.05,.35] };
// launch m/s upwards at leave. gravity slows the rise, and the stronger fall pulls down from the top on, both m/s².
const JUMP = { total:.86, leave:.10, land:.62, height:1.355, launch:9.6, gravity:34, fall:48, act:.76, block:.72 };
// Height of the feet and upward speed, air seconds after leaving the ground.
const jumpArc = air => { const top=JUMP.launch/JUMP.gravity, s=air-top; return s<0 ? { h:JUMP.launch*air-JUMP.gravity*air*air/2, v:JUMP.launch-JUMP.gravity*air } : { h:JUMP.launch*top/2-JUMP.fall*s*s/2, v:-JUMP.fall*s }; };
const spinY = (v,a) => { const s=Math.sin(a*Math.PI/180), c=Math.cos(a*Math.PI/180); return [v[0]*c+v[2]*s, v[1], v[2]*c-v[0]*s]; };
const spinX = (v,a) => { const s=Math.sin(a*Math.PI/180), c=Math.cos(a*Math.PI/180); return [v[0], v[1]*c-v[2]*s, v[1]*s+v[2]*c]; };
const bodyToWorld = (q, v) => { const u = spinX(v.map((x,i)=>x-PIVOT[i]), q.flip).map((x,i)=>x+PIVOT[i]); u[1] += q.rise; return spinY(u, q.turn).map((x,i)=>x+q.go[i]); };
const worldToBody = (q, v) => { const u = spinY(v.map((x,i)=>x-q.go[i]), -q.turn); u[1] -= q.rise; return spinX(u.map((x,i)=>x-PIVOT[i]), -q.flip).map((x,i)=>x+PIVOT[i]); };
// tuck is how the weapon is held in a roll: level and pointing right, along the axis the body turns about, so it never digs in.
const TUCK = { g:[.13,.12,.32], d:[1,.02,.0], e:[0,.3,-1], hs:.18 };
// How far the tucked body is lifted so that it touches the floor without sinking in, by time.
const RISE = { forward:[[0,0],[.067,0],[.10,.17],[.133,.37],[.167,.42],[.20,.32],[.217,.19],[.233,.02],[.25,-.17],[.27,-.215],[.30,-.155],[.333,-.10],[.367,-.035],[.39,.015],[.42,0]],
  back:[[0,0],[.05,0],[.083,.03],[.10,.03],[0.133,-0.03],[0.167,-0.1],[0.2,-0.15],[0.233,-0.18],[0.267,0.14],[0.3,0.36],[0.333,0.43],[0.367,0.39],[0.4,0.31],[0.433,0.17],[0.467,0]] };
// far: how many metres a dash goes, for a mob who only steps aside.
const mobility = (G, tuck, far=DASH.distance) => {
  const out = {}, step = (x,a,b) => { x=Math.min(1,Math.max(0,(x-a)/(b-a))); return x*x*(3-2*x); };
  const mix = (a,b,k) => a.map((v,i)=>v+(b[i]-v)*k), FR = [.13,0,.20], FL = [-.15,0,-.20], hs = G.hs ?? .18, l = [-.1,1.1,.42];
  const bake = (total, pose) => { const n = Math.round(total*60), keys = []; for (let i=0;i<=n;i++) { const t=Math.min(total,i/60); keys.push({ t, root:0, ...pose(t) }); } return keys; };
  for (const [name, a] of Object.entries(HEADINGS)) {
    const dir = spinY([0,0,1], a), right = dir[0], fwd = dir[2];
    // The foot on the side it is going leaves first, and the other pushes off and catches up. The guard stays up throughout.
    const rightLeads = fwd > .1 || (Math.abs(fwd) <= .1 && right > 0);
    out['dash'+name] = { name:'Dash', ...DASH, distance:far, go:dir.map(x=>x*far), keys:bake(DASH.total, t => {
      const along = x => far*step(x, DASH.from, DASH.to), s = along(t), low = step(t,0,.08)*(1-step(t,.24,.36)), drive = step(t,.01,.09)*(1-step(t,.17,.30)), stop = step(t,.18,.27)*(1-step(t,.28,.36));
      const foot = (home, leads) => { const lag = leads ? -.008 : .014, q = along(t-lag)-s, u = Math.min(1,Math.max(0,(t-lag-DASH.from)/(DASH.to-DASH.from))); return [home[0]+right*q, (leads?.07:.10)*Math.sin(Math.PI*u), home[2]+fwd*q]; };
      return { go:[right*s,0,fwd*s], turn:0, flip:0, rise:0, p:[G.p[0]+right*(.07*drive-.06*stop), G.p[1]-.10*low, G.p[2]+fwd*(.07*drive-.06*stop)],
        c:[G.c[0]+fwd*((fwd>0?13:5)*drive-(fwd>0?7:3)*stop)+4*low, G.c[1]-right*(right>0?8:2)*drive, 0], g:[G.g[0]+right*(.06*drive-.05*stop), G.g[1]-.08*low, G.g[2]+fwd*((fwd>0?.13:.08)*drive-(fwd>0?.09:.05)*stop)], d:G.d, e:G.e, l, lw:1, hs, look:-fwd*4*drive,
        fr:foot(FR,rightLeads), fl:foot(FL,!rightLeads) }; }) };
    // Sideways and forwards it dives over in the direction it is going. The three backward ones go over the shoulders instead.
    const over = Math.abs(a) > 100 ? -1 : 1, face = over > 0 ? a : a-180*Math.sign(a), D = ROLL.distance;
    // Most of the way is covered in the dive. The last .58 m, while the feet come down, are the same as in the shorter roll before it.
    const go = [[0,0],[.05,.08],[.12,.76],[.20,1.74],[.30,2.92],[.40,D-.58],[.48,D-.22],[.58,D-.03],[.64,D]], TOUCH = .42;
    const body = t => { const s = curve(go,t); return { go:[right*s,0,fwd*s], turn:face*step(t,.01,.12)*(1-step(t,.44,.62)), flip:over*curve([[0,0],[.04,0],[.12,42],[.20,130],[.30,245],[.38,322],[.46,360]],t), rise:curve(RISE[over>0?'forward':'back'],t) }; };
    // The back uncurls as the tumble ends, so the fighter comes up without bowing a second time.
    const uncurl = over > 0 ? [[0,G.c[0]],[.06,45],[.12,90],[.16,96],[.30,96],[.38,60],[.46,32],[.56,20],[.70,G.c[0]]] : [[0,G.c[0]],[.06,18],[.12,58],[.20,96],[.36,96],[.46,60],[.56,26],[.70,G.c[0]]];
    const bend = t => curve(uncurl, t);
    const tucked = { fr:[.11,.02,.14], fl:[-.11,.02,.06] }, settled = body(TOUCH);
    const foot = (t, q, home, tuckFoot, lift, down) => {
      if (t < lift) return worldToBody(q, home);
      const end = [home[0]+right*D, 0, home[2]+fwd*D], first = bodyToWorld(settled, tuckFoot); first[1] = 0;
      const k = step(t, down, down+.12), late = [...mix(first,end,k)]; late[1] = .06*Math.sin(Math.PI*k);
      const early = worldToBody(q, home), landed = worldToBody(q, late), hold = mix(early, tuckFoot, step(t,lift,lift+.06));
      return mix(hold, landed, step(t,TOUCH-.06,TOUCH)); };
    out['roll'+name] = { name:'Roll', ...ROLL, go:dir.map(x=>x*D), keys:bake(ROLL.total, t => {
      const q = body(t), k = step(t,.0,.11)*(1-step(t,.40,.64)), w = step(t,.0,.10)*(1-step(t,.44,.64)), rightFirst = over > 0 || right > 0;
      return { ...q, p:mix(G.p,[0,-.37,-.06],k), c:[bend(t), G.c[1]*(1-k), 0], look:(bend(t)-G.c[0]*(1-k))*.72*k, g:mix(G.g,[tuck.g[0], tuck.g[1]+.36*(1-Math.min(1,bend(t)/96)), tuck.g[2]+.06*(1-Math.min(1,bend(t)/96))],w), d:mix(G.d,tuck.d,w), e:mix(G.e,tuck.e,w), l, lw:1, hs:hs+(tuck.hs-hs)*w,
        fr:foot(t,q,FR,tucked.fr,.075,rightFirst?.43:.50), fl:foot(t,q,FL,tucked.fl,.06,rightFirst?.50:.43) }; }) };
  }
  const at = (t, p, c, g, fr, fl) => ({ t, p:[G.p[0],p,G.p[2]], c:[c,G.c[1],0], g:G.g.map((v,i)=>v+g[i]), fr, fl });
  const j = [ at(0,G.p[1],G.c[0],[0,0,0],FR,FL), at(.065,-.20,14,[0,-.12,0],FR,FL), at(.10,-.035,6,[0,.02,.01],FR,FL),
    at(.20,-.03,3,[0,.07,0],[.13,.17,.24],[-.15,.20,-.30]), at(.382,-.05,9,[0,.05,0],[.13,.26,.26],[-.15,.26,-.24]), at(.54,-.03,6,[0,.03,0],[.13,.05,.21],[-.15,.07,-.21]),
    at(.62,-.05,6,[0,0,0],FR,FL), at(.69,-.26,16,[0,-.12,.01],FR,FL), at(.86,G.p[1],G.c[0],[0,0,0],FR,FL) ];
  const ch = (c,t) => Array.isArray(j[0][c]) ? j[0][c].map((_,i)=>curve(j.map(k=>[k.t,k[c][i]]),t)) : 0;
  out.jump = { name:'Jump', ...JUMP, keys:bake(JUMP.total, t => { const u = Math.min(JUMP.land,Math.max(JUMP.leave,t))-JUMP.leave;
    return { go:[0,Math.max(0,jumpArc(u).h),0], turn:0, flip:0, rise:0, p:ch('p',t), c:ch('c',t), g:ch('g',t), fr:ch('fr',t), fl:ch('fl',t), d:G.d, e:G.e, l, lw:1, hs, look:0 }; }) };
  return out;
};
const MOBILITY = mobility(G, TUCK);
const EXTRA = {}; // clips for the other weapons, filled in by weapon-moves.js
const prepare = mv => {
  mv.ch = {};
  for (const c of ['root','p','c','g','d','e','fr','fl','l','lw','ld','le','look','hs','go','turn','flip','rise','hy']) {
    const ks = mv.keys.filter(k => c in k); if (!ks.length) continue; const v = ks[0][c];
    mv.ch[c] = Array.isArray(v) ? v.map((_,i)=>ks.map(k=>[k.t,k[c][i]])) : ks.map(k=>[k.t,k[c]]);
  }
};
[MOVES, DEFENCE, REACT, FINISH, MOBILITY].forEach(set => Object.values(set).forEach(prepare));
// A throw lets go at the top of the arm's swing: the arms, chest and weapon are a little behind the clip's clock until the release, and catch up afterwards (LETGO). Steps and hips keep their times.
const LETGO = { throw:.575, axe_throw:.56, spear_throw:.57, arms:['c','g','d','e','l','lw','ld','le','look','hs'] };
function samplePose(id, t) {
  const o = {}, mv = MOVES[id] || DEFENCE[id] || REACT[id] || FINISH[id] || MOBILITY[id] || EXTRA[id], top = LETGO[id];
  const late = top ? (t < mv.release ? t*top/mv.release : top+(t-mv.release)*(mv.total-top)/(mv.total-mv.release)) : t;
  for (const [c,k] of Object.entries(mv.ch)) { const u = top && LETGO.arms.includes(c) ? late : t; o[c] = Array.isArray(k[0][0]) ? k.map(a=>curve(a,u)) : curve(k,u); }
  return o;
}

// Axe moves. See weapon-moves.js for the format; it loads this file and joins everything up.
const AXE = ({ ready, from, free, attack, L, R }) => {
const guard = { p:[0,-.08,0], c:[5,10,0], g:[.09,.98,.46], d:[-.12,.84,.53], e:[-.2,-.53,.82], hs:.18 };
const AG = { t:.15, root:0, p:[.02,-.12,-.05], c:[3,-14,0], g:[.20,1.14,.32], d:[.14,.94,.30], e:[-.2,-.3,.9], ...free, hs:.18 };
// The left hand slides along the shaft: together for the swing, apart for control.
const axe1 = [ ready(guard,0,0), AG,
  { t:.36, root:0, p:[.06,-.14,-.13], c:[-4,-66,6], g:[.36,1.27,-.16], d:[.34,.50,-.80], e:[.75,.35,.5], hs:.23 },
  { t:.50, root:.06, p:[.06,-.14,-.13], c:[-7,-80,9], g:[.31,1.27,-.30], d:[-.12,.30,-.95], e:[.99,.0,-.12], hs:.21, fr:[.13,.10,.35], fl:[-.15,0,-.20] },
  { t:.515, d:[.45,.42,-.79], e:[.87,.05,.49] }, { t:.535, d:[.86,.46,-.20], e:[.20,.05,.98] },
  { t:.565, root:.38, c:[6,-24,2], g:[.33,1.17,.36], d:[.78,.36,.51], e:[-.55,-.1,.85], hs:.20 },
  { t:.60, root:.54, p:[0,-.19,.05], c:[14,6,-3], g:[.10,1.08,.55], d:[.12,.10,.99], e:[-.95,-.3,.1], hs:.18, fr:[.13,0,.78], fl:[-.15,.08,.12] },
  { t:.65, root:.58, c:[18,26,-6], g:[-.13,.97,.50], d:[-.50,-.14,.85], e:[-.80,-.4,-.4] },
  { t:.72, root:.58, p:[-.03,-.22,.06], c:[20,50,-9], g:[-.31,.92,.23], d:[-.93,-.24,.27], e:[-.25,-.3,-.92], fl:[-.15,.08,.20] },
  { t:.78, root:.58, p:[-.03,-.22,.06], c:[20,53,-9], g:[-.32,.92,.20], d:[-.95,-.24,.16], e:[-.15,-.25,-.95], fr:[.13,0,.78], fl:[-.15,.08,.20], ...free, hs:.18 },
  { t:.98, root:.58, c:[19,50,-8], g:[-.31,.93,.23], d:[-.94,-.20,.26], e:[-.25,-.25,-.93], fr:[.13,0,.78], fl:[-.15,.08,.20] },
  ready(guard,1.30,.58) ];
const axe2 = [ from(axe1,.78),
  { t:.11, e:[0,-1,0] },
  { t:.22, root:.02, p:[-.05,-.19,.02], c:[12,72,-7], g:[-.32,1.02,.06], d:[-.62,.10,-.78], e:[-.78,.1,.62], hs:.20, fl:[-.17,.10,-.12] },
  { t:.38, root:.10, p:[-.05,-.18,.02], c:[9,84,-7], g:[-.31,1.05,-.02], d:[-.10,.16,-.98], e:[-.99,.05,.10], hs:.18, fl:[-.17,.10,.20] },
  { t:.40, d:[-.62,.15,-.77], e:[-.78,.05,.62] }, { t:.42, d:[-.98,.13,-.15], e:[-.15,.1,.98] },
  { t:.46, root:.36, c:[10,32,-1], g:[-.17,1.08,.42], d:[-.76,.11,.64], e:[.64,.1,.76] },
  { t:.50, root:.44, p:[0,-.17,.05], c:[10,4,1], g:[-.02,1.07,.51], d:[-.38,.10,.92], e:[.92,.1,.38], hs:.18, fr:[.13,0,.20], fl:[-.16,0,.60] },
  { t:.55, root:.46, c:[8,-20,3], g:[.27,1.10,.44], d:[.64,.16,.75], e:[.75,0,-.64] },
  { t:.62, root:.46, p:[.03,-.14,.03], c:[3,-46,5], g:[.41,1.14,.16], d:[.94,.29,.10], e:[.1,0,-.99] },
  { t:.68, root:.46, p:[.03,-.14,.03], c:[3,-49,5], g:[.41,1.16,.12], d:[.94,.34,-.03], e:[-.03,0,-1], fr:[.13,0,.20], fl:[-.16,0,.60], ...free, hs:.18 },
  { t:.86, root:.46, c:[3,-46,5], g:[.41,1.14,.15], d:[.94,.32,.06], e:[.06,0,-1], fr:[.13,0,.20], fl:[-.16,0,.60] },
  { t:1.04, fr:[.13,.05,.46], fl:[-.16,0,.46] },
  ready(guard,1.20,.46) ];
const axe3 = [ from(axe2,.68),
  { t:.11, e:[.6,-.8,0] },
  { t:.26, root:0, p:[0,-.08,-.03], c:[-5,-18,1], g:[.17,1.48,.28], d:[.36,.80,-.48], e:[0,.5,.8], hs:.25, fr:[.13,.05,-.06] },
  { t:.48, root:.03, p:[0,-.02,-.05], c:[-12,-32,2], g:[.25,1.47,.10], d:[.08,.28,-.96], e:[0,.96,.28], hs:.15, fr:[.14,.19,.10] },
  { t:.61, root:.08, p:[0,-.01,-.05], c:[-16,-38,3], g:[.27,1.47,-.02], d:[.06,-.20,-.975], e:[0,.975,-.22], hs:.14, fr:[.14,.23,.24], fl:[-.16,0,.14] },
  { t:.625, g:[.24,1.52,.12], d:[.05,.45,-.89], e:[0,.89,.45] }, { t:.645, d:[.02,.95,-.31], e:[0,.31,.95] },
  { t:.667, root:.42, c:[3,2,0], g:[.02,1.43,.495], d:[0,.88,.47], e:[0,-.47,.88], hs:.18, fr:[.13,.08,.66] },
  { t:.70, root:.56, p:[0,-.20,.04], c:[18,6,0], g:[0,1.07,.56], d:[0,.22,.98], e:[0,-.98,.22], hs:.18, fr:[.13,0,.80], fl:[-.16,.08,.22] },
  { t:.75, root:.60, c:[32,8,0], g:[0,.80,.58], d:[0,-.36,.93], e:[0,-.93,-.36] },
  { t:.80, root:.60, p:[0,-.28,.03], c:[38,8,0], g:[0,.70,.50], d:[0,-.44,.90], e:[0,-.90,-.44], fr:[.13,0,.80], fl:[-.16,.08,.26] },
  { t:.86, root:.60, p:[0,-.26,.03], c:[35,8,0], g:[0,.73,.50], d:[0,-.38,.92], e:[0,-.92,-.38] },
  { t:1.18, root:.60, p:[0,-.27,.03], c:[36,8,0], g:[0,.71,.50], d:[0,-.41,.91], e:[0,-.91,-.41], fr:[.13,0,.80], fl:[-.16,.08,.26], ...free, hs:.18 },
  ready(guard,1.55,.60) ];
// Charged: a crouch, a long, high leap (3.40 m, off the ground from about 0.72 to 1.10), and the axe comes down with the landing.
const axeC = [ ready(guard,0,0), AG,
  { t:.40, root:-.04, p:[.03,-.24,-.12], c:[12,-46,4], g:[.35,1.12,-.10], d:[.28,.34,-.90], e:[.2,.9,.38], hs:.23, fr:[.13,0,.20], fl:[-.15,0,-.20] },
  { t:.64, root:-.05, p:[.03,-.33,-.13], c:[17,-58,5], g:[.37,1.02,-.16], d:[.16,.06,-.98], e:[.2,.97,.06], hs:.20, fr:[.13,0,.20], fl:[-.15,0,-.20] },
  { t:.70, root:.18, p:[.02,-.20,-.06], c:[12,-32,2], fr:[.14,.08,.40], fl:[-.15,0,-.20] },
  { t:.75, root:.62, p:[.02,.03,0], c:[2,-20,1], g:[.28,1.46,.20], d:[.34,.70,-.63], e:[0,.67,.74], hs:.22, fr:[.14,.26,.88], fl:[-.15,.12,.30] },
  { t:.80, fl:[-.15,.42,.94] },
  { t:.86, root:1.70, p:[0,.51,0], c:[-15,-24,2], g:[.26,1.94,.06], d:[.08,.16,-.985], e:[0,.985,.16], hs:.15, fr:[.14,.76,1.96], fl:[-.15,.60,1.36] },
  { t:.94, root:2.36, p:[0,.58,0], c:[-18,-36,3], g:[.27,2.03,-.03], d:[.06,-.20,-.975], e:[0,.975,-.22], hs:.14, fr:[.14,.80,2.64], fl:[-.15,.72,2.06] },
  { t:1.02, root:2.96, p:[0,.38,.01], c:[-9,-12,1], g:[.17,1.89,.24], d:[.03,.80,-.60], e:[0,.60,.80], hs:.17, fr:[.13,.50,3.25], fl:[-.16,.52,2.67] },
  { t:1.06, root:3.21, p:[0,.13,.02], c:[4,2,0], g:[.02,1.58,.50], d:[0,.86,.51], e:[0,-.51,.86], hs:.18, fr:[.13,.20,3.48], fl:[-.16,.26,2.92] },
  { t:1.10, root:3.38, p:[0,-.20,.04], c:[20,6,0], g:[0,1.06,.56], d:[0,.20,.98], e:[0,-.98,.20], hs:.18, fr:[.13,0,3.60], fl:[-.16,.08,3.08] },
  { t:1.15, root:3.40, c:[36,8,0], g:[0,.76,.58], d:[0,-.36,.93], e:[0,-.93,-.36] },
  { t:1.20, root:3.40, p:[0,-.32,.03], c:[42,8,0], g:[0,.68,.50], d:[0,-.38,.925], e:[0,-.925,-.38], fr:[.13,0,3.60], fl:[-.16,.08,3.08] },
  { t:1.28, root:3.40, p:[0,-.29,.03], c:[38,8,0], g:[0,.72,.50], d:[0,-.32,.95], e:[0,-.95,-.32] },
  { t:1.54, root:3.40, p:[0,-.30,.03], c:[39,8,0], g:[0,.70,.50], d:[0,-.35,.94], e:[0,-.94,-.35], fr:[.13,0,3.60], fl:[-.16,.08,3.08], ...free, hs:.18 },
  ready(guard,1.95,3.40) ];
// Weapon type: its stance and block, and how it hangs when walking and running.
return { name:'Axe', fits:['broadwing'],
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
    struckDown:{ .08:{ g:[.40,.56,.36], d:[.80,-.10,.58] }, .17:{ g:[.40,.60,.38], d:[.80,-.10,.58] }, .38:{ g:[.40,.59,.38], d:[.80,-.10,.58] } },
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
  { t:.64, root:-.04, p:[-.04,-.27,-.24], c:[-4,3,0], g:[-.33,.94,-.07], d:[.13,.03,.99], e:[0,-1,.03], hs:.36, fr:[.13,0,.20], fl:[-.15,0,-.50] },
  { t:.70, root:.18, p:[-.04,-.26,-.20], c:[0,4,0], g:[-.33,.94,-.06], d:[.13,.03,.99], e:[0,-1,.03], hs:.36, fr:[.13,.10,.44], fl:[-.15,.02,-.46] },
  { t:.76, root:.86, p:[-.03,-.10,-.10], c:[4,12,0], g:[-.32,.99,0], d:[.12,.04,.99], e:[0,-1,.04], hs:.37, fr:[.13,.26,1.24], fl:[-.15,.14,.40] },
  { t:.82, root:1.58, p:[-.02,-.07,-.02], c:[8,26,0], g:[-.28,1.02,.20], d:[.11,.05,.99], e:[0,-1,.05], hs:.38, fr:[.13,.26,1.97], fl:[-.15,.26,1.12] },
  { t:.87, root:2.14, p:[-.01,-.16,.03], c:[13,46,0], g:[-.20,.99,.52], d:[.08,.06,.99], e:[0,-1,.06], hs:.41, fr:[.13,.10,2.50], fl:[-.15,.16,1.68] },
  { t:.90, root:2.40, p:[0,-.24,.06], c:[16,58,0], g:[-.15,.97,.68], d:[.07,.06,.99], e:[0,-1,.06], hs:.42, fr:[.13,0,2.76], fl:[-.15,.08,1.98] },
  { t:1.00, root:2.50, p:[0,-.25,.06], c:[17,62,0], g:[-.15,.96,.70], d:[.07,.06,.99], e:[0,-1,.06], fr:[.13,0,2.78], fl:[-.15,.08,2.06] },
  { t:1.26, root:2.50, p:[0,-.24,.05], c:[15,59,0], g:[-.17,.96,.64], d:[.08,.06,.99], e:[0,-1,.06], fr:[.13,0,2.78], fl:[-.15,.08,2.08], ...free, hs:.42 },
  ready(guard,1.65,2.50) ];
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

// Attacks out of a sprint, a dash, a roll and a jump, for every weapon type. Same format as moves.js, whose files this one
// joins; weapon-moves.js adds the clips as sprintAttack, dashAttack, rollAttack and jumpAttack (axe_ and spear_ in front).
//   sprintAttack starts the moment attack is pressed in a forward sprint. Its travel replaces the slide out of the sprint.
//   dashAttack starts from.dash seconds into any dash, rollAttack from.roll seconds into any roll. What is left of the dash's
//   or roll's own speed then brakes evenly to nothing over carry seconds, in its own direction, on top of the attack's travel. Away from where the
//   fighter faces it takes only carry.away of that time, so that a dash back keeps its attack in reach.
//   critical starts at once when attack is pressed close to an enemy on one knee. See CRITICAL.
//   jumpAttack: the clip's clock is the jump's, and the attack fades in when pressed, between press[0] and press[1]. Up to
//   dive.from the fighter still rises as in any jump, then dives. A press after dive.from starts the clip at dive.from.
//   The weapon's speed doesn't apply.
// Fade every one in over blend seconds from whatever pose the fighter is in, with an even start and end (smoothstep).
// From guard on, walking, running or any other move fades in over leave seconds in the same way.
const SPECIAL = { blend:.10, leave:.18, from:{ dash:.20, roll:.46 }, carry:{ dash:.12, roll:.16, away:.5 }, sprintSpeed:5.5, press:[.10,.40],
  // The dive: time seconds after it starts, the feet are height metres up and the blow lands. See diveGravity.
  dive:{ from:.36, time:.22, height:.466 },
  // The jump attack can't be interrupted: from the moment it starts until this time on its clip, a hit costs health and pauses
  // both fighters for pause seconds, but the attack goes on. Only losing the last health stops it.
  steady:{ jumpAttack:{ until:.67, pause:.10 } },
  // These flash red and can't be blocked or parried, whatever the weapon: a guard does nothing against them.
  // flash: the attacker's whole weapon turns red as a warning, the body keeps its colour. On a charged attack it starts before seconds ahead of the hit, on a
  // jump attack with the attack itself. It is full after rise, starts to fade at hold and is gone at time, or when the blow lands.
  // Being hit ends it for good: only the body flashes then. glint is the flash at the weapon's tip, charged attacks only: it starts
  // at the clip's glint time, as before, but in red. size is against the old one.
  unparryable:{ moves:['thrust','charge2','charge3','jumpAttack'], flash:{ color:'#ff1026', before:.40, rise:.05, hold:.18, time:.32 },
    glint:{ color:'#ff1026', size:1.5, time:.20 } },
  // [damage, posture] in the order sprint, dash, roll, jump. The posture is before the doubling for blocked hits.
  hits:{ quillblade:[[12,16],[6,9],[8,12],[23,16]], broadwing:[[21,28],[11,15],[15,21],[30,12]], longbill:[[16,16],[9,9],[12,12],[24,12]] },
  // Furthest distance between the fighters at contact, as reach in weapon-stats.json: without the attack's own travel.
  reach:{ quillblade:[1.96,2.05,1.96,2.02], broadwing:[1.96,1.91,1.88,1.99], longbill:[2.58,2.57,2.53,2.54] } };
// How heavy the jump attack and the critical strike feel. None of it changes when or how far an attack hits.
const IMPACT = {
  // Every other attack: seconds both fighters freeze on a clean hit, by the attacker's weapon. strong is added for heavy ones
  // (third, charged and sprint attacks). block is the pause when it is blocked. push: metres the one who was hit slides back, [normal, heavy].
  weight:{ hit:{ quillblade:.08, broadwing:.14, longbill:.10, bare:.08 }, strong:.02, block:{ quillblade:.03, broadwing:.05, longbill:.03, bare:0 },
    push:{ quillblade:[.20,.30], broadwing:[.30,.40], longbill:[.20,.30], bare:[.20,.20] } },
  // jumpAttack: seconds both fighters freeze when it hits. The slam is when the weapon meets the floor.
  // One that hits nobody holds its landing pose: the clip stands still at missed.at for missed.time seconds, then goes on.
  jumpAttack:{ pause:{ quillblade:.16, broadwing:.20, longbill:.16 }, slam:.70, hurt:'hitS', missed:{ at:.90, time:.20 } },
  critical:{ pause:.25, hurt:{ quillblade:'struck', broadwing:'struckDown', longbill:'struck' } },
  // Camera. shake is the strength both games already use; dip is a single nod downwards in degrees that is over after about
  // 0.35 s: dip * (s/.05) * exp(1-s/.05), s seconds after the blow. [own blow, opponent's blow on you].
  shake:{ jumpHit:[2.4,2.0], slam:[.9,.5], critical:[2.8,2.4], pull:[.8,.8] },
  dip:{ jumpHit:[1.2,1.6], slam:[.5,.25], critical:[1.4,1.8], pull:[0,0] }, slamRange:5,
  // Dust: chunks thrown out from the floor, and a flat ring. out and up are metres, life seconds.
  dust:{ chunks:10, size:[.05,.11], out:[.45,1.05], up:.42, life:.50, ring:[.15,1.15], ringLife:.28, scale:{ quillblade:1, broadwing:1.35, longbill:.9 } } };
// Attack pressed on the ground near an enemy on one knee. The strike's own steps are travel; the rest of the way to the
// contact distance is added or taken off, spread from .03 s after the start to .05 s before the hit.
const CRITICAL = { from:{ quillblade:2.4, broadwing:2.5, longbill:3.0 }, until:1.30, contact:{ quillblade:1.30, broadwing:1.40, longbill:1.85 }, push:1.0, angle:60,
  // The pale streak behind the blade: this long before the hit it starts (the axe is already fast by then), and in the hit pause it runs out in fade seconds.
  streak:{ from:{ quillblade:.06, broadwing:.15, longbill:.06 }, fade:.09 },
  damage:{ quillblade:45, broadwing:54, longbill:40 } }; // no posture damage: the strike ends the stagger
// weapon: its name, or bare. heavy as in the attack's data. A thrown weapon counts as a normal hit.
const hitPause = (weapon, heavy) => +(IMPACT.weight.hit[weapon]+(heavy ? IMPACT.weight.strong : 0)).toFixed(3);
const criticalStep = (weapon, gap, travel) => gap-CRITICAL.contact[weapon]-travel;
// The gravity (m/s², downwards) that brings a fighter at height h with upward speed v to the blow in time. It holds until landing.
const diveGravity = (h, v) => { const { time, height } = SPECIAL.dive; return Math.max(19.6, 2*(h+v*time-height)/(time*time)); };
const specialMoves = (type, { guard, jump, chainPose, L, R }) => {
  const free = { lw:1, l:[-.1,1.1,.42] }, hs = guard.hs ?? .18, sword = type==='sword', spear = type==='spear';
  const ready = (t, root) => ({ t, root, ...guard, ...free, hs, fr:[.13,0,.20+root], fl:[-.15,0,-.20+root] });
  const clip = (name, cut, [hit,end,chain,guardAt,total], keys, side, more) => ({ name, cut, hit, end, chain, guard:guardAt, total, side, next:null, ...more, keys });
  // legs and arms are keyed apart, because the running steps are the same whatever the hands do.
  const join = (body, arms) => [...body, ...arms].sort((a,b)=>a.t-b.t).reduce((o,k)=>{ const p=o[o.length-1]; if (p&&Math.abs(p.t-k.t)<1e-6) Object.assign(p,k); else o.push({...k}); return o; }, []);
  const S = {};
  // Moves the keys of an attack drawn at one pace to another. Both lists: hit, end, guard, total.
  const pace = (keys, was, now) => { const a=[0,...was], b=[0,...now]; return keys.map(k => { let i=1; while (i<a.length-1 && k.t>a[i]) i++;
    return { ...k, t:+(b[i-1]+(k.t-a[i-1])/(a[i]-a[i-1])*(b[i]-b[i-1])).toFixed(4) }; }); };

  // Sprint: two long strides behind a weapon drawn far back, then one wide cut. The spear stays levelled at the target.
  // The body starts at the full sprint speed and only ever slows down, so nothing jerks between the sprint and the cut.
  const run = (h, end, g, total, far) => { const x = t => +(far*(1-(1-Math.min(1,t/end))**(9*end/far))).toFixed(3); return [
    ...[.03,.06,.10,.14,.18,.22,.27,.32,.37,.42,.47].filter(t => t<end-.02).map(t => ({ t, root:x(t) })),
    { t:0, root:0, p:[0,-.08,.02], c:[14,-6,0], fr:[.13,0,.20], fl:[-.15,.12,-.30] },
    { t:h*.12, root:x(h*.12), fr:[.13,0,.20] },
    { t:h*.25, root:x(h*.25), fr:[.13,.13,x(h*.25)-.38] },
    { t:h*.40, root:x(h*.40), p:[.02,-.10,.02], fr:[.13,.20,x(h*.40)-.18], fl:[-.14,0,x(h*.40)+.26] },
    { t:h*.62, root:x(h*.62), p:[.03,-.12,.02], fr:[.13,.20,x(h*.62)+.10], fl:[-.14,0,x(h*.40)+.26] },
    { t:h*.85, root:x(h*.85), p:[.02,-.13,.02], fr:[.13,.09,x(h*.85)+.36], fl:[-.14,.10,x(h*.40)+.48] },
    { t:h, root:x(h), p:[0,-.20,.03], fr:[.13,0,far+.26], fl:[-.15,.07,far-.38] },
    { t:end, root:far, p:[-.02,-.23,.03], fr:[.13,0,far+.26], fl:[-.15,.08,far-.36] },
    { t:g-.12, root:far, p:[-.02,-.22,.03], fr:[.13,0,far+.26], fl:[-.15,.08,far-.36], ...free, hs },
    ready(total,far) ]; };
  if (sword) S.sprintAttack = clip('Running cut','Level, right to left',[.34,.43,null,.76,1.00], join(run(.34,.43,.76,1.00,2.3), pace([
    { t:0, g:[.34,.80,.08], d:[.30,-.10,.95], e:[0,-.99,-.10], ...free },
    { t:.08, c:[13,-20,1], g:[.42,.90,.08], d:[.72,-.02,.35], e:[.2,-.8,.3] },
    { t:.18, c:[12,-40,2], g:[.41,1.02,-.08], d:[.80,.06,-.60], e:[.6,.1,.8] },
    { t:.36, c:[10,-50,3], g:[.41,1.05,-.13], d:[.72,.10,-.69], e:[.69,.1,.72] },
    { t:.41, c:[11,-22,0], g:[.31,1.05,.32], d:[.80,.06,.59], e:[-.59,0,.80] },
    { t:.45, c:[14,6,-2], g:[.08,1.03,.55], d:[.08,.02,.99], e:[-.99,0,.08] },
    { t:.49, c:[16,26,-4], g:[-.13,.99,.48], d:[-.62,-.04,.78], e:[-.78,0,-.62] },
    { t:.55, c:[17,42,-6], g:[-.27,.96,.28], d:[-.95,-.06,.30], e:[-.30,0,-.95] },
    { t:.88, c:[16,40,-6], g:[-.26,.95,.29], d:[-.93,-.06,.36], e:[-.36,0,-.93] } ], [.45,.55,1.00,1.25], [.34,.43,.76,1.00])), L, { heavy:true });
  else if (!spear) S.sprintAttack = clip('Running chop','Wide, right to left',[.42,.51,null,.88,1.15], join(run(.42,.51,.88,1.15,2.3), pace([
    { t:0, g:[.30,.84,.14], d:[.30,.10,.95], e:[.2,-.97,.05], ...free, hs },
    { t:.10, c:[12,-20,1], g:[.40,1.00,.12], d:[.74,.32,.35], e:[.3,-.5,.6], hs:.20 },
    { t:.24, c:[7,-62,5], g:[.36,1.19,-.14], d:[.40,.38,-.83], e:[.8,.25,.5], hs:.23 },
    { t:.44, c:[4,-80,8], g:[.31,1.21,-.27], d:[-.12,.24,-.96], e:[.99,0,-.12], hs:.21 },
    { t:.458, d:[.45,.36,-.82], e:[.87,.05,.49] }, { t:.482, d:[.89,.38,-.20], e:[.2,.05,.98] },
    { t:.515, c:[9,-24,2], g:[.33,1.12,.35], d:[.80,.26,.54], e:[-.55,-.05,.85], hs:.20 },
    { t:.55, c:[15,6,-3], g:[.10,1.05,.55], d:[.12,.06,.99], e:[-.97,-.2,.1], hs },
    { t:.60, c:[19,26,-6], g:[-.13,.95,.50], d:[-.50,-.14,.85], e:[-.80,-.4,-.4] },
    { t:.65, c:[21,51,-9], g:[-.31,.91,.23], d:[-.95,-.22,.20], e:[-.2,-.25,-.94] },
    { t:1.03, c:[20,50,-9], g:[-.31,.92,.23], d:[-.94,-.20,.26], e:[-.25,-.25,-.93] } ], [.55,.65,1.15,1.45], [.42,.51,.88,1.15])), L, { heavy:true });
  else S.sprintAttack = clip('Running lunge','Level, behind the point',[.38,.47,null,.84,1.08], join(run(.38,.47,.84,1.08,2.2), pace([
    { t:0, c:[12,20,0], g:[-.16,.92,.30], d:[.14,.08,.99], e:[0,-.99,.08], ...free, hs },
    { t:.20, c:[8,20,0], g:[-.29,.95,.08], d:[.13,.04,.99], e:[0,-1,.04], hs:.38 },
    { t:.42, c:[6,14,0], g:[-.31,.95,.02], d:[.13,.03,.99], e:[0,-1,.03], hs:.38 },
    { t:.46, c:[11,38,0], g:[-.24,1.00,.40], d:[.11,.04,.99], e:[0,-1,.04] },
    { t:.50, c:[15,57,0], g:[-.15,1.00,.67], d:[.07,.04,.99], e:[0,-1,.04], hs },
    { t:.60, c:[16,62,0], g:[-.15,.99,.70], d:[.07,.04,.99], e:[0,-1,.04] },
    { t:.98, c:[14,58,0], g:[-.17,.98,.63], d:[.08,.05,.99], e:[0,-1,.05] } ], [.50,.60,1.10,1.35], [.38,.47,.84,1.08])), L, { heavy:true });

  // Dash: a short, quick poke out of the low dash step. It ends there: no combo follows.
  // Travel that only ever slows down.
  const slow = (far, end) => [.15,.3,.45,.6,.8].map(u => ({ t:+(u*end).toFixed(4), root:+(far*(1-(1-u)**2)).toFixed(4) }));
  const poke = (h, end, g, total, far) => [ ...slow(far,end),
    { t:0, root:0, p:[0,-.15,.02], c:[10,-10,0], fr:[.13,0,.20], fl:[-.15,0,-.20], ...free, hs },
    { t:h*.55, p:[.02,-.18,-.01], fr:[.13,.07,.30], fl:[-.15,0,-.20] },
    { t:h, p:[0,-.21,.05], fr:[.13,0,far+.26], fl:[-.15,.06,far-.44] },
    { t:end, root:far, p:[0,-.22,.05], fr:[.13,0,far+.26], fl:[-.15,.07,far-.40] },
    { t:g-.12, root:far, p:[0,-.20,.04], fr:[.13,0,far+.26], fl:[-.15,.07,far-.38], ...free, hs },
    ready(total,far) ];
  if (sword) S.dashAttack = clip('Dash stab','Straight, one-handed',[.20,.27,null,.50,.70], join(poke(.20,.27,.50,.70,.22), pace([
    { t:0, g:[.16,.96,.30], d:[-.02,.20,.98], e:[0,-.98,.20] },
    { t:.15, c:[5,-44,0], g:[.31,1.05,-.04], d:[-.05,.05,1], e:[0,-1,.05], lw:0, l:[-.10,1.14,.42] },
    { t:.20, c:[6,-42,0], g:[.31,1.05,-.02], d:[-.05,.04,1], e:[0,-1,.04], lw:0, l:[-.12,1.12,.38] },
    { t:.28, c:[13,30,0], g:[.04,1.07,.61], d:[-.02,.03,1], e:[0,-1,.03], lw:0, l:[-.36,.94,-.16] },
    { t:.36, c:[14,34,0], g:[.03,1.06,.62], d:[-.02,.02,1], e:[0,-1,.02], lw:0, l:[-.37,.94,-.18] },
    { t:.56, c:[12,28,0], g:[.03,1.05,.58], d:[-.02,.05,1], e:[0,-1,.05], lw:0, l:[-.32,.98,.02] } ], [.28,.36,.68,.90], [.20,.27,.50,.70])), L);
  else if (!spear) S.dashAttack = clip('Dash hook','Short, left to right',[.27,.35,null,.60,.82], join(poke(.27,.35,.60,.82,.24), pace([
    { t:0, g:[-.02,.96,.40], d:[-.40,.60,.69], e:[-.2,-.8,.5] },
    { t:.18, c:[9,58,-5], g:[-.29,1.02,.10], d:[-.78,.16,-.60], e:[-.60,.1,.78], hs:.21 },
    { t:.26, c:[9,64,-5], g:[-.30,1.03,.07], d:[-.66,.16,-.73], e:[-.73,.1,.66], hs:.21 },
    { t:.285, d:[-.98,.13,-.10], e:[-.10,.1,.99] },
    { t:.325, c:[10,28,-1], g:[-.16,1.07,.42], d:[-.76,.11,.64], e:[.64,.1,.76] },
    { t:.36, c:[10,4,1], g:[-.02,1.06,.52], d:[-.38,.08,.92], e:[.92,.1,.38], hs },
    { t:.39, c:[10,-6,2], g:[.10,1.07,.38], d:[-.08,.10,.99], e:[.99,.05,.08] },
    { t:.42, c:[8,-19,3], g:[.26,1.08,.33], d:[.48,.14,.87], e:[.87,0,-.48] },
    { t:.45, c:[5,-40,4], g:[.41,1.08,.20], d:[.97,.22,.05], e:[.05,0,-.99] },
    { t:.68, c:[5,-37,4], g:[.40,1.08,.23], d:[.96,.24,.10], e:[.1,-.1,-.98] } ], [.36,.45,.80,1.05], [.27,.35,.60,.82])), R);
  else S.dashAttack = clip('Dash jab','Straight, waist high',[.23,.30,null,.54,.74], join(poke(.23,.30,.54,.74,.22), pace([
    { t:0, c:[8,36,0], g:[-.22,.92,.30], d:[.14,.12,.98], e:[0,-.98,.12] },
    { t:.17, c:[0,18,0], g:[-.30,.90,.05], d:[.12,.08,.99], e:[0,-.99,.08], hs:.38 },
    { t:.23, c:[0,18,0], g:[-.30,.90,.06], d:[.12,.07,.99], e:[0,-.99,.07], hs:.38 },
    { t:.32, c:[13,56,0], g:[-.15,.99,.66], d:[.07,.02,.99], e:[0,-1,.02], hs },
    { t:.40, c:[14,60,0], g:[-.15,.99,.69], d:[.07,.02,.99], e:[0,-1,.02] },
    { t:.60, c:[11,53,0], g:[-.18,1.00,.56], d:[.09,.05,.99], e:[0,-1,.05] } ], [.32,.40,.72,.95], [.23,.30,.54,.74])), L);

  // Roll: a rising blow out of the crouch. It ends where the second attack ends, so the third one can follow.
  const rise = (h, end, chain, g, total, far) => { const c = chainPose, at = k => ({ ...c, t:k, root:far, fr:[c.fr[0],c.fr[1],c.fr[2]-c.root+far], fl:[c.fl[0],c.fl[1],c.fl[2]-c.root+far] }); return [ ...slow(far,end),
    { t:0, root:0, p:[0,-.30,-.02], c:[22,0,0], fr:[.13,0,.20], fl:[-.15,0,-.20], ...free, hs },
    { t:h*.55, p:[-.02,-.30,.01], fr:[.13,0,.20], fl:[-.16,.07,-.08] },
    { t:h, p:[0,-.17,.05], fr:[.13,0,.20], fl:[-.16,0,far+.14] },
    { t:end, root:far, p:[.02,-.12,.03], fr:[.13,0,.20], fl:[-.16,0,far+.14] },
    at(chain), { ...at(g), t:g-.02 }, { t:(g+total)/2, fr:[.13,.05,far+.08], fl:[-.16,0,far+.06] },
    ready(total,far) ]; };
  if (sword) S.rollAttack = clip('Rising cut','Low left to high right',[.22,.31,.38,.48,.74], join(rise(.22,.31,.38,.48,.74,.22), pace([
    { t:0, g:[-.10,.74,.42], d:[-.45,-.02,.88], e:[-.3,-.9,-.2] },
    { t:.14, c:[24,46,-5], g:[-.28,.66,.14], d:[-.80,-.28,-.52], e:[-.55,.1,.83], },
    { t:.20, c:[23,48,-5], g:[-.28,.66,.13], d:[-.76,-.30,-.58], e:[-.6,.1,.79] },
    { t:.26, c:[15,24,-1], g:[-.18,.80,.40], d:[-.66,-.26,.70], e:[.62,.35,.70] },
    { t:.30, c:[9,4,1], g:[.02,1.00,.54], d:[-.08,.04,.99], e:[.75,.66,.03] },
    { t:.35, c:[4,-18,3], g:[.26,1.18,.42], d:[.50,.50,.70], e:[.70,.30,-.64] },
    { t:.40, c:[2,-32,3], g:[.40,1.24,.26], d:[.72,.66,.20], e:[.45,-.25,-.85] } ], [.30,.40,.62,.92], [.22,.31,.48,.74])), R);
  else if (!spear) S.rollAttack = clip('Rising hook','Low left to high right',[.30,.39,.48,.60,.96], join(rise(.30,.39,.48,.60,.96,.24), pace([
    { t:0, g:[-.08,.76,.44], d:[-.45,.05,.89], e:[-.3,-.9,-.1] },
    { t:.18, c:[24,60,-7], g:[-.29,.73,.10], d:[-.74,-.14,-.66], e:[-.65,.15,.74], hs:.21 },
    { t:.30, c:[23,68,-7], g:[-.29,.74,.06], d:[-.58,-.14,-.80], e:[-.80,.1,.58], hs:.21 },
    { t:.325, d:[-.98,-.16,-.10], e:[-.10,.1,.99] },
    { t:.365, c:[15,26,-1], g:[-.17,.84,.42], d:[-.72,-.18,.67], e:[.62,.30,.72] },
    { t:.40, c:[9,4,1], g:[-.02,1.00,.51], d:[-.36,.05,.93], e:[.77,.58,.27], hs },
    { t:.45, c:[5,-20,3], g:[.27,1.16,.43], d:[.56,.42,.71], e:[.72,.2,-.66] },
    { t:.50, c:[2,-44,5], g:[.41,1.21,.17], d:[.85,.51,.08], e:[.1,-.05,-.99] } ], [.40,.50,.78,1.12], [.30,.39,.60,.96])), R);
  else S.rollAttack = clip('Rising thrust','Upward, from the knees',[.26,.35,.44,.54,.80], join(rise(.26,.35,.44,.54,.80,.20), pace([
    { t:0, c:[20,34,0], g:[-.20,.74,.30], d:[.14,.06,.99], e:[0,-.99,.06] },
    { t:.18, c:[14,20,0], g:[-.30,.70,.06], d:[.12,.16,.98], e:[0,-.98,.16], hs:.38 },
    { t:.25, c:[13,18,0], g:[-.30,.70,.05], d:[.12,.17,.98], e:[0,-.98,.17], hs:.38 },
    { t:.31, c:[12,42,0], g:[-.23,.86,.42], d:[.10,.18,.98], e:[0,-.98,.18] },
    { t:.35, c:[11,56,0], g:[-.15,1.02,.64], d:[.07,.18,.98], e:[0,-.98,.18], hs },
    { t:.45, c:[11,60,0], g:[-.15,1.08,.67], d:[.07,.16,.98], e:[0,-.98,.16] } ], [.35,.45,.70,1.00], [.26,.35,.54,.80])), L);

  // Jump: the weapon goes up on the way, and comes down just before the feet do. The body and legs are the jump's own
  // until the blow, and the landing is deeper and longer than a plain jump's.
  const hit = .58, end = .67, guardAt = 1.00, total = 1.18, UP = .26, DOWN = .50, LAND = .63, deep = sword ? .54 : .69; // the axe head is wider, so it bites sooner
  const over = spear ? [
    { t:.10, c:[4,38,0], g:[-.22,.99,.36], d:[.15,.16,.97], e:[0,-.97,.16], hs },
    { t:UP, c:[-3,24,-2], g:[-.30,1.30,.12], d:[.12,-.22,.97], e:[0,-.97,-.22], hs:.38 },
    { t:DOWN, c:[-5,20,-2], g:[-.31,1.34,.07], d:[.12,-.27,.955], e:[0,-.955,-.27], hs:.38 },
    { t:.54, c:[4,36,0], g:[-.26,1.26,.28], d:[.11,-.25,.96], e:[0,-.96,-.25] },
    { t:hit, c:[18,56,0], g:[-.15,1.03,.64], d:[.07,-.20,.98], e:[0,-.98,-.20], hs },
    { t:end, c:[23,60,0], g:[-.17,.88,.68], d:[.08,-.30,.95], e:[0,-.95,-.30] },
    { t:.72, c:[26,58,0], g:[-.25,.76,.66], d:[.14,-.43,.89], e:[0,-.89,-.43] },
    { t:.77, c:[23,57,0], g:[-.27,.80,.64], d:[.15,-.40,.90], e:[0,-.90,-.40] },
    { t:.82, c:[25,57,0], g:[-.27,.76,.64], d:[.15,-.44,.895], e:[0,-.895,-.44] },
    { t:.95, c:[24,56,0], g:[-.27,.77,.62], d:[.15,-.43,.90], e:[0,-.90,-.43], ...free, hs } ]
  : [ { t:.10, c:[4,4,0], g:[.05,1.02,.42], d:[0,.60,.80], e:[0,-.80,.60], hs },
    sword ? { t:UP, c:[-13,-4,0], g:[.02,1.53,.25], d:[.02,.72,-.69], e:[0,.69,.72], hs:.17 } : { t:UP, c:[-13,-32,2], g:[.25,1.48,.12], d:[.08,.35,-.93], e:[0,.94,.35], hs:.15 },
    sword ? { t:DOWN, c:[-17,-3,0], g:[.02,1.55,.20], d:[.01,.63,-.77], e:[0,.77,.63], hs:.16 } : { t:DOWN, c:[-18,-38,3], g:[.27,1.46,-.03], d:[.06,-.20,-.98], e:[0,.98,-.20], hs:.14 },
    { t:.515, d:[0,.92,-.38], e:[0,.38,.92] },
    { t:.555, c:[4,2,0], g:[.02,1.44,.48], d:[0,.88,.47], e:[0,-.47,.88], hs },
    { t:hit, c:[16,6,0], g:[0,1.08,.56], d:[0,.26,.965], e:[0,-.965,.26], hs },
    { t:.62, c:[28,8,0], g:[0,.82,.62], d:[0,-.30,.954], e:[0,-.954,-.30] },
    { t:end, c:[31,8,0], g:[0,.78,.58], d:[0,-.34,.94], e:[0,-.94,-.34] },
    // The weapon goes on into the floor, bounces a little and stays there.
    { t:.70, c:[44,8,0], g:[0,deep,.60], d:[0,-.48,.877], e:[0,-.877,-.48] },
    { t:.76, c:[38,8,0], g:[0,deep+.10,.57], d:[0,-.36,.933], e:[0,-.933,-.36] },
    { t:.82, c:[42,8,0], g:[0,deep+.03,.58], d:[0,-.45,.893], e:[0,-.893,-.45] },
    { t:.95, c:[40,8,0], g:[0,deep+.04,.57], d:[0,-.44,.898], e:[0,-.898,-.44], ...free, hs } ];
  // Legs and hips come from the jump. In the dive they run through the rest of the jump's fall in less time.
  const { from, time } = SPECIAL.dive, legs = t => jump.keys.reduce((a,k) => Math.abs(k.t-t)<Math.abs(a.t-t) ? k : a);
  const fly = t => Math.max(0, jump.launch*(t-jump.leave)-jump.gravity*(t-jump.leave)**2/2), h0 = fly(from), v0 = jump.launch-jump.gravity*(from-jump.leave), g0 = diveGravity(h0, v0);
  const keep = [], late = [];
  for (let i=0; i*.02<LAND+.03; i++) { const t = +(i*.02).toFixed(2), s = t-from, y = s<=0 ? (t<.10 ? 0 : fly(t)) : t>=LAND ? 0 : Math.max(0, h0+v0*s-g0*s*s/2), go = [0,+y.toFixed(4),0];
    if (t<=from+time-.04+1e-6) { const k = legs(s<=0 ? t : from+s*(jump.land-.08-from)/(time-.04)); keep.push({ t, go, turn:0, flip:0, rise:0, root:0, fr:k.fr, fl:k.fl, p:k.p, look:0 }); } else late.push({ t, go }); }
  S.jumpAttack = clip(spear?'Diving thrust':'Falling chop', spear?'Down behind the point':'Straight down', [hit,end,null,guardAt,total], join(
    [ ...keep, ...late, { t:hit, p:[0,-.08,.04], fr:[.13,.03,.24], fl:[-.15,.05,-.22] }, { t:LAND, p:[0,-.12,.04], fr:[.13,0,.26], fl:[-.15,0,-.22] },
      { t:.71, p:[0,-.39,.03], fr:[.15,0,.32], fl:[-.16,.06,-.26] }, { t:.80, p:[0,-.35,.03], fr:[.15,0,.32], fl:[-.16,.06,-.26] }, { t:.95, p:[0,-.35,.03], fr:[.15,0,.32], fl:[-.16,.06,-.26] },
      { t:total, go:[0,0,0], turn:0, flip:0, rise:0, root:0, look:0, p:guard.p, c:guard.c, g:guard.g, d:guard.d, e:guard.e, hs, fr:[.13,0,.20], fl:[-.15,0,-.20] } ],
    [ { t:0, c:guard.c, g:guard.g, d:guard.d, e:guard.e, ...free, hs }, ...over ]), L, { heavy:true, jump:true, press:SPECIAL.press, launch:jump.launch });

  // Critical strike on an enemy on one knee: a clear wind-up, one deep blow that stays in for 0.35 s, then the weapon is
  // pulled free and the enemy falls back. The contact distance is where the enemy kneels, see CRITICAL.
  const step = (h, far, rise=-.18) => [
    { t:0, root:0, p:guard.p, c:guard.c, fr:[.13,0,.20], fl:[-.15,0,-.20] },
    { t:h*.42, root:far*.10, p:[.02,-.17,-.09], fr:[.13,.05,.28], fl:[-.15,0,-.20] },
    { t:h*.76, root:far*.52, p:[.02,rise,-.10+(rise+.18)*.4], fr:[.13,.10,far*.62+.24], fl:[-.15,.05,-.05] },
    { t:h, root:far, p:[0,-.24,.05], fr:[.13,0,far+.26], fl:[-.15,.07,far-.42] },
    { t:h+.08, root:far, p:[0,-.27,.05] }, { t:h+.30, root:far, p:[0,-.26,.04], fr:[.13,0,far+.26], fl:[-.15,.07,far-.40] },
    { t:h+.42, root:far-.08, p:[0,-.16,-.06], fr:[.13,.02,far+.22], fl:[-.15,0,far-.36] },
    { t:h+.60, root:far-.10, p:[0,-.13,-.03], fr:[.13,0,far+.14], fl:[-.15,0,far-.32] },
    ready(h+.95, far-.10) ];
  const strike = (name, cut, h, far, arms, rise) => { S.critical = clip(name, cut, [h,h+.08,null,+(h+.60).toFixed(2),+(h+.95).toFixed(2)], join(step(h,far,rise), [{ t:0, g:guard.g, d:guard.d, e:guard.e, ...free, hs }, ...arms]), null, { heavy:true, critical:true, free:+(h+.35).toFixed(2) }); };
  if (sword) strike('Critical strike','Straight through',.50,.60, [
    { t:.21, c:[5,-44,0], g:[.32,1.05,-.05], d:[-.05,.02,1], e:[0,-1,.02], lw:0, l:[-.10,1.14,.42] },
    { t:.40, c:[6,-52,0], g:[.32,1.03,-.10], d:[-.04,-.06,1], e:[0,-1,-.06], lw:0, l:[-.08,1.14,.44] },
    { t:.50, c:[17,34,0], g:[.04,.99,.62], d:[-.02,-.07,1], e:[0,-1,-.07], lw:0, l:[-.36,.92,-.14] },
    // Driven in to the hilt, the enemy is hauled up and in by the blade, then the empty hand shoves them off it.
    { t:.59, c:[21,40,0], g:[.03,.95,.65], d:[-.02,-.08,1], e:[.3,-.95,-.07], lw:0, l:[-.34,.95,-.10] },
    { t:.75, c:[6,20,0], g:[.09,1.08,.47], d:[-.04,.06,1], e:[.5,-.86,.05], lw:0, l:[-.22,1.10,.40] },
    { t:.83, c:[8,8,0], g:[.14,1.08,.42], d:[-.03,.05,1], e:[.4,-.9,.04], lw:0, l:[-.16,1.14,.50] },
    { t:.93, c:[8,-40,0], g:[.34,1.02,.02], d:[.04,-.02,1], e:[0,-1,0], lw:0, l:[-.08,1.17,.68] },
    { t:1.10, c:[5,-14,0], g:[.34,.92,.24], d:[.50,-.10,.86], e:[.2,-.95,0], lw:0, l:[-.20,1.06,.42] } ]);
  else if (!spear) strike('Critical strike','Down on the shoulder',.70,.60, [
    { t:.29, c:[8,-28,3], g:[.34,1.16,.0], d:[.46,.52,-.72], e:[0,.8,.6], hs:.25 },
    { t:.50, c:[-11,-32,2], g:[.25,1.45,.10], d:[.08,.25,-.97], e:[0,.97,.25], hs:.15 },
    { t:.60, c:[-15,-40,3], g:[.26,1.43,-.02], d:[.06,-.20,-.98], e:[0,.98,-.20], hs:.14 },
    { t:.625, g:[.24,1.50,.12], d:[.05,.45,-.89], e:[0,.89,.45] }, { t:.647, d:[.02,.95,-.31], e:[0,.31,.95] },
    { t:.67, c:[2,2,0], g:[.02,1.30,.50], d:[0,.86,.51], e:[0,-.51,.86], hs:.18 },
    { t:.70, c:[12,6,0], g:[0,1.08,.60], d:[0,.20,.98], e:[0,-.98,.20], hs:.18 },
    { t:.78, c:[40,8,0], g:[0,.70,.56], d:[0,-.30,.954], e:[0,-.954,-.30] },
    // The head sits fast: the fighter leans back and hauls the enemy along, until it tears free.
    { t:.86, c:[37,10,0], g:[.01,.72,.56], d:[0,-.29,.957], e:[0,-.957,-.29], hs:.18 },
    { t:1.02, c:[14,20,0], g:[.05,.80,.38], d:[-.04,-.24,.97], e:[0,-.97,-.24], hs:.18 },
    { t:1.13, c:[-4,26,0], g:[.14,1.06,.26], d:[-.02,.50,.866], e:[0,-.866,.50], hs },
    { t:1.30, c:[7,4,0], g:[.08,.94,.40], d:[.04,.42,.91], e:[0,-.91,.42], ...free, hs } ], -.03);
  else strike('Critical strike','Upward, through the middle',.55,.70, [
    { t:.23, c:[14,20,0], g:[-.30,.78,.07], d:[.12,.10,.99], e:[0,-.99,.10], hs:.38 },
    { t:.43, c:[14,16,0], g:[-.31,.76,.03], d:[.12,.08,.99], e:[0,-.99,.08], hs:.38 },
    { t:.51, c:[13,42,0], g:[-.23,.88,.42], d:[.10,.06,.99], e:[0,-.99,.06] },
    { t:.55, c:[14,56,0], g:[-.15,.97,.66], d:[.07,.03,1], e:[0,-1,.03], hs },
    // Driven in, then the enemy is levered up onto their feet and pushed away off the point.
    { t:.63, c:[17,60,0], g:[-.14,.95,.69], d:[.07,.03,1], e:[0,-1,.03] },
    { t:.80, c:[4,52,0], g:[-.17,1.04,.58], d:[.08,.21,.975], e:[0,-.975,.21], hs },
    { t:.90, c:[10,60,0], g:[-.14,1.05,.66], d:[.07,.14,.99], e:[0,-.99,.14], hs },
    { t:.97, c:[4,18,0], g:[-.30,.96,.12], d:[.12,.10,.99], e:[0,-.99,.10], hs:.36 },
    { t:1.15, c:[5,26,0], g:[-.24,.96,.24], d:[.14,.13,.98], e:[0,-.98,.13], ...free, hs:.24 } ]);
  return S;
};

// Throwing the weapon, fighting without it, and picking it up. Same format as moves.js. weapon-moves.js adds the clips:
//   throw, pickup (axe_ and spear_ in front for those types) and the unarmed set with bare_ in front.
// The weapon leaves the hand at throw.release and is back in it at pickup.grab. In bare_ clips the weapon is not shown;
// g and the left hand (hs behind g along d) are simply where the two fists are.
const THROW = {
  held:.15,        // block must have been held this long before the attack press
  quiet:.60,       // and no hit blocked or parried for this long; otherwise the press is the normal first attack
  height:1.60, ahead:.60, // where the flight begins, metres above the floor and in front of the thrower: the hand lets go at the top of its swing, see LETGO
  join:.15,        // seconds in which the weapon comes from the hand onto that line
  // Holding the attack button keeps the weapon drawn back from at seconds on the clip: full after full seconds, let go by itself after most. Fully drawn it leaves speed faster and flies range further (shares of the weapon's own).
  draw:{ at:.45, full:.8, most:3, speed:.35, range:.5 },
  head:1.5, headFrom:.70, chest:.56, // a hit on the head does this many times the damage; the head begins this far up a body, and a throw that isn't aimed higher goes for the chest, this far up
  back:5,          // seconds on the floor after which the weapon is back in its owner's hand
  size:.20,        // radius of the flying weapon for the hit test
  pick:1.20,       // the owner picks it up from this far away
  inside:1.0,      // it always comes to rest at least this far inside the edge a fighter can reach
  pull:20,         // how fast a weapon thrown upwards comes down once it is past its range, m/s2
  skid:0, fall:.40, // how far a miss slides on: not at all, it sticks where it comes down; after a hit, block or parry it takes this long to reach the floor
  // How it sticks in the floor: tilt, how steeply it points down, in degrees; deep, how far its tip is in, in metres; in, seconds from touching the floor until it stands; and how it trembles then, in radians.
  stick:{ tilt:{ sword:62, axe:50, spear:52 }, deep:.14, in:.10, shakes:.11 },
  rest:{ hit:-.90, block:-1.10, parry:2.50, lie:.06 }, // where it lies then, metres beyond the defender as seen from the thrower
  // It leaves at speed m/s, keeps that for fast metres, then slows down evenly to slow m/s at range, metres along the floor.
  // spin: turns per second at the start, slowing down with it (0 flies point first)
  quillblade:{ speed:22, fast:6, slow:6, range:15, spin:3.9, damage:20, posture:20 },
  broadwing:{ speed:18, fast:4.5, slow:5, range:12, spin:3, damage:30, posture:33 }, longbill:{ speed:28, fast:7.5, slow:9, range:20, spin:0, damage:28, posture:24 } };
// How long the flight takes to cover some metres, counted from the release, and the whole flight without them.
// power: how far it was drawn back, 0 to 1.
const thrown = (weapon, power=0) => { const w=THROW[weapon], D=THROW.draw, k=1+D.range*power; return power>0 ? { ...w, speed:w.speed*(1+D.speed*power), fast:w.fast*k, range:w.range*k } : w; };
const flightTime = (weapon, metres, power=0) => { const w=thrown(weapon,power), d=Math.min(metres ?? w.range, w.range), brake=(w.speed**2-w.slow**2)/(2*(w.range-w.fast));
  return d<=w.fast ? Math.max(0,d)/w.speed : w.fast/w.speed+(w.speed-Math.sqrt(Math.max(0,w.speed**2-2*brake*(d-w.fast))))/brake; };
// Where the thrown weapon is, s seconds after release: distance along the floor, height, turns, tilt and speed. lift: how far up it was aimed, in radians.
// y: the height without the floor in its way, for ground that is lower than where it was thrown; up and done are for level ground.
// It goes straight where it was aimed and sinks more and more: thrown level it reaches the floor at range. Thrown upwards it is still in the air then, goes on at its last speed and comes down with THROW.pull.
const flight = (weapon, s, lift=0, power=0) => { const w=thrown(weapon,power), T=flightTime(weapon,undefined,power), t=Math.max(0,s), on=Math.min(t,T), over=t-on, h=THROW.height-.06, brake=(w.speed**2-w.slow**2)/(2*(w.range-w.fast)), late=Math.max(0,on-w.fast/w.speed), far=w.speed*on-brake*late*late/2+w.slow*over, speed=w.speed-brake*late;
  const sunk=h*(on/T)**2+2*h/T*over+THROW.pull*over*over/2, sinks=2*h*on/(T*T)+THROW.pull*over, up=THROW.height+far*Math.sin(lift)-sunk;
  return { along:THROW.ahead+far*Math.cos(lift), up:Math.max(.06,up), y:up, turn:w.spin/w.speed*360*far, fall:Math.atan2(sinks-speed*Math.sin(lift), speed*Math.cos(lift))*180/Math.PI, speed, done:up<=.06+1e-9 }; };
const PUNCH = { damage:3, posture:4 };
const BARE = { p:[0,-.08,0], c:[6,8,0], g:[.14,1.12,.40], d:[1,-.04,-.12], e:[0,-1,0], hs:.27 };

const throwMoves = (type, { G, guard, hold }) => {
  const sword = type==='sword', spear = type==='spear', hs = guard.hs ?? .18, l = [-.1,1.1,.42];
  const feet = root => ({ fr:[.13,0,.20+root], fl:[-.15,0,-.20+root] });
  const bare = (t, root) => ({ t, root, ...BARE, lw:1, l:[-.13,1.13,.43], ...feet(root) });
  const start = { t:0, root:0, p:[0,-.10,-.04], c:[2,-6,0], ...hold, lw:1, l, hs, hy:0, ...feet(0) };
  // One big step: the whole body winds up until the weapon is far behind the back, hangs there on one leg, then the hips,
  // chest, arm and weapon go forward one after the other. The body follows the weapon after it has gone.
  const step = [ { t:.20, root:-.03, p:[.03,-.14,-.15], hy:-4, fr:[.13,.05,.22], fl:[-.15,0,-.20] }, { t:.40, root:-.04, p:[.04,-.15,-.19], hy:-6, fr:[.13,.18,.22], fl:[-.15,0,-.20] },
    { t:.46, root:-.01, p:[.04,-.15,-.17], hy:4, fr:[.13,.18,.28] }, { t:.53, root:.14, p:[.02,-.16,-.05], hy:14, fr:[.13,.07,.55] }, { t:.60, root:.32, p:[0,-.18,.06], hy:6, fr:[.13,0,.62], fl:[-.15,.06,-.06] },
    { t:.70, root:.40, p:[0,-.23,.12], hy:0, fr:[.13,0,.62], fl:[-.15,.11,.08] }, { t:.87, root:.40, p:[0,-.19,.05], fr:[.13,0,.62], fl:[-.15,.06,.12] } ];
  const arms = spear ? [
    { t:.20, c:[-5,-50,2], g:[.38,1.32,-.14], d:[.02,.12,.99], e:[0,-.99,.12], lw:0, l:[-.14,1.26,.46] },
    { t:.40, c:[-13,-76,4], g:[.32,1.34,-.52], d:[-.03,.14,.99], e:[0,-.99,.14], lw:0, l:[-.06,1.34,.48] },
    { t:.46, c:[-11,-70,3], g:[.32,1.35,-.54], d:[-.03,.13,.99], e:[0,-.99,.13], lw:0, l:[-.10,1.30,.44] },
    { t:.53, c:[-2,-28,0], g:[.37,1.42,-.16], d:[-.02,.08,1], e:[0,-1,.08], lw:0, l:[-.30,1.16,.22] },
    { t:.60, c:[14,26,-2], g:[.12,1.32,.62], d:[0,.02,1], e:[0,-1,.02], lw:0, l:[-.40,1.00,.0] } ]
  : sword ? [
    { t:.20, c:[-5,-50,3], g:[.40,1.34,-.14], d:[.16,.70,-.70], e:[0,.70,.70], lw:0, l:[-.14,1.26,.46] },
    { t:.40, c:[-12,-76,5], g:[.34,1.32,-.50], d:[.10,.10,-.99], e:[0,.99,.10], lw:0, l:[-.06,1.34,.48] },
    { t:.46, c:[-10,-70,4], g:[.34,1.34,-.51], d:[.08,.0,-1], e:[0,1,0], lw:0, l:[-.10,1.30,.44] },
    { t:.53, c:[-2,-28,0], g:[.37,1.46,-.12], d:[.06,.42,-.90], e:[0,.90,.42], lw:0, l:[-.30,1.16,.22] },
    { t:.57, c:[7,4,-1], g:[.27,1.46,.30], d:[.03,.99,-.06], e:[0,.06,.99], lw:0, l:[-.37,1.06,.08] },
    { t:.60, c:[14,26,-2], g:[.12,1.30,.62], d:[0,.42,.91], e:[0,-.91,.42], lw:0, l:[-.40,1.00,.0] } ]
  : [ { t:.20, c:[-3,-34,3], g:[.30,1.36,.12], d:[.24,.72,-.65], e:[0,.67,.74], lw:1, hs:.2 },
    { t:.40, c:[-15,-46,5], g:[.26,1.46,-.14], d:[.14,.02,-.99], e:[0,1,.02], lw:1, hs:.14 },
    { t:.46, c:[-15,-42,4], g:[.25,1.47,-.15], d:[.12,-.10,-.99], e:[0,.99,-.10], lw:1, hs:.14 },
    { t:.53, c:[-7,-18,1], g:[.13,1.54,.12], d:[.05,.44,-.90], e:[0,.90,.44], lw:1, hs:.15 },
    { t:.57, c:[5,-4,0], g:[.06,1.44,.42], d:[0,.99,-.02], e:[0,.02,1], lw:1, hs:.17 },
    { t:.60, c:[14,6,0], g:[.03,1.24,.61], d:[0,.28,.96], e:[0,-.96,.28], lw:1, hs } ];
  const after = sword||spear ? [ { t:.70, c:[27,50,-6], g:[-.18,.86,.50], d:[.3,-.6,.74], e:[0,-.8,-.6], lw:0, l:[-.36,1.00,-.22] }, { t:.87, c:[19,34,-3], g:[-.08,.96,.46], d:[.7,-.4,.5], e:[0,-.8,-.6], lw:0, l:[-.32,1.00,.08] } ]
    : [ { t:.70, c:[34,12,-2], g:[.04,.72,.56], d:[.9,-.1,.2], e:[0,-1,0], lw:1, hs:.18 }, { t:.87, c:[21,9,0], g:[.10,.92,.48], d:[1,-.05,0], e:[0,-1,0], lw:1, hs:.22 } ];
  const zip = (...sets) => { const o = {}; for (const k of sets.flat()) o[k.t] = { ...o[k.t], ...k }; return Object.values(o).sort((a,b)=>a.t-b.t); };
  const S = {};
  S.throw = { name:'Throw', cut:spear?'Like a javelin':sword?'Over the shoulder':'Overhead, both hands', release:.60, act:1.00, block:1.00, total:1.15, keys:zip([start], step, arms, after, [{ ...bare(1.15,.40), hy:0 }]) };
  // The hand sweeps down to the floor and comes up with the weapon already in guard.
  S.pickup = { name:'Pick up', grab:.18, block:.40, act:.46, total:.50, keys:[ bare(0,0),
    { t:.16, root:0, p:[.03,-.33,.05], c:[44,16,0], g:[.20,.42,.42], d:[-.3,.15,.94], e:[0,-.9,.3], lw:0, l:[-.36,.80,.20], hs, look:-24, ...feet(0) },
    { t:.22, root:0, p:[.03,-.32,.05], c:[42,14,0], g:[.20,.44,.43], d:[-.2,.25,.95], e:[0,-.95,.25], lw:0, l:[-.34,.82,.22], hs, look:-22, ...feet(0) },
    { t:.40, root:0, p:guard.p.map((v,i)=>v-(i===1?.06:0)), c:guard.c.map((v,i)=>v+(i?0:5)), g:guard.g, d:guard.d, e:guard.e, lw:.8, l, hs, look:0, ...feet(0) },
    { t:.50, root:0, ...guard, lw:1, l, hs, look:0, ...feet(0) } ] };
  return S;
};
// Two quick straight punches that alternate for as long as attack is pressed. The other fist stays up.
const bareMoves = () => {
  const feet = root => ({ fr:[.13,0,.20+root], fl:[-.15,0,-.20+root] }), up = { d:[1,-.04,-.12], e:[0,-1,0], hs:.27 };
  const ready = (t, root) => ({ t, root, ...BARE, lw:0, l:[-.127,1.131,.432], ...feet(root) });
  const punch = (name, right) => ({ name, cut:right?'Straight, right hand':'Straight, left hand', hit:.22, end:.29, chain:.42, guard:.50, total:.62, side:right?'parryL':'parryR', ...PUNCH, keys:[ ready(0,0),
    { t:.065, root:.02, p:[0,-.10,-.05], c:right?[4,-20,0]:[4,28,0], g:right?[.27,1.08,.16]:[.17,1.14,.36], l:right?[-.14,1.16,.40]:[-.28,1.08,.14], lw:0, ...up, fr:[.13,.05,.30], fl:[-.15,0,-.20] },
    { t:.22, root:.30, p:[0,-.12,.05], c:right?[10,34,0]:[10,-26,0], g:right?[.03,1.16,.66]:[.22,1.08,.24], l:right?[-.24,1.08,.24]:[-.03,1.16,.66], lw:0, ...up, fr:[.13,0,.52], fl:[-.15,.04,.04] },
    { t:.29, root:.32, p:[0,-.12,.05], c:right?[10,36,0]:[10,-28,0], g:right?[.03,1.16,.67]:[.22,1.08,.24], l:right?[-.24,1.08,.24]:[-.03,1.16,.67], lw:0, ...up, fr:[.13,0,.52], fl:[-.15,.04,.08] },
    // The fist comes straight back instead of standing out there.
    { t:.40, root:.32, p:[0,-.11,.03], c:right?[8,16,0]:[8,-10,0], g:right?[.09,1.13,.46]:[.20,1.10,.30], l:right?[-.19,1.10,.34]:[-.08,1.14,.47], lw:0, ...up, fr:[.13,0,.52], fl:[-.15,.03,.10] },
    ready(.54,.32), ready(.62,.32) ] });
  return { punchR:punch('Punch, right', true), punchL:punch('Punch, left', false) };
};

// Weight and momentum. Goes over every finished attack clip and redraws only how it moves in time:
//   1. the blow starts earlier out of the wind-up and speeds up all the way into the hit, chest first, blade last
//   2. the weapon swings on past the end of the blow and comes back, a little for the sword, a lot for the axe
//   4. the step is eased: the fighter pushes off earlier, travels with the swing and settles by the end of the blow
//   5. in a combo the next attack starts with the speed the weapon and body still have, not from a standstill
//   3. the hips turn ahead of the chest and are carried on after the blow, and nothing stands still until the guard
// Never changed: every time, and at hit and at end the travel, the feet and the pose. So reach, hit times and recovery stay.
// Weapon-moves.js calls addMomentum before it uses the clips for anything else. The result is keys, as in the other files.
// New channel hy: turn of the hips in degrees on top of the usual 0.45 of the chest's.
const MOMENTUM = {
  // run: seconds from the furthest wind-up to the hit. turn: most degrees the shaft may turn in 1/60 s.
  // past: degrees beyond the end of the blow, at seconds after it, mostly back by back. sweep: the same for a sweeping spear.
  // stay: a heavy weapon goes on round the body and hangs out there until this long after the blow, while its head sinks, drop: degrees, as far as
  // the floor lets it. Only then is it gathered in. body: how much of that turn the chest goes along with, .35 if not given.
  // plant: the step is over this much sooner, so that the feet stand when a heavy blade arrives.
  // hips: metres carried [forward, down] after a blow, thrust: the same for thrusts, home: over by this long after the end.
  // lead: the hips are this far ahead of the chest. trail: the tip lags the hands by this at the start. lag: order in the blow.
  // settle: degrees past the guard on the way back.
  sword:{ run:.12, turn:25, past:24, at:.07, back:.22, hips:[.03,.02], thrust:[.05,.01], home:.18, lead:.04, trail:.02, lag:.25, settle:3,
    hold:{ arms:.90, low:.12, lift:.5, down:.20, ahead:35, most:.46, away:.05, upright:8, floor:.10, line:.10, widen:28 } },
  axe:{ run:.18, turn:20, past:100, at:.17, back:.34, stay:.21, drop:42, body:.42, plant:.06, hips:[.08,.05], thrust:[.05,.01], home:.30, lead:.06, trail:.04, lag:.4, settle:6,
    // The hands circle the shoulders on long arms, in front of the chest, and never pass the neck (heavy-weapon-guide.md, rules 2 and 5).
    // arms: how straight, 1 is stretched. low: metres under the shoulders in a level swing, and at the end of a chop. ahead: most degrees
    // the hands run ahead of the chest or trail it. So that the reach stays, the body stays back in the blow: away metres, upright degrees.
    // lift: how much of the hands' own rise and fall a level swing keeps. line: a thrust runs this far under the shoulders, a little
    // upwards. widen: degrees that a level swing is wound up further than its keys. floor: how low the head of the weapon may come.
    hold:{ arms:.92, low:.17, lift:.35, down:.20, ahead:38, most:.47, away:.05, upright:8, floor:.22, line:.10, widen:0 } },
  spear:{ run:.12, turn:25, past:26, at:.09, back:.26, hips:[.04,.02], thrust:[.05,.01], home:.20, lead:.04, trail:.02, lag:.25, settle:3,
    hold:{ arms:.92, low:.17, lift:.35, down:.20, ahead:35, most:.46, away:.08, upright:8, floor:.10, line:.22, widen:45 } },
  bare:{ run:.10, turn:99, past:0, at:.05, back:.12, hips:[.02,.01], thrust:[.02,.01], home:.12, lead:.03, trail:0, lag:.2, settle:0 },
  tip:{ sword:1.03, axe:1.07, spear:1.53, bare:.1 } };
const addMomentum = (type, clips, { curve, prepare }) => {
  const W = MOMENTUM[type], TIP = MOMENTUM.tip[type], D2R = Math.PI/180, clamp = (x,a=0,b=1) => Math.min(b,Math.max(a,x)), ease = x => { x=clamp(x); return x*x*(3-2*x); };
  const at = (ch, t) => Array.isArray(ch[0][0]) ? ch.map(k => curve(k,t)) : curve(ch,t);
  const len = a => Math.hypot(...a), unit = a => { const l=len(a)||1; return a.map(v => v/l); }, cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const angle = (a,b) => Math.acos(clamp(dot(unit(a),unit(b)),-1,1))/D2R;
  const spin = (v, axis, deg) => { const c=Math.cos(deg*D2R), s=Math.sin(deg*D2R), x=cross(axis,v), k=dot(axis,v)*(1-c); return v.map((n,i) => n*c+x[i]*s+axis[i]*k); };
  // From 0 to L over x 0 to 1, starting and arriving at the given speeds.
  const glide = (x, L, v0, v1) => { const x2=x*x, x3=x2*x; return (3*x2-2*x3)*L+(x3-2*x2+x)*v0+(x3-x2)*v1; };
  const tipOf = q => type==='bare' ? [q.g[0]+q.l[0],q.g[1]+q.l[1],q.g[2]+q.l[2]] : q.g.map((v,i) => v+unit(q.d)[i]*TIP);

  const redraw = (m, before, meet, flow) => {
    prepare(m);
    const { hit, end, total } = m, stuck = !!(m.critical||m.jump), H = W.hold;
    // How the hands go: round the body, over the shoulder, or straight ahead.
    const line = !!H && (type==='spear' ? m!==clips.slash3 : at(m.ch.lw,hit)<.5), level = !!H && !line && !stuck && (type==='spear' || (m!==clips.slash3 && m!==clips.thrust));
    // The step: hips, feet and travel run through their own keys on another clock, so that a planted foot stays planted. The push
    // starts earlier, and the body still moves a little at the hit and comes to rest by the end of the blow.
    const first = m===clips.slash1||m===clips.thrust ? .15 : 0, walk = t => at(m.ch.root,t), H0 = m.ahead ?? hit;
    const stepOf = () => { if (![clips.slash1,clips.slash2,clips.slash3,clips.thrust,clips.punchR,clips.punchL].includes(m)) return t => t;
      const R=walk(H0), E0=walk(end)-R, D0=end-H0; let r0=R; for (let t=0; t<H0; t+=.005) r0=Math.min(r0,walk(t)); const far=R-r0; if (far<.05) return t => t;
      let a=H0; while (a>0 && walk(a)>r0+.03*far) a-=.0025; const span=Math.max(H0-a,Math.min(.34,.18+.2*far)+(W.plant||0)), b=Math.max(first+.01,H0-span), T=H0-b, ra=walk(a);
      const v=(W.plant ? .4 : 1)*Math.min(E0>0 ? 2.5*E0/D0 : 0,1.5*(R-ra)/T), find=(lo, hi, z) => { for (let i=0; i<24; i++) { const x=(lo+hi)/2; if (walk(x)<z) lo=x; else hi=x; } return (lo+hi)/2; };
      return t => t<=first||t>=end ? t : t<b ? first+(t-first)*(a-first)/(b-first) : t<H0 ? find(a,H0,ra+glide((t-b)/T,R-ra,0,v*T)) : E0<.005||t===H0 ? t : find(H0,end,R+glide((t-H0)/D0,E0,v*D0,0)); };
    const legs = stepOf(), LOWER = ['root','p','fr','fl'];
    const wider = (q, t) => { if (!level||!H.widen||t>=hit) return q; for (const c of ['d','e']) { const v=c==='d'?q.d:q.e; if (c==='d') q.far=Math.atan2(v[0],v[2])/D2R; q[c]=spin(v,[0,1,0],Math.sign(q.far)*H.widen*ease((Math.abs(q.far)-60)/60)*(1-ease((t-hit+.04)/.04))); } delete q.far; return q; };
    const old = t => { const q={}; const low=legs(t); for (const c in m.ch) q[c]=at(m.ch[c],LOWER.includes(c) ? low : t); return wider(q,t); }, blade = (c, t) => old(t)[c];
    const N = 1/480, n = Math.round(total/N);
    // How far the weapon has come along its own path, so that its speed can be chosen freely.
    const way = [0]; let last = tipOf(old(0)), yaw = old(0).c[1];
    for (let i=1; i<=n; i++) { const q=old(i*N), p=tipOf(q); way.push(way[i-1]+len(p.map((v,j) => v-last[j]))+.3*Math.abs(q.c[1]-yaw)*D2R+N*.02); last=p; yaw=q.c[1]; }
    const wayAt = t => { const x=clamp(t/N,0,n), i=Math.min(n-1,Math.floor(x)); return way[i]+(way[i+1]-way[i])*(x-i); };
    const timeAt = s => { let a=0, b=n; while (b-a>1) { const k=(a+b)>>1; if (way[k]<=s) a=k; else b=k; } return (a+clamp((s-way[a])/(way[b]-way[a])))*N; };
    const fast = i => way[i+1]-way[i], ih = Math.round(hit/N);
    let top = Math.max(1,ih-Math.round(.12/N)); for (let i=top; i<ih; i++) if (fast(i)>fast(top)) top=i;
    let iE = top; while (iE>1 && fast(iE)>.15*fast(top)) iE--;
    const E = iE*N, L = wayAt(hit)-wayAt(E), L2 = wayAt(end)-wayAt(hit), D = end-hit;
    // The blow lasts run seconds up to the hit. Only the first attack and the charged one keep their first 0.15 s, which they share.
    const keep = first, quick = m===clips.dashAttack||m===clips.rollAttack, RUN = quick ? Math.max(W.run,hit*.62) : W.run, s0 = quick ? wayAt(E)*.45 : wayAt(first), knots = [hit,...(m.ahead ? [m.ahead] : []),end], far = knots.slice(1).map((t,i) => wayAt(t)-wayAt(knots[i])), long = knots.slice(1).map((t,i) => t-knots[i]);
    const make = (run, push) => { const from=hit-run, L0=wayAt(E)-s0, D0=from-keep, v0=quick ? L0/D0 : clamp((wayAt(keep+.01)-wayAt(Math.max(0,keep-.01)))/(.01+Math.min(.01,keep)),0,3*L0/D0);
      const mean=far.map((l,i) => l/long[i]), v=[Math.min(push*L/run,3*mean[0])];
      if (far.length>1) v.push(Math.min(2*mean[0]*mean[1]/(mean[0]+mean[1])*1.2,3*Math.min(...mean)));
      const a=mean[mean.length-1]; v.push(clamp(2*a-v[v.length-1],.3*Math.min(v[v.length-1],a),Math.max(.6*a,.6*v[v.length-1])));
      // late: -1 the chest, 0 the hands, 1 the blade
      return { from, run, time:(t, late) => {
        if (t>=end||t<=keep&&!quick) return t;
        if (t<from) return timeAt(s0+glide((t-keep)/D0, L0, v0*D0, 0));
        if (t<hit) { let x=(t-from)/run; x=clamp(x-late*W.lag*x*(1-x)*(1-x)); return timeAt(wayAt(E)+glide(x, L, 0, v[0]*run)); }
        const i=t<knots[1]?0:1; return timeAt(wayAt(knots[i])+glide((t-knots[i])/long[i], far[i], v[i]*long[i], v[i+1]*long[i])); } }; };
    const sharpest = (p, a, b) => { let w=0; for (let t=a; t<b; t+=1/120) w=Math.max(w,2*angle(blade('d',p.time(t,1)),blade('d',p.time(Math.min(b,t+1/120),1)))); return w; };
    // The longest run-up up to the wanted one that turns the shaft neither too fast in the blow nor in the wind-up before it.
    let plan, best = 1e9;
    for (let run=Math.min(hit-E,RUN); run<=Math.min(RUN+.08,hit-keep-.06); run+=.01) for (const push of [2.4,2,1.7,1.5]) { const p=make(run,push);
      const cost=Math.max(0,sharpest(p,p.from,end)-W.turn)+Math.max(0,sharpest(p,keep,p.from)-W.turn*.8)+20*Math.abs(run-RUN)+Math.abs(push-2); if (cost<best-1e-9) { best=cost; plan=p; } }
    plan ??= make(Math.max(.05,hit-E),2);

    // The way back to the guard starts at the last key that still holds the end of the blow.
    const tipEnd = tipOf(old(end)); let rest = end;
    for (const k of m.keys) if (k.t>end && k.t<total-.05 && 'g' in k && len(tipOf(old(k.t)).map((v,i) => v-tipEnd[i]))<(stuck?9:.35)) rest=k.t;
    const home = total-rest, slack = Math.min(1,home/.25);
    const back = (t, wait, early) => { if (t<=rest) return t; const on=past>8&&W.stay ? Math.max(0,still-rest)*.8 : 0; return rest+home*clamp((t-rest-on-wait*slack)/(home-on-(wait+early)*slack)); };
    // Which way the weapon and the chest are going when the blow ends.
    const dE = unit(at(m.ch.d,end)), was = plan.time(end-.012,0), dW = unit(at(m.ch.d,was)), swung = angle(blade('d',E),dE)>25, axis = unit(cross(dW,dE));
    const pace = angle(dW,dE)/.012, cE = at(m.ch.c,end), cW = at(m.ch.c,was), turn = unit([cE[0]-cW[0],cE[1]-cW[1],0]);
    const brief = m===clips.dashAttack && !!W.stay; // little time after the blow: it goes just a quarter turn on and sinks less
    let past = swung && !stuck ? (brief ? Math.min(W.past,90) : W.past) : 0; const still = end+Math.min(W.stay||0,(brief ? .29 : .36)*(total-end)), goneAt = () => W.stay && past>8 ? total : Math.max(rest,end+W.back+.06); let gone = goneAt();
    const beyond = t => { if (!past||t<=end) return 0; const v=Math.min(pace*W.at,3*past), b=end+W.back, r=.3*past; // peak, most of the way back, then a slow drift
      if (t<end+W.at) return glide((t-end)/W.at, past, v, 0); if (W.stay&&past>8) return t<still ? past : past*(1-ease((t-still)/(gone-still))); if (t<b) return past-glide((t-end-W.at)/(W.back-W.at), past-r, 0, r*(W.back-W.at)/(gone-b)); return r*(1-clamp((t-b)/(gone-b))); };
    const sunk = (q, t) => { if (past<=8||!W.drop||t<=end) return; const a=W.drop*(brief ? .5 : 1)*ease((t-end-W.at*.6)/(still-end-W.at*.6+.04))*(1-ease((t-still)/((gone-still)*.7))), d=unit(q.d), flat=Math.hypot(d[0],d[2])||1, floor=(.20-q.g[1])/TIP, y=Math.max(Math.min(d[1],floor),d[1]-Math.sin(a*D2R)), k=Math.sqrt(1-y*y)/flat; q.d=[d[0]*k,y,d[2]*k]; };
    // Where the weapon hangs still after the blow, on a thrust or near the floor, it sinks or rises slowly by its own weight.
    const wait = m.jump ? .80 : end+.02, sag = t => past>8||m.critical||t<=wait ? 0 : (type==='axe' ? 32 : 20)*(Math.min(t,gone)-wait)*(1-ease((t-gone)/Math.max(.1,(total-gone)*.6)));
    const swing = (q, a) => { if (!a) return; q.d=spin(unit(q.d),axis,a); q.e=spin(q.e,axis,a); const o=[0,1.15,0]; q.g=spin(q.g.map((v,i) => v-o[i]),axis,a*.35).map((v,i) => v+o[i]); q.c=q.c.map((v,i) => v+turn[i]*a*(W.body||.35)); };
    // A blow that ends near the floor goes only as far as the floor lets it.
    if (past) while (past>1) { const q=old(end); swing(q,past); if (tipOf(q)[1]>=(type==='axe'?.18:.10) || tipOf(q)[1]>=tipEnd[1]-.01) break; past-=1; }
    gone = goneAt();
    const gd = unit(at(m.ch.d,total)), rd = unit(at(m.ch.d,rest)), homeAxis = unit(cross(rd,gd)), settle = angle(rd,gd)>15 && !stuck ? W.settle : 0;
    const [ahead, low] = m.critical||m.jump ? [0,0] : m===clips.dashAttack ? W.hips.map(v => v*.4) : swung ? W.hips : W.thrust, peak = Math.min(.05,W.home/3);
    const carried = t => t<=hit ? 0 : t<end+peak ? ease((t-hit)/(end+peak-hit)) : 1-ease((t-end-peak)/(W.home-peak));
    const arms = (t, late) => plan.time(t,late), hang = t => W.trail*Math.min(1,plan.from/.2)**2*Math.min(1,t/.06)*(1-ease((t-Math.min(.15,plan.from*.5))/Math.max(.03,plan.from-Math.min(.15,plan.from*.5))));
    const pose = t => { const q=old(t), pick=(c, when) => { if (m.ch[c]) q[c]=at(m.ch[c],when); };
      const hands=back(arms(t,0),.05,.04), edge=back(arms(t<plan.from ? Math.max(0,t-hang(t)) : t,1),.06,.04), chest=back(arms(t,-1),.02,.02);
      pick('c',chest); for (const c of ['g','l','lw','hs']) pick(c,hands); q.d=blade('d',edge);
      const then=at(m.ch.p,hands); for (const c of ['g','l']) if (q[c]) q[c]=q[c].map((v,i) => v+q.p[i]-then[i]); // the hands belong to the body, also in a leap
      q.e=blade('e',edge);
      swing(q,beyond(t)); sunk(q,t); { const a=sag(t)*(swung?-1:1), side=[-1,0,0]; if (a) { q.d=spin(unit(q.d),side,-a); q.e=spin(q.e,side,-a); q.c=[q.c[0]+a*.3,q.c[1],q.c[2]]; } }
      if (settle) { const x=(t-(total-.18))/.18; if (x>0) { const a=settle*ease(x/.6)*(1-ease((x-.6)/.4)); q.d=spin(unit(q.d),homeAxis,a); q.e=spin(q.e,homeAxis,a); } }
      if (type==='bare'&&t>end) { const a=.5*(Math.min(t,gone)-end)*(1-ease((t-gone)/(total-gone))); for (const c of ['g','l']) if (q[c][2]>.5) q[c]=[q[c][0],q[c][1]-a*.3,q[c][2]-a]; } // the fist comes back a little by itself
      const k=carried(t); q.p=[q.p[0],q.p[1]-low*k,q.p[2]+ahead*k]; q.d=unit(q.d);
      return q; };
    const facing = [];
    // Where the shaft points round the body, in degrees to the right, counted on past 180.
    if (H) for (let i=0; i<=Math.ceil(total*240); i++) { const d=pose(Math.min(total,i/240)).d, a=Math.atan2(d[0],d[2])/D2R, b=i?facing[i-1]:a; facing.push(b+((a-b+540)%360+360)%360-180); }
    // A vector of the chest in body axes, as rig.js turns it.
    const turned = (c, v) => { const a=c[0]*D2R, b=c[1]*D2R, k=c[2]*D2R, x=-v[0]*Math.cos(k)-v[1]*Math.sin(k), y=v[1]*Math.cos(k)-v[0]*Math.sin(k), u=y*Math.cos(a)-v[2]*Math.sin(a), z=y*Math.sin(a)+v[2]*Math.cos(a); return [-(x*Math.cos(b)+z*Math.sin(b)),u,z*Math.cos(b)-x*Math.sin(b)]; };
    const add = (a, b, k=1) => a.map((v,i) => v+b[i]*k);
    const hold = (q, t) => { if (!H) return q; const hs=q.hs??.18;
      const out=1-ease((t-rest)/(total-rest)), w=(level||line ? (before ? 1 : ease((t-keep)/.2)) : ease((t-hit+.11)/.11))*out; if (w<=0) return q;
      if (line) { // The hands run under the shoulders, and in front the body stays back, so that the arms get long.
        const two=q.lw>.5, neck0=add([q.p[0],q.p[1]+.70,q.p[2]],turned(q.c,[0,.5,0])), ahead=ease((q.g[2]-neck0[2]-.1)/.35)*w;
        q.p=[q.p[0],q.p[1],q.p[2]-H.away*ahead]; q.c=[q.c[0]-H.upright*ahead,q.c[1],q.c[2]];
        const neck=add([q.p[0],q.p[1]+.70,q.p[2]],turned(q.c,[0,.5,0])), up=(two ? q.g[1]-q.d[1]*hs/2 : q.g[1])-neck[1], x=up+H.line-(two ? m===clips.slash2 ? .05 : m.jump ? .10 : 0 : 0),  fall=(x>.06 ? x : x<-.06 ? 0 : (x+.06)**2/.24)*w;
        q.g=[q.g[0],q.g[1]-fall,q.g[2]]; q.d=unit([q.d[0],q.d[1]+.7*fall/TIP*ahead,q.d[2]]); return q; }
      const i=Math.min(facing.length-1,t*240), j=Math.floor(i), shaft=facing[j]+((facing[j+1]??facing[j])-facing[j])*(i-j), chest=-q.c[1];
      const round=level ? chest+H.ahead*Math.tanh((shaft-chest)/60) : 0, front=(level ? ease((Math.cos(round*D2R)-.2)/.7) : 1)*w;
      q.p=[q.p[0],q.p[1],q.p[2]-H.away*front]; q.c=[q.c[0]-H.upright*(level?1:1.5)*front,q.c[1],q.c[2]];
      const neck=add([q.p[0],q.p[1]+.70,q.p[2]],turned(q.c,[0,.5,0])), R=add(neck,turned(q.c,[.22,0,0])), Lf=add(neck,turned(q.c,[-.22,0,0])), mid=add(q.g,q.d,-hs/2), up=mid[1]-neck[1];
      const h=level ? up*H.lift-H.low : Math.min(up,.02-(H.down+.02)*ease((t-hit+.02)/(end-hit+.04))), side=[Math.sin(round*D2R),0,Math.cos(round*D2R)];
      const place=r => add([neck[0],neck[1]+h,neck[2]],side,r), over=r => Math.max(len(add(add(place(r),q.d,hs/2),R,-1)),len(add(add(place(r),q.d,-hs/2),Lf,-1)))/.60-H.arms;
      let a=.2, b=H.most; if (over(b)>0) for (let k=0; k<14; k++) { const x=(a+b)/2; if (over(x)>0) b=x; else a=x; } else a=b;
      const to=add(place(a),q.d,hs/2); q.g=q.g.map((v,k) => v+(to[k]-v)*w);
      // The head of the axe stays out of the floor.
      if (!level) { const need=(H.floor-q.g[1])/TIP, y=unit(q.d)[1], lift=need-y; if (lift>-.12) { const n=y+(lift>.12 ? lift : (lift+.12)**2/.48)*w, d=unit(q.d), k=Math.sqrt((1-n*n)/Math.max(1e-6,1-y*y)); q.d=[d[0]*k,n,d[2]*k]; } }
      return q; };
    const all = t => { const q=hold(pose(t),t), then=pose(Math.min(total,t+W.lead)).c[1]; q.hy=(.55*then-.45*q.c[1])*(before?1:ease(t/.08))*(1-ease((t-total+.12)/.12)); return q; };
    // The clip starts in the pose the one before it chains from, and flows out of it.
    const mend = (q, d, k) => { for (const c in d) q[c]=Array.isArray(q[c]) ? q[c].map((v,i) => v+d[c][i]*k) : q[c]+d[c]*k; };
    const gap = (a, b) => { const o={}; for (const c of ['p','c','g','d','e','l','lw','hs','hy']) if (c in a && c in b) o[c]=Array.isArray(a[c]) ? a[c].map((v,i) => v-b[c][i]) : a[c]-b[c]; return o; };
    const dStart = before && gap(before, all(0)), slower = (a, b, k) => { for (const c in a) a[c]=Array.isArray(a[c]) ? a[c].map((v,i) => (v-b[c][i])*k) : (a[c]-b[c])*k; return a; };
    const vStart = before && slower(gap(flow[0],flow[1]),gap(all(.01),all(0)),100), dMeet = meet && gap(meet, all(m.chain));
    const final = t => { const q=all(t); if (dStart) { mend(q,dStart,1-ease(t/.16)); if (t<.16) mend(q,vStart,t*(1-t/.16)**2); } if (dMeet) mend(q,dMeet,t<m.chain ? ease((t-end)/(m.chain-end)) : 1-ease((t-m.chain)/.2)); if (W.stay&&past>8&&t>end) lie(q); return q; };
    // However it hangs, the head stays on top of the floor.
    function lie(q) { const d=unit(q.d), y=(.18-q.g[1])/TIP; if (d[1]<y) { const k=Math.sqrt((1-y*y)/Math.max(1e-6,1-d[1]*d[1])); q.d=[d[0]*k,y,d[2]*k]; } }
    const exact = [...new Set([0,hit,end,m.chain,m.guard,total,...m.keys.map(k => k.t)])].filter(t => t!=null), times = [...exact];
    for (let i=0; i<=total*120; i++) { const t=+(i/120).toFixed(5), quick=t>plan.from && t<end+W.at+.02; if ((quick||i%2===0) && !exact.some(x => Math.abs(x-t)<.003)) times.push(t); }
    const round = v => Array.isArray(v) ? v.map(round) : +v.toFixed(5);
    m.keys = times.sort((a,b) => a-b).map(t => { const q=final(t), k={ t }; for (const c in q) k[c]=round(q[c]); return k; });
    // Outside the blow the axe turns over in the hands little by little, never in a flick: the roll about the shaft is spread out in time.
    if (H) { const K=m.keys, side=k => { const d=unit(k.d), x=dot(k.e,d); return unit(k.e.map((v,i) => v-d[i]*x)); }, carry=(v, a, b) => { const x=cross(a,b), l=len(x); return l<1e-6 ? v : spin(v,x.map(n => n/l),angle(a,b)); };
      const base=[side(K[0])], roll=[0]; let sum=0;
      for (let i=1; i<K.length; i++) { const d=unit(K[i].d), b=carry(base[i-1],unit(K[i-1].d),d), e=side(K[i]); base.push(b); let a=Math.atan2(dot(cross(b,e),d),dot(b,e))/D2R; a+=360*Math.round((sum-a)/360); roll.push(sum=a); }
      const fixed=K.map((k,i) => i===0||i===K.length-1||k.t<=keep||(k.t>=hit-.05&&k.t<=end)||(meet&&k.t===m.chain));
      for (let n=0; n<60; n++) { const was=[...roll]; for (let i=1; i<K.length-1; i++) if (!fixed[i]) { const x=(K[i].t-K[i-1].t)/(K[i+1].t-K[i-1].t); roll[i]+=.7*(was[i-1]+(was[i+1]-was[i-1])*x-was[i]); } }
      K.forEach((k,i) => { if (!fixed[i]) k.e=round(spin(base[i],unit(k.d),roll[i])); }); }
    m.momentum = { from:+plan.from.toFixed(3), past }; prepare(m);
  };
  const joins = m => m && m.keys.find(k => k.t===m.chain);
  // The last two hundredths of a second before the chain: how fast everything still moves there.
  const flows = m => m && [0,.01].map(x => { const q={}; for (const c in m.ch) q[c]=at(m.ch[c],m.chain-x); return q; });
  const { slash1, slash2, slash3, punchR, punchL, rollAttack, ...others } = clips;
  if (slash1) { redraw(slash1); redraw(slash2, joins(slash1), null, flows(slash1)); redraw(slash3, joins(slash2), null, flows(slash2)); if (rollAttack) redraw(rollAttack, null, joins(slash2)); }
  if (punchR) { redraw(punchR); redraw(punchL); }
  for (const id in others) redraw(others[id]);
};

// What a blow does to the other one: reactions that fit the weapon and the way it was travelling, arms that give at a parry and push
// back, and a parried weapon that is thrown back along its own way. Lengths, pushes and locks are the rules' own. Load before weapon-moves.js.
const HURT = {
  // Which way each attack drives whoever it hits: R and L to their own right or left, D down, B straight back, DR and UL in between.
  // Measured from the weapon's travel at the hit. A jump attack keeps hitS, a critical strike struck or struckDown.
  way:{ sword:{ slash1:'DR', slash2:'L', slash3:'D', thrust:'B', charge2:'B', charge3:'B', sprintAttack:'R', dashAttack:'B', rollAttack:'UL', throw:'B' },
    axe:{ slash1:'R', slash2:'L', slash3:'D', thrust:'D', charge2:'D', charge3:'D', sprintAttack:'R', dashAttack:'L', rollAttack:'L', throw:'B' },
    spear:{ slash1:'B', slash2:'B', slash3:'L', thrust:'B', charge2:'B', charge3:'B', sprintAttack:'B', dashAttack:'B', rollAttack:'B', throw:'B' },
    bare:{ punchR:'B', punchL:'B' } },
  heavy:['slash3','thrust','charge2','charge3','sprintAttack'],
  // Right, up and back.
  force:{ R:[1,-.1,.1], L:[-1,-.1,.1], D:[0,-1,.3], B:[0,0,1], DR:[.7,-.6,.1], UL:[-.85,.5,.1] },
  // peak: seconds to the furthest point, keep: which part of the time the body stays there, .4 if not given. turn, tilt: degrees for a blow from the side. fold, sink: degrees and metres for one from above, and
  // always: the same for any blow. back: degrees and metres for a straight one. aside: metres. sag: degrees the weapon drops. step: metres of the staggering step.
  sword:{ peak:.045, turn:26, tilt:13, fold:26, sink:.09, always:[4,.02], back:[12,.08], aside:.05, sag:6, step:0, lift:.04, push:[.20,.30] },
  spear:{ peak:.05, turn:26, tilt:10, fold:20, sink:.06, always:[0,.02], back:[-15,.11], aside:.05, sag:4, step:.04, lift:.02, push:[.20,.30] },
  axe:{ peak:.075, keep:.55, turn:36, tilt:17, fold:16, sink:.10, always:[20,.09], back:[10,.12], aside:.10, sag:16, step:.15, lift:.08, push:[.30,.40] },
  bare:{ peak:.04, turn:12, tilt:6, fold:8, sink:.02, always:[0,.01], back:[-9,.05], aside:.02, sag:0, step:0, lift:.02, push:[.20,.20] },
  length:[.30,.45], punch:.20, slide:1.6, strong:1.25,
  // A parry: how far the defender's hands give, and how far they push out after it, metres; the lean in degrees.
  give:{ back:.07, out:.05, lean:6 },
  // The parried weapon goes back along its own way for time seconds, fast at first: up to turn degrees of the shaft or pull metres of the hands, and
  // at most span seconds of the attack. Then the usual recoil takes over, from hand[0] to hand[1]. lean: degrees the body is thrown back.
  bounce:{ time:.26, turn:{ sword:85, axe:65, spear:80, bare:0 }, pull:.34, span:.20, hand:[.12,.36], lean:12 },
};
// The clip for someone hit by this attack. by: the weapon type of whoever strikes, or bare.
const hurtBy = (by, move) => { const w = HURT.way[by]?.[move]; return w ? 'hurt_'+by+'_'+w+(HURT.heavy.includes(move)?'h':'') : null; };
const HAUL = {}; // sword, axe and spear, filled by weapon-moves.js
const hurtTools = (() => {
  const D = Math.PI/180, HIP = .70, ease = x => { x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); };
  const turned = (c, v) => { const a=c[0]*D, b=c[1]*D, k=c[2]*D, x=-v[0]*Math.cos(k)-v[1]*Math.sin(k), y=v[1]*Math.cos(k)-v[0]*Math.sin(k), u=y*Math.cos(a)-v[2]*Math.sin(a), z=y*Math.sin(a)+v[2]*Math.cos(a); return [-(x*Math.cos(b)+z*Math.sin(b)),u,z*Math.cos(b)-x*Math.sin(b)]; };
  const back = (c, v) => [[1,0,0],[0,1,0],[0,0,1]].map(e => turned(c,e).reduce((a,x,i) => a+x*v[i],0));
  // Turns the chest by dc degrees and moves the hips by dp. Arms and weapon come along as one piece, so nothing gets longer or shorter.
  // arms: another turn for them, for when they come after the chest.
  const lean = (q, dc, dp=[0,0,0], arms=dc) => { const c=q.c.map((v,i) => v+dc[i]), ca=q.c.map((v,i) => v+arms[i]), on=(v, at) => { const o=back(q.c,v.map((x,i) => x-at[i])); return turned(ca,o).map((x,i) => x+at[i]); };
    const hip=[q.p[0],q.p[1]+HIP,q.p[2]], o={ ...q, c, p:q.p.map((v,i) => v+dp[i]) }; for (const k of ['g','l']) if (q[k]) o[k]=on(q[k],hip).map((v,i) => v+dp[i]); for (const k of ['d','e','ld','le']) if (q[k]) o[k]=on(q[k],[0,0,0]); return o; };
  return { ease, lean };
})();
// guard: the pose of whoever is hit. tip: how far their weapon reaches from the right hand, so that it stays out of the floor. Gives the clips' keys for all attacks.
const hurtMoves = (guard, tip=0) => {
  const { ease, lean } = hurtTools, out = {}, base = { hs:.18, lw:1, l:[-.1,1.1,.42], ...guard };
  for (const by in HURT.way) for (const move in HURT.way[by]) { const id = hurtBy(by,move); if (out[id]) continue;
    const W = HURT[by], heavy = id.endsWith('h'), [x,y,z] = HURT.force[HURT.way[by][move]], total = by==='bare' ? HURT.punch : HURT.length[+heavy], push = W.push[+heavy], a = heavy ? HURT.strong : 1, peak = W.peak*(heavy ? 1.3 : 1);
    const down = Math.max(0,-y), up = Math.max(0,y), side = Math.abs(x)>.3 ? Math.sign(x) : 0;
    // How far into the reaction: it is there at the touch, so that the pause of the blow already shows it, and it swings a little past the guard on the way back.
    const stay = W.keep||.4, at = t => t<=0 ? .35 : t<peak ? .35+.65*Math.sin(t/peak*Math.PI/2) : t<total*stay ? 1-.12*ease((t-peak)/(total*stay-peak)) : t<total*.8 ? .88-.94*ease((t-total*stay)/(total*(.8-stay))) : -.06*(1-ease((t-total*.8)/(total*.2)));
    const turn = k => [(W.always[0]+W.fold*down-10*up+W.back[0]*z)*a*k, -W.turn*x*a*k, -W.tilt*x*a*k];
    // The feet stay where they are until it is their turn to step. The first one, on the side the blow drives to, goes furthest.
    const n = heavy ? 1.35 : 1, step = (t, t0, t1) => ease((t-t0*n)/((t1-t0)*n)), hop = (t, t0, t1) => { const u=(t-t0*n)/((t1-t0)*n); return u>0&&u<1 ? Math.sin(u*Math.PI)*W.lift : 0; };
    const late = by==='bare' ? .66 : 1, feet = t => { const wide = W.step*(1-ease((t-total*.62)/(total*.38))), one = step(t,.03*late,.14*late), two = step(t,.09*late,.25*late);
      const first = home => [home[0]+side*wide*one, hop(t,.03*late,.14*late)+(W.step ? .4*W.lift*Math.sin(Math.PI*Math.min(1,Math.max(0,(t-total*.62)/(total*.38)))) : 0), home[2]-push*one-(side ? .3 : 1)*wide*one], second = home => [home[0], hop(t,.09*late,.25*late)*.7, home[2]-push*two];
      return side>0 ? { fr:first([.13,0,.20]), fl:second([-.15,0,-.20]) } : { fr:second([.13,0,.20]), fl:first([-.15,0,-.20]) }; };
    const times = []; for (let t=0; t<total-.008; t+=1/60) times.push(+t.toFixed(4)); times.push(total);
    const r = v => Array.isArray(v) ? v.map(r) : typeof v==='number' ? +v.toFixed(4) : v;
    out[id] = { name:'Hit by '+({ sword:'a sword', axe:'an axe', spear:'a spear', bare:'a fist' })[by]+', driven '+({ R:'right', L:'left', D:'down', B:'back', DR:'down to the right', UL:'up to the left' })[HURT.way[by][move]], total, act:heavy ? .30 : .20, keys:times.map(t => {
      const k = at(t), h = at(t-.018), sag = W.sag*a*Math.max(0,h), roomy = Math.min(1,.4+.6*ease(t/peak));
      const q = lean({ p:[0,0,0], ...base }, turn(k), [W.aside*x*a*k, -(W.always[1]+W.sink*down)*a*Math.max(0,k)+.02*up*k, -W.back[1]*(.35+.65*z)*a*k*roomy], turn(h));
      if (sag) { const s=lean({ ...q, c:[0,q.c[1],0] },[0,0,0],[0,0,0],[sag,0,0]); q.d=s.d; q.e=s.e; }
      const need=tip ? (.12-q.g[1])/tip : -9, low=need-q.d[1]; if (low>-.15) { const n=Math.min(.95,q.d[1]+(low>.15 ? low : (low+.15)**2/.6)), w=Math.sqrt((1-n*n)/Math.max(1e-6,1-q.d[1]**2)); q.d=[q.d[0]*w,n,q.d[2]*w]; }
      const legs=feet(t), root=-Math.min(push,HURT.slide*t); // a foot that has not stepped yet is dragged along once the leg is stretched
      for (const [c,hip] of [['fr',.10],['fl',-.10]]) { const F=legs[c], dx=F[0]-q.p[0]-hip, dz=F[2]-root-q.p[2], v=.57+q.p[1]-F[1], far=Math.sqrt(Math.max(.01,.555**2-v*v)), d=Math.hypot(dx,dz); if (d>far) legs[c]=[F[0]-dx*(1-far/d),F[1],F[2]-dz*(1-far/d)]; }
      return r({ t, root, ...q, look:-.5*turn(k)[0]*(t<peak ? 1-t/peak : 0), ...legs }); }) }; }
  return out;
};
// The defender's arms give under the blow, then push the weapon away. sample: the clip as it was drawn.
const giveWay = (clip, sample) => { const { ease, lean } = hurtTools, G = HURT.give, A = [[0,0],[.03,-1],[.055,-.85],[.10,.55],[.13,1],[.17,.7],[.25,.1],[.34,0]];
  const times = [...new Set([...A.map(a => a[0]),...clip.keys.map(k => k.t)])].filter(t => t<=clip.total+1e-6).sort((a,b) => a-b);
  const amount = t => { let i=0; while (i<A.length-2&&A[i+1][0]<t) i++; const u=ease((t-A[i][0])/(A[i+1][0]-A[i][0])); return A[i][1]+(A[i+1][1]-A[i][1])*u; };
  return { ...clip, keys:times.map(t => { const q=sample(t), k=amount(t), z=k<0 ? k*G.back : k*G.out, o=lean(q,[k*G.lean*.8,0,0],[0,k<0 ? k*.02 : 0,z*.5]); for (const c of ['g','l']) if (o[c]) o[c]=[o[c][0],o[c][1],o[c][2]+z*.5]; return { t, ...o }; }) }; };
// How far back in time the parried weapon goes. pose: the attack at a time, at: when it was stopped.
const bounceSpan = (by, pose, at) => { const B = HURT.bounce, q0 = pose(at), unit = a => { const l=Math.hypot(...a)||1; return a.map(v => v/l); }, d0 = unit(q0.d); let s = 0;
  while (s<Math.min(B.span,at)) { const q=pose(at-s), d=unit(q.d); if (Math.acos(Math.min(1,Math.max(-1,d[0]*d0[0]+d[1]*d0[1]+d[2]*d0[2])))*180/Math.PI>=B.turn[by] || Math.hypot(...q.g.map((v,i) => v-q0.g[i]))>=B.pull) break; s+=.005; }
  return s; };
// The recoil y seconds after the parry's pause. b: the pose of the recoil clip then. Legs, hips and travel are the clip's from the start.
const bounceBack = (by, pose, at, span, y, b) => { const B = HURT.bounce, { ease, lean } = hurtTools, k = ease((y-B.hand[0])/(B.hand[1]-B.hand[0])); if (k>=1) return b;
  let q = pose(at-span*(1-(1-Math.min(1,y/B.time))**2.4)); const o = { ...b }, dp = b.p.map((v,i) => v-q.p[i]);
  q = lean({ ...q, l:q.l||b.l },[-B.lean*ease(y/.07),0,0],dp); const flat = (u, v, w) => Array.isArray(v) ? v.map((x,i) => u[i]+(x-u[i])*w) : u+(v-u)*w;
  for (const c of ['c','g','d','e','l','ld','le']) if (c in b) o[c] = flat(q[c],b[c],k); o.lw = flat(q.lw??1,b.lw??1,k); o.hs = flat(q.hs??.18,b.hs??.18,k); o.hy = (q.hy||0)*(1-k); return o; };
// A critical strike is one move for two: while the weapon is in, the enemy's body goes wherever the weapon goes, and then it is pushed off it.
// far: metres between the two at the hit. depth: how far in front of their middle the weapon holds them. most: metres it can drag them.
const JOINED = { sword:{ far:1.30, clip:'struck' }, axe:{ far:1.40, clip:'struckDown' }, spear:{ far:1.85, clip:'struck' }, depth:.08, most:[.10,.22,.24], fade:[.35,.50] };
// The same strike against a boss: a foot goes up against him, and the fighter leans back and kicks off to tear the weapon out. Same times, travel and blow.
const bigStrike = (clip, pose) => { const { ease, lean } = hurtTools, h = clip.hit, far = pose(h).root;
  const times = [...new Set([...clip.keys.map(k => k.t),...Array.from({ length:36 },(_,i) => +(h+i/60).toFixed(4))])].filter(t => t<=clip.total).sort((a,b) => a-b);
  return { ...clip, name:clip.name+' on a boss', keys:times.map(t => { const s=t-h, k=ease((s-.06)/.14)*(1-ease((s-.36)/.14)), kick=ease((s-.28)/.07)*(1-ease((s-.35)/.08)); let q=pose(t); if (s<=0||k<=0) return { t, ...q };
    q=lean(q,[-14*k-6*kick,0,0],[0,.05*k,-.20*k]); const f=q.fr; q.fr=[f[0]+(.10-f[0])*k,f[1]+(.38-f[1])*k,f[2]+(far+.20+.05*kick-f[2])*k]; q.fl=[q.fl[0],q.fl[1]*(1-k),q.fl[2]+.10*k]; return { t, ...q }; }) }; };
// Where the weapon takes what it sticks in, s seconds after the pause of the hit: metres [to the attacker's right, up, away from the attacker].
// For the bosses, who follow it in their own way. It is free again at .35 s.
const haulOf = (by, strike, pose) => { const W=JOINED[by], h=strike.hit, q0=pose(h), l=Math.hypot(...q0.d), reach=(W.far-JOINED.depth-q0.g[2])/(q0.d[2]/l), point=t => { const q=pose(t), n=Math.hypot(...q.d); return q.g.map((v,i) => v+q.d[i]/n*reach+(i===2 ? (q.root||0)-(q0.root||0) : 0)); }, p0=point(h);
  return s => point(h+Math.min(.35,Math.max(0,s))).map((v,i) => v-p0[i]); };
// The clip of whoever is struck. strike: the attacker's clip, pose and struck: samplers of it and of the plain reaction, which keeps its length and its way back.
const joinedClip = (by, strike, pose, clip, struck) => { const { ease, lean } = hurtTools, J = JOINED, W = J[by], h = strike.hit, unit = a => { const l=Math.hypot(...a); return a.map(v => v/l); };
  const q0 = pose(h), d0 = unit(q0.d), reach = (W.far-J.depth-q0.g[2])/d0[2], point = t => { const q=pose(t), d=unit(q.d), z=(q.root||0)-(q0.root||0); return q.g.map((v,i) => v+d[i]*reach+(i===2 ? z : 0)); }, p0 = point(h), low = by==='axe' ? Math.min(...[0,.05,.1,.15,.2].map(x => point(h+x)[1])) : p0[1]; // the plain reaction to the axe goes down by itself
  const times = []; for (let t=0; t<clip.total-.01; t+=t<.6 ? 1/60 : 1/30) times.push(+t.toFixed(4)); times.push(clip.total);
  return { ...clip, name:'Critical strike by '+({ sword:'a sword', axe:'an axe', spear:'a spear' })[by], keys:times.map(t => { const q=struck(t), on=t>=J.fade[1] ? 0 : 1-ease((t-J.fade[0])/(J.fade[1]-J.fade[0])), now=point(h+Math.min(t,J.fade[0])), soft=(v, m) => m*Math.tanh(v/m);
    const move=[-soft(now[0]-p0[0],J.most[0]),soft(by==='axe' ? Math.max(0,now[1]-low)*ease((t-.14)/.06) : now[1]-p0[1],J.most[1]),-soft(now[2]-p0[2],J.most[2])].map(v => v*on);
    // Pulled up they straighten, pulled in they bend over the weapon.
    const o=lean(q,[-110*Math.max(0,move[1])+90*move[2],0,0],move); return { t, ...o, root:q.root }; }) }; };
// The pose a clip was left in, carried on: everything keeps the speed it had and slows down, so that no move starts from a standstill.
// q: the last pose shown, before: the one dt seconds earlier, t: seconds since then.
const carryOn = (q, speed, t) => { const o = { ...q }, u = .05*(1-Math.exp(-t/.05)); for (const c in speed) o[c] = Array.isArray(q[c]) ? q[c].map((v,i) => v+speed[c][i]*u) : q[c]+speed[c]*u; return o; };
const speedOf = (q, before, dt) => { const o = {}, most = { p:3, g:9, l:9, d:25, e:25, c:900, hy:400 }; for (const c in most) if (c in q && c in before) { const cap=v => Math.max(-most[c],Math.min(most[c],v)); o[c] = Array.isArray(q[c]) ? q[c].map((v,i) => cap((v-before[c][i])/dt)) : cap((q[c]-before[c])/dt); } return o; };
// From one pose of the arms to another when the weapon points the opposite way: it goes round the side the hands are on instead of through the
// body. u: 0 to 1. Gives the new direction of the shaft.
const roundTo = (a, b, side, u) => { const n = v => { const l=Math.hypot(...v)||1; return v.map(x => x/l); }, p=n(a), q=n(b), yaw = v => { const y=Math.atan2(v[0],v[2]); return (y*side<-Math.PI/2 ? y+side*2*Math.PI : y); }, ya=yaw(p), yb=yaw(q), y=ya+(yb-ya)*u, h=Math.asin(p[1])+(Math.asin(q[1])-Math.asin(p[1]))*u; return [Math.sin(y)*Math.cos(h),Math.sin(h),Math.cos(y)*Math.cos(h)]; };

// Moves for the axe and spear, in the same format as moves.js. Load moves.js first.
// Sizes and meshes come from weapons/weapons.json. Each set is drawn for the first weapon named under fits. A second
// weapon of the type plays the same clips at its own speed.
// One channel is new: hs, how far the left hand sits behind the right along the shaft, in metres (0.18 on the sword).
// Clip ids are the weapon type, an underscore and the sword clip's name, such as axe_slash1 or spear_parryL.
const sets = [AXE, SPEAR];
const special = { SPECIAL, specialMoves };
const toss = { BARE, throwMoves, bareMoves };
const momentum = addMomentum;
const hurt = { hurtMoves, giveWay, JOINED, joinedClip, bigStrike, haulOf, HAUL };
const weaponMoves = ({ G, HOLD, EXTRA, prepare, MOVES, DEFENCE, REACT, FINISH, walkPose, runPose, sprintPose, mobility, MOBILITY, curve }) => {
// Tools for the weapon files. Every attack leaves the guard the same way for its first 0.15 s, so a tap and a hold look alike.
const free = { lw:1, l:[-.1,1.1,.42] };
const ready = (guard, t, root) => ({ t, root, ...guard, ...free, fr:[.13,0,.20+root], fl:[-.15,0,-.20+root] });
// The next attack in a combo starts in the exact pose the last one chains from.
const from = (keys, t) => { const k = keys.find(x => x.t === t); return { ...k, t:0, root:0, fr:[k.fr[0],k.fr[1],k.fr[2]-k.root], fl:[k.fl[0],k.fl[1],k.fl[2]-k.root] }; };
const attack = (name, cut, [hit,end,chain,guard,total], keys, side, more) => ({ name, cut, hit, end, chain, guard, total, side, ...more, keys });
const WEAPONS = {};
// Charged attacks in the middle of a combo: charge2 after attack 1, charge3 after attack 2 or a roll attack. Up to HOLD_AT they
// are attack 2 or 3 to the frame, so a tap and a hold look alike. Then the weapon is carried into the charge, and from the key
// at join on they are the charged attack itself: same glint, hit, reach and recovery.
const HOLD_AT = .15, lifted = { fr:[.13,.05,.08], fl:[-.15,0,.10] };
const CHARGE_ROUTES = {
  sword:{ charge2:{ join:.55, by:[
      { t:.27, root:.02, p:[0,-.12,-.02], c:[6,22,0], g:[-.12,1.10,.36], d:[-.80,.22,.56], e:[.35,-.55,.72], lw:1, l:[-.1,1.1,.42], fr:[.13,0,.20], fl:[-.15,.05,-.14] },
      { t:.38, root:0, p:[.02,-.14,-.08], c:[5,-24,0], g:[.18,1.12,.20], d:[-.28,.14,.95], e:[.05,-.98,.15], lw:0, l:[-.08,1.16,.45], fl:[-.15,0,-.20] },
      { t:.49, root:0, p:[.03,-.17,-.14], c:[6,-52,0], g:[.32,1.05,-.06], d:[-.05,.03,1], e:[0,-1,0], lw:0, l:[-.06,1.18,.46] }] },
    charge3:{ join:.55, by:[
      { t:.23, ...lifted },
      { t:.30, root:0, p:[.02,-.10,-.05], c:[0,-34,1], g:[.30,1.34,.12], d:[.16,.74,.65], e:[0,-.62,.72], lw:1, l:[-.1,1.12,.42], fr:[.13,0,.20], fl:[-.15,.05,.04] },
      { t:.40, root:0, p:[.03,-.15,-.11], c:[4,-48,0], g:[.32,1.12,-.02], d:[0,.20,.98], e:[0,-.98,.20], lw:0, l:[-.07,1.17,.46], fl:[-.15,0,-.20] }] } },
  axe:{ charge2:{ join:.64, by:[
      { t:.29, root:.02, p:[-.02,-.15,-.01], c:[4,26,0], g:[-.14,1.18,.36], d:[-.62,.76,.18], e:[-.2,.1,.97], hs:.20, fr:[.13,0,.20], fl:[-.15,.05,-.16] },
      { t:.41, root:0, p:[.02,-.16,-.06], c:[4,-14,2], g:[.20,1.26,.20], d:[.22,.90,-.38], e:[.1,.4,.9], hs:.22, fl:[-.15,0,-.20] },
      { t:.53, root:-.03, p:[.03,-.25,-.12], c:[12,-34,3], g:[.34,1.12,-.02], d:[.42,.52,-.74], e:[0,.8,.55], hs:.25 }] },
    charge3:{ join:.64, by:[
      { t:.23, ...lifted },
      { t:.31, root:0, p:[.02,-.12,-.05], c:[2,-24,2], g:[.29,1.34,.14], d:[.42,.78,-.46], e:[.1,.5,.85], hs:.25, fr:[.13,0,.20], fl:[-.15,.05,.04] },
      { t:.41, fl:[-.15,0,-.20] },
      { t:.47, root:-.03, p:[.03,-.24,-.12], c:[12,-34,3], g:[.34,1.12,-.02], d:[.42,.52,-.74], e:[0,.8,.55], hs:.25 }] } },
  spear:{ charge2:{ join:.64, by:[
      { t:.29, root:0, p:[-.03,-.16,-.13], c:[-2,18,0], g:[-.31,1.12,.06], d:[.12,.02,.99], e:[0,-1,.02], hs:.37, fr:[.13,0,.20], fl:[-.15,.06,-.36] },
      { t:.43, root:-.03, p:[-.04,-.24,-.23], c:[-2,8,0], g:[-.32,.98,-.01], d:[.13,.03,.99], e:[0,-1,.03], hs:.36, fl:[-.15,0,-.50] }] },
    charge3:{ join:.64, by:[
      { t:.23, ...lifted },
      { t:.31, root:0, p:[-.03,-.17,-.10], c:[2,36,-1], g:[-.35,1.05,.22], d:[-.12,.08,.99], e:[.12,-.98,.08], hs:.32, fr:[.13,0,.20], fl:[-.15,.07,-.10] },
      { t:.45, root:-.03, p:[-.04,-.24,-.23], c:[-2,10,0], g:[-.32,.98,-.01], d:[.13,.03,.99], e:[0,-1,.03], hs:.36, fl:[-.15,0,-.50] }] } } };
const chargeIn = (type, attacks) => { for (const id of ['charge2','charge3']) {
  const early = attacks[id==='charge2' ? 'slash2' : 'slash3'], late = attacks.thrust, { join, by } = CHARGE_ROUTES[type][id];
  const tracks = {}; prepare(early); for (const c in early.ch) tracks[c] = t => Array.isArray(early.ch[c][0][0]) ? early.ch[c].map(k => curve(k,t)) : curve(early.ch[c],t);
  const start = Array.from({ length:19 }, (_,i) => { const t = +(i*HOLD_AT/18).toFixed(4), k = { t }; for (const c in tracks) k[c] = tracks[c](t); return k; });
  const { keys, ch, ...facts } = late;
  attacks[id] = { ...facts, name:late.name+(id==='charge2' ? ', second' : ', third'), next:null, keys:[...start, ...[...by, ...keys.filter(k => k.t>=join-1e-6)].map(k => { const far=Math.max(0,start[18].root-(k.root??0)), on=v => v&&[v[0],v[1],v[2]+far]; return k.root==null||!far ? k : { ...k, root:k.root+far, ...(k.fr&&{ fr:on(k.fr) }), ...(k.fl&&{ fl:on(k.fl) }) }; })] }; // the step already taken is not taken back
} };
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
// A parry's arms give and push back, on every weapon.
const yields = clips => { for (const id of ['parryL','parryR']) { const c=clips[id]; prepare(c); clips[id]=hurt.giveWay(c, t => { const o={}; for (const k in c.ch) o[k]=Array.isArray(c.ch[k][0][0]) ? c.ch[k].map(a => curve(a,t)) : curve(c.ch[k],t); return o; }); prepare(clips[id]); } };
for (const type in WEAPONS) {
  const w = WEAPONS[type];
  Object.values(w.attacks).forEach((m,i) => { m.next = i<2 ? type+'_slash'+(i+2) : null; });
  const clips = {};
  for (const set of [DEFENCE, REACT, FINISH]) for (const id in set) clips[id] = refit(set[id], type, id);
  yields(clips); Object.assign(clips, hurt.hurtMoves(w.guard, type==='axe' ? 1.1 : 1.55));
  Object.assign(clips, mobility(w.guard, w.tuck)); // dash, roll and jump
  // Attacks out of a sprint, dash, roll and jump. The roll attack ends in the pose the second attack chains from.
  const chainOf = m => m.keys.find(k => k.t===m.chain);
  Object.assign(clips, w.special = special.specialMoves(type, { guard:w.guard, jump:clips.jump, chainPose:chainOf(w.attacks.slash2), L:'parryL', R:'parryR' }));
  w.special.rollAttack.next = type+'_slash3';
  momentum(type, { ...w.attacks, ...w.special }, { curve, prepare });
  chargeIn(type, w.attacks); Object.assign(clips, w.attacks);
  Object.assign(clips, toss.throwMoves(type, { G, guard:w.guard, hold:w.hold }));
  for (const id in clips) { prepare(clips[id]); EXTRA[type+'_'+id] = clips[id]; }
  // Walking, running and sprinting keep the sword's steps. Only the way the weapon hangs at the right side changes.
  const mix = (a, b, k) => a.map((v,i) => v+(b[i]-v)*k);
  w.walkPose = (phase, vr, vf, relax=1) => { const q = walkPose(phase, vr, vf, relax), s = walkPose(phase, vr, vf, 1), g = w.guard;
    q.p[1] += (g.p[1]-G.p[1])*(1-relax); q.c = q.c.map((v,i) => v+(g.c[i]-G.c[i])*(1-relax));
    q.g = mix(g.g, s.g, relax); q.d = mix(g.d, w.carry.d, relax); q.e = mix(g.e, w.carry.e, relax); q.hs = g.hs; return q; };
  w.runPose = (phase, vr, vf) => Object.assign(runPose(phase, vr, vf), w.runCarry, { hs:w.guard.hs });
  w.sprintPose = (phase, vr, vf) => Object.assign(sprintPose(phase, vr, vf), w.runCarry, { hs:w.guard.hs });
}
// The sword's own, without a prefix.
yields(DEFENCE);
const own = special.specialMoves('sword', { guard:G, jump:MOBILITY.jump, chainPose:MOVES.slash2.keys.find(k => k.t===MOVES.slash2.chain), L:'parryL', R:'parryR' });
own.rollAttack.next = 'slash3';
momentum('sword', { ...MOVES, ...own }, { curve, prepare });
chargeIn('sword', MOVES);
prepare(MOVES.charge2); prepare(MOVES.charge3);
Object.assign(own, toss.throwMoves('sword', { G, guard:G, hold:HOLD }), hurt.hurtMoves(G, 1.08));
for (const id in own) { prepare(own[id]); EXTRA[id] = own[id]; }
// The spin attack from the chests in the levels, asked for by Clarence: three quick turns on the spot with the weapon held out level, and a hit in each of them.
// The whole body goes round, by the channel turn, to the left, so the edge leads. turn: seconds for each time round. wind: how far the body turns back first, in degrees.
// from: when the first turn begins, and with it the first hit; the last one ends at end. arm: how the weapon is held out to the right.
const SPIN = {
  sword:{ from:.30, turn:.28, home:.36, wind:50, lean:9, sink:.13, arm:{ g:[.60,1.04,.16], d:[.985,-.05,.16], e:[-.16,0,.985], lw:0, l:[-.52,1.10,-.10] } },
  axe:{ from:.42, turn:.36, home:.50, wind:65, lean:12, sink:.17, arm:{ g:[.48,.98,.30], d:[.97,-.04,.24], e:[-.24,0,.97], lw:1, l:[-.1,1.1,.42], hs:.34 } },
  spear:{ from:.34, turn:.32, home:.42, wind:50, lean:9, sink:.13, arm:{ g:[.46,1.02,.26], d:[.975,-.03,.22], e:[-.22,0,.975], lw:1, l:[-.1,1.1,.42], hs:.42 } } };
const spinClip = (type, G) => {
  const S=SPIN[type], A=S.arm, start=S.from, end=start+3*S.turn, total=end+S.home, still={ root:0, go:[0,0,0], flip:0, rise:0 }, stance={ fr:[.13,0,.20], fl:[-.15,0,-.20] }, wide={ fr:[.20,0,.14], fl:[-.21,0,-.16] };
  const out=y => ({ p:[0,-S.sink,0], c:[S.lean,-22,-4], ...A, g:[A.g[0],A.g[1]+y,A.g[2]] }), keys=[ { t:0, ...still, turn:0, ...G, ...stance },
    // wound up: the weapon goes back behind the right shoulder and the knees bend
    { t:start*.55, ...still, turn:S.wind*.8, p:[.03,-S.sink-.02,-.05], c:[4,-44,3], ...A, g:[A.g[0]*.72,A.g[1]+.10,-.06], d:[.62,.14,-.77], e:[.77,0,.62], ...wide },
    { t:start*.72, ...still, turn:S.wind, p:[.03,-S.sink-.03,-.05], c:[5,-48,3], ...A, g:[A.g[0]*.74,A.g[1]+.08,-.08], d:[.60,.10,-.79], e:[.79,0,.60], ...wide } ];
  // Three times round at an even speed, a little higher each time. One foot pushes while the body pivots on the other.
  for (let k=0;k<=12;k++) { const y=.05*(k/4-1), step=k%4; keys.push({ t:start+S.turn*k/4, ...still, turn:-90*k, ...out(y), fr:[.20,step===1||step===2?.09:0,step===1?.24:.14], fl:[-.21,step===3?.07:0,step===3?-.26:-.16] }); }
  // The weapon runs on across the front, and the body comes to rest facing the way it began.
  keys.push({ t:end+S.home*.28, ...still, turn:-1080, p:[-.02,-S.sink-.04,.03], c:[13,30,-5], g:[-.12,.96,.44], d:[-.50,-.10,.86], e:[-.86,0,-.50], lw:1, l:G.l||A.l, ...(G.hs&&{ hs:G.hs }), ...wide },
    { t:end+S.home*.50, ...still, turn:-1080, p:[-.02,-S.sink-.02,.03], c:[12,32,-4], g:[-.14,.95,.42], d:[-.56,-.06,.83], e:[-.83,0,-.56], ...wide },
    { t:total, ...still, turn:-1080, ...G, ...stance });
  return { name:'Spin attack', cut:'Level, three times all the way round', as:'slash1', hit:start, end, turns:3, turn:S.turn, guard:end+S.home*.55, total, side:'parryL', keys }; };
for (const [pre,type,stands] of [['','sword',G],['axe_','axe',WEAPONS.axe.guard],['spear_','spear',WEAPONS.spear.guard]]) prepare(EXTRA[pre+'spinAttack']=spinClip(type,{ lw:1, l:[-.1,1.1,.42], ...stands }));
// Without a weapon: the sword's reactions, dash, roll and jump with the fists up, and two punches. No block or parry.
const fists = toss.BARE, tuckedFists = { g:[.15,.30,.34], d:[1,0,0], e:[0,-1,0], hs:.30 };
WEAPONS.bare = { name:'Unarmed', fits:[], guard:fists, hold:fists, tuck:tuckedFists, attacks:toss.bareMoves(),
  patch:{ recoilL:{ .09:{ lw:0, l:[-.46,1.10,.16] }, .20:{ lw:0, l:[-.50,1.02,.10] }, .34:{ lw:0, l:[-.46,.95,.18] }, .52:{ lw:0, l:[-.36,.92,.32] }, .67:{ lw:0, l:[-.20,1.05,.40] } } } };
const bare = { ...WEAPONS.bare.attacks };
for (const set of [REACT, FINISH]) for (const id in set) bare[id] = refit(set[id], 'bare', id);
Object.assign(bare, mobility(fists, tuckedFists), hurt.hurtMoves({ lw:0, l:[-.127,1.131,.432], ...fists }));
bare.punchR.next = 'bare_punchL'; bare.punchL.next = 'bare_punchR';
momentum('bare', WEAPONS.bare.attacks, { curve, prepare });
for (const id in bare) { prepare(bare[id]); EXTRA['bare_'+id] = bare[id]; }
{ // Both arms swing. relax goes from 0 (fists up) to 1 (arms down) as for the weapons.
  const w = WEAPONS.bare, mix = (a, b, k) => a.map((v,i) => v+(b[i]-v)*k), left = [-.127,1.131,.432], TAU = Math.PI*2;
  w.walkPose = (phase, vr, vf, relax=1) => { const q = walkPose(phase, vr, vf, relax), s = walkPose(phase, vr, vf, 1), o = walkPose(phase+.5, vr, vf, 1);
    return Object.assign(q, { g:mix(fists.g, [-o.l[0],o.l[1],o.l[2]], relax), d:fists.d, e:fists.e, lw:0, l:mix(left, s.l, relax), hs:fists.hs }); };
  const pump = f => (phase, vr, vf) => { const q = f(phase, vr, vf), o = f(phase+.5, vr, vf); return Object.assign(q, { g:[-o.l[0],o.l[1],o.l[2]], d:fists.d, e:fists.e, lw:0, hs:fists.hs }); };
  w.runPose = pump(runPose); w.sprintPose = pump(sprintPose);
}
// What a critical strike does, drawn to the attacker's clip: struck_sword, struck_axe and struck_spear for every set.
const poseOf = c => t => { const o={}; for (const k in c.ch) o[k]=Array.isArray(c.ch[k][0][0]) ? c.ch[k].map(a => curve(a,t)) : curve(c.ch[k],t); return o; };
for (const by of ['sword','axe','spear']) { const pre=by==='sword' ? '' : by+'_', c=EXTRA[pre+'critical']; hurt.HAUL[by]=hurt.haulOf(by, c, poseOf(c)); const big=hurt.bigStrike(c, poseOf(c)); prepare(big); EXTRA[pre+'criticalBig']=big; }
for (const pre of ['','axe_','spear_','bare_']) for (const by of ['sword','axe','spear']) { const strike=EXTRA[(by==='sword' ? '' : by+'_')+'critical'], id=hurt.JOINED[by].clip, plain=pre ? EXTRA[pre+id] : REACT[id];
  prepare(plain); const c=hurt.joinedClip(by, strike, poseOf(strike), plain, poseOf(plain)); prepare(c); EXTRA[pre+'struck_'+by]=c; }
return WEAPONS;
};
const WEAPONS = weaponMoves({ G, HOLD, EXTRA, prepare, MOVES, DEFENCE, REACT, FINISH, walkPose, runPose, sprintPose, mobility, MOBILITY, curve });

export { G, HOLD, EXTRA, MOVES, DEFENCE, REACT, FINISH, WALK, RUN, SPRINT, RIPOSTE, lockAfterParry, riposteStep, walkPose, runPose, sprintPose, samplePose, curve, HEADINGS, PIVOT, DASH, ROLL, JUMP, SPECIAL, IMPACT, hitPause, CRITICAL, criticalStep, diveGravity, jumpArc, THROW, PUNCH, flight, flightTime, hurtBy, bounceSpan, bounceBack, HAUL, carryOn, speedOf, roundTo, WEAPONS as MOVE_SETS, prepare, hurt, addMomentum, mobility, TUCK };
