// The jump attack against mobs: what it takes from them, and how they step aside from it.
import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, packInput, packBotInput, NO_INPUT, WEAPON_STATS, WEAPON_IDS } from '../js/rules/sim.js';
import { MOBS } from '../js/engines/mobs.js'; import { Bot, BOT_PRESETS } from '../js/rules/bot.js'; import { samplePose, HEADINGS } from '../js/definitions/moves.js'; import { SIDESTEP_DISTANCE } from '../js/definitions/numbers.js';
import { IslandSim } from '../js/content/isle/isle.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();
const seeded=s => () => { s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const SMALL=['scout','orcclub','orcaxe','knight','peasant','samurai','sergeant','hatamoto'], mob=id => MOBS.find(m => m.id===id);
const fight=(id, w=0, gap=3) => { const sim=new (mob(id).Sim)({ practice:true, mob:id }); sim.begin([w,0],0); sim.state.phase='fight'; sim.state.fightTime=5; const [a,b]=sim.state.fighters; a.x=-gap/2; b.x=gap/2; return sim; };
const leap=(sim, i, at=14) => { const me=sim.state.fighters[0]; return packInput({ forward:1, jump:i<3, attack:i>=at&&i<at+4 }); };
const swing=(sim, move) => { const f=sim.state.fighters[0]; f.state='attack'; f.move=move; f.hasHit=false; sim.state.pauseLeft=0; return sim.resolve(0,move); };

test('one jump attack beats no mob from full health but the Wizard, and two beat the Scout and everyone like him', () => {
  for (const id of ['scout','depraved','orcclub','orcaxe','knight','peasant','samurai','archer','troll','bullhorn','sumo','mounted','grandwizard','sergeant','hatamoto']) for (const w of [0,1,2]) for (const gap of [1,1.7]) {
    const sim=fight(id,w,gap), m=sim.state.fighters[1], full=m.health; assert.equal(swing(sim,'jumpAttack'),'hit'); assert.equal(full-m.health,16,id); assert.notEqual(m.state,'dead',id);
    if (full<=32) { swing(sim,'jumpAttack'); assert.equal(m.state,'dead',id); } } });
test('against the duelist the jump attack is as strong as before', () => { for (const [w,id] of WEAPON_IDS.entries()) { const sim=fight('duelist',w,1.7); swing(sim,'jumpAttack'); assert.equal(100-sim.state.fighters[1].health,WEAPON_STATS[id].M.jumpAttack.damage); } });
test('a mob steps aside only from a jump attack, whatever buttons he is given', () => {
  for (const id of SMALL) { const sim=fight(id,0,3), press=packBotInput(packInput({ dash:true, side:1 })); for (let i=0;i<120;i++) sim.tick(packInput({ attack:i<20&&i%20<3, jump:i===50||i===51 }),NO_INPUT,() => i%2?press:packBotInput(NO_INPUT)); assert.ok(!sim.events.some(e => e.kind==='dash'),id); } });
test('stepping aside in time gets every small mob out of the way of every weapon, to either side, and it is his feet that save him', () => {
  for (const id of SMALL) for (const w of [0,1,2]) for (const side of [-1,1]) { const sim=fight(id,w,3), m=sim.state.fighters[1]; let pressed=0;
    for (let i=0;i<70;i++) sim.tick(leap(sim,i),NO_INPUT,() => packBotInput(packInput(sim.sidesteps(m)&&sim.state.fighters[0].stateTime>.36&&!pressed++?{ dash:true, side }:{})));
    const steps=sim.events.filter(e => e.kind==='dash'&&e.by===1); assert.equal(steps.length,1,id); assert.ok(!sim.events.some(e => e.kind==='hit'),`${id} ${w} ${side}`); assert.ok(sim.events.some(e => e.kind==='miss'&&e.move==='jumpAttack')); assert.ok(Math.abs(Math.abs(m.z)-SIDESTEP_DISTANCE)<.7,`${id} ${m.z}`); }
  const sim=fight('scout',0,1.6), m=sim.state.fighters[1]; sim.set(m,'dash'); m.stateTime=.1; assert.equal(sim.dodged(sim.state.fighters[0],WEAPON_STATS.quillblade.M.slash1),false); });
test('the more jump attacks, the more often he steps aside, by difficulty, and on Normal and Hard he strikes back', () => {
  const run=level => { let first=0, later=0, seen=0, back=0; for (let n=0;n<60;n++) { const sim=fight('knight',0,3), bot=new Bot(mob('knight').bot({ ...BOT_PRESETS[level], mode:'full', attackChoice:'any', hold:false }),seeded(n*31+7)); sim.opts.endless=true; const did=[];
      for (let i=0;i<60*8;i++) { const p=sim.state.fighters[0], b=packInput({ forward:1, jump:sim.canMove(p,'jump')&&sim.dist()<4.2&&i%8<4, attack:p.state==='jump'&&p.stateTime>.22&&i%8<4 }); sim.tick(b,NO_INPUT,() => packBotInput(packInput(bot.step(sim,sim.state.fighters[1])))); bot.logAt=0;
        for (const e of sim.events.splice(0)) { if (e.kind==='swing'&&e.by===0) did.push(0); if (e.kind==='dash'&&e.by===1) did[did.length-1]=1; if (e.kind==='hit'&&e.by===0) back++; } }
      first+=did[0]; later+=did.slice(3).reduce((a,x) => a+x,0); seen+=did.length-3; } return { first:first/60, later:later/seen, back }; };
  const [e,n,h]=['easy','normal','hard'].map(run); for (const r of [e,n,h]) assert.ok(r.later>r.first&&r.later<.9,JSON.stringify([e,n,h])); assert.ok(e.first<n.first&&n.first<=h.first,JSON.stringify([e,n,h])); assert.equal(e.back,0); assert.ok(n.back>20&&h.back>n.back,JSON.stringify([e,n,h])); });
test('the step has a clip in every direction, for every small mob, whole and with his own stance at both ends', () => {
  for (const id of SMALL) { const type=WEAPON_STATS[fight(id).state.fighters[1].weapon].type; for (const way of Object.keys(HEADINGS)) { for (let t=0;t<=.36;t+=.02) for (const v of Object.values(samplePose(`${type}_dash${way}`,t)).flat()) assert.ok(Number.isFinite(v),`${type} ${way}`);
    const a=samplePose(`${type}_dash${way}`,0), b=samplePose(`${type}_block`,0); for (const c of ['p','g','d']) a[c].forEach((v,i) => assert.ok(Math.abs(v-b[c][i])<.02,`${type} ${way} ${c}`)); } } });
test('in a level he steps aside as well', () => {
  const g=new IslandSim({ seed:4, level:'hard' }); g.begin([0]); const p=g.p, m=g.state.fighters[1]; for (let n=2;n<g.state.fighters.length-1;n++) Object.assign(g.state.fighters[n],{ state:'dead', health:0, stateTime:9, mood:'home' }); Object.assign(p,{ x:m.x-3, z:m.z, lastX:m.x-3, lastZ:m.z }); g.wake(0); let steps=0;
  for (let i=0;i<60*20;i++) { p.health=100; m.health=m.maxHealth; const d=Math.hypot(m.x-p.x,m.z-p.z); g.tick([packInput({ foe:1, forward:1, jump:p.state==='free'&&d<4.2&&i%8<4, attack:p.state==='jump'&&p.stateTime>.22&&i%8<4 })]); steps+=g.events.splice(0).filter(e => e.kind==='dash'&&e.by===1).length; g.B.forEach(b => { if (b) b.logAt=0; }); } assert.ok(steps>1,`${steps}`); });
