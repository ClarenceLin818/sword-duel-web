import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, packInput } from '../js/rules/sim.js';
import { LEVEL_ENGINE_RULES } from '../js/engines/level-rules.js'; import { IslandSim } from '../js/content/isle/isle.js';
import { CanyonSim } from '../js/content/canyon/canyon.js'; import { KingdomSim } from '../js/content/kingdom/kingdom.js'; import { CastleSim } from '../js/content/castle/castle.js';
import { SIGHT_RAYS, SIGHT_RINGS, ringDistance, rayAngle, visibleAlongRay, isWatching } from '../js/rules/sight.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();
const game=(Sim, god=true) => { const g=new Sim({ seed:4, god }); g.begin([0]); return g; }, still=packInput({ loose:true });

test('cones of vision: a mob notices the player exactly where his cone is drawn', () => {
  let yes=0, no=0; for (const [Sim,mobs] of [[IslandSim,[1,3,13]],[CanyonSim,[3,9,14,16]],[KingdomSim,[2,9,13,19]],[CastleSim,[2,8,13,20]]]) for (const k of mobs) for (const low of [false,true]) { const g=game(Sim), m=g.state.fighters[k], from={ x:m.x, z:m.z, face:m.facing };
    for (const i of [0,6,11,SIGHT_RAYS-1]) { const seen=visibleAlongRay(g,m,i,low); for (const j of [1,6,SIGHT_RINGS-1]) { const a=from.face+rayAngle(i), h=game(Sim), q=h.state.fighters[k]; Object.assign(h.p,{ x:from.x+Math.sin(a)*ringDistance(j), z:from.z+Math.cos(a)*ringDistance(j), crouching: low, storey:q.storey||0 }); h.watch();
      assert.equal(q.startledTime>=0,!!seen[j],`${Sim.name} ${k} ray ${i} place ${j}`); if (seen[j]) yes++; else no++; } } }
  assert.ok(yes>50&&no>5,`${yes} seen, ${no} not`); });
test('cones of vision: as long and as wide as the rules say, and nothing beyond', () => {
  const g=game(IslandSim), m=g.state.fighters[1]; assert.ok(LEVEL_ENGINE_RULES.sees-ringDistance(SIGHT_RINGS-1)<.01); assert.ok(LEVEL_ENGINE_RULES.cone-rayAngle(SIGHT_RAYS-1)<.001&&rayAngle(0)===-rayAngle(SIGHT_RAYS-1)); const put=(a,d) => ({ x:m.x+Math.sin(m.facing+a)*d, z:m.z+Math.cos(m.facing+a)*d });
  assert.ok(!g.spots(m,put(0,LEVEL_ENGINE_RULES.sees+.1))); for (const s of [-1,1]) assert.ok(!g.spots(m,put(s*(LEVEL_ENGINE_RULES.cone+.02),2))); });
test('cones of vision: neither the dead nor the boss have one, and looking changes nothing in the fight', () => {
  const g=game(IslandSim), n=g.land.MOBS.length, was=JSON.stringify(g.state); assert.ok(isWatching(g,1)&&!isWatching(g,0)&&!isWatching(g,n)); for (let i=0;i<SIGHT_RAYS;i++) visibleAlongRay(g,g.state.fighters[1],i,false); assert.equal(JSON.stringify(g.state),was);
  g.state.fighters[1].state='dead'; assert.ok(!isWatching(g,1)); g.tick([still]); });
