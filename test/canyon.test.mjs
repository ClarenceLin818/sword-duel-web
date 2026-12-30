import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons, pack, RULES, copyState } from '../js/sim.js';
import { ISLAND } from '../js/island.js'; import { Session } from '../js/session.js'; import { codeIn, kindOf, newCode } from '../js/net.js'; import { LANDS, landOf } from '../js/lands.js'; import { ranked } from '../js/numbers.js';
import { CanyonSim, CANYON, clear } from '../js/canyon.js';
import { OBJECTS, SOLID } from '../js/canyon-objects.js';
import { MOBS, FIRES, CANNON, SHOT, SPAWN, BOSS, CHEST, CHEST2, LEVER, GATES, WAYS, at, open, ground } from '../js/canyon-map.js';
import { needAll } from '../js/catalog.js'; await needAll();
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const game=(opts={}) => { const g=new CanyonSim({ seed:4, ...opts }); g.begin(Array(opts.players||1).fill(0)); return g; }, look=yaw => pack({ loose:true, yaw }), CHOP=MOBS.length, all=MOBS.slice(1).map((_,k) => k+1);
const put=(g, x, z, i=0) => { Object.assign(g.s.f[i],{ x, z, lx:x, lz:z, vx:0, vz:0 }); }, run=(g, ticks, press=() => look(0)) => { for (let i=0;i<ticks;i++) g.tick(g.seats.map((_,k) => press(i,k))); return g; };
const beat=(g, ...ids) => { for (const i of ids) Object.assign(g.s.f[i],{ state:'dead', health:0, t:9, mood:'home' }); }, kinds=(g, k) => g.events.filter(e => e.kind===k), USE=pack({ loose:true, map:ISLAND.box.button });
const walk=(g, x, z, near=1) => { let n=0; while (Math.hypot(g.p.x-x,g.p.z-z)>near&&n++<900) g.tick([pack({ loose:true, yaw:Math.atan2(x-g.p.x,z-g.p.z), forward:1 })]); return n<900; };

test('canyon: everyone is there, on ground where they can stand and fight, and it climbs all the way', () => {
  const count={}; for (const m of MOBS) { count[m.kind]=(count[m.kind]||0)+1; for (const [x,z] of m.patrol||[m.at]) { assert.ok(open(x,z),`${m.kind} ${x} ${z}`); if (m.kind!=='chop') for (let a=0;a<6.28;a+=.8) assert.ok(Math.abs(ground(x+Math.cos(a)*.6,z+Math.sin(a)*.6)-ground(x,z))<.3); } } assert.deepEqual(count,{ orcclub:6, orcaxe:5, troll:4, bullhorn:2, chop:1 });
  const h=[SPAWN.at,FIRES[0].at,FIRES[1].at,CANNON.at].map(a => ground(...a)); for (let i=1;i<4;i++) assert.ok(h[i]>h[i-1]+3); assert.equal(MOBS.at(-1).kind,'chop'); });
test('canyon: a player can walk up to everybody and everything without the shortcut, also to the Trolls above the way', () => {
  const Q=.2, key=(i,j) => i+','+j, got=new Set([key(Math.round(SPAWN.at[0]/Q),0)]), todo=[[Math.round(SPAWN.at[0]/Q),0]];
  while (todo.length) { const [i,j]=todo.pop(), h=ground(i*Q,j*Q); for (const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) { const u=i+a, v=j+b, k=key(u,v); if (got.has(k)||!open(u*Q,v*Q)||Math.abs(ground(u*Q,v*Q)-h)>=.4) continue; got.add(k); todo.push([u,v]); } }
  const near=([x,z], r) => { for (let i=Math.round((x-r)/Q);i*Q<=x+r;i++) for (let j=Math.round((z-r)/Q);j*Q<=z+r;j++) if (got.has(key(i,j))&&Math.hypot(i*Q-x,j*Q-z)<=r) return true; return false; };
  for (const m of MOBS.slice(0,-1)) for (const p of m.patrol||[m.at]) assert.ok(near(p,.3),`${m.kind} ${p}`);
  for (const [p,r] of [[CHEST.at,ISLAND.box.near],[CHEST2.at,ISLAND.box.near],[LEVER.at,CANYON.lever.near],[CANNON.at,ISLAND.board]]) assert.ok(near(p,r-.2),`${p}`); });
test('canyon: every way can be walked in both directions, and the shortcut only once its gates are open', () => {
  for (const W of WAYS) { const g=game(); beat(g,...all); if (W.kind==='run') g.s.lever=9; for (const P of [W.p,[...W.p].reverse()]) { let from=P[0]; const o=open(from[0],from[1],true)?0:2.4/Math.hypot(P[1][0]-from[0],P[1][1]-from[1]); put(g,from[0]+(P[1][0]-from[0])*o,from[1]+(P[1][1]-from[1])*o); /* not in the middle of a fire */ for (const q of P.slice(1)) { const fire=FIRES.some(f => Math.hypot(f.at[0]-q[0],f.at[1]-q[1])<2)||q[0]>211; assert.ok(walk(g,q[0],q[1],fire?3.2:1.2),`${W.kind}: stuck from ${from} to ${q} at ${g.p.x.toFixed(1)}, ${g.p.z.toFixed(1)}`); if (g.p.shot>=0) return; from=q; } } }
  const g=game(); beat(g,...all); for (const { at:[x,z], dir:[u,w] } of GATES) { put(g,x-u*2,z-w*2); assert.ok(!walk(g,x+u*2,z+w*2,.8)); assert.ok(!clear([x-u*2,ground(x,z)+1.6,z-w*2],[x+u*2,ground(x,z)+1.6,z+w*2],g.shut)); assert.ok(clear([x-u*2,ground(x,z)+1.6,z-w*2],[x+u*2,ground(x,z)+1.6,z+w*2],[])); } });
test('canyon: what stands in the way and what hides a player are what is drawn', async () => { const now=await (await import('../tools/canyon-objects.mjs')).objects(); assert.deepEqual(OBJECTS,now.objects,'run node tools/canyon-objects.mjs'); assert.deepEqual(SOLID,now.solid); });
test('canyon: the lever opens both gates, once and for everybody', () => {
  const g=game({ players:2 }); beat(g,...all); const [x,z]=LEVER.at; put(g,x-1,z-1); assert.equal(g.offer,'Pull the lever'); run(g,1,(i,k) => k?look(0):USE); assert.equal(kinds(g,'lever').length,1); assert.equal(g.spot,''); assert.ok(!g.through);
  run(g,Math.ceil(CANYON.lever.opens*120)+2); assert.ok(g.through); assert.equal(g.shut.length,0); for (const G of GATES) assert.ok(g.open(...G.at)>0); assert.equal(g.found,'gates'); });
test('canyon: the big chest holds a fourth healing pot and the small one Souls, for each player, and both stay after a fall', () => {
  const g=game({ players:2 }); beat(g,...all); const near=C => { const [x,z]=C.at, [X,Z]=C.face, d=Math.hypot(X-x,Z-z); return [x+(X-x)/d*1.4,z+(Z-z)/d*1.4]; };
  for (const i of g.seats) { put(g,...near(CHEST),i); g.be(i); const press=() => { run(g,1,(_,k) => g.seats[k]===i?USE:look(0)); run(g,140); g.be(i); }; if (!i) { assert.equal(g.offer,'Open the chest'); press(); assert.ok(!g.p.more); } assert.equal(g.offer,'Pick up the healing pot'); press(); assert.equal(g.s.f[i].pots,4); assert.ok(g.s.f[i].more); }
  for (const i of g.seats) { put(g,...near(CHEST2),i); g.be(i); const had=g.p.souls; for (let n=i?1:0;n<2;n++) { assert.equal(g.s.f[i].souls,had); g.be(i); assert.equal(g.offer,n?'Pick up the Souls':'Open the chest'); run(g,1,(_,k) => g.seats[k]===i?USE:look(0)); run(g,140); } assert.equal(g.s.f[i].souls-had,CANYON.purse); g.be(i); assert.equal(g.spot,''); }
  g.be(0); assert.equal(kinds(g,'open').length,2); g.arrive(0,0); assert.equal(g.s.f[0].pots,4); assert.ok(g.s.f[0].rich); assert.equal(g.s.f[0].gun,false); });
test('canyon: a player starts with nothing, and every mob pays', () => {
  const g=game(); assert.deepEqual([g.p.souls,g.p.pots,g.p.gun],[0,3,false]); assert.deepEqual(MOBS.map(m => ranked(m.kind,1).souls).filter(n => !(n>0)),[]); });
test('canyon: a Troll on his ledge throws spears down at a player whom he can not reach, and they strike whoever is in the way', () => {
  const k=MOBS.findIndex(m => m.kind==='troll'&&m.at[0]===181), g=game({ players:2 }); beat(g,...all.filter(i => i!==k+1)); put(g,174,-4); put(g,150,8,g.seats[1]); g.wake(k,0); run(g,900); const t=kinds(g,'hit').filter(e => e.vs===k+1);
  assert.ok(t.length>=3&&t.every(e => e.move==='javelin'),'he throws, and never comes down: '+t.map(e => e.move)); assert.ok(ground(g.s.f[k+1].x,g.s.f[k+1].z)>19); assert.ok(ground(181,-4)-ground(174,-4)>2);
  const h=game({ players:2 }); beat(h,...all.filter(i => i!==k+1)); put(h,172,-4); put(h,175,-4,h.seats[1]); h.wake(k,0); run(h,420); assert.ok(h.events.some(e => ['hit','block'].includes(e.kind)&&e.vs===k+1&&e.by===h.seats[1])); });
test('canyon: the catapult takes a player into The Bonepit, where Big Chop waits, and his axe stays inside', () => {
  const g=game(); beat(g,...all); put(g,CANNON.at[0]-5,0); assert.ok(walk(g,...CANNON.at,2)||g.p.shot>=0); run(g,30); assert.ok(g.p.shot>=0); run(g,Math.ceil((SHOT.load+SHOT.fly)*120)+60); assert.ok(g.p.top); assert.equal(g.p.shot,-1); assert.equal(g.giant,CHOP);
  for (let i=0;i<120*40;i++) { g.p.health=100; g.p.state==='dead'&&assert.fail('fell'); const m=g.s.f[CHOP]; g.tick([pack({ loose:true, yaw:Math.atan2(g.p.x-m.x,g.p.z-m.z)+1.2, forward:1 })]); for (const f of [g.p,g.s.f[CHOP]]) assert.ok(Math.hypot(f.x-BOSS.at[0],f.z-BOSS.at[1])<=12.05); }
  assert.ok(g.s.f[CHOP].mood==='after'); assert.ok(kinds(g,'bounce').length&&kinds(g,'caught').length,'he throws his axe and catches it'); assert.ok(kinds(g,'hit').some(e => e.vs===CHOP)); });
test('canyon: beating Big Chop is the end', () => { const g=game(); beat(g,...all); put(g,...[BOSS.at[0]-3,0]); g.p.top=true; g.wake(CHOP-1,0); const m=g.s.f[CHOP]; let n=0; while (m.state!=='dead'&&n++<2000) { m.health=1; g.p.health=100; g.tick([pack({ loose:true, yaw:Math.atan2(m.x-g.p.x,m.z-g.p.z), forward:1, attack:n%30<3 })]); } assert.equal(m.state,'dead'); run(g,600); assert.notEqual(g.s.phase,'fight'); });
test('canyon: the state can be copied and played again to the same end, with four players', () => {
  const g=game({ players:4 }); g.wake(0,0); run(g,300,(i,k) => pack({ loose:true, yaw:1.5+k*.1, forward:1, attack:i%50<3 })); const was=copyState(g.s), press=(i,k) => pack({ loose:true, yaw:1.5+k*.2, forward:1, attack:i%40<3 }); run(g,300,press); const end=JSON.stringify(g.s); g.s=was; run(g,300,press); assert.equal(JSON.stringify(g.s),end);
  assert.ok(g.sound(g.s,g.seats.map(i => g.s.f[i]))); });
test('canyon: friends keep in step over a poor connection, with a Troll throwing, a lever pulled and Big Chop awake, and a broken state is refused', () => {
  const N=3, idle=look(0); let r=9, now=0, longest=0; const rnd=() => (r=r*16807%2147483647)/2147483647, mail=[], seats=game({ players:N }).seats, stage=eye => { const g=game({ players:N, eye }); beat(g,...all.filter(i => ![11,14].includes(i))); put(g,174,-4); put(g,167,9.5,g.seats[1]); put(g,258,0,g.seats[2]); g.s.f[g.seats[2]].top=true; g.wake(13,0); g.wake(CHOP-1,g.seats[2]); return g; };
  const ss=seats.map((eye,me) => new Session(stage(eye),me,2,idle,(m,to) => { const d=JSON.stringify(m); longest=Math.max(longest,d.length); if (rnd()>.05) mail.push([now+40+rnd()*80,me,to??(me?0:1),d]); },() => now,N,1));
  const post=() => { for (let k=mail.length-1;k>=0;k--) if (mail[k][0]<=now) { const [,from,to,d]=mail.splice(k,1)[0]; ss[to].receive(JSON.parse(d),from); } }, press=(k,i) => k===1&&i>20&&i<30?USE:pack({ loose:true, yaw:i/50+k, forward:k===1?0:1, attack:i>60&&i%45<3, block:i>60&&i%90>70 });
  for (let i=0;i<600;i++) { now+=1000/60; post(); if (i===300) for (const s of [ss[1].sim.s,...ss[1].snaps.values()]) s.f[0].health-=9; ss.forEach((s,k) => s.update(1/60,() => press(k,i))); } for (let i=0;i<60;i++) { now+=16; post(); ss.forEach(s => s.update(0,() => idle)); }
  const t=Math.min(...ss.map(s => s.known))-2, [a,...rest]=ss.map(s => JSON.stringify(s.snaps.get(t))); for (const b of rest) assert.equal(b,a); assert.ok(JSON.parse(a).lever>0); assert.ok(ss[1].stats.repairs>=1); assert.ok(longest<15000);
  const s=new Session(game({ players:2, eye:seats[1] }),1,2,idle,() => {},() => 0,2,1), g=game({ players:2 }), send=change => { s.sync=null; const x=JSON.parse(JSON.stringify(g.s)); change(x); const d=JSON.stringify(x); s.parts=null; for (let i=0;i*9000<d.length;i++) s.receive({ t:'p', n:1, k:x.tick, i, of:Math.ceil(d.length/9000), d:d.slice(i*9000,(i+1)*9000) }); return !!s.sync; };
  assert.ok(send(() => {})); for (const bad of [x => { x.lever='a'; }, x => { x.small=null; }, x => { x.f[0].more=1; }, x => { x.f[0].take2='x'; }]) assert.ok(!send(bad)); });
test('canyon: an invite to it says what it is, and each level has its own words', () => {
  const c=newCode('canyon'); assert.equal(kindOf(c),'canyon'); assert.equal(codeIn('#'+c),c); assert.equal(landOf('canyon').Sim,CanyonSim); assert.equal(landOf('boss'),undefined);
  for (const L of LANDS) { const g=new L.Sim({ seed:1 }); g.begin([0]); assert.equal(g.left,L.others); assert.equal(g.s.map,L.map); assert.equal(g.name(L.others+1),L.boss); assert.equal(L.pots(g.p),g.p.pots); } });
test('canyon: a Troll’s spear is told as his spear, not as a weapon a player threw', () => {
  const g=game(), i=g.land.MOBS.findIndex(m => m.kind==='troll')+1, J=g.judge(i); while (g.s.phase==='count') g.tick([NEUTRAL]); const m=g.s.f[i], p=g.p; Object.assign(m,{ flyX:p.x, flyZ:p.z }); g.events.length=0; J.resolve(1,'throw'); const e=g.events.find(q => q.kind==='hit'); assert.equal(e.move,'javelin'); });
