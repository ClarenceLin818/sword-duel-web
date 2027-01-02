// The shared files of js/app ask the mode that is on (js/app/modes/) what is different in it, and never which one it is.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const APP = new URL('../js/app/', import.meta.url);
const SWITCH = /\b(?:G|game)\.(?:boss|island|brawl|pair|crew)\b/;
const listScripts = folder =>
  fs.readdirSync(new URL(folder, APP), { withFileTypes: true }).flatMap(entry => {
    if (entry.isDirectory()) return listScripts(`${folder}${entry.name}/`);
    return entry.name.endsWith('.js') ? [folder + entry.name] : [];
  });

test('no file of js/app asks which mode the game is in', () => {
  const asking = listScripts('./').filter(name => SWITCH.test(fs.readFileSync(new URL(name, APP), 'utf8')));
  assert.deepEqual(asking, []);
});

test('whatever a shared file asks of a mode, every mode can answer', () => {
  const base = fs.readFileSync(new URL('modes/fight-mode.js', APP), 'utf8');
  // Only asked of the modes that have them: how each is started, and the gifts and the end of an online fight.
  const own = ['createSim', 'restart', 'lessonInputs', 'opponentRecord', 'acceptGift', 'declineGift', 'friends', 'aloneWords'];
  const missing = new Set();
  for (const name of listScripts('./')) {
    if (name.includes('/modes/')) continue;
    for (const [, member] of fs.readFileSync(new URL(name, APP), 'utf8').matchAll(/\b(?:G|game)\.fight\.(\w+)/g))
      if (!own.includes(member) && !new RegExp(`^  (?:get )?${member}\\b`, 'm').test(base)) missing.add(member);
  }
  assert.deepEqual([...missing], []);
});
