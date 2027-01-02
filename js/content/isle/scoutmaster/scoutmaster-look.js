// How the Scoutmaster looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see catalog.js.
import * as lanky from './scoutmaster-moves.js';
import * as LANKY from './scoutmaster-model.js';
import { appears, GRIPS } from '../../../definitions/registry.js';

appears('longarms',{ moves:lanky, parts:LANKY.PARTS, paint:LANKY.PAINT, fury:LANKY.FURY, trail:['#fff1d6','#fff1d6'], eyes:.300, pupils:.296, mouth:.085,
  hands:['r','l'], chest:1.55, flows:true, jaw:true, calmBrows:true,
  frame:{ long:1.28, from:1.7, near:.85, tilt:-7 } });

const lerp=(a, b, k) => a+(b-a)*k, clamp=(x, a, b) => Math.min(b,Math.max(a,x)), ease=x => x*x*(3-2*x);
// In his hands: arms pressed to the sides, legs hanging and kicking, and blown back by his scream. What is in a hold: GRIPS in registry.js.
GRIPS.longarms={ lift:(g, t) => lanky.carried(t,g.caught)[1], hurts:lanky.HOLD.scream[0], pose({ clip, g, time }) {
  const t=g.t, q=clip('stagger',.48);
  const soft=x => ease(clamp(x,0,1)), lerp3=(a,b,k) => a.map((x,j) => lerp(x,b[j],k)), up=soft((t-lanky.HOLD.up[0])/.4),
    blown=soft((t-lanky.HOLD.scream[0])/.12)*(1-soft((t-lanky.HOLD.scream[1])/.15)), kick=(1-.6*blown)*up, w=Math.sin(time*13), u=Math.sin(time*13+2.4), far=-.16*blown;
  return { ...q, lw:0, g:[.36,.74,-.04], d:[.20,-.95,-.24], e:[0,-.24,.97], l:[-.34,.72,-.02], p:[.012*Math.sin(time*47)*blown,-.03,-.02],
    c:[lerp(6,-20,blown),7*Math.sin(time*9)*kick,5*Math.sin(time*6.5)*kick+3*Math.sin(time*51)*blown],
    fr:lerp3(q.fr,[.10,-.05+.09*Math.max(0,w)*kick,.02+.20*w*kick-far],up), fl:lerp3(q.fl,[-.10,-.05+.09*Math.max(0,u)*kick,.02+.20*u*kick-far],up) }; } };
