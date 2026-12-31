// Weapon classes and their variants, asked for by Clarence, 30 Dec 2026: "weapons should share similar classes and attributes", "a Large Sword or Katana will be variants of a Sword", "shared across all characters". Nothing but numbers and words here, and it knows nobody.
//
// Four layers. A CLASS has the basic moves: their order, the rhythm of each, the side it is parried from, the sound and how it hurts. A VARIANT is one weapon of it: how fast it is as a whole, how heavy, and at most a few moves with a shape of their own.
// Whoever CARRIES it brings damage and posture (numbers.js, for players weapons.js), his body and the attacks that only he has. How it looks is a model and nothing else.
// So a change to a move here reaches everybody with a weapon of that class, and nobody can have the same blow with another wait: a variant only makes a whole move faster or slower. test/weapon-classes.test.mjs checks that for all of them. For people: docs/MOB_RULES.md.
//
// meets: an enemy with it steps up or back while he winds up, so that the part that strikes meets the body and not the haft (Clarence, 31 Dec 2026): so many metres beyond the middle of that part the middle of the player stands at the hit. A player's own step ends there too, but nobody moves a player back. Where that part is comes from the clips, see STRIKES in blades.js; how an enemy steps: SPACING and ScoutSim in scout.js; a player: spaced in sim.js.
//
// A move: name. side: which parry stops it best. hit, end: from when to when it can hit. chain: when the next one of the combo starts. guard: when a block is possible again. total: when it is over. Seconds, for a variant of speed 1.
// heavy: it hurts like a heavy blow when it ends a combo. ahead: when a sweeping blade is straight ahead. last: it ends a player's combo; chain is only for enemies who go on after it.
//
// rest: how a player, or the plain enemy with it, stands ready and holds a block with it: hips p, chest c, right fist g, where the weapon points d and its edge e, and how far below it the left fist is, hs (metres; the letters are explained at the top of moves.js). Others may stand in a way of their own.
// hold: how the hands go in a blow of a player's. They circle the shoulders on long arms, in front of the chest, and never pass the neck (heavy-weapon-guide.md, rules 2 and 5).
//   arms: how straight, 1 is stretched. low: metres under the shoulders in a level swing, and down at the end of a chop. ahead: most degrees the hands run ahead of the chest or trail it. So that the reach stays, the body stays back in the blow: away metres, upright degrees.
//   lift: how much of the hands' own rise and fall a level swing keeps. line: a thrust runs this far under the shoulders, a little upwards. widen: degrees that a level swing is wound up further than its keys. floor: how low the head of the weapon may come. most: metres the hands may be from the neck.
// The limits for everybody's arms, big and small, whatever they do, are in handling.js.
export const CLASSES={
  sword:{ name:'Sword', hurts:'sword', sounds:null, meets:.12, // null: metal, as in audio.js
    rest:{ guard:{ p:[0,-.06,0], c:[4,8,0], g:[.04,.97,.42], d:[-.02,.45,.89], e:[0,-.89,.45] },
      block:{ p:[0,-.10,-.04], c:[2,-6,0], g:[.04,.98,.38], d:[-.42,.88,.2], e:[.1,-.2,1] } },
    hold:{ arms:.90, low:.12, lift:.5, down:.20, ahead:35, most:.46, away:.05, upright:8, floor:.10, line:.10, widen:28 },
    moves:{
      slash1:{ name:'Shoulder cut', side:'parryL', hit:.40, end:.50, chain:.55, guard:.65, total:.95 },
      slash2:{ name:'Backhand', side:'parryR', hit:.30, end:.40, chain:.45, guard:.55, total:.85 },
      slash3:{ name:'Overhead cut', side:'parryL', hit:.45, end:.55, guard:.95, total:1.15, heavy:true, last:true },
      thrust:{ name:'Charged thrust', side:'parryL', hit:.80, end:.90, guard:1.30, total:1.55, heavy:true, last:true } } },
  axe:{ name:'Axe', hurts:'axe', sounds:null, meets:.20,
    rest:{ guard:{ p:[0,-.08,0], c:[5,10,0], g:[.09,.98,.46], d:[-.12,.84,.53], e:[-.2,-.53,.82], hs:.18 },
      block:{ g:[.05,.99,.40], d:[-.42,.88,.22], e:[.1,-.2,1], hs:.18 } },
    hold:{ arms:.92, low:.17, lift:.35, down:.20, ahead:38, most:.47, away:.05, upright:8, floor:.22, line:.10, widen:0 },
    moves:{
      slash1:{ name:'Side chop', side:'parryL', hit:.60, end:.70, chain:.78, guard:.92, total:1.30 },
      slash2:{ name:'Backhand hook', side:'parryR', hit:.50, end:.60, chain:.68, guard:.85, total:1.20 },
      slash3:{ name:'Overhead chop', side:'parryL', hit:.70, end:.80, guard:1.30, total:1.55, heavy:true, last:true },
      thrust:{ name:'Charged leaping chop', side:'parryL', hit:1.10, end:1.20, guard:1.65, total:1.95, heavy:true, last:true } } },
  spear:{ name:'Spear', hurts:'spear', sounds:null, meets:0,
    rest:{ guard:{ p:[0,-.08,0], c:[4,42,0], g:[-.20,.95,.39], d:[.16,.20,.96], e:[0,-.96,.20], hs:.42 },
      block:{ c:[2,10,0], g:[.08,1.10,.42], d:[.46,.87,.14], e:[0,-.14,.98], hs:.42 } },
    hold:{ arms:.92, low:.17, lift:.35, down:.20, ahead:35, most:.46, away:.08, upright:8, floor:.10, line:.22, widen:45 },
    moves:{
      slash1:{ name:'Thrust', side:'parryL', hit:.45, end:.55, chain:.60, guard:.75, total:1.05 },
      slash2:{ name:'High thrust', side:'parryL', hit:.35, end:.45, chain:.52, guard:.65, total:.95 },
      slash3:{ name:'Wide sweep', side:'parryR', hit:.40, ahead:.4325, end:.53, chain:.71, guard:.88, total:1.08, heavy:true, last:true }, // .40, asked for by Clarence, 30 Dec 2026
      thrust:{ name:'Charged lunge', side:'parryL', hit:.90, end:1.00, guard:1.40, total:1.65, heavy:true, last:true },
      backhand:{ name:'Backhand sweep', side:'parryL', hit:.26, end:.36, chain:.54, guard:.71, total:1.14 } } }, // the way back after a sweep, faster because the spear is already on that side (Clarence, 31 Dec 2026). Only the Troll Chieftain has it, in his frenzy
  // Everything blunt: sticks, clubs, a hoe, a log, a hammer. Asked about in the plan of 30 Dec 2026, built 31 Dec.
  club:{ name:'Club', hurts:'sword', sounds:{ hit:'woodhit', block:'woodblock', parry:'woodparry' }, meets:.12,
    rest:{ guard:{ p:[0,-.07,0], c:[4,-14,0], g:[.20,1.07,.30], d:[.14,.94,-.30], e:[0,.30,.95], hs:.17 },
      block:{ p:[0,-.10,-.03], c:[2,-4,0], g:[.17,1.24,.40], d:[.74,.65,.17], e:[-.1,-.15,1], hs:.42 } },
    moves:{
      slash1:{ name:'Swat', side:'parryL', hit:.405, end:.495, chain:.558, guard:.684, total:.99 },
      slash2:{ name:'Back swat', side:'parryR', hit:.315, end:.405, chain:.468, guard:.594, total:.90 },
      slash3:{ name:'Bonk', side:'parryL', hit:.495, end:.585, guard:.99, total:1.26, heavy:true, last:true },
      // Out of the blow before it, with the other stick or an arm that is already wound up, so it needs less time. Only for whoever has more than three blows, see blows.
      follow:{ name:'Follow-up from the right', side:'parryL', hit:.243, end:.333, chain:.369, guard:.495, total:.81 },
      followback:{ name:'Follow-up from the left', side:'parryR', hit:.243, end:.333, chain:.369, guard:.495, total:.81 } } } };

// of: its class. speed: how fast it is as a whole, 1 is the class's own time. hands: how many hold it. own: the moves for which it has a shape of its own, in the time of the class's.
// blows: which moves of the class his combo is made of, if not the usual three. meets, hurts, sounds: instead of the class's, for a weapon with an iron edge or a very heavy one.
// grip: for the big enemies, how far below the right fist the left one holds it, in metres before he is made bigger. In a spear's clips the hands slide, so there it is in every pose.
// weight: seconds both freeze on a clean hit and on a blocked one, and metres the one who was hit slides back, [normal, heavy].
const FIVE=['slash1','followback','follow','followback','slash3'], LIGHT={ hit:.08, block:.03, push:[.20,.30] };
export const VARIANTS={
  quillblade: { of:'sword', name:'Quillblade', speed:1, hands:2, weight:LIGHT },
  armingsword:{ of:'sword', name:'Knight’s sword', speed:1, hands:1, weight:LIGHT, own:{ slash3:'a thrust past his shield' } },
  katana:     { of:'sword', name:'Katana', speed:1.05, hands:2, grip:.13, weight:LIGHT, own:{ slash2:'a rising cut' } },
  sabre:      { of:'sword', name:'Cavalry sabre', speed:.8, hands:1 },
  longsword:  { of:'sword', name:'Long sword', speed:.92, hands:2, weight:{ hit:.10, block:.04, push:[.25,.35] }, own:{ slash2:'a rising cut' } },
  broadwing:  { of:'axe', name:'Broadwing', speed:1, hands:2, weight:{ hit:.14, block:.05, push:[.30,.40] } },
  smallaxe:   { of:'axe', name:'Small axe', speed:1.5, hands:1, weight:LIGHT, own:{ slash3:'a leaping chop' } },
  greataxe:   { of:'axe', name:'Great axe', speed:.95, hands:2, grip:.26 },
  longbill:   { of:'spear', name:'Longbill', speed:1, hands:2, weight:{ hit:.10, block:.03, push:[.20,.30] } },
  trollspear: { of:'spear', name:'Troll’s spear', speed:1, hands:2 },
  stick:      { of:'club', name:'Stick', speed:1, hands:2, weight:LIGHT },
  splinter:   { of:'club', name:'Broken stick', speed:1.4, hands:1, weight:{ hit:.05, block:.02, push:[.12,.30] }, blows:FIVE },
  twigs:      { of:'club', name:'Two sticks', speed:1, hands:1, weight:{ hit:.06, block:.03, push:[.20,.30] }, blows:FIVE },
  orcclub:    { of:'club', name:'Wooden club', speed:.8, hands:2, hurts:'axe', weight:{ hit:.12, block:.05, push:[.30,.40] }, own:{ slash3:'he jumps and flattens you' } },
  hoe:        { of:'club', name:'Hoe', speed:1, hands:2, meets:.20, sounds:{ block:'woodblock', parry:'woodparry' }, weight:LIGHT, own:{ slash3:'he breaks the ground, and it sticks' } },
  mallows:    { of:'club', name:'Marshmallow sticks', speed:.67, hands:1 },
  treelog:    { of:'club', name:'Tree log', speed:.68, hands:2, grip:.27 },
  warhammer:  { of:'club', name:'War hammer', speed:.58, hands:2, grip:.34 },
  warspear:   { of:'spear', name:'War spear', speed:1, hands:2 } }; // longer than the Troll's. The big enemies fight by the bosses' rules, which have one weight for all

// How fast enemies use their weapons beside a player, by their role (type in numbers.js): one number for all of a role, so that there is a little more time to see a blow coming. The spears stay at 1, because Clarence wants their sweep as fast as the player's.
export const TEMPO={ weak:.9, basic:.9, inter:.9, tank:.9, boss:.9, ranged:1, mini:1 };

// The moves of the class that make up somebody's combo, in order.
export const blowsWith=variant => VARIANTS[variant].blows||['slash1','slash2','slash3'];
const TIMES=['hit','ahead','end','chain','guard','total'], round=x => +x.toFixed(4);
export const classOf=variant => CLASSES[VARIANTS[variant].of];
// A move of a variant as it plays. role: of the enemy who has it; without one it is a player's.
export function beat(variant, move, role) {
  const V=VARIANTS[variant], m=CLASSES[V.of].moves[move], k=V.speed*(role?TEMPO[role]:1); return Object.fromEntries(Object.entries(m).map(([n,v]) => [n,TIMES.includes(n)?round(v/k):v])); }
// Gives back the function that turns a second of a move as it was drawn into a second of it as it plays. drawn, plays: [hit, end, ...], the same moments in both, in order. After the last one everything keeps its pace.
export function pacing(drawn, plays) {
  const M=[[0,0],...drawn.map((t,i) => [t,plays[i]]).filter(([a,b]) => a!=null&&b!=null)];
  return t => { for (let i=1;i<M.length;i++) if (t<=M[i][0]) { const [a,x]=M[i-1], [b,y]=M[i]; return t===b?y:round(x+(y-x)*(t-a)/(b-a)); } return round(M.at(-1)[1]+t-M.at(-1)[0]); }; }
// A clip on the fighters' skeleton, drawn in its own time, in the time of b (see beat).
export function timed(clip, b) {
  const at=pacing(TIMES.map(k => clip[k]),TIMES.map(k => b[k])), out={ ...clip, keys:clip.keys.map(k => ({ ...k, t:at(k.t) })) }; for (const k of [...TIMES,'glint']) if (clip[k]!=null) out[k]=at(clip[k]); return out; }
