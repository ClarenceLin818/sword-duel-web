// The hard landing after the cannon and the catapult, asked for by Clarence: the player hits the ground, slides, lies there and gets up slowly. The rules are in level-rules.js; here are the numbers and what it looks like.
import { EXTRA, prepare } from '../definitions/moves.js';

// total: seconds until the player can do anything. slide, slows: how far they slide on along the ground, in metres, and for how many seconds. plants: when a foot comes down again. easy: for how many seconds at the end the clip turns into the relaxed stand.
export const LANDING={ total:3.6, slide:1, slows:.5, plants:2.35, easy:.5 };
export const slid=t => { const u=Math.min(1,Math.max(0,t/LANDING.slows)); return LANDING.slide*u*(2-u); }; // how far they have slid after t seconds

const arms=(g, d, e, l) => ({ g, d, e, lw:0, hs:.18, l });
const flat=arms([.42,.18,.62],[.62,.02,.78],[.78,0,-.62],[-.40,.14,.62]), push=arms([.34,.14,.58],[.62,.04,.78],[.78,0,-.62],[-.32,.10,.50]), low=arms([.38,.60,.40],[.55,-.20,.81],[0,-.97,-.24],[-.17,.50,.34]);
const legs={ fr:[.18,.07,-.50], fl:[-.17,.07,-.44] }, knees={ fr:[.16,.05,-.30], fl:[-.16,.05,-.30] }, step={ fr:[.16,0,.24], fl:[-.15,.05,-.30] };
const KEYS=[
  { t:0, p:[0,-.48,.06], c:[84,4,0], ...flat, look:-24, fr:[.17,.24,-.46], fl:[-.17,.34,-.42] },   // the chest hits first, and the legs come over a little
  { t:.10, p:[0,-.42,.07], c:[74,6,-3], ...flat, look:-6, fr:[.17,.32,-.42], fl:[-.17,.40,-.38] },
  { t:.24, p:[0,-.50,.06], c:[85,4,0], ...flat, look:-2, ...legs },
  { t:.32, p:[0,-.48,.06], c:[81,4,1], ...flat, look:-6, ...legs },
  { t:.42, p:[0,-.50,.06], c:[85,4,0], ...flat, look:4, ...legs },
  { t:.75, p:[0,-.495,.06], c:[83,4,0], ...flat, look:3, ...legs },   // one breath
  { t:1.05, p:[0,-.50,.06], c:[85,4,0], ...flat, look:4, ...legs },
  { t:1.30, p:[0,-.49,.05], c:[82,2,0], ...push, look:-22, ...legs },  // the head comes up, and the hands under the shoulders
  { t:1.68, p:[0,-.38,-.10], c:[62,-3,2], ...push, look:-6, ...knees },  // on hands and knees
  { t:1.90, p:[0,-.39,-.10], c:[65,5,-2], ...push, look:14, ...knees },
  { t:2.08, p:[0,-.37,-.09], c:[58,-3,2], ...push, look:-4, fr:[.16,.10,-.10], fl:[-.16,.05,-.30] },
  { t:2.35, p:[0,-.33,-.02], c:[36,-6,2], ...low, look:-10, ...step },   // on one knee, a hand on the other
  { t:2.68, p:[0,-.34,-.02], c:[39,-6,2], ...low, look:6, ...step },
  { t:3.02, p:[0,-.18,.03], c:[27,-4,1], ...arms([.38,.74,.30],[.46,-.38,.80],[0,-.90,-.43],[-.20,.62,.30]), look:-4, fr:[.15,0,.18], fl:[-.15,.05,-.16] },
  { t:3.30, p:[0,-.07,.01], c:[10,-2,0], ...arms([.36,.76,.16],[.36,-.52,.77],[0,-.83,-.56],[-.30,.66,.14]), look:0, fr:[.14,0,.10], fl:[-.15,0,-.08] },
  { t:3.60, p:[0,-.01,0], c:[1,0,0], ...arms([.35,.72,.06],[.28,-.62,.73],[0,-.76,-.65],[-.32,.65,.05]), look:0, fr:[.13,0,.04], fl:[-.14,0,-.04] } ];
for (const pre of ['','axe_','spear_','bare_']) { const c={ name:'Getting up after the landing', total:LANDING.total, keys:KEYS.map(k => ({ root:0, ...k })) }; prepare(c); EXTRA[pre+'landing']=c; }
