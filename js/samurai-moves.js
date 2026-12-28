// The Samurai's clips with his katana: a cut from the shoulder, a rising cut back and a straight one from overhead, a block and two parries, and the fighters' own reactions with
// his stance put in. Same format, bones and tools as the Scout's (scout-moves.js); the clips get samurai_ in front. While nobody is about, the sword is in its scabbard.
import { G, MOVE_SETS, walkPose, runPose, curve, prepare, addMomentum } from './moves.js';
import { swing, enlist } from './scout-moves.js';
import { at, from, defence, joined } from './orcmob-moves.js';
import { SAYA } from './samurai-armor.js';

const two={ lw:1, l:[-.1,1.1,.42], hs:.18 }, FL=[-.16,0,-.20];
// Ready: the sword upright beside his right shoulder. The block holds it slanting across his chest.
export const guard={ p:[0,-.08,0], c:[3,-22,0], g:[.25,1.17,.25], d:[.12,.97,-.22], e:[0,.22,.97], hs:.18 };
export const hold={ p:[0,-.11,-.03], c:[3,-8,0], g:[.20,1.06,.42], d:[-.70,.70,.14], e:[.1,-.1,.99], hs:.18 };

// ---------- the sword in its scabbard ----------
// Where his hands and the sword are, given his hips and chest. out: how far the sword is drawn, in metres. The hips turn as in solve() in pose.js.
export const sheathed=(q, out=0) => { const a=(q.c[1]*.45+(q.hy||0))*Math.PI/180, b=q.c[0]*.4*Math.PI/180, turn=([x,y,z]) => { const Y=y*Math.cos(b)-z*Math.sin(b), Z=y*Math.sin(b)+z*Math.cos(b); return [x*Math.cos(a)-Y*Math.sin(a),x*Math.sin(a)+Y*Math.cos(a),Z]; };
  const way=v => { const [x,y,z]=turn(v); return [-x,z,-y]; }, place=v => { const [x,y,z]=way([v[0],v[1],v[2]-74.2]); return [x/100+q.p[0],y/100+.70+q.p[1],z/100+q.p[2]]; };
  const near=k => place(SAYA.mouth.map((v,i) => v+SAYA.along[i]*k)); return { g:near(-SAYA.hilt-out*100), d:way(SAYA.along), e:way(SAYA.up), l:near(1.5), lw:0, hs:.18 }; };
const mix=(a, b, k) => a.map((v,i) => v+(b[i]-v)*k), blend=(a, b, k) => { const o={}; for (const c of ['g','d','e','l']) o[c]=mix(a[c],b[c],k); o.lw=a.lw+(b.lw-a.lw)*k; o.hs=.18; return o; };
const SWEEP={ g:[.10,1.12,.50], d:[-.84,.34,.40], e:[.38,-.10,.92], lw:0, l:[-.20,.95,.22], hs:.18 }; // the point has just left the scabbard and comes round in front of him

// ---------- the combo ----------
const kesa=[ at(guard,0,0),
  { t:.13, root:0, p:[.03,-.10,-.05], c:[0,-32,3], g:[.31,1.27,.14], d:[.18,.88,-.44], e:[0,.44,.90], ...two },
  { t:.27, root:0, p:[.04,-.12,-.09], c:[-3,-47,4], g:[.36,1.38,.00], d:[.30,.64,-.71], e:[0,.71,.70], fr:[.14,.05,.24], fl:FL },
  { t:.345, root:.07, p:[.04,-.11,-.08], c:[-5,-50,5], g:[.37,1.40,-.03], d:[.32,.55,-.77], e:[0,.77,.60], fr:[.14,.11,.42], fl:FL },
  { t:.39, root:.29, c:[4,-18,0], g:[.27,1.34,.33], d:[.30,.76,.58], e:[-.3,-.47,.82] },
  { t:.42, root:.43, p:[0,-.16,.05], c:[11,8,-3], g:[.09,1.11,.55], d:[.12,.20,.97], e:[-.62,-.76,.22], fr:[.14,0,.66], fl:[-.16,.07,.08] },
  { t:.46, root:.47, c:[15,28,-5], g:[-.12,.96,.50], d:[-.48,-.26,.84], e:[-.72,-.64,-.28] },
  { t:.51, root:.47, p:[-.02,-.18,.06], c:[17,40,-6], g:[-.25,.86,.31], d:[-.81,-.43,.40], e:[-.45,-.35,-.82], fr:[.14,0,.66], fl:[-.16,.07,.12] },
  { t:.58, root:.47, p:[-.02,-.18,.06], c:[17,44,-6], g:[-.28,.85,.24], d:[-.88,-.42,.22], e:[-.3,-.3,-.9], fr:[.14,0,.66], fl:[-.16,.07,.13], ...two },
  { t:.71, root:.47, c:[16,41,-5], g:[-.27,.86,.26], d:[-.86,-.40,.32], e:[-.3,-.35,-.88], fr:[.14,0,.66], fl:[-.16,.06,.12] }, at(guard,1.04,.47) ];
// The way back up: from beside his left knee to over his right shoulder.
const rise=[ from(kesa,.58),
  { t:.12, root:.02, p:[-.03,-.19,.03], c:[15,54,-6], g:[-.32,.86,.12], d:[-.80,-.40,-.44], e:[-.58,.24,.78], ...two, fl:[-.18,.10,-.10] },
  { t:.23, root:.08, p:[-.03,-.19,.03], c:[13,60,-5], g:[-.33,.86,.07], d:[-.66,-.42,-.62], e:[-.68,.52,.52], fl:[-.18,.11,.10] },
  { t:.30, root:.27, c:[10,28,-1], g:[-.20,.93,.41], d:[-.66,-.30,.69], e:[.40,.62,.67] },
  { t:.34, root:.35, p:[0,-.13,.06], c:[6,6,1], g:[.01,1.06,.55], d:[-.10,.04,.99], e:[.66,.75,.04], fr:[.14,0,.20], fl:[-.17,0,.52] },
  { t:.385, root:.37, c:[1,-15,3], g:[.21,1.23,.46], d:[.48,.42,.77], e:[.62,.46,-.63] },
  { t:.43, root:.37, p:[.02,-.08,.03], c:[-3,-31,4], g:[.34,1.36,.26], d:[.68,.70,.20], e:[.45,-.2,-.87], fr:[.14,0,.20], fl:[-.17,0,.52] },
  { t:.50, root:.37, p:[.02,-.07,.03], c:[-4,-35,4], g:[.36,1.40,.18], d:[.60,.80,-.02], e:[.3,-.25,-.92], fr:[.14,0,.20], fl:[-.17,0,.52], ...two },
  { t:.64, root:.37, c:[-3,-33,4], g:[.35,1.38,.19], d:[.56,.83,.02], e:[.3,-.2,-.93], fr:[.14,0,.20], fl:[-.17,0,.52] }, { t:.82, fr:[.14,.05,.40], fl:[-.17,0,.42] }, at(guard,1.00,.37) ];
// Both hands over his head, one long step, and straight down. He stays low behind the point for a moment.
const split=[ from(rise,.50),
  { t:.17, root:0, p:[0,-.07,-.01], c:[-5,-18,1], g:[.18,1.50,.29], d:[.34,.82,-.46], e:[0,.46,.89], ...two, fr:[.14,.04,-.06], fl:[-.17,0,.15] },
  { t:.34, root:.03, p:[0,-.02,-.05], c:[-10,-3,0], g:[.03,1.56,.21], d:[.02,.40,-.92], e:[0,.92,.40], fr:[.14,.13,.10], fl:[-.17,0,.15] },
  { t:.46, root:.09, p:[0,-.01,-.05], c:[-13,-2,0], g:[.02,1.57,.16], d:[.01,.26,-.97], e:[0,.97,.26], fr:[.14,.20,.30], fl:[-.17,0,.15] },
  { t:.52, root:.38, c:[2,2,0], g:[.02,1.51,.47], d:[0,.88,.48], e:[0,-.48,.88], fr:[.14,.06,.62] },
  { t:.55, root:.51, p:[0,-.18,.05], c:[14,6,0], g:[0,1.12,.57], d:[0,.25,.97], e:[0,-.97,.25], fr:[.14,0,.77], fl:[-.17,.08,.20] },
  { t:.60, root:.55, c:[25,8,0], g:[0,.89,.59], d:[0,-.34,.94], e:[0,-.94,-.34] },
  { t:.65, root:.55, p:[0,-.26,.04], c:[28,8,0], g:[0,.82,.54], d:[0,-.46,.89], e:[0,-.89,-.46], fr:[.14,0,.77], fl:[-.17,.08,.24] },
  { t:1.00, root:.55, p:[0,-.25,.04], c:[25,6,0], g:[.01,.84,.54], d:[0,-.36,.93], e:[0,-.93,-.36], fr:[.14,0,.77], fl:[-.17,.08,.24], ...two }, at(guard,1.42,.55) ];
export const attacks=joined('samurai',{ slash1:swing('Shoulder cut','High right to low left',[.42,.51,.58,.71,1.04],kesa,'parryL'), slash2:swing('Rising cut','Low left to high right',[.34,.43,.50,.64,1.00],rise,'parryR'), slash3:swing('Straight cut','Straight down from overhead',[.55,.65,null,1.08,1.42],split,'parryL',{ heavy:true }) });
addMomentum('sword',attacks,{ curve, prepare });

// ---------- when he has won: he flicks the blade clean, puts it away and bows ----------
const feet={ fr:[.13,0,.12], fl:[-.14,0,-.06] }, S=(p, c, out) => ({ p, c, ...sheathed({ p, c },out) });
const victory={ name:'Victory', total:2.60, point:9, keys:[ { ...at(guard,0,0), look:0 },
  { t:.22, root:0, p:[.01,-.05,0], c:[0,-24,2], g:[.38,1.28,.14], d:[.42,.86,-.28], e:[.3,.1,.95], ...two, lw:0, l:[-.24,.96,.20], ...feet },
  { t:.40, p:[.01,-.06,0], c:[3,-6,0], g:[.42,.86,.30], d:[.66,-.52,.54], e:[.4,-.75,-.5], lw:0, l:[-.24,.95,.20] },
  { t:.80, p:[.01,-.05,0], c:[2,-6,0], g:[.42,.84,.28], d:[.64,-.56,.52], e:[.4,-.75,-.5], l:[-.22,.95,.21] },
  { t:1.12, p:[0,-.03,0], c:[2,8,0], ...SWEEP, look:8 }, { t:1.38, ...S([0,-.03,0],[2,4,0],.42), look:14 }, { t:1.80, ...S([0,-.02,0],[1,0,0],0), look:4 },
  { t:2.10, ...S([0,-.02,-.03],[20,0,0],0), look:12, ...feet }, { t:2.30, ...S([0,-.02,-.03],[20,0,0],0), look:12 }, { t:2.60, root:0, ...S([0,-.02,0],[1,0,0],0), look:0, ...feet } ] };
const patch={ stagger:{ .38:{ g:[.44,.92,.34], d:[.40,-.62,.67] }, .48:{ g:[.31,.80,.42], d:[.10,-.92,.36] }, .76:{ g:[.31,.81,.42], d:[.10,-.92,.36] }, 1.06:{ g:[.31,.80,.42], d:[.10,-.92,.36] }, 1.28:{ g:[.28,1.00,.36], d:[.20,.50,.84] } } }; // on one knee he leans on the sword
enlist('samurai',{ ...defence(guard,hold), ...attacks, victory },{ guard, hold, patch });

// ---------- walking and running ----------
// relax goes from 0 (guard) to 1, when the sword is in its scabbard with his hand on it. On the way he draws it: out along the scabbard, round in front of him, up to his shoulder.
const walk=(phase, vr, vf, relax=1) => { const q=walkPose(phase,vr,vf,relax); q.p[1]+=(guard.p[1]-G.p[1])*(1-relax); q.c=q.c.map((v,i) => v+(guard.c[i]-G.c[i])*(1-relax));
  const r=relax, ready={ ...guard, ...two }, pose=r<=.30?blend(ready,SWEEP,r/.30):r<=.62?blend(SWEEP,sheathed(q,.42),(r-.30)/.32):sheathed(q,.42*(1-(r-.62)/.38)); return Object.assign(q,pose); };
const run=(phase, vr, vf) => { const q=runPose(phase,vr,vf), s=Math.cos(2*Math.PI*phase)*Math.max(-1,Math.min(1,vf/5)); return Object.assign(q,{ g:[.29,1.10+.012*s,.24], d:[.16,.88,-.44], e:[0,.45,.89], ...two }); };
MOVE_SETS.samurai={ name:'Katana', fits:['samurai'], guard, hold, attacks, walkPose:walk, runPose:run, sprintPose:run };
