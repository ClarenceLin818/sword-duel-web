import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { MUSIC_PIECES, musicSceneOf, createMusicFollower } from '../js/sound/music.js';
import { BOSSES } from '../js/engines/bosses.js';
import { NO_INPUT, loadWeapons } from '../js/rules/sim.js';
import { IslandSim } from '../js/content/isle/isle.js';
import { CanyonSim } from '../js/content/canyon/canyon.js'; import { CastleSim } from '../js/content/castle/castle.js'; import { MOBS } from '../js/content/castle/castle-map.js'; import { KingdomSim } from '../js/content/kingdom/kingdom.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();

const heard=() => { const log=[]; return { log, start(p,again) { log.push(`start ${p}${again?' again':''}`); }, rage(t) { if (log.at(-1)!=='rage') log.push('rage'); this.since??=t; }, end(won) { log.push(won?'won':'lost'); }, stop() { log.push('stop'); } }; };

test('every piece has its files',() => { for (const p in MUSIC_PIECES) for (const k of ['intro','p1','rise','p2','win','lose']) assert.ok(existsSync(new URL(`../sounds/music/${p}-${k}.mp3`,import.meta.url)),p+k); });

test('the music follows a whole fight against Big Toast',() => {
  const sim=new BOSSES[0].Sim({}), p=heard(), go=createMusicFollower(p), run=(n,x=NO_INPUT) => { for (let i=0;i<n;i++) { sim.tick(x,NO_INPUT); go(musicSceneOf(sim)); } };
  sim.begin([0,0],4); run(10); assert.deepEqual(p.log,['start toast']); while (sim.state.phase!=='fight') run(1);
  const f=sim.state.fighters[1]; sim.state.fighters[0].x=9; f.health=f.maxHealth*.49; run(200); assert.deepEqual(p.log,['start toast','rage']); assert.ok(p.since<.1,'the build-up starts with his rage');
  sim.state.fighters[0].health=0; sim.state.fighters[0].state='dead'; sim.state.phase='end'; sim.state.phaseTime=0; sim.state.winner=1; run(5); assert.equal(p.log.at(-1),'lost'); });

test('win, another try, a fight wound back online, and leaving',() => {
  const p=heard(), go=createMusicFollower(p), w=x => ({ piece:'toast', hot:false, since:99, over:'', waits:false, count:false, ...x });
  go(w({ waits:true })); assert.deepEqual(p.log,[]); go(w()); go(w({ hot:true, since:0 })); go(w()); go(w({ hot:true, since:.1 })); assert.deepEqual(p.log,['start toast','rage']);
  go(w({ hot:true, over:'won' })); go(w({ hot:true, over:'won' })); go(w({ count:true })); assert.deepEqual(p.log,['start toast','rage','won','start toast again']);
  go(w({ hot:true })); go(w({ count:true })); assert.equal(p.log.at(-1),'start toast again'); go(null); go(null); assert.equal(p.log.at(-1),'stop'); });

const SILENT=['Scoutmaster','Troll Chieftain']; // gets no music
test('every boss with music has a piece of his own, whose change takes as long as his rage',() => { const b=new (BOSSES.find(b => b.name===SILENT[0]).Sim)({}); b.begin([0,0],4); assert.equal(musicSceneOf(b),null);
  const all=BOSSES.filter(b => !SILENT.includes(b.name)).map(b => { const sim=new b.Sim({}); sim.begin([0,0],4); const { piece }=musicSceneOf(sim); assert.equal(MUSIC_PIECES[piece].rage,sim.spec.ignite,b.name); return piece; }); assert.equal(new Set(all).size,all.length); });

test('on Scout Island it plays once Big Toast has noticed someone on his island, and stops with him',() => {
  const g=new IslandSim({ seed:4 }), p=heard(), go=createMusicFollower(p); g.begin([0]); go(musicSceneOf(g,true)); assert.deepEqual(p.log,[]);
  g.p.onBossIsland=true; const f=g.state.fighters[g.giant]; f.mood='home'; go(musicSceneOf(g,true)); assert.deepEqual(p.log,[]); f.mood='after'; go(musicSceneOf(g,true)); f.enraged=true; go(musicSceneOf(g,true)); f.state='dead'; go(musicSceneOf(g,true)); assert.deepEqual(p.log,['start toast','rage','won']); });

test('only Big Chop\'s music is louder and only his crowd quieter, in his boss fight and at the end of Orc Canyon',() => {
  for (const p in MUSIC_PIECES) { const { loud=1, crowd=1 }=MUSIC_PIECES[p]; if (p==='chop') assert.ok(loud>1&&crowd<1); else assert.deepEqual([loud,crowd],[1,1]); }
  const b=new (BOSSES.find(b => b.name==='Big Chop').Sim)({}); b.begin([0,0],4); assert.equal(musicSceneOf(b).piece,'chop');
  const g=new CanyonSim({ seed:4 }); g.begin([0]); assert.equal(musicSceneOf(g,true),null); g.p.onBossIsland=true; assert.equal(musicSceneOf(g,true).piece,'chop'); const k=new KingdomSim({ seed:4 }); k.begin([0]); k.p.onBossIsland=true; assert.equal(musicSceneOf(k,true).piece,'brightmane'); });

test('on the Road to the Shogun the witch has her music while she is after somebody, and the Shogun his own in his arena',() => {
  const g=new CastleSim({ seed:4 }), p=heard(), go=createMusicFollower(p); g.begin([0]); go(musicSceneOf(g,true)); assert.deepEqual(p.log,[]); const hag=MOBS.findIndex(m => m.kind==='witch')+1, h=g.state.fighters[hag];
  g.p.x=h.x+3; g.p.z=h.z; go(musicSceneOf(g,true)); assert.deepEqual(p.log,[]); h.mood='after'; go(musicSceneOf(g,true)); assert.deepEqual(p.log,['start witch']); h.enraged=true; go(musicSceneOf(g,true)); h.state='dead'; g.state.witchFallenTime=1; go(musicSceneOf(g,true)); assert.deepEqual(p.log,['start witch','rage','won']);
  g.state.witchFallenTime=9; assert.equal(musicSceneOf(g,true),null); g.p.onBossIsland=true; g.state.fighters[MOBS.length].mood='after'; const w=musicSceneOf(g,true); assert.equal(w.piece,'shogun'); assert.equal(w.waits,false); });
