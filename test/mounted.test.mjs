import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, pack, NEUTRAL, UNPARRYABLE, RULES, FLOORS, WEAPON_IDS } from '../js/sim.js';
import { MOBS, mobOf } from '../js/mobs.js';
import { KNIGHT } from '../js/knight.js';
import { MountedSim, MOUNTED, CHARGE, rides, reddens } from '../js/mounted.js';
import { MOUNTED_MOVES as M, MOUNTED_CLIPS, BODY, bossPose, bossBones, tread, paceOf } from '../js/mounted-moves.js';
import { PARTS } from '../js/mounted-model.js';
import { Recorder, replay, write } from '../js/log.js';
import { needAll } from '../js/catalog.js'; await needAll();
loadWeapons();
const COMBO=['hew','cross','trample'];
// He stands in the middle and looks at the player, d metres away.
const face=(d, opts={}, weapon=0) => { const map=opts.map||0, g=new MountedSim({ seed:5, ...opts }); g.begin([weapon,0],map); while (g.s.phase==='count') g.tick(pack({ map, weapon }),NEUTRAL); const [a,b]=g.s.f; b.wait=1e9; b.x=b.z=b.face=0; a.x=0; a.z=d; a.face=Math.PI; g.events.length=0; g.keys={ map, weapon }; return g; };
const run=(g, k, press=() => ({}), each=() => {}) => { const [a,b]=g.s.f; g.begins(b,a,k); for (let i=0;i<500&&(b.state==='attack'||g.s.freeze>0);i++) { g.tick(pack({ ...g.keys, ...press(b.t,b,a) }),NEUTRAL); each(b,a); } return g; };
const of=(g, k, by=0) => g.events.filter(e => e.kind===k&&e.by===by);

test('mounted: he can be chosen in practice, with a Tank’s health and one and a half times his damage', () => {
  const m=mobOf('mounted'); assert.equal(m.Sim,MountedSim); assert.equal(m.bot,false); assert.equal(MOBS.filter(x => x.id==='mounted').length,1);
  const f=face(3).s.f[1]; assert.deepEqual([f.most,f.health,f.brim],[80,80,100]); assert.deepEqual(COMBO.map(k => M[k].hits[0].damage),KNIGHT.damage.map(x => x*1.5)); });
test('mounted: every pose is whole, and no hoof goes through the floor', () => { for (const [k,m] of [...Object.entries(M),...Object.entries(MOUNTED_CLIPS)]) for (let t=0;t<=m.total;t+=1/20) { const L=bossBones(bossPose(m,t)); for (const [n,b] of Object.entries(L)) if (b?.at) assert.ok([...b.at,...(b.y||[])].every(Number.isFinite),`${k} ${t} ${n}`); } assert.ok(PARTS.length>30); });
test('mounted: every blow of the combo hits near and far, and can be blocked and parried, except the hooves, which only a dodge helps against', () => {
  for (const k of COMBO) { for (const d of [1.7,2.2,2.8]) assert.equal(of(run(face(d),k),'hit').length,1,`${k} at ${d}`); const at=M[k].hits[0].at; assert.equal(UNPARRYABLE.includes(k),k==='trample'); if (k==='trample') { for (const block of [() => true,t => t>at-.08]) { const g=run(face(2.3),k,t => ({ block:block(t) })); assert.equal(of(g,'block').length+of(g,'parry').length,0); assert.equal(of(g,'hit').length,1); } continue; }
    assert.equal(of(run(face(2.3),k,() => ({ block:true })),'block').length,1,k); const g=run(face(2.3),k,t => ({ block:t>at-.08&&t<at+.3 })); assert.equal(of(g,'parry').length,1,k); assert.equal(g.s.f[1].state,'recoil'); assert.equal(g.s.f[1].posture,KNIGHT.parried); } });
test('mounted: the charge goes through a block and a parry, hits once, and rides on past the player', () => {
  assert.ok(UNPARRYABLE.includes('ridedown'));
  for (let w=0;w<WEAPON_IDS.length;w++) for (const d of [5,8]) for (const press of [() => ({}),() => ({ block:true }),(t,b,a) => ({ block:Math.hypot(a.x-b.x,a.z-b.z)<2.3 })]) { const g=face(d,{ map:1 },w); g.s.f[1].z=-d; g.s.f[0].z=0; let past=-9; run(g,'ridedown',press,b => { past=Math.max(past,b.z); });
    assert.equal(of(g,'hit').length,1); assert.equal(of(g,'block').length+of(g,'parry').length,0); assert.equal(g.s.f[0].health,RULES.health-M.ridedown.hits[0].damage); assert.ok(past>2.5,`${past}`); } });
test('mounted: with a wall behind the player the charge still reaches them, and he stays on the floor', () => { const edge=FLOORS[1]; let z=0; const g=face(4,{ map:1 }); while (g.open(0,z+.1)>CHARGE.beyond) z+=.1; g.s.f[0].z=z; g.s.f[1].z=z-9; run(g,'ridedown',() => ({}),b => assert.ok(g.open(b.x,b.z)>0)); assert.equal(of(g,'hit').length,1,`${edge.id}`); });
test('mounted: a roll, a dash or a run to the side gets away from the charge', () => {
  const near=(b,a) => Math.hypot(a.x-b.x,a.z-b.z);
  for (const way of [-1,1]) for (const [name,press] of [['roll',(t,b,a) => ({ side:way, roll:near(b,a)<3.4 })],['dash',(t,b,a) => ({ side:way, dash:near(b,a)<3.4 })],['run',t => ({ side:t>.6?way:0, sprint:t>.6 })]]) { const g=face(5,{ map:1 }); g.s.f[1].z=-8; g.s.f[0].z=0; run(g,'ridedown',press); assert.equal(of(g,'hit').length,0,`${name} ${way}`); } });
test('mounted: his sword is red for long enough before anybody can be hit, and until he brakes', () => { const g=face(5,{ map:1 }); g.s.f[1].z=-4.6; g.s.f[0].z=0; let red=-1, hit=-1; run(g,'ridedown',() => ({}),b => { if (red<0&&reddens(b,b.t)>.9) red=b.t; if (hit<0&&g.events.some(e => e.kind==='hit')) { hit=b.t; assert.ok(rides(b)); } }); assert.ok(hit-red>=.40,`${red} ${hit}`); });
test('mounted: he takes a moment to turn round, as a horse does', () => { const g=face(2.4); const b=g.s.f[1]; b.face=Math.PI; let was=b.face; for (let i=0;i<120;i++) { g.tick(NEUTRAL,NEUTRAL); const d=Math.abs(Math.atan2(Math.sin(b.face-was),Math.cos(b.face-was))); assert.ok(d<=MOUNTED.aim/60*1.3+1e-6); was=b.face; } assert.ok(Math.abs(Math.atan2(Math.sin(b.face),Math.cos(b.face)))<.3); });
test('mounted: nobody stands inside the horse, from the front, the side or behind', () => { for (const a0 of [0,1.57,3.14]) { const g=face(1), [a,b]=g.s.f; b.wait=1e9; for (let i=0;i<90;i++) { b.face=0; if (i===0) { a.x=Math.sin(a0)*3; a.z=Math.cos(a0)*3; } g.tick(pack({ forward:1 }),NEUTRAL); } assert.ok(g.dist()>RULES.radius,`${a0} ${g.dist()}`); } });
test('mounted: ten basic hits beat him with every weapon, and three parries break his posture', () => {
  for (let w=0;w<WEAPON_IDS.length;w++) { const g=face(1.7,{},w), b=g.s.f[1]; let n=0; while (b.health>0) { b.posture=0; g.resolve(0,['slash1','slash2','slash3'][n%3]); n++; } assert.equal(n,10,WEAPON_IDS[w]); }
  assert.equal(Math.ceil(MOUNTED.posture/KNIGHT.parried),3); });
test('mounted: he can be struck from behind, but not at a gallop, and keeps his back turned', () => { const g=face(2.3), [a,b]=g.s.f; a.z=-2.3; a.face=0; assert.ok(g.exposed(b)); g.tick(pack({ attack:true }),NEUTRAL); const was=b.face; for (let i=0;i<120&&!g.events.some(e => e.kind==='hit');i++) g.tick(NEUTRAL,NEUTRAL); assert.ok(b.backed); assert.equal(b.face,was); assert.ok(b.health<b.most);
  const h=face(9,{ map:1 }), c=h.s.f[1]; h.begins(c,h.s.f[0],'ridedown'); while (!rides(c)) h.tick(pack(h.keys),NEUTRAL); assert.ok(!h.exposed(c)); });
test('mounted: he fights by himself with all his moves, stays on every map, and in the rounds of a duel', () => {
  for (let map=0;map<FLOORS.length;map++) { const used=new Set(), g=new MountedSim({ seed:3+map, endless:true }); g.begin([0,0],map); for (let i=0;i<60*70;i++) { g.tick(pack({ map, side:i%200<100?1:-1, forward:i%90<30?1:0 }),NEUTRAL); for (const e of g.events.splice(0)) if (e.kind==='swing'&&e.by===1) used.add(e.move); const f=g.s.f[1]; assert.ok(g.open(f.x,f.z)>-.01); } assert.deepEqual([...used].sort(),[...COMBO,'ridedown'].sort(),`map ${map}`); }
  const h=new MountedSim({ seed:9 }); h.begin([0,0],0); assert.equal(h.goal,RULES.wins); for (let i=0;i<60*200&&h.s.phase!=='over';i++) h.tick(NEUTRAL,NEUTRAL); assert.equal(h.s.phase,'over'); assert.equal(h.s.wins[1],RULES.wins); });
test('mounted: a saved fight log plays back the same fight and names him', () => { const g=new MountedSim({ seed:42, practice:true, mob:'mounted' }), log=new Recorder(g,[0,0],2,42); g.begin([0,0],2); for (let i=0;i<1500;i++) { const a=pack({ map:2, attack:i%50<4, block:i%130>90, side:i%200<60?1:0 }); g.tick(a,NEUTRAL); log.tick(a,NEUTRAL,[]); }
  const L=log.done({}); assert.deepEqual(replay(L,() => {}).s,g.s); assert.match(write(L,68),/Mounted Knight/); });
// A level has none of him yet, so Orc Canyon's Bullhorns are mounted knights here.
const { trail }=await import('../js/island.js'), { LAND, OBJECTS }=await import('../js/canyon-map.js'), { TrollSim }=await import('../js/troll.js'), { wakes }=await import('../js/mounted.js');
const PLACES=LAND.MOBS.map(m => ({ ...m, kind:m.kind==='bullhorn'?'mounted':'troll' })), RIDERS=PLACES.flatMap((m,i) => m.kind==='mounted'?[i]:[]), OTHER={ name:'Troll', Sim:TrollSim, wide:.52, tall:1.25 };
const LEVEL=trail({ land:{ ...LAND, MOBS:PLACES }, objects:OBJECTS, map:6, far:232, boss:{ ...MOUNTED, radius:.8 }, chests:[LAND.CHEST,LAND.CHEST2], kinds:{ troll:OTHER, mounted:{ name:'Mounted Knight', Sim:MountedSim, wide:.75, tall:1.45, turns:2.6, wakes } } });
const alone=k => { const g=new LEVEL.Sim({ seed:4 }); g.begin([0]); for (const i of g.mobs) if (i!==k+1&&i!==g.mobs.length) Object.assign(g.s.f[i],{ state:'dead', health:0, t:9, x:-300, z:-300 }); return g; };
test('mounted: in a level he uses all his moves, charges, and never gets stuck or leaves the ground one can walk on', () => { for (const k of RIDERS) { const g=alone(k), m=g.s.f[k+1], p=g.p, used=new Set(); let r=6, still=0, x=m.x, z=m.z; while (r>1&&!g.path(m,m.x+Math.sin(m.face)*r,m.z+Math.cos(m.face)*r)) r-=.5; Object.assign(p,{ x:m.x+Math.sin(m.face)*r, z:m.z+Math.cos(m.face)*r }); p.lx=p.x; p.lz=p.z; g.wake(k);
  for (let i=0;i<60*50;i++) { p.health=g.most(p); g.tick([pack({ loose:true, side:i%240<120?1:-1, yaw:Math.atan2(m.x-p.x,m.z-p.z) })]); for (const e of g.events.splice(0)) if (e.kind==='swing'&&e.by===k+1) used.add(e.move); assert.ok(g.open(m.x,m.z)>0); still=m.state==='free'&&m.gait>1.5&&Math.hypot(m.x-x,m.z-z)<.002?still+1:0; assert.ok(still<30); x=m.x; z=m.z; } for (const n of ['hew','cross','ridedown']) assert.ok(used.has(n),`${k} ${n}`); } });
test('mounted: in a level he rides to a dead ally, looks at him, searches and rides home', () => { const k=RIDERS[0], g=alone(k), m=g.s.f[k+1], b=g.s.f[k], tasks=[]; Object.assign(b,{ x:m.x+Math.sin(m.face)*5, z:m.z+Math.cos(m.face)*5, t:0 }); b.lx=b.x; b.lz=b.z; for (let i=0;i<60*50;i++) { g.tick([pack({ loose:true })]); if (m.mood==='alert'&&tasks.at(-1)!==m.task) tasks.push(m.task); } assert.deepEqual(tasks.slice(0,3),[1,2,3]); assert.equal(m.mood,'home'); });
test('mounted: at a gallop his hooves beat three times close together and then rest, as in Clarence’s recording', () => { const beats=[]; let phase=0, on=[]; for (let i=0;i<240*3;i++) { phase=(phase+paceOf(CHARGE.speed)/240)%1; tread(phase,CHARGE.speed).feet.forEach((f,k) => { if (f[3]&&on[k]===false&&!(i/240-beats.at(-1)<.03)) beats.push(i/240); on[k]=f[3]; }); }
  const gaps=beats.slice(1).map((t,i) => t-beats[i]), rests=gaps.filter(g => g>.18); assert.ok(gaps.every(g => g<.11||g>.18&&g<.27),gaps.join()); assert.ok(Math.abs(gaps.length/rests.length-3)<.25); });
