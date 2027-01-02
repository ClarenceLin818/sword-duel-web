import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { PATHS, pathOf } from '../tools/scripts.mjs';
import { VERSION } from '../js/definitions/version.js'; import { ownFiles, mapsOf } from '../tools/changed-maps.mjs'; import { LEVELS } from '../js/definitions/catalog.js';
const text=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'), scripts=Object.values(PATHS);
test('index.html knows every script (node tools/files.mjs), and the number of the version stands there and nowhere else', () => {
  const page=text('index.html'); assert.deepEqual(/files='([^']*)'/.exec(page)[1].split(' '),scripts.map(f => f.slice(3,-3)).sort()); assert.ok(VERSION>=128);
  assert.equal(page.match(/data-version="/g).length,1); assert.ok(!/\?v=\d/.test(page)); for (const f of scripts) if (f!==pathOf('blades')) assert.ok(!/VERSION *= *\d/.test(text(f)),f); });
test('no two scripts have the same name, in whatever folders they are', () => { const all=fs.readdirSync(new URL('../js/',import.meta.url),{ recursive:true }).filter(f => f.endsWith('.js')); assert.equal(all.length,scripts.length); });
test('every script is imported by its plain path, without a number of its own, or the page could not give it the number', () => {
  for (const f of scripts) for (const [,from] of text(f).matchAll(/(?:from |import |import\()'([^']+)'/g)) assert.ok(from==='three'||/^\.\.?\//.test(from)&&scripts.includes(path.posix.join(path.posix.dirname(f),from)),`${f}: ${from}`); });
test('the light of every place is that of The Saltworks', async () => {
  const src=text('js/drawing/arena.js'), LIGHT=new Function('return '+/export const LIGHT=(.*);\n/.exec(src)[1])(), J=JSON.parse(text('data/saltworks.json'));
  assert.deepEqual(LIGHT.toon.bandsByNdotL,J.toon.bandsByNdotL.map(({ above, linearBrightness }) => ({ above, linearBrightness }))); assert.equal(LIGHT.toon.shadeTint,J.toon.shadeTint); const { pitch, yaw }=J.sun.rotation; assert.deepEqual(LIGHT.sun.rotation,{ pitch, yaw }); });
test('the slow tests of a map run after a change to its places, land, world or card, and of no map after one to the fight, the level engine or an enemy', () => { const own=ownFiles();
  for (const { id } of LEVELS) for (const end of ['-places','-map','-world','-barriers','-card']) assert.ok(own[id].some(f => f.endsWith(end)),`${id} has no file ${end}`);
  for (const f of ['sim','level-rules','boss','sumo','weapon-classes','view']) assert.deepEqual(mapsOf([`js/${f}.js`]),[],f); assert.deepEqual(mapsOf(['js/content/castle/castle-places.js','x.md']),['castle']); assert.deepEqual(mapsOf(['data/x.json']),LEVELS.map(l => l.id)); });
