import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, pack, NEUTRAL, UNPARRYABLE, RULES, FLOORS, ARMS, WEAPON_IDS } from '../js/sim.js';
import { MOBS, mobOf } from '../js/mobs.js';
import { SCOUT } from '../js/scout.js';
import { BullhornSim, BULLHORN, LOG } from '../js/bullhorn.js';
import { BULLHORN_MOVES as M, BULLHORN_CLIPS, SCALE, bossPose, bossStretch, bossSticks } from '../js/bullhorn-moves.js';
import { Recorder, replay, write } from '../js/log.js';
import { needAll } from '../js/catalog.js'; await needAll();
loadWeapons();
const COMBO=['reap','reap2','ram'];
const face=(d, opts={}, weapon=0) => { const map=opts.map||0, g=new BullhornSim({ seed:5, ...opts }); g.begin([weapon,0],map); while (g.s.phase==='count') g.tick(pack({ map, weapon }),NEUTRAL); const [a,b]=g.s.f; b.wait=1e9; b.x=b.z=b.face=0; a.x=0; a.z=d; a.face=Math.PI; g.events.length=0; g.keys={ map, weapon }; return g; };
const run=(g, k, press=() => ({})) => { const [a,b]=g.s.f; g.begins(b,a,k); for (let i=0;i<400&&(b.state==='attack'||g.s.freeze>0);i++) g.tick(pack({ ...g.keys, ...press(b.t,b.move) }),NEUTRAL); return g; };
const of=(g,k) => g.events.filter(e => e.kind===k&&e.by===0);

test('bullhorn: he can be chosen in practice, is twice a player’s size, has a Tank’s health and twice an orc’s (a Scout’s) damage', () => {
  const m=mobOf('bullhorn'); assert.equal(m.Sim,BullhornSim); assert.equal(m.bot,false); assert.equal(MOBS.filter(x => x.id==='bullhorn').length,1); assert.equal(SCALE,2);
  const f=face(3).s.f[1]; assert.deepEqual([f.most,f.health,f.brim],[80,80,100]); assert.deepEqual(COMBO.map(k => M[k].hits[0].damage),SCOUT.damage.map(x => x*2)); });
test('bullhorn: he never lets go of the log in an attack, and it stays out of the ground until the slam', () => { for (const [k,m] of [...Object.entries(M),...Object.entries(BULLHORN_CLIPS)]) for (let t=0;t<=m.total;t+=1/30) { const q=bossPose(m,t); assert.ok(bossStretch(q)<.02,`${k} ${t}`); if (COMBO.includes(k)) assert.ok(bossSticks(q).log[1][1]>.31,`${k} ${t}`); } });
test('bullhorn: every blow of the combo hits near and far, follows the one before, and can be blocked and parried, except the ram, which only a dodge helps against', () => {
  for (const k of COMBO) { for (const d of [1.3,2.2,3.4]) assert.equal(of(run(face(d),k),'hit').length,1,`${k} at ${d}`); const at=M[k].hits[0].at; assert.equal(UNPARRYABLE.includes(k),k==='ram'); if (k==='ram') { for (const block of [() => true,t => t>at-.08]) { const g=run(face(2.4),k,t => ({ block:block(t) })); assert.equal(of(g,'block').length+of(g,'parry').length,0); assert.equal(of(g,'hit').length,1); } continue; }
    assert.equal(of(run(face(2.4),k,() => ({ block:true })),'block').length,1); const g=run(face(2.4),k,t => ({ block:t>at-.08&&t<at+.3 })); assert.equal(of(g,'parry').length,1,k); assert.equal(g.s.f[1].state,'recoil'); assert.equal(g.s.f[1].posture,SCOUT.parried); }
  assert.ok(LOG.strings.some(o => o.moves.join()===COMBO.join())); });
test('bullhorn: the slam goes through a block and a parry, with every weapon, and costs no posture for the guard', () => {
  assert.ok(UNPARRYABLE.includes('timber')); const at=M.timber.hits[0].at, h=M.timber.hits[0];
  for (let w=0;w<WEAPON_IDS.length;w++) for (const press of [() => ({}),() => ({ block:true }),t => ({ block:t>at-.08 }),t => ({ block:t>at-.02 })]) { const g=run(face(2.4,{},w),'timber',press); assert.equal(of(g,'hit').length,1); assert.equal(of(g,'block').length+of(g,'parry').length,0); assert.equal(g.s.f[0].health,RULES.health-h.damage); } });
test('bullhorn: a roll, a dash or a few steps to the side get away from the slam', () => { const at=M.timber.hits[0].at;
  for (const press of [t => ({ roll:t>at-.15&&t<at-.05 }),t => ({ dash:t>at-.15&&t<at-.05 }),t => ({ side:t>.8?1:0 })]) for (const d of [2,3]) assert.equal(of(run(face(d),'timber',press),'hit').length,0,`${press} ${d}`); });
test('bullhorn: nobody is left standing in the log after the slam', () => { for (const x of [-.4,0,.3]) { const g=face(2.6), [a,b]=g.s.f; a.x=x; g.begins(b,a,'timber'); while (b.t<1.9) g.tick(NEUTRAL,NEUTRAL); const right=(a.z-b.z)*Math.sin(b.face)-(a.x-b.x)*Math.cos(b.face); assert.ok(Math.abs(right)>=BULLHORN.front-.02,`${x} ${right}`); } });
test('bullhorn: ten basic hits beat him with every weapon, and three parries break his posture', () => {
  for (let w=0;w<WEAPON_IDS.length;w++) { const g=face(1.6,{},w), [a,b]=g.s.f; for (let i=1;i<=10;i++) { assert.ok(b.health>0); b.posture=0; g.resolve(0,['slash1','slash2','slash3'][i%3]); } assert.equal(b.health,0,WEAPON_IDS[w]); }
  const g=face(2.4), p=k => run(g,k,t => ({ block:t>M[k].hits[0].at-.08&&t<M[k].hits[0].at+.3 })); g.s.f[1].calmAt=1e9; p('reap'); assert.notEqual(g.s.f[1].state,'stagger'); g.s.f[1].posture=2*SCOUT.parried; Object.assign(g.s.f[1],{ x:0, z:0, face:0 }); Object.assign(g.s.f[0],{ x:0, z:2.4, face:Math.PI }); g.set(g.s.f[1],'free',{ wait:1e9 }); g.set(g.s.f[0],'free'); g.s.f[0].lastBlockAt=-9; for (let i=0;i<40;i++) g.tick(NEUTRAL,NEUTRAL); p('reap'); assert.ok(g.events.some(e => e.kind==='break'&&e.by===1)); });
test('bullhorn: he fights by himself with all his moves, stays on every map, and in the rounds of a duel', () => {
  for (let map=0;map<FLOORS.length;map++) { const used=new Set(), g=new BullhornSim({ seed:3+map, endless:true }); g.begin([0,0],map); assert.equal(g.goal,RULES.wins); for (let i=0;i<60*70;i++) { g.tick(pack({ map, side:i%200<100?1:-1, forward:i%90<30?1:0 }),NEUTRAL); for (const e of g.events.splice(0)) if (e.kind==='swing'&&e.by===1) used.add(e.move); const f=g.s.f[1]; assert.ok(g.open(f.x,f.z)>-.01); } assert.deepEqual([...used].sort(),Object.keys(M).sort()); }
  const h=new BullhornSim({ seed:9 }); h.begin([0,0],0); for (let i=0;i<60*200&&h.s.phase!=='over';i++) h.tick(NEUTRAL,NEUTRAL); assert.equal(h.s.phase,'over'); assert.equal(h.s.wins[1],RULES.wins); });
test('bullhorn: a saved fight log plays back the same fight and names him', () => { const g=new BullhornSim({ seed:42, practice:true, mob:'bullhorn' }), log=new Recorder(g,[0,0],2,42); g.begin([0,0],2); for (let i=0;i<1500;i++) { const a=pack({ map:2, attack:i%50<4, block:i%130>90, side:i%200<60?1:0 }); g.tick(a,NEUTRAL); log.tick(a,NEUTRAL,[]); }
  const L=log.done({}); assert.deepEqual(replay(L,() => {}).s,g.s); assert.match(write(L,68),/Bullhorn/); });
