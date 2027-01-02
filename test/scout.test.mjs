// The Scout: little health, little posture, three blows, a block and a parry.
import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, Sim } from '../js/rules/sim.js';
import { ScoutSim, SCOUT } from '../js/content/isle/scout/scout.js'; import { MOBS, mobById } from '../js/engines/mobs.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();

test('the list of opponents: ids and names differ, the first is the duelist, and an unknown one falls back to it', () => {
  assert.equal(MOBS[0].id,'duelist'); assert.equal(MOBS[0].Sim,Sim); for (const k of ['id','name']) assert.equal(new Set(MOBS.map(m => m[k])).size,MOBS.length); assert.equal(mobById('nobody'),MOBS[0]); assert.equal(mobById(undefined),MOBS[0]);
});

test('the stick has its own wooden sounds, and every one of them is there', async () => {
  const { SCOUT }=await import('../js/content/isle/scout/scout.js'), { WEAPON_STATS }=await import('../js/rules/sim.js'), { existsSync }=await import('node:fs');
  assert.deepEqual(Object.keys(WEAPON_STATS.stick.sounds).sort(),['block','hit','parry']); assert.equal(WEAPON_STATS.stick.sounds,SCOUT.sounds); assert.ok(!WEAPON_STATS.quillblade?.sounds);
  for (const n of Object.values(SCOUT.sounds)) assert.ok(existsSync(new URL(`../sounds/${n}1.flac`,import.meta.url)),n);
});
