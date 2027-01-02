// A friend's browser checks every state that the host sends before it mends its own copy with it (the valid... functions in session.js). If one of them misses something the rules can do, it refuses the host in silence and the two fights drift apart. So whoever is in the catalog is played here, and the host's real states have to be accepted.
// covers: js/content/kingdom/throne/throne-fight.js js/rules/grabs.js js/engines/mob-abilities.js
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, packInput, NO_INPUT, WEAPON_IDS } from '../js/rules/sim.js'; import { OnlineSession } from '../js/online/session.js'; import { BOSSES } from '../js/engines/bosses.js'; import { PLAYABLE_LEVELS, levelById } from '../js/engines/boss-levels.js'; import { BrawlSim } from '../js/rules/brawl.js';
import { KINGDOM } from '../js/content/kingdom/kingdom.js'; import { toWorld } from '../js/content/kingdom/throne/throne.js'; import { drillsOf } from '../js/rules/drills.js'; import { giveItem } from '../js/definitions/items.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts(); loadWeapons();
const seeded=s => () => ((s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0)>>>0)/4294967296;
const hands=seed => { const r=seeded(seed); let n=0, now={}; return () => { if (n--<=0) { n=8+r()*26|0; const w=r(); now={ forward:r()<.75?1:-.5, side:r()<.3?1:0, attack:w<.4, block:w>=.4&&w<.55, roll:w>=.55&&w<.62, dash:w>=.62&&w<.67, jump:w>=.67&&w<.75, sprint:w>=.75&&w<.84, tool:w>=.84&&w<.92?1+(r()*2|0):0 }; } return now; }; };
// A guest who is asked about each state, as it comes out of the network. What was refused is told with what the players were doing.
const guest=sim => { const s=new OnlineSession(sim,1,2,NO_INPUT,() => {},() => 0,sim.seats?.length||sim.sides?.length||2,1), had=new Set(), no=new Set();
  return { had, no, asks(g) { const us=g.seats?g.seats.map(i => g.state.fighters[i]):g.state.fighters, what=us.map(p => [p.state,p.move,p.hitClip].filter(Boolean).join(' ')); for (const p of us) { had.add(p.state); had.add(p.hitClip); } s.sync=null; s.receive({ t:'s', n:1, s:JSON.parse(JSON.stringify(g.state)) },0); if (!s.sync) no.add(what.join(' + ')); } }; };
const fine=(no, who) => assert.deepEqual([...no].slice(0,5),[],`${who}: refused while the players did this`);

for (const b of BOSSES) test(`accepts: everything that can happen with a friend against ${b.name}`, () => {
  const mk=o => { const g=new b.Sim({ players:2, seed:3, ...o }); g.begin([0,1]); return g; }, ask=guest(mk());
  for (const only of ['',...drillsOf(b.kit).map(d => d.id)]) { const g=mk({ only, endless:true }), hs=[hands(5),hands(only.length+7)]; if (!only) g.state.fighters[1].health*=.55;
    for (let t=0;t<(only?540:1500);t++) { if (only) for (const p of g.state.fighters) if (!p.isBoss&&p.state!=='dead') p.health=100; g.tick(hs.map((h,k) => packInput({ weapon:k, ...(only&&t%360>180?{}:h()) }))); if (t%3===0) ask.asks(g); } }
  fine(ask.no,b.name); if (b.id==='chop') assert.ok(ask.had.has('floored'),'somebody was run down'); });

for (const L of PLAYABLE_LEVELS) test(`accepts: everything that can happen with a friend on ${L.name}, beside one of each kind`, () => {
  const mk=() => { const g=new L.Sim({ players:2, seed:4 }); g.begin([0,1]); return g; }, ask=guest(mk()), kinds=new Set();
  mk().mobs.forEach(i => { const g=mk(), m=g.state.fighters[i], kind=m.weapon+m.enemyKind; if (kinds.has(kind)) return; kinds.add(kind); const hs=[hands(i*3+1),hands(i*3+2)];
    for (const n of g.seats) { const p=g.state.fighters[n], x=m.x+Math.sin(m.facing)*(2+n%2), z=m.z+Math.cos(m.facing)*(2+n%2); giveItem(p,'gun'); giveItem(p,'spin'); Object.assign(p,{ x, z, lastX:x, lastZ:z, onBossIsland:i===g.mobs.length }); if ('up' in p) p.storey=m.storey||0; }
    for (let t=0;t<900;t++) { for (const n of g.seats) if (g.state.fighters[n].state!=='dead'&&t<700) g.state.fighters[n].health=g.state.fighters[n].maxHealth; g.tick(g.seats.map((n,k) => { const p=g.state.fighters[n]; return packInput({ weapon:k, loose:true, yaw:Math.atan2(m.x-p.x,m.z-p.z), ...(t%300>200?{}:hs[k]()) }); })); if (t%5===0) ask.asks(g); } });
  fine(ask.no,L.name); });

test('accepts: every scene of the battle for the throne', () => {
  const mk=() => { const g=new (levelById('kingdom').Sim)({ seed:4, players:3 }); g.begin([0,1,2]); return g; }, look=yaw => packInput({ loose:true, yaw });
  for (const kneels of [false,true]) { const g=mk(), ask=guest(mk()); for (const i of g.mobs) Object.assign(g.state.fighters[i],{ state:'dead', health:0, stateTime:9, mood:'home' }); const [x,z]=toWorld(2); g.seats.forEach((i,n) => Object.assign(g.state.fighters[i],{ x:x-n, z, lastX:x-n, lastZ:z, facing:Math.PI/2 }));
    for (let t=0;t<30;t++) g.tick([NO_INPUT,NO_INPUT,NO_INPUT]); g.be(0); g.crowns();
    for (let t=0;t<7000&&g.state.phase!=='over';t++) { if (g.state.throneAct===2&&g.state.throneActTime>5) for (const i of kneels?g.seats.slice(1):[g.seats[0],g.seats[2]]) { const q=g.state.fighters[i]; if (q.state!=='dead'&&!g.rides(q)) { q.health=0; g.set(q,'dead'); } } // the king wins, or the one who challenged him
      g.tick([look(0),packInput({ loose:true, map:g.state.throneAct===1?KINGDOM.vow.take:0 }),packInput({ loose:true, map:g.state.throneAct===1?kneels?KINGDOM.vow.kneel:KINGDOM.vow.take:0 })]); if (t%4===0) ask.asks(g); }
    fine(ask.no,'the throne'); for (const s of ['crown','reign','roar','descend','haul','dragged',kneels?'kneel':'loot']) assert.ok(ask.had.has(s),`there was ${s}`); } });

test('accepts: fights between three and four players, in teams too', () => {
  for (const [sides,team] of [[[0,1,2],false],[[0,0,1,1],true]]) { const mk=() => { const g=new BrawlSim({ sides, team }); g.begin(sides.map((_,k) => k%WEAPON_IDS.length),0); return g; }, g=mk(), ask=guest(mk()), hs=sides.map((_,k) => hands(k+31)); for (let t=0;t<3600;t++) { g.tick(hs.map((h,k) => packInput({ weapon:k%WEAPON_IDS.length, rematch:true, ...h() }))); if (t%4===0) ask.asks(g); } fine(ask.no,'PvP'); } });
