// The Scout Sergeant: twice the Scout's health and posture, five blows with two sticks, a block and a parry.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons, pack, thought, NEUTRAL, ARMS, RULES } from '../js/sim.js';
import { SCOUT } from '../js/scout.js'; import { SERGEANT, SergeantSim, sergeantBot } from '../js/sergeant.js'; import { MOBS, mobOf } from '../js/mobs.js'; import { Bot, PRESETS } from '../js/bot.js'; import { Recorder, replay, write, read } from '../js/log.js'; import { samplePose, EXTRA } from '../js/moves.js';
import { needAll } from '../js/catalog.js'; await needAll();
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const seeded=s => () => ((s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0)>>>0)/4294967296, BLOWS=['slash1','slash2','slash3','slash4','slash5'];
const fight=(w=0, gap=1.4) => { const sim=new SergeantSim({ practice:true, mob:'sergeant' }); sim.begin([w,0],0); sim.s.phase='fight'; sim.s.now=5; const [a,b]=sim.s.f; a.x=-gap/2; b.x=gap/2; return sim; };
const land=(sim, move, i=0) => { const f=sim.s.f[i]; f.state='attack'; f.move=move; f.landed=false; sim.s.freeze=0; return sim.resolve(i,move); };

test('he has twice the health of the Scout and takes twice as many parries', () => { const f=fight().s.f[1]; assert.equal(f.health,2*SCOUT.health); assert.equal(f.most,2*SCOUT.health); assert.equal(Math.ceil(f.brim/SCOUT.parried),2); assert.equal(SERGEANT.basic,SCOUT.basic); });
for (const w of [0,1,2]) test(`weapon ${w}: six basic hits beat him, five neither beat him nor break his posture`, () => {
  for (const mv of ['slash1','slash2','slash3']) { const sim=fight(w,1.7), s=sim.s.f[1]; for (let i=0;i<5;i++) land(sim,mv); assert.ok(s.health>0); assert.notEqual(s.state,'stagger'); land(sim,mv); assert.equal(s.state,'dead'); } });
test('two parries break his posture and one does not, whichever blow', () => {
  for (const mv of BLOWS) { const sim=fight(), [you,s]=sim.s.f; for (const n of [1,2]) { you.block=true; you.blockAt=sim.s.now-.05; you.window=RULES.parryWindow; you.state='free'; assert.equal(land(sim,mv,1),'parry'); assert.equal(s.state==='stagger',n===2,mv); } } });
test('the whole combo comes in order from one press after another, can be blocked once from an empty bar, and each blow leaves time to put the block up', () => {
  const sim=fight(0,1.5), hits=[]; let k=0; for (let i=0;i<60*4;i++) { sim.tick(pack({ block:true }),NEUTRAL,() => thought(pack({ attack:k++%6<3, block:false }))); for (const e of sim.events.splice(0)) if (e.kind==='block') hits.push([e.move,sim.s.now]); if (hits.length===5) break; }
  assert.deepEqual(hits.map(h => h[0]),BLOWS); assert.notEqual(sim.s.f[0].state,'stagger'); for (let i=1;i<5;i++) assert.ok(hits[i][1]-hits[i-1][1]>RULES.light[1]+.15,`${i} ${hits[i][1]-hits[i-1][1]}`);
});
test('after his own parry his first blow is sure to land, from every distance a parry can happen at', () => {
  for (const w of [0,1,2]) for (const mv of ['slash1','slash2','slash3']) { const m=ARMS[['quillblade','broadwing','longbill'][w]].M[mv]; for (let gap=.9;gap<=m.reach;gap+=.1) { const sim=fight(w,gap), [you,s]=sim.s.f; s.block=true; s.blockAt=sim.s.now-.05; assert.equal(land(sim,mv),'parry'); you.held=true;
    let done=false; for (let i=0;i<70&&!done;i++) { sim.tick(pack({ block:true }),NEUTRAL,() => thought(pack({ attack:i<3 }))); done=sim.events.splice(0).some(e => e.kind==='hit'&&e.by===0); } assert.ok(done,`${w} ${mv} ${gap.toFixed(1)}`); } } });
test('whatever buttons he is given, he only swings, blocks and parries', () => {
  const sim=fight(0,3), rnd=seeded(4), did=new Set(), moves=new Set(); sim.opts.endless=true; let held=0, b={};
  for (let i=0;i<60*90;i++) { if (--held<0) { held=rnd()*12; b={ attack:rnd()<.6, block:rnd()<.1, dash:rnd()<.3, roll:rnd()<.3, jump:rnd()<.3, sprint:rnd()<.4, forward:rnd()*2-1, side:rnd()*2-1 }; } sim.tick(NEUTRAL,NEUTRAL,() => thought(pack(b))); const f=sim.s.f[1]; did.add(f.state); if (f.move) moves.add(f.move); assert.equal(f.w,'twigs'); assert.ok(f.armed); }
  assert.deepEqual([...moves].sort(),BLOWS); for (const s of did) assert.ok(['free','attack','hit','recoil','stagger'].includes(s),s);
});
test('left alone with an opponent who stands still, he uses the whole combo often, and only as much as the menu asks for', () => {
  for (const [choice,most] of [['any',5],[1,1],[5,5]]) { const sim=fight(0,2), bot=new Bot(sergeantBot({ ...PRESETS.easy, mode:'full', attackChoice:choice, hold:false }),seeded(5)), seen=[]; sim.opts.endless=true; for (let i=0;i<60*120;i++) { sim.tick(NEUTRAL,NEUTRAL,() => thought(pack(bot.step(sim,sim.s.f[1])))); bot.logAt=0; for (const e of sim.events.splice(0)) if (e.kind==='swing') seen.push(+e.move.slice(5)); }
    assert.equal(Math.max(...seen),most); const strings=seen.filter(n => n===1).length, whole=seen.filter(n => n===5).length; if (choice==='any') assert.ok(whole>strings*.25&&whole<strings*.75,`${whole} of ${strings}`); if (choice===5) assert.ok(whole>=strings-1); } });
test('a practice fight with him is logged and plays back exactly', () => {
  const sim=new (mobOf('sergeant').Sim)({ practice:true, mob:'sergeant' }); sim.begin([1,0],0); const log=new Recorder(sim,[1,0],0), you=seeded(9), bot=new Bot(sergeantBot({ ...PRESETS.normal, mode:'full', attackChoice:'any', hold:false }),seeded(3));
  for (let i=0;i<60*40;i++) { const a=pack({ weapon:1, attack:i%40<4, block:i%130>90, forward:you()<.7?1:0 }), said=[]; sim.tick(a,NEUTRAL,() => { const n=pack(bot.step(sim,sim.s.f[1])); said.push(n); return thought(n); }); log.tick(a,NEUTRAL,said); }
  const text=write(log.done({}),56), back=replay(read(text),() => {}); assert.deepEqual(back.s,sim.s); assert.match(text,/Scout Sergeant/); assert.equal(JSON.parse(text).weapons[1],'sticks');
});
test('every clip of his is whole, always has a stick in each hand, and each blow starts where the one before it goes on', () => {
  let n=0; for (const id in EXTRA) if (id.startsWith('twigs_')) { n++; for (let t=0;t<=EXTRA[id].total;t+=.02) { const q=samplePose(id,t); for (const v of Object.values(q).flat()) assert.ok(Number.isFinite(v),id); assert.ok(q.ld&&q.le&&q.lw===0,id); assert.ok(Math.hypot(...q.ld)>.3&&Math.hypot(...q.d)>.3,`${id} ${t}`); } } assert.ok(n>25);
  for (let i=1;i<5;i++) { const a=EXTRA['twigs_slash'+i], p=samplePose('twigs_slash'+i,a.chain), q=samplePose('twigs_slash'+(i+1),0); for (const c of ['g','d','l','ld','c','p']) p[c].forEach((v,j) => assert.ok(Math.abs(v-q[c][j])<(c==='c'?1:.02),`${i+1} ${c}`)); }
});
