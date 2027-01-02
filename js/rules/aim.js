// Aiming a throw with the free camera, asked for by Clarence: the weapon goes to whatever is under the reticle, near or far.
// Three questions, answered from the rules' own numbers and without ever changing the fight: what is under the reticle (under), which way and how far up to throw so that the flight passes through it (solve), and where a throw really ends (lands).
// The buttons carry the answer to the rules, see LOFT in sim.js. The dotted line and its ring are drawn from lands, so they show the flight itself and not the wish.
import { ARMS, THROW, LOFT, STEP, TICK, RULES, PLUNGE, tipOf, height } from './sim.js';
import { curve, flight, flightTime } from '../definitions/moves.js';

export const AIM={ far:40, step:.25, near:.65, over:.1, sky:.7, arc:.35 }; // far, step: how far the line through the reticle is followed, and how finely, in metres. near: nothing is aimed at from closer than this. sky: with nothing under the reticle the throw crosses it at this share of its range. arc: a throw never goes more than this much steeper than straight at the place, in radians: a high lob would leave the reticle. over: whoever is aimed at is hit at least this far above their feet
const { ahead, height:from, rest:{ lie } }=THROW, clamp=(x, a, b) => Math.max(a,Math.min(b,x));

// How far the thrower still steps forward before the weapon leaves the hand.
export const strides=f => Math.max(0,curve(ARMS[f.w].M.throw.root,THROW.release-STEP)-f.rootWas);
const foes=(sim, me) => sim.quarry(me).map(j => { const q=sim.s.f[j], f=sim.s.f[me]; return { who:j, x:q.x, z:q.z, feet:sim.liesAt(f,q.x,q.z)+height(q), ...sim.bulk(j) }; });

// Fallen friends whom a thrown weapon brings back, in a Run: low and wide, and only for a throw. See bonks in level-rules.js.
const lying=(sim, me) => (sim.downed?.(me)||[]).map(j => { const q=sim.s.f[j]; return { who:j, x:q.x, z:q.z, feet:sim.liesAt(sim.s.f[me],q.x,q.z), ...sim.lies }; });

// What the line through the middle of the screen meets first, not counting what is nearer to the camera than the thrower. eye: [x, y, z, which way, how far up] of the camera. on: 'ground', 'body' (who: whose), 'edge' (where a weapon can't go on) or 'air'. reach: from how many metres on nobody asks for an edge.
export function under(sim, me, eye, thrown, reach=THROW[sim.s.f[me].w].range*(1+THROW.draw.range*sim.s.f[me].draw)) {
  const f=sim.s.f[me], [x0,y0,z0,yaw,tip]=eye, h=Math.cos(tip), dx=Math.sin(yaw)*h, dy=Math.sin(tip), dz=Math.cos(yaw)*h, at=t => ({ x:x0+dx*t, y:y0+dy*t, z:z0+dz*t });
  const start=h>1e-3?Math.max(0,((f.x-x0)*Math.sin(yaw)+(f.z-z0)*Math.cos(yaw))/h):0; let best={ t:AIM.far, on:'air' };
  // Somebody: the place on the line that is closest to the middle of them, because that is how high the weapon will be when it reaches them.
  for (const q of thrown?[...foes(sim,me),...lying(sim,me)]:foes(sim,me)) {
    const X=q.x-x0, Z=q.z-z0, t=(X*dx+Z*dz)/(h*h||1), side=Math.abs(X*Math.cos(yaw)-Z*Math.sin(yaw)); if (h<1e-3||t<=start||side>q.wide) continue; const deep=Math.sqrt(q.wide*q.wide-side*side)/h, y=t => y0+dy*t; // the line is over their place from t-deep to t+deep
    if (Math.max(y(t-deep),y(t+deep))<q.feet||Math.min(y(t-deep),y(t+deep))>q.feet+q.tall||t-deep>=best.t) continue; best={ t:t-deep, on:'body', who:q.who, p:{ ...at(t), y:clamp(y(t),q.feet+AIM.over,q.feet+q.tall-.02) } }; }
  let inside=false; const meets=t => { const p=at(t); if (p.y<=sim.liesAt(f,p.x,p.z)) return 'ground'; if (t>start+reach+2) return ''; const free=sim.airy(f,p.x,p.z)||!thrown&&[.4,.8,1.2,1.6,2].some(m => { const x=p.x+Math.sin(yaw)*m, z=p.z+Math.cos(yaw)*m; return sim.airy(f,x,z)&&sim.liesAt(f,x,z)<sim.liesAt(f,p.x,p.z)&&p.y>sim.liesAt(f,x,z); }); inside||=free; return free||!inside?'':'edge'; }; // beside the thrower the line may still be outside the edge, and only comes in further on. Where the weapon can't get to anyway nobody asks for the edge: that is slow in a level. A jump goes over the steep side of a ledge to the ground below it, a thrown weapon doesn't
  const first=meets(start); // it may begin in the ground, right beside the thrower
  for (let a=start, b=start, on;a<best.t;a=b) { b=Math.min(best.t,a+AIM.step); on=a===start&&first||meets(b); if (!on) continue;
    if (a>start||!first) while (b-a>.02) { const m=(a+b)/2, w=meets(m); if (w) { b=m; on=w; } else a=m; } else b=a; const p=at(b), y=sim.liesAt(f,p.x,p.z); if (on==='ground'&&y-p.y>.5&&b>start) on='edge'; // the side of something steep
    return { ...p, y:on==='ground'?y:p.y, on }; }
  if (best.p) return { ...best.p, on:'body', who:best.who };
  // Nothing there: the sky. The weapon crosses the middle of the screen well within its range, and goes on from there.
  return { ...at(start+AIM.sky*reach), on:'air' }; }

// How high the weapon is, over the ground where it was thrown, once it is this many metres away.
const high=(weapon, metres, lift, power) => { const far=(metres-ahead)/Math.cos(lift), k=1+THROW.draw.range*power, W=THROW[weapon], more=far-W.range*k; return flight(weapon,flightTime(weapon,far,power)+Math.max(0,more)/W.slow,lift,power).y; };
// The flattest throw that is as high as up after so many metres, or null if there is none.
const through=(weapon, metres, up, power) => {
  const top=Math.min(LOFT.most,Math.atan2(up-from,metres-ahead)+AIM.arc); let a=-LOFT.least, b=a; if (high(weapon,metres,a,power)>=up) return a; do { a=b; b=Math.min(top,a+.05); if (high(weapon,metres,b,power)>=up) { while (b-a>1e-4) { const m=(a+b)/2; if (high(weapon,metres,m,power)>=up) b=m; else a=m; } return b; } } while (b<top); return null; };
// How far up to throw so that the weapon passes a place metres away and up metres above the thrower's ground. reaches: whether it gets there. If not, it is the throw that gets furthest towards it.
export function solve(weapon, metres, up, power=0) {
  const lift=through(weapon,Math.max(ahead+.05,metres),up,power); if (lift!==null) return { lift, reaches:true };
  let a=ahead+.05, b=metres, best=through(weapon,a,up,power); if (best===null) return { lift:clamp(Math.atan2(up-from,Math.max(.1,metres-ahead)),-LOFT.least,LOFT.most), reaches:false };
  while (b-a>.02) { const m=(a+b)/2, l=through(weapon,m,up,power); if (l===null) b=m; else { a=m; best=l; } } return { lift:best, reaches:false }; }

// The whole of it: the direction and the lift to send for this camera.
export function aimThrow(sim, me, eye) {
  const f=sim.s.f[me], to=under(sim,me,eye,true), x=to.x-f.x, z=to.z-f.z, far=Math.hypot(x,z), yaw=far>.05?Math.atan2(x,z):eye[3], up=to.y-sim.liesAt(f,f.x,f.z)+(to.on==='ground'?lie:0);
  return { yaw, ...solve(f.w,Math.max(AIM.near,far-strides(f)),up,f.draw), ...(to.on==='air'&&{ reaches:true }), to }; }

// Where a throw that leaves now, with this lift, ends: the same questions as fly and meets in sim.js. along: metres from where it leaves, at x0, z0, over ground as high as y0.
export function lands(sim, me, lift) {
  const f=sim.s.f[me], sn=Math.sin(f.face), cs=Math.cos(f.face), go=strides(f), x0=f.x+sn*go, z0=f.z+cs*go, y0=sim.liesAt(f,x0,z0), all=[...foes(sim,me),...lying(sim,me)]; let was=null;
  const out=(on, p) => ({ ...p, on, x0, y0, z0 });
  for (let t=0;t<=8;t+=2*STEP) {
    const F=flight(f.w,t,lift,f.draw), p={ along:F.along, x:x0+sn*F.along, z:z0+cs*F.along, y:y0+F.y }, floor=sim.liesAt(f,p.x,p.z), over=p.y-floor-lie;
    if (all.some(q => Math.hypot(q.x-p.x,q.z-p.z)<=THROW.size+q.wide&&p.y-THROW.size<=q.feet+q.tall)) return out('body',p);
    if (over<=0) { const k=was&&was.over>0?was.over/(was.over-over):1, a=was||p, m=(n) => a[n]+(p[n]-a[n])*k, x=m('x'), z=m('z'); return out('ground',{ along:m('along'), x, z, y:sim.liesAt(f,x,z) }); }
    if (!sim.airy(f,p.x,p.z)) { let a=was||p, b=p; const mid=() => Object.fromEntries(['along','x','y','z'].map(n => [n,(a[n]+b[n])/2])); for (let n=0;n<5;n++) { const m=mid(); if (sim.airy(f,m.x,m.z)) a=m; else b=m; } return out('edge',a); } was={ ...p, over }; }
  return out('air',was); }

const stout=q => Math.max(0,q.wide-RULES.radius); // how much further out than a fighter's somebody's body starts
// Where a jump attack has to go for this camera: the direction from the fighter and how many metres the dive has to carry them, so that the weapon comes down on the place under the reticle. later: how many ticks from now the buttons count, online.
// Whoever is aimed at is struck where they stand. Close to the reticle is enough, as for every attack, but only for somebody who is about as far away as the place: the reticle on the ground in front of an enemy means the ground.
export function aimLeap(sim, me, eye, later=0) {
  const f=sim.s.f[me], X=f.x+f.vx*later*TICK, Z=f.z+f.vz*later*TICK, tip=tipOf(f), all=foes(sim,me), to=under(sim,me,eye,false,PLUNGE.far[1]+3), sn=Math.sin(eye[3]), cs=Math.cos(eye[3]);
  let x=to.x-X, z=to.z-Z, wide=0, on=all.find(q => q.who===to.who);
  if (to.on==='air') { const side=(eye[0]-X)*cs-(eye[2]-Z)*sn, far=PLUNGE.far[1]+tip; x=sn*far+cs*side; z=cs*far-sn*side; } // nothing there: as far as it goes, on the line through the reticle
  else if (!on) { const far=Math.hypot(x,z)||1e-6, near=q => { const a=q.x-X, b=q.z-Z, d=Math.hypot(a,b), front=(a*x+b*z)/far, beside=Math.abs(a*z-b*x)/far, more=stout(q); return front>0&&Math.abs(d-more-far)<=1&&(front>=d*Math.cos(RULES.aimArc)||beside<=RULES.aimLine+more)?d:Infinity; }; on=all.filter(q => near(q)<Infinity).sort((a,b) => near(a)-near(b))[0]; }
  if (on) { x=on.x-X; z=on.z-Z; wide=stout(on); }
  const d=Math.hypot(x,z); return { yaw:d>.05?Math.atan2(x,z):eye[3], far:Math.max(0,d-tip-wide), tip, to }; }
