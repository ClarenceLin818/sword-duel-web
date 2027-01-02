// The AI opponent and throws that are drawn back: it draws its own, and gets out of the way of others'.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Sim, packInput, loadWeapons, THROW_RULES, WEAPON_IDS } from '../js/rules/sim.js'; import { Bot, BOT_PRESETS } from '../js/rules/bot.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();
const chance=seed => () => (seed=(seed*16807)%2147483647)/2147483647;
const duel=(set, seed, w=0) => { const d=new Sim({ endless:true }); d.state.phase='fight'; const [a,b]=d.state.fighters; a.weapon=b.weapon=WEAPON_IDS[w]; a.x=-2.5; b.x=2.5; a.z=b.z=0; return [d,new Bot(set,chance(seed))]; };
const word=o => packInput({ ...o });
// The player draws back for so long, lets go, and does nothing else. How it ended for the AI.
const thrown=(set, seed, w, draw) => { const [d,bot]=duel({ ...set, pause:99, dash:0 },seed,w), a=d.state.fighters[0]; let how=''; for (let i=0;i<260&&!how;i++) { const block=i<12, attack=i>=11&&(i<14||a.drawTime<draw&&a.state==='attack'); d.tick([packInput({ block, attack }),word(bot.step(d,d.state.fighters[1]))]); how=d.events.find(e => e.move==='throw'&&['hit','block','parry','miss'].includes(e.kind))?.kind??''; } return how; };
const share=(set, draw, kinds) => { let n=0, all=0; for (const w of [0,1,2]) for (let s=1;s<=40;s++) { all++; n+=kinds.includes(thrown(set,s*7919,w,draw)); } return n/all; };
test('the AI dodges a throw that was drawn back more often than a quick one, and Hard more often than Easy', () => {
  const quick=share(BOT_PRESETS.normal,0,['miss']), full=share(BOT_PRESETS.normal,1,['miss']), hard=share(BOT_PRESETS.hard,1,['miss']), easy=share(BOT_PRESETS.easy,1,['miss']);
  assert.ok(full>quick+.1,`${full} ${quick}`); assert.ok(hard>easy+.1,`${hard} ${easy}`); assert.ok(hard<1); });
test('the AI draws some of its own throws back, never on Easy, and always lets go', () => {
  const run=set => { let drawn=0, quick=0; for (let s=1;s<=60;s++) { const [d,bot]=duel({ ...set, throws:set.throws&&1 },s*104729,s%3), f=d.state.fighters[1]; for (let i=0;i<500&&f.armed;i++) d.tick([0+packInput({}),word(bot.step(d,f))]); if (d.events.some(e => e.kind==='release'&&e.by===1)) { if (f.flyPower>0) { drawn++; assert.ok(f.drawTime<THROW_RULES.draw.most); } else quick++; } } return { drawn, quick }; };
  const hard=run(BOT_PRESETS.hard), easy=run(BOT_PRESETS.easy); assert.ok(hard.drawn>3&&hard.quick>3); assert.equal(easy.drawn+easy.quick,0); });
