// Are the hits of the big enemies fair? An attack may only hit where its weapon is seen, or where a shock runs over the ground. Asked for by Clarence, 31 Dec 2026, see docs/MOB_RULES.md.
// It plays every blow of everybody who fights with a kit (boss.js) against a player on a grid round him, and measures the floor, in square metres, on which the player is hit although nothing of the weapon is within GAP of them.
//   node tools/fair.mjs              everybody, the attacks that hit where nothing is seen
//   node tools/fair.mjs toast chop   only these, and what a player who stands still feels: from how far they are hit, by what, and how far off the weapon is then
// test/fair.test.mjs fails if any attack goes above its limit there.
import { fileURLToPath } from 'node:url';
import { needAll } from '../js/catalog.js'; import { loadWeapons, NEUTRAL, STEP } from '../js/sim.js'; import { BOSSES } from '../js/bosses.js'; import { MOBS } from '../js/mobs.js';
await needAll(); loadWeapons();
export const GAP=.5, CELL=.4;
export const BIG=[...new Map([...BOSSES,...MOBS].filter(b => b.kit?.sticks&&b.Sim).map(b => [b.kit.id,b])).values()];
const BODY=[.30,1.45,.32]; // the player, as in the spec of a boss: from, to, radius
// How far a line from a to b is from the upright line of the player at (x, z).
const off=([a,b], x, z, up=0) => { let best=9; for (let i=0;i<=8;i++) { const u=i/8, y=a[1]+(b[1]-a[1])*u, dy=Math.max(BODY[0]+up-y,y-BODY[1]-up,0); best=Math.min(best,Math.hypot(a[0]+(b[0]-a[0])*u-x,dy,a[2]+(b[2]-a[2])*u-z)); } return best; };
// Everything of his weapon in this pose that can be seen to hit, for blow h.
const seen=(K, q, h) => { const s=K.sticks(q), by=h.by==='both'?['r','l']:[h.by], all=by.map(k => s[k]).filter(Boolean); if (K.blade) all.push(...K.blade(q)); return all; };
export const gap=(K, q, h, x, z, up) => Math.min(9,...seen(K,q,h).map(w => off(w,x,z,up)))-BODY[2]-(K.thick||.1);
// Which attacks may reach further than a weapon: shocks along the ground, his whole body, and grabs.
export const free=(K, id) => { const type=Object.entries(K.attacks).find(([,l]) => l.split(' ').includes(id))?.[0]; return ['area','grab','hold','shot','step','ward','teleport'].includes(type)||!!K.body?.split(' ').includes(id)||K.M[id].slam&&K.red?.split(' ').includes(id); };
export function unfair(B) {
  const K=B.kit, g=new B.Sim({ seed:3 }); g.begin([0,0]); const [p,b]=g.s.f, out={}; b.x=b.z=b.face=0; b.state='attack';
  for (const [id,m] of Object.entries(K.M)) { if (free(K,id)||!m.hits.length) continue; let bad=0, all=0;
    m.hits.forEach((h,n) => { const poses=[]; for (let t=h.at;t<=h.end;t+=1/60) poses.push([t,seen(K,K.pose(m,t),h)]); b.move=id;
      for (let x=-4.8;x<=4.81;x+=CELL) for (let z=-4.8;z<=6.01;z+=CELL) { if (Math.hypot(x,z)<g.spec.radius+.3) continue; p.x=x; p.z=z; let near=9;
        for (const [t,w] of poses) { b.t=t; for (const q of w) near=Math.min(near,off(q,-x,z)); if (g.strikes(b,p,m,n)) { all+=CELL*CELL; if (near-BODY[2]-(K.thick||.1)>GAP) bad+=CELL*CELL; break; } } } });
    out[id]=[+(bad/m.hits.length).toFixed(1),+(all/m.hits.length).toFixed(1)]; }
  return out; }
// He does this once to a player who stands still d metres away. For every blow that hits: [which blow, when, how far off the weapon is].
export function stands(B, id, d, { press=() => NEUTRAL, side=0, hot=false }={}) {
  const K=B.kit, g=new B.Sim({ seed:5 }); g.begin([0,0]); while (g.s.phase==='count') g.tick(NEUTRAL,NEUTRAL); const [p,b]=g.s.f, back=/^behind/.test(id)?(id==='behind'?Math.PI:-Math.PI):0; b.x=b.z=b.face=0; b.wait=1e9; b.hot=hot; p.x=Math.sin(back+side)*d; p.z=Math.cos(back+side)*d; p.health=1e6; g.events.length=0; g.begins(b,p,id); const out=[], m=K.M[id]; let last=-1;
  for (let i=0;i<m.total*60+60&&b.state==='attack'&&b.move===id;i++) { g.tick(press(b.t,g),NEUTRAL); if (b.hitN!==last&&b.hitN>=0) { last=b.hitN; const x=p.x-b.x, z=p.z-b.z, s=Math.sin(b.face), c=Math.cos(b.face); out.push([last,+b.t.toFixed(2),+gap(K,K.pose(m,b.t,b.far),m.hits[last],z*s-x*c,x*s+z*c).toFixed(2)]); } }
  return out; }

if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const who=process.argv.slice(2), at=B => B.kit.id===who[0]||who.some(w => w===B.id||w===B.kit.id);
  for (const B of BIG.filter(B => !who.length||at(B))) { const list=unfair(B), bad=Object.entries(list).filter(([,v]) => who.length||v[0]>.3);
    console.log(`${B.id}: ${Object.values(list).filter(v => v[0]>.3).length} of ${Object.keys(list).length}`); for (const [id,[a,all]] of bad) { console.log(`  ${id}: ${a} of ${all} m2`); if (who.length) for (const d of [1.5,2,2.6,3.2,3.8,4.4,5]) { const r=stands(B,id,d); console.log(`    ${d}: ${r.map(([n,t,o]) => `${n}@${t} ${o}`).join(', ')||'-'}`); } } } }
