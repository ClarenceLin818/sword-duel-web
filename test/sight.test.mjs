import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, pack } from '../js/rules/sim.js';
import { ISLAND } from '../js/engines/level-rules.js'; import { IslandSim } from '../js/content/isle/isle.js';
import { CanyonSim } from '../js/content/canyon/canyon.js'; import { KingdomSim } from '../js/content/kingdom/kingdom.js'; import { CastleSim } from '../js/content/castle/castle.js';
import { RAYS, RINGS, reach, side, along, watches } from '../js/rules/sight.js';
import { needAll } from '../js/definitions/catalog.js'; await needAll();
loadWeapons();
const game=(Sim, god=true) => { const g=new Sim({ seed:4, god }); g.begin([0]); return g; }, still=pack({ loose:true });

test('cones of vision: a mob notices the player exactly where his cone is drawn', () => {
  let yes=0, no=0; for (const [Sim,mobs] of [[IslandSim,[1,3,13]],[CanyonSim,[3,9,14,16]],[KingdomSim,[2,9,13,19]],[CastleSim,[2,8,13,20]]]) for (const k of mobs) for (const low of [false,true]) { const g=game(Sim), m=g.s.f[k], from={ x:m.x, z:m.z, face:m.face };
    for (const i of [0,6,11,RAYS-1]) { const seen=along(g,m,i,low); for (const j of [1,6,RINGS-1]) { const a=from.face+side(i), h=game(Sim), q=h.s.f[k]; Object.assign(h.p,{ x:from.x+Math.sin(a)*reach(j), z:from.z+Math.cos(a)*reach(j), low, up:q.up||0 }); h.watch();
      assert.equal(q.shock>=0,!!seen[j],`${Sim.name} ${k} ray ${i} place ${j}`); if (seen[j]) yes++; else no++; } } }
  assert.ok(yes>50&&no>5,`${yes} seen, ${no} not`); });
test('cones of vision: as long and as wide as the rules say, and nothing beyond', () => {
  const g=game(IslandSim), m=g.s.f[1]; assert.ok(ISLAND.sees-reach(RINGS-1)<.01); assert.ok(ISLAND.cone-side(RAYS-1)<.001&&side(0)===-side(RAYS-1)); const put=(a,d) => ({ x:m.x+Math.sin(m.face+a)*d, z:m.z+Math.cos(m.face+a)*d });
  assert.ok(!g.spots(m,put(0,ISLAND.sees+.1))); for (const s of [-1,1]) assert.ok(!g.spots(m,put(s*(ISLAND.cone+.02),2))); });
test('cones of vision: neither the dead nor the boss have one, and looking changes nothing in the fight', () => {
  const g=game(IslandSim), n=g.land.MOBS.length, was=JSON.stringify(g.s); assert.ok(watches(g,1)&&!watches(g,0)&&!watches(g,n)); for (let i=0;i<RAYS;i++) along(g,g.s.f[1],i,false); assert.equal(JSON.stringify(g.s),was);
  g.s.f[1].state='dead'; assert.ok(!watches(g,1)); g.tick([still]); });
