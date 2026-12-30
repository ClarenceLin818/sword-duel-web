import test from 'node:test'; import assert from 'node:assert/strict';
import { BIG, unfair, stands, free } from '../tools/floor.mjs';
// Clarence, 31 Dec 2026, approved the plan "Fair hits for every attack": a big enemy hits with his weapon as one sees it, or with a shock along the ground, and not where nothing is seen. In square metres of floor round him.
// Who isn't here has 0. A limit may only ever go down; a new enemy or attack gets none.
const LIMITS={ chieftain:{ reaper:.8 }, troll:{ sweep:.2 }, wizard:{ crook:.2 }, grandwizard:{ scepter:.2 } };
const G=n => BIG.filter((_,i) => i%2===n);
for (const n of [0,1]) test(`no big enemy hits where nothing of his weapon is seen, ${n+1} of 2`, () => { for (const B of G(n)) for (const [id,[bad,all]] of Object.entries(unfair(B))) { assert.ok(bad<=(LIMITS[B.kit.id]?.[id]||0)+1e-9,`${B.kit.id} ${id}: hits ${bad} of ${all} square metres where nothing is seen`); } });
// He judges his distance: whoever stands still is hit by every blow from anywhere he would start it, and by something that touches them.
test('a player who stands still is hit by every blow of a boss, and his weapon is on them at that moment', () => { const far={ mounted:3, bullhorn:3.7 };
  for (const B of BIG.filter(B => ['toast','orc','paladin','mounted','bullhorn'].includes(B.kit.id))) for (const [id,m] of Object.entries(B.kit.M)) { if (free(B.kit,id)) continue; for (const d of [1.5,2.6,far[B.kit.id]||4.4]) { if (B.kit.id==='mounted'&&id==='cross'&&d>2.6) continue; const got=stands(B,id,d); assert.equal(got.length,m.hits.length,`${B.kit.id} ${id} from ${d}: ${got.length} of ${m.hits.length} blows`); for (const [n,t,off] of got) assert.ok(off<.3,`${B.kit.id} ${id} from ${d}: ${off} m off`); } } });
