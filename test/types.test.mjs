// covers: js/*-moves.js
// Every attack of every player, mob, mini-boss and boss keeps the rules of its type, see js/definitions/attack-types.js. Nobody is named here: whoever comes into the game is checked as well.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, packInput, NO_INPUT, packBotInput, WEAPON_STATS, CHARGES, UNPARRYABLE_MOVES, WEAPON_IDS, warningStrength, flashStrength, currentAttackSpeed, FIGHT_RULES, flashesWarning, flashesYellow, attackTypeOf } from '../js/rules/sim.js'; import { CHARGED_POSTURE_FACTOR } from '../js/definitions/numbers.js'; import { ATTACK_TYPES, markAttackType, typesByMove } from '../js/definitions/attack-types.js';
import { BOSSES } from '../js/engines/bosses.js'; import { MOBS } from '../js/engines/mobs.js'; import { KITS_BY_WEAPON } from '../js/definitions/registry.js'; import { kitOf } from '../js/engines/boss.js'; import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();
// Everybody, with the weapon he fights with: [name, a fresh fight against him, his entry in WEAPON_STATS, his kit]
const WHO=[...MOBS.slice(1),...BOSSES.filter(b => !MOBS.some(m => m.kit===b.kit))].map(m => { const make=opts => { const g=new m.Sim({ practice:true, seed:3, ...opts }); g.begin([0,0],0); g.s.phase='fight'; return g; }, f=make().s.f[1]; return { name:m.name, make, arms:WEAPON_STATS[f.w], kit:kitOf(f) }; });
const moves=w => Object.entries(w.arms.M).filter(([k]) => k!=='punch'), hits=(w, k) => w.kit?w.kit.M[k].hits:[w.arms.M[k]], cost=(w, k) => hits(w,k).reduce((a,h) => a+(h.damage||0),0);
const of=type => WHO.flatMap(w => moves(w).filter(([,m]) => m.kind===type).map(([k,m]) => ({ w, k, m, what:`${w.name}: ${k}` })));
// A fight in which he has just begun this move against a player d metres away, who holds block and looks at him.
const begins=(w, k, d, opts) => { const g=w.make(opts), [p,f]=g.s.f; Object.assign(f,{ x:0, z:0, face:0 }); Object.assign(p,{ x:0, z:d, face:Math.PI }); if (w.kit) g.begins(f,p,k); else g.start(f,k); return g; }, step=(g, b={ block:true }) => g.tick(packInput(b),NO_INPUT,() => packBotInput(NO_INPUT));

test('types: all 21 enemies are here, and every attack of theirs and of the players has a type and the marks of it', () => {
  assert.ok(WHO.length>=21,`${WHO.length}`); for (const [w,a] of Object.entries(WEAPON_STATS)) for (const [k,m] of Object.entries(a.M)) { const T=ATTACK_TYPES[m.kind]; assert.ok(T,`${w} ${k}`); if (T.red!==undefined&&!m.body) assert.equal(m.red,T.red,`${w} ${k}`); assert.equal(m.yellow,!m.body&&!!T.yellow,`${w} ${k}`); assert.ok(!(m.red&&m.yellow)); if (m.body) assert.ok(m.red); assert.equal(!!m.catches,!!(T.long||m.long)); if (m.red) assert.ok(UNPARRYABLE_MOVES.includes(k)); } });
test('types: what always hurts takes health, what never does takes none, and there is time to see each attack coming', () => { for (const w of WHO) for (const [k,m] of moves(w)) { const T=ATTACK_TYPES[m.kind], what=`${w.name}: ${k}`; if (T.hurts===true) assert.ok(cost(w,k)>0,what); if (T.hurts===false) assert.equal(cost(w,k),0,what); if (T.winds) assert.ok(hits(w,k)[0].at===undefined?m.hit>=T.winds:hits(w,k)[0].at>=T.winds-1e-6,`${what} after ${m.hit}`); } });
test('types: a block stops what doesn’t flash, and nothing that does', () => { let red=0, plain=0; for (const w of WHO) for (const [k,m] of moves(w)) {
  if (!ATTACK_TYPES[m.kind].hurts||m.kind==='hold') continue; const g=begins(w,k,1.2,{ endless:true }), [p,f]=g.s.f; Object.assign(p,{ block:true, blockAt:-9, window:0 }); f.hitN=0; const how=g.resolve(1,k); assert.equal(how==='burn'?'hit':how,m.red||m.yellow?'hit':'block',`${w.name}: ${k}`); m.red?red++:plain++; } assert.ok(red>15&&plain>50,`${red} ${plain}`); });
test('types: a red or yellow attack shows it before it can hit, and nothing else does', () => { for (const w of WHO) for (const [k,m] of moves(w)) { const f={ state:'attack', w:w.arms.id, move:k, begun:m.hit }; const flashes=m.red||m.yellow; assert.equal(flashesWarning(f),flashes); assert.equal(flashesYellow(f),m.yellow); const most=Math.max(...Array.from({ length:40 },(_,i) => warningStrength(f,(m.alarm??m.hit)-i*.01))); if (flashes&&m.kind!=='hold'&&m.kind!=='jump') assert.ok(most>.9,`${w.name}: ${k} ${most}`); if (!flashes) assert.equal(most,0,`${w.name}: ${k}`); } });

test('types: every yellow attack of everybody flashes at least twice before the blow, however fast it runs, and glows from the first flash until it lands', () => {
  const all=Object.entries(WEAPON_STATS).flatMap(([w,a]) => Object.entries(a.M).filter(([,m]) => m.yellow).map(([k,m]) => ({ w, k, m, big:!!KITS_BY_WEAPON[w] }))); assert.ok(all.length>=12); assert.ok(all.some(a => a.big)&&all.some(a => !a.big));
  for (const { w, k, m, big } of all) for (const fast of [1,1.25,1.5]) { const what=`${w} ${k} x${fast}`, at=m.alarm??m.hit, f={ state:'attack', w, move:k, begun:0, fast:big?1:fast }, quick=big?fast:1, speed=big?1:currentAttackSpeed(f), lit=[]; let flashes=0, was=0, first=0;
    for (let left=2;left>=0;left-=1/240) { const t=at-left*speed, now=warningStrength(f,t,quick), glow=flashStrength(f,t,quick); if (now>.95&&was<=.95) flashes++; was=now; if (now>0) first||=left; if (first&&left<first-.05&&left>.01) lit.push(glow); }
    assert.ok(flashes>=2,`${what}: ${flashes} flashes`); assert.ok(Math.min(...lit)>=.4,`${what}: goes dark`); assert.ok(at/speed/quick-first>=FIGHT_RULES.tapHold-.01,`${what}: before anybody can know it`); if (at/speed/quick>=.9) assert.ok(first>.6,`${what}: ${first} s before the blow`);
    assert.equal(warningStrength({ ...f, landed:true },at-.2*speed,quick),0); assert.equal(flashStrength({ ...f, stopped:true },at-.2*speed,quick),0); } });

// A parry just before the blow, by the rules alone: what it does to this attack.
const parries=(g, k) => { const [p,f]=g.s.f; Object.assign(p,{ block:true, blockAt:g.s.now, window:1 }); f.hitN=0; return g.resolve(1,k); };
test('types, charged: a regular attack that is held for longer flashes yellow, whoever does it: a parry stops it and a block doesn’t', () => {
  const all=of('charged'), names=[...new Set(all.map(o => o.w.name))]; assert.ok(['Hatamoto','Archer','Troll'].every(n => names.includes(n)),names.join()); for (const { w, k, what } of all) { assert.equal(parries(begins(w,k,1.2),k),'parry',what); const g=begins(w,k,1.2), [p,f]=g.s.f; Object.assign(p,{ block:true, blockAt:-9, window:0 }); f.hitN=0; assert.equal(g.resolve(1,k),'hit',what); }
  for (const w of WEAPON_IDS) for (const k of CHARGES) assert.ok(WEAPON_STATS[w].M[k].yellow&&!WEAPON_STATS[w].M[k].red,`${w} ${k}`); for (const w of WHO) for (const [k,m] of moves(w)) assert.equal(m.yellow,m.kind==='charged',`${w.name}: ${k}`); });
test('types, charged: it takes at least one and a half times the posture of the hardest basic blow of the same fighter, also for the players', () => { const most=(M, H, kind) => Math.max(0,...Object.keys(M).filter(k => M[k].kind===kind&&k!=='punch').flatMap(k => H(k).map(h => h.posture||0))); let n=0;
  for (const w of WHO) { const H=k => hits(w,k), c=moves(w).filter(([,m]) => m.kind==='charged'); for (const [k] of c) { n++; assert.ok(Math.max(...H(k).map(h => h.posture))>=CHARGED_POSTURE_FACTOR*most(w.arms.M,H,'combo'),`${w.name}: ${k}`); } }
  for (const w of WEAPON_IDS) for (const k of CHARGES) assert.ok(WEAPON_STATS[w].M[k].posture>=CHARGED_POSTURE_FACTOR*most(WEAPON_STATS[w].M,q => [WEAPON_STATS[w].M[q]],'combo'),`${w} ${k}`); assert.ok(n>=8,`${n}`); });
// "Attacks such as the Bullhorn's ram where a big enemy uses their whole body should be a red attack, it should not be possible to block or parry these, these should be dodged"
const bodies=WHO.flatMap(w => moves(w).filter(([,m]) => m.body).map(([k,m]) => ({ w, k, m, what:`${w.name}: ${k}` })));
test('types, whole body: a big enemy who hits with all of himself flashes red, and neither a block nor a parry helps', () => {
  assert.ok(bodies.some(b => b.w.name==='Bullhorn'&&b.k==='ram')&&bodies.length>=7); for (const { w, k, m, what } of bodies) { assert.ok(m.red&&!m.yellow,what); const how=parries(begins(w,k,1.2),k); assert.ok(how!=='parry'&&how!=='block',`${what} ${how}`); }
  for (const w of WHO) if (w.kit) for (const [k,m] of moves(w)) if (m.kind!=='skid'&&hits(w,k).some(h => h.by==='body'||h.by==='hoof')) assert.ok(m.body,`${w.name}: ${k} hits with the body, so it belongs into body in his kit`); });
// Late: a charge from further away arrives later, so there the later roll is the right one.
test('types, whole body: whoever sees the flash has more than a quarter of a second to begin a roll that gets away', () => { for (const { w, k, what } of bodies) for (const d of [1.4,2.2,3.2,4.5]) {
  const safe=(late, to) => { const g=begins(w,k,d), f=g.s.f[1]; let seen=-1; for (let i=0;i<420&&f.state==='attack'&&f.move===k;i++) { if (seen<0&&warningStrength(f,f.t)>.05) seen=g.s.now; const on=g.s.now-seen; g.tick(packInput(seen>=0&&on>=late&&on<late+.06?{ ...to, roll:true }:{}),NO_INPUT); } assert.ok(seen>=0,what); return g.s.f[0].health===100; };
  assert.ok([.27,.42].some(late => [{ side:-1 },{ side:1 }].some(to => safe(late,to))),`${what} from ${d} m`); } });

// What Clarence asked for on 30 Dec 2026, for whoever does it.
const grabs=of('grab');
test('types, grab: it catches somebody who blocks, holds them so that no button helps, hurts more than any regular blow, and lets them go again', () => { assert.ok(grabs.length>=6); for (const { w, k, what } of grabs) {
  const blow=Math.max(...moves(w).filter(([,m]) => m.kind==='combo').flatMap(([q]) => hits(w,q).map(h => h.damage))); let caught=0;
  for (const d of [1.2,1.8,2.6,3.6]) { const g=begins(w,k,d), [p,f]=g.s.f; let was=p.health; for (let i=0;i<260&&p.state!=='held';i++) step(g); if (p.state!=='held') continue; caught++;
    assert.ok(g.events.some(e => e.kind==='grab'&&e.move===k),what); assert.equal(attackTypeOf(f),ATTACK_TYPES.grab.leads,what); assert.ok(f.caught>0&&f.caught<4,what); was=p.health;
    for (const b of [{ roll:true },{ dash:true },{ jump:true },{ attack:true },{ block:true },{ forward:1 }]) { step(g,b); assert.equal(p.state,'held',`${what} ${Object.keys(b)}`); assert.equal(p.move==='slash1'&&p.state==='attack',false); }
    let n=0; for (;p.state==='held'&&n<900;n++) step(g,{}); assert.ok(n<900,`${what}: he lets go`); assert.equal(g.events.filter(e => e.kind==='drop').length,1,what); assert.ok(was-p.health>blow,`${what} costs ${was-p.health}, a blow ${blow}`); assert.equal(was-p.health,cost(w,attackTypeOf(f)==='hold'?f.move:g.events.findLast(e => e.kind==='drop').move),what); }
  assert.ok(caught>0,what); } });
test('types, grab: if something stops him he lets go, and in God mode it costs nothing', () => { for (const { w, k, what } of grabs) {
  const g=begins(w,k,1.4), [p,f]=g.s.f; for (let i=0;i<260&&p.state!=='held';i++) step(g); if (p.state!=='held') continue; g.breaks(1); step(g); assert.notEqual(p.state,'held',what);
  if (!w.kit) continue; const h=begins(w,k,1.4,{ god:true }), q=h.s.f[0], health=q.health; for (let i=0;i<600;i++) step(h); assert.equal(q.health,health,what); } });
test('types: a hold only follows a grab, and every kit says how it goes', () => { for (const { w, k, what } of of('hold')) { if (!w.kit) continue; const by=Object.values(w.kit.grabs||{}).filter(G => G.hold===k); assert.ok(by.length,what); const H=w.kit.holds[k]; assert.ok(H.release>0&&H.release<=w.kit.M[k].total&&H.lost&&Number.isFinite(H.ahead(.5,1)),what); }
  for (const { w, k, what } of grabs) if (w.kit) assert.ok(w.kit.grabs[k].reach.length>=2,what); });
test('types: a wrong list is noticed at once', () => { assert.throws(() => markAttackType({},'x','hug')); assert.throws(() => markAttackType({},'x','combo',{ red:true })); assert.throws(() => typesByMove({ combo:'a b', heavy:'b' })); });
// Clarence, 30 Dec 2026: "attacks should be unique, having the same attack combo but with the final strike delayed will make the game feel inconsistent and frustrating"
test('types, unique attacks: no big enemy has the same attack with two different waits, and no combo of his is another one with a last blow that waits', () => { for (const w of WHO) if (w.kit) { const M=w.kit.M, S=w.kit.strings.map(o => o.moves);
  for (const k in M) if (WEAPON_STATS[w.kit.arms].M[k].yellow) assert.ok(!Object.keys(M).some(q => q!==k&&M[q].name===M[k].name),`${w.name}: ${k} has a twin`);
  for (const a of S) for (const b of S) if (a!==b&&a.length===b.length&&a.length>1&&a.slice(0,-1).join()===b.slice(0,-1).join()) assert.ok(!(M[a.at(-1)].yellow||WEAPON_STATS[w.kit.arms].M[a.at(-1)].yellow),`${w.name}: ${a} and ${b} differ only in a last blow that waits`); } });
