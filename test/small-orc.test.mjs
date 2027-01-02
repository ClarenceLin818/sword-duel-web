// The two orcs, the Knight and the Peasant: the Scout's health, posture and damage, three blows, each with a weapon of his own. All but the Peasant block and parry.
import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, packInput, packBotInput, NO_INPUT } from '../js/rules/sim.js';
import { SCOUT } from '../js/content/isle/scout/scout.js'; import { smallEnemyBot } from '../js/engines/small-enemies/small-enemy.js'; import { KNIGHT } from '../js/content/kingdom/knight/knight.js'; import { PEASANT } from '../js/content/castle/peasant/peasant.js'; import { mobById } from '../js/engines/mobs.js'; import { Bot, BOT_PRESETS } from '../js/rules/bot.js';
import { ORCS } from '../js/content/canyon/orcs/small-orc.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();
const THEY={ ...ORCS, knight:KNIGHT, peasant:PEASANT };
const seeded=s => () => ((s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0)>>>0)/4294967296;
test('their posture is the Scout’s, their damage too but for the Club and the Hoe, which hurt more, and they have one more basic hit of health, but for the Peasant', () => { for (const [id,s] of Object.entries(THEY)) assert.equal(s.health,SCOUT.health+(id==='peasant'?0:SCOUT.basic),id); for (const s of Object.values(THEY)) for (const k of ['posture','basic','parried']) assert.deepEqual(s[k],SCOUT[k],k); for (const [id,s] of Object.entries(THEY)) for (const k of ['damage','cost']) if (id==='orcclub'||id==='peasant') s[k].forEach((v,i) => assert.ok(k==='damage'?v>SCOUT[k][i]:v>=SCOUT[k][i],`${id} ${k}`)); else assert.deepEqual(s[k],SCOUT[k],`${id} ${k}`); });
test('the Peasant only ever walks, however far away the player is, and the Knight runs', () => {
  const top=id => { const sim=new (mobById(id).Sim)({ practice:true, mob:id }); sim.begin([0,0],0); sim.state.phase='fight'; sim.state.fightTime=5; const [a,b]=sim.state.fighters; a.x=-6; b.x=6; const bot=new Bot(smallEnemyBot({ ...BOT_PRESETS.hard, mode:'full', attackChoice:'any', hold:false }),seeded(5)); let v=0, near=99;
    for (let i=0;i<60*10;i++) { sim.tick(NO_INPUT,NO_INPUT,() => packBotInput(packInput({ ...bot.step(sim,b), sprint:true }))); if (b.state==='free') v=Math.max(v,Math.hypot(b.velocityX,b.velocityZ)); near=Math.min(near,sim.dist()); } return [v,near]; };
  const [v,near]=top('peasant'); assert.ok(v>1.5&&v<=PEASANT.stride+1e-6,'he goes at '+v); assert.ok(near<2,'and gets to the player: '+near); assert.ok(top('knight')[0]>4.5);
});
