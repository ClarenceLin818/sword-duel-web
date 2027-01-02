// The Scout's clips with his stick: three swings, a block with the stick held across, parries, and the fighters' own reactions with his stance put in.
// Same format, bones and tools as the fighters' weapons in moves.js; the clips get stick_ in front. He has no other attacks, so there are none here.
import { BASICS, G, HOLD, REACT, FINISH, EXTRA, MOVE_SETS, walkPose, runPose, curve, prepare, hurt, addMomentum, mobility, TUCK } from '../../../definitions/moves.js';
import { NUMBERS } from '../../../definitions/numbers.js';
import { behind } from '../../../rules/backstab.js';
import { CLASSES, VARIANTS, beat, blowsWith, timed } from '../../../definitions/weapon-classes.js';

export const free={ lw:1, l:[-.1,1.1,.42] }, FR=[.13,0,.20], FL=[-.15,0,-.20];
// Ready like a batter: the stick up beside the right shoulder. The block holds it across the body with the hands far apart.
export const guard=CLASSES.stick.rest.guard;
export const hold=CLASSES.stick.rest.block;
export const at=(pose, t, root) => ({ t, root, ...pose, ...free, fr:[FR[0],0,FR[2]+root], fl:[FL[0],0,FL[2]+root] });
const ready=(t, root) => at(guard,t,root), held=(t, root) => at(hold,t,root);
export const from=(keys, t) => { const k=keys.find(x => x.t===t); return { ...k, t:0, root:0, fr:[k.fr[0],k.fr[1],k.fr[2]-k.root], fl:[k.fl[0],k.fl[1],k.fl[2]-k.root] }; };
export const swing=(name, cut, [hit,end,chain,guardAt,total], keys, side, more) => ({ name, cut, hit, end, chain, guard:guardAt, total, side, next:null, ...more, keys });

// The combo of somebody with a weapon of a class (weapon-classes.js): the players' own clips with his stance put in at both ends, in the time of his variant. who: his entry in numbers.js.
// own: the moves that have a shape of their own, as { slash2:swing(…) } drawn in any time; the pose they begin with is put in here. hand: changes every key, for somebody who holds the weapon with one hand.
export const wield=(type, variant, who, { guard, own={}, hand=k => k, fr=FR, fl=FL }) => { const out={}, C=BASICS[VARIANTS[variant].of]; let was=null;
  for (const mv of ['slash1','slash2','slash3']) { const { glint, ...m }=own[mv]||C[mv], end=m.keys.at(-1), root=end.root;
    const keys=m.keys.slice(1,-1).filter((k,i) => own[mv]||was||i||!C.thrust).map(k => hand({ ...k })); // for a player's weapon without the key that his first blow shares with his charged one
    const first=was?from(was.keys,was.chain):{ t:0, root:0, ...free, ...guard, fr, fl }, last={ t:m.total, root, ...free, ...guard, fr:[fr[0],0,fr[2]+root], fl:[fl[0],0,fl[2]+root] };
    was={ ...m, keys:[first,...keys,last] }; out[mv]={ ...timed(was,beat(variant,mv,who)), side:beat(variant,mv).side, next:mv==='slash3'?null:`${type}_slash${+mv.at(-1)+1}` }; }
  return out; };

// The same for somebody whose blows are all drawn for him, because he moves unlike everybody else with such a weapon: they keep their shape and get the time of the class's moves. falls: the last one ends in a way of his own, so after the blow it keeps its pace.
export const attuned=(type, variant, who, attacks, falls) => Object.fromEntries(blowsWith(variant).map((move,i,all) => { const mv='slash'+(i+1), m=attacks[mv], b=beat(variant,move,who), last=i===all.length-1; return [mv,{ ...(falls&&last?timed({ ...m, guard:null, total:null },{ hit:b.hit, end:b.end }):timed(m,b)), ...(falls&&last&&{ guard:+(m.guard+b.end-m.end).toFixed(4), total:+(m.total+b.end-m.end).toFixed(4) }), move, side:b.side, next:last?null:`${type}_slash${i+2}` }]; }));

// ---------- the blows of every blunt weapon, drawn for the Scout's stick ----------
const swat=[ ready(0,0),
  { t:.15, root:0, p:[.03,-.10,-.06], c:[1,-30,2], g:[.29,1.17,.18], d:[.22,.90,-.40], e:[0,.40,.91], ...free, hs:.17 },
  { t:.30, root:0, p:[.04,-.12,-.09], c:[-3,-46,4], g:[.37,1.34,.00], d:[.34,.66,-.67], e:[0,.67,.72], hs:.17, fr:[.13,.05,.24], fl:[-.15,0,-.20] },
  { t:.37, root:.07, p:[.04,-.11,-.08], c:[-4,-48,4], g:[.38,1.36,-.02], d:[.38,.58,-.72], e:[0,.75,.62], fr:[.14,.10,.40], fl:[-.15,0,-.20] },
  { t:.42, root:.30, c:[4,-16,0], g:[.27,1.31,.33], d:[.26,.74,.62], e:[-.3,-.5,.8] },
  { t:.45, root:.42, p:[0,-.15,.04], c:[10,8,-3], g:[.10,1.12,.54], d:[.30,.14,.94], e:[-.75,-.6,.3], fr:[.13,0,.65], fl:[-.15,.07,.08] },
  { t:.49, root:.45, c:[14,26,-5], g:[-.08,1.03,.52], d:[-.24,-.08,.97], e:[-.8,-.55,-.24] },
  { t:.55, root:.45, p:[-.02,-.17,.05], c:[15,38,-6], g:[-.25,.90,.30], d:[-.84,-.30,.45], e:[-.42,-.3,-.85], fr:[.13,0,.65], fl:[-.15,.07,.12] },
  { t:.62, root:.45, p:[-.02,-.17,.05], c:[14,40,-6], g:[-.26,.92,.27], d:[-.90,-.24,.34], e:[-.3,-.3,-.9], fr:[.13,0,.65], fl:[-.15,.07,.12], ...free, hs:.17 },
  { t:.76, root:.45, c:[13,37,-5], g:[-.25,.92,.28], d:[-.88,-.22,.42], e:[-.3,-.4,-.85], fr:[.13,0,.65], fl:[-.15,.07,.12] },
  ready(1.10,.45) ];
const backhand=[ from(swat,.62),
  { t:.13, root:.02, p:[-.03,-.13,.02], c:[8,52,-4], g:[-.31,1.02,.16], d:[-.86,.06,-.50], e:[-.5,.1,.86], hs:.17, fl:[-.17,.08,-.2] },
  { t:.24, root:.08, p:[-.03,-.12,.02], c:[5,58,-3], g:[-.32,1.08,.12], d:[-.74,.14,-.66], e:[-.66,0,.74], fr:[.13,0,.20], fl:[-.17,.09,.08] },
  { t:.31, root:.25, c:[8,28,0], g:[-.2,1.14,.40], d:[-.74,.10,.67], e:[.67,0,.74] },
  { t:.35, root:.29, p:[0,-.14,.05], c:[8,6,0], g:[0,1.10,.53], d:[-.12,.10,.98], e:[1,0,.1], fr:[.13,0,.20], fl:[-.16,0,.44] },
  { t:.39, root:.30, c:[7,-16,2], g:[.24,1.14,.44], d:[.62,.18,.76], e:[.76,0,-.62] },
  { t:.45, root:.30, p:[.02,-.12,.03], c:[4,-32,3], g:[.40,1.19,.26], d:[.92,.34,.16], e:[.2,0,-.98], fr:[.13,0,.20], fl:[-.16,0,.44] },
  { t:.52, root:.30, p:[.02,-.11,.03], c:[3,-34,3], g:[.41,1.21,.22], d:[.90,.44,.02], e:[.1,0,-1], fr:[.13,0,.20], fl:[-.16,0,.44], ...free, hs:.17 },
  { t:.66, root:.30, c:[3,-32,3], g:[.40,1.19,.24], d:[.88,.46,.06], e:[.1,0,-1], fr:[.13,0,.20], fl:[-.16,0,.44] },
  { t:.84, fr:[.13,.05,.38], fl:[-.16,0,.36] },
  ready(1.00,.30) ];
// He goes up on his toes with the stick far behind his head, and bonks.
const bonk=[ from(backhand,.52),
  { t:.18, root:0, p:[0,-.10,0], c:[-3,-18,1], g:[.19,1.44,.30], d:[.42,.82,-.38], e:[0,.4,.9], hs:.17, fr:[.13,.04,-.06], fl:[-.16,0,.14] },
  { t:.36, root:.03, p:[0,-.01,-.05], c:[-9,-3,0], g:[.03,1.54,.22], d:[.02,.42,-.91], e:[0,.91,.42], fr:[.14,.12,.10], fl:[-.16,0,.14] },
  { t:.46, root:.08, p:[0,.01,-.05], c:[-12,-2,0], g:[.02,1.55,.17], d:[.01,.28,-.96], e:[0,.96,.28], fr:[.14,.19,.26], fl:[-.16,0,.14] },
  { t:.52, root:.36, c:[2,2,0], g:[.02,1.50,.47], d:[0,.88,.48], e:[0,-.48,.88], fr:[.13,.06,.58] },
  { t:.55, root:.48, p:[0,-.17,.04], c:[14,6,0], g:[0,1.12,.56], d:[0,.24,.97], e:[0,-.97,.24], fr:[.13,0,.72], fl:[-.16,.08,.18] },
  { t:.60, root:.52, c:[28,8,0], g:[0,.90,.58], d:[0,-.48,.88], e:[0,-.88,-.48] },
  { t:.65, root:.52, p:[0,-.24,.03], c:[33,8,0], g:[0,.81,.50], d:[0,-.70,.71], e:[0,-.71,-.70], fr:[.13,0,.72], fl:[-.16,.08,.22] },
  { t:.74, root:.52, p:[0,-.22,.03], c:[29,8,0], g:[0,.85,.50], d:[0,-.56,.83], e:[0,-.83,-.56] }, // it bounces off the floor
  { t:.98, root:.52, p:[0,-.22,.03], c:[28,8,0], g:[0,.83,.50], d:[0,-.62,.78], e:[0,-.78,-.62], fr:[.13,0,.72], fl:[-.16,.08,.22], ...free, hs:.17 },
  ready(1.40,.52) ];
const drawn={
  slash1:swing('Swat','High right to low left',[.45,.55,.62,.76,1.10],swat,'parryL'),
  slash2:swing('Backhand','Level, left to right',[.35,.45,.52,.66,1.00],backhand,'parryR'),
  slash3:swing('Bonk','Straight down from overhead',[.55,.65,null,1.10,1.40],bonk,'parryL',{ heavy:true }) };
for (const id of ['stick','club','hoe','log','hammer']) BASICS[id]=Object.fromEntries(Object.entries(drawn).map(([k,m]) => [k,timed(m,CLASSES[id].moves[k])]));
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
const same=(a, b) => a&&b&&a.every((v,i) => v===b[i]);
export const refit=(clip, id, guard, hold, patch) => ({ ...clip, keys:clip.keys.map(k => { const n={ ...k }, own=same(k.g,G.g)&&same(k.d,G.d)?guard:same(k.g,HOLD.g)&&same(k.d,HOLD.d)?hold:null;
  if (own) for (const c in own) if (c!=='c'||same(k.c,own===guard?G.c:HOLD.c)) n[c]=own[c]; if ('g' in n&&!own||'lw' in n&&!own) n.hs=guard.hs; return Object.assign(n,patch[id]?.[k.t]); }) });
const poseOf=c => t => { const o={}; for (const k in c.ch) o[k]=Array.isArray(c.ch[k][0][0])?c.ch[k].map(a => curve(a,t)):curve(c.ch[k],t); return o; };
export const ASIDE=1.6; // metres a mob goes when he steps aside
// The fighters' dash in all directions, over that distance and with the mob's own stance. own: where a hand with a shield or a second weapon is, which goes along with the body.
const steps=guard => { const own=['l','ld','le','lw'].filter(c => c in guard), out={}; for (const [id,c] of Object.entries(mobility(guard,TUCK,ASIDE))) if (id.startsWith('dash')) out[id]={ ...c, name:'Step aside', keys:c.keys.map(k => { const n={ ...k }; for (const o of own) n[o]=o==='l'?guard.l.map((v,i) => v+k.g[i]-guard.g[i]):guard[o]; return n; }) }; return out; };
// Turns a set of clips into those of a weapon called type: the fighters' reactions and endings with its stance, unless it has its own, and all the ways of being hit.
export const enlist=(type, clips, { guard, hold, patch={} }) => {
  for (const set of [REACT,FINISH]) for (const id in set) if (!(id in clips)) clips[id]=refit(set[id],id,guard,hold,patch);
  for (const id of ['parryL','parryR']) if (clips[id]) { prepare(clips[id]); clips[id]=hurt.giveWay(clips[id],poseOf(clips[id])); }
  Object.assign(clips,steps(guard),hurt.hurtMoves(guard,.89));
  for (const id in clips) { prepare(clips[id]); EXTRA[type+'_'+id]=clips[id]; }
  for (const by of ['sword','axe','spear']) { const strike=EXTRA[(by==='sword'?'':by+'_')+'critical'], plain=clips[hurt.JOINED[by].clip], c=hurt.joinedClip(by,strike,poseOf(strike),plain,poseOf(plain)); prepare(c); EXTRA[type+'_struck_'+by]=c; }
  MOVE_SETS[type]??={ guard }; behind(type); };
enlist('stick',{ ...clips, ...attacks },{ guard, hold, patch });

// Between fights he marches with the stick on his shoulder. relax goes from 0 (guard) to 1, as for the other weapons.
const mix=(a, b, k) => a.map((v,i) => v+(b[i]-v)*k), carry={ d:[.16,.60,-.78], e:[0,.79,.61] };
const walk=(phase, vr, vf, relax=1) => { const q=walkPose(phase,vr,vf,relax), s=Math.cos(2*Math.PI*(phase-.05))*Math.max(-1,Math.min(1,vf/1.1));
  q.p[1]+=(guard.p[1]-G.p[1])*(1-relax); q.c=q.c.map((v,i) => v+(guard.c[i]-G.c[i])*(1-relax)); q.g=mix(guard.g,[.31,1.00+.012*s,.17],relax); q.d=mix(guard.d,carry.d,relax); q.e=mix(guard.e,carry.e,relax); q.hs=guard.hs; return q; };
const run=(phase, vr, vf) => { const q=runPose(phase,vr,vf); return Object.assign(q,{ g:[.31,.98,.22], d:[.18,.70,-.69], e:[0,.70,.71], hs:guard.hs }); };
MOVE_SETS.stick={ name:'Stick', fits:['stick'], guard, hold, attacks, walkPose:walk, runPose:run, sprintPose:run };
