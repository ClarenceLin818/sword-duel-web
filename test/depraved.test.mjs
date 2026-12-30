// The Depraved Scout: the Scout's health and posture, five blows he can't stop, a fall at the end, and neither block nor parry.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons, pack, thought, WEAPON_IDS, NEUTRAL, ARMS, RULES } from '../js/sim.js';
import { SCOUT } from '../js/scout.js'; import { DepravedSim, DEPRAVED, depravedBot, LAST } from '../js/depraved.js'; import { FALL } from '../js/depraved-moves.js'; import { mobOf } from '../js/mobs.js';
import { Bot, PRESETS } from '../js/bot.js'; import { Recorder, replay, write, read } from '../js/log.js'; import { samplePose, EXTRA, MOVE_SETS } from '../js/moves.js';
import { needAll } from '../js/catalog.js'; await needAll();
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const seeded=s => () => ((s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0)>>>0)/4294967296;
const fight=(w=0, gap=1.4) => { const sim=new DepravedSim({ practice:true, mob:'depraved' }); sim.begin([w,0],0); sim.s.phase='fight'; sim.s.now=5; const [a,b]=sim.s.f; a.x=-gap/2; b.x=gap/2; return sim; };
const land=(sim, move, i=0) => { const f=sim.s.f[i]; f.state='attack'; f.move=move; f.landed=false; sim.s.freeze=0; return sim.resolve(i,move); };
const M=ARMS.splinter.M, ON=pack({ attack:true });

test('his health and posture are the Scout’s: three basic hits beat him, one parry of any blow breaks him', () => {
  assert.deepEqual([DEPRAVED.health,DEPRAVED.posture,DEPRAVED.parried],[SCOUT.health,SCOUT.posture,SCOUT.parried]);
  for (const w of WEAPON_IDS.keys()) for (const a of ['slash1','slash2','slash3']) { const sim=fight(w,1.7), s=sim.s.f[1]; land(sim,a); land(sim,a); assert.ok(s.health>0&&s.state!=='stagger'); land(sim,a); assert.equal(s.state,'dead'); }
  for (const mv in M) { const sim=fight(), [you,s]=sim.s.f; you.block=true; you.blockAt=sim.s.now-.05; assert.equal(land(sim,mv,1),'parry'); assert.equal(s.state,'stagger',mv); }
});
test('one press of attack brings all five blows, and then he falls and gets up', () => {
  const sim=fight(0,8), f=sim.s.f[1], moves=[]; let slams=0, t=0; for (;t<60*6;t++) { sim.tick(NEUTRAL,t<3?ON:NEUTRAL); for (const e of sim.events.splice(0)) { if (e.kind==='swing'&&e.by===1) moves.push(e.move); if (e.kind==='slam') slams++; } if (t>5&&f.state==='free') break; }
  assert.deepEqual(moves,Object.keys(M)); assert.equal(moves.length,5); assert.equal(slams,1); assert.ok(t/60>3.5&&t/60<4.2,String(t/60));
});
test('hits while he falls or lies there neither stop the fall nor shorten it, and he can be beaten on the floor', () => {
  for (const at of [FALL.from+.02,1.3]) { const sim=fight(0,1.4), f=sim.s.f[1]; Object.assign(f,{ state:'attack', move:LAST, t:at, landed:true, rootWas:1.9 }); for (let i=0;i<2;i++) sim.tick(NEUTRAL,NEUTRAL); const was=f.t; land(sim,'slash1'); assert.equal(f.health,SCOUT.health-SCOUT.basic); assert.deepEqual([f.state,f.move,f.t],['attack',LAST,was]);
    land(sim,'slash1'); land(sim,'slash1'); assert.equal(f.state,'dead'); assert.equal(!!f.prone,at>1); }
  const sim=fight(0,1.4), f=sim.s.f[1]; Object.assign(f,{ state:'attack', move:'slash2', t:.05 }); land(sim,'slash1'); assert.equal(f.state,'hit'); // before that a hit stops him
});
test('whatever buttons he is given, he only runs and swings, and never guards', () => {
  const sim=fight(0,3), rnd=seeded(4), did=new Set(); sim.opts.endless=true; let held=0, b={};
  for (let i=0;i<60*60;i++) { if (--held<0) { held=rnd()*30; b={ attack:rnd()<.3, block:rnd()<.5, dash:rnd()<.3, roll:rnd()<.3, jump:rnd()<.3, sprint:rnd()<.4, forward:rnd()*2-1, side:rnd()*2-1 }; } sim.tick(pack({ attack:i%50<3 }),NEUTRAL,() => thought(pack(b))); const f=sim.s.f[1]; did.add(f.state); assert.equal(f.block,false); assert.equal(sim.guarding(f),false); if (f.state==='attack') assert.ok(M[f.move],f.move); }
  for (const s of did) assert.ok(['free','attack','hit','stagger'].includes(s),s);
});
test('the player can answer every blow: the gaps between them are longer than a guard takes to come back after a hit', () => {
  const names=Object.keys(M); for (let i=1;i<names.length;i++) assert.ok(M[names[i-1]].chain-M[names[i-1]].hit+M[names[i]].hit>=RULES.light[1]+.08,names[i]);
  let cost=0; for (const mv in M) cost+=M[mv].posture*RULES.blockCost; assert.ok(cost<RULES.posture); // one whole combo can be blocked
});
test('a practice fight with him is won and lost, and its log plays back exactly', () => {
  const sim=new (mobOf('depraved').Sim)({ practice:true, mob:'depraved' }); sim.begin([1,0],0); const log=new Recorder(sim,[1,0],0), you=seeded(9), bot=new Bot(depravedBot({ ...PRESETS.normal, mode:'full', attackChoice:'any', hold:false }),seeded(3));
  for (let i=0;i<60*40;i++) { const a=pack({ weapon:1, attack:i%40<4, block:i%130>90, forward:you()<.7?1:0 }), said=[]; sim.tick(a,NEUTRAL,() => { const n=pack(bot.step(sim,sim.s.f[1])); said.push(n); return thought(n); }); log.tick(a,NEUTRAL,said); }
  const text=write(log.done({}),56), back=replay(read(text),() => {}); assert.deepEqual(back.s,sim.s); assert.match(text,/Depraved Scout/);
});
test('every clip of his is whole, and each blow starts where the one before it goes on', () => {
  for (const id in EXTRA) if (id.startsWith('splinter_')) for (let t=0;t<=EXTRA[id].total;t+=.02) for (const v of Object.values(samplePose(id,t)).flat()) assert.ok(Number.isFinite(v),id);
  for (let i=1;i<5;i++) { const p=samplePose('splinter_slash'+i,M['slash'+i].chain), q=samplePose('splinter_slash'+(i+1),0); for (const c of ['g','d','c','p']) p[c].forEach((v,k) => assert.ok(Math.abs(v-q[c][k])<(c==='c'?1:.02),`${i} ${c}`)); }
});
test('until he notices somebody he stands and shuffles calmly: no twitch is left over when he stops, nothing jumps, and the stick stays off the floor', () => {
  const W=MOVE_SETS.splinter.walkPose, now=(p,v,r,t) => { const { root, ...q }=W(p,0,v,r,t); return Object.values(q).flat(); };
  for (const r of [0,1]) for (let p=0;p<1;p+=.05) assert.deepEqual(now(p,0,r,2),now(0,0,r,2)); // the same wherever in a step he stopped
  for (let t=0,was=null;t<12;t+=1/60) { const v=t<6?1.45:0, q=W(t/.68%1,0,v,1,t), tip=q.g[1]+q.d[1]/Math.hypot(...q.d)*.87; assert.ok(tip>.02&&tip<.30,`${t} ${tip}`);
    const c=[...q.c,q.look]; if (was&&Math.abs(t-6)>.02) c.forEach((x,j) => assert.ok(Math.abs(x-was[j])<1.2,`${t} ${j}`)); was=c; }
});
