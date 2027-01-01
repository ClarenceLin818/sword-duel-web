// Writes docs/STATUS.md: what is live, which branches are already in it and which still wait, and whether GitHub's checks passed on them. Read from git and GitHub, never written by hand.
//   npm run status                 fetches first, then writes docs/STATUS.md
//   node tools/status.mjs --here   no fetch and no GitHub: only what this clone already knows
// It is a picture of the moment it ran, not a file to keep up to date: run it again before relying on it.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';

const REPORTS=['balance']; // branches that only hold a report, never to be merged

// checks: (full hash) => words for GitHub's checks of that commit
export function status({ cwd, checks=() => 'not read', now=new Date() }) {
  const git=(...a) => execFileSync('git',a,{ cwd, encoding:'utf8', stdio:['ignore','pipe','pipe'], maxBuffer:1<<26 }).trim();
  const ok=(...a) => { try { git(...a); return true; } catch { return false; } };
  const lines=t => t?t.split('\n'):[];
  if (git('rev-parse','--is-shallow-repository')==='true') throw new Error('This clone is shallow, so it cannot tell what is merged. Run: git fetch --unshallow origin');
  const main='refs/remotes/origin/main';
  const versions=lines(git('log',main,'--reverse','--format=%H%x09%s')).map(l => l.split('\t')).flatMap(([hash,s]) => { const m=/^Version (\d+):/.exec(s||''); return m?[{ n:+m[1], hash }]:[]; });
  const branches=lines(git('for-each-ref','refs/remotes/origin','--sort=-committerdate','--format=%(refname:lstrip=3)%09%(objectname)%09%(committerdate:short)%09%(subject)'))
    .map(l => { const [name,hash,date,...s]=l.split('\t'); return { name, hash, date, subject:s.join(' ') }; }).filter(b => b.name!=='HEAD'&&b.name!=='main');
  const merged=[], waiting=[], reports=[];
  for (const b of branches) {
    if (REPORTS.includes(b.name)) reports.push(b);
    else if (ok('merge-base','--is-ancestor',b.hash,main)) { b.version=versions.find(v => ok('merge-base','--is-ancestor',b.hash,v.hash))?.n; merged.push(b); }
    else waiting.push(b);
  }
  for (const b of waiting) {
    b.ahead=+git('rev-list','--count',`${main}..${b.hash}`); b.behind=+git('rev-list','--count',`${b.hash}..${main}`);
    const cherry=lines(git('cherry',main,b.hash)); b.same=cherry.length>0&&cherry.every(l => l.startsWith('-'));
    b.inside=waiting.filter(o => o!==b&&o.hash!==b.hash&&ok('merge-base','--is-ancestor',b.hash,o.hash)).map(o => o.name);
    b.checks=checks(b.hash);
  }
  const head=git('rev-parse',main), live=/data-version="(\d+)"/.exec(git('show',`${main}:index.html`))?.[1]??'?';
  const cell=t => String(t).replaceAll('|','\\|').replace(/\s*(Co-Authored-By|Claude-Session):.*$/,'');
  const short=t => { const s=cell(t); return s.length>110?s.slice(0,107).trimEnd()+'...':s; };
  const when=new Intl.DateTimeFormat('en-AU',{ timeZone:'Australia/Brisbane', dateStyle:'medium', timeStyle:'short' }).format(now);
  const out=['# Status of the branches','',
    'Made by `npm run status` from git and GitHub. Do not edit by hand. It shows one moment: run it again before relying on it.','',
    `Made: ${when} (Brisbane).`,'',
    '## Live','',`Version ${live}, \`main\` at ${head.slice(0,7)}. GitHub checks: ${checks(head)}.`,'',
    '## Waiting: not in `main`','',
    'Being in this list does not mean a branch should be released. "Inside" names other waiting branches that already hold all of its work.','',
    '| Branch | Last commit | Ahead / behind `main` | GitHub checks | Inside | Latest change |','| --- | --- | --- | --- | --- | --- |'];
  for (const b of waiting) out.push(`| \`${b.name}\` ${b.hash.slice(0,7)} | ${b.date} | ${b.ahead} / ${b.behind} | ${b.checks} | ${b.same?'`main` has the same changes':b.inside.map(n => '`'+n+'`').join(', ')} | ${short(b.subject)} |`);
  if (!waiting.length) out.push('| none | | | | | |');
  out.push('','## Merged: all of it is in the live game','','| Branch | Last commit | In since version |','| --- | --- | --- |');
  for (const b of merged) out.push(`| \`${b.name}\` ${b.hash.slice(0,7)} | ${b.date} | ${b.version??'no version commit holds it'} |`);
  if (reports.length) { out.push('','## Reports only, never merged','');
    for (const b of reports) out.push(`- \`${b.name}\` ${b.hash.slice(0,7)}, ${b.date}: ${cell(b.subject)}`); }
  return out.join('\n')+'\n';
}

// GitHub's check runs of one commit, through the gh tool
function githubChecks(cwd) {
  const repo=/github\.com[/:]([\w.-]+\/[\w.-]+?)(\.git)?$/.exec(execFileSync('git',['remote','get-url','origin'],{ cwd, encoding:'utf8' }).trim())?.[1];
  return hash => {
    try {
      const runs=JSON.parse(execFileSync('gh',['api',`repos/${repo}/commits/${hash}/check-runs?per_page=100`],{ cwd, encoding:'utf8', stdio:['ignore','pipe','pipe'] })).check_runs
        .filter(r => r.name==='tests'||r.name==='browser');
      if (!runs.length) return 'none ran';
      const bad=runs.filter(r => r.status==='completed'&&r.conclusion!=='success');
      if (bad.length) return 'FAILED: '+bad.map(r => `${r.name} (${r.conclusion})`).join(', ');
      if (runs.some(r => r.status!=='completed')) return 'running';
      return 'passed: '+[...new Set(runs.map(r => r.name))].sort().join(', ');
    } catch { return 'could not be read'; }
  };
}

if (import.meta.url===pathToFileURL(process.argv[1]||'').href) {
  const cwd=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'), here=process.argv.includes('--here');
  if (!here) execFileSync('git',['fetch','--prune','origin'],{ cwd, stdio:'inherit' });
  fs.writeFileSync(path.join(cwd,'docs/STATUS.md'),status({ cwd, checks:here?undefined:githubChecks(cwd) }));
  console.log('Wrote docs/STATUS.md');
}
