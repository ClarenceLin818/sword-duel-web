import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons, pack, copyState, RULES } from '../js/sim.js';
import { BOSS } from '../js/boss.js';
import { IslandSim, ISLAND, seat, playerAt } from '../js/island.js';
import { MOBS, CANNON, CHEST, SHOT, SPAWN, at, open } from '../js/island-map.js';
import { Session } from '../js/session.js';
import { codeIn, kindOf, newCode } from '../js/net.js';
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const TOAST=14, MASTER=13, all=MOBS.map((_,k) => k+1).slice(0,13), idle=pack({ loose:true });
const game=(players=2, opts={}) => { const g=new IslandSim({ seed:4, players, ...opts }); g.begin(Array(players).fill(0)); return g; }, us=g => g.seats.map(i => g.s.f[i]);
const put=(f, x, z) => Object.assign(f,{ x, z, lx:x, lz:z }), beat=(g, ...ids) => { for (const i of ids) Object.assign(g.s.f[i],{ state:'dead', health:0, t:9, mood:'home' }); }, kinds=(g,k) => g.events.filter(e => e.kind===k);
const run=(g, n, press=() => []) => { for (let i=0;i<n;i++) { const b=press(i); g.tick(g.seats.map((_,k) => b[k]===undefined?idle:b[k])); } return g; }, go=(yaw, o={}) => pack({ loose:true, yaw, ...o });
const kill=(g, i) => { g.s.f[i].health=0; g.set(g.s.f[i],'dead'); };
const flat=(g, ...ds) => ds.forEach((d,k) => { const p=g.s.f[seat(k)]; put(p,57,34+d); p.face=0; }); // on the level ground by the first campfire, in a row along z

test('together: everyone starts on the beach on ground they can stand on, and the numbers of the fighters are clear', () => {
  assert.deepEqual([0,1,2,3].map(seat),[0,15,16,17]); assert.deepEqual([0,15,16,17,1,14].map(playerAt),[0,1,2,3,-1,-1]);
  for (const n of [2,3,4]) { const g=game(n); assert.equal(g.s.f.length,14+n); assert.deepEqual(g.crew,g.seats); for (const p of us(g)) assert.ok(open(p.x,p.z)); run(g,30); for (const [i,p] of us(g).entries()) for (const q of us(g).slice(i+1)) assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>1); assert.deepEqual(g.s.again,Array(n).fill(false)); } });
test('together: each enemy comes only for a player he has seen himself, and goes for whoever hits him', () => {
  const g=game(); beat(g,...all.filter(i => i!==4)); const m=g.s.f[4], [a,b]=us(g); put(m,57,37); m.home=[57,37]; m.face=m.eyes=0; put(b,57,43); put(a,57,33); run(g,1); assert.ok(g.after(4)); assert.equal(m.hunts,15); // a stands behind him
  g.B[3].set.mode='idle'; m.health=99; put(a,m.x,m.z-1.2); a.face=0; for (let i=0;i<60&&m.hunts;i++) run(g,1,() => [go(0,{ attack:i<3 })]); assert.equal(m.hunts,0); assert.equal(kinds(g,'hit')[0].vs,0); });
test('together: when the one he is after falls or gets away he turns to another player he sees, or else goes home', () => {
  for (const seen of [true,false]) { const g=game(); beat(g,...all.filter(i => i!==4)); const m=g.s.f[4], [a,b]=us(g); put(m,57,37); m.home=[57,37]; m.face=m.eyes=0; g.B[3].set.mode='idle'; put(a,57,41); if (seen) put(b,57,45); g.wake(3,0); run(g,2); assert.equal(m.hunts,0); kill(g,0); run(g,2); assert.equal(m.mood==='after',seen); if (seen) assert.equal(m.hunts,15); } });
test('together: friends can’t hurt each other, also with the shotgun', () => { const g=game(3); beat(g,...all); flat(g,0,1.2,2.4); us(g)[0].gun=true; run(g,90,i => [go(0,{ attack:i<3, map:i===50?1:0 })]); assert.equal(kinds(g,'blast').length,1); assert.ok(us(g).every(p => p.health===100)); });
test('together: one swing of an enemy hits everyone it touches, each once', () => {
  const g=game(); beat(g,...all.filter(i => i!==4)); const m=g.s.f[4], [a,b]=us(g); put(m,57,37); m.home=[57,37]; m.face=0; put(a,56.65,38.1); put(b,57.35,38.1); g.wake(3,0); g.B[3].step=() => ({ attack:false }); g.be(0); g.J[3].start(m,'slash1'); run(g,40); const hits=kinds(g,'hit'); assert.deepEqual(hits.map(e => e.by).sort((x,y) => x-y),[0,15]); assert.ok(hits.every(e => e.vs===4)); });
test('together: whoever falls is back on the beach alone after a few seconds with full pots, and the others and the beaten enemies stay as they are', () => {
  const g=game(), [a,b]=us(g); beat(g,1,2,3); put(b,...at(...CANNON.at).map(v => v-6)); a.pots=0; a.gun=true; a.x+=8; kill(g,0); const was=b.x; run(g,60*ISLAND.again-10); assert.equal(g.s.f[0].state,'dead'); assert.equal(g.s.phase,'fight'); run(g,15);
  const p=g.s.f[0]; assert.equal(p.health,100); assert.equal(p.pots,3); assert.ok(p.gun); assert.equal(p.falls,1); assert.ok(Math.hypot(p.x-at(...SPAWN.at)[0],p.z-at(...SPAWN.at)[1])<1); assert.equal(g.s.falls,1); assert.equal(b.x,was); assert.equal(g.s.f[15],b); assert.equal(g.left,10); assert.deepEqual(kinds(g,'round').map(e => e.by),[0]); });
test('together: the pots, the shotgun and its wait are everyone’s own, and the chest has one for each', () => {
  const g=game(), [a,b]=us(g); beat(g,...all); a.health=b.health=20; run(g,70,i => [go(0,{ rematch:!i })]); assert.deepEqual([a.pots,b.pots,a.health,b.health],[2,3,70,20]);
  const [x,z]=at(...CHEST.at), [fx,fz]=at(...CHEST.face), d=Math.hypot(fx-x,fz-z), sx=x+(fx-x)/d*1.6, sz=z+(fz-z)/d*1.6; put(a,sx,sz); run(g,90,() => [go(0,{ map:6 }),go(0,{ map:6 })]); assert.ok(a.gun&&!b.gun); put(a,57,34); put(b,sx,sz); run(g,90,() => [go(0),go(0,{ map:6 })]); assert.ok(b.gun); assert.equal(kinds(g,'open').length,1); assert.deepEqual(kinds(g,'found').map(e => e.by),[0,15]);
  put(b,57,30); a.face=0; run(g,20,i => [go(0,{ map:i?0:1 })]); assert.ok(a.ready>g.s.now+8); assert.ok(b.ready<=g.s.now); });
test('together: only one critical strike for each time an enemy kneels', () => {
  const g=game(), m=g.s.f[4], [a,b]=us(g); beat(g,...all.filter(i => i!==4)); m.health=200; put(m,57,37); m.home=[57,37]; put(a,57,35.8); put(b,57,38.2); a.face=0; b.face=Math.PI; g.wake(3,0); g.J[3].breaks(1); run(g,8,() => [go(0),go(Math.PI)]); assert.equal(g.marked(15,Math.PI),4); assert.equal(g.marked(0,0),4);
  run(g,4,() => [go(0,{ attack:true }),go(Math.PI)]); assert.equal(a.move,'critical'); assert.equal(g.marked(15,Math.PI),-1); run(g,60,() => [go(0),go(Math.PI)]); assert.deepEqual(kinds(g,'hit').filter(e => e.move==='critical').map(e => e.vs),[0]); });
test('together: the Scoutmaster holds one player at a time, and the other can fight him meanwhile', () => {
  const g=game(); beat(g,...all.slice(0,12)); const m=g.s.f[MASTER], [a,b]=us(g); m.face=0; put(a,m.x-.4,m.z+1.2); put(b,m.x+.4,m.z+1.2); g.wake(MASTER-1,0); g.be(0); g.J[MASTER-1].begins(m,a,'grab'); let both=false, most=0; for (let i=0;i<200;i++) { run(g,1); const held=us(g).filter(p => p.state==='held').length; most=Math.max(most,held); if (held>1) both=true; if (held===1) assert.equal(us(g).find(p => p.state==='held').hitBy,MASTER); }
  assert.equal(most,1); assert.ok(!both); assert.equal(kinds(g,'grab').length,1); });
test('together: Big Toast is as strong as in the boss fight for as many, and shrinks with the share he has left when somebody leaves', () => {
  for (const n of [2,3,4]) { const g=game(n), m=g.s.f[TOAST]; assert.deepEqual([m.most,m.brim],BOSS.pair.size[n-1]); m.health=m.most/2; g.tick(g.seats.map((_,k) => k===n-1?null:idle)); assert.deepEqual([m.most,m.brim],BOSS.pair.size[n-2]); assert.equal(m.health,m.most/2); assert.equal(g.crew.length,n-1); run(g,300,() => Array.from({ length:n },(_,k) => k===n-1?null:idle)); assert.equal(g.s.f[seat(n-1)].state,'dead'); }
  const alone=game(1); assert.equal(alone.s.f[TOAST].most,BOSS.health); });
test('together: the cannon takes one at a time, also while a friend is being chased, and Big Toast waits for everyone or for whoever comes near', () => {
  const g=game(), [a,b]=us(g), [x,z]=at(...CANNON.at), T=g.s.f[TOAST]; beat(g,...all.slice(1)); put(a,x-2.6,z); put(b,x-2.5,z+.8); run(g,2); assert.ok(a.shot>=0&&b.shot<0); run(g,200); assert.ok(b.shot>=0); put(b,57,34); b.shot=-1; g.set(b,'free'); run(g,120); assert.ok(a.top); assert.equal(a.state,'free'); run(g,200); assert.equal(T.mood,'home');
  put(b,x-2.6,z); run(g,Math.ceil((SHOT.load+SHOT.fly)*60)+5); assert.ok(b.top); assert.ok(g.after(TOAST)); assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>1);
  const h=game(); beat(h,...all); put(us(h)[0],SHOT.to[0],SHOT.to[2]); us(h)[0].top=true; run(h,30); assert.ok(!h.after(TOAST)); put(us(h)[0],h.s.f[TOAST].x-5,h.s.f[TOAST].z); run(h,2); assert.ok(h.after(TOAST)); assert.equal(h.s.f[TOAST].hunts,0); });
test('together: Big Toast is as good as new once nobody is left with him, but not while somebody is, and beating him wins for all', () => {
  const g=game(), T=() => g.s.f[TOAST]; beat(g,...all); for (const [k,p] of us(g).entries()) { put(p,SHOT.to[0],SHOT.to[2]+k*3); p.top=true; } run(g,2); T().health=300; kill(g,0); run(g,230,() => [idle,go(0)]); us(g)[1].health=100; assert.ok(!g.s.f[0].top); assert.ok(T().health<=300); kill(g,15); run(g,230); assert.equal(T().health,T().most); assert.equal(T().mood,'home');
  T().health=1; const p=g.s.f[0]; put(p,T().x-1.7,T().z); p.top=true; p.face=Math.PI/2; run(g,60,i => [go(Math.PI/2,{ attack:i<3 })]); assert.equal(g.s.phase,'end'); assert.equal(g.s.winner,0); run(g,60*RULES.roundEnd+5); assert.equal(g.s.phase,'over'); const t=g.s.tick; run(g,2,() => [go(0,{ rematch:true })]); assert.equal(g.s.phase,'over'); run(g,2,() => [idle,go(0,{ rematch:true })]); assert.equal(g.s.phase,'fight'); assert.equal(g.left,13); assert.ok(g.s.tick>t); });

const busy=(seed, n) => { let r=seed; const rnd=() => (r=r*16807%2147483647)/2147483647, b=Array(n).fill({}); return i => b.map((_,k) => { if (i%12===k) b[k]={ loose:rnd()<.3, yaw:rnd()*6.28, forward:1-rnd()*.9, side:rnd()*2-1, attack:rnd()<.4, block:rnd()<.3, roll:rnd()<.08, dash:rnd()<.08, jump:rnd()<.08, map:rnd()<.1?1:0, rematch:rnd()<.05, foe:Math.floor(rnd()*15)-1 }; return pack(b[k]); }); };
const PLACES=[[464,310],[945,262],[856,40],[1690,205]], stage=(g, n) => { const [x,z]=at(...PLACES[n]); us(g).forEach((p,k) => { put(p,x+1.2+k*.9,z+1.5); p.gun=true; if (n===3) p.top=true; }); return g; };
test('together: going back to any earlier moment and playing on gives exactly the same game', () => {
  PLACES.forEach((_,n) => { const g=stage(game(3),n), keys=busy(5+n,3), old=[], hist=[]; for (let i=0;i<700;i++) { hist.push(keys(i)); old.push(copyState(g.s)); g.tick(hist[i]); } const end=JSON.stringify(g.s); for (const back of [30,333,650]) { g.s=copyState(old[back]); for (let i=back;i<700;i++) g.tick(hist[i]); assert.equal(JSON.stringify(g.s),end,`place ${n}, from ${back}`); }
    const h=stage(game(3),n); h.s=JSON.parse(JSON.stringify(old[333])); for (let i=333;i<700;i++) h.tick(hist[i]); assert.equal(JSON.stringify(h.s),end,'also on another machine'); }); });
test('together: the copies stay in step over a poor connection, and one that has gone wrong is put right by the host', () => {
  const N=3; let r=9, now=0, longest=0; const rnd=() => (r=r*16807%2147483647)/2147483647, mail=[], ss=[...Array(N).keys()].map(me => new Session(stage(game(N,{ eye:seat(me) }),0),me,2,idle,(m,to) => { const d=JSON.stringify(m); longest=Math.max(longest,d.length); if (rnd()>.05) mail.push([now+40+rnd()*80,me,to??(me?0:1),d]); },() => now,N,1));
  const post=() => { for (let k=mail.length-1;k>=0;k--) if (mail[k][0]<=now) { const [,from,to,d]=mail.splice(k,1)[0]; ss[to].receive(JSON.parse(d),from); } }, keys=ss.map((_,k) => busy(20+k,1));
  for (let i=0;i<900;i++) { now+=1000/60; post(); if (i===400) for (const s of [ss[1].sim.s,...ss[1].snaps.values()]) s.f[0].health-=9; if (i===700) { ss[0].leave(2); } ss.forEach((s,k) => { if (k<2||i<700) s.update(1/60,() => keys[k](i)[0]); }); }
  for (let i=0;i<60;i++) { now+=16; post(); ss.slice(0,2).forEach(s => s.update(0,() => idle)); } const t=Math.min(ss[0].known,ss[1].known)-2, [a,b]=ss.slice(0,2).map(s => s.snaps.get(t)); assert.equal(JSON.stringify(a),JSON.stringify(b)); assert.ok(ss[1].stats.repairs>=1); assert.ok(a.f[16].gone); assert.ok(longest<15000,`${longest} letters in one message`); });
test('together: a state from the host that makes no sense is not taken over', () => {
  const s=new Session(game(2,{ eye:15 }),1,2,idle,() => {},() => 0,2,1), g=game(2), send=change => { s.sync=null; const x=JSON.parse(JSON.stringify(g.s)); change(x); const d=JSON.stringify(x); s.parts=null; for (let i=0;i*9000<d.length;i++) s.receive({ t:'p', n:1, k:x.tick, i, of:Math.ceil(d.length/9000), d:d.slice(i*9000,(i+1)*9000) }); return !!s.sync; };
  assert.ok(send(() => {})); for (const bad of [x => { x.f.pop(); },x => { x.f[3].x=null; },x => { x.f[3].w='sticks'; },x => { x.f[3].hunts=7; },x => { x.f[3].state='grab'; },x => { x.f[15].mark=16; },x => { x.f[0].top=1; },x => { x.minds=null; },x => { x.f[14].move='nope'; },x => { delete x.f[13].leapAt; }]) assert.ok(!send(bad),String(bad)); });
test('together: the invite says that it is for Scout Island', () => { const c=newCode('isle'); assert.equal(kindOf(c),'isle'); assert.equal(codeIn('#'+c),c); });
test('together: each player can be locked on to a mob of his own who has not noticed anybody, and none of them notices', () => {
  const g=game(), [a,b]=us(g), behind=(p,i) => { const m=g.s.f[i], d=m.face+Math.PI; put(p,m.x+Math.sin(d)*4,m.z+Math.cos(d)*4); }; beat(g,...all.filter(i => i!==5&&i!==8)); behind(a,5); behind(b,8);
  run(g,60,() => [pack({ foe:5 }),pack({ foe:8 })]); assert.deepEqual([a.foe,b.foe],[5,8]); assert.ok(!g.mobs.some(i => g.after(i)));
  for (const [p,i] of [[a,5],[b,8]]) { const m=g.s.f[i]; assert.ok(Math.cos(Math.atan2(m.x-p.x,m.z-p.z)-p.face)>.99); } });
