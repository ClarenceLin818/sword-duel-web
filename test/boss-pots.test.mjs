import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons, pack, NEUTRAL } from '../js/sim.js';
import { BOSSES } from '../js/bosses.js';
import { ISLAND } from '../js/island.js';
import { needAll } from '../js/catalog.js'; await needAll();
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const heal=pack({ rematch:true });
const fight=(B, opts={}) => { const g=new B.Sim({ seed:1, ...opts }), n=opts.players||1; g.begin(Array(n).fill('quillblade')); const all=a => n>1?g.tick([a,...Array(n-1).fill(NEUTRAL)]):g.tick(a,NEUTRAL); while (g.s.phase!=='fight') all(NEUTRAL); g.s.f[1].wait=1e9; return [g,all]; };
for (const B of BOSSES) test(`${B.name}: three healing pots, each for half the health, and three again at the next try`, () => {
  const [g,tick]=fight(B), p=g.s.f[0]; assert.equal(p.pots,ISLAND.pot.count); p.health=10; tick(heal); for (let i=0;i<80;i++) tick(NEUTRAL); assert.equal(p.pots,2); assert.equal(p.health,60);
  p.pots=0; p.health=10; tick(heal); for (let i=0;i<80;i++) tick(NEUTRAL); assert.equal(p.health,10); g.round([pack({}),NEUTRAL]); assert.equal(g.s.f[0].pots,3); });
test('boss fight together: each player drinks their own pot, and a friend keeps theirs', () => { const [g,tick]=fight(BOSSES[0],{ players:2 }), p=g.s.f[0], q=g.s.f[2]; p.health=10; tick(heal); for (let i=0;i<80;i++) tick(NEUTRAL); assert.equal(p.health,60); assert.equal(p.pots,2); assert.equal(q.pots,3); });
