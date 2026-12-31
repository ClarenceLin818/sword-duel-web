// Which levels a change belongs to, for the slow tests of single maps (test/due.js): test-quick leaves those out unless something of their map has changed.
// A file is a level's own if its rules or its world bring it along, straight or through others, and neither all levels nor any enemy use it. So the area files belong to every map made of areas, and the level engine, the fight and the enemies to none: GitHub runs everything for those at every push.
import fs from 'node:fs'; import path from 'node:path'; import { LEVELS, ENEMIES, CHIEFS } from '../js/catalog.js';
const js=new URL('../js/',import.meta.url), fetches=f => [...String(f).matchAll(/'\.\/([\w-]+)\.js'/g)].map(m => m[1]);
const brings=memo(f => [...fs.readFileSync(new URL(f+'.js',js),'utf8').matchAll(/^\s*(?:import|export)\b[^;'"]*?['"]\.\/([\w-]+)\.js['"]/gm),...fs.readFileSync(new URL(f+'.js',js),'utf8').matchAll(/; import\b[^;'"]*?['"]\.\/([\w-]+)\.js['"]/g)].map(m => m[1]));
function memo(fn) { const had=new Map(); return k => { if (!had.has(k)) had.set(k,fn(k)); return had.get(k); }; }
const reach=roots => { const all=new Set(roots); for (const f of all) for (const g of brings(f)) all.add(g); return all; };
// Per level, by id: the names of its files without .js.
export function ownFiles() {
  const reached=LEVELS.map(l => reach([...fetches(l.rules),...fetches(l.world)])), others=reach([...ENEMIES,...CHIEFS].flatMap(w => [...fetches(w.rules),...fetches(w.look)])), cards=fs.readdirSync(js).filter(f => f.endsWith('-card.js')).map(f => f.slice(0,-3));
  return Object.fromEntries(LEVELS.map((l,i) => { const first=fetches(l.world)[0].split('-')[0]+'-'; // island.js, which all levels use, brings some of Scout Island's: those go by their name
    return [l.id,[...new Set([...[...reached[i]].filter(f => f.startsWith(first)||!others.has(f)&&!reached.every(r => r.has(f))),...cards.filter(c => new RegExp(`id:'${l.id}', tier:`).test(fs.readFileSync(new URL(c+'.js',js),'utf8')))])].sort()]; })); }
// files: what has changed, as git names it. Comes back with the ids of the levels.
export function mapsOf(files) { const own=ownFiles(), names=files.filter(f => f.startsWith('js/')).map(f => path.basename(f,'.js')); return files.some(f => f.startsWith('data/'))?Object.keys(own):Object.keys(own).filter(id => names.some(n => own[id].includes(n))); }
if (import.meta.url===`file://${process.argv[1]}`) for (const [id,files] of Object.entries(ownFiles())) console.log(`${id}: ${files.join(' ')}`);
