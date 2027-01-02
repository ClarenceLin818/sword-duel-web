// Whom a mob goes for among several players (LEVEL_ENGINE_RULES.threat in js/engines/level-rules.js), asked for by Clarence after play testers found the mobs too easy to steer.
import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, packInput } from '../js/rules/sim.js';
import { LEVEL_ENGINE_RULES } from '../js/engines/level-rules.js'; import { IslandSim, seat } from '../js/content/isle/isle.js';
import { MOBS } from '../js/content/isle/isle-map.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();
const T=LEVEL_ENGINE_RULES.threat, MASTER=13, all=MOBS.map((_,k) => k+1).slice(0,13), idle=packInput({ loose:true }), go=(yaw, o={}) => packInput({ loose:true, yaw, ...o });
const game=(players=2, opts={}) => { const g=new IslandSim({ seed:4, players, ...opts }); g.begin(Array(players).fill(0)); return g; }, us=g => g.seats.map(i => g.s.f[i]);
const put=(f, x, z) => Object.assign(f,{ x, z, lx:x, lz:z }), beat=(g, ...ids) => { for (const i of ids) Object.assign(g.s.f[i],{ state:'dead', health:0, t:9, mood:'home' }); };
const run=(g, n, press=() => []) => { for (let i=0;i<n;i++) { const b=press(i); g.tick(g.seats.map((_,k) => b[k]===undefined?idle:b[k])); } return g; };
// Mob i alone on the level ground by the first campfire, looking along z, doing nothing by himself, and after the second player.
const one=(g, i=4, x=57) => { const m=g.s.f[i]; put(m,x,37); m.home=[x,37]; m.face=m.eyes=0; m.health=m.most=400; g.B[i-1].set.mode='idle'; g.wake(i-1,15); return m; };
const scene=(players=2) => { const g=game(players); beat(g,...all.filter(i => i!==4)); const m=one(g), [a,b]=us(g); put(a,58.2,37.2); a.face=-Math.PI/2; put(b,57,38.4); b.face=Math.PI; return { g, m, a, b }; }; // a at his side, b in front of him
const swing=(g, n=50) => run(g,n,i => [go(-Math.PI/2,{ attack:i<3 })]);

test('threat: one blow from another player no longer turns him, but a second one within two seconds does, once his swing is over', () => {
  const { g, m }=scene(); m.bides=1e9; swing(g); assert.equal(g.events.filter(e => e.kind==='hit'&&e.vs===0).length,1); assert.equal(m.hunts,15); assert.ok(m.heat0>0&&m.heat1===0);
  swing(g); assert.equal(g.events.filter(e => e.kind==='hit'&&e.vs===0).length,2); assert.equal(m.hunts,0); assert.ok(m.bides>g.s.now+T.hold-1.5,'and he stays with them for a while'); });
test('threat: two blows further apart than that count as one each', () => { const { g, m }=scene(); m.bides=1e9; swing(g); run(g,Math.ceil(T.twice*60)+10); swing(g); assert.equal(g.events.filter(e => e.kind==='hit'&&e.vs===0).length,2); assert.equal(m.hunts,15); });
test('threat: breaking his posture or a critical strike turns him at once', () => {
  { const { g, m }=scene(); m.bides=1e9; m.posture=g.full(m)-1; swing(g,30); assert.equal(m.hunts,0); }
  { const { g, m, a }=scene(); m.bides=1e9; put(a,57,35.9); a.face=0; run(g,50,i => [go(0,{ attack:i<3 })]); assert.ok(g.events.some(e => e.kind==='hit'&&e.move==='critical')); assert.equal(m.hunts,15,"not while it lasts"); run(g,150); assert.equal(m.hunts,0); } });
test('threat: whoever hurt him most lately is the one he goes for, but only after the time he stays with somebody, and what they did to him is forgotten', () => {
  const { g, m }=scene(); m.heat0=.6; m.bides=g.s.now+1; run(g,45); assert.equal(m.hunts,15); run(g,60); assert.equal(m.hunts,0); const till=m.bides; assert.ok(Math.abs(till-g.s.now-T.hold)<1.2);
  m.heat1=1; m.heat0=0; run(g,60); assert.equal(m.hunts,0,'he stays'); run(g,Math.ceil((till-g.s.now)*60)+40); assert.equal(m.hunts,15);
  const was=m.heat1; run(g,480); assert.ok(m.heat1<was*.45&&m.heat1>was*.3,`${was} ${m.heat1}`); run(g,3600); assert.equal(m.heat1,0); });
test('threat: the nearer of two who did nothing to him only takes over when they are much nearer', () => {
  { const { g, m, a, b }=scene(); m.bides=0; put(a,58.3,37); put(b,57,38.6); run(g,300); assert.equal(m.hunts,15); }
  { const { g, m, a, b }=scene(); m.bides=0; put(a,58.3,37); put(b,57,45.5); let n=0; for (;n<600&&m.hunts;n++) run(g,1); assert.equal(m.hunts,0); } });
test('threat: he takes an opening: somebody within reach who drinks, is staggered, or attacks another enemy with their back to him', () => {
  { const { g, m, a }=scene(); g.wake(3,15); g.turnTo(3,15); m.bides=0; a.health=20; run(g,40,i => [go(-Math.PI/2,{ item:+!i })]); assert.ok(a.sip>=0||a.healed||a.pots===2); assert.equal(m.hunts,0); }
  { const { g, m, a }=scene(); m.bides=0; g.set(a,'stagger'); run(g,35); assert.equal(m.hunts,0); }
  { const { g, m, a }=scene(); m.bides=0; a.mark=5; g.set(a,'attack',{ move:'slash1' }); a.face=Math.PI/2; run(g,2); assert.equal(m.hunts,0); }
  { const { g, m, a }=scene(); m.bides=0; put(a,57+T.reach+2,37); a.health=20; run(g,40,i => [go(-Math.PI/2,{ item:+!i })]); assert.equal(m.hunts,15,'not from out of reach'); } });
test('threat: a group spreads over the players instead of all going for the same one', () => {
  const g=game(); beat(g,...all.filter(i => ![4,5,6].includes(i))); const [a,b]=us(g), M=[4,5,6].map((i,n) => one(g,i,55.5+n*1.5)); put(a,56.2,39); put(b,57.8,39); a.face=b.face=Math.PI;
  assert.deepEqual(M.map(m => m.hunts),[15,15,15]); run(g,150); const on=i => M.filter(m => m.hunts===i).length; assert.ok(on(0)>=1&&on(15)>=1,`${on(0)} and ${on(15)}`); });
test('threat: he never changes his mind in the middle of a swing, and looks again as soon as it is over', () => {
  const { g, m }=scene(); m.heat0=1; m.bides=0; g.be(15); g.J[3].start(m,'slash1'); for (let i=0;i<200&&m.state==='attack';i++) { assert.equal(m.hunts,15); run(g,1); } assert.notEqual(m.state,'attack'); run(g,30); assert.equal(m.hunts,0); });
test('threat: with two who count the same he doesn’t stay with one for ever: what the one he is after has ahead fades, and chance turns him now and then but not all the time', () => {
  const { g, m, a, b }=scene(); put(a,58.4,37); put(b,57,38.4); m.bides=0; let turns=0, was=m.hunts; for (let i=0;i<60*120;i++) { run(g,1); if (m.hunts!==was) { turns++; was=m.hunts; } } assert.ok(turns>=3&&turns<=30,String(turns)); });
test('threat: the Depraved Scout has his own taste: he stays for a shorter time and changes his mind more', () => {
  const k=MOBS.findIndex(M => M.kind==='depraved'), g=game(); beat(g,...all.filter(i => i!==k+1)); const m=one(g,k+1); g.turnTo(k,0); assert.ok(Math.abs(m.bides-g.s.now-2)<1e-9); const s=one(game(),4); assert.ok(s.bides<=1+1e-9); });
test('threat: alone nothing of this happens', () => {
  const g=game(1); beat(g,...all.filter(i => i!==4)); const m=g.s.f[4], a=g.s.f[0]; put(m,57,37); m.home=[57,37]; m.face=m.eyes=0; m.health=m.most=400; g.B[3].set.mode='idle'; g.wake(3,0); put(a,58.2,37.2); run(g,100,i => [go(-Math.PI/2,{ attack:i<3 })]);
  assert.equal(m.hunts,0); assert.equal(m.heat0,0); });
test('threat: the big ones count who hurt them too, so that it weighs when they choose before a string', () => {
  const g=game(); beat(g,...all.slice(0,12)); const m=g.s.f[MASTER], [a,b]=us(g); m.face=0; put(a,m.x-.5,m.z+1.3); put(b,m.x+.5,m.z+1.3); g.wake(MASTER-1,0); g.be(15); const had=m.health; g.J[MASTER-1].resolve(0,'slash1'); g.be(0);
  assert.ok(m.health<had); assert.ok(m.heat1>0&&m.heat0===0); assert.equal(Math.abs(m.heat1-(had-m.health)/g.most(m))<1e-9,true);
  let n=0; for (let i=0;i<400;i++) { m.run=0; m.hunts=0; m.heat1=.5; a.face=b.face=Math.PI; g.pick(MASTER-1); if (m.hunts===15) n++; } assert.ok(n>215&&n<270,String(n)); }); // 1.5 to 1
