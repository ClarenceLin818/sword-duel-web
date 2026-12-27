// The boss of Ember Isle, "Big Toast": a giant scout with a marshmallow stick in each hand. His size, moves and skeleton.
// No drawing and no rules here, only numbers, so that both games can use it. Made to be copied as it is.
// Poses are drawn at a fighter's size and grown by SCALE. Metres, seconds, degrees; [right, up, forward], as in moves.js.
export const SCALE = 3;
export const BODY = { hip:.56, spine:.66, shoulder:[.29,1.05,0], neck:1.13, head:1.43, upper:.30, fore:.32, thigh:.27, shin:.25, hipX:.13, ankle:.06, stick:1.00, mallow:.90, thick:.12 };
// upper, fore: arm lengths, the second up to the middle of the fist. stick: how far it stands out of the fist; mallow: the middle of the marshmallow; thick: its radius.

const G = { p:[0,-.04,0], c:[6,0,0], r:[.46,.74,.30], rd:[.22,.62,.75], l:[-.46,.74,.30], ld:[-.22,.62,.75], fr:[.17,0,.08], fl:[-.17,0,-.06], look:0, spin:0, up:0 };
// The same pose or move with left and right swapped.
const flip = v => [-v[0],v[1],v[2]];
const mirror = k => { const o={ ...k }; if (k.c) o.c=[k.c[0],-k.c[1],-k.c[2]]; if (k.p) o.p=flip(k.p); if (k.spin!=null) o.spin=-k.spin; for (const [a,b] of [['r','l'],['rd','ld'],['fr','fl']]) { delete o[a]; delete o[b]; } for (const [a,b] of [['r','l'],['rd','ld'],['fr','fl']]) { if (k[a]) o[b]=flip(k[a]); if (k[b]) o[a]=flip(k[b]); } return o; };
const other = m => ({ ...m, side:m.side==='parryL'?'parryR':'parryL', keys:m.keys.map(mirror), hits:m.hits.map(h => ({ ...h, by:h.by==='r'?'l':h.by==='l'?'r':h.by })) });

// hits: when each blow can land and with what. by: r, l or both sticks; ring: also hits everyone standing within this many metres of him;
// front: also hits everyone straight ahead of him up to this far, where his fists come down;
// near: also hits everyone this close to him, on every side, so that nobody is safe against his legs in a turn.
// go: how far he travels, in real metres, by time. aim: until when he still turns to the player. open: from here he can do the next thing.
const swat = { name:'Swat', side:'parryL', total:1.45, aim:.55, chain:.92, damage:12, posture:12, hits:[{ at:.68, end:.88, by:'r' }], go:[[.45,0],[.78,1.1]], keys:[
  { t:0, ...G }, { t:.30, c:[-2,-34,4], r:[.72,1.00,-.10], rd:[.50,.62,-.60], l:[-.36,.72,.34], p:[0,-.05,-.04] },
  { t:.56, c:[-4,-42,5], r:[.73,1.06,-.14], rd:[.42,.70,-.58], p:[.02,-.06,-.05], fr:[.20,.05,-.02] },
  { t:.68, c:[6,-18,0], r:[.70,.80,.22], rd:[.84,-.34,.42], fr:[.18,0,.24] }, { t:.76, c:[14,8,-3], r:[.42,.66,.52], rd:[.22,-.46,.86], p:[0,-.12,.05] },
  { t:.82, c:[16,28,-5], r:[.10,.66,.54], rd:[-.46,-.42,.78] }, { t:.90, c:[15,40,-6], r:[-.10,.76,.42], rd:[-.90,-.18,.38], p:[-.02,-.10,.04] },
  { t:1.08, c:[14,40,-6], r:[-.10,.78,.40], rd:[-.92,-.10,.36], fr:[.18,0,.24] }, { t:1.45, ...G } ] };
// The same blow with the other stick, out of the end of the first.
const swat2 = { ...other(swat), name:'Back swat', total:1.35, aim:.38, chain:.80, hits:[{ at:.52, end:.72, by:'l' }], go:[[.30,0],[.62,1.0]], keys:[
  { t:0, ...G, c:[14,40,-6], r:[-.10,.78,.40], rd:[-.92,-.10,.36], fr:[.18,0,.24] }, { t:.22, c:[0,38,-4], l:[-.72,1.00,-.10], ld:[-.50,.62,-.60], r:[.34,.74,.36], rd:[.1,.55,.83] },
  { t:.40, c:[-4,42,-5], l:[-.73,1.06,-.14], ld:[-.42,.70,-.58], p:[-.02,-.06,-.05], fl:[-.20,.05,.02] },
  { t:.52, c:[6,18,0], l:[-.70,.80,.22], ld:[-.84,-.34,.42], fl:[-.18,0,.24] }, { t:.60, c:[14,-8,3], l:[-.42,.66,.52], ld:[-.22,-.46,.86], p:[0,-.12,.05] },
  { t:.66, c:[16,-28,5], l:[-.10,.66,.54], ld:[.46,-.42,.78] }, { t:.74, c:[15,-40,6], l:[.10,.76,.42], ld:[.90,-.18,.38] },
  { t:.92, c:[14,-40,6], l:[.10,.78,.40], ld:[.92,-.10,.36], fl:[-.18,0,.24], fr:[.18,0,.10] }, { t:1.35, ...G } ] };
const smash = { name:'Double smash', side:'parryL', heavy:true, slam:true, total:2.00, aim:.60, damage:22, posture:20, hits:[{ at:.82, end:.94, by:'both', front:4.6 }], go:[[.60,0],[.86,1.2]], keys:[
  { t:0, ...G }, { t:.36, c:[-8,0,0], r:[.46,1.50,.02], rd:[.10,.84,-.54], l:[-.46,1.50,.02], ld:[-.10,.84,-.54], p:[0,-.02,-.04] },
  { t:.68, c:[-14,0,0], r:[.46,1.55,-.06], rd:[.08,.70,-.71], l:[-.46,1.55,-.06], ld:[-.08,.70,-.71], p:[0,0,-.06], fr:[.18,.10,.10] },
  { t:.77, c:[4,0,0], r:[.38,1.30,.42], rd:[.02,.62,.78], l:[-.38,1.30,.42], ld:[-.02,.62,.78], fr:[.18,.04,.26] },
  { t:.84, c:[24,0,0], r:[.27,.84,.64], rd:[-.08,-.38,.92], l:[-.27,.84,.64], ld:[.08,-.38,.92], p:[0,-.12,.05], fr:[.18,0,.32] },
  { t:.90, c:[32,0,0], r:[.24,.62,.62], rd:[-.10,-.52,.85], l:[-.24,.62,.62], ld:[.10,-.52,.85], p:[0,-.16,.05] },
  { t:1.45, c:[31,0,0], r:[.24,.62,.62], rd:[-.10,-.52,.85], l:[-.24,.62,.62], ld:[.10,-.52,.85], p:[0,-.16,.05], fr:[.18,0,.32] }, { t:2.00, ...G } ] };
// Four quick knocks, right, left, right, then both: the drum solo.
const UPr = { r:[.44,1.42,.18], rd:[.04,.92,-.38] }, UPl = { l:[-.44,1.42,.18], ld:[-.04,.92,-.38] }, DNr = { r:[.24,.72,.62], rd:[-.10,-.46,.88] }, DNl = { l:[-.24,.72,.62], ld:[.10,-.46,.88] };
const drum = { name:'Drum solo', side:'parryL', slam:true, total:2.55, aim:1.55, damage:8, posture:7, hits:[{ at:.70, end:.80, by:'r', front:4.4 },{ at:1.02, end:1.12, by:'l', side:'parryR', front:4.4 },{ at:1.34, end:1.44, by:'r', front:4.4 },{ at:1.78, end:1.88, by:'both', front:4.4, damage:14, posture:14, heavy:true }], go:[[.45,0],[.72,.6],[1.04,1.1],[1.36,1.6],[1.60,1.6],[1.80,2.4]], keys:[
  { t:0, ...G }, { t:.40, c:[-6,-10,0], ...UPr, ...UPl }, { t:.62, c:[-6,-14,0], ...UPr, ...UPl, p:[0,-.02,-.02] },
  { t:.73, c:[18,14,0], ...DNr, ...UPl, p:[0,-.08,.03] }, { t:.94, c:[4,10,0], r:[.40,1.10,.34], rd:[.05,.7,.71], ...UPl }, { t:1.05, c:[18,-14,0], ...UPr, ...DNl, p:[0,-.08,.03] },
  { t:1.26, c:[4,-10,0], ...UPr, l:[-.40,1.10,.34], ld:[-.05,.7,.71] }, { t:1.37, c:[18,14,0], ...DNr, ...UPl, p:[0,-.08,.03] }, { t:1.66, c:[-12,0,0], ...UPr, ...UPl, p:[0,0,-.05] },
  { t:1.81, c:[28,0,0], ...DNr, ...DNl, p:[0,-.14,.05] }, { t:2.12, c:[28,0,0], ...DNr, ...DNl, p:[0,-.14,.05] }, { t:2.55, ...G } ] };
const poke = { name:'Toasting poke', side:'parryL', total:1.65, aim:.62, damage:16, posture:16, hits:[{ at:.80, end:.94, by:'r', front:4.8 }], go:[[.62,0],[.84,2.4]], keys:[
  { t:0, ...G }, { t:.40, c:[4,-40,0], r:[.50,.84,-.14], rd:[.02,-.02,1], l:[-.30,.84,.42], ld:[-.3,.7,.65], p:[0,-.08,-.06], fr:[.20,0,-.20] },
  { t:.70, c:[4,-46,0], r:[.50,.84,-.20], rd:[.02,-.04,1], p:[0,-.10,-.09], fr:[.20,.05,-.16] },
  { t:.80, c:[16,24,0], r:[.18,.84,.72], rd:[-.02,-.36,.93], l:[-.60,.80,.02], ld:[-.7,.5,-.5], p:[0,-.14,.08], fr:[.17,0,.36] },
  { t:.94, c:[18,34,0], r:[.14,.82,.76], rd:[-.02,-.38,.92], p:[0,-.15,.09] }, { t:1.15, c:[18,34,0], r:[.14,.82,.75], rd:[-.02,-.36,.93], p:[0,-.15,.09], fr:[.17,0,.36] }, { t:1.65, ...G } ] };
const clap = { name:'Sandwich', side:'parryL', heavy:true, total:1.75, aim:.58, damage:18, posture:18, hits:[{ at:.72, end:.88, by:'both', front:4.4 }], go:[[.52,0],[.80,.9]], keys:[
  { t:0, ...G }, { t:.36, c:[-6,0,0], r:[.80,1.00,.12], rd:[.95,.20,.10], l:[-.80,1.00,.12], ld:[-.95,.20,.10] }, { t:.62, c:[-10,0,0], r:[.82,1.02,.02], rd:[.94,.26,-.10], l:[-.82,1.02,.02], ld:[-.94,.26,-.10], p:[0,-.02,-.05] },
  { t:.72, c:[8,0,0], r:[.72,.80,.36], rd:[.68,-.36,.64], l:[-.72,.80,.36], ld:[-.68,-.36,.64], p:[0,-.08,.02], fr:[.17,0,.22] },
  { t:.80, c:[18,0,0], r:[.38,.70,.58], rd:[.12,-.42,.90], l:[-.38,.70,.58], ld:[-.12,-.42,.90], p:[0,-.12,.05] },
  { t:.88, c:[20,0,0], r:[.24,.68,.60], rd:[-.12,-.42,.90], l:[-.24,.68,.60], ld:[.12,-.42,.90], p:[0,-.12,.05] }, { t:1.20, c:[19,0,0], r:[.25,.69,.60], rd:[-.11,-.40,.91], l:[-.25,.69,.60], ld:[.11,-.40,.91], p:[0,-.12,.05], fr:[.17,0,.22] }, { t:1.75, ...G } ] };
// Turns round on the spot with one stick out, for someone behind him. He ends up facing the other way.
const behind = { name:'Look behind you', side:'parryL', total:1.60, aim:0, turns:-180, damage:14, posture:14, hits:[{ at:.62, end:.92, by:'r', near:2.3 }], go:[[0,0],[1,0]], keys:[
  { t:0, ...G }, { t:.40, spin:14, c:[2,30,0], r:[.14,.90,.46], rd:[-.80,.10,.60], l:[-.50,.72,.26], p:[0,-.06,0] }, { t:.55, spin:16, c:[2,34,0], r:[.12,.90,.44], rd:[-.84,.10,.54] },
  { t:.66, spin:-30, c:[10,-10,0], r:[.62,.80,.30], rd:[.72,-.36,.60], p:[0,-.10,0] }, { t:.90, spin:-168, c:[10,-24,0], r:[.72,.78,.10], rd:[.86,-.38,.34] },
  { t:1.05, spin:-180, c:[8,-24,0], r:[.72,.80,.06], rd:[.90,-.25,.30], p:[0,-.08,0] }, { t:1.60, ...G, spin:-180 } ] };
// Can't be parried: he leaps at the player and lands belly and sticks first.
const flop = { name:'Cannonball', side:'parryL', heavy:true, slam:true, leap:[.3,9.0], total:2.45, aim:.60, damage:26, posture:22, hits:[{ at:1.20, end:1.28, by:'both', ring:3.6 }], go:[[.62,0],[1.18,1]], keys:[
  { t:0, ...G }, { t:.45, c:[24,0,0], p:[0,-.20,-.04], r:[.56,.60,-.24], rd:[.30,.10,-.95], l:[-.56,.60,-.24], ld:[-.30,.10,-.95] }, { t:.60, c:[26,0,0], p:[0,-.22,-.04], r:[.56,.60,-.26], rd:[.30,.10,-.95], l:[-.56,.60,-.26], ld:[-.30,.10,-.95], up:0 },
  { t:.74, c:[-8,0,0], p:[0,.02,0], up:.55, r:[.46,1.44,.10], rd:[.16,.95,-.2], l:[-.46,1.44,.10], ld:[-.16,.95,-.2] }, { t:.92, c:[-12,0,0], p:[0,.02,0], up:.95, r:[.46,1.52,-.02], rd:[.12,.75,-.65], l:[-.46,1.52,-.02], ld:[-.12,.75,-.65], fr:[.2,.22,.02], fl:[-.2,.22,-.12] },
  { t:1.08, c:[4,0,0], up:.62, r:[.46,1.40,.30], rd:[.10,.72,.68], l:[-.46,1.40,.30], ld:[-.10,.72,.68] }, { t:1.20, c:[30,0,0], p:[0,-.20,.04], up:0, r:[.40,.62,.52], rd:[.22,-.52,.82], l:[-.40,.62,.52], ld:[-.22,-.52,.82], fr:[.2,0,.16], fl:[-.2,0,-.10] },
  { t:1.75, c:[32,0,0], p:[0,-.21,.04], r:[.40,.62,.52], rd:[.22,-.52,.82], l:[-.40,.62,.52], ld:[-.22,-.52,.82] }, { t:2.45, ...G } ] };
// Can't be parried: three full turns with both sticks out. Hits everything around him, on every side.
const T = { c:[4,0,0], r:[.76,.86,.12], rd:[.93,-.36,0], l:[-.76,.86,-.12], ld:[-.93,-.36,0], p:[0,-.08,0], fr:[.18,0,.08], fl:[-.18,0,-.08] };
const spin = { name:'Campfire spin', side:'parryL', heavy:true, total:3.60, aim:.80, turns:-1080, dizzy:[2.75,3.45], damage:14, posture:11, hits:[0,1,2].map(i => ({ at:1.10+i*.50, end:1.59+i*.50, by:'both', near:2.6 })), go:[[1.0,0],[2.6,2.6]], keys:[
  { t:0, ...G }, { t:.45, spin:40, c:[8,20,0], p:[0,-.14,0], r:[.30,.80,.48], rd:[-.60,.15,.78], l:[-.62,.86,-.20], ld:[-.85,.15,-.50] }, { t:.92, spin:52, c:[8,26,0], p:[0,-.16,0], r:[.26,.80,.48], rd:[-.66,.15,.73], l:[-.62,.86,-.24], ld:[-.80,.15,-.58] },
  { t:1.10, spin:0, ...T }, { t:1.60, spin:-360, ...T }, { t:2.10, spin:-720, ...T }, { t:2.60, spin:-1080, ...T },
  { t:2.85, spin:-1110, c:[10,-12,8], p:[.05,-.10,0], r:[.66,.70,.20], rd:[.80,-.50,.33], l:[-.64,.66,.06], ld:[-.80,-.55,.22], fr:[.24,0,.14], fl:[-.18,0,-.08] }, { t:3.15, spin:-1068, c:[14,8,-9], p:[-.05,-.13,.02], r:[.56,.62,.26], rd:[.60,-.62,.50], l:[-.60,.64,.14], ld:[-.70,-.60,.38] }, { t:3.60, ...G, spin:-1080 } ] };

const fill = m => { let last={ ...G }; for (const k of m.keys) { for (const c in G) if (!(c in k)) k[c]=last[c]; last=k; } return m; };
export const BOSS_MOVES = Object.fromEntries(Object.entries({ swat, swat2, smash, drum, poke, clap, behind, behindL:other(behind), flop, spin }).map(([k,m]) => [k,fill({ ...m, id:k, hits:m.hits.map(h => ({ damage:m.damage, posture:m.posture, heavy:!!m.heavy, side:m.side, tall:3.2, ...h })), turns:k==='behindL'?180:m.turns||0 })]));
export const BOSS_UNPARRYABLE = ['flop','spin'];

const K1 = { p:[0,-.30,.02], fr:[.18,0,.22], fl:[-.17,.03,-.30] };
export const BOSS_CLIPS = Object.fromEntries(Object.entries({
  guard:{ total:1, keys:[{ t:0, ...G }] },
  // thrown back by a parry, stretched to as long as he is locked
  recoil:{ total:.85, keys:[{ t:0, ...G }, { t:.12, c:[-20,-14,0], p:[0,-.04,-.10], r:[.66,1.36,-.02], rd:[.40,.86,-.32], l:[-.66,1.18,.04], ld:[-.55,.80,-.20], fr:[.18,.06,-.10], fl:[-.18,0,-.28] }, { t:.55, c:[-14,-8,0], p:[0,-.06,-.10], r:[.66,1.10,.08], rd:[.50,.78,.10], l:[-.64,1.0,.10], ld:[-.55,.76,.10], fr:[.18,0,-.12], fl:[-.18,0,-.30] }, { t:.85, ...G }] },
  // on one knee after a posture break, holding himself up on both sticks
  stagger:{ total:3.0, keys:[{ t:0, ...G, c:[-16,10,0] }, { t:.35, ...K1, c:[20,6,3], r:[.44,.58,.34], rd:[.18,-.50,.84], l:[-.46,.58,.28], ld:[-.20,-.50,.84], look:14 }, { t:1.2, ...K1, c:[26,-3,-3], r:[.44,.56,.34], rd:[.18,-.48,.85], l:[-.46,.56,.28], ld:[-.20,-.48,.85], look:20 }, { t:2.0, ...K1, c:[23,4,2], look:17 }, { t:2.55, ...K1, c:[26,0,0], look:20 }, { t:3.0, ...G }] },
  // a critical strike lands
  struck:{ total:1.5, keys:[{ t:0, ...G, ...K1, c:[26,0,0], r:[.44,.56,.34], rd:[.18,-.48,.85], l:[-.46,.56,.28], ld:[-.20,-.48,.85], look:20 }, { t:.10, c:[-10,-16,6], p:[0,-.22,-.10], look:-24, r:[.70,.90,.02], rd:[.66,.60,-.30], l:[-.70,.84,.04], ld:[-.70,.55,-.30] }, { t:.60, c:[-14,-10,3], p:[0,-.14,-.14], look:-14, fr:[.18,0,.06], fl:[-.18,0,-.34] }, { t:1.5, ...G }] },
  // half his health gone: he hunches up shaking, then throws both sticks into the air and roars (burst), and stays that way for a moment
  ignite:{ total:2.4, burst:.75, keys:[{ t:0, ...G }, { t:.30, c:[24,0,0], p:[0,-.17,-.03], r:[.40,.66,.44], rd:[-.45,.55,.70], l:[-.40,.66,.44], ld:[.45,.55,.70], look:16 }, { t:.42, c:[26,-5,2], p:[0,-.18,-.03], look:18 }, { t:.52, c:[26,5,-2], p:[0,-.18,-.03], look:18 }, { t:.60, c:[27,0,0], p:[0,-.19,-.03], r:[.40,.62,.44], rd:[-.45,.55,.70], l:[-.40,.62,.44], ld:[.45,.55,.70], look:18 },
    { t:.75, c:[-18,0,0], p:[0,.03,0], r:[.62,1.50,.04], rd:[.34,.94,0], l:[-.62,1.50,.04], ld:[-.34,.94,0], look:-22, fr:[.26,0,.04], fl:[-.26,0,.04] }, { t:.95, c:[-20,-3,1], p:[0,.01,0], look:-25 }, { t:1.15, c:[-20,3,-1], p:[0,.01,0], look:-25 }, { t:1.35, c:[-20,-3,1], p:[0,.01,0], look:-25 }, { t:1.55, c:[-19,3,-1], p:[0,.01,0], look:-24 },
    { t:1.80, c:[-18,0,0], p:[0,.02,0], r:[.62,1.48,.04], rd:[.34,.94,0], l:[-.62,1.48,.04], ld:[-.34,.94,0], look:-20, fr:[.26,0,.04], fl:[-.26,0,.04] }, { t:2.4, ...G }] },
  // beaten: he drops to his knees and falls on his face
  defeat:{ total:2.4, keys:[{ t:0, ...G }, { t:.25, c:[-14,8,4], p:[0,-.04,-.06], r:[.70,1.0,.0], rd:[.7,.6,-.3], l:[-.70,.96,.0], ld:[-.7,.6,-.3], look:-12 }, { t:.90, p:[0,-.36,.02], c:[14,4,2], r:[.50,.42,.28], rd:[.55,-.28,.78], l:[-.50,.42,.28], ld:[-.55,-.28,.78], fr:[.18,.02,-.22], fl:[-.18,.02,-.26], look:14 }, { t:1.35, p:[0,-.35,.03], c:[20,0,-2], look:20 }, { t:1.75, p:[0,-.42,.16], c:[84,0,0], r:[.62,.20,.86], rd:[.62,-.08,.78], l:[-.62,.20,.86], ld:[-.62,-.08,.78], fr:[.18,.05,-.36], fl:[-.18,.05,-.36], look:-24 }, { t:2.4, p:[0,-.42,.16], c:[85,0,0], look:-24 }] },
  // the player is beaten: he toasts them
  victory:{ total:1.2, keys:[{ t:0, ...G }, { t:.5, c:[-8,0,0], r:[.52,1.50,.12], rd:[.24,.97,0], l:[-.46,.80,.26], ld:[-.4,.55,.73], look:-8 }, { t:1.2, c:[-6,0,0], r:[.52,1.52,.12], rd:[.20,.98,0], look:-6 }] },
}).map(([k,m]) => [k,fill(m)]));

// ---------- sampling ----------
const ease = x => x<=0?0:x>=1?1:x*x*(3-2*x);
// Smooth through the keys without overshooting (a monotone cubic).
function smooth(t, a, b, c, d, get) {
  const h=c.t-b.t, u=(t-b.t)/h, y0=get(b), y1=get(c), s=(y1-y0)/h, sl=(p,q,r) => { const m0=(get(q)-get(p))/(q.t-p.t), m1=(get(r)-get(q))/(r.t-q.t); return m0*m1<=0?0:2*m0*m1/(m0+m1); };
  const m0=a?sl(a,b,c):0, m1=d?sl(b,c,d):0, u2=u*u, u3=u2*u; return isFinite(s)?y0*(2*u3-3*u2+1)+h*m0*(u3-2*u2+u)+y1*(3*u2-2*u3)+h*m1*(u3-u2):y1; }
export function bossPose(clip, t) {
  const K=clip.keys, n=K.length; if (t<=K[0].t||n===1) return copy(K[0]); if (t>=K[n-1].t) return copy(K[n-1]);
  let i=1; while (K[i].t<t) i++; const a=K[i-2], b=K[i-1], c=K[i], d=K[i+1], o={}; for (const k in G) o[k]=Array.isArray(G[k])?G[k].map((_,j) => smooth(t,a,b,c,d,q => q[k][j])):smooth(t,a,b,c,d,q => q[k]);
  o.rd=unit(o.rd); o.ld=unit(o.ld); return o; }
const copy = k => { const o={}; for (const c in G) o[c]=Array.isArray(k[c])?[...k[c]]:k[c]; o.rd=unit(o.rd); o.ld=unit(o.ld); return o; };
export const mixPose = (a, b, k) => { const o={}; for (const c in G) o[c]=Array.isArray(G[c])?G[c].map((_,j) => a[c][j]+(b[c][j]-a[c][j])*k):a[c]+(b[c]-a[c])*k; o.rd=unit(o.rd); o.ld=unit(o.ld); return o; };
export const along = (go, t) => { if (t<=go[0][0]) return go[0][1]; for (let i=1;i<go.length;i++) if (t<=go[i][0]) return go[i-1][1]+(go[i][1]-go[i-1][1])*ease((t-go[i-1][0])/(go[i][0]-go[i-1][0])); return go.at(-1)[1]; };
// Heavy steps. phase 0..1 is one step with each foot; f and s are -1..1, how much of it goes forwards and to the right.
export const STRIDE = { cycle:1.30, speed:2.6 };
export function bossWalk(phase, f, s, k) {
  const o=copy(G), foot=u => { u=((u%1)+1)%1; return u<.6?[.5-u/.6,0]:[-.5+(u-.6)/.4,Math.sin((u-.6)/.4*Math.PI)*.12]; }, L=.36*k, a=foot(phase), b=foot(phase+.5), w=Math.sin(phase*2*Math.PI);
  o.fr=[.17+a[0]*L*s,a[1]*k,.02+a[0]*L*f*1.5]; o.fl=[-.17+b[0]*L*s,b[1]*k,.02+b[0]*L*f*1.5]; o.p=[.04*w*k,-.05+.025*k*Math.cos(phase*4*Math.PI),0]; o.c=[6+4*k*Math.max(0,f),8*w*k,-4*w*k];
  o.r=[.48,.74-.02*w*k,.28+.08*w*k]; o.l=[-.48,.74+.02*w*k,.28-.08*w*k]; return o; }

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
export function bossBones(q) {
  const B={}, [pitch,yaw,roll]=q.c, S=BODY, whole=frame([0,q.up,0],0,q.spin,0), W=v => put(whole,v), D=v => sub(put(whole,v),whole.at);
  const local={}, L=local; L.pelvis=frame([q.p[0],S.hip+q.p[1],q.p[2]],pitch*.35,yaw*.35,roll*.4);
  const spine=put(L.pelvis,[0,S.spine-S.hip,0]); L.chest=frame(spine,pitch,yaw,roll);
  L.head=frame(put(L.chest,[0,S.neck-S.spine,0]),pitch*.35+q.look,yaw*.25,roll*.5);
  for (const [s,k] of [['r',1],['l',-1]]) {
    const sh=put(L.chest,[S.shoulder[0]*k,S.shoulder[1]-S.spine,0]), [el,hand]=bend(sh,q[s],S.upper,S.fore,add(L.chest.x.map(v => v*k*.9),[0,-.8,-.3]));
    L['arm_'+s]=pointing(sh,sub(el,sh),L.chest.z); L['fore_'+s]=pointing(el,sub(hand,el),L.chest.z); L['stick_'+s]=pointing(hand,q[s+'d'],Math.abs(q[s+'d'][1])>.9?[0,0,1]:[0,1,0]);
    const f=q['f'+s], hip=put(L.pelvis,[S.hipX*k,0,0]), [knee,ankle]=bend(hip,[f[0],f[1]+S.ankle,f[2]],S.thigh,S.shin,[k*.25,0,1]);
    L['thigh_'+s]=pointing(hip,sub(knee,hip),[0,0,1]); L['shin_'+s]=pointing(knee,sub(ankle,knee),[0,0,1]); L['foot_'+s]=frame(ankle,Math.min(50,f[1]*160),-k*8,0); }
  for (const k in L) { const b=L[k]; B[k]={ at:W(b.at), x:D(b.x), y:D(b.y), z:D(b.z) }; } return B; }
// Where the sticks are, in real metres: [fist, middle of the marshmallow] for each hand. This is what hits.
export function bossSticks(q) { const B=bossBones(q), o={}; for (const s of ['r','l']) { const b=B['stick_'+s]; o[s]=[b.at,add(b.at,b.y,BODY.mallow)].map(v => v.map(x => x*SCALE)); } return o; }
// How far a pose asks a hand to be beyond the end of its arm. Zero for every move, or the sticks would not be where they are drawn.
export const bossStretch = q => { const B=bossBones(q); return Math.max(...['r','l'].map(s => len(sub(B['stick_'+s].at,put(frame([0,q.up,0],0,q.spin,0),q[s]))))); };
