import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons, copyState, pack, NEUTRAL, RULES, STEP, UNPARRYABLE, FLOORS } from '../js/sim.js';
import { MOBS } from '../js/mobs.js';
import { BOSSES } from '../js/bosses.js';
import { WITCH, NAILS, VENOM, FLASK, KNIFE, HOW, flaskAt } from '../js/witch.js';
import { POISON, healthy, dose, wears, gauge } from '../js/effects.js';
import { WITCH_MOVES as M, WITCH_CLIPS, WITCH_WILD, FEED, MAUL, SCALE, bossPose, bossBones, bossStretch, bossSticks, bossWalk, robe } from '../js/witch-moves.js';
import { Session } from '../js/session.js';
import { Recorder, replay, write, read, describe } from '../js/log.js';
import { needAll } from '../js/catalog.js'; await needAll();
const WitchSim=BOSSES.find(b => b.kit.id==='witch').Sim; // as the game has her, with the shotgun for whoever is given it
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const calm=(opts) => { const g=new WitchSim({ seed:5, ...opts }), n=g.opts.players; g.begin([0,1,2,0].slice(0,n)); while (g.s.phase==='count') g.tick(Array(Math.max(2,n)).fill(NEUTRAL)); const f=g.s.f[1]; f.wait=f.flitAt=1e9; g.events.length=0; return g; };
const face=(d, opts={}) => { const g=calm(opts), [a,b]=g.s.f; b.x=b.z=b.face=0; a.x=0; a.z=d; a.face=Math.PI; if (opts.old) { b.hot=true; b.health=100; } return g; };
const run=(g, k, press=() => ({}), more=0) => { const [a,b]=g.s.f; g.begins(b,a,k); b.lead=0; let rest=more; for (let i=0;i<900&&(b.state==='attack'||g.s.freeze>0||rest-->0);i++) { b.wait=1e9; g.tick(pack(press(b.t,b,i)),NEUTRAL); } return g; };
const of=(g, kind) => g.events.filter(e => e.kind===kind&&e.by===0), CLIPS=[...Object.entries(M),...Object.entries(WITCH_CLIPS),...Object.entries(WITCH_WILD).map(([k,c]) => ['old '+k,c])];

test('witch: half as tall again as a player, a boss with a name, and her moves are called like nobody else’s', () => {
  assert.equal(SCALE,1.5); const B=BOSSES.find(b => b.kit===NAILS); assert.equal(B.name,'Mountain Witch'); const others=[...BOSSES.filter(b => b!==B),...MOBS.filter(m => m.kit)].flatMap(b => Object.keys(b.kit.M)); for (const k in M) assert.ok(!others.includes(k),k); });
test('witch: nothing bends wrongly in any of her poses, and she stays above the ground', () => { for (const [k,m] of CLIPS) for (let t=0;t<=m.total;t+=1/30) { const q=bossPose(m,t), B=bossBones(q); assert.ok(bossStretch(q)<(k==='sprint'?.17:.07),`${k} ${t.toFixed(2)} ${bossStretch(q)}`); for (const b in B) { assert.ok([...B[b].at,...B[b].x,...B[b].y].every(Number.isFinite),k); assert.ok(B[b].at[1]>(k.endsWith('defeat')?-.17:-.03),`${k} ${t.toFixed(2)} ${b} ${B[b].at[1]}`); } for (const old of [false,true]) assert.ok(robe(B,[0,0],old).flat(2).every(Number.isFinite)); }
  for (const old of [0,1]) for (let u=0;u<1;u+=.1) assert.ok(bossStretch(bossWalk(u,1,0,1,0,0,old))<.02); });
test('witch: young she keeps upright, old she is bent double', () => { assert.ok(bossPose(WITCH_CLIPS.guard,0).c[0]<10); assert.ok(bossPose(WITCH_WILD.guard,0).c[0]>45); const { burst, total }=WITCH_CLIPS.ignite; assert.equal(bossPose(WITCH_CLIPS.ignite,burst-.05).old,0); assert.equal(bossPose(WITCH_CLIPS.ignite,total).old,1); });

test('knives: they hit once a throw from near and far, she backs away while she throws, and they can be blocked, parried and rolled through', () => {
  for (const d of [2,4,8]) { let back=0; const g=run(face(d),'knives',(t,b) => { back=Math.min(back,b.z); return {}; },40), hits=of(g,'hit'); assert.equal(hits.length,1,`at ${d}`); assert.equal(hits[0].move,'knives'); assert.ok(back<-1.5,'backs away'); assert.equal(g.s.f[0].venom,0,'no poison on a knife'); }
  let g=run(face(6),'knives',() => ({ block:true }),40); assert.equal(of(g,'block').length,1); assert.equal(g.s.f[0].health,RULES.health);
  g=run(face(6),'knives',(t,b) => ({ block:b.knives.length>0&&b.knives[6]>.12 }),40); assert.ok(of(g,'parry').length>=1); assert.ok(g.s.f[1].posture<=WITCH.thrown*3+1e-9&&g.s.f[1].posture>0); assert.notEqual(g.s.f[1].state,'recoil');
  g=run(face(6),'knives',(t,b) => ({ roll:b.knives.length>0&&b.knives[6]>.10, side:1 }),40); assert.equal(g.s.f[0].health,RULES.health); assert.equal(g.s.f[1].knives.length%9,0); });
test('potion: it flies in an arc and leaves a cloud where it bursts, which goes after its time', () => {
  const g=face(7), [a,b]=g.s.f; g.begins(b,a,'potion'); b.lead=0; let top=0; while (b.flT<0) g.tick(NEUTRAL,NEUTRAL); a.x=6; const y=b.flY; while (b.flEnd<0) { top=Math.max(top,flaskAt(b).y); g.tick(NEUTRAL,NEUTRAL); } assert.ok(top>y+.4,'an arc'); assert.equal(b.flHow,HOW.ground); assert.equal(b.clouds.length,4); assert.ok(Math.hypot(b.clouds[0],b.clouds[1]-7)<.6); b.wait=1e9; for (let i=0;i<FLASK.cloud.lasts*60+3;i++) { b.wait=1e9; g.tick(NEUTRAL,NEUTRAL); } assert.equal(b.clouds.length,0); assert.equal(a.venom,0); assert.equal(a.health,RULES.health); });
test('potion: a block lets half the poison through and leaves the cloud, a parry lets nothing through and there is no cloud', () => {
  const till=press => { const g=face(6), [a,b]=g.s.f; g.begins(b,a,'potion'); b.lead=0; for (let i=0;i<300&&!(b.flEnd>=0);i++) g.tick(pack(press(b)),NEUTRAL); return g; };
  let g=till(() => ({})); assert.equal(of(g,'hit').length,1); assert.equal(g.s.f[0].venom,VENOM.potion); assert.equal(g.s.f[1].clouds.length,4);
  g=till(() => ({ block:true })); assert.equal(of(g,'block').length,1); assert.equal(g.s.f[0].venom,VENOM.potion*POISON.blocked); assert.equal(g.s.f[1].clouds.length,4);
  g=till(b => ({ block:b.flT>b.flFor-.27 })); assert.equal(of(g,'parry').length,1); assert.equal(g.s.f[0].venom,0); assert.equal(g.s.f[1].clouds.length,0); });
test('nobody who walks out of the cloud after a potion struck them is poisoned in her first shape; whoever stays in it is', () => {
  for (const stay of [false,true]) { const g=face(6), a=g.s.f[0]; run(g,'potion',(t,b) => ({ side:stay||!b.clouds.length?0:1 }),200); assert.equal(a.sick,+stay,'stay '+stay); } });

test('poison: the bar empties two seconds after the last dose, a full one poisons once and is not piled up, and then it starts from nothing', () => {
  const p=healthy(); let lost=0; assert.equal(dose(p,50),false); for (let t=0;t<POISON.wait-.05;t+=STEP) wears(p,STEP,100); assert.equal(p.venom,50); for (let t=0;t<1.05;t+=STEP) wears(p,STEP,100); assert.ok(p.venom<32&&p.venom>28); assert.equal(dose(p,80),true); assert.equal(gauge(p),1);
  for (let t=0;t<POISON.lasts+.1;t+=STEP) { dose(p,50); lost+=wears(p,STEP,100); if (t>POISON.lasts-.1) break; } assert.ok(Math.abs(lost-POISON.share*100*(POISON.lasts))<=2.01,String(lost)); assert.equal(p.sick,1); while (p.ill>0) wears(p,STEP,100); assert.equal(p.venom,0); });
test('poison: it hurts without stopping anybody or costing posture, can kill, and ends with the witch', () => {
  const g=face(9), [a,b]=g.s.f; g.affects(0,'poison',100); assert.equal(of(g,'poisoned').length,1); let i=0; while (a.ill>0&&i++<900) { b.wait=1e9; b.x=b.z=0; a.x=0; a.z=9; g.tick(pack({ forward:.2 }),NEUTRAL); assert.equal(a.state,'free'); assert.equal(a.posture,0); assert.ok(a.flash>1); assert.equal(g.s.freeze,0); } assert.ok(Math.abs(a.health-(RULES.health-POISON.lasts*POISON.share*100))<1e-6,String(a.health));
  const h=face(9), c=h.s.f[0]; c.health=3; h.affects(0,'poison',100); for (let j=0;j<200&&h.s.phase==='fight';j++) { h.s.f[1].wait=1e9; h.tick(NEUTRAL,NEUTRAL); } assert.equal(c.state,'dead'); assert.equal(h.s.winner,1);
  const k=face(2,{ old:true }), d=k.s.f[0]; k.affects(0,'poison',100); k.s.f[1].health=1; k.resolve(0,'slash1'); for (let j=0;j<20;j++) k.tick(NEUTRAL,NEUTRAL); assert.equal(d.ill,0); assert.equal(k.s.f[1].clouds.length,0); });

test('bite: neither a block nor a parry helps, she draws them in, bites three times and lets go; whoever rolls or steps aside is not caught', () => {
  assert.ok(UNPARRYABLE.includes('bite')); for (const press of [() => ({}),() => ({ block:true })]) { const g=run(face(4),'bite',press), a=g.s.f[0]; assert.equal(of(g,'grab').length,1); assert.equal(of(g,'hit').length,FEED.at.length); assert.equal(of(g,'drop').length,1); assert.equal(a.health,RULES.health-M.feed.damage*FEED.at.length); assert.notEqual(a.state,'held'); assert.equal(a.venom,0); }
  const at=M.bite.hits[0].at; for (const o of [{ roll:true, side:1 },{ dash:true, side:1 }]) { const g=run(face(4),'bite',t => t>at-.30?o:{}); assert.equal(of(g,'grab').length,0,JSON.stringify(o)); } });
test('old: every blow is poisoned, half of it through a block and none through a parry', () => {
  for (const k of ['claw1','claw2','claw3']) { for (const d of [1.2,2,3]) { const g=run(face(d,{ old:true }),k); assert.equal(of(g,'hit').length,1,`${k} at ${d}`); assert.ok(Math.abs(g.s.f[0].venom-VENOM.old[k])<.01||g.s.f[0].venomAt>POISON.wait); }
    const b=run(face(2,{ old:true }),k,() => ({ block:true })); assert.equal(of(b,'block').length,1,k); assert.equal(b.s.f[0].venom,VENOM.old[k]/2);
    let at=9; run(face(2,{ old:true }),k,(t,b) => { if (at===9&&b.hitN>=0) at=t; return {}; }); const p=run(face(2,{ old:true }),k,t => ({ block:t>at-.14&&t<at+.2 })); assert.equal(of(p,'parry').length,1,k); assert.equal(p.s.f[0].venom,0); assert.equal(of(p,'parry')[0].posture,WITCH.parried); } });
test('old: she runs on hands and feet, leaps, and mauls whoever she lands on, who is poisoned from it; a dash to the side gets away', () => {
  const g=run(face(11,{ old:true }),'sprint'), a=g.s.f[0], b=g.s.f[1]; const moves=g.events.filter(e => e.kind==='swing'&&e.by===1).map(e => e.move); assert.deepEqual(moves,['sprint','pounce','maul']); assert.equal(of(g,'grab').length,1); assert.equal(of(g,'hit').length,MAUL.at.length); assert.equal(a.sick,1); assert.ok(a.ill>0); assert.notEqual(a.state,'held');
  const away=run(face(4.5,{ old:true }),'pounce',t => t>.52?{ dash:true, side:1 }:{}); assert.equal(of(away,'grab').length,0); });
test('at half her health she changes, and from then on only uses the old one’s moves; before it only the young one’s', () => {
  const g=new WitchSim({ seed:11 }), used=[new Set(),new Set()]; g.begin([0]); for (let i=0;i<60*150;i++) { const [a,b]=g.s.f; a.health=100; if (i===60*75) b.health=Math.floor(b.most/2)-1; if (i%400===0&&a.state==='free') { a.x=-6+(i/400%3)*5; a.z=2; } g.tick(pack({ forward:i%300<120?1:0 }),NEUTRAL); assert.ok(Math.hypot(b.x,b.z)<=12.01); for (const e of g.events.splice(0)) if (e.kind==='swing'&&e.by===1) used[+b.hot].add(e.move); }
  assert.deepEqual([...used[0]].sort(),['bite','cut','feed','flit','knives','knives2','potion']); assert.deepEqual([...used[1]].sort(),['claw1','claw2','claw3','maul','pounce','skitter','sprint']); });
test('in God mode she grabs and lets go again, and there is no poison and no harm', () => { for (const k of ['bite','potion','knives']) { const g=run(face(3,{ god:true }),k,undefined,60), a=g.s.f[0]; assert.equal(a.health,RULES.health); assert.equal(a.venom,0); }
  for (const [k,old] of [['bite',false],['pounce',true]]) { const g=face(3,{ god:true, old }), a=g.s.f[0], [,b]=g.s.f; let held=0; g.begins(b,a,k); for (let i=0;i<400;i++) { b.wait=b.flitAt=1e9; g.tick(NEUTRAL,NEUTRAL); held+=a.state==='held'; assert.equal(a.health,RULES.health); assert.equal(a.posture,0); assert.equal(a.venom+a.ill,0); } assert.ok(held>60,k+' '+held); assert.equal(a.state,'free',k); }
  const g=run(face(3,{ god:true, old:true }),'pounce'); assert.equal(g.s.f[0].health,RULES.health); assert.equal(g.s.f[0].ill,0); });
test('somebody who breaks her posture frees a friend from her hands', () => { const g=face(3,{ players:2 }), [a,b,c]=g.s.f; c.x=9; b.target=0; g.begins(b,a,'bite'); for (let i=0;i<200&&a.state!=='held';i++) g.tick([NEUTRAL,NEUTRAL]); assert.equal(a.state,'held'); for (let i=0;i<20;i++) g.tick([NEUTRAL,NEUTRAL]); g.breaks(1); g.tick([NEUTRAL,NEUTRAL]); assert.notEqual(a.state,'held'); assert.equal(b.state,'stagger'); });

const wild=seed => { let r=seed; const rnd=() => (r=r*16807%2147483647)/2147483647; let p={}; return i => { if (i%20===0) p={ forward:rnd()*2-.6, side:rnd()*2-1, attack:rnd()<.4, block:rnd()<.4, roll:rnd()<.15, jump:rnd()<.1, dash:rnd()<.1 }; return p; }; };
test('a fight alone is played back exactly from its log', () => { const who='witch', h=new WitchSim({ seed:42 }), l=new Recorder(h,[0,0],WITCH.map,42,who), a=wild(3); h.begin([0,0]); const said=[]; for (let i=0;i<4000;i++) { const b=pack({ map:0, ...a(i) }); h.tick(b,NEUTRAL); if (h.s.f[0].health>0) h.s.f[0].health=h.s.f[0].health; l.tick(b,NEUTRAL,[]); said.push(...h.events.splice(0).map(e => describe(e,x => x?'She':'You'))); } const text=write(l.done(null),103); assert.deepEqual(replay(read(text),() => {}).s,h.s); assert.ok(text.includes('Mountain Witch')||text.includes('knives')); assert.ok(!said.join().includes('undefined')); });
test('four players: everything plays back from a copy, also when one leaves, nobody falls out of the arena, and it passes the check online', () => {
  const act=[3,5,7,11].map(wild), all=[], at=[], g=new WitchSim({ seed:9, players:4 }); g.begin([0,2,1,0]); let held=0, ill=0; for (let i=0;i<4200;i++) { all.push(act.map((f,k) => k===2&&i>=2600?null:pack({ weapon:[0,2,1,0][k], ...f(i) }))); if (i===1500) g.s.f[1].health=600; at.push(copyState(g.s)); g.tick(all[i]); for (const f of g.s.f) { assert.ok(Math.hypot(f.x,f.z)<=12.01&&Number.isFinite(f.health)); held+=f.state==='held'; ill+=f.ill>0; } } assert.ok(held>30&&ill>30,`${held} ${ill}`);
  const h=new WitchSim({ seed:9, players:4 }); for (const from of [700,2400]) { h.s=copyState(at[from]); for (let i=from;i<4200;i++) { if (i===1500) h.s.f[1].health=600; h.tick(all[i]); } assert.deepEqual(h.s,g.s); } });
test('the leap goes high, and on the floor every rake is as wide as the first, from one side right across to the other', () => {
  let top=0; for (let t=0;t<M.pounce.total;t+=1/60) top=Math.max(top,bossBones(bossPose(M.pounce,t)).foot_r.at[1]*SCALE); assert.ok(top>1.3,'feet '+top); const wide=[];
  M.maul.hits.forEach(({ at, by }) => { if (by==='teeth') return; const o=[]; for (let t=at-.12;t<=at+.09;t+=1/120) { const p=bossSticks(bossPose(M.maul,t))[by][1]; o.push(Math.atan2(p[0],p[2])*180/Math.PI); } wide.push(Math.max(...o)-Math.min(...o)); });
  assert.equal(wide.length,4); assert.ok(Math.min(...wide)>165,wide.join()); assert.ok(Math.max(...wide)-Math.min(...wide)<6,wide.join()); });
test('she leaps on someone eight metres away, and at every blow on the floor her hand is over them and everything stands still for a moment',() => {
  const g=face(8,{ old:true }), [a,b]=g.s.f; g.begins(b,a,'pounce'); let paused=0; for (let i=0;i<400;i++) { b.wait=b.flitAt=1e9; const n=g.events.length; g.tick(NEUTRAL,NEUTRAL); for (const e of g.events.slice(n)) if (e.kind==='hit'&&e.move==='maul') paused+=g.s.freeze>0; } assert.equal(of(g,'grab').length,1); assert.equal(paused,MAUL.at.length);
  M.maul.hits.forEach(({ at, by }) => { if (by==='teeth') return; const [x,y,z]=bossSticks(bossPose(M.maul,at))[by][1]; assert.ok(Math.abs(x)<.4&&y>.05&&y<.6&&z>.6,[x,y,z].join()); }); });
test('as she changes, a shockwave hurts, poisons and throws back whoever is near; a roll, distance or God mode takes the harm out of it',() => {
  const change=(d, opts, press=() => ({})) => { const g=face(d,opts), [a,b]=g.s.f; b.hot=true; g.set(b,'ignite'); for (let i=0;i<110;i++) { b.wait=b.flitAt=1e9; g.tick(pack(press(b.t)),NEUTRAL); } return [a,Math.hypot(a.x-b.x,a.z-b.z)]; };
  const [near,far]=change(3); assert.ok(near.health<RULES.health); assert.ok(near.venom>0); assert.ok(far>4.5,'thrown to '+far);
  assert.equal(change(11)[0].health,RULES.health); const [god,at]=change(3,{ god:true }); assert.equal(god.health,RULES.health); assert.equal(god.venom,0); assert.ok(at<3.5); });
test('old: for the bite her mouth comes right down to the face of whoever is under her, and stays there', () => { for (let t=MAUL.at.at(-1);t<MAUL.until;t+=1/60) { const h=bossBones(bossPose(M.maul,t)).head, m=h.at.map((v,i) => (v+h.y[i]*.1+h.z[i]*.17)*SCALE); assert.ok(m[1]<.62&&m[1]>.2&&m[2]>.8&&m[2]<1.15,t.toFixed(2)+' '+m.join()); } }); // their face is 0.95 m in front of her, up to 0.4 m high
