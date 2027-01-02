// Does the game still play exactly as before? For changes that only tidy up the code. Plays many fights with the same buttons in this copy and in another one, and compares every number of the state.
//   git worktree add ../before origin/main && node tools/same.mjs ../before
//   node tools/same.mjs ../before troll castle     only fights whose name has one of these words in it
//   node tools/same.mjs ../before troll --why     and what is the first thing that is different, in the first fight that differs
//   node tools/same.mjs ../before --names apart0=from,caught=from --but prey     when fields of the state were renamed on purpose (old=new), or shall not be compared
// Covers duels, fights between three or four players, every mob, every boss alone, with friends, in God mode and with one attack repeated, every mob of every level alone and with a friend, and each level as a map of a Run. It doesn't draw anything. Takes about a minute the first time and half of that afterwards.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { createHash } from 'node:crypto'; import { spawn, execSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
const me=fileURLToPath(import.meta.url), seeded=s => () => ((s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0)>>>0)/4294967296;
const NAMES=Object.fromEntries((process.env.SAME_NAMES||'').split(',').filter(Boolean).map(x => x.split('='))), BUT=(process.env.SAME_BUT||'').split(',');
const plain=x => Array.isArray(x)?x.map(plain):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).map(k => [NAMES[k]||k,x[k]]).filter(([k]) => !BUT.includes(k)).sort(([a],[b]) => a<b?-1:1).map(([k,v]) => [k,plain(v)])):x; // the order of the fields doesn't matter

async function play(root, part, parts, only) {
  // A script is found by its name, wherever it is under js/, so that a copy with other folders can be compared too.
  const where=Object.fromEntries(fs.readdirSync(path.join(root,'js'),{ recursive:true }).filter(f => f.endsWith('.js')).map(f => [path.basename(f),path.join(root,'js',f)])), has=f => path.basename(f) in where, at=f => pathToFileURL(where[path.basename(f)]||path.join(root,f)).href, S=await import(at('js/rules/sim.js')); { const old=path.join(root,'data/weapon-stats.json'); S.loadWeapons(fs.existsSync(old)?JSON.parse(fs.readFileSync(old,'utf8')):undefined); } // a copy from before version 130 has the weapons in a file
  if (has('js/definitions/catalog.js')) await (await import(at('js/definitions/catalog.js'))).needAll(); // a copy from before version 129 has everything from the start
  const { MOBS }=await import(at('js/engines/mobs.js')), { BOSSES }=await import(at('js/engines/bosses.js')), { Bot, PRESETS }=await import(at('js/rules/bot.js')), { LANDS }=await import(at('js/engines/lands.js')), { drills }=await import(at('js/rules/drills.js')), { pack, thought, NEUTRAL }=S, jobs=[], out={};
  // Somebody who fights like a person in a hurry: goes for the enemy most of the time and does something else every fifth of a second.
  const hands=seed => { const r=seeded(seed); let now={}, n=0; return () => { if (n--<=0) { n=8+r()*28|0; const w=r(); now={ forward:r()<.75?1:r()<.5?-1:0, side:r()<.3?r()*2-1:0, attack:w<.42, block:w>=.42&&w<.60, roll:w>=.60&&w<.67, dash:w>=.67&&w<.73, jump:w>=.73&&w<.80, sprint:w>=.80&&w<.86 }; } else if (now.attack&&n<14&&n>10) return { ...now, attack:false }; return now; }; };
  const add=(name, run) => { if (!only.length||only.some(w => process.env.SAME_AT?name===w:name.toLowerCase().includes(w))) jobs.push([name,run]); };
  const follow=(sim, ticks, step) => { const marks=[], h=createHash('md5'), at=+(process.env.SAME_AT||-1); let seen=0; for (let i=0;i<ticks;i++) { step(i); if (at>=0) { if (Math.floor(i/30)===at) marks.push(JSON.stringify(plain({ s:sim.s, e:sim.events.slice(-8) }))); if (i>=at*30+30) break; continue; } if (i%30===29) { h.update(JSON.stringify(plain(sim.s))); const e=sim.events; h.update(JSON.stringify(plain(e.length>=seen?e.slice(seen):e))); seen=e.length; marks.push(h.copy().digest('hex').slice(0,10)); } } return marks; };
  for (let seed=1;seed<=4;seed++) add(`duel ${seed}`,() => { const sim=new S.Sim({ seed }), a=hands(seed*17), b=hands(seed*19); sim.begin([seed%3,(seed+1)%3],seed%2); return follow(sim,2700,() => sim.tick(pack({ weapon:seed%3, rematch:true, ...a() }),pack({ weapon:(seed+1)%3, rematch:true, ...b() }))); });
  if (has('js/rules/brawl.js')) { const { BrawlSim }=await import(at('js/rules/brawl.js')); for (const [name,sides,team] of [['three',[0,1,2],false],['four',[0,1,2,3],false],['teams',[0,0,1,1],true]]) for (const seed of [1,2]) add(`pvp ${name} ${seed}`,() => { const sim=new BrawlSim({ sides, team, seed }), hs=sides.map((_,k) => hands(seed*23+k)); sim.begin(sides.map((_,k) => (k+seed)%3),0);
    return follow(sim,2700,() => sim.tick(sides.map((_,k) => pack({ weapon:(k+seed)%3, rematch:true, ...hs[k]() })))); }); }
  const { singleOf }=await import(at('js/engines/lands.js'));
  for (const m of MOBS.slice(1)) for (let seed=1;seed<=4;seed++) add(`mob ${m.id} ${seed}`,() => { const sim=new m.Sim({ practice:true, mob:m.id, seed }); sim.begin([seed%3,0],seed%3); const foe=m.bot?new Bot(m.bot({ ...PRESETS[seed%2?'normal':'hard'], mode:'full', attackChoice:'any', hold:false }),seeded(seed)):null, h=hands(seed*7);
    return follow(sim,2700,() => sim.tick(pack({ weapon:seed%3, ...h() }),foe?thought(pack(foe.step(sim,sim.s.f[1]))):NEUTRAL)); });
  for (const b of BOSSES) { const fight=(name, opts, ticks, hot) => add(`boss ${b.kit.id} ${name}`,() => { const n=opts.players||1, sim=new b.Sim({ players:n, ...opts }), hs=[1,2,3,4].map(k => hands(opts.seed*13+k)); sim.begin(Array(n).fill(opts.seed%3)); if (hot) sim.s.f[1].health*=.5;
      return follow(sim,ticks,i => { if (opts.endless||i%600===599) for (const p of sim.s.f) if (p&&!p.giant&&p.state!=='dead'&&!p.gone) p.health=100; sim.tick(sim.seats.map((_,k) => pack({ weapon:opts.seed%3, ...hs[k]() }))); }); });
    for (const seed of [1,2,3]) { fight(`alone ${seed}`,{ seed },2700); fight(`late ${seed}`,{ seed },2700,true); } for (const players of [2,3,4]) fight(`friends ${players}`,{ seed:players, players },2700,players%2); fight('god',{ seed:5, god:true },900);
    drills(b.kit).forEach((d,i) => fight(`only ${d.id}`,{ seed:i+1, only:d.id, endless:true },1100)); }
  for (const L of LANDS) { const probe=new L.Sim({ seed:4 }); probe.begin([0]); const kinds=new Set(); probe.J.forEach((J,k) => { const kind=J.kit?.id||J.spec?.id; if (kinds.has(kind)) return; kinds.add(kind); // one of each kind in each level
      for (const players of [1,2]) add(`level ${L.id} ${kind} ${players}`,() => { const sim=new L.Sim({ seed:4, players }); sim.begin(Array(players).fill(k%3)); const m=sim.s.f[k+1], hs=[1,2].map(n => hands(k*5+n)); m.health*=.7;
        sim.seats.forEach((i,n) => { const p=sim.s.f[i], x=m.x+Math.sin(m.face)*(3+n), z=m.z+Math.cos(m.face)*(3+n), up=m.up||0; Object.assign(p,{ x, z, lx:x, lz:z, vx:0, vz:0, top:k===probe.J.length-1 }); if ('up' in p) p.up=up; });
        return follow(sim,1500,() => sim.tick(sim.seats.map((i,n) => { const p=sim.s.f[i], to=Math.atan2(m.x-p.x,m.z-p.z), h=hs[n](), a=sim.s.f[k+1]; return pack({ loose:true, yaw:Math.atan2(a.x-p.x,a.z-p.z)||to, ...h }); }))); }); }); }
  if (singleOf) for (const L of LANDS) { const run=singleOf(L); if (run) add(`run ${L.id}`,() => { const sim=new L.Sim({ seed:5, players:2, ...run }), hs=[1,2].map(n => hands(n*29)); sim.begin([0,1]); // the boss is down after a while, and the way on opens
      return follow(sim,2400,i => { if (i===600) { const b=sim.s.f[sim.mobs.length]; b.health=0; sim.set(b,'dead'); } sim.tick(sim.seats.map((n,k) => pack({ weapon:k, loose:true, yaw:i/200, ...hs[k]() }))); }); }); }
  jobs.forEach(([name,run],i) => { if (i%parts!==part) return; try { out[name]=run(); } catch (e) { out[name]=['ERROR '+e.stack.split('\n').slice(0,3).join(' ')]; } }); process.stdout.write(JSON.stringify(out)); }

const words=process.argv.slice(2); for (const [o,name] of [['--names','SAME_NAMES'],['--but','SAME_BUT']]) { const i=words.indexOf(o); if (i>=0) process.env[name]=words.splice(i,2)[1]; }
const w=words.indexOf('--why'), why=w>=0&&!!words.splice(w,1); const [first,...rest]=words;
if (first==='--part') { const [root,part,parts,...only]=rest; await play(root,+part,+parts,only); }
else if (!first) { console.log('Which other copy of the game? node tools/same.mjs <folder> [words]'); process.exit(1); }
else {
  const here=path.resolve(path.dirname(me),'..'), parts=Math.max(2,os.availableParallelism()), only=rest.map(w => w.toLowerCase()), began=Date.now();
  const one=(root, part) => new Promise((ok, no) => { const p=spawn(process.execPath,[me,'--part',root,part,parts,...only],{ stdio:['ignore','pipe','inherit'] }); let s=''; p.stdout.on('data',d => s+=d); p.on('close',c => c?no(new Error('stopped with '+c)):ok(JSON.parse(s))); });
  const all=async root => Object.assign({},...await Promise.all(Array.from({ length:parts },(_,i) => one(path.resolve(root),i))));
  // what the other copy did is kept while its commit and this file stay the same
  const git=cmd => { try { return execSync('git -C '+JSON.stringify(path.resolve(first))+' '+cmd,{ encoding:'utf8', stdio:['ignore','pipe','ignore'] }).trim(); } catch { return 'x'; } };
  const kept=path.join(os.tmpdir(),'same-'+createHash('md5').update([git('rev-parse HEAD'),fs.readFileSync(me),only,process.env.SAME_NAMES,process.env.SAME_BUT].join()).digest('hex')+'.json'), clean=git('status --porcelain')==='';
  const was=clean&&fs.existsSync(kept)?JSON.parse(fs.readFileSync(kept,'utf8')):await all(first); if (clean) fs.writeFileSync(kept,JSON.stringify(was));
  const now=await all(here), names=[...new Set([...Object.keys(was),...Object.keys(now)])].sort(); let bad=0;
  for (const n of names) { const a=was[n], b=now[n]; if (a&&b&&a.join()===b.join()&&!String(a[0]).startsWith('ERROR')) continue; bad++; const i=a&&b?a.findIndex((x,k) => x!==b[k]):-1; if (bad<=25) console.log(!a?`NEW   ${n}`:!b?`GONE  ${n}`:String(b[0]).startsWith('ERROR')||String(a[0]).startsWith('ERROR')?`ERROR ${n}: ${String(b[0]).startsWith('ERROR')?b[0]:a[0]}`:`OTHER ${n}: from about ${(i*30/60).toFixed(1)} s on`); }
  if (why) { const n=names.find(n => was[n]&&now[n]&&was[n].join()!==now[n].join()&&!String(now[n][0]).startsWith('ERROR')); if (n) {
    process.env.SAME_AT=String(was[n].findIndex((x,k) => x!==now[n][k])); const of=async root => (await new Promise(ok => { const p=spawn(process.execPath,[me,'--part',path.resolve(root),0,1,n],{ stdio:['ignore','pipe','inherit'] }); let s=''; p.stdout.on('data',d => s+=d); p.on('close',() => ok(JSON.parse(s))); }))[n].map(x => JSON.parse(x)), a=await of(first), b=await of(here);
    const flat=(x, at='', out={}) => { if (x&&typeof x==='object') for (const k in x) flat(x[k],at+'.'+k,out); else out[at]=x; return out; };
    for (let i=0;i<a.length;i++) { const x=flat(a[i]), y=flat(b[i]), d=[...new Set([...Object.keys(x),...Object.keys(y)])].filter(k => x[k]!==y[k]); if (d.length) { console.log(`${n}, step ${+process.env.SAME_AT*30+i}:\n`+d.slice(0,30).map(k => `  ${k}: ${x[k]} is now ${y[k]}`).join('\n')); break; } } } }
  console.log(`${names.length-bad} of ${names.length} fights are the same, ${Math.round((Date.now()-began)/1000)} s`); process.exit(bad?1:0); }
