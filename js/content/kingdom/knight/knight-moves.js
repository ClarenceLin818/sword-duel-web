// The Knight's clips with a sword in his right hand and a shield in his left: two cuts and a thrust, a block and two parries with the shield, and the fighters' own
// reactions with his stance put in. Same format, bones and tools as the other small enemies' (small-enemy-moves.js); the clips get knight_ in front.
// The shield is held like the Sergeant's second stick: the left hand is at l, ld is up along the shield and le is where its front points.
import { REACT, FINISH, MOVE_SETS, walkPose, runPose, G, prepare } from '../../../definitions/moves.js';
import { NUMBERS } from '../../../definitions/numbers.js';
import { swing } from '../../../engines/small-enemies/key-poses.js';
import { enlist, refit, wield } from '../../../engines/small-enemies/small-enemy-moves.js';

const mix=(a, b, k) => a.map((v,i) => v+(b[i]-v)*k), unit=v => { const l=Math.hypot(...v)||1; return v.map(x => x/l); }, dot=(a, b) => a.reduce((s,v,i) => s+v*b[i],0), clamp=x => Math.min(1,Math.max(0,x));
// His chest's own directions for a turn c: right, up and forward.
const axes=c => { const a=c[0]*Math.PI/180, b=c[1]*Math.PI/180; return [[Math.cos(b),0,Math.sin(b)],[-Math.sin(b)*Math.sin(a),Math.cos(a),Math.cos(b)*Math.sin(a)],[-Math.sin(b)*Math.cos(a),-Math.sin(a),Math.cos(b)*Math.cos(a)]]; };
const add=(...vs) => vs.reduce((s,[v,k]) => s.map((x,i) => x+v[i]*k),[0,0,0]), hip=q => [q.p[0],q.p[1]+.70,q.p[2]];
// Where the shield points when a pose doesn't say: away from his body, to the side on which the hand is. Once he lies down it lies flat, with its front up.
export const shieldOf=q => { const [r,u,f]=axes(q.c), o=q.l.map((v,i) => v-hip(q)[i]), side=dot(o,r), ahead=dot(o,f), flat=clamp((Math.abs(q.c[0])-40)/30); const le=unit(mix(unit(add([r,side-.20],[f,Math.max(0,ahead)+.25])),[0,1,0],flat)); return { ld:unit(add([u,1],[le,-dot(u,le)])), le }; };
// A key of the fighters' clips: the left hand comes off the sword and takes the shield along.
const free=k => { if (!k.g||!k.c||!k.p||k.ld) return k; const [r,u,f]=axes(k.c), l=k.lw===0&&k.l?k.l:add([hip(k),1],[r,-.30],[u,.36],[f,.30]), q={ ...k, lw:0, hs:.17, l }; return { ...q, ...shieldOf(q) }; };
const S=(l, ld, le) => ({ lw:0, hs:.17, l, ld, le });

// Ready: the shield in front of his left side, the sword drawn back beside his right hip with its point at the enemy.
export const guard={ p:[0,-.09,0], c:[6,-20,0], g:[.38,.62,.14], d:[-.06,.50,.86], e:[0,-.86,.50], ...S([-.13,1.04,.47],[-.04,.99,.08],[-.10,-.08,.99]) };
// The block: he ducks behind the shield and looks over its edge.
export const hold={ p:[0,-.14,-.04], c:[8,-10,0], g:[.40,.72,.02], d:[-.02,.70,.71], e:[0,-.71,.70], ...S([.00,1.08,.50],[-.02,.99,.10],[.02,-.10,.99]) };
const FR=[.14,0,.20], FL=[-.16,0,-.20], at=(pose, t, root, more) => ({ t, root, ...pose, fr:[FR[0],0,FR[2]+root], fl:[FL[0],0,FL[2]+root], ...more });
const L=(x, y, z) => ({ lw:0, hs:.17, l:[x,y,z] }); // only where the hand is: the shield finds its own way

// ---------- the combo: the cuts of every sword, with one hand, and in place of the third a thrust past the shield ----------
// He gathers himself behind the shield with the sword drawn far back, then the shield goes aside and the whole body goes in behind the point.
const stab=[ {},
  { t:.13, root:.01, p:[.02,-.16,-.04], c:[6,-50,4], g:[.46,1.16,-.06], d:[.40,.36,.84], e:[.2,-.93,.3], ...L(-.08,1.10,.49), fr:[.14,0,-.17], fl:[-.17,0,.17] },
  { t:.27, root:.02, p:[.02,-.20,-.10], c:[6,-62,3], g:[.42,1.15,-.27], d:[.02,.05,1], e:[0,-1,.05], ...L(-.02,1.12,.48), fr:[.14,.03,-.14], fl:[-.17,0,.17] },
  { t:.39, root:.10, p:[.02,-.20,-.10], c:[5,-66,3], g:[.41,1.15,-.31], d:[-.01,.04,1], e:[0,-1,.04], ...L(-.02,1.12,.48), fr:[.15,.12,.28], fl:[-.17,0,.17] },
  { t:.46, root:.40, p:[.01,-.19,.00], c:[10,-22,1], g:[.30,1.16,.26], d:[-.05,.03,1], e:[0,-1,.03], ...L(-.28,1.08,.36), fr:[.14,.07,.74], fl:[-.17,.02,.18] },
  { t:.52, root:.66, p:[0,-.24,.09], c:[17,30,-3], g:[.10,1.16,.72], d:[-.03,.00,1], e:[0,-1,0], ...L(-.46,1.00,.08), fr:[.14,0,.98], fl:[-.17,.05,.24] },
  { t:.57, root:.72, p:[0,-.27,.11], c:[19,42,-4], g:[.05,1.15,.79], d:[-.02,-.01,1], e:[0,-1,-.01], ...L(-.50,.97,-.06), fr:[.14,0,.98], fl:[-.17,.07,.28] },
  { t:.63, root:.73, p:[0,-.27,.11], c:[19,45,-4], g:[.04,1.14,.79], d:[-.02,-.02,1], e:[0,-1,-.02], ...L(-.50,.96,-.10), fr:[.14,0,.98], fl:[-.17,.07,.28] },
  { t:.84, root:.73, p:[0,-.26,.09], c:[17,38,-3], g:[.09,1.10,.70], d:[-.03,.03,1], e:[0,-1,.03], ...L(-.48,.97,-.02), fr:[.14,0,.98], fl:[-.17,.06,.28] },
  { t:1.06, root:.73, p:[0,-.20,.03], c:[12,8,-1], g:[.30,1.02,.36], d:[-.02,.24,.97], e:[0,-.97,.24], ...L(-.30,1.00,.32), fr:[.14,0,.98], fl:[-.17,.05,.42] }, at(guard,1.36,.73) ];
export const attacks=wield('knight','armingsword',NUMBERS.knight,{ guard, own:{ slash3:swing('Thrust','Straight ahead, past the shield',[.52,.62,null,1.02,1.36],stab,'parryL',{ heavy:true }) }, hand:free, fr:FR, fl:FL });

// ---------- block and parry, all with the shield ----------
const behindIt=(t, root, dp, dc, l, more) => at({ ...hold, p:add([hold.p,1],[dp,1]), c:add([hold.c,1],[dc,1]), g:add([hold.g,1],[dp,1]), l }, t, root, more), still={ fr:FR, fl:FL }, step={ fr:[FR[0],0,.30], fl:FL };
const bash=(name, l0, l1, to0, to1, yaw) => ({ name, total:.34, act:.06, keys:[ at({ ...hold, c:[6,-10-yaw*.2,0], l:l0, le:to0 },0,0), at({ ...hold, c:[6,-10-yaw*.3,0], l:l0, le:to0 },.06,0),
  at({ ...hold, p:[0,-.15,.05], c:[9,-10+yaw,0], l:l1, le:to1 },.12,.06,step), at({ ...hold, p:[0,-.15,.05], c:[9,-10+yaw*1.12,0], l:add([l1,1],[[l1[0]-l0[0],0,0],.08]), le:to1 },.20,.07,step), at(hold,.34,.05) ] });
const clips={ ...attacks,
  block:{ name:'Block, raise', total:.08, keys:[ at(guard,0,0), at(hold,.08,0) ] }, lower:{ name:'Block, lower', total:.15, keys:[ at(hold,0,0), at(guard,.15,0) ] },
  jolt:{ name:'Block, take a hit', total:.30, keys:[ at(hold,0,0), behindIt(.03,-.05,[0,-.05,-.06],[-7,-2,0],[.00,1.05,.38],still), behindIt(.13,-.14,[0,-.07,-.04],[-3,-1,0],[.00,1.04,.42],still), at(hold,.30,-.15) ] },
  joltH:{ name:'Block, take a jump attack', total:.30, keys:[ behindIt(0,-.04,[0,-.12,-.06],[6,0,0],[.00,1.06,.42],{ fr:FR, fl:[FL[0],0,-.24] }), behindIt(.10,-.12,[0,-.20,-.05],[12,0,0],[.00,.96,.44],{ fr:[FR[0],0,.14], fl:[FL[0],.02,-.34] }), behindIt(.18,-.15,[0,-.16,-.04],[8,0,0],[.00,1.00,.45],{ fr:[FR[0],0,.07], fl:[FL[0],0,-.35] }), at(hold,.30,-.15) ] },
  parryL:bash('Parry to the left',[.06,1.14,.46],[-.32,1.18,.52],[.20,-.10,.97],[-.62,.02,.78],-24), parryR:bash('Parry to the right',[-.12,1.14,.46],[.20,1.18,.54],[-.20,-.10,.97],[.50,.02,.86],26) };

// On one knee he leans on his sword. When he has won he salutes with it.
const low=(x, y, z) => ({ lw:0, l:[x,y,z] }), patch={ recoilL:{ .09:low(-.42,.92,.10), .20:low(-.46,.80,-.10), .34:low(-.46,.80,-.08), .52:low(-.40,.86,.10) }, stagger:{ .38:{ g:[.44,.90,.34], d:[.40,-.62,.67] }, .48:{ g:[.31,.80,.42], d:[.10,-.92,.36] }, .76:{ g:[.31,.81,.42], d:[.10,-.92,.36] }, 1.06:{ g:[.31,.80,.42], d:[.10,-.92,.36] }, 1.28:{ g:[.30,.94,.30], d:[.02,.20,.98] } },
  victory:{ .30:{ c:[0,-6,0], g:[.24,1.10,.36], d:[.06,.98,.10], e:[-1,0,0], l:[-.34,.86,.18], look:0 }, .46:{ g:[.13,1.20,.40], d:[0,1,.02], e:[-1,0,0] }, .64:{ c:[-2,-6,0], g:[.12,1.21,.40], d:[0,1,.02], e:[-1,0,0], l:[-.35,.85,.16], look:-4 }, .90:{ c:[-2,-6,0], g:[.12,1.21,.40], d:[0,1,.02], e:[-1,0,0], l:[-.35,.85,.16], look:-4 } } };
const own=c => ({ ...c, keys:c.keys.map(free) });
for (const set of [REACT,FINISH]) for (const id in set) clips[id]=own(refit(set[id],id,guard,hold,patch));
for (const id in attacks) { attacks[id].keys=attacks[id].keys.map(free); prepare(attacks[id]); }
MOVE_SETS.knight={ guard, off:shieldOf }; enlist('knight',clips,{ guard, hold });

// Between fights he marches with the sword against his shoulder and the shield at his side. relax goes from 0 (guard) to 1.
const SIDE={ l:[-.36,.84,.08], ld:[.04,1,.06], le:[-.97,.04,.22] }, MARCH={ g:[.35,.88,.17], d:[.06,.97,-.22], e:[0,.22,.97] };
const walk=(phase, vr, vf, relax=1) => { const q=walkPose(phase,vr,vf,relax), s=Math.cos(2*Math.PI*(phase-.05))*Math.max(-1,Math.min(1,vf/1.1)), sway=(v, k) => [v[0],v[1]+.012*Math.abs(s),v[2]+k*s];
  q.p[1]+=(guard.p[1]-G.p[1])*(1-relax); q.c=q.c.map((v,i) => v+(guard.c[i]-G.c[i])*(1-relax)); const to={ ...MARCH, ...SIDE, g:sway(MARCH.g,.025), l:sway(SIDE.l,-.07) }; for (const c in to) q[c]=mix(guard[c],to[c],relax); q.lw=0; q.hs=.17; return q; };
const run=(phase, vr, vf) => { const q=runPose(phase,vr,vf), s=Math.cos(2*Math.PI*phase)*Math.max(-1,Math.min(1,vf/5)); return Object.assign(q,{ g:[.38,.94,.08+.12*s], d:[.10,.50,.86], e:[0,-.86,.50], ...S([-.27,1.02,.34-.05*s],[-.04,.98,.18],[-.55,-.14,.82]) }); };
MOVE_SETS.knight={ name:'Sword and shield', fits:['knight'], guard, hold, off:shieldOf, attacks, walkPose:walk, runPose:run, sprintPose:run };
