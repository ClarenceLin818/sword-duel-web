import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Sim, loadWeapons, ARMS, pack, NEUTRAL, copyState, TICK, WEAPON_IDS, RULES } from '../js/sim.js';
import { Bot, PRESETS } from '../js/bot.js';
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const ready = (gap, opts) => { const d=new Sim(opts); while (d.s.phase==='count') d.tick(NEUTRAL,NEUTRAL); d.s.f[0].x=-gap/2; d.s.f[1].x=gap/2; return d; };
const run = (d,n,a=NEUTRAL,b=NEUTRAL) => { for (let i=0;i<n;i++) d.tick(typeof a==='function'?a(i):a, typeof b==='function'?b(i):b); return d; };
const tap=i=>i<4?pack({attack:1}):NEUTRAL, kinds=d=>d.events.map(e=>e.kind);

test('a tap hits for the weapon\'s damage at the weapon\'s time', () => {
  for (const [i,id] of WEAPON_IDS.entries()) { const d=ready(1.9); d.s.f[0].w=id; const m=ARMS[id].M.slash1; let at;
    for (let t=0;t<60&&at==null;t++) { d.tick(tap(t),NEUTRAL); if (kinds(d).includes('hit')) at=t*TICK; }
    assert.ok(Math.abs(at-m.hit)<.035, id+' '+at); assert.equal(d.s.f[1].health,100-m.damage); assert.ok(i>=0); } });
test('holding gives the charged attack, letting go early gives a tap', () => {
  assert.ok(kinds(run(ready(2),70,pack({attack:1}))).includes('charge')); assert.ok(!kinds(run(ready(2),70,tap)).includes('charge')); });
test('a block pressed 0.1 s before the hit parries, one held longer only blocks', () => {
  const early=run(ready(1.9),40,tap,pack({block:1})), late=run(ready(1.9),40,tap,i=>i>=18?pack({block:1}):NEUTRAL);
  assert.ok(kinds(early).includes('block')&&!kinds(early).includes('parry')); assert.equal(early.s.f[1].posture,12); assert.equal(early.s.f[1].health,100);
  assert.ok(kinds(late).includes('parry')); assert.equal(late.s.f[0].posture,20); });
test('posture does not recover while block is held, and does after letting go', () => {
  const d=ready(6); d.s.f[1].posture=50; run(d,180,NEUTRAL,pack({block:1})); assert.equal(d.s.f[1].posture,50); run(d,180); assert.ok(d.s.f[1].posture<50); });
test('a posture break staggers and costs no health', () => {
  const d=ready(1.9); d.s.f[1].posture=95; run(d,40,tap,pack({block:1})); assert.ok(kinds(d).includes('break')); assert.equal(d.s.f[1].state,'stagger'); assert.equal(d.s.f[1].health,100); assert.equal(d.s.phase,'fight'); });
test('inside a spear\'s point the shaft does half', () => { const d=ready(1.3); d.s.f[0].w='longbill'; d.s.f[0].x=-.5; d.s.f[1].x=.5; run(d,35,tap); assert.equal(d.s.f[1].health,94); });
test('first to three wins, then a rematch needs both', () => {
  const d=ready(1.9); for (let r=0;r<3;r++) { while (d.s.phase==='count') d.tick(NEUTRAL,NEUTRAL); d.s.f[0].x=-.95; d.s.f[1].x=.95; d.s.f[1].health=1; run(d,40,tap); while (d.s.phase==='end') d.tick(NEUTRAL,NEUTRAL); }
  assert.equal(d.s.phase,'over'); assert.deepEqual(d.s.wins,[3,0]); run(d,10,pack({rematch:1})); assert.equal(d.s.phase,'over'); run(d,1,NEUTRAL,pack({rematch:1})); assert.equal(d.s.phase,'count'); assert.deepEqual(d.s.wins,[0,0]); });
test('a killing trade replays the round', () => { const d=ready(1.9); d.s.f.forEach(f=>f.health=1); run(d,40,tap,tap); assert.deepEqual(d.s.wins,[0,0]); assert.equal(d.s.phase,'end'); });
test('online weapon picks wait for the countdown; the host changes the map', () => {
  const d=ready(4), p=pack({weapon:2}); run(d,5,NEUTRAL,p); assert.equal(d.s.f[1].w,'quillblade'); run(d,1,pack({map:1}),p); assert.equal(d.s.map,1); assert.equal(d.s.phase,'count'); assert.equal(d.s.f[1].w,'broadwing');
  const e=ready(4,{practice:true}); run(e,2,NEUTRAL,p); assert.equal(e.s.f[1].w,'broadwing'); });
test('winding back and replaying gives the same result', () => {
  let seed=5; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647, keys=()=>pack({attack:rnd()<.3,block:rnd()<.3,forward:rnd()*2-1,side:rnd()*2-1}), log=[];
  const d=ready(3); let snap; for (let i=0;i<900;i++) { if (i===300) snap=copyState(d.s); const p=[keys(),keys()]; if (i>=300) log.push(p); d.tick(...p); }
  const e=new Sim(); e.s=JSON.parse(JSON.stringify(snap)); log.forEach(p=>e.tick(...p)); assert.deepEqual(e.s,d.s); });
test('every AI mode and weapon plays a round without errors', () => {
  for (const mode of ['idle','block','parry','attack','full']) for (const w of WEAPON_IDS) { const d=ready(5), b=new Bot({...PRESETS.hard,mode}); d.s.f[1].w=w;
    for (let i=0;i<1500;i++) { d.tick(pack({attack:i%50<5,forward:.6,weapon:WEAPON_IDS.indexOf(w)}),NEUTRAL,()=>b.step(d,d.s.f[1])); for (const f of d.s.f) assert.ok(Number.isFinite(f.x+f.z+f.posture)&&Math.hypot(f.x,f.z)<=RULES.arena+1e-6); }
    if (mode==='attack') assert.ok(d.events.some(e=>e.kind==='swing'&&e.by===1),w);
    if (mode==='parry') assert.ok(d.events.some(e=>e.kind==='parry'),w); } });
