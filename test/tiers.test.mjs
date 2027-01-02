// The tiers of the maps: how many hits and parries every enemy takes, what they are worth and how hard they strike, on every map, in the level's own game.
import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons } from '../js/rules/sim.js'; import { NUMBERS, TYPES, TIERS, COMPANY, ranked } from '../js/definitions/numbers.js'; import { STATS } from '../js/definitions/souls-levels.js'; import { BigToastSim } from '../js/content/isle/big-toast/big-toast.js';
import { IslandSim } from '../js/content/isle/isle.js'; import { CanyonSim } from '../js/content/canyon/canyon.js'; import { KingdomSim } from '../js/content/kingdom/kingdom.js'; import { CastleSim } from '../js/content/castle/castle.js';
import { MOBS as ISLE } from '../js/content/isle/isle-map.js'; import { LAND as ORCS } from '../js/content/canyon/canyon-map.js'; import { LAND as ROAD } from '../js/content/kingdom/kingdom-map.js'; import { MOBS as CASTLE } from '../js/content/castle/castle-map.js';
import { needAll } from '../js/definitions/catalog.js'; await needAll();
loadWeapons();
const MAPS=[[IslandSim,ISLE],[CanyonSim,ORCS.MOBS],[KingdomSim,ROAD.MOBS],[CastleSim,CASTLE]], COMBO=['slash1','slash2','slash3'];
const each=fn => MAPS.forEach(([Sim,mobs],tier) => mobs.forEach((m,k) => { if (mobs.findIndex(o => o.kind===m.kind)===k) fn(Sim,m,k,tier); }));
const game=(Sim, weapon=0) => { const g=new Sim({ seed:3 }); g.begin([weapon]); return g; };
const strike=(g, k, n, move=COMBO[n%3]) => { const p=g.p; p.state='attack'; p.move=move; p.landed=false; g.s.freeze=0; g.J[k].s.freeze=0; return g.J[k].resolve(0,move); };
const near=(g, k) => { const m=g.s.f[k+1], p=g.p; Object.assign(p,{ x:m.x, z:m.z+1.2, foe:k+1, mark:k+1, state:'free' }); p.lx=p.x; p.lz=p.z; m.hunts=0; m.block=false; return m; };
// How many hits of the sword's combo it takes. force: how many damage levels the player has.
const count=(Sim, k, force=0) => { const g=game(Sim), m=near(g,k); if (force) g.p.force=1+STATS.find(s => s.id==='damage').gives*force; let n=0; while (m.health>0&&n<200) { m.posture=0; m.state='free'; m.window=-1; strike(g,k,n++); } return n; };

test('tiers: health and Souls grow by about one and a half from tier 1 on, parries are the same, and damage grows by 1.3', () => {
  for (const [id,T] of Object.entries(TYPES)) for (const t of [2,3]) for (const k of ['hits','souls']) { const r=T[k][t]/T[k][1]; assert.ok(Math.abs(r/1.5**(t-1)-1)<.27,`${id} ${k} ${t}: ${r}`); }
  assert.deepEqual(TIERS.damage,[1,1,1.3,1.69]); });
test('tiers: with the sword every enemy takes exactly as many basic hits as the table says, on every map', () => { const wrong=[]; each((Sim,m,k,tier) => { const n=count(Sim,k), want=TYPES[NUMBERS[m.kind].type].hits[tier]; if (n!==want) wrong.push(`${m.kind} ${n}, not ${want}`); }); assert.deepEqual(wrong,[]); });
test('tiers: a damage level counts against everybody, also where every basic hit takes the same', () => { each((Sim,m,k,tier) => { const a=count(Sim,k), b=count(Sim,k,2); if (a>4) assert.ok(b<a,`${m.kind}: ${a}, ${b}`); }); });
test('tiers: hits alone never break the posture of a mob before they beat him, with any weapon', () => { each((Sim,m,k,tier) => { if (!NUMBERS[m.kind].basic) return; for (const w of [0,1,2]) { const g=game(Sim,w), f=near(g,k); for (let n=0;f.health>0&&n<200;n++) { f.window=-1; strike(g,k,n); if (f.health>0) assert.notEqual(f.state,'stagger',`${m.kind} ${w} ${n}`); } } }); });
test('tiers: as many parries as his type says break an enemy, and one less does not, also with a second and a half between them', () => { each((Sim,m,k,tier) => { const N=NUMBERS[m.kind], g=game(Sim), f=near(g,k), want={ samurai:2, scoutmaster:3, toast:5 }[m.kind]||TYPES[N.type].parries, toll=N.parried; assert.ok(toll*(want-1)<f.brim,`${m.kind} breaks too early`); assert.ok(toll*want>=f.brim,`${m.kind} breaks too late`); }); });
test('tiers: everybody hits as much harder as their map says', () => { each((Sim,m,k,tier) => { const g=game(Sim), f=near(g,k), J=g.J[k], move=f.giant||J.kit?Object.keys(J.kit?.M||NUMBERS[m.kind].blows||{ slash1:1 })[0]:'slash1', own=Object.getPrototypeOf(J).blow.call(J,f,move).damage; assert.equal(J.blow(f,move).damage,Math.round(own*TIERS.damage[tier]),`${m.kind} ${move}`); }); });
test('tiers: the Peasant is weaker than the Samurai in every way', () => { const [p,s]=['peasant','samurai'].map(id => ranked(id,3)), [P,S]=[NUMBERS.peasant,NUMBERS.samurai]; assert.ok(P.health*p.health<S.health*s.health); assert.ok(P.posture<S.posture); assert.ok(p.souls<s.souls); assert.ok(P.damage.every((d,i) => d<S.damage[i])); });

// ---------- with friends ----------
const many=(Sim, players) => { const g=new Sim({ seed:3, players }); g.begin(Array(players).fill(0)); return g; };
test('company: every enemy has twice, three and four times the health and hits 1.25 times as hard for each further player, and takes it back when somebody leaves', () => {
  assert.deepEqual([COMPANY.health,COMPANY.damage],[[1,2,3,4],1.25]);
  for (const [tier,[Sim,mobs]] of MAPS.entries()) { const one=many(Sim,1); for (const n of [2,3,4]) { const g=many(Sim,n); mobs.forEach((m,k) => { const a=one.s.f[k+1], b=g.s.f[k+1]; assert.ok(Math.abs(b.most-a.most*n)<=n,`${m.kind} ${n}: ${a.most}, ${b.most}`); assert.equal(b.health,b.most); assert.equal(b.brim,NUMBERS[m.kind].brims?NUMBERS[m.kind].brims[n-1]:a.brim,m.kind); });
    const J=g.J[0], f=g.s.f[1], move=J.kit?Object.keys(J.kit.M)[0]:'slash1', own=Object.getPrototypeOf(J).blow.call(J,f,move).damage; assert.equal(J.blow(f,move).damage,Math.round(own*TIERS.damage[tier]*1.25**(n-1)));
    g.s.f[2].health=g.s.f[2].most/2; g.quit(g.seats[n-1]); const h=many(Sim,n-1); mobs.forEach((m,k) => { assert.equal(g.s.f[k+1].most,h.s.f[k+1].most); assert.equal(g.s.f[k+1].brim,h.s.f[k+1].brim); }); assert.ok(Math.abs(g.s.f[2].health/g.s.f[2].most-.5)<.02); assert.equal(J.blow(f,move).damage,Math.round(own*TIERS.damage[tier]*1.25**(n-2))); } } });
test('company: a boss and a mini-boss take one parry more for each further player, and the mobs as many as ever', () => {
  const want={ toast:[5,6,7,8], chop:[6,7,8,9], bright:[6,7,8,9], shogun:[6,7,8,9], scoutmaster:[3,4,5,6], grandwizard:[4,5,6,7], witch:[4,5,6,7], chieftain:[4,5,6,7] };
  for (const id in NUMBERS) { const N=NUMBERS[id]; if (!want[id]) assert.equal(N.brims,undefined,id); else assert.deepEqual(N.brims.map(b => Math.ceil(b/N.parried)),want[id],id); } });
test('company: hits alone never break a mob with friends either', () => { each((Sim,m,k) => { if (!NUMBERS[m.kind].basic||NUMBERS[m.kind].brims) return; for (const n of [2,4]) { const g=many(Sim,n), f=near(g,k); for (let i=0;f.health>0&&i<400;i++) { f.window=-1; strike(g,k,i); if (f.health>f.most*.2) assert.notEqual(f.state,'stagger',`${m.kind} ${n} ${i}`); } } }); });
test('company: in Fight the Boss he hits as much harder too, for as many as are left', () => { for (const n of [1,2,4]) { const g=new BigToastSim({ seed:2, players:n, pair:n>1 }); g.begin(Array(n).fill(0)); const f=g.s.f[1], own=NUMBERS.toast.blows.smash[0]; assert.equal(f.most,NUMBERS.toast.size[0][0]*n); assert.equal(g.blow(f,'smash').damage,Math.round(own*1.25**(n-1))); if (n>1) { g.quit(n); assert.equal(g.blow(f,'smash').damage,Math.round(own*1.25**(n-2))); } } });
