import test from 'node:test'; import assert from 'node:assert/strict'; import { camera } from './aim.js';
import { Sim, loadWeapons, WEAPON_STATS, packInput, NO_INPUT, copyState, TICK_SECONDS, WEAPON_IDS, FIGHT_RULES, JUMP_RULES } from '../js/rules/sim.js';
import { Bot, BOT_PRESETS } from '../js/rules/bot.js';
import { FightRecorder, replayFight, writeLog, readLog, logOnlineFight } from '../js/online/fight-log.js';
import { DASH, ROLL, JUMP, JUMP_CLEARS, COMBO_ATTACKS, tidyInput, ARENA_FLOORS, MAP_IDS, packBotInput } from '../js/rules/sim.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();
const ready = (gap, opts) => { const d=new Sim(opts); while (d.state.phase==='count') d.tick(NO_INPUT,NO_INPUT); d.state.fighters[0].x=-gap/2; d.state.fighters[1].x=gap/2; return d; };
const run = (d,n,a=NO_INPUT,b=NO_INPUT) => { for (let i=0;i<n;i++) d.tick(typeof a==='function'?a(i):a, typeof b==='function'?b(i):b); return d; };
const tap=i=>i<4?packInput({attack:1}):NO_INPUT, kinds=d=>d.events.map(e=>e.kind);

test('a tap hits for the weapon\'s damage at the weapon\'s time', () => {
  for (const [i,id] of WEAPON_IDS.entries()) { const d=ready(1.9); d.state.fighters[0].weapon=id; const m=WEAPON_STATS[id].M.slash1; let at;
    for (let t=0;t<60&&at==null;t++) { d.tick(tap(t),NO_INPUT); if (kinds(d).includes('hit')) at=t*TICK_SECONDS; }
    assert.ok(Math.abs(at-m.hit)<.035, id+' '+at); assert.equal(d.state.fighters[1].health,100-m.damage); assert.ok(i>=0); } });
test('holding gives the charged attack, letting go early gives a tap', () => {
  assert.ok(kinds(run(ready(2),70,packInput({attack:1}))).includes('charge')); assert.ok(!kinds(run(ready(2),70,tap)).includes('charge')); });
test('a block pressed 0.1 s before the hit parries, one held longer only blocks', () => {
  const early=run(ready(1.9),40,tap,packInput({block:1})), late=run(ready(1.9),40,tap,i=>i>=18?packInput({block:1}):NO_INPUT);
  assert.ok(kinds(early).includes('block')&&!kinds(early).includes('parry')); assert.equal(early.state.fighters[1].posture,24); assert.equal(early.state.fighters[1].health,100);
  assert.ok(kinds(late).includes('parry')); assert.equal(late.state.fighters[0].posture,WEAPON_STATS.quillblade.parried); });
test('posture does not recover while block is held, and does after letting go', () => {
  const d=ready(6); d.state.fighters[1].posture=50; run(d,180,NO_INPUT,packInput({block:1})); assert.equal(d.state.fighters[1].posture,50); run(d,180); assert.ok(d.state.fighters[1].posture<50); });
test('a posture break staggers and costs no health', () => {
  const d=ready(1.9); d.state.fighters[1].posture=95; run(d,40,tap,packInput({block:1})); assert.ok(kinds(d).includes('break')); assert.equal(d.state.fighters[1].state,'stagger'); assert.equal(d.state.fighters[1].health,100); assert.equal(d.state.phase,'fight'); });
test('a spear does its full damage from close by too, and every attack of it does less than that of the other weapons', () => { const d=ready(1.3); d.state.fighters[0].weapon='longbill'; d.state.fighters[0].x=-.5; d.state.fighters[1].x=.5; run(d,35,tap); assert.equal(d.state.fighters[1].health,100-WEAPON_STATS.longbill.M.slash1.damage);
  for (const w of ['quillblade','broadwing']) for (const mv of [...COMBO_ATTACKS,'sprintAttack','dashAttack','rollAttack','jumpAttack','critical','throw']) assert.ok(WEAPON_STATS.longbill.M[mv].damage<WEAPON_STATS[w].M[mv].damage,w+' '+mv); });
test('first to three wins, then a rematch needs both', () => {
  const d=ready(1.9); for (let r=0;r<3;r++) { while (d.state.phase==='count') d.tick(NO_INPUT,NO_INPUT); d.state.fighters[0].x=-.95; d.state.fighters[1].x=.95; d.state.fighters[1].health=1; run(d,40,tap); while (d.state.phase==='end') d.tick(NO_INPUT,NO_INPUT); }
  assert.equal(d.state.phase,'over'); assert.deepEqual(d.state.roundsWon,[3,0]); run(d,10,packInput({rematch:1})); assert.equal(d.state.phase,'over'); run(d,1,NO_INPUT,packInput({rematch:1})); assert.equal(d.state.phase,'count'); assert.deepEqual(d.state.roundsWon,[0,0]); });
test('a killing trade replays the round', () => { const d=ready(1.9); d.state.fighters.forEach(f=>f.health=1); run(d,40,tap,tap); assert.deepEqual(d.state.roundsWon,[0,0]); assert.equal(d.state.phase,'end'); });
test('online weapon picks wait for the countdown; the host changes the map', () => {
  const d=ready(4), p=packInput({weapon:1}); run(d,5,NO_INPUT,p); assert.equal(d.state.fighters[1].weapon,'quillblade'); run(d,1,packInput({map:1}),p); assert.equal(d.state.map,1); assert.equal(d.state.phase,'count'); assert.equal(d.state.fighters[1].weapon,'broadwing');
  const e=ready(4,{practice:true}); run(e,2,NO_INPUT,p); assert.equal(e.state.fighters[1].weapon,'broadwing'); });
test('winding back and replaying gives the same result', () => {
  let seed=5; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647, keys=()=>packInput({attack:rnd()<.3,block:rnd()<.3,dash:rnd()<.05,roll:rnd()<.05,jump:rnd()<.04,sprint:rnd()<.8,loose:rnd()<.7,yaw:rnd()*7-3,forward:rnd()*2-1,side:rnd()*2-1,map:3}), log=[];
  const d=ready(3); let snap; for (let i=0;i<900;i++) { if (i===300) snap=copyState(d.state); const p=[keys(),keys()]; if (i>=300) log.push(p); d.tick(...p); }
  const e=new Sim(); e.state=JSON.parse(JSON.stringify(snap)); log.forEach(p=>e.tick(...p)); assert.deepEqual(e.state,d.state); });
test('every AI mode and weapon plays a round without errors', () => {
  for (const mode of ['idle','block','parry','dodge','attack','full']) for (const w of WEAPON_IDS) for (const map of [0,2,3]) { const d=ready(5), b=new Bot({...BOT_PRESETS.hard,mode}); d.state.map=map; d.state.fighters[1].weapon=w;
    for (let i=0;i<1500;i++) { d.tick(packInput({attack:i%50<5,forward:.6,weapon:WEAPON_IDS.indexOf(w),map}),NO_INPUT,()=>b.step(d,d.state.fighters[1])); for (const f of d.state.fighters) assert.ok(Number.isFinite(f.x+f.z+f.posture)&&d.open(f.x,f.z)>=-1e-6); }
    if (mode==='attack') assert.ok(d.events.some(e=>e.kind==='swing'&&e.by===1),w);
    if (mode==='parry') assert.ok(d.events.some(e=>e.kind==='parry'),w); } });
const once=(k,o={})=>i=>i<3?packInput({[k]:1,...o}):NO_INPUT;
test('dash and roll cover their distance in every direction, a jump keeps its speed but for a little steering', () => {
  for (const [k,m] of [['dash',DASH],['roll',ROLL]]) for (const [f,s] of [[1,0],[-1,0],[0,1],[0,-1],[-1,1],[0,0]]) { const d=ready(12), g=d.state.fighters[0], x=g.x; run(d,60,once(k,{forward:f,side:s})); const back=f||s?f:-1, n=Math.hypot(back,s);
    assert.ok(Math.abs(Math.hypot(g.x-x,g.z)-m.distance)<.12,`${k} ${f} ${s} ${Math.hypot(g.x-x,g.z)}`); assert.ok(Math.sign(Math.round((g.x-x)*5))===Math.sign(back)&&Math.abs(Math.abs(g.z)-Math.abs(s)/n*m.distance)<.12,`${k} way`); if (s) assert.ok(g.z*s>0); }
  const d=ready(12), g=d.state.fighters[0]; run(d,30,packInput({forward:1})); const v=g.velocityX; run(d,25,i=>packInput({jump:i<3,forward:i<3?1:-1})); assert.ok(g.velocityX<v&&g.velocityX>v-JUMP_RULES.steer*25/60&&g.airTime>0); run(d,40); assert.equal(g.state,'free'); assert.equal(g.airTime,-1); });
test('a hit in the safe time does nothing, just before or after it lands', () => {
  const m=WEAPON_STATS.quillblade.M.slash1.hit; for (const [k,M] of [['dash',DASH],['roll',ROLL]]) for (const [at,safe] of [[M.safe[0]+.03,true],[M.safe[0]-.03,false],[M.safe[1]+.05,false]]) {
    const d=ready(1.7), press=Math.round((m-at)*60); d.lands0=d.lands; run(d,60,tap,i=>i>=press&&i<press+3?packInput({[k]:1,forward:-1}):NO_INPUT); const e=d.events.find(e=>e.kind==='hit'), miss=d.events.find(e=>e.kind==='miss');
    if (safe) { assert.ok(!e,k+at); assert.ok(miss); assert.equal(d.state.fighters[1].health,100); assert.equal(d.state.fighters[1].posture,0); } else if (at<M.safe[0]) assert.ok(e,k+at); } });
test('a jump clears exactly the attacks in the table', () => {
  for (const w of WEAPON_IDS) COMBO_ATTACKS.forEach((mv,n)=>{ if (mv==='slash2'||mv==='slash3') return; const c=JUMP_CLEARS[w][n], hit=WEAPON_STATS[w].M[mv].hit, go=p=>{ const d=ready(1.7), at=Math.round((hit-p)*60); d.state.fighters[0].weapon=w; run(d,Math.ceil(hit*60)+15,i=>(mv==='thrust'?i<30:i<4)?packInput({attack:1}):NO_INPUT,i=>i>=at&&i<at+3?packInput({jump:1}):NO_INPUT); return d.events.some(e=>e.kind==='hit'); };
    if (c) { assert.ok(!go((c[0]+c[1])/2),w+mv); assert.ok(go(c[1]+.08),w+mv+' early'); } else assert.ok(go(.45),w+mv); }); });
test('dash and roll share a half second wait, jump has none', () => {
  const again=(a,b,at)=>{ const d=ready(12); run(d,120,i=>i<3?packInput({[a]:1}):i>=at&&i<at+3?packInput({[b]:1}):NO_INPUT); return d.events.filter(e=>['dash','roll','jump'].includes(e.kind)).length; };
  assert.equal(again('dash','roll',30),1); assert.equal(again('dash','roll',Math.round((DASH.total+.5)*60)+1),2); assert.equal(again('roll','jump',Math.round(ROLL.block*60)+1),2); });
test('holding the button dashes once, and nothing starts in the middle of a swing', () => {
  const d=run(ready(12),150,packInput({dash:1})); assert.equal(d.events.filter(e=>e.kind==='dash').length,1);
  const e=run(ready(12),30,i=>i<4?packInput({attack:1}):i>8&&i<12?packInput({roll:1}):NO_INPUT); assert.ok(!kinds(e).includes('roll')); });
test('nobody passes through the other fighter, and someone hit in the air comes down', () => {
  const d=ready(2); run(d,30,once('roll',{forward:1})); assert.ok(d.dist()>=.83); assert.ok(Math.abs(d.state.fighters[1].x-1)<1e-9,'not shoved'); assert.ok(d.state.fighters[0].x<d.state.fighters[1].x);
  const e=ready(1.7); run(e,60,tap,i=>i>=20&&i<23?packInput({jump:1}):NO_INPUT); assert.ok(kinds(e).includes('hit')); run(e,60); assert.equal(e.state.fighters[1].airTime,-1); assert.equal(e.state.fighters[1].state,'free'); });
test('a saved practice fight plays again exactly', () => {
  let seed=9; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647, sim=new Sim({practice:true}), R=new FightRecorder(sim,[0,2],0), bot=new Bot({...BOT_PRESETS.hard},rnd); sim.begin([0,2],0); const seen=[];
  for (let i=0;i<5000;i++) { if (i===2500) sim.opts.endless=true; const a=packInput({attack:rnd()<.2,block:rnd()<.3,roll:rnd()<.02,jump:rnd()<.02,forward:rnd()}), b=packInput({weapon:2}), said=[]; sim.tick(a,b,()=>{ const n=packInput(bot.step(sim,sim.state.fighters[1])); said.push(n); return packBotInput(n); }); R.tick(a,b,said); seen.push(sim.state.fighters[1].x); }
  const file=writeLog(R.done({}),2), again=replayFight(readLog(file),()=>{}); assert.deepEqual(again.state,sim.state); assert.ok(JSON.parse(file).fight.length>20); assert.ok(file.length<600000,file.length+''); });
const parried=(w='quillblade',loser='quillblade',gap=1.9)=>{ const d=ready(gap); d.state.fighters[0].weapon=loser; d.state.fighters[1].weapon=w; const at=Math.round((WEAPON_STATS[loser].M.slash1.hit-.12)*60); let i=0; while (d.state.fighters[0].state!=='recoil') { d.tick(tap(i),i>=at?packInput({block:1}):NO_INPUT); if (++i>120) throw Error('no parry'); } while (d.state.pauseLeft>1e-9) d.tick(NO_INPUT,NO_INPUT); return d; };
test('after being parried nothing works until the winner has had time to hit', () => {
  for (const [w,lock] of [['quillblade',.8],['broadwing',1],['longbill',.85]]) for (const k of ['attack','block','dash','roll','jump','forward']) { const d=parried(w), t0=d.state.fightTime, f=d.state.fighters[0], x=f.x; let at; for (let i=0;i<90&&at==null;i++) { d.tick(k==='forward'||k==='block'?packInput({[k]:1}):i%2?packInput({[k]:1}):NO_INPUT,NO_INPUT); if (k==='block'?d.guarding(f):k==='forward'?f.velocityX>.1:f.state===k) at=d.state.fightTime-t0; } assert.ok(Math.abs(at-lock)<.05,`${w} ${k} ${at}`); } });
test('the first attack after a parry always lands, from any distance and against anything', () => {
  for (const w of WEAPON_IDS) for (const loser of WEAPON_IDS) for (const gap of [1.2,1.8,WEAPON_STATS[loser].M.slash1.travel-.04]) for (const wait of [0,10,22]) for (const o of [{block:1},{roll:1,forward:-1},{jump:1},{forward:-1}]) {
    const d=parried(w,loser,gap), n=d.events.length; let bad=0; for (let i=0;i<70;i++) { d.tick(o.block||i%2?packInput(o):NO_INPUT,i>=wait&&i<wait+4?packInput({attack:1}):NO_INPUT); const e=d.events.slice(n).find(e=>['hit','block','parry','miss'].includes(e.kind)); if (e) { assert.equal(e.kind,'hit',`${w} v ${loser} ${gap} ${wait} ${JSON.stringify(o)}`); bad=1; break; } } assert.ok(bad,'nothing happened'); assert.ok(d.dist()>.83); } });
test('an attack pressed during the parry pause is kept, and a held charged attack leaves time to get away', () => {
  const at=(w,o)=>{ const d=ready(1.9); let i=0; while (d.state.fighters[0].state!=='recoil') { d.tick(tap(i),i>=18?packInput({block:1}):NO_INPUT); i++; } d.tick(NO_INPUT,packInput({attack:1})); if (w) return run(d,90,o.block?packInput(o):i=>i%2?packInput(o):NO_INPUT,packInput({attack:1})); return run(d,45,packInput({block:1})); };
  assert.ok(at().events.some(e=>e.kind==='hit'&&e.by===0)); for (const [o,hits] of [[{block:1},true],[{roll:1,forward:-1},false]]) { const d=at(true,o); assert.equal(d.events.some(e=>e.move==='thrust'&&e.kind==='hit'),hits,JSON.stringify(o)); } });
test('the hit after a parry gives back the block but not the attack', () => {
  const d=parried(), t0=d.state.fightTime, f=d.state.fighters[0]; let guard, swing; for (let i=0;i<90;i++) { d.tick(swing==null&&guard!=null?(i%2?packInput({attack:1}):NO_INPUT):packInput({block:1}),i<4?packInput({attack:1}):NO_INPUT); if (guard==null&&d.guarding(f)) guard=d.state.fightTime-t0; if (swing==null&&f.state==='attack') swing=d.state.fightTime-t0; }
  assert.ok(guard<.66,'guard '+guard); assert.ok(swing>=.79,'swing '+swing); });
test('a charged attack reaches as far as its leap, and never shoves someone standing still', () => {
  for (const [w,far] of WEAPON_IDS.map(w=>[w,WEAPON_STATS[w].M.thrust.travel-.05])) for (const [gap,hits] of [[far-.2,true],[far+.2,false],[1,true]]) { const d=ready(gap); d.state.fighters[0].weapon=w; const x=d.state.fighters[1].x; let at; for (let i=0;i<130&&at==null;i++) { d.tick(i<30?packInput({attack:1}):NO_INPUT,NO_INPUT); if (kinds(d).includes('hit')) at=d.state.fighters[1].x; } assert.equal(at!=null,hits,w+' '+gap); if (hits) assert.ok(Math.abs(at-x)<1e-9,w+' shoved'); } });
test('being hit does not end the wait after a parry, landing a parry does', () => {
  const d=ready(1.9), [a,b]=d.state.fighters; a.state='recoil'; a.hitClip='parryL'; a.lockedUntil=d.state.fightTime+.8; const t0=d.state.fightTime; b.state='attack'; b.move='slash1'; b.stateTime=.2; let at; for (let i=0;i<120&&at==null;i++) { d.tick(i%2?packInput({attack:1}):NO_INPUT,NO_INPUT); if (a.state==='attack') at=d.state.fightTime-t0; } assert.ok(kinds(d).includes('hit')); assert.ok(at>=.79,'attacked at '+at);
  const e=ready(1.9), [p,q]=e.state.fighters; p.state='recoil'; p.hitClip='parryL'; p.stateTime=.42; p.lockedUntil=e.state.fightTime+.38; p.state='free'; q.state='attack'; q.move='slash1'; q.stateTime=.35; e.tick(packInput({block:1}),NO_INPUT); run(e,9,packInput({block:1})); assert.ok(e.events.some(x=>x.kind==='parry'&&x.by===0)); assert.ok(e.free(p)); });
test('a sprint is faster forwards, and only a new double tap starts it again', () => {
  const S=(o)=>packInput({sprint:1,...o});
  for (const [f,s,v] of [[1,0,9],[1,1,9],[0,1,7.5],[-1,0,7.5],[-1,-1,7.5]]) { const d=run(ready(20),40,S({forward:f,side:s})), g=d.state.fighters[0]; assert.ok(Math.abs(Math.hypot(g.velocityX,g.velocityZ)-v)<.02,`${f} ${s} ${Math.hypot(g.velocityX,g.velocityZ)}`); assert.equal(d.events.filter(e=>e.kind==='sprint').length,1); }
  for (const k of ['attack','block','dash','roll']) { const d=ready(20); run(d,20,S({forward:1})); assert.ok(d.state.fighters[0].sprinting); run(d,4,S({forward:1,[k]:1})); assert.ok(!d.state.fighters[0].sprinting,k); run(d,120,S({forward:-1})); assert.ok(!d.state.fighters[0].sprinting&&Math.abs(d.state.fighters[0].velocityX)<5.01,k+' then runs'); run(d,1,packInput({forward:-1})); run(d,2,S({forward:-1})); assert.ok(d.state.fighters[0].sprinting,k+' again'); } });
test('a jump keeps the sprint, a parry lock stops it from starting, and posture does not drain in one', () => {
  const S=packInput({sprint:1,forward:1}), back=packInput({sprint:1,forward:-1}), d=ready(20), g=d.state.fighters[0]; run(d,20,S); let x, up=0; d.tick(packInput({sprint:1,forward:1,jump:1}),NO_INPUT); while (g.state==='jump') { d.tick(S,NO_INPUT); if (g.airTime>=0) up=g.x-(x??=g.x); } run(d,25,S); assert.ok(g.sprinting&&g.velocityX>8.9); assert.ok(up>3.8&&up<4.9,'jump '+up);
  const e=ready(6), f=e.state.fighters[0]; f.lockedUntil=e.state.fightTime+.8; run(e,10,S); assert.ok(!f.sprinting);
  const c=ready(4), h=c.state.fighters[0]; h.posture=50; run(c,150,back); assert.equal(h.posture,50); run(c,30,packInput({forward:-1})); assert.ok(h.posture<50); });
test('a hit stops someone who is running away', () => { const d=ready(9), [a,b]=d.state.fighters; run(d,16,NO_INPUT,packInput({forward:-1,sprint:1})); a.x=b.x-1.9; a.state='attack'; a.move='slash1'; a.stateTime=.36; while (b.state!=='hit') d.tick(NO_INPUT,packInput({forward:-1,sprint:1})); const x=b.x; run(d,40); assert.ok(Math.abs(b.x-x-.2)<.02,'moved '+(b.x-x)); });
const look=(yaw,o={})=>packInput({loose:1,yaw,...o});
test('without the lock, directions follow the camera and the fighter turns to where it runs', () => {
  const d=ready(10), f=d.state.fighters[0]; run(d,40,look(0,{forward:1})); assert.ok(f.z>2&&Math.abs(f.x+5)<.05); assert.ok(Math.abs(Math.sin(f.facing))<.02&&Math.cos(f.facing)>0);
  const z=f.z; run(d,40,look(0,{side:1})); assert.ok(f.x<-7,'right of north is west'); assert.ok(f.z-z<.8); run(d,40,NO_INPUT); assert.ok(d.off(f,d.state.fighters[1])<.01,'faces the enemy again when locked on'); });
test('an attack goes where the player looks, and misses to the side', () => {
  for (const [turn,hits] of [[0,true],[-.7,true],[.7,false],[-1.4,false],[Math.PI,false]]) { const d=ready(1.44); const to=camera(d,...d.state.fighters,Math.PI/2+turn); run(d,45,i=>look(to,i<4?{attack:1}:{})); assert.equal(kinds(d).includes('hit'),hits,'turned '+turn); if (turn===.7) assert.ok(d.events.some(e=>e.kind==='miss'&&e.through==='wide')); } });
test('a guard covers the front only', () => {
  for (const [turn,safe] of [[0,true],[1.3,true],[1.9,false],[Math.PI,false]]) { const d=ready(1.9); run(d,45,tap,look(-Math.PI/2+turn,{block:1})); assert.equal(kinds(d).includes('hit'),!safe,'turned '+turn); } });
test('the first attack after a parry finds the enemy wherever the camera looks', () => {
  const d=ready(1.9); run(d,24,tap,i=>look(-Math.PI/2+1,i>=17?{block:1}:{})); while (!kinds(d).includes('parry')) d.tick(NO_INPUT,look(-Math.PI/2+1,{block:1})); run(d,45,NO_INPUT,i=>look(1,i>4&&i<9?{attack:1}:{})); assert.ok(d.events.some(e=>e.kind==='hit'&&e.by===0)); });
test('every map number, weapon and direction survives being sent', () => {
  for (let map=0;map<MAP_IDS.length;map++) for (const weapon of [0,1,2]) { const n=packInput({map,weapon,attack:1,forward:1,side:-1,loose:1,yaw:6.2,sprint:1}); assert.equal(tidyInput(n),n); const d=ready(4); d.state.map=(map+1)%MAP_IDS.length; d.tick(n,NO_INPUT); assert.equal(d.state.map,map); assert.equal(d.state.fighters[0].weapon,WEAPON_IDS[weapon]); assert.ok(!packBotInput(n).soft); }
  assert.equal(MAP_IDS[5],'kingdom'); assert.equal(MAP_IDS[6],'orcpit'); assert.equal(MAP_IDS[7],'shogun'); assert.equal(MAP_IDS.length,ARENA_FLOORS.length);
  assert.ok(packBotInput(packInput({soft:1,block:1})).soft); });
test('nobody leaves the small arenas, by any move or at any corner', () => {
  for (const [map,corner] of [[2,6.31],[3,8.25]]) { const start=new Sim(); start.begin([0,1],map); assert.equal(start.dist(),6); let far=0;
    for (const [k,o] of [['dash',{}],['roll',{}],['sprint',{}],['attack',{}],['jump',{sprint:1}]]) for (let a=0;a<24;a++) { const yaw=a*Math.PI/12, d=ready(4); d.state.map=map; const f=d.state.fighters[0]; f.x=Math.sin(yaw)*4.5; f.z=Math.cos(yaw)*4.5; d.state.fighters[1].x=-f.x; d.state.fighters[1].z=-f.z;
      for (let i=0;i<110;i++) { d.tick(look(yaw,{map,forward:1,...o,[k]:k==='sprint'||k==='attack'||i<3}),packInput({map})); assert.ok(d.open(f.x,f.z)>-1e-6,k); far=Math.max(far,Math.hypot(f.x,f.z)); } }
    assert.ok(Math.abs(far-corner)<.06,map+' reaches '+far); } });
test('aiming is as forgiving as it was measured, to within a dozen degrees', () => {
  const hits=(w,gap,deg)=>{ const d=ready(gap); d.state.fighters[0].weapon=w; const to=camera(d,...d.state.fighters,Math.PI/2-deg*Math.PI/180); run(d,60,i=>look(to,i<4?{attack:1}:{})); return kinds(d).includes('hit'); };
  for (const [w,gap,lo,hi] of [['quillblade',1.44,-20,52],['quillblade',2.23,-15,30],['broadwing',1.44,-20,60],['broadwing',2.39,-15,25],['longbill',2.05,-15,15],['longbill',2.83,-15,15]]) { for (const a of [lo+1,0,hi-1]) assert.ok(hits(w,gap,a),`${w} ${gap} ${a}`); for (const a of [lo-12,hi+12]) assert.ok(!hits(w,gap,a),`${w} ${gap} ${a}`); } });
test('an attack turns to an enemy near the aim and nowhere else, and a throw never does', () => {
  const faces=(deg,gap,o)=>{ const d=ready(gap), yaw=camera(d,...d.state.fighters,Math.PI/2+deg*Math.PI/180); run(d,o?45:20,i=>look(d.lofts(d.state.fighters[0],{loose:true})?Math.PI/2+deg*Math.PI/180:yaw,o?o(i):i<4?{attack:1}:{})); return Math.round((d.state.fighters[0].facing-Math.PI/2)*180/Math.PI); };
  assert.equal(faces(14,6),0); assert.ok(Math.abs(faces(17,6)-17)<=1); assert.equal(faces(17,1.6),0,'within half a metre of the line'); assert.ok(Math.abs(faces(25,1.6)-25)<=1); assert.ok(Math.abs(faces(10,5,i=>i<40?{block:1,attack:i>=25&&i<28}:{})-10)<=1); });
test('the edge of every floor stops a charged leap', () => {
  for (const map of [0,1,2,3]) for (const w of WEAPON_IDS) { const d=new Sim(), n=packInput({map}); d.begin([0,0],map); d.state.phase='fight'; const [f,q]=d.state.fighters; let z=0; while (d.open(0,z)>1) z+=.05; Object.assign(f,{ weapon: w, x:0, z, facing:0, state:'attack', move:'thrust', stateTime:.35, freeCamera:true }); q.x=0; q.z=z-4;
    for (let i=0;i<120;i++) { d.tick(n,n); assert.ok(d.open(f.x,f.z)>-1e-6,w+' on map '+map); } assert.ok(d.open(f.x,f.z)<.01); } });
test('a charged weapon stops where its point or edge meets the enemy, and does its full damage from closer than that too', () => {
  for (const mv of ['thrust','charge2','charge3']) for (const [w,gap] of [['longbill',1.2],['longbill',1.5],['longbill',2],['longbill',3],['longbill',4.8],['quillblade',1.5],['broadwing',1.5]]) {
    const d=ready(gap), [f,q]=d.state.fighters, x=q.x; Object.assign(f,{ weapon: w, state:'attack', move:mv, stateTime:0 }); let near=9; for (let i=0;i<120&&!d.events.some(e=>e.kind==='hit');i++) { d.tick(NO_INPUT,NO_INPUT); near=Math.min(near,d.dist()); }
    const h=d.events.find(e=>e.kind==='hit'); assert.ok(h,w+mv+gap); assert.equal(h.damage,WEAPON_STATS[w].M[mv].damage,w+mv+gap); assert.equal(q.x,x); const at=WEAPON_STATS[w].M[mv].meets; assert.ok(near>=Math.min(gap,at)-.001&&near<=Math.max(Math.min(gap,at),gap-WEAPON_STATS[w].M[mv].root.at(-1)[1])+.12,`${w} ${mv} from ${gap} came to ${near}`); } });
