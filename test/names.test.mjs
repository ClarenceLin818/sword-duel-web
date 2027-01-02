// The code gets easier to read, never harder: one-letter names and long lines may only become fewer. The limits are in test/names.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { countBySystem, countIn, limits } from '../tools/names.mjs';

test('no system gets more one-letter names or long lines than it has', () => {
  const allowed = limits();
  for (const [system, counts] of Object.entries(countBySystem())) {
    for (const kind of ['oneLetter', 'longLines']) {
      const limit = allowed[system]?.[kind] ?? 0;
      assert.ok(counts[kind] <= limit, `js/${system} has ${counts[kind]} ${kind}, and ${limit} are allowed. `
        + 'Use full words and shorter lines, see node tools/names.mjs');
    }
  }
});

test('the count sees one-letter names, and not coordinates, text, comments or fields', () => {
  assert.equal(countIn('const f = 1; use(f);').oneLetter, 2);
  assert.equal(countIn("const fighter = { x: 1, k: 2 }; // f is not used\nshow('f', fighter.x, i);").oneLetter, 0);
  assert.equal(countIn('a'.repeat(141)).longLines, 1);
});
