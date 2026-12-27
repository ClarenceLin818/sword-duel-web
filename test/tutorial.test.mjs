import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Sim, loadWeapons, ARMS, pack, thought, RULES, FLOORS } from '../js/sim.js';
import { Tutorial, LESSONS } from '../js/tutorial.js';
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const SECOND=60;
// Starts the given lesson the way main.js does; step plays one tick and returns what the tutorial said.
const open=(at,w=0) => { const sim=new Sim({ practice:true, endless:true }), t=new Tutorial(at); t.begin(sim,[w,0],0);
  const step=(buttons={},locked=true) => { const n=sim.events.length; sim.tick(pack({ weapon:w, ...buttons }),pack({ weapon:0 }),()=>thought(pack(t.think(sim)))); return t.tick(sim,sim.events.slice(n),{ locked }); };
  return { sim, t, step }; };
const near=(sim,d) => sim.dist()>d;
const every=(i,n,hold=4) => i%n<hold; // a tap every n ticks
// Seconds until the dummy's current attack lands, or null.
const coming=sim => { const f=sim.s.f[1]; return f.state==='attack'&&!f.landed?ARMS[f.w].M[f.move].hit-f.t:null; };
const fetch=sim => { const [f,foe]=sim.s.f; if (f.restAt<0) return {}; const a=sim.toward(f,foe), x=f.restX-f.x, z=f.restZ-f.z, d=Math.hypot(x,z)||1; return { forward:(x*Math.sin(a)+z*Math.cos(a))/d, side:-(x*Math.cos(a)-z*Math.sin(a))/d }; };
const toss=i => ({ block:true, attack:i>=60&&i<64 });
const PLAY={
  move:() => ({ forward:1 }), lock:() => ({}), dash:i => ({ forward:1, dash:every(i,60) }), roll:i => ({ side:1, roll:every(i,60) }), jump:i => ({ jump:every(i,60) }),
  attack:(i,sim) => near(sim,1.7)?{ forward:1 }:{ attack:every(i,60) },
  combo:(i,sim) => near(sim,1.4)&&sim.s.f[0].state==='free'?{ forward:1 }:{ attack:every(i,12) },
  charge:(i,sim) => near(sim,2.4)&&sim.s.f[0].state==='free'?{ forward:1 }:{ attack:i%120<60 },
  block:() => ({ block:true }), red:() => ({ block:true }),
  parry:(i,sim) => { const c=coming(sim); return { block:c!=null&&c<.1 }; },
  sprint:() => ({ forward:1, sprint:true }),
  jumpAttack:(i,sim) => { const f=sim.s.f[0]; return f.state==='jump'?{ forward:1, attack:f.t>.2 }:f.state==='attack'?{}:near(sim,3)?{ forward:1 }:{ forward:1, jump:every(i,30) }; },
  critical:(i,sim) => near(sim,1.6)&&sim.s.f[0].state==='free'?{ forward:1 }:{ attack:every(i,20) },
  throw:toss, pickup:(i,sim) => sim.s.f[0].armed&&i<70?toss(i):fetch(sim),
};
const fresh=sim => sim.s.f.forEach((f,i) => { assert.equal(f.x,(i?1:-1)*FLOORS[0].spawn); assert.equal(f.z,0); assert.equal(f.health,RULES.health); assert.equal(f.state,'free'); assert.ok(f.armed); });

test('there are 16 lessons and a script for each', () => { assert.equal(LESSONS.length,16); for (const L of LESSONS) assert.ok(PLAY[L.id],L.id); });
for (const [at,L] of LESSONS.entries()) {
  for (const w of [0,1,2]) test(`${L.id}: can be passed with weapon ${w}, then both start again`, () => {
    const { sim, t, step }=open(at,w); assert.equal(sim.s.f[0].w,Object.keys(ARMS)[w]); let i=0, got='';
    for (;i<20*SECOND&&!got;i++) got=step(PLAY[L.id](i,sim),L.id==='lock'?i<30||i>=60:true);
    assert.equal(got,'passed',`not passed in 20 s; last events ${sim.events.slice(-6).map(e=>e.by+e.kind+(e.move||''))}`);
    for (i=0;i<3*SECOND&&got!=='next';i++) got=step();
    assert.equal(got,'next'); assert.equal(t.at,at+1); t.begin(sim,[w,0],0); fresh(sim); assert.equal(sim.s.phase,'fight'); assert.equal(t.done,at===LESSONS.length-1); });
  test(`${L.id}: standing still does not pass it`, () => { const { step }=open(at); for (let i=0;i<10*SECOND;i++) assert.equal(step(),'',`passed after ${i} ticks`); });
}
test('red: rolling away passes it, without a block', () => {
  const { sim, step }=open(LESSONS.findIndex(L => L.id==='red')); let got='', rolled=false;
  for (let i=0;i<20*SECOND&&!got;i++) { const c=coming(sim); got=step({ side:c!=null&&c<.25?1:0, roll:c!=null&&c<.2 }); rolled||=sim.s.f[0].state==='roll'; }
  assert.equal(got,'passed',`last events ${sim.events.slice(-6).map(e=>e.by+e.kind+(e.move||''))}`); assert.ok(rolled); assert.ok(!sim.events.some(e => e.kind==='block'&&e.by===0)); });
test('all 16 in one go', () => {
  const { sim, t, step }=open(0); let i=0, passed=0;
  for (let n=0;n<16*23*SECOND&&!t.done;n++) { const id=t.lesson.id, over=t.passed>=0, got=step(over?{}:PLAY[id](i++,sim),id==='lock'?i<30||i>=60:true); if (got==='passed') passed++; if (got==='next') { t.begin(sim,[0,0],0); fresh(sim); i=0; } }
  assert.equal(passed,16); assert.ok(t.done); });
