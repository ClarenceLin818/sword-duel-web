// covers: js/*-moves.js
// What every mob of the practice menu has to do, whoever he is. No test names anybody, so a new one is checked as soon as his card is in the catalog and he has a line in SAID, and nothing of this is copied into a file of his own. What only he does stands in test/<id>.test.mjs.
// The attacks themselves (flashes, blocks, grabs) are in types.test.mjs, who may block and parry in roles.test.mjs, the kits of the big ones in kits.test.mjs, and with which part of a weapon they hit in fair.test.mjs and weapon-classes.test.mjs.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, packInput, packBotInput, NO_INPUT, WEAPON_STATS, FIGHT_RULES, ARENA_FLOORS, WEAPON_IDS, CHARGES } from '../js/rules/sim.js'; import { ENEMY_NUMBERS } from '../js/definitions/numbers.js'; import { MOBS, mobById } from '../js/engines/mobs.js';
import { Bot, BOT_PRESETS } from '../js/rules/bot.js'; import { FightRecorder, replayFight, writeLog, readLog } from '../js/online/fight-log.js'; import { samplePose, EXTRA_CLIPS } from '../js/definitions/moves.js'; import { BOSSES } from '../js/engines/bosses.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();

// What Clarence chose for each, so that a change of js/definitions/numbers.js that reaches somebody by mistake is noticed. A balance change changes his line too.
// hits: basic hits of a player without upgrades that beat him in practice, with every weapon. parries: of his blows, until his posture breaks. blocked: blows he has to block until it breaks, for the Scout-like ones. guards: he can block and parry. sprints: he may run as fast as a player.
// says: words his fight log needs besides his name. rare: moves of a big one that he needn't show in a minute against somebody who keeps moving; his own file has a test for them. 0 hits: every weapon takes its own numbers from him, as from a boss.
const SAID={
  scout:      { hits:3,  parries:1, blocked:2, guards:true },
  depraved:   { hits:3,  parries:1, blocked:2, sprints:true },
  orcclub:    { hits:4,  parries:1, blocked:2, guards:true },
  orcaxe:     { hits:4,  parries:1, blocked:2, guards:true },
  knight:     { hits:4,  parries:1, blocked:2, guards:true },
  peasant:    { hits:3,  parries:1, blocked:2 },
  samurai:    { hits:4,  parries:2, blocked:3, guards:true },
  sergeant:   { hits:6,  parries:2, blocked:3, guards:true },
  hatamoto:   { hits:8,  parries:2, blocked:4, guards:true },
  troll:      { hits:3,  parries:1, rare:['heave'], says:[/thrown spear/] },
  archer:     { hits:3,  parries:1, rare:['longdraw'], says:[/the arrow/] },
  wizard:     { hits:3,  parries:1, says:[/fire bolt/] },
  grandwizard:{ hits:20, parries:4, rare:['scepter'], says:[/teleport/i] },
  bullhorn:   { hits:10, parries:3 },
  mounted:    { hits:10, parries:3 },
  sumo:       { hits:10, parries:3, rare:['hold'], says:[/palm/] },
  scoutmaster:{ hits:0,  parries:3, says:[/swipe/] },
  chieftain:  { hits:0,  parries:4, rare:['skyfall','reaper','gore2','crash2','rain','warcry'] } };
const CUTS=['slash1','slash2','slash3'], STRINGS=CUTS.flatMap(a => CUTS.flatMap(b => CUTS.map(c => [a,b,c])));
const WHO=MOBS.slice(1).map(m => ({ m, id:m.id, kit:m.kit, said:SAID[m.id] })), SMALL=WHO.filter(w => !w.kit), BIG=WHO.filter(w => w.kit), each=(them, go) => { for (const w of them) go(w); };
const seeded=s => () => ((s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0)>>>0)/4294967296;
// A fight with him in which nobody has done anything yet, gap metres apart and looking at each other.
const fight=(w, weapon=0, gap=1.7, opts={}) => { const g=new w.m.Sim({ practice:true, mob:w.id, seed:5, ...opts }); g.begin([weapon,0],0); g.state.phase='fight'; g.state.fightTime=5; const [p,f]=g.state.fighters; Object.assign(f,{ x:0, z:0, facing:0 }); Object.assign(p,{ x:0, z:gap, facing:Math.PI }); g.events.length=0; return g; };
// Fighter i lands this move now: 'hit', 'block' or 'parry'.
const land=(g, i, move) => { const f=g.state.fighters[i]; Object.assign(f,{ state:'attack', move, hasHit:false, attackStopped:false, ...(f.isBoss&&{ lastHitIndex:0 }) }); g.state.pauseLeft=0; return g.resolve(i,move); };
const armOf=w => WEAPON_STATS[fight(w).state.fighters[1].weapon], combo=w => ENEMY_NUMBERS[w.id].damage.map((_,i) => 'slash'+(i+1));
// The blows of his that a parry stops: for a big one those of the types that a combo is made of.
const parried=w => w.kit?Object.keys(w.kit.M).filter(k => { const m=armOf(w).M[k]; return !m.red&&['combo','heavy','stab','sweep','chop'].includes(m.kind); }):combo(w);
const brain=(w, seed, set='normal') => new Bot(w.m.bot({ ...BOT_PRESETS[set], mode:'full', attackChoice:'any', hold:false }),seeded(seed));

test('mobs: everybody in the practice menu has his line in SAID, is there once, and starts with the numbers of js/definitions/numbers.js', () => { assert.deepEqual(WHO.map(w => w.id).sort(),Object.keys(SAID).sort());
  for (const k of ['id','name']) assert.equal(new Set(MOBS.map(m => m[k])).size,MOBS.length,k);
  each(WHO,w => { assert.equal(mobById(w.id),w.m); assert.equal(w.m.bot===false,!!w.kit,`${w.id}: the big ones decide for themselves`); const g=fight(w), f=g.state.fighters[1], N=w.kit?w.kit.spec:ENEMY_NUMBERS[w.id]; assert.deepEqual([f.health,f.maxPosture,f.posture],[N.health,N.posture,0],w.id); if (w.kit) assert.equal(f.maxHealth,N.health,w.id);
    g.state.fighters[1].health=1; g.state.fighters[1].posture=9; g.round([{ weapon:0 },{ weapon:0 }]); assert.deepEqual([g.state.fighters[1].health,g.state.fighters[1].posture,g.state.fighters[1].maxPosture],[N.health,0,N.posture],`${w.id}: the next round`); if (!w.kit) assert.equal(g.state.fighters[1].enemyKind,w.id); }); });
test('mobs: so many basic hits beat him, in any order and with every weapon, and they never break his posture before', () => each(WHO.filter(w => w.said.hits),w => { const N=ENEMY_NUMBERS[w.id], hits=w.said.hits; assert.equal(Math.ceil(N.health/N.basic),hits,w.id);
  for (const weapon of WEAPON_IDS.keys()) for (const cuts of STRINGS) for (const gap of w.kit?[1.7]:[1,1.7]) { const g=fight(w,weapon,gap), f=g.state.fighters[1], what=`${w.id}, ${WEAPON_IDS[weapon]}, ${cuts}`; for (let i=0;i<hits;i++) { assert.ok(f.health>0,`${what}: ${i} are enough`); assert.notEqual(f.state,'stagger',what); g.state.phase='fight'; land(g,0,cuts[i%3]); } assert.equal(f.health,0,what); assert.equal(f.state,'dead',what); } }));
test('mobs: every special attack of the player takes something worth it from him', () => each(WHO.filter(w => w.said.hits),w => { for (const weapon of WEAPON_IDS.keys()) for (const k of ['thrust','sprintAttack','dashAttack','rollAttack','jumpAttack','throw','critical']) { const g=fight(w,weapon), f=g.state.fighters[1], had=f.health; land(g,0,k); const took=had-f.health; assert.ok(took>=Math.min(had,k==='dashAttack'?5:k==='rollAttack'?7:8),`${w.id}, ${WEAPON_IDS[weapon]}, ${k}: ${took}`); } }));
test('mobs: so many parries break his posture, whichever blow of his, one less does not, and the player stays an ordinary fighter', () => each(WHO,w => { const blows=parried(w); assert.ok(blows.length,w.id);
  for (const k of blows) { const g=fight(w), [p,f]=g.state.fighters; for (let n=1;n<=w.said.parries;n++) { Object.assign(p,{ state:'free', blockHeld:true, blockPressedAt:g.state.fightTime-.05, parryWindow:FIGHT_RULES.parryWindow }); assert.equal(land(g,1,k),'parry',`${w.id} ${k}`); assert.equal(f.state==='stagger',n===w.said.parries,`${w.id} ${k}: parry ${n}`); } assert.equal(f.posture,f.maxPosture,w.id); assert.equal(p.posture,0); assert.equal(g.full(p),FIGHT_RULES.posture); } }));
test('mobs, Scout-like: so many blows that he blocks break his posture, and one less does not', () => each(SMALL,w => { for (const weapon of WEAPON_IDS.keys()) { const g=fight(w,weapon), f=g.state.fighters[1]; for (let n=1;n<=w.said.blocked;n++) { Object.assign(f,{ state:'free', blockHeld:true, blockPressedAt:0, parryWindow:-1 }); land(g,0,'slash1'); assert.equal(f.state==='stagger',n===w.said.blocked,`${w.id}, ${WEAPON_IDS[weapon]}: ${n}`); } } }));
// What his buttons can bring him to do: his combo, and what his numbers give him besides.
const own=w => [...combo(w),...(ENEMY_NUMBERS[w.id].charge?CHARGES:[]),...(ENEMY_NUMBERS[w.id].grab?['grab','hold']:[])];
test('mobs, Scout-like: whatever buttons he is given, he does nothing but what is his', () => each(SMALL,w => { const g=fight(w,0,3,{ endless:true }), rnd=seeded(4), did=new Set(), moves=new Set(), arm=armOf(w).id; let held=0, b={};
  for (let i=0;i<60*180;i++) { if (--held<0) { held=rnd()*(i<60*90?30:12); b={ attack:rnd()<.5, block:rnd()<(i<60*90?.3:.1), dash:rnd()<.3, roll:rnd()<.3, jump:rnd()<.3, sprint:rnd()<.4, forward:rnd()*2-(i<60*90?1:.6), side:rnd()*2-1 }; } g.tick(packInput({ attack:i<60*90&&i%200<3 }),NO_INPUT,() => packBotInput(packInput(b))); g.events.length=0; const f=g.state.fighters[1]; did.add(f.state); if (f.move) moves.add(f.move); assert.equal(f.weapon,arm); assert.ok(f.armed); if (!w.said.sprints) assert.ok(!f.sprinting,`${w.id} sprints`); if (!w.said.guards) assert.ok(!f.blockHeld&&!g.guarding(f),`${w.id} guards`); }
  for (const k of moves) assert.ok(own(w).includes(k),`${w.id}: ${k}`); for (const k of [...combo(w),...(ENEMY_NUMBERS[w.id].grab?['grab','hold']:[])]) assert.ok(moves.has(k),`${w.id} never does ${k}`); for (const s of did) assert.ok(['free','attack','hit','recoil','stagger'].includes(s),`${w.id}: ${s}`); }));
test('mobs, Scout-like: against a player on one knee he goes on with his own blows, and never strikes them down', () => each(SMALL,w => { const g=fight(w,0,1.5), bot=brain(w,2,'hard'), moves=new Set(); g.breaks(0); for (let i=0;i<100;i++) { g.tick(NO_INPUT,NO_INPUT,() => packBotInput(packInput(bot.step(g,g.state.fighters[1])))); if (g.state.fighters[1].move) moves.add(g.state.fighters[1].move); } assert.ok(moves.size,w.id); for (const k of moves) assert.ok(own(w).includes(k),`${w.id}: ${k}`); }));
test('mobs, Scout-like: after he parries, his first blow always lands, from as far as the player can strike', () => { const missed=[]; each(SMALL.filter(w => w.said.guards),w => { for (const weapon of WEAPON_IDS.keys()) for (const k of CUTS) for (let gap=.8;gap<=WEAPON_STATS[WEAPON_IDS[weapon]].M[k].reach+.25;gap+=.1) for (const [wait,held] of [[0],[8],[16],[0,true]]) { const g=fight(w,weapon,gap), [p,f]=g.state.fighters; f.blockHeld=true; f.blockPressedAt=f.guardFrom=g.state.fightTime-.05; if (land(g,0,k)!=='parry') continue;
    f.blockHeld=false; let hit=false; for (let i=0;i<80&&!hit;i++) { g.tick(packInput(held?{ block:true, weapon }:{ back:1, forward:-1, weapon }),NO_INPUT,() => packBotInput(packInput({ attack:i>=wait&&i<wait+4 }))); hit=p.health<FIGHT_RULES.health; } if (!hit) missed.push([w.id,WEAPON_IDS[weapon],k,gap.toFixed(1),wait,held?'held block':''].join(' ')); } }); assert.deepEqual(missed,[]); });
test('mobs, Scout-like: every clip of his is whole, and each blow starts where the one before it goes on', () => each(SMALL,w => { const arm=armOf(w).id, M=WEAPON_STATS[arm].M, mine=Object.keys(EXTRA_CLIPS).filter(k => k.startsWith(arm+'_')), blows=combo(w); assert.ok(mine.length>=blows.length,`${w.id}: ${mine.length} clips`);
  for (const k of mine) for (let t=0;t<=EXTRA_CLIPS[k].total;t+=.02) for (const v of Object.values(samplePose(k,t)).flat()) assert.ok(Number.isFinite(v),`${k} ${t}`);
  for (let i=1;i<blows.length;i++) { const p=samplePose(`${arm}_${blows[i-1]}`,M[blows[i-1]].chain), q=samplePose(`${arm}_${blows[i]}`,0); for (const c of ['g','d','l','ld','c','p']) if (p[c]&&q[c]) p[c].forEach((v,j) => assert.ok(Math.abs(v-q[c][j])<(c==='c'?1:.02),`${w.id} ${blows[i]} ${c}`)); } }));
test('mobs, big: every pose of his is whole, and so is what he holds', () => each(BIG,({ id, kit:K }) => { for (const [k,m] of [...Object.entries(K.M),...Object.entries(K.clips)]) for (let t=0;t<=m.total;t+=1/20) { const q=K.pose(m,t); for (const v of [...Object.values(q).flat(),...Object.values(K.sticks(q)).flat(3)]) if (typeof v==='number') assert.ok(Number.isFinite(v),`${id}: ${k} ${t}`); } }));
// The rules, the lock-on and the log go by the name of a move. OLD: what every hug is called.
const OLD=['grab','hold'];
test('mobs, big: his moves have names that nobody else uses', () => { const kits=[...new Set([...BOSSES,...BIG.map(w => w.m)].map(b => b.kit))]; for (const { kit:K, id } of BIG) for (const k in K.M) if (!OLD.includes(k)) assert.ok(!kits.some(o => o!==K&&k in o.M),`${id}: ${k}`); });
test('mobs, big: he fights by himself with all his moves, stays on the floor of every map, and wins a duel against somebody who does nothing', () => each(BIG,w => {
  for (const map of ARENA_FLOORS.keys()) { const g=new w.m.Sim({ seed:3+map, endless:true }); g.begin([0,0],map); assert.equal(g.goal,FIGHT_RULES.wins); const used=new Set(); for (let i=0;i<60*70;i++) { g.tick(packInput({ map, side:i%200<100?1:-1, forward:i%90<30?1:0 }),NO_INPUT); for (const e of g.events.splice(0)) if (e.kind==='swing'&&e.by===1) used.add(e.move); const [p,f]=g.state.fighters; assert.ok(g.open(f.x,f.z)>-.03&&g.open(p.x,p.z)>-.03,`${w.id} on map ${map}`); } for (const k in w.kit.M) if (!w.said.rare?.includes(k)) assert.ok(used.has(k),`${w.id} never does ${k} on map ${map}`); }
  const g=new w.m.Sim({ seed:9 }); g.begin([0,0],0); for (let i=0;i<60*200&&g.state.phase!=='over';i++) g.tick(NO_INPUT,NO_INPUT); assert.deepEqual([g.state.phase,...g.state.roundsWon],['over',0,FIGHT_RULES.wins],w.id); }));
test('mobs: a practice fight with him plays back exactly from its log, which names him and his weapon', () => each(WHO,w => { const at=w.kit?2:0, weapon=w.kit?0:1, seed=w.kit?42:undefined, g=new (mobById(w.id).Sim)({ practice:true, mob:w.id, seed }), log=new FightRecorder(g,[weapon,0],at,seed), you=seeded(9), bot=!w.kit&&brain(w,5); g.begin([weapon,0],at); let caught=false;
  for (let i=0;i<60*(w.kit?30:60);i++) { const a=packInput({ map:at, weapon, forward:you()<.7?1:0, attack:i%60<3, block:i%130>60, roll:!!w.kit&&i%200===0 }), said=[]; g.tick(a,NO_INPUT,bot?() => { const n=packInput(bot.step(g,g.state.fighters[1])); said.push(n); return packBotInput(n); }:undefined); caught||=g.events.splice(0).some(e => e.kind==='grab'); log.tick(a,NO_INPUT,said); }
  const text=writeLog(log.done({}),56); assert.deepEqual(replayFight(readLog(text),() => {}).state,g.state,w.id); assert.ok(text.includes(w.m.name),w.id); for (const x of w.said.says||[]) assert.match(text,x,w.id); if (w.kit) for (const k of w.kit.numbers) assert.ok(Number.isFinite(g.state.fighters[1][k]),`${w.id}: ${k}`); else assert.equal(JSON.parse(text).weapons[1],w.m.weapon,w.id); if (ENEMY_NUMBERS[w.id].grab) assert.ok(caught,`${w.id} never grabs in it`); }));
