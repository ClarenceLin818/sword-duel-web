// The paladin boss: a golden-haired giant with a double-sided warhammer in both hands. His size, moves and skeleton.
// No drawing and no rules here, only numbers, so that both games can use it. Same layout as boss-moves.js.
// Poses are drawn at a fighter's size and grown by SCALE. Metres, seconds, degrees; [right, up, forward].
import { blows } from './numbers.js';
const HURT=blows('bright'); // damage and posture of every attack
export const SCALE = 2.4;
export const BODY = { hip:.56, spine:.66, shoulder:[.29,1.05,0], neck:1.13, head:1.43, upper:.30, fore:.32, thigh:.27, shin:.25, hipX:.13, ankle:.06, stick:1.20, mallow:1.02, thick:.20 };
// The hammer sits in the right fist (bone stick_r) and points along rd. stick: how far the shaft stands out of the fist; mallow: the middle of the hammer's head; thick: its radius.
// g: 1 = the left hand holds the shaft too, GRIP metres below the right one; 0 = the left hand goes to l and points along ld.
export const GRIP=.34, END=.46; // the left hand is this far below the hammer's own zero point, and the shaft ends this far below it
// The guard. p: his hips. c: chest: [bent forward, right shoulder forward, leaning right]. h, w, s: see the moves. l, ld: the left hand while it is off the shaft (g 0). fr, fl: feet.
const G = { p:[0,-.04,0], c:[5,-8,0], h:[21,-17,.44], w:[48,54], s:.08, l:[-.42,.78,.24], ld:[-.2,-.6,.75], fr:[.18,0,-.04], fl:[-.17,0,.12], look:0, spin:0, g:1 };
const flip = v => [-v[0],v[1],v[2]];
// The same pose turned to the other side. The hammer stays in the right hand.
const mirror = k => { const o={ ...k }; for (const a of ['l','ld','p']) if (k[a]) o[a]=flip(k[a]); if (k.h) o.h=flip(k.h); if (k.w) o.w=[-k.w[0],k.w[1]]; if (k.c) o.c=[k.c[0],-k.c[1],-k.c[2]]; if (k.spin!=null) o.spin=-k.spin; delete o.fr; delete o.fl; return o; };
const other = m => ({ ...m, side:m.side==='parryL'?'parryR':'parryL', steps:m.steps.map(([f,a,b,x,z,...up],i,S) => { const o=f==='r'?'l':'r', home=G['f'+o]; return S.slice(i+1).some(q => q[0]===f)?[o,a,b,-x,z,...up]:[o,a,b,home[0],home[2],...up]; }), keys:m.keys.map((k,i) => i&&i<m.keys.length-1?mirror(k):{ ...k, spin:-(k.spin||0) }) });

// How a heavy hammer is swung here. A key says where the hands are and where the hammer points as angles, so that both travel in arcs:
// h: the right hand, seen from between his shoulders: [degrees to his right, degrees up, metres]. w: the hammer: [degrees to his right, degrees up]. Up may pass 90: then it is over his back.
// s: how far the right hand has slid up the shaft, metres. High on the shaft to lift, down to the other hand to strike.
// Rules and numbers for all this are in animations/heavy-weapon-guide.md. The order in every blow: feet, hips, chest, hands, and the hammer last. It trails behind the hands in the wind-up and passes them as it lands.
// hits, go, aim, chain, ring, front, near: as in boss-moves.js. How far go really takes him depends on where the player stands, see BLOWS. run: the furthest it can.
// steps: [foot, leaves the floor, lands, right, forward, height, lift], where it lands seen from his middle at that moment, and how high it is raised on the way if that is more than usual. Between steps a foot stays on its spot of floor, also while he turns. stops: when the hammer hits the ground and stops dead.
const swing = { name:'Wide swing', side:'parryL', total:1.85, aim:.62, chain:1.12, ...HURT.swing, hits:[{ at:.78, end:1.00, by:'r' }], go:[[.40,0],[.74,1.05],[.96,1.2]], steps:[['r',.18,.44,.21,.13],['l',.42,.72,-.19,.30],['r',.90,1.12,.20,-.18],['r',1.30,1.52,.18,-.04],['l',1.52,1.74,-.17,.12]], keys:[
  { t:0, ...G }, { t:.32, c:[1,-34,5], h:[56,-8,.44], w:[88,40], s:.15, p:[.01,-.07,-.06], look:0 }, { t:.52, c:[-1,-54,6], h:[72,-3,.45], w:[122,31], s:.14, p:[-.02,-.09,-.07] }, { t:.64, c:[1,-50,5], h:[70,-6,.48], w:[128,20], s:.10, p:[-.01,-.10,-.02] },
  { t:.76, c:[7,-20,1], h:[46,-15,.53], w:[88,-4], s:.01, p:[.01,-.12,.05] }, { t:.88, c:[12,10,-3], h:[6,-24,.55], w:[8,-22], s:-.08, p:[.02,-.13,.08] }, { t:1.00, c:[13,34,-5], h:[-32,-18,.51], w:[-66,-12], s:-.07, p:[.03,-.12,.07] },
  { t:1.14, c:[10,45,-6], h:[-54,-9,.47], w:[-108,6], s:-.02, p:[.03,-.10,.05] }, { t:1.28, c:[8,44,-5], h:[-57,-5,.45], w:[-122,20], s:.04, p:[.02,-.09,.03] }, { t:1.48, c:[7,28,-3], h:[-38,-6,.43], w:[-88,46], s:.12, p:[0,-.07,.01] }, { t:1.68, c:[5,-2,0], h:[6,-13,.43], w:[16,62], s:.12, p:[0,-.045,0] }, { t:1.85, ...G } ] };
const backswing = { name:'Return swing', side:'parryR', total:1.80, aim:.42, chain:1.00, ...HURT.backswing, hits:[{ at:.64, end:.86, by:'r' }], go:[[.26,0],[.60,.95],[.82,1.1]], steps:[['r',.26,.57,.20,.26],['l',.78,1.00,-.19,-.14],['r',1.26,1.48,.18,-.04],['l',1.48,1.70,-.17,.12]], keys:[
  { t:0, ...G, c:[10,46,-6], h:[-52,-10,.47], w:[-103,4], s:-.02, p:[.03,-.10,.05] }, { t:.20, c:[3,56,-6], h:[-66,-3,.44], w:[-130,24], s:.08, p:[.03,-.09,-.03] }, { t:.38, c:[0,55,-5], h:[-68,-1,.44], w:[-139,28], s:.12, p:[.03,-.10,-.06] }, { t:.50, c:[2,46,-4], h:[-64,-6,.48], w:[-132,17], s:.09, p:[.02,-.11,-.01] },
  { t:.62, c:[8,18,-1], h:[-40,-16,.53], w:[-84,-6], s:.01, p:[0,-.12,.05] }, { t:.74, c:[12,-12,3], h:[-2,-24,.55], w:[-4,-22], s:-.08, p:[-.02,-.13,.08] }, { t:.86, c:[12,-35,5], h:[36,-17,.51], w:[68,-10], s:-.06, p:[-.03,-.12,.06] },
  { t:1.00, c:[9,-46,6], h:[57,-9,.47], w:[106,8], s:-.01, p:[-.02,-.10,.04] }, { t:1.14, c:[8,-46,5], h:[60,-6,.45], w:[117,20], s:.05, p:[-.02,-.09,.02] }, { t:1.36, c:[6,-30,3], h:[43,-9,.43], w:[86,43], s:.12, p:[0,-.07,0] }, { t:1.80, ...G } ] };
const overhead = { name:"Judge's hammer", side:'parryL', heavy:true, slam:true, total:2.40, aim:.78, ...HURT.overhead, stops:[1.06], hits:[{ at:.98, end:1.10, by:'r', front:4.2, tall:1.8 }], go:[[.50,0],[.90,1.25],[1.10,1.4]], steps:[['r',.24,.52,.21,.18],['l',.54,.88,-.19,.30],['r',1.02,1.20,.21,-.20],['r',1.76,2.02,.18,-.04],['l',2.04,2.28,-.17,.12]], keys:[
  { t:0, ...G }, { t:.18, c:[10,-13,2], h:[26,-26,.42], w:[52,40], s:.14, p:[.01,-.10,-.01], look:3 }, { t:.48, c:[-7,-15,2], h:[13,44,.46], w:[20,92], s:.19, p:[.02,.01,-.05], look:-6 }, { t:.66, c:[-15,-10,1], h:[6,66,.47], w:[6,132], s:.16, p:[.01,.02,-.06], look:3 }, { t:.77, c:[-16,-6,0], h:[4,70,.49], w:[2,139], s:.10, p:[.01,.02,-.04], look:5 },
  { t:.88, c:[-7,-1,0], h:[2,52,.54], w:[0,111], s:.02, p:[0,-.01,.02], look:6 }, { t:.97, c:[9,2,0], h:[2,14,.57], w:[0,57], s:-.05, p:[0,-.07,.06], look:3 }, { t:1.06, c:[27,2,0], h:[2,-33,.56], w:[0,-7], s:-.09, p:[0,-.14,.08], look:-4 },
  { t:1.14, c:[35,1,0], h:[2,-35,.54], w:[0,-3], s:-.09, p:[0,-.19,.08], look:-10 }, { t:1.28, c:[32,0,0], h:[2,-37,.54], w:[0,-7], s:-.07, p:[0,-.17,.06], look:-12 }, { t:1.60, c:[29,-3,0], h:[4,-36,.50], w:[2,-5], s:.06, p:[0,-.16,.04], look:-10 }, { t:1.96, c:[12,-9,1], h:[14,-23,.44], w:[24,32], s:.15, p:[0,-.08,0], look:-2 }, { t:2.40, ...G } ] };
const uppercut = { name:'Rising bell', side:'parryL', heavy:true, total:2.05, aim:.60, ...HURT.uppercut, hits:[{ at:.76, end:.94, by:'r', front:3.6 }], go:[[.38,0],[.72,1.15],[.92,1.3]], steps:[['r',.12,.40,.22,.14],['l',.40,.70,-.19,.28],['r',.80,1.00,.20,-.14],['r',1.38,1.64,.18,-.04],['l',1.66,1.90,-.17,.12]], keys:[
  { t:0, ...G }, { t:.32, c:[8,-40,6], h:[62,-22,.44], w:[110,22], s:.10, p:[.05,-.10,-.04] }, { t:.58, c:[16,-54,9], h:[74,-38,.46], w:[138,-14], s:.05, p:[.06,-.18,-.05], look:-6 },
  { t:.74, c:[17,-28,5], h:[44,-42,.52], w:[72,-18], s:-.02, p:[.03,-.17,.03], look:-10 }, { t:.84, c:[7,2,0], h:[12,-22,.57], w:[10,-6], s:-.07, p:[0,-.09,.08], look:-6 }, { t:.93, c:[-6,16,-3], h:[2,14,.56], w:[-2,42], s:-.06, p:[-.02,0,.07], look:-2 },
  { t:1.08, c:[-15,26,-5], h:[-8,54,.52], w:[-10,96], s:-.02, p:[-.03,.02,.02], look:4 }, { t:1.26, c:[-13,20,-4], h:[-6,56,.47], w:[-6,112], s:.07, p:[-.02,-.03,-.02], look:4 }, { t:1.46, c:[0,6,0], h:[2,24,.44], w:[10,96], s:.12, p:[0,-.09,-.01], look:0 }, { t:1.76, c:[4,-6,0], h:[16,-8,.43], w:[38,64], s:.12, p:[0,-.055,0] }, { t:2.05, ...G } ] };
const butt = { name:'Short knock', side:'parryL', total:1.35, aim:.36, chain:.80, ...HURT.butt, hits:[{ at:.48, end:.64, by:'r', front:3.4 }], go:[[.18,0],[.46,.8],[.60,.9]], steps:[['l',.16,.43,-.18,.24],['r',.46,.70,.19,-.10],['r',.76,.98,.18,-.04],['l',.96,1.18,-.17,.12]], keys:[
  { t:0, ...G }, { t:.18, c:[1,-26,3], h:[42,-10,.43], w:[74,42], s:.14, p:[.03,-.06,-.03] }, { t:.34, c:[0,-38,4], h:[54,-8,.45], w:[96,30], s:.13, p:[.04,-.07,-.04] },
  { t:.46, c:[7,-16,1], h:[36,-16,.51], w:[62,2], s:.08, p:[.01,-.09,.02] }, { t:.55, c:[11,6,-2], h:[6,-22,.54], w:[4,-16], s:.04, p:[-.01,-.10,.05] }, { t:.65, c:[10,20,-3], h:[-18,-18,.50], w:[-44,-9], s:.05, p:[-.03,-.09,.04] },
  { t:.80, c:[8,24,-3], h:[-26,-14,.46], w:[-60,8], s:.10, p:[-.03,-.07,.02] }, { t:1.35, ...G } ] };
// Runs up to 6 m with the hammer trailing behind him, and swings it out of the last step.
const RUN = { c:[20,-46,4], h:[70,-24,.45], w:[132,6], s:.04, look:-12 };
const charge = { name:'Running blow', side:'parryL', heavy:true, total:2.55, aim:1.05, ...HURT.charge, run:6.0, hits:[{ at:1.18, end:1.40, by:'r', front:3.4 }], go:[[.30,0],[1.14,4.8],[1.40,5.0]], steps:[['r',.06,.28,.22,.02],['l',.30,.54,-.15,.38],['r',.50,.76,.15,.42],['l',.72,.96,-.15,.42],['r',.90,1.12,.19,.30],['l',1.46,1.70,-.20,.34],['r',1.94,2.16,.18,-.04],['l',2.18,2.42,-.17,.12]], keys:[
  { t:0, ...G }, { t:.34, c:[12,-40,4], h:[62,-18,.44], w:[112,24], s:.10, p:[.03,-.13,-.06], look:-6 }, { t:.56, ...RUN, p:[.02,-.08,.05] }, { t:.70, ...RUN, p:[0,-.12,.06] }, { t:.82, ...RUN, p:[-.02,-.07,.06] }, { t:.98, ...RUN, c:[17,-54,6], h:[72,-20,.46], w:[136,8], p:[.02,-.13,.05], look:-10 }, { t:1.06, c:[14,-44,4], h:[64,-20,.50], w:[122,0], s:.03, p:[.02,-.14,.06], look:-6 },
  { t:1.17, c:[13,-14,1], h:[41,-21,.54], w:[76,-12], s:-.03, p:[.01,-.15,.08], look:-2 }, { t:1.28, c:[16,12,-3], h:[4,-25,.56], w:[4,-23], s:-.08, p:[.01,-.15,.09], look:0 }, { t:1.40, c:[17,36,-5], h:[-34,-18,.51], w:[-68,-12], s:-.07, p:[.02,-.14,.09] },
  { t:1.56, c:[18,47,-6], h:[-56,-9,.46], w:[-110,6], s:0, p:[.03,-.15,.10], look:-4 }, { t:1.74, c:[11,44,-5], h:[-57,-5,.44], w:[-120,20], s:.05, p:[.02,-.11,.05], look:-2 }, { t:2.00, c:[7,26,-3], h:[-34,-7,.42], w:[-80,46], s:.12, p:[0,-.07,.01], look:0 }, { t:2.55, ...G } ] };
// Turns round for someone behind him and ends up facing the other way. He turns to his right; the hammer trails on his left and comes round last.
// He steps round, one foot after the other, each set down before the next is raised.
const behind = { name:'No one behind me', side:'parryL', total:2.05, aim:0, turns:-180, ...HURT.behind, hits:[{ at:.70, end:1.04, by:'r', near:2.0 }], go:[[.34,0],[.84,1]], steps:[['r',.12,.31,.15,.06,0,.15],['l',.33,.55,-.13,.24,0,.15],['r',.56,.74,.20,.12,0,.15],['l',.75,.92,-.21,.07,0,.15],['r',.96,1.13,.18,-.04,0,.15],['l',1.46,1.70,-.17,.12,0,.09]], keys:[
  { t:0, ...G }, { t:.22, spin:4, c:[2,24,-3], h:[-20,-4,.42], w:[-36,50], s:.14, p:[-.02,-.06,0], look:-2 }, { t:.42, spin:-2, c:[3,44,-4], h:[-52,-6,.44], w:[-100,24], s:.10, p:[-.02,-.09,0] }, { t:.56, spin:-28, c:[4,45,-4], h:[-56,-10,.47], w:[-112,10], s:.05, p:[-.01,-.10,.01] },
  { t:.70, spin:-74, c:[7,28,-2], h:[-46,-17,.52], w:[-92,-4], s:-.02, p:[0,-.12,.03] }, { t:.84, spin:-124, c:[10,2,1], h:[-18,-22,.55], w:[-42,-18], s:-.07, p:[.01,-.12,.04] }, { t:.96, spin:-158, c:[11,-20,3], h:[12,-21,.55], w:[14,-19], s:-.08, p:[.01,-.12,.05] },
  { t:1.08, spin:-177, c:[10,-38,5], h:[38,-17,.52], w:[62,-10], s:-.05, p:[0,-.11,.04] }, { t:1.24, spin:-184, c:[8,-46,6], h:[58,-8,.46], w:[106,10], s:.02, p:[0,-.09,.02] }, { t:1.38, spin:-182, c:[7,-42,5], h:[57,-6,.44], w:[108,22], s:.08, p:[0,-.08,.01] }, { t:1.62, spin:-180, c:[6,-24,2], h:[38,-11,.43], w:[74,46], s:.12, p:[0,-.055,0] }, { t:2.05, ...G, spin:-180 } ] };
// Can't be parried: he drives the hammer into the ground and a wave of light runs out over the floor. Can be jumped.
const quake = { name:'Sunquake', side:'parryL', heavy:true, slam:true, total:2.95, aim:.80, ...HURT.quake, stops:[1.20], hits:[{ at:1.20, end:1.30, by:'r', ring:4.2 }], go:[[.72,0],[1.08,.5]], steps:[['r',.06,.34,.24,-.12],['l',.72,1.06,-.22,.18],['r',2.20,2.48,.18,-.04],['l',2.50,2.76,-.17,.12]], keys:[
  { t:0, ...G }, { t:.24, c:[18,-12,2], h:[24,-34,.44], w:[42,22], s:.14, p:[.01,-.17,-.01], look:4 }, { t:.62, c:[-8,-10,1], h:[9,52,.50], w:[12,90], s:.20, p:[0,.02,-.05], look:-10 }, { t:.82, c:[-18,-6,0], h:[3,72,.51], w:[2,131], s:.16, p:[0,.035,-.07], look:-6 }, { t:.92, c:[-20,-3,0], h:[2,75,.53], w:[0,138], s:.10, p:[0,.035,-.05], look:-2 },
  { t:1.02, c:[-12,0,0], h:[2,54,.56], w:[0,108], s:.02, p:[0,.01,.01], look:4 }, { t:1.11, c:[6,0,0], h:[2,12,.57], w:[0,56], s:-.05, p:[0,-.09,.05], look:2 }, { t:1.20, c:[28,0,0], h:[2,-36,.56], w:[0,-7], s:-.09, p:[0,-.20,.08], look:-6 },
  { t:1.29, c:[40,0,0], h:[2,-36,.52], w:[0,-3], s:-.09, p:[0,-.27,.08], look:-14 }, { t:1.46, c:[36,0,0], h:[2,-40,.53], w:[0,-7], s:-.07, p:[0,-.25,.06], look:-16 }, { t:1.94, c:[33,-2,0], h:[4,-39,.50], w:[2,-5], s:.05, p:[0,-.22,.05], look:-14 }, { t:2.36, c:[14,-8,1], h:[14,-24,.44], w:[24,30], s:.15, p:[0,-.10,0], look:-3 }, { t:2.95, ...G } ] };
// Can't be parried: two full turns, leaning back against the pull of the hammer.
const OUT = { c:[-3,16,-6], h:[-12,-14,.55], w:[-26,-14], s:-.08, look:2 };
// Short quick steps while he spins, one foot after the other. Each lands ahead of the turn and is left behind by it.
const ROUND = Array.from({ length:10 },(_,i) => { const a=.86+i*.15, r=i%2, x=r?.20:-.20, z=.02, y=i<2?.35:i>8?.4:.8; return [r?'r':'l',a,a+.15,x*Math.cos(y)+z*Math.sin(y),z*Math.cos(y)-x*Math.sin(y)]; });
const whirl = { name:'Whirling hammer', side:'parryL', heavy:true, total:3.30, aim:.80, turns:-720, dizzy:[2.55,3.10], ...HURT.whirl, hits:[0,1].map(i => ({ at:1.10+i*.60, end:1.69+i*.60, by:'r', near:2.2 })), go:[[.66,0],[1.12,2.3],[2.3,2.8]], steps:[['r',.12,.38,.22,-.10],['r',.66,.86,.20,.16],...ROUND,['l',2.42,2.62,-.24,.16],['r',2.66,2.86,.22,-.10],['l',2.94,3.14,-.17,.12],['r',3.10,3.28,.18,-.04]], keys:[
  { t:0, ...G }, { t:.36, spin:26, c:[4,34,-3], h:[-34,-6,.42], w:[-62,40], s:.09, p:[-.02,-.08,0] }, { t:.78, spin:44, c:[6,50,-5], h:[-56,-10,.45], w:[-108,14], s:.04, p:[-.03,-.14,0] },
  { t:1.04, spin:-6, c:[4,38,-6], h:[-34,-14,.53], w:[-66,-8], s:-.03, p:[-.01,-.11,-.02] }, { t:1.34, spin:-164, ...OUT, w:[-30,-14], p:[.02,-.08,-.06] }, { t:1.70, spin:-388, ...OUT, p:[-.02,-.09,-.06] }, { t:2.06, spin:-596, ...OUT, w:[-14,-14], p:[.02,-.08,-.06] },
  { t:2.34, spin:-706, c:[8,-6,2], h:[14,-20,.54], w:[24,-18], s:-.05, p:[.03,-.11,.02] }, { t:2.56, spin:-738, c:[15,-26,8], h:[34,-30,.50], w:[66,-16], s:0, p:[.07,-.13,.04], look:8 }, { t:2.84, spin:-714, c:[17,-2,-7], h:[16,-34,.47], w:[36,-12], s:.05, p:[-.05,-.13,.03], look:10 }, { t:3.30, ...G, spin:-720 } ] };
// His own special: the hammer held up to the sky until a shaft of light comes down. It hurts everyone near him and heals him by `heal` of his full health.
const UP = { c:[-8,0,0], h:[6,72,.60], w:[0,89], s:.02, p:[0,.02,0], look:-18 };
const light = { name:'Dawnfall', side:'parryL', heavy:true, total:4.20, aim:.60, heal:.25, arrives:2.40, raised:.60, trembles:[1.70,2.38,.5,8], shows:{ from:.60, to:3.40, f:[1,0,0] }, ...HURT.light, hits:[{ at:2.40, end:2.50, by:'r', ring:4.6 }], go:[[0,0],[1,0]], steps:[['r',.18,.46,.23,-.02],['l',.40,.66,-.23,.04],['r',3.52,3.76,.18,-.04],['l',3.78,4.02,-.17,.12]], keys:[
  { t:0, ...G }, { t:.24, c:[15,-6,0], h:[14,-30,.44], w:[20,46], s:.14, p:[0,-.14,.01], look:8 }, { t:.66, ...UP, h:[7,68,.57], w:[2,91], s:.10, p:[0,.01,0], look:-14 }, { t:1.05, ...UP, c:[-9,2,1], h:[6,70,.585], w:[-1.5,88], s:.07, p:[.012,.015,0], look:-19 }, { t:1.55, ...UP, c:[-11,-2,-1], h:[5,72,.60], w:[2,90.5], s:.04, p:[-.012,.022,0], look:-22 }, { t:2.05, ...UP, c:[-9,1.5,.8], h:[6,74,.61], w:[-1,88], s:.02, p:[.01,.028,0], look:-21 },
  { t:2.36, ...UP, c:[-12,0,0], h:[6,75,.615], w:[1,90], s:.01, p:[0,.032,0], look:-25 }, { t:2.45, ...UP, c:[-6,0,0], h:[6,71,.58], w:[0,87], s:.02, p:[0,-.02,0], look:-17 }, { t:2.72, ...UP, c:[-13,1,.5], h:[6,74,.60], w:[-1,91], s:.02, p:[.005,.02,0], look:-24 }, { t:3.04, ...UP, c:[-8,-2,0], h:[7,70,.57], w:[2,88], s:.05, p:[0,.01,0], look:-15 },
  { t:3.48, c:[14,-7,0], h:[18,-28,.45], w:[30,34], s:.13, p:[0,-.13,.01], look:5 }, { t:3.80, c:[4,-8,0], h:[20,-15,.44], w:[44,58], s:.10, p:[0,-.055,0], look:0 }, { t:4.20, ...G } ] };

// Spears of light out of the sky, an attack of its own: legs apart, the hammer thrust up and forwards in one hand, the other hand out towards the players. He thrusts it up again for every volley.
// calls: when he calls the first spear, and the last one before and after half health. Those between are spread evenly; how many there are is in paladin.js. Each lands `falls` later. alarm: when the red warning is over, here while he still lifts the hammer.
const CALLS=[.90,2.90,3.15], FALLS=1.0, MOST=25, BEAT=[0,1,2,3,4].map(i => .90+i*.50), CALL={ c:[-7,-26,0], h:[22,54,.55], w:[2,84], s:.04, p:[0,-.06,.03], l:[-.30,1.06,.52], ld:[-.05,.30,.95], look:-4, g:0 }, THRUST={ ...CALL, c:[-13,-30,0], h:[20,64,.60], w:[0,90], p:[0,-.02,.05], look:-12 };
const spears = { name:'Sunspears', side:'parryL', heavy:false, total:4.80, aim:.80, alarm:.75, raised:.60, ...HURT.spears, calls:CALLS, falls:FALLS, shows:{ from:.60, to:3.95, f:[1,0,0] }, hits:Array.from({ length:MOST },(_,i) => CALLS[0]+i*(CALLS[2]-CALLS[0])/(MOST-1)+FALLS).map(t => ({ at:+t.toFixed(3), end:+(t+.08).toFixed(3), by:'r', ring:1.2 })), go:[[0,0],[1,0]], steps:[['r',.14,.42,.26,-.16],['l',.40,.68,-.24,.16],['r',4.16,4.38,.18,-.04],['l',4.40,4.62,-.17,.12]], keys:[
  { t:0, ...G }, { t:.28, c:[14,8,0], h:[4,-30,.44], w:[-14,30], s:.12, p:[0,-.13,0], look:6 }, { t:.68, ...CALL }, ...BEAT.flatMap(b => [{ t:b-.06, ...CALL, h:[24,50,.53], p:[0,-.09,.02] }, { t:b+.10, ...THRUST }, { t:b+.34, ...CALL }]),
  { t:3.90, ...CALL, c:[-9,-24,0] }, { t:4.24, c:[8,-14,0], h:[22,-10,.45], w:[34,48], s:.10, p:[0,-.10,.01], g:.6, look:2 }, { t:4.80, ...G } ] };

const fill = m => { let last={ ...G }; for (const k of m.keys) { for (const c in G) if (!(c in k)) k[c]=last[c]; last=k; } return m; };
export const PALADIN_MOVES = Object.fromEntries(Object.entries({ swing, backswing, overhead, uppercut, butt, charge, behind, behindL:other(behind), quake, whirl, light, spears }).map(([k,m]) => [k,fill({ ...m, id:k, hits:m.hits.map(h => ({ damage:m.damage, posture:m.posture, heavy:!!m.heavy, side:m.side, tall:2.9, ...h })), turns:k==='behindL'?180:m.turns||0 })]));
export const PALADIN_UNPARRYABLE = ['quake','whirl','light','spears'];

// Kneeling, leaning on the hammer with its head on the floor.
const KNEEL = [['l',.05,.33,-.17,-.30,.03],['r',.24,.42,.18,.22]], K1 = { p:[0,-.30,.02], h:[20,-4,.52], w:[4,-23], s:0, g:0, l:[-.24,.50,.34], ld:[0,-.5,.86] };
export const PALADIN_CLIPS = Object.fromEntries(Object.entries({
  guard:{ total:1, keys:[{ t:0, ...G }] },
  recoil:{ total:.85, steps:[['r',.06,.26,.21,-.30],['l',.48,.66,-.17,.12],['r',.64,.82,.18,-.04]], keys:[{ t:0, ...G }, { t:.14, c:[-18,-20,3], p:[.02,-.03,-.10], h:[30,28,.44], w:[62,102], s:.05, look:-6 }, { t:.34, c:[-13,-24,4], p:[.03,-.08,-.12], h:[38,10,.42], w:[88,84], s:.08, look:-2 }, { t:.85, ...G }] },
  stagger:{ total:3.0, steps:[...KNEEL,['l',2.52,2.80,-.17,.12],['r',2.76,2.96,.18,-.04]], keys:[{ t:0, ...G, c:[-16,10,0] }, { t:.38, ...K1, c:[24,6,3], look:16 }, { t:.60, ...K1, c:[18,4,2], look:12 }, { t:1.2, ...K1, c:[25,-3,-3], look:20 }, { t:2.0, ...K1, c:[20,3,2], look:16 }, { t:2.5, ...K1, c:[25,0,0], look:14 }, { t:3.0, ...G }] },
  // A critical strike. He begins on his knee; feet: where they stand then. Until .35 the weapon is in him: he holds himself up on the hammer, its head on one spot, and is folded over it.
  // Then it is torn out, he is thrown back, and catches himself on the hammer again. boss-view.js adds the pull of each weapon.
  struck:{ total:1.5, feet:{ r:[.18,0,.22], l:[-.17,.03,-.30] }, steps:[['r',.36,.54,.23,-.24],['l',.58,.80,-.22,-.04],['l',1.00,1.20,-.17,.12],['r',1.16,1.40,.18,-.04]], keys:[{ t:0, ...G, ...K1, c:[25,0,0], look:14 },
    { t:.08, c:[20,3,2], p:[0,-.30,-.01], h:[20, -4, 0.57], w:[3, -24], look:18 }, { t:.22, c:[32,-3,-2], p:[0,-.28,.045], h:[19, 2, 0.42], w:[7, -25], l:[-.10,.72,.30], ld:[.5,.1,.86], look:-10 }, { t:.35, c:[37,-6,-3], p:[.01,-.27,.06], h:[18, -12, 0.47], w:[4, -20], look:-22 },
    { t:.50, c:[-27,-24,9], p:[.02,-.15,-.17], h:[44,-2,.46], w:[74,24], l:[-.60,.86,.02], ld:[-.70,.55,-.30], look:-26 }, { t:.64, c:[-20,-31,8], p:[.04,-.16,-.18], h:[42,-18,.48], w:[58,2], look:-6 },
    { t:.84, c:[14,-14,6], p:[.05,-.17,-.03], h:[24, -37, 0.31], w:[18, -15], l:[-.44,.52,.26], ld:[-.3,-.3,.9], look:10 }, { t:1.02, c:[19,-8,4], p:[.04,-.16,.01], h:[38, -42, 0.33], w:[18, -15], look:12 }, { t:1.22, c:[10,-8,1], p:[.01,-.08,0], h:[22,-16,.44], w:[36,22], g:.3, look:2 }, { t:1.5, ...G }] },
  // shows: holds the head this way from and to these times. In the vow its two faces point to his left and right, so that its long side is what the player sees
  // half his health gone: he goes down on one knee over his hammer, then rises and lifts it with one hand, fist on his heart (burst)
  ignite:{ total:2.4, burst:.75, shows:{ from:.70, to:1.90, f:[1,0,0] }, steps:[...KNEEL,['l',.46,.72,-.24,.04],['r',.58,.80,.24,.02],['l',1.92,2.12,-.17,.12],['r',2.12,2.32,.18,-.04]], keys:[{ t:0, ...G }, { t:.30, ...K1, c:[23,0,0], look:20 }, { t:.43, ...K1, c:[25,1,0], p:[0,-.31,.02], w:[5,-25], look:23 }, { t:.60, c:[8,-6,0], p:[0,-.12,.02], h:[32,16,.52], w:[38,24], look:4 }, { t:.77, c:[-15,-10,0], p:[0,.03,0], h:[40,65,.57], w:[80,90], s:0, l:[-.06,.88,.28], ld:[.5,.5,.6], g:0, look:-20 }, { t:.95, c:[-11,-9,0], p:[0,.01,0], h:[40,62,.55], w:[82,86], look:-17 }, { t:1.35, c:[-14,-8,1], p:[0,.02,0], look:-21 }, { t:1.85, c:[-12,-10,0], h:[40,64,.56], w:[84,87], look:-18 }, { t:2.4, ...G }] },
  defeat:{ total:2.4, steps:[['r',.10,.30,.20,-.14],['l',.36,.72,-.18,-.26,.02],['r',.60,.92,.18,-.22,.02],['l',1.40,1.72,-.18,-.36,.05],['r',1.42,1.76,.18,-.36,.05]], keys:[{ t:0, ...G }, { t:.25, c:[-14,8,4], p:[0,-.04,-.06], h:[62,4,.46], w:[112,34], l:[-.60,.96,.0], ld:[-.7,.6,-.3], g:0, look:-12 }, { t:.90, p:[0,-.36,.02], c:[14,4,2], h:[56,-50,.55], w:[42,3], l:[-.46,.42,.28], ld:[-.55,-.28,.78], look:14 }, { t:1.30, p:[0,-.35,.03], c:[20,0,-2], look:20 }, { t:1.75, p:[0,-.42,.16], c:[84,0,0], h:[68,-4,.56], w:[40,1], l:[-.56,.20,.80], ld:[-.62,-.08,.78], look:-24 }, { t:2.4, p:[0,-.42,.16], c:[85,0,0], look:-24 }] },
  // the players are beaten: he plants the hammer and bows his head
  victory:{ total:1.4, keys:[{ t:0, ...G }, { t:.35, c:[-7,-6,0], h:[10,26,.44], w:[30,60], look:-4 }, { t:.75, c:[4,0,0], h:[8,14,.46], w:[60,-60], look:4 }, { t:1.0, c:[2,0,0], h:[8,20,.47], w:[60,-88], look:4 }, { t:1.4, c:[9,0,0], h:[8,20,.47], w:[60,-88], look:16 }] },
}).map(([k,m]) => [k,fill(m)]));

// ---------- sampling ----------
const ease = x => x<=0?0:x>=1?1:x*x*(3-2*x);
// Smooth through the keys without overshooting (a monotone cubic).
function smooth(t, a, b, c, d, get) {
  const h=c.t-b.t, u=(t-b.t)/h, y0=get(b), y1=get(c), s=(y1-y0)/h, sl=(p,q,r) => { const m0=(get(q)-get(p))/(q.t-p.t), m1=(get(r)-get(q))/(r.t-q.t); return m0*m1<=0?0:2*m0*m1/(m0+m1); };
  const m0=a?sl(a,b,c):0, m1=d?sl(b,c,d):0, u2=u*u, u3=u2*u; return isFinite(s)?y0*(2*u3-3*u2+1)+h*m0*(u3-2*u2+u)+y1*(3*u2-2*u3)+h*m1*(u3-u2):y1; }
// Every clip is worked out once, 120 times a second: through the keys, then rounded off, so that nothing starts or stops from one moment to the next except where the hammer meets the ground.
// Hips and chest run ahead of the hands. When the hammer hits the ground only the hammer and the hands stop; the body goes on down.
const TURN=1/120, SOFT=.030, LEAD={ p:.06, c:.05 }, HARD=['h','w','s'], baked=new WeakMap();
function bake(clip) {
  const K=clip.keys, n=Math.max(1,Math.round(clip.total/TURN)), wide=Math.ceil(2.6*SOFT/TURN), bell=Array.from({ length:wide+1 },(_,i) => Math.exp(-.5*(i*TURN/SOFT)**2)), out={};
  for (const ch in G) { const size=Array.isArray(G[ch])?G[ch].length:0, stops=HARD.includes(ch)?clip.stops||[]:[], hard=k => k&&stops.some(q => Math.abs(q-k.t)<1e-6);
    const at=(t,j) => { const get=k => j<0?k[ch]:k[ch][j]; if (t<=K[0].t||K.length===1) return get(K[0]); if (t>=K.at(-1).t) return get(K.at(-1)); let i=1; while (K[i].t<t) i++; const a=K[i-2], b=K[i-1], c=K[i];
      if (hard(c)) { const h=c.t-b.t, s=(get(c)-get(b))/h, q=(get(b)-get(a))/(b.t-a.t), m0=q*s>0?2*q*s/(q+s):0, m1=Math.abs(m0)<Math.abs(s)?1.6*s-.6*m0:s, u=(t-b.t)/h, u2=u*u, u3=u2*u; return get(b)*(2*u3-3*u2+1)+h*m0*(u3-2*u2+u)+get(c)*(3*u2-2*u3)+h*m1*(u3-u2); } // still gaining speed as it lands
      return smooth(t,hard(b)?null:a,b,c,K[i+1],get); };
    const one=j => { const raw=new Float64Array(n+1), res=new Float64Array(n+1), lead=LEAD[ch]||0; for (let i=0;i<=n;i++) raw[i]=at(i*TURN+lead*Math.min(1,i*TURN/.15),j);
      for (let i=0;i<=n;i++) { let a=0, w=0, m=Math.min(wide,i,n-i); for (const q of stops) m=Math.min(m,Math.max(0,Math.floor(Math.abs(i-q/TURN)+1e-6))); for (let q=-m;q<=m;q++) { const b=bell[Math.abs(q)]; a+=raw[i+q]*b; w+=b; } res[i]=a/w; } return res; };
    out[ch]=size?Array.from({ length:size },(_,j) => one(j)):one(-1); }
  // The hips turn less than the chest and before it. What hangs loose, the cape and the long hair, comes after: trail is how far it is behind the chest's bend, turn and lean.
  const at=(a,t) => { const x=Math.max(0,Math.min(n,t/TURN)), i=Math.floor(x), j=Math.min(n,i+1); return a[i]+(a[j]-a[i])*(x-i); }, soon=(a,t,d) => at(a,t+d*Math.min(1,t/.15)), most=(x,m) => m*Math.tanh(x/m), all=fn => Array.from({ length:n+1 },(_,i) => fn(i*TURN));
  const past=(a,t) => { let s=0; for (let k=1;k<=8;k++) s+=at(a,t-k*.025); return s/8-at(a,t); };
  out.hips=[all(t => .35*soon(out.c[0],t,.05)),all(t => .58*soon(out.c[1],t,.09))]; out.trail=[all(t => most(past(out.c[0],t),22)),all(t => most(past(out.c[1],t)+past(out.spin,t),38)),all(t => most(past(out.c[2],t),12))];
  return { n, out }; }
const aimed=(az, el) => { const a=az*R, e=el*R; return [Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)]; };
// How far the body has travelled at t, at a fighter's size. far: as in the fight, 1 is as drawn. In a turn to someone behind him he goes backwards, seen from where he began.
const gone=(clip,t,far) => clip.go?along(clip.go,t)*far/SCALE*(Math.abs(clip.turns)===180?-1:1):0;
// On the floor a foot stays on its spot, and keeps its direction, while the body moves and turns over it.
function foot(clip, t, k, far, turn) {
  const home=clip.feet?.[k]||(k==='r'?G.fr:G.fl), floor=(x,z,u) => { const a=turn(u)*R, c=Math.cos(a), s=Math.sin(a); return [x*c-z*s,z*c+x*s+gone(clip,u,far),turn(u)]; }; let at=floor(home[0],home[2],0), y=home[1];
  for (const [f,a,b,tx,tz,ty=0,lift=0] of clip.steps) { if (f!==k||t<=a) continue; const to=floor(tx,tz,b), u=Math.min(1,(t-a)/(b-a)), e=u*u*u*(u*(6*u-15)+10), from=at; at=from.map((v,j) => v+(to[j]-v)*e); y=y+(ty-y)*e+(u<1?Math.sin(Math.PI*u)**1.5*Math.max(lift,Math.min(.09,.045+.10*Math.hypot(to[0]-from[0],to[1]-from[1]))):0); }
  const a=-turn(t)*R, c=Math.cos(a), s=Math.sin(a), z=at[1]-gone(clip,t,far); return [[at[0]*c-z*s,y,z*c+at[0]*s],at[2]-turn(t)]; }
function posed(clip, t, far=1) {
  let b=baked.get(clip); if (!b) baked.set(clip,b=bake(clip)); const read=(a,t) => { const u=Math.max(0,Math.min(b.n,t/TURN)), i=Math.floor(u), j=Math.min(b.n,i+1); return a[i]+(a[j]-a[i])*(u-i); }, o={}; for (const ch in b.out) o[ch]=Array.isArray(b.out[ch])?b.out[ch].map(a => read(a,t)):read(b.out[ch],t);
  o.up=0; o.toes=[0,0]; if (clip.steps) for (const [i,k] of [[0,'r'],[1,'l']]) [o['f'+k],o.toes[i]]=foot(clip,t,k,far,u => read(b.out.spin,u));
  if (clip.trembles) { const [from,to,much,often]=clip.trembles, u=(t-from)/(to-from); if (u>0&&u<1) o.w[0]+=much*4*u*(1-u)*Math.sin((t-from)*often*2*Math.PI); } return hands(o); }
// From angles to places: r, the right hand, and rd, where the hammer points.
function hands(o) { const c=trunk(o).chest, d=aimed(o.h[0],o.h[1]); o.r=add(put(c,[0,BODY.shoulder[1]-BODY.spine-.04,0]),d,o.h[2]); o.rd=aimed(...o.w); o.ld=unit(o.ld); return o; }
const across = (v, y) => unit(sub(v,y.map(q => q*dot(v,y)))); // the part of v that is square to the shaft
// The hammer has a flat face at both ends of its head, and blows land with one of them: during a hit a face points the way the head is moving.
// Before and after, the shaft turns in his fists by the shortest way, which is never more than a quarter turn, because either face will do.
const FRONT=[-.33,.55,-.30], tracks=new WeakMap();
function turnHead(clip) {
  const n=Math.max(1,Math.round(clip.total/TURN)), at=i => Math.min(clip.total,i*TURN), Q=[], P=[], A=[], base=[], want=[];
  for (let i=0;i<=n;i++) { const q=posed(clip,at(i)), b=bossBones({ ...q, f:FRONT }).stick_r, whole=frame([0,0,0],0,q.spin,0); Q.push(q); P.push(add(b.at,b.y,BODY.mallow-q.s)); A.push(whole); P[i]=add(P[i],[0,0,1],clip.go?along(clip.go,at(i))/SCALE:0); base.push(across(i?base[i-1]:FRONT,q.rd)); }
  const speed=i => { const a=Math.max(0,i-1), b=Math.min(n,i+1), v=sub(P[b],P[a]).map(x => x/((b-a)*TURN)), w=A[i]; return [dot(v,w.x),dot(v,w.y),dot(v,w.z)]; }, turnTo=(i,z) => { const x=cross(Q[i].rd,base[i]); return Math.atan2(dot(z,x),dot(z,base[i])); };
  const near=(a,b) => a+Math.PI*Math.round((b-a)/Math.PI); // the same turn, or half a turn further, whichever is closest to b
  let last=0; const blows=(clip.raised?[]:clip.hits||[]).map(h => [Math.max(0,Math.round((h.at-.06)/TURN)),Math.min(n,Math.round(h.end/TURN))]);
  if (clip.dizzy) blows.splice(0,blows.length,[blows[0][0],blows.at(-1)[1]]); // the whirl is one long blow
  // One face for the whole blow, the one that suits the fastest part of it best, and it is in place a while before.
  for (const [a,b] of blows) { let c=0, d=0; for (let i=a;i<=b;i++) { const v=speed(i), y=Q[i].rd, flat=sub(v,y.map(q => q*dot(v,y))), l=len(flat), w=turnTo(i,flat); c+=l**4*Math.cos(2*w); d+=l**4*Math.sin(2*w); } last=near(Math.atan2(d,c)/2,last); for (let i=Math.max(0,a-Math.round(.08/TURN));i<=b;i++) want[i]=last; }
  if (clip.shows) for (let i=Math.round(clip.shows.from/TURN);i<=Math.round(clip.shows.to/TURN);i++) want[i]=last=near(turnTo(i,across(clip.shows.f,Q[i].rd)),last);
  const keys=want.map((a,i) => [i,a]).filter(k => k), free=clip.chain?Math.round(clip.chain/TURN):0; if (!keys.length) keys.push([0,0]);
  if (keys[0][0]>0) keys.unshift([0,0]); const end=keys.at(-1); if (end[0]<n) { if (free>end[0]) keys.push([free,end[1]]); keys.push([n,near(turnTo(n,across(FRONT,Q[n].rd)),end[1])]); }
  let k=0; return Q.map((q,i) => { while (k<keys.length-2&&keys[k+1][0]<=i) k++; const [a,u]=keys[k], [b,v]=keys[Math.min(k+1,keys.length-1)], w=b>a?u+(v-u)*(b-a>2?ease((i-a)/(b-a)):(i-a)/(b-a)):u, x=cross(q.rd,base[i]); return add(base[i].map(c => c*Math.cos(w)),x,Math.sin(w)); }); }
export function bossPose(clip, t, far=1) {
  const o=posed(clip,t,far); let F=tracks.get(clip); if (!F) tracks.set(clip,F=turnHead(clip)); const u=Math.max(0,Math.min(F.length-1,t/TURN)), i=Math.floor(u), a=F[i], b=F[Math.min(F.length-1,i+1)]; o.f=across(add(a,sub(b,a),u-i),o.rd); return o; }
export const mixPose = (a, b, k) => { const o={}; if (dot(a.f,b.f)<0) b={ ...b, f:b.f.map(v => -v) }; for (const c in a) o[c]=Array.isArray(a[c])?a[c].map((x,j) => x+(b[c][j]-x)*k):a[c]+(b[c]-a[c])*k; o.rd=swung(unit(a.rd),unit(b.rd),k); o.ld=swung(unit(a.ld),unit(b.ld),k); return o; };
// From one direction to another the way a swing goes, not straight through his body.
const swung = (a,b,k) => { const w=Math.acos(Math.max(-1,Math.min(1,dot(a,b)))); if (w<.01) return unit(add(a,sub(b,a),k)); let n=cross(a,b); n=len(n)<.02?[0,1,0]:unit(n); return unit(add(a.map(v => v*Math.cos(w*k)),cross(n,a),Math.sin(w*k))); };
export const along = (go, t) => { if (t<=go[0][0]) return go[0][1]; for (let i=1;i<go.length;i++) if (t<=go[i][0]) return go[i-1][1]+(go[i][1]-go[i-1][1])*ease((t-go[i-1][0])/(go[i][0]-go[i-1][0])); return go.at(-1)[1]; };
// Heavy steps. phase 0..1 is one step with each foot; f and s are -1..1, how much of it goes forwards and to the right.
export const STRIDE = { cycle:1.30, speed:2.6 };
export function bossWalk(phase, f, s, k) {
  const o=bossPose(PALADIN_CLIPS.guard,0), foot=u => { u=((u%1)+1)%1; return u<.6?[.5-u/.6,0]:[-.5+(u-.6)/.4,Math.sin((u-.6)/.4*Math.PI)*.12]; }, L=.36*k, a=foot(phase), b=foot(phase+.5), w=Math.sin(phase*2*Math.PI), late=Math.sin(phase*2*Math.PI-.7);
  const wide=(x,y) => x+(y-x)*k; o.fr=[.18+a[0]*L*s,a[1]*k,wide(-.04,.02)+a[0]*L*f*1.5]; o.fl=[-.17+b[0]*L*s,b[1]*k,wide(.12,.02)+b[0]*L*f*1.5]; o.p=[.04*w*k,-.04-.01*k+.025*k*Math.cos(phase*4*Math.PI),0]; o.c=[5+(1+4*Math.max(0,f))*k,-8+8*w*k,-4*w*k]; o.hips=[o.c[0]*.35,-4.6+7*Math.sin(phase*2*Math.PI+.5)*k]; o.trail=[-3*k*Math.max(0,f),-5*late*k,3*late*k];
  o.h=[o.h[0]+4*late*k,o.h[1]+2*late*k,o.h[2]]; o.w=[o.w[0]+5*late*k,o.w[1]-4*Math.cos(phase*4*Math.PI-1)*k]; return hands(o); }

// ---------- skeleton ----------
// Bones as [right, up, forward] columns: { at, x, y, z }, all still at a fighter's size and from his own middle on the floor.
// x points right, y up along the part (for arms, legs and sticks: from the joint outwards), z forwards.
const add=(a,b,k=1) => [a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k], sub=(a,b) => add(a,b,-1), dot=(a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len=a => Math.sqrt(dot(a,a)), unit=a => { const l=len(a)||1; return [a[0]/l,a[1]/l,a[2]/l]; };
const cross=(a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], R=Math.PI/180;
// yaw: right shoulder forwards; pitch: bending forwards; roll: leaning to his right
const turned = (v, pitch, yaw, roll) => { let [x,y,z]=v, c=Math.cos(roll*R), s=Math.sin(roll*R); [x,y]=[x*c+y*s,y*c-x*s]; c=Math.cos(pitch*R); s=Math.sin(pitch*R); [y,z]=[y*c-z*s,z*c+y*s]; c=Math.cos(yaw*R); s=Math.sin(yaw*R); return [x*c-z*s,y,z*c+x*s]; };
const frame = (at, p, y, r) => ({ at, x:turned([1,0,0],p,y,r), y:turned([0,1,0],p,y,r), z:turned([0,0,1],p,y,r) });
const put = (b, v) => add(add(add(b.at,b.x,v[0]),b.y,v[1]),b.z,v[2]);
const pointing = (at, dir, front) => { const y=unit(dir), z=unit(sub(front,y.map(q => q*dot(front,y)))); return { at, y, z, x:cross(y,z) }; };
const bend = (a, b, l1, l2, pole) => { let d=sub(b,a), L=len(d), far=l1+l2-.004; const y=unit(d); if (L>far) { b=add(a,y,far); L=far; } L=Math.max(L,Math.abs(l1-l2)+.01); const x=(l1*l1-l2*l2+L*L)/(2*L), h=Math.sqrt(Math.max(0,l1*l1-x*x)), n=unit(sub(pole,y.map(q => q*dot(pole,y)))); return [add(add(a,y,x),n,h),b]; };
// Both hands on one shaft: moves the hammer as little as needed for both arms to reach it.
function hold(q, chest) {
  const S=BODY, rd=unit(q.rd), far=S.upper+S.fore-.01, near=Math.abs(S.upper-S.fore)+.12, sh=k => put(chest,[S.shoulder[0]*k,S.shoulder[1]-S.spine,0]), R=sh(1), L=sh(-1); let r=q.r, l=q.l;
  const pull=(h,s) => { const d=sub(h,s), n=len(d)||1, m=Math.max(near,Math.min(far,n)); return add(s,d,m/n); };
  for (let i=0;i<24;i++) { r=pull(r,R); const on=add(r,rd,-GRIP-q.s), to=pull(on,L); r=add(r,sub(to,on),q.g*.7); }
  r=pull(r,R); l=pull(add(q.l,sub(add(r,rd,-GRIP-q.s),q.l),q.g),L);
  return { r, l, rd, ld:unit(add(q.ld,sub(rd,q.ld),q.g)) }; }
// Hips and chest of a pose, before he is lifted or turned.
function trunk(q) { const [pitch,yaw,roll]=q.c, pelvis=frame([q.p[0],BODY.hip+q.p[1],q.p[2]],...q.hips,roll*.4); return { pelvis, chest:frame(put(pelvis,[0,BODY.spine-BODY.hip,0]),pitch,yaw,roll) }; }
export function bossBones(q) {
  const B={}, [pitch,yaw,roll]=q.c, S=BODY, whole=frame([0,q.up,0],0,q.spin,0), W=v => put(whole,v), D=v => sub(put(whole,v),whole.at);
  const L=trunk(q);
  L.head=frame(put(L.chest,[0,S.neck-S.spine,0]),pitch*.35+q.look,yaw*.25,roll*.5);
  const H=hold(q,L.chest);
  for (const [s,k] of [['r',1],['l',-1]]) {
    const sh=put(L.chest,[S.shoulder[0]*k,S.shoulder[1]-S.spine,0]), [el,hand]=bend(sh,H[s],S.upper,S.fore,add(L.chest.x.map(v => v*k*.9),[0,-.8,-.3]));
    L['arm_'+s]=pointing(sh,sub(el,sh),L.chest.z); L['fore_'+s]=pointing(el,sub(hand,el),L.chest.z); L['stick_'+s]=pointing(hand,H[s+'d'],Math.abs(H[s+'d'][1])>.9?[0,0,1]:[0,1,0]);
    const f=q['f'+s], hip=put(L.pelvis,[S.hipX*k,0,0]), [knee,ankle]=bend(hip,[f[0],f[1]+S.ankle,f[2]],S.thigh,S.shin,[k*.25,0,1]);
    L['thigh_'+s]=pointing(hip,sub(knee,hip),[0,0,1]); L['shin_'+s]=pointing(knee,sub(ankle,knee),[0,0,1]); L['foot_'+s]=frame(ankle,Math.min(50,f[1]*160),-k*8+(q.toes?q.toes[k>0?0:1]:0),0); }
  const [a,b,c]=q.trail||[0,0,0]; L.cape=frame(put(L.chest,[0,.24,-.21]),pitch+Math.max(-4,a)*.8-Math.abs(b)*.25,yaw+b*.6,roll-b*.35+c); L.hair=frame(put(L.head,[0,.30,-.12]),pitch*.35+q.look+Math.max(-3,a)*.6-Math.abs(b)*.18,yaw*.25+b*.35,roll*.5-b*.4+c); // hang loose
  const y=L.stick_r.y, z=across(q.f,y); L.hammer={ at:add(L.stick_r.at,y,-q.s), y, z, x:cross(y,z) }; // turns in his fist, so it has a bone of its own
  for (const k in L) { const b=L[k]; B[k]={ at:W(b.at), x:D(b.x), y:D(b.y), z:D(b.z) }; } return B; }
// Where the sticks are, in real metres: [fist, middle of the marshmallow] for each hand. This is what hits.
export function bossSticks(q) { const B=bossBones(q), a=B.hammer; return { r:[B.stick_r.at,add(a.at,a.y,BODY.mallow)].map(v => v.map(x => x*SCALE)) }; }
// For every blow that swings the head at someone: how far in front of him the head is as it comes past, and by what share of go he has travelled then.
// reach is where the middle of the player should be: he steps up, or back, until that is so.
export const BLOWS = Object.fromEntries(Object.entries(PALADIN_MOVES).filter(([,m]) => !m.hits[0].ring).map(([k,m]) => { const h=m.hits[0], back=Math.abs(m.turns)===180?-1:1; let best=null;
  for (let t=h.at;t<=h.end;t+=TURN) { const [,p]=bossSticks(bossPose(m,t)).r, off=Math.abs(p[0])+4*Math.max(0,p[1]-1.7)+(p[2]*back<0?9:0); if (!best||off<best.off-.02) best={ off, t, reach:Math.abs(p[2]) }; }
  return [k,{ t:best.t, reach:best.reach, share:Math.max(along(m.go,best.t),.6*m.go.at(-1)[1]) }]; }));
// How far the left fist is from its place on the shaft, for poses with both hands on it. Should stay near zero.
export const bossStretch = q => { if (q.g<.99) return 0; const B=bossBones(q), r=B.stick_r; return len(sub(B.stick_l.at,add(r.at,r.y,-GRIP-q.s))); };
