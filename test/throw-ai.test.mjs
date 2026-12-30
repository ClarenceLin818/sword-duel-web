// The AI opponent and throws that are drawn back: it draws its own, and gets out of the way of others'.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Sim, pack, loadWeapons, THROW, WEAPON_IDS } from '../js/sim.js'; import { Bot, PRESETS } from '../js/bot.js';
import { needAll } from '../js/catalog.js'; await needAll();
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const chance=seed => () => (seed=(seed*16807)%2147483647)/2147483647;
const duel=(set, seed, w=0) => { const d=new Sim({ endless:true }); d.s.phase='fight'; const [a,b]=d.s.f; a.w=b.w=WEAPON_IDS[w]; a.x=-2.5; b.x=2.5; a.z=b.z=0; return [d,new Bot(set,chance(seed))]; };
const word=o => pack({ ...o });
// The player draws back for so long, lets go, and does nothing else. How it ended for the AI.
const thrown=(set, seed, w, draw) => { const [d,bot]=duel({ ...set, pause:99, dash:0 },seed,w), a=d.s.f[0]; let how=''; for (let i=0;i<260&&!how;i++) { const block=i<12, attack=i>=11&&(i<14||a.drawFor<draw&&a.state==='attack'); d.tick([pack({ block, attack }),word(bot.step(d,d.s.f[1]))]); how=d.events.find(e => e.move==='throw'&&['hit','block','parry','miss'].includes(e.kind))?.kind??''; } return how; };
const share=(set, draw, kinds) => { let n=0, all=0; for (const w of [0,1,2]) for (let s=1;s<=40;s++) { all++; n+=kinds.includes(thrown(set,s*7919,w,draw)); } return n/all; };
test('the AI dodges a throw that was drawn back more often than a quick one, and Hard more often than Easy', () => {
  const quick=share(PRESETS.normal,0,['miss']), full=share(PRESETS.normal,1,['miss']), hard=share(PRESETS.hard,1,['miss']), easy=share(PRESETS.easy,1,['miss']);
  assert.ok(full>quick+.1,`${full} ${quick}`); assert.ok(hard>easy+.1,`${hard} ${easy}`); assert.ok(hard<1); });
test('the AI draws some of its own throws back, never on Easy, and always lets go', () => {
  const run=set => { let drawn=0, quick=0; for (let s=1;s<=60;s++) { const [d,bot]=duel({ ...set, throws:set.throws&&1 },s*104729,s%3), f=d.s.f[1]; for (let i=0;i<500&&f.armed;i++) d.tick([0+pack({}),word(bot.step(d,f))]); if (d.events.some(e => e.kind==='release'&&e.by===1)) { if (f.flyK>0) { drawn++; assert.ok(f.drawFor<THROW.draw.most); } else quick++; } } return { drawn, quick }; };
  const hard=run(PRESETS.hard), easy=run(PRESETS.easy); assert.ok(hard.drawn>3&&hard.quick>3); assert.equal(easy.drawn+easy.quick,0); });
