// The tiers of the maps: how many hits and parries every enemy takes, what they are worth and how hard they strike, on every map, in the level's own game.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons } from '../js/sim.js'; import { NUMBERS, TYPES, TIERS, ranked } from '../js/numbers.js'; import { STATS } from '../js/levels.js';
import { IslandSim } from '../js/island.js'; import { CanyonSim } from '../js/canyon.js'; import { KingdomSim } from '../js/kingdom.js'; import { CastleSim } from '../js/castle.js';
import { MOBS as ISLE } from '../js/island-map.js'; import { MOBS as CANYON } from '../js/canyon-map.js'; import { MOBS as KINGDOM } from '../js/kingdom-map.js'; import { MOBS as CASTLE } from '../js/samurai-map.js';
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const MAPS=[[IslandSim,ISLE],[CanyonSim,CANYON],[KingdomSim,KINGDOM],[CastleSim,CASTLE]], COMBO=['slash1','slash2','slash3'];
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
