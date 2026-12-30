import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons, pack, NEUTRAL, RULES, FLOORS, UNPARRYABLE, ARMS, warning } from '../js/sim.js';
import { MOBS, mobOf } from '../js/mobs.js';
import { BOSSES } from '../js/bosses.js';
import { SCOUT } from '../js/scout.js';
import { HOW } from '../js/blocks.js';
import { ArcherSim, ARCHER, YUMI, ARROWS, SHOTS } from '../js/archer.js';
import { ARCHER_MOVES as M, ARCHER_CLIPS, THROWN, HEAVY, SCALE, BODY, BOW, bossPose, bossBones, bossWalk, bossStretch, bent, arrowOf } from '../js/archer-moves.js';
import { PARTS, PAINT } from '../js/archer-model.js';
import { Recorder, replay, write } from '../js/log.js';
import { needAll } from '../js/catalog.js'; await needAll();
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const face=(d, opts={}) => { const map=opts.map||0, g=new ArcherSim({ seed:5, ...opts }); g.begin([opts.w||0,0],map); while (g.s.phase==='count') g.tick(pack({ map, weapon:opts.w||0 }),NEUTRAL); const [a,b]=g.s.f; b.wait=1e9; b.x=b.z=b.face=0; a.x=0; a.z=d; a.face=Math.PI; g.events.length=0; return g; };
const run=(g, k, press=() => ({})) => { const [a,b]=g.s.f; g.begins(b,a,k); b.spLead=0; for (let i=0;i<400&&(b.state==='attack'||g.s.freeze>0);i++) g.tick(pack(press(b.t,b)),NEUTRAL); return g; };
const of=(g,k) => g.events.filter(e => e.kind===k&&e.by===0), flying=b => b.spT>=0&&b.spEnd<0;

test('archer: he can be chosen in practice, is as tall as a player, and his moves have names of their own', () => {
  const m=mobOf('archer'), f=face(3).s.f[1]; assert.equal(m.Sim,ArcherSim); assert.equal(m.bot,false); assert.equal(SCALE,1); assert.equal(f.health,32); assert.equal(f.brim,SCOUT.posture);
  const others=[...BOSSES,...MOBS.filter(x => x.kit&&x.id!=='archer')].flatMap(b => Object.keys(b.kit.M)); for (const k in M) assert.ok(!others.includes(k),k); });
test('archer: his hand sits on the string, the bow stays out of the ground, and his feet on it', () => {
  const poses=[...[...Object.entries(M),...Object.entries(ARCHER_CLIPS)].flatMap(([k,m]) => Array.from({ length:Math.floor(m.total*30)+1 },(_,i) => [k+' '+i,bossPose(m,i/30)])),...[0,1].flatMap(calm => [0,1].flatMap(stoop => Array.from({ length:20 },(_,i) => ['walk '+i,bossWalk(i/20,1,0,i%2,calm,stoop)])))];
  for (const [n,q] of poses) { const B=bossBones(q); assert.ok(bossStretch(q)<.02,n); for (const b in B) assert.ok(B[b].at.every(Number.isFinite),`${n} ${b}`); const { points, mid }=bent(q,B); for (const p of [...points,mid]) assert.ok(p.every(Number.isFinite)&&p[1]>-.03,`${n}: ${p}`); for (const s of ['r','l']) assert.ok(B['foot_'+s].at[1]>.09,`${n} foot`); const a=arrowOf(q,B); if (a) assert.ok(a.flat().every(Number.isFinite),n); }
  for (const p of PARTS) { assert.equal(p.v.length,p.c.length*9); for (const c of p.c) assert.ok(PAINT[c],c); } });
test('archer: the bow bends when he draws it, further for a charged arrow, and he has no arrow until he has taken the next', () => {
  const back=(k,t) => { const q=bossPose(M[k],t), B=bossBones(q); return B.bow.at[2]-bent(q,B).points.at(-1)[2]; }; assert.ok(back('arrow',.9)>back('arrow',THROWN.out+.1)+.1); assert.ok(back('longdraw',HEAVY.out-.05)>back('arrow',.9));
  const has=(k,t) => { const q=bossPose(M[k],t); return !!arrowOf(q,bossBones(q)); }; for (const [k,o] of [['arrow',THROWN.out],['longdraw',HEAVY.out]]) { assert.ok(has(k,o-.05)); assert.ok(!has(k,o+.05)); assert.ok(has(k,M[k].chain)); } assert.ok(BOW.up>BOW.low&&BODY.tip<=BOW.up); });
test('archer: four basic hits beat him with every weapon', () => { for (const w of [0,1,2]) { const g=face(1.4,{ w }), [,b]=g.s.f; for (const m of ['slash1','slash2','slash3']) { g.resolve(0,m); assert.notEqual(b.state,'dead'); assert.notEqual(b.state,'stagger'); } g.resolve(0,'slash1'); assert.equal(b.state,'dead'); } });
test('archer: his arrows hit from near and far, the charged one with twice the damage', () => {
  for (const [k,damage] of [['arrow',10],['longdraw',20]]) for (const d of [.9,2.5,6,14]) { const g=run(face(d),k), hits=of(g,'hit'); assert.equal(hits.length,1,`${k} at ${d}`); assert.equal(hits[0].move,k); assert.equal(hits[0].damage,damage); } });
test('archer: an arrow can be blocked, parried and rolled through; one parry breaks his posture', () => {
  let g=run(face(7),'arrow',() => ({ block:true })); assert.equal(of(g,'block').length,1); assert.equal(g.s.f[0].health,RULES.health);
  g=run(face(7),'arrow',(t,b) => ({ block:flying(b)&&b.spT>.14 })); assert.equal(of(g,'parry').length,1); assert.equal(g.s.f[1].spHow,HOW.parried); assert.ok(g.events.some(e => e.kind==='break'&&e.by===1));
  g=run(face(7),'arrow',(t,b) => ({ roll:flying(b)&&b.spT>.10, side:1 })); assert.equal(of(g,'hit').length,0); });
test('archer: a charged arrow goes through a block and a parry, warns in red, and can be rolled through or left behind', () => {
  assert.ok(UNPARRYABLE.includes('longdraw')&&!UNPARRYABLE.includes('arrow')); let g=run(face(7),'longdraw',() => ({ block:true })); assert.equal(of(g,'hit').length,1); assert.equal(of(g,'block').length,0);
  g=run(face(7),'longdraw',(t,b) => ({ block:flying(b)&&b.spT>.08 })); assert.equal(of(g,'parry').length,0); assert.equal(of(g,'hit').length,1);
  g=face(7); const [a,b]=g.s.f; g.begins(b,a,'longdraw'); b.t=HEAVY.out-.3; assert.ok(warning(b,b.t)>.5); b.t=.5; assert.equal(warning(b,b.t),0);
  g=run(face(7),'longdraw',(t,b) => ({ roll:t>HEAVY.out-.10, side:1 })); assert.equal(of(g,'hit').length,0); });
test('archer: the next arrow does not change the flight of the one in the air', () => {
  const g=face(20), [a,b]=g.s.f; g.begins(b,a,'arrow'); b.spLead=0; while (b.t<THROWN.out+.05) g.tick(NEUTRAL,NEUTRAL); assert.equal(g.shot.flight,ARROWS[0]); a.x=6; g.begins(b,a,'longdraw'); g.tick(NEUTRAL,NEUTRAL); assert.equal(g.shot.flight,ARROWS[0]); while (b.t<HEAVY.out+.02) g.tick(NEUTRAL,NEUTRAL); assert.equal(g.shot.flight,ARROWS[1]); });
test('archer: a hit while he draws stops the shot, but not one on its way or a swing', () => {
  const hit=(k,t) => { const g=face(1.4), [a,b]=g.s.f; g.begins(b,a,k); while (b.t<t) g.tick(NEUTRAL,NEUTRAL); g.resolve(0,'slash1'); return g; };
  for (const k of ['arrow','longdraw']) { const g=hit(k,.5), b=g.s.f[1]; assert.equal(b.state,'recoil'); for (let i=0;i<60;i++) g.tick(NEUTRAL,NEUTRAL); assert.equal(b.spT,-1); } assert.equal(hit('arrow',THROWN.out+.05).s.f[1].state,'attack'); assert.equal(hit('bowswipe',.3).s.f[1].state,'attack'); });
test('archer: the bow hits close by, not from afar, and can be blocked and parried', () => {
  for (const k of ['bowswipe','bowreturn']) { for (const d of [.9,1.6,2.1]) assert.equal(of(run(face(d),k),'hit').length,1,`${k} at ${d}`); assert.equal(of(run(face(4),k),'hit').length,0); assert.equal(of(run(face(1.6),k,() => ({ block:true })),'block').length,1); const at=M[k].hits[0].at, g=run(face(1.6),k,t => ({ block:t>at-.08&&t<at+.3 })); assert.equal(of(g,'parry').length,1,k); } });
test('archer: an arrow that misses ends on the ground or at the edge, never beyond it, on any map', () => {
  for (const k of ['arrow','longdraw']) for (let map=0;map<FLOORS.length;map++) { const g=face(6,{ map }), [a,b]=g.s.f; g.begins(b,a,k); b.spLead=0; let ended=0; for (let i=0;i<400;i++) { b.wait=9; if (flying(b)) { a.x=-5; const p=g.point; assert.ok(g.open(p.x,p.z)>-.6,`map ${map}`); } g.tick(pack({ map }),NEUTRAL); if (g.events.some(e => e.kind==='stuck')) ended=1; } assert.ok(ended,`map ${map}`); assert.equal(b.spT,-1); } });
test('archer: a wall in between stops an arrow, and it finds a player on lower ground', () => {
  const low=face(8); low.floor=(x,z) => z>2.5?-3:0; run(low,'arrow'); assert.equal(of(low,'hit').length,1); const g=face(8); g.stops=(p,q) => p.z<4&&q.z>=4; run(g,'arrow'); assert.equal(of(g,'hit').length,0); assert.equal(g.events.filter(e => e.kind==='stuck').length,1); });
test('archer: he never blocks, uses all his moves, charged arrows only now and then, and never runs out', () => {
  const n={}; for (let seed=1;seed<=6;seed++) { const g=face(8,{ seed }), [a,b]=g.s.f; b.wait=.2; for (let i=0;i<60*40;i++) { a.health=RULES.health; a.posture=0; g.tick(pack({ forward:i%900<300?1:i%900<600?-1:0 }),NEUTRAL); assert.ok(!b.block); for (const e of g.events.splice(0)) if (e.kind==='swing'&&e.by===1) n[e.move]=(n[e.move]||0)+1; } }
  assert.deepEqual(Object.keys(n).sort(),Object.keys(M).sort()); assert.ok(n.longdraw<n.arrow*.6&&n.longdraw>n.arrow*.1,JSON.stringify(n)); assert.ok(n.arrow>40); });
test('archer: a saved fight log plays back the same fight and names him and his arrows', () => {
  const g=new ArcherSim({ practice:true, seed:9, mob:'archer' }), log=new Recorder(g,[0,0],2,9); g.begin([0,0],2); for (let i=0;i<1500;i++) { const a=pack({ map:2, forward:i%90<20?1:0, attack:i%47<4 }); g.tick(a,NEUTRAL); log.tick(a,NEUTRAL,[]); }
  const L=log.done({}); assert.deepEqual(replay(L,() => {}).s,g.s); const text=write(L,88); assert.match(text,/Archer/); assert.match(text,/the arrow/); for (const k of YUMI.numbers) assert.ok(Number.isFinite(g.s.f[1][k]),k); });
test('archer: his sounds are there, and the bow sounds of wood', () => { const names=[...Object.values(YUMI.shoots),...Object.values(YUMI.sounds).flat().map(s => s[0]),'arrowstick']; for (const f of names) assert.ok(fs.existsSync(new URL(`../sounds/${f}1.flac`,import.meta.url)),f); assert.equal(ARMS.yumi.sounds.block,'woodblock'); assert.equal(ARCHER.quiet,true); assert.equal(SHOTS.length,ARROWS.length); });
