import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, packInput, FIGHT_RULES, STEP_SECONDS } from '../js/rules/sim.js';
import { LEVEL_ENGINE_RULES } from '../js/engines/level-rules.js'; import { IslandSim, clear } from '../js/content/isle/isle.js';
import { OBJECTS } from '../js/content/isle/isle-objects.js';
import { MOBS, FIRES, TREES, CANNON, SHOT, SPAWN, BOSS, PATHS, at, open, ground } from '../js/content/isle/isle-map.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
import { countOf } from '../js/definitions/items.js';
loadWeapons();
import { due } from './due.js';
const game=(opts={}) => { const g=new IslandSim({ seed:4, ...opts }); g.begin([0]); return g; }, look=yaw => packInput({ loose:true, yaw });
const put=(g, x, z) => { const p=g.p; Object.assign(p,{ x, z, lx:x, lz:z }); }, run=(g, ticks, press=() => look(0)) => { for (let i=0;i<ticks;i++) g.tick([press(i)]); return g; };
const beat=(g, ...ids) => { for (const i of ids) Object.assign(g.s.f[i],{ state:'dead', health:0, t:9, mood:'home' }); }, all=[1,2,3,4,5,6,7,8,9,10,11,12,13], kinds=(g,k) => g.events.filter(e => e.kind===k);
const beside=(g, i, d) => { const [x,z]=g.s.f[i].home, a=Array.from({ length:16 },(_,k) => k*Math.PI/8).find(a => open(x+Math.sin(a)*d,z+Math.cos(a)*d)&&g.s.f.every((m,n) => !n||n===i||Math.hypot(m.x-x-Math.sin(a)*d,m.z-z-Math.cos(a)*d)>=d)&&Math.abs(ground(x+Math.sin(a)*d,z+Math.cos(a)*d)-ground(x,z))<LEVEL_ENGINE_RULES.high); put(g,x+Math.sin(a)*d,z+Math.cos(a)*d); };

test('island: everyone from the drawing is there, on ground where they can stand and fight', () => {
  const count={}; for (const m of MOBS) { count[m.kind]=(count[m.kind]||0)+1; const [x,z]=at(...m.at); assert.ok(open(x,z),m.kind); } assert.deepEqual(count,{ scout:9, sergeant:1, depraved:2, scoutmaster:1, toast:1 });
  assert.ok(open(...at(...SPAWN.at))); const h=[SPAWN.at,FIRES[0].at,FIRES[1].at,CANNON.at].map(a => ground(...at(...a))); for (let i=1;i<4;i++) assert.ok(h[i]>h[i-1]+3); // it climbs from the left to the right
  const g=game(); assert.equal(g.left,13); assert.ok(g.s.f[13].most>g.s.f[1].most); });
test('island: every step of the way can be walked, both ways', () => { const g=game(); beat(g,...all); for (const P of [PATHS[0],[...PATHS[0]].reverse(),PATHS[1],[...PATHS[1]].reverse()]) { put(g,...at(...P[0])); for (const q of P.slice(1)) { const [x,z]=at(...q); let n=0; while (Math.hypot(g.p.x-x,g.p.z-z)>1&&n++<900) g.tick([packInput({ loose:true, yaw:Math.atan2(x-g.p.x,z-g.p.z), forward:1 })]); assert.ok(n<900,`stuck on the way to ${q}`); if (g.p.shot>=0) break; } } });
test('island: a mob sees the player only in a cone in front of him, up to ten metres away, and tells nobody', () => {
  for (const [i,turn,d,seen] of [[1,0,9.8,true],[1,0,10.3,false],[8,.9,3,true],[8,-.9,3,true],[8,1.02,3,false],[8,-1.02,3,false],[8,Math.PI,1,false],[10,0,3,true],[13,0,9,true]]) {
    const g=game(), m=g.s.f[i]; const a=m.face+turn; put(g,m.x+Math.sin(a)*d,m.z+Math.cos(a)*d); assert.equal(g.spots(m),seen,`mob ${i}, ${turn} rad, ${d} m`); g.watch(); assert.equal(m.shock>=0,seen);
    for (let n=1;n<14;n++) if (n!==i) assert.equal(g.s.f[n].shock>=0,g.spots(g.s.f[n]),'each by himself'); } });
test('island: hills and the wall of the cave hide the player', () => {
  const g=game(), m=g.s.f[13], [x,z]=[m.x,m.z]; let hidden=0; for (let a=0;a<6.28;a+=.1) { const d=9.5; m.x=x+Math.sin(a)*4; m.z=z+Math.cos(a)*4; m.face=a; put(g,m.x+Math.sin(a)*d,m.z+Math.cos(a)*d); if (!g.spots(m)) hidden++; } assert.ok(hidden>40,`only ${hidden} of 63`);
  // on every slope: whoever is seen has nothing but air in between, and some are hidden though they stand near and in front
  const h=game(), s=h.s.f[1]; let near=0, blind=0; for (let i=0;i<4000;i++) { const px=400+(i*37)%700, pz=60+(i*53)%300, [u,w]=at(px,pz), a=i*2.4, X=u+Math.sin(a)*8, Z=w+Math.cos(a)*8; if (!open(u,w)||!open(X,Z)||Math.abs(ground(u,w)-ground(X,Z))>=LEVEL_ENGINE_RULES.high) continue; s.x=u; s.z=w; s.face=a; put(h,X,Z); near++; if (!h.spots(s)) blind++; } assert.ok(blind>near*.02&&blind<near*.6,`${blind} of ${near}`); });
test('island: every object hides the player from a mob, but only what covers them completely', () => {
  const g=game(), m=g.s.f[1], look=(x,z,a,near,far) => { m.x=x+Math.sin(a)*near; m.z=z+Math.cos(a)*near; m.face=a+Math.PI; put(g,x-Math.sin(a)*far,z-Math.cos(a)*far); return g.spots(m); };
  // round every tree: behind the trunk the player is hidden, two steps to the side they are seen
  for (const t of TREES) { const [x,z]=at(...t.at); let hid=0, all=0; for (let a=0;a<6.28;a+=.4) { const fx=x+Math.sin(a)*3, fz=z+Math.cos(a)*3, bx=x-Math.sin(a)*1.1, bz=z-Math.cos(a)*1.1; if (Math.abs(ground(fx,fz)-ground(bx,bz))>.8) continue; all++; if (!look(x,z,a,3,1.1)) hid++; } assert.ok(all>3&&hid>all*.7,`${hid} of ${all} behind the tree at ${t.at}`); }
  const [x,z]=at(...TREES[0].at); let open_=0; for (let a=0;a<6.28;a+=.4) { look(x,z,a,3,1.1); g.p.x+=Math.cos(a)*1.6; g.p.z-=Math.sin(a)*1.6; if (g.spots(m)) open_++; } assert.ok(open_>10,`only ${open_} of 16 beside the tree`);
  const [fx,fz]=at(...FIRES[0].at); for (let a=0;a<6.28;a+=.7) assert.ok(clear([fx+Math.sin(a)*2,ground(fx,fz)+1.6,fz+Math.cos(a)*2],[fx-Math.sin(a)*2,ground(fx,fz)+1.6,fz-Math.cos(a)*2]),'a campfire is too low to hide anyone'); });
test('island: the objects that block sight are the ones that are drawn', async () => { const { objects }=await import('../tools/isle-objects.mjs'); assert.deepEqual(OBJECTS,await objects(),'run node tools/isle-objects.mjs'); });
test('island: a mob who has not noticed the player can be locked on to, and learns nothing from it', () => {
  const g=game(), m=g.s.f[5], a=m.face+Math.PI, others=n => { const f=g.s.f[n]; f.eyes=f.face=Math.atan2(f.x-g.p.x,f.z-g.p.z); }; put(g,m.x+Math.sin(a)*5,m.z+Math.cos(a)*5); others(4); others(6);
  run(g,60,() => packInput({ foe:5 })); assert.ok(!g.chased); assert.equal(g.p.foe,5); assert.ok(g.targets().includes(5)); assert.ok(Math.cos(g.toward(g.p,m)-g.p.face)>.99); assert.ok(g.inView(5));
  put(g,m.x+Math.sin(a)*19,m.z+Math.cos(a)*19); assert.ok(!g.targets().includes(5)); assert.ok(!g.targets().includes(14));
  // when the one he is locked on to falls, the rules move on to somebody who is after him, not to the nearest
  put(g,m.x+Math.sin(a)*5,m.z+Math.cos(a)*5); others(4); others(6); run(g,2,() => packInput({ foe:5 })); beat(g,5); const [near,far_]=[4,6].sort((x,y) => Math.hypot(g.s.f[x].x-g.p.x,g.s.f[x].z-g.p.z)-Math.hypot(g.s.f[y].x-g.p.x,g.s.f[y].z-g.p.z)); g.wake(far_-1); run(g,1,() => packInput({ foe:5 })); assert.ok(!g.after(near)); assert.equal(g.p.foe,far_); });
test('island: one mob who is hit from behind turns on the player, and the ones beside him do not', () => {
  const g=game(), m=g.s.f[5]; const a=m.face+Math.PI; put(g,m.x+Math.sin(a)*1.2,m.z+Math.cos(a)*1.2); g.p.face=m.face; let hit=false; for (const n of [4,6]) { const f=g.s.f[n]; f.eyes=f.face=Math.atan2(f.x-g.p.x,f.z-g.p.z); } // the two beside him look away
  m.health=100; run(g,30); assert.ok(!g.after(5)); for (let i=0;i<60&&!hit;i++) { g.tick([packInput({ loose:true, yaw:m.face, attack:i<3 })]); hit=kinds(g,'hit').length>0; } assert.ok(hit); assert.ok(g.after(5)); assert.ok(!g.after(4)&&!g.after(6)); });
test('island: a mob gives up when the player is far enough away', () => {
  const g=game(); beside(g,5,6); g.wake(4); run(g,30); put(g,...at(...SPAWN.at)); run(g,1); assert.deepEqual(g.targets(),[]); run(g,900); const m=g.s.f[5]; assert.equal(m.mood,'home'); assert.ok(Math.hypot(m.x-m.home[0],m.z-m.home[1])<.3); });
test('island: there is no limit on how many attack at once', () => { const g=game(); beside(g,9,2); for (const k of [6,7,8,9]) g.wake(k); let most=0; for (let i=0;i<60*20;i++) { g.p.health=100; g.p.posture=0; g.tick([look(0)]); most=Math.max(most,g.s.f.filter((m,n) => n&&m.state==='attack').length); } assert.ok(most>=3,`only ${most}`); });
test('island: one swing hits everyone it touches, and a blow only reaches those at the same height', () => {
  const g=game(), p=g.p, [a,b]=[g.s.f[4],g.s.f[5]]; beat(g,1,2,3,6); put(g,57,37); p.face=0; g.wake(3); g.wake(4); for (const [m,z] of [[a,.9],[b,1.7]]) { m.x=m.lx=57.1; m.z=m.lz=37+z; m.face=Math.PI; g.B[g.s.f.indexOf(m)-1].set.mode='idle'; }
  run(g,60,i => packInput({ loose:true, yaw:.4, attack:i<3 })); assert.deepEqual(kinds(g,'hit').map(e => e.by).sort(),[4,5]);
  assert.equal(g.level({ x:57, z:37 },{ x:57.1, z:37 }),true); const [cx,cz]=at(...CANNON.at); assert.equal(g.level({ x:57, z:37 },{ x:cx, z:cz }),false); });
test('island: a parry breaks a Scout’s posture, and the critical strike goes to whoever kneels', () => {
  const g=game(), m=g.s.f[1]; beat(g,2,3); put(g,m.x-1.5,m.z); g.wake(0); let kneeled=false, struck=false; for (let i=0;i<60*40&&!struck;i++) { const t=m.state==='attack'?.32-m.t:9; if (m.state==='stagger') kneeled=true; g.p.health=100; g.tick([packInput({ foe:1, block:m.state==='attack'&&m.t>.05&&i%30<20, attack:m.state==='stagger'&&i%8<3, forward:Math.hypot(m.x-g.p.x,m.z-g.p.z)>1.8?1:0 })]); struck=g.events.some(e => e.kind==='swing'&&e.by===0&&e.move==='critical'); if (!g.stands(1)) break; }
  assert.ok(kinds(g,'parry').length||kinds(g,'block').length); assert.ok(kneeled); assert.ok(struck); });
const F=packInput({ loose:true, yaw:0, item:LEVEL_ENGINE_RULES.pot.no });
test('island: a healing pot gives back half the health, there are three of them, and one press drinks one', () => {
  const g=game(), p=g.p, press=() => { run(g,1,() => F); run(g,80); }; beat(g,...all); run(g,3,() => F); assert.equal(countOf(g.p,'pot'),3); assert.equal(kinds(g,'dry').length,1); run(g,30); // nothing to heal
  p.health=20; run(g,1,() => F); run(g,40); assert.equal(p.health,20); run(g,15); assert.equal(p.health,70); assert.equal(countOf(g.p,'pot'),2); run(g,40); assert.equal(g.p.sip,-1); assert.equal(p.health,70);
  press(); assert.equal(p.health,100); assert.equal(countOf(g.p,'pot'),1); p.health=10; run(g,200,() => F); assert.equal(p.health,60); assert.equal(countOf(g.p,'pot'),0); run(g,2); press(); assert.equal(p.health,60); assert.equal(kinds(g,'dry').length,2); });
test('island: whoever drinks walks slowly and can’t attack or block, and a hit or a roll before it works leaves the pot full', () => {
  const g=game(), p=g.p, go=o => packInput({ loose:true, yaw:Math.PI/2, forward:1, ...o }); beat(g,...all); p.health=20; run(g,30,() => go()); const v=Math.hypot(p.vx,p.vz); run(g,20,i => go({ item:+!i, attack:true, block:true, sprint:true })); assert.equal(p.state,'free'); assert.ok(!p.block); assert.ok(Math.hypot(p.vx,p.vz)<v*.6);
  run(g,2,() => go({ roll:true })); assert.equal(p.state,'roll'); assert.equal(g.p.sip,-1); run(g,90); assert.equal(countOf(g.p,'pot'),3); assert.equal(p.health,20);
  run(g,1,() => F); run(g,20); g.set(p,'hit',{ from:'hitL', hitFor:.3 }); run(g,60); assert.equal(countOf(g.p,'pot'),3); assert.equal(p.health,20); assert.equal(kinds(g,'spare').length,2); });
test('island: campfires do nothing, and whoever falls starts on the beach with three pots, also from Big Toast; who is beaten stays beaten', () => {
  const g=game(), [x,z]=at(...FIRES[0].at), [sx,sz]=at(...SPAWN.at); beat(g,1,4,5,6); put(g,x-1.5,z-1.2); g.p.health=40; run(g,120); assert.equal(g.p.health,40);
  for (const top of [false,true]) { if (top) { g.p.top=true; put(g,SHOT.to[0],SHOT.to[2]); g.wake(13); } g.p.bag={ ...g.p.bag, pot:1 }; g.p.health=0; g.set(g.p,'dead'); run(g,60*FIGHT_RULES.roundEnd+5); assert.equal(g.s.phase,'fight'); assert.equal(g.p.health,100); assert.equal(countOf(g.p,'pot'),3); assert.ok(!g.atTop); assert.ok(Math.hypot(g.p.x-sx,g.p.z-sz)<1); assert.equal(g.left,9); assert.equal(g.s.f[14].mood,'home'); }
  assert.equal(g.s.falls,2); });
test('island: the player can walk, sprint, dash, roll and jump up to the cannon from every side, and back down',due('isle'), () => {
  const [cx,cz]=at(...CANNON.at); for (const how of ['walk','sprint','dash','roll','jump']) for (let k=0;k<24;k++) { const g=game(), p=g.p, a=k*Math.PI/12; for (let n=1;n<=13;n++) beat(g,n); put(g,cx+Math.sin(a)*8.5,cz+Math.cos(a)*8.5); if (!open(p.x,p.z)) continue;
    let chased=true; Object.defineProperty(g,'chased',{ get:() => chased }); let t=0; const go=(yaw,n) => run(g,n,() => packInput({ loose:true, yaw, forward:1, [how]:how==='sprint'||t++%70===12 })); // while somebody is after him he can't climb in
    let near=99; for (let n=0;n<24;n++) { go(Math.atan2(cx-p.x,cz-p.z),10); near=Math.min(near,g.atCannon); } assert.ok(near<LEVEL_ENGINE_RULES.board-.2,`${how} from ${k*15} degrees stopped ${near.toFixed(2)} m away`); go(a,240); assert.ok(g.atCannon>6.5,`${how} back to ${k*15} degrees`);
    if (how==='walk') { chased=false; put(g,cx+Math.sin(a)*8.5,cz+Math.cos(a)*8.5); for (let n=0;n<24&&p.shot<0;n++) go(Math.atan2(cx-p.x,cz-p.z),10); assert.ok(p.shot>=0||p.top); } } });
test('island: the cannon waits until nobody is after the player, then shoots them to Big Toast, and beating him ends it', () => {
  const g=game(), [x,z]=at(...CANNON.at); g.wake(9); const m=g.s.f[10]; m.x=m.lx=m.home[0]=x-8; m.z=m.lz=m.home[1]=z; put(g,x-2.6,z); run(g,2); assert.equal(g.p.shot,-1); beat(g,...all); run(g,2); assert.ok(g.p.shot>=0);
  run(g,Math.ceil((SHOT.load+SHOT.fly)*60)+3); assert.equal(g.p.shot,-1); assert.ok(g.atTop); assert.equal(g.p.foe,14); assert.deepEqual(g.targets(),[14]); assert.ok(Math.hypot(g.p.x-SHOT.to[0],g.p.z-SHOT.to[2])<.5);
  const b=g.s.f[14]; b.health=4; let n=0; while (g.s.phase==='fight'&&n++<3000) { g.p.health=100; g.p.posture=0; g.tick([packInput({ foe:14, forward:g.dist()>1.5?1:0, attack:n%20<3 })]); const [cx,cz]=at(...BOSS.at); assert.ok(Math.hypot(g.p.x-cx,g.p.z-cz)<12.01); }
  assert.equal(g.s.winner,0); run(g,60*FIGHT_RULES.roundEnd+5); assert.equal(g.s.phase,'over'); g.tick([packInput({ rematch:true })]); assert.equal(g.s.phase,'fight'); assert.equal(g.left,13); });
test('island: with any buttons nobody leaves the land, and the same seed and buttons give the same game',due('isle'), () => {
  const play=seed => { const g=game({ seed }); let r=seed; const rnd=() => (r=r*16807%2147483647)/2147483647; let b={}; for (let i=0;i<60*90;i++) { if (i%15===0) b={ loose:rnd()<.5, yaw:rnd()*6.28, forward:rnd()*2-.6, side:rnd()*2-1, attack:rnd()<.3, block:rnd()<.3, roll:rnd()<.1, dash:rnd()<.1, jump:rnd()<.1, sprint:rnd()<.3, item:+(rnd()<.1), foe:Math.floor(rnd()*15)-1 }; if (i%600===0) put(g,...at(...[SPAWN,FIRES[0],FIRES[1],...MOBS.slice(0,13)][i/600|0].at).map(v => v+1.6)); g.tick([packInput(b)]);
      if (g.p.shot<0) for (const f of g.s.f) assert.ok(open(f.x,f.z)||f.state==='dead',`${f.w} at ${f.x}, ${f.z}`); } return g; };
  for (const s of [3,8]) assert.deepEqual(play(s).s,play(s).s); });
test('island: the buttons can name any of the fourteen as the one to lock on to', () => { const g=game(); for (let i=1;i<=14;i++) { let got; const s=g.step; g.step=([x]) => { got=x.foe; }; g.tick([packInput({ foe:i })]); assert.equal(got,i); g.step=s; } });
