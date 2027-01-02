import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, packInput, NO_INPUT, WEAPON_STATS, WEAPON_IDS } from '../js/rules/sim.js';
import { BOSSES } from '../js/engines/bosses.js';
import { FightRecorder, replayFight, writeLog, readLog } from '../js/online/fight-log.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();
// A fight with the boss at the middle, doing nothing of his own, and the player d metres in front of him.
const ready=(B, god, d=2.6, opts) => { const g=new B.Sim({ seed:5, god, ...opts }); g.begin([0,0]); while (g.state.phase==='count') g.tick(NO_INPUT,NO_INPUT); const [a,b]=g.state.fighters; b.x=b.z=b.facing=0; b.restLeft=1e9; a.x=0; a.z=d; a.facing=Math.PI; g.events.length=0; return g; };
const does=(g, k, press=() => ({})) => { const [a,b]=g.state.fighters; g.begins(b,a,k); for (let i=0;i<400&&b.state==='attack';i++) g.tick(packInput(press(b.stateTime,g)),NO_INPUT); return g.events.filter(e => e.by===0); };

// The Shogun's grab does take hold of the player (Clarence), see the next test. His throw only ever hits whom he already holds, Big Chop only slides to a stop after a charge, and the Scoutmaster only screams at whom he holds.
test('God mode: no move of any boss costs health or posture, or moves or stops the player, blocked or not', () => {
  for (const B of BOSSES) for (const k in B.kit.M) for (const block of [false,true]) { if (k==='seize') continue; let hits=0;
    for (const d of [2,2.6,3.6]) { const g=ready(B,true,d), a=g.state.fighters[0], blows=does(g,k,t => ({ block:block&&t>.05 })).filter(e => ['hit','block'].includes(e.kind)); hits+=blows.length;
      assert.equal(a.health,100,`${B.name} ${k}`); assert.equal(a.posture,0); if (!B.kit.holds) { assert.equal(a.state,'free'); assert.equal(a.slideLeft,0); } assert.ok(blows.every(e => e.kind==='block'||e.god)); }
    if (!block&&!k.startsWith('behind')&&!['cast','halt','hold','warcry'].includes(k)&&!(k in (B.kit.holds||{}))&&!['flit','skitter','sprint'].includes(k)&&!['ward'].includes(WEAPON_STATS[B.kit.arms].M[k].kind)) assert.ok(hits,`${B.name} never reached the player with ${k}`); } });
test('God mode: the Shogun can still grab and throw, but it costs nothing', () => { const B=BOSSES.find(b => b.kit.M.cast), g=ready(B,true), [a]=g.state.fighters; does(g,'seize'); assert.equal(g.events.filter(e => e.kind==='grab').length,1); const hits=g.events.filter(e => e.kind==='hit'&&e.move==='cast'); assert.equal(hits.length,3); assert.ok(hits.every(e => e.god&&e.damage===0)); assert.equal(a.health,100); assert.equal(a.posture,0); assert.equal(a.state,'free'); });
test('God mode: a blow in the middle of an attack does not stop it', () => {
  for (const god of [false,true]) { const B=BOSSES[0], g=ready(B,god,2.2), [a,b]=g.state.fighters, at=B.kit.M.swat.hits[0].at; does(g,'swat',t => ({ attack:t>at-.15 })); const struck=g.events.findIndex(e => e.kind==='hit'&&e.by===0), landed=g.events.findIndex(e => e.kind==='hit'&&e.by===1); assert.ok(struck>=0); assert.equal(landed>=0&&b.health<b.maxHealth,god); } });
test('God mode: any one hit beats any boss, with every weapon, at full health and in either half of the fight', () => {
  const run=(B, god, w, how, hot) => /* the witch is slimmer, and would walk away */ { const g=ready(B,god,how==='throw'?4:B.name==='Mountain Witch'?1.6:2.4), [a,b]=g.state.fighters; g.opts.practice=false; a.weapon=w; b.enraged=hot; if (how==='critical') g.breaks(1); for (let i=0;i<150;i++) { if (b.state==='free') b.x=b.z=b.velocityX=b.velocityZ=0; g.tick(packInput(how==='throw'?{ block:i<60, attack:i>40&&i<44 }:{ attack:i<4 }),NO_INPUT); } return [g,g.events.filter(e => e.kind==='hit'&&e.by===1)]; };
  for (const B of BOSSES) for (const w of WEAPON_IDS) for (const how of ['slash1','critical','throw']) { const [off,a]=run(B,false,w,how,false), name=`${B.name} ${w} ${how}`; assert.equal(a[0]?.move,how,name); assert.equal(a[0].damage,WEAPON_STATS[w].M[how].damage); assert.notEqual(off.state.fighters[1].state,'dead');
    for (const hot of [false,true]) { const [on,b]=run(B,true,w,how,hot); assert.equal(b.length,1,name); assert.equal(on.state.fighters[1].state,'dead',name); assert.equal(on.state.roundsWon[0],1); assert.ok(!on.events.some(e => e.kind==='ignite')); } } });
test('God mode: a parry still works, and it never counts with friends in the fight', () => {
  const B=BOSSES[0]; let at=9; does(ready(B,true),'swat',(t,g) => { if (at===9&&g.events.some(e => e.god)) at=t; return {}; }); const seen=does(ready(B,true),'swat',t => ({ block:t>at-.12&&t<at+.1 })); assert.ok(seen.some(e => e.kind==='parry'));
  const g=new B.Sim({ seed:5, players:2, god:true }); g.begin([0,0]); assert.equal(g.god,false); });
test('God mode: switched on and off in the middle of a fight, the log still plays back exactly, and remembers it was on', () => {
  for (const B of BOSSES) { const g=new B.Sim({ seed:7 }); g.begin([1,0]); const R=new FightRecorder(g,[1,0],B.kit.spec.map,7,B.id); let r=3; const rnd=() => (r=r*16807%2147483647)/2147483647;
    for (let i=0;i<1500;i++) { if (i===500) g.opts.god=true; if (i===1000) g.opts.god=false; if (i===400) assert.equal(g.helped,false); const a=packInput({ attack:rnd()<.2, block:rnd()<.2, forward:1, weapon:1 }); g.tick(a,NO_INPUT); R.tick(a,NO_INPUT,[]); }
    assert.equal(g.helped,true); const text=writeLog(R.done(),1), back=replayFight(readLog(text),() => {}); assert.deepEqual(back.state,g.state); assert.equal(back.helped,true); } });
