// covers: js/engines/boss-gun.js
// The Gods' offer: five deaths to the same boss, the shotgun on the ground, and the shotgun in a boss fight.
import test from 'node:test'; import assert from 'node:assert/strict';
import { packInput, loadWeapons, NO_INPUT, copyState, FIGHT_RULES } from '../js/rules/sim.js';
import { BOSSES } from '../js/engines/bosses.js';
import { PLAYABLE_LEVELS } from '../js/engines/boss-levels.js';
import { LEVEL_ENGINE_RULES } from '../js/engines/level-rules.js';
import { GIFT_RULES, countDeath, isNearGift } from '../js/engines/helping-hand.js';
import { OnlineSession } from '../js/online/session.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
import { hasItem, ITEMS_BY_ID } from '../js/definitions/items.js';
loadWeapons();
const E=packInput({ map:LEVEL_ENGINE_RULES.box.button }), FIRE=packInput({ tool:ITEMS_BY_ID.gun.no }), YES=packInput({ map:GIFT_RULES.gives });
const fight=(B, players=1) => { const sim=new B.Sim({ seed:5, players }); sim.begin(Array(players).fill(0),B.kit.spec.map); return sim; };
const all=(sim, a) => { if (sim.opts.players>1) sim.tick(Array(sim.opts.players).fill(NO_INPUT).map((x,k) => k?x:a)); else sim.tick(a,NO_INPUT); };
const go=(sim, a, n, stop) => { for (let i=0;i<n;i++) { all(sim,a); if (stop?.()) return i; } return -1; };

test('the fifth death to the same boss asks, and each boss has a count of his own', () => {
  const fell={}; for (let i=0;i<4;i++) assert.equal(countDeath(fell,'A'),false); assert.equal(countDeath(fell,'B'),false); assert.equal(countDeath(fell,'A'),true); assert.equal(countDeath({ A:'nonsense' },'A'),false); });

for (const B of BOSSES) for (const players of [1,2]) test(`${B.name}, ${players} playing: Yes lays the shotgun there, one press picks it up, and it fires, hits him and loads again`, () => {
  const sim=fight(B,players), p=sim.state.fighters[0], m=sim.state.fighters[1]; all(sim,YES); assert.ok(p.giftWaiting&&!hasItem(p,'gun')); const d=Math.hypot(p.giftX-p.x,p.giftZ-p.z); assert.ok(d>1&&d<GIFT_RULES.near);
  go(sim,E,3); assert.ok(!hasItem(p,'gun'),'not before the fight begins'); go(sim,NO_INPUT,400,() => sim.state.phase==='fight'); p.x=p.giftX; p.z=p.giftZ; assert.ok(isNearGift(p)); go(sim,E,2); assert.ok(hasItem(p,'gun')&&!p.giftWaiting); go(sim,NO_INPUT,1);
  m.x=p.x+4; m.z=p.z; m.restLeft=9; const before=m.health; sim.events.length=0; go(sim,FIRE,1); go(sim,NO_INPUT,20); assert.equal(sim.events.find(e => e.kind==='blast')?.hits,1); assert.equal(before-m.health,LEVEL_ENGINE_RULES.gun.damage); assert.ok(sim.loads(p,'gun')>9);
  const left=m.health; go(sim,NO_INPUT,1); go(sim,FIRE,1); go(sim,NO_INPUT,20); assert.equal(m.health,left,'still loading'); if (players>1) assert.equal(hasItem(sim.state.fighters[2],'gun'),false); });

test('without the gift nothing changes in a boss fight, whatever number comes for the map', () => {
  for (const B of BOSSES) { const a=fight(B), b=fight(B); for (let i=0;i<900;i++) { const o={ forward:1, attack:i%40<3, block:i%90>70 }; a.tick(packInput(o),NO_INPUT); b.tick(packInput({ ...o, map:i%3?1:6 }),NO_INPUT); } const plain=s => JSON.stringify(s.fighters.map(f => [f.x,f.z,f.health,f.posture,f.state,f.stateTime])); assert.equal(plain(a.state),plain(b.state)); } });

test('once taken it is there from the start of the next try', () => { const sim=fight(BOSSES[0]); all(sim,packInput({ map:GIFT_RULES.has })); assert.ok(hasItem(sim.state.fighters[0],'gun')&&!sim.state.fighters[0].giftWaiting); });

for (const L of PLAYABLE_LEVELS) test(`${L.name}: it lies in front of the player where they begin, stays after another fall, and one press takes it`, () => {
  const sim=new L.Sim({ seed:3 }); sim.begin([0],L.map); const tick=(a,n=1) => { for (let i=0;i<n;i++) sim.tick([a]); }; tick(NO_INPUT,5); tick(YES); assert.ok(sim.p.giftWaiting); const d=Math.hypot(sim.p.giftX-sim.p.x,sim.p.giftZ-sim.p.z); assert.ok(d>1&&d<GIFT_RULES.near,`${d}`);
  sim.p.health=0; sim.set(sim.p,'dead'); tick(NO_INPUT,400); assert.equal(sim.state.phase,'fight'); assert.ok(sim.p.giftWaiting&&!hasItem(sim.p,'gun'));
  tick(packInput({ forward:1, loose:true, yaw:Math.atan2(sim.p.giftX-sim.p.x,sim.p.giftZ-sim.p.z) }),8); assert.ok(isNearGift(sim.p)); sim.events.length=0; tick(E); assert.ok(hasItem(sim.p,'gun')); assert.ok(sim.events.some(e => e.kind==='found'&&e.boon)); assert.equal(sim.state.chestTimes[0],-1); });

test('in God mode the number still means Respawn', () => { const L=PLAYABLE_LEVELS[0], sim=new L.Sim({ seed:3, god:true }); sim.begin([0],L.map); sim.tick([YES]); assert.ok(!sim.p.giftWaiting); });

test('online a boss fight with the gift is accepted, and a broken one is not', () => {
  const host=fight(BOSSES[1],2); all(host,YES); const s=JSON.parse(JSON.stringify(host.state)), hears=x => { const B=new OnlineSession(fight(BOSSES[1],2),1,2,packInput({}),() => {},() => 0,2,1); B.receive({ t:'s', n:1, s:x },0); return B.sync; };
  assert.ok(s.fighters[0].giftWaiting); assert.equal(hears(s),s); const bad=copyState(s); delete bad.fighters[0].gunReadyAt; assert.ok(!hears(bad)); });
