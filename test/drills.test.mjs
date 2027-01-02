// The attack the player chooses for a boss to repeat (js/rules/drills.js).
import test from 'node:test';
import assert from 'node:assert/strict';

import { loadWeapons, NO_INPUT } from '../js/rules/sim.js';
import { BOSSES } from '../js/engines/bosses.js';
import { drillsOf, drillCalled } from '../js/rules/drills.js';
import { FightRecorder, replayFight, writeLog, readLog } from '../js/online/fight-log.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();

const fight=(b, opts) => { const sim=new b.Sim({ seed:5, god:true, ...opts }); sim.begin([0,0],b.kit.spec.map); return sim; };
const swings=(sim, seconds) => { const out=[]; for (let i=0;i<seconds*60;i++) { sim.tick(NO_INPUT); for (const e of sim.events.splice(0)) if (e.kind==='swing'&&e.by===1) out.push(e.move); } return out; };
const AFTER={ sprint:'pounce', leapback:'fling1' };
const toast=BOSSES[0], orc=BOSSES.find(b => b.kit.id==='orc');

test('every attack of every boss can be chosen, has a name of its own, and is all he does',() => {
  for (const b of BOSSES) { const all=drillsOf(b.kit); assert.ok(all.length>5); assert.equal(new Set(all.map(o => o.id)).size,all.length); assert.equal(new Set(all.map(o => o.name)).size,all.length,b.name);
    for (const o of all) { assert.ok(o.name&&!/undefined/.test(o.name)); const got=swings(fight(b,{ only:o.id }),30); assert.ok(got.length>=4,`${b.name}, ${o.name}: only ${got.length} in 30 seconds`);
      const names=new Set([...o.moves,...b.kit.drills?.skip||[],...o.moves.map(k => AFTER[k]).filter(Boolean)].map(k => b.kit.M[k].name)); /* what follows a grab or a run belongs to it */ assert.ok(got.every(k => names.has(b.kit.M[k].name)),`${b.name}, ${o.name}: also did ${got}`); } } });

test('an attack of the second phase starts that phase, and one that both have doesn’t',() => {
  const storm=drillsOf(orc.kit).find(o => o.hot); assert.ok(storm); const a=fight(orc,{ only:storm.id }); swings(a,12); assert.equal(a.state.fighters[1].enraged,true); assert.equal(a.state.fighters[1].health,a.state.fighters[1].maxHealth);
  const b=fight(orc,{ only:'chop' }); swings(b,12); assert.equal(b.state.fighters[1].enraged,false); });

test('it can change during a fight, and back to all attacks',() => {
  const sim=fight(toast,{ only:'poke' }); assert.deepEqual([...new Set(swings(sim,15))],['poke']); sim.opts.only='spin'; swings(sim,4); assert.deepEqual([...new Set(swings(sim,15))],['spin']); sim.opts.only=''; assert.ok(new Set(swings(sim,40)).size>3); });

test('with friends, or an attack he doesn’t have, he does everything',() => {
  assert.equal(fight(toast,{ only:'poke', players:2 }).only,null); assert.equal(drillCalled(toast.kit,'nonsense'),null); assert.equal(drillCalled(toast.kit,''),null);
  const plain=swings(fight(toast,{}),30); assert.deepEqual(swings(fight(toast,{ only:'nonsense' }),30),plain); });

test('a fight log keeps what he was told to repeat, and plays back the same',() => {
  const sim=fight(orc,{ only:'hurl', god:false }), L=new FightRecorder(sim,[0,0],orc.kit.spec.map,5,orc.id); for (let i=0;i<900;i++) { if (i===500) sim.opts.only='stomp'; sim.tick(NO_INPUT); L.tick(NO_INPUT,NO_INPUT,[]); }
  const log=readLog(writeLog(L.done({}),1)); assert.deepEqual(log.only,[[0,'hurl'],[500,'stomp']]); const again=replayFight(log,() => {}); assert.deepEqual(again.state.fighters[1],sim.state.fighters[1]); });
