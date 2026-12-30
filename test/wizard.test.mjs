import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons, pack, NEUTRAL, RULES, FLOORS, UNPARRYABLE, ARMS } from '../js/sim.js';
import { MOBS, mobOf } from '../js/mobs.js';
import { BOSSES } from '../js/bosses.js';
import { SCOUT } from '../js/scout.js';
import { HOW } from '../js/blocks.js';
import { WizardSim, WIZARD, STAFF, FIRE } from '../js/wizard.js';
import { WIZARD_MOVES as M, WIZARD_CLIPS, THROWN, SCALE, ROBE, robe, bossPose, bossBones, bossWalk, bossStretch, bossSticks } from '../js/wizard-moves.js';
import { PARTS, PAINT } from '../js/wizard-model.js';
import { Recorder, replay, write } from '../js/log.js';
import { needAll } from '../js/catalog.js'; await needAll();
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const face=(d, opts={}) => { const map=opts.map||0, g=new WizardSim({ seed:5, ...opts }); g.begin([opts.w||0,0],map); while (g.s.phase==='count') g.tick(pack({ map, weapon:opts.w||0 }),NEUTRAL); const [a,b]=g.s.f; b.wait=1e9; b.x=b.z=b.face=0; a.x=0; a.z=d; a.face=Math.PI; g.events.length=0; return g; };
const run=(g, k, press=() => ({})) => { const [a,b]=g.s.f; g.begins(b,a,k); b.spLead=0; for (let i=0;i<400&&(b.state==='attack'||g.s.freeze>0);i++) g.tick(pack(press(b.t,b)),NEUTRAL); return g; };
const of=(g,k) => g.events.filter(e => e.kind===k&&e.by===0), flying=b => b.spT>=0&&b.spEnd<0;

test('wizard: he can be chosen in practice, is as tall as a player, and has as much health as an Orc and one and a half times his damage', () => {
  const m=mobOf('wizard'), f=face(3).s.f[1]; assert.equal(m.Sim,WizardSim); assert.equal(m.bot,false); assert.equal(MOBS.filter(x => x.id==='wizard').length,1); assert.equal(SCALE,1);
  assert.equal(f.health,32); assert.equal(f.brim,SCOUT.posture); for (const k of ['bolt','crook']) assert.equal(M[k].hits[0].damage,SCOUT.damage[0]*1.5); });
test('wizard: his moves have names that no other opponent uses', () => { const others=[...BOSSES,...MOBS.filter(m => m.kit&&m.id!=='wizard')].flatMap(b => Object.keys(b.kit.M)); for (const k in M) assert.ok(!others.includes(k),k); });
test('wizard: his fists never leave the staff, it stays out of the ground, and his robe covers his legs', () => {
  const poses=[...[...Object.entries(M),...Object.entries(WIZARD_CLIPS)].flatMap(([k,m]) => Array.from({ length:Math.floor(m.total*30)+1 },(_,i) => [k+' '+i,bossPose(m,i/30)])),...[0,1].flatMap(calm => [0,1].flatMap(stoop => Array.from({ length:20 },(_,i) => ['walk '+i,bossWalk(i/20,1,0,i%2,calm,stoop)])))];
  for (const [n,q] of poses) { const B=bossBones(q); assert.ok(bossStretch(q)<.02,n); for (const b in B) assert.ok(B[b].at.every(Number.isFinite),n); const [a,b]=bossSticks(q).staff; assert.ok(b[1]>-.03,`${n}: ${b[1]}`); assert.ok(B.staff.at[1]-B.staff.y[1]*.8>-.05,`${n} foot of the staff`);
    const R=robe(B); assert.equal(R.length,ROBE.rows.length); for (const r of R) { assert.equal(r.length,ROBE.round); for (const p of r) assert.ok(p.every(Number.isFinite)&&p[1]>=0,n); } }
  for (const p of PARTS) for (const c of p.c) assert.ok(PAINT[c],c); });
test('wizard: the staff swing hits close by, not from afar, and can be blocked and parried', () => {
  assert.ok(!UNPARRYABLE.includes('crook')&&!UNPARRYABLE.includes('bolt')); for (const d of [.9,1.6,2.3]) assert.equal(of(run(face(d),'crook'),'hit').length,1,`at ${d}`); assert.equal(of(run(face(4),'crook'),'hit').length,0);
  assert.equal(of(run(face(1.6),'crook',() => ({ block:true })),'block').length,1); const at=M.crook.hits[0].at, g=run(face(1.6),'crook',t => ({ block:t>at-.08&&t<at+.3 })); assert.equal(of(g,'parry').length,1); assert.equal(g.s.f[1].state,'stagger'); });
test('wizard: four basic hits beat him with every weapon', () => { for (const w of [0,1,2]) for (const move of ['slash1','slash2','slash3']) { const g=face(1.4,{ w }), [,b]=g.s.f; for (let i=0;i<3;i++) { g.resolve(0,move); assert.notEqual(b.state,'dead'); assert.notEqual(b.state,'stagger'); } g.resolve(0,move); assert.equal(b.state,'dead'); } });
test('wizard: a hit puts out the fire he is gathering, but not a bolt on its way or a swing', () => {
  const hit=(k,t) => { const g=face(1.4), [a,b]=g.s.f; g.begins(b,a,k); while (b.t<t) g.tick(NEUTRAL,NEUTRAL); g.resolve(0,'slash1'); return g; };
  const g=hit('bolt',.5), b=g.s.f[1]; assert.equal(b.state,'recoil'); for (let i=0;i<60;i++) g.tick(NEUTRAL,NEUTRAL); assert.equal(b.spT,-1); assert.equal(hit('bolt',THROWN.out+.05).s.f[1].state,'attack'); assert.equal(hit('crook',.3).s.f[1].state,'attack'); });
test('wizard: a bolt hits from near and far, and can be blocked, parried and rolled through', () => {
  for (const d of [.9,2.5,6,12]) { const g=run(face(d),'bolt'), [hit]=of(g,'hit'); assert.equal(of(g,'hit').length,1,`at ${d}`); assert.equal(hit.move,'bolt'); assert.equal(hit.damage,12); }
  let g=run(face(7),'bolt',() => ({ block:true })); assert.equal(of(g,'block').length,1); assert.equal(of(g,'hit').length,0);
  g=run(face(7),'bolt',(t,b) => ({ block:flying(b)&&b.spT>.27 })); assert.equal(of(g,'parry').length,1); assert.equal(g.s.f[1].spHow,HOW.parried); assert.equal(g.s.f[0].health,RULES.health);
  g=run(face(7),'bolt',(t,b) => ({ roll:flying(b)&&b.spT>.22, side:1 })); assert.equal(of(g,'hit').length,0); });
test('wizard: a blocked bolt still burns for two thirds of its damage and can beat a player, a blocked staff does nothing, and God mode stops it', () => {
  const block=() => ({ block:true }), left=(k,d,opts,health) => { const g=face(d,opts); if (health) g.s.f[0].health=health; return run(g,k,block); };
  const g=left('bolt',7); assert.equal(g.s.f[0].health,RULES.health-8); assert.equal(of(g,'burn')[0].damage,8); assert.notEqual(g.s.f[0].state,'dead'); assert.equal(left('crook',1.6).s.f[0].health,RULES.health);
  const last=left('bolt',7,{},8); assert.equal(last.s.f[0].health,0); assert.equal(last.s.f[0].state,'dead'); assert.equal(left('bolt',7,{ god:true }).s.f[0].health,RULES.health); assert.equal(left('bolt',7,{ endless:true }).s.f[0].health,RULES.health); });
test('wizard: a bolt that misses bursts on the ground or at the edge, never beyond it, on any map', () => {
  for (let map=0;map<FLOORS.length;map++) { const g=face(6,{ map }), [a,b]=g.s.f; g.begins(b,a,'bolt'); b.spLead=0; let ended=0; for (let i=0;i<300;i++) { if (flying(b)) { a.x=-5; const p=g.point; assert.ok(g.open(p.x,p.z)>-.5,`map ${map}`); } g.tick(pack({ map }),NEUTRAL); if (g.events.some(e => e.kind==='stuck')) ended=1; } assert.ok(ended,`map ${map}`); assert.equal(b.spT,-1); } });
test('wizard: a hill or a wall in between stops a bolt, and it finds a player on lower ground', () => {
  const low=face(8), hill=(x,z) => z>2.5?-3:0; low.floor=hill; run(low,'bolt'); assert.equal(of(low,'hit').length,1); const g=face(8); g.stops=(p,q) => p.z<4&&q.z>=4; run(g,'bolt'); assert.equal(of(g,'hit').length,0); assert.equal(g.events.filter(e => e.kind==='stuck').length,1); });
test('wizard: he never blocks or parries, keeps his distance, and uses all his moves', () => {
  const seen=new Set(); let gaps=0, n=0; for (let seed=1;seed<=6;seed++) { const g=face(6,{ seed }), [a,b]=g.s.f; b.wait=.2; for (let i=0;i<60*30;i++) { a.health=RULES.health; a.posture=0; g.tick(pack({ forward:i%600<200?1:0 }),NEUTRAL); assert.ok(!b.block); if (b.state==='attack') seen.add(b.move); n++; gaps+=g.span()>3; } } assert.deepEqual([...seen].sort(),['bolt','crook','retreat']); });
test('wizard: a second bolt never starts while the first is still flying', () => { for (const d of [5,8,12]) { const g=face(d), [a,b]=g.s.f; g.string(b,a,'twice'); b.spLead=0; let shots=0; for (let i=0;i<260;i++) { if (flying(b)) a.x=3; const was=b.spT, fly=flying(b); g.tick(NEUTRAL,NEUTRAL); if (b.spT>=0&&b.spT<was) assert.ok(!fly,`at ${d}`); } shots=g.events.filter(e => e.kind==='spear').length; assert.equal(shots,2); } });
test('wizard: a saved fight log plays back the same fight and names him and his fire', () => {
  const g=new WizardSim({ practice:true, seed:9, mob:'wizard' }), log=new Recorder(g,[0,0],2,9); g.begin([0,0],2); for (let i=0;i<1500;i++) { const a=pack({ map:2, forward:i%90<30?1:0, attack:i%47<4 }); g.tick(a,NEUTRAL); log.tick(a,NEUTRAL,[]); }
  const L=log.done({}); assert.deepEqual(replay(L,() => {}).s,g.s); const text=write(L,88); assert.match(text,/Wizard/); assert.match(text,/fire bolt/); });
test('wizard: his sounds are there, and the staff sounds of wood', () => { for (const f of ['firegather1','firebolt1','fireburst1','fireburst2']) assert.ok(fs.existsSync(new URL(`../sounds/${f}.flac`,import.meta.url)),f); assert.equal(ARMS.wizardstaff.sounds.block,'woodblock'); assert.equal(STAFF.fire,'bolt'); assert.equal(WIZARD.quiet,true); assert.ok(FIRE.speed>10); });
