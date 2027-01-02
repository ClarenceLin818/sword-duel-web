// Which system may use which (tools/layers.mjs). Both limits only go down: whoever removes a wrong import lowers its limit here.
import test from 'node:test'; import assert from 'node:assert/strict'; import { MAY, placeOf, crossings } from '../tools/layers.mjs'; import { SCRIPTS } from '../tools/scripts.mjs';
const WRONG=15, ACROSS=24;
test('every script is in the folder of a system, and in content/ in that of a map', () => { const maps=new Set(SCRIPTS.filter(f => f.endsWith('-card')).map(f => placeOf(f).split('/')[1]));
  for (const f of SCRIPTS) { const [system,sub]=placeOf(f).split('/'); assert.ok(system in MAY,`${f} is in no system's folder: ${placeOf(f)||'js'}`); if (system==='content') assert.ok(maps.has(sub),`${f}: no map has the folder ${sub}`); } });
test('no script uses a system it may not use, or another map, beyond those that did from the start (node tools/layers.mjs lists them)', () => { const { wrong, across }=crossings();
  assert.ok(wrong.length<=WRONG,`${wrong.length} the wrong way, at most ${WRONG}:\n${wrong.join('\n')}`); assert.ok(across.length<=ACROSS,`${across.length} from one map to another, at most ${ACROSS}:\n${across.join('\n')}`);
  assert.deepEqual([wrong.length,across.length],[WRONG,ACROSS],'fewer than the limit: lower it here'); });
