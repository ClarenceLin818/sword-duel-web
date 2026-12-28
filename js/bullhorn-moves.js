// Bullhorn, a bull twice the size of a fighter with a whole tree log for a club. His size, moves and skeleton. No drawing and no rules here, only numbers.
// Poses are drawn at a fighter's size and grown by SCALE. Metres, seconds, degrees; [right, up, forward]. Built like orc-moves.js, but a log has no edge.
import { blows } from './numbers.js';
const HURT=blows('bullhorn'); // damage and posture of every attack
export const SCALE = 2;
export const BODY = { hip:.64, spine:.80, shoulder:[.39,1.23,0], neck:1.22, headZ:.15, upper:.43, fore:.45, thigh:.33, shin:.29, hipX:.17, ankle:.06, log:1.12, butt:.42, thick:.155, mallow:1.0 };
// log, butt: how far the log stands out above and below the right fist. thick: half its thickness, beyond the peeled part he holds.

// r: right fist; rd: from it towards the thick end; ed: which side of the log is up, so that it doesn't spin in his hands; l: the left hand when it is free; two: 1 while it holds the log too. sl: how far the right fist has slid up the log from there;
// turn: how far his hips are turned (his chest is c[1]). er, el: how far each elbow swings outwards and up from hanging, in degrees.
export const GRIP = .27; // how far below the right fist the left one holds the log
// He stands with the log over his right shoulder.
const G = { p:[0,-.05,0], c:[9,-6,0], r:[.27,.97,.50], rd:[.44,.66,-.61], ed:[0,.68,.73], l:[-.56,.66,.24], two:1, sl:0, turn:-3.5, er:26, el:30, fr:[.21,0,-.08], fl:[-.21,0,.12], look:-5, spin:0, up:0 };

// ---------- skeleton ----------
// Bones as [right, up, forward] columns: { at, x, y, z }, all still at a fighter's size and from his own middle on the floor.
// x points right, y up along the part (for arms, legs and the log: from the joint outwards), z forwards.
const add=(a,b,k=1) => [a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k], sub=(a,b) => add(a,b,-1), dot=(a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len=a => Math.sqrt(dot(a,a)), unit=a => { const l=len(a)||1; return [a[0]/l,a[1]/l,a[2]/l]; };
const cross=(a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], R=Math.PI/180;
// yaw: right shoulder forwards; pitch: bending forwards; roll: leaning to his right
const turned = (v, pitch, yaw, roll) => { let [x,y,z]=v, c=Math.cos(roll*R), s=Math.sin(roll*R); [x,y]=[x*c+y*s,y*c-x*s]; c=Math.cos(pitch*R); s=Math.sin(pitch*R); [y,z]=[y*c-z*s,z*c+y*s]; c=Math.cos(yaw*R); s=Math.sin(yaw*R); return [x*c-z*s,y,z*c+x*s]; };
const frame = (at, p, y, r) => ({ at, x:turned([1,0,0],p,y,r), y:turned([0,1,0],p,y,r), z:turned([0,0,1],p,y,r) });
const put = (b, v) => add(add(add(b.at,b.x,v[0]),b.y,v[1]),b.z,v[2]);
const pointing = (at, dir, front) => { const y=unit(dir), z=unit(sub(front,y.map(q => q*dot(front,y)))); return { at, y, z, x:cross(y,z) }; };
// Two bones from a to b. rest: where the joint in the middle points; for an arm it is carried along from the arm held out to the front, so that an elbow never snaps round.
const bend = (a, b, l1, l2, rest) => { let d=sub(b,a), L=len(d), far=l1+l2-.004; const y=unit(d); if (L>far) { b=add(a,y,far); L=far; } L=Math.max(L,Math.abs(l1-l2)+.01); const x=(l1*l1-l2*l2+L*L)/(2*L), h=Math.sqrt(Math.max(0,l1*l1-x*x)), n=rest(y); return [add(add(a,y,x),n,h),b]; };
const knee = pole => y => unit(sub(pole,y.map(q => q*dot(pole,y))));
const FRONT = unit([0,-.3,1]);
const elbow = (chest, k, turn) => y => { const v=[dot(y,chest.x),dot(y,chest.y),dot(y,chest.z)], n0=[.53*k,-.81,-.243], n=add(n0,add(FRONT,v),-dot(n0,v)/Math.max(.02,1+dot(FRONT,v))), l=unit(sub(n,v.map(q => q*dot(n,v)))), m=add(l.map(q => q*Math.cos(turn*k*R)),cross(v,l),Math.sin(turn*k*R));
  return add(add(chest.x.map(q => q*m[0]),chest.y,m[1]),chest.z,m[2]); };
// Where both fists really are: a pose that asks for more than his arms can reach moves the whole log closer, so that he never lets go of it.
function grip(q, chest) {
  const S=BODY, far=S.upper+S.fore-.006, sh=k => put(chest,[S.shoulder[0]*k,S.shoulder[1]-S.spine,0]), R=sh(1), L=sh(-1), near=(v,at) => { const d=sub(v,at), n=len(d); return n>far?add(at,d,far/n):v; };
  const dir=unit(q.rd); let edge=sub(q.ed,dir.map(v => v*dot(q.ed,dir))); if (len(edge)<.02) { const o=Math.abs(dir[1])>.8?[0,0,1]:[0,1,0]; edge=sub(o,dir.map(v => v*dot(o,dir))); } edge=unit(edge);
  let r=[...q.r]; if (q.two>0) for (let i=0;i<24;i++) { const l=add(r,dir,-GRIP), d=sub(near(l,L),l); r=add(near(add(add(r,d,q.two),dir,q.sl),R),dir,-q.sl); } r=add(near(add(r,dir,q.sl),R),dir,-q.sl);
  const on=add(r,dir,-GRIP), l=near(q.l.map((v,i) => v+(on[i]-v)*q.two),L); return { hands:{ r:add(r,dir,q.sl), l }, at:r, dir, edge }; }
export function bossBones(q) {
  const [pitch,yaw,roll]=q.c, S=BODY, L={}; L.pelvis=frame([q.p[0],S.hip+q.p[1],q.p[2]],pitch*.35,q.turn,roll*.4);
  L.chest=frame(put(L.pelvis,[0,S.spine-S.hip,0]),pitch,yaw,roll); L.head=frame(put(L.chest,[0,S.neck-S.spine,S.headZ]),pitch*.35+q.look,yaw*.25,roll*.5);
  const {hands,at,dir,edge}=grip(q,L.chest); L.log={ at, y:dir, z:edge, x:cross(dir,edge) };
  for (const [s,k] of [['r',1],['l',-1]]) {
    const sh=put(L.chest,[S.shoulder[0]*k,S.shoulder[1]-S.spine,0]), [el,hand]=bend(sh,hands[s],S.upper,S.fore,elbow(L.chest,k,q['e'+s]));
    L['arm_'+s]=pointing(sh,sub(el,sh),L.chest.z); L['fore_'+s]=pointing(el,sub(hand,el),L.chest.z);
    const f=q['f'+s], hip=put(L.pelvis,[S.hipX*k,0,0]), [kneeAt,ankle]=bend(hip,[f[0],f[1]+S.ankle,f[2]],S.thigh,S.shin,knee([k*.25,0,1]));
    L['thigh_'+s]=pointing(hip,sub(kneeAt,hip),[0,0,1]); L['shin_'+s]=pointing(kneeAt,sub(ankle,kneeAt),[0,0,1]); L['foot_'+s]=frame(ankle,Math.min(50,f[1]*160),-k*8,0); }
  return L; }
// The log in real metres, from his fist to its end. This is what hits.
export function bossSticks(q) { const b=bossBones(q).log; return { log:[0,BODY.log].map(y => add(b.at,b.y,y).map(v => v*SCALE)) }; }
// How far the left fist is from the log while it should hold it.
export const bossStretch = q => { if (q.two<.99) return 0; const B=bossBones(q); return len(sub(add(B.fore_l.at,B.fore_l.y,BODY.fore),add(B.log.at,B.log.y,-GRIP))); };

// ---------- sampling ----------
const ease = x => x<=0?0:x>=1?1:x*x*(3-2*x);
// Smooth through the keys without overshooting (a monotone cubic).
function smooth(t, a, b, c, d, get) {
  const h=c.t-b.t, u=(t-b.t)/h, y0=get(b), y1=get(c), s=(y1-y0)/h, sl=(p,q,r) => { const m0=(get(q)-get(p))/(q.t-p.t), m1=(get(r)-get(q))/(r.t-q.t); return m0*m1<=0?0:2*m0*m1/(m0+m1); };
  const m0=a?sl(a,b,c):0, m1=d?sl(b,c,d):0, u2=u*u, u3=u2*u; return isFinite(s)?y0*(2*u3-3*u2+1)+h*m0*(u3-2*u2+u)+y1*(3*u2-2*u3)+h*m1*(u3-u2):y1; }
export function bossPose(clip, t) {
  const K=clip.keys, n=K.length; if (t<=K[0].t||n===1) return copy(K[0]); if (t>=K[n-1].t) return copy(K[n-1]);
  let i=1; while (K[i].t<t) i++; const a=K[i-2], b=K[i-1], c=K[i], d=K[i+1], o={}; for (const k in G) o[k]=Array.isArray(G[k])?G[k].map((_,j) => smooth(t,a,b,c,d,q => q[k][j])):smooth(t,a,b,c,d,q => q[k]);
  [o.rd,o.ed]=facing(b,c,q => smooth(t,a&&q(a),q(b),q(c),d&&q(d),x => x.v)); return o; }
// The log turns as one piece, always the short way round.
const turnOf = k => { const y=unit(k.rd), e=k.ed.map((v,j) => v-y[j]*dot(k.ed,y)), z=len(e)>.02?unit(e):unit(cross([1,0,0],y)), x=cross(y,z), w=[1+x[0]+y[1]+z[2],1+x[0]-y[1]-z[2],1-x[0]+y[1]-z[2],1-x[0]-y[1]+z[2]], m=w.indexOf(Math.max(...w)), s=.5/Math.sqrt(w[m]), p=y[2]-z[1], q=z[0]-x[2], r=x[1]-y[0];
  return [[w[0],p,q,r],[p,w[1],x[1]+y[0],x[2]+z[0]],[q,x[1]+y[0],w[2],y[2]+z[1]],[r,x[2]+z[0],y[2]+z[1],w[3]]][m].map(v => v*s); };
const near4 = (q, to) => q.reduce((a,v,j) => a+v*to[j],0)<0?q.map(v => -v):q;
const axes = q => { const l=Math.hypot(...q), [w,x,y,z]=q.map(v => v/l); return [[2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x)],[2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)]]; };
const facing = (b, c, mix) => { const qb=turnOf(b), of=new Map(), get=k => { if (!of.has(k)) of.set(k,k===b?qb:near4(turnOf(k),qb)); return of.get(k); }; get(c); return axes([0,1,2,3].map(j => mix(k => ({ t:k.t, v:get(k)[j] })))); };
const copy = k => { const o={}; for (const c in G) o[c]=Array.isArray(k[c])?[...k[c]]:k[c]; o.rd=unit(o.rd); o.ed=unit(o.ed); return o; };
export const mixPose = (a, b, k) => { const o={}; for (const c in G) o[c]=Array.isArray(G[c])?G[c].map((_,j) => a[c][j]+(b[c][j]-a[c][j])*k):a[c]+(b[c]-a[c])*k; const qa=turnOf(a), qb=near4(turnOf(b),qa); [o.rd,o.ed]=axes(qa.map((v,j) => v+(qb[j]-v)*k)); return o; };
export const along = (go, t) => { if (t<=go[0][0]) return go[0][1]; for (let i=1;i<go.length;i++) if (t<=go[i][0]) return go[i-1][1]+(go[i][1]-go[i-1][1])*ease((t-go[i-1][0])/(go[i][0]-go[i-1][0])); return go.at(-1)[1]; };
// Heavy steps, the log bouncing a little on his shoulder. phase 0..1 is one step with each foot; f and s are -1..1, how much of it goes forwards and to the right.
export const STRIDE = { cycle:1.05, speed:2.6 };
export function bossWalk(phase, f, s, k) {
  const o=copy(G), foot=u => { u=((u%1)+1)%1; return u<.6?[.5-u/.6,0]:[-.5+(u-.6)/.4,Math.sin((u-.6)/.4*Math.PI)*.13]; }, L=.44*k, a=foot(phase), b=foot(phase+.5), w=Math.sin(phase*2*Math.PI), bob=Math.cos(phase*4*Math.PI), late=Math.cos(phase*4*Math.PI-.7);
  o.fr=[.21+a[0]*L*s,a[1]*k,.02+a[0]*L*f*1.5]; o.fl=[-.21+b[0]*L*s,b[1]*k,.02+b[0]*L*f*1.5]; o.p=[.04*w*k,-.05+.025*k*bob,0]; o.c=[9+4*k*Math.max(0,f),-6+4*w*k,-3*w*k];
  o.turn=.58*o.c[1]; o.r[1]+=.025*k*bob; o.r[0]+=.04*w*k; o.rd=unit([o.rd[0],o.rd[1]+.05*late*k,o.rd[2]]); return o; }

// ---------- swings ----------
// Attacks are drawn as arcs, not as poses (see animations/heavy-weapon-guide.md): each part of him has its own keys, so that hips start a blow, then the chest, the hands, and the thick end of the log comes last.
// Tracks, each a list of [time, value...]. log: where it points [to the right of straight ahead, up] in degrees; more than 90 up is behind his head. body: chest [bend, turn, lean]; the hips follow its turn
// LEAD seconds earlier. hips: [right, up, forward]; slide: the right fist up the log; push: both fists along the way the log points. right, left: steps as [foot leaves, foot lands, x, z, height] seen from his
// middle when it lands: in between it stays where it is on the floor. after: the move this one comes out of, with its speed.
const track = (K, t) => { const n=K.length; if (t<=K[0][0]||n===1) return K[0].slice(1); if (t>=K[n-1][0]) return K[n-1].slice(1); let i=1; while (K[i][0]<t) i++; const key=k => k&&{ t:k[0], k }, [a,b,c,d]=[K[i-2],K[i-1],K[i],K[i+1]].map(key); return K[0].slice(1).map((_,j) => smooth(t,a,b,c,d,q => q.k[j+1])); };
const LEAD=.09, FPS=60;
// The right fist from the middle of his chest, for a log that points this far to the side of his chest and this far up.
const reach = (side, up) => { const a=Math.max(-100,Math.min(100,side))*R, s=Math.sin(a), high=ease(up/135); return [.29*s+.06,(up<0?.004*up:0)+.09+.68*high,.66-.22*Math.abs(s)-.27*high]; };
const chestOf = q => { const [pitch,yaw,roll]=q.c, pelvis=frame([q.p[0],BODY.hip+q.p[1],q.p[2]],pitch*.35,q.turn,roll*.4); return frame(put(pelvis,[0,BODY.spine-BODY.hip,0]),pitch,yaw,roll); };
const inChest = (q, v) => { const c=chestOf(q), d=sub(v,c.at); return [dot(d,c.x),dot(d,c.y),dot(d,c.z)]; };
const points = ([side,up]) => { const a=side*R, h=up*R; return [Math.sin(a)*Math.cos(h),Math.sin(h),Math.cos(a)*Math.cos(h)]; };
const STAND = (() => { const y=unit(G.rd), at=[Math.atan2(y[0],y[2])/R,Math.asin(y[1])/R]; return { log:at, hand:sub(inChest(G,G.r),reach(at[0]-G.c[1],at[1])) }; })();
// Which side of the log is up at every sample: carried along without rolling, and turned back evenly to where it was.
function sides(dirs, first) {
  const carried=[unit(sub(first,dirs[0].map(v => v*dot(first,dirs[0]))))]; for (let i=1;i<dirs.length;i++) { const e=carried[i-1], y=dirs[i]; carried.push(unit(sub(e,y.map(v => v*dot(e,y))))); }
  const y=dirs.at(-1), e=carried.at(-1), to=unit(sub(G.ed,y.map(v => v*dot(G.ed,y)))), off=Math.atan2(dot(cross(e,to),y),dot(e,to)), n=dirs.length-1; return carried.map((v,i) => add(v.map(x => x*Math.cos(off*i/n)),cross(dirs[i],v),Math.sin(off*i/n))); }
function flow(m, w) {
  const { total }=m, start=w.after, lines={}, line=(name, rest) => { const K=w[name]||[], was=start&&[...start.lines[name].filter(k => k[0]<start.chain-.001).slice(-2).map(([t,...v]) => [t-start.chain,...v]),[0,...track(start.lines[name],start.chain)]]; return lines[name]=[...(was||[[0,...rest]]),...K,[total,...rest]]; };
  const L={ log:line('log',STAND.log), body:line('body',G.c), hips:line('hips',G.p), slide:line('slide',[0]), push:line('push',[0]), look:line('look',[G.look]) }, go=t => m.go?along(m.go,t)/SCALE:0;
  const feet=['right','left'].map((name,i) => { const first=start?start.feet[i]:i?G.fl:G.fr, steps=(w[name]||[]).map(([a,b,x,z,h=.07]) => ({ a, b, h, to:[x,0,z+go(b)] }));
    return t => { let at=first; for (const s of steps) { if (t>=s.b) { at=s.to; continue; } if (t>s.a) { const u=(t-s.a)/(s.b-s.a), e=ease((u-.14)/.72); at=at.map((v,j) => v+(s.to[j]-v)*e); at[1]+=s.h*Math.sin(u*Math.PI)**.6; } break; } return [at[0],at[1],at[2]-go(t)]; }; });
  const n=Math.round(total*FPS), ts=Array.from({ length:n+1 },(_,i) => i/n*total), at=ts.map(t => track(L.log,t)), dirs=at.map(points), ed=sides(dirs,start?start.ed:G.ed), begins=w.log[0][0], ends=w.log.at(-1)[0];
  const keys=ts.map((t,i) => { const q={ ...G, t:+t.toFixed(4), p:track(L.hips,t), c:track(L.body,t), sl:track(L.slide,t)[0], look:track(L.look,t)[0], fr:feet[0](t), fl:feet[1](t) }; q.turn=track(L.body,t+LEAD)[1]*.58; if (!start) q.turn=G.turn+(q.turn-G.turn)*ease(t/.12);
    const k=(start?0:1-ease(t/begins))+ease((t-ends)/(total-ends)), hand=reach(at[i][0]-q.c[1],at[i][1]).map((v,j) => v+STAND.hand[j]*k); q.rd=dirs[i]; q.ed=ed[i]; q.r=add(put(chestOf(q),hand),dirs[i],track(L.push,t)[0]); return q; });
  return { keys, lines }; }

// hits: when each blow can land. by: with the log; front: also hits everyone straight ahead up to this far. go: metres travelled by time. aim: until when he still turns to the player. chain: from here the next move of a string can start.
const reap = { name:'Log sweep', side:'parryL', total:1.80, aim:.50, chain:.92, ...HURT.reap, hits:[{ at:.66, end:.84, by:'log', front:3.1 }], go:[[.36,0],[.63,.9]], swing:{
  log:[[.24,132,38],[.42,146,26],[.51,136,17],[.59,104,5],[.66,62,-5],[.75,0,-10],[.84,-58,-6],[.92,-94,3],[1.03,-120,14],[1.20,-114,20],[1.48,-40,58],[1.62,40,70]],
  body:[[.26,4,-32,4],[.42,2,-46,6],[.50,3,-40,5],[.60,9,-14,1],[.72,16,12,-3],[.83,17,34,-5],[.94,16,46,-5],[1.06,13,49,-5],[1.24,12,43,-4],[1.52,11,10,0]],
  hips:[[.28,.03,-.07,-.05],[.43,.05,-.10,-.06],[.58,.01,-.12,.02],[.70,-.03,-.14,.06],[.92,-.02,-.10,.05],[1.30,0,-.06,.01]], slide:[[.28,.16],[.45,.18],[.66,0],[1.05,0],[1.40,.08]],
  left:[[.38,.61,-.21,.34],[1.28,1.50,-.21,.12]], right:[[.66,.90,.21,-.14],[1.50,1.72,.21,-.08]] } };
// The log swings on past his left shoulder and comes back the other way.
const reap2 = { name:'Back sweep', side:'parryR', total:1.80, aim:.36, chain:.86, ...HURT.reap2, hits:[{ at:.56, end:.74, by:'log', front:3.1 }], go:[[.26,0],[.53,.9]], swing:{
  log:[[.12,-124,12],[.24,-146,24],[.33,-148,25],[.41,-134,17],[.49,-104,5],[.56,-62,-5],[.65,0,-10],[.74,58,-6],[.83,96,3],[.96,122,14],[1.12,118,20],[1.45,128,40]],
  body:[[.12,9,52,-6],[.27,0,56,-7],[.36,1,52,-6],[.46,7,28,-3],[.56,14,4,1],[.68,18,-18,4],[.80,18,-36,5],[.94,15,-42,5],[1.14,12,-38,4],[1.45,9,-14,1]],
  hips:[[.14,-.04,-.08,.02],[.31,-.05,-.08,-.03],[.46,-.01,-.11,.04],[.62,.02,-.15,.07],[.86,.03,-.12,.06],[1.12,.02,-.09,.04],[1.45,0,-.06,.01]], slide:[[.28,.14],[.56,0],[1.00,0],[1.35,.08]],
  left:[[.62,.84,-.21,.02],[1.44,1.66,-.21,.12]], right:[[.22,.50,.21,.34]] } };
// Under his arm like a battering ram: he pulls it back, then drives the whole log forwards end first.
const ram = { name:'Battering ram', side:'parryL', heavy:true, total:2.05, aim:.54, ...HURT.ram, hits:[{ at:.68, end:.82, by:'log', front:4.0 }], go:[[.42,0],[.72,1.5]], swing:{
  log:[[.14,96,8],[.28,52,1],[.42,18,-3],[.56,9,-3],[.70,3,-2],[.84,-1,-1],[1.02,-3,-3],[1.24,4,-7],[1.50,42,16],[1.72,110,52]], push:[[.16,-.08],[.36,-.36],[.49,-.44],[.56,-.41],[.63,-.26],[.70,.04],[.76,.16],[.86,.17],[1.10,.10],[1.40,0]],
  body:[[.18,11,-44,4],[.38,12,-50,3],[.50,13,-47,2],[.59,18,-30,0],[.70,25,2,-2],[.80,27,18,-3],[.96,25,20,-3],[1.20,20,14,-2],[1.55,11,-4,0]],
  hips:[[.20,.03,-.12,-.05],[.42,.04,-.16,-.10],[.54,.02,-.16,-.05],[.70,-.02,-.17,.10],[.84,-.02,-.17,.13],[1.10,0,-.13,.08],[1.50,0,-.06,.0]], look:[[.40,-12],[.70,-16],[1.10,-8]],
  left:[[.02,.22,-.21,.12],[.42,.66,-.21,.42],[1.36,1.60,-.21,.12]], right:[[.72,.98,.21,-.22],[1.62,1.88,.21,-.08]] } };
// THE SLAM. Can't be blocked or parried. He heaves the log up over his head, rears back as far as he can, and brings it down with all his weight. It breaks the ground, and stays there while he gets his breath back: his biggest opening.
// splash: whoever stands within r metres of where the end of the log lands is hit too, unless their feet are off the ground.
const timber = { name:'Timber!', side:'parryL', heavy:true, slam:true, total:3.05, aim:.86, ...HURT.timber, hits:[{ at:1.26, end:1.32, by:'log', front:3.5, splash:{ ahead:3.2, r:1.5 } }], go:[[.88,0],[1.20,1.1]], swing:{
  log:[[.22,122,26],[.44,72,66],[.62,28,104],[.80,8,132],[.95,4,142],[1.04,3,136],[1.12,2,113],[1.20,1,70],[1.27,0,22],[1.32,0,-4],[1.36,0,-6],[1.80,0,-5.5],[2.10,0,-6],[2.36,16,14],[2.68,86,50]],
  body:[[.18,18,-16,2],[.44,0,-10,1],[.70,-12,-5,0],[.94,-19,-3,0],[1.05,-15,-2,0],[1.16,6,0,0],[1.27,30,1,0],[1.35,40,1,0],[1.50,37,1,0],[1.78,39,1,0],[2.06,36,1,0],[2.36,18,-2,0],[2.70,11,-6,0]],
  hips:[[.18,0,-.12,-.02],[.46,0,-.03,-.03],[.74,0,.02,-.05],[.96,0,.05,-.08],[1.08,0,.01,-.02],[1.20,0,-.12,.05],[1.34,0,-.22,.07],[1.50,0,-.19,.07],[2.06,0,-.20,.07],[2.38,0,-.12,.0],[2.72,0,-.06,0]], slide:[[.30,.18],[.95,.18],[1.24,0],[2.10,0],[2.40,.10]], look:[[.70,4],[1.00,8],[1.24,-8],[1.50,-14],[2.10,-14]],
  left:[[.88,1.16,-.22,.36,.13],[2.30,2.56,-.21,.12]], right:[[1.10,1.32,.22,-.16],[2.60,2.84,.21,-.08]] } };

export const BULLHORN_MOVES={}; { const ready={};
  for (const [k,{ swing, ...m }] of Object.entries({ reap, reap2, ram, timber })) { const from={ reap2:'reap', ram:'reap2' }[k]; if (from) { const w=ready[from], p=bossPose(w,w.chain); swing.after={ lines:w.lines, chain:w.chain, feet:[p.fr,p.fl], ed:p.ed }; }
    const f=flow(m,swing); ready[k]={ ...f, chain:m.chain }; BULLHORN_MOVES[k]={ ...m, id:k, keys:f.keys, turns:0, hits:m.hits.map(h => ({ damage:m.damage, posture:m.posture, heavy:!!m.heavy, side:m.side, tall:2.3, ...h })) }; } }
export const BULLHORN_UNPARRYABLE=['timber'];

const fill = m => { let last={ ...G }; for (const k of m.keys) { k.turn??=(k.c||last.c)[1]*.58; for (const c in G) if (!(c in k)) k[c]=last[c]; last=k; } return m; };
// Clips are drawn as poses. A foot that has to be somewhere else in the next one steps there instead of sliding.
const stepped = m => { const n=Math.round(m.total*FPS), keys=Array.from({ length:n+1 },(_,i) => { const t=i/n*m.total, q=bossPose(m,t), j=Math.max(1,m.keys.findIndex(k => k.t>=t-1e-9)), a=m.keys[j-1], b=m.keys[j]; q.t=+t.toFixed(4);
  for (const f of ['fr','fl']) { const d=Math.hypot(b[f][0]-a[f][0],b[f][2]-a[f][2]), s=Math.min(.45,b.t-a.t), u=Math.max(0,Math.min(1,(t-a.t)/s)), e=ease(u); q[f]=a[f].map((v,x) => v+(b[f][x]-v)*e); if (d>.015) q[f][1]+=Math.min(.07,.02+d*.25)*Math.sin(u*Math.PI); } return q; }); return { ...m, keys }; };

const KNEEL = { p:[0,-.36,.02], fr:[.21,0,.24], fl:[-.19,.03,-.32] };
const LEAN = { c:[24,0,0], r:[.38,1.13,.50], rd:[0,-1,.10], ed:[0,.1,1], two:0, l:[-.36,.48,.44] }; // the log stands on its thick end and he leans on it
// How someone behind him has him, from the moment the critical strike can't be stopped until it lands: he rears up under his log and doesn't turn round. in: while the weapon is in his back.
const CAUGHT = { c:[-8,-10,2], p:[0,-.13,.06], two:0, l:[-.74,.92,.22], look:-18 };
const IN = [{ t:0, ...G, ...CAUGHT }, { t:.10, c:[-19,-12,4], p:[0,-.15,.13], l:[-.80,1.06,.06], look:-26 }, { t:.35, c:[-15,-10,5], p:[0,-.17,.13], l:[-.76,1.00,.10], look:-20 }];
export const BULLHORN_CLIPS = Object.fromEntries(Object.entries({
  guard:{ total:1, keys:[{ t:0, ...G }] },
  // a parry throws the log back up and pulls him after it
  recoil:{ total:.85, keys:[{ t:0, ...G }, { t:.12, c:[-14,-24,0], p:[0,-.04,-.10], two:0, r:[.60,1.36,.06], rd:[.62,.76,-.30], ed:[0,.45,.9], l:[-.70,1.04,.14], look:-14, fr:[.21,0,-.30] }, { t:.30, c:[-17,-30,3], p:[0,-.08,-.13], r:[.66,1.34,-.06], rd:[.66,.62,-.42], l:[-.76,1.10,.04] }, { t:.56, c:[-6,-18,0], p:[0,-.07,-.08], r:[.52,1.12,.16], rd:[.58,.66,-.48], l:[-.62,.80,.24], look:-8 }, { t:.85, ...G }] },
  // down on one knee after a posture break
  stagger:{ total:3.0, keys:[{ t:0, ...G, c:[-14,-12,0] }, { t:.35, ...KNEEL, ...LEAN, look:14 }, { t:1.2, ...KNEEL, ...LEAN, c:[29,-3,-3], look:20 }, { t:2.0, ...KNEEL, ...LEAN, c:[26,4,2], look:16 }, { t:2.55, ...KNEEL, ...LEAN, c:[29,0,0], look:20 }, { t:3.0, ...G }] },
  // a critical strike: hauled forwards over his log, then flung back when the weapon tears free (boss-view.js adds the pull of each weapon)
  struck:{ total:1.5, keys:[{ t:0, ...KNEEL, ...LEAN, look:20 }, { t:.07, c:[20,-3,0], look:12 }, { t:.20, c:[29,2,1], p:[0,-.36,.06], look:-6, l:[-.38,.44,.52] }, { t:.35, c:[38,5,2], p:[0,-.33,.13], look:-14, l:[-.40,.42,.56] },
    { t:.50, c:[4,-10,6], p:[0,-.26,.02], look:-24, r:[.60,1.02,.30], rd:[.70,-.70,.10], l:[-.68,.86,.30] }, { t:.70, c:[-16,-20,7], p:[0,-.18,-.12], look:-20, r:[.76,1.08,.06], rd:[.96,-.10,-.20], ed:[.2,0,.97], l:[-.80,1.14,.04], fr:[.21,0,.10], fl:[-.21,0,-.34] }, { t:.92, c:[-10,-14,4], p:[0,-.16,-.11], look:-10, l:[-.72,.96,.10] }, { t:1.5, ...G }] },
  seized:{ total:.85, keys:[{ t:0, ...G }, { t:.12, ...CAUGHT }, { t:.85, ...CAUGHT }] },
  // struck from behind: too heavy to be thrown off his feet, he crashes down on one knee, rams the log into the ground in front of him and bellows
  pierced:{ total:1.5, keys:[...IN, { t:.48, c:[12,-4,2], p:[0,-.20,.12], l:[-.60,.84,.40], r:[.44,1.12,.56], rd:[.20,-.30,.90], ed:[0,.90,.40], look:-10 }, { t:.62, ...KNEEL, ...LEAN, c:[42,4,-3], p:[0,-.38,.06], look:8 }, { t:.76, c:[36,2,-2], p:[0,-.35,.04], look:12 }, { t:.98, ...KNEEL, c:[12,-6,0], l:[-.66,.70,.30], look:-20 }, { t:1.14, c:[14,-8,2], look:-20 }, { t:1.5, ...G }] },
  // struck dead from behind: he lets go of the log, goes down on both knees and falls flat, so that he bounces
  felled:{ total:2.2, keys:[...IN, { t:.52, c:[-4,0,2], p:[0,-.18,.08], r:[.72,.96,.30], rd:[.80,-.30,.50], ed:[.4,0,.9], l:[-.70,.80,.30], look:-16 }, { t:.80, p:[0,-.42,.04], c:[12,6,4], r:[.70,.44,.34], rd:[.86,-.14,.48], ed:[-.5,0,.85], l:[-.60,.42,.24], fr:[.20,.02,-.26], fl:[-.20,.02,-.26], look:4 }, { t:1.10, p:[0,-.41,.05], c:[20,2,-4], look:18 }, { t:1.42, p:[0,-.44,.18], c:[85,0,0], r:[.80,.16,.80], rd:[.75,0,.66], ed:[-.66,0,.75], l:[-.80,.16,.54], fr:[.20,.05,-.42], fl:[-.20,.05,-.42], look:-22 }, { t:1.52, p:[0,-.40,.18], c:[80,0,0], look:-14 }, { t:1.64, p:[0,-.44,.18], c:[85,0,0], look:-24 }, { t:2.2, c:[85,0,0] }] },
  // struck dead on his knee: the log tips out of his arms, he tries to get up, and goes over on to his back like a tree
  slain:{ total:2.3, keys:[{ t:0, ...KNEEL, ...LEAN, look:20 }, { t:.07, c:[20,-3,0], look:12 }, { t:.20, c:[29,2,1], p:[0,-.36,.06], look:-6, l:[-.38,.44,.52] }, { t:.35, c:[38,5,2], p:[0,-.33,.13], look:-14, l:[-.40,.42,.56] },
    { t:.50, c:[2,-8,5], p:[0,-.34,-.02], look:-24, r:[.70,.84,.34], rd:[.80,-.55,.20], ed:[.3,0,.95], l:[-.66,.76,.30] }, { t:.78, c:[14,-4,-4], p:[0,-.36,-.04], look:8, r:[.72,.36,.40], rd:[.92,-.10,.36], ed:[-.3,0,.95], l:[-.18,.56,.42] }, { t:1.05, c:[-6,0,2], p:[0,-.28,-.06], look:-20, r:[.72,.34,.36], l:[-.34,.66,.40] }, { t:1.22, c:[-26,0,0], p:[0,-.30,-.20], look:-10, l:[-.70,.80,.10] }, { t:1.55, c:[-84,0,0], p:[0,-.42,-.34], r:[.84,.16,-.20], rd:[.86,0,.50], ed:[-.5,0,.86], l:[-.84,.16,-.50], fr:[.24,.05,.26], fl:[-.24,.05,.32], look:-44 }, { t:1.66, c:[-78,0,0], look:-52, p:[0,-.38,-.34], fr:[.24,.16,.28], fl:[-.24,.20,.34] }, { t:1.80, c:[-84,0,0], p:[0,-.42,-.34], fr:[.24,.05,.26], fl:[-.24,.05,.32] }, { t:2.3, c:[-84,0,0] }] },
  ignite:{ total:.2, burst:.1, keys:[{ t:0, ...G }] }, // he has no second phase
  // beaten: he sinks to his knees and falls on his face, the log beside him
  defeat:{ total:2.4, keys:[{ t:0, ...G }, { t:.25, c:[-14,-8,4], p:[0,-.04,-.06], two:0, r:[.70,1.12,.04], rd:[.80,.50,-.3], ed:[0,0,1], l:[-.74,1.06,.04], look:-12 }, { t:.90, p:[0,-.42,.02], c:[14,4,2], r:[.62,.52,.26], rd:[.80,-.18,.57], ed:[-.6,0,.75], l:[-.58,.46,.30], fr:[.20,.02,-.24], fl:[-.20,.02,-.28], look:14 }, { t:1.35, p:[0,-.41,.03], c:[20,0,-2], look:18 }, { t:1.75, p:[0,-.44,.16], c:[84,0,0], r:[.80,.16,.80], rd:[.75,0,.66], ed:[-.66,0,.75], l:[-.74,.16,.90], fr:[.20,.05,-.42], fl:[-.20,.05,-.42], look:-26 }, { t:2.4, c:[85,0,0] }] },
  // he has won: the log stands beside him, and he bellows with his fist in the air
  victory:{ total:1.4, keys:[{ t:0, ...G }, { t:.45, c:[-4,-4,0], two:0, r:[.66,1.12,.22], rd:[.06,-1,.04], ed:[0,.04,1], l:[-.52,.90,.40], look:0 }, { t:.80, c:[-13,-6,0], l:[-.60,1.72,.10], look:-14 }, { t:1.4, c:[-11,-5,0], l:[-.60,1.76,.10], look:-12 }] },
}).map(([k,m]) => [k,m.keys.length>1?stepped(fill(m)):fill(m)]));
