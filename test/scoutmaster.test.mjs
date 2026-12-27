import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons, pack, NEUTRAL, UNPARRYABLE, RULES, FLOORS } from '../js/sim.js';
import { MOBS, mobOf } from '../js/mobs.js';
import { SCOUT } from '../js/scout.js';
import { ScoutmasterSim, SCOUTMASTER, LONGARMS } from '../js/scoutmaster.js';
import { SCOUTMASTER_MOVES as M, SCOUTMASTER_CLIPS, HOLD, SCALE, bossPose, bossStretch, bossSticks, carried } from '../js/scoutmaster-moves.js';
import { Recorder, replay, write } from '../js/log.js';
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const face=(d, opts={}) => { const g=new ScoutmasterSim({ seed:5, ...opts }); g.begin([0,0],opts.map||0); while (g.s.phase==='count') g.tick(pack({ map:opts.map||0 }),NEUTRAL); const [a,b]=g.s.f; b.wait=1e9; b.x=b.z=b.face=0; a.x=0; a.z=d; g.events.length=0; return g; };
const run=(g, k, press=() => ({})) => { const [a,b]=g.s.f; g.begins(b,a,k); for (let i=0;i<400&&(b.state==='attack'||g.s.freeze>0);i++) g.tick(pack(press(b.t,b.move)),NEUTRAL); return g; };
const kinds=g => g.events.map(e => e.kind), of=(g,k) => g.events.filter(e => e.kind===k&&e.by===0);

test('scoutmaster: he can be chosen in practice, is half as tall again as a player, and has four and a half times the Scout’s health and three times his posture', () => {
  const m=mobOf('scoutmaster'); assert.equal(m.Sim,ScoutmasterSim); assert.equal(m.bot,false); assert.equal(MOBS.filter(x => x.id==='scoutmaster').length,1); assert.equal(SCALE,1.5);
  const f=face(3).s.f[1]; assert.equal(f.most,Math.round(4.5*SCOUT.health)); assert.equal(f.brim,3*SCOUT.posture); assert.equal(f.health,f.most); });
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
