// How a weapon may be held, for everybody: players, small enemies (solve in pose.js) and big ones (arm, heaved, shafted and hilted in large-body.js). One record, so that a rule about hands is written once and reaches the whole game.
// Asked for by Clarence, 31 Dec 2026 (steps 2c-2 and 2c-3 of the plan for weapon handling). The rules are switched on one after the other, each after Clarence has seen its clips; with `on:false` a rule changes nothing.
// No rule ever changes when a weapon hits. Where it travels, and on how long an arm, they may change, in the blow too (Clarence, 2 Jan 2027: "Yes, lower the blows too"); only the rule for the neck rests while a blow lands (ledAt below).
// Lengths are shares of somebody's own arm, from the shoulder to the fist, so that they fit a Peasant and a Shogun alike. How the hands go in a player's swings, how far apart they are and how a weapon is held at rest is in its class (weapon-classes.js).
export const HANDLING={
  neck:{ on:true, near:.40, soft:.12 }, // no hand on a weapon comes nearer to the base of the neck than this; from soft further out it is already led round, so that it never jumps
  arm:{ on:true, most:.97 }, // no arm is straighter than this
  level:{ on:true, by:.50, from:-.45, blow:-.90, to:.80, flat:[.40,.80], arms:.93 }, // a weapon that lies level is swung in front of the waist or the middle of the body, not of the neck: see lowered. In shares of the way from the hip joints to the base of the neck. arms: and on arms as straight as this while it strikes
  line:{ on:true, past:25, down:[.05,.40] }, // at the end of a chop the weapon is no further round than the arms: both make one straight line, see lined
  body:{ on:true, soft:.15 }, // no hand and no weapon goes through the own trunk or head, see freed
  hand:{ on:true } }; // the fist is straight in line with its forearm, see rolled

const LEN=v => Math.hypot(...v);
// How far from the base of the neck a fist has to stay that is drawn at v, in the measure of `long`, his arm. 0 while the rule is off.
// It grows gently out of the distance that is drawn, and depends on the pose alone: so the same pose always gives the same hands, online too, and no fist jumps.
export function room(v, neck, long, rule=HANDLING.neck) {
  if (!rule.on) return 0; const n=LEN(v.map((x,i) => x-neck[i])), a=rule.near*long, b=a+rule.soft*long; return n>=b?b:a+(b-a)*(n/b)**(b/(b-a)); }
// The same for a hand that holds on only partly, on from 0 to 1, while it lets go or takes hold again: a hand that holds nothing may go where it likes, to a flask or to its own chin, and must not drag the weapon about.
export function counted(v, neck, long, on) { const far=room(v,neck,long), n=LEN(v.map((x,i) => x-neck[i])); return far>n?n+(far-n)*on:far*on; }
// A fist led out of the neck's zone, straight away from the neck, until it is so far from it. Gives back v itself if it is far enough away.
export function away(v, neck, far) { const d=v.map((x,i) => x-neck[i]), n=LEN(d); if (n>=far) return v; const k=n>1e-6?d.map(x => x/n):[0,0,1]; return neck.map((x,i) => x+k[i]*far); }
// Both for one fist on its own. led: how much of the rule counts now, see ledAt.
export function clear(v, neck, long, led=1, rule=HANDLING.neck) { if (!rule.on||led<=0) return v; const to=away(v,neck,room(v,neck,long,rule)); return to===v?v:v.map((x,i) => x+(to[i]-x)*led); }
// How much the rules count at time t of a clip: 1, and 0 while a blow lands, for the rule for the neck; the rule for level blows counts the other way round, most while it lands. From EASE seconds before a blow the weapon glides back to where it is drawn, and as long after it
// away again. Every pose out of a clip carries it as `led`; one without it goes by the rules in full. A blow is hit to end, one of hits, or the moment a weapon is let go of; after a critical strike the weapon stays in the body until free.
const EASE=.14;
export function ledAt(clip, t) { let k=1; const blow=(a, b) => { const x=Math.max(0,a-t,t-b)/EASE; if (x<1) k=Math.min(k,x*x*(3-2*x)); };
  if (clip.hits) for (const h of clip.hits) blow(h.at,h.end??h.at); else if (clip.hit!=null) blow(clip.hit,Math.max(clip.end??0,clip.free??0,clip.hit)); if (clip.release!=null) blow(clip.release,clip.release); return k; }
// Whether the rule for level blows counts in a clip, 1 or 0: not for a throw, a spell or a critical strike, which go to a place of their own.
export const lowOf=clip => clip.release!=null||clip.critical||clip.jump||clip.hits?.length&&clip.hits.every(h => h.by==='none')?0:1;
// Whether his right hand only holds its sword still while the left one strikes, for whoever has one in each.
export const restsOf=clip => !!clip.hits?.length&&clip.hits.every(h => h.by==='l');
// Between two poses.
export const ledOf=(a, b, k) => { const x=a.led??1; return x+((b.led??1)-x)*k; };
// How far an arm of this length may reach. far: where it ends without the rule.
export const stretch=(long, far, rule=HANDLING.arm) => rule.on?Math.min(far,long*rule.most):far;
// How far down the hands go with a weapon that lies level (Clarence, 1 Jan 2027: swings at "waist level" or "mid torso", "not neck height"). under: how far the middle between the hands is under the base of the neck, long: from the hip joints to there, up: how much the weapon points up or down, -1 to 1. high: how far they are over the floor, for whoever lies or kneels there.
// At the height of the neck it is most; low hands stay where they are, and so do hands over the head, where a weapon is drawn back. Higher hands always stay higher, so nothing jumps or turns back. Counts in the blow too.
export const soft=x => x<=0?0:x>=1?1:x*x*(3-2*x);
// blow: 1 while it strikes, 0 long before and after: in the blow itself hands beside the face come down too, outside it they may be up there to draw back.
export const flat=(up, rule=HANDLING.level) => rule.on?1-soft((Math.abs(up)-rule.flat[0])/(rule.flat[1]-rule.flat[0])):0; // how level a weapon lies, 0 to 1
export function lowered(under, long, up, blow, high, rule=HANDLING.level) { if (!rule.on) return 0; const x=under/long; return soft((high/long-.3)/.9)*rule.by*long*(x<0?soft(1-x/(rule.from+(rule.blow-rule.from)*blow)):1-soft(x/rule.to))*flat(up,rule); }
// How far a fist is turned on a handle, in radians, so that its back is in line with the forearm instead of bent back at the wrist. a, b: how much the arm goes the way the edge points, and square to it. An arm that goes along the handle says nothing about it, and one that goes the other way than the edge can't be followed all the way round.
export function rolled(a, b, rule=HANDLING.hand) { if (!rule.on) return 0; const r=Math.atan2(b,a), n=Math.hypot(a,b); return r*soft(n/.35)*(1-soft((Math.abs(r)-2.4)/.7)); }
// Where an elbow points, for everybody: down, a little back and outwards, seen from the chest as [outwards, up, ahead], for an arm in the direction v of the same kind. It is carried along from the arm held out to the front, so that it never snaps round.
const dot=(a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], carry=(n, a, v) => { const k=dot(n,v)/Math.max(.02,1+dot(a,v)); return n.map((x,i) => x-(a[i]+v[i])*k); };
// It is carried along from an arm held out low in front and to the side. So the one direction in which it can't be told is the opposite one, behind the head on the other side, where no hand ever goes; straight back, where a spear is drawn, it stays calm.
const FRONT=[0,-.2873,.9578], SIDE=(v => v.map(x => x/Math.hypot(...v)))([.60,-.50,.62]), DOWN=carry([.53,-.81,-.243],FRONT,SIDE);
export const hang=v => carry(DOWN,SIDE,v);
// The end of a chop (Clarence, 2 Jan 2027: "the weapon should be an extension of the characters hand", "the arms and club follow the same straight line instead of the club pointing further down than the forearm"). A wrist can hold a weapon back behind the arm, but hardly tip it on past the arm.
// So where a chop is drawn with the weapon pointing further down than the arms, the arms come down to it: long arms and the weapon in one line, with its head as high over the floor as it was drawn. All points are [sideways, up, ahead].
// at: where the arms begin, between the shoulders, or the one shoulder for a weapon in one hand. arm: how long they are there. fist: the middle between the fists, dir, edge: where the weapon points and its edge, tip: how far its head is from there.
// Gives back [how far the fists move, where the weapon points], or null where there is nothing to do. It depends on the pose alone, and grows gently from nothing with how far the weapon is past the arms.
export function lined(at, arm, fist, dir, edge, tip, rule=HANDLING.line) {
  if (!rule.on) return null; const y=fist.map((v,i) => v-at[i]), n=LEN(y)||1, past=Math.atan2(-dot(y,edge)/n,dot(y,dir)/n)*180/Math.PI, k=soft(past/rule.past)*(1-soft((past-110)/50))*soft((-dir[1]-rule.down[0])/(rule.down[1]-rule.down[0]))*soft((-edge[1]-.2)/.4); if (k<=0) return null;
  const flat=Math.hypot(dir[0],dir[2]); if (flat<.15) return null; const head=fist[1]+dir[1]*tip, sin=Math.max(-.2,Math.min(.95,(at[1]-head)/(arm+tip))), cos=Math.sqrt(1-sin*sin), to=[dir[0]/flat*cos,-sin,dir[2]/flat*cos];
  const d=dir.map((v,i) => v+(to[i]-v)*k), l=LEN(d); return [fist.map((v,i) => (at[i]+to[i]*arm-v)*k),d.map(v => v/l)]; }
// ---------- the own body ----------
// What no hand and no weapon goes through: a trunk from the hips to the neck, `thick` round its middle, and a head, a ball. Sizes of the players' model, in the centimetres of pose.js.
export const BODY_SMALL={ trunk:13, head:17 };
// The same for somebody big, out of his sizes S and his skeleton L (js/definitions/large-body.js).
export const bodyOf=(S, L) => { const w=S.shoulder[0], r=w*.62; return { trunk:[L.pelvis.at,L.head.at], ball:L.head.at.map((v,i) => v+L.head.y[i]*r*1.05), thick:w*.62, round:r }; };
// How far somebody has to hold his weapon further away, so that neither his fists nor the weapon go through his own body (Clarence, 2 Jan 2027: "the spear/hands clip through the model", for "all weapons, attacks and characters"). fists: the hands on it, lines: the weapon from end to end, as [from, to], limbs: forearms, as functions of how far all is moved. body: as above. front: which way his chest points, for something that lies right through his middle.
// The whole weapon moves with its hands, by as much as the deepest of them needs, always the nearest way out; from a little outside it is already led round, so that nothing jumps. It gives back null where there is nothing to do.
export function freed(fists, lines, body, front, limbs=[], rule=HANDLING.body) {
  if (!rule.on) return null; const by=[0,0,0], moved=v => v.map((x,i) => x+by[i]), sub=(a,b) => a.map((x,i) => x-b[i]), [A,B]=body.trunk, axis=sub(B,A), long=dot(axis,axis), clampd=x => Math.max(0,Math.min(1,x));
  const out=(d, far) => { const n=LEN(d), edge=far*(1+rule.soft); if (n>=edge) return 0; const need=n<far*(1-rule.soft)?far-n:(edge-n)**2/(4*rule.soft*far), w=d.map((x,i) => x+front[i]*far*1), l=LEN(w)||1; for (let i=0;i<3;i++) by[i]+=w[i]/l*need; return need; };
  // Between the nearest points of a line and the trunk, and a line and the head.
  const nearest=(p, q) => { const u=sub(q,p), w=sub(p,A), a=dot(u,u)||1e-9, b=dot(u,axis), d=dot(u,w), e=dot(axis,w), D=a*long-b*b; let s=D>1e-9?clampd((b*e-long*d)/D):.5, t=clampd((b*s+e)/long); s=clampd((b*t-d)/a); return sub(p.map((x,i) => x+u[i]*s),A.map((x,i) => x+axis[i]*t)); };
  const head=(p, q) => { const u=sub(q,p), s=clampd(dot(sub(body.ball,p),u)/(dot(u,u)||1e-9)); return sub(p.map((x,i) => x+u[i]*s),body.ball); };
  for (let i=0;i<10;i++) { let went=0; for (const f of fists) { const v=moved(f); went+=out(nearest(v,v),body.thick)+out(sub(v,body.ball),body.round); } for (const [p,q] of lines) { went+=out(nearest(moved(p),moved(q)),body.thick*.9)+out(head(moved(p),moved(q)),body.round); }
    for (const limb of limbs) { const [p,q]=limb(by); went+=out(nearest(p,q),body.thick*.8); } if (went<body.thick*.01) break; }
  return LEN(by)>0?by:null; }
