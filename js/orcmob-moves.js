// The two orcs' clips: for each weapon three swings, a block, two parries, and the fighters' own reactions with its stance put in. Same format, bones and tools as the
// Scout's (scout-moves.js); the clips get orcclub_ or orcaxe_ in front. The club is swung with both hands, the small axe with one.
import { G, MOVE_SETS, walkPose, runPose, curve, prepare, addMomentum } from './moves.js';
import { swing, enlist } from './scout-moves.js';

const two={ lw:1, l:[-.1,1.1,.42] }, FR=[.14,0,.20], FL=[-.16,0,-.20];
export const at=(pose, t, root, more) => ({ t, root, ...two, ...pose, fr:[FR[0],0,FR[2]+root], fl:[FL[0],0,FL[2]+root], ...more });
export const from=(keys, t) => { const k=keys.find(x => x.t===t); return { ...two, ...k, t:0, root:0, fr:[k.fr[0],k.fr[1],k.fr[2]-k.root], fl:[k.fl[0],k.fl[1],k.fl[2]-k.root] }; };
const mix=(a, b, k) => a.map((v,i) => v+(b[i]-v)*k), unit=v => { const l=Math.hypot(...v); return v.map(x => x/l); };

// ---------- block and parry, made the same way out of the pose in which each of them blocks ----------
// k: from 1, all the way to his left, to -1, to his right. The weapon goes along with the chest and tips over to that side.
const swept=(hold, k) => { const a=30*k*Math.PI/180, c=Math.cos(a), s=Math.sin(a), tip=v => [v[0]*c-v[1]*s,v[1]*c+v[0]*s,v[2]], go=v => [v[0]-.20*k,v[1]+.02,v[2]+.05-.03*Math.abs(k)]; return { ...hold, p:[-.02*k,hold.p[1]-.04,.05], c:[8,hold.c[1]+38*k,-3*k], g:go(hold.g), d:tip(hold.d), e:tip(hold.e), ...(hold.l?{ l:go(hold.l) }:{}) }; };
const eased=(hold, dp, dc, dg) => ({ ...hold, p:hold.p.map((v,i) => v+dp[i]), c:hold.c.map((v,i) => v+dc[i]), g:hold.g.map((v,i) => v+dg[i]), ...(hold.l?{ l:hold.l.map((v,i) => v+dg[i]) }:{}) });
export const defence=(guard, hold) => { const parry=(k, name) => ({ name, total:.34, act:.06, keys:[ at(swept(hold,-.12*k),0,0), at(swept(hold,-.18*k),.06,0), at(swept(hold,k),.12,.06,{ fr:[FR[0],0,.30], fl:FL }), at(swept(hold,1.08*k),.20,.07,{ fr:[FR[0],0,.30], fl:FL }), at(hold,.34,.05) ] });
  return { block:{ name:'Block, raise', total:.08, keys:[ at(guard,0,0), at(hold,.08,0) ] }, lower:{ name:'Block, lower', total:.15, keys:[ at(hold,0,0), at(guard,.15,0) ] },
    jolt:{ name:'Block, take a hit', total:.30, keys:[ at(hold,0,0), at(eased(hold,[0,-.05,-.06],[-8,-2,0],[0,0,-.09]),.03,-.05,{ fr:FR, fl:FL }), at(eased(hold,[0,-.07,-.04],[-4,-1,0],[0,-.02,-.05]),.13,-.14,{ fr:FR, fl:FL }), at(hold,.30,-.15) ] },
    joltH:{ name:'Block, take a jump attack', total:.30, keys:[ at(eased(hold,[0,-.14,-.07],[6,0,0],[0,-.05,-.06]),0,-.04,{ fr:FR, fl:[FL[0],0,-.24] }), at(eased(hold,[0,-.21,-.05],[12,0,0],[0,-.14,-.04]),.10,-.12,{ fr:[FR[0],0,.14], fl:[FL[0],.02,-.34] }), at(eased(hold,[0,-.17,-.04],[8,0,0],[0,-.10,-.03]),.18,-.15,{ fr:[FR[0],0,.07], fl:[FL[0],0,-.35] }), at(hold,.30,-.15) ] },
    parryL:parry(1,'Parry to the left'), parryR:parry(-1,'Parry to the right') }; };
// On one knee he leans on his weapon; when he has won he lays it on his shoulder. low: how high his hand is while he leans.
const moods=(low, on) => ({ stagger:{ .38:{ g:[.44,low+.10,.34], d:[.40,-.62,.67] }, .48:{ g:[.31,low,.42], d:[.10,-.92,.36] }, .76:{ g:[.31,low+.01,.42], d:[.10,-.92,.36] }, 1.06:{ g:[.31,low,.42], d:[.10,-.92,.36] }, 1.28:{ g:[.28,low+.12,.38], d:[.30,.30,.90] } },
  victory:{ .30:{ g:[.34,.98,.24], d:[.14,.86,-.48], e:[0,.5,.86] }, .46:{ g:[.36,1.02,.20], d:[.12,.72,-.68], e:[0,.68,.73] }, .64:{ g:[.36,on,.15], d:[.16,.72,-.67], e:[0,.67,.72] }, .90:{ g:[.36,on,.15], d:[.16,.70,-.69], e:[0,.69,.70] } } });
// Between fights: carry is how he has the weapon while he strolls, dash while he runs. relax goes from 0 (guard) to 1.
const gait=(type, name, guard, hold, attacks, carry, dash) => {
  const walk=(phase, vr, vf, relax=1) => { const q=walkPose(phase,vr,vf,relax), s=Math.cos(2*Math.PI*(phase-.05))*Math.max(-1,Math.min(1,vf/1.1)), sway=[0,.012*s,carry.swing*s]; q.p[1]+=(guard.p[1]-G.p[1])*(1-relax); q.c=q.c.map((v,i) => v+(guard.c[i]-G.c[i])*(1-relax));
    q.g=mix(guard.g,carry.g.map((v,i) => v+sway[i]),relax); q.d=mix(guard.d,carry.d,relax); q.e=mix(guard.e,carry.e,relax); q.hs=guard.hs; if (guard.lw===0) { q.lw=0; q.l=mix(guard.l,[-.33,.80,.06-.12*s],relax); } return q; };
  const run=(phase, vr, vf) => { const q=runPose(phase,vr,vf), s=Math.cos(2*Math.PI*phase)*Math.max(-1,Math.min(1,vf/5)); return Object.assign(q,{ g:dash.g.map((v,i) => v+(i===2?dash.swing*s:0)), d:dash.d, e:dash.e, hs:guard.hs },guard.lw===0?{ lw:0, l:[-.31,.96,.12-.24*s] }:{}); };
  MOVE_SETS[type]={ name, fits:[type], guard, hold, attacks, walkPose:walk, runPose:run, sprintPose:run }; };
export const joined=(type, attacks) => { attacks.slash1.next=type+'_slash2'; attacks.slash2.next=type+'_slash3'; return attacks; };

// ---------- the wooden club: slow and heavy, thrown round with the whole body ----------
{ const guard={ p:[0,-.09,0], c:[6,-16,0], g:[.20,1.02,.31], d:[.20,.92,-.34], e:[0,.35,.94], hs:.19 }, hold={ p:[0,-.12,-.04], c:[4,-8,0], g:[.13,.92,.42], d:[-.22,.96,.16], e:[-.2,-.2,.96], hs:.20 };
  const clout=[ at(guard,0,0),
    { t:.15, root:0, p:[.03,-.13,-.06], c:[2,-32,3], g:[.27,1.14,.18], d:[.28,.82,-.50], e:[.1,.5,.86], ...two, hs:.20 },
    { t:.34, root:0, p:[.06,-.15,-.13], c:[-4,-64,6], g:[.37,1.28,-.14], d:[.40,.50,-.77], e:[.75,.35,.5], hs:.22 },
    { t:.47, root:.06, p:[.06,-.15,-.13], c:[-7,-76,9], g:[.32,1.28,-.27], d:[-.04,.32,-.95], e:[.99,.0,-.05], hs:.21, fr:[.14,.12,.35], fl:FL },
    { t:.49, d:[.48,.42,-.77], e:[.85,.05,.52] }, { t:.51, d:[.88,.44,-.16], e:[.16,.05,.98] },
    { t:.54, root:.38, c:[6,-24,2], g:[.33,1.17,.36], d:[.80,.32,.50], e:[-.55,-.1,.85] },
    { t:.58, root:.54, p:[0,-.20,.05], c:[15,6,-3], g:[.10,1.08,.55], d:[.12,.08,.99], e:[-.95,-.3,.1], fr:[.14,0,.78], fl:[-.16,.08,.12] },
    { t:.63, root:.58, c:[19,26,-6], g:[-.13,.97,.50], d:[-.50,-.14,.85], e:[-.80,-.4,-.4] },
    { t:.70, root:.58, p:[-.03,-.23,.06], c:[21,50,-9], g:[-.31,.92,.23], d:[-.93,-.22,.27], e:[-.25,-.3,-.92], fl:[-.16,.08,.20] },
    { t:.76, root:.58, p:[-.03,-.23,.06], c:[21,53,-9], g:[-.32,.92,.20], d:[-.95,-.22,.16], e:[-.15,-.25,-.95], fr:[.14,0,.78], fl:[-.16,.08,.20], ...two, hs:.20 },
    { t:.95, root:.58, c:[19,50,-8], g:[-.31,.93,.23], d:[-.94,-.20,.26], e:[-.25,-.25,-.93], fr:[.14,0,.78], fl:[-.16,.08,.20] }, at(guard,1.30,.58) ];
  const back=[ from(clout,.76), { t:.11, e:[0,-1,0] },
    { t:.22, root:.02, p:[-.05,-.20,.02], c:[14,70,-7], g:[-.32,1.00,.06], d:[-.64,.06,-.76], e:[-.76,.1,.64], hs:.20, fl:[-.18,.10,-.12] },
    { t:.35, root:.10, p:[-.05,-.19,.02], c:[10,82,-7], g:[-.31,1.03,-.02], d:[-.12,.12,-.98], e:[-.99,.05,.12], fl:[-.18,.10,.20] },
    { t:.37, d:[-.64,.12,-.76], e:[-.76,.05,.64] }, { t:.39, d:[-.98,.12,-.12], e:[-.12,.1,.98] },
    { t:.43, root:.36, c:[10,32,-1], g:[-.17,1.07,.42], d:[-.76,.12,.64], e:[.64,.1,.76] },
    { t:.47, root:.44, p:[0,-.18,.05], c:[10,4,1], g:[-.02,1.07,.51], d:[-.34,.12,.93], e:[.93,.1,.34], fr:[.14,0,.20], fl:[-.17,0,.60] },
    { t:.52, root:.46, c:[8,-20,3], g:[.17,1.13,.46], d:[.36,.18,.91], e:[.91,.1,-.36] },
    { t:.58, root:.46, p:[.03,-.15,.04], c:[5,-42,5], g:[.36,1.20,.22], d:[.92,.30,.22], e:[.22,.1,-.97], fr:[.14,0,.20], fl:[-.17,0,.60] },
    { t:.65, root:.46, p:[.03,-.14,.04], c:[4,-46,5], g:[.38,1.23,.16], d:[.90,.42,.06], e:[.1,.1,-.99], fr:[.14,0,.20], fl:[-.17,0,.60], ...two, hs:.20 },
    { t:.84, root:.46, c:[4,-43,5], g:[.37,1.21,.19], d:[.88,.44,.10], e:[.1,.1,-.98], fr:[.14,0,.20], fl:[-.17,0,.60] }, { t:1.02, fr:[.14,.05,.42], fl:[-.17,0,.50] }, at(guard,1.20,.46) ];
  // He jumps, with the club far behind his head, and both land together.
  const flatten=[ from(back,.65), { t:.11, e:[.6,-.8,0] },
    { t:.26, root:0, p:[0,-.17,-.03], c:[3,-22,1], g:[.19,1.38,.26], d:[.38,.80,-.46], e:[0,.5,.8], hs:.21, fr:[.14,0,.02], fl:[-.17,0,.14] },
    { t:.42, root:.05, p:[0,-.06,-.05], c:[-10,-30,2], g:[.24,1.46,.10], d:[.10,.28,-.95], e:[0,.96,.28], fr:[.14,.08,.12], fl:[-.17,.02,.14] },
    { t:.53, root:.20, p:[0,.10,-.03], c:[-15,-34,3], g:[.26,1.56,.00], d:[.06,-.10,-.99], e:[0,.99,-.10], fr:[.15,.26,.34], fl:[-.17,.20,.16] },
    { t:.555, g:[.22,1.60,.16], d:[.05,.45,-.89], e:[0,.89,.45] }, { t:.58, d:[.02,.95,-.31], e:[0,.31,.95] },
    { t:.605, root:.50, p:[0,.02,.02], c:[3,2,0], g:[.02,1.45,.49], d:[0,.88,.47], e:[0,-.47,.88], fr:[.14,.10,.68], fl:[-.17,.10,.36] },
    { t:.64, root:.62, p:[0,-.22,.04], c:[20,6,0], g:[0,1.07,.56], d:[0,.20,.98], e:[0,-.98,.20], fr:[.14,0,.84], fl:[-.17,0,.46] },
    { t:.69, root:.66, c:[33,8,0], g:[0,.80,.58], d:[0,-.40,.92], e:[0,-.92,-.40] },
    { t:.74, root:.66, p:[0,-.30,.03], c:[39,8,0], g:[0,.68,.50], d:[0,-.50,.87], e:[0,-.87,-.50], fr:[.14,0,.84], fl:[-.17,0,.46] },
    { t:.80, root:.66, p:[0,-.27,.03], c:[36,8,0], g:[0,.73,.50], d:[0,-.42,.91], e:[0,-.91,-.42] }, // it bounces off the floor
    { t:1.14, root:.66, p:[0,-.27,.03], c:[36,8,0], g:[0,.70,.50], d:[0,-.46,.89], e:[0,-.89,-.46], fr:[.14,0,.84], fl:[-.17,0,.46], ...two, hs:.20 }, at(guard,1.52,.66) ];
  const attacks=joined('orcclub',{ slash1:swing('Clout','High right to low left',[.58,.70,.76,.92,1.30],clout,'parryL'), slash2:swing('Round again','Level, left to right',[.47,.58,.65,.82,1.20],back,'parryR'), slash3:swing('Flatten','He jumps and brings it straight down',[.64,.74,null,1.18,1.52],flatten,'parryL',{ heavy:true }) });
  addMomentum('axe',attacks,{ curve, prepare }); enlist('orcclub',{ ...defence(guard,hold), ...attacks },{ guard, hold, patch:moods(.84,1.02) });
  gait('orcclub','Wooden club',guard,hold,attacks,{ g:[.33,1.02,.18], d:[.18,.66,-.73], e:[0,.74,.67], swing:0 },{ g:[.33,1.00,.22], d:[.20,.72,-.67], e:[0,.68,.73], swing:0 }); }

// ---------- the small axe: quick chops with one hand, the other fist up in front of him ----------
{ const one=(x, y, z) => ({ lw:0, l:[x,y,z], hs:.17 }), guard={ p:[0,-.09,0], c:[7,-16,0], g:[.31,.98,.27], d:[.06,.87,.49], e:[0,-.49,.87], ...one(-.21,1.06,.42) }, hold={ p:[0,-.12,-.04], c:[4,-4,0], g:[.17,1.00,.44], d:[-.44,.89,.12], e:[.1,-.09,.99], ...one(-.06,1.27,.40) };
  const chop=[ at(guard,0,0),
    { t:.10, root:0, p:[.03,-.12,-.05], c:[2,-32,3], g:[.38,1.16,.08], d:[.26,.80,-.54], e:[0,.56,.83], ...one(-.18,1.12,.46) },
    { t:.20, root:0, p:[.05,-.13,-.09], c:[-4,-50,6], g:[.41,1.38,-.10], d:[.36,.60,-.71], e:[.2,.7,.68], ...one(-.15,1.18,.48), fr:[.14,.05,.24], fl:FL },
    { t:.285, root:.08, p:[.05,-.12,-.08], c:[-6,-56,7], g:[.40,1.42,-.17], d:[.24,.44,-.86], e:[.2,.86,.46], ...one(-.15,1.19,.48), fr:[.15,.12,.42], fl:FL },
    { t:.365, root:.28, c:[5,-20,1], g:[.34,1.33,.30], d:[.50,.76,.42], e:[-.3,-.35,.9], ...one(-.34,1.10,.26) },
    { t:.42, root:.44, p:[0,-.17,.05], c:[14,6,-4], g:[.12,1.12,.56], d:[.22,.16,.96], e:[-.6,-.77,.26], ...one(-.44,1.02,.04), fr:[.14,0,.68], fl:[-.16,.06,.06] },
    { t:.46, root:.48, c:[19,26,-8], g:[-.10,.94,.50], d:[-.30,-.26,.92], e:[-.7,-.65,-.4], ...one(-.47,.98,-.10) },
    { t:.51, root:.48, p:[-.03,-.20,.06], c:[21,42,-10], g:[-.28,.80,.26], d:[-.74,-.50,.44], e:[-.5,-.3,-.8], ...one(-.46,.94,-.20), fr:[.14,0,.68], fl:[-.16,.08,.12] },
    { t:.57, root:.48, p:[-.03,-.20,.06], c:[21,48,-10], g:[-.32,.80,.17], d:[-.88,-.42,.20], e:[-.35,-.25,-.9], ...one(-.44,.92,-.24), fr:[.14,0,.68], fl:[-.16,.08,.14] },
    { t:.70, root:.48, c:[19,45,-9], g:[-.30,.82,.21], d:[-.86,-.38,.33], e:[-.4,-.25,-.88], ...one(-.42,.94,-.18), fr:[.14,0,.68], fl:[-.16,.06,.12] }, at(guard,1.05,.48) ];
  const back=[ from(chop,.57),
    { t:.10, root:.02, p:[-.04,-.17,.03], c:[14,58,-7], g:[-.34,.94,.10], d:[-.86,-.04,-.50], e:[-.5,.1,.85], ...one(-.44,.98,-.22), fl:[-.18,.10,-.08] },
    { t:.20, root:.08, p:[-.04,-.16,.03], c:[10,63,-6], g:[-.34,1.05,.05], d:[-.68,.18,-.71], e:[-.71,.1,.69], ...one(-.42,1.02,-.20), fl:[-.18,.12,.10] },
    { t:.28, root:.27, c:[10,28,-1], g:[-.22,1.12,.40], d:[-.80,.12,.58], e:[.58,0,.8], ...one(-.46,1.06,-.06), fl:[-.18,.06,.42] },
    { t:.32, root:.35, p:[0,-.16,.06], c:[10,4,2], g:[.04,1.10,.57], d:[-.10,.10,.99], e:[.99,0,.1], ...one(-.46,1.08,.08), fr:[.14,0,.20], fl:[-.17,0,.54] },
    { t:.36, root:.37, c:[8,-20,5], g:[.32,1.14,.46], d:[.64,.16,.75], e:[.75,0,-.64], ...one(-.42,1.10,.22) },
    { t:.42, root:.37, p:[.03,-.14,.04], c:[5,-39,8], g:[.50,1.20,.20], d:[.96,.26,.02], e:[.02,0,-1], ...one(-.32,1.12,.34), fr:[.14,0,.20], fl:[-.17,0,.54] },
    { t:.48, root:.37, p:[.03,-.13,.03], c:[3,-44,8], g:[.51,1.25,.09], d:[.89,.42,-.18], e:[-.2,0,-.98], ...one(-.28,1.12,.38), fr:[.14,0,.20], fl:[-.17,0,.54] },
    { t:.62, root:.37, c:[4,-40,7], g:[.49,1.21,.13], d:[.87,.48,-.08], e:[-.1,0,-.99], ...one(-.27,1.12,.38), fr:[.14,0,.20], fl:[-.17,0,.54] }, { t:.80, fr:[.14,.05,.40], fl:[-.17,0,.42] }, at(guard,.98,.37) ];
  // A low crouch, then he leaps at you with the axe high over his head.
  const leap=[ from(back,.48),
    { t:.12, root:0, p:[.03,-.18,-.03], c:[6,-46,8], g:[.46,1.28,.00], d:[.62,.70,-.36], e:[.5,-.05,-.86], ...one(-.24,1.08,.42), fr:[.14,0,-.17], fl:[-.17,0,.17] },
    { t:.24, root:.02, p:[.03,-.23,-.05], c:[8,-46,7], g:[.38,1.36,-.10], d:[.36,.62,-.70], e:[.8,.2,.56], ...one(-.18,1.10,.46), fr:[.14,.02,-.10], fl:[-.17,0,.17] },
    { t:.345, root:.14, p:[.02,.05,-.02], c:[-13,-36,6], g:[.31,1.62,-.08], d:[.16,.36,-.92], e:[.1,.93,.36], ...one(-.22,1.30,.44), fr:[.15,.27,.40], fl:[-.17,.10,.12] },
    { t:.455, root:.48, p:[0,.02,.03], c:[4,-12,0], g:[.22,1.52,.40], d:[.10,.84,.53], e:[0,-.53,.84], ...one(-.42,1.24,.16), fr:[.14,.12,.78], fl:[-.17,.18,.40] },
    { t:.52, root:.70, p:[0,-.19,.05], c:[19,6,-3], g:[.08,1.10,.58], d:[.04,.12,.99], e:[0,-.99,.12], ...one(-.48,1.12,-.04), fr:[.14,0,.92], fl:[-.17,.06,.50] },
    { t:.57, root:.74, c:[33,16,-6], g:[0,.82,.56], d:[-.08,-.50,.86], e:[0,-.86,-.50], ...one(-.48,1.02,-.16) },
    { t:.62, root:.74, p:[0,-.29,.04], c:[39,21,-8], g:[-.06,.66,.46], d:[-.14,-.62,.77], e:[0,-.78,-.62], ...one(-.46,.92,-.22), fr:[.14,0,.92], fl:[-.17,.05,.54] },
    { t:.70, root:.74, p:[0,-.30,.04], c:[41,24,-8], g:[-.10,.62,.42], d:[-.22,-.66,.72], e:[-.1,-.72,-.68], ...one(-.45,.90,-.23) },
    { t:.98, root:.74, p:[0,-.27,.03], c:[36,22,-7], g:[-.09,.66,.43], d:[-.20,-.60,.77], e:[-.1,-.77,-.62], ...one(-.43,.92,-.18), fr:[.14,0,.92], fl:[-.17,.05,.54] }, at(guard,1.40,.74) ];
  const attacks=joined('orcaxe',{ slash1:swing('Chop','High right to low left',[.42,.51,.57,.70,1.05],chop,'parryL'), slash2:swing('Backhand','Level, left to right',[.32,.42,.48,.62,.98],back,'parryR'), slash3:swing('Leaping chop','He leaps and chops straight down',[.52,.62,null,1.04,1.40],leap,'parryL',{ heavy:true }) });
  for (const id in attacks) prepare(attacks[id]);
  enlist('orcaxe',{ ...defence(guard,hold), ...attacks },{ guard, hold, patch:moods(.64,1.04) });
  gait('orcaxe','Small axe',guard,hold,attacks,{ g:[.38,.74,.06], d:[.10,-.30,.95], e:[0,-.95,-.30], swing:.10 },{ g:[.38,.92,.08], d:[.14,.28,.95], e:[0,-.95,.28], swing:.16 }); }
