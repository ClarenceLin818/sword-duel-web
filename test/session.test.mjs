import test from 'node:test'; import assert from 'node:assert/strict';
import { Sim, NO_INPUT, loadWeapons, packInput, MAP_IDS, WEAPON_IDS } from '../js/rules/sim.js'; import { OnlineSession } from '../js/online/session.js';
loadWeapons();
// Two copies of the duel joined by a pretend network with delay, jitter and shuffled delivery.
function play({ ping, jitter, seconds, late=0, breakAt }) {
  let now=0, seed=11; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647, wire=[];
  const mk=me=>{ const s=new Sim(); s.begin([0,2],0); return new OnlineSession(s,me,2,packInput({weapon:me?2:0}),m=>wire.push({ at:now+ping/2+rnd()*jitter, to:1-me, m:JSON.stringify(m) }),()=>now); };
  const P=[mk(0),mk(1)], keys=[{},{}], events=[[],[]];
  const read=me=>()=>{ const k=keys[me]; if (rnd()<.08) k.attack=!k.attack; if (rnd()<.05) k.block=!k.block; if (rnd()<.04) k.forward=rnd()*2-.6; k.dash=rnd()<.03; k.roll=rnd()<.02; k.jump=rnd()<.02; if (rnd()<.02) k.loose=!k.loose; k.yaw=(k.yaw||0)+rnd()*.1-.05; return packInput({ ...k, weapon:me?2:0, rematch:true }); };
  for (let f=0;f<seconds*60;f++) { now+=1000/60;
    for (let i=wire.length-1;i>=0;i--) if (wire[i].at<=now) { const w=wire.splice(i,1)[0]; P[w.to].receive(JSON.parse(w.m)); }
    if (breakAt===f) P[1].sim.state.fighters[0].health=33; // pretend the guest's browser got its sums wrong
    P.forEach((p,i)=>{ if (i===0||f>late) events[i].push(...p.update(1/60,read(i))); }); }
  return { P, events };
}
const agree=({P})=>{ const t=Math.min(...P.map(p=>p.known))-1; P.forEach(p=>p.replay()); assert.deepEqual(P[0].snaps.get(t),P[1].snaps.get(t)); assert.ok(t>0); return t; };
for (const [name,o] of [['same room',{ping:4,jitter:2}],['same country',{ping:50,jitter:12}],['across the world',{ping:220,jitter:40}],['guest starts late',{ping:60,jitter:10,late:20}]])
  test('both sides see the same duel: '+name,()=>{ const r=play({ ...o, seconds:60 }), t=agree(r); assert.ok(t>3400,'ticks '+t); assert.equal(r.P[1].stats.repairs,0); assert.ok(Math.abs(r.P[0].sim.state.tick-r.P[1].sim.state.tick)<=4,'apart '+(r.P[0].sim.state.tick-r.P[1].sim.state.tick));
    assert.ok(r.events[0].filter(e=>e.kind==='hit').length>4); console.log(name,r.P.map(p=>p.stats),'rtt',Math.round(r.P[0].rtt)); });
test('a guest that drifts is put right by the host',()=>{ const r=play({ ping:60, jitter:10, seconds:10, breakAt:300 }); agree(r); assert.ok(r.P[1].stats.repairs>=1); });
test('waits when the other side goes quiet, and carries on after',()=>{ const r=play({ ping:60, jitter:5, seconds:3 }), p=r.P[0], t=p.sim.state.tick; for (let i=0;i<120;i++) p.update(1/60,()=>0); assert.ok(p.sim.state.tick-t<=24); });
import { logOnlineFight, replayFight } from '../js/online/fight-log.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts(); import { levelById } from '../js/engines/boss-levels.js';
test('an online fight log plays again exactly',()=>{ const {P}=play({ ping:80, jitter:10, seconds:40 }); for (const p of P) { const log=logOnlineFight(p,{weapons:[0,2],map:0}); const sim=replayFight(log,()=>{}), t=log.a.length; p.replay(); assert.deepEqual(sim.state,t===p.sim.state.tick?p.sim.state:p.snaps.get(t)); } });
test('junk from the other side is ignored',()=>{ const r=play({ ping:20, jitter:0, seconds:2 }), p=r.P[1]; for (const m of [{t:'s',s:null},{t:'s',s:{tick:1,fighters:[{},{}]}},{t:'i',a:[],q:[[0,1e9,[1]]]},{t:'i',a:[1e9,'x'],q:[[0,p.inputs[0].length,['x',{},NaN]],[7,0,[1]],null],x:[[0,'x'],[9,9],4]},{t:'i'},{}]) p.receive(m); p.update(1/60,()=>0); });
test('no map jumps to another one before the first buttons arrive',()=>{ for (let map=0;map<MAP_IDS.length;map++) { let now=0; const wire=[], seen=[];
  const P=[0,1].map(me=>{ const s=new Sim(); s.begin([0,2],map); return new OnlineSession(s,me,2,packInput({ weapon:me?2:0, map }),m=>wire.push([now+110,1-me,JSON.stringify(m)]),()=>now); });
  for (let f=0;f<90;f++) { now+=1000/60; while (wire.length&&wire[0][0]<=now) { const [,to,m]=wire.shift(); P[to].receive(JSON.parse(m)); } P.forEach((p,me)=>seen.push(...p.update(1/60,()=>packInput({ weapon:me?2:0, map })))); }
  assert.deepEqual(seen.filter(e=>e.kind==='map'),[],MAP_IDS[map]); assert.deepEqual(P.map(p=>p.sim.state.map),[map,map]); assert.ok(P[1].known>60); } });
test('session: a player is only given up after real silence, not while they first draw the map or while this computer itself stands still', () => {
  let now=0; const S=new OnlineSession(new Sim(),0,2,NO_INPUT,() => {},() => now,2,1), hear=() => S.receive({ t:'i', n:1, q:[], a:[0,0] },1), pass=(ms, step=16) => { for (let t=0;t<ms;t+=step) { now+=step; S.update(0,() => 0); } };
  pass(20000); assert.ok(!S.lost(1)); pass(6000); assert.ok(S.lost(1));
  hear(); assert.ok(!S.lost(1)); pass(8000); assert.ok(!S.lost(1)); now+=8000; S.update(0,() => 0); assert.ok(!S.lost(1)); pass(1500); assert.ok(S.lost(1)); });
test('session: with several players, one who stands still in the first twenty seconds gets more time than later', () => {
  let now=0; const S=new OnlineSession(new Sim(),0,2,NO_INPUT,() => {},() => now,3,1), hear=() => S.receive({ t:'i', n:1, q:[], a:[0,0,0] },1);
  hear(); now=14000; assert.ok(!S.lost(1)); now=15500; assert.ok(S.lost(1)); S.sim.state.tick=1300; hear(); now+=5500; assert.ok(!S.lost(1)); now+=1000; assert.ok(S.lost(1)); });
// Which of the events that truly happened were never shown, and how many were shown that never happened, or twice. Each one shown counts for one only.
const told=(P, events, kinds) => P.map((p,me) => { const real=[]; replayFight(logOnlineFight(p,{ weapons:[0,2], map:0 }),(_,list) => real.push(...list.filter(e => kinds.includes(e.kind)))); const left=events[me].filter(e => kinds.includes(e.kind)), n=left.length; let missed=0;
  for (const e of real) { const i=left.findIndex(q => q.kind===e.kind&&q.by===e.by&&q.move===e.move&&Math.abs(q.tick-e.tick)<=30); if (i<0) missed++; else left.splice(i,1); } return { real:real.length, shown:n, missed, extra:left.length }; });
test('everything that happens in a fight is shown, and hardly anything twice, however late the other side’s buttons come', () => {
  for (const ping of [4,120,220]) { const r=play({ ping, jitter:ping/6, seconds:90 }); for (const t of told(r.P,r.events,['hit','block','parry','break'])) { assert.ok(t.real>10,`${t.real}`); assert.ok(t.missed<=1,`ping ${ping}: ${JSON.stringify(t)}`); assert.ok(t.extra<=t.real*.5,`ping ${ping}: ${JSON.stringify(t)}`); if (process.env.SAY) console.log(ping,JSON.stringify(t)); } } });
test('each turn of a fast spin is shown that hits, though they are only a few ticks apart', () => {
  const w=WEAPON_IDS.indexOf('quillblade'), g=new (levelById('isle').Sim)({ seed:4, players:2 }); g.begin([w,w]); const s=new OnlineSession(g,0,2,0,() => {},() => 0,2,0), p=g.state.fighters[0], f=g.state.fighters.find((q,i) => i&&q.enemyKind); p.attackSpeedFactor=1.4; p.bag={ ...p.bag, spin:1 }; f.health=f.maxHealth=999; Object.assign(p,{ x:f.x+1.1, z:f.z, lastX:f.x+1.1, lastZ:f.z, facing:-Math.PI/2 });
  let real=0, shown=0; const spun=list => list.filter(e => e.kind==='hit'&&e.move==='spinAttack').length; for (let i=0;i<150;i++) { g.tick([packInput({ weapon:w, loose:true, yaw:-Math.PI/2, tool:i<3?2:0 }),packInput({ weapon:w })]); real+=spun(g.events); shown+=spun(s.fresh()); } assert.ok(real>=3); assert.equal(shown,real); });
