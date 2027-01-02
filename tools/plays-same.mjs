// Holds commits to their word. A commit whose message has a line that begins with "Plays the same" says that it only tidies up: it is compared with the one before it by same.mjs, and if any fight differs this fails. Commits without that line are left alone. GitHub runs this at every push.
//   node tools/plays-same.mjs              the commits since main
//   node tools/plays-same.mjs <commit>     the commits since that one
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync, spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'), git=(...a) => execFileSync('git',a,{ cwd:root, encoding:'utf8', stdio:['ignore','pipe','pipe'] }).trim();
const known=c => { try { git('merge-base','--is-ancestor',c,'HEAD'); return true; } catch { return false; } }, asked=process.argv[2], since=asked&&!/^0+$/.test(asked)&&known(asked)?asked:'origin/main';
const all=git('rev-list','--reverse','--first-parent',`${since}..HEAD`).split('\n').filter(Boolean), says=all.filter(c => /^Plays the same/im.test(git('log','-1','--format=%B',c)));
console.log(`${says.length} of ${all.length} commits since ${since.slice(0,12)} say that they play the same.`);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'plays-')), made=[], tree=(c, name) => { const at=path.join(dir,name); git('worktree','add','--detach',at,c); made.push(at); return at; }; let bad=0;
try { for (const [i,c] of says.entries()) { const now=tree(c,`now${i}`), was=tree(c+'^',`was${i}`); console.log(git('log','-1','--format=%h %s',c)); for (const f of ['same.mjs','old-field-names.mjs']) fs.copyFileSync(path.join(root,'tools',f),path.join(now,'tools',f)); // always the newest comparison
    if (spawnSync(process.execPath,[path.join(now,'tools/same.mjs'),was],{ stdio:'inherit' }).status) { bad++; console.log('FAIL: it does not play the same. Mend it, or take the line out of the message if the change is meant.'); } } }
finally { for (const at of made) git('worktree','remove','--force',at); fs.rmSync(dir,{ recursive:true, force:true }); }
process.exit(bad?1:0);
