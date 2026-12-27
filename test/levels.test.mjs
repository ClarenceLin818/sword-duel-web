import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons, pack, copyState, RULES, STEP, ARMS, WEAPON_IDS, rate, warning } from '../js/sim.js';
import { pace } from '../js/boss.js';
import { IslandSim, ISLAND } from '../js/island.js';
import { LEVELS, STATS, outfit, points, level, price, buy, refuses, harder, finds, falls } from '../js/levels.js';
import { MOBS, SPAWN, at } from '../js/island-map.js';
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const game=(opts={}, w=0) => { const g=new IslandSim({ seed:4, ...opts }); g.begin(Array(opts.players||1).fill(w)); return g; }, press=(o={}) => pack({ loose:true, yaw:0, ...o });
const kinds=(g, k) => g.events.filter(e => e.kind===k), learn=(p, ...n) => { STATS.forEach((s,i) => p[s.field]=n[i]||0); return outfit(p,{ ...p }); }, BUY={ health:2, posture:3, damage:4, speed:5 };
const quiet=g => { for (let i=1;i<14;i++) Object.assign(g.s.f[i],{ state:'dead', health:0, t:9, mood:'home' }); return g; }; // nobody left on the way, without anybody being paid for it
const put=(p, x, z) => Object.assign(p,{ x, z, lx:x, lz:z });
const facing=(g, i, d=1.6) => { const m=g.s.f[i], p=g.p; for (let n=1;n<14;n++) if (n!==i) Object.assign(g.s.f[n],{ state:'dead', health:0, t:9, mood:'home' }); put(p,m.x+Math.sin(m.face)*d,m.z+Math.cos(m.face)*d); p.face=m.face+Math.PI; return m; };

test('levels: the price goes by the levels already bought, whichever stat they went to', () => {
  const p=outfit({}); assert.equal(level(p),1); assert.equal(price(p),200); p.merit=450; assert.ok(buy(p,STATS[0])); assert.equal(price(p),250); assert.ok(buy(p,STATS[3])); assert.equal(p.merit,0); assert.equal(level(p),3); assert.equal(refuses(p,STATS[1]),'poor'); assert.ok(!buy(p,STATS[1]));
  p.merit=1e6; for (let i=0;i<9;i++) buy(p,STATS[2]); assert.equal(points(p,STATS[2]),5); assert.equal(refuses(p,STATS[2]),'full'); assert.equal(level(p),8); });
test('levels: the way to Big Toast pays for seven levels', () => { let all=0; for (const m of MOBS) if (m.kind!=='toast') all+=LEVELS.earns[m.kind]; assert.equal(all,2700); const p=outfit({}); p.merit=all; let n=0; while (STATS.some(s => buy(p,s))) n++; assert.equal(n,7); assert.ok(LEVELS.earns.toast>0); });
test('levels: whoever is beaten pays once, and everyone in the game gets all of it', () => {
  for (const players of [1,3]) { const g=game({ players }), m=facing(g,1); m.health=1; g.J[0].resolve(0,'slash1'); assert.equal(m.state,'dead'); for (let i=0;i<30;i++) g.tick(g.seats.map(() => press())); for (const i of g.crew) assert.equal(g.s.f[i].merit,100); assert.equal(kinds(g,'merit').length,players); } });
test('levels: a point is bought with a button, once for each press, and only while nobody is after the player', () => {
  const g=quiet(game()), p=g.p; p.merit=1000; for (let i=0;i<20;i++) g.tick([press({ map:BUY.health })]); assert.equal(p.upHealth,1); assert.equal(p.merit,800); assert.equal(p.most,110); assert.equal(p.health,110);
  g.tick([press()]); g.tick([press({ map:BUY.health })]); g.tick([press({ map:BUY.speed })]); assert.equal(p.upHealth,2); assert.equal(p.upSpeed,1); assert.ok(!kinds(g,'click').length&&!g.p.gun);
  const h=game(), m=facing(h,1); h.p.merit=1000; h.wake(0); h.tick([press({ map:BUY.damage })]); assert.ok(h.chased); assert.equal(h.p.upDamage,0); assert.equal(h.p.merit,1000); });
test('levels: more health and posture, a pot heals half of it, and the shotgun button does not buy', () => {
  const g=quiet(game()), p=learn(g.p,5,5); assert.equal(p.health,150); p.health=20; g.tick([press({ rematch:true })]); for (let i=0;i<80;i++) g.tick([press()]); assert.equal(p.health,95); g.tick([press({ map:1 })]); assert.equal(level(p),11);
  const h=game(), m=facing(h,1), q=learn(h.p,0,5); q.posture=120; q.calmAt=h.s.now+9; h.J[0].resolve(1,'slash1'); assert.notEqual(q.state,'stagger'); q.posture=145; q.state='free'; h.J[0].resolve(1,'slash1'); assert.equal(q.state,'stagger'); });
test('levels: damage goes up for every blow of the weapon, also against giants, but not for fists and the shotgun', () => {
  const hit=(i, n, move) => { const g=game(), m=facing(g,i), p=learn(g.p,0,0,n), was=m.health; m.health=was+1000; if (move==='shotgun') g.blasting=true; g.J[i-1].resolve(0,move); return was+1000-m.health; };
  for (const [i,move] of [[1,'slash1'],[1,'thrust'],[13,'slash1'],[13,'critical'],[1,'jumpAttack']]) { const a=hit(i,0,move), b=hit(i,5,move); assert.ok(Math.abs(b-a*1.3)<.06,`${move} on ${i}: ${a}, ${b}`); assert.ok(hit(i,1,move)>a); }
  for (const move of ['punchR','shotgun']) assert.equal(hit(1,5,move),hit(1,0,move)); });
test('levels: a faster attack lands sooner and goes as far, in every weapon', () => {
  for (const w of [0,1,2]) { const go=n => { const g=quiet(game({},w)), p=learn(g.p,0,0,0,n), z=p.z, x=p.x; let t=0; g.tick([press({ yaw:Math.PI/2, attack:true })]); while (p.state==='attack'&&t++<400) g.tick([press({ yaw:Math.PI/2 })]); return [t,Math.hypot(p.x-x,p.z-z)]; }, [a,far]=go(0), [b,far2]=go(5); assert.ok(Math.abs(a/b-1.15)<.04,`${WEAPON_IDS[w]}: ${a} ticks, then ${b}`); assert.ok(Math.abs(far-far2)<.05,`${far} and ${far2}`); } });
test('levels: holding for the charged attack takes as long as before, and the red flash warns as long', () => {
  for (const n of [0,5]) { const g=quiet(game()), p=learn(g.p,0,0,0,n); for (let i=0;i<20&&p.move!=='thrust';i++) g.tick([press({ attack:true })]); assert.equal(p.move,'thrust'); const c=kinds(g,'charge')[0].tick-kinds(g,'swing')[0].tick; assert.ok(Math.abs(c-9)<=1,`${c} ticks`);
    const t=g.p.t; let on=0; for (let i=0;i<200&&p.state==='attack';i++) { g.tick([press({ attack:true })]); if (warning(p,p.t)>0) on++; } assert.ok(Math.abs(on/60-.3)<.03,`${on/60} s`); } });
test('levels: jump attacks, throws, fists and critical strikes keep their time', () => { const f={ fast:1.15, state:'attack' }; for (const m of ['jumpAttack','throw','punchR','critical','shotgun']) assert.equal(rate(f,m),1); for (const m of ['slash1','slash3','thrust','charge2','sprintAttack','dashAttack','rollAttack']) { assert.equal(rate(f,m),1.15); assert.equal(pace({ ...f, move:m }),1.15); } assert.equal(rate({ state:'attack' },'slash1'),1); });
test('levels: falling drops what is not spent, touching it gives it back, and falling again first destroys it', () => {
  const g=quiet(game()), p0=g.p; learn(p0,2); put(p0,p0.x+6,p0.z); p0.merit=300; const [x,z]=[p0.x,p0.z]; p0.health=0; g.set(p0,'dead'); for (let i=0;i<60*8&&g.p===p0;i++) g.tick([press()]);
  const p=g.p; assert.notEqual(p,p0); assert.deepEqual([p.merit,p.pile,p.upHealth,p.health],[0,300,2,120]); assert.ok(Math.hypot(p.pileX-x,p.pileZ-z)<.5); assert.equal(kinds(g,'dropped').length,1); put(p,p.pileX+1,p.pileZ); g.tick([press()]); assert.deepEqual([p.merit,p.pile],[300,0]); assert.equal(kinds(g,'regained')[0].amount,300);
  p.merit=0; p.pile=300; p.pileX=x+50; falls(p); assert.equal(p.pile,0); });
test('levels: the other rules for falling can be switched on', () => { const was=LEVELS.dying; try { for (const [how,left] of [['half',150],['keep',301]]) { LEVELS.dying=how; const p=outfit({}); p.merit=301; falls(p); assert.deepEqual([p.merit,p.pile],[left,0]); } } finally { LEVELS.dying=was; } });
test('levels: a new game starts without them, and a friend’s levels are their own', () => { const g=game({ players:2 }); learn(g.s.f[15],3); assert.equal(g.s.f[0].most,100); assert.equal(g.s.f[15].most,130); g.match([0,0].map(() => ({ weapon:0 }))); assert.equal(g.s.f[15].most,100); });
test('levels: wound back and played again, everything comes out the same', () => {
  const g=quiet(game()), at0=p => [p.merit,p.upHealth,p.upSpeed,p.x,p.z,p.t,p.state].join(); g.p.merit=2000; const said=i => [press({ map:i%7===3?BUY.speed:i%11===4?BUY.health:0, attack:i%30<3, forward:1, yaw:1 })]; for (let i=0;i<50;i++) g.tick(said(i)); const kept=copyState(g.s); for (let i=50;i<200;i++) g.tick(said(i)); const once=at0(g.p); g.s=kept; for (let i=50;i<200;i++) g.tick(said(i)); assert.equal(at0(g.p),once); });
test('levels: duels, practice and the boss fights know nothing of them', () => { for (const id of WEAPON_IDS) { const m=ARMS[id].M.slash1; assert.equal(harder({},m,'slash1'),m); } });
