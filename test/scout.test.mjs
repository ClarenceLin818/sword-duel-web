// The Scout: little health, little posture, three blows, a block and a parry.
import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, Sim } from '../js/rules/sim.js';
import { ScoutSim, SCOUT } from '../js/content/isle/scout/scout.js'; import { MOBS, mobOf } from '../js/engines/mobs.js';
import { needAll } from '../js/definitions/catalog.js'; await needAll();
loadWeapons();

test('the list of opponents: ids and names differ, the first is the duelist, and an unknown one falls back to it', () => {
  assert.equal(MOBS[0].id,'duelist'); assert.equal(MOBS[0].Sim,Sim); for (const k of ['id','name']) assert.equal(new Set(MOBS.map(m => m[k])).size,MOBS.length); assert.equal(mobOf('nobody'),MOBS[0]); assert.equal(mobOf(undefined),MOBS[0]);
});

test('the stick has its own wooden sounds, and every one of them is there', async () => {
  const { SCOUT }=await import('../js/content/isle/scout/scout.js'), { ARMS }=await import('../js/rules/sim.js'), { existsSync }=await import('node:fs');
  assert.deepEqual(Object.keys(ARMS.stick.sounds).sort(),['block','hit','parry']); assert.equal(ARMS.stick.sounds,SCOUT.sounds); assert.ok(!ARMS.quillblade?.sounds);
  for (const n of Object.values(SCOUT.sounds)) assert.ok(existsSync(new URL(`../sounds/${n}1.flac`,import.meta.url)),n);
});
