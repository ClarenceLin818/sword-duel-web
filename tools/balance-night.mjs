// The nightly balance report: runs tools/balance.mjs and writes BALANCE.md and balance.json into a folder, with what moved since the report that is there.
//   node tools/balance-night.mjs <folder> [fights each] [commit]
// .github/workflows/balance.yml runs it every night on GitHub (no AI tokens) and keeps the reports on the branch `balance`.
// The fights are seeded, so an unchanged game gives an unchanged table, and then nothing is written.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const [dir, fights='60', commit='']=process.argv.slice(2);
if (!dir) { console.error('Which folder? node tools/balance-night.mjs <folder> [fights each] [commit]'); process.exit(1); }
const now=JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL('./balance.mjs',import.meta.url)),fights,'--json'],{ encoding:'utf8' }));
const file=path.join(dir,'balance.json'), old=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
if (old&&JSON.stringify(old.rows)===JSON.stringify(now.rows)) { console.log('Nothing changed since the last report.'); process.exit(); }
const MOVED=15, [head,...rows]=now.rows, before=new Map((old?.rows.slice(1)||[]).map(r => [r[0],r])), moved=[]; // points of win rate; less than this can be chance
for (const r of rows) { const b=before.get(r[0]); if (!old) continue; if (!b) { moved.push(`${r[0]}: new, Masher ${r[1]}, Guard ${r[2]}`); continue; }
  for (const c of [1,2]) if (Math.abs(parseInt(r[c])-parseInt(b[c]))>=MOVED) moved.push(`${r[0]}: ${head[c]} ${b[c]} before, ${r[c]} now`);
  if (r[5]!==b[5]) moved.push(`${r[0]}: flag ${b[5]||'none'} before, ${r[5]||'none'} now`); }
for (const name of before.keys()) if (!rows.some(r => r[0]===name)) moved.push(`${name}: gone from the list`);
const line=r => '| '+r.join(' | ')+' |', version=fs.readFileSync(new URL('../js/net.js',import.meta.url),'utf8').match(/VERSION\s*=\s*['"]?(\d+)/)?.[1]||'?';
fs.mkdirSync(dir,{ recursive:true });
fs.writeFileSync(file,JSON.stringify(now,null,1)+'\n');
fs.writeFileSync(path.join(dir,'BALANCE.md'),`# Balance, version ${version}${commit?` (${commit.slice(0,7)})`:''}, ${new Date().toISOString().slice(0,10)}\n\nTwo scripted players, ${now.fights} fights each against every enemy. This compares enemies with each other; it does not say how a person will do. See docs/PLAYTEST.md on main.\n\n## What moved\n\n${!old?'First report, nothing to compare with.':moved.length?moved.map(m => '- '+m).join('\n'):`Only small shifts, under ${MOVED} points.`}\n\n## Table\n\n${line(head)}\n${line(head.map(() => '---'))}\n${rows.map(line).join('\n')}\n`);
console.log(`Report written. ${moved.length} moved.`);
