import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons, pack, NEUTRAL, UNPARRYABLE, RULES, FLOORS } from '../js/sim.js';
import { MOBS, mobOf } from '../js/mobs.js';
import { SCOUT } from '../js/scout.js';
import { ScoutmasterSim, SCOUTMASTER, LONGARMS } from '../js/scoutmaster.js';
import { SCOUTMASTER_MOVES as M, SCOUTMASTER_CLIPS, HOLD, SCALE, bossPose, bossStretch, bossSticks, carried } from '../js/scoutmaster-moves.js';
import { Recorder, replay, write } from '../js/log.js'; import { BOSSES } from '../js/bosses.js'; import { drills } from '../js/drills.js'; import { NUMBERS } from '../js/numbers.js'; import { Session } from '../js/session.js'; import { IslandSim } from '../js/island.js';
import { needAll } from '../js/catalog.js'; await needAll();
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const face=(d, opts={}) => { const g=new ScoutmasterSim({ seed:5, ...opts }); g.begin([0,0],opts.map||0); while (g.s.phase==='count') g.tick(pack({ map:opts.map||0 }),NEUTRAL); const [a,b]=g.s.f; b.wait=1e9; b.x=b.z=b.face=0; a.x=0; a.z=d; g.events.length=0; return g; };
const run=(g, k, press=() => ({})) => { const [a,b]=g.s.f; g.begins(b,a,k); for (let i=0;i<400&&(b.state==='attack'||g.s.freeze>0);i++) g.tick(pack(press(b.t,b.move)),NEUTRAL); return g; };
const kinds=g => g.events.map(e => e.kind), of=(g,k) => g.events.filter(e => e.kind===k&&e.by===0);

test('scoutmaster: he can be chosen in practice, is half as tall again as a player, and has six times the Scout’s health and three times his posture', () => {
  const m=mobOf('scoutmaster'); assert.equal(m.Sim,ScoutmasterSim); assert.equal(m.bot,false); assert.equal(MOBS.filter(x => x.id==='scoutmaster').length,1); assert.equal(SCALE,1.5);
  const f=face(3).s.f[1]; assert.equal(f.most,143); assert.equal(f.brim,3*SCOUT.posture); assert.equal(f.health,f.most); });
test('scoutmaster: his arms never come apart or go through the floor in an attack', () => { for (const [k,m] of [...Object.entries(M),...Object.entries(SCOUTMASTER_CLIPS)]) for (let t=0;t<=m.total;t+=1/30) { const q=bossPose(m,t); assert.ok(bossStretch(q)<.02,`${k} ${t}`); if (M[k]) for (const h of ['r','l']) assert.ok(bossSticks(q)[h][1][1]>-.06,`${k} ${t}`); } });
test('scoutmaster: every blow of the combo hits near and far, can be blocked and parried, and follows the one before', () => {
  for (const k of ['swipe','swipe2','slam']) { for (const d of [1,1.8,2.8]) assert.equal(of(run(face(d),k),'hit').length,1,`${k} at ${d}`); const at=M[k].hits[0].at;
    assert.equal(of(run(face(1.8),k,() => ({ block:true })),'block').length,1); const g=run(face(1.8),k,t => ({ block:t>at-.08&&t<at+.3 })); assert.equal(of(g,'parry').length,1,k); assert.equal(g.s.f[1].state,'recoil'); assert.equal(g.s.f[1].posture,SCOUT.parried); }
  assert.ok(LONGARMS.strings.some(o => o.moves.join()==='swipe,swipe2,slam')); });
test('scoutmaster: the hug can’t be blocked, parried or jumped, takes half of full health, and is escaped by a roll, a dash or a few steps back or aside', () => {
  assert.ok(UNPARRYABLE.includes('grab')); const at=M.grab.hits[0].at, caught=g => kinds(g).includes('grab');
  for (const press of [() => ({}),() => ({ block:true }),t => ({ block:t>at-.08 }),t => ({ jump:t>at-.15&&t<at-.05 })]) { const g=run(face(1.8),'grab',press); assert.ok(caught(g)); assert.equal(g.s.f[0].health,RULES.health/2); assert.ok(kinds(g).includes('drop')); }
  for (const press of [t => ({ roll:t>at-.15&&t<at-.05 }),t => ({ dash:t>at-.15&&t<at-.05 }),t => ({ forward:t>.5?-1:0 }),t => ({ side:t>.5?1:0 })]) { const g=run(face(1.8),'grab',press); assert.ok(!caught(g)); assert.equal(g.s.f[0].health,RULES.health); } });
test('scoutmaster: whoever he holds hangs face to face with him and can do nothing until he lets go', () => {
  const g=face(2.4), [a,b]=g.s.f; g.begins(b,a,'grab'); let held=0; for (let i=0;i<400&&a===g.s.f[0];i++) { g.tick(pack(held?{ attack:i%6<3, roll:i%9<2, forward:-1 }:{}),NEUTRAL); if (a.state==='held') { held++; if (b.t>HOLD.up[1]&&b.t<HOLD.scream[1]) { assert.ok(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-carried(b.t,b.from)[0])<.02); assert.ok(Math.cos(a.face-b.face)<-.99); } } else if (held) break; } assert.ok(held>120); assert.ok(['hit','free'].includes(a.state)); });
test('scoutmaster: the scream can end a round, and nobody hangs in the air after he is stopped', () => {
  const g=face(1.8), [a,b]=g.s.f; a.health=40; run(g,'grab'); assert.equal(g.s.wins[1],1); assert.equal(g.s.f[0].state==='held',false);
  const h=face(1.8), [c,d]=h.s.f; h.begins(d,c,'grab'); while (c.state!=='held') h.tick(NEUTRAL,NEUTRAL); h.set(d,'stagger'); h.tick(NEUTRAL,NEUTRAL); assert.notEqual(c.state,'held'); });
test('scoutmaster: held at the edge of every map, everyone stays inside', () => { for (let map=0;map<FLOORS.length;map++) for (const way of [0,1,2,3]) { const g=face(1.8,{ map }), [a,b]=g.s.f, w=way*Math.PI/2; let r=0; while (g.open(Math.sin(w)*(r+.1),Math.cos(w)*(r+.1))>.4) r+=.1; a.x=Math.sin(w)*r; a.z=Math.cos(w)*r; b.x=a.x-Math.sin(w)*1.6; b.z=a.z-Math.cos(w)*1.6; b.face=w;
  g.begins(b,a,'grab'); let held=0; assert.equal(g.s.map,map); for (let i=0;i<300;i++) { g.tick(pack({ map }),NEUTRAL); if (a.state==='held') held++; assert.ok(g.open(a.x,a.z)>-.01&&g.open(b.x,b.z)>-.01,`map ${map}`); } assert.ok(held); } });
test('scoutmaster: he fights by himself with all his moves, on the map and in the rounds of a duel', () => { const used=new Set(); const g=new ScoutmasterSim({ seed:3 }); g.begin([0,0],3); assert.equal(g.goal,RULES.wins); assert.equal(g.s.map,3);
  for (let i=0;i<60*60;i++) { const [a,b]=g.s.f; if (g.s.phase==='fight') { a.health=100; b.health=b.most; } g.tick(pack({ map:3 }),NEUTRAL); assert.equal(g.s.map,3); if (b.state==='attack') used.add(b.move); assert.equal(b.hot,false); } assert.deepEqual([...used].sort(),['grab','hold','slam','swipe','swipe2']);
  g.opts.endless=false; const wins=[0,0]; const h=new ScoutmasterSim({ seed:9 }); h.begin([0,0],0); for (let i=0;i<60*200&&h.s.phase!=='over';i++) h.tick(NEUTRAL,NEUTRAL); assert.equal(h.s.phase,'over'); assert.deepEqual([...h.s.wins],[0,RULES.wins]); });
test('scoutmaster: a practice fight with endless health goes on after the scream', () => { const g=run(face(1.8,{ endless:true }),'grab'); assert.equal(g.s.f[0].health,RULES.health); });
test('scoutmaster: a saved fight log plays back the same fight and names him', () => { const g=new ScoutmasterSim({ seed:42, practice:true, mob:'scoutmaster' }), log=new Recorder(g,[0,0],2,42); g.begin([0,0],2); for (let i=0;i<1500;i++) { const a=pack({ map:2, forward:1, attack:i%40<4, roll:i%200===0 }); g.tick(a,NEUTRAL); log.tick(a,NEUTRAL,[]); }
  const L=log.done({}); assert.deepEqual(replay(L,() => {}).s,g.s); const text=write(L,56); assert.match(text,/Scoutmaster/); assert.match(text,/swipe/); });

test('the view keeps no value under the name of one of its methods', () => {
  const code=fs.readFileSync(new URL('../js/view.js',import.meta.url),'utf8'), methods=[...code.matchAll(/^  (?:get )?(\w+)\([^\n]*\) \{/gm)].map(m => m[1]);
  assert.ok(methods.includes('grip')); assert.deepEqual(methods.filter(m => new RegExp(`this\\.${m}=(?!=)`).test(code)),[]); });

// ---------- the mini-boss ----------
const HIM=BOSSES.find(b => b.kit.id==='scoutmaster'), duel=(d, players=1) => { const g=new HIM.Sim({ seed:5, players }); g.begin(Array(players).fill(0)); while (g.s.phase==='count') g.tick(Array(players).fill(NEUTRAL)); const [a,b]=g.s.f; b.wait=1e9; b.x=b.z=b.face=0; b.target=0; a.x=0; a.z=d; g.events.length=0; return g; };
test('scoutmaster, mini-boss: in Fight the Boss he has the numbers and moves of the mob, one phase, and one fight decides it', () => {
  assert.equal(HIM.kit,LONGARMS); const g=duel(3), b=g.s.f[1]; assert.equal(g.goal,1); assert.deepEqual([b.most,b.brim],[143,120]); assert.deepEqual([1,2,3,4].map(players => new HIM.Sim({ players }).s.f[1].most),NUMBERS.scoutmaster.size.map(s => s[0]));
  b.health=1; b.wait=0; for (let i=0;i<60*20;i++) { g.s.f[0].health=100; g.tick(NEUTRAL,NEUTRAL); assert.ok(!b.hot&&b.state!=='ignite'); } assert.ok(!drills(HIM.kit).some(o => o.id==='hold'||o.hot||o.cold)); });
test('scoutmaster, mini-boss: with friends his hug takes one of them only, and he stays with that one until he lets go', () => {
  const g=duel(1.8,2), [a,b,c]=g.s.f; c.x=.3; c.z=1.8; g.begins(b,a,'grab'); let held=0; for (let i=0;i<60*4&&b.state==='attack';i++) { g.tick([NEUTRAL,NEUTRAL]); const n=[a,c].filter(p => p.state==='held').length; assert.ok(n<2); if (n) { held++; assert.equal(g.s.f[b.target].state,'held'); } }
  assert.ok(held>100); assert.equal(g.events.filter(e => e.kind==='grab').length,1); assert.deepEqual([a.health,c.health].sort((x,y) => x-y),[100-Math.round(50*1.25),100]);
  const h=duel(1.8,2), [p,q]=h.s.f; h.s.f[2].x=9; h.begins(q,p,'grab'); while (p.state!=='held') h.tick([NEUTRAL,NEUTRAL]); h.breaks(1); h.tick([NEUTRAL,NEUTRAL]); assert.notEqual(p.state,'held'); assert.equal(q.state,'stagger'); });
test('scoutmaster, mini-boss: he can be struck from behind, alone and by a friend he isn’t looking at', () => { for (const players of [1,2]) { const g=duel(3,players), b=g.s.f[1], me=players>1?2:0, p=g.s.f[me]; p.x=0; p.z=-1.9; p.face=0; const hit=pack({ attack:true, loose:true, yaw:0 }), still=pack({ loose:true, yaw:0 });
  for (let i=0;i<200;i++) { const o=i<3?hit:still; g.tick(players>1?[NEUTRAL,o]:[o]); } const blow=g.events.find(e => e.kind==='hit'&&e.by===1); assert.equal(blow?.move,'critical',players+''); assert.ok(blow.back); assert.ok(b.health<b.most); assert.ok(!b.backed); } });
test('scoutmaster, mini-boss: four players over slow, uneven connections see the same fight, also while he holds one', () => {
  let now=0, q=9, held=0; const rnd=() => (q=(q*16807)%2147483647)/2147483647, wire=[], W=[0,2,1,0], P=W.map(() => ({})), all=W.map((_,me) => { const g=new HIM.Sim({ seed:3, players:4 }); g.begin(W); return new Session(g,me,2,pack({ weapon:W[me] }),(m,to) => wire.push([now+90+rnd()*70,me?0:to,me,JSON.stringify(m)]),() => now,4,7); });
  for (let i=0;i<1800;i++) { now+=1000/60; for (let k=wire.length-1;k>=0;k--) if (wire[k][0]<=now) { const [,to,from,m]=wire.splice(k,1)[0]; all[to].receive(JSON.parse(m),from); } all.forEach((s,p) => { if (i%20===0) P[p]={ forward:rnd()*2-.6, side:rnd()*2-1, attack:rnd()<.15, block:rnd()<.4 }; s.update(1/60,() => pack({ weapon:W[p], ...P[p] })); }); if (all[0].sim.team.some(p => p.state==='held')) held++; }
  assert.ok(held>10,'held '+held); all.forEach(s => s.replay()); const t=Math.min(...all.map(s => s.known))-1; assert.ok(t>1600); for (const s of all) { assert.deepEqual(s.snaps.get(t),all[0].snaps.get(t)); assert.equal(s.stats.repairs,0); } });
test('scoutmaster, mini-boss: on Scout Island his name and bar show while he is after somebody near, with as many times the health as there are players, and he is not the boss of the level', () => {
  for (const players of [1,3]) { const g=new IslandSim({ seed:4, players }); g.begin(Array(players).fill(0)); const i=g.mobs.find(n => g.name(n)==='Scoutmaster'), m=g.s.f[i]; assert.equal(m.most,143*players); assert.ok(g.chief(i)&&!g.last(i)); assert.ok(g.mobs.every(n => n===i||g.chief(n)===g.last(n))); assert.equal(g.lord,0);
    Object.assign(g.p,{ x:m.x-3, z:m.z, lx:m.x-3, lz:m.z }); assert.equal(g.lord,0,'not before he has noticed them'); g.wake(i-1,0); assert.equal(g.lord,i); g.p.x-=100; assert.equal(g.lord,0); g.p.x+=100; m.state='dead'; assert.equal(g.lord,0); } });
