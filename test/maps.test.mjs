// What has to be true of every map, whichever it is: a new one is checked by this as soon as its card is in catalog.js. And of the list itself: names, numbers, files, and that each level works without the others.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { execFile } from 'node:child_process'; import { promisify } from 'node:util';
import { CARDS, LEVELS, ARENAS, ENEMIES, CHIEFS, WEAPONS, TOOLS, ITEMS, poolOf, filesOf, has, need, needAll } from '../js/catalog.js';
import { Sim, loadWeapons, pack, tidied, thought, NEUTRAL, MOST, MAP_IDS, FLOORS, WEAPON_IDS, UNPARRYABLE } from '../js/sim.js';
import { CAST, ROADS } from '../js/registry.js'; import { RUN, drawn, runCard } from '../js/run.js'; import { stageOf, runOf } from '../js/lands.js'; import { DEFAULT_KEYS } from '../js/input.js';
import { Session } from '../js/session.js'; import { Recorder, replay, write, read } from '../js/log.js';
const early=LEVELS.filter(l => has({ level:l.id })).length; await needAll();
import { LANDS, landOf } from '../js/lands.js'; import { PICTURES } from '../js/level-map.js'; import { SPOTS } from '../js/jump-spots.js'; import { TIERS } from '../js/numbers.js'; import { MOBS } from '../js/mobs.js'; import { BOSSES } from '../js/bosses.js';
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const file=f => new URL('../'+f,import.meta.url), once=(list, what) => assert.equal(new Set(list).size,list.length,`${what}: ${list}`), game=(id, more={}) => { const g=new (landOf(id).Sim)({ seed:4, ...more }); g.begin(Array(more.players||1).fill(0)); return g; };

test('maps: every name in the list is there once, and points to something that exists', () => {
  assert.equal(early,0,'nothing is fetched before it is asked for'); once([...LEVELS,...CHIEFS].map(x => x.id),'ids'); once(ENEMIES.map(e => e.id),'ids of enemies'); // the Scoutmaster is both a mob and a boss, with one id
  once(ARENAS.map(a => a.id),'arenas'); once(CHIEFS.map(b => b.name),'bosses'); once(ENEMIES.map(e => e.name),'enemies'); once(LEVELS.map(l => l.name),'levels'); once(ARENAS.map(a => a.name),'arenas');
  for (const list of [ARENAS,CHIEFS]) assert.deepEqual(list.map(x => x.place),list.map((_,i) => i+1),'the places in the menu are 1, 2, 3 and so on');
  for (const a of ARENAS) { assert.ok(fs.existsSync(file('img/'+a.picture)),a.picture); assert.ok(fs.existsSync(file(`data/${a.id}.json`)),a.id); assert.ok(a.floor.spawn<a.floor.arena); }
  const all=new Set([...ENEMIES,...CHIEFS].map(x => x.id)), floors=new Set(ARENAS.map(a => a.id)); for (const l of LEVELS) { assert.ok(floors.has(l.arena),l.id); for (const d of l.data) assert.ok(floors.has(d),d); for (const c of l.cast) assert.ok(all.has(c),c); once(l.cast,l.id); assert.ok(l.tier in TIERS.damage,`${l.id}: tier ${l.tier}`); } for (const b of CHIEFS) assert.ok(floors.has(b.arena),b.id); });
test('maps: what the cards say is what the files bring', () => {
  for (const e of ENEMIES) assert.ok(CAST[e.id]?.Sim,e.id); for (const b of CHIEFS) { const c=CAST[b.id]; assert.equal(c.kit.spec.name,b.name); assert.equal(ARENAS[c.kit.spec.map].id,b.arena,b.id); assert.equal(!c.kit.spec.hot,!!b.calm,b.id); }
  for (const m of MOBS) if (m.kit) assert.equal(m.kit.spec.name,m.name,m.id); assert.equal(BOSSES.length,CHIEFS.length); assert.deepEqual(Object.keys(ROADS).sort(),LEVELS.map(l => l.id).sort());
  for (const t of TOOLS.concat(ITEMS)) assert.ok(t.key in DEFAULT_KEYS,t.key); for (const w of WEAPONS) assert.ok(fs.readFileSync(file('data/weapons.json'),'utf8').includes(`"${w.id}"`),w.id); });
test('maps: two enemies never use the same name for different moves that can’t be parried', () => { // the rules, the lock-on and the red flash go by the name of the move
  const red={}; for (const x of [...MOBS,...BOSSES]) if (x.kit) for (const k in x.kit.M) (red[k]??=new Map()).set(x.kit.M[k],x.name); for (const [k,owners] of Object.entries(red)) if (owners.size>1) assert.ok(!UNPARRYABLE[k],`${k}: ${[...owners.values()].join(', ')}`); });

for (const L of LANDS) {
  test(`maps, ${L.id}: whoever stands there is on its card, on open ground, with the boss at the end`, () => {
    const g=game(L.id), l=g.land, M=l.MOBS, kinds=[...new Set(M.map(m => m.kind))]; assert.deepEqual([...kinds].sort(),[...L.cast].sort()); assert.equal(M.at(-1).kind,L.cast.at(-1)); assert.equal(CHIEFS.find(b => b.id===L.cast.at(-1)).name,L.boss); assert.equal(M.length-1,L.others); assert.equal(CHIEFS.find(b => b.id===L.cast.at(-1)).arena,L.arena);
    assert.ok(g.open(g.p.x,g.p.z,g.p)>0,'the start'); g.s.f.forEach((f,i) => { if (f.mood&&i<M.length) assert.ok(g.open(f.x,f.z,f)>0,`${f.w}, number ${i}, at ${f.x}, ${f.z}`); }); for (const k of L.finds) assert.ok(k==='gates'?l.GATES.length:k==='gun'?true:g.boxes.some(b => b.holds===k),k); });
  test(`maps, ${L.id}: one can walk from the start to both fires, the chests, everybody on the way and what takes one to the boss`, () => {
    const g=game(L.id), l=g.land, p={ ...g.p, up:0, su:0, out:false, top:false }, H=.4, seen=new Map(), key=(i,j) => i*4000+j, todo=[[Math.round(p.x/H),Math.round(p.z/H)]]; if (g.s.lever!==undefined) g.s.lever=0;
    while (todo.length) { const [i,j]=todo.pop(), y=l.ground(i*H,j*H); for (const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]) { const k=key(i+u,j+v), x=(i+u)*H, z=(j+v)*H; if (seen.has(k)||!(g.open(x,z,p)>0)||Math.abs(l.ground(x,z)-y)>.6) continue; seen.set(k,[x,z]); todo.push([i+u,j+v]); } }
    const all=[...seen.values()], near=([x,z], far, what) => { const d=Math.min(...all.map(([a,b]) => Math.hypot(a-x,b-z))); assert.ok(d<far,`${what}: ${d.toFixed(1)} m short`); };
    for (const f of l.FIRES) near(l.at(...f.at),3,f.name); for (const c of [l.CHEST,l.CHEST2]) if (c&&!c.up) near(l.at(...c.at),2,`chest with ${c.holds}`); g.s.f.forEach((f,i) => { if (f.mood&&i<l.MOBS.length-1&&!f.up&&!l.MOBS[i-1]?.up) near([f.x,f.z],1.5,`${f.w}, number ${i}`); }); const way=l.CANNON||l.DOOR; near(way.at?l.at(...way.at):[way.x,way.z||0],l.CANNON?6:3,'the way to the boss'); });
  test(`maps, ${L.id}: it can be finished, has its sound, barriers and picture, and everything stands on the picture`, async () => {
    const g=game(L.id), l=g.land, P=PICTURES[L.id]; assert.ok(l.PORTAL||g.vows||L.tier===0,'a portal, or an ending of its own'); assert.ok(fs.existsSync(file(`img/level-${L.id}.jpg`))); g.s.f.forEach(f => { if (f?.mood) assert.ok(f.x>P.x&&f.x<P.x+P.w&&f.z>P.z&&f.z<P.z+P.h,f.w); });
    const src=String(L.world), world=/import\('(.*?)'\)/.exec(src)[1].slice(2), code=fs.readFileSync(file('js/'+world),'utf8'); assert.ok(code.includes(`WORLDS.${L.id}=`)&&code.includes(`FORGET.${L.id}=`)); const [,bars]=/'\.\/([\w-]+-barriers\.js)'/.exec(code), [,sound]=/'\.\/([\w-]+-sound\.js)'/.exec(code); assert.ok(fs.readFileSync(file('js/'+bars),'utf8').includes(`LINES.${L.id}=`)); assert.ok(fs.readFileSync(file('js/'+sound),'utf8').includes(`PLANS.${L.id}=`));
    for (const s of SPOTS.filter(s => s.land===L.id)) assert.ok(g.open(s.from[0],s.from[1],g.p)>0,s.name); });
  test(`maps, ${L.id}: its land can be forgotten and comes back the same`, async () => { const l=game(L.id).land, V=JSON.stringify(l.V), n=l.TRI.length; assert.ok(n>1000); l.forget(); assert.equal(l.V.length,0); l.ground(5,0); assert.equal(l.TRI.length,n); assert.equal(JSON.stringify(l.V),V); }); }

// Each in a process of its own, with nothing else fetched: if a level leaned on another one's files, it would play differently there, or not at all.
const PLAY=`const at=f => process.argv[1]+f; const { need, needAll, LEVELS }=await import(at('js/catalog.js')), id=process.argv[2], all=process.argv[3]==='all'; await (all?needAll():need({ level:id },false)); const S=await import(at('js/sim.js')), { landOf }=await import(at('js/lands.js')), { readFileSync }=await import('node:fs'); S.loadWeapons(JSON.parse(readFileSync(new URL(at('data/weapon-stats.json')))));
const g=new (landOf(id).Sim)({ seed:9, god:true }); g.begin([0]); let r=5; const rnd=() => (r=r*16807%2147483647)/2147483647; const M=g.land.MOBS; for (let k=0;k<M.length;k+=3) { const f=g.s.f[k+1]; Object.assign(g.p,{ x:f.x-2, z:f.z, lx:f.x-2, lz:f.z, sx:f.x-2, sz:f.z, up:f.up||0, top:!!f.top, state:'free' }); for (let i=0;i<150;i++) g.tick([S.pack({ loose:true, yaw:Math.PI/2, forward:rnd()<.4?1:0, attack:rnd()<.2, block:rnd()<.2 })]); }
let h=0; for (const c of JSON.stringify(g.s)) h=h*31+c.charCodeAt(0)|0; console.log(h);`;
test('maps: each level plays the same with nothing but its own files as with everything there', async () => { const run=promisify(execFile), play=(id, how) => run(process.execPath,['--input-type=module','-e',PLAY,file('').href,id,how]).then(r => r.stdout.trim());
  for (const l of LEVELS) { const [alone,all]=await Promise.all([play(l.id,'alone'),play(l.id,'all')]); assert.match(alone,/^-?\d+$/); assert.equal(alone,all,l.id); } });

test('maps: a Run draws one map of each tier, the same for the same seed, and only from its tier', () => {
  for (let seed=0;seed<200;seed++) { const m=drawn(seed); assert.deepEqual(m,drawn(seed)); assert.deepEqual(m.map(id => landOf(id).tier),RUN.tiers); } assert.deepEqual(RUN.tiers,[1,2,3]); for (const t of RUN.tiers) { const seen=new Set(); for (let seed=0;seed<400;seed++) seen.add(drawn(seed)[RUN.tiers.indexOf(t)]); assert.deepEqual([...seen].sort(),poolOf(t).sort(),'every map of the pool comes up'); }
  const maps=drawn(3); assert.deepEqual(runCard({ maps, at:1 },1).maps,maps); for (const bad of [null,['isle',...maps.slice(1)],maps.slice(1),[...maps].reverse(),'canyon']) assert.deepEqual(runCard({ maps:bad, at:1 },1).maps.map(id => landOf(id).tier),RUN.tiers); assert.equal(stageOf({ maps, at:2 }).id,maps[2]); assert.equal(runOf({ maps, at:2 }).next,''); });

// ---------- the wider input ----------
const MORE={ tool:5, item:17, emote:31, attack:true, forward:1, side:-1, loose:true, yaw:1.5, weapon:1 };
test('input: tools, items, emotes and more weapons and maps have room, and what is there today is as it was', () => {
  assert.ok(MAP_IDS.length<=MOST.maps&&WEAPON_IDS.length<=MOST.weapons); assert.equal(MAP_IDS.length,FLOORS.length); for (const [k,most] of [['tool',MOST.tools],['item',MOST.items],['emote',MOST.emotes]]) for (const v of [0,1,most]) { const n=pack({ ...MORE, [k]:v }); assert.ok(Number.isSafeInteger(n)); assert.equal(tidied(n),n); assert.equal(tidied(JSON.parse(JSON.stringify(n))),n); }
  for (let map=0;map<MAP_IDS.length;map++) assert.equal(pack({ map, attack:1, forward:1 }),pack({ map, attack:1, forward:1 })|0,'no second half as long as nothing new is used'); for (const bad of [NaN,Infinity,1.5,'x',null,undefined]) assert.equal(tidied(bad),NEUTRAL); });
test('input: the second half reaches a friend, a fight log and its replay whole', () => {
  let now=0; const wire=[], got=[[],[]], make=me => { const g=new Sim({}); const was=g.tick.bind(g); g.tick=(...a) => { if (me===1&&a[0]!==undefined) got[1].push(a[0]); return was(...a); }; g.begin([1,0],0); return new Session(g,me,2,NEUTRAL,m => wire.push([1-me,JSON.stringify(m)]),() => now); }, S=[0,1].map(make), sent=pack(MORE);
  for (let i=0;i<200;i++) { now+=1000/60; for (const [to,m] of wire.splice(0)) S[to].receive(JSON.parse(m),1-to); S[0].update(1/60,() => i%2?sent:NEUTRAL); S[1].update(1/60,() => NEUTRAL); } assert.ok(S[1].inputs[0].slice(0,100).includes(sent)); assert.deepEqual(S[1].inputs[0].slice(0,100),S[0].inputs[0].slice(0,100));
  const g=new Sim({ practice:true }), log=new Recorder(g,[1,0],0); g.begin([1,0],0); for (let i=0;i<200;i++) { const a=i%30<5?sent:NEUTRAL; g.tick(a,NEUTRAL); log.tick(a,NEUTRAL,[]); } const back=read(write({ ...log.done(null), t:null },1)); assert.ok(back.a.includes(sent)); assert.deepEqual(replay(back,() => {}).s,g.s); });
