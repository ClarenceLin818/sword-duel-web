// Starts the game in a real browser without a window and begins every way to play once: the tutorial, a practice fight against everybody, every boss, every level and a Run. It finds what no test can see, because they only load the rules: a drawing or menu file that breaks, a fight screen without its parts, as in version 128, a page of the menu that can't be opened, or a screen that changes the fight it shows. It doesn't play online: the pages for that stay closed.
//   npm run smoke                      everything
//   node tools/smoke.mjs sumo canyon   only those ways whose name has one of these words
//   node tools/smoke.mjs --at ../x     another copy of the game
// It needs Playwright and a Chrome or Chromium: both are in Claude's cloud container and on GitHub. Elsewhere: npm install --no-save playwright && npx playwright install chromium
// It says what failed, and one line of totals. Exit code 1: something failed. 2: there is no browser here, so nothing was checked.
import http from 'node:http'; import os from 'node:os'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const args=process.argv.slice(2), n=args.indexOf('--at'), root=path.resolve(n<0?path.join(path.dirname(fileURLToPath(import.meta.url)),'..'):args.splice(n,2)[1]);

const none=why => { console.log(`No browser check: ${why}`); process.exit(2); };
const playwright=() => { const need=createRequire(import.meta.url), places=['',...(process.env.NODE_PATH||'').split(path.delimiter)]; try { places.push(execSync('npm root -g',{ encoding:'utf8', stdio:['ignore','pipe','ignore'] }).trim()); } catch {}
  for (const p of places) for (const name of ['playwright','playwright-core']) try { return need(p?path.join(p,name):name); } catch {} none('Playwright is not installed'); };
// Drawn by the processor, so that it runs where there is no graphics card.
const FLAGS=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio'];
const { chromium }=playwright(); let browser, why; for (const how of [{},{ channel:'chrome' }]) try { browser??=await chromium.launch({ ...how, args:FLAGS }); } catch (e) { why=e.message.split('\n')[0]; } if (!browser) none(why);

const KINDS={ html:'text/html', js:'text/javascript', css:'text/css', json:'application/json', png:'image/png', jpg:'image/jpeg', svg:'image/svg+xml', flac:'audio/flac', mp3:'audio/mpeg', ogg:'audio/ogg', wav:'audio/wav' };
const server=http.createServer((q, a) => { const f=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/\/$/,'/index.html')); if (!f.startsWith(root+path.sep)||!fs.existsSync(f)||fs.statSync(f).isDirectory()) { a.writeHead(404); return a.end(); } a.writeHead(200,{ 'content-type':KINDS[path.extname(f).slice(1)]||'application/octet-stream' }); fs.createReadStream(f).pipe(a); });
await new Promise(go => server.listen(0,'127.0.0.1',go));
// One page of the game, with the errors it has had since they were last taken away.
const failed=[], opened=async () => { const page=await browser.newPage({ viewport:{ width:480, height:270 } }), errors=[]; page.setDefaultTimeout(60000);
  page.on('pageerror',e => errors.push(`error: ${(e.stack||String(e)).split('\n').slice(0,3).join(' ')}`)); page.on('console',m => { if (m.type()==='error') errors.push(`console: ${m.text()}`); });
  page.on('response',r => { if (r.status()>=400) errors.push(`missing: ${r.url()}`); });
  try { await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForFunction(() => window.duel?.G.mode==='title'&&!window.duel.G.loading); await page.evaluate(prepare); } catch (e) { errors.push(e.message.split('\n')[0]); }
  return { page, errors }; };

// Runs in the page, at the start. all: what there is to play, asked of the game itself, so that new enemies and maps are in it without a change here. seen: whether something on the fight screen can be seen.
async function prepare() {
  const map=JSON.parse(document.querySelector('script[type=importmap]').textContent).imports, at=f => import(new URL(map[Object.keys(map).find(k => k.endsWith(`/${f}.js`))],location.href)), [{ MOBS }, { BOSSES }, { PLAYABLE_LEVELS:LANDS }]=await Promise.all(['mobs','bosses','boss-levels'].map(at)); window.all={ MOBS, BOSSES, LANDS };
  window.ways=[...LANDS.map((l,i) => ['level',i,l.id]),['run',0],['tutorial',0],...BOSSES.map((b,i) => ['boss',i,b.id]),...MOBS.map((m,i) => ['practice',i,m.id])];
  window.seen=q => { const e=document.querySelector(q), r=e?.getBoundingClientRect(); return !!r&&r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'; };
  
  // Without a graphics card a picture takes up to a second, so only the first ones of a fight and then every tenth are drawn. The game and the fight screen go on in all of them.
  window.drawn=0; let k=0; const v=window.duel.view, draw=v.draw; v.draw=function(...a) { if (window.drawn>3&&++k%10) return; const was=state(), o=draw.apply(this,a); window.drawn++; if (was!==state()) window.wrote='the drawing'; return o; };
  // The screen only looks at a fight. If it changed anything there, two players online would no longer see the same one.
  window.wrote=''; const state=() => JSON.stringify(window.duel.G.sim.state), ui=window.duel.ui, frame=ui.frame; ui.frame=function(...a) { const was=state(), o=frame.apply(this,a); if (was!==state()) window.wrote='the fight screen'; return o; };
  // Opens every page of the menu that can be reached from these, as the buttons do, and comes back. Gives the names of those that break. paged: all that were opened.
  window.paged=new Set(); window.leafs=roots => { const broken=[], was=[ui.path,ui.open], seen=new Set(), visit=path => { const name=path.at(-1); if (seen.has(name)) return; seen.add(name); window.paged.add(name); let rows=[];
    try { ui.open=true; ui.path=path; ui.draw(0); rows=ui.pages[name]().rows; } catch (e) { broken.push(`page ${path.join(' > ')}: ${e.message}`); } for (const r of rows) if (r.go) visit([...path,r.go]); };
    for (const r of roots) visit([r]);
    for (const name in ui.pages) if (!seen.has(name)) try { ui.path=['main',name]; ui.draw(0); window.paged.add(name); } catch {} // not meant for now, perhaps: it only has to work at some time
    [ui.path,ui.open]=was; ui.draw(0); return broken; }; }

const nameOf=([kind,,id]) => [kind,id].filter(Boolean).join(' '), began=Date.now(); let ways=[], done=0;
async function plays({ page, errors }, way) {
  const [kind,i]=way, lacks=[], see=async (what, fn, arg) => { try { await page.waitForFunction(fn,arg,{ timeout:30000 }); } catch { lacks.push(what); } };
  try {
    // Exactly what the buttons of the menu do.
    await page.evaluate(([kind,i]) => { window.drawn=0; const { G }=window.duel, { MOBS, BOSSES, LANDS }=window.all; if (kind==='tutorial') G.tutorial(); else if (kind==='practice') { G.S.rival=MOBS[i].name; G.practice(); } else if (kind==='boss') { G.S.boss=BOSSES[i].name; G.fightBoss(); } else if (kind==='level') G.explore(LANDS[i]); else G.startRun(); },[kind,i]);
    if (kind==='practice'||kind==='boss') await see('no countdown',() => /^[123]/.test(document.querySelector('#say b')?.textContent||'')&&window.seen('#say b'));
    await see('the fight does not begin',() => { const { G, ui }=window.duel; return !G.loading&&!ui.open&&G.mode==='ai'&&G.sim.state.phase==='fight'; });
    await see('no reticle',() => window.seen('#dot')); await see('no health bar of the player',() => window.seen('#you .hp'));
    if (kind==='practice') await see('no bars over the enemy',() => window.seen('#foe .hp')&&window.seen('#foe .po'));
    if (kind==='boss') await see('no health bar of the boss',() => window.seen('#boss .hp')&&document.querySelector('#boss b').textContent.length>2);
    if (kind==='level'||kind==='run') { await see('no map',() => window.seen('#mini')); // and the bars of the first enemy, once the player stands before him
      await page.evaluate(() => { const { G }=window.duel, S=G.sim, m=S.state.fighters[1], p=S.p; for (let r=3;r>1;r-=.25) { const x=m.x+Math.sin(m.facing)*r, z=m.z+Math.cos(m.facing)*r; if (S.open(x,z)>0) { Object.assign(p,{ x, z, lastX:x, lastZ:z, facing:m.facing+Math.PI }); break; } } G.front(); }); await see('no bars over an enemy',() => window.seen('#foe .hp')); }
    // Names of other players stand in the big letters, so these have to take everything as text. A name that became HTML could run code in this browser, as up to version 131.
    if (kind==='boss') { await page.evaluate(() => window.duel.ui.shout('<i>A</i> against <u>B</u>|<s>C</s>',9)); await see('a name in the big letters is taken for HTML',() => document.querySelector('#say').textContent==='<i>A</i> against <u>B</u><s>C</s>'); await page.evaluate(() => { window.duel.ui.loud=null; }); }
    // With a controller: a button that is held counts once, and the boss's damage number still shows. Up to version 133 the two kept what they remember under one name.
    if (kind==='boss') lacks.push(...await page.evaluate(() => { const { G, ui }=window.duel, pad=on => ({ buttons:Array.from({ length:17 },(_,i) => ({ pressed:i===on, value:i===on?1:0 })), axes:[0,0,0,0] }), b=G.sim.state.fighters[G.sim.state.fighters.length-1], name=document.querySelector('#boss b').textContent, no=[]; let n=0, open=ui.open;
      const hold=() => { for (let i=0;i<5;i++) { ui.poll(pad(9)); ui.boss(b,name); if (ui.open!==open) { n++; open=ui.open; } } ui.poll(pad(-1)); }; hold(); if (n!==1) no.push(`holding the Menu button switches the menu ${n} times`); if (ui.open) hold();
      ui.boss(b,name); ui.poll(pad(-1)); ui.boss({ ...b, health:b.health-30 },name); if (document.querySelector('#boss output').textContent!=='30') no.push('no damage number with a controller'); ui.boss(b,name); return no; }));
    // It goes on for two seconds of the game, with somebody walking and striking, and is drawn all the while.
    const at=await page.evaluate(() => window.duel.G.sim.state.fightTime);
    await page.keyboard.down('KeyW'); await see('the game stands still, or nothing is drawn',at => window.duel.G.sim.state.fightTime>at+2&&window.drawn>4,at); await page.keyboard.up('KeyW');
    lacks.push(...await page.evaluate(() => window.leafs(['main',...(window.duel.G.fight.hasTabs?window.duel.ui.all.map(([p]) => p):[])])));
    const wrote=await page.evaluate(() => window.wrote); if (wrote) lacks.push(`${wrote} has changed the fight`);
    await page.evaluate(() => window.duel.G.leave()); await see('no way back to the menu',() => window.duel.G.mode==='title'&&!window.duel.G.loading&&window.duel.ui.open&&window.seen('#menu'));
  } catch (e) { lacks.push(e.message.split('\n')[0]); }
  const all=[...lacks,...new Set(errors.splice(0))]; done++; if (all.length) failed.push(`FAIL ${nameOf(way)}: ${all.slice(0,6).join('\n     ')}`); return !all.length; }
// Several pages at once, each taking the next way. After a failure a page starts afresh, so that one broken way doesn't spoil the next.
const first=await opened(); if (first.errors.length) failed.push(`FAIL title: ${[...new Set(first.errors)].slice(0,6).join('\n     ')}`); else {
  const broken=await first.page.evaluate(() => window.leafs(['title'])); if (broken.length) failed.push(`FAIL title: ${broken.join('\n     ')}`);
  ways=(await first.page.evaluate(() => window.ways)).filter(w => !args.length||args.some(a => nameOf(w).includes(a))); const left=[...ways];
  const paged=new Set(), names=await first.page.evaluate(() => Object.keys(window.duel.ui.pages)), note=async at => { for (const n of await at.page.evaluate(() => [...window.paged]).catch(() => [])) paged.add(n); };
  const works=async at => { while (left.length) { const way=left.shift(); const fine=await plays(at,way); await note(at); if (fine) continue; await at.page.close(); at=await opened(); } };
  await Promise.all(Array.from({ length:Math.min(4,os.availableParallelism(),ways.length) },async (_,i) => works(i?await opened():first)));
  const never=names.filter(n => !paged.has(n)); if (!args.length&&never.length) failed.push(`FAIL menu: these pages open nowhere: ${never.join(', ')}`); }
await browser.close(); server.close();
if (!done&&!failed.length) failed.push('FAIL nothing to play has such a name');
for (const f of failed) console.log(f); console.log(`Browser: ${Math.max(0,done-failed.length)} of ${ways.length} ways to play work, ${Math.round((Date.now()-began)/1000)} s`); process.exit(failed.length?1:0);
