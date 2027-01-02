// Turns a sampled pose from moves.js into one matrix per bone for the real fighter models.
// A port of solve() in the character build script, so both must agree. It works in the models' own space:
// centimetres divided by SC, z up, facing -y, left is +x.
import { Vector3 as V, Matrix4 as M } from 'three';
import { PIVOT } from './moves.js';
import { HANDLING, counted, away, stretch, ledOf, lowered, flat, lined, rolled, hang, freed, BODY_SMALL, soft } from './handling.js';
export const SC = 1.06;
const D2 = Math.PI/180, P = (l,f,u) => new V(l,-f,u), cm = 100/SC;
const S = Math.sin(48*D2), C = Math.cos(48*D2), UP = 29, FO = 27, HA = 13;
const J = { pelvis:P(0,0,70), spine_01:P(0,0,76), spine_02:P(0,0,84), spine_03:P(0,0,92), spine_04:P(0,0,100), spine_05:P(0,0,107), neck_01:P(0,0,118), neck_02:P(0,0,121), head:P(0,0,124) };
for (const [s,k] of [['l',1],['r',-1]]) { const sh=P(21*k,0,113), d=new V(S*k,0,-C), at=n => sh.clone().addScaledVector(d,n);
  Object.assign(J,{ ['clavicle_'+s]:P(5*k,0,114), ['upperarm_'+s]:sh, ['lowerarm_'+s]:at(UP), ['hand_'+s]:at(UP+FO), ['end_'+s]:at(UP+FO+HA), ['thigh_'+s]:P(10*k,0,66), ['calf_'+s]:P(11*k,1,38), ['foot_'+s]:P(12*k,0,11) }); }
J.weapon_r = J.hand_r.clone().add(new V(-S,0,-C).multiplyScalar(8));
export const NECK = J.neck_01.clone().multiplyScalar(SC).toArray(); // the base of the neck in the resting model (real centimetres), for the test of the hands
export const WRIST = J.hand_r.clone().multiplyScalar(SC).toArray(); // the same for the right wrist
const HC = P(0,1,142), FW = P(0,1,0), ZU = new V(0,0,1);
const sub = (a,b) => a.clone().sub(b), add = (a,b) => a.clone().add(b), dirTo = (a,b) => sub(b,a).normalize();
const flatTo = (a,n) => a.clone().addScaledVector(n,-a.dot(n)).normalize(); // a without its part along n
const basis = (x,y) => { x=x.clone().normalize(); y=flatTo(y,x); return new M().makeBasis(x,y,x.clone().cross(y)); };
const rot = (a0,b0,a1,b1) => basis(a1,b1).multiply(basis(a0,b0).transpose());
// A weapon on somebody's back, while both hands are busy: a sword with the hilt over the right shoulder, anything longer with its head up.
const BACK = (across,up,at) => basis(across,up).setPosition(at), STOWED = { sword:BACK(P(.87,0,.5),P(.5,0,-.87),P(-16,-20,124)), long:BACK(P(.94,0,.34),P(-.34,0,.94),P(9,-20,84)) };
export const stowed = (B,w) => B.spine_05.clone().multiply(w==='sword'?STOWED.sword:STOWED.long);
const rigid = (R,src,dst) => R.clone().setPosition(dst.clone().sub(src.clone().applyMatrix4(R)));
const Rz = a => new M().makeRotationZ(a*D2), Rx = a => new M().makeRotationX(a*D2), zx = (z,x) => Rz(z).multiply(Rx(x));
const at = (m,v) => v.clone().applyMatrix4(m);
const ik = (a,t,l1,l2,pole,most=Infinity) => { const d=sub(t,a), L=Math.min(Math.max(d.length(),Math.abs(l1-l2)+.5),l1+l2-.05,most); d.normalize();
  const x=(l1*l1-l2*l2+L*L)/(2*L), h=Math.sqrt(Math.max(l1*l1-x*x,0)), n=flatTo(pole,d); return [a.clone().addScaledVector(d,x).addScaledVector(n,h), a.clone().addScaledVector(d,L)]; };
const NT = J.neck_01.z-J.thigh_r.z; // from the hip joints to the base of the neck
// Where an elbow points, by the rule in handling.js, for an arm that goes in direction y from the shoulder. k: 1 for the left one.
const elbowOf = (chest,k,y) => { const e=chest.elements, on=i => y.x*e[i]+y.y*e[i+1]+y.z*e[i+2], m=hang([on(0)*k,on(8),-on(4)]); return turnRaw(chest,new V(m[0]*k,-m[2],m[1])); };
// Where the knuckles point on a handle along D whose edge points to E, for an arm that goes in direction y: as far round the handle as the forearm asks, see rolled.
const straight = (E,D,y) => { const X=D.clone().cross(E), a=y.dot(E), b=y.dot(X), r=rolled(a,b); return E.clone().multiplyScalar(Math.cos(r)).addScaledVector(X,Math.sin(r)); };
const W = v => new V(-v[0]*cm, -v[2]*cm, v[1]*cm); // [right, up, forward] in metres

// q must have its forward travel taken out (root 0). gaze: how far the head alone is turned, in degrees. With ld and le, the left hand holds a weapon of its own at l, pointing along ld with its edge to le, and B.w2 is where that is; both elbows then stay close to the body. turns: extra { crest, tail } degrees.
export function solve(q, turns={}) {
  const B={}, c=q.c, yaw=c[1]*.45+(q.hy||0), twist=c[1]-yaw, lean=c[0], lying=q.go?0:Math.min(1,Math.max(0,(Math.abs(lean)-40)/35)), lw=q.lw??1;
  const pel=add(P(0,0,70/SC),W(q.p)), ps=.4+.6*lying;
  B.root=new M(); B.pelvis=rigid(zx(yaw,lean*ps),J.pelvis,pel);
  let par='pelvis';
  ['spine_01','spine_02','spine_03','spine_04','spine_05'].forEach((b,i) => { const t=(i+1)/5; B[b]=rigid(zx(yaw+twist*t,lean*(ps+(1-ps)*t)),J[b],at(B[par],J[b])); par=b; });
  const look=c[1]*.15+(q.gaze||0), nod=lean*(.25+.75*lying)+(q.look||0), Rh=zx(look,nod);
  B.neck_01=rigid(zx((yaw+twist)*.5+look*.5,lean*(.6+.4*lying)),J.neck_01,at(B.spine_05,J.neck_01));
  B.neck_02=rigid(Rh,J.neck_02,at(B.neck_01,J.neck_02)); B.head=rigid(Rh,J.head,at(B.neck_02,J.head));
  const tj=add(J.pelvis,P(0,-12,4));
  B.crest_01=B.head.clone().multiply(rigid(Rx(turns.crest||0),HC,HC)); B.tail_01=B.pelvis.clone().multiply(rigid(Rx(turns.tail||0),tj,tj));
  const chest=B.spine_05, g=W(q.g), d=W(q.d).normalize(), e=flatTo(W(q.e),d), blow=(1-(q.led??1))*(q.low??1), drawn=q.hs!=null?q.hs*cm:17, span=drawn>13&&drawn<30?drawn+(13-drawn)*blow*flat(d.z):drawn,  held=q.l&&W(q.l), led=HANDLING.neck.on&&!q.bare?q.led??1:0;
  // span: how far apart the hands are. In a level blow the upper hand slides down to the lower one, so that both arms get long; on a spear they stay apart.
  // How a hand sits on what it holds: its shoulder, its wrist, and where its knuckles and its weapon point.
  let knuckles=null; const seat=(s, k) => { const n=b => b+'_'+s, own=s==='l'&&!!q.ld, D=own?W(q.ld).normalize():d, E=own?flatTo(W(q.le),D):e;
    const grip=s==='r'?g:own?held:g.clone().addScaledVector(d,-span).multiplyScalar(lw).addScaledVector(held||new V(),1-lw);
    const sh0=at(chest,J[n('upperarm')]), cl=at(chest,J[n('clavicle')]), reach=sub(grip,sh0), push=Math.max(0,Math.min(7,reach.length()-48));
    let sh=sh0.clone().addScaledVector(reach.normalize(),push); // shoulders follow a long reach
    const bone=rigid(rot(sub(J[n('upperarm')],J[n('clavicle')]),ZU,sub(sh,cl),ZU),J[n('clavicle')],cl); sh=at(bone,J[n('upperarm')]);
    let kn=s==='r'||own?E.clone():flatTo(sub(grip,sh),d), dl;
    if (s==='r'||own) kn=straight(E,D,sub(grip,sh).normalize());
    if (s==='l'&&!own&&kn.dot(e)<-.2) kn=flatTo(kn.addScaledVector(e,1.2),d);
    if (s==='l'&&lw<.5&&!own) { kn=sub(grip,sh).normalize(); dl=flatTo(Math.abs(kn.y)<.8?FW:ZU,kn); }
    if (knuckles&&knuckles[s]) kn=knuckles[s]; // as they are drawn, so that the hand doesn't turn over on the shaft while it is led round
    return { bone, sh, kn, dl, D, wrist:grip.clone().addScaledVector(kn,-8) }; };
  // A level blow goes lower and on long arms, by the rule for it in handling.js. The middle between the hands counts, and both go together with the weapon. Then the weapon comes as near as the shorter arm needs, so that no hand leaves it.
  { const neck=at(chest,J.neck_01), two=lw>.5&&!q.ld, most=UP+FO-.3, far=s => { const { sh, wrist }=seat(s,s==='l'?1:-1); return wrist.distanceTo(sh); };
    const level=(v, d, hands) => { v.z-=lowered(neck.z-(v.z-(hands>1?d.z*span/2:0)),NT,d.z,blow,v.z)*(q.low??1); const k=blow*flat(d.z), own=v===g?['r']:['l'];
      const over=() => Math.max(...(hands>1?['r','l']:own).map(far)); if (k>0) { const from=hands>1?neck:at(chest,J['upperarm_'+own[0]]), out=new V(v.x-from.x,v.y-from.y,0), was=v.clone(); const wide=soft(out.length()/25); if (wide>.01) { out.normalize(); const want=HANDLING.level.arms*(UP+FO); if (over()<want) { let a=0, b=30; for (let i=0;i<9;i++) { const x=(a+b)/2; v.copy(was).addScaledVector(out,x); if (over()<want) a=x; else b=x; } v.copy(was).addScaledVector(out,a*k*wide); } } } };
    level(g,d,two?2:1); // and then the end of a chop, arms and weapon in one line
    const from=two?at(chest,J.upperarm_r).add(at(chest,J.upperarm_l)).multiplyScalar(.5):at(chest,J.upperarm_r), mid=g.clone().addScaledVector(d,two?-span/2:0), side=v => [v.x,v.z,v.y], line=(q.low??1)&&drawn<30?lined(side(from),HANDLING.level.arms*(UP+FO)+6,side(mid),side(d),side(e),105/SC):null;
    if (line) { const [m,to]=line; d.set(to[0],to[2],to[1]); e.copy(flatTo(e,d)); g.copy(mid).add(new V(m[0],m[2],m[1])).addScaledVector(d,two?span/2:0); } if (q.ld) level(held,W(q.ld).normalize(),1);
    if (two) for (let i=0;i<8;i++) { let moved=false; for (const [s,k] of [['r',-1],['l',1]]) { const { sh, wrist }=seat(s,k), o=sub(sh,wrist), n=o.length(); if (n>most) { g.addScaledVector(o,(n-most)/n); moved=true; } } if (!moved) break; } }
  // No hand, forearm or weapon goes through the own body. A throw, a grab and a critical strike too.
  { const neck=at(chest,J.neck_01), body={ trunk:[at(B.pelvis,J.pelvis).toArray(),neck.toArray()], ball:at(B.head,HC).toArray(), thick:BODY_SMALL.trunk, round:BODY_SMALL.head }, front=turnRaw(chest,FW).toArray(), long=(drawn<30?95:150)/SC, line=(v,d) => [v.clone().addScaledVector(d,-18/SC).toArray(),v.clone().addScaledVector(d,long).toArray()];
    const limb=(s,k,v) => by => { const was=v.clone(); v.add(new V(...by)); const { sh, wrist }=seat(s,k), el=ik(sh,wrist,UP,FO,elbowOf(chest,k,sub(wrist,sh).normalize())); v.copy(was); return [el[0].toArray(),el[1].toArray()]; }, two=lw>.5&&!q.ld;
    if (!q.bare) { const by=freed([g.toArray(),...(two?[g.clone().addScaledVector(d,-span).toArray()]:[])],[line(g,d)],body,front,[limb('r',-1,g),...(two?[limb('l',1,g)]:[])]); if (by) g.add(new V(...by));
      if (q.ld) { const e=W(q.ld).normalize(), by=freed([held.toArray()],[line(held,e)],body,front,[limb('l',1,held)]); if (by) held.add(new V(...by)); } } }
  // The rule for the neck in handling.js, which the big enemies go by too. A hand that has to be led round takes its whole weapon along, and the other hand with it. A hand that holds nothing may go where it likes: to a flask, or to its own chin in a fist fight.
  if (led>0) { const neck=at(chest,J.neck_01).toArray(), r=seat('r',-1), R=r.wrist, l=seat('l',1), by=new V(), far=(w, on) => counted(w.toArray(),neck,UP+FO,on), fr=far(R,1), fl=far(l.wrist,q.ld?1:Math.max(0,lw*2-1));
    const out=(w, far) => { const a=w.clone().add(by).toArray(), b=away(a,neck,far); if (b!==a) by.add(new V(...b).sub(new V(...a))); return b!==a; };
    for (let i=0;i<12;i++) { const pushed=!q.ld&&out(l.wrist,fl); if (!out(R,fr)&&!pushed) break; } if (by.lengthSq()>0) { g.addScaledVector(by,led); knuckles={ r:r.kn, l:!q.ld&&lw>=.5?l.kn:null }; }
    if (q.ld) { by.set(0,0,0); if (out(l.wrist,fl)) held.addScaledVector(by,led); } }
  const lies={};
  for (const [s,k] of [['l',1],['r',-1]]) {
    const n=b => b+'_'+s, free=s==='l'&&lw<.5&&!q.ld, A=dirTo(J[n('hand')],J[n('end')]), { bone, sh, D, wrist, ...on }=seat(s,k); let { kn, dl }=on; B[n('clavicle')]=bone;
    const [el,w2]=ik(sh,wrist,UP,FO,elbowOf(chest,k,sub(wrist,sh).normalize()),stretch(UP+FO,Infinity));
    B[n('upperarm')]=rigid(rot(A,FW,sub(el,sh),add(turnRaw(chest,FW),new V(0,0,.6))),J[n('upperarm')],sh);
    B[n('lowerarm')]=rigid(rot(A,FW,sub(w2,el),add(D,new V(0,0,.01))),J[n('lowerarm')],el);
    if (free) { kn=sub(w2,el).normalize(); dl=flatTo(dl,kn); }
    B[n('hand')]=rigid(rot(FW,A,free?dl:D,kn),J[n('hand')],w2);
    if (s==='r'||q.ld) lies[s]=basis(s==='r'?e:flatTo(W(q.le),D),D).setPosition(w2.clone().addScaledVector(kn,8)); // the weapon lies in the fist, and its edge points where it is drawn, however the fist is turned on the handle
    const foot=q[s==='l'?'fl':'fr'], up=foot[1]*cm, an=P(-foot[0]*cm,foot[2]*cm,11+up), Rf=Rx(up*2.2*(1-lying)-69*lying);
    const hip=at(B.pelvis,J[n('thigh')]), l1=J[n('calf')].distanceTo(J[n('thigh')]), l2=J[n('foot')].distanceTo(J[n('calf')]), toe=turnRaw(Rf,FW);
    const [k2,a2]=ik(hip,an,l1,l2,add(toe,new V(k*.15,0,0)));
    B[n('thigh')]=rigid(rot(sub(J[n('calf')],J[n('thigh')]),FW,sub(k2,hip),toe),J[n('thigh')],hip);
    B[n('calf')]=rigid(rot(sub(J[n('foot')],J[n('calf')]),FW,sub(a2,k2),toe),J[n('calf')],k2);
    B[n('foot')]=B[n('ball')]=rigid(Rf,J[n('foot')],a2);
  }
  B.weapon_r=B.hand_r; B.w=lies.r; if (q.ld) B.w2=lies.l;
  // Dash, roll and jump: carry the finished body along, turned and tumbled as a whole. A deep bend in those is a tuck.
  if (q.go) { const pv=W(PIVOT), turn=Rz(-q.turn), whole=turn.clone().multiply(Rx(q.flip)), to=at(turn,add(pv,new V(0,0,q.rise*cm))).add(W(q.go)); whole.setPosition(to.sub(at(whole,pv)));
    for (const m of new Set(Object.values(B))) if (m!==B.root) m.premultiply(whole); }
  for (const m of new Set(Object.values(B))) { const x=m.elements; x[12]*=SC; x[13]*=SC; x[14]*=SC; } // positions in real centimetres
  return B;
}
function turnRaw(m,v) { const e=m.elements; return new V(e[0]*v.x+e[4]*v.y+e[8]*v.z, e[1]*v.x+e[5]*v.y+e[9]*v.z, e[2]*v.x+e[6]*v.y+e[10]*v.z); }
// Where the victory finger sits, in the resting model's space (real centimetres).
export const FINGER = (() => { const a=J.hand_l, d=dirTo(J.hand_l,J.end_l), o=a.clone().addScaledVector(d,8+4+(3+9/SC)/2).addScaledVector(FW,4); return { m:basis(d,FW).setPosition(o.multiplyScalar(SC)), size:[(3+9/SC)*SC,4.3*SC,4.3*SC] }; })();
// Between the pose a and the pose b, k from 0 to 1.
export const mix=(a,b,k) => { const o={}; for (const c in b) { const x=c in a?a[c]:c==='hy'?0:b[c]; o[c]=Array.isArray(b[c])?b[c].map((v,i) => x[i]+(v-x[i])*k):x+(b[c]-x)*k; } if ('led' in a||'led' in b) o.led=ledOf(a,b,k); if ('low' in a||'low' in b) o.low=(a.low??1)+((b.low??1)-(a.low??1))*k; return o; };
