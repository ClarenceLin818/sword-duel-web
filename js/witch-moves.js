// The Mountain Witch: half as tall again as a fighter, in two shapes. First a young woman who stands upright and glides, with small knives, potions and a bite.
// From half her health on an old one, bent double, who runs on hands and feet and slashes with her long nails. Her size, moves, skeleton and the shape of her kimono.
// No drawing and no rules here, only numbers, so that both games can use it. Same layout as scoutmaster-moves.js.
// Poses are drawn at a fighter's size and grown by SCALE. Metres, seconds, degrees; [right, up, forward].
import { blows } from './numbers.js';
const HURT=blows('witch'); // damage and posture of every attack
export const SCALE = 1.5;
export const BODY = { hip:.86, spine:.97, shoulder:[.160,1.27,0], neck:1.32, upper:.33, fore:.35, thigh:.42, shin:.40, hipX:.085, ankle:.07, hand:.13, nails:.27, knife:.25, mallow:.10, thick:.08 };
// upper, fore: arm lengths, the second up to the palm. hand: from there to the fingertips; nails, knife: how much further the old one's nails and the young one's knife reach.

// ---------- skeleton ----------
// Bones as [right, up, forward] columns: { at, x, y, z }, at a fighter's size and from her own middle on the floor.
// x points right, y up along the part (for arms and legs: from the joint outwards), z forwards.
const add=(a,b,k=1) => [a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k], sub=(a,b) => add(a,b,-1), dot=(a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len=a => Math.sqrt(dot(a,a)), unit=a => { const l=len(a)||1; return [a[0]/l,a[1]/l,a[2]/l]; };
const cross=(a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], R=Math.PI/180;
// yaw: right shoulder forwards; pitch: bending forwards; roll: leaning to her right
const turned = (v, pitch, yaw, roll) => { let [x,y,z]=v, c=Math.cos(roll*R), s=Math.sin(roll*R); [x,y]=[x*c+y*s,y*c-x*s]; c=Math.cos(pitch*R); s=Math.sin(pitch*R); [y,z]=[y*c-z*s,z*c+y*s]; c=Math.cos(yaw*R); s=Math.sin(yaw*R); return [x*c-z*s,y,z*c+x*s]; };
const frame = (at, p, y, r) => ({ at, x:turned([1,0,0],p,y,r), y:turned([0,1,0],p,y,r), z:turned([0,0,1],p,y,r) });
const put = (b, v) => add(add(add(b.at,b.x,v[0]),b.y,v[1]),b.z,v[2]);
const pointing = (at, dir, front) => { const y=unit(dir), z=unit(sub(front,y.map(q => q*dot(front,y)))); return { at, y, z, x:cross(y,z) }; };
const bend = (a, b, l1, l2, pole) => { let d=sub(b,a), L=len(d), far=l1+l2-.004; const y=unit(d); if (L>far) { b=add(a,y,far); L=far; } L=Math.max(L,Math.abs(l1-l2)+.01); const x=(l1*l1-l2*l2+L*L)/(2*L), h=Math.sqrt(Math.max(0,l1*l1-x*x)), n=unit(sub(pole,y.map(q => q*dot(pole,y)))); return [add(add(a,y,x),n,h),b]; };
const trunk = q => { const [pitch,yaw,roll]=q.c, S=BODY, pelvis=frame([q.p[0],S.hip+q.p[1],q.p[2]],pitch*(.35+.35*q.low),q.turn,roll*.4); return { pelvis, chest:frame(put(pelvis,[0,S.spine-S.hip,0]),pitch,yaw,roll) }; };
// r, l: the palms. rc, lc: how far the fingers bend towards her middle, degrees. re, le: how high the elbows are held, 0 to 1. low: 1 while she runs on hands and feet, 0 when upright. old: which of her two shapes.
export function bossBones(q) {
  const S=BODY, [pitch,yaw,roll]=q.c, L=trunk(q); L.head=frame(put(L.chest,[0,S.neck-S.spine,0]),pitch*.3+q.look,yaw*.25+(q.aside||0),roll*.5+q.tilt);
  for (const [s,k] of [['r',1],['l',-1]]) {
    const sh=put(L.chest,[S.shoulder[0]*k,S.shoulder[1]-S.spine,0]), e=q[s+'e'], [el,hand]=bend(sh,q[s],S.upper,S.fore,add(L.chest.x.map(v => v*k*.9),[0,-.8+1.6*e,-.3])), y=unit(sub(hand,el)), a=q[s+'c']*R;
    const inner=unit(sub(add(L.chest.x.map(v => -v*k),L.chest.z,.35),y.map(v => v*dot(add(L.chest.x.map(v => -v*k),L.chest.z,.35),y)))), palm=add(inner.map(v => v*Math.cos(a)),y,-Math.sin(a)); // the palms face each other
    L['arm_'+s]=pointing(sh,sub(el,sh),L.chest.z); L['fore_'+s]=pointing(el,y,L.chest.z); L['hand_'+s]=pointing(hand,add(y.map(v => v*Math.cos(a)),inner,Math.sin(a)),palm);
    const f=q['f'+s], hip=put(L.pelvis,[S.hipX*k,0,0]), [knee,ankle]=bend(hip,[f[0],f[1]+S.ankle,f[2]],S.thigh,S.shin,[k*(.12+.5*q.low),0,1]);
    L['thigh_'+s]=pointing(hip,sub(knee,hip),[0,0,1]); L['shin_'+s]=pointing(knee,sub(ankle,knee),[0,0,1]); L['foot_'+s]=frame(ankle,Math.min(50,f[1]*160),-k*6,0); }
  L.mane={ ...L.head }; return L; }
// Where her arms are, in real metres: [elbow, tip of the nails or the knife] for each. This is what hits.
export function bossSticks(q) { const B=bossBones(q), o={}, S=BODY; for (const s of ['r','l']) { const h=B['hand_'+s]; o[s]=[B['fore_'+s].at,add(h.at,h.y,S.hand+(q.old>.5?S.nails:s==='r'?S.knife:0))].map(v => v.map(x => x*SCALE)); } return o; }
// How far a pose asks a hand to be beyond the end of its arm. Close to zero for every move.
export const bossStretch = q => { const B=bossBones(q); return Math.max(...['r','l'].map(s => len(sub(B['hand_'+s].at,q[s])))); };

// ---------- poses out of tracks ----------
const ease = x => x<=0?0:x>=1?1:x*x*(3-2*x), mix=(a,b,k) => Array.isArray(a)?a.map((v,j) => v+(b[j]-v)*k):a+(b-a)*k;
// Smooth through the keys without overshooting (a monotone cubic).
const track = (K, t) => { const n=K.length; if (t<=K[0][0]||n===1) return K[0].slice(1); if (t>=K[n-1][0]) return K[n-1].slice(1); let i=1; while (K[i][0]<t) i++; const a=K[i-2], b=K[i-1], c=K[i], d=K[i+1], h=c[0]-b[0], u=(t-b[0])/h, u2=u*u, u3=u2*u;
  return b.slice(1).map((_,j) => { j++; const y0=b[j], y1=c[j], s=(y1-y0)/h, sl=(p,q,r) => { const m0=(q[j]-p[j])/(q[0]-p[0]), m1=(r[j]-q[j])/(r[0]-q[0]); return m0*m1<=0?0:2*m0*m1/(m0+m1); }, m0=a?sl(a,b,c):0, m1=d?sl(b,c,d):0; return y0*(2*u3-3*u2+1)+h*m0*(u3-2*u2+u)+y1*(3*u2-2*u3)+h*m1*(u3-u2); }); };
export const along = (go, t) => { if (t<=go[0][0]) return go[0][1]; for (let i=1;i<go.length;i++) if (t<=go[i][0]) return go[i-1][1]+(go[i][1]-go[i-1][1])*ease((t-go[i-1][0])/(go[i][0]-go[i-1][0])); return go.at(-1)[1]; };
const aimed = (side, up) => [Math.sin(side*R)*Math.cos(up*R),Math.sin(up*R),Math.cos(side*R)*Math.cos(up*R)];
// Every part of her has a track of its own, a list of [time, values...]:
// r, l, or both: an arm: where the palm is from the shoulder, as the chest is turned: [degrees outwards from straight ahead, degrees up (more than 90 is behind her head), how far, bend of the fingers inwards, how high the elbow is].
// body: chest [bend, turn, lean]; the hips follow its turn, a little earlier. hips: [right, up, forward]. head: [nod, tilt, how far the mouth is open]. low: [on hands and feet].
// right, left: steps as [foot leaves, foot lands, x, z, height, up], seen from her middle when it lands; in between it stays where it is on the floor.
// How she stands: young, upright with her hands folded in front of her; old, bent double, her nails hanging near the floor.
const YOUNG={ arm:[-14,-44,.44,16,.16], body:[1,0,0], hips:[0,.022,0], head:[4,0,0], low:[0], fr:[.065,0,.03], fl:[-.065,0,-.03] },
  OLD={ arm:[20,-24,.56,16,.30], body:[52,0,0], hips:[0,-.22,-.12], head:[-54,0,.12], low:[.3], fr:[.17,0,.10], fl:[-.17,0,-.14] }, LEAD=.08;
function drawn(m) {
  const REST=m.old&&!m.shifts?OLD:YOUNG, STOP=m.old||m.shifts?OLD:YOUNG, K=m.tracks||{}, end=m.stays?null:m.total, start=m.after&&(name => track(m.after.lines[name],m.after.chain)), line=(name,part,keys=K[name]||[]) => [[0,...(m.from?.[name]||start?.(name)||REST[part])],...keys,...(end?[[end,...STOP[part]]]:[])];
  const lines={ r:line('r','arm',K.r||K.both), l:line('l','arm',K.l||K.both), body:line('body','body'), hips:line('hips','hips'), head:line('head','head'), low:line('low','low') };
  const go=t => m.go&&!m.leap?along(m.go,t)/SCALE:0, feet=['right','left'].map((name,i) => { const rest=(m.after?m.after.feet[i]:m.from?.[name])||(i?REST.fl:REST.fr), steps=(K[name]||[]).map(([a,b,x,z,h=.05,y=0]) => ({ a, b, h, to:[x,y,z+(m.slides?0:go(b))] }));
    return t => { let at=rest; for (const s of steps) { if (t>=s.b) { at=s.to; continue; } if (t>s.a) { const u=(t-s.a)/(s.b-s.a), e=ease((u-.12)/.76); at=at.map((v,j) => v+(s.to[j]-v)*e); at[1]+=s.h*Math.sin(u*Math.PI); } break; } return [at[0],at[1],at[2]-(m.slides?0:go(t))]; }; }); // slides: her feet are carried along under the kimono
  return { ...m, lines, footing:feet }; }
const reach=(q, chest, s, k, [out,up,far,curl,e]) => { q[s]=add(put(chest,[BODY.shoulder[0]*k,BODY.shoulder[1]-BODY.spine,0]),(v => chest.x.map((_,j) => chest.x[j]*v[0]+chest.y[j]*v[1]+chest.z[j]*v[2]))(aimed(out*k,up)),far); if (q[s][1]<.035) q[s][1]=.035; q[s+'c']=curl; q[s+'e']=e; };
export function bossPose(clip, t, far=1) {
  if (clip.gait==='crawl') return sprinting(clip,t);
  t=Math.max(0,Math.min(clip.total,t)); const L=clip.lines, h=track(L.head,t), old=clip.shifts?+(t>clip.burst):+!!clip.old, q={ p:track(L.hips,t), c:track(L.body,t), turn:track(L.body,t+LEAD)[1]*.55, look:h[0], tilt:h[1], jaw:h[2], aside:0, low:track(L.low,t)[0], old, spin:0, up:0, fr:clip.footing[0](t), fl:clip.footing[1](t) };
  if (clip.shakes) for (const [a,b,much] of clip.shakes) { const k=ease((t-a)/.08)*(1-ease((t-b+.12)/.12)); q.look+=much*k*Math.sin(t*61); q.tilt+=much*1.3*k*Math.sin(t*47); q.c[1]+=much*.5*k*Math.sin(t*39); q.c[2]+=much*.35*k*Math.sin(t*53); }
  if (clip.air) { const [y]=track(clip.air,t); q.p[1]+=y; q.fr[1]+=y; q.fl[1]+=y; } // air: how high a leap carries all of her
  const chest=trunk(q).chest; for (const [s,k] of [['r',1],['l',-1]]) reach(q,chest,s,k,track(L[s],t));
  if (clip.grips) clip.grips(q,t);
  return q; }
export const mixPose = (a, b, k) => { const o={}; for (const c in b) o[c]=Array.isArray(b[c])?b[c].map((v,j) => a[c][j]+(v-a[c][j])*k):a[c]+(b[c]-a[c])*k; if (a.old!==undefined) o.old=b.old; return o; };

// ---------- on hands and feet ----------
// A gallop: both hands land, one just after the other, then both feet come through on the outside of them, and she stretches out and flies for a moment. phase 0..1 is one bound.
// k: how fast, 0 to 1. Everything is seen from her middle, so what stands on the floor slides back.
export const GALLOP={ cycle:.40 };
function crawl(phase, k=1) {
  const u=x => ((x%1)+1)%1, on=(at,from,to) => { const w=u(phase-at); if (w<.30) return [from+(to-from)*w/.30,0]; const v=(w-.30)/.70; return [to+(from-to)*ease(v),Math.sin(Math.PI*v)]; }, wave=Math.sin(phase*2*Math.PI), late=Math.cos(phase*2*Math.PI);
  const q={ p:[0,-.36+.07*late*k,-.22], c:[76-15*wave*k,0,0], turn:0, look:-66+13*wave*k, tilt:3*Math.sin(phase*2*Math.PI+1)*k, jaw:.35+.25*Math.max(0,wave), aside:0, low:1, old:1, spin:0, up:0, rc:26, lc:26, re:.55, le:.55 };
  const rest=1-k, hand=(at,z) => { const [f,h]=on(at,.62,.02); return [f*k+z*rest,.04+.24*h*k]; }, foot=(at,z) => { const [f,h]=on(at,.32,-.66); return [f*k+z*rest,.20*h*k]; }, [rz,ry]=hand(0,.44), [lz,ly]=hand(.10,.34), [fz,fy]=foot(.47,-.14), [gz,gy]=foot(.57,-.30);
  q.r=[.19,ry,rz]; q.l=[-.19,ly,lz]; q.fr=[.22,fy,fz]; q.fl=[-.22,gy,gz]; return q; }
const sprinting=(clip, t) => { const q=crawl(t/GALLOP.cycle), k=ease(t/.20); return k<1?mixPose(guardOf(1),q,k):q; };

// ---------- her two holds ----------
// Seconds into `feed` and `maul`. near: until she has pulled whoever she caught to her. ahead, lift: where the feet of that player are then, in real metres. from, until: how long it goes on; release: when she lets go. at: when it hurts. pose: how they hang there, see dangle in view.js.
// feed: she draws them up against her, and her teeth go into the neck. maul: she has them on the floor under her.
export const FEED={ near:.26, ahead:.60, lift:.42, up:[.10,.46], from:.52, until:1.66, release:1.84, at:[.56,.96,1.36], pose:'bitten' };
export const MAUL={ near:.16, ahead:.32, lift:0, up:[0,.10], from:.16, until:1.85, release:2.01, at:[.28,.45,.62,.79,1.37], pose:'pinned', eye:{ turn:46, away:3.5, up:2.45, look:.10, mid:.62, then:{ from:.99, over:.34, turn:68, away:3.0, up:.80, look:.16, mid:.80 } } }; // eye: where the camera goes, for the one who is held: degrees from her front, metres away and up, the height it looks at, and how far in front of her. then: from that second on it moves to a second place, low and beside the two faces, for the bite
export const HOLDS={ feed:FEED, maul:MAUL };
export function carried(t, from, H=FEED) { const k=ease((t-H.up[0])/(H.up[1]-H.up[0]))*(1-ease((t-H.until)/(H.release-H.until))); return [from+(H.ahead-from)*ease(t/H.near)+.25*ease((t-H.until)/(H.release-H.until)),H.lift*k]; }

// ---------- attacks: young ----------
// hits, go, aim, chain, front, tall: as in boss-moves.js. steady times: everything is at speed 1. leap: how far go is, at least and at most; she covers exactly the distance to the player.
// A fan of three small knives out of her sleeve, while she glides backwards.
export const THROWS={ knives:{ out:.50, hand:'r' }, knives2:{ out:.36, hand:'l' }, potion:{ out:.86, hand:'r' } };
const thrown=k => [{ at:THROWS[k].out, end:THROWS[k].out+.02, by:'none' }];
const knives = { name:'Sleeve knives', side:'parryL', calls:true, slides:true, total:1.12, aim:.46, chain:.72, ...HURT.knives, hits:thrown('knives'), go:[[.34,0],[.86,-2.0]], tracks:{
  r:[[.16,-30,-40,.34,40,.4],[.32,-52,4,.46,30,.8],[.42,-46,8,.50,10,.8],[.50,6,6,.66,-14,.6],[.58,44,2,.67,-22,.5],[.76,56,-14,.60,-6,.3],[.94,10,-40,.48,10,.2]],
  l:[[.18,-30,-40,.40,30,.2],[.40,20,-44,.50,10,.2],[.56,54,-40,.62,-12,.2],[.80,34,-46,.56,0,.2]],
  body:[[.18,3,-20,2],[.38,2,-34,4],[.52,6,14,-2],[.62,-3,26,-4],[.84,-5,10,-2]], hips:[[.36,0,-.05,.02],[.60,0,-.06,-.03],[.86,0,-.04,-.02]], head:[[.30,2,-4,0],[.54,2,5,0],[.80,5,2,0]],
  left:[[.34,.60,-.07,-.16,.02]], right:[[.40,.72,.07,.12,.02],[.90,1.06,.065,.03,.02]] } };
const knives2 = { name:'Other sleeve', side:'parryR', calls:true, slides:true, total:1.16, aim:.30, ...HURT.knives2, hits:thrown('knives2'), go:[[.24,0],[.76,-2.0]], tracks:{
  l:[[.12,-46,-8,.44,30,.7],[.26,-52,8,.48,10,.8],[.36,6,6,.66,-14,.6],[.44,44,2,.67,-22,.5],[.64,56,-14,.60,-6,.3],[.92,10,-40,.48,10,.2]],
  r:[[.18,60,-34,.60,-6,.2],[.44,60,-42,.62,-12,.2],[.70,34,-46,.56,0,.2]],
  body:[[.22,3,34,-4],[.38,6,-14,2],[.48,-3,-26,4],[.72,-5,-10,2]], hips:[[.24,0,-.05,.02],[.48,0,-.06,-.03],[.76,0,-.04,-.02]], head:[[.18,2,4,0],[.40,2,-5,0],[.70,5,-2,0]],
  right:[[.24,.50,.07,.12,.02],[.86,1.04,.065,.03,.02]], left:[[.30,.62,-.07,-.10,.02],[.90,1.10,-.065,-.03,.02]] } };
// She lifts the flask high above her head and lobs it.
const potion = { name:'Mountain brew', side:'parryL', calls:true, slides:true, total:1.75, aim:.82, ...HURT.potion, hits:thrown('potion'), go:[[.70,0],[1.10,-1.3]], tracks:{
  r:[[.18,-34,-38,.34,40,.3],[.40,20,52,.60,10,.7],[.58,14,98,.64,-8,.8],[.72,12,118,.62,-20,.8],[.80,10,86,.66,-14,.7],[.87,8,34,.67,6,.5],[.98,2,-16,.66,20,.3],[1.24,-6,-38,.56,14,.2]],
  l:[[.20,-20,-40,.40,20,.2],[.46,24,10,.62,-6,.3],[.74,20,14,.65,-10,.3],[.90,44,-40,.60,-8,.2],[1.20,10,-46,.50,8,.2]],
  body:[[.20,4,-10,0],[.50,-6,-20,3],[.74,-11,-26,4],[.88,14,12,-2],[1.00,17,18,-3],[1.30,6,6,0]], hips:[[.50,0,.0,-.03],[.74,0,.01,-.05],[.92,0,-.08,.04],[1.20,0,-.05,.0]], head:[[.30,-4,0,0],[.60,-8,6,0],[.94,-2,-4,.1],[1.24,5,8,0]],
  left:[[.62,.82,-.08,.20,.04],[1.20,1.44,-.065,-.03]], right:[[1.36,1.58,.065,.03]] } };
// Someone is too close: one flat cut with a knife, and away.
const cut = { name:'Farewell cut', side:'parryL', slides:true, total:1.20, aim:.36, ...HURT.cut, hits:[{ at:.42, end:.56, by:'r' }], go:[[.24,0],[.44,.55],[.62,.55],[1.02,-2.0]], tracks:{
  r:[[.14,30,-20,.46,10,.4],[.26,88,8,.58,-10,.6],[.36,86,8,.60,-14,.6],[.44,44,0,.67,-6,.4],[.50,4,-4,.67,0,.3],[.58,-44,-6,.60,16,.4],[.74,-50,-14,.50,22,.4],[.96,-22,-40,.46,18,.2]],
  l:[[.20,-24,-30,.40,20,.3],[.46,50,-34,.58,-8,.3],[.70,58,-34,.60,-10,.2],[.98,10,-44,.48,8,.2]],
  body:[[.24,2,38,-3],[.36,4,36,-3],[.48,12,0,2],[.60,11,-30,5],[.78,-4,-20,2],[1.00,-3,-4,0]], hips:[[.28,0,-.06,-.02],[.48,0,-.10,.04],[.72,0,-.06,-.03],[1.00,0,-.03,0]], head:[[.30,0,5,0],[.52,-4,-4,0],[.84,5,-3,0]],
  left:[[.22,.42,-.08,.20,.03],[.62,.86,-.07,-.10,.02],[1.02,1.16,-.065,-.03,.02]], right:[[.60,.80,.08,.14,.02],[1.00,1.14,.065,.03,.02]] } };
// Can't be blocked or parried: her arms open as if to embrace someone, then she is there.
const bite = { name:'Cold embrace', catches:true, side:'parryL', heavy:true, slides:true, total:2.15, aim:.78, leap:[.2,4.7], ...HURT.bite, hits:[{ at:.86, end:1.02, by:'both' }], go:[[.66,0],[.94,1]], tracks:{
  both:[[.20,20,-34,.50,10,.2],[.44,72,-2,.60,-16,.4],[.62,84,8,.62,-24,.4],[.76,72,8,.64,-22,.5],[.88,38,6,.67,-6,.5],[.98,4,0,.60,24,.5],[1.08,-14,-2,.46,50,.5],[1.30,-16,-6,.42,54,.4],[1.60,30,-34,.54,10,.2],[1.86,20,-48,.52,8,.2]],
  body:[[.30,-3,0,0],[.64,-8,0,3],[.78,2,0,0],[.90,17,0,0],[1.04,24,0,0],[1.34,20,4,0],[1.70,8,0,0]], hips:[[.40,0,.0,-.02],[.66,0,.01,-.06],[.86,0,-.07,.06],[1.06,0,-.12,.05],[1.40,0,-.10,.02],[1.80,0,-.04,0]], head:[[.40,2,10,0],[.66,6,14,.15],[.88,-8,0,.75],[1.02,-4,0,.9],[1.12,2,0,.1],[1.50,12,-6,.05],[1.80,6,0,0]],
  left:[[.66,.90,-.09,.24,.04],[1.62,1.86,-.065,-.03]], right:[[.90,1.14,.09,.02,.03],[1.84,2.04,.065,.03]] } };
// A dash without a sound: she leans, and her hair and her sleeves come after her. The way it goes is decided by the rules, see veer in witch.js.
const flit = { name:'Glide', side:'parryL', calls:true, slides:true, total:.56, aim:9, chain:.44, ...HURT.flit, hits:[{ at:.54, end:.55, by:'none' }], go:[[0,0],[1,0]], tracks:{
  both:[[.12,52,-46,.58,-14,.1],[.34,58,-44,.60,-16,.1]], body:[[.12,3,0,0],[.34,2,0,0]], hips:[[.10,0,-.08,0],[.34,0,-.07,0]], head:[[.20,3,0,0]] } };
export const FLIT={ from:.06, until:.40, far:3.6 };
// She has someone: she pulls them up against her, bends their head aside with one hand and bites.
const grip=(q, t, H, hands, k) => { const [ahead,lift]=carried(t,H.ahead,H); for (const s of ['r','l']) { const to=hands[s].map((v,j) => v+(j===1?lift:j===2?ahead:0)).map(v => v/SCALE); q[s]=mix(q[s],to,k); q[s+'c']=mix(q[s+'c'],30,k); q[s+'e']=mix(q[s+'e'],.35,k); } };
const feed = { name:'Bite', side:'parryL', heavy:true, calls:true, total:2.60, aim:0, ...HURT.feed, hits:FEED.at.map(at => ({ at, end:at+.05, by:'both' })), go:[[0,0],[1,0]], shakes:[[.56,.74,5],[.96,1.08,3],[1.36,1.48,3]], grips:(q,t) => grip(q,t,FEED,{ r:[.05,1.36,.20], l:[-.26,.86,.24] },ease(t/.18)*(1-ease((t-FEED.until)/.10))),
  from:{ r:[-14,-2,.46,50,.5], l:[-14,-2,.46,50,.5], body:[24,0,0], hips:[0,-.12,.05], head:[-4,0,.9], right:[.09,0,.02], left:[-.09,0,.24] }, tracks:{
  both:[[FEED.until,-4,0,.46,20,.5],[FEED.release,16,-2,.66,-18,.5],[1.98,34,-10,.64,-16,.3],[2.24,16,-40,.52,6,.2]],
  body:[[.20,12,-4,3],[.42,4,-8,5],[.54,24,-6,9],[.96,27,-6,10],[1.36,25,-7,10],[1.62,20,-4,6],[1.70,4,0,0],[1.84,18,0,0],[2.10,3,0,0]], hips:[[.24,0,-.07,.02],[.44,0,-.02,-.02],[.56,0,-.08,.02],[1.40,0,-.07,.02],[1.70,0,-.03,-.03],[1.86,0,-.08,.04],[2.20,0,-.03,0]],
  head:[[.22,-4,6,.3],[.42,-22,20,1],[.54,16,26,.6],[.62,18,26,.25],[.92,14,24,.5],[.98,20,27,.2],[1.32,14,24,.5],[1.40,20,27,.2],[1.62,-6,10,.3],[1.84,-4,0,.2],[2.10,-10,-8,.12],[2.34,2,-6,0]],
  left:[[1.94,2.18,-.065,-.03]], right:[[2.20,2.44,.065,.03]] } };

// ---------- attacks: old ----------
// Wide slashes with all her nails, from far behind one shoulder to far behind the other. They follow each other without a rest.
const claw1 = { name:'Nail rake', old:true, side:'parryL', total:1.20, aim:.36, chain:.66, ...HURT.claw1, hits:[{ at:.44, end:.60, by:'r' }], go:[[.22,0],[.52,1.5]], tracks:{
  r:[[.14,70,0,.56,0,.5],[.28,124,30,.62,-20,.7],[.36,128,34,.63,-24,.7],[.44,92,20,.66,-16,.5],[.52,30,8,.67,0,.4],[.60,-34,-2,.64,18,.4],[.72,-66,-12,.52,28,.4],[.92,-30,-26,.50,22,.3]],
  l:[[.20,10,-30,.52,20,.4],[.46,56,-16,.60,-6,.5],[.70,96,-4,.62,-14,.6],[.96,50,-22,.58,4,.4]],
  body:[[.16,40,-26,5],[.34,30,-48,9],[.44,38,-22,3],[.52,48,12,-4],[.62,52,40,-9],[.80,52,42,-9],[1.00,52,14,-3]], hips:[[.28,.05,-.16,-.12],[.50,0,-.26,-.02],[.68,-.05,-.27,.0],[1.00,0,-.23,-.10]], head:[[.30,-46,12,.6],[.50,-52,-4,1],[.74,-54,-8,.5],[1.0,-54,0,.2]],
  left:[[.18,.44,-.22,.26,.10]], right:[[.50,.72,.18,.06,.06]] } };
const claw2 = { name:'Back rake', old:true, side:'parryR', total:1.16, aim:.24, chain:.62, ...HURT.claw2, hits:[{ at:.38, end:.54, by:'l' }], go:[[.16,0],[.46,1.5]], tracks:{
  l:[[.12,116,20,.62,-12,.7],[.24,128,34,.63,-24,.7],[.30,126,34,.63,-24,.7],[.38,92,20,.66,-16,.5],[.46,30,8,.67,0,.4],[.54,-34,-2,.64,18,.4],[.66,-66,-12,.52,28,.4],[.88,-30,-26,.50,22,.3]],
  r:[[.16,-20,-24,.52,20,.4],[.40,56,-16,.60,-6,.5],[.64,96,-4,.62,-14,.6],[.92,50,-22,.58,4,.4]],
  body:[[.12,44,50,-9],[.28,32,50,-9],[.38,38,22,-3],[.46,48,-12,4],[.56,52,-40,9],[.74,52,-42,9],[.96,52,-14,3]], hips:[[.24,-.05,-.16,-.10],[.44,0,-.26,-.02],[.62,.05,-.27,.0],[.96,0,-.23,-.10]], head:[[.24,-46,-12,.6],[.44,-52,4,1],[.68,-54,8,.5],[.96,-54,0,.2]],
  right:[[.12,.38,.22,.26,.10],[.98,1.12,.17,.10]], left:[[.44,.64,-.18,-.02,.06],[.92,1.08,-.17,-.14]] } };
// Both hands at once, thrown wide open and crossed in front of her. Afterwards she is spent for a moment.
const claw3 = { name:'Open ribs', old:true, side:'parryL', heavy:true, total:1.75, aim:.40, ...HURT.claw3, hits:[{ at:.54, end:.68, by:'both' }], go:[[.30,0],[.60,1.9]], tracks:{
  both:[[.18,80,20,.60,-10,.7],[.36,116,46,.62,-26,.8],[.46,118,48,.63,-28,.8],[.54,88,26,.66,-18,.6],[.62,30,6,.67,0,.4],[.68,-10,-6,.64,16,.4],[.80,-40,-20,.52,28,.4],[1.10,-24,-22,.50,24,.3],[1.42,6,-26,.54,18,.3]],
  body:[[.18,34,0,0],[.42,8,0,0],[.50,12,0,0],[.62,50,0,0],[.74,64,0,0],[1.10,62,4,2],[1.44,56,0,0]], hips:[[.20,0,-.22,-.12],[.44,0,-.08,-.12],[.62,0,-.28,.04],[.80,0,-.32,.02],[1.20,0,-.30,-.02],[1.50,0,-.24,-.10]], head:[[.40,-34,0,.9],[.60,-56,0,1],[.84,-56,0,.5],[1.10,-46,8,.5],[1.36,-52,-6,.4]],
  right:[[.26,.56,.22,.24,.16],[1.42,1.62,.17,.10]], left:[[.34,.62,-.22,.06,.14],[1.50,1.70,-.17,-.14]] } };
// Sideways or back on hands and feet, like a spider.
const skitter = { name:'Skitter', old:true, side:'parryL', calls:true, slides:true, total:.52, aim:9, chain:.42, ...HURT.skitter, hits:[{ at:.50, end:.51, by:'none' }], go:[[0,0],[1,0]], tracks:{
  r:[[.10,26,22,.60,20,.5],[.18,40,0,.60,20,.5],[.26,10,20,.62,20,.5],[.34,40,2,.60,20,.5],[.44,20,0,.58,18,.4]], l:[[.10,40,0,.60,20,.5],[.18,10,20,.62,20,.5],[.26,40,2,.60,20,.5],[.34,14,20,.62,20,.5],[.44,22,-4,.58,18,.4]],
  body:[[.10,74,8,3],[.18,74,-8,-3],[.26,74,8,3],[.34,72,-6,-2]], hips:[[.10,0,-.38,-.16],[.36,0,-.36,-.16]], head:[[.10,-68,8,.4],[.22,-68,-8,.4],[.36,-66,4,.3]], low:[[.10,1],[.38,1]],
  right:[[.02,.12,.28,.06],[.20,.30,.20,-.06],[.40,.50,.17,.10]], left:[[.10,.22,-.28,-.10],[.28,.38,-.20,.0],[.42,.52,-.17,-.14]] } };
export const SCUTTLE={ from:.02, until:.40, far:3.4 };
// She drops on hands and feet and runs. The rules decide when she jumps.
export const RUN={ speed:10.5, near:7.6, most:2.6, least:.32, turn:2.6 };
const sprint = { name:'On all fours', old:true, gait:'crawl', side:'parryL', calls:true, total:RUN.most, aim:0, ...HURT.sprint, hits:[{ at:RUN.most-.02, end:RUN.most-.01, by:'none' }], go:[[0,0],[1,0]] };
// Can't be blocked or parried. She lands on whoever she hits.
const CROUCH={ r:[16,8,.52,26,.6], l:[16,2,.50,26,.6], body:[78,0,0], hips:[0,-.46,-.24], head:[-70,0,.3], low:[1], right:[.24,0,-.10], left:[-.24,0,-.22] };
const pounce = { name:'Savage leap', old:true, catches:true, side:'parryL', heavy:true, slides:true, total:2.65, aim:.50, leap:[1.0,8.6], ...HURT.pounce, hits:[{ at:1.03, end:1.18, by:'both' }], go:[[.50,0],[1.16,1]], from:CROUCH, air:[[.50,0],[.64,.52],[.81,.88],[.97,.74],[1.16,0]], tracks:{
  both:[[.20,18,4,.46,30,.7],[.44,20,0,.42,34,.8],[.57,56,50,.60,-10,.7],[.74,84,56,.64,-20,.7],[.95,88,50,.65,-20,.7],[1.07,44,34,.67,-6,.6],[1.16,2,12,.66,26,.4],[1.28,16,6,.60,28,.5],[1.54,24,8,.62,24,.5],[1.92,18,4,.54,24,.5],[2.30,20,-14,.54,18,.4]],
  body:[[.24,82,0,0],[.46,84,0,0],[.64,40,0,0],[.87,44,0,0],[1.16,74,0,0],[1.28,82,0,0],[1.60,78,6,4],[1.96,72,-4,-3],[2.30,58,0,0]], hips:[[.24,0,-.50,-.26],[.46,0,-.54,-.30],[.64,0,-.10,.10],[.87,0,.22,.06],[1.05,0,.06,.0],[1.22,0,-.46,-.14],[1.40,0,-.52,-.20],[1.90,0,-.44,-.18],[2.30,0,-.28,-.12]], head:[[.30,-72,0,.5],[.46,-74,6,.8],[.69,-40,0,1],[1.12,-58,0,1],[1.30,-52,0,.4],[1.56,-44,16,.5],[1.80,-48,-14,.5],[2.20,-54,0,.2]], low:[[.50,1],[.69,.5],[.97,.5],[1.22,1],[2.00,1]],
  right:[[.54,.72,.16,-.46,0,.24],[.72,1.22,.26,-.02,.10],[2.10,2.36,.17,.10]], left:[[.54,.72,-.16,-.56,0,.20],[.72,1.24,-.26,-.14,.10],[2.26,2.50,-.17,-.14]] } };
// On top of them: teeth and nails by turns, and she kicks herself off.
// Right, left, right, left, all four alike, and one bite at the end with both hands flat on the floor. swipe: one of these for the arm that rakes at time t: from far outside, low over whoever is under her at t, and right across; the chest winds up and turns with it.
const swipe=t => [[t-.12,70,34,.56,-10,.8],[t-.075,104,50,.62,-16,.8],[t-.04,74,40,.65,-10,.7],[t,8,32,.56,6,.7],[t+.035,-44,26,.62,20,.5],[t+.06,-56,20,.58,24,.5],[t+.12,10,14,.56,24,.6]], winds=(t,k) => [[t-.075,58,-36*k,9*k],[t+.05,72,32*k,-8*k]], RAKES=MAUL.at.slice(0,4), BITE=MAUL.at[4];
const maul = { name:'Mauling', old:true, side:'parryL', heavy:true, calls:true, total:2.74, aim:0, ...HURT.maul, hits:MAUL.at.map((at,i) => ({ at, end:at+.07, by:at===BITE?'teeth':'rl'[i%2] })), go:[[MAUL.until,0],[2.31,-2.6]], slides:true, shakes:[[BITE+.06,BITE+.42,9]],
  from:{ r:[10,14,.62,26,.4], l:[10,14,.62,26,.4], body:[74,0,0], hips:[0,-.40,-.10], head:[-58,0,1], low:[1], right:[.27,0,.06], left:[-.27,0,-.04] }, tracks:{
  r:[...swipe(RAKES[0]),...swipe(RAKES[2]),[BITE-.20,46,26,.60,10,.7],[BITE-.02,34,-18,.60,26,.6],[MAUL.until,34,-18,.60,26,.6],[2.01,20,16,.66,0,.5],[2.21,30,2,.60,10,.5],[2.43,24,-14,.56,16,.4]],
  l:[[.16,14,14,.54,20,.6],...swipe(RAKES[1]),...swipe(RAKES[3]),[BITE-.20,46,26,.60,10,.7],[BITE-.02,34,-18,.60,26,.6],[MAUL.until,34,-18,.60,26,.6],[2.01,20,16,.66,0,.5],[2.21,30,2,.60,10,.5],[2.43,24,-14,.56,16,.4]],
  body:[...RAKES.flatMap((t,i) => winds(t,i%2?-1:1)),[BITE-.20,56,0,0],[BITE,106,0,0],[BITE+.16,104,0,0],[BITE+.28,98,0,0],[MAUL.until,104,0,0],[1.99,60,0,0],[2.21,74,0,0],[2.43,60,0,0]], hips:[[.28,0,-.36,-.14],[.79,0,-.36,-.14],[BITE-.20,0,-.34,-.16],[BITE,0,-.47,.02],[MAUL.until,0,-.47,.02],[2.03,0,-.16,-.10],[2.23,0,-.44,-.16],[2.43,0,-.30,-.12]],
  head:[...RAKES.map((t,i) => [t-.06,-52,i%2?12:-10,1]),[BITE-.18,-62,0,1],[BITE-.04,14,0,1],[BITE+.02,22,0,.2],[MAUL.until,18,0,.3],[2.03,-60,0,1],[2.39,-54,0,.4]], low:[[2.21,1]],
  right:[[1.87,2.21,.24,.02,.20],[2.43,2.61,.17,.10]], left:[[1.89,2.25,-.24,-.12,.18],[2.49,2.69,-.17,-.14]] } };

const from={ knives2:'knives', claw2:'claw1', claw3:'claw2' };
export const WITCH_MOVES={}; for (const [k,m] of Object.entries({ knives, knives2, potion, cut, bite, feed, flit, claw1, claw2, claw3, skitter, sprint, pounce, maul })) { const was=WITCH_MOVES[from[k]]; if (!m.old&&m.slides) m.tracks={ ...m.tracks, hips:m.tracks.hips.map(([t,x,y,z]) => [t,x,y<0?y*.45:y,z]) }; // she keeps her knees nearly straight
  WITCH_MOVES[k]=drawn({ ...m, id:k, turns:0, ...(was?{ after:{ lines:was.lines, chain:was.chain, feet:was.footing.map(f => f(was.chain)) } }:{}), hits:m.hits.map(h => ({ damage:m.damage, posture:m.posture, heavy:!!m.heavy, side:m.side, tall:2.1, ...h })) }); }
export const WITCH_UNPARRYABLE=['bite','pounce'];

// ---------- everything else she does ----------
const KNEEL={ body:[26,0,0], hips:[0,-.40,.02] }, WRECK={ body:[70,0,0], hips:[0,-.50,-.10] };
const DOWN={ r:[12,-50,.60,10,.1], l:[30,-34,.40,30,.2], head:[20,-10,.2], right:[.10,0,.24], left:[-.10,.03,-.34] }, HEAP={ r:[20,6,.60,16,.4], l:[26,0,.56,16,.4], head:[-20,12,.4], right:[.22,0,.04], left:[-.22,.02,-.24] };
const CLIPS={
  guard:{ total:1 },
  // thrown back by a parry, stretched to as long as she is locked: her sleeves fly up and she turns half round on her heel
  recoil:{ total:.85, slides:true, tracks:{ r:[[.08,40,10,.60,0,.4],[.18,84,50,.65,-20,.5],[.30,104,54,.64,-22,.5],[.52,70,-10,.58,-6,.3]], l:[[.14,60,-14,.60,-10,.3],[.34,76,0,.62,-14,.3],[.58,30,-40,.50,6,.2]], body:[[.12,-14,-26,6],[.30,-18,-32,7],[.56,0,-8,1]], hips:[[.14,.02,-.05,-.08],[.36,.01,-.07,-.09],[.62,0,-.03,-.02]], head:[[.12,-16,10,.5],[.36,-8,12,.2]], right:[[.04,.24,.08,-.26,.03],[.58,.76,.065,.03,.02]] } },
  // on one knee after a posture break, one hand on the floor
  stagger:{ total:3, tracks:{ r:[[.16,50,20,.60,-8,.4],[.42,...DOWN.r],[2.5,...DOWN.r]], l:[[.18,60,10,.58,-8,.4],[.44,...DOWN.l],[2.5,...DOWN.l]], body:[[.14,-10,10,0],[.42,...KNEEL.body],[1.2,31,-4,-3],[2.0,27,4,3],[2.5,31,0,0]], hips:[[.42,...KNEEL.hips],[2.55,...KNEEL.hips]], head:[[.16,-14,0,.5],[.46,...DOWN.head],[1.1,24,10,.2],[1.8,20,-10,.2],[2.5,20,0,.1]], left:[[.06,.34,-.10,-.34,.04,.03],[2.56,2.80,-.065,-.03]], right:[[.22,.42,.10,.24],[2.74,2.92,.065,.03]] } },
  struck:{ total:1.5, from:{ ...DOWN, ...KNEEL }, tracks:{ both:[[.12,20,-30,.50,10,.4],[.34,10,-28,.48,16,.4],[.46,40,10,.60,-10,.5],[.62,70,44,.65,-20,.5],[.80,76,20,.62,-14,.4],[1.08,30,-40,.52,4,.2]], body:[[.12,36,-2,1],[.34,42,-5,2],[.48,6,-12,5],[.62,-20,-16,6],[.82,-14,-6,0],[1.08,6,3,-2]], hips:[[.14,0,-.42,.05],[.36,0,-.41,.07],[.58,0,-.20,-.08],[.82,0,-.13,-.09],[1.12,0,-.07,-.03]], head:[[.12,18,0,.5],[.36,20,0,.3],[.52,-6,0,.9],[.66,-20,0,.7],[.95,-2,8,.2]], left:[[.40,.60,-.09,-.36],[1.10,1.32,-.065,-.03]], right:[[.60,.84,.08,-.10],[1.30,1.44,.065,.03]] } },
  // half her health is gone. She clutches her face, folds up, and what straightens a little after the smoke is not the same woman: arms flung wide, nails out, she shrieks
  ignite:{ total:2.40, burst:1.20, shifts:true, shakes:[[.55,1.20,5],[1.36,2.05,4]], tracks:{
    both:[[.22,30,10,.52,0,.5],[.42,-24,34,.34,50,.6],[.80,-28,38,.32,56,.6],[1.12,-28,40,.30,60,.6],[1.24,30,20,.44,20,.7],[1.36,84,34,.62,-24,.7],[1.60,98,44,.65,-28,.7],[1.98,92,36,.64,-26,.6],[2.16,50,0,.58,0,.4]],
    body:[[.20,-10,0,0],[.44,16,0,0],[.84,40,6,3],[1.14,62,0,0],[1.24,66,0,0],[1.38,22,0,0],[1.62,16,0,0],[2.00,24,0,0],[2.20,46,0,0]], hips:[[.20,0,.0,-.04],[.46,0,-.08,-.02],[.90,0,-.24,-.02],[1.18,0,-.44,-.02],[1.38,0,-.16,-.06],[1.62,0,-.12,-.08],[2.02,0,-.16,-.10]],
    head:[[.20,-18,0,.6],[.46,20,0,.3],[1.14,24,0,.2],[1.26,0,0,.3],[1.40,-44,0,1],[1.60,-50,8,1],[1.96,-46,-6,1],[2.16,-52,0,.4]], low:[[1.18,0],[1.40,.3]],
    right:[[1.20,1.36,.24,.12,.08],[2.08,2.24,.17,.10]], left:[[1.24,1.40,-.24,-.12,.08],[2.16,2.32,-.17,-.14]] } },
  victory:{ total:1.6, stays:true, tracks:{ r:[[.40,-30,20,.40,30,.4],[.80,-34,34,.34,44,.4],[1.6,-34,34,.34,44,.4]], l:[[.60,-22,-34,.36,30,.1],[1.6,-22,-34,.36,30,.1]], body:[[.60,-3,-10,2],[1.6,-3,-10,2]], head:[[.60,6,10,.0],[1.0,8,14,0],[1.6,8,14,0]] } }, // she laughs behind her sleeve
  defeat:{ total:2.4, stays:true, tracks:{ both:[[.25,60,30,.60,-16,.5],[.80,24,-46,.62,0,.2],[1.25,22,-44,.60,0,.2],[1.75,40,70,.62,0,.4],[2.4,40,70,.62,0,.4]], body:[[.25,-14,8,4],[.85,14,4,2],[1.30,24,0,-2],[1.75,86,0,0],[2.4,87,0,0]], hips:[[.25,0,-.04,-.06],[.85,0,-.50,.02],[1.30,0,-.49,.03],[1.75,0,-.74,.14],[2.4,0,-.74,.14]], head:[[.25,-16,0,.8],[.85,10,0,.4],[1.35,16,10,.2],[1.8,-10,20,.1],[2.4,-10,22,.1]], right:[[.30,.70,.11,-.30,.05,.02],[1.40,1.75,.11,-.46,.02,.03]], left:[[.45,.85,-.11,-.34,.05,.02],[1.45,1.78,-.11,-.46,.02,.03]] } } };
const WILD={
  guard:{ total:1 },
  recoil:{ total:.85, slides:true, tracks:{ r:[[.08,60,20,.60,0,.6],[.18,100,60,.65,-20,.7],[.30,112,66,.64,-22,.7],[.54,60,0,.58,0,.4]], l:[[.14,70,10,.60,-10,.5],[.34,90,34,.62,-14,.6],[.58,40,-10,.56,6,.4]], body:[[.12,18,-24,7],[.30,8,-32,9],[.56,40,-8,2]], hips:[[.14,.03,-.16,-.22],[.36,.02,-.20,-.24],[.62,0,-.22,-.16]], head:[[.12,-40,14,1],[.36,-30,16,.7],[.62,-50,0,.3]], right:[[.04,.24,.20,-.30,.06],[.56,.76,.17,.10]], left:[[.30,.48,-.20,-.36,.05],[.66,.82,-.17,-.14]] } },
  stagger:{ total:3, tracks:{ r:[[.16,60,40,.62,-8,.6],[.42,...HEAP.r],[2.5,...HEAP.r]], l:[[.18,70,34,.60,-8,.6],[.44,...HEAP.l],[2.5,...HEAP.l]], body:[[.14,16,10,0],[.42,...WRECK.body],[1.2,74,-6,-4],[2.0,68,6,4],[2.5,72,0,0]], hips:[[.42,...WRECK.hips],[2.55,...WRECK.hips]], head:[[.16,-30,0,1],[.46,...HEAP.head],[1.1,-14,16,.4],[1.8,-20,-16,.5],[2.5,-30,6,.3]], low:[[.42,.7],[2.5,.7]], left:[[.06,.34,-.22,-.24,.05,.02],[2.56,2.80,-.17,-.14]], right:[[.22,.42,.22,.04],[2.74,2.92,.17,.10]] } },
  struck:{ total:1.5, from:{ ...HEAP, ...WRECK, low:[.7] }, tracks:{ both:[[.12,24,20,.50,20,.6],[.34,16,24,.46,26,.6],[.46,50,50,.60,-10,.6],[.62,88,70,.65,-20,.7],[.80,90,44,.62,-14,.6],[1.08,40,-6,.56,8,.4]], body:[[.12,78,-2,1],[.34,82,-5,2],[.48,44,-12,5],[.62,6,-16,7],[.82,12,-6,0],[1.08,50,3,-2]], hips:[[.14,0,-.52,-.08],[.36,0,-.51,-.06],[.58,0,-.26,-.18],[.82,0,-.22,-.20],[1.12,0,-.26,-.14]], head:[[.12,-20,0,1],[.36,-16,0,.5],[.52,-36,0,1],[.66,-40,0,1],[.95,-46,10,.5]], low:[[.36,.7],[.70,.3]], left:[[.40,.60,-.20,-.40],[1.10,1.32,-.17,-.14]], right:[[.60,.84,.20,-.14],[1.30,1.44,.17,.10]] } },
  victory:{ total:1.6, stays:true, shakes:[[.5,9,4]], tracks:{ both:[[.40,60,30,.60,-14,.6],[.70,80,46,.64,-24,.7],[1.6,80,46,.64,-24,.7]], body:[[.40,40,0,0],[.70,20,0,0],[1.6,20,0,0]], hips:[[.60,0,-.16,-.10],[1.6,0,-.16,-.10]], head:[[.40,-50,0,.4],[.70,-46,0,1],[1.6,-46,0,1]] } }, // she shrieks over them
  // on her back at the end, her hands curled up like a dead spider's legs
  defeat:{ total:2.4, stays:true, tracks:{ both:[[.22,80,60,.62,-16,.6],[.70,50,30,.60,-10,.5],[1.10,60,40,.60,-10,.5],[1.50,24,30,.44,50,.5],[1.9,10,24,.36,70,.5],[2.4,8,22,.34,74,.5]], body:[[.22,20,14,6],[.70,34,-6,-4],[.95,10,0,0],[1.35,-80,0,0],[1.45,-76,0,0],[2.4,-80,0,0]], hips:[[.22,0,-.20,-.16],[.70,0,-.34,-.14],[1.00,0,-.46,-.20],[1.35,0,-.74,-.30],[2.4,0,-.74,-.30]], head:[[.22,-40,0,1],[.75,-30,16,1],[1.0,-20,0,.8],[1.35,-20,14,.4],[1.8,-14,30,.25],[2.4,-14,32,.25]], low:[[.60,.4],[1.2,.8],[2.4,.8]], right:[[.30,.60,.20,-.26,.05],[1.05,1.35,.22,.22,.10,.12],[1.40,1.80,.14,.06,.0,.24]], left:[[.45,.75,-.20,-.36,.05],[1.10,1.40,-.22,.18,.10,.12],[1.44,1.86,-.14,.04,.0,.22]] } } };
export const WITCH_CLIPS=Object.fromEntries(Object.entries(CLIPS).map(([k,m]) => [k,drawn(m)])), WITCH_WILD=Object.fromEntries(Object.entries({ ...WILD, ignite:CLIPS.ignite }).map(([k,m]) => [k,drawn({ ...m, old:true })]));
const guardOf=old => bossPose((old?WITCH_WILD:WITCH_CLIPS).guard,0);

// The young one takes small steps that nobody sees under her kimono, so she seems to float, and leans a little into her way. The old one scuttles with bent knees, her head low and her arms swinging.
// phase 0..1 is one step with each foot; f and s are -1..1, how much of it goes forwards and to the right; k how fast.
export const STRIDE={ cycle:.62, speed:3.0 };
export function bossWalk(phase, f, s, k, calm=0, stoop=0, old=0) {
  const o=guardOf(old), foot=u => { u=((u%1)+1)%1; return u<.5?[.5-u*2,0]:[-.5+(u-.5)*2,Math.sin((u-.5)*2*Math.PI)]; }, a=foot(phase), b=foot(phase+.5), w=Math.sin((phase+.25)*2*Math.PI), late=Math.sin((phase+.25)*2*Math.PI-.8);
  if (!old) { const L=.34*k; o.fr=[.065+a[0]*L*s,a[1]*.04*k,.03*(1-k)+a[0]*L*f]; o.fl=[-.065+b[0]*L*s,b[1]*.04*k,-.03*(1-k)+b[0]*L*f]; o.p=[0,.022-.03*k,0]; o.c=[1+5*k*f,-3*w*k*f,5*k*s]; o.turn=2*w*k*f; o.look=4-3*k*f; o.tilt=-3*k*s; }
  else { const L=.78*k; o.fr=[.17+a[0]*L*s,a[1]*.18*k,.10*(1-k)+a[0]*L*f]; o.fl=[-.17+b[0]*L*s,b[1]*.18*k,-.14*(1-k)+b[0]*L*f]; o.p=[.05*Math.sin(phase*2*Math.PI)*k,-.22-.05*k+.03*k*Math.cos(phase*4*Math.PI),-.12]; o.c=[52+8*k*f,-18*w*k*(f||.5),-7*Math.sin(phase*2*Math.PI)*k]; o.turn=10*w*k*f; o.look=-54-8*k*f; o.tilt=9*late*k; o.jaw=.12+.2*k; }
  const chest=trunk(o).chest, A=(old?OLD:YOUNG).arm; for (const [h,n] of [['r',1],['l',-1]]) { const q=-n*late*k; reach(o,chest,h,n,old?[A[0]+8*k,A[1]+30*q,A[2],A[3]+8*q,A[4]]:[A[0]+26*k,A[1]-8*k+4*q*f,A[2]+.08*k,A[3]-10*k,A[4]]); }
  return o; }

// ---------- her kimono ----------
// It hangs from her sash round both legs, wherever they are: rows of points from top to bottom, all going round the same way, in metres and from her own middle on the floor. The first five are the overlap in front.
// Young it is long and narrow and touches the floor; old it ends in rags below the knee, so that her legs can run.
// lag: how far the hem trails behind [right, forward]. fold: how deep its folds are.
const FRONT=[-.40,-.20,0,.20,.40], N=16;
const WAYS=Array.from({ length:N },(_,k) => Math.PI/2+(k<5?FRONT[k]:.40+(2*Math.PI-.80)*(k-4)/12));
export const ROBE={ round:N, young:{ fold:.006, rows:[[0,-.18,.078,.112],[0,.02,.095,.132],[0,.45,.092,.128],[1,0,.090,.122],[1,.50,.096,.132],[1,.95,.118,.160],[1,1.10,.150,.196]] }, old:{ fold:.012, rag:.10, rows:[[0,-.18,.080,.112],[0,.02,.098,.132],[0,.30,.108,.138],[0,.62,.118,.142],[0,.95,.126,.150],[1,.25,.138,.160],[1,.48,.146,.168]] } }; // rows: [on the thigh or the shin, how far down it, half its width and depth there besides the distance between the legs]
export function robe(B, lag=[0,0], old=false) {
  const W=old?ROBE.old:ROBE.young, X=B.pelvis.x; return W.rows.map(([low,u,wide,deep],i) => {
    const on=k => { const b=B[(low?'shin_':'thigh_')+k]; return add(b.at,b.y,u*(low?BODY.shin:BODY.thigh)); }, r=on('r'), l=on('l'), c=add(add(r,l).map(v => v/2),[lag[0],0,lag[1]],((i-1)/(W.rows.length-2))**2*(i>1)), leg=low?'shin_':'thigh_';
    let y=unit(add(B[leg+'r'].y,B[leg+'l'].y)); if (dot(y,B.pelvis.y)>-.05) y=unit(add(y,B.pelvis.y,-.6)); const up=ease((-y[1]-.45)/.4); y=unit(add(y.map(v => v*(1-up)),[0,-1,0],up)); const x=unit(add(X,y,-dot(X,y))), z=cross(y,x), half=sub(r,l).map(v => v/2), last=i===W.rows.length-1;
    return WAYS.map((a,k) => { const d=add(x.map(v => v*Math.cos(a)),z,Math.sin(a)), far=Math.abs(dot(half,d))+1/Math.hypot(Math.cos(a)/wide,Math.sin(a)/deep)+(i>1&&k>4?W.fold*(k%2?1:-1):0); let p=add(c,d,far); if (last&&W.rag) p=add(p,y,(k%2?-1:.6)*W.rag*(.6+.4*Math.sin(k*2.3))); return [p[0],Math.max(.012,p[1]),p[2]]; }); }); }
