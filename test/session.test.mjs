import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Sim, NEUTRAL, loadWeapons, pack, MAP_IDS } from '../js/sim.js'; import { Session } from '../js/session.js';
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
// Two copies of the duel joined by a pretend network with delay, jitter and shuffled delivery.
function play({ ping, jitter, seconds, late=0, breakAt }) {
  let now=0, seed=11; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647, wire=[];
  const mk=me=>{ const s=new Sim(); s.begin([0,2],0); return new Session(s,me,2,pack({weapon:me?2:0}),m=>wire.push({ at:now+ping/2+rnd()*jitter, to:1-me, m:JSON.stringify(m) }),()=>now); };
  const P=[mk(0),mk(1)], keys=[{},{}], events=[[],[]];
  const read=me=>()=>{ const k=keys[me]; if (rnd()<.08) k.attack=!k.attack; if (rnd()<.05) k.block=!k.block; if (rnd()<.04) k.forward=rnd()*2-.6; k.dash=rnd()<.03; k.roll=rnd()<.02; k.jump=rnd()<.02; if (rnd()<.02) k.loose=!k.loose; k.yaw=(k.yaw||0)+rnd()*.1-.05; return pack({ ...k, weapon:me?2:0, rematch:true }); };
  for (let f=0;f<seconds*60;f++) { now+=1000/60;
    for (let i=wire.length-1;i>=0;i--) if (wire[i].at<=now) { const w=wire.splice(i,1)[0]; P[w.to].receive(JSON.parse(w.m)); }
    if (breakAt===f) P[1].sim.s.f[0].health=33; // pretend the guest's browser got its sums wrong
    P.forEach((p,i)=>{ if (i===0||f>late) events[i].push(...p.update(1/60,read(i))); }); }
  return { P, events };
}
const agree=({P})=>{ const t=Math.min(...P.map(p=>p.known))-1; P.forEach(p=>p.replay()); assert.deepEqual(P[0].snaps.get(t),P[1].snaps.get(t)); assert.ok(t>0); return t; };
for (const [name,o] of [['same room',{ping:4,jitter:2}],['same country',{ping:50,jitter:12}],['across the world',{ping:220,jitter:40}],['guest starts late',{ping:60,jitter:10,late:20}]])
  test('both sides see the same duel: '+name,()=>{ const r=play({ ...o, seconds:60 }), t=agree(r); assert.ok(t>3400,'ticks '+t); assert.equal(r.P[1].stats.repairs,0); assert.ok(Math.abs(r.P[0].sim.s.tick-r.P[1].sim.s.tick)<=4,'apart '+(r.P[0].sim.s.tick-r.P[1].sim.s.tick));
    assert.ok(r.events[0].filter(e=>e.kind==='hit').length>4); console.log(name,r.P.map(p=>p.stats),'rtt',Math.round(r.P[0].rtt)); });
test('a guest that drifts is put right by the host',()=>{ const r=play({ ping:60, jitter:10, seconds:10, breakAt:300 }); agree(r); assert.ok(r.P[1].stats.repairs>=1); });
test('waits when the other side goes quiet, and carries on after',()=>{ const r=play({ ping:60, jitter:5, seconds:3 }), p=r.P[0], t=p.sim.s.tick; for (let i=0;i<120;i++) p.update(1/60,()=>0); assert.ok(p.sim.s.tick-t<=24); });
import { logOnline, replay } from '../js/log.js';
import { needAll } from '../js/catalog.js'; await needAll();
test('an online fight log plays again exactly',()=>{ const {P}=play({ ping:80, jitter:10, seconds:40 }); for (const p of P) { const log=logOnline(p,{weapons:[0,2],map:0}); const sim=replay(log,()=>{}), t=log.a.length; p.replay(); assert.deepEqual(sim.s,t===p.sim.s.tick?p.sim.s:p.snaps.get(t)); } });
test('junk from the other side is ignored',()=>{ const r=play({ ping:20, jitter:0, seconds:2 }), p=r.P[1]; for (const m of [{t:'s',s:null},{t:'s',s:{tick:1,f:[{},{}]}},{t:'i',a:[],q:[[0,1e9,[1]]]},{t:'i',a:[1e9,'x'],q:[[0,p.inputs[0].length,['x',{},NaN]],[7,0,[1]],null],x:[[0,'x'],[9,9],4]},{t:'i'},{}]) p.receive(m); p.update(1/60,()=>0); });
test('no map jumps to another one before the first buttons arrive',()=>{ for (let map=0;map<MAP_IDS.length;map++) { let now=0; const wire=[], seen=[];
  const P=[0,1].map(me=>{ const s=new Sim(); s.begin([0,2],map); return new Session(s,me,2,pack({ weapon:me?2:0, map }),m=>wire.push([now+110,1-me,JSON.stringify(m)]),()=>now); });
  for (let f=0;f<90;f++) { now+=1000/60; while (wire.length&&wire[0][0]<=now) { const [,to,m]=wire.shift(); P[to].receive(JSON.parse(m)); } P.forEach((p,me)=>seen.push(...p.update(1/60,()=>pack({ weapon:me?2:0, map })))); }
  assert.deepEqual(seen.filter(e=>e.kind==='map'),[],MAP_IDS[map]); assert.deepEqual(P.map(p=>p.sim.s.map),[map,map]); assert.ok(P[1].known>60); } });
test('session: a player is only given up after real silence, not while they first draw the map or while this computer itself stands still', () => {
  let now=0; const S=new Session(new Sim(),0,2,NEUTRAL,() => {},() => now,2,1), hear=() => S.receive({ t:'i', n:1, q:[], a:[0,0] },1), pass=(ms, step=16) => { for (let t=0;t<ms;t+=step) { now+=step; S.update(0,() => 0); } };
  pass(20000); assert.ok(!S.lost(1)); pass(6000); assert.ok(S.lost(1));
  hear(); assert.ok(!S.lost(1)); pass(8000); assert.ok(!S.lost(1)); now+=8000; S.update(0,() => 0); assert.ok(!S.lost(1)); pass(1500); assert.ok(S.lost(1)); });
test('session: with several players, one who stands still in the first twenty seconds gets more time than later', () => {
  let now=0; const S=new Session(new Sim(),0,2,NEUTRAL,() => {},() => now,3,1), hear=() => S.receive({ t:'i', n:1, q:[], a:[0,0,0] },1);
  hear(); now=14000; assert.ok(!S.lost(1)); now=15500; assert.ok(S.lost(1)); S.sim.s.tick=1300; hear(); now+=5500; assert.ok(!S.lost(1)); now+=1000; assert.ok(S.lost(1)); });
