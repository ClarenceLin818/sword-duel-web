import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, packInput, WEAPON_IDS } from '../js/rules/sim.js';
import { LEVEL_ENGINE_RULES } from '../js/engines/level-rules.js'; import { IslandSim } from '../js/content/isle/isle.js';
import { CanyonSim } from '../js/content/canyon/canyon.js';
import { KingdomSim } from '../js/content/kingdom/kingdom.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
import { countOf } from '../js/definitions/items.js';
loadWeapons();
import { due } from './due.js';
const TOP=14, SCOUTMASTER=13, game=(god, opts={}) => { const g=new IslandSim({ seed:4, god, ...opts }); g.begin([0]); return g; }, still=packInput({ loose:true });
const put=(g, x, z) => Object.assign(g.p,{ x, z, lastX:x, lastZ:z });
// The player d metres in front of mob i, who has noticed them. The others are out of the way.
const facing=(g, i, d) => { const m=g.state.fighters[i]; if (i===TOP) g.p.onBossIsland=true; put(g,m.x+Math.sin(m.facing)*d,m.z+Math.cos(m.facing)*d); g.p.facing=m.facing+Math.PI; for (let n=1;n<=TOP;n++) if (n!==i&&n!==TOP) Object.assign(g.state.fighters[n],{ state:'dead', health:0, stateTime:9 }); g.wake(i-1); g.p.lockedOnTo=g.p.sureTarget=i; g.events.length=0; return m; };
const mine=(g, ...kinds) => g.events.filter(e => e.by===0&&kinds.includes(e.kind));
const struck=g => mine(g,'hit','block');

test('island, God mode: nobody on the way hurts, moves or stops the player, blocked or not', () => {
  for (const i of [1,10,11,12,SCOUTMASTER,TOP]) for (const block of [false,true]) { const g=game(true,{ level:'hard' }); facing(g,i,1.9); const kind=g.name(i); let near=0;
    for (let n=0;n<1500;n++) { const { x, z }=g.p; g.tick([packInput({ block:block&&n%60<50, foe:i })]); assert.equal(g.p.health,100,kind); assert.equal(g.p.posture,0,kind); if (i===SCOUTMASTER&&mine(g,'grab').length) { assert.notEqual(g.p.state,'dead'); continue; } assert.equal(g.p.state,'free',kind); assert.equal(g.p.slideLeft,0); near=Math.max(near,Math.hypot(g.p.x-x,g.p.z-z)); }
    assert.ok(struck(g).length>2,`${kind} hit only ${struck(g).length} times`); assert.ok(mine(g,'hit').every(e => e.god&&e.damage===0)); assert.equal(mine(g,'grab').length>0,i===SCOUTMASTER); assert.equal(g.state.phase,'fight'); assert.ok(near<.2,`${kind} moved the player ${near} m`); } });
test('island, God mode: the Scoutmaster still grabs, holds and drops the player, and it costs nothing, however little health is left', () => {
  const hug=(god, during, life=100) => { const g=game(god), m=facing(g,SCOUTMASTER,1.8); g.p.health=life; m.nextLeapAt=1e9; g.judge(SCOUTMASTER).begins(m,g.p,'grab'); let held=0; for (let n=0;n<330;n++) { g.tick([still]); if (g.p.state==='held') { held++; during?.(g); } } return [held,g]; };
  const [off,a]=hug(false), [on,b]=hug(true); assert.ok(off>20); assert.ok(a.p.health<100); assert.ok(on>=off-1,`held ${on} instead of ${off} steps`); assert.equal(b.p.health,100); assert.equal(b.p.posture,0);
  const scream=mine(b,'hit').filter(e => e.move==='hold'); assert.equal(scream.length,1); assert.ok(scream[0].god&&scream[0].damage===0); assert.equal(mine(b,'drop').length,1); assert.equal(hug(true,null,1)[1].p.health,1); assert.notEqual(hug(true,null,1)[1].p.state,'dead');
  for (const g of [b,hug(false,g => { g.opts.god=true; })[1]]) { assert.equal(g.p.health,100); g.state.fighters[SCOUTMASTER].restLeft=1e9; for (let n=0;n<200;n++) g.tick([still]); assert.equal(g.p.state,'free'); } });
test('island, God mode: Respawn frees the player from a grab', () => { const g=game(true), m=facing(g,SCOUTMASTER,1.8); g.judge(SCOUTMASTER).begins(m,g.p,'grab'); for (let n=0;n<200&&g.p.state!=='held';n++) g.tick([still]); assert.equal(g.p.state,'held'); g.be(0); g.respawn(); for (let n=0;n<60;n++) g.tick([still]); assert.equal(g.p.state,'free'); assert.equal(g.p.health,100); });
test('island, God mode: a blow in the middle of an attack or a drink does not stop it', () => {
  for (const god of [false,true]) { const g=game(god), m=facing(g,TOP,2.2), J=g.judge(TOP), at=J.kit.M.swat.hits[0].at; J.begins(m,g.p,'swat'); for (let n=0;n<90;n++) g.tick([packInput({ attack:m.stateTime>at-.15, foe:TOP })]); assert.ok(struck(g).length); assert.equal(m.state==='dead',god,'attack');
    const h=game(god), b=facing(h,TOP,2.2), K=h.judge(TOP); h.p.health=30; K.begins(b,h.p,'swat'); for (let n=0;n<130;n++) h.tick([packInput({ item:+(b.stateTime>at-.3), foe:TOP })]); assert.ok(struck(h).length); assert.equal(countOf(h.p,'pot'),god?2:3); if (god) assert.equal(h.p.health,80); } });
test('God mode in the levels: any one hit beats anyone, also from a block and with levels, and nobody but the one who is hit', () => {
  for (const Sim of [IslandSim,CanyonSim,KingdomSim]) { const n=new Sim({ seed:4 }).land.MOBS.length; for (let i=1;i<=n;i++) for (const w of WEAPON_IDS) for (const move of ['slash1','critical','throw','punchR','jumpAttack','shotgun']) for (const block of [false,true]) {
    const g=new Sim({ seed:4, god:true, level:'hard' }); g.begin([0]); const m=g.state.fighters[i], p=g.p, name=`${Sim.name} ${g.name(i)} ${w} ${move}`; p.weapon=w; p.lockedOnTo=p.sureTarget=i; Object.assign(p,{ x:m.x+Math.sin(m.facing)*.8, z:m.z+Math.cos(m.facing)*.8, facing:m.facing+Math.PI, flyX:m.x, flyZ:m.z }); if (block&&!m.isBoss) Object.assign(m,{ blockHeld:true, blockPressedAt:g.state.fightTime-9, guardLockedUntil:-9, lockedUntil:-9 });
    const how=g.judge(i).resolve(0,move); assert.equal(how,'hit',name); assert.equal(m.health,0,name); assert.equal(m.state,'dead',name); assert.equal(g.state.fighters.filter(f => f.state==='dead').length,1,name); } } });
test('island, God mode: the first attack and one shot are enough for Big Toast, and without it they are not', () => {
  for (const shot of [false,true]) for (const god of [false,true]) { const g=game(god), m=facing(g,TOP,2.2); m.restLeft=1e9; if (shot) Object.assign(g.p,{ bag:{ gun:1 }, gunReadyAt:0 }); for (let n=0;n<70;n++) g.tick([packInput({ attack:!shot&&n<4, tool:shot&&n<4?1:0, foe:TOP })]); assert.equal(m.state==='dead',god); assert.ok(m.health<m.maxHealth); } });
test('God mode in the levels: the cannon and the catapults take the player whoever is after them and whatever they are doing',due('isle','canyon','kingdom'), () => {
  const busy={ standing:{}, attacking:{ attack:true }, blocking:{ block:true }, rolling:{ roll:true }, jumping:{ jump:true } }, by=(Sim, god) => { const g=new Sim({ seed:4, god }); g.begin([0]); const [x,z]=g.land.at(...g.land.CANNON.at); put(g,x-LEVEL_ENGINE_RULES.board+.3,z); for (let k=0;k<g.land.MOBS.length-1;k++) { if (k<2) { const m=g.state.fighters[k+1]; Object.assign(m,{ x:x-9, z:z+k*2-1, homePlace:[x-9,z+k*2-1] }); m.lastX=m.x; m.lastZ=m.z; } g.wake(k); } return g; }; // two of them close by, the others on their way
  for (const Sim of [IslandSim,CanyonSim,KingdomSim]) {
    const off=by(Sim,false); assert.ok(off.chased&&off.barred); off.tick([still]); off.tick([still]); assert.equal(off.p.cannonTime,-1);
    for (const [what,keys] of Object.entries(busy)) { const g=by(Sim,true), name=`${Sim.name} ${what}`; assert.ok(g.chased&&!g.barred,name); const [x,z]=g.land.at(...g.land.CANNON.at); put(g,x-LEVEL_ENGINE_RULES.board-1.2,z); g.p.facing=Math.PI/2; for (let n=0;n<120&&g.p.cannonTime<0;n++) g.tick([packInput({ ...keys, loose:true, yaw:Math.PI/2, forward:1 })]); assert.ok(g.p.cannonTime>=0,name); for (let n=0;n<900&&!(g.p.onBossIsland&&g.p.state==='free');n++) g.tick([still]); assert.ok(g.p.onBossIsland,name); assert.equal(g.p.state,'free',name); assert.equal(g.p.health,100); assert.ok(g.p.armed);
      for (let n=0;n<600;n++) g.tick([still]); assert.ok(g.p.onBossIsland); assert.ok(!g.mobs.some(i => i<g.land.MOBS.length&&g.after(i)),`${name}: still followed`); } }
  const g=by(IslandSim,true); g.p.state='dead'; g.p.health=0; g.board(); assert.equal(g.p.cannonTime,-1); });
test('island, God mode: never with friends, also when they have left, and the end knows that it was on', () => {
  const g=new IslandSim({ seed:4, god:true, players:2 }); g.begin([0,0]); assert.equal(g.god,false); g.tick([still,null]); assert.equal(g.god,false); assert.equal(g.helped,false);
  const h=game(false); h.tick([still]); assert.equal(h.helped,false); h.opts.god=true; h.tick([still]); h.opts.god=false; h.tick([still]); assert.equal(h.helped,true); h.begin([0]); assert.equal(h.helped,false); });
