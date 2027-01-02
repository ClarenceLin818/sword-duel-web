// Which system may use which (tools/layers.mjs). Both limits only go down: whoever removes a wrong import lowers its limit here.
import test from 'node:test'; import assert from 'node:assert/strict'; import { placesOf, crossings } from '../tools/layers.mjs'; import { SCRIPTS } from '../tools/scripts.mjs';
const WRONG=15, ACROSS=24;
test('every script belongs to exactly one system: a new one gets its place in tools/layers.mjs', () => { for (const f of SCRIPTS) assert.equal(placesOf(f).length,1,`js/${f}.js: ${placesOf(f).join(', ')||'no place'}`); });
test('no script uses a system it may not use, or another map, beyond those that did from the start (node tools/layers.mjs lists them)', () => { const { wrong, across }=crossings();
  assert.ok(wrong.length<=WRONG,`${wrong.length} the wrong way, at most ${WRONG}:\n${wrong.join('\n')}`); assert.ok(across.length<=ACROSS,`${across.length} from one map to another, at most ${ACROSS}:\n${across.join('\n')}`);
  assert.deepEqual([wrong.length,across.length],[WRONG,ACROSS],'fewer than the limit: lower it here'); });
