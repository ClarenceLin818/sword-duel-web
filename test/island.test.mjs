import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons, pack, RULES, STEP } from '../js/sim.js';
import { IslandSim, ISLAND } from '../js/island.js';
import { MOBS, FIRES, CANNON, SHOT, SPAWN, BOSS, PATHS, at, open, ground } from '../js/island-map.js';
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const game=(opts={}) => { const g=new IslandSim({ seed:4, ...opts }); g.begin([0]); return g; }, look=yaw => pack({ loose:true, yaw });
const put=(g, x, z) => { const p=g.p; Object.assign(p,{ x, z, lx:x, lz:z }); }, run=(g, ticks, press=() => look(0)) => { for (let i=0;i<ticks;i++) g.tick([press(i)]); return g; };
const beat=(g, ...ids) => { for (const i of ids) Object.assign(g.s.f[i],{ state:'dead', health:0, t:9, mood:'home' }); }, all=[1,2,3,4,5,6,7,8,9,10,11,12,13], kinds=(g,k) => g.events.filter(e => e.kind===k);
const beside=(g, i, d) => { const [x,z]=g.s.f[i].home, a=Array.from({ length:16 },(_,k) => k*Math.PI/8).find(a => open(x+Math.sin(a)*d,z+Math.cos(a)*d)&&g.s.f.every((m,n) => !n||n===i||Math.hypot(m.x-x-Math.sin(a)*d,m.z-z-Math.cos(a)*d)>=d)&&Math.abs(ground(x+Math.sin(a)*d,z+Math.cos(a)*d)-ground(x,z))<ISLAND.high); put(g,x+Math.sin(a)*d,z+Math.cos(a)*d); };

test('island: everyone from the drawing is there, on ground where they can stand and fight', () => {
  const count={}; for (const m of MOBS) { count[m.kind]=(count[m.kind]||0)+1; const [x,z]=at(...m.at); assert.ok(open(x,z),m.kind); } assert.deepEqual(count,{ scout:9, sergeant:1, depraved:2, scoutmaster:1, toast:1 });
  assert.ok(open(...at(...SPAWN.at))); const h=[SPAWN.at,FIRES[0].at,FIRES[1].at,CANNON.at].map(a => ground(...at(...a))); for (let i=1;i<4;i++) assert.ok(h[i]>h[i-1]+3); // it climbs from the left to the right
  const g=game(); assert.equal(g.left,13); assert.ok(g.s.f[13].most>g.s.f[1].most); });
test('island: every step of the way can be walked, both ways', () => { const g=game(); beat(g,...all); for (const P of [PATHS[0],[...PATHS[0]].reverse(),PATHS[1],[...PATHS[1]].reverse()]) { put(g,...at(...P[0])); for (const q of P.slice(1)) { const [x,z]=at(...q); let n=0; while (Math.hypot(g.p.x-x,g.p.z-z)>1&&n++<900) g.tick([pack({ loose:true, yaw:Math.atan2(x-g.p.x,z-g.p.z), forward:1 })]); assert.ok(n<900,`stuck on the way to ${q}`); if (g.s.shot>=0) break; } } });
test('island: a mob notices the player within ten metres and brings his whole group, and gives up when the player is far enough away', () => {
  for (const [i,pack_] of [[3,[2,3]],[5,[4,5,6]],[8,[7,8,9,10]]]) { let g=game(); beside(g,i,10.4); if (g.s.f.slice(1).every(m => Math.hypot(m.x-g.p.x,m.z-g.p.z)>ISLAND.sees)) { run(g,1); assert.deepEqual(g.targets(),[]); } g=game(); beside(g,i,9.8); run(g,1); assert.deepEqual(g.targets(),pack_); }
  const g=game(); beside(g,5,6); run(g,30); put(g,...at(...SPAWN.at)); run(g,1); assert.deepEqual(g.targets(),[]); run(g,900); const m=g.s.f[5]; assert.equal(m.mood,'home'); assert.ok(Math.hypot(m.x-m.home[0],m.z-m.home[1])<.3); });
test('island: there is no limit on how many attack at once', () => { const g=game(); beside(g,9,2); let most=0; for (let i=0;i<60*20;i++) { g.p.health=100; g.p.posture=0; g.tick([look(0)]); most=Math.max(most,g.s.f.filter((m,n) => n&&m.state==='attack').length); } assert.ok(most>=3,`only ${most}`); });
test('island: one swing hits everyone it touches, and a blow only reaches those at the same height', () => {
  const g=game(), p=g.p, [a,b]=[g.s.f[4],g.s.f[5]]; beat(g,1,2,3,6); put(g,57,37); p.face=0; g.wake(3); g.wake(4); for (const [m,z] of [[a,.9],[b,1.7]]) { m.x=m.lx=57.1; m.z=m.lz=37+z; g.B[g.s.f.indexOf(m)-1].set.mode='idle'; }
  run(g,60,i => pack({ loose:true, yaw:0, attack:i<3 })); assert.deepEqual(kinds(g,'hit').map(e => e.by).sort(),[4,5]);
  assert.equal(g.level({ x:57, z:37 },{ x:57.1, z:37 }),true); const [cx,cz]=at(...CANNON.at); assert.equal(g.level({ x:57, z:37 },{ x:cx, z:cz }),false); });
test('island: a parry breaks a Scout’s posture, and the critical strike goes to whoever kneels', () => {
  const g=game(), m=g.s.f[1]; beat(g,2,3); put(g,m.x-1.5,m.z); let kneeled=false, struck=false; for (let i=0;i<60*40&&!struck;i++) { const t=m.state==='attack'?.32-m.t:9; if (m.state==='stagger') kneeled=true; g.p.health=100; g.tick([pack({ foe:1, block:m.state==='attack'&&m.t>.05&&i%30<20, attack:m.state==='stagger'&&i%8<3, forward:Math.hypot(m.x-g.p.x,m.z-g.p.z)>1.8?1:0 })]); struck=g.events.some(e => e.kind==='swing'&&e.by===0&&e.move==='critical'); if (!g.stands(1)) break; }
  assert.ok(kinds(g,'parry').length||kinds(g,'block').length); assert.ok(kneeled); assert.ok(struck); });
test('island: a campfire heals only once nobody is after the player, and is where they start again; whoever is beaten stays beaten', () => {
  const g=game(), [x,z]=at(...FIRES[0].at); put(g,x-1.5,z-1.2); g.p.health=40; run(g,3); assert.equal(g.s.fire,-1); assert.ok(g.p.health<=40);
  beat(g,1,4,5,6); g.p.health=40; run(g,120); assert.equal(g.s.fire,0); assert.equal(g.p.health,RULES.health); assert.equal(kinds(g,'rest').length,1);
  put(g,...at(620,215)); run(g,5); const p=g.p; p.health=0; g.set(p,'dead'); run(g,60*RULES.roundEnd+5); assert.equal(g.s.phase,'fight'); assert.equal(g.s.falls,1); assert.equal(g.p.health,100); assert.ok(Math.hypot(g.p.x-x,g.p.z-z)<3); assert.ok(open(g.p.x,g.p.z)); assert.equal(g.left,9); });
test('island: the cannon waits until nobody is after the player, then shoots them to Big Toast, and beating him ends it', () => {
  const g=game(), [x,z]=at(...CANNON.at); g.wake(9); const m=g.s.f[10]; m.x=m.lx=m.home[0]=x-8; m.z=m.lz=m.home[1]=z; put(g,x-2.6,z); run(g,2); assert.equal(g.s.shot,-1); beat(g,...all); run(g,2); assert.ok(g.s.shot>=0);
  run(g,Math.ceil((SHOT.load+SHOT.fly)*60)+3); assert.equal(g.s.shot,-1); assert.ok(g.atTop); assert.equal(g.p.foe,14); assert.deepEqual(g.targets(),[14]); assert.ok(Math.hypot(g.p.x-SHOT.to[0],g.p.z-SHOT.to[2])<.5);
  const b=g.s.f[14]; b.health=4; let n=0; while (g.s.phase==='fight'&&n++<3000) { g.p.health=100; g.p.posture=0; g.tick([pack({ foe:14, forward:g.dist()>1.5?1:0, attack:n%20<3 })]); const [cx,cz]=at(...BOSS.at); assert.ok(Math.hypot(g.p.x-cx,g.p.z-cz)<12.01); }
  assert.equal(g.s.winner,0); run(g,60*RULES.roundEnd+5); assert.equal(g.s.phase,'over'); g.tick([pack({ rematch:true })]); assert.equal(g.s.phase,'fight'); assert.equal(g.left,13); });
test('island: with any buttons nobody leaves the land, and the same seed and buttons give the same game', () => {
  const play=seed => { const g=game({ seed }); let r=seed; const rnd=() => (r=r*16807%2147483647)/2147483647; let b={}; for (let i=0;i<60*90;i++) { if (i%15===0) b={ loose:rnd()<.5, yaw:rnd()*6.28, forward:rnd()*2-.6, side:rnd()*2-1, attack:rnd()<.3, block:rnd()<.3, roll:rnd()<.1, dash:rnd()<.1, jump:rnd()<.1, sprint:rnd()<.3, foe:Math.floor(rnd()*15)-1 }; if (i%600===0) put(g,...at(...[SPAWN,FIRES[0],FIRES[1],...MOBS.slice(0,13)][i/600|0].at).map(v => v+1.6)); g.tick([pack(b)]);
      if (g.s.shot<0) for (const f of g.s.f) assert.ok(open(f.x,f.z)||f.state==='dead',`${f.w} at ${f.x}, ${f.z}`); } return g; };
  for (const s of [3,8]) assert.deepEqual(play(s).s,play(s).s); });
test('island: the buttons can name any of the fourteen as the one to lock on to', () => { const g=game(); for (let i=1;i<=14;i++) { let got; const s=g.step; g.step=([x]) => { got=x.foe; }; g.tick([pack({ foe:i })]); assert.equal(got,i); g.step=s; } });
