// The Troll Chieftain: half as tall again as a player, broader and straighter than the other Trolls, with a longer spear. His size and moves; how he stands and walks is in hunter-moves.js. No drawing and no rules here, only numbers.
import { hunter, THROWN } from './hunter-moves.js';
export { along } from './body.js';
export const BODY = { hip:.90, spine:1.01, shoulder:[.315,1.47,0], neck:1.50, headZ:.08, upper:.41, fore:.42, thigh:.46, shin:.42, hipX:.135, ankle:.07, tip:1.36, butt:.64, mallow:1.16, thick:.10, quiver:[.05,.22,-.17] }; // see troll-moves.js

// Three spears one after the other. From the second on he already has his hand at the bundle on his back when the last one has left. out: when each leaves his hand. next: when he has a new one in his hand. from: when he has this one, if he starts without.
export const FLINGS={ fling1:{ from:0, ...THROWN }, fling2:{ from:.24, ...THROWN }, fling3:{ from:.24, ...THROWN } };
// The war cry: from out on nothing can stop it any more, and he is in his frenzy.
export const CRY={ out:.95 };
// The way to the next spear and back over his shoulder, in place of the first part of the Troll's throw.
const REFILL={ hand:[[.12,.32,.50,.08],[.24,.20,.60,-.17],[.36,.32,.76,-.10],[.50,.38,.60,-.28]], spear:[[.10,10,104,90],[.24,10,112,90],[.38,6,84,86],[.52,-1,14,90]], hold:[[.10,.50,.40,0],[.24,.50,.40,0],[.38,.40,.38,0],[.50,.30,.36,0]], off:[[.12,-.34,.14,.20],[.36,-.14,.46,.60],[.54,-.10,.50,.64]], body:[[.16,20,-14,2],[.38,8,-52,6],[.56,2,-62,8]], hips:[[.24,0,-.15,-.04],[.54,.03,-.10,-.14]], head:[[.20,-14,6,.3],[.40,-6,-6,.1]] };
const late=(rows, t) => rows.filter(r => r[0]>t+.02);

const ME=hunter({ id:'chieftain', SCALE:1.5, BODY, stoop:11, names:{ stab:'gore', sweep:'scythe', plunge:'crash', javelin:'fling1', skip:'leapback' }, more:({ sweep, plunge, javelin }, HURT) => {
  const again=Object.fromEntries(Object.entries(REFILL).map(([k,v]) => [k,[...v,...late(javelin.tracks[k],v.at(-1)[0])]])), fling=(k, after) => ({ ...javelin, name:'Another spear', ...HURT[k], after, go:[[.52,0],[.80,.25]], chain:k==='fling3'?undefined:.95, tracks:{ ...javelin.tracks, ...again, left:[[.50,.72,-.16,.36,.10],[1.30,1.52,-.14,.19]], right:[[.10,.30,.22,-.26,.05],[.84,1.08,.19,-.10],[1.56,1.76,.17,-.17]] } });
  const shift=(tracks, by) => Object.fromEntries(Object.entries(tracks).map(([k,v]) => [k,v.map(r => k==='left'||k==='right'?[r[0]+(r[0]>.1?by:0),r[1]+by,...r.slice(2)]:[r[0]+by,...r.slice(1)])]));
  return {
    javelin:{ ...javelin, name:'Volley of spears', chain:.95 }, plunge:{ ...plunge, chain:1.36 },
    fling2:fling('fling2','javelin'), fling3:fling('fling3','fling2'),
    // He crouches deep, flashes red, leaps across the whole den and comes down with his spear first. The ground shakes all round it: only somebody in the air is safe there. Afterwards the blade is stuck, and he has to pull it out.
    skyfall:{ ...plunge, name:'Skyfall', chain:undefined, total:3.05, aim:.95, leap:[2.0,7.0], ...HURT.skyfall, hits:[{ at:1.30, end:1.40, by:'spear', front:2.2, tall:2.2, ring:2.7 }], go:[[.84,0],[1.30,1]], tracks:{
      hand:[[.22,.34,.10,-.06],[.55,.38,.16,-.16],[.78,.38,.20,-.20],[.92,.30,.60,-.04],[1.06,.25,.82,-.08],[1.18,.22,.76,.10],[1.30,.18,.52,.40],[1.38,.14,.30,.52],[2.05,.14,.28,.50],[2.22,.17,.33,.44],[2.40,.23,.20,.30],[2.75,.27,.04,.12]],
      spear:[[.22,-6,20,30],[.55,-4,28,70],[.78,-3,32,80],[.94,0,20,88],[1.06,-4,-8,90],[1.18,-6,-26,90],[1.30,-6,-40,90],[1.38,-5,-48,90],[2.05,-5,-48,90],[2.22,-6,-40,90],[2.40,-10,-16,70],[2.75,-14,10,10]], hold:[[.55,0,.44,1],[1.06,0,.34,1],[1.38,0,.36,1],[2.10,0,.36,1],[2.60,0,.46,1]],
      body:[[.24,38,-30,2],[.55,50,-38,4],[.78,52,-40,4],[.92,10,-24,2],[1.08,-6,-18,1],[1.20,20,-4,0],[1.36,56,10,-1],[1.60,52,10,-1],[2.05,54,9,-1],[2.24,34,-6,0],[2.70,27,-18,0]], hips:[[.24,0,-.30,-.05],[.55,0,-.42,-.10],[.78,0,-.44,-.11],[.92,0,.10,.02],[1.06,0,.46,.02],[1.18,0,.26,.03],[1.32,0,-.27,.05],[1.60,0,-.31,.04],[2.05,0,-.30,.04],[2.40,0,-.14,0]], head:[[.55,-40,-6,.3],[.78,-44,-6,.8],[1.06,-18,0,1],[1.36,-34,0,.9],[1.70,-30,0,.2],[2.10,-22,5,.4]],
      left:[[.84,1.28,-.18,.34,.62],[2.30,2.56,-.14,.19]], right:[[.86,1.32,.21,-.18,.60],[2.60,2.84,.17,-.17]] } },
    // Only in his frenzy, after the whole combo: he swings the spear once right round in front of him, and it glows red.
    reaper:{ ...sweep, name:'Reaper', heavy:true, total:2.15, aim:.62, chain:undefined, after:'plunge', ...HURT.reaper, hits:[{ at:.92, end:1.08, by:'spear', front:1.8 }], go:[[.60,0],[.98,1.10]], tracks:shift(sweep.tracks,.36) },
    // He rams the end of the spear into the ground, throws his head back and roars. A blow before the roar stops him.
    warcry:{ name:'War cry', side:'parryL', calls:true, total:1.75, aim:.30, hits:[{ at:CRY.out, end:CRY.out+.01, by:'none' }], go:[[0,0]], ...HURT.warcry, tracks:{
      hand:[[.20,.34,.30,.16],[.42,.40,.42,.16],[.60,.40,.34,.18],[1.40,.40,.36,.16],[1.60,.30,.10,.12]], spear:[[.22,10,60,0],[.42,14,86,0],[1.40,14,86,0],[1.62,-10,24,0]], hold:[[.22,.10,.40,0],[.44,.20,.40,0],[1.40,.20,.40,0],[1.62,0,.46,1]], off:[[.26,-.36,.02,.34],[.56,-.42,-.04,.26],[.80,-.62,.24,.06],[1.36,-.64,.30,.02],[1.58,-.34,.14,.28]],
      body:[[.26,34,-10,0],[.62,42,-4,0],[.84,-10,0,0],[1.36,-14,0,0],[1.58,20,-14,0]], hips:[[.30,0,-.20,0],[.62,0,-.28,-.02],[.84,0,-.06,.03],[1.36,0,-.05,.03],[1.58,0,-.10,0]], head:[[.30,0,0,0],[.62,14,0,.1],[.84,-32,0,1],[1.05,-34,5,1],[1.22,-33,-5,1],[1.38,-30,0,.8],[1.58,-10,0,.1]] } } }; } });
export const { SCALE, STRIDE, MOVES:CHIEFTAIN_MOVES, CLIPS:CHIEFTAIN_CLIPS, bossPose, bossBones, bossSticks, bossStretch, bossWalk, mixPose }=ME;
