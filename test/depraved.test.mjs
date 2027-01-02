// The Depraved Scout: the Scout's health and posture, five blows he can't stop, a fall at the end, and neither block nor parry.
import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, packInput, NO_INPUT, WEAPON_STATS, FIGHT_RULES } from '../js/rules/sim.js';
import { SCOUT } from '../js/content/isle/scout/scout.js'; import { DepravedSim, DEPRAVED, LAST_ATTACK } from '../js/content/isle/depraved/depraved.js'; import { LAST_FALL_TIMES } from '../js/content/isle/depraved/depraved-moves.js';
  import { MOVE_SETS } from '../js/definitions/moves.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();
const fight=(w=0, gap=1.4) => { const sim=new DepravedSim({ practice:true, mob:'depraved' }); sim.begin([w,0],0); sim.state.phase='fight'; sim.state.fightTime=5; const [a,b]=sim.state.fighters; a.x=-gap/2; b.x=gap/2; return sim; };
const land=(sim, move, i=0) => { const f=sim.state.fighters[i]; f.state='attack'; f.move=move; f.hasHit=false; sim.state.pauseLeft=0; return sim.resolve(i,move); };
const M=WEAPON_STATS.splinter.M, ON=packInput({ attack:true });

test('his health and posture are the Scout’s', () => assert.deepEqual([DEPRAVED.health,DEPRAVED.posture,DEPRAVED.parried],[SCOUT.health,SCOUT.posture,SCOUT.parried]));
test('one press of attack brings all five blows, and then he falls and gets up', () => {
  const sim=fight(0,8), f=sim.state.fighters[1], moves=[]; let slams=0, t=0; for (;t<60*6;t++) { sim.tick(NO_INPUT,t<3?ON:NO_INPUT); for (const e of sim.events.splice(0)) { if (e.kind==='swing'&&e.by===1) moves.push(e.move); if (e.kind==='slam') slams++; } if (t>5&&f.state==='free') break; }
  assert.deepEqual(moves,Object.keys(M)); assert.equal(moves.length,5); assert.equal(slams,1); assert.ok(t/60>3.5&&t/60<4.2,String(t/60));
});
test('hits while he falls or lies there neither stop the fall nor shorten it, and he can be beaten on the floor', () => {
  for (const at of [LAST_FALL_TIMES.from+.02,1.3]) { const sim=fight(0,1.4), f=sim.state.fighters[1]; Object.assign(f,{ state:'attack', move:LAST_ATTACK, stateTime:at, hasHit:true, rootMoved:1.9 }); for (let i=0;i<2;i++) sim.tick(NO_INPUT,NO_INPUT); const was=f.stateTime; land(sim,'slash1'); assert.equal(f.health,SCOUT.health-SCOUT.basic); assert.deepEqual([f.state,f.move,f.stateTime],['attack',LAST_ATTACK,was]);
    land(sim,'slash1'); land(sim,'slash1'); assert.equal(f.state,'dead'); assert.equal(!!f.prone,at>1); }
  const sim=fight(0,1.4), f=sim.state.fighters[1]; Object.assign(f,{ state:'attack', move:'slash2', stateTime:.05 }); land(sim,'slash1'); assert.equal(f.state,'hit'); // before that a hit stops him
});
test('the player can answer every blow: the gaps between them are longer than a guard takes to come back after a hit', () => {
  const names=Object.keys(M); for (let i=1;i<names.length;i++) assert.ok(M[names[i-1]].chain-M[names[i-1]].hit+M[names[i]].hit>=FIGHT_RULES.light[1]+.08,names[i]);
  let cost=0; for (const mv in M) cost+=M[mv].posture*FIGHT_RULES.blockCost; assert.ok(cost<FIGHT_RULES.posture); // one whole combo can be blocked
});
test('until he notices somebody he stands and shuffles calmly: no twitch is left over when he stops, nothing jumps, and the stick stays off the floor', () => {
  const W=MOVE_SETS.splinter.walkPose, now=(p,v,r,t) => { const { root, ...q }=W(p,0,v,r,t); return Object.values(q).flat(); };
  for (const r of [0,1]) for (let p=0;p<1;p+=.05) assert.deepEqual(now(p,0,r,2),now(0,0,r,2)); // the same wherever in a step he stopped
  for (let t=0,was=null;t<12;t+=1/60) { const v=t<6?1.45:0, q=W(t/.68%1,0,v,1,t), tip=q.g[1]+q.d[1]/Math.hypot(...q.d)*.87; assert.ok(tip>.02&&tip<.30,`${t} ${tip}`);
    const c=[...q.c,q.look]; if (was&&Math.abs(t-6)>.02) c.forEach((x,j) => assert.ok(Math.abs(x-was[j])<1.2,`${t} ${j}`)); was=c; }
});
