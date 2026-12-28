import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons } from '../js/sim.js';
import { IslandSim } from '../js/island.js';
import { CanyonSim } from '../js/canyon.js';
import { BARRIERS } from '../js/barriers.js';
import { found } from '../tools/barriers.mjs';
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const game=Sim => { const g=new Sim({ seed:4, god:true }); g.begin([0]); if (g.s.lever!==undefined) g.s.lever=9; return g; };
const pieces=lines => lines.flatMap(l => { const all=[]; for (let i=3;i<l.length;i+=3) all.push([l[i-3],l[i-1],l[i],l[i+2]]); return all; });
const crosses=([ax,az,bx,bz], x, z, X, Z) => { const s=(px,pz,qx,qz,rx,rz) => (qx-px)*(rz-pz)-(qz-pz)*(rx-px); return s(ax,az,bx,bz,x,z)*s(ax,az,bx,bz,X,Z)<0&&s(x,z,X,Z,ax,az)*s(x,z,X,Z,bx,bz)<0; };
const away=([ax,az,bx,bz], x, z) => { const dx=bx-ax, dz=bz-az, t=Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))); return Math.hypot(x-ax-dx*t,z-az-dz*t); };
// One step of the player, as the rules move them.
const step=(g, a, d) => { const p=g.p; p.x+=Math.sin(a)*d; p.z+=Math.cos(a)*d; g.keep(p); };

test('barriers: the drawn lines are those of the land as it is now', () => { assert.equal(JSON.stringify(found()),JSON.stringify(BARRIERS)); });
for (const [id,Sim] of [['isle',IslandSim],['canyon',CanyonSim]]) test(`barriers, ${id}: nobody gets past a purple wall, and there is a wall wherever someone is stopped and nothing stands there`, () => {
  const g=game(Sim), p=g.p, edge=pieces(BARRIERS[id].edge), hill=pieces(BARRIERS[id].hill), from=g.land.MOBS.slice(0,-1).map(m => g.land.at(...m.at)), open=(x,z,bare) => id==='isle'?g.land.open(x,z,bare):g.land.open(x,z,true,bare); let seed=7, met=0, past=0; const rnd=() => (seed=(seed*16807)%2147483647)/2147483647, none=[];
  for (let n=0;n<(id==='isle'?400:160);n++) { const [x,z]=from[n%from.length]; Object.assign(p,{ x, z, lx:x, lz:z }); const a=rnd()*2*Math.PI, near=l => l.filter(w => away(w,x,z)<32), E=near(edge), all=[...E,...near(hill)]; let out=false;
    for (let k=0;k<200;k++) { const X=p.x, Z=p.z; step(g,a,.15); if (E.filter(w => crosses(w,X,Z,p.x,p.z)).length%2) out=!out; if (out) past=Math.max(past,Math.min(...E.map(w => away(w,p.x,p.z))));
      if (p.x===X&&p.z===Z) { met++; const u=X+Math.sin(a)*.15, v=Z+Math.cos(a)*.15, thing=!open(u,v)&&open(u,v,true), gap=Math.min(...all.map(w => away(w,X,Z))); if (!thing&&gap>.5) none.push([X.toFixed(1),Z.toFixed(1),gap.toFixed(2)].join()); break; } } }
  assert.ok(met>40,`only ${met} stopped`); assert.ok(past<.5,`${past} m past a wall`); assert.ok(none.length<=met*.02,`no wall at ${none.join(' ')}`); });
