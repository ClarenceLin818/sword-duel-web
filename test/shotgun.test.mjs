import test from 'node:test'; import assert from 'node:assert/strict'; import { camera } from './aim.js';
import { loadWeapons, packInput, FIGHT_RULES, WEAPON_STATS } from '../js/rules/sim.js';
import { LEVEL_ENGINE_RULES } from '../js/engines/level-rules.js'; import { IslandSim } from '../js/content/isle/isle.js';
import { SERGEANT } from '../js/content/isle/sergeant/sergeant.js';
import { MOBS, CHESTS, SPAWN, SHOT, CAVE, at, open, ground, rock } from '../js/content/isle/isle-map.js';
import { seedFor } from './sample/chests.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
import { hasItem, countOf, giveItem, takeItem } from '../js/definitions/items.js';
loadWeapons();
const N=LEVEL_ENGINE_RULES.gun, SERG=10, MASTER=13, all=MOBS.map((_,k) => k+1).slice(0,13);
const put=(f, x, z) => Object.assign(f,{ x, z, lastX:x, lastZ:z }), kinds=(g,k) => g.events.filter(e => e.kind===k), hits=g => kinds(g,'hit').filter(e => e.move==='shotgun').map(e => e.by).sort((a,b) => a-b);
const game=(w=0) => { const g=new IslandSim({ seed:seedFor('spin') }); g.begin([w]); giveItem(g.p,'gun'); return g; }, beat=(g, ...ids) => { for (const i of ids) Object.assign(g.state.fighters[i],{ state:'dead', health:0, stateTime:9, mood:'home' }); };
const OPEN=LEVEL_ENGINE_RULES.box.button, go=(yaw, o={}) => packInput({ loose:true, yaw, ...o }), pull=(yaw, o) => go(yaw,{ tool:1, ...o }), run=(g, n, press=() => go(0)) => { for (let i=0;i<n;i++) g.tick([press(i)]); return g; };
// The player alone on the flat ground by the first campfire, looking along z, with the mobs in list put at [angle, distance] and standing still.
const range=(list, w) => { const g=game(w), p=g.p; beat(g,...all.filter(i => !list.some(l => l[0]===i))); put(p,57,34); p.facing=0; for (const [i,a,d] of list) { const m=g.state.fighters[i]; put(m,57+Math.sin(a)*d,34+Math.cos(a)*d); m.homePlace=[m.x,m.z]; m.facing=m.lookAngle=a; } return g; }; // they look away from the player
// The camera's direction for which the reticle is straight along way, and a shot that goes there.
const along=(g, way=0) => camera(g.judge(g.p.lockedOnTo),g.p,g.state.fighters[g.p.lockedOnTo],way), shoot=(g, o) => { run(g,1,() => pull(along(g),o)); run(g,Math.ceil(N.at*60)+1,() => go(along(g),o)); return g; };

test('shotgun: the chest stands behind the Scoutmaster in his cave, where the player can walk up to it', () => {
  const [x,z]=at(...CHESTS[0].at), m=MOBS[MASTER-1], [mx,mz]=at(...m.at), [fx,fz]=at(...m.face); assert.equal(m.kind,'scoutmaster'); assert.ok((x-mx)*(fx-mx)+(z-mz)*(fz-mz)<0); assert.ok(Math.hypot(x-mx,z-mz)<6); assert.equal(ground(x,z),CAVE.floor); assert.ok(!open(x,z)); assert.ok(!rock(x,CAVE.floor+1.5,z));
  const g=game(); beat(g,...all); put(g.p,mx,mz); run(g,60*3,() => go(Math.atan2(x-g.p.x,z-g.p.z),{ forward:1 })); assert.ok(g.offers); assert.ok(!kinds(g,'open').length&&!hasItem(g.p,'spin')); assert.equal(g.offer,'Open the chest'); run(g,90,() => go(0,{ map:OPEN }));
  assert.equal(kinds(g,'open').length,1); assert.equal(kinds(g,'found').length,0,'holding the button only opens it'); run(g,300); assert.ok(!hasItem(g.p,'spin')); assert.equal(g.offer,'Learn the spin attack'); run(g,60,() => go(0,{ map:OPEN })); assert.ok(!g.offers); assert.equal(kinds(g,'open').length,1); assert.equal(kinds(g,'found').length,1); assert.ok(hasItem(g.p,'spin')); });
test('chest: it only opens for its own button, close to it, and not for someone who is reeling or attacking', () => {
  const [x,z]=at(...CHESTS[0].at), near=(d=1.5) => { const g=game(); beat(g,...all); put(g.p,x-d,z); return g; };
  for (const o of [{ tool:1 },{ map:2 },{ attack:true },{ block:true },{ item:1 }]) assert.ok(!kinds(run(near(),30,i => go(0,i<3?o:{})),'open').length); assert.ok(!kinds(run(near(LEVEL_ENGINE_RULES.box.near+.1),30,() => go(0,{ map:OPEN })),'open').length);
  const g=near(); g.set(g.p,'stagger'); g.tick([go(0,{ map:OPEN })]); assert.equal(g.p.chestTakeTimes[0],-1); const h=near(); run(h,1,() => go(0,{ map:OPEN })); assert.ok(kinds(h,'open').length===1&&!hasItem(h.p,'spin')); assert.ok(h.offers,'E does not dash meanwhile'); run(h,5); run(h,1,() => go(0,{ map:OPEN })); assert.equal(h.p.chestTakeTimes[0],0); run(h,20); assert.ok(!hasItem(h.p,'spin'),'it has to come up first'); run(h,60); assert.ok(hasItem(h.p,'spin')); assert.equal(countOf(h.p,'pot'),LEVEL_ENGINE_RULES.pot.begins); assert.equal(kinds(h,'level').length,0); });
test('shotgun: without it the button does nothing, and nobody else can open the chest', () => {
  const g=game(); takeItem(g.p,'gun'); shoot(g); run(g,60*5); assert.ok(!hasItem(g.p,'gun')); assert.equal(g.state.chestTimes[0],-1); for (const k of ['raise','blast','click']) assert.equal(kinds(g,k).length,0); });
test('shotgun: one shot kills the Scout Sergeant, also when he blocks, with every weapon in the other hand', () => {
  assert.ok(N.damage>=SERGEANT.health); for (const w of [0,1,2]) for (const d of [1,3,6.5]) { const g=range([[SERG,0,d]],w), m=g.state.fighters[SERG]; m.lookAngle=m.facing=Math.PI; g.wake(SERG-1); const B=g.B[SERG-1]; B.step=() => ({ block:true }); run(g,20); assert.ok(g.judge(SERG).guarding(m)); shoot(g); assert.equal(m.state,'dead',`${d} m`); } });
test('shotgun: it hits everyone in the cone and nobody outside it', () => {
  for (const [a,d,hit] of [[0,.95,true],[0,N.far,true],[0,N.far+.8,false],[.15,5,true],[-.15,5,true],[.23,5,true],[.30,5,false],[-.30,5,false],[.45,5,false],[Math.PI,1.2,false],[1.2,1.2,false]]) assert.deepEqual(hits(shoot(range([[1,a,d]]))),hit?[1]:[],`${a} rad, ${d} m`);
  const g=shoot(range([[1,-.2,4],[2,.02,3],[3,.2,5],[4,2,2]])); assert.deepEqual(hits(g),[1,2,3]); assert.equal(kinds(g,'blast')[0].hits,3); });
test('shotgun: hills and the wall of the cave stop it', () => { const g=game(), [cx,cz]=CAVE.mid, m=g.state.fighters[1]; beat(g,...all.slice(1)); let through=0, n=0;
  for (let a=0;a<6.28;a+=.2) { for (let r=9;r<24;r+=.5) { const x=cx+Math.cos(a)*r, z=cz+Math.sin(a)*r, X=x+Math.cos(a)*6.4, Z=z+Math.sin(a)*6.4; if (!open(x,z)||!open(X,Z)||ground(x,z)!==CAVE.floor||Math.abs(ground(X,Z)-CAVE.floor)>3) continue; let wall=false; for (let k=.2;k<6.2;k+=.2) if (rock(x+Math.cos(a)*k,CAVE.floor+1.2,z+Math.sin(a)*k)) wall=true; if (!wall) continue; n++; put(g.p,x,z); put(m,X,Z); g.p.facing=Math.PI/2-a; if (g.inCone(0)) through++; } } assert.ok(n>5,`${n} places`); assert.equal(through,0); });
test('shotgun: ten seconds from one shot to the next, without end, and an early press only clicks', () => {
  const g=range([]), shots=() => kinds(g,'blast'); run(g,60*31,i => i%2?go(0):pull(0)); const t=shots().map(e => e.tick/60); assert.equal(t.length,4); for (let i=1;i<4;i++) assert.ok(t[i]-t[i-1]>=N.load&&t[i]-t[i-1]<N.load+.3,`${t[i]-t[i-1]}`); assert.ok(kinds(g,'click').length>5);
  const h=range([]); run(h,60*31,() => pull(0)); assert.equal(kinds(h,'blast').length,1); }); // held down it fires once
test('shotgun: it goes off in the middle of a combo, out of a block and without a weapon in the hand, but not in the air', () => {
  const g=range([]); let at=-1; for (let i=0;i<90;i++) { if (at<0&&g.p.state==='attack'&&g.p.stateTime>=WEAPON_STATS.quillblade.M.slash1.chain-.1) at=i; g.tick([go(0,{ attack:i<3, tool:+(i===at) })]); } const m=WEAPON_STATS.quillblade.M.slash1; assert.equal(kinds(g,'blast').length,1); assert.ok(kinds(g,'raise')[0].tick/60<m.chain+.06&&m.chain<m.guard);
  const b=range([]); run(b,30,() => go(0,{ block:true })); shoot(b,{ block:true }); assert.equal(kinds(b,'blast').length,1); run(b,40,() => go(0,{ block:true })); assert.ok(b.judge(b.p.sureTarget).guarding(b.p));
  const u=range([]); u.p.armed=false; shoot(u); assert.equal(kinds(u,'blast').length,1);
  const j=range([]); run(j,12,i => go(0,{ jump:!i })); assert.ok(j.p.airTime>=0); run(j,1,() => pull(0)); run(j,10); assert.equal(kinds(j,'raise').length,0); });
test('shotgun: a hit before the shot stops it and leaves it loaded, and afterwards an attack follows at once', () => {
  const g=range([]); run(g,1,() => pull(0)); run(g,3); g.set(g.p,'hit',{ hitClip:'hitL', hitDuration:.3 }); run(g,40); assert.equal(kinds(g,'blast').length,0); assert.ok(g.p.gunReadyAt<=g.state.fightTime); shoot(g); assert.equal(kinds(g,'blast').length,1);
  const h=range([]); run(h,40,i => go(0,{ map:+!i, attack:i>8 })); const swing=kinds(h,'swing')[0]; assert.ok(swing); assert.ok(swing.tick/60<N.free+.06); });
test('shotgun: it turns to the enemy near the aim, or goes where the camera looks', () => { const g=range([[1,.2,5]]), to=camera(g.judge(1),g.p,g.state.fighters[1],0); run(g,1,() => pull(to)); run(g,11,() => go(to)); assert.ok(Math.abs(g.p.facing-.2)<.02); const h=range([[1,2.5,5]]); run(h,1,() => pull(-2)); run(h,11,() => go(-2)); assert.ok(Math.abs(Math.cos(h.p.facing-h.judge(1).sight(h.p,h.state.fighters[1],-2))-1)<.001); assert.deepEqual(hits(h),[]); });
test('shotgun: whoever survives a shot comes for the player, and the others who don’t see it do not', () => { const g=range([[MASTER,0,5],[1,Math.PI/2,6]]); shoot(g); assert.deepEqual(hits(g),[MASTER]); assert.ok(g.after(MASTER)); assert.ok(!g.after(1)); assert.equal(g.state.fighters[MASTER].health,g.state.fighters[MASTER].maxHealth-N.damage); });
test('shotgun: it stays the player’s after falling, loaded again, and works on Big Toast; a new game starts without it', () => {
  const g=game(); g.state.chestTimes[0]=9; shoot(g); g.p.health=0; g.set(g.p,'dead'); run(g,60*FIGHT_RULES.roundEnd+5); const [x,z]=at(...SPAWN.at); assert.ok(Math.hypot(g.p.x-x,g.p.z-z)<1); assert.ok(hasItem(g.p,'gun')); assert.ok(g.p.gunReadyAt<=g.state.fightTime); assert.equal(g.state.chestTimes[0]>=9,true);
  beat(g,...all); g.p.onBossIsland=true; put(g.p,SHOT.to[0],SHOT.to[2]); g.wake(MASTER); g.p.lockedOnTo=14; const b=g.state.fighters[14], a=g.toward(g.p,b); put(g.p,b.x-Math.sin(a)*4,b.z-Math.cos(a)*4); run(g,1,() => packInput({ foe:14, tool:1 })); run(g,11,() => packInput({ foe:14 })); assert.equal(b.health,b.maxHealth-N.damage);
  g.match([{ weapon:0 }]); assert.ok(!hasItem(g.p,'gun')); assert.equal(g.state.chestTimes[0],-1); });
test('shotgun: the reticle knows whether a shot would hit, whichever way the player faces, and stays quiet while it loads', () => {
  const says=(a, d, yaw=0, locked=false) => { const g=range([[SERG,a,d]]); g.p.facing=2; g.p.lockedOnTo=SERG; return g.covers(camera(g.judge(SERG),g.p,g.state.fighters[SERG],yaw),locked); };
  assert.ok(says(0,3)); assert.ok(says(.2,6)); assert.ok(!says(.3,6)); assert.ok(!says(0,8)); assert.ok(!says(.9,4)); assert.ok(!says(0,3,Math.PI)); assert.ok(says(.9,4,0,true)); assert.ok(!says(0,8,0,true));
  const g=range([[SERG,0,3]]); assert.ok(g.covers(0)); g.p.gunReadyAt=g.state.fightTime+9; assert.ok(!g.covers(0)); g.p.gunReadyAt=0; takeItem(g.p,'gun'); assert.ok(!g.covers(0)); giveItem(g.p,'gun'); beat(g,SERG); assert.ok(!g.covers(0));
  for (let a=-.9;a<.95;a+=.15) for (const d of [2,5,6.5,7.3,8]) { const g=run(range([[SERG,a,d]]),1), want=g.covers(along(g)); shoot(g); assert.equal(hits(g).length>0,want,`${a} ${d}`); } });
test('shotgun: the cone is a third as wide as it first was, and in God mode it is always ready', () => {
  assert.ok(Math.abs(N.arc*180/Math.PI*2-56/3)<1e-9); const fires=(god, n=300) => { const g=range([]); g.opts.god=god; run(g,n,i => go(0,{ tool:i%6<3?1:0 })); return kinds(g,'blast').length; };
  assert.equal(fires(false),1); const n=fires(true); assert.ok(n>=12&&n<=20,`${n} shots in 5 s`);
  const g=range([[SERG,0,3]]); g.p.gunReadyAt=g.state.fightTime+9; assert.ok(!g.covers(0)); g.opts.god=true; assert.ok(g.covers(0)); assert.equal(g.loads(g.p,'gun'),0); g.opts.god=false; assert.ok(g.loads(g.p,'gun')>8); });
