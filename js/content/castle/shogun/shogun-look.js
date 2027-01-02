// How the Shogun looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see catalog.js.
import * as lord from './shogun-moves.js';
import * as LORD from './shogun-model.js';
import { Blood, Trampled } from './shogun-blood.js';
import { mix } from '../../../definitions/pose.js';
import { JUMP } from '../../../rules/sim.js';
import { appears, GRIPS } from '../../../definitions/registry.js';

appears('daisho',{ moves:lord, parts:LORD.PARTS, paint:LORD.PAINT, fury:LORD.FURY, trail:['#fff1d6','#ff5a4a'], eyes:.200, pupils:.200, mouth:.060,
  hands:['r','l'], chest:1.6, flows:true, brows:true,
  frame:{ long:1.45, from:1.7, near:.8, tilt:-7 }, clasp:2.2,
  extras:() => [Blood,Trampled] });

const lerp=(a, b, k) => a+(b-a)*k, clamp=(x, a, b) => Math.min(b,Math.max(a,x)), ease=x => x*x*(3-2*x);
const { THROW }=lord;
// Thrown by him: limp over his head, flat on the floor under his foot, tumbling after the kick, and down on their feet again. What is in a hold: GRIPS in registry.js.
GRIPS.daisho={ whole:(g, t) => lord.thrown(t,g.caught), face:(f, g) => f.flash<.5?'ouch':g.t>THROW.slam?'dizzy':'strain', pose({ clip, g, t, time }) {
  const soft=(a,b) => ease(clamp((t-a)/(b-a),0,1)), lerp3=(a,b,k) => a.map((x,j) => lerp(x,b[j],k)), q=clip('stagger',.48), up=soft(0,.25),
    flat=soft(THROW.up,THROW.slam)*(1-soft(THROW.kick,THROW.kick+.12)), ball=soft(THROW.kick,THROW.kick+.15), hurt=Math.exp(-(((t-THROW.stomp)/.10)**2)), T=time,
    w=Math.sin(T*15)*(1-flat);
  const a={ ...q, lw:0, g:[.42+.06*w,.92-.10*flat,.16-.10*flat], d:[.62,-.10,.6-.55*flat], e:[0,-.24,.97], l:[-.44-.06*w,.92-.10*flat,.12-.10*flat], p:[0,-.02,0],
    c:[lerp(10,-4,flat)+26*hurt+34*ball,0,6*w], fr:[.12,-.02+.16*hurt+.22*ball,.10+.12*w+.16*hurt+.10*ball], fl:[-.13,-.02+.12*hurt+.26*ball,-.02-.12*w+.12*hurt+.16*ball] };
  for (const k of ['g','l','fr','fl']) a[k]=lerp3(q[k],a[k],up); if (t<THROW.lands) return a;
  const b=clip('jump',JUMP.land+Math.min(1,(t-THROW.lands)/(THROW.free-THROW.lands))*(JUMP.total-JUMP.land)); b.go=undefined; return mix(a,b,soft(THROW.lands-.01,THROW.lands+.10)); } };
