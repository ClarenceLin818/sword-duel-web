// covers: js/engines/boss-gun.js
// The Gods' offer: five deaths to the same boss, the shotgun on the ground, and the shotgun in a boss fight.
import test from 'node:test'; import assert from 'node:assert/strict';
import { pack, loadWeapons, NEUTRAL, copyState, RULES } from '../js/rules/sim.js';
import { BOSSES } from '../js/engines/bosses.js';
import { LANDS } from '../js/engines/boss-levels.js';
import { ISLAND } from '../js/engines/level-rules.js';
import { GIFT, died, nearGift } from '../js/engines/helping-hand.js';
import { Session } from '../js/online/session.js';
import { needAll } from '../js/definitions/catalog.js'; await needAll();
import { has, ITEM } from '../js/definitions/items.js';
loadWeapons();
const E=pack({ map:ISLAND.box.button }), FIRE=pack({ tool:ITEM.gun.no }), YES=pack({ map:GIFT.gives });
const fight=(B, players=1) => { const sim=new B.Sim({ seed:5, players }); sim.begin(Array(players).fill(0),B.kit.spec.map); return sim; };
const all=(sim, a) => { if (sim.opts.players>1) sim.tick(Array(sim.opts.players).fill(NEUTRAL).map((x,k) => k?x:a)); else sim.tick(a,NEUTRAL); };
const go=(sim, a, n, stop) => { for (let i=0;i<n;i++) { all(sim,a); if (stop?.()) return i; } return -1; };

test('the fifth death to the same boss asks, and each boss has a count of his own', () => {
  const fell={}; for (let i=0;i<4;i++) assert.equal(died(fell,'A'),false); assert.equal(died(fell,'B'),false); assert.equal(died(fell,'A'),true); assert.equal(died({ A:'nonsense' },'A'),false); });

for (const B of BOSSES) for (const players of [1,2]) test(`${B.name}, ${players} playing: Yes lays the shotgun there, one press picks it up, and it fires, hits him and loads again`, () => {
  const sim=fight(B,players), p=sim.s.f[0], m=sim.s.f[1]; all(sim,YES); assert.ok(p.boon&&!has(p,'gun')); const d=Math.hypot(p.boonX-p.x,p.boonZ-p.z); assert.ok(d>1&&d<GIFT.near);
  go(sim,E,3); assert.ok(!has(p,'gun'),'not before the fight begins'); go(sim,NEUTRAL,400,() => sim.s.phase==='fight'); p.x=p.boonX; p.z=p.boonZ; assert.ok(nearGift(p)); go(sim,E,2); assert.ok(has(p,'gun')&&!p.boon); go(sim,NEUTRAL,1);
  m.x=p.x+4; m.z=p.z; m.wait=9; const before=m.health; sim.events.length=0; go(sim,FIRE,1); go(sim,NEUTRAL,20); assert.equal(sim.events.find(e => e.kind==='blast')?.hits,1); assert.equal(before-m.health,ISLAND.gun.damage); assert.ok(sim.loads(p,'gun')>9);
  const left=m.health; go(sim,NEUTRAL,1); go(sim,FIRE,1); go(sim,NEUTRAL,20); assert.equal(m.health,left,'still loading'); if (players>1) assert.equal(has(sim.s.f[2],'gun'),false); });

test('without the gift nothing changes in a boss fight, whatever number comes for the map', () => {
  for (const B of BOSSES) { const a=fight(B), b=fight(B); for (let i=0;i<900;i++) { const o={ forward:1, attack:i%40<3, block:i%90>70 }; a.tick(pack(o),NEUTRAL); b.tick(pack({ ...o, map:i%3?1:6 }),NEUTRAL); } const plain=s => JSON.stringify(s.f.map(f => [f.x,f.z,f.health,f.posture,f.state,f.t])); assert.equal(plain(a.s),plain(b.s)); } });

test('once taken it is there from the start of the next try', () => { const sim=fight(BOSSES[0]); all(sim,pack({ map:GIFT.has })); assert.ok(has(sim.s.f[0],'gun')&&!sim.s.f[0].boon); });

for (const L of LANDS) test(`${L.name}: it lies in front of the player where they begin, stays after another fall, and one press takes it`, () => {
  const sim=new L.Sim({ seed:3 }); sim.begin([0],L.map); const tick=(a,n=1) => { for (let i=0;i<n;i++) sim.tick([a]); }; tick(NEUTRAL,5); tick(YES); assert.ok(sim.p.boon); const d=Math.hypot(sim.p.boonX-sim.p.x,sim.p.boonZ-sim.p.z); assert.ok(d>1&&d<GIFT.near,`${d}`);
  sim.p.health=0; sim.set(sim.p,'dead'); tick(NEUTRAL,400); assert.equal(sim.s.phase,'fight'); assert.ok(sim.p.boon&&!has(sim.p,'gun'));
  tick(pack({ forward:1, loose:true, yaw:Math.atan2(sim.p.boonX-sim.p.x,sim.p.boonZ-sim.p.z) }),8); assert.ok(nearGift(sim.p)); sim.events.length=0; tick(E); assert.ok(has(sim.p,'gun')); assert.ok(sim.events.some(e => e.kind==='found'&&e.boon)); assert.equal(sim.s.lids[0],-1); });

test('in God mode the number still means Respawn', () => { const L=LANDS[0], sim=new L.Sim({ seed:3, god:true }); sim.begin([0],L.map); sim.tick([YES]); assert.ok(!sim.p.boon); });

test('online a boss fight with the gift is accepted, and a broken one is not', () => {
  const host=fight(BOSSES[1],2); all(host,YES); const s=JSON.parse(JSON.stringify(host.s)), hears=x => { const B=new Session(fight(BOSSES[1],2),1,2,pack({}),() => {},() => 0,2,1); B.receive({ t:'s', n:1, s:x },0); return B.sync; };
  assert.ok(s.f[0].boon); assert.equal(hears(s),s); const bad=copyState(s); delete bad.f[0].ready; assert.ok(!hears(bad)); });
