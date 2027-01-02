// The two orcs' clips: for each weapon three swings, a block, two parries, and the fighters' own reactions with its stance put in. Same format, bones and tools as the
// other small enemies' (small-enemy-moves.js); the clips get orcclub_ or orcaxe_ in front. The club is swung with both hands, the small axe with one.
import { CLASSES } from '../../../definitions/weapon-classes.js';
import { G, MOVE_SETS, walkPose, runPose, curve, prepare, addMomentum } from '../../../definitions/moves.js';
import { NUMBERS } from '../../../definitions/numbers.js';
import { swing } from '../../../engines/small-enemies/key-poses.js';
import { enlist, wield } from '../../../engines/small-enemies/small-enemy-moves.js';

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
{ const { guard, block:hold }=CLASSES.club.rest;
  // He jumps, with the club far behind his head, and both land together.
  const flatten=[ {}, { t:.11, e:[.6,-.8,0] },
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
  // The first two blows are those of every club, with his hands further apart on the shaft.
  const attacks=wield('orcclub','orcclub',NUMBERS.orcclub,{ guard, own:{ slash3:swing('Flatten','He jumps and brings it straight down',[.64,.74,null,1.18,1.52],flatten,'parryL',{ heavy:true }) }, hand:k => k.hs?{ ...k, hs:k.g?.[0]<-.28?.17:Math.max(k.hs,.20) }:k, fr:FR, fl:FL }); // but closer together where they go back over his left side, or the left one comes too near his neck
  addMomentum('axe',attacks,{ curve, prepare }); enlist('orcclub',{ ...defence(guard,hold), ...attacks },{ guard, hold, patch:moods(.84,1.02) });
  gait('orcclub','Wooden club',guard,hold,attacks,{ g:[.33,1.02,.18], d:[.18,.66,-.73], e:[0,.74,.67], swing:0 },{ g:[.33,1.00,.22], d:[.20,.72,-.67], e:[0,.68,.73], swing:0 }); }

// ---------- the small axe: the chops of every axe with one hand, and a leap of his own ----------
{ const one=(x, y, z) => ({ lw:0, l:[x,y,z], hs:.17 }), guard={ p:[0,-.09,0], c:[7,-16,0], g:[.35,.62,.22], d:[-.04,.50,.86], e:[0,-.86,.50], ...one(-.34,.66,.20) }, hold={ p:[0,-.12,-.04], c:[4,-4,0], g:[.17,1.00,.44], d:[-.44,.89,.12], e:[.1,-.09,.99], ...one(-.06,1.27,.40) };
  // A low crouch, then he leaps at you with the axe high over his head.
  const leap=[ {},
    { t:.12, root:0, p:[.03,-.18,-.03], c:[6,-46,8], g:[.46,1.28,.00], d:[.62,.70,-.36], e:[.5,-.05,-.86], ...one(-.24,1.08,.42), fr:[.14,0,-.17], fl:[-.17,0,.17] },
    { t:.24, root:.02, p:[.03,-.23,-.05], c:[8,-46,7], g:[.38,1.36,-.10], d:[.36,.62,-.70], e:[.8,.2,.56], ...one(-.18,1.10,.46), fr:[.14,.02,-.10], fl:[-.17,0,.17] },
    { t:.345, root:.14, p:[.02,.05,-.02], c:[-13,-36,6], g:[.31,1.62,-.08], d:[.16,.36,-.92], e:[.1,.93,.36], ...one(-.22,1.30,.44), fr:[.15,.27,.40], fl:[-.17,.10,.12] },
    { t:.455, root:.48, p:[0,.02,.03], c:[4,-12,0], g:[.22,1.52,.40], d:[.10,.84,.53], e:[0,-.53,.84], ...one(-.42,1.24,.16), fr:[.14,.12,.78], fl:[-.17,.18,.40] },
    { t:.52, root:.70, p:[0,-.19,.05], c:[19,6,-3], g:[.08,1.10,.58], d:[.04,.12,.99], e:[0,-.99,.12], ...one(-.48,1.12,-.04), fr:[.14,0,.92], fl:[-.17,.06,.50] },
    { t:.57, root:.74, c:[33,16,-6], g:[0,.82,.56], d:[-.08,-.50,.86], e:[0,-.86,-.50], ...one(-.48,1.02,-.16) },
    { t:.62, root:.74, p:[0,-.29,.04], c:[39,21,-8], g:[-.06,.66,.46], d:[-.14,-.62,.77], e:[0,-.78,-.62], ...one(-.46,.92,-.22), fr:[.14,0,.92], fl:[-.17,.05,.54] },
    { t:.70, root:.74, p:[0,-.30,.04], c:[41,24,-8], g:[-.10,.62,.42], d:[-.22,-.66,.72], e:[-.1,-.72,-.68], ...one(-.45,.90,-.23) },
    { t:.98, root:.74, p:[0,-.27,.03], c:[36,22,-7], g:[-.09,.66,.43], d:[-.20,-.60,.77], e:[-.1,-.77,-.62], ...one(-.43,.92,-.18), fr:[.14,0,.92], fl:[-.17,.05,.54] }, at(guard,1.40,.74) ];
  // The blows of every axe, with one hand: the free fist goes along with the chest and swings back as he turns into the blow.
  const D=Math.PI/180, fist=k => { if (!k.g) return k; if (!k.c||!k.p) return { ...k, lw:0, hs:.17 }; const a=k.c[0]*D, b=k.c[1]*D, r=[Math.cos(b),0,Math.sin(b)], u=[-Math.sin(b)*Math.sin(a),Math.cos(a),Math.cos(b)*Math.sin(a)], f=[-Math.sin(b)*Math.cos(a),-Math.sin(a),Math.cos(b)*Math.cos(a)];
    return { ...k, lw:0, hs:.17, l:r.map((v,i) => k.p[i]+(i===1?.70:0)-.36*v+.34*u[i]+.28*f[i]) }; };
  const attacks=wield('orcaxe','smallaxe',NUMBERS.orcaxe,{ guard, own:{ slash3:swing('Leaping chop','He leaps and chops straight down',[.52,.62,null,1.04,1.40],leap,'parryL',{ heavy:true }) }, hand:k => k.lw===0?k:fist(k), fr:FR, fl:FL });
  for (const id in attacks) prepare(attacks[id]);
  enlist('orcaxe',{ ...defence(guard,hold), ...attacks },{ guard, hold, patch:moods(.64,1.04) });
  gait('orcaxe','Small axe',guard,hold,attacks,{ g:[.38,.74,.06], d:[.10,-.30,.95], e:[0,-.95,-.30], swing:.10 },{ g:[.38,.92,.08], d:[.14,.28,.95], e:[0,-.95,.28], swing:.16 }); }
