import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, packInput, NO_INPUT, UNPARRYABLE_MOVES, FIGHT_RULES, WEAPON_IDS } from '../js/rules/sim.js';
import { MOBS, mobById } from '../js/engines/mobs.js';
import { SCOUT } from '../js/content/isle/scout/scout.js';
import { BullhornSim, BULLHORN, BULLHORN_KIT } from '../js/content/canyon/bullhorn/bullhorn.js';
import { BULLHORN_MOVES as M, BULLHORN_CLIPS, BODY_SCALE, bossPose, attackStretch, weaponLines } from '../js/content/canyon/bullhorn/bullhorn-moves.js';

import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();
const COMBO=['reap','reap2','ram'];
const face=(d, opts={}, weapon=0) => { const map=opts.map||0, g=new BullhornSim({ seed:5, ...opts }); g.begin([weapon,0],map); while (g.state.phase==='count') g.tick(packInput({ map, weapon }),NO_INPUT); const [a,b]=g.state.fighters; b.restLeft=1e9; b.x=b.z=b.facing=0; a.x=0; a.z=d; a.facing=Math.PI; g.events.length=0; g.keys={ map, weapon }; return g; };
const run=(g, k, press=() => ({})) => { const [a,b]=g.state.fighters; g.begins(b,a,k); for (let i=0;i<400&&(b.state==='attack'||g.state.pauseLeft>0);i++) g.tick(packInput({ ...g.keys, ...press(b.stateTime,b.move) }),NO_INPUT); return g; };
const of=(g,k) => g.events.filter(e => e.kind===k&&e.by===0);

test('bullhorn: he can be chosen in practice, is twice a player’s size, has a Tank’s health and twice an orc’s (a Scout’s) damage', () => {
  const m=mobById('bullhorn'); assert.equal(m.Sim,BullhornSim); assert.equal(m.bot,false); assert.equal(MOBS.filter(x => x.id==='bullhorn').length,1); assert.equal(BODY_SCALE,2);
  const f=face(3).state.fighters[1]; assert.deepEqual([f.maxHealth,f.health,f.maxPosture],[80,80,100]); assert.deepEqual(COMBO.map(k => M[k].hits[0].damage),SCOUT.damage.map(x => x*2)); });
test('bullhorn: he never lets go of the log in an attack, and it stays out of the ground until the slam', () => { for (const [k,m] of [...Object.entries(M),...Object.entries(BULLHORN_CLIPS)]) for (let t=0;t<=m.total;t+=1/30) { const q=bossPose(m,t); assert.ok(attackStretch(q)<.02,`${k} ${t}`); if (COMBO.includes(k)) assert.ok(weaponLines(q).log[1][1]>.31,`${k} ${t}`); } });
test('bullhorn: every blow of the combo hits near and far, follows the one before, and can be blocked and parried, except the ram, which only a dodge helps against', () => {
  for (const k of COMBO) { for (const d of [1.3,2.2,3.4]) assert.equal(of(run(face(d),k),'hit').length,1,`${k} at ${d}`); const at=M[k].hits[0].at; assert.equal(UNPARRYABLE_MOVES.includes(k),k==='ram'); if (k==='ram') { for (const block of [() => true,t => t>at-.08]) { const g=run(face(2.4),k,t => ({ block:block(t) })); assert.equal(of(g,'block').length+of(g,'parry').length,0); assert.equal(of(g,'hit').length,1); } continue; }
    assert.equal(of(run(face(2.4),k,() => ({ block:true })),'block').length,1); const g=run(face(2.4),k,t => ({ block:t>at-.08&&t<at+.3 })); assert.equal(of(g,'parry').length,1,k); assert.equal(g.state.fighters[1].state,'recoil'); assert.equal(g.state.fighters[1].posture,SCOUT.parried); }
  assert.ok(BULLHORN_KIT.strings.some(o => o.moves.join()===COMBO.join())); });
test('bullhorn: the slam goes through a block and a parry, with every weapon, and costs no posture for the guard', () => {
  assert.ok(UNPARRYABLE_MOVES.includes('timber')); const at=M.timber.hits[0].at, h=M.timber.hits[0];
  for (let w=0;w<WEAPON_IDS.length;w++) for (const press of [() => ({}),() => ({ block:true }),t => ({ block:t>at-.08 }),t => ({ block:t>at-.02 })]) { const g=run(face(2.4,{},w),'timber',press); assert.equal(of(g,'hit').length,1); assert.equal(of(g,'block').length+of(g,'parry').length,0); assert.equal(g.state.fighters[0].health,FIGHT_RULES.health-h.damage); } });
test('bullhorn: a roll, a dash or a few steps to the side get away from the slam', () => { const at=M.timber.hits[0].at;
  for (const press of [t => ({ roll:t>at-.15&&t<at-.05 }),t => ({ dash:t>at-.15&&t<at-.05 }),t => ({ side:t>.8?1:0 })]) for (const d of [2,3]) assert.equal(of(run(face(d),'timber',press),'hit').length,0,`${press} ${d}`); });
test('bullhorn: nobody is left standing in the log after the slam', () => { for (const x of [-.4,0,.3]) { const g=face(2.6), [a,b]=g.state.fighters; a.x=x; g.begins(b,a,'timber'); while (b.stateTime<1.9) g.tick(NO_INPUT,NO_INPUT); const right=(a.z-b.z)*Math.sin(b.facing)-(a.x-b.x)*Math.cos(b.facing); assert.ok(Math.abs(right)>=BULLHORN.front-.02,`${x} ${right}`); } });
