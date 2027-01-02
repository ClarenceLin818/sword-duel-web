// covers: js/rules/ledges.js
import test from 'node:test'; import assert from 'node:assert/strict'; import { due } from './due.js';
import { Sim, loadWeapons, pack, copyState, RULES, AIR, JUMP, soar } from '../js/rules/sim.js';
import { IslandSim, ISLAND } from '../js/engines/level-rules.js';
import { CanyonSim } from '../js/content/canyon/canyon.js'; import { KingdomSim } from '../js/content/kingdom/kingdom.js'; import { CastleSim } from '../js/content/castle/castle.js';
loadWeapons();
import { SPOTS, place } from '../js/definitions/jump-spots.js';
import { needAll } from '../js/definitions/catalog.js'; await needAll();
const alone=(Sim, opts={}, keep=[]) => { const g=new Sim({ seed:4, ...opts }); g.begin([0]); for (let i=1;i<g.s.f.length-1;i++) if (!keep.includes(i)) Object.assign(g.s.f[i],{ state:'dead', health:0, t:9 }); return g; };
const put=(g, x, z) => Object.assign(g.p,{ x, z, lx:x, lz:z, vx:0, vz:0 }), feet=g => g.p.aloft?g.p.base+soar(g.p):g.land.ground(g.p.x,g.p.z);
// Runs from here towards a, jumps after so many ticks, and goes on until the player is down. Comes back with how far the jump went.
const leap=(g, [x,z,a], { sprint=true, run=40, more=() => ({}) }={}) => {
  put(g,x,z); const keys=o => pack({ loose:true, yaw:a, forward:1, sprint, ...o }), p=g.p; for (let i=0;i<run;i++) g.tick([keys()]); let from=null, low=1e9, n=0; g.events.length=0;
  for (;n<300;n++) { g.tick([keys({ jump:n<3, ...more(n) })]); if (p.aloft&&!from) from=[p.x,p.z,feet(g)]; if (p.aloft) low=Math.min(low,feet(g)); if (from&&!p.aloft) break; } return { from, low, ticks:n, far:Math.hypot(p.x-from[0],p.z-from[1]), drop:from[2]-g.land.ground(p.x,p.z), sank:g.events.some(e => e.kind==='sink') }; };
const FLAT=[15,32,Math.PI/2], LEDGE=[131.6,16.1,3.93], CLIFF=[195,37.4,1.5], EDGE=[168.8,37.7,5.5];

test('fall: a jump off a ledge goes further than on flat ground, the more the deeper it is', () => {
  const flat=leap(alone(IslandSim),FLAT), run=leap(alone(IslandSim),FLAT,{ sprint:false }), ledge=leap(alone(IslandSim),LEDGE);
  assert.ok(Math.abs(flat.far-4.65)<.15,`flat ${flat.far}`); assert.ok(Math.abs(run.far-2.58)<.15,`run ${run.far}`); assert.ok(ledge.drop>3,`drop ${ledge.drop}`); assert.ok(ledge.far>flat.far+1,`ledge ${ledge.far}`); });
// Goes from here towards a, and says what happened. keys: what else is pressed at step n.
const go=(g, [x,z,a], n, keys=() => ({})) => { put(g,x,z); g.events.length=0; let over=null; for (let i=0;i<n;i++) { g.tick([pack({ loose:true, yaw:a, forward:1, ...keys(i,over) })]); if (g.p.aloft&&!over) over={ i, v:Math.hypot(g.p.vx,g.p.vz), y:feet(g), x:g.p.x, z:g.p.z }; } return over; };
const PLACES=[[IslandSim,...EDGE],[IslandSim,...CLIFF],[CanyonSim,158.6,3.6,3.93],[CanyonSim,158.1,-7.6,5.5]];
test('fall: whoever walks or runs off an edge falls with the speed they had, and only by their own will', () => {
  for (const [Sim,...from] of PLACES) for (const sprint of [false,true]) { const g=alone(Sim), was=g.p.health, o=go(g,from,220,i => ({ sprint:sprint&&i>2, ...(i>150?{ forward:0 }:{}) })); assert.ok(o,`stopped at ${from}`); assert.ok(o.v>(sprint?6:4.5),`${o.v} m/s`); assert.equal(g.p.health,was); for (let i=0;i<200&&g.p.aloft;i++) g.tick([pack({ loose:true })]); assert.ok(!g.p.aloft); assert.equal(g.p.off,false); assert.ok(g.bears(g.p.x,g.p.z)); }
  // letting go in time stops at the top, and so do a blow and an attack
  const g=alone(IslandSim), o=go(g,EDGE,60); put(g,...EDGE); for (let i=0;i<o.i+90;i++) g.tick([pack({ loose:true, yaw:EDGE[2], forward:i<o.i-12?1:0 })]); assert.ok(!g.p.aloft&&g.land.ground(g.p.x,g.p.z)>19);
  for (const b of ['attack','block']) { const h=alone(IslandSim), x=o.x-Math.sin(EDGE[2])*.5, z=o.z-Math.cos(EDGE[2])*.5; put(h,x,z); h.p.face=EDGE[2]; for (let i=0;i<120;i++) { h.tick([pack({ loose:true, yaw:EDGE[2], [b]:i%30<3||b==='block' })]); assert.ok(!h.p.aloft,b); } }
  const h=alone(IslandSim); put(h,o.x-Math.sin(EDGE[2])*.3,o.z-Math.cos(EDGE[2])*.3); for (let i=0;i<40;i++) { h.p.x+=Math.sin(EDGE[2])*.05; h.p.z+=Math.cos(EDGE[2])*.05; h.keep(h.p); assert.ok(!h.p.aloft); } });
test('fall: a dash and a roll go over an edge too, and a jump pressed a little late or early still jumps', () => {
  const o=go(alone(IslandSim),EDGE,60), near=[o.x-Math.sin(EDGE[2])*1,o.z-Math.cos(EDGE[2])*1,EDGE[2]]; for (const b of ['dash','roll']) { const g=alone(IslandSim); put(g,near[0],near[1]); let off=false; for (let i=0;i<60;i++) { g.tick([pack({ loose:true, yaw:EDGE[2], forward:1, [b]:i<3 })]); off||=g.p.aloft; } assert.ok(off,b); }
  for (const late of [-4,-1,3]) { const g=alone(IslandSim); let top=0; go(g,EDGE,o.i+60,i => { if (g.p.aloft) top=Math.max(top,feet(g)); return { jump:i>=o.i+late&&i<o.i+late+3 }; }); assert.ok(top>o.y+.9,`${late}: up to ${top-o.y}`); }
  const g=alone(IslandSim); let top=0; go(g,EDGE,o.i+60,i => { if (g.p.aloft) top=Math.max(top,feet(g)); return { jump:i>=o.i+12&&i<o.i+15 }; }); assert.ok(top<o.y+.1); });
test('fall: whoever falls into the sea is put back where they jumped, unhurt, and can go on', () => {
  const g=alone(IslandSim); g.p.health=60; const r=leap(g,CLIFF); assert.ok(r.sank); assert.ok(r.low<0); assert.ok(r.far<4,`${r.far} m away`); assert.ok(g.open(g.p.x,g.p.z)>0); assert.equal(g.p.health,60); assert.equal(g.p.state,'free'); assert.equal(g.events.filter(e => e.kind==='back').length,1);
  const x=g.p.x; for (let i=0;i<60;i++) g.tick([pack({ loose:true, yaw:-Math.PI/2, forward:1 })]); assert.ok(g.p.x<x-3); });
test('fall: nobody falls faster than AIR.most, and a deep landing takes longer', () => {
  const f={ dive:-1 }; let fast=0; for (let t=0;t<2;t+=.01) fast=Math.max(fast,(soar(f,t)-soar(f,t+.01))/.01); assert.ok(Math.abs(fast-AIR.most)<.01); assert.ok(Math.abs(soar(f,JUMP.land-JUMP.leave))<.01);
  const time=way => { const g=alone(IslandSim); leap(g,way); let n=0; while (g.p.state!=='free'&&n<200) { g.tick([pack({ loose:true, yaw:0 })]); n++; } return n; }; assert.ok(time(LEDGE)>time(FLAT)+10); });
test('fall: a jump attack off a ledge lands its blow when the feet are down, and hits someone below but not from above', () => {
  for (const w of [0,1,2]) { const g=alone(IslandSim,{},[1]), m=g.s.f[1]; g.s.f[0].w=['quillblade','broadwing','longbill'][w];
    let first=null; const spot={}; { const h=alone(IslandSim); h.s.f[0].w=g.s.f[0].w; const r=leap(h,EDGE,{ sprint:false, more:n => ({ weapon:w, attack:n>=20&&n<23 }) }); assert.ok(r.drop>3); spot.x=h.p.x; spot.z=h.p.z; assert.ok(h.p.move==='jumpAttack'&&h.p.t>.5&&h.p.t<.75,`${h.p.move} ${h.p.t}`); }
    const x=spot.x+Math.sin(EDGE[2])*1.3, z=spot.z+Math.cos(EDGE[2])*1.3; Object.assign(m,{ x, z, lx:x, lz:z, home:[x,z], face:EDGE[2] }); m.eyes=m.face;
    const struck=() => g.events.some(e => e.kind==='hit'&&e.move==='jumpAttack'); // (he patrols: he is kept on his spot)
    leap(g,EDGE,{ sprint:false, more:n => { if (!struck()) Object.assign(m,{ x, z, lx:x, lz:z }); else first??=feet(g)-g.land.ground(g.p.x,g.p.z); return { weapon:w, attack:n>=20&&n<23 }; } }); for (let i=0;i<6;i++) g.tick([pack({ loose:true, yaw:EDGE[2], weapon:w })]);
    assert.ok(struck(),`${w}: no hit`); assert.ok(m.health<23); if (first!==null) assert.ok(first<ISLAND.step,`hit from ${first} m up`); } });
test('fall: a jump can go up on to a ledge of a metre, but not through a rock wall, a rope or a shut gate', () => {
  let tried=0; /* the witch's gate opens once she is beaten, as everybody is here: it is kept shut */  for (const Sim of [IslandSim,CastleSim]) { const g=alone(Sim), L=g.land; if (L.GATES?.length) tried++; else continue; for (const { at:[x,z], dir:[u,w] } of L.GATES) for (const s of [1,-1]) { const a=Math.atan2(u*s,w*s), X=x-u*s*5, Z=z-w*s*5; if (!L.open(X,Z,false)) continue; leap(g,[X,Z,a],{ more:() => { g.s.hag=-1; return {}; } }); assert.ok(((g.p.x-x)*u+(g.p.z-z)*w)*s<0,'through the gate'); } } assert.ok(tried);
  const C=alone(CanyonSim).land; for (const l of C.ROPES) for (let i=1;i<l.length;i++) { const [ax,az]=l[i-1], [bx,bz]=l[i], x=(ax+bx)/2, z=(az+bz)/2; assert.ok(C.bars(x,z,C.ground(x,z)+1.3,true)); } });
for (const [id,Sim,x0,x1,z0,z1] of [['isle',IslandSim,-8,200,-20,90],['canyon',CanyonSim,-4,220,-46,34],['castle',CastleSim,0,264,-112,30]]) test(`fall, ${id}: from every edge one lands where one can go on, or is put back`,due(id,'edges'),() => { const g=alone(Sim,{ god:true }), L=g.land; let seed=11, n=0, down=0; const rnd=() => (seed=(seed*16807)%2147483647)/2147483647;
    for (let i=0;i<200000&&n<240;i++) { const x=x0+rnd()*(x1-x0), z=z0+rnd()*(z1-z0), a=rnd()*2*Math.PI, at=r => [x+Math.sin(a)*r,z+Math.cos(a)*r]; if (g.open(x,z)<=0||L.ground(x,z)-L.ground(...at(2.5))<1.5) continue; n++;
      const p=g.p; Object.assign(p,{ state:'free', move:'', t:0, air:-1, dive:-1, aloft:false, sunk:-1, sprint:true, keys:0, want:'' }); put(g,x,z); p.vx=Math.sin(a)*9; p.vz=Math.cos(a)*9; for (let k=0;k<400&&(k<12||p.state!=='free');k++) g.tick([pack({ loose:true, yaw:a, forward:1, sprint:true, jump:k<3 })]);
      if (p.top) { p.top=false; continue; } // he came down in front of the cannon
      assert.equal(p.state,'free',`stuck in the air from ${x}, ${z}`); assert.ok(!p.aloft&&p.air<0); assert.ok(g.bears(p.x,p.z),`nobody can be at ${p.x}, ${p.z}`); assert.ok(p.x<(L.CANNON?L.CANNON.at[0]*L.K+15:L.DOOR.x)); if (L.ground(x,z)-L.ground(p.x,p.z)>1.5) down++; const X=p.x, Z=p.z; let most=0; for (let k=0;k<8;k++) { put(g,X,Z); for (let j=0;j<20;j++) g.tick([pack({ loose:true, yaw:k*Math.PI/4, forward:1 })]); most=Math.max(most,Math.hypot(p.x-X,p.z-Z)); if (p.shot>=0) { p.shot=-1; p.state='free'; } } assert.ok(most>.8,`cannot leave ${X}, ${Z}`); }
    assert.ok(n>200,`${n} jumps`); assert.ok(down>n*(Sim===CastleSim?.08:.2),`${down} of ${n} went down`); }); // on the road to the Shogun walls and fences stand on most edges
test('fall: a jump in the boss’s arena or into the cannon is as before', () => {
  const g=alone(IslandSim,{ god:true }), p=g.p, [cx,cz]=g.land.at(...g.land.BOSS.at); p.top=true; put(g,cx+10,cz); for (let i=0;i<200;i++) { g.tick([pack({ loose:true, yaw:Math.PI/2, forward:1, jump:i%50<3 })]); assert.ok(Math.hypot(p.x-cx,p.z-cz)<12.01); assert.ok(p.sunk<0); }
  const h=alone(IslandSim), [x,z]=h.land.at(...h.land.CANNON.at); put(h,x-5,z); let n=0; while (h.p.shot<0&&n++<200) h.tick([pack({ loose:true, yaw:Math.PI/2, forward:1, jump:n%30<3 })]); assert.ok(h.p.shot>=0); while (h.p.shot>=0&&n++<900) h.tick([pack({})]); assert.ok(h.p.top); assert.ok(!h.p.aloft); });
test('fall: a mob who can’t get down to the player goes round or gives up, and nobody falls but players', () => {
  const g=alone(CanyonSim,{ god:true },[1]), m=g.s.f[1], p=g.p, [x,z,a]=[156,-5.5,5.5], X=x-Math.sin(a)*8, Z=z-Math.cos(a)*8; put(g,x-Math.sin(a)*3,z-Math.cos(a)*3); Object.assign(m,{ x:X, z:Z, lx:X, lz:Z, home:[X,Z], face:a }); g.wake(0,0); let cut=false, near=99;
  for (let i=0;i<1200;i++) { g.tick([pack(i<100?{ loose:true, yaw:a, forward:1, sprint:true, jump:i>24&&i<28 }:{ loose:true, yaw:a })]); assert.ok(!m.aloft); cut||=m.cut; near=Math.min(near,i>150?Math.hypot(p.x-m.x,p.z-m.z):99); if (m.mood!=='after') break; } assert.ok(cut); assert.ok(near<1.5||m.mood!=='after',`${near} ${m.mood}`); });
test('fall: a state sent over the network in the middle of a fall goes on in the same way', () => {
  const keys=n => [pack({ loose:true, yaw:LEDGE[2], forward:1, sprint:true, jump:n>40&&n<44, attack:n>60&&n<63 }),pack({ loose:true, yaw:CLIFF[2], forward:1, sprint:true, jump:n>30&&n<34 })], make=() => { const g=new IslandSim({ seed:4, players:2 }); g.begin([0,1]); return g; }, g=make(), F=g.seats.map(i => g.s.f[i]); Object.assign(F[0],{ x:LEDGE[0], z:LEDGE[1], lx:LEDGE[0], lz:LEDGE[1] }); Object.assign(F[1],{ x:CLIFF[0], z:CLIFF[1], lx:CLIFF[0], lz:CLIFF[1] });
  for (let n=0;n<62;n++) g.tick(keys(n)); assert.ok(F.every((_,k) => g.s.f[g.seat(k)].aloft)); const h=make(); h.s=copyState(JSON.parse(JSON.stringify(g.s))); for (let n=62;n<200;n++) { g.tick(keys(n)); h.tick(keys(n)); } const at=q => q.seats.map(i => { const { x, z, state, t, health, aloft }=q.s.f[i]; return [x,z,state,t,health,aloft]; }); assert.deepEqual(at(h),at(g)); });
test('fall: momentum in every mode: a standing jump goes the way that is held, the air can be steered a little, and a run goes on through the landing', () => {
  const duel=() => { const d=new Sim(); d.begin([0,0],0); d.s.phase='fight'; const [a,b]=d.s.f; a.x=-8; b.x=11; return d; }, go=(d,n,keys) => { for (let i=0;i<n;i++) d.tick(pack({ loose:true, yaw:Math.PI/2, ...keys(i) }),pack({})); return d.s.f[0]; };
  let d=duel(), f=go(d,60,i => ({ jump:i<3, forward:i<8?1:0 })); assert.ok(f.x+8>1.6&&f.x+8<2.4,`standing jump ${f.x+8}`); d=duel(); f=go(d,60,i => ({ jump:i<3 })); assert.ok(Math.abs(f.x+8)<1e-6);
  const run=back => { const d=duel(); go(d,30,() => ({ forward:1 })); return go(d,30,i => ({ jump:i<3, forward:i>6?back:1 })); }; const on=run(1), off=run(-1); assert.ok(Math.abs(on.vx-5)<1e-6); assert.ok(off.vx<on.vx-1&&off.vx>on.vx-AIR.steer*.5,`steered to ${off.vx}`);
  const after=hold => { const d=duel(); go(d,30,() => ({ forward:1 })); return go(d,45,i => ({ jump:i<3, forward:i<30||hold?1:0 })).vx; }; assert.ok(after(true)>3.4,`${after(true)}`); assert.ok(after(false)<2.1,`${after(false)}`); });
test('jump testing: a sprint jump works at every place, nobody else is about, and the enemy is where he should be', () => {
  for (const S of SPOTS) { const g=new { isle:IslandSim, canyon:CanyonSim, kingdom:KingdomSim, castle:CastleSim }[S.land]({ seed:4, god:true }); g.begin([0]); place(g,S); const p=g.p, [x,z,yaw]=S.from, u=Math.sin(yaw), w=Math.cos(yaw), y=(a,b) => g.land.stand?g.land.stand(p,a,b):g.land.ground(a,b); assert.ok(g.open(x,z,p)>0,S.name);
    assert.equal(g.s.f.filter((m,i) => i&&i<g.s.f.length-1&&m.state!=='dead').length,S.mob?1:0); if (S.mob?.chases) assert.equal(g.s.f[S.mob.who].mood,'after');
    let from=null, to=null, press=-1, sank=false, low=0; for (let i=0;i<400&&!to&&!sank;i++) { if (press<0&&i>15&&(S.name==='The beach'&&i>40||y(p.x,p.z)-y(p.x+u*1.6,p.z+w*1.6)>1.2||S.up&&y(p.x+u,p.z+w)-y(p.x,p.z)>.5)) press=i; g.tick([pack({ loose:true, yaw, forward:1, sprint:i>2, jump:press>=0&&i<press+3, attack:!!S.mob&&!S.mob.chases&&from&&p.air>.3&&p.air<.36 })]); if (p.aloft&&!from) { from=[p.x,p.z]; low=y(p.x,p.z); } sank=p.sunk>=0; if (from&&!p.aloft) to=[p.x,p.z]; }
    assert.ok(from,`${S.name}: no jump`); if (S===SPOTS[0]) { assert.ok(sank); continue; } assert.ok(to,`${S.name}: no landing`); const far=Math.hypot(to[0]-from[0],to[1]-from[1]); assert.ok(S.name==='The beach'?far>4:far>5.5&&low-y(...to)>1.5,`${S.name}: ${far} m, ${low-y(...to)} m down`);
    if (S.mob&&!S.mob.chases) { for (let i=0;i<8;i++) g.tick([pack({ loose:true, yaw })]); assert.equal(g.s.f[S.mob.who].state,'dead'); } } });
