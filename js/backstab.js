// The backstab: attack pressed close behind someone becomes the critical strike. Asked for by Clarence. The rule itself is backs() in sim.js; here are its numbers and what it looks like for whoever is struck.
import { EXTRA, REACT, MOVE_SETS, G, HAUL, prepare, hurt } from './moves.js';

export const BACKSTAB={
  from:{ quillblade:1.9, broadwing:2.0, longbill:2.5 }, // how near, in metres between the two. A little less than for someone on one knee
  behind:Math.PI/3,           // how far to either side of straight behind them the attacker may stand
  turn:12, whirl:8, back:.50, // once they are free of the weapon they turn round, from back seconds after the pause, this many radians a second. whirl: the Scoutmaster turns to the attacker instead, at this rate
};

// Everyone struck from behind faces the same way as the attacker, so right is right for both, and forward is away from the weapon.
const flip=v => [-v[0],v[1],v[2]], EACH=['sword','axe','spear'];
const arms=(g, d, e, l) => ({ g, d, e, lw:0, l });
const wide=arms([.47,1.10,.12],[.78,.50,.36],[.4,-.86,.3],[-.46,1.12,.12]), loose=arms([.40,.84,.36],[.52,-.30,.80],[0,-.94,-.35],[-.36,.82,.40]);
const stand={ fr:[.13,0,.18], fl:[-.15,0,-.18] };
const stumble=[ // thrown off the weapon, two long steps to stay on their feet
  { t:.44, root:.32, p:[0,-.15,.05], c:[20,-8,0], ...loose, look:-6, fr:[.14,.08,.42], fl:[-.16,0,-.14] },
  { t:.58, root:.78, p:[0,-.23,.06], c:[31,-4,2], ...loose, look:-12, fr:[.15,0,1.02], fl:[-.16,.09,.46] },
  { t:.74, root:1.0, p:[0,-.25,.02], c:[24,4,0], ...loose, look:-10, fr:[.15,0,1.10], fl:[-.17,0,.86] },
  { t:.92, root:1.0, p:[0,-.16,0], c:[12,0,0], look:0, fr:[.13,0,1.18], fl:[-.15,0,.82] } ];
const THROUGH=[
  { t:0, root:0, p:[0,-.09,.11], c:[-24,4,4], ...wide, look:-10, ...stand },
  { t:.12, root:.04, p:[0,-.11,.14], c:[-30,2,3], ...wide, look:-16, ...stand },
  { t:.35, root:.05, p:[0,-.13,.12], c:[-23,4,4], ...wide, look:-8, ...stand }, ...stumble ];
const DOWN=[
  { t:0, root:0, p:[0,-.24,.02], c:[30,0,-6], ...loose, look:-20, ...stand },
  { t:.08, root:.03, p:[0,-.36,.03], c:[50,0,-7], ...loose, g:[.40,.62,.44], l:[-.38,.56,.46], look:-26, fr:[.16,0,.22], fl:[-.15,.05,-.26] },
  { t:.35, root:.05, p:[0,-.35,.03], c:[46,0,-6], ...loose, g:[.40,.64,.44], l:[-.38,.58,.46], look:-20, fr:[.16,0,.22], fl:[-.15,.05,-.26] }, ...stumble.map((k,i) => i?k:{ ...k, p:[0,-.24,.05], c:[34,-6,0] }) ];
const flat={ ...arms([.42,.20,.62],[.62,.02,.78],[.78,0,-.62],[-.36,.20,.68]), look:-6 };
const FELLED=[ // onto their face, and there they stay
  { t:0, root:0, p:[0,-.10,.11], c:[-22,4,4], ...wide, look:-10, ...stand },
  { t:.16, root:.04, p:[0,-.18,.06], c:[8,4,2], ...loose, look:4, ...stand },
  { t:.34, root:.14, p:[0,-.36,.02], c:[34,6,0], ...loose, g:[.40,.56,.48], l:[-.36,.54,.50], look:8, fr:[.15,.03,.02], fl:[-.16,.06,-.24] },
  { t:.54, root:.26, p:[0,-.50,.06], c:[84,4,0], ...flat, fr:[.17,.06,-.20], fl:[-.18,.06,-.26] },
  { t:.62, root:.28, p:[0,-.46,.07], c:[78,4,0], ...flat, fr:[.17,.09,-.18], fl:[-.18,.08,-.24] },
  { t:.74, root:.30, p:[0,-.50,.07], c:[84,4,0], ...flat, fr:[.17,.06,-.18], fl:[-.18,.06,-.24] },
  { t:1.10, root:.30, p:[0,-.50,.07], c:[84,4,0], ...flat, fr:[.17,.06,-.18], fl:[-.18,.06,-.24] } ];
// Rooted to the spot, from the moment it can't be stopped any more until it lands.
const SEIZED=guard => [ { t:0, root:0, ...guard, p:[0,-.07,0], c:[0,6,0], ...stand }, { t:.09, root:0, p:[0,-.05,.05], c:[-13,8,4], ...wide, look:-8, ...stand }, { t:.45, root:0, p:[0,-.06,.05], c:[-10,7,3], ...wide, look:-5, ...stand }, { t:.85, root:0, p:[0,-.05,.05], c:[-13,8,4], ...wide, look:-8, ...stand } ];

// Adds the clips for one set of moves: seized, back_sword, back_axe, back_spear and felled. type: the weapon type of whoever is struck.
export function behind(type) {
  const pre=type==='sword'?'':type+'_', own=type==='sword'?G:MOVE_SETS[type].guard, free={ hs:.18, lw:1, l:[-.1,1.1,.42] }, guard={ ...free, ...own }, both=!!own.ld;
  const add=(id, name, keys, total) => { const c={ name, total, keys:keys.map(k => { const q={ hs:guard.hs, ...k }; if (both&&k.g&&!k.ld) { q.ld=flip(k.d); q.le=flip(k.e); } return q; }) }; prepare(c); EXTRA[pre+id]=c; };
  add('seized','Caught from behind',SEIZED(guard),.85); add('felled','Defeat, struck from behind',FELLED,1.10);
  const end={ t:1.15, root:1.0, ...guard, look:0, fr:[.13,0,1.20], fl:[-.15,0,.80] };
  // While the weapon is in, the body goes where it goes, as in the critical strike from the front.
  for (const by of EACH) { const J=hurt.JOINED, haul=HAUL[by], soft=(v, m) => m*Math.tanh(v/m), off=t => t<=0?1:t>=1?0:1-t*t*(3-2*t);
    add('back_'+by,'Critical strike from behind',[...(by==='axe'?DOWN:THROUGH),end].flatMap((k,i,all) => { // more keys while it is in, to follow it closely
      const next=all[i+1], many=next&&k.t<J.fade[0]?Math.round((next.t-k.t)/.03):1; return Array.from({ length:many },(_,n) => ({ k, next, u:n/many })); }).map(({ k, next, u }) => {
      const mix=(a, b) => Array.isArray(a)?a.map((v,i) => v+(b[i]-v)*u):typeof a==='number'?a+(b-a)*u:a, q=u?Object.fromEntries(Object.keys(k).map(c => [c,c in next?mix(k[c],next[c]):k[c]])):{ ...k };
      const on=off((q.t-J.fade[0])/(J.fade[1]-J.fade[0])), h=haul(q.t), most=J.most; if (q.g&&q.p) { const m=[soft(h[0],most[0])*on,by==='axe'?0:soft(h[1],most[1])*on,soft(h[2],most[2])*on]; for (const c of ['p','g','l']) q[c]=q[c].map((v,i) => v+m[i]); }
      return q; }),REACT.struck.total); } }
for (const type of [...EACH,'bare']) behind(type);
