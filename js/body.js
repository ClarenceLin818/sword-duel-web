// The shared body of everybody big: how a skeleton is put together out of points and angles, how a pose is read out of a clip, and how two poses are mixed. For all the <name>-moves.js files, which bring only
// sizes, clips and what is special about somebody (a horse, a robe, two swords). No drawing and no rules here, only numbers. How to make a new big enemy with it: docs/NEW_MOB.md.
// Metres, seconds, degrees; a point is [right, up, forward]. A bone is { at, x, y, z }: x points right, y up along the part (for arms, legs and weapons: from the joint outwards), z forwards.

import { beat } from './weapon-classes.js';
import { HANDLING, clear, counted, away, stretch, ledOf, lowered, lined, freed, bodyOf, hang, soft, flat as level } from './handling.js';

// ---------- points and angles ----------
export const R=Math.PI/180;
export const add=(a,b,k=1) => [a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k], sub=(a,b) => add(a,b,-1), dot=(a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len=a => Math.sqrt(dot(a,a)), unit=a => { const l=len(a)||1; return [a[0]/l,a[1]/l,a[2]/l]; };
export const cross=(a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const across=(v, y) => unit(sub(v,y.map(q => q*dot(v,y)))); // the part of v that is square to y
// yaw: right shoulder forwards; pitch: bending forwards; roll: leaning to the right
export const turned=(v, pitch, yaw, roll) => { let [x,y,z]=v, c=Math.cos(roll*R), s=Math.sin(roll*R); [x,y]=[x*c+y*s,y*c-x*s]; c=Math.cos(pitch*R); s=Math.sin(pitch*R); [y,z]=[y*c-z*s,z*c+y*s]; c=Math.cos(yaw*R); s=Math.sin(yaw*R); return [x*c-z*s,y,z*c+x*s]; };
export const aimed=(side, up) => [Math.sin(side*R)*Math.cos(up*R),Math.sin(up*R),Math.cos(side*R)*Math.cos(up*R)]; // the direction so many degrees to the right of straight ahead, and so many up
export const flat=(side, up, roll) => { const x=[Math.cos(side*R),0,-Math.sin(side*R)], z=cross(x,aimed(side,up)); return add(x.map(v => v*Math.cos(roll*R)),z,Math.sin(roll*R)); }; // for something flat that points there: where its flat side is wide, rolled this far

// ---------- bones ----------
export const frame=(at, p=0, y=0, r=0) => ({ at, x:turned([1,0,0],p,y,r), y:turned([0,1,0],p,y,r), z:turned([0,0,1],p,y,r) });
export const put=(b, v) => add(add(add(b.at,b.x,v[0]),b.y,v[1]),b.z,v[2]); // where a point is that is given as seen from this bone
export const pointing=(at, dir, front) => { const y=unit(dir), z=across(front,y); return { at, y, z, x:cross(y,z) }; }; // a bone from here in this direction, its front as near to `front` as it can be
// Two bones from a to b, with lengths l1 and l2: gives the joint between them and the end, which is nearer than b if b is out of reach. pole: where the joint points, or a function of the direction from a to b, see knee and elbow.
export const bend=(a, b, l1, l2, pole) => { const d=sub(b,a), y=unit(d), far=l1+l2-.004; let L=len(d); if (L>far) { b=add(a,y,far); L=far; } L=Math.max(L,Math.abs(l1-l2)+.01); const x=(l1*l1-l2*l2+L*L)/(2*L), h=Math.sqrt(Math.max(0,l1*l1-x*x)), n=typeof pole==='function'?pole(y):across(pole,y); return [add(add(a,y,x),n,h),b]; };
// Where an elbow points is the same for everybody (hang in handling.js). k: 1 for the right arm, -1 for the left. turn: how far it swings outwards and up from hanging, in degrees.
export const elbow=(chest, k, turn) => y => { const v=[dot(y,chest.x),dot(y,chest.y),dot(y,chest.z)], h=hang([v[0]*k,v[1],v[2]]), l=across([h[0]*k,h[1],h[2]],v), m=add(l.map(q => q*Math.cos(turn*k*R)),cross(v,l),Math.sin(turn*k*R));
  return add(add(chest.x.map(q => q*m[0]),chest.y,m[1]),chest.z,m[2]); };
// Hips and chest of a pose. S: his sizes (hip, spine). q.p: where the hips are, q.c: the chest [bend, turn, lean], q.turn: how far the hips are turned. tips: which share of the bend the hips take over.
export const trunkOf=(S, q, tips) => { const [pitch,yaw,roll]=q.c, pelvis=frame([q.p[0],S.hip+q.p[1],q.p[2]],pitch*tips,q.turn,roll*.4); return { pelvis, chest:frame(put(pelvis,[0,S.spine-S.hip,0]),pitch,yaw,roll) }; };
export const shoulderOf=(S, chest, k) => put(chest,[S.shoulder[0]*k,S.shoulder[1]-S.spine,0]); // k: 1 for the right one, -1 for the left
// Both legs, into the skeleton L: from the hips to where the feet stand, q.fr and q.fl. out: how far the knees point outwards. toes: how far each foot is turned outwards, in degrees.
export const legs=(L, S, q, out, toes) => { for (const [s,k] of [['r',1],['l',-1]]) {
  const f=q['f'+s], hip=put(L.pelvis,[S.hipX*k,0,0]), [knee,ankle]=bend(hip,[f[0],f[1]+S.ankle,f[2]],S.thigh,S.shin,[k*out,0,1]);
  L['thigh_'+s]=pointing(hip,sub(knee,hip),[0,0,1]); L['shin_'+s]=pointing(knee,sub(ankle,knee),[0,0,1]); L['foot_'+s]=frame(ankle,Math.min(50,f[1]*160),k*toes,0); } };
// ---------- arms ----------
// All arms of everybody big go through here, and through the rules of handling.js, which the small fighters share (solve in pose.js). Before them the skeleton L needs its chest and its head: the head sits on the base of the neck.
const near=(v, at, far) => { const d=sub(v,at), n=len(d); return n>far?add(at,d,far/n):v; };
const between=(v, at, least, far) => { const d=sub(v,at), n=len(d)||1; return add(at,d,Math.max(least,Math.min(far,n))/n); };
// A fist within the rules: out of the neck's zone, and no further from the shoulder sh than far. long: how long the arm is.
export const fitted=(v, sh, neck, long, far, led=1) => near(clear(v,neck,long,led),sh,stretch(long,far));
// Both hands of somebody with one weapon, by the rule for the neck, as far as it counts at this moment (`led` of the pose, see handling.js). place(R, N) puts the weapon and both fists, so that the places where they hold it stay so far from his neck: place(0,0) as they are drawn.
// It gives back the right fist, the left one, and where on the weapon the left one holds or would hold. two: how much it does, 0 to 1. A fist that has to be led round takes the whole weapon with it, and the other fist too.
function handled(q, L, long, two, place) { const was=place(0,0), neck=L.head.at, k=HANDLING.neck.on?q.led??1:0; if (k<=0) return was; const R=counted(was[0],neck,long,1), N=counted(was[2],neck,long,two); if (away(was[0],neck,R)===was[0]&&(two<=0||away(was[2],neck,N)===was[2])) return was;
  const to=place(R,N); return k>=1?to:was.map((v,j) => v.map((x,i) => x+(to[j][i]-x)*k)); }
// As much of a way down as the head of the weapon has room for over the floor, so that a low sweep doesn't sink into it.
const above=(down, room) => room<=0?0:down/(1+(down/room)**4)**.25;
// How far a whole weapon is moved by the rule for level blows (handling.js): down in front of the waist, and out on long arms while it strikes. r, l: both fists as they are drawn, two: how much the left one holds on, dir: where the weapon points, A, B: the shoulders.
function sunk(S, q, L, r, l, two, dir, A, B) { if (q.rests) return [0,0,0]; const low=q.low??1, neck=L.head.at, long=S.upper+S.fore, blow=(1-(q.led??1))*low, mid=add(r,sub(l,r),two/2), by=[0,-above(low*lowered(neck[1]-mid[1],S.neck-S.hip,dir[1],blow,mid[1]),r[1]+dir[1]*(S.axe||S.log||S.tip||S.stick||0)-.06),0], k=blow*level(dir[1]); if (k<=0) return by;
  const from=two>.5?neck:A, out=[mid[0]-from[0],0,mid[2]-from[2]], n=len(out), most=HANDLING.level.arms*long; if (n<.05) return by; const over=x => { const o=add(by,out,x/n); return Math.max(len(sub(add(r,o),A)),two>.5?len(sub(add(l,o),B)):0)>most; }; if (over(0)) return by;
  let a=0, b=.5*long; for (let i=0;i<9;i++) { const x=(a+b)/2; if (over(x)) b=x; else a=x; } return add(by,out,a*k*soft(n/(.45*long))/n); } // a weapon that passes right through the middle has no side to go to
// The end of a chop with a weapon whose head is tip away from its place, in one line with the arms (lined in handling.js). by: how far it is moved already. Gives back how far it is moved then, and where it points.
function straightened(S, q, r, l, two, dir, edge, A, B, tip, by) { const a=add(A,sub(B,A),two/2), mid=add(add(r,sub(l,r),two/2),by), to=(q.low??1)?lined(a,(S.upper+S.fore)*HANDLING.level.arms,mid,dir,edge,tip):null; if (!to) return [by,dir]; const d=to[1], on=dot(sub(r,mid),dir)+dot(by,dir); return [sub(add(add(mid,to[0]),d,on),r),d]; }
// How much further away the weapon is held, so that it doesn't go through himself (freed in handling.js). r, l: his fists on it after everything else (l null for a free one), from: where the weapon's place is, butt and tip: how far it goes on behind and ahead of there.
const round=(S, L, r, l, from, dir, butt, tip, by, turns, low=1) => { if (!low) return by; const limb=(v, k, turn) => o => { const [e,h]=bend(shoulderOf(S,L.chest,k),add(add(v,by),o),S.upper,S.fore,elbow(L.chest,k,turn)); return [e,h]; }, o=freed(l?[add(r,by),add(l,by)]:[add(r,by)],[[add(add(from,by),dir,-butt),add(add(from,by),dir,tip)]],bodyOf(S,L),L.chest.z,turns?[limb(r,1,turns[0]),...(l?[limb(l,-1,turns[1])]:[])]:[]); if (o&&o[1]<0) o[1]=-above(-o[1],from[1]+by[1]+dir[1]*tip-.03); return o?add(by,o):by; };
// One arm, into the skeleton L. s: r or l. sh: the shoulder. want: where the fist should be. upper, fore: how long the arm is. pole: where the elbow points, see bend. set: the fist holds a weapon that has already been put within the rules, by one of the three below. led: how far the rules count now, from the pose.
// Gives back the elbow, where the fist really is, and the direction of the forearm.
export function arm(L, s, sh, want, upper, fore, pole, set, led=1) {
  const long=upper+fore, to=set?want:fitted(want,sh,L.head.at,long,Infinity,led), [el,hand]=bend(sh,to,upper,fore,pole), y=unit(sub(hand,el));
  L['arm_'+s]=pointing(sh,sub(el,sh),L.chest.z); L['fore_'+s]=pointing(el,sub(hand,el),L.chest.z); return { el, hand, y }; }
// Where both fists really are on a heavy weapon with one end: a pose that asks for more than his arms can reach moves the whole weapon closer, so that he never lets go of it. grip: how far below the right fist the left one holds it, from the weapon's variant.
// q.r: right fist; q.rd: from it towards the head of the weapon; q.ed: where its edge points; q.l: the left hand when it is free; q.two: 1 while it holds on too. q.sl: how far the right fist has slid up.
export function heaved(S, q, L, grip) {
  const long=S.upper+S.fore, A=shoulderOf(S,L.chest,1), B=shoulderOf(S,L.chest,-1), drawn=unit(q.rd); let dir=drawn, edge=sub(q.ed,dir.map(v => v*dot(q.ed,dir))); if (len(edge)<.02) { const o=Math.abs(dir[1])>.8?[0,0,1]:[0,1,0]; edge=sub(o,dir.map(v => v*dot(o,dir))); } edge=unit(edge);
  let by=sunk(S,q,L,add(q.r,dir,q.sl),add(q.r,dir,-grip),q.two,dir,A,B); [by,dir]=straightened(S,q,q.r,add(q.r,dir,-grip),q.two,dir,edge,A,B,S.axe||S.log,by); edge=across(edge,dir); by=round(S,L,add(q.r,dir,q.sl),q.two>.5?add(q.r,dir,-grip):null,q.r,dir,S.butt,S.axe||S.log,by,[q.er,q.el]); const far=stretch(long,long-.006), [hand,l]=handled(q,L,long,q.two,(R, N) => { const fit=(v, sh) => near(away(v,L.head.at,sh===A?R:N),sh,far);
  let r=add(q.r,by); if (q.two>0) for (let i=0;i<24;i++) { const l=add(r,dir,-grip), d=sub(fit(l,B),l); r=add(fit(add(add(r,d,q.two),dir,q.sl),A),dir,-q.sl); } r=add(fit(add(r,dir,q.sl),A),dir,-q.sl);
  const on=add(r,dir,-grip), l=near(q.l.map((v,i) => v+(on[i]-v)*q.two),B,far); return [add(r,dir,q.sl),l,on]; }); return { hands:{ r:hand, l }, at:add(hand,dir,-q.sl), dir, edge }; }
// The same for a spear or a staff. q.hand: the right fist from its place in front of the chest (q.r is that place). q.hold: [how far the right fist has slid, how far from it the left one holds, 1 while it does]. q.off, q.l: the left hand when it is free.
export function shafted(S, q, L) {
  const long=S.upper+S.fore, A=shoulderOf(S,L.chest,1), B=shoulderOf(S,L.chest,-1), dir=unit(q.rd), [slide,gap,two]=q.hold;
  const was=add(put(L.chest,q.hand),q.r), by=round(S,L,was,two>.5?add(was,dir,gap):null,add(was,dir,-slide),dir,S.butt,S.tip,sunk(S,q,L,was,add(was,dir,gap),two,dir,A,B),[0,0],q.low), far=stretch(long,long-.006), [r,l]=handled(q,L,long,two,(R, N) => { const fit=(v, sh) => near(away(v,L.head.at,sh===A?R:N),sh,far);
  let r=fit(add(was,by),A); if (two>0) for (let i=0;i<30;i++) { const l=add(r,dir,gap), d=sub(fit(l,B),l); r=fit(add(r,d,two),A); }
  const on=add(r,dir,gap), free=near(add(put(L.chest,q.off),q.l),B,far), l=near(free.map((v,i) => v+(on[i]-v)*two),B,far); return [r,l,on]; }); return { r, l, at:add(r,dir,-slide), dir }; }
// The same for a hammer or a sword that is held at its end, by somebody who changes between one hand and two. q.r, q.l: both fists; q.rd: where the weapon points; q.g: 1 while the left one holds it too, `below` the right one. least: how near a fist may come to its own shoulder. rounds: how often it is put right for both arms.
export function hilted(S, q, L, below, least, rounds) {
  const long=S.upper+S.fore, far=stretch(long,long-.01), A=shoulderOf(S,L.chest,1), B=shoulderOf(S,L.chest,-1), rd=unit(q.rd);
  const by=round(S,L,q.r,q.g>.5?add(q.r,rd,-below):null,q.r,rd,.1,S.stick,sunk(S,q,L,q.r,add(q.r,rd,-below),q.g,rd,A,B),[0,0]), by2=q.g<1&&q.ld?round(S,L,q.l,null,q.l,unit(q.ld),.1,S.short||S.stick,[0,0,0]).map(v => v*(1-q.g)):[0,0,0], [r,l]=handled(q,L,long,q.g,(R, N) => { const fit=(v, sh) => between(away(v,L.head.at,sh===A?R:N),sh,least,far); let r=add(q.r,by);
  if (q.g>0) for (let i=0;i<rounds;i++) { r=fit(r,A); const on=add(r,rd,-below), to=fit(on,B); r=add(r,sub(to,on),q.g*.7); }
  r=fit(r,A); const on=add(r,rd,-below); return [r,between(add(add(q.l,by2),sub(on,add(q.l,by2)),q.g),B,least,far),on]; }); return { r, l, rd }; }

// ---------- poses out of clips ----------
export const ease=x => x<=0?0:x>=1?1:x*x*(3-2*x);
// Smooth through the keys a, b, c, d (between b and c) without overshooting: a monotone cubic. A key has its time in t, and get reads the value.
export function smooth(t, a, b, c, d, get) {
  const h=c.t-b.t, u=(t-b.t)/h, y0=get(b), y1=get(c), s=(y1-y0)/h, sl=(p,q,r) => { const m0=(get(q)-get(p))/(q.t-p.t), m1=(get(r)-get(q))/(r.t-q.t); return m0*m1<=0?0:2*m0*m1/(m0+m1); };
  const m0=a?sl(a,b,c):0, m1=d?sl(b,c,d):0, u2=u*u, u3=u2*u; return isFinite(s)?y0*(2*u3-3*u2+1)+h*m0*(u3-2*u2+u)+y1*(3*u2-2*u3)+h*m1*(u3-u2):y1; }
// The same for a track, a list of [time, values...].
export const track=(K, t) => { const n=K.length; if (t<=K[0][0]||n===1) return K[0].slice(1); if (t>=K[n-1][0]) return K[n-1].slice(1); let i=1; while (K[i][0]<t) i++; const key=k => k&&{ t:k[0], k }, [a,b,c,d]=[K[i-2],K[i-1],K[i],K[i+1]].map(key); return K[0].slice(1).map((_,j) => smooth(t,a,b,c,d,q => q.k[j+1])); };
// Along a list of [time, value], every stretch gently: for how far somebody has gone.
// The same attack with another rhythm: a wind-up that is held for longer, or a blow that comes sooner, without drawing it again.
// moments: [[when something happens in the move as it is drawn, when it shall happen], ...]; after the last one everything keeps its pace. Knows how all the big enemies are drawn: keys, or rows of numbers in swing or tracks.
export function retimed(m, moments) {
  const M=[[0,0],...moments], at=t => { for (let i=1;i<M.length;i++) if (t<=M[i][0]) { const [a,x]=M[i-1], [b,y]=M[i]; return +(x+(y-x)*(t-a)/(b-a)).toFixed(4); } return +(M.at(-1)[1]+t-M.at(-1)[0]).toFixed(4); };
  const rows=o => Object.fromEntries(Object.entries(o).map(([k,v]) => [k,!Array.isArray(v)?v:v.map(r => k==='left'||k==='right'?[at(r[0]),at(r[1]),...r.slice(2)]:[at(r[0]),...r.slice(1)])])), o={ ...m, hits:m.hits.map(h => ({ ...h, at:at(h.at), end:at(h.end) })), go:m.go.map(([t,v]) => [at(t),v]) };
  for (const k of ['total','aim','chain']) if (m[k]) o[k]=at(m[k]); for (const k of ['swing','tracks']) if (m[k]) o[k]=rows(m[k]); if (m.keys) o.keys=m.keys.map(k => ({ ...k, t:at(k.t) })); if (m.steps) o.steps=m.steps.map(([f,a,b,...z]) => [f,at(a),at(b),...z]); if (m.stops) o.stops=m.stops.map(at); return o; }
// A basic blow of somebody with a weapon of a class (weapon-classes.js), drawn in its own time for his own body, in the time of the move that everybody with that class of weapon has. who: his entry in numbers.js.
// swings: so many seconds up to the blow, and all that follows until the next move can start, keep the pace they are drawn in, so that a heavy weapon doesn't begin to look light; only its wind-up gets shorter or longer. EARLY: how far into the time in which the drawn blow can land and that of the class's the two are laid on each other; so the weapon meets the player with its edge.
const EARLY=.2;
export const sharing=(variant, who, swings) => (m, move, keep=swings) => { const b=beat(variant,move,who), h=m.hits[0], rest=[...(m.chain?[[m.chain,b.chain]]:[]),[m.total,b.total]];
  if (keep==null) return { ...retimed(m,[[h.at,b.hit],[h.end,b.end],...rest]), shares:move };
  const was=h.at+(h.end-h.at)*EARLY, mid=b.hit+(b.end-b.hit)*EARLY, on=(m.chain||h.end)-was, n=retimed(m,[[was-keep,mid-keep],[was+on,mid+on],[m.total,b.total]]); return { ...n, ...(m.chain&&{ chain:b.chain }), hits:[{ ...n.hits[0], at:b.hit, end:b.end }], shares:move }; };
// How far he has gone at time t of a move, in metres towards the player: along go, times far. backs: [from, to, metres] for a move that can also give way: with far below 0 he steps back in that time instead, which begins sooner, so that it takes him longer.
export const goes=(m, t, far) => far<0&&m.backs?far*m.backs[2]*ease((t-m.backs[0])/(m.backs[1]-m.backs[0])):along(m.go,t)*far;
// For every blow that swings the head of a weapon at someone: how far in front of him it is as it comes past, and by what share of go he has travelled then. head: where it is at time t of a move, [right, up, forward].
// reach is where the middle of the player should be: he steps up, or back, until that is so.
export const blowsOf=(moves, head) => Object.fromEntries(moves.map(([k,m]) => { const h=m.hits[0], back=Math.abs(m.turns)===180?-1:1; let best=null;
  for (let t=h.at;t<=h.end;t+=1/120) { const p=head(m,t), off=Math.abs(p[0])+4*Math.max(0,p[1]-1.7)+(p[2]*back<0?9:0); if (!best||off<best.off-.02) best={ off, t, reach:Math.abs(p[2]) }; }
  return [k,{ t:best.t, reach:best.reach, share:Math.max(along(m.go,best.t),.6*m.go.at(-1)[1])||1 }]; }));
// The feet of a big enemy while he goes further, less far or backwards than drawn.
// m, turns: the move, and how far round he turns in it. steps: [the right foot's, the left foot's], each [leaves, lands, x, z, height] seen from his middle when it lands. rest: where the two stand at ease, first: where they are as the move begins.
// turned: how far round he is at a time. scale: metres to one of his own measure. high: how high a step is that doesn't say, quick: under 1 the foot is up sooner and down later.
export function feetOf({ m, turns=0, steps, rest, first=rest, turned, scale, high, quick=1 }) {
  const drawn=t => m.go&&!m.leap?along(m.go,t)/scale:0, round=(v, s, k) => { const c=Math.cos(s*R), n=Math.sin(s*R)*k; return [v[0]*c-v[2]*n,v[1],v[2]*c+v[0]*n]; };
  // The way of one foot, i 0 or 1 for the right and the left one. gone: how far he has gone at a time. way: other steps than those that are drawn.
  const pacing=(i, gone=drawn, way=steps[i]) => { const floor=(v, t) => { const f=round(v,turned(t),1); f[2]+=gone(t); return f; }, S=way.map(([a,b,x,z,h=high]) => ({ a, b, h, to:floor([x,0,z],b) }));
    return t => { let at=first[i]; for (const s of S) { if (t>=s.b) { at=s.to; continue; } if (t>s.a) { const u=(t-s.a)/(s.b-s.a), e=ease((u-.14)/.72); at=at.map((v,j) => v+(s.to[j]-v)*e); at[1]+=s.h*Math.sin(u*Math.PI)**quick; } break; } return round([at[0],at[1],at[2]-gone(t)],turned(t),-1); }; };
  // Backwards he takes as many quick steps as the way needs, about a metre each, one foot after the other; the last of each foot lands where it is drawn to stand for the blow.
  const treads=far => { const side=Math.abs(turns)===180?-1:1, gone=t => goes(m,t,far)*side/scale; if (far>=0||!m.backs) return [0,1].map(i => pacing(i,gone));
    const [from,to]=m.backs, wide=Math.abs(gone(to)-gone(from)), n=Math.max(2,Math.ceil(wide/.42)), long=Math.min(.24,1.7*(to-from)/n), every=(to-from-long)/(n-1), late=steps.map(D => D.filter(s => s[0]>=to-.06)), was=steps.map((D,i) => D.filter(s => s[0]<to-.06).at(-1)||[0,0,rest[i][0],rest[i][2]]), last=was[0][0]>was[1][0]?0:1, out=[[],[]];
    for (let k=0;k<n;k++) { const i=(n-1-k)%2?1-last:last, a=from+k*every, end=k>=n-2; out[i].push([a,a+long,end?was[i][2]:was[i][2]*.9,end?was[i][3]:rest[i][2],.09]); }
    return [0,1].map(i => pacing(i,gone,[...out[i],...late[i]])); };
  return { pacing, treads }; }
export const along=(go, t) => { if (t<=go[0][0]) return go[0][1]; for (let i=1;i<go.length;i++) if (t<=go[i][0]) return go[i-1][1]+(go[i][1]-go[i-1][1])*ease((t-go[i-1][0])/(go[i][0]-go[i-1][0])); return go.at(-1)[1]; };
// Between two poses, k from 0 to 1. of: a pose with the parts that count.
export const mixed=(a, b, k, of=b) => { const o={}; for (const c in of) o[c]=Array.isArray(b[c])?b[c].map((v,j) => a[c][j]+(v-a[c][j])*k):a[c]+(b[c]-a[c])*k; o.led=ledOf(a,b,k); if (a.low!=null||b.low!=null) o.low=(a.low??1)+((b.low??1)-(a.low??1))*k; return o; };

// ---------- how a heavy weapon is turned ----------
// q.rd and q.ed, where its head and its edge point, as one turn (a quaternion), so that it goes the shortest way from pose to pose and never flips over.
export const near4=(q, to) => q.reduce((a,v,j) => a+v*to[j],0)<0?q.map(v => -v):q;
export const turnOf=k => { const y=unit(k.rd), e=k.ed.map((v,j) => v-y[j]*dot(k.ed,y)), z=len(e)>.02?unit(e):unit(cross([1,0,0],y)), x=cross(y,z), w=[1+x[0]+y[1]+z[2],1+x[0]-y[1]-z[2],1-x[0]+y[1]-z[2],1-x[0]-y[1]+z[2]], m=w.indexOf(Math.max(...w)), s=.5/Math.sqrt(w[m]), p=y[2]-z[1], q=z[0]-x[2], r=x[1]-y[0];
  return [[w[0],p,q,r],[p,w[1],x[1]+y[0],x[2]+z[0]],[q,x[1]+y[0],w[2],y[2]+z[1]],[r,x[2]+z[0],y[2]+z[1],w[3]]][m].map(v => v*s); };
export const axes=q => { const l=Math.hypot(...q), [w,x,y,z]=q.map(v => v/l); return [[2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x)],[2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)]]; };
export const facing=(b, c, mix) => { const qb=turnOf(b), of=new Map(), get=k => { if (!of.has(k)) of.set(k,k===b?qb:near4(turnOf(k),qb)); return of.get(k); }; get(c); return axes([0,1,2,3].map(j => mix(k => ({ t:k.t, v:get(k)[j] })))); };
// Between two poses with such a weapon.
export const mixedTurn=(a, b, k, G) => { const o=mixed(a,b,k,G), qa=turnOf(a), qb=near4(turnOf(b),qa); [o.rd,o.ed]=axes(qa.map((v,j) => v+(qb[j]-v)*k)); return o; };
