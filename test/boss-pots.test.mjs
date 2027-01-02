import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, packInput, NO_INPUT } from '../js/rules/sim.js';
import { BOSSES } from '../js/engines/bosses.js';
import { LEVEL_ENGINE_RULES } from '../js/engines/level-rules.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
import { countOf } from '../js/definitions/items.js';
loadWeapons();
const heal=packInput({ item:LEVEL_ENGINE_RULES.pot.no });
const fight=(B, opts={}) => { const g=new B.Sim({ seed:1, ...opts }), n=opts.players||1; g.begin(Array(n).fill('quillblade')); const all=a => n>1?g.tick([a,...Array(n-1).fill(NO_INPUT)]):g.tick(a,NO_INPUT); while (g.state.phase!=='fight') all(NO_INPUT); g.state.fighters[1].restLeft=1e9; return [g,all]; };
for (const B of BOSSES) test(`${B.name}: three healing pots, each for half the health, and three again at the next try`, () => {
  const [g,tick]=fight(B), p=g.state.fighters[0]; assert.equal(countOf(p,'pot'),LEVEL_ENGINE_RULES.pot.begins); p.health=10; tick(heal); for (let i=0;i<80;i++) tick(NO_INPUT); assert.equal(countOf(p,'pot'),2); assert.equal(p.health,60);
  p.bag={ ...p.bag, pot:0 }; p.health=10; tick(heal); for (let i=0;i<80;i++) tick(NO_INPUT); assert.equal(p.health,10); g.round([packInput({}),NO_INPUT]); assert.equal(countOf(g.state.fighters[0],'pot'),3); });
test('boss fight together: each player drinks their own pot, and a friend keeps theirs', () => { const [g,tick]=fight(BOSSES[0],{ players:2 }), p=g.state.fighters[0], q=g.state.fighters[2]; p.health=10; tick(heal); for (let i=0;i<80;i++) tick(NO_INPUT); assert.equal(p.health,60); assert.equal(countOf(p,'pot'),2); assert.equal(countOf(q,'pot'),3); });
