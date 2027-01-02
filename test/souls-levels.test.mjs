import test from 'node:test'; import assert from 'node:assert/strict';
import { Sim, loadWeapons, pack, copyState, RULES, STEP, ARMS, WEAPON_IDS, rate, warning, gleam, lead, tempo } from '../js/rules/sim.js';
import { pace } from '../js/engines/boss.js';
import { ISLAND } from '../js/engines/level-rules.js'; import { IslandSim } from '../js/content/isle/isle.js';
import { ranked } from '../js/definitions/numbers.js'; import { LEVELS, STATS, outfit, points, level, price, buy, refuses, harder } from '../js/definitions/souls-levels.js';
import { MOBS, SPAWN, at } from '../js/content/isle/isle-map.js'; import { CanyonSim } from '../js/content/canyon/canyon.js'; import { KingdomSim } from '../js/content/kingdom/kingdom.js'; import { CastleSim } from '../js/content/castle/castle.js'; import { LAND as ORCS } from '../js/content/canyon/canyon-map.js'; import { LAND as ROAD } from '../js/content/kingdom/kingdom-map.js'; import { MOBS as CASTLE_MOBS } from '../js/content/castle/castle-map.js';
import { needAll } from '../js/definitions/catalog.js'; await needAll();
import { has, count } from '../js/definitions/items.js';
const COSTS=LEVELS.costs, LISTS=()=>[[IslandSim,MOBS],[CanyonSim,ORCS.MOBS],[KingdomSim,ROAD.MOBS],[CastleSim,CASTLE_MOBS]];
loadWeapons();
const game=(opts={}, w=0) => { const g=new IslandSim({ seed:4, ...opts }); g.begin(Array(opts.players||1).fill(w)); return g; }, press=(o={}) => pack({ loose:true, yaw:0, ...o });
const kinds=(g, k) => g.events.filter(e => e.kind===k), learn=(p, ...n) => { STATS.forEach((s,i) => p[s.field]=n[i]||0); return outfit(p,{ ...p }); }, BUY={ health:2, posture:3, damage:4, speed:5 };
const quiet=g => { for (let i=1;i<14;i++) Object.assign(g.s.f[i],{ state:'dead', health:0, t:9, mood:'home' }); return g; }; // nobody left on the way, without anybody being paid for it
const put=(p, x, z) => Object.assign(p,{ x, z, lx:x, lz:z });
const facing=(g, i, d=1.6) => { const m=g.s.f[i], p=g.p; for (let n=1;n<14;n++) if (n!==i) Object.assign(g.s.f[n],{ state:'dead', health:0, t:9, mood:'home' }); put(p,m.x+Math.sin(m.face)*d,m.z+Math.cos(m.face)*d); p.face=m.face+Math.PI; return m; };

test('levels: the price goes by the levels already bought, whichever stat they went to', () => {
  const p=outfit({}); assert.equal(level(p),1); assert.equal(price(p,COSTS),45); p.souls=90; assert.ok(buy(p,STATS[0],COSTS)); assert.equal(price(p,COSTS),55); assert.equal(refuses(p,COSTS),'poor'); assert.ok(!buy(p,STATS[3],COSTS)); p.souls+=10; assert.ok(buy(p,STATS[3],COSTS)); assert.equal(p.souls,0); assert.equal(level(p),3); });
test('levels: there is no limit, Souls alone decide how often one levels up, also after falling, each player for themselves', () => {
  for (const [Sim,list] of LISTS()) { const g=new Sim({ seed:4, players:2 }); g.begin([0,0]); for (let i=1;i<list.length;i++) Object.assign(g.s.f[i],{ state:'dead', health:0, t:9, mood:'home' });
    const all=n => g.seats.map(i => i===g.seats[0]?press({ map:n }):press());
    const me=() => g.s.f[g.seats[0]], up=() => STATS.reduce((n,s) => n+points(me(),s),0); me().souls=1e6; for (let k=0;k<12;k++) { g.tick(all(2+k%4)); g.tick(all(0)); } assert.equal(up(),12);
    const was=me(); was.health=0; g.set(was,'dead'); for (let i=0;i<60*8&&me()===was;i++) g.tick(all(0)); assert.notEqual(me(),was); for (let k=0;k<8;k++) { g.tick(all(2+k%4)); g.tick(all(0)); } assert.equal(up(),20);
    const other=g.s.f[g.seats[1]]; assert.equal(STATS.reduce((n,s) => n+points(other,s),0),0); assert.equal(refuses(other,g.costs),'poor'); } });
test('levels: a Run gives about six levels on every map, the first tier is enough for more than three before the boss, and each level costs more than the one before by the same step', () => {
  const p=outfit({}); let n=0; for (const [tier,list] of [[1,ORCS.MOBS],[2,ROAD.MOBS],[3,CASTLE_MOBS]]) { let got=0; for (const m of list) { if (m===list.at(-1)&&tier===1) assert.ok(got>=3); p.souls+=ranked(m.kind,tier).souls; while (buy(p,STATS[n%4],COSTS)) { n++; got++; } } assert.ok(got>=5&&got<=8,`${got} on tier ${tier}`); }
  const q=outfit({}); q.souls=1e6; for (let k=0;k<10;k++) { assert.equal(price(q,COSTS),COSTS.first+k*COSTS.more); assert.ok(buy(q,STATS[k%4],COSTS)); } assert.ok(COSTS.more>0); });
test('levels: whoever is beaten pays once, and everyone in the game gets all of it', () => {
  for (const players of [1,3]) { const g=game({ players }), m=facing(g,1); m.health=1; g.J[0].resolve(0,'slash1'); assert.equal(m.state,'dead'); for (let i=0;i<30;i++) g.tick(g.seats.map(() => press())); for (const i of g.crew) assert.equal(g.s.f[i].souls,5); assert.equal(kinds(g,'souls').length,players); } });
test('levels: a point is bought with a button, once for each press, and only while nobody is after the player', () => {
  const g=quiet(game()), p=g.p; p.souls=2000; for (let i=0;i<20;i++) g.tick([press({ map:BUY.health })]); assert.equal(p.upHealth,1); assert.equal(p.souls,1955); assert.equal(p.most,125); assert.equal(p.health,125);
  g.tick([press()]); g.tick([press({ map:BUY.speed })]); assert.equal(p.upHealth,1); assert.equal(p.upSpeed,1); assert.ok(!kinds(g,'click').length&&!has(g.p,'gun'));
  const h=game(), m=facing(h,1); h.p.souls=1000; h.wake(0); h.tick([press({ map:BUY.damage })]); assert.ok(h.chased); assert.equal(h.p.upDamage,0); assert.equal(h.p.souls,1000); });
test('levels: more health and posture, a pot heals half of it, and the shotgun button does not buy', () => {
  const g=quiet(game()), p=learn(g.p,2,2); assert.equal(p.health,150); p.health=20; g.tick([press({ item:1 })]); for (let i=0;i<80;i++) g.tick([press()]); assert.equal(p.health,95); g.tick([press({ tool:1 })]); assert.equal(level(p),5);
  const h=game(), m=facing(h,1), q=learn(h.p,0,2); q.posture=120; q.calmAt=h.s.now+9; h.J[0].resolve(1,'slash1'); assert.notEqual(q.state,'stagger'); q.posture=145; q.state='free'; h.J[0].resolve(1,'slash1'); assert.equal(q.state,'stagger'); });
test('levels: a new level fills the health, whichever stat it goes to, for the one who buys it, and spares a pot on its way to the mouth', () => {
  for (const [id,map] of Object.entries(BUY)) { const g=quiet(game({ players:2 })), [a,b]=g.seats.map(i => g.s.f[i]); a.souls=1000; a.health=b.health=30; g.tick([press({ map }),press()]); assert.equal(a.health,id==='health'?125:100); assert.equal(b.health,30); }
  const g=quiet(game()), p=g.p; p.souls=40; p.health=30; g.tick([press({ map:BUY.speed })]); assert.equal(p.health,30); // too few Souls
  p.souls=1000; const pots=count(p,'pot'); g.tick([press({ item:1 })]); for (let i=0;i<10;i++) g.tick([press()]); assert.ok(p.sip>0); g.tick([press({ map:BUY.speed })]); for (let i=0;i<90;i++) g.tick([press()]); assert.deepEqual([p.health,count(p,'pot'),p.sip<0],[100,pots,true]); assert.equal(kinds(g,'healed').length,0); assert.equal(kinds(g,'dry').length,0); });
test('levels: damage goes up for every blow of the weapon, also against giants, but not for fists and the shotgun', () => {
  const hit=(i, n, move) => { const g=game(), m=facing(g,i), p=learn(g.p,0,0,n), was=m.health; m.health=was+1000; if (move==='shotgun') g.blasting=true; g.J[i-1].resolve(0,move); return was+1000-m.health; };
  for (const [i,move] of [[1,'slash1'],[1,'thrust'],[13,'slash1'],[13,'critical'],[1,'jumpAttack']]) { const a=hit(i,0,move), b=hit(i,2,move); assert.ok(Math.abs(b-a*1.3)<.06,`${move} on ${i}: ${a}, ${b}`); assert.ok(hit(i,1,move)>a); }
  for (const move of ['punchR','shotgun']) assert.equal(hit(1,5,move),hit(1,0,move)); });
test('levels: a faster attack lands sooner and goes as far, in every weapon', () => {
  for (const w of [0,1,2]) { const go=n => { const g=quiet(game({},w)), p=learn(g.p,0,0,0,n), z=p.z, x=p.x; let t=0; g.tick([press({ yaw:Math.PI/2, attack:true })]); while (p.state==='attack'&&t++<400) g.tick([press({ yaw:Math.PI/2 })]); return [t,Math.hypot(p.x-x,p.z-z)]; }, [a,far]=go(0), [b,far2]=go(2); assert.ok(Math.abs(a/b-1.16)<.04,`${WEAPON_IDS[w]}: ${a} ticks, then ${b}`); assert.ok(Math.abs(far-far2)<.05,`${far} and ${far2}`); } });
test('levels: with seven levels in attack speed, more than any level of the game pays for, every attack of every weapon still lands', () => {
  for (const w of [0,1,2]) for (const move of ['slash1','slash2','slash3','thrust','sprintAttack','dashAttack','rollAttack','spinAttack']) { const lands=n => { const g=new Sim({ seed:4 }); g.begin([w,w],0); g.s.phase='fight'; const [p,foe]=g.s.f; learn(p,0,0,0,n); put(p,0,0); put(foe,1.4,0); p.face=Math.PI/2; foe.face=-Math.PI/2; foe.health=1e4; if (move==='dashAttack'||move==='rollAttack') Object.assign(p,{ state:move.slice(0,4), t:.2, heading:p.face }); g.start(p,move); let seen=0; for (let i=0;i<400&&p.state==='attack';i++) { g.tick([pack({}),pack({})]); seen+=g.events.filter(e => e.kind==='hit'&&e.by===1).length; g.events.length=0; } return seen; };
    assert.ok(lands(0)>0,`${WEAPON_IDS[w]} ${move} at normal speed`); assert.equal(lands(7),lands(0),`${WEAPON_IDS[w]} ${move}`); } });
test('levels: holding for the charged attack takes as long as before, and the yellow warning is as long', () => {
  for (const n of [0,2]) { const g=quiet(game()), p=learn(g.p,0,0,0,n); for (let i=0;i<20&&p.move!=='thrust';i++) g.tick([press({ attack:true })]); assert.equal(p.move,'thrust'); const c=kinds(g,'charge')[0].tick-kinds(g,'swing')[0].tick; assert.ok(Math.abs(c-9)<=1,`${c} ticks`);
    const t=g.p.t, due=lead(ARMS[p.w].M.thrust,tempo(p)).begins; let on=0; for (let i=0;i<200&&p.state==='attack';i++) { g.tick([press({ attack:true })]); if (gleam(p,p.t)>0&&p.t<ARMS[p.w].M.thrust.hit) on++; } assert.ok(Math.abs(on/60-due)<.03,`${on/60} s`); } });
test('levels: jump attacks, throws, fists and critical strikes keep their time', () => { const f={ fast:1.15, state:'attack' }; for (const m of ['jumpAttack','throw','punchR','critical','shotgun']) assert.equal(rate(f,m),1); for (const m of ['slash1','slash3','thrust','charge2','sprintAttack','dashAttack','rollAttack']) { assert.equal(rate(f,m),1.15); assert.equal(pace({ ...f, move:m }),1.15); } assert.equal(rate({ state:'attack' },'slash1'),1); });
test('levels: falling costs nothing, neither Souls nor levels, however often', () => {
  for (const players of [1,2]) { const g=quiet(game({ players })), all=() => g.tick(g.seats.map(() => press())); learn(g.p,2); g.p.souls=300;
    for (let n=0;n<2;n++) { const was=g.p; was.health=0; g.set(was,'dead'); for (let i=0;i<60*8&&g.p===was;i++) { all(); assert.equal(g.p.souls,300); } assert.notEqual(g.p,was); assert.deepEqual([g.p.souls,g.p.upHealth,g.p.health],[300,2,150]); } } });
test('levels: a new game starts without them, and a friend’s levels are their own', () => { const g=game({ players:2 }); learn(g.s.f[15],2); assert.equal(g.s.f[0].most,100); assert.equal(g.s.f[15].most,150); g.match([0,0].map(() => ({ weapon:0 }))); assert.equal(g.s.f[15].most,100); });
test('levels: wound back and played again, everything comes out the same', () => {
  const g=quiet(game()), at0=p => [p.souls,p.upHealth,p.upSpeed,p.x,p.z,p.t,p.state].join(); g.p.souls=2000; const said=i => [press({ map:i%7===3?BUY.speed:i%11===4?BUY.health:0, attack:i%30<3, forward:1, yaw:1 })]; for (let i=0;i<50;i++) g.tick(said(i)); const kept=copyState(g.s); for (let i=50;i<200;i++) g.tick(said(i)); const once=at0(g.p); g.s=kept; for (let i=50;i<200;i++) g.tick(said(i)); assert.equal(at0(g.p),once); });
test('levels: duels, practice and the boss fights know nothing of them', () => { for (const id of WEAPON_IDS) { const m=ARMS[id].M.slash1; assert.equal(harder({},m,'slash1'),m); } });
