import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons, packInput, NO_INPUT, FIGHT_RULES, ARENA_FLOORS, WEAPON_STATS, warningStrength } from '../js/rules/sim.js';
import { mobById } from '../js/engines/mobs.js';

import { SCOUT } from '../js/content/isle/scout/scout.js';
import { FLIGHT_ENDINGS } from '../js/engines/mob-abilities.js';
import { ArcherSim, ARCHER, ARCHER_KIT, ARROW_FLIGHTS, ARCHER_SHOTS } from '../js/content/castle/archer/archer.js';
import { ARCHER_MOVES as M, ARCHER_CLIPS, THROW_TIMES, HEAVY, BODY_SCALE, BODY_SIZES, BOW_SIZES, bossPose, bossBones, bossWalk, attackStretch, bowLine, arrowInHand } from '../js/content/castle/archer/archer-moves.js';
import { MODEL_PARTS, PAINT_COLORS } from '../js/content/castle/archer/archer-model.js';

import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();
const face=(d, opts={}) => { const map=opts.map||0, g=new ArcherSim({ seed:5, ...opts }); g.begin([opts.w||0,0],map); while (g.state.phase==='count') g.tick(packInput({ map, weapon:opts.w||0 }),NO_INPUT); const [a,b]=g.state.fighters; b.restLeft=1e9; b.x=b.z=b.facing=0; a.x=0; a.z=d; a.facing=Math.PI; g.events.length=0; return g; };
const run=(g, k, press=() => ({})) => { const [a,b]=g.state.fighters; g.begins(b,a,k); b.spearAimAhead=0; for (let i=0;i<400&&(b.state==='attack'||g.state.pauseLeft>0);i++) g.tick(packInput(press(b.stateTime,b)),NO_INPUT); return g; };
const of=(g,k) => g.events.filter(e => e.kind===k&&e.by===0), flying=b => b.spearTime>=0&&b.spearEndTime<0;

test('archer: he can be chosen in practice and is as tall as a player', () => {
  const m=mobById('archer'), f=face(3).state.fighters[1]; assert.equal(m.Sim,ArcherSim); assert.equal(m.bot,false); assert.equal(BODY_SCALE,1); assert.equal(f.health,24); assert.equal(f.maxPosture,SCOUT.posture); });
test('archer: his hand sits on the string, the bow stays out of the ground, and his feet on it', () => {
  const poses=[...[...Object.entries(M),...Object.entries(ARCHER_CLIPS)].flatMap(([k,m]) => Array.from({ length:Math.floor(m.total*30)+1 },(_,i) => [k+' '+i,bossPose(m,i/30)])),...[0,1].flatMap(calm => [0,1].flatMap(stoop => Array.from({ length:20 },(_,i) => ['walk '+i,bossWalk(i/20,1,0,i%2,calm,stoop)])))];
  for (const [n,q] of poses) { const B=bossBones(q); assert.ok(attackStretch(q)<.02,n); for (const b in B) assert.ok(B[b].at.every(Number.isFinite),`${n} ${b}`); const { points, mid }=bowLine(q,B); for (const p of [...points,mid]) assert.ok(p.every(Number.isFinite)&&p[1]>-.03,`${n}: ${p}`); for (const s of ['r','l']) assert.ok(B['foot_'+s].at[1]>.09,`${n} foot`); const a=arrowInHand(q,B); if (a) assert.ok(a.flat().every(Number.isFinite),n); }
  for (const p of MODEL_PARTS) { assert.equal(p.v.length,p.c.length*9); for (const c of p.c) assert.ok(PAINT_COLORS[c],c); } });
test('archer: the bow bends when he draws it, further for a charged arrow, and he has no arrow until he has taken the next', () => {
  const back=(k,t) => { const q=bossPose(M[k],t), B=bossBones(q); return B.bow.at[2]-bowLine(q,B).points.at(-1)[2]; }; assert.ok(back('arrow',.9)>back('arrow',THROW_TIMES.out+.1)+.1); assert.ok(back('longdraw',HEAVY.out-.05)>back('arrow',.9));
  const has=(k,t) => { const q=bossPose(M[k],t); return !!arrowInHand(q,bossBones(q)); }; for (const [k,o] of [['arrow',THROW_TIMES.out],['longdraw',HEAVY.out]]) { assert.ok(has(k,o-.05)); assert.ok(!has(k,o+.05)); assert.ok(has(k,M[k].chain)); } assert.ok(BOW_SIZES.up>BOW_SIZES.low&&BODY_SIZES.tip<=BOW_SIZES.up); });
test('archer: his arrows hit from near and far, the charged one with twice the damage', () => {
  for (const [k,damage] of [['arrow',10],['longdraw',20]]) for (const d of [.9,2.5,6,14]) { const g=run(face(d),k), hits=of(g,'hit'); assert.equal(hits.length,1,`${k} at ${d}`); assert.equal(hits[0].move,k); assert.equal(hits[0].damage,damage); } });
test('archer: an arrow can be blocked, parried and rolled through; one parry breaks his posture', () => {
  let g=run(face(7),'arrow',() => ({ block:true })); assert.equal(of(g,'block').length,1); assert.equal(g.state.fighters[0].health,FIGHT_RULES.health);
  g=run(face(7),'arrow',(t,b) => ({ block:flying(b)&&b.spearTime>.14 })); assert.equal(of(g,'parry').length,1); assert.equal(g.state.fighters[1].spearEnding,FLIGHT_ENDINGS.parried); assert.ok(g.events.some(e => e.kind==='break'&&e.by===1));
  g=run(face(7),'arrow',(t,b) => ({ roll:flying(b)&&b.spearTime>.10, side:1 })); assert.equal(of(g,'hit').length,0); });
test('archer: a charged arrow goes through a block but not through a parry, warns in yellow, and can be rolled through or left behind', () => {
  assert.ok(WEAPON_STATS.yumi.M.longdraw.yellow&&!WEAPON_STATS.yumi.M.longdraw.red&&!WEAPON_STATS.yumi.M.arrow.yellow); let g=run(face(7),'longdraw',() => ({ block:true })); assert.equal(of(g,'hit').length,1); assert.equal(of(g,'block').length,0);
  g=run(face(7),'longdraw',(t,b) => ({ block:flying(b)&&b.spearTime>.08 })); assert.equal(of(g,'parry').length,1); assert.equal(of(g,'hit').length,0);
  g=face(7); const [a,b]=g.state.fighters; g.begins(b,a,'longdraw'); b.stateTime=HEAVY.out-.2; assert.ok(warningStrength(b,b.stateTime)>.5); b.stateTime=.5; assert.equal(warningStrength(b,b.stateTime),0);
  g=run(face(7),'longdraw',(t,b) => ({ roll:t>HEAVY.out-.10, side:1 })); assert.equal(of(g,'hit').length,0); });
test('archer: the next arrow does not change the flight of the one in the air', () => {
  const g=face(20), [a,b]=g.state.fighters; g.begins(b,a,'arrow'); b.spearAimAhead=0; while (b.stateTime<THROW_TIMES.out+.05) g.tick(NO_INPUT,NO_INPUT); assert.equal(g.shot.flight,ARROW_FLIGHTS[0]); a.x=6; g.begins(b,a,'longdraw'); g.tick(NO_INPUT,NO_INPUT); assert.equal(g.shot.flight,ARROW_FLIGHTS[0]); while (b.stateTime<HEAVY.out+.02) g.tick(NO_INPUT,NO_INPUT); assert.equal(g.shot.flight,ARROW_FLIGHTS[1]); });
test('archer: a hit while he draws stops the shot, but not one on its way or a swing', () => {
  const hit=(k,t) => { const g=face(1.4), [a,b]=g.state.fighters; g.begins(b,a,k); while (b.stateTime<t) g.tick(NO_INPUT,NO_INPUT); g.resolve(0,'slash1'); return g; };
  for (const k of ['arrow','longdraw']) { const g=hit(k,.5), b=g.state.fighters[1]; assert.equal(b.state,'recoil'); for (let i=0;i<60;i++) g.tick(NO_INPUT,NO_INPUT); assert.equal(b.spearTime,-1); } assert.equal(hit('arrow',THROW_TIMES.out+.05).state.fighters[1].state,'attack'); assert.equal(hit('bowswipe',.3).state.fighters[1].state,'attack'); });
test('archer: the bow hits close by, not from afar, and can be blocked and parried', () => {
  for (const k of ['bowswipe','bowreturn']) { for (const d of [.9,1.6,2.1]) assert.equal(of(run(face(d),k),'hit').length,1,`${k} at ${d}`); assert.equal(of(run(face(4),k),'hit').length,0); assert.equal(of(run(face(1.6),k,() => ({ block:true })),'block').length,1); const at=M[k].hits[0].at, g=run(face(1.6),k,t => ({ block:t>at-.08&&t<at+.3 })); assert.equal(of(g,'parry').length,1,k); } });
test('archer: an arrow that misses ends on the ground or at the edge, never beyond it, on any map', () => {
  for (const k of ['arrow','longdraw']) for (let map=0;map<ARENA_FLOORS.length;map++) { const g=face(6,{ map }), [a,b]=g.state.fighters; g.begins(b,a,k); b.spearAimAhead=0; let ended=0; for (let i=0;i<400;i++) { b.restLeft=9; if (flying(b)) { a.x=-5; const p=g.point; assert.ok(g.open(p.x,p.z)>-.6,`map ${map}`); } g.tick(packInput({ map }),NO_INPUT); if (g.events.some(e => e.kind==='stuck')) ended=1; } assert.ok(ended,`map ${map}`); assert.equal(b.spearTime,-1); } });
test('archer: a wall in between stops an arrow, and it finds a player on lower ground', () => {
  const low=face(8); low.floor=(x,z) => z>2.5?-3:0; run(low,'arrow'); assert.equal(of(low,'hit').length,1); const g=face(8); g.stops=(p,q) => p.z<4&&q.z>=4; run(g,'arrow'); assert.equal(of(g,'hit').length,0); assert.equal(g.events.filter(e => e.kind==='stuck').length,1); });
test('archer: he never blocks, uses all his moves, charged arrows only now and then, and never runs out', () => {
  const n={}; for (let seed=1;seed<=6;seed++) { const g=face(8,{ seed }), [a,b]=g.state.fighters; b.restLeft=.2; for (let i=0;i<60*40;i++) { a.health=FIGHT_RULES.health; a.posture=0; g.tick(packInput({ forward:i%900<300?1:i%900<600?-1:0 }),NO_INPUT); assert.ok(!b.blockHeld); for (const e of g.events.splice(0)) if (e.kind==='swing'&&e.by===1) n[e.move]=(n[e.move]||0)+1; } }
  assert.deepEqual(Object.keys(n).sort(),Object.keys(M).sort()); assert.ok(n.longdraw<n.arrow*.6&&n.longdraw>n.arrow*.1,JSON.stringify(n)); assert.ok(n.arrow>40); });
test('archer: his sounds are there, and the bow sounds of wood', () => { const names=[...Object.values(ARCHER_KIT.shoots),...Object.values(ARCHER_KIT.sounds).flat().map(s => s[0]),'arrowstick']; for (const f of names) assert.ok(fs.existsSync(new URL(`../sounds/${f}1.flac`,import.meta.url)),f); assert.equal(WEAPON_STATS.yumi.sounds.block,'woodblock'); assert.equal(ARCHER.quiet,true); assert.equal(ARCHER_SHOTS.length,ARROW_FLIGHTS.length); });
