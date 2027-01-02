import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, packInput, copyState, FIGHT_RULES } from '../js/rules/sim.js';
import { LEVEL_ENGINE_RULES } from '../js/engines/level-rules.js'; import { IslandSim, seat } from '../js/content/isle/isle.js';
import { CanyonSim } from '../js/content/canyon/canyon.js';
import { OnlineSession } from '../js/online/session.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();
const N=LEVEL_ENGINE_RULES.alarm, idle=packInput({ loose:true }), put=(f, x, z) => Object.assign(f,{ x, z, lastX:x, lastZ:z }), kinds=(g,k) => g.events.filter(e => e.kind===k), far=(a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const run=(g, n, each=() => {}) => { for (let i=0;i<n;i++) { g.tick(g.seats.map(() => idle)); each(i); } return g; }, kill=(g, i) => { g.state.fighters[i].health=0; g.set(g.state.fighters[i],'dead'); };
// Mob 5 on open ground, looking along z, a body that far ahead of him and that far to the side, and nobody else there.
const scene=(ahead, side=0, opts={}, Sim=IslandSim) => { const g=new Sim({ seed:4, ...opts }); g.begin(Array(opts.players||1).fill(0)); for (const i of g.mobs) if (i!==5&&i!==g.mobs.length) put(Object.assign(g.state.fighters[i],{ state:'dead', health:0, stateTime:9 }),-300,-300);
  const m=g.state.fighters[5], b=g.state.fighters[4]; put(m,57,37); m.homePlace=[57,37]; m.facing=m.lookAngle=0; put(b,57+side,37+ahead); b.stateTime=0; return { g, m, b }; };

test('alarm: a mob who sees a dead ally goes to the body, looks at it, searches places near it and goes home', () => {
  const { g, m, b }=scene(6); let near=9, first=-1; const tasks=[], away=[]; run(g,60*50,i => { if (m.mood==='alert') { if (first<0) first=i; if (tasks.at(-1)!==m.alertTask) tasks.push(m.alertTask); if (m.alertTask===3) near=Math.min(near,far(m,b)); if (m.alertTask===5&&m.taskTime<.02) away.push(far(m,b)); } });
  assert.ok(first>=N.fallen*60-1&&first<N.fallen*60+N.every+2,`at ${first}`); assert.deepEqual(tasks.slice(0,3),[1,2,3]); assert.equal(tasks.filter(t => t===5).length,N.places); assert.ok(near<N.near+FIGHT_RULES.radius+.2); assert.ok(away.every(d => d>N.from-1&&d<N.to+1),away.join());
  assert.equal(m.mood,'home'); assert.ok(Math.hypot(m.x-57,m.z-37)<.3); assert.equal(kinds(g,'alarm').length,1,'each body once'); });
test('alarm: only bodies in his cone of vision, within ten metres, with nothing in the way', () => {
  for (const [ahead,side,sees] of [[9.5,0,true],[10.4,0,false],[-3,0,false],[2,3.4,false],[3,3,true]]) { const { g, m }=scene(ahead,side); run(g,80); assert.equal(m.mood==='alert',sees,`${ahead}, ${side}`); }
  const { g, m, b }=scene(6); g.views=(a,c,parts) => { assert.equal(parts,N.lies); return false; }; run(g,80); assert.equal(m.mood,'home'); assert.ok(b); });
test('alarm: nobody else is told, and the boss does not care', () => { const { g, m }=scene(6), o=g.state.fighters[6]; Object.assign(o,{ state:'free', health:o.maxHealth }); put(o,60,37); o.homePlace=[60,37]; o.facing=o.lookAngle=Math.PI; run(g,90); assert.equal(m.mood,'alert'); assert.equal(o.mood,'home'); assert.equal(g.state.fighters[14].mood,'home'); });
test('alarm: while he looks into it he goes for a player as soon as he sees one, and not before', () => {
  for (const seen of [true,false]) { const { g, m }=scene(6); run(g,150); assert.equal(m.mood,'alert'); const d=seen?4:-4; put(g.p,m.x+Math.sin(m.facing)*d,m.z+Math.cos(m.facing)*d); run(g,2); assert.equal(g.after(5),seen); if (seen) assert.equal(m.alertTask,0); } });
test('alarm: he still turns round for footsteps, and then goes on', () => { const { g, m }=scene(6); run(g,150); m.heardTime=0; m.heardX=m.x; m.heardZ=m.z-1; const t=m.alertTask; run(g,60); assert.ok(m.heardTime>0); run(g,240); assert.equal(m.heardTime,-1); assert.equal(m.mood,'alert'); assert.ok(t); });
test('alarm: bodies from before the player’s fall alarm nobody', () => { const { g, m, b }=scene(6); put(b,...m.homePlace.map((v,i) => v+i*4)); g.p.health=0; g.set(g.p,'dead'); run(g,60*FIGHT_RULES.roundEnd+90); assert.equal(g.state.phase,'fight'); assert.ok(g.state.fighters[5].knownBodies&1<<3); assert.equal(g.state.fighters[5].mood,'home'); });
test('alarm: a mob holds his weapon ready only once he has noticed a player or a dead ally', () => {
  const { g, m }=scene(-30); put(g.p,57,36); run(g,60); assert.ok(!g.ready(5),'a player close behind him'); m.heardTime=0; assert.ok(!g.ready(5),'footsteps'); m.heardTime=-1; g.wake(4); assert.ok(g.ready(5)); m.mood='back'; assert.ok(!g.ready(5));
  const h=scene(6); run(h.g,80); assert.ok(h.g.ready(5)); });
test('alarm: with friends it goes on the same from a copy of the state', () => { const { g }=scene(6,0,{ players:3 }); run(g,400); assert.equal(g.state.fighters[5].mood,'alert'); const s=copyState(g.state); s.enemyThoughts=structuredClone(s.enemyThoughts); s.unheardEvents=structuredClone(s.unheardEvents); run(g,300); const end=JSON.stringify(g.state); g.state=s; run(g,300); assert.equal(JSON.stringify(g.state),end); assert.ok(g.state.fighters[seat(1)]); });
test('alarm: in Orc Canyon too, also round a wall', () => {
  const g=new CanyonSim({ seed:4 }); g.begin([0]); kill(g,12); run(g,70); assert.equal(g.state.fighters[13].mood,'alert');
  const h=new CanyonSim({ seed:4 }); h.begin([0]); const m=h.state.fighters[6]; put(m,78.93,6.1); m.mood='back'; run(h,60*8); assert.equal(m.mood,'home'); });
test('startled: footsteps and a dead ally make a mob jump a little before he turns or sets off, and nothing else does', () => {
  assert.ok(LEVEL_ENGINE_RULES.hop.lasts<=LEVEL_ENGINE_RULES.ears.wait&&LEVEL_ENGINE_RULES.hop.lasts<=N.starts); const { g, m }=scene(-30); put(g.p,57,34); run(g,10); assert.equal(g.startled(5),-1); m.heardTime=0; run(g,6); assert.ok(g.startled(5)>.05&&g.startled(5)<.15); assert.equal(m.facing,0); m.heardTime=-1; g.wake(4); assert.equal(g.startled(5),-1);
  const h=scene(6); while (h.m.mood!=='alert') run(h.g,1); assert.ok(h.g.startled(5)>=0); run(h.g,40); assert.equal(h.m.alertTask,2); assert.equal(h.g.startled(5),-1); });
test('alarm: three friends on a slow line see the same mobs looking into the same body', () => {
  const N3=3; let r=9, now=0; const rnd=() => (r=r*16807%2147483647)/2147483647, mail=[], sim=k => { const { g }=scene(6,0,{ players:N3, eye:seat(k) }); g.seats.forEach((i,n) => put(g.state.fighters[i],57+n,30)); return g; };
  const ss=[0,1,2].map(me => new OnlineSession(sim(me),me,2,idle,(m,to) => { if (rnd()>.05) mail.push([now+40+rnd()*80,me,to??(me?0:1),JSON.stringify(m)]); },() => now,N3,1)); let alert=0, same=0;
  for (let i=0;i<60*14;i++) { now+=1000/60; for (let k=mail.length-1;k>=0;k--) if (mail[k][0]<=now) { const [,from,to,d]=mail.splice(k,1)[0]; ss[to].receive(JSON.parse(d),from); } for (const s of ss) s.update(1/60,() => idle);
    const F=ss.map(s => s.sim.state.fighters[5]); if (F.every(m => m.mood==='alert')) alert++; if (i>200&&F.every(m => m.alertTask===F[0].alertTask&&Math.hypot(m.x-F[0].x,m.z-F[0].z)<.6)) same++; }
  assert.ok(ss.every(s => s.stats.repairs===0),'nothing had to be put right'); assert.ok(alert>300,`${alert}`); assert.ok(same>500,`${same}`); });
// Mob 6 is after a player whom mob 5 can't see, because nobody but the leader sees anyone here.
const chase=(ahead=6, opts={}) => { const o=scene(-30,0,opts), { g }=o, a=g.state.fighters[6]; Object.assign(a,{ state:'free', health:a.maxHealth }); put(a,57,37+ahead); a.homePlace=[57,37+ahead]; a.facing=a.lookAngle=0; g.B[5].step=() => ({}); g.spots=m => m===a&&g.p.z>30; put(g.p,57,37+ahead+4); return { ...o, a }; };
test('follow: whoever sees an ally after a player jumps, looks at him, walks after him slowly from eight metres on, and only fights once he sees the player himself', () => {
  const { g, m, a }=chase(); g.wake(5); while (m.mood!=='alert') run(g,1); assert.equal(m.alertTask,1); assert.equal(m.followedAlly,6); assert.ok(g.startled(5)>=0); run(g,150); assert.equal(m.alertTask,7); assert.ok(Math.hypot(m.x-57,m.z-37)<.01,'he stays where he is'); put(a,60,43); run(g,40); assert.ok(Math.abs(m.facing-Math.atan2(3,6))<.05,'and turns with him'); put(a,57,44.8); run(g,60); assert.ok(Math.hypot(m.x-57,m.z-37)<.01); assert.ok(!g.after(5)); assert.ok(g.ready(5));
  put(g.p,57,56); put(a,57,47); let fast=0; run(g,60*4,() => { fast=Math.max(fast,Math.hypot(m.velocityX,m.velocityZ)); }); assert.ok(fast>1.3&&fast<1.5,`${fast}`); assert.ok(far(m,a)<7.05&&far(m,a)>6.7,`${far(m,a)}`); put(g.p,57,49); delete g.spots; run(g,2); assert.ok(g.after(5)); assert.equal(m.followedAlly,0); });
test('follow: when the ally loses the player he searches there and goes home, and is not startled twice by the same chase', () => {
  const { g, m }=chase(); g.wake(5); run(g,150); assert.equal(m.alertTask,7); g.fair=() => false; run(g,3); assert.equal(m.followedAlly,0); assert.ok([4,5].includes(m.alertTask)); run(g,60*40); assert.equal(m.mood,'home'); assert.equal(kinds(g,'alarm').length,1); assert.equal(m.alertedBy,0); });
test('follow: when the ally falls he finds the body', () => { const { g, m }=chase(); g.wake(5); run(g,150); kill(g,6); run(g,90); assert.ok(m.knownBodies&1<<5); assert.equal(m.mood,'alert'); });
test('follow: not from behind or far away, and those who only follow or search startle nobody', () => {
  for (const [ahead,face] of [[6,Math.PI],[10.5,0]]) { const { g, m }=chase(ahead); m.facing=m.lookAngle=face; g.wake(5); run(g,60); assert.equal(m.mood,'home'); }
  const { g }=chase(), o=g.state.fighters[7]; Object.assign(o,{ state:'free', health:o.maxHealth }); put(o,57,29); o.homePlace=[57,29]; o.facing=o.lookAngle=0; g.wake(5); run(g,20); g.state.fighters[6].x=57; run(g,100); assert.equal(g.state.fighters[5].mood,'alert'); assert.equal(o.mood,'home'); });
test('follow: three friends on a slow line see the same mob follow the same ally', () => {
  const N3=3; let r=9, now=0; const rnd=() => (r=r*16807%2147483647)/2147483647, mail=[], sim=k => { const { g }=chase(6,{ players:N3, eye:seat(k) }); g.seats.forEach((i,n) => put(g.state.fighters[i],57+n,47)); g.wake(5,0); return g; };
  const ss=[0,1,2].map(me => new OnlineSession(sim(me),me,2,idle,(m,to) => { if (rnd()>.05) mail.push([now+40+rnd()*80,me,to??(me?0:1),JSON.stringify(m)]); },() => now,N3,1)); let alert=0, same=0;
  for (let i=0;i<60*8;i++) { now+=1000/60; for (let k=mail.length-1;k>=0;k--) if (mail[k][0]<=now) { const [,from,to,d]=mail.splice(k,1)[0]; ss[to].receive(JSON.parse(d),from); } for (const s of ss) s.update(1/60,() => idle);
    const F=ss.map(s => s.sim.state.fighters[5]); if (F.every(m => m.mood==='alert')) alert++; if (i>120&&F.every(m => m.alertTask===F[0].alertTask&&Math.hypot(m.x-F[0].x,m.z-F[0].z)<.6)) same++; }
  assert.ok(ss.every(s => s.stats.repairs===0),'nothing had to be put right'); assert.ok(alert>300,`${alert}`); assert.ok(same>250,`${same}`); });
test('startled: a mob who sees a player jumps and stares for a moment before he goes after them', () => {
  const { g, m }=scene(-30); put(g.p,57,42); run(g,1); assert.ok(m.startledTime>=0); assert.ok(!g.after(5)&&!g.ready(5)&&!g.chased); let n=1; while (!g.after(5)&&n<99) { assert.ok(g.startled(5)>=0); assert.ok(Math.hypot(m.x-57,m.z-37)<.01); run(g,1); n++; } assert.ok(Math.abs(n/60-LEVEL_ENGINE_RULES.startle)<.05,`${n/60}`); assert.equal(m.startledTime,-1); assert.equal(kinds(g,'spot').length,1); assert.equal(m.huntedPlayer,0); });
test('startled: not a second time when he is alert or has heard them, not when he is hit, and he goes on though they hide', () => {
  let { g, m }=scene(-30); put(g.p,57,42); m.heardTime=.45; run(g,1); assert.ok(g.after(5)); ({ g, m }=scene(6)); run(g,150); put(g.p,m.x+Math.sin(m.facing)*4,m.z+Math.cos(m.facing)*4); run(g,1); assert.ok(g.after(5));
  ({ g, m }=scene(-30)); put(g.p,57,42); run(g,3); assert.ok(m.startledTime>0); g.wake(4); assert.ok(g.after(5)); assert.equal(m.startledTime,-1);
  ({ g, m }=scene(-30)); put(g.p,57,42); run(g,3); put(g.p,57,33); run(g,30); assert.ok(g.after(5)); });
test('follow: it takes a moment until he grasps that an ally is after a player, not the same for everybody, and nothing else waits for it', () => {
  const [a,b]=LEVEL_ENGINE_RULES.follow.takes, all=new Set(); for (let seed=1;seed<9;seed++) { const { g, m }=chase(6,{ seed }); g.wake(5); let n=0; while (m.mood!=='alert'&&n<99) { assert.equal(g.startled(5),-1); assert.ok(!g.ready(5)); run(g,1); n++; } assert.ok(n/60>a-.02&&n/60<b+2*N.every/60+.02,`${n/60}`); all.add(n); } assert.ok(all.size>2);
  { const { g, m }=chase(); g.wake(5); run(g,20); assert.ok(m.watchedAlly===6); g.state.fighters[6].facing=0; m.facing=Math.PI; run(g,60); assert.equal(m.followedAlly,6,'also when he no longer sees him'); }
  { const { g, m }=chase(); g.wake(5); run(g,20); g.spots=() => true; put(g.p,57,41); run(g,1); assert.ok(m.startledTime>=0); run(g,30); assert.ok(g.after(5)); assert.equal(m.watchedAlly,0); }
  { const { g, m }=chase(); g.wake(5); run(g,20); g.state.fighters[6].mood='back'; g.fair=() => false; run(g,90); assert.equal(m.mood,'home'); assert.equal(m.watchedAlly,0); } });
// Mob 5 is after the player, who is as far as the leash allows from his place, ahead metres in front of him, and then a step further.
const leaves=(ahead=6, opts={}) => { const o=scene(-30,0,opts), { g, m }=o; g.B[4].step=() => ({}); g.wake(4,0); m.homePlace=[57,37-LEVEL_ENGINE_RULES.leash+ahead-.5]; put(g.state.fighters[0],57,37+ahead); run(g,1); assert.ok(!g.after(5)); return o; };
test('giving up: he keeps facing the player and backs away slowly, ready to fight, until something comes between them', () => {
  const { g, m }=leaves(); assert.equal(m.mood,'back'); assert.equal(m.watchedPlayer,0); assert.ok(g.ready(5)); const z=m.z; run(g,120); assert.ok(z-m.z>LEVEL_ENGINE_RULES.parts.pace*1.6&&z-m.z<LEVEL_ENGINE_RULES.parts.pace*2.1,`${z-m.z}`); assert.ok(Math.abs(Math.atan2(Math.sin(m.facing),Math.cos(m.facing)))<.05); assert.ok(m.velocityZ<0);
  put(g.p,60,43); run(g,60); assert.ok(Math.abs(m.facing-Math.atan2(g.p.x-m.x,g.p.z-m.z))<.05,'he turns with them');
  g.follows=() => false; run(g,60); assert.equal(m.watchedPlayer,-1); assert.ok(!g.ready(5)); assert.ok(Math.cos(m.facing-Math.PI)>.9); assert.ok(Math.abs(m.velocityZ)>LEVEL_ENGINE_RULES.parts.pace*1.5); });
test('giving up: the chase goes on without a startle when the player comes back near enough, and a hit counts as always', () => {
  const { g, m }=leaves(); run(g,60); put(g.p,57,m.z+5); assert.ok(g.within(m,g.p)); run(g,1); assert.ok(g.after(5)); assert.equal(m.watchedPlayer,-1);
  const h=leaves(); run(h.g,20); h.g.wake(4,0); assert.ok(h.g.after(5)); });
test('giving up: not with a player who fell or is too far away, and in his place he is well again and still looks until they are gone', () => {
  { const { g, m }=scene(-30,0,{ players:2 }); g.B[4].step=() => ({}); put(g.p,57,41); g.wake(4,0); run(g,3); kill(g,0); run(g,2); assert.ok(!g.after(5)); assert.equal(m.watchedPlayer,-1); }
  const { g, m }=leaves(); put(g.p,57,37+LEVEL_ENGINE_RULES.parts.far+3); run(g,8); assert.equal(m.watchedPlayer,-1);
  const h=leaves(); h.m.health=5; h.m.homePlace=[57,36]; h.g.within=() => false; run(h.g,120); assert.equal(h.m.health,h.m.maxHealth); assert.equal(h.m.watchedPlayer,0); assert.equal(h.m.mood,'back'); h.g.follows=() => false; run(h.g,20); assert.equal(h.m.mood,'home'); });
test('a mob who never runs only walks in a level too: to a body, home, and after a player', () => {
  const { g, m }=scene(6); g.judge(5).strides=() => 1.6; let v=0, w=0; const see=() => { if (m.state==='free') v=Math.max(v,Math.hypot(m.velocityX,m.velocityZ)); }; run(g,60*20,see); assert.ok(v>1.5&&v<=1.6+1e-6,`${v}`);
  put(g.p,m.x+Math.sin(m.facing)*8,m.z+Math.cos(m.facing)*8); v=0; run(g,60*4,() => { see(); w+=g.after(5)?1:0; }); assert.ok(w>60); assert.ok(v>1&&v<=1.6+1e-6,`${v}`); });
