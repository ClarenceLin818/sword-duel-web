// The Samurai: a step above the Scout, three cuts, a block and a parry, and a sword that goes in and out of its scabbard.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons, pack, thought, WEAPON_IDS, NEUTRAL, ARMS, RULES } from '../js/sim.js';
import { SCOUT, scoutBot } from '../js/scout.js'; import { SAMURAI } from '../js/samurai.js'; import { guard, sheathed } from '../js/samurai-moves.js'; import { mobOf } from '../js/mobs.js'; import { Bot, PRESETS } from '../js/bot.js'; import { Recorder, replay, write, read } from '../js/log.js'; import { samplePose, EXTRA, MOVE_SETS } from '../js/moves.js';
import { needAll } from '../js/catalog.js'; await needAll();
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const id='samurai', seeded=s => () => ((s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0)>>>0)/4294967296;
const fight=(w=0, gap=1.4) => { const sim=new (mobOf(id).Sim)({ practice:true, mob:id }); sim.begin([w,0],0); sim.s.phase='fight'; sim.s.now=5; const [a,b]=sim.s.f; a.x=-gap/2; b.x=gap/2; return sim; };
const land=(sim, move, i=0) => { const f=sim.s.f[i]; f.state='attack'; f.move=move; f.landed=false; sim.s.freeze=0; return sim.resolve(i,move); };

test('he has more health, posture and damage than the Scout', () => { for (const k of ['health','posture']) assert.ok(SAMURAI[k]>SCOUT[k]); SAMURAI.damage.forEach((d,i) => assert.ok(d>SCOUT.damage[i])); });
for (const [w,arm] of WEAPON_IDS.entries()) test(`${arm}: the fourth basic hit beats him, not the third, and clean hits alone don't stagger him`, () => {
  for (const mv of ['slash1','slash2','slash3']) { const sim=fight(w,1.7), s=sim.s.f[1]; for (const n of [1,2,3]) { land(sim,mv); assert.ok(s.health>0,`${mv} ${n}`); assert.notEqual(s.state,'stagger'); } land(sim,mv); assert.equal(s.health,0); assert.equal(s.state,'dead'); } });
test('two parries break his posture, one does not', () => { const sim=fight(), [you,s]=sim.s.f; for (const n of [1,2]) { you.state='free'; you.block=true; you.blockAt=sim.s.now-.05; you.guardFrom=you.blockAt; assert.equal(land(sim,'slash1',1),'parry'); assert.equal(s.state==='stagger',n===2,`${n}`); } });
test('three blocked hits break him, two do not', () => { for (const w of [0,1,2]) { const sim=fight(w,1.7), s=sim.s.f[1]; for (const n of [1,2,3]) { s.state='free'; s.block=true; s.blockAt=0; s.window=-1; land(sim,'slash1'); assert.equal(s.state==='stagger',n===3,`${w} ${n}`); } } });
test('whatever buttons he is given, he only cuts, blocks and parries', () => {
  const sim=fight(0,3), rnd=seeded(4), did=new Set(), moves=new Set(); sim.opts.endless=true; let held=0, b={};
  for (let i=0;i<60*120;i++) { if (--held<0) { held=rnd()*30; b={ attack:rnd()<.5, block:rnd()<.3, dash:rnd()<.3, roll:rnd()<.3, jump:rnd()<.3, sprint:rnd()<.4, forward:rnd()*2-1, side:rnd()*2-1 }; } sim.tick(pack({ attack:i%200<3 }),NEUTRAL,() => thought(pack(b))); const f=sim.s.f[1]; did.add(f.state); if (f.move) moves.add(f.move); assert.ok(f.armed); }
  assert.deepEqual([...moves].sort(),['slash1','slash2','slash3']); for (const s of did) assert.ok(['free','attack','hit','recoil','stagger'].includes(s),s); });
test('after he parries, his first cut always lands, from as far as the player can strike', () => {
  const missed=[]; for (const w of [0,1,2]) for (const mv of ['slash1','slash2','slash3']) for (let gap=.8;gap<=ARMS[WEAPON_IDS[w]].M[mv].reach+.25;gap+=.1) for (const wait of [0,8,16]) { const sim=fight(w,gap), [,s]=sim.s.f; s.block=true; s.blockAt=s.guardFrom=sim.s.now-.05; if (land(sim,mv)!=='parry') continue;
    s.block=false; let hit=false; for (let i=0;i<70&&!hit;i++) { sim.tick(pack({ back:1, forward:-1 }),NEUTRAL,() => thought(pack({ attack:i>=wait&&i<wait+4 }))); hit=sim.s.f[0].health<RULES.health; } if (!hit) missed.push([w,mv,gap.toFixed(1),wait].join(' ')); }
  assert.deepEqual(missed,[]); });
test('a practice fight with him plays back exactly from its log', () => {
  const sim=new (mobOf(id).Sim)({ practice:true, mob:id }); sim.begin([1,0],0); const log=new Recorder(sim,[1,0],0), you=seeded(9), bot=new Bot(scoutBot({ ...PRESETS.normal, mode:'full', attackChoice:'any', hold:false }),seeded(3));
  for (let i=0;i<60*40;i++) { const a=pack({ weapon:1, attack:i%40<4, block:i%130>90, forward:you()<.7?1:0 }), said=[]; sim.tick(a,NEUTRAL,() => { const n=pack(bot.step(sim,sim.s.f[1])); said.push(n); return thought(n); }); log.tick(a,NEUTRAL,said); }
  const text=write(log.done({}),102), back=replay(read(text),() => {}); assert.deepEqual(back.s,sim.s); assert.equal(JSON.parse(text).weapons[1],'katana'); });
test('every clip is whole, and each cut starts where the one before it goes on', () => {
  const mine=Object.keys(EXTRA).filter(k => k.startsWith('samurai_')); assert.ok(mine.length>30); for (const k of mine) for (let t=0;t<=EXTRA[k].total;t+=.02) for (const v of Object.values(samplePose(k,t)).flat()) assert.ok(Number.isFinite(v),k);
  for (const [a,b] of [['slash1','slash2'],['slash2','slash3']]) { const p=samplePose(id+'_'+a,ARMS[id].M[a].chain), q=samplePose(id+'_'+b,0); for (const c of ['g','d','c','p']) p[c].forEach((v,i) => assert.ok(Math.abs(v-q[c][i])<(c==='c'?1:.02),`${b} ${c}`)); } });
test('at ease the sword is in its scabbard, on guard it is not, and it gets there without a jump', () => {
  const W=MOVE_SETS.samurai, rest=W.walkPose(.2,0,1.3,1), S=sheathed(rest); for (const c of ['g','d']) rest[c].forEach((v,i) => assert.ok(Math.abs(v-S[c][i])<1e-9)); W.walkPose(0,0,0,0).g.forEach((v,i) => assert.ok(Math.abs(v-guard.g[i])<1e-9));
  let was=null; for (let r=0;r<=1.0001;r+=.005) { const q=W.walkPose(0,0,0,Math.min(1,r)); if (was) assert.ok(Math.hypot(...q.g.map((v,i) => v-was.g[i]))<.02,`${r}`); assert.ok(Math.hypot(...q.d)>.3); was=q; } });
