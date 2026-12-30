import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons, pack, NEUTRAL, RULES, FLOORS, UNPARRYABLE, ARMS } from '../js/sim.js';
import { MOBS, mobOf } from '../js/mobs.js';
import { BOSSES } from '../js/bosses.js';
import { HOW } from '../js/blocks.js';
import { WIZARD } from '../js/wizard.js';
import { WIZARD_MOVES } from '../js/wizard-moves.js';
import { GrandWizardSim, GRAND, GRANDSTAFF, vanished, streamAt } from '../js/grandwizard.js';
import { GRAND_MOVES as M, GRAND_CLIPS, STORM, STREAM, BLINK, CAST, SCALE, ROBE, robe, bossPose, bossBones, bossStretch, bossSticks } from '../js/grandwizard-moves.js';
import { PARTS, PAINT } from '../js/grandwizard-model.js';
import { PARTS as PLAIN } from '../js/wizard-model.js';
import { Recorder, replay, write } from '../js/log.js';
import { needAll } from '../js/catalog.js'; await needAll();
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const face=(d, opts={}) => { const map=opts.map||0, g=new GrandWizardSim({ seed:5, ...opts }); g.begin([opts.w||0,0],map); while (g.s.phase==='count') g.tick(pack({ map, weapon:opts.w||0 }),NEUTRAL); const [a,b]=g.s.f; b.wait=b.blinkAt=b.stormAt=b.streamAt=1e9; b.x=b.z=b.face=0; a.x=0; a.z=d; a.face=Math.PI; g.events.length=0; return g; };
const run=(g, k, press=() => ({})) => { const [a,b]=g.s.f; g.begins(b,a,k); b.spLead=0; for (let i=0;i<500&&(b.state==='attack'||g.s.freeze>0);i++) g.tick(pack(press(b.t,b)),NEUTRAL); return g; };
const of=(g,k) => g.events.filter(e => e.kind===k&&e.by===0), flying=b => b.spT>=0&&b.spEnd<0;

test('grand wizard: he can be chosen in practice, and has more health and does more damage than the Wizard', () => {
  assert.equal(mobOf('grandwizard').Sim,GrandWizardSim); assert.equal(MOBS.filter(m => m.id==='grandwizard').length,1); assert.ok(GRAND.health>WIZARD.health*4); assert.ok(GRAND.posture>WIZARD.posture); assert.ok(SCALE>1);
  assert.equal(M.zap.hits[0].damage,WIZARD_MOVES.bolt.hits[0].damage*1.5); assert.equal(M.scepter.hits[0].damage,WIZARD_MOVES.crook.hits[0].damage*1.5); assert.ok(M.storm.hits.every(h => h.damage>M.zap.hits[0].damage)); });
test('grand wizard: his moves have names that no other opponent uses', () => { const others=[...BOSSES,...MOBS.filter(m => m.kit&&m.id!=='grandwizard')].flatMap(b => Object.keys(b.kit.M)); for (const k in M) assert.ok(!others.includes(k),k); });
test('grand wizard: his fists never leave the staff, it stays out of the ground, and his robe covers his legs', () => {
  for (const [k,m] of [...Object.entries(M),...Object.entries(GRAND_CLIPS)]) for (let t=0;t<=m.total;t+=1/30) { const q=bossPose(m,t), B=bossBones(q), n=`${k} ${t.toFixed(2)}`; assert.ok(bossStretch(q)<.02,n); for (const b in B) assert.ok(B[b].at.every(Number.isFinite),n); assert.ok(bossSticks(q).staff[1][1]>-.03,n); assert.ok(B.staff.at[1]-B.staff.y[1]*.8>-.05,`${n} foot of the staff`); const R=robe(B); assert.equal(R.length,ROBE.rows.length); for (const r of R) for (const p of r) assert.ok(p.every(Number.isFinite)&&p[1]>=0,n); }
  for (const p of PARTS) { for (const c of p.c) assert.ok(PAINT[c],c); assert.ok(p.v.every(Number.isFinite)); } assert.ok(PARTS.length>PLAIN.length); });
test('grand wizard: twenty basic hits beat him with every weapon', () => { for (const w of [0,1,2]) { const g=face(1.4,{ w }), b=g.s.f[1]; for (let i=0;i<20;i++) { assert.notEqual(b.state,'dead'); b.posture=0; g.resolve(0,'slash1'); } assert.equal(b.state,'dead'); } });
test('grand wizard: his bolt hits near and far, a block lets two thirds through, a parry nothing, and four parries break his posture', () => {
  for (const d of [1.2,3,7,14]) { const g=run(face(d),'zap'); assert.equal(of(g,'hit').length,1,`at ${d}`); assert.equal(of(g,'hit')[0].damage,18); }
  let g=run(face(7),'zap',() => ({ block:true })); assert.equal(of(g,'block').length,1); assert.equal(g.s.f[0].health,RULES.health-12); assert.equal(of(g,'burn')[0].move,'zap');
  const parry=() => (t,b) => ({ block:t>CAST.out+.12&&t<CAST.out+.5 }); g=run(face(7),'zap',parry()); assert.equal(of(g,'parry').length,1); assert.equal(g.s.f[0].health,RULES.health); assert.equal(g.s.f[1].spHow,HOW.parried); assert.notEqual(g.s.f[1].state,'stagger');
  const b=g.s.f[1]; b.state='free'; b.wait=1e9; b.posture=3*GRAND.parried; b.calmAt=g.s.now; g.s.f[0].x=0; g.s.f[0].z=7; g.s.f[0].face=Math.PI; run(g,'zap',parry()); assert.equal(of(g,'parry').length,2); assert.equal(b.state,'stagger'); });
test('grand wizard: a hit stops him while he casts, but not once the bolt is out, nor his staff', () => {
  const hit=(k,t) => { const g=face(1.6), [a,b]=g.s.f; g.begins(b,a,k); while (b.t<t) { a.health=RULES.health; g.tick(NEUTRAL,NEUTRAL); } g.resolve(0,'slash1'); return b.state; };
  assert.equal(hit('zap',.5),'recoil'); assert.equal(hit('storm',1),'recoil'); assert.equal(hit('zap',CAST.out+.05),'attack'); assert.equal(hit('scepter',.3),'attack'); assert.equal(hit('blink',.2),'attack'); });
test('grand wizard: the storm strikes whoever stands still, at most twice, can’t be blocked, and misses whoever keeps moving off the spots or rolls', () => {
  assert.ok(UNPARRYABLE.includes('storm')&&!UNPARRYABLE.includes('zap')&&!UNPARRYABLE.includes('scepter'));
  let g=run(face(6),'storm'); assert.equal(g.events.filter(e => e.kind==='mark').length,3); assert.equal(g.events.filter(e => e.kind==='strike').length,3); assert.equal(of(g,'hit').length,2); assert.equal(of(g,'hit')[0].damage,24);
  g=run(face(6),'storm',() => ({ block:true })); assert.equal(of(g,'hit').length,2); assert.equal(of(g,'block').length,0);
  let safe=0; for (let seed=1;seed<=12;seed++) { g=run(face(6,{ seed }),'storm',t => ({ side:t<1.35||t>1.9?1:-1 })); safe+=!of(g,'hit').length; } assert.ok(safe>=6,`${safe} of 12`); });
test('grand wizard: he teleports when a player comes too close, to free floor further away, on any map, and not again for a while', () => {
  for (let map=0;map<FLOORS.length;map++) for (let seed=1;seed<=8;seed++) { const g=face(5,{ map, seed }), [a,b]=g.s.f; b.blinkAt=0; for (let i=0;i<30;i++) { a.x=0; a.z=5; g.tick(pack({ map }),NEUTRAL); } assert.equal(b.state,'free'); a.z=2; b.wait=1e9; g.tick(pack({ map }),NEUTRAL); assert.equal(b.move,'blink',`map ${map}`);
    while (b.state==='attack'&&b.move==='blink') { g.tick(pack({ map }),NEUTRAL); assert.equal(g.immune(b),vanished(b)); if (vanished(b)) assert.ok(!g.exposed(b)); } assert.ok(g.span()>4,`map ${map}: ${g.span()}`); assert.ok(g.open(b.x,b.z)>1); assert.ok(b.blinkAt>g.s.now+3); assert.equal(b.move,'zap'); } });
test('grand wizard: he goes only to the places a level gives him, or stays where he is if nothing is free', () => {
  const spots=Array.from({ length:8 },(_,i) => ({ x:7.5*Math.sin(i*Math.PI/4), z:7.5*Math.cos(i*Math.PI/4) })); for (let seed=1;seed<=20;seed++) { const g=face(2,{ seed }), [a,b]=g.s.f; g.spots=spots; b.blinkAt=0; g.tick(NEUTRAL,NEUTRAL); assert.equal(b.move,'blink'); while (b.move==='blink') g.tick(NEUTRAL,NEUTRAL); assert.ok(spots.some(p => Math.hypot(p.x-b.x,p.z-b.z)<.05)); assert.ok(g.span()>=5); }
  const g=face(2), b=g.s.f[1]; g.fits=() => false; b.blinkAt=0; g.tick(NEUTRAL,NEUTRAL); assert.notEqual(b.move,'blink'); assert.ok(b.blinkAt>g.s.now); });
test('grand wizard: a blow while he is gone passes through, and he doesn’t teleport out of a critical strike', () => {
  const g=face(1.5), [a,b]=g.s.f; b.toX=8; b.toZ=0; g.begins(b,a,'blink'); while (!vanished(b)) g.tick(NEUTRAL,NEUTRAL); g.start(a,'slash1'); a.t=g.move(a).hit; assert.equal(g.lands(a),false);
  const h=face(1.3), [p,q]=h.s.f; q.blinkAt=0; h.breaks(1); for (let i=0;i<9&&p.state!=='attack';i++) h.start(p,'critical'); while (p.state==='attack') { h.tick(NEUTRAL,NEUTRAL); assert.notEqual(q.move,'blink'); } assert.ok(q.health<GRAND.health); });
test('grand wizard: he uses every move, and never leaves the floor', () => { const seen=new Set(); for (let seed=1;seed<=6;seed++) { const g=face(6,{ seed }), [a,b]=g.s.f; b.wait=.2; b.blinkAt=0; b.stormAt=3; b.streamAt=6; for (let i=0;i<60*30;i++) { a.health=RULES.health; a.posture=0; g.tick(pack({ forward:i%500<250?1:0 }),NEUTRAL); if (b.state==='attack') seen.add(b.move); assert.ok(g.open(b.x,b.z)>0); assert.ok(!b.block); } } assert.deepEqual([...seen].sort(),['blink','scepter','storm','stream','zap']); });
test('grand wizard: a second bolt never starts while the first is still flying', () => { for (const d of [5,9,14]) { const g=face(d), [a,b]=g.s.f; g.string(b,a,'twice'); b.spLead=0; for (let i=0;i<260;i++) { if (flying(b)) a.x=3; const was=b.spT, fly=flying(b); g.tick(NEUTRAL,NEUTRAL); if (b.spT>=0&&b.spT<was) assert.ok(!fly,`at ${d}`); } } });
test('grand wizard: a saved fight log plays back the same fight and names him and his moves', () => {
  const g=new GrandWizardSim({ practice:true, seed:9, mob:'grandwizard' }), log=new Recorder(g,[0,0],2,9); g.begin([0,0],2); for (let i=0;i<1800;i++) { const a=pack({ map:2, forward:i%90<50?1:0, attack:i%47<4 }); g.tick(a,NEUTRAL); log.tick(a,NEUTRAL,[]); }
  const L=log.done({}); assert.deepEqual(replay(L,() => {}).s,g.s); const text=write(L,94); assert.match(text,/Grand Wizard/); assert.match(text,/teleport/i); });
test('grand wizard: his state can be sent and his sounds are there', () => { const b=face(5).s.f[1]; for (const k of GRANDSTAFF.numbers) assert.ok(Number.isFinite(b[k]),k); assert.ok(GRANDSTAFF.check(b)); for (const f of ['zapgather1','zapbolt1','zapburst1','zapburst2','zapmark1','zapstream1','zapstream2','thunder1','thunder2','blinkout1','blinkin1']) assert.ok(fs.existsSync(new URL(`../sounds/${f}.flac`,import.meta.url)),f); assert.equal(ARMS.grandstaff.sounds.block,'woodblock'); assert.ok(BLINK.out<BLINK.moves&&BLINK.moves<BLINK.back); });
test('grand wizard: the stream burns whoever stands in it again and again, blocking or not, but holds nobody fast, and beats nobody who is at full health', () => {
  assert.ok(UNPARRYABLE.includes('stream')); for (const block of [false,true]) { const g=run(face(8),'stream',() => ({ block })), n=of(g,'burn').length; assert.ok(n>=9&&n<=10,`${n}`); assert.equal(g.s.f[0].health,RULES.health-n*STREAM.damage); assert.equal(of(g,'hit').length+of(g,'block').length+of(g,'parry').length,0); assert.notEqual(g.s.f[0].state,'hit'); }
  const g=face(8); g.s.f[0].health=10; run(g,'stream'); assert.equal(of(g,'burn').length,2); assert.ok(g.events.some(e => e.kind==='ko'&&e.by===1)); for (const o of [{ god:true },{ endless:true }]) assert.equal(run(face(8,o),'stream').s.f[0].health,RULES.health); });
test('grand wizard: the stream follows the player slowly: it reaches whoever stops, and whoever keeps running stays ahead of it', () => {
  for (const d of [5,8,10]) { const g=face(d), b=g.s.f[1]; run(g,'stream',t => ({ side:t>.6?1:0 })); assert.ok(of(g,'burn').length<=1,`at ${d}: ${of(g,'burn').length}`); assert.ok(Math.abs(b.face)>.3,`it turned ${b.face}`); }
  const g=run(face(8),'stream',t => ({ side:t>.6&&t<1.6?1:0 })); assert.ok(of(g,'burn').length>=3&&of(g,'burn').length<=9,`${of(g,'burn').length}`); });
test('grand wizard: a wall or the edge ends the stream, a hit stops it, and it never reaches a player behind him', () => {
  const g=face(8); g.stops=(p,q) => p.z<4&&q.z>=4; run(g,'stream'); assert.equal(of(g,'burn').length,0);
  for (let map=0;map<FLOORS.length;map++) { const h=face(4,{ map }), [a,b]=h.s.f; h.begins(b,a,'stream'); while (b.t<2) h.tick(pack({ map }),NEUTRAL); const e=streamAt(b,b.beam); assert.ok(b.beam>2&&h.open(e.x,e.z)>-1,`map ${map}`); h.resolve(0,'slash1'); assert.equal(b.state,'recoil'); const n=of(h,'burn').length; for (let i=0;i<12;i++) h.tick(pack({ map }),NEUTRAL); assert.equal(of(h,'burn').length,n); }
  const k=face(3); run(k,'stream',(t,b) => { k.s.f[0].x=b.x-Math.sin(b.face)*2; k.s.f[0].z=b.z-Math.cos(b.face)*2; return {}; }); assert.equal(of(k,'burn').length,0); });
