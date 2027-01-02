// The guides (AGENTS.md, CONTEXT.md in the folders, docs/) name only what exists, and stay short. What a guide puts in `backticks` is checked:
// a path, a command, or a word that has to stand somewhere in the code.
// A path counts from the top of the repo or from the guide's own folder. A file's name alone is enough in its own folder, or once the
// guide has given its path. <id> and the like stand for any name.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LEVELS } from '../js/definitions/catalog.js';
import { MAY } from '../tools/layers.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const MOST_LINES = 60; // of AGENTS.md
const MOST_LETTERS = 2000; // of every other guide, about 500 tokens
const CODE_FOLDERS = ['js', 'tools', 'test'];
const SKIPPED = ['node_modules', '.git'];

const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const ALL_FILES = fs.readdirSync(ROOT, { withFileTypes: true }).filter(entry => !SKIPPED.includes(entry.name)).flatMap(entry =>
  entry.isDirectory()
    ? fs.readdirSync(path.join(ROOT, entry.name), { recursive: true, withFileTypes: true }).filter(inner => inner.isFile())
      .map(inner => path.relative(ROOT, path.join(inner.parentPath, inner.name)).split(path.sep).join('/'))
    : [entry.name]);
const FOLDERS = new Set(ALL_FILES.flatMap(file => file.split('/').slice(0, -1).map((_, depth, parts) => parts.slice(0, depth + 1).join('/'))));
const GUIDES = ALL_FILES.filter(file => file === 'AGENTS.md' || file.endsWith('/CONTEXT.md') || /^docs\/.*\.md$/.test(file));
const SCRIPTS = JSON.parse(read('package.json')).scripts;
const CODE = [...ALL_FILES.filter(file => CODE_FOLDERS.includes(file.split('/')[0]) && /\.m?js$/.test(file) && !file.endsWith('guides.test.mjs')),
  'index.html', 'tools/level-maps.html'].map(read).join('\n').replace(/(^|\s)\/\/.*$/gm, ''); // without comments, where old names and plain words stand

const exists = name => ALL_FILES.includes(name) || FOLDERS.has(name);
const asPattern = name => new RegExp('^' + name.replace(/[.+()]/g, '\\$&').replace(/<\w+>|\*/g, '[\\w-]+') + '$');
const isThere = name => (/[<*]/.test(name) ? [...ALL_FILES, ...FOLDERS].some(file => asPattern(name).test(file)) : exists(name));
const looksLikePath = text => /^[\w.<>*-]+(\/[\w.<>*-]+)*\/?$/.test(text) && (text.includes('/') || /\.(m?js|json|md|html)$/.test(text));

// What is wrong with a path in this guide, or nothing. givenPaths: those the guide has named so far.
function pathFault(text, guide, givenPaths) {
  const name = text.replace(/\/$/, '');
  const inOwnFolder = path.posix.join(path.posix.dirname(guide), name);
  if (isThere(name) || isThere(inOwnFolder)) return givenPaths.push(name) && null;
  if (!name.includes('/')) {
    if (givenPaths.some(given => given.endsWith('/' + name))) return null;
    // <map>-places.js and the like stand deeper in js/content/
    if (/[<*]/.test(name) && ALL_FILES.some(file => file.startsWith('js/content/') && asPattern(name).test(path.posix.basename(file)))) return null;
  }
  return `there is no ${text}`;
}

// What is wrong with a command in a guide, or nothing.
function commandFault(text) {
  const [program, ...rest] = text.split(' ');
  if (program === 'npm') {
    const script = rest[0] === 'run' ? rest[1] : rest[0];
    return SCRIPTS[script] ? null : `package.json has no script ${script}`;
  }
  const [file, ...options] = rest;
  if (!file.includes('<') && !exists(file)) return `there is no ${file}`;
  if (file === 'tools/test-quick.mjs') {
    const missing = options.filter(name => !exists(`test/${name}.test.mjs`));
    if (missing.length) return `there is no test called ${missing}`;
  }
  const levels = LEVELS.map(level => level.id);
  if (file === 'tools/barriers.mjs' && !options.every(id => levels.includes(id))) return `no level is called ${options}`;
  return null;
}

// As whole words, so that sim.s isn't found in sim.state.
const codeHas = text => new RegExp(`(?<!\\w)${text.replace(/[^\w\s]/g, '\\$&')}(?!\\w)`).test(CODE);
export function faultsOf(guide, text) {
  const givenPaths = [];
  return [...text.matchAll(/`([^`]+)`/g)].map(([, quoted]) => {
    if (/^(npm|node) /.test(quoted)) return commandFault(quoted);
    if (quoted.includes('../') || /^(git|grep) /.test(quoted) || /^<\w+>$/.test(quoted)) return null;
    if (looksLikePath(quoted)) return pathFault(quoted, guide, givenPaths);
    if (/^sounds\//.test(quoted)) return null; // sounds/<name><take>.flac, written as two parts
    return codeHas(quoted) ? null : `nothing in the code is called ${quoted}`;
  }).filter(Boolean);
}

test('guides: every path, command and name in them exists', () => {
  assert.deepEqual(GUIDES.flatMap(guide => faultsOf(guide, read(guide)).map(fault => `${guide}: ${fault}`)), []);
});

test('guides: the check finds a wrong path, command and name', () => {
  const wrong = '`js/rules/simm.js` `nobody.js` `npm run dance` `node tools/gone.mjs` `node tools/test-quick.mjs nobody` `NoSuchThing` `sim.sta`';
  assert.equal(faultsOf('AGENTS.md', wrong).length, 7);
  assert.deepEqual(faultsOf('js/rules/CONTEXT.md', '`sim.js` `js/engines/boss.js` `boss.js` `npm run lint` `BossSim`'), []);
});

test('guides: every system and every map has one, and AGENTS.md or the guide of content leads to each', () => {
  const maps = LEVELS.map(level => level.id);
  const folders = [...Object.keys(MAY).map(system => `js/${system}`), ...maps.map(id => `js/content/${id}`), 'data', 'tools', 'test'];
  for (const folder of folders) assert.ok(GUIDES.includes(`${folder}/CONTEXT.md`), `${folder} has no CONTEXT.md`);
  const signposts = ['AGENTS.md', 'js/content/CONTEXT.md', 'docs/new-content/CONTEXT.md'].map(read).join('\n');
  for (const guide of GUIDES) {
    if (guide === 'AGENTS.md') continue;
    const named = [guide, ...(guide.startsWith('docs/new-content/') ? [path.posix.basename(guide)] : [])];
    assert.ok(named.some(name => signposts.includes('`' + name + '`')), `nothing leads to ${guide}`);
  }
});

test('guides: what one says its folder may use is what tools/layers.mjs allows', () => {
  for (const [system, allowed] of Object.entries(MAY)) {
    if (system === 'app') continue; // it may use everything, and says so
    const uses = /^## Uses\n([\s\S]*?)(?=\n## |$(?![\s\S]))/m.exec(read(`js/${system}/CONTEXT.md`))[1];
    const named = new Set([...uses.matchAll(/`js\/(\w+)\/`/g)].map(([, name]) => name));
    assert.deepEqual([...named].sort(), [...allowed].sort(), system);
  }
});

test('guides: they stay short', () => {
  assert.ok(read('AGENTS.md').split('\n').length <= MOST_LINES, `AGENTS.md has more than ${MOST_LINES} lines`);
  for (const guide of GUIDES) {
    if (guide === 'AGENTS.md') continue;
    assert.ok(read(guide).length <= MOST_LETTERS, `${guide} has ${read(guide).length} letters, at most ${MOST_LETTERS}`);
  }
});
