// Are the hits of the big enemies fair? An attack may only hit where its weapon is seen, or where a shock runs over the ground. Asked for by Clarence, 31 Dec 2026.
// It plays every blow of everybody who fights with a kit (boss.js) against a player on a grid round him, and measures the floor, in square metres, on which the player is hit although nothing of the weapon is within GAP of them.
// Part of the check in tools/edge.mjs, which prints it. test/fair.test.mjs fails if any attack goes above its limit there.
import { fetchAllScripts } from '../js/definitions/catalog.js'; import { loadWeapons, NO_INPUT, STEP_SECONDS } from '../js/rules/sim.js'; import { weaponSegments, distanceToUpright } from '../js/engines/boss.js'; import { BOSSES } from '../js/engines/bosses.js'; import { MOBS } from '../js/engines/mobs.js';
await fetchAllScripts(); loadWeapons();
export const GAP=.5, CELL=.4;
export const BIG=[...new Map([...BOSSES,...MOBS].filter(b => b.kit?.sticks&&b.Sim).map(b => [b.kit.id,b])).values()];
const BODY=[.30,1.45,.32]; // the player, as in the spec of a boss: from, to, radius
// How far everything that can be seen of his weapon in this pose is from the player at (x, z), whose feet are so high up: 0 is a touch.
const off=(W, x, z, up=0) => W.reduce((d,w) => Math.min(d,distanceToUpright(w,x,z,BODY[0]+up,BODY[1]+up)[0]),9)-BODY[2];
export const gap=(K, q, h, x, z, up) => off(weaponSegments(K,q,h),x,z,up);
// Which attacks may reach further than a weapon: shocks along the ground, his whole body, and grabs.
export const free=(K, id) => { const type=Object.entries(K.attacks).find(([,l]) => l.split(' ').includes(id))?.[0]; return ['area','grab','hold','shot','step','ward','teleport','skid'].includes(type)||!!K.body?.split(' ').includes(id)||K.M[id].slam&&K.red?.split(' ').includes(id); };
export function unfair(B) {
  const K=B.kit, g=new B.Sim({ seed:3 }); g.begin([0,0]); const [p,b]=g.state.fighters, out={}; b.x=b.z=b.facing=0; b.state='attack';
  for (const [id,m] of Object.entries(K.M)) { if (free(K,id)||!m.hits.length) continue; let bad=0, all=0;
    m.hits.forEach((h,n) => { const poses=[]; for (let t=h.at;t<=h.end;t+=1/60) poses.push([t,weaponSegments(K,K.pose(m,t),h)]); b.move=id;
      for (let x=-4.8;x<=4.81;x+=CELL) for (let z=-4.8;z<=6.01;z+=CELL) { if (Math.hypot(x,z)<g.spec.radius+.3) continue; p.x=x; p.z=z; let near=9;
        for (const [t,w] of poses) { b.stateTime=t; near=Math.min(near,off(w,-x,z)); if (g.strikes(b,p,m,n)) { all+=CELL*CELL; if (near>GAP) bad+=CELL*CELL; break; } } } });
    out[id]=[+(bad/m.hits.length).toFixed(1),+(all/m.hits.length).toFixed(1)]; }
  return out; }
// He does this once to a player who stands still d metres away. For every blow that hits: [which blow, when, how far off the weapon is].
export function stands(B, id, d, { press=() => NO_INPUT, side=0, hot=false }={}) {
  const K=B.kit, g=new B.Sim({ seed:5 }); g.begin([0,0]); while (g.state.phase==='count') g.tick(NO_INPUT,NO_INPUT); const [p,b]=g.state.fighters, back=/^behind/.test(id)?(id==='behind'?Math.PI:-Math.PI):0; b.x=b.z=b.facing=0; b.restLeft=1e9; b.enraged=hot; p.x=Math.sin(back+side)*d; p.z=Math.cos(back+side)*d; p.health=1e6; g.events.length=0; g.begins(b,p,id); const out=[], m=K.M[id]; let last=-1;
  for (let i=0;i<m.total*60+60&&b.state==='attack'&&b.move===id;i++) { g.tick(press(b.stateTime,g),NO_INPUT); if (b.lastHitIndex!==last&&b.lastHitIndex>=0) { last=b.lastHitIndex; const x=p.x-b.x, z=p.z-b.z, s=Math.sin(b.facing), c=Math.cos(b.facing); out.push([last,+b.stateTime.toFixed(2),+gap(K,K.pose(m,b.stateTime,b.stepScale),m.hits[last],z*s-x*c,x*s+z*c).toFixed(2)]); } }
  return out; }

