// tools/status.mjs on a small repository made for the test: what is live, merged and waiting is read from git alone.
import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { status } from '../tools/status.mjs';

test('status: a merged branch is named with its version, a waiting one with its checks and what holds it',() => {
  const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'status-'));
  const git=(...a) => execFileSync('git',['-c','user.name=t','-c','user.email=t@t','-c','commit.gpgsign=false',...a],{ cwd, encoding:'utf8', stdio:['ignore','pipe','pipe'] }).trim();
  const commit=(file,text,message) => { fs.writeFileSync(path.join(cwd,file),text); git('add',file); git('commit','-qm',message); };
  const push=name => git('update-ref','refs/remotes/origin/'+name,'HEAD');
  try {
    git('init','-q','-b','main');
    commit('index.html','<html data-version="7">','Version 7: a start');
    git('checkout','-qb','done'); commit('a','1','a'); push('done');
    git('checkout','-q','main'); git('merge','-q','--no-ff','done','-m','Version 8: a is in'); push('main');
    git('checkout','-qb','part'); commit('b','1','b | with a bar'); push('part');
    git('checkout','-qb','whole'); commit('c','1','c'); push('whole');
    const md=status({ cwd, checks:() => 'passed: tests', now:new Date(0) });
    assert.match(md,/Version 7, `main` at \w{7}\. GitHub checks: passed: tests\./);
    assert.match(md,/\| `done` \w{7} \| [\d-]+ \| 8 \|/);
    assert.match(md,/\| `part` \w{7} \| [\d-]+ \| 1 \/ 0 \| passed: tests \| `whole` \| b \\\| with a bar \|/);
    assert.match(md,/\| `whole` \w{7} \| [\d-]+ \| 2 \/ 0 \| passed: tests \|  \| c \|/);
  } finally { fs.rmSync(cwd,{ recursive:true, force:true }); }
});
