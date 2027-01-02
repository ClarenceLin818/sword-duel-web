// Where every script of the game is. A script is known by its name, which no other script has, so tools and tests ask here and don't care which folder it is in.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
// name: path, as 'js/…/name.js'. root: another copy of the game, if not this one.
export const scriptsIn=root => Object.fromEntries(fs.readdirSync(path.join(root,'js'),{ recursive:true }).map(f => f.split(path.sep).join('/')).filter(f => f.endsWith('.js')).sort().map(f => [path.posix.basename(f,'.js'),'js/'+f]));
export const PATHS=scriptsIn(ROOT), SCRIPTS=Object.keys(PATHS).sort();
export const pathOf=name => { if (!PATHS[name]) throw Error('no script is called '+name); return PATHS[name]; }, urlOf=name => pathToFileURL(path.join(ROOT,pathOf(name))), textOf=name => fs.readFileSync(urlOf(name),'utf8');
// The first word of an enemy's files, where it isn't the name he goes by in the fight.
const FILES={ toast:'big-toast', orc:'big-chop', paladin:'brightmane', grandwizard:'grand-wizard' };
export const filesOf=id => FILES[id]||id;
// The names of the scripts a piece of code imports at its top, and of those it fetches later.
export const importsOf=code => [...new Set([...code.matchAll(/(?:\bfrom|\bimport)\s*'\.[\w./-]*\/([\w-]+)\.js'/g)].map(m => m[1]))], fetchesOf=code => [...new Set([...String(code).matchAll(/import\('\.[\w./-]*\/([\w-]+)\.js'\)/g)].map(m => m[1]))];
// A copy of a script that Node can load: in the game's own code three.js is named the way browsers find it. more: code to add at its end.
export function forNode(name, more='') { const copy=path.join(fs.mkdtempSync(path.join(os.tmpdir(),name+'-')),name+'.mjs'), full=f => `'${new URL(f,urlOf(name))}'`;
  fs.writeFileSync(copy,textOf(name).replace("'three'",`'${pathToFileURL(path.join(ROOT,'vendor/three.min.js'))}'`).replaceAll(/(from |import )'(\.[\w./-]+\.js)'/g,(_, how, f) => how+full(f))+more); return pathToFileURL(copy); }
