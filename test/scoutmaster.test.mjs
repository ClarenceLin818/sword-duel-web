// covers: js/rules/grabs.js
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons, packInput, NO_INPUT, UNPARRYABLE_MOVES, FIGHT_RULES, ARENA_FLOORS } from '../js/rules/sim.js';
import { MOBS, mobById } from '../js/engines/mobs.js';
import { SCOUT } from '../js/content/isle/scout/scout.js';
import { ScoutmasterSim, SCOUTMASTER_KIT } from '../js/content/isle/scoutmaster/scoutmaster.js';
import { SCOUTMASTER_MOVES as M, SCOUTMASTER_CLIPS, SCREAM_GRAB_TIMES, BODY_SCALE, bossPose, attackStretch, weaponLines, carriedAt } from '../js/content/isle/scoutmaster/scoutmaster-moves.js';
 import { BOSSES } from '../js/engines/bosses.js'; import { drillsOf } from '../js/rules/drills.js'; import { ENEMY_NUMBERS } from '../js/definitions/numbers.js'; import { OnlineSession } from '../js/online/session.js'; import { IslandSim } from '../js/content/isle/isle.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();
const face=(d, opts={}) => { const g=new ScoutmasterSim({ seed:5, ...opts }); g.begin([0,0],opts.map||0); while (g.state.phase==='count') g.tick(packInput({ map:opts.map||0 }),NO_INPUT); const [a,b]=g.state.fighters; b.restLeft=1e9; b.x=b.z=b.facing=0; a.x=0; a.z=d; g.events.length=0; return g; };
const run=(g, k, press=() => ({})) => { const [a,b]=g.state.fighters; g.begins(b,a,k); for (let i=0;i<400&&(b.state==='attack'||g.state.pauseLeft>0);i++) g.tick(packInput(press(b.stateTime,b.move)),NO_INPUT); return g; };
const kinds=g => g.events.map(e => e.kind), of=(g,k) => g.events.filter(e => e.kind===k&&e.by===0);

test('scoutmaster: he can be chosen in practice, is half as tall again as a player, and has six times the Scout’s health and three times his posture', () => {
  const m=mobById('scoutmaster'); assert.equal(m.Sim,ScoutmasterSim); assert.equal(m.bot,false); assert.equal(MOBS.filter(x => x.id==='scoutmaster').length,1); assert.equal(BODY_SCALE,1.5);
  const f=face(3).state.fighters[1]; assert.equal(f.maxHealth,143); assert.equal(f.maxPosture,3*SCOUT.posture); assert.equal(f.health,f.maxHealth); });
test('scoutmaster: his arms never come apart or go through the floor in an attack', () => { for (const [k,m] of [...Object.entries(M),...Object.entries(SCOUTMASTER_CLIPS)]) for (let t=0;t<=m.total;t+=1/30) { const q=bossPose(m,t); assert.ok(attackStretch(q)<.02,`${k} ${t}`); if (M[k]) for (const h of ['r','l']) assert.ok(weaponLines(q)[h][1][1]>-.06,`${k} ${t}`); } });
test('scoutmaster: every blow of the combo hits near and far, can be parried, the first two also blocked, and follows the one before', () => {
  for (const k of ['swipe','swipe2','slam']) { for (const d of [1,1.8,2.8]) assert.equal(of(run(face(d),k),'hit').length,1,`${k} at ${d}`); const at=M[k].hits[0].at;
    assert.equal(of(run(face(1.8),k,() => ({ block:true })),'block').length,+(k!=='slam'),k); const g=run(face(1.8),k,t => ({ block:t>at-.08&&t<at+.3 })); assert.equal(of(g,'parry').length,1,k); assert.equal(g.state.fighters[1].state,'recoil'); assert.equal(g.state.fighters[1].posture,SCOUT.parried); }
  assert.ok(SCOUTMASTER_KIT.strings.some(o => o.moves.join()==='swipe,swipe2,slam')); });
test('scoutmaster: the hug can’t be blocked, parried or jumped, takes half of full health, and is escaped by a roll, a dash or a few steps back or aside', () => {
  assert.ok(UNPARRYABLE_MOVES.includes('grab')); const at=M.grab.hits[0].at, caught=g => kinds(g).includes('grab');
  for (const press of [() => ({}),() => ({ block:true }),t => ({ block:t>at-.08 }),t => ({ jump:t>at-.15&&t<at-.05 })]) { const g=run(face(1.8),'grab',press); assert.ok(caught(g)); assert.equal(g.state.fighters[0].health,FIGHT_RULES.health/2); assert.ok(kinds(g).includes('drop')); }
  for (const press of [t => ({ roll:t>at-.15&&t<at-.05 }),t => ({ dash:t>at-.15&&t<at-.05 }),t => ({ forward:t>.5?-1:0 }),t => ({ side:t>.5?1:0 })]) { const g=run(face(1.8),'grab',press); assert.ok(!caught(g)); assert.equal(g.state.fighters[0].health,FIGHT_RULES.health); } });
test('scoutmaster: whoever he holds hangs face to face with him and can do nothing until he lets go', () => {
  const g=face(2.4), [a,b]=g.state.fighters; g.begins(b,a,'grab'); let held=0; for (let i=0;i<400&&a===g.state.fighters[0];i++) { g.tick(packInput(held?{ attack:i%6<3, roll:i%9<2, forward:-1 }:{}),NO_INPUT); if (a.state==='held') { held++; if (b.stateTime>SCREAM_GRAB_TIMES.up[1]&&b.stateTime<SCREAM_GRAB_TIMES.scream[1]) { assert.ok(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-carriedAt(b.stateTime,b.hitClip)[0])<.02); assert.ok(Math.cos(a.facing-b.facing)<-.99); } } else if (held) break; } assert.ok(held>120); assert.ok(['hit','free'].includes(a.state)); });
test('scoutmaster: the scream can end a round, and nobody hangs in the air after he is stopped', () => {
  const g=face(1.8), [a,b]=g.state.fighters; a.health=40; run(g,'grab'); assert.equal(g.state.roundsWon[1],1); assert.equal(g.state.fighters[0].state==='held',false);
  const h=face(1.8), [c,d]=h.state.fighters; h.begins(d,c,'grab'); while (c.state!=='held') h.tick(NO_INPUT,NO_INPUT); h.set(d,'stagger'); h.tick(NO_INPUT,NO_INPUT); assert.notEqual(c.state,'held'); });
test('scoutmaster: held at the edge of every map, everyone stays inside', () => { for (let map=0;map<ARENA_FLOORS.length;map++) for (const way of [0,1,2,3]) { const g=face(1.8,{ map }), [a,b]=g.state.fighters, w=way*Math.PI/2; let r=0; while (g.open(Math.sin(w)*(r+.1),Math.cos(w)*(r+.1))>.4) r+=.1; a.x=Math.sin(w)*r; a.z=Math.cos(w)*r; b.x=a.x-Math.sin(w)*1.6; b.z=a.z-Math.cos(w)*1.6; b.facing=w;
  g.begins(b,a,'grab'); let held=0; assert.equal(g.state.map,map); for (let i=0;i<300;i++) { g.tick(packInput({ map }),NO_INPUT); if (a.state==='held') held++; assert.ok(g.open(a.x,a.z)>-.01&&g.open(b.x,b.z)>-.01,`map ${map}`); } assert.ok(held); } });
test('scoutmaster: he fights by himself with all his moves, on the map and in the rounds of a duel', () => { const used=new Set(); const g=new ScoutmasterSim({ seed:3 }); g.begin([0,0],3); assert.equal(g.goal,FIGHT_RULES.wins); assert.equal(g.state.map,3);
  for (let i=0;i<60*60;i++) { const [a,b]=g.state.fighters; if (g.state.phase==='fight') { a.health=100; b.health=b.maxHealth; } g.tick(packInput({ map:3 }),NO_INPUT); assert.equal(g.state.map,3); if (b.state==='attack') used.add(b.move); assert.equal(b.enraged,false); } assert.deepEqual([...used].sort(),['grab','hold','slam','swipe','swipe2']);
  g.opts.endless=false; const wins=[0,0]; const h=new ScoutmasterSim({ seed:9 }); h.begin([0,0],0); for (let i=0;i<60*200&&h.state.phase!=='over';i++) h.tick(NO_INPUT,NO_INPUT); assert.equal(h.state.phase,'over'); assert.deepEqual([...h.state.roundsWon],[0,FIGHT_RULES.wins]); });
test('scoutmaster: a practice fight with endless health goes on after the scream', () => { const g=run(face(1.8,{ endless:true }),'grab'); assert.equal(g.state.fighters[0].health,FIGHT_RULES.health); });

test('the view keeps no value under the name of one of its methods', () => {
  const code=fs.readFileSync(new URL('../js/drawing/view.js',import.meta.url),'utf8'), methods=[...code.matchAll(/^  (?:get )?(\w+)\([^\n]*\) \{/gm)].map(m => m[1]);
  assert.ok(methods.includes('grip')); assert.deepEqual(methods.filter(m => new RegExp(`this\\.${m} ?=(?!=)`).test(code)),[]); });

// ---------- the mini-boss ----------
const HIM=BOSSES.find(b => b.kit.id==='scoutmaster'), duel=(d, players=1) => { const g=new HIM.Sim({ seed:5, players }); g.begin(Array(players).fill(0)); while (g.state.phase==='count') g.tick(Array(players).fill(NO_INPUT)); const [a,b]=g.state.fighters; b.restLeft=1e9; b.x=b.z=b.facing=0; b.target=0; a.x=0; a.z=d; g.events.length=0; return g; };
test('scoutmaster, mini-boss: in Fight the Boss he has the numbers and moves of the mob, one phase, and one fight decides it', () => {
  assert.equal(HIM.kit,SCOUTMASTER_KIT); const g=duel(3), b=g.state.fighters[1]; assert.equal(g.goal,1); assert.deepEqual([b.maxHealth,b.maxPosture],[143,120]); assert.deepEqual([1,2,3,4].map(players => new HIM.Sim({ players }).state.fighters[1].maxHealth),ENEMY_NUMBERS.scoutmaster.size.map(s => s[0]));
  b.health=1; b.restLeft=0; for (let i=0;i<60*20;i++) { g.state.fighters[0].health=100; g.tick(NO_INPUT,NO_INPUT); assert.ok(!b.enraged&&b.state!=='ignite'); } assert.ok(!drillsOf(HIM.kit).some(o => o.id==='hold'||o.hot||o.cold)); });
test('scoutmaster, mini-boss: with friends his hug takes one of them only, and he stays with that one until he lets go', () => {
  const g=duel(1.8,2), [a,b,c]=g.state.fighters; c.x=.3; c.z=1.8; g.begins(b,a,'grab'); let held=0; for (let i=0;i<60*4&&b.state==='attack';i++) { g.tick([NO_INPUT,NO_INPUT]); const n=[a,c].filter(p => p.state==='held').length; assert.ok(n<2); if (n) { held++; assert.equal(g.state.fighters[b.target].state,'held'); } }
  assert.ok(held>100); assert.equal(g.events.filter(e => e.kind==='grab').length,1); assert.deepEqual([a.health,c.health].sort((x,y) => x-y),[100-Math.round(50*1.25),100]);
  const h=duel(1.8,2), [p,q]=h.state.fighters; h.state.fighters[2].x=9; h.begins(q,p,'grab'); while (p.state!=='held') h.tick([NO_INPUT,NO_INPUT]); h.breaks(1); h.tick([NO_INPUT,NO_INPUT]); assert.notEqual(p.state,'held'); assert.equal(q.state,'stagger'); });
test('scoutmaster, mini-boss: he can be struck from behind, alone and by a friend he isn’t looking at', () => { for (const players of [1,2]) { const g=duel(3,players), b=g.state.fighters[1], me=players>1?2:0, p=g.state.fighters[me]; p.x=0; p.z=-1.9; p.facing=0; const hit=packInput({ attack:true, loose:true, yaw:0 }), still=packInput({ loose:true, yaw:0 });
  for (let i=0;i<200;i++) { const o=i<3?hit:still; g.tick(players>1?[NO_INPUT,o]:[o]); } const blow=g.events.find(e => e.kind==='hit'&&e.by===1); assert.equal(blow?.move,'critical',players+''); assert.ok(blow.back); assert.ok(b.health<b.maxHealth); assert.ok(!b.struckFromBehind); } });
test('scoutmaster, mini-boss: four players over slow, uneven connections see the same fight, also while he holds one', () => {
  let now=0, q=9, held=0; const rnd=() => (q=(q*16807)%2147483647)/2147483647, wire=[], W=[0,2,1,0], P=W.map(() => ({})), all=W.map((_,me) => { const g=new HIM.Sim({ seed:3, players:4 }); g.begin(W); return new OnlineSession(g,me,2,packInput({ weapon:W[me] }),(m,to) => wire.push([now+90+rnd()*70,me?0:to,me,JSON.stringify(m)]),() => now,4,7); });
  for (let i=0;i<1800;i++) { now+=1000/60; for (let k=wire.length-1;k>=0;k--) if (wire[k][0]<=now) { const [,to,from,m]=wire.splice(k,1)[0]; all[to].receive(JSON.parse(m),from); } all.forEach((s,p) => { if (i%20===0) P[p]={ forward:rnd()*2-.6, side:rnd()*2-1, attack:rnd()<.15, block:rnd()<.4 }; s.update(1/60,() => packInput({ weapon:W[p], ...P[p] })); }); if (all[0].sim.team.some(p => p.state==='held')) held++; }
  assert.ok(held>10,'held '+held); all.forEach(s => s.replay()); const t=Math.min(...all.map(s => s.known))-1; assert.ok(t>1600); for (const s of all) { assert.deepEqual(s.snaps.get(t),all[0].snaps.get(t)); assert.equal(s.stats.repairs,0); } });
test('scoutmaster, mini-boss: on Scout Island his name and bar show while he is after somebody near, with as many times the health as there are players, and he is not the boss of the level', () => {
  for (const players of [1,3]) { const g=new IslandSim({ seed:4, players }); g.begin(Array(players).fill(0)); const i=g.mobs.find(n => g.name(n)==='Scoutmaster'), m=g.state.fighters[i]; assert.equal(m.maxHealth,143*players); assert.ok(g.chief(i)&&!g.last(i)); assert.ok(g.mobs.every(n => n===i||g.chief(n)===g.last(n))); assert.equal(g.lord,0);
    Object.assign(g.p,{ x:m.x-3, z:m.z, lastX:m.x-3, lastZ:m.z }); assert.equal(g.lord,0,'not before he has noticed them'); g.wake(i-1,0); assert.equal(g.lord,i); g.p.x-=100; assert.equal(g.lord,0); g.p.x+=100; m.state='dead'; assert.equal(g.lord,0); } });
