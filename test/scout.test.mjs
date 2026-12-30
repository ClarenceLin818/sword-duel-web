// The Scout: little health, little posture, three blows, a block and a parry.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons, pack, thought, WEAPON_IDS, NEUTRAL, ARMS, RULES, Sim } from '../js/sim.js';
import { ScoutSim, SCOUT, scoutBot } from '../js/scout.js'; import { MOBS, mobOf } from '../js/mobs.js'; import { Bot, PRESETS } from '../js/bot.js'; import { Recorder, replay, write, read } from '../js/log.js'; import { samplePose, EXTRA } from '../js/moves.js';
import { needAll } from '../js/catalog.js'; await needAll();
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const seeded=s => () => ((s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0)>>>0)/4294967296;
const fight=(w=0, gap=1.4) => { const sim=new ScoutSim({ practice:true, mob:'scout' }); sim.begin([w,0],0); sim.s.phase='fight'; sim.s.now=5; const [a,b]=sim.s.f; a.x=-gap/2; b.x=gap/2; return sim; };
const land=(sim, move, i=0) => { const f=sim.s.f[i]; f.state='attack'; f.move=move; f.landed=false; sim.s.freeze=0; return sim.resolve(i,move); };

for (const [w,id] of WEAPON_IDS.entries()) test(`${id}: three basic hits beat him and two don't`, () => {
  for (const a of ['slash1','slash2','slash3']) for (const b of ['slash1','slash2','slash3']) for (const c of ['slash1','slash2','slash3']) for (const gap of [1,1.7]) { const sim=fight(w,gap), s=sim.s.f[1];
    land(sim,a); land(sim,b); assert.ok(s.health>0,`${a} ${b}`); assert.notEqual(s.state,'stagger'); land(sim,c); assert.equal(s.health,0); assert.equal(s.state,'dead'); }
  for (const m of ['thrust','sprintAttack','dashAttack','rollAttack','jumpAttack','throw','critical']) { const sim=fight(w,1.7); land(sim,m); const took=SCOUT.health-sim.s.f[1].health; assert.ok(took>=Math.min(SCOUT.health,m==='dashAttack'?5:8),`${m} ${took}`); } });

test('one parry breaks his posture, whichever blow and whatever he had, and he leaves the player an ordinary fighter', () => {
  for (const mv of ['slash1','slash2','slash3']) { const sim=fight(), [you,s]=sim.s.f; you.block=true; you.blockAt=sim.s.now-.05; assert.equal(land(sim,mv,1),'parry'); assert.equal(s.state,'stagger'); assert.equal(s.posture,s.brim); assert.equal(you.posture,0); assert.equal(sim.full(you),RULES.posture); }
});
test('two blocked hits break him, one does not, and his health and posture come back with each round', () => {
  for (const w of [0,1,2]) { const sim=fight(w,1.7), s=sim.s.f[1]; for (const n of [1,2]) { s.block=true; s.blockAt=0; s.window=-1; land(sim,'slash1'); assert.equal(s.state==='stagger',n===2); } sim.round([{ weapon:w },{ weapon:0 }]); assert.deepEqual([sim.s.f[1].health,sim.s.f[1].posture,sim.s.f[1].brim,sim.s.f[1].mob],[SCOUT.health,0,SCOUT.posture,'scout']); }
});
test('whatever buttons he is given, he only swings, blocks and parries', () => {
  const sim=fight(0,3), rnd=seeded(4), did=new Set(), moves=new Set(); sim.opts.endless=true; let held=0, b={};
  for (let i=0;i<60*60;i++) { if (--held<0) { held=rnd()*30; b={ attack:rnd()<.5, block:rnd()<.3, dash:rnd()<.3, roll:rnd()<.3, jump:rnd()<.3, sprint:rnd()<.4, forward:rnd()*2-1, side:rnd()*2-1 }; } sim.tick(pack({ attack:i%50<3 }),NEUTRAL,() => thought(pack(b))); const f=sim.s.f[1]; did.add(f.state); if (f.move) moves.add(f.move); assert.equal(f.w,'stick'); assert.equal(f.sprint,false); assert.ok(f.armed); }
  assert.deepEqual([...moves].sort(),['slash1','slash2','slash3']); for (const s of did) assert.ok(['free','attack','hit','recoil','stagger'].includes(s),s);
});
test('against a player on one knee he goes on with his combo, and never strikes them down', () => {
  const sim=fight(0,1.5), bot=new Bot(scoutBot({ ...PRESETS.hard, mode:'full', attackChoice:'any', hold:false }),seeded(2)), moves=new Set(); sim.breaks(0); for (let i=0;i<100;i++) { sim.tick(NEUTRAL,NEUTRAL,() => thought(pack(bot.step(sim,sim.s.f[1])))); if (sim.s.f[1].move) moves.add(sim.s.f[1].move); }
  assert.ok(moves.size&&[...moves].every(m => /^slash/.test(m)));
});
test('a practice fight with him can be won and lost, and its log plays back exactly', () => {
  const sim=new (mobOf('scout').Sim)({ practice:true, mob:'scout' }); sim.begin([1,0],0); const log=new Recorder(sim,[1,0],0), you=seeded(9), bot=new Bot(scoutBot({ ...PRESETS.normal, mode:'full', attackChoice:'any', hold:false }),seeded(3));
  for (let i=0;i<60*40;i++) { const a=pack({ weapon:1, attack:i%40<4, block:i%130>90, forward:you()<.7?1:0 }), said=[]; sim.tick(a,NEUTRAL,() => { const n=pack(bot.step(sim,sim.s.f[1])); said.push(n); return thought(n); }); log.tick(a,NEUTRAL,said); }
  const text=write(log.done({}),56), back=replay(read(text),() => {}); assert.deepEqual(back.s,sim.s); assert.match(text,/Scout/); assert.equal(JSON.parse(text).weapons[1],'stick');
});
test('every clip of his is whole, and each blow starts where the one before it goes on', () => {
  for (const id in EXTRA) if (id.startsWith('stick_')) for (let t=0;t<=EXTRA[id].total;t+=.02) for (const v of Object.values(samplePose(id,t)).flat()) assert.ok(Number.isFinite(v),id);
  for (const [a,b] of [['slash1','slash2'],['slash2','slash3']]) { const p=samplePose('stick_'+a,ARMS.stick.M[a].chain), q=samplePose('stick_'+b,0); for (const c of ['g','d','c','p']) p[c].forEach((v,i) => assert.ok(Math.abs(v-q[c][i])<(c==='c'?1:.02),`${b} ${c}`)); }
});
test('the list of opponents: ids and names differ, the first is the duelist, and an unknown one falls back to it', () => {
  assert.equal(MOBS[0].id,'duelist'); assert.equal(MOBS[0].Sim,Sim); for (const k of ['id','name']) assert.equal(new Set(MOBS.map(m => m[k])).size,MOBS.length); assert.equal(mobOf('nobody'),MOBS[0]); assert.equal(mobOf(undefined),MOBS[0]);
});
test('after he parries, his first blow always lands, from as far as the player can strike', () => {
  const missed=[]; for (const w of [0,1,2]) for (const mv of ['slash1','slash2','slash3']) for (let gap=.8;gap<=ARMS[WEAPON_IDS[w]].M[mv].reach+.25;gap+=.1) for (const wait of [0,8,16]) { const sim=fight(w,gap), [you,s]=sim.s.f; s.block=true; s.blockAt=s.guardFrom=sim.s.now-.05; const what=land(sim,mv); if (what!=='parry') continue;
    s.block=false; let hit=false; for (let i=0;i<70&&!hit;i++) { sim.tick(pack({ back:1, forward:-1 }),NEUTRAL,() => thought(pack({ attack:i>=wait&&i<wait+4 }))); hit=sim.s.f[0].health<100; } if (!hit) missed.push([w,mv,gap.toFixed(1),wait].join(' ')); }
  assert.deepEqual(missed,[]);
});

test('the stick has its own wooden sounds, and every one of them is there', async () => {
  const { SCOUT }=await import('../js/scout.js'), { ARMS }=await import('../js/sim.js'), { existsSync }=await import('node:fs');
  assert.deepEqual(Object.keys(ARMS.stick.sounds).sort(),['block','hit','parry']); assert.equal(ARMS.stick.sounds,SCOUT.sounds); assert.ok(!ARMS.quillblade?.sounds);
  for (const n of Object.values(SCOUT.sounds)) assert.ok(existsSync(new URL(`../sounds/${n}1.flac`,import.meta.url)),n);
});
