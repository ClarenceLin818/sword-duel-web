import test from 'node:test'; import assert from 'node:assert/strict';
import { Sim, loadWeapons, WEAPON_STATS, packInput, packBotInput, FIGHT_RULES, ARENA_FLOORS, WEAPON_IDS } from '../js/rules/sim.js';
import { camera } from './aim.js'; import { Tutorial, TUTORIAL_LESSONS } from '../js/app/tutorial.js';
import { LEVEL_ENGINE_RULES } from '../js/engines/level-rules.js'; import { IslandSim } from '../js/content/isle/isle.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
import { hasItem, ITEMS_BY_ID } from '../js/definitions/items.js';
loadWeapons();
const SECOND=60;
// Starts the given lesson the way main.js does; step plays one tick and returns what the tutorial said.
const open=(at,w=0) => { const isle=!!TUTORIAL_LESSONS[at].isle, sim=new (isle?IslandSim:Sim)({ practice:true, endless:true }), t=new Tutorial(at); t.begin(sim,[w,0],0);
  const step=(buttons={},locked=!buttons.loose&&TUTORIAL_LESSONS[at]?.id!=='lock') => { const n=sim.events.length, a=packInput({ weapon:w, ...buttons }); if (isle) sim.tick([a]); else sim.tick(a,packInput({ weapon:0 }),()=>packBotInput(packInput(t.think(sim)))); return t.tick(sim,sim.events.slice(n),{ locked, foe:buttons.foe??-1 }); };
  return { sim, t, step }; };
const scout=sim => { const f=sim.state.fighters[5]; return Math.hypot(f.x-sim.p.x,f.z-sim.p.z); }, low=(i,o={}) => ({ foe:5, map:i===2?LEVEL_ENGINE_RULES.low.button:0, ...o }); // crouching is one tick of its button
const near=(sim,d) => sim.dist()>d;
const every=(i,n,hold=4) => i%n<hold; // a tap every n ticks
// Seconds until the dummy's current attack lands, or null.
const coming=sim => { const f=sim.state.fighters[1]; return f.state==='attack'&&!f.hasHit?WEAPON_STATS[f.weapon].M[f.move].hit-f.stateTime:null; };
const fetch=sim => { const [f,foe]=sim.state.fighters; if (f.restAt<0) return {}; const a=sim.toward(f,foe), x=f.restX-f.x, z=f.restZ-f.z, d=Math.hypot(x,z)||1; return { forward:(x*Math.sin(a)+z*Math.cos(a))/d, side:-(x*Math.cos(a)-z*Math.sin(a))/d }; };
const toss=i => ({ block:true, attack:i>=60&&i<64 });
const PLAY={
  move:() => ({ forward:1 }), lock:() => ({}), dash:i => ({ forward:1, dash:every(i,60) }), roll:i => ({ side:1, roll:every(i,60) }), jump:i => ({ jump:every(i,60) }),
  attack:(i,sim) => near(sim,1.7)?{ forward:1 }:{ attack:every(i,60) },
  combo:(i,sim) => near(sim,1.4)&&sim.state.fighters[0].state==='free'?{ forward:1 }:{ attack:every(i,12) },
  charge:(i,sim) => near(sim,2.4)&&sim.state.fighters[0].state==='free'?{ forward:1 }:{ attack:i%120<60 },
  block:() => ({ block:true }), red:(i,sim) => { const c=coming(sim); return { side:c!=null&&c<.25?1:0, roll:c!=null&&c<.2 }; },
  parry:(i,sim) => { const c=coming(sim); return { block:c!=null&&c<.1 }; }, yellow:(i,sim) => { const c=coming(sim); return { block:c!=null&&c<.1&&sim.state.fighters[1].move==='thrust' }; },
  sprint:() => ({ forward:1, sprint:true }),
  jumpAttack:(i,sim) => { const f=sim.state.fighters[0]; return f.state==='jump'?{ forward:1, attack:f.stateTime>.2 }:f.state==='attack'?{}:near(sim,3)?{ forward:1 }:{ forward:1, jump:every(i,30) }; },
  critical:(i,sim) => near(sim,1.6)&&sim.state.fighters[0].state==='free'?{ forward:1 }:{ attack:every(i,20) },
  aim:(i,sim) => ({ loose:true, yaw:near(sim,1.7)?Math.PI/2:camera(sim,...sim.state.fighters,Math.PI/2), ...(near(sim,1.7)?{ forward:1 }:{ attack:every(i,60) }) }),
  switch:i => ({ foe:i<60?5:6 }), crouch:(i,sim) => low(i,{ forward:i>4&&scout(sim)>1.4?1:0 }),
  backstab:(i,sim) => low(i,{ forward:i>4&&scout(sim)>1.6?1:0, attack:scout(sim)<=1.7&&every(i,40) }),
  heal:i => ({ item:+(i===30) }), chest:(i,sim) => sim.offers?{ loose:true, yaw:sim.p.facing, map:every(i,30)?LEVEL_ENGINE_RULES.box.button:0 }:{ loose:true, yaw:sim.p.facing, forward:sim.p.chestTakeTimes[0]<0?1:0 },
  spin:(i,sim) => ({ foe:5, forward:scout(sim)>1.3?1:0, tool:scout(sim)<=1.4&&every(i,30)?ITEMS_BY_ID.spin.no:0 }),
  throw:toss, pickup:(i,sim) => sim.state.fighters[0].armed&&i<70?toss(i):fetch(sim),
};
const fresh=sim => sim.opts.island?assert.ok(sim.p.state==='free'&&sim.p.armed):sim.state.fighters.forEach((f,i) => { assert.equal(f.x,(i?1:-1)*ARENA_FLOORS[0].spawn); assert.equal(f.z,0); assert.equal(f.health,FIGHT_RULES.health); assert.equal(f.state,'free'); assert.ok(f.armed); });

test('there are 24 lessons and a script for each', () => { assert.equal(TUTORIAL_LESSONS.length,24); for (const L of TUTORIAL_LESSONS) assert.ok(PLAY[L.id],L.id); });
for (const [at,L] of TUTORIAL_LESSONS.entries()) {
  for (const w of [0,1,2]) test(`${L.id}: can be passed with weapon ${w}, then both start again`, () => {
    const { sim, t, step }=open(at,w); assert.equal(sim.state.fighters[0].weapon,WEAPON_IDS[w]); let i=0, got='';
    for (;i<20*SECOND&&!got;i++) got=step(PLAY[L.id](i,sim),L.id==='lock'?i>=30:undefined);
    assert.equal(got,'passed',`not passed in 20 s; last events ${sim.events.slice(-6).map(e=>e.by+e.kind+(e.move||''))}`);
    for (i=0;i<3*SECOND&&got!=='next';i++) got=step();
    assert.equal(got,'next'); assert.equal(t.at,at+1); assert.equal(t.done,at===TUTORIAL_LESSONS.length-1); if (!t.done) { const { sim:next }=open(at+1,w); fresh(next); assert.equal(next.state.phase,'fight'); } });
  test(`${L.id}: standing still does not pass it`, () => { const { step }=open(at); for (let i=0;i<10*SECOND;i++) assert.equal(step(),'',`passed after ${i} ticks`); });
}
for (const id of ['red','yellow']) test(`${id}: a held block does not pass it`, () => { const { sim, step }=open(TUTORIAL_LESSONS.findIndex(L => L.id===id)); for (let i=0;i<10*SECOND;i++) assert.equal(step({ block:true }),''); assert.ok(sim.events.some(e => e.kind==='hit'&&e.by===0&&e.guard)); });
test('red: rolling away passes it, without a block', () => {
  const { sim, step }=open(TUTORIAL_LESSONS.findIndex(L => L.id==='red')); let got='', rolled=false;
  for (let i=0;i<20*SECOND&&!got;i++) { const c=coming(sim); got=step({ side:c!=null&&c<.25?1:0, roll:c!=null&&c<.2 }); rolled||=sim.state.fighters[0].state==='roll'; }
  assert.equal(got,'passed',`last events ${sim.events.slice(-6).map(e=>e.by+e.kind+(e.move||''))}`); assert.ok(rolled); assert.ok(!sim.events.some(e => e.kind==='block'&&e.by===0)); });
// ---------- the lessons that take place on Scout Island ----------
const isle=id => open(TUTORIAL_LESSONS.findIndex(L => L.id===id));
test('crouch and backstab: walking up without crouching, he hears it, turns and sees the player, and the same lesson starts again', () => {
  for (const id of ['crouch','backstab']) { const { sim, t, step }=isle(id), at=t.at; let got=''; for (let i=0;i<8*SECOND&&!got;i++) { got=step({ foe:5, forward:scout(sim)>1.4?1:0 }); if (t.failed>=0) assert.match(t.why,/noticed/); } assert.equal(got,'next'); assert.equal(t.at,at); } });
test('crouch: being silent but far away is not enough, nor being close without crouching', () => { const { sim, step }=isle('crouch'); for (let i=0;i<5*SECOND;i++) assert.equal(step(low(i,{ forward:scout(sim)>2.2?1:0 })),''); });
test('backstab: a hit from the front does not pass it', () => { const { sim, t, step }=isle('backstab'), m=sim.state.fighters[5]; sim.p.z=sim.p.lastZ=m.z+1.3; let got=''; for (let i=0;i<3*SECOND&&!got;i++) { got=step({ foe:5, attack:every(i,40) }); assert.notEqual(got,'passed'); } assert.ok(t.failed>=0||got==='next'); });
test('spin: a spin from too far away does not pass it, and does not use the lesson up', () => { const { sim, t, step }=isle('spin'); for (let i=0;i<3*SECOND;i++) assert.equal(step({ foe:5, tool:i===20?ITEMS_BY_ID.spin.no:0 }),''); assert.ok(sim.events.some(e => e.kind==='whirl')); assert.ok(hasItem(sim.p,'spin')); });
test('the Scouts never attack, and only those a lesson needs are there', () => { for (const [id,n] of [['switch',2],['crouch',1],['backstab',1],['heal',0],['chest',0],['spin',2]]) { const { sim, step }=isle(id); assert.equal(sim.left,n,id); for (let i=0;i<6*SECOND;i++) step(); assert.ok(!sim.events.some(e => e.kind==='swing'&&e.by),id); assert.ok(sim.p.health>0); } });
