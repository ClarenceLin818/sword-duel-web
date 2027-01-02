// Whom the player is locked on to: when the lock begins and ends, and how it moves from one enemy to the next.
import { aimed } from './input.js';

export function createTargetLock({ G, input }) {
  const settings=G.S;
  // Whom the lock can move to now. On Scout Island also mobs who haven't noticed anybody, but those only if the player sees them.
  const inReach=() => { const can=G.sim.targets(G.me); return can.filter(i => G.fight.canLockOn(i)); };
  // The one of these the player looks at most nearly. Whoever is after somebody comes first unless he is far off to the side.
  const ahead=list => {
    const s=G.sim.s, me=s.f[G.me],
      cost=i => { const q=s.f[i], d=Math.atan2(q.x-me.x,q.z-me.z)-G.sim.sight(me,q,G.yaw()); return Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))+Math.hypot(q.x-me.x,q.z-me.z)*.02+(G.sim.after(i)?0:.5); };
    return [...list].sort((a,b) => cost(a)-cost(b))[0]??-1; };
  // The lock on Scout Island. The button takes any mob in view, and the lock ends with him. By itself the camera only locks on to the boss, once he is after somebody. Asked for by Clarence.
  const grip=() => {
    const can=G.sim.targets(G.me), hot=can.filter(i => G.sim.chief(i)&&G.sim.after(i)), take=i => { input.foe=G.gripped=i; input.locked=true; if (G.sim.chief(i)) G.relock=false; };
    if (!input.locked) { if (G.gripped>=0&&!hot.length) G.relock=settings.aim==='Locked on'; G.gripped=-1; if (G.relock&&hot.length) take(ahead(hot)); return; }
    if (G.gripped<0) { const i=ahead(can.filter(i => G.sim.after(i)||G.sim.inView(i))); if (i>=0) return take(i); }
    else { const now=can.includes(input.foe)?input.foe:G.gripped; if (can.includes(now)) { G.gripped=now; input.foe=now; return; } if (G.relock&&hot.length) return take(hot[0]); }
    input.locked=false; input.foe=G.gripped=-1; if (!hot.length) G.relock=settings.aim==='Locked on'; };
  // The lock in a free-for-all or a team fight: it ends when the one it holds falls, instead of moving on to the next one.
  const holds=() => {
    const s=G.sim.s, now=G.gripped; G.gripped=-1; if (!input.locked||s.f[G.me].state==='dead') return;
    if (s.f[now]?.state==='dead'&&G.sim.targets(G.me).length) { input.locked=false; input.foe=-1; } else G.gripped=G.foe; };
  // Locks on to the enemy the mouse is aimed at, if it has turned far enough towards one.
  const sway=() => {
    if (!input.off) return;
    const s=G.sim.s, me=s.f[G.me], can=inReach(), now=can.includes(input.foe)?input.foe:G.foe, to=i => Math.atan2(s.f[i].x-me.x,s.f[i].z-me.z), rest=can.filter(i => i!==now);
    if (!rest.length) { input.off=0; return; } const a=aimed(input.off,rest.map(i => { const d=to(now)-to(i); return Math.atan2(Math.sin(d),Math.cos(d)); }));
    if (a.to>=0) { input.foe=rest[a.to]; input.off=a.off; } };
  // Locks on to the next enemy to the right (1) or left (-1) on the screen.
  const hop=d => {
    const s=G.sim.s, me=s.f[G.me], can=inReach(), now=can.includes(input.foe)?input.foe:G.foe, to=i => Math.atan2(s.f[i].x-me.x,s.f[i].z-me.z), turn=i => ((to(now)-to(i))*d%(2*Math.PI)+2*Math.PI)%(2*Math.PI);
    const next=can.filter(i => i!==now).sort((a,b) => turn(a)-turn(b))[0]; if (next!=null) input.foe=next; };
  const ways={ grips:grip, holds }; // by what the mode says of its lock. In a duel there is only one to lock on to
  // Once per tick, after the buttons have been read.
  const update=() => {
    ways[G.fight.lock]?.();
    if (!ways[G.fight.lock]) input.hops=input.off=0; else if (!input.locked) input.foe=-1; else {
      while (input.hops) { const d=Math.sign(input.hops); input.hops-=d; input.off=0; hop(d); } sway(); } };
  return { update };
}
