// The Mounted Knight: a rider on an armoured horse. Their size, moves, gaits and skeleton. No drawing and no rules here, only numbers.
// Horse and rider are one body. Metres, seconds, degrees; [right, up, forward], from the middle of the horse on the floor. The rider's hands count from the saddle, so that they go along when the horse rears.
export const SCALE = 1;
export const BODY = { height:1.04, hip:[0,-.06,-.52], chest:[0,-.10,.46], legX:.19, upper:[.43,.47], lower:[.44,.49], hoof:.10, neck:[0,.20,.50], neckLong:.50, tail:[0,.17,-.72], seat:[0,.36,-.08],
  spine:.13, shoulder:[.27,.36,0], head:.45, arm:.33, fore:.33, thigh:[.13,-.03,.04], knee:[.37,.13,.27], foot:[.40,-.25,.17], blade:1.45, thick:.09,
  front:.85, back:-.60, wide:.45 }; // the line from back to front along the horse and how wide it is round that line: his body on the floor
// How the horse is: p: where its middle is; rear: how far it rears up, about its hips; lean: over to its right; n: neck up, nose down, both to the right; tl: tail lifted, and to the right; ff_, fh_: front and hind hooves, right and left.
// hold: how much the front and hind hooves are where the pose says. Otherwise they stand where they last trod, see mounted-view.js. turn: how far it is turned, for the shudder of a hit.
// The rider: c: chest [bend, turn, lean]; look, side: his head down, and to the right; r: his right fist, rd: where the blade points, ed: where its edge does; l: his left fist; er, el: how far each elbow swings out.
// u: how far he is out of the saddle, up and ur: where his hips are then, from the middle of the horse on the floor, and how they lie; lg: his legs hanging down instead of round the horse.
export const G = { p:[0,0,0], rear:0, lean:0, n:[54,40,0], tl:[14,0], ffr:[.19,0,.46], ffl:[-.19,0,.46], fhr:[.19,0,-.56], fhl:[-.19,0,-.56], hold:[0,0], turn:0, spin:0,
  c:[4,-6,0], look:4, side:0, r:[.47,.20,.27], rd:[.24,.80,.55], ed:[0,-.57,.82], l:[-.17,.10,.34], er:14, el:10, u:0, up:[0,1.4,0], ur:[0,0,0], lg:0 };
// At ease: the sword over his shoulder, the horse's head hangs.
export const EASE = { ...G, n:[24,58,0], tl:[4,0], c:[7,3,0], look:3, r:[.36,.13,.27], rd:[.20,.70,-.68], ed:[0,.70,.71], l:[-.15,.05,.30], er:6, el:4 };
// Looking at a dead ally: the horse sniffs at him, the rider leans over its neck.
export const SNIFF = { ...G, n:[-32,64,0], tl:[2,0], c:[26,2,8], look:26, r:[.45,.10,.10], rd:[.42,.62,-.66], l:[-.13,.06,.42] };

// ---------- skeleton ----------
// Bones as [right, up, forward] columns: { at, x, y, z }. y points along the part, from the joint outwards; for the horse's head and the hooves z points to the front.
const add=(a,b,k=1) => [a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k], sub=(a,b) => add(a,b,-1), dot=(a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len=a => Math.sqrt(dot(a,a)), unit=a => { const l=len(a)||1; return [a[0]/l,a[1]/l,a[2]/l]; };
const cross=(a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], R=Math.PI/180, mirror=([x,y,z],k) => [x*k,y,z];
// yaw: right shoulder forwards; pitch: bending forwards; roll: leaning to the right
const turned = (v, pitch, yaw, roll) => { let [x,y,z]=v, c=Math.cos(roll*R), s=Math.sin(roll*R); [x,y]=[x*c+y*s,y*c-x*s]; c=Math.cos(pitch*R); s=Math.sin(pitch*R); [y,z]=[y*c-z*s,z*c+y*s]; c=Math.cos(yaw*R); s=Math.sin(yaw*R); return [x*c-z*s,y,z*c+x*s]; };
const frame = (at, p=0, y=0, r=0) => ({ at, x:turned([1,0,0],p,y,r), y:turned([0,1,0],p,y,r), z:turned([0,0,1],p,y,r) });
const dir = (b, v) => add(add(b.x.map(q => q*v[0]),b.y,v[1]),b.z,v[2]), put = (b, v) => add(b.at,dir(b,v));
const within = (b, f) => ({ at:put(b,f.at), x:dir(b,f.x), y:dir(b,f.y), z:dir(b,f.z) }); // a frame that is given inside another
const pointing = (at, d, front) => { const y=unit(d), z=unit(sub(front,y.map(q => q*dot(front,y)))); return { at, y, z, x:cross(y,z) }; };
// Two bones from a to b. pole: where the joint in the middle points.
const bend = (a, b, l1, l2, pole) => { let d=sub(b,a), L=len(d), far=l1+l2-.004; const y=unit(d); if (L>far) { b=add(a,y,far); L=far; } L=Math.max(L,Math.abs(l1-l2)+.01); const x=(l1*l1-l2*l2+L*L)/(2*L), h=Math.sqrt(Math.max(0,l1*l1-x*x)), n=typeof pole==='function'?pole(y):unit(sub(pole,y.map(q => q*dot(pole,y)))); return [add(add(a,y,x),n,h),b]; };
// An elbow is carried along from the arm held out to the front, so that it never snaps round.
const FRONT = unit([0,-.3,1]);
const elbow = (chest, k, turn) => y => { const v=[dot(y,chest.x),dot(y,chest.y),dot(y,chest.z)], n0=[.53*k,-.81,-.243], n=add(n0,add(FRONT,v),-dot(n0,v)/Math.max(.02,1+dot(FRONT,v))), l=unit(sub(n,v.map(q => q*dot(n,v)))); return dir(chest,add(l.map(q => q*Math.cos(turn*k*R)),cross(v,l),Math.sin(turn*k*R))); };
export function bossBones(q) {
  const S=BODY, L={}, whole=frame([q.p[0],S.height+S.hip[1]+q.p[1],S.hip[2]+q.p[2]],-q.rear,q.turn,q.lean); L.body={ ...whole, at:put(whole,S.hip.map(v => -v)) };
  // neck and head keep half of how far the horse rears
  const neck=frame(put(L.body,S.neck),q.rear*.35,q.n[2]*.6,0), up=q.n[0]*R, ny=dir(L.body,turned([0,Math.sin(up),Math.cos(up)],q.rear*.35,q.n[2]*.6,0)); L.hneck=pointing(neck.at,ny,dir(L.body,[0,Math.cos(up),-Math.sin(up)]).map(v => -v));
  const poll=add(L.hneck.at,ny,S.neckLong), nose=dir(L.body,turned([0,-Math.sin(q.n[1]*R),Math.cos(q.n[1]*R)],q.rear*.55,q.n[2],0)), side=dir(L.body,turned([1,0,0],0,q.n[2],0)), hx=unit(sub(side,nose.map(v => v*dot(side,nose)))); L.hhead={ at:poll, x:hx, z:nose, y:cross(nose,hx) };
  const tl=q.tl[0]*R; L.tail=pointing(put(L.body,S.tail),dir(L.body,[Math.sin(q.tl[1]*R),-Math.cos(tl),-Math.sin(tl)]),L.body.z.map(v => -v));
  for (const [s,k] of [['r',1],['l',-1]]) for (const [e,n,at] of [['f',0,S.chest],['h',1,S.hip]]) {
    const f=q['f'+e+s], j=put(L.body,[S.legX*k,at[1],at[2]]), ankle=[f[0],f[1]+S.hoof,f[2]], [knee,end]=bend(j,ankle,S.upper[n],S.lower[n],add(L.body.z.map(v => v*(n?-1:1)),L.body.x,k*.12)), id=e+s;
    L['up_'+id]=pointing(j,sub(knee,j),L.body.z); L['low_'+id]=pointing(knee,sub(end,knee),L.body.z); const lift=Math.max(0,f[1]), shin=unit(sub(end,knee)), flat=Math.min(1,lift/.16); L['hoof_'+id]=frame(end,flat*Math.atan2(-shin[2],-shin[1])/R*.75+flat*20,q.turn,0); }
  // the rider
  const seat=within(L.body,frame(S.seat,q.rear*.5,0,-q.lean*.4)), off=frame(q.up,...q.ur), mix=(a,b) => unit(add(a.map(v => v*(1-q.u)),b,q.u)); let hips=seat; if (q.u>0) { const y=mix(seat.y,off.y), z0=mix(seat.z,off.z), z=unit(sub(z0,y.map(v => v*dot(z0,y)))); hips={ at:add(seat.at.map(v => v*(1-q.u)),off.at,q.u), y, z, x:cross(y,z) }; }
  L.pelvis=hips; L.chest=within(hips,frame([0,S.spine,0],q.c[0],q.c[1],q.c[2])); L.head=within(L.chest,frame([0,S.head,.01],q.look-q.c[0]*.55,-q.c[1]*.6+q.side,-q.c[2]*.5));
  const y=unit(dir(hips,q.rd)), hand={}, far=S.arm+S.fore-.006; for (const [s,k] of [['r',1],['l',-1]]) { const sh=put(L.chest,mirror(S.shoulder,k)), want=put(hips,q[s]), d=sub(want,sh), n=len(d), [el,end]=bend(sh,n>far?add(sh,d,far/n):want,S.arm,S.fore,elbow(L.chest,k,q['e'+s])); hand[s]=end; L['arm_'+s]=pointing(sh,sub(el,sh),L.chest.z); L['fore_'+s]=pointing(el,sub(end,el),L.chest.z);
    // his legs: round the horse, or hanging from his hips
    const j=put(hips,mirror(S.thigh,k)), kneeOn=put(L.body,mirror(S.knee,k)), footOn=put(L.body,mirror(S.foot,k)), long=.38, w=Math.max(q.u,q.lg), kn=add(j,unit(add(unit(sub(kneeOn,j)).map(v => v*(1-w)),dir(hips,[.18*k,-1,.22]),w)),long), ft=add(kn,unit(add(unit(sub(footOn,kn)).map(v => v*(1-w)),dir(hips,[.05*k,-1,-.12]),w)),.40);
    L['thigh_'+s]=pointing(j,sub(kn,j),hips.z); L['shin_'+s]=pointing(kn,sub(ft,kn),hips.z); L['foot_'+s]={ at:ft, x:hips.x, y:hips.y, z:hips.z }; }
  const e0=dir(hips,q.ed), e1=sub(e0,y.map(v => v*dot(e0,y))), z=len(e1)>.02?unit(e1):unit(cross(y,hips.x)); L.sword={ at:hand.r, y, z, x:cross(y,z) };
  { const f=L.fore_l, n=unit(add(add(L.chest.x.map(v => -v),L.chest.z,.45),f.y,-.1)), up=sub(L.chest.y,n.map(v => v*dot(L.chest.y,n))), sy=unit(up); L.shield={ at:add(add(f.at,f.y,.17),n,.09), z:n, y:sy, x:cross(sy,n) }; }
  // the reins, as long as it is from the bit to his left hand
  for (const [s,k] of [['r',1],['l',-1]]) { const bit=put(L.hhead,[.115*k,-.10,.30]), v=sub(q.u>.3?put(L.body,[.10*k,.36,.30]):hand.l,bit), a=pointing(bit,v,L.body.y); L['rein_'+s]={ ...a, y:v }; }
  return L; }
// The blade in metres, from his fist to its point, and the front hooves as one upright piece. These are what hits.
export function bossSticks(q) { const B=bossBones(q), b=B.sword, h=[0,1,2].map(i => (B.hoof_fr.at[i]+B.hoof_fl.at[i])/2); return { sword:[0,BODY.blade].map(y => add(b.at,b.y,y)), hoof:[add(h,[0,.35,0]),add(h,[0,-BODY.hoof,0])] }; }

// ---------- sampling ----------
const ease = x => x<=0?0:x>=1?1:x*x*(3-2*x), clamp=(x,a,b) => Math.min(b,Math.max(a,x));
// Smooth through the keys without overshooting (a monotone cubic).
function smooth(t, a, b, c, d, get) {
  const h=c.t-b.t, u=(t-b.t)/h, y0=get(b), y1=get(c), s=(y1-y0)/h, sl=(p,q,r) => { const m0=(get(q)-get(p))/(q.t-p.t), m1=(get(r)-get(q))/(r.t-q.t); return m0*m1<=0?0:2*m0*m1/(m0+m1); };
  const m0=a?sl(a,b,c):0, m1=d?sl(b,c,d):0, u2=u*u, u3=u2*u; return isFinite(s)?y0*(2*u3-3*u2+1)+h*m0*(u3-2*u2+u)+y1*(3*u2-2*u3)+h*m1*(u3-u2):y1; }
export function bossPose(clip, t) {
  const K=clip.keys, n=K.length; if (t<=K[0].t||n===1) return copy(K[0]); if (t>=K[n-1].t) return copy(K[n-1]);
  let i=1; while (K[i].t<t) i++; const a=K[i-2], b=K[i-1], c=K[i], d=K[i+1], o={}; for (const k in G) o[k]=Array.isArray(G[k])?G[k].map((_,j) => smooth(t,a,b,c,d,q => q[k][j])):smooth(t,a,b,c,d,q => q[k]);
  [o.rd,o.ed]=facing(b,c,q => smooth(t,a&&q(a),q(b),q(c),d&&q(d),x => x.v)); return o; }
// The sword turns as one piece, always the short way round.
const turnOf = k => { const y=unit(k.rd), e=k.ed.map((v,j) => v-y[j]*dot(k.ed,y)), z=len(e)>.02?unit(e):unit(cross([1,0,0],y)), x=cross(y,z), w=[1+x[0]+y[1]+z[2],1+x[0]-y[1]-z[2],1-x[0]+y[1]-z[2],1-x[0]-y[1]+z[2]], m=w.indexOf(Math.max(...w)), s=.5/Math.sqrt(w[m]), p=y[2]-z[1], q=z[0]-x[2], r=x[1]-y[0];
  return [[w[0],p,q,r],[p,w[1],x[1]+y[0],x[2]+z[0]],[q,x[1]+y[0],w[2],y[2]+z[1]],[r,x[2]+z[0],y[2]+z[1],w[3]]][m].map(v => v*s); };
const near4 = (q, to) => q.reduce((a,v,j) => a+v*to[j],0)<0?q.map(v => -v):q;
const axes = q => { const l=Math.hypot(...q), [w,x,y,z]=q.map(v => v/l); return [[2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x)],[2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)]]; };
const facing = (b, c, mix) => { const qb=turnOf(b), of=new Map(), get=k => { if (!of.has(k)) of.set(k,k===b?qb:near4(turnOf(k),qb)); return of.get(k); }; get(c); return axes([0,1,2,3].map(j => mix(k => ({ t:k.t, v:get(k)[j] })))); };
const copy = k => { const o={}; for (const c in G) o[c]=Array.isArray(k[c])?[...k[c]]:k[c]; o.rd=unit(o.rd); o.ed=unit(o.ed); return o; };
export const mixPose = (a, b, k) => { const o={}; for (const c in G) o[c]=Array.isArray(G[c])?G[c].map((_,j) => a[c][j]+(b[c][j]-a[c][j])*k):a[c]+(b[c]-a[c])*k; const qa=turnOf(a), qb=near4(turnOf(b),qa); [o.rd,o.ed]=axes(qa.map((v,j) => v+(qb[j]-v)*k)); return o; };
export const along = (go, t) => { if (t<=go[0][0]) return go[0][1]; for (let i=1;i<go.length;i++) if (t<=go[i][0]) return go[i-1][1]+(go[i][1]-go[i-1][1])*ease((t-go[i-1][0])/(go[i][0]-go[i-1][0])); return go.at(-1)[1]; };

// ---------- the gaits ----------
// By speed in metres a second: walk, trot, canter, gallop. cycle: seconds for one step with every hoof; down: for how much of it a hoof is on the floor; lift: how high it goes; at: when each comes down (front right, front left, hind right, hind left).
export const GAITS=[ { v:0, cycle:1.10, down:.70, lift:.09, at:[.75,.25,.50,0], bob:.008, rock:0, nod:3 }, { v:1.5, cycle:1.00, down:.62, lift:.11, at:[.75,.25,.50,0], bob:.012, rock:0, nod:5 }, { v:3.4, cycle:.62, down:.50, lift:.17, at:[1,.50,.50,0], bob:.040, rock:0, nod:1 },
  { v:6, cycle:.50, down:.34, lift:.22, at:[.46,.25,.20,0], bob:.055, rock:4.5, nod:6 }, { v:11.5, cycle:.40, down:.22, lift:.30, at:[.43,.22,.18,0], bob:.070, rock:7, nod:9 } ];
export const STRIDE = { cycle:.62, speed:3.4 };
const gaitAt = v => { const s=Math.abs(v), i=Math.max(1,GAITS.findIndex(g => g.v>=s)<0?GAITS.length-1:GAITS.findIndex(g => g.v>=s)), a=GAITS[i-1], b=GAITS[i], k=clamp((s-a.v)/(b.v-a.v),0,1), m=(x,y) => x+(y-x)*k; return { cycle:m(a.cycle,b.cycle), down:m(a.down,b.down), lift:m(a.lift,b.lift), bob:m(a.bob,b.bob), rock:m(a.rock,b.rock), nod:m(a.nod,b.nod), at:a.at.map((x,j) => m(x,b.at[j])) }; };
export const HOOVES=['ffr','ffl','fhr','fhl'];
export const hurry = (v, w) => Math.max(Math.abs(v),Math.abs(w)*.7); // how fast the hooves go for a speed forwards and a turn in radians a second
export const paceOf = (v, w=0) => 1/gaitAt(hurry(v,w)).cycle; // cycles a second
// Where the hooves are at this phase of a cycle, for a speed and a turn, so that a hoof on the floor doesn't slide: [[x, y, z, on the floor] for each, and how the body goes along].
export function tread(phase, v, w=0) {
  const g=gaitAt(hurry(v,w)), feet=HOOVES.map((n,k) => { const [x,,z]=G[n], u=(((phase-g.at[k])%1)+1)%1, on=u<g.down, half=g.down*g.cycle/2, at=t => [x+clamp(w*z*t,-.3,.3),z+clamp((-v-w*x)*t,-.56,.56)]; if (on) { const [a,b]=at((u/g.down-.5)*2*half); return [a,0,b,true]; }
    const s=(u-g.down)/(1-g.down), e=ease(s), [a0,b0]=at(half), [a1,b1]=at(-half); return [a0+(a1-a0)*e,g.lift*Math.sin(Math.PI*s)**.85,b0+(b1-b0)*e,false]; });
  const c=2*Math.PI*phase, leap=clamp((Math.abs(v)-4)/2,0,1), up=(1-leap)*Math.cos(2*c+.6)+leap*Math.cos(c+1.1); return { feet, up:g.bob*up, rear:g.rock*Math.sin(c+1.2), nod:g.nod*Math.sin(leap?c+1.2:2*c), sway:(1-leap)*1.5*Math.sin(c) }; }
// For whoever draws him without mounted-view.js: standing, or going at a steady trot.
export function bossWalk(phase, f, s, k) { const o=copy(G), T=tread(phase,STRIDE.speed*k*Math.sign(f||1)); HOOVES.forEach((n,i) => { o[n]=T.feet[i].slice(0,3); }); o.p[1]+=T.up*k; o.hold=[1,1]; return o; }

// ---------- attacks ----------
// Drawn as tracks, not as poses (see animations/heavy-weapon-guide.md): each part has its own keys, so that the horse starts a blow, then the rider's chest, his fist, and the point of the blade comes last.
// Tracks are lists of [time, value...]. sword: where it points [to the right of straight ahead, up] in degrees; more than 90 up is behind his head. The others are named as in a pose. after: the move this one comes out of, with its speed. over: the sword goes on over his other side, so its angles are counted from there.
const track = (K, t) => { const n=K.length; if (t<=K[0][0]||n===1) return K[0].slice(1); if (t>=K[n-1][0]) return K[n-1].slice(1); let i=1; while (K[i][0]<t) i++; const key=k => k&&{ t:k[0], k }, [a,b,c,d]=[K[i-2],K[i-1],K[i],K[i+1]].map(key); return K[0].slice(1).map((_,j) => smooth(t,a,b,c,d,q => q.k[j+1])); };
const FPS=60, points = ([side,up]) => { const a=side*R, h=up*R; return [Math.sin(a)*Math.cos(h),Math.sin(h),Math.cos(a)*Math.cos(h)]; };
const angles = v => { const y=unit(v); return [Math.atan2(y[0],y[2])/R,Math.asin(y[1])/R]; };
// The edge goes the way the blade cuts, and comes back to how he holds it at rest.
function edges(dirs, first, last) {
  const n=dirs.length-1, square=(v,y) => unit(sub(v,y.map(q => q*dot(v,y)))); let e=square(first,dirs[0]); const out=[];
  dirs.forEach((y,i) => { e=square(e,y); const go=sub(dirs[Math.min(n,i+2)],dirs[Math.max(0,i-2)]), fast=Math.min(1,len(go)/.28); if (fast>.15) { let w=square(go,y); if (dot(w,e)<0) w=w.map(q => -q); e=square(add(e,w,.35*fast),y); } out.push(e); });
  const y=dirs[n], z=out[n]; let to=square(last,y); if (dot(to,z)<0) to=to.map(q => -q); const off=Math.atan2(dot(cross(z,to),y),dot(z,to)); return out.map((v,i) => { const k=ease((i/n-.6)/.4)*off; return add(v.map(q => q*Math.cos(k)),cross(dirs[i],v),Math.sin(k)); }); }
const WAYS=['p','rear','lean','n','tl','c','look','side','r','l','er','el','ffr','ffl','fhr','fhl','hold'], flat=v => Array.isArray(v)?v:[v];
function flow(m, w) {
  const { total }=m, start=w.after, end=w.ends||G, lines={}, turn=w.over?([t,a,b]) => [t,a-180,180-b]:k => k;
  const line=(name, rest, last, fix=k => k) => { const was=start&&[...start.lines[name].filter(k => k[0]<start.chain-.001).slice(-2).map(([t,...v]) => fix([t-start.chain,...v])),fix([0,...track(start.lines[name],start.chain)])]; return lines[name]=[...(was||[[0,...rest]]),...(w[name]||[]).filter(k => k[0]<total-.01),[total,...last]]; };
  line('sword',angles(G.rd),angles(end.rd),turn); for (const k of WAYS) line(k,flat(G[k]),flat(end[k]));
  const n=Math.round(total*FPS), ts=Array.from({ length:n+1 },(_,i) => i/n*total), dirs=ts.map(t => points(track(lines.sword,t))), ed=edges(dirs,start?start.ed:G.ed,end.ed);
  return { lines, keys:ts.map((t,i) => { const q={ ...G, t:+t.toFixed(4), rd:dirs[i], ed:ed[i] }; for (const k of WAYS) { const v=track(lines[k],t); q[k]=Array.isArray(G[k])?v:v[0]; } return q; }) }; }

// hits: when each blow can land. by: with the sword or the hooves. front: also hits everyone straight ahead up to this far. arc: also everyone up to this far, between these angles to the right. go: metres travelled by time. aim: until when he still turns to the player.
// slant: he keeps the player this many degrees to the right of straight ahead, because a rider can't strike over his horse's head. chain: from here the next move of a string can start.
const hew = { name:'Sabre cut', side:'parryL', total:1.55, slant:24, aim:.42, chain:.90, hits:[{ at:.56, end:.70, by:'sword', arc:[2.75,-8,62] }], go:[[.26,0],[.62,.8]], swing:{
  sword:[[.18,30,96],[.34,34,134],[.42,33,130],[.49,29,92],[.56,25,44],[.62,24,4],[.68,27,-28],[.77,42,-50],[.90,92,-58],[1.05,128,-44],[1.24,96,8],[1.42,42,46]],
  r:[[.18,.46,.52,.10],[.35,.43,.66,-.05],[.43,.44,.66,.06],[.52,.48,.54,.32],[.60,.52,.30,.52],[.70,.56,.04,.46],[.88,.54,-.10,.16],[1.05,.52,-.04,.02],[1.28,.50,.12,.20]],
  c:[[.16,0,-18,2],[.33,-8,-30,4],[.42,-5,-26,5],[.54,13,2,9],[.66,25,22,14],[.80,27,28,16],[1.02,16,14,9],[1.30,6,-2,2]], look:[[.35,2],[.62,14],[.9,14],[1.3,5]], side:[[.30,22],[.80,26],[1.2,10]], er:[[.35,40],[.60,16],[1.0,20]], l:[[.35,-.19,.16,.28],[.66,-.13,.06,.42],[1.1,-.16,.09,.36]],
  rear:[[.22,3],[.40,5],[.60,-3],[.78,-2],[1.1,0]], p:[[.22,0,-.03,-.05],[.42,0,-.02,-.07],[.62,0,-.05,.04],[.85,0,-.03,.02],[1.2,0,0,0]], lean:[[.40,-3],[.68,5],[1.1,1]], n:[[.25,62,46,-14],[.45,66,44,-20],[.70,48,34,-16],[1.1,54,40,-4]], tl:[[.40,30,8],[.80,38,-10],[1.2,18,0]] } };
// The blade swings on behind him, over his head, and comes down on the other side of the horse's neck.
const cross2 = { name:'Cross cut', side:'parryR', total:1.55, slant:-24, aim:.40, chain:.90, hits:[{ at:.54, end:.68, by:'sword', arc:[2.75,-62,8] }], go:[[.26,0],[.60,.8]], swing:{ over:true,
  sword:[[.12,-60,214],[.25,-36,172],[.36,-29,140],[.42,-28,122],[.48,-27,88],[.54,-26,44],[.60,-25,4],[.66,-28,-26],[.76,-44,-44],[.92,-72,-44],[1.08,-62,-6],[1.30,-6,48]],
  r:[[.12,.52,.16,-.10],[.26,.44,.56,-.10],[.38,.28,.70,.04],[.48,.12,.60,.32],[.58,-.06,.34,.50],[.68,-.16,.10,.46],[.84,-.20,.00,.36],[1.06,-.02,.14,.36],[1.32,.36,.22,.30]],
  c:[[.12,8,4,4],[.30,-6,-22,0],[.40,-4,-18,-3],[.52,13,10,-9],[.64,25,30,-14],[.78,27,38,-16],[1.02,17,24,-9],[1.32,6,0,0]], look:[[.30,2],[.60,14],[.9,14],[1.3,5]], side:[[.30,-24],[.80,-30],[1.2,-8]], er:[[.30,42],[.60,24],[1.0,16]], l:[[.30,-.20,.02,.26],[.66,-.24,-.04,.18],[1.1,-.20,.06,.28]],
  rear:[[.20,3],[.38,5],[.58,-3],[.76,-2],[1.1,0]], p:[[.20,0,-.03,-.05],[.40,0,-.02,-.07],[.60,0,-.05,.04],[.85,0,-.03,.02],[1.2,0,0,0]], lean:[[.38,3],[.66,-5],[1.1,-1]], n:[[.25,62,46,12],[.45,66,44,20],[.70,48,34,16],[1.1,54,40,4]], tl:[[.40,32,-8],[.80,38,10],[1.2,18,0]] } };
// The horse rears up and brings both front hooves down.
const trample = { name:'Hooves', side:'parryL', heavy:true, slam:true, total:1.95, aim:.56, hits:[{ at:.78, end:.88, by:'hoof', front:2.75 }], go:[[.52,0],[.84,1.0]], swing:{
  rear:[[.10,-3],[.24,8],[.44,37],[.58,45],[.66,43],[.76,20],[.84,0],[.94,-6],[1.12,0]], p:[[.12,0,-.10,-.06],[.30,0,-.08,-.05],[.56,0,.03,.02],[.74,0,-.02,.08],[.86,0,-.10,.10],[1.0,0,-.06,.05],[1.3,0,0,0]],
  ffr:[[.08,.19,0,.46],[.22,.19,.20,.55],[.44,.17,1.12,.62],[.58,.17,1.38,.72],[.66,.17,1.30,.88],[.76,.17,.46,1.02],[.82,.18,0,.98],[1.0,.18,0,.86],[1.2,.19,0,.46]], ffl:[[.12,-.19,0,.46],[.27,-.19,.22,.52],[.48,-.17,1.00,.55],[.60,-.17,1.24,.62],[.68,-.17,1.20,.80],[.77,-.17,.42,.96],[.83,-.18,0,.93],[1.0,-.18,0,.82],[1.2,-.19,0,.46]], hold:[[.06,0,0],[.12,1,0],[.98,1,0],[1.10,0,0]],
  n:[[.14,40,58,0],[.40,68,34,0],[.60,70,26,0],[.80,34,30,0],[.96,38,46,0],[1.3,54,40,0]], tl:[[.45,48,0],[.80,60,0],[1.2,18,0]],
  c:[[.18,2,0,0],[.44,22,4,2],[.62,26,6,2],[.80,6,2,0],[.92,24,-4,0],[1.10,14,-6,0],[1.4,5,-6,0]], look:[[.44,12],[.66,18],[.92,14],[1.3,5]], sword:[[.22,40,36],[.46,66,34],[.64,74,38],[.80,60,62],[.94,48,22],[1.12,40,30],[1.45,28,50]], r:[[.22,.50,.22,.22],[.46,.60,.34,.10],[.64,.62,.40,.08],[.82,.56,.46,.14],[.96,.54,.14,.24],[1.4,.48,.20,.27]], l:[[.24,-.13,.10,.40],[.56,-.09,.16,.46],[.92,-.14,.04,.40]], er:[[.5,30],[1.0,20]] } };
// THE CHARGE. Can't be blocked or parried. The horse rears, the blade goes up and comes down level, and they ride straight through whoever is in the way. How far and how fast is up to the rules (mounted.js), so from `run` on this pose only holds, and the gallop is added to it.
const RUNS={ n:[34,24,0], tl:[62,0], c:[34,14,4], look:-6, r:[.47,.05,.44], er:22, l:[-.12,.14,.46], p:[0,-.04,0] };
const ridedown = { name:'Ride down', side:'parryL', heavy:true, total:6, aim:.92, alarm:1.02, run:.96, hits:[{ at:.96, end:5.9, by:'sword' }], go:[[0,0]], swing:{ ends:{ ...G, ...RUNS, rd:points([5,-11]), ed:[0,-1,0] },
  rear:[[.12,-4],[.28,4],[.50,28],[.64,33],[.76,29],[.90,6],[.98,0]], p:[[.16,0,-.10,-.10],[.40,0,-.06,-.08],[.64,0,.02,-.03],[.90,0,-.10,.02],[1.1,0,-.04,0]],
  ffr:[[.10,.19,0,.46],[.26,.19,.24,.56],[.50,.17,.98,.72],[.64,.17,1.10,.80],[.78,.17,.92,.92],[.92,.18,.10,.86],[1.02,.19,0,.6]], ffl:[[.16,-.19,0,.46],[.32,-.19,.22,.54],[.54,-.17,.84,.64],[.66,-.17,.98,.70],[.80,-.17,.78,.80],[.94,-.18,.08,.74],[1.02,-.19,0,.5]], hold:[[.08,0,0],[.14,1,0],[.92,1,0],[1.02,0,0]],
  n:[[.16,44,56,0],[.46,72,30,-6],[.66,74,22,-8],[.92,44,30,0],[1.1,34,24,0]], tl:[[.45,44,0],[1.0,62,0]], c:[[.18,0,-6,0],[.48,12,-10,2],[.66,14,-10,2],[.90,28,8,4],[1.05,34,14,4]], look:[[.5,4],[1.0,-6]],
  sword:[[.16,24,70],[.40,16,92],[.62,12,97],[.74,10,90],[.86,7,38],[.96,5,-6],[1.06,5,-11]], r:[[.18,.44,.40,.22],[.42,.36,.82,.10],[.62,.35,.88,.08],[.76,.38,.78,.16],[.90,.45,.24,.42],[1.02,.47,.05,.44]], l:[[.4,-.12,.12,.38],[1.0,-.12,.14,.46]], er:[[.5,20],[1.0,22]] } };
export const HITS={ hew:[12,12], cross:[12,12], trample:[18,18], ridedown:[27,24] }; // damage and posture, set by mounted.js from the Knight's

export const MOUNTED_MOVES={}; { const ready={};
  for (const [k,{ swing, ...m }] of Object.entries({ hew, cross:cross2, trample, ridedown })) { const from={ cross:'hew', trample:'cross' }[k]; if (from) { const w=ready[from]; swing.after={ lines:w.lines, chain:w.chain, ed:bossPose(w,w.chain).ed }; }
    if (k==='ridedown') swing.total=1.1; const f=flow({ ...m, total:swing.total||m.total },swing); ready[k]={ ...f, chain:m.chain }; const [damage,posture]=HITS[k]; MOUNTED_MOVES[k]={ ...m, id:k, damage, posture, keys:f.keys, turns:0, hits:m.hits.map(h => ({ damage, posture, heavy:!!m.heavy, side:m.side, tall:1.9, ...h })) }; } }
export const MOUNTED_UNPARRYABLE=['ridedown'];

const fill = m => { let last={ ...G }; for (const k of m.keys) { for (const c in G) if (!(c in k)) k[c]=last[c]; last=k; } return m; }, all=[1,1];
// The horse has gone down on its knees, the rider hangs forward on its neck.
const DOWN = { hold:all, rear:-15, p:[0,-.20,.02], ffr:[.20,.02,.30], ffl:[-.20,.02,.36], fhr:[.21,0,-.50], fhl:[-.21,0,-.62], n:[8,52,0], tl:[4,0], c:[40,6,14], look:20, r:[.52,-.14,.24], rd:[.42,-.84,.34], ed:[0,.38,.92], l:[-.06,-.02,.46] };
// How someone behind them has them, from the moment the critical strike can't be stopped until it lands: the horse throws up its head, the rider arches, and neither turns round. IN: while the weapon is in.
const CAUGHT = { n:[78,14,0], tl:[40,0], c:[-14,-6,0], look:-18, p:[0,-.05,.03], rear:3, r:[.60,.34,.10], rd:[.62,.66,-.42], l:[-.24,.20,.24] };
const IN = [{ t:0, ...G, ...CAUGHT }, { t:.10, c:[-26,-8,0], look:-28, rear:7, p:[0,-.09,.08], n:[84,4,0], hold:[0,0] }, { t:.35, c:[-22,-6,2], look:-22, rear:6, p:[0,-.08,.08] }];
// The horse lies down with its legs under it, or on its side.
const LIES = { hold:all, rear:0, p:[0,-.66,0], ffr:[.24,.03,.42], ffl:[-.24,.03,.36], fhr:[.27,.03,-.34], fhl:[-.27,.03,-.40], n:[-10,20,10], tl:[2,14] }, SIDE = { hold:all, rear:0, lean:78, p:[.10,-.62,0], ffr:[.96,.16,.62], ffl:[.98,.50,.40], fhr:[1.02,.16,-.48], fhl:[1.02,.50,-.72], n:[8,30,0], tl:[4,-20] };
const GONE = { rd:[.90,-.10,.42], ed:[-.1,0,1] };
export const MOUNTED_CLIPS = Object.fromEntries(Object.entries({
  guard:{ total:1, keys:[{ t:0, ...G }] },
  // a parry throws the sword arm back, and the horse shies
  recoil:{ total:.85, keys:[{ t:0, ...G }, { t:.10, c:[-14,-30,6], look:-10, r:[.70,.54,-.06], rd:[.66,.62,-.42], ed:[0,.5,.86], rear:6, p:[0,-.04,-.06], n:[76,16,12], tl:[34,0], l:[-.18,.16,.28] }, { t:.26, c:[-18,-38,8], r:[.70,.50,-.20], rd:[.74,.42,-.52], rear:9, p:[0,-.05,-.10], n:[82,12,16] }, { t:.52, c:[-6,-20,3], look:-2, r:[.60,.32,.06], rd:[.52,.70,-.10], rear:2, p:[0,-.03,-.04], n:[62,34,6] }, { t:.85, ...G }] },
  stagger:{ total:2.4, keys:[{ t:0, ...G, c:[-12,-14,4], n:[78,14,0], rear:5 }, { t:.16, hold:[.6,.6], rear:2, p:[0,-.08,0], ffr:[.20,.12,.40], ffl:[-.20,.02,.46], c:[4,-6,8], n:[50,30,8] }, { t:.42, ...DOWN }, { t:.90, c:[44,4,18], n:[2,56,-8], look:24 }, { t:1.40, c:[40,8,12], n:[10,50,8], look:18 }, { t:1.85, ...DOWN, c:[42,4,16], n:[4,54,0] }, { t:2.12, rear:-5, p:[0,-.08,0], ffr:[.19,.10,.48], ffl:[-.19,0,.48], c:[18,-2,4], n:[44,40,0], r:[.50,.10,.26], rd:[.32,.40,.80] }, { t:2.4, ...G }] },
  // struck on its knees: hauled forwards over the horse's neck, then flung back as the weapon tears free, and the horse scrambles up under him
  struck:{ total:1.5, keys:[{ t:0, ...DOWN, look:20 }, { t:.07, c:[32,4,8], look:4 }, { t:.20, c:[46,8,12], look:-8, p:[0,-.21,.05], l:[-.20,.02,.52] }, { t:.35, c:[54,10,12], look:-12, p:[0,-.21,.08], n:[4,40,0] }, { t:.50, c:[4,-14,8], look:-24, rear:-2, p:[0,-.16,.0], ffr:[.20,.10,.50], ffl:[-.20,.02,.52], n:[56,16,-10], r:[.70,.36,.06], rd:[.80,.30,-.50], ed:[0,.6,.8], l:[-.44,.44,.18] },
    { t:.72, c:[-30,-22,10], look:-20, rear:20, p:[0,-.04,-.06], ffr:[.18,.62,.66], ffl:[-.18,.46,.58], n:[80,6,-14], r:[.78,.46,-.12], l:[-.52,.56,.10], tl:[50,0] }, { t:.94, c:[-18,-14,6], look:-10, rear:4, p:[0,-.08,-.04], ffr:[.19,.04,.56], ffl:[-.19,0,.50], n:[68,24,-4], l:[-.36,.34,.24] }, { t:1.10, hold:[.7,.5], rear:0, ffr:[.19,0,.50], fhr:[.19,0,-.56], fhl:[-.19,0,-.56] }, { t:1.5, ...G }] },
  seized:{ total:.85, keys:[{ t:0, ...G }, { t:.12, ...CAUGHT }, { t:.85, ...CAUGHT }] },
  // struck from behind: the horse bucks and kicks out behind it, the rider is thrown on to its neck, and they bolt a few steps forwards. go: how far
  pierced:{ total:1.5, go:[[.36,0],[.95,1.5]], keys:[...IN, { t:.42, hold:[0,1], fhr:[.19,.05,-.50], fhl:[-.19,.05,-.50] }, { t:.56, rear:-24, p:[0,.14,.04], c:[30,2,4], look:-4, n:[6,44,0], tl:[80,0], fhr:[.20,.86,-1.06], fhl:[-.20,.80,-1.00], r:[.62,.44,.24], rd:[.80,.50,.20], l:[-.08,.10,.50] }, { t:.68, rear:-27, p:[0,.17,.04], c:[52,4,6], look:-16, n:[0,50,0], fhr:[.20,1.04,-1.34], fhl:[-.20,.98,-1.30], r:[.60,.24,.34], l:[-.04,.02,.54] }, { t:.88, rear:-6, p:[0,-.02,.02], c:[46,2,2], fhr:[.19,.16,-.70], fhl:[-.19,.10,-.66], n:[30,44,0], tl:[40,0] }, { t:.98, hold:[0,1], rear:0, p:[0,-.06,0], fhr:[.19,0,-.58], fhl:[-.19,0,-.58] }, { t:1.10, hold:[0,0], c:[26,0,0], look:2, n:[48,40,0] }, { t:1.5, ...G }] },
  // struck dead from behind: he drops backwards off the horse's right side, clear of whoever struck him, and the horse sinks down
  felled:{ total:2.4, keys:[...IN, { t:.50, hold:[0,0], c:[-34,-6,6], look:-26, r:[.66,.30,-.10], rd:[.86,.1,-.5], l:[-.56,.46,.02], u:0, up:[.04,1.42,-.34], ur:[-30,0,0] }, { t:.72, u:.75, up:[.46,1.32,-.62], ur:[-56,0,24], c:[-20,0,4], lg:.6, r:[.50,.70,.10], l:[-.52,.70,.06], n:[70,20,8] }, { t:.96, u:1, up:[.94,.62,-1.02], ur:[-86,0,16], c:[-8,0,0], look:0, r:[.62,.46,.02], rd:[.70,.70,.1], l:[-.62,.40,.02], hold:[.3,.3], n:[60,30,0] }, { t:1.08, up:[1.05,.18,-1.10], ur:[-88,0,6], c:[0,0,0], ...GONE, hold:[1,1], p:[0,-.14,0], ffr:[.20,.02,.38], ffl:[-.20,.02,.36], n:[40,40,0] }, { t:1.18, up:[1.07,.23,-1.12] }, { t:1.30, up:[1.08,.18,-1.13], rear:-10, p:[0,-.42,0], n:[24,50,0] }, { t:1.72, ...LIES, n:[16,40,6] }, { t:2.4, ...LIES }] },
  // struck dead on its knees: he slides out of the saddle to the right, and the horse rolls over to the other side
  slain:{ total:2.3, keys:[{ t:0, ...DOWN, look:20 }, { t:.07, c:[32,4,8], look:4 }, { t:.20, c:[46,8,12], look:-8, p:[0,-.21,.05] }, { t:.35, c:[54,10,12], look:-12, p:[0,-.21,.08], n:[4,40,0], up:[.10,1.24,.02], ur:[10,0,10] }, { t:.52, c:[8,-10,20], look:-14, r:[.68,.20,.10], rd:[.86,-.30,.30], ed:[0,.3,.95], l:[-.40,.36,.24], n:[42,20,-14], p:[0,-.16,0] }, { t:.78, c:[14,0,24], u:.4, up:[.52,1.12,-.04], ur:[6,0,48], lg:.4, look:10, n:[20,40,-6], p:[0,-.24,0] }, { t:1.02, u:1, up:[.98,.52,-.06], ur:[10,0,86], c:[6,0,4], r:[.40,.66,.20], rd:[.3,.9,.3], l:[-.30,.60,.30], rear:-8, p:[0,-.40,0], lean:-14 }, { t:1.14, up:[1.10,.19,-.08], ur:[4,0,92], c:[4,0,-4] }, { t:1.24, up:[1.12,.24,-.08] }, { t:1.36, up:[1.13,.19,-.08], hold:all, rear:0, lean:-46, p:[-.10,-.56,0], ffr:[-.70,.40,.44], ffl:[-.62,.06,.56], fhr:[-.74,.40,-.62], fhl:[-.70,.06,-.46], n:[20,34,-8] },
    { t:1.60, lean:-80, p:[-.12,-.64,0], ffr:[-1.02,.52,.42], ffl:[-1.00,.16,.62], fhr:[-1.06,.52,-.72], fhl:[-1.06,.16,-.48], n:[14,36,0], tl:[4,20] }, { t:1.72, lean:-74, p:[-.12,-.61,0] }, { t:1.86, lean:-79, p:[-.12,-.64,0] }, { t:2.3 }] },
  ignite:{ total:.2, burst:.1, keys:[{ t:0, ...G }] }, // no second phase
  // the end of a charge: the horse sits back on its haunches, with all four hooves sliding
  halt:{ total:1.05, keys:[{ t:0, ...G, ...RUNS, rd:points([5,-11]), ed:[0,-1,0], hold:[0,0] }, { t:.16, hold:[1,1], ffr:[.20,.02,.74], ffl:[-.20,0,.66], fhr:[.21,0,-.22], fhl:[-.21,0,-.30], rear:7, p:[0,-.12,-.04], n:[70,18,0], tl:[50,0], c:[6,6,6], look:0, r:[.58,.10,.30], rd:[.44,-.30,.84], l:[-.16,.16,.22] }, { t:.42, rear:12, p:[0,-.19,-.06], ffr:[.20,0,.80], ffl:[-.20,0,.72], fhr:[.22,0,-.14], fhl:[-.22,0,-.24], n:[80,14,-10], c:[-16,-10,6], look:-4, r:[.66,.12,.04], rd:[.86,.10,-.30], ed:[0,.3,.95], l:[-.17,.20,.16] }, { t:.70, rear:6, p:[0,-.10,-.02], n:[70,30,-6], c:[-8,-10,3], r:[.58,.18,.16], rd:[.60,.66,.10] }, { t:.86, hold:[0,0], rear:0, p:[0,-.02,0], ffr:[.19,0,.46], ffl:[-.19,0,.46], fhr:[.19,0,-.56], fhl:[-.19,0,-.56] }, { t:1.05, ...G }] },
  // beaten: the sword sinks, he tips out of the saddle to the left, and the horse lies down beside him and hangs its head
  defeat:{ total:2.6, keys:[{ t:0, ...G }, { t:.20, c:[-18,-14,-4], look:-16, r:[.66,.40,.02], rd:[.76,.56,-.3], ed:[0,.4,.9], l:[-.40,.40,.16], n:[78,12,0], rear:6, tl:[40,0] }, { t:.55, c:[24,4,-12], look:24, r:[.48,-.10,.26], rd:[.40,-.86,.3], ed:[0,.3,.95], l:[-.24,.06,.36], n:[46,36,0], rear:0, up:[-.10,1.40,0], ur:[6,0,-14] }, { t:.90, u:.3, up:[-.44,1.26,.02], ur:[8,0,-46], c:[20,2,-18], lg:.3 }, { t:1.20, u:1, up:[-.96,.60,.04], ur:[6,0,-86], c:[8,0,-4], r:[.28,.62,.32], rd:[.2,.9,.4], l:[-.40,.60,.20], lg:1, hold:[0,0] }, { t:1.32, up:[-1.06,.19,.04], ur:[4,0,-92], c:[4,0,4], look:4 }, { t:1.42, up:[-1.08,.24,.04], hold:[1,1], ffr:[.20,.02,.40], ffl:[-.20,.02,.38], n:[30,46,-14] }, { t:1.54, up:[-1.09,.19,.04], rear:-9, p:[0,-.28,0], n:[14,52,-20] }, { t:2.05, ...LIES, n:[12,44,-26] }, { t:2.6, ...LIES, n:[-12,24,-24] }] },
  // he has won: the horse rears and he holds the sword up to the sky
  victory:{ total:1.7, keys:[{ t:0, ...G }, { t:.22, hold:[1,0], rear:4, p:[0,-.09,-.06], ffr:[.19,.16,.54], ffl:[-.19,.06,.50], n:[52,46,0], c:[8,-6,0], r:[.46,.44,.20], rd:[.20,.96,.20] }, { t:.60, rear:36, p:[0,.0,0], ffr:[.17,1.10,.66], ffl:[-.17,.92,.60], n:[72,22,0], tl:[50,0], c:[14,-4,0], look:-8, r:[.36,.88,.08], rd:[.05,1,.02], ed:[0,0,1] }, { t:.84, rear:40, ffr:[.17,1.26,.80], ffl:[-.17,.94,.58] }, { t:1.0, rear:38, ffr:[.17,1.04,.66], ffl:[-.17,1.14,.74] }, { t:1.26, rear:6, p:[0,-.08,.03], ffr:[.18,.10,.66], ffl:[-.18,.06,.60], n:[48,36,0], c:[10,-4,0] }, { t:1.36, rear:-2, ffr:[.19,0,.58], ffl:[-.19,0,.54] }, { t:1.5, hold:[0,0], rear:0, p:[0,0,0], ffr:[.19,0,.46], ffl:[-.19,0,.46] }, { t:1.7, n:[62,34,0], look:-4 }] },
}).map(([k,m]) => [k,fill(m)]));
