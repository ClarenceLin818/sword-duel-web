// The Troll Chieftain: half as tall again as a player, broader and straighter than the other Trolls, with a longer spear. His size and moves; how he stands and walks is in troll-shared-moves.js. No drawing and no rules here, only numbers.
import { hunter, THROWN } from '../troll/troll-shared-moves.js';
import { SPECIAL } from '../../../definitions/special-attacks.js';
export { along } from '../../../definitions/large-body.js';
export const BODY = { hip:.90, spine:1.01, shoulder:[.315,1.47,0], neck:1.50, headZ:.08, upper:.41, fore:.42, thigh:.46, shin:.42, hipX:.135, ankle:.07, tip:1.36, butt:.64, mallow:1.16, thick:.10, quiver:[.05,.22,-.17] }; // see troll-moves.js

// Three spears one after the other. From the second on he already has his hand at the bundle on his back when the last one has left. out: when each leaves his hand. next: when he has a new one in his hand. from: when he has this one, if he starts without.
export const FLINGS={ fling1:{ from:0, ...THROWN }, fling2:{ from:.24, ...THROWN }, fling3:{ from:.24, ...THROWN } };
// Three spears in one leap. outs: when each leaves his hand. next: how long after that he has the one behind it in his hand. again: when he has a new one after the last.
export const RAIN={ outs:[.82,1.24,1.66], next:.18, again:2.28 };
// The war cry. roars: from when on he roars. out: when it is over and he is in his frenzy. Until then only a posture break stops it, asked for by Clarence.
export const CRY={ roars:.84, out:2.50 };
// The way to the next spear and back over his shoulder, in place of the first part of the Troll's throw.
const REFILL={ hand:[[.12,.32,.50,.08],[.24,.20,.60,-.17],[.36,.32,.76,-.10],[.50,.52,.60,.02]], spear:[[.10,10,104,90],[.24,10,112,90],[.38,6,84,86],[.52,-1,14,90]], hold:[[.10,.50,.40,0],[.24,.50,.40,0],[.38,.40,.38,0],[.50,.30,.36,0]], off:[[.12,-.34,.14,.20],[.36,-.14,.46,.60],[.54,-.10,.50,.64]], body:[[.16,20,-14,2],[.38,8,-52,6],[.56,2,-62,8]], hips:[[.24,0,-.15,-.04],[.54,.03,-.10,-.14]], head:[[.20,-14,6,.3],[.40,-6,-6,.1]] };
const RED=SPECIAL.unparryable.flash.before; // a flash begins this long before its alarm, so with this one at the very start of the clip
const late=(rows, t) => rows.filter(r => r[0]>t+.02);

const ME=hunter({ id:'chieftain', variant:'warspear', SCALE:1.5, BODY, stoop:11, names:{ stab:'gore', sweep:'scythe', plunge:'crash', javelin:'fling1', skip:'leapback' }, backs:{ gore:[.05,.39], scythe:[.02,.35], crash:[.10,.70], reaper:[.02,.22], gore2:[.05,.39], crash2:[.10,.70] }, more:({ stab, plunge, javelin, backhand }, HURT) => {
  const again=Object.fromEntries(Object.entries(REFILL).map(([k,v]) => [k,[...v,...late(javelin.tracks[k],v.at(-1)[0])]])), fling=(k, after) => ({ ...javelin, name:'Another spear', ...HURT[k], after, go:[[.52,0],[.80,.25]], chain:k==='fling3'?undefined:.95, tracks:{ ...javelin.tracks, ...again, left:[[.50,.72,-.16,.36,.10],[1.30,1.52,-.14,.19]], right:[[.10,.30,.22,-.26,.05],[.84,1.08,.19,-.10],[1.56,1.76,.17,-.17]] } });
  // Three throws in the air: each time the spear is back over his shoulder, leaves his hand, his arm follows it, and he has the next one from his back.
  const hurls=(back, out, past, next) => RAIN.outs.flatMap((t,i) => [[+(t-.09).toFixed(2),...back],[t,...out],[+(t+.07).toFixed(2),...past],...(i<RAIN.outs.length-1?[[+(t+RAIN.next).toFixed(2),...next]]:[])]);
  return {
    javelin:{ ...javelin, name:'Volley of spears', chain:.95 },
    fling2:fling('fling2','javelin'), fling3:fling('fling3','fling2'),
    // He crouches deep, leaps across the whole den and comes down with his spear first. The ground shakes all round it: only somebody in the air is safe there. Afterwards the blade is stuck, and he has to pull it out. The spear flashes red from the first moment he crouches until he lands, asked for by Clarence.
    // While he crouches he holds the spear out to his side, clear of himself and his red feathers, so that its red can be seen from the front.
    skyfall:{ ...plunge, name:'Skyfall', long:true, alarm:RED, chain:undefined, total:3.05, aim:.95, leap:[2.0,7.0], ...HURT.skyfall, hits:[{ at:1.30, end:1.40, by:'spear', front:2.2, tall:2.2, ring:2.7 }], go:[[.84,0],[1.30,1]], tracks:{
      hand:[[.20,.40,.12,.06],[.55,.44,.16,.04],[.78,.44,.18,.02],[.92,.30,.60,-.04],[1.06,.25,.82,-.08],[1.18,.22,.76,.10],[1.30,.18,.52,.40],[1.38,.14,.30,.52],[2.05,.14,.28,.50],[2.22,.17,.33,.44],[2.40,.23,.20,.30],[2.75,.27,.04,.12]],
      spear:[[.20,46,54,40],[.55,52,60,60],[.78,50,62,70],[.94,0,20,88],[1.06,-4,-8,90],[1.18,-6,-26,90],[1.30,-6,-40,90],[1.38,-5,-48,90],[2.05,-5,-48,90],[2.22,-6,-40,90],[2.40,-10,-16,70],[2.75,-14,10,10]], hold:[[.16,.10,.40,0],[.78,.10,.40,0],[.94,0,.36,.9],[1.06,0,.34,1],[1.38,0,.36,1],[2.10,0,.36,1],[2.60,0,.46,1]], off:[[.20,-.30,.04,.44],[.55,-.34,-.02,.50],[.80,-.28,.10,.48]],
      body:[[.24,38,-30,2],[.55,50,-38,4],[.78,52,-40,4],[.92,10,-24,2],[1.08,-6,-18,1],[1.20,20,-4,0],[1.36,56,10,-1],[1.60,52,10,-1],[2.05,54,9,-1],[2.24,34,-6,0],[2.70,27,-18,0]], hips:[[.24,0,-.30,-.05],[.55,0,-.42,-.10],[.78,0,-.44,-.11],[.92,0,.10,.02],[1.06,0,.46,.02],[1.18,0,.26,.03],[1.32,0,-.27,.05],[1.60,0,-.31,.04],[2.05,0,-.30,.04],[2.40,0,-.14,0]], head:[[.55,-40,-6,.3],[.78,-44,-6,.8],[1.06,-18,0,1],[1.36,-34,0,.9],[1.70,-30,0,.2],[2.10,-22,5,.4]],
      left:[[.84,1.28,-.18,.34,.62],[2.30,2.56,-.14,.19]], right:[[.86,1.32,.21,-.18,.60],[2.60,2.84,.17,-.17]] } },
    // Only in his frenzy: his combo doesn't stop after the sweep. He swings back the other way, stabs again and comes down with the plunge.
    reaper:backhand(HURT.reaper,{ after:'sweep' }),
    gore2:{ ...stab, ...HURT.gore2, after:'reaper' }, crash2:{ ...plunge, ...HURT.crash2, after:'gore2' },
    // Only in his frenzy: he leaps up and backwards and throws three spears down at the player before he lands. Each can be blocked and parried.
    rain:{ ...javelin, name:'Rain of spears', ...HURT.rain, total:2.71, aim:0, chain:undefined, hits:[{ at:RAIN.outs[0], end:RAIN.outs[0]+.02, by:'none' }], go:[[.32,0],[.90,-3.8],[1.84,-7.4]], tracks:{
      hand:[[.16,.32,.06,.02],[.32,.44,.30,.00],...hurls([.52,.60,.02],[.24,.60,.44],[.10,.36,.56],[.22,.60,-.16]),[1.98,.10,.12,.44],[2.16,.32,.52,.08],[2.28,.24,.60,-.15],[2.42,.32,.60,.02],[2.58,.29,.08,.12]],
      spear:[[.16,-8,30,10],[.32,-2,16,60],...hurls([-1,2,90],[-1,-24,90],[-2,-34,90],[10,112,90]),[1.98,-2,-10,90],[2.16,10,108,90],[2.28,10,112,90],[2.44,2,60,60],[2.60,-14,16,10]], hold:[[.14,.12,.40,1],[.30,.28,.36,0],[2.31,.44,.40,0],[2.52,.08,.46,.7],[2.62,0,.46,1]],
      off:[[.16,-.10,.18,.42],[.34,-.30,.50,.40],...hurls([-.16,.46,.58],[-.44,.24,.16],[-.48,.20,.02],[-.30,.34,.36]),[2.06,-.40,.10,.30],[2.46,-.24,.16,.40]],
      body:[[.14,40,-26,2],[.28,46,-34,3],[.44,4,-46,4],...hurls([2,-54,6],[26,-4,1],[38,24,-2],[16,-20,2]),[1.84,40,6,0],[1.98,48,0,0],[2.26,30,-14,1],[2.58,26,-20,0]], hips:[[.14,0,-.26,-.02],[.30,0,-.38,-.02],[.39,0,-.06,0],[.65,0,.86,-.04],[.88,0,1.24,-.06],[1.12,0,1.36,-.06],[1.36,0,1.24,-.05],[1.62,0,.80,-.03],[1.82,0,-.10,0],[1.96,0,-.38,.02],[2.16,0,-.30,0],[2.50,0,-.12,0]],
      head:[[.28,-26,0,.2],[.53,4,-6,.6],[1.09,8,-4,.9],[1.66,4,0,.8],[1.96,-24,0,.4],[2.26,-14,6,.1]], left:[[.34,1.80,-.17,.26,1.32]], right:[[.32,1.84,.20,-.22,1.24]] } },
    // He rams the end of the spear into the ground, throws his head back and roars for a long time, shaking. Blows don't stop him, but they fill his posture bar, and once it is full the roar is over.
    warcry:{ name:'War cry', side:'parryL', calls:true, total:3.20, aim:.30, hits:[{ at:CRY.out, end:CRY.out+.01, by:'none' }], go:[[0,0]], ...HURT.warcry, tracks:{
      hand:[[.20,.34,.30,.16],[.42,.40,.42,.16],[.60,.40,.34,.18],[2.80,.40,.36,.16],[3.02,.30,.10,.12]], spear:[[.22,10,60,0],[.42,14,86,0],[2.80,14,86,0],[3.04,-10,24,0]], hold:[[.22,.10,.40,0],[.44,.20,.40,0],[2.80,.20,.40,0],[3.04,0,.46,1]], off:[[.26,-.36,.02,.34],[.56,-.42,-.04,.26],[.84,-.62,.24,.06],[1.60,-.58,.18,.12],[2.20,-.66,.34,.02],[2.62,-.64,.30,.02],[2.98,-.34,.14,.28]],
      body:[[.26,34,-10,0],[.62,42,-4,0],[.84,-10,0,0],[1.15,-4,-3,1],[1.45,-13,2,-1],[1.75,-5,3,-1],[2.05,-14,-2,1],[2.35,-7,0,0],[2.62,-15,0,0],[2.98,20,-14,0]], hips:[[.30,0,-.20,0],[.62,0,-.28,-.02],[.84,0,-.06,.03],[1.45,0,-.10,.03],[2.05,0,-.05,.03],[2.62,0,-.05,.03],[2.98,0,-.10,0]], head:[[.30,0,0,0],[.62,14,0,.1],[CRY.roars,-32,0,1],[1.15,-28,7,.9],[1.45,-34,-6,1],[1.75,-29,7,.9],[2.05,-35,-6,1],[2.35,-30,4,1],[2.62,-34,0,.9],[2.98,-10,0,.1]] } } }; } });
export const { SCALE, STRIDE, MOVES:CHIEFTAIN_MOVES, CLIPS:CHIEFTAIN_CLIPS, bossPose, bossBones, bossSticks, bossStretch, bossWalk, mixPose, BLOWS }=ME;
