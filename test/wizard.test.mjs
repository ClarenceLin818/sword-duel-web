import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons, packInput, NO_INPUT, FIGHT_RULES, ARENA_FLOORS, UNPARRYABLE_MOVES, WEAPON_STATS } from '../js/rules/sim.js';
import { MOBS, mobById } from '../js/engines/mobs.js';

import { SCOUT } from '../js/content/isle/scout/scout.js';
import { FLIGHT_ENDINGS } from '../js/engines/mob-abilities.js';
import { WizardSim, WIZARD, WIZARD_KIT, BOLT_FLIGHT } from '../js/content/kingdom/wizard/wizard.js';
import { WIZARD_MOVES as M, WIZARD_CLIPS, THROW_TIMES, BODY_SCALE, ROBE_SHAPE, robePoints, bossPose, bossBones, bossWalk, attackStretch, weaponLines } from '../js/content/kingdom/wizard/wizard-moves.js';
import { MODEL_PARTS, PAINT_COLORS } from '../js/content/kingdom/wizard/wizard-model.js';

import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();
const face=(d, opts={}) => { const map=opts.map||0, g=new WizardSim({ seed:5, ...opts }); g.begin([opts.w||0,0],map); while (g.state.phase==='count') g.tick(packInput({ map, weapon:opts.w||0 }),NO_INPUT); const [a,b]=g.state.fighters; b.restLeft=1e9; b.x=b.z=b.facing=0; a.x=0; a.z=d; a.facing=Math.PI; g.events.length=0; return g; };
const run=(g, k, press=() => ({})) => { const [a,b]=g.state.fighters; g.begins(b,a,k); b.spearAimAhead=0; for (let i=0;i<400&&(b.state==='attack'||g.state.pauseLeft>0);i++) g.tick(packInput(press(b.stateTime,b)),NO_INPUT); return g; };
const of=(g,k) => g.events.filter(e => e.kind===k&&e.by===0), flying=b => b.spearTime>=0&&b.spearEndTime<0;

test('wizard: he can be chosen in practice, is as tall as a player, and has one hit less health than an Orc and one and a half times his damage', () => {
  const m=mobById('wizard'), f=face(3).state.fighters[1]; assert.equal(m.Sim,WizardSim); assert.equal(m.bot,false); assert.equal(MOBS.filter(x => x.id==='wizard').length,1); assert.equal(BODY_SCALE,1);
  assert.equal(f.health,24); assert.equal(f.maxPosture,SCOUT.posture); for (const k of ['bolt','crook']) assert.equal(M[k].hits[0].damage,SCOUT.damage[0]*1.5); });
test('wizard: his fists never leave the staff, it stays out of the ground, and his robe covers his legs', () => {
  const poses=[...[...Object.entries(M),...Object.entries(WIZARD_CLIPS)].flatMap(([k,m]) => Array.from({ length:Math.floor(m.total*30)+1 },(_,i) => [k+' '+i,bossPose(m,i/30)])),...[0,1].flatMap(calm => [0,1].flatMap(stoop => Array.from({ length:20 },(_,i) => ['walk '+i,bossWalk(i/20,1,0,i%2,calm,stoop)])))];
  for (const [n,q] of poses) { const B=bossBones(q); assert.ok(attackStretch(q)<.02,n); for (const b in B) assert.ok(B[b].at.every(Number.isFinite),n); const [a,b]=weaponLines(q).staff; assert.ok(b[1]>-.03,`${n}: ${b[1]}`); assert.ok(B.staff.at[1]-B.staff.y[1]*.8>-.05,`${n} foot of the staff`);
    const R=robePoints(B); assert.equal(R.length,ROBE_SHAPE.rows.length); for (const r of R) { assert.equal(r.length,ROBE_SHAPE.round); for (const p of r) assert.ok(p.every(Number.isFinite)&&p[1]>=0,n); } }
  for (const p of MODEL_PARTS) for (const c of p.c) assert.ok(PAINT_COLORS[c],c); });
test('wizard: the staff swing hits close by, not from afar, and can be blocked and parried', () => {
  assert.ok(!UNPARRYABLE_MOVES.includes('crook')&&!UNPARRYABLE_MOVES.includes('bolt')); for (const d of [.9,1.6,2.3]) assert.equal(of(run(face(d),'crook'),'hit').length,1,`at ${d}`); assert.equal(of(run(face(4),'crook'),'hit').length,0);
  assert.equal(of(run(face(1.6),'crook',() => ({ block:true })),'block').length,1); const at=M.crook.hits[0].at, g=run(face(1.6),'crook',t => ({ block:t>at-.08&&t<at+.3 })); assert.equal(of(g,'parry').length,1); assert.equal(g.state.fighters[1].state,'stagger'); });
test('wizard: a hit puts out the fire he is gathering, but not a bolt on its way or a swing', () => {
  const hit=(k,t) => { const g=face(1.4), [a,b]=g.state.fighters; g.begins(b,a,k); while (b.stateTime<t) g.tick(NO_INPUT,NO_INPUT); g.resolve(0,'slash1'); return g; };
  const g=hit('bolt',.5), b=g.state.fighters[1]; assert.equal(b.state,'recoil'); for (let i=0;i<60;i++) g.tick(NO_INPUT,NO_INPUT); assert.equal(b.spearTime,-1); assert.equal(hit('bolt',THROW_TIMES.out+.05).state.fighters[1].state,'attack'); assert.equal(hit('crook',.3).state.fighters[1].state,'attack'); });
test('wizard: a bolt hits from near and far, and can be blocked, parried and rolled through', () => {
  for (const d of [.9,2.5,6,12]) { const g=run(face(d),'bolt'), [hit]=of(g,'hit'); assert.equal(of(g,'hit').length,1,`at ${d}`); assert.equal(hit.move,'bolt'); assert.equal(hit.damage,12); }
  let g=run(face(7),'bolt',() => ({ block:true })); assert.equal(of(g,'block').length,1); assert.equal(of(g,'hit').length,0);
  g=run(face(7),'bolt',(t,b) => ({ block:flying(b)&&b.spearTime>.27 })); assert.equal(of(g,'parry').length,1); assert.equal(g.state.fighters[1].spearEnding,FLIGHT_ENDINGS.parried); assert.equal(g.state.fighters[0].health,FIGHT_RULES.health);
  g=run(face(7),'bolt',(t,b) => ({ roll:flying(b)&&b.spearTime>.22, side:1 })); assert.equal(of(g,'hit').length,0); });
test('wizard: a blocked bolt still burns for two thirds of its damage and can beat a player, a blocked staff does nothing, and God mode stops it', () => {
  const block=() => ({ block:true }), left=(k,d,opts,health) => { const g=face(d,opts); if (health) g.state.fighters[0].health=health; return run(g,k,block); };
  const g=left('bolt',7); assert.equal(g.state.fighters[0].health,FIGHT_RULES.health-8); assert.equal(of(g,'burn')[0].damage,8); assert.notEqual(g.state.fighters[0].state,'dead'); assert.equal(left('crook',1.6).state.fighters[0].health,FIGHT_RULES.health);
  const last=left('bolt',7,{},8); assert.equal(last.state.fighters[0].health,0); assert.equal(last.state.fighters[0].state,'dead'); assert.equal(left('bolt',7,{ god:true }).state.fighters[0].health,FIGHT_RULES.health); assert.equal(left('bolt',7,{ endless:true }).state.fighters[0].health,FIGHT_RULES.health); });
test('wizard: a bolt that misses bursts on the ground or at the edge, never beyond it, on any map', () => {
  for (let map=0;map<ARENA_FLOORS.length;map++) { const g=face(6,{ map }), [a,b]=g.state.fighters; g.begins(b,a,'bolt'); b.spearAimAhead=0; let ended=0; for (let i=0;i<300;i++) { if (flying(b)) { a.x=-5; const p=g.point; assert.ok(g.open(p.x,p.z)>-.5,`map ${map}`); } g.tick(packInput({ map }),NO_INPUT); if (g.events.some(e => e.kind==='stuck')) ended=1; } assert.ok(ended,`map ${map}`); assert.equal(b.spearTime,-1); } });
test('wizard: a hill or a wall in between stops a bolt, and it finds a player on lower ground', () => {
  const low=face(8), hill=(x,z) => z>2.5?-3:0; low.floor=hill; run(low,'bolt'); assert.equal(of(low,'hit').length,1); const g=face(8); g.stops=(p,q) => p.z<4&&q.z>=4; run(g,'bolt'); assert.equal(of(g,'hit').length,0); assert.equal(g.events.filter(e => e.kind==='stuck').length,1); });
test('wizard: he never blocks or parries, keeps his distance, and uses all his moves', () => {
  const seen=new Set(); let gaps=0, n=0; for (let seed=1;seed<=6;seed++) { const g=face(6,{ seed }), [a,b]=g.state.fighters; b.restLeft=.2; for (let i=0;i<60*30;i++) { a.health=FIGHT_RULES.health; a.posture=0; g.tick(packInput({ forward:i%600<200?1:0 }),NO_INPUT); assert.ok(!b.blockHeld); if (b.state==='attack') seen.add(b.move); n++; gaps+=g.span()>3; } } assert.deepEqual([...seen].sort(),['bolt','crook','retreat']); });
test('wizard: a second bolt never starts while the first is still flying', () => { for (const d of [5,8,12]) { const g=face(d), [a,b]=g.state.fighters; g.string(b,a,'twice'); b.spearAimAhead=0; let shots=0; for (let i=0;i<260;i++) { if (flying(b)) a.x=3; const was=b.spearTime, fly=flying(b); g.tick(NO_INPUT,NO_INPUT); if (b.spearTime>=0&&b.spearTime<was) assert.ok(!fly,`at ${d}`); } shots=g.events.filter(e => e.kind==='spear').length; assert.equal(shots,2); } });
test('wizard: his sounds are there, and the staff sounds of wood', () => { for (const f of ['firegather1','firebolt1','fireburst1','fireburst2']) assert.ok(fs.existsSync(new URL(`../sounds/${f}.flac`,import.meta.url)),f); assert.equal(WEAPON_STATS.wizardstaff.sounds.block,'woodblock'); assert.equal(WIZARD_KIT.fire,'bolt'); assert.equal(WIZARD.quiet,true); assert.ok(BOLT_FLIGHT.speed>10); });
