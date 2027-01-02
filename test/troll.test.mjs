import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, packInput, NO_INPUT, FIGHT_RULES, ARENA_FLOORS, UNPARRYABLE_MOVES, WEAPON_STATS, warningStrength } from '../js/rules/sim.js';
import { MOBS, mobById } from '../js/engines/mobs.js';

import { SCOUT } from '../js/content/isle/scout/scout.js';
import { FLIGHT_ENDINGS } from '../js/engines/mob-abilities.js';
import { TrollSim, TROLL_KIT, SPEAR_FLIGHT, CHARGED_SPEAR_FLIGHT, holdsSpear } from '../js/content/canyon/troll/troll.js';
import { TROLL_MOVES as M, TROLL_CLIPS, THROW_TIMES, CHARGED_THROW_TIMES, BODY_SCALE, bossPose, bossBones, attackStretch, weaponLines } from '../js/content/canyon/troll/troll-moves.js';

import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();
const face=(d, opts={}) => { const map=opts.map||0, g=new TrollSim({ seed:5, ...opts }); g.begin([opts.w||0,0],map); while (g.state.phase==='count') g.tick(packInput({ map, weapon:opts.w||0 }),NO_INPUT); const [a,b]=g.state.fighters; b.restLeft=1e9; b.x=b.z=b.facing=0; a.x=0; a.z=d; a.facing=Math.PI; g.events.length=0; return g; };
const run=(g, k, press=() => ({})) => { const [a,b]=g.state.fighters; g.begins(b,a,k); b.spearAimAhead=0; for (let i=0;i<400&&(b.state==='attack'||g.state.pauseLeft>0);i++) g.tick(packInput(press(b.stateTime,b)),NO_INPUT); return g; };
const of=(g,k) => g.events.filter(e => e.kind===k&&e.by===0), flying=(t, b) => b.spearTime>=0&&b.spearEndTime<0;

test('troll: he can be chosen in practice, is a quarter taller than a player, and has the Scout’s health and one and a half times the damage of a Scout', () => {
  const m=mobById('troll'), f=face(3).state.fighters[1]; assert.equal(m.Sim,TrollSim); assert.equal(m.bot,false); assert.equal(MOBS.filter(x => x.id==='troll').length,1); assert.equal(BODY_SCALE,1.25);
  assert.equal(f.health,24); assert.equal(f.maxPosture,SCOUT.posture); assert.deepEqual(['stab','sweep','plunge'].map(k => M[k].hits[0].damage),SCOUT.damage.map(d => d*1.5)); });
test('troll: his fists never leave the spear, and it stays out of the ground except where he drives it in', () => { for (const [k,m] of [...Object.entries(M),...Object.entries(TROLL_CLIPS)]) for (let t=0;t<=m.total;t+=1/30) { const q=bossPose(m,t), B=bossBones(q); assert.ok(attackStretch(q)<.02,`${k} ${t}`); for (const b in B) assert.ok(B[b].at.every(Number.isFinite)); if (k!=='plunge'&&!(['javelin','heave'].includes(k)&&!holdsSpear({ state:'attack', move:k },t))) assert.ok(weaponLines(q).spear[1][1]>-.03,`${k} ${t}`); } });
test('troll: every blow of the combo hits near and far, can be blocked and parried, and follows the one before', () => {
  for (const k of ['stab','sweep','plunge']) { assert.ok(!UNPARRYABLE_MOVES.includes(k)); for (const d of [1,2,3]) assert.equal(of(run(face(d),k),'hit').length,1,`${k} at ${d}`); const at=M[k].hits[0].at;
    assert.equal(of(run(face(2),k,() => ({ block:true })),'block').length,1,k); const g=run(face(2),k,t => ({ block:t>at-.08&&t<at+.3 })); assert.equal(of(g,'parry').length,1,k); assert.equal(g.state.fighters[1].state,'stagger'); }
  assert.ok(TROLL_KIT.strings.some(o => o.moves.join()==='stab,sweep,plunge')); });
test('troll: a hit makes him give way, but doesn’t stop an attack', () => { const g=face(1.6), b=g.state.fighters[1]; g.resolve(0,'slash1'); assert.equal(b.state,'recoil'); const h=face(1.6), c=h.state.fighters[1]; h.begins(c,h.state.fighters[0],'stab'); h.resolve(0,'slash1'); assert.equal(c.state,'attack'); });
test('troll: a thrown spear hits from near and far, and can be blocked, parried and rolled through', () => {
  for (const d of [1.2,3.5,6,9]) { const g=run(face(d),'javelin'), [hit]=of(g,'hit'); assert.equal(of(g,'hit').length,1,`at ${d}`); assert.equal(hit.move,'javelin'); assert.equal(hit.damage,M.javelin.hits[0].damage); }
  let g=run(face(7),'javelin',() => ({ block:true })); assert.equal(of(g,'block').length,1); assert.equal(g.state.fighters[0].health,FIGHT_RULES.health);
  g=run(face(7),'javelin',(t,b) => ({ block:flying(t,b)&&b.spearTime>.2 })); assert.equal(of(g,'parry').length,1); assert.equal(g.state.fighters[1].posture,SCOUT.parried); assert.equal(g.state.fighters[1].spearEnding,FLIGHT_ENDINGS.parried);
  g=run(face(7),'javelin',(t,b) => ({ roll:flying(t,b)&&b.spearTime>.12, side:1 })); assert.equal(g.state.fighters[0].health,FIGHT_RULES.health); });
// "Throw - give the troll a charged throw that is a yellow attack"
test('troll: his charged throw is held longer, flashes yellow, hits twice as hard, goes through a block and can be parried or dodged late', () => {
  const m=WEAPON_STATS.trollspear.M.heave; assert.ok(m.yellow&&!m.red&&!WEAPON_STATS.trollspear.M.javelin.yellow); assert.ok(CHARGED_THROW_TIMES.out>THROW_TIMES.out+.5); assert.equal(M.heave.hits[0].damage,2*M.javelin.hits[0].damage);
  for (const d of [1.2,3.5,6,14]) { const g=run(face(d),'heave'), hits=of(g,'hit'); assert.equal(hits.length,1,`at ${d}`); assert.equal(hits[0].move,'heave'); assert.equal(hits[0].damage,M.heave.hits[0].damage); }
  let g=run(face(7),'heave',() => ({ block:true })); assert.equal(of(g,'hit').length,1); assert.equal(of(g,'block').length,0);
  g=run(face(7),'heave',(t,b) => ({ block:flying(t,b)&&b.spearTime>.1 })); assert.equal(of(g,'parry').length,1); assert.equal(of(g,'hit').length,0); assert.equal(g.state.fighters[1].spearEnding,FLIGHT_ENDINGS.parried);
  g=run(face(7),'heave',t => ({ roll:t>CHARGED_THROW_TIMES.out-.06, side:1 })); assert.equal(of(g,'hit').length,0);
  g=face(7); const [a,b]=g.state.fighters; g.begins(b,a,'heave'); b.stateTime=CHARGED_THROW_TIMES.out-.2; assert.ok(warningStrength(b,b.stateTime)>.5); b.stateTime=.4; assert.equal(warningStrength(b,b.stateTime),0); assert.ok(holdsSpear(b,CHARGED_THROW_TIMES.out-.01)&&!holdsSpear(b,CHARGED_THROW_TIMES.out+.01)&&holdsSpear(b,CHARGED_THROW_TIMES.next)); });
test('troll: an ordinary spear and a charged one keep their own speed, also while he already draws the next one', () => { const g=face(20), [a,b]=g.state.fighters; g.begins(b,a,'heave'); while (b.spearTime<0) g.tick(NO_INPUT,NO_INPUT); assert.equal(g.shot.flight,CHARGED_SPEAR_FLIGHT); a.x=6; g.begins(b,a,'javelin'); g.tick(NO_INPUT,NO_INPUT); assert.equal(g.shot.flight,CHARGED_SPEAR_FLIGHT); while (b.stateTime<THROW_TIMES.out+.02) g.tick(NO_INPUT,NO_INPUT); assert.equal(g.shot.flight,SPEAR_FLIGHT); });
test('troll: a spear that misses stands in the ground, can’t be picked up and is gone after a moment, and he has the next one at once', () => {
  const g=face(5), [a,b]=g.state.fighters; g.begins(b,a,'javelin'); b.spearAimAhead=0; while (b.spearTime<0) g.tick(NO_INPUT,NO_INPUT); a.x=4; assert.ok(!holdsSpear(b)); while (b.spearEndTime<0) g.tick(NO_INPUT,NO_INPUT); assert.equal(b.spearEnding,FLIGHT_ENDINGS.ground); assert.equal(a.health,FIGHT_RULES.health);
  a.x=b.spearX+Math.sin(b.spearAngle)*SPEAR_FLIGHT.speed*b.spearEndTime; a.z=b.spearZ+Math.cos(b.spearAngle)*SPEAR_FLIGHT.speed*b.spearEndTime; b.restLeft=1e9; let n=0; while (b.spearTime>=0) { g.tick(NO_INPUT,NO_INPUT); assert.notEqual(a.state,'pickup'); n++; } assert.ok(n<=SPEAR_FLIGHT.stays*60+2); assert.ok(a.armed); assert.ok(holdsSpear(b)); });
test('troll: his spears never leave the arena, on any map', () => { for (let map=0;map<ARENA_FLOORS.length;map++) { const g=face(4,{ map }), [a,b]=g.state.fighters; g.begins(b,a,'javelin'); b.spearAimAhead=0; while (b.spearTime<0) g.tick(packInput({ map }),NO_INPUT); a.x=-3; while (b.spearEndTime<0) g.tick(packInput({ map }),NO_INPUT); const far=SPEAR_FLIGHT.speed*b.spearEndTime; assert.ok(g.open(b.spearX+Math.sin(b.spearAngle)*far,b.spearZ+Math.cos(b.spearAngle)*far)>-.35,`map ${map}`); } });
test('troll: he never blocks or parries, throws again and again, and uses all his moves in the rounds of a duel', () => {
  const g=new TrollSim({ seed:3 }), used={}; g.begin([0,0],0); for (let i=0;i<60*90;i++) { const [a,b]=g.state.fighters; if (g.state.phase==='fight') { a.health=100; if (i%600===0) { a.x=-9; a.z=0; } } g.tick(NO_INPUT,NO_INPUT); assert.ok(!g.guarding(b)); assert.equal(b.enraged,false); for (const e of g.events.splice(0)) if (e.kind==='swing'&&e.by===1) used[e.move]=(used[e.move]||0)+1; } assert.deepEqual(Object.keys(used).sort(),['heave','javelin','plunge','skip','stab','sweep']); assert.ok(used.javelin>5);
  const h=new TrollSim({ seed:9 }); h.begin([0,0],0); for (let i=0;i<60*200&&h.state.phase!=='over';i++) h.tick(NO_INPUT,NO_INPUT); assert.deepEqual([...h.state.roundsWon],[0,FIGHT_RULES.wins]); });
test('troll: he walks without shaking the ground', () => assert.equal(TROLL_KIT.spec.quiet,true));
