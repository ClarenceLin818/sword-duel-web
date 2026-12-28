// docs/ROSTER.md shows every weapon's, mob's and boss's numbers side by side. It is written by tools/roster.mjs, and this checks that it was written after the last change.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { roster } from '../tools/roster.mjs';
test('docs/ROSTER.md is up to date: run "node tools/roster.mjs" after changing health, posture or damage', () => { assert.equal(fs.readFileSync(new URL('../docs/ROSTER.md',import.meta.url),'utf8'),roster()); });
