// Which tests read a file: those that import it, and those that say so in a line of their own, for a file they reach through others: // covers: js/rules/grabs.js js/*-moves.js
// Runs tests and prints only what failed, with one line of totals. The full run prints about 200 KB; this prints a few lines.
//   node tools/test-quick.mjs                 the tests that read a file changed since the last commit (and files.test.mjs); slow tests of single maps only if their map has changed, see test/due.js
//   node tools/test-quick.mjs sumo boss       test/sumo.test.mjs and test/boss.test.mjs
//   node tools/test-quick.mjs --all           every test, as before a release (about five minutes); GitHub does it at every push
//   node tools/test-quick.mjs --since main    the tests for everything changed since that branch or commit
import { run } from 'node:test'; import fs from 'node:fs'; import path from 'node:path'; import { execSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { mapsOf } from './changed-maps.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'), dir=path.join(root,'test');
const all=fs.readdirSync(dir).filter(f => f.endsWith('.test.mjs')), args=process.argv.slice(2);
const git=cmd => { try { return execSync('git '+cmd,{ cwd:root, encoding:'utf8' }).split('\n').filter(Boolean); } catch { return []; } };
let picked, blind=[];
if (args.includes('--all')) picked=all;
else if (args.length&&args[0]!=='--since') picked=all.filter(f => args.some(a => f===a||f===a+'.test.mjs'||f===path.basename(a)));
else {
  const since=args[0]==='--since'?args[1]:'', changed=[...new Set([...git('diff --name-only '+(since||'HEAD')),...git('ls-files --others --exclude-standard')])];
  const names=changed.filter(f => f.startsWith('js/')).map(f => path.basename(f)), direct=changed.filter(f => f.startsWith('test/')).map(f => path.basename(f));
  const maps=mapsOf(changed), what=[...maps,...changed.filter(f => /^(js|tools)\//.test(f)).map(f => path.basename(f).replace(/\.m?js$/,''))]; process.env.MAPS=what.join(' ');
  const calls=text => [...text.matchAll(/due\(([^()]*)\)/g)].some(([,w]) => /\bid\b|L\.id|l\.id|OF\[/.test(w)?maps.length:[...w.matchAll(/'([\w-]+)'/g)].some(([,n]) => maps.includes(n))); // has it a slow test of a map that has changed?
  const texts=new Map(all.map(f => [f,fs.readFileSync(path.join(dir,f),'utf8')])), covers=text => [...text.matchAll(/^\/\/ covers: (.+)$/gm)].flatMap(([,l]) => l.trim().split(/\s+/)).map(c => new RegExp('^'+path.basename(c).replace(/\./g,'\\.').replace(/\*/g,'.*')+'$'));
  const reads=(text, n) => text.includes('/'+n)||covers(text).some(c => c.test(n));
  picked=all.filter(f => { const text=texts.get(f); return f==='files.test.mjs'||direct.includes(f)||names.some(n => reads(text,n))||calls(text); });
  blind=names.filter(n => ![...texts.values()].some(text => reads(text,n))&&!mapsOf(['js/'+n]).length); // a map's own files are read by its slow tests
  if (changed.some(f => f.startsWith('data/'))) picked=all; // data files are read by many tests
  console.log(`${changed.length} changed file(s), ${picked.length} of ${all.length} test files${maps.length?`, maps: ${maps.join(', ')}`:''}`);
}
if (!picked.length) { console.log('No test file matches.'); process.exit(1); }
let pass=0, fail=0, left=0; const began=Date.now(), failed=[];
const stream=run({ files:picked.map(f => path.join(dir,f)), concurrency:true });
stream.on('test:pass',e => { if (e.skip!==undefined) left++; else if (e.details?.type!=='suite') pass++; });
stream.on('test:fail',e => { if (e.name===e.file&&failed.some(x => x.file===e.file)) return; // the file's own line, after its tests
  fail++; const why=e.details?.error?.cause?.message||e.details?.error?.message||''; failed.push({ file:e.file, text:`FAIL ${path.basename(e.file||'')}: ${e.name}\n     ${String(why).split('\n').slice(0,6).join('\n     ')}` }); });
stream.on('end',() => { for (const f of failed) console.log(f.text); console.log(`${pass} passed, ${fail} failed, ${left?`${left} slow map tests left out, `:''}${picked.length} file(s), ${Math.round((Date.now()-began)/1000)} s`); 
  if (blind.length) { console.log(`NOT TESTED HERE, no test reads ${blind.length>1?'them':'it'}: ${blind.join(', ')}. ${blind.length>1?'They need':'It needs'} another look: node tools/smoke.mjs <name> for drawing and menus, node tools/same.mjs ../before for rules that shall play as before. GitHub runs everything at a push.`); }
  process.exit(fail?1:0); });
stream.resume();
