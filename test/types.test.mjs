// Every attack of every player, mob, mini-boss and boss keeps the rules of its type, see js/attack-types.js. Nobody is named here: whoever comes into the game is checked as well.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons, pack, NEUTRAL, thought, ARMS, UNPARRYABLE, WEAPON_IDS, warning, warns, typeOf } from '../js/sim.js'; import { ATTACK_TYPES, mark, sorted } from '../js/attack-types.js';
import { BOSSES } from '../js/bosses.js'; import { MOBS } from '../js/mobs.js'; import { KITS, kitOf } from '../js/boss.js'; import { needAll } from '../js/catalog.js'; await needAll();
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url),'utf8')));
// Everybody, with the weapon he fights with: [name, a fresh fight against him, his entry in ARMS, his kit]
const WHO=[...MOBS.slice(1),...BOSSES.filter(b => !MOBS.some(m => m.kit===b.kit))].map(m => { const make=opts => { const g=new m.Sim({ practice:true, seed:3, ...opts }); g.begin([0,0],0); g.s.phase='fight'; return g; }, f=make().s.f[1]; return { name:m.name, make, arms:ARMS[f.w], kit:kitOf(f) }; });
const moves=w => Object.entries(w.arms.M).filter(([k]) => k!=='punch'), hits=(w, k) => w.kit?w.kit.M[k].hits:[w.arms.M[k]], cost=(w, k) => hits(w,k).reduce((a,h) => a+(h.damage||0),0);
const of=type => WHO.flatMap(w => moves(w).filter(([,m]) => m.kind===type).map(([k,m]) => ({ w, k, m, what:`${w.name}: ${k}` })));
// A fight in which he has just begun this move against a player d metres away, who holds block and looks at him.
const begins=(w, k, d, opts) => { const g=w.make(opts), [p,f]=g.s.f; Object.assign(f,{ x:0, z:0, face:0 }); Object.assign(p,{ x:0, z:d, face:Math.PI }); if (w.kit) g.begins(f,p,k); else g.start(f,k); return g; }, step=(g, b={ block:true }) => g.tick(pack(b),NEUTRAL,() => thought(NEUTRAL));

test('types: all 21 enemies are here, and every attack of theirs and of the players has a type and the marks of it', () => {
  assert.ok(WHO.length>=21,`${WHO.length}`); for (const [w,a] of Object.entries(ARMS)) for (const [k,m] of Object.entries(a.M)) { const T=ATTACK_TYPES[m.kind]; assert.ok(T,`${w} ${k}`); if (T.red!==undefined) assert.equal(m.red,T.red,`${w} ${k}`); assert.equal(!!m.catches,!!T.long); if (m.red) assert.ok(UNPARRYABLE.includes(k)); } });
test('types: what always hurts takes health, what never does takes none, and there is time to see each attack coming', () => { for (const w of WHO) for (const [k,m] of moves(w)) { const T=ATTACK_TYPES[m.kind], what=`${w.name}: ${k}`; if (T.hurts===true) assert.ok(cost(w,k)>0,what); if (T.hurts===false) assert.equal(cost(w,k),0,what); if (T.winds) assert.ok(hits(w,k)[0].at===undefined?m.hit>=T.winds:hits(w,k)[0].at>=T.winds-1e-6,`${what} after ${m.hit}`); } });
test('types: a block stops what doesn’t flash red, and nothing that does', () => { let red=0, plain=0; for (const w of WHO) for (const [k,m] of moves(w)) {
  if (!ATTACK_TYPES[m.kind].hurts||m.kind==='hold') continue; const g=begins(w,k,1.2,{ endless:true }), [p,f]=g.s.f; Object.assign(p,{ block:true, blockAt:-9, window:0 }); f.hitN=0; const how=g.resolve(1,k); assert.equal(how==='burn'?'hit':how,m.red||hits(w,k)[0].unblockable?'hit':'block',`${w.name}: ${k}`); m.red?red++:plain++; } assert.ok(red>15&&plain>50,`${red} ${plain}`); });
test('types: a red attack shows it before it can hit, and nothing else does', () => { for (const w of WHO) for (const [k,m] of moves(w)) { const f={ state:'attack', w:w.arms.id, move:k, begun:m.hit }; assert.equal(warns(f),!!m.red); const most=Math.max(...Array.from({ length:40 },(_,i) => warning(f,(m.alarm??m.hit)-i*.01))); if (m.red&&m.kind!=='hold'&&m.kind!=='jump') assert.ok(most>.9,`${w.name}: ${k} ${most}`); if (!m.red) assert.equal(most,0,`${w.name}: ${k}`); } });

// What Clarence asked for on 30 Dec 2026, for whoever does it.
const grabs=of('grab');
test('types, grab: it catches somebody who blocks, holds them so that no button helps, hurts more than any regular blow, and lets them go again', () => { assert.ok(grabs.length>=6); for (const { w, k, what } of grabs) {
  const blow=Math.max(...moves(w).filter(([,m]) => m.kind==='combo').flatMap(([q]) => hits(w,q).map(h => h.damage))); let caught=0;
  for (const d of [1.2,1.8,2.6,3.6]) { const g=begins(w,k,d), [p,f]=g.s.f; let was=p.health; for (let i=0;i<260&&p.state!=='held';i++) step(g); if (p.state!=='held') continue; caught++;
    assert.ok(g.events.some(e => e.kind==='grab'&&e.move===k),what); assert.equal(typeOf(f),ATTACK_TYPES.grab.leads,what); assert.ok(f.caught>0&&f.caught<4,what); was=p.health;
    for (const b of [{ roll:true },{ dash:true },{ jump:true },{ attack:true },{ block:true },{ forward:1 }]) { step(g,b); assert.equal(p.state,'held',`${what} ${Object.keys(b)}`); assert.equal(p.move==='slash1'&&p.state==='attack',false); }
    let n=0; for (;p.state==='held'&&n<900;n++) step(g,{}); assert.ok(n<900,`${what}: he lets go`); assert.equal(g.events.filter(e => e.kind==='drop').length,1,what); assert.ok(was-p.health>blow,`${what} costs ${was-p.health}, a blow ${blow}`); assert.equal(was-p.health,cost(w,typeOf(f)==='hold'?f.move:g.events.findLast(e => e.kind==='drop').move),what); }
  assert.ok(caught>0,what); } });
test('types, grab: if something stops him he lets go, and in God mode it costs nothing', () => { for (const { w, k, what } of grabs) {
  const g=begins(w,k,1.4), [p,f]=g.s.f; for (let i=0;i<260&&p.state!=='held';i++) step(g); if (p.state!=='held') continue; g.breaks(1); step(g); assert.notEqual(p.state,'held',what);
  if (!w.kit) continue; const h=begins(w,k,1.4,{ god:true }), q=h.s.f[0], health=q.health; for (let i=0;i<600;i++) step(h); assert.equal(q.health,health,what); } });
test('types: a hold only follows a grab, and every kit says how it goes', () => { for (const { w, k, what } of of('hold')) { if (!w.kit) continue; const by=Object.values(w.kit.grabs||{}).filter(G => G.hold===k); assert.ok(by.length,what); const H=w.kit.holds[k]; assert.ok(H.release>0&&H.release<=w.kit.M[k].total&&H.lost&&Number.isFinite(H.ahead(.5,1)),what); }
  for (const { w, k, what } of grabs) if (w.kit) assert.ok(w.kit.grabs[k].reach.length>=2,what); });
test('types: a wrong list is noticed at once', () => { assert.throws(() => mark({},'x','hug')); assert.throws(() => mark({},'x','combo',true)); assert.throws(() => sorted({ combo:'a b', heavy:'b' })); });
