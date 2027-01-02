// How the Mountain Witch looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that she is in, see catalog.js.
import * as hag from './witch-moves.js';
import * as HAG from './witch-model.js';
import { WitchThings } from './witch-view.js';
import { kitOf } from '../../../engines/boss.js';
import { appears, GRIPS } from '../../../definitions/registry.js';

appears('witchnails',{ moves:hag, parts:HAG.PARTS, paint:HAG.PAINT, fury:HAG.FURY, trail:['#fff1d6','#a6e36a'], eyes:.204, pupils:.202, mouth:.090,
  hands:['r','l'], chest:1.65, flows:true, jaw:true, calmBrows:true,
  frame:{ long:1.28, from:1.8, near:.85, tilt:-9 },
  extras:() => [WitchThings] });

const lerp=(a, b, k) => a+(b-a)*k, clamp=(x, a, b) => Math.min(b,Math.max(a,x)), ease=x => x*x*(3-2*x);
const holds=g => g.state==='attack'?kitOf(g).holds[g.move]:undefined;
// In her hands: drawn up against her with the head bent aside, or on the back under her with arms and legs flailing. Every bite and scratch goes through the whole body. What is in a hold: GRIPS in registry.js.
GRIPS.witchnails={ lift(g, t) { const H=holds(g); return H?hag.carried(t,g.caught,H)[1]:0; }, hurts:g => holds(g)?.at[0]??Infinity, pose({ clip, g, time }) {
  const t=g.t, H=holds(g), q=clip('stagger',.48); if (!H) return q;
  const soft=x => ease(clamp(x,0,1)), jerk=H.at.reduce((a,x) => a+(t>x?Math.exp(-(t-x)/.09)*Math.sin((t-x)*44):0),0), w=Math.sin(time*15),
    u=Math.sin(time*15+2.2), k=soft(t/H.near), faint=soft((t-H.at[0])/1.1), loose=1-.65*faint;
  if (H.pose==='bitten') return { ...q, lw:0, g:[.34,.80+.06*w*loose,.10], d:[.20,-.95,-.24], e:[0,-.24,.97], l:[-.26,1.14,.30*loose+.05], p:[0,-.02,0],
    c:[lerp(4,-14,k)-6*jerk,9*jerk,lerp(0,-9,k)], hy:0, fr:[.10,-.10+.08*Math.max(0,w)*loose,-.06+.16*w*loose], fl:[-.10,-.10+.08*Math.max(0,u)*loose,-.02+.16*u*loose] };
  const down=soft(t/.13), at=(a,b) => a.map((v,j) => lerp(v,b[j],down));
    return { ...q, lw:0, g:at([.36,.74,0],[.52+.06*w,.16,-.62]), d:[.90,.05,-.42], e:[0,1,.1], l:at([-.34,.72,0],[-.22+.05*u,.62+.10*w,-.50]), p:at([0,-.1,0],[0,-.74,-.10]),
      c:[lerp(0,-72,down)-7*jerk,10*jerk,6*w*down], fr:at(q.fr,[.17,.10+.16*Math.max(0,w),.52]), fl:at(q.fl,[-.17,.10+.16*Math.max(0,u),.50]) }; } };
