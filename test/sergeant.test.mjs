// The Scout Sergeant: twice the Scout's health and posture, five blows with two sticks, a block and a parry.
import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, packInput, packBotInput, NO_INPUT, FIGHT_RULES } from '../js/rules/sim.js';
import { SCOUT } from '../js/content/isle/scout/scout.js'; import { SERGEANT, SergeantSim, sergeantBot } from '../js/content/isle/sergeant/sergeant.js'; import { Bot, BOT_PRESETS } from '../js/rules/bot.js'; import { samplePose, EXTRA_CLIPS } from '../js/definitions/moves.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();
const seeded=s => () => ((s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0)>>>0)/4294967296, BLOWS=['slash1','slash2','slash3','slash4','slash5'];
const fight=(w=0, gap=1.4) => { const sim=new SergeantSim({ practice:true, mob:'sergeant' }); sim.begin([w,0],0); sim.state.phase='fight'; sim.state.fightTime=5; const [a,b]=sim.state.fighters; a.x=-gap/2; b.x=gap/2; return sim; };

test('he has twice the health of the Scout and takes twice as many parries', () => { const f=fight().state.fighters[1]; assert.equal(f.health,2*SCOUT.health); assert.equal(f.maxHealth,2*SCOUT.health); assert.equal(Math.ceil(f.maxPosture/SCOUT.parried),2); assert.equal(SERGEANT.basic,SCOUT.basic); });
test('the whole combo comes in order from one press after another, can be blocked once from an empty bar, and each blow leaves time to put the block up', () => {
  const sim=fight(0,1.5), hits=[]; let k=0; for (let i=0;i<60*4;i++) { sim.tick(packInput({ block:true }),NO_INPUT,() => packBotInput(packInput({ attack:k++%6<3, block:false }))); for (const e of sim.events.splice(0)) if (e.kind==='block') hits.push([e.move,sim.state.fightTime]); if (hits.length===5) break; }
  assert.deepEqual(hits.map(h => h[0]),BLOWS); assert.notEqual(sim.state.fighters[0].state,'stagger'); for (let i=1;i<5;i++) assert.ok(hits[i][1]-hits[i-1][1]>FIGHT_RULES.light[1]+.15,`${i} ${hits[i][1]-hits[i-1][1]}`);
});
test('left alone with an opponent who stands still, he uses the whole combo often, and only as much as the menu asks for', () => {
  for (const [choice,most] of [['any',5],[1,1],[5,5]]) { const sim=fight(0,2), bot=new Bot(sergeantBot({ ...BOT_PRESETS.easy, mode:'full', attackChoice:choice, hold:false }),seeded(5)), seen=[]; sim.opts.endless=true; for (let i=0;i<60*120;i++) { sim.tick(NO_INPUT,NO_INPUT,() => packBotInput(packInput(bot.step(sim,sim.state.fighters[1])))); bot.logAt=0; for (const e of sim.events.splice(0)) if (e.kind==='swing') seen.push(+e.move.slice(5)); }
    assert.equal(Math.max(...seen),most); const strings=seen.filter(n => n===1).length, whole=seen.filter(n => n===5).length; if (choice==='any') assert.ok(whole>strings*.25&&whole<strings*.75,`${whole} of ${strings}`); if (choice===5) assert.ok(whole>=strings-1); } });
test('every clip of his is whole, always has a stick in each hand, and each blow starts where the one before it goes on', () => {
  let n=0; for (const id in EXTRA_CLIPS) if (id.startsWith('twigs_')) { n++; for (let t=0;t<=EXTRA_CLIPS[id].total;t+=.02) { const q=samplePose(id,t); for (const v of Object.values(q).flat()) assert.ok(Number.isFinite(v),id); assert.ok(q.ld&&q.le&&q.lw===0,id); assert.ok(Math.hypot(...q.ld)>.3&&Math.hypot(...q.d)>.3,`${id} ${t}`); } } assert.ok(n>25);
  for (let i=1;i<5;i++) { const a=EXTRA_CLIPS['twigs_slash'+i], p=samplePose('twigs_slash'+i,a.chain), q=samplePose('twigs_slash'+(i+1),0); for (const c of ['g','d','l','ld','c','p']) p[c].forEach((v,j) => assert.ok(Math.abs(v-q[c][j])<(c==='c'?1:.02),`${i+1} ${c}`)); }
});
