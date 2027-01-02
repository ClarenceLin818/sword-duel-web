import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, packInput } from '../js/rules/sim.js';
import { LEVEL_ENGINE_RULES } from '../js/engines/level-rules.js'; import { IslandSim } from '../js/content/isle/isle.js';
import { CanyonSim } from '../js/content/canyon/canyon.js'; import { KingdomSim } from '../js/content/kingdom/kingdom.js'; import { CastleSim } from '../js/content/castle/castle.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
import { countOf } from '../js/definitions/items.js';
loadWeapons();
const recovers=.5; // posture goes down by less than this in one tick anyway
const still=packInput({ loose:true }), asks=packInput({ loose:true, map:LEVEL_ENGINE_RULES.spawn.button }), KEEPS=['health','pots','souls','gun','spin','fallCount','healthPoints','damagePoints','maxHealth','damageFactor','weapon'];
const game=(Sim, god=true, opts={}) => { const g=new Sim({ seed:4, god, ...opts }); g.begin([1]); return g; }, start=g => g.land.at(...g.land.SPAWN.at), away=g => { const [x,z]=start(g); return Math.hypot(g.p.x-x,g.p.z-z); };
// In the middle of the way, hurt, with one mob beaten, the next one after the player, and things they have found.
const onTheWay=Sim => { const g=game(Sim), m=g.state.fighters[3]; Object.assign(g.state.fighters[2],{ state:'dead', health:0, stateTime:9 }); Object.assign(g.p,{ x:m.x+1.5, z:m.z, lastX:m.x+1.5, lastZ:m.z, health:40, posture:30, bag:{ pot:1, ...(Sim===IslandSim?{ gun:1, spin:1 }:{}) }, souls:777, healthPoints:1, maxHealth:125 }); m.health-=5; g.wake(2); g.tick([still]); return g; };

for (const Sim of [IslandSim,CanyonSim,KingdomSim,CastleSim]) {
  test(`respawn, ${Sim.name}: back at the start with everything, and everyone beaten stays beaten`, () => {
    const g=onTheWay(Sim), was=Object.fromEntries(KEEPS.map(k => [k,g.p[k]])); const low=g.p.posture; assert.ok(low>25&&away(g)>5); assert.ok(g.chased); g.events.length=0; g.tick([asks]);
    assert.ok(away(g)<.1); for (const k of KEEPS) assert.equal(g.p[k],was[k],k); assert.ok(Math.abs(g.p.posture-low)<recovers); assert.equal(g.state.fallCount,0); assert.equal(g.state.fighters[2].state,'dead'); assert.equal(g.state.phase,'fight'); assert.ok(g.events.some(e => e.kind==='round'));
    assert.ok(!g.chased); const m=g.state.fighters[3], [x,z]=g.land.at(...g.land.MOBS[2].at); assert.equal(m.mood,'home'); assert.ok(Math.hypot(m.x-x,m.z-z)<.1); assert.equal(m.health,m.maxHealth); for (let n=0;n<120;n++) g.tick([still]); assert.ok(away(g)<.1&&g.p.state==='free'); });
  test(`respawn, ${Sim.name}: from the cannon, the air, the boss's arena, an attack and a drink`, () => {
    const TOP=g => g.land.MOBS.length, from={ load:g => { g.p.cannonTime=.3; g.p.cannonFromX=g.p.x; g.p.cannonFromZ=g.p.z; g.set(g.p,'shot'); }, flight:g => { g.p.cannonTime=2.5; g.set(g.p,'shot'); }, arena:g => { const [x,z]=g.land.at(...g.land.BOSS.at); Object.assign(g.p,{ x:x-5, z, lastX:x-5, lastZ:z, onBossIsland:true }); g.wake(TOP(g)-1); g.state.fighters[TOP(g)].health-=50; },
      attack:g => { g.tick([packInput({ attack:true, loose:true })]); }, drink:g => { g.p.health=50; g.tick([packInput({ item:1, loose:true })]); assert.ok(g.p.drinkTime>=0); }, disarmed:g => { g.p.armed=false; g.p.restAt=0; } };
    for (const [name,go] of Object.entries(from)) { if (Sim===CastleSim&&(name==='load'||name==='flight')) continue; // one walks in there
      const g=game(Sim); go(g); for (let n=0;n<10;n++) g.tick([still]); const pots=countOf(g.p,'pot'); g.tick([asks]); assert.ok(away(g)<.1,name); assert.equal(countOf(g.p,'pot'),pots,name); assert.ok(!g.p.onBossIsland&&g.p.cannonTime<0&&g.p.drinkTime<0&&g.p.armed,name);
      const b=g.state.fighters[TOP(g)]; assert.equal(b.mood,'home',name); assert.equal(b.health,b.maxHealth,name); for (let n=0;n<300;n++) g.tick([still]); assert.ok(away(g)<.1&&g.p.state==='free',name); } });
  test(`respawn, ${Sim.name}: only in God mode, and never with friends`, () => {
    for (const [god,opts,all] of [[false,{},[asks]],[true,{ players:2 },[asks,still]]]) { const g=game(Sim,god,opts), m=g.state.fighters[1]; Object.assign(g.p,{ x:m.x-14, z:m.z, lastX:m.x-14, lastZ:m.z }); const x=g.p.x; for (let n=0;n<5;n++) g.tick(all); assert.equal(g.p.x,x); }
    const g=game(Sim,false), m=g.state.fighters[1]; Object.assign(g.p,{ x:m.x-14, z:m.z, lastX:m.x-14, lastZ:m.z }); g.opts.god=true; g.tick([asks]); assert.ok(away(g)<.1); }); }
