// The orc boss with the great one-sided axe. His size, moves and skeleton. No drawing and no rules here, only numbers.
// Poses are drawn at a fighter's size and grown by SCALE. Metres, seconds, degrees; [right, up, forward].
export const SCALE = 3;
export const BODY = { hip:.56, spine:.66, shoulder:[.36,1.06,0], neck:1.10, headZ:.08, upper:.38, fore:.41, thigh:.27, shin:.25, hipX:.16, ankle:.06, axe:1.05, butt:.50, blade:.84, edge:.44, half:.36, mallow:.84 };
// axe, butt: how far the haft stands out above and below the right fist. blade: the middle of the blade up the haft; edge: how far its edge is from the haft; half: half the length of the edge.

// r: right fist, high on the haft; rd: from it towards the axe head; ed: where the edge points; l: the left hand when it is free; two: 1 while it holds the haft too. sl: how far the right fist has slid up the haft from there, towards the head; turn: how far his hips are turned (his chest is c[1]). er, el: how far each elbow swings outwards and up from hanging, in degrees.
export const GRIP = .26; // how far below the right fist the left one holds the haft
const G = { p:[0,-.05,0], c:[12,8,0], r:[.10,.755,.55], rd:[.61,.725,.31], ed:[-.3,-.2,.9], l:[-.50,.62,.26], two:1, sl:0, turn:4.6, er:34, el:50, fr:[.21,0,-.06], fl:[-.21,0,.12], look:-6, spin:0, up:0 };

// ---------- skeleton ----------
// Bones as [right, up, forward] columns: { at, x, y, z }, all still at a fighter's size and from his own middle on the floor.
// x points right, y up along the part (for arms, legs and the axe: from the joint outwards), z forwards.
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
// Where both fists really are: a pose that asks for more than his arms can reach moves the whole axe closer, so that he never lets go of it.
function grip(q, chest) {
  const S=BODY, far=S.upper+S.fore-.006, sh=k => put(chest,[S.shoulder[0]*k,S.shoulder[1]-S.spine,0]), R=sh(1), L=sh(-1), near=(v,at) => { const d=sub(v,at), n=len(d); return n>far?add(at,d,far/n):v; };
  const dir=unit(q.rd); let edge=sub(q.ed,dir.map(v => v*dot(q.ed,dir))); if (len(edge)<.02) { const o=Math.abs(dir[1])>.8?[0,0,1]:[0,1,0]; edge=sub(o,dir.map(v => v*dot(o,dir))); } edge=unit(edge);
  let r=[...q.r]; if (q.two>0) for (let i=0;i<24;i++) { const l=add(r,dir,-GRIP), d=sub(near(l,L),l); r=add(near(add(add(r,d,q.two),dir,q.sl),R),dir,-q.sl); } r=add(near(add(r,dir,q.sl),R),dir,-q.sl);
  const on=add(r,dir,-GRIP), l=near(q.l.map((v,i) => v+(on[i]-v)*q.two),L); return { hands:{ r:add(r,dir,q.sl), l }, at:r, dir, edge }; }
export function bossBones(q) {
  const B={}, [pitch,yaw,roll]=q.c, S=BODY, whole=frame([0,q.up,0],0,q.spin,0), W=v => put(whole,v), D=v => sub(put(whole,v),whole.at);
  const local={}, L=local; L.pelvis=frame([q.p[0],S.hip+q.p[1],q.p[2]],pitch*.35,q.turn,roll*.4);
  const spine=put(L.pelvis,[0,S.spine-S.hip,0]); L.chest=frame(spine,pitch,yaw,roll);
  L.head=frame(put(L.chest,[0,S.neck-S.spine,S.headZ]),pitch*.35+q.look,yaw*.25,roll*.5);
  const {hands,at,dir,edge}=grip(q,L.chest); L.axe={ at, y:dir, z:edge, x:cross(dir,edge) };
  for (const [s,k] of [['r',1],['l',-1]]) {
    const sh=put(L.chest,[S.shoulder[0]*k,S.shoulder[1]-S.spine,0]), [el,hand]=bend(sh,hands[s],S.upper,S.fore,elbow(L.chest,k,q['e'+s]));
    L['arm_'+s]=pointing(sh,sub(el,sh),L.chest.z); L['fore_'+s]=pointing(el,sub(hand,el),L.chest.z);
    const f=q['f'+s], hip=put(L.pelvis,[S.hipX*k,0,0]), [kneeAt,ankle]=bend(hip,[f[0],f[1]+S.ankle,f[2]],S.thigh,S.shin,knee([k*.25,0,1]));
    L['thigh_'+s]=pointing(hip,sub(kneeAt,hip),[0,0,1]); L['shin_'+s]=pointing(kneeAt,sub(ankle,kneeAt),[0,0,1]); L['foot_'+s]=frame(ankle,Math.min(50,f[1]*160),-k*8,0); }
  for (const k in L) { const b=L[k]; B[k]={ at:W(b.at), x:D(b.x), y:D(b.y), z:D(b.z) }; } return B; }
// Where the axe is, in real metres: [grip, middle of the blade] and [low corner, high corner] of its edge. This is what hits.
export function bossAxe(q) { const b=bossBones(q).axe, S=BODY, at=(y,z) => add(add(b.at,b.y,y),b.z,z).map(v => v*SCALE); return [[at(0,0),at(S.blade,0)],[at(S.blade-S.half,S.edge),at(S.blade+S.half,S.edge)]]; }
// How far the left fist is from the haft while it should hold it.
// The fist and the middle of the blade's edge, for the trail.
export function bossSticks(q) { const b=bossBones(q).axe, at=(y,z) => add(add(b.at,b.y,y),b.z,z).map(v => v*SCALE); return { axe:[at(0,0),at(BODY.blade,BODY.edge)] }; }
export const bossStretch = q => { if (q.two<.99) return 0; const B=bossBones(q), h=add(B.fore_l.at,B.fore_l.y,BODY.fore), whole=add(B.axe.at,B.axe.y,-GRIP); return len(sub(h,whole)); };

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
// The axe turns as one piece, always the short way round: haft and edge apart could cross and make it flip over in his hands.
const turnOf = k => { const y=unit(k.rd), e=k.ed.map((v,j) => v-y[j]*dot(k.ed,y)), z=len(e)>.02?unit(e):unit(cross([1,0,0],y)), x=cross(y,z), w=[1+x[0]+y[1]+z[2],1+x[0]-y[1]-z[2],1-x[0]+y[1]-z[2],1-x[0]-y[1]+z[2]], m=w.indexOf(Math.max(...w)), s=.5/Math.sqrt(w[m]), p=y[2]-z[1], q=z[0]-x[2], r=x[1]-y[0];
  return [[w[0],p,q,r],[p,w[1],x[1]+y[0],x[2]+z[0]],[q,x[1]+y[0],w[2],y[2]+z[1]],[r,x[2]+z[0],y[2]+z[1],w[3]]][m].map(v => v*s); };
const near4 = (q, to) => q.reduce((a,v,j) => a+v*to[j],0)<0?q.map(v => -v):q;
const axes = q => { const l=Math.hypot(...q), [w,x,y,z]=q.map(v => v/l); return [[2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x)],[2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)]]; };
const facing = (b, c, mix) => { const qb=turnOf(b), of=new Map(), get=k => { if (!of.has(k)) of.set(k,k===b?qb:near4(turnOf(k),qb)); return of.get(k); }; get(c); return axes([0,1,2,3].map(j => mix(k => ({ t:k.t, v:get(k)[j] })))); };
const copy = k => { const o={}; for (const c in G) o[c]=Array.isArray(k[c])?[...k[c]]:k[c]; o.rd=unit(o.rd); o.ed=unit(o.ed); return o; };
export const mixPose = (a, b, k) => { const o={}; for (const c in G) o[c]=Array.isArray(G[c])?G[c].map((_,j) => a[c][j]+(b[c][j]-a[c][j])*k):a[c]+(b[c]-a[c])*k; const qa=turnOf(a), qb=near4(turnOf(b),qa); [o.rd,o.ed]=axes(qa.map((v,j) => v+(qb[j]-v)*k)); return o; };
export const along = (go, t) => { if (t<=go[0][0]) return go[0][1]; for (let i=1;i<go.length;i++) if (t<=go[i][0]) return go[i-1][1]+(go[i][1]-go[i-1][1])*ease((t-go[i-1][0])/(go[i][0]-go[i-1][0])); return go.at(-1)[1]; };
// Heavy steps. phase 0..1 is one step with each foot; f and s are -1..1, how much of it goes forwards and to the right.
export const STRIDE = { cycle:1.20, speed:2.6 };
export function bossWalk(phase, f, s, k) {
  const o=copy(G), foot=u => { u=((u%1)+1)%1; return u<.6?[.5-u/.6,0]:[-.5+(u-.6)/.4,Math.sin((u-.6)/.4*Math.PI)*.12]; }, L=.36*k, a=foot(phase), b=foot(phase+.5), w=Math.sin(phase*2*Math.PI);
  o.fr=[.21+a[0]*L*s,a[1]*k,.02+a[0]*L*f*1.5]; o.fl=[-.21+b[0]*L*s,b[1]*k,.02+b[0]*L*f*1.5]; o.p=[.04*w*k,-.05+.025*k*Math.cos(phase*4*Math.PI),0]; o.c=[12+4*k*Math.max(0,f),8+4*w*k,-3*w*k];
  o.turn=.58*o.c[1]; o.r[1]-=.02*w*k; o.r[2]+=.02+.03*w*k; return o; }

// ---------- swings ----------
// Attacks are drawn as arcs, not as poses (see animations/heavy-weapon-guide.md): each part of him has its own keys, so that hips start a blow, then the chest, the hands, and the axe head comes last.
// Tracks, each a list of [time, value...]. axe: where the haft points [to the right of straight ahead, up] in degrees; more than 90 up is behind his head. The edge goes first during a blow by itself,
// and turns back evenly in between, so the axe never flips; edge: [time, roll] sets it by hand, 0 = down, -90 = to his left, 90 = right, -180 = up. body: chest [bend, turn, lean]; the hips follow its turn
// LEAD seconds earlier. hips: [right, up, forward]; slide: the right fist up the haft. right, left: steps as [foot leaves, foot lands, x, z] seen from his middle when it lands: in between it stays where it is
// on the floor, whatever go and spin do. air: true: these are plain [time, right, up, forward] keys instead. after: the move this one comes out of, with its speed.
const track = (K, t) => { const n=K.length; if (t<=K[0][0]||n===1) return K[0].slice(1); if (t>=K[n-1][0]) return K[n-1].slice(1); let i=1; while (K[i][0]<t) i++; const key=k => k&&{ t:k[0], k }, [a,b,c,d]=[K[i-2],K[i-1],K[i],K[i+1]].map(key); return K[0].slice(1).map((_,j) => smooth(t,a,b,c,d,q => q.k[j+1])); };
const S1 = x => x<=0?0:x>=1?1:x*x*(3-2*x), LEAD=.09, FPS=60;
// The right fist from the middle of his chest, for an axe that points this far to the side of his chest and this far up.
const reach = (side, up) => { const a=Math.max(-100,Math.min(100,side))*R, s=Math.sin(a), high=S1(up/135); return [.27*s+.06,(up<0?.004*up:0)+.07+.62*high,.60-.20*Math.abs(s)-.24*high]; };
const chestOf = q => { const [pitch,yaw,roll]=q.c, pelvis=frame([q.p[0],BODY.hip+q.p[1],q.p[2]],pitch*.35,q.turn,roll*.4); return frame(put(pelvis,[0,BODY.spine-BODY.hip,0]),pitch,yaw,roll); };
const inChest = (q, v) => { const c=chestOf(q), d=sub(v,c.at); return [dot(d,c.x),dot(d,c.y),dot(d,c.z)]; };
// The haft's direction, and there the ways "right" and "down" that a roll is counted from.
const haft = ([side,up]) => { const a=side*R, h=up*R; return [[Math.sin(a)*Math.cos(h),Math.sin(h),Math.cos(a)*Math.cos(h)],[Math.cos(a),0,-Math.sin(a)],[Math.sin(a)*Math.sin(h),-Math.cos(h),Math.cos(a)*Math.sin(h)]]; };
const rollOf = (at, e) => { const [,r,d]=haft(at); return Math.atan2(dot(e,r),dot(e,d))/R; }, edgeOf = (at, roll) => { const [,r,d]=haft(at), o=roll*R; return add(d.map(x => x*Math.cos(o)),r,Math.sin(o)); };
const STAND = (() => { const y=unit(G.rd), at=[Math.atan2(y[0],y[2])/R,Math.asin(y[1])/R], r=reach(at[0]+G.c[1],at[1]); return { axe:at, roll:rollOf(at,unit(sub(G.ed,y.map(v => v*dot(G.ed,y))))), hand:sub(inChest(G,G.r),r) }; })();
const half = d => ((d+540)%360+360)%360-180;
// The roll at every sample: only as much turning in his hands as it takes from one set moment to the next, spread evenly.
function rolls(at, ts, set, even) {
  const free=[set[0][1]]; for (let i=1;i<at.length;i++) { const y0=haft(at[i-1])[0], y1=haft(at[i])[0], e=edgeOf(at[i-1],free[i-1]), v=unit(sub(e,y1.map(x => x*dot(e,y1)))); free.push(free[i-1]+half(rollOf(at[i],v)-free[i-1])); }
  const near=t => { let j=0; ts.forEach((x,i) => { if (Math.abs(x-t)<Math.abs(ts[j]-t)) j=i; }); return j; }; let off=0; const S=set.map(([t,v],k) => { off=k?off+half(v-free[near(t)]-off):0; return [t,off]; });
  return free.map((v,i) => { let k=1; while (k<S.length-1&&ts[i]>S[k][0]) k++; const [a,x]=S[k-1], [b,y]=S[k], u=Math.max(0,Math.min(1,(ts[i]-a)/(b-a))), e=b-a>.3&&!even?.85*u+.15*S1(u):u; return v+x+(y-x)*e; }); }
const turnBack = (v, s, k) => { const c=Math.cos(s*R), n=Math.sin(s*R)*k; return [v[0]*c-v[2]*n,v[1],v[2]*c+v[0]*n]; };
function flow(m, w) {
  const { total, turns=0 }=m, start=w.after?.pose, back=(K, name) => w.after?[...w.after.tracks[name].filter(k => k[0]<w.after.chain-.001).slice(-2).map(([t,...v]) => [t-w.after.chain,...v]),[0,...track(w.after.tracks[name],w.after.chain)],...K]:null;
  const ends=(name, v, end=v) => back(w[name]||[],name)?.concat([[total,...end]])||[[0,...v],...(w[name]||[]),[total,...end]];
  const tracks={ axe:ends('axe',STAND.axe), body:ends('body',G.c), hips:ends('hips',G.p), slide:ends('slide',[0]) }, look=ends0(w.look,[G.look],total), spin=[[0,0],...(w.spin||[]),[total,turns]], up=ends0(w.up,[0],total);
  const go=t => m.go&&!m.leap?along(m.go,t)/SCALE:0, turned0=t => track(spin,t)[0], n=Math.round(total*FPS), ts=Array.from({ length:n+1 },(_,i) => i/n*total), at=ts.map(t => track(tracks.axe,t));
  // the edge points where the head is going, at the start, middle and end of the blow
  const way=t => { const d=.01, a=track(tracks.axe,t-d), b=track(tracks.axe,t+d), c=track(tracks.axe,t), side=(b[0]-a[0]-(turned0(t+d)-turned0(t-d)))*Math.cos(c[1]*R); return Math.atan2(side,-(b[1]-a[1]))/R; };
  // lead: the same, but counted from the head's whole path, with his body, arms and steps; for blows where these carry the axe as much as the haft's own swing.
  // Given as [time, degrees short of leading], so that the edge can come in evenly instead of snapping round.
  const headAt=t => { const a=track(tracks.axe,t), c=track(tracks.body,t), q={ p:track(tracks.hips,t), c, turn:track(tracks.body,t+LEAD)[1]*.58 }, h=add(put(chestOf(q),reach(a[0]+c[1],a[1])),haft(a)[0],BODY.blade+track(tracks.slide,t)[0]), f=turnBack(h,turned0(t),1); f[2]+=go(t); return f; };
  const leadAt=t => { const v=turnBack(sub(headAt(t+.01),headAt(t-.01)),turned0(t),-1), at=track(tracks.axe,t), y=haft(at)[0]; return rollOf(at,sub(v,y.map(x => x*dot(v,y)))); };
  const blade=m.hits.filter(h => h.by==='axe'), A=blade[0]?.at, E=blade.at(-1)?.end, set=[[0,start?start.roll:STAND.roll],...(w.lead?.map(([t,off=0]) => [t,leadAt(t)+off])||w.edge||(blade.length?(E-A>.5?[A,E]:[A,(A+E)/2,E]).map(t => [t,way(t)]):[])),...(w.over||[]).map(([t,v]) => [t,way(E)+v]),[total,STAND.roll]], roll=rolls(at,ts,set,!!w.after);
  const feet=['right','left'].map((name,i) => { const rest=i?G.fl:G.fr; if (w.air) { const K=ends(name,rest); return t => track(K,t); }
    const floor=(v, t) => { const f=turnBack(v,turned0(t),1); f[2]+=go(t); return f; }, steps=(w[name]||[]).map(([a,b,x,z,h=.07]) => ({ a, b, h, to:floor([x,0,z],b) })), first=start?floor(start[name],0):rest;
    return t => { let at=first; for (const s of steps) { if (t>=s.b) { at=s.to; continue; } if (t>s.a) { const u=(t-s.a)/(s.b-s.a), e=S1((u-.14)/.72); at=at.map((v,j) => v+(s.to[j]-v)*e); at[1]+=s.h*Math.sin(u*Math.PI)**.6; } break; } return turnBack([at[0],at[1],at[2]-go(t)],turned0(t),-1); }; });
  const firstKey=w.axe[0][0], last=w.axe.at(-1)[0];
  const pose=(t, i) => { const a=at[i], hipsAt=track(tracks.body,t+LEAD)[1]*.58, k0=start?1:S1(t/.12), q={ ...G, t:+t.toFixed(4), p:track(tracks.hips,t), c:track(tracks.body,t), sl:track(tracks.slide,t)[0], turn:G.turn+(hipsAt-G.turn)*k0, look:track(look,t)[0], spin:turned0(t), up:track(up,t)[0], fr:feet[0](t), fl:feet[1](t) };
    const k=(start&&t<last?0:1-S1(t/firstKey))+S1((t-last)/(total-last)), v=reach(a[0]+q.c[1],a[1]).map((x,j) => x+STAND.hand[j]*k); q.rd=haft(a)[0]; q.ed=edgeOf(a,roll[i]); q.r=put(chestOf(q),v); return q; };
  const keys=ts.map(pose); return { keys, tracks, roll:t => roll[Math.round(t/total*n)] }; }
const ends0 = (K=[], v, total) => [[0,...v],...K,[total,...v]];

// hits: when each blow can land and with what. by: axe, or body for the stomp (then only ring counts); ring: also hits everyone standing within this
// many metres; front: also hits everyone straight ahead up to this far; near: also hits everyone this close, on every side. go: metres travelled by time (times the distance for a leap).
// aim: until when he still turns to the player. chain: from here the next move of a string can start. crack: the ground cracks at the landing.
const chop = { name:'Wide chop', side:'parryL', total:1.95, aim:.60, chain:1.02, damage:16, posture:16, hits:[{ at:.74, end:.94, by:'axe', front:3.6 }], go:[[.40,0],[.70,1.3]], swing:{ over:[[1.02,-14],[1.16,-18]],
  axe:[[.34,112,52],[.50,138,42],[.58,130,32],[.66,102,13],[.74,58,-5],[.84,0,-12],[.94,-58,-7],[1.02,-96,4],[1.13,-122,18],[1.32,-116,24],[1.66,-30,54]],
  body:[[.30,2,-28,4],[.47,0,-44,6],[.56,2,-39,5],[.68,9,-14,1],[.80,16,12,-3],[.92,17,34,-5],[1.04,16,47,-5],[1.16,13,50,-5],[1.36,12,45,-4],[1.68,12,16,0]],
  hips:[[.32,.03,-.07,-.06],[.48,.05,-.10,-.06],[.64,.01,-.12,.02],[.78,-.03,-.14,.06],[1.02,-.02,-.10,.05],[1.45,0,-.06,.01]], slide:[[.30,.16],[.50,.18],[.74,0],[1.15,0],[1.55,.10]],
  left:[[.42,.68,-.21,.34],[1.40,1.64,-.21,.12]], right:[[.72,1.00,.21,-.14],[1.64,1.86,.21,-.06]] } };
// The axe swings on past his left shoulder, over it and comes down to the other side; then he hefts it up again.
const chop2 = { name:'Back chop', side:'parryR', total:2.00, aim:.42, chain:1.00, damage:16, posture:16, hits:[{ at:.60, end:.80, by:'axe', front:3.6 }], go:[[.30,0],[.58,1.3]], swing:{ lead:[[.44,24],[.52,8],[.62],[.80]],
  axe:[[.12,-145,0],[.26,-175,35],[.36,-157,43],[.44,-134,49],[.52,-88,43],[.60,-32,27],[.70,16,6],[.80,48,-2],[.92,66,-1],[1.08,74,4],[1.24,72,3],[1.60,68,28]],
  body:[[.12,9,55,-6],[.26,-2,60,-8],[.36,-3,57,-7],[.46,3,38,-4],[.56,14,11,0],[.66,22,-6,3],[.80,24,-24,5],[.96,21,-32,6],[1.20,19,-30,5],[1.60,14,-4,1]],
  hips:[[.16,-.04,-.08,.02],[.34,-.05,-.06,-.03],[.50,-.01,-.10,.04],[.68,.02,-.16,.07],[.95,.03,-.14,.06],[1.24,.02,-.13,.05],[1.60,0,-.07,.01]], slide:[[.30,.10],[.60,0],[1.20,0],[1.60,.10]],
  left:[[.28,.54,-.21,.34],[1.46,1.70,-.21,.12]], right:[[.04,.26,.21,-.06],[.62,.88,.21,-.12],[1.70,1.92,.21,-.06]] } };
// The axe stays in the ground for a moment: the best opening after a parryable blow. He pulls twice before it comes free.
const cleave = { name:'Skullsplitter', side:'parryL', heavy:true, slam:true, total:2.95, aim:.78, damage:28, posture:26, hits:[{ at:.98, end:1.10, by:'axe', front:5.2 }], go:[[.62,0],[.94,1.6]], swing:{ edge:[[.74,0],[2.18,0]],
  axe:[[.16,58,38],[.42,30,92],[.62,10,128],[.74,6,136],[.82,4,126],[.90,2,99],[.98,0,50],[1.05,0,11],[1.09,0,9.5],[1.50,0,10],[1.94,0,9.5],[2.06,0,15],[2.18,0,10],[2.34,8,20],[2.62,34,34]],
  body:[[.14,17,6,0],[.40,-4,-4,0],[.62,-14,-5,0],[.76,-15,-4,0],[.88,2,0,0],[1.00,28,2,0],[1.06,36,3,0],[1.25,33,3,0],[1.55,34.5,3,0],[1.90,33,3,0],[1.98,37,3,1],[2.10,24,-3,2],[2.20,33,3,0],[2.36,12,-2,1],[2.62,6,4,0]],
  hips:[[.16,0,-.10,0],[.42,0,-.01,-.04],[.70,0,.03,-.06],[.84,0,-.04,.02],[.98,0,-.15,.06],[1.05,0,-.19,.07],[1.25,0,-.165,.07],[1.90,0,-.17,.07],[2.08,0,-.15,-.01],[2.20,0,-.17,.04],[2.40,0,-.09,-.07],[2.66,0,-.05,-.02]], slide:[[.18,.22],[.70,.20],[.98,0],[1.95,0],[2.20,.10],[2.60,.10]],
  left:[[.58,.90,-.21,.36],[2.62,2.86,-.21,.12]], right:[[.86,1.10,.23,-.20],[2.24,2.46,.23,-.34,.05],[2.46,2.68,.21,-.06]] } };
// Low, round the player's feet.
const hook = { name:'Low sweep', side:'parryL', total:2.00, aim:.56, damage:14, posture:18, hits:[{ at:.76, end:.98, by:'axe', front:3.4, tall:1.5 }], go:[[.44,0],[.72,1.0]], swing:{
  axe:[[.34,112,12],[.52,136,-2],[.60,128,-6],[.68,100,-9],[.76,60,-12],[.87,0,-13],[.98,-60,-8],[1.08,-98,0],[1.20,-118,8],[1.38,-112,12],[1.70,-24,40]],
  body:[[.36,24,-28,4],[.50,28,-40,5],[.60,30,-34,4],[.74,33,-8,1],[.87,33,16,-3],[1.00,30,38,-5],[1.14,26,46,-5],[1.36,23,42,-4],[1.70,14,16,0]],
  hips:[[.36,.04,-.19,-.04],[.54,.05,-.21,-.04],[.80,0,-.23,.05],[1.02,-.03,-.21,.05],[1.36,-.02,-.17,.03],[1.70,0,-.08,0]], slide:[[.32,.14],[.50,.14],[.76,0],[1.20,0],[1.60,.08]],
  left:[[.40,.70,-.25,.30],[1.44,1.68,-.21,.12]], right:[[.10,.32,.26,-.10],[.78,1.04,.25,-.16],[1.68,1.90,.21,-.06]] } };
// He bounds at the player with the axe over his right shoulder and brings it down across him; one more step before he can stop.
const charge = { name:'Charging chop', side:'parryL', heavy:true, slam:true, total:2.25, aim:.70, damage:18, posture:22, hits:[{ at:.96, end:1.10, by:'axe', front:3.6 }], go:[[.30,0],[.50,.8],[.70,2.3],[.92,4.2],[1.06,4.6]], swing:{ edge:[[.91,-40],[1.11,-47],[1.44,-47]],
  axe:[[.30,104,64],[.54,116,76],[.60,117,72],[.70,114,77],[.79,100,72],[.87,72,62],[.96,32,34],[1.04,-10,9],[1.12,-32,5],[1.24,-44,6],[1.44,-42,10],[1.84,18,32]],
  body:[[.28,14,-22,3],[.50,18,-34,5],[.70,10,-38,5],[.80,8,-28,3],[.92,20,-2,0],[1.04,30,18,-3],[1.16,31,28,-4],[1.30,34,29,-4],[1.50,26,25,-3],[1.88,14,11,0]],
  hips:[[.24,0,-.13,-.06],[.40,0,-.05,.03],[.50,0,-.12,.03],[.60,0,-.05,.04],[.70,0,-.12,.04],[.81,0,-.05,.05],[.94,0,-.14,.07],[1.06,0,-.19,.08],[1.30,0,-.17,.09],[1.50,0,-.14,.05],[1.88,0,-.07,.01]], slide:[[.30,.18],[.74,.18],[.98,0],[1.40,0],[1.80,.10]],
  left:[[.26,.50,-.20,.30,.09],[.68,.92,-.20,.34,.10],[1.56,1.80,-.21,.12]], right:[[.44,.70,.20,.30,.10],[.88,1.10,.20,-.22],[1.16,1.40,.22,-.06],] } };
// Quick, for someone standing under his arms.
const short = { name:'Short chop', side:'parryL', total:1.30, aim:.34, chain:.80, damage:9, posture:12, hits:[{ at:.44, end:.56, by:'axe', front:3.6 }], go:[[.18,0],[.42,.7]], swing:{ edge:[[.40,-14],[.56,-22],[.80,-24]],
  axe:[[.17,54,72],[.25,48,80],[.32,40,74],[.38,28,59],[.44,13,37],[.50,0,14],[.57,-7,3],[.70,-9,3],[1.00,28,20]],
  body:[[.16,6,-6,1],[.26,2,-12,2],[.38,10,-4,0],[.50,21,8,-1],[.62,22,11,-1],[.98,15,9,0]], hips:[[.22,0,-.05,-.04],[.40,0,-.09,.02],[.52,0,-.13,.05],[.70,0,-.12,.05]], slide:[[.20,.14],[.46,0],[.80,0],[1.05,.06]],
  left:[[.16,.40,-.21,.26],[.94,1.14,-.21,.12]], right:[[.50,.72,.21,-.10],[1.12,1.28,.21,-.06,.03]] } };
// Round on the spot for someone behind him, over his right or his left side: one foot opens, the body turns over it, the other foot swings round.
const behind = { name:'Turning axe', side:'parryR', total:2.00, aim:0, turns:-180, damage:18, posture:16, hits:[{ at:.66, end:.94, by:'axe', near:2.4 }], go:[[0,0],[1,0]], swing:{ lead:[[.32,107],[.70],[.80],[.94]],
  axe:[[.26,20,42],[.42,-30,32],[.54,-50,25],[.66,-40,16],[.80,-10,-1],[.94,22,-6],[1.06,46,-6],[1.20,60,-2],[1.40,62,4],[1.70,68,30]], body:[[.24,10,22,-3],[.40,9,36,-5],[.52,12,26,-3],[.70,17,2,1],[.88,18,-20,4],[1.06,16,-30,5],[1.30,14,-26,4],[1.68,12,-2,0]],
  hips:[[.40,-.03,-.10,0],[.66,0,-.13,0],[.95,.02,-.13,.02],[1.45,0,-.07,0]], slide:[[.35,.10],[.64,0],[1.25,0],[1.65,.08]], look:[[.22,-10],[.60,-2]],
  spin:[[.28,3],[.42,-8],[.58,-58],[.72,-110],[.86,-155],[.98,-176],[1.08,-180]], right:[[.26,.50,.25,-.08],[.76,.98,.23,-.02]], left:[[.50,.76,-.24,.08],[1.44,1.66,-.21,.12]] } };
const behindL = { name:'Turning axe', side:'parryL', total:2.00, aim:0, turns:180, damage:18, posture:16, hits:[{ at:.66, end:1.12, by:'axe', near:2.4 }], go:[[0,0],[1,0]], swing:{
  axe:[[.26,86,44],[.42,102,34],[.54,96,20],[.66,74,6],[.80,42,-4],[.96,6,-8],[1.10,-30,-7],[1.24,-54,-1],[1.42,-58,8],[1.74,-2,42]], body:[[.24,10,-20,3],[.40,9,-36,5],[.52,12,-28,3],[.70,17,-4,-1],[.88,18,18,-4],[1.08,16,32,-5],[1.32,14,30,-4],[1.70,12,13,0]],
  hips:[[.40,.03,-.10,0],[.66,0,-.13,0],[.95,-.02,-.13,.02],[1.45,0,-.07,0]], slide:[[.35,.10],[.64,0],[1.30,0],[1.70,.08]], look:[[.22,-10],[.60,-2]],
  spin:[[.28,-3],[.42,8],[.58,56],[.72,106],[.86,150],[1.00,175],[1.10,180]], left:[[.26,.50,-.25,.06],[.76,.98,-.23,.14]], right:[[.50,.76,.24,.02],[1.46,1.68,.21,-.06]] } };
// He runs with the axe trailing behind him, on the ground, and tears it upwards. It pulls him onto his toes and a step back.
const rush = { name:'Dragging uppercut', side:'parryL', heavy:true, total:2.70, aim:1.05, damage:22, posture:22, hits:[{ at:1.24, end:1.42, by:'axe', front:4.4 }], go:[[.30,0],[.58,1.5],[.85,3.5],[1.12,5.4],[1.24,5.8],[1.36,6.0]], swing:{ lead:[[1.10],[1.54]],
  axe:[[.38,136,-11],[.80,148,-11],[.98,150,-11],[1.08,136,-9],[1.16,102,-11],[1.24,58,-13],[1.32,22,2],[1.40,2,34],[1.50,-12,72],[1.62,-20,98],[1.78,-22,110],[2.00,-14,100],[2.36,30,66]],
  body:[[.36,24,-32,4],[.80,28,-37,3],[.98,29,-38,4],[1.10,28,-22,2],[1.22,22,0,-1],[1.34,8,18,-3],[1.48,-9,26,-4],[1.68,-12,28,-4],[1.95,-6,24,-3],[2.36,9,12,0]],
  hips:[[.36,0,-.17,-.04],[.46,0,-.10,.02],[.58,0,-.17,.03],[.71,0,-.10,.03],[.85,0,-.17,.03],[.98,0,-.11,.03],[1.12,0,-.19,.04],[1.26,0,-.14,.06],[1.48,0,.02,.05],[1.74,0,-.01,.0],[2.00,0,-.05,-.02],[2.36,0,-.06,0]], slide:[[.36,.08],[1.00,.06],[1.24,0],[1.60,0],[2.00,.12],[2.40,.10]],
  left:[[.30,.58,-.20,.30,.09],[.85,1.12,-.21,.32,.09],[1.62,1.90,-.21,.12]], right:[[.56,.85,.20,.30,.09],[1.12,1.36,.21,-.16],[2.06,2.28,.21,-.06]] } };
// THE SPECIAL. Can't be parried: he crouches, leaps high at the player and stamps one foot into the ground, which cracks. Hits everyone near who stands on it.
const stomp = { name:'Earthbreaker', side:'parryL', heavy:true, slam:true, crack:true, leap:[.3,6], total:3.10, aim:.86, damage:30, posture:28, hits:[{ at:1.56, end:1.64, by:'body', ring:4.6 }], go:[[.84,0],[1.52,1]], swing:{ air:true,
  axe:[[.30,72,34],[.58,80,14],[.72,80,12],[.86,66,42],[1.04,48,80],[1.24,42,94],[1.38,44,84],[1.52,54,50],[1.64,64,22],[1.78,65,18],[2.05,63,24],[2.50,62,36]],
  body:[[.40,24,0,0],[.66,31,0,0],[.80,33,1,0],[.92,8,2,0],[1.10,-9,3,0],[1.30,-10,4,0],[1.46,4,4,0],[1.58,24,5,0],[1.66,34,5,0],[1.88,26,5,0],[2.40,22,6,0],[2.80,15,8,0]],
  hips:[[.40,0,-.18,-.03],[.66,0,-.25,-.04],[.79,0,-.29,-.04],[.90,0,-.04,0],[1.02,0,.03,0],[1.42,0,.02,0],[1.55,0,-.08,.03],[1.63,0,-.28,.05],[1.86,0,-.22,.05],[2.40,0,-.18,.04],[2.82,0,-.08,0]],
  up:[[.90,0],...Array.from({ length:11 },(_,i) => { const u=(i+1)/12; return [.90+.66*u,4*1.3*u*(1-u)]; }),[1.56,0]], look:[[.40,-18],[.78,-26],[.98,-4],[1.22,16],[1.42,18],[1.58,0],[1.70,-8],[2.40,-10]],
  right:[[.89,...G.fr],[.95,.21,.04,-.055],[1.02,.22,.10,.02],[1.22,.22,.40,.26],[1.40,.22,.40,.32],[1.49,.22,.05,.28],[1.56,.22,0,.28],[2.50,.22,0,.28],[2.57,.22,.05,.265],[2.75,.21,.05,-.045],[2.82,...G.fr]], left:[[.89,...G.fl],[.95,-.21,.04,.115],[1.04,-.21,.07,-.02],[1.24,-.20,.16,-.14],[1.42,-.22,.12,-.17],[1.49,-.22,.05,-.16],[1.56,-.22,0,-.16],[2.16,-.22,0,-.16],[2.23,-.22,.05,-.145],[2.41,-.21,.05,.105],[2.48,...G.fl]] } };
// Can't be parried: two full turns with the axe held out before him, the edge going first, leaning back against it. Then he staggers, dizzy.
const whirlSteps = (first, side) => Array.from({ length:5 },(_,i) => { const a=1.00+(2*i+first)*.145, v=turnBack([side*.23,0,-side*.02],38,1); return [a,a+.145,v[0],v[2],.06]; });
const whirl = { name:'Red whirlwind', side:'parryL', heavy:true, total:3.50, aim:.80, turns:720, dizzy:[2.40,3.15], damage:20, posture:16, hits:[0,1].map(i => ({ at:1.10+i*.58, end:1.67+i*.58, by:'axe', near:2.8 })), go:[[1.0,0],[2.26,3.0]], swing:{
  axe:[[.40,92,34],[.72,108,24],[.92,100,12],[1.10,74,2],[1.30,48,-6],[1.70,40,-7],[2.14,36,-7],[2.36,-2,-9],[2.56,-36,-5],[2.80,-20,8],[3.12,40,32]],
  body:[[.40,12,-28,3],[.70,13,-42,5],[.92,10,-30,2],[1.12,4,-6,-3],[1.30,3,6,-6],[2.14,3,8,-6],[2.36,14,26,-8],[2.60,20,24,5],[2.90,18,2,-5],[3.16,14,6,2]],
  hips:[[.40,.03,-.14,-.03],[.80,.05,-.19,-.04],[1.10,0,-.12,0],[2.16,0,-.12,0],[2.42,-.06,-.12,.02],[2.68,.05,-.15,.02],[2.95,-.03,-.10,0]], slide:[[.40,.12],[.80,.12],[1.10,0],[2.80,0],[3.10,.06]],
  spin:[[.40,-14],[.74,-24],[.92,-14],[1.10,46],[1.28,146],[1.50,282],[1.90,528],[2.10,648],[2.24,708],[2.40,746],[2.54,752],[2.84,712],[3.10,724]], right:[...whirlSteps(0,1),[2.52,2.72,.27,.10],[3.14,3.36,.21,-.06]], left:[...whirlSteps(1,-1),[2.74,2.96,-.25,.12]] } };

// THE SHOULDER CHARGE. Can't be blocked or parried: he steps back, scrapes the ground with his foot like a bull, turns his left shoulder to the player with the axe trailing behind him, and runs. RAMS.run: when he sets off; from then on orc.js moves him,
// as far as the arena goes. cycle: seconds for a step with each foot, stand: the share of it a foot is on the ground, long: how far it reaches to the front and back then.
export const RAMS = { run:1.10, cycle:.40, stand:.45, long:.36, most:4.0 };
const ramming = (name, every, key) => { const out=[]; for (let t=RAMS.run+.10;t<RAMS.most+1e-6;t+=every) out.push([+t.toFixed(4),...key((t-RAMS.run)/RAMS.cycle)]); return out; };
const ramFoot = (side, off) => u => { u=((u+off)%1+1)%1; const { stand:s, long:l }=RAMS, k=(u-s)/(1-s); return u<s?[side*.17,0,l-2*l*u/s]:[side*.17,.20*Math.sin(k*Math.PI),-l+2*l*S1(k)]; }, beat = u => Math.cos(u*4*Math.PI);
const shoulder = { name:'Shoulder charge', side:'parryL', heavy:true, total:4.6, aim:.90, run:RAMS.run, chain:RAMS.run+2*RAMS.cycle, damage:26, posture:26, hits:[{ at:RAMS.run, end:RAMS.most, by:'body' }], go:[[.10,0],[.50,-1.3]], swing:{ air:true,
  axe:[[.26,96,34],[.50,126,14],[.74,144,-4],[1.00,164,-9],[1.14,172,-5],...ramming('axe',.10,u => [172,-3+4*beat(u)])],
  body:[[.22,8,-10,2],[.48,4,-34,2],[.72,20,-54,-8],[.98,27,-64,-14],[1.10,20,-64,-30],...ramming('body',.05,u => [17+3*beat(u),-62+4*Math.sin(u*2*Math.PI),-43])],
  hips:[[.24,0,-.10,-.03],[.50,0,-.09,-.06],[.74,0,-.17,-.05],[1.00,0,-.24,-.09],[1.12,0,-.17,.03],...ramming('hips',.05,u => [0,-.155-.025*beat(u),.10])],
  look:[[.50,-8],[.98,-16],[1.20,-12],[RAMS.most,-12]],
  left:[[.10,...G.fl],[.20,-.21,.07,.10],[.32,-.21,0,.16],[1.06,-.20,0,.16],[1.13,-.18,.09,.16],...ramming('left',1/60,ramFoot(-1,.0))],
  right:[[.26,...G.fr],[.36,.21,.07,-.12],[.48,.22,0,-.20],[.56,.22,.03,-.16],[.64,.21,.08,.04],[.70,.21,.015,.02],[.86,.22,.004,-.34],[1.04,.21,0,-.34],[1.12,.19,.05,-.34],...ramming('right',1/60,ramFoot(1,.5))] } };
// How it ends: he digs both heels in, slides, sways and gets his breath back. An opening.
const halt = { name:'slide to a stop', side:'parryL', heavy:true, calls:true, total:1.75, aim:0, damage:26, posture:26, hits:[{ at:0, end:.52, by:'body' }], go:[[0,0],[1,0]], swing:{
  axe:[[.16,132,2],[.36,100,14],[.60,80,2],[.86,72,-4],[1.10,72,0],[1.40,66,28]], body:[[.14,0,-46,-10],[.32,-12,-26,2],[.54,4,-4,4],[.80,27,4,0],[1.02,22,2,0],[1.20,26,4,0],[1.46,15,8,0]],
  hips:[[.14,0,-.20,-.10],[.34,0,-.20,-.13],[.56,0,-.13,-.02],[.82,0,-.17,.02],[1.02,0,-.13,.01],[1.20,0,-.16,.01],[1.48,0,-.08,0]], look:[[.30,4],[.80,8],[1.10,2],[1.40,4]],
  left:[[.00,.12,-.22,.32,.04],[.62,.84,-.23,.16]], right:[[.02,.16,.22,.12,.05],[.92,1.12,.21,-.06]] } };

const ready = {}; const build = (id, m) => { const f=flow(m,m.swing); ready[id]={ ...f, chain:m.chain, at:t => ({ ...bossPose({ keys:f.keys },t), roll:f.roll(t) }) }; return f.keys; };
const order = { chop, chop2, cleave, hook, charge, short, behind, behindL, rush, stomp, whirl, shoulder, halt };
export const BOSS_MOVES = Object.fromEntries(Object.entries(order).map(([k,{ swing,...m }]) => { const was=k==='chop2'?'chop':k==='halt'&&'shoulder'; if (was) { const from=ready[was], p=from.at(from.chain); swing.after={ ...from, pose:{ roll:p.roll, right:p.fr, left:p.fl } }; }
  return [k,{ ...m, id:k, keys:build(k,{ ...m, swing }), hits:m.hits.map(h => ({ damage:m.damage, posture:m.posture, heavy:!!m.heavy, side:m.side, tall:3.2, ...h })), turns:m.turns||0 }]; }));
export const BOSS_UNPARRYABLE = ['stomp','whirl','shoulder'];

const fill = m => { let last={ ...G }; for (const k of m.keys) { k.turn??=(k.c||last.c)[1]*.58; for (const c in G) if (!(c in k)) k[c]=last[c]; last=k; } return m; };
// Clips are drawn as poses. A foot that has to be somewhere else in the next one steps there instead of sliding.
const stepped = m => { const n=Math.round(m.total*FPS), keys=Array.from({ length:n+1 },(_,i) => { const t=i/n*m.total, q=bossPose(m,t), j=Math.max(1,m.keys.findIndex(k => k.t>=t-1e-9)), a=m.keys[j-1], b=m.keys[j]; q.t=+t.toFixed(4);
  for (const f of ['fr','fl']) { const d=Math.hypot(b[f][0]-a[f][0],b[f][2]-a[f][2]), s=Math.min(.45,b.t-a.t), u=Math.max(0,Math.min(1,(t-a.t)/s)), e=S1(u); q[f]=a[f].map((v,x) => v+(b[f][x]-v)*e); if (d>.015) q[f][1]+=Math.min(.07,.02+d*.25)*Math.sin(u*Math.PI); } return q; }); return { ...m, keys }; };

const K1 = { p:[0,-.30,.02], fr:[.20,0,.22], fl:[-.19,.03,-.30] };
const LEAN = { c:[24,0,0], r:[.34,1.10,.42], rd:[0,-1,.06], ed:[0,.1,1], two:0, l:[-.34,.46,.42] }; // the axe stands on its head, he leans on it
const CHEST = { two:0, r:[.62,1.0,.02], rd:[.70,.68,-.1], ed:[0,0,1] };
export const BOSS_CLIPS = Object.fromEntries(Object.entries({
  guard:{ total:1, keys:[{ t:0, ...G }] },
  recoil:{ total:.85, keys:[{ t:0, ...G }, { t:.12, c:[-18,-24,0], p:[0,-.04,-.10], two:0, r:[.62,1.34,-.06], rd:[.50,.80,-.40], ed:[.4,0,.9], l:[-.66,.96,.10], fr:[.21,0,-.28], fl:[-.21,.06,-.08] }, { t:.55, c:[-10,-16,0], p:[0,-.06,-.10], r:[.62,1.08,.02], rd:[.60,.74,-.20], fl:[-.21,0,-.10] }, { t:.85, ...G }] },
  stagger:{ total:3.0, keys:[{ t:0, ...G, c:[-14,10,0] }, { t:.35, ...K1, ...LEAN, look:14 }, { t:1.2, ...K1, ...LEAN, c:[29,-3,-3], look:20 }, { t:2.0, ...K1, ...LEAN, c:[26,4,2], look:16 }, { t:2.55, ...K1, ...LEAN, c:[29,0,0], look:20 }, { t:3.0, ...G }] },
  // A critical strike, the weapon stays in him for .35 s and hauls him forwards over his axe, whichever weapon it is, face up to the player; then it tears free and he is flung back.
  struck:{ total:1.5, keys:[{ t:0, ...G, ...K1, ...LEAN, look:20 }, { t:.07, c:[20,-3,0], p:[0,-.30,0], look:12 }, { t:.20, c:[29,2,1], p:[0,-.30,.06], look:-6, l:[-.36,.42,.48] }, { t:.35, c:[39,5,2], p:[0,-.27,.13], look:-16, l:[-.38,.40,.52] },
    { t:.50, c:[4,-10,6], p:[0,-.22,.02], look:-26, r:[.58,.98,.26], rd:[.70,-.71,-.06], ed:[0,.05,1], l:[-.64,.78,.26] }, { t:.70, c:[-17,-20,7], p:[0,-.16,-.12], look:-22, r:[.72,1.0,.04], rd:[.95,-.18,-.25], ed:[.25,0,.97], l:[-.74,1.02,.02], fr:[.21,0,.10], fl:[-.21,0,-.34] },
    { t:.92, c:[-11,-14,4], p:[0,-.15,-.11], look:-10, l:[-.68,.88,.08] }, { t:1.5, ...G }] },
  // half his health gone: he beats his chest with his left fist, then throws both arms up and roars (burst)
  ignite:{ total:2.4, burst:.75, keys:[{ t:0, ...G }, { t:.18, ...CHEST, c:[2,8,0], l:[-.60,.94,.34], look:0 }, { t:.30, ...CHEST, c:[-2,-6,0], l:[-.14,.92,.30] }, { t:.41, ...CHEST, c:[2,8,0], l:[-.58,.94,.36] }, { t:.52, ...CHEST, c:[-2,-6,0], l:[-.14,.92,.30] }, { t:.63, ...CHEST, c:[14,0,0], p:[0,-.14,0], l:[-.50,.70,.34] },
    { t:.75, c:[-18,0,0], p:[0,.03,0], two:0, r:[.62,1.50,.04], rd:[.40,.90,0], ed:[0,0,1], l:[-.64,1.48,.04], look:-22, fr:[.28,0,.04], fl:[-.28,0,.04] }, { t:.95, c:[-20,-3,1], look:-25 }, { t:1.15, c:[-20,3,-1] }, { t:1.35, c:[-20,-3,1] }, { t:1.55, c:[-19,3,-1] }, { t:1.80, c:[-18,0,0], look:-20 }, { t:2.4, ...G }] },
  // beaten: he sinks to his knees and falls on his face, the axe beside him
  defeat:{ total:2.4, keys:[{ t:0, ...G }, { t:.25, c:[-14,8,4], p:[0,-.04,-.06], two:0, r:[.66,1.0,0], rd:[.80,.50,-.3], ed:[0,0,1], l:[-.68,.96,0], look:-12 }, { t:.90, p:[0,-.36,.02], c:[14,4,2], r:[.56,.40,.24], rd:[.75,-.12,.65], ed:[-.6,0,.75], l:[-.54,.42,.26], fr:[.20,.02,-.22], fl:[-.20,.02,-.26], look:14 }, { t:1.35, p:[0,-.35,.03], c:[20,0,-2], look:20 }, { t:1.75, p:[0,-.40,.16], c:[84,0,0], r:[.70,.10,.80], rd:[.75,0,.66], ed:[-.66,0,.75], l:[-.68,.14,.84], fr:[.20,.05,-.36], fl:[-.20,.05,-.36], look:-24 }, { t:2.4, p:[0,-.40,.16], c:[85,0,0], look:-24 }] },
  // the player is beaten: the axe goes over his shoulder, a fist in the air
  victory:{ total:1.2, keys:[{ t:0, ...G }, { t:.5, c:[-8,0,0], two:0, r:[.46,.96,.24], rd:[.10,.62,-.78], ed:[0,.78,.62], l:[-.56,1.50,.10], look:-12 }, { t:1.2, c:[-6,0,0], l:[-.56,1.56,.08], look:-10 }] },
}).map(([k,m]) => [k,m.keys.length>1?stepped(fill(m)):fill(m)]));

// ---------- the axe throw ----------
// He jumps back to make room, hurls the axe with both hands, over his head (hurl) or flat from his right side (skim), waits for it with an open hand, and catches it. out: when it leaves his hands. wait: from when he waits, over loops equal rounds
// of round seconds; the rules leave out the rounds he doesn't need (orc.js). back: when it lands in his hand again. pivot: how far up the haft from the right fist it spins.
export const HURL={ out:1.16, wait:1.55, loops:4, round:.70, back:4.70, pivot:.35 };
const throwOf=(id, name, throwing) => {
  const F=flow(throwing,throwing.swing).keys.filter(k => k.t<=HURL.out+.10), last=F.at(-1), free=F.map(k => ({ ...k, two:1-S1((k.t-HURL.out)/.10) }));
  const stand={ fr:last.fr, fl:last.fl, two:0, sl:0, spin:0, up:0 }, open={ rd:[0,.80,.60], ed:[0,-.60,.80] };
  // one round: he sinks and rises and beckons with his open hand
  const low={ ...stand, ...open, p:[0,-.13,.02], c:[15,-14,0], turn:-6, r:[.42,1.00,.72], l:[-.56,.56,.16], look:-10, er:34, el:50 }, high={ ...low, p:[0,-.08,.01], c:[9,-18,0], turn:-8, r:[.46,1.18,.68], l:[-.58,.62,.10], look:-14 };
  const keys=[...free,{ ...low, t:HURL.wait }]; for (let i=0;i<HURL.loops;i++) keys.push({ ...high, t:HURL.wait+(i+.5)*HURL.round },{ ...low, t:HURL.wait+(i+1)*HURL.round });
  const t=HURL.back; keys.push({ ...high, t:t-.10, r:[.46,1.14,.70], c:[8,-14,0] },{ ...high, t, r:[.46,1.12,.64], c:[6,-20,0] },
    { ...high, t:t+.12, r:[.56,1.06,.10], rd:[.10,.86,-.50], ed:[.1,.50,.86], c:[-10,-34,4], turn:-18, p:[0,-.10,-.08], l:[-.60,.78,.20], look:-4 }, { ...high, t:t+.34, r:[.44,.92,.30], rd:[.45,.86,-.10], ed:[-.1,.10,.95], c:[6,-14,2], turn:-6, p:[0,-.12,-.03], l:[-.44,.70,.30], look:-6 },
    { ...G, fr:last.fr, fl:last.fl, t:t+.70 }, { ...G, t:t+1.05 });
  const total=t+1.05, land=(b, w, x) => { const a=S1((x-b)/w); return a; }, set=(f, k, x, b) => { const a=land(b,.30,x), u=Math.max(0,Math.min(1,(x-b)/.30)); return f.map((v,j) => v+(G[k][j]-v)*a+(j===1?.05*Math.sin(u*Math.PI):0)); };
  const feet=keys.filter(k => k.t<=t+.10), rest=[]; for (let x=t+.10+1/30;x<total+1e-6;x+=1/30) { const q=bossPose({ keys },x); q.t=+x.toFixed(4); q.fr=set(last.fr,'fr',x,t+.68); q.fl=set(last.fl,'fl',x,t+.36); rest.push(q); } rest.push({ ...copy(G), t:total });
  const blow={ damage:14, posture:14, heavy:true, side:'parryL', tall:3.2, by:'flight' };
  BOSS_MOVES[id]={ name, id, side:'parryL', heavy:true, total, aim:HURL.out-.18, damage:14, posture:14, go:[[.24,0],[.62,1]], turns:0, keys:[...feet,...rest], hits:[{ ...blow, at:HURL.out, end:HURL.out+.05 },{ ...blow, at:t-.05, end:t }] }; BOSS_UNPARRYABLE.push(id); };
throwOf('hurl','Homing axe',{ total:1.9, hits:[], swing:{ air:true, edge:[[.92,0],[1.40,0]],
    axe:[[.18,58,36],[.46,32,84],[.70,12,124],[.90,5,142],[1.00,3,132],[1.08,1,102],[1.16,0,58],[1.24,0,14],[1.34,0,-8],[1.50,0,-10]],
    body:[[.18,24,8,0],[.40,2,-4,0],[.62,4,-6,0],[.78,-15,-8,0],[.92,-20,-7,0],[1.04,0,-2,0],[1.16,24,3,0],[1.26,36,8,0],[1.40,35,10,0],[1.55,26,8,0]],
    hips:[[.18,0,-.18,.02],[.32,0,-.02,-.02],[.54,0,-.03,-.02],[.66,0,-.15,-.03],[.80,0,-.04,-.07],[.92,0,0,-.10],[1.04,0,-.07,.02],[1.18,0,-.15,.08],[1.30,0,-.18,.09],[1.55,0,-.14,.05]], slide:[[.20,.20],[.90,.16],[1.16,0]],
    up:[[.24,0],[.34,.15],[.43,.19],[.52,.15],[.62,0]],
    right:[[.24,.21,0,-.06],[.36,.22,.07,-.02],[.50,.23,.05,-.12],[.62,.23,0,-.20]], left:[[.24,-.21,0,.12],[.36,-.21,.10,.16],[.50,-.21,.07,.10],[.62,-.21,0,.06],[.84,-.21,0,.06],[.96,-.21,.07,.22],[1.10,-.21,0,.36]] } });
// Wound up behind his right shoulder and swung level round to his left, so that the axe leaves him lying flat, its edge to his left.
throwOf('skim','Homing axe, sideways',{ total:1.9, hits:[], swing:{ air:true, edge:[[.62,-90],[1.40,-90]],
    axe:[[.18,70,30],[.40,96,34],[.62,122,20],[.82,138,8],[.92,136,3],[1.00,114,0],[1.08,68,-1],[1.16,4,0],[1.24,-56,2],[1.34,-92,6],[1.50,-96,8]],
    body:[[.18,24,2,0],[.40,6,-20,2],[.62,14,-36,4],[.82,20,-46,5],[.92,22,-42,5],[1.02,24,-14,1],[1.16,24,22,-4],[1.28,24,40,-6],[1.42,22,40,-5],[1.55,18,20,0]],
    hips:[[.18,0,-.18,.02],[.32,0,-.02,-.02],[.54,.01,-.03,-.03],[.66,.03,-.15,-.05],[.84,.05,-.18,-.06],[1.00,.01,-.18,.03],[1.18,-.02,-.17,.08],[1.32,-.03,-.16,.08],[1.55,0,-.14,.05]], slide:[[.20,.16],[.90,.14],[1.16,0]],
    up:[[.24,0],[.34,.15],[.43,.19],[.52,.15],[.62,0]],
    right:[[.24,.21,0,-.06],[.36,.22,.07,-.02],[.50,.23,.05,-.12],[.62,.23,0,-.20]], left:[[.24,-.21,0,.12],[.36,-.21,.10,.16],[.50,-.21,.07,.10],[.62,-.21,0,.06],[.84,-.21,0,.06],[.96,-.21,.07,.22],[1.10,-.21,0,.36]] } });
