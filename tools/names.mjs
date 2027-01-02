// Counts what makes the code hard to read, per system: uses of one-letter names, and lines longer than 140 characters. test/names.test.mjs holds every system to its limits in test/names.json.
//   node tools/names.mjs           the counts, and the scripts with most of them
//   node tools/names.mjs --write   lowers the limits to what the code has now; it never raises one
import fs from 'node:fs';
import { SCRIPTS, textOf } from './scripts.mjs';
import { placeOf } from './layers.mjs';

const LIMITS = new URL('../test/names.json', import.meta.url);
const LONGEST_LINE = 140;
// Written by tools, or joined from animation files: nobody reads or edits these by hand.
const isGenerated = name => /-(objects|barriers)$/.test(name) || name === 'blades' || name === 'moves';
// Coordinates and a loop's counter are clear as they are.
const ONE_LETTER = /(?<![\w$.'])(?![xyzi]\b)[A-Za-z](?![\w$'])(?!\s*:(?!:))/g;

const withoutTextAndComments = code => code
  .replace(/'(?:[^'\\\n]|\\.)*'/g, '""')
  .replace(/(^|\s)\/\/.*$/gm, '');

export function countIn(code) {
  return {
    oneLetter: (withoutTextAndComments(code).match(ONE_LETTER) || []).length,
    longLines: code.split('\n').filter(line => line.length > LONGEST_LINE).length,
  };
}

export const limits = () => JSON.parse(fs.readFileSync(LIMITS, 'utf8'));

export function countBySystem() {
  const systems = {};
  for (const name of SCRIPTS.filter(script => !isGenerated(script))) {
    const counts = countIn(textOf(name));
    const total = systems[placeOf(name).split('/')[0]] ??= { oneLetter: 0, longLines: 0 };
    total.oneLetter += counts.oneLetter;
    total.longLines += counts.longLines;
  }
  return systems;
}

function lowerLimits(counts) {
  const old = fs.existsSync(LIMITS) ? limits() : {};
  const lower = (system, kind) => Math.min(counts[system][kind], old[system]?.[kind] ?? Infinity);
  const lines = Object.keys(counts).sort().map(system =>
    `  "${system}": { "oneLetter": ${lower(system, 'oneLetter')}, "longLines": ${lower(system, 'longLines')} }`);
  fs.writeFileSync(LIMITS, `{\n${lines.join(',\n')}\n}\n`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const counts = countBySystem();
  console.table(counts);
  const worst = SCRIPTS.filter(name => !isGenerated(name))
    .map(name => ({ name, ...countIn(textOf(name)) }))
    .sort((one, other) => other.oneLetter - one.oneLetter)
    .slice(0, 15);
  console.table(worst);
  if (process.argv.includes('--write')) lowerLimits(counts);
}
