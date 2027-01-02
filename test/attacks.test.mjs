import test from 'node:test'; import assert from 'node:assert/strict'; import { camera } from './aim.js';
import { Sim, loadWeapons, WEAPON_STATS, packInput, NO_INPUT, copyState, TICK_SECONDS, WEAPON_IDS, FIGHT_RULES, SPECIAL_ATTACKS, SPECIAL, SPECIAL_CLEARS, diveDistanceLeft, THROW_RULES, PICKUP_TIMES, CRITICAL, warningStrength, warningLead, LIFT_RANGE, packLift } from '../js/rules/sim.js'; import { samplePose, curveAt, EXTRA_CLIPS } from '../js/definitions/moves.js';
import { flight, flightTime } from '../js/definitions/throw-rules.js';
import { OnlineSession } from '../js/online/session.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();
const ready = (gap, w='quillblade', map=0) => { const d=new Sim(); d.begin([0,0],map); while (d.s.phase==='count') d.tick(packInput({map}),NO_INPUT); d.s.f[0].x=-gap/2; d.s.f[1].x=gap/2; d.s.f[0].w=w; return d; };
const run = (d,n,a=NO_INPUT,b=NO_INPUT) => { for (let i=0;i<n;i++) d.tick(typeof a==='function'?a(i):a, typeof b==='function'?b(i):b); return d; };
const press = (k,at,o={},n=3) => i => i>=at&&i<at+n?packInput({...o,[k]:1}):packInput(o);
const swings = (d,by=0) => d.events.filter(e=>e.kind==='swing'&&e.by===by).map(e=>e.move), find=(d,k,by)=>d.events.find(e=>e.kind===k&&(by==null||e.by===by));
const near = (a,b,by,what='') => assert.ok(Math.abs(a-b)<=by,`${what} ${a}, not ${b}`);
const GO={ sprint:1, forward:1 };
// Far enough to hit with the point of a spear and not its shaft.
const fair=(w,mv) => { const m=WEAPON_STATS[w].M[mv]; return m.near+m.travel-m.reach+.2+(mv==='dashAttack'?.6:mv==='rollAttack'?.28:0); }; // the speed left over from a dash or roll carries it further
// Starts one of the four attacks and says when it began and when it landed, in seconds.
const ENTRY={ sprintAttack:i=>packInput({...GO,attack:i>=30&&i<33}), dashAttack:i=>packInput({forward:1,dash:i<3,attack:i>=8&&i<11}), rollAttack:i=>packInput({forward:1,roll:i<3,attack:i>=8&&i<11}), jumpAttack:i=>packInput({jump:i<3,attack:i>=12&&i<15}) };
const begin = (mv,w,gap,b=NO_INPUT) => { const d=ready(14,w); let i=0; if (mv==='jumpAttack') d.s.f[1].x=d.s.f[0].x+gap; /* it goes to where they are as it begins */ while (!swings(d).includes(mv)) { d.tick(ENTRY[mv](i++),NO_INPUT); if (i>90) throw Error('no '+mv); } const f=d.s.f[0]; if (mv!=='jumpAttack') d.s.f[1].x=f.x+gap; d.at=d.s.now-f.t; return d; };

test('each of the four attacks starts from its own move and lands at its own time', () => {
  for (const w of WEAPON_IDS) for (const mv of SPECIAL_ATTACKS) { const d=begin(mv,w,fair(w,mv)), m=WEAPON_STATS[w].M[mv]; assert.deepEqual(swings(d),[mv]); let t; for (let i=0;i<100&&t==null;i++) { d.tick(NO_INPUT,NO_INPUT); if (find(d,'hit')) t=d.s.now-d.at; }
    near(t,m.hit,.02,w+mv); assert.equal(find(d,'hit').damage,m.damage); assert.equal(find(d,'hit').heavy,mv==='sprintAttack'||mv==='jumpAttack'); assert.equal(d.s.f[1].health,100-m.damage); assert.ok(!d.events.some(e=>e.kind==='charge')); } });
test('they reach as far as the notes say', () => {
  const FROM={ quillblade:[4.23,2.88,2.41], broadwing:[4.23,2.72,2.38], longbill:[4.75,3.40,2.97] };
  for (const w of WEAPON_IDS) for (const [n,mv] of SPECIAL_ATTACKS.slice(0,3).entries()) for (const [by,hits] of [[-.2,true],[.12,false]]) assert.equal(!!find(run(begin(mv,w,FROM[w][n]+by),90),'hit'),hits,`${w} ${mv} ${by}`);
  for (const w of WEAPON_IDS) for (const [by,hits] of [[-.08,true],[.08,false]]) { const f=begin('jumpAttack',w,9).s.f[0]; assert.equal(!!find(run(begin('jumpAttack',w,WEAPON_STATS[w].M.jumpAttack.reach+diveDistanceLeft(f,f.begun)+by),90),'hit'),hits,w+' jump'); } });
test('a sprint attack travels its own way instead of sliding, and cannot be charged', () => {
  const d=begin('sprintAttack','quillblade',9), x=d.s.f[0].x; run(d,90,packInput({attack:1})); near(d.s.f[0].x-x,2.3,.13); assert.deepEqual(swings(d),['sprintAttack']); });
test('sideways, backwards or still slow, a sprint gives the first attack', () => {
  for (const [o,at] of [[{side:1},30],[{forward:-1},30],[{forward:-1,side:1},30],[{forward:1},3]]) assert.equal(swings(run(ready(14),at+8,press('attack',at,{sprint:1,...o})))[0],'slash1',JSON.stringify(o));
  assert.equal(swings(run(ready(14),40,press('attack',30,{sprint:1,forward:1,side:1})))[0],'sprintAttack'); });
test('without the lock, forwards is where the camera looks', () => {
  const go=yaw=>{ const d=ready(14), o={ loose:1, yaw, sprint:1, forward:1 }; run(d,40,press('attack',30,o)); return d; }; assert.equal(swings(go(0))[0],'sprintAttack'); assert.equal(swings(run(ready(14),40,press('attack',30,{loose:1,yaw:0,sprint:1,side:1})))[0],'slash1');
  const d=ready(14), to=camera(d,...d.s.f,0); run(d,26,i=>i<20?packInput({jump:i<3,loose:1,yaw:Math.PI/2}):packInput({attack:1,loose:1,yaw:to})); assert.equal(d.s.f[0].move,'jumpAttack'); near(Math.sin(d.s.f[0].face),0,.01,'faces'); });
test('a press is kept until a dash or roll lets go, whichever way it went', () => {
  for (const [k,mv,total] of [['dash','dashAttack',.36],['roll','rollAttack',.70]]) for (const at of [4,Math.round(total*60)-3]) for (const forward of [1,-1]) { const d=ready(14), press0=i=>packInput({forward,[k]:i<3,attack:i>=at&&i<at+3}); let i=0; while (!swings(d).length&&i<80) d.tick(press0(i++),NO_INPUT);
    assert.deepEqual(swings(d),[mv],k+at); near(i*TICK_SECONDS,Math.max(SPECIAL.from[k],at*TICK_SECONDS),.05,k+at); near(d.s.f[0].face,Math.PI/2,.01); }
  const d=run(ready(14),70,i=>packInput({dash:i<3,attack:i>=25&&i<28})); assert.deepEqual(swings(d),['slash1']); });
test('a dash attack cuts off the rest of the dash, and the wait counts from there', () => {
  const d=run(ready(14),13,ENTRY.dashAttack); let t; for (let i=0;i<30&&t==null;i++) { d.tick(i<3?packInput({attack:1}):NO_INPUT,NO_INPUT); if (d.s.f[0].move) t=d.s.now; } near(d.s.f[0].coolAt-t,FIGHT_RULES.coolDown,.03);
  const e=begin('dashAttack','quillblade',9), x=e.s.f[0].x; run(e,60); near(e.s.f[0].x-x,.93,.12);
  const speeds=[]; const g=ready(14); let was=g.s.f[0].x; for (let i=0;i<60;i++) { g.tick(ENTRY.dashAttack(i),NO_INPUT); speeds.push((g.s.f[0].x-was)*60); was=g.s.f[0].x; } const top=speeds.indexOf(Math.max(...speeds)); for (let i=top+2;i<55;i++) assert.ok(speeds[i]<=speeds[i-1]+.6,`it only slows down: ${speeds[i-1]} then ${speeds[i]}`);
  const back=ready(14), at=[]; for (let i=0;i<60;i++) { back.tick(packInput({forward:-1,dash:i<3,attack:i>=8&&i<11}),NO_INPUT); if (back.s.f[0].move) at.push(back.s.f[0].x); } assert.ok(at[0]-Math.min(...at)<.45,'backwards it stops sooner'); });
test('after these attacks nobody has to wait: a direction or block ends them as soon as they can block', () => {
  for (const mv of SPECIAL_ATTACKS) for (const o of [{forward:1},{side:-1},{block:1}]) { const d=begin(mv,'quillblade',12), f=d.s.f[0], g=WEAPON_STATS.quillblade.M[mv].guard; let t; for (let i=0;i<90&&t==null;i++) { d.tick(packInput(o),NO_INPUT); if (f.state==='free') t=d.s.now-d.at; } near(t,g+(mv==='jumpAttack'?FIGHT_RULES.missHold:0),.03,mv+Object.keys(o)); }
  const d=begin('dashAttack','quillblade',12); run(d,36); assert.equal(d.s.f[0].state,'attack'); });
test('in a jump the press counts from 0.10 to 0.40 s', () => {
  const at=n=>run(ready(14),75,i=>packInput({jump:i<3,attack:i>=n&&i<n+2})); for (const n of [2,7,15,23]) assert.deepEqual(swings(at(n)),['jumpAttack'],'press '+n); for (const n of [27,31]) assert.deepEqual(swings(at(n)),[],'press '+n); assert.deepEqual(swings(at(52)),['slash1']);
  for (const n of [2,15,20,23]) { const d=ready(1.7); let t; for (let i=0;i<70&&t==null;i++) { d.tick(packInput({jump:i<3,attack:i>=n&&i<n+2}),NO_INPUT); if (find(d,'hit')) t=d.s.now-(d.t0??=0); } const s=find(d,'jump').tick; near((find(d,'hit').tick-s)*TICK_SECONDS,n<21.6?.58:n/60+.22,.04,'press '+n); } });
test('a jump attack keeps the speed of the take-off and lands', () => { const d=run(ready(16),85,i=>packInput({...(i<40?GO:{}),jump:i>=30&&i<33,attack:i>=45&&i<48})), f=d.s.f[0]; assert.deepEqual(swings(d),['jumpAttack']); assert.ok(find(d,'land')); assert.ok(f.x>-8+2.5+4,'x '+f.x); run(d,20); assert.equal(f.air,-1); near(f.vx,0,.01); });
test('the third attack can follow a roll attack, and nothing follows the others', () => {
  const m=mv=>swings(run(begin(mv,'quillblade',9),90,i=>packInput({attack:i%4<2}))); assert.deepEqual(m('rollAttack').slice(0,2),['rollAttack','slash3']); for (const mv of ['sprintAttack','dashAttack']) assert.equal(m(mv)[1],'slash1'); });
test('all but the jump attack can be blocked, for double posture, and parried with the usual recoil', () => {
  for (const w of WEAPON_IDS) for (const mv of SPECIAL_ATTACKS.filter(k=>k!=='jumpAttack')) { const m=WEAPON_STATS[w].M[mv], early=begin(mv,w,fair(w,mv)), up=Object.assign(early.s.f[1],{ block:true, blockAt:0 }), block=run(early,70,NO_INPUT,packInput({block:1})), b=find(block,'block',1); assert.ok(b,w+mv); assert.equal(b.posture,m.posture*2); assert.equal(block.s.f[1].health,100);
    const d=begin(mv,w,fair(w,mv)), f=d.s.f[0]; while (d.s.now-d.at<m.hit-.1) d.tick(NO_INPUT,NO_INPUT); run(d,10,NO_INPUT,packInput({block:1})); const p=find(d,'parry',1); assert.ok(p,w+mv+' parry'); assert.equal(f.state,'recoil'); assert.equal(f.from,m.parry); near(f.lockFor,.80,.001); run(d,20); assert.equal(f.air,-1); assert.equal(f.state,'recoil'); } });
test('a block stops the travel at once', () => { const d=begin('sprintAttack','quillblade',2.2); while (!find(d,'block')) d.tick(NO_INPUT,packInput({block:1})); const x=d.s.f[0].x; run(d,40,NO_INPUT,packInput({block:1})); near(d.s.f[0].x,x,1e-9); });
test('someone hit in a plain jump comes down, and lands no blow', () => {
  const d=ready(1.7); run(d,60,i=>packInput({jump:i<3,attack:i>=8&&i<11})&~1,i=>packInput({attack:i>=8&&i<12})); const h=find(d,'hit'); assert.equal(h.by,0); assert.equal(h.was,'jump'); assert.ok(!find(d,'hit',1)); run(d,60); assert.equal(d.s.f[0].state,'free'); assert.equal(d.s.f[0].air,-1); });
test('jumping over them works in the listed times only', () => {
  for (const w of WEAPON_IDS) for (const mv of SPECIAL_ATTACKS) { const c=SPECIAL_CLEARS[mv][w], m=WEAPON_STATS[w].M[mv], go=p=>{ const d=begin(mv,w,1.7); d.s.f[0].t=Math.max(0,m.hit-p-.2); d.s.f[0].rootWas=0; const f=d.s.f[0]; if (f.t<=0&&mv!=='jumpAttack') f.t=0;
      const foe=d.s.f[1]; foe.state='jump'; foe.t=p-(m.hit-f.t); foe.air=foe.t>=.1?foe.t-.1:-1; run(d,55); return !!find(d,'hit',1); };
    if (c) { assert.ok(!go((c[0]+c[1])/2),w+mv+' mid'); assert.ok(go(c[1]+.06),w+mv+' early'); assert.ok(go(c[0]-.06),w+mv+' late'); } else if (mv==='rollAttack') assert.ok(go(.45),w+mv); else for (const p of [.35,.45,.55]) assert.ok(go(p),w+mv+p); } });
test('a jump attack clears a low swing while it is still high, and not once it dives', () => { const go=air=>{ const d=ready(1.7), [a,b]=d.s.f, m=WEAPON_STATS.quillblade.M.slash2; a.state='attack'; a.move='slash2'; a.t=m.hit-.02; b.state='attack'; b.move='jumpAttack'; b.t=.1+air; b.air=air; if (air>.26) { b.dive=.26; b.pull=45.9; } return run(d,12); }; assert.ok(find(go(.38),'hit',1),'in the dive'); const d=go(.24); assert.ok(!find(d,'hit',1)); assert.equal(find(d,'miss',0).through,'attack'); });
const parried=()=>{ const d=ready(1.9), [a,b]=d.s.f; a.state='attack'; a.move='slash1'; a.t=.3; let i=0; while (a.state!=='recoil') { d.tick(NO_INPUT,packInput({block:1})); if (++i>30) throw Error('no parry'); } while (d.s.freeze>1e-9) d.tick(NO_INPUT,NO_INPUT); return d; };
test('a winner who does something else after a parry gives the other their block back', () => {
  for (const [k,o] of [['dash',{forward:-1}],['roll',{forward:-1}],['jump',{}],['sprint',{forward:1}],['none',{}]]) { const d=parried(), t0=d.s.now, f=d.s.f[0]; let at, act; for (let i=0;i<70;i++) { d.tick(packInput({block:1,forward:-1,dash:i%2}),k==='none'?NO_INPUT:k==='sprint'?packInput({sprint:i>21,...o}):packInput({...o,[k]:i>21&&i<25})); if (at==null&&d.guarding(f)) at=d.s.now-t0; if (act==null&&f.state==='dash') act=d.s.now-t0; }
    if (k==='none') assert.ok(at>=.78,'kept '+at); else assert.ok(at<.5,k+' '+at); assert.ok(act>=.78,'still locked '+act); }
  const d=parried(); run(d,24); d.tick(NO_INPUT,packInput({jump:1})); run(d,50,packInput({block:1}),i=>packInput({attack:i>6&&i<10})); assert.equal(find(d,'hit',0).move,'jumpAttack'); assert.ok(find(d,'hit',0).guard,'the guard is up, but a red attack goes through it'); });
test('after a parry an attack that flashes is not certain: whoever was parried can roll out of its way once the weapon flashes', () => {
  for (const [go,mv] of [[i=>packInput({attack:i<90}),'thrust'],[i=>packInput({jump:i>21&&i<25,attack:i>31&&i<35}),'jumpAttack']]) for (const rolls of [true,false]) { const d=parried(), [f,g]=d.s.f; for (let i=0;i<100;i++) { const on=g.move===mv&&!g.landed&&WEAPON_STATS.quillblade.M[mv].hit-g.t<.3; d.tick(rolls&&on&&i%2?packInput({roll:1,forward:-1}):NO_INPUT,go(i)); } assert.equal(!!find(d,'hit',0),!rolls,mv); if (rolls) assert.ok(find(d,'roll',0)); } });
test('posture does not drain during these attacks', () => { const d=begin('sprintAttack','quillblade',9), f=d.s.f[0]; f.posture=50; run(d,50); assert.equal(f.posture,50); });

// ---------- the throw ----------
// Block held, then attack at tick at. until: how long block stays down.
const toss=(at=20,o={})=>i=>packInput({ ...o, block:i<at+3, attack:i>=at&&i<at+3 });
const fly=(gap,w='quillblade',b=NO_INPUT,map=0,o)=>{ const d=ready(gap,w,map), keep=n=>n|packInput({map})&~packInput({}); let i=0; while (d.s.f[0].armed&&i<80) d.tick(keep(toss(20,o)(i++)),typeof b==='function'?b(d):b); assert.ok(!d.s.f[0].armed,'thrown'); return d; };
const land=(d,b=NO_INPUT)=>{ let i=0; while (d.s.f[0].restAt<0&&i++<120) d.tick(packInput({map:d.s.map}),typeof b==='function'?b(d):b); assert.ok(d.s.f[0].restAt>=0); return d; };
test('block held for 0.15 s and then attack throws; sooner, or just after a block, it strikes', () => {
  assert.deepEqual(swings(run(ready(6),40,toss(11))),['throw']); assert.deepEqual(swings(run(ready(6),40,toss(7))),['slash1']); assert.deepEqual(swings(run(ready(6),40,press('attack',20))),['slash1']);
  assert.ok(ready(6).throws(ready(6).s.f[0])===false); const d=run(ready(6),20,packInput({block:1})); assert.ok(d.throws(d.s.f[0]));
  for (const [wait,mv] of [[30,'slash1'],[44,'throw']]) { const e=ready(1.9), g=e.s.f[1]; run(e,30,packInput({block:1})); g.state='attack'; g.move='slash1'; g.t=.38; while (!find(e,'block')) e.tick(packInput({block:1}),NO_INPUT); e.s.f[1].x=9; run(e,wait,packInput({block:1})); run(e,3,packInput({block:1,attack:1})); assert.deepEqual(swings(e),[mv],'after '+wait); } });
test('a hit before 0.60 s cancels the throw and the weapon stays in the hand', () => {
  const d=ready(1.9); run(d,75,toss(20),i=>packInput({attack:i>=22&&i<25})); assert.deepEqual(swings(d),['throw']); assert.ok(find(d,'hit',0)); assert.ok(d.s.f[0].armed&&!d.s.f[0].thrown&&!find(d,'release')); run(d,20); assert.deepEqual(swings(run(d,10,press('attack',0))),['throw','slash1']); });
test('the thrown weapon arrives when the notes say, for its own damage', () => {
  for (const [w,ts] of [['quillblade',[.69,.79,.89]],['broadwing',[.72,.83,.98]],['longbill',[.67,.75,.84]]]) for (const [n,gap] of [3,5,8].entries()) { const d=ready(gap,w); run(d,90,toss(20)); const h=find(d,'hit',1); assert.ok(h,w+gap); near((h.tick-find(d,'swing').tick)*TICK_SECONDS,ts[n],.05,w+gap); assert.equal(h.damage,WEAPON_STATS[w].M.throw.damage); assert.ok(!h.heavy); assert.equal(d.s.f[1].from||'hitL','hitL'); } });
test('it can be blocked, for double posture, and parried without recoil or lock', () => {
  const d=land(fly(5,'quillblade',packInput({block:1})),packInput({block:1})), b=find(d,'block',1); assert.equal(b.posture,40); assert.equal(d.s.f[1].health,100); near(d.s.f[0].restX,2.5-1.1,.2);
  const p=land(fly(5),e=>packInput({block:e.s.f[0].flyFor>.08})), f=p.s.f[0]; assert.ok(find(p,'parry',1)); assert.equal(f.posture,WEAPON_STATS.quillblade.parried); assert.notEqual(f.state,'recoil'); assert.ok(!p.locked(f)&&p.s.f[1].riposteTill<0); near(f.restX,2.5+2.5,.2);
  const back=land(fly(5,'quillblade',packInput({block:1,loose:1,yaw:Math.PI/2})),packInput({block:1,loose:1,yaw:Math.PI/2})); assert.ok(find(back,'hit',1),'from behind'); });
test('a parry that fills the meter still breaks the thrower', () => { const d=fly(5); d.s.f[0].posture=95; land(d,e=>packInput({block:e.s.f[0].flyFor>.08})); assert.equal(d.s.f[0].state,'stagger'); });
test('dash, roll and a far jump let it pass, a near jump does not', () => {
  for (const k of ['dash','roll']) { const d=fly(5); land(d,e=>packInput({side:1,[k]:e.s.f[0].flyFor>.08})); assert.ok(!find(d,'hit'),k); assert.equal(find(d,'miss',0)?.move,'throw'); }
  const over=gap=>{ for (let at=0;at<50;at++) { const d=ready(gap); run(d,95,toss(20),i=>packInput({jump:i>=20+at&&i<23+at})); if (!find(d,'hit',1)) return true; } return false; }; assert.ok(over(12)); assert.ok(!over(3)); });
test('it goes where the thrower looks, and a miss flies its whole range', () => {
  const d=land(fly(6,'quillblade',NO_INPUT,0,{loose:1,yaw:0})), f=d.s.f[0]; near(f.fallX,-3,.07); assert.ok(f.fallZ>11.4&&d.open(f.fallX,f.fallZ)<=.3,'as far as the arena goes'); near(flight('quillblade',flightTime('quillblade')).along,.6+15,.01); near(flight('broadwing',flightTime('broadwing')).along,.6+12,.01); near(flight('longbill',flightTime('longbill')).along,.6+20,.01); assert.ok(flight('longbill',flightTime('longbill')).done); assert.ok(flight('longbill',2).y<-5,'over lower ground it falls on'); assert.ok(f.restZ>f.fallZ-1.7&&d.open(f.restX,f.restZ)>=THROW_RULES.inside-1e-6); assert.ok(find(d,'miss',0)); assert.equal(find(d,'miss',0).through,''); near(f.restAt-d.s.now,.4,.02); });
test('with the free camera it can be thrown upwards: over a head, higher and further, and it comes down where its owner can get it', () => {
  assert.deepEqual(packLift(0),{ forward:0, side:0 }); assert.deepEqual(packLift(9),packLift(LIFT_RANGE.most)); assert.deepEqual(packLift(-9),packLift(-LIFT_RANGE.least)); assert.ok(packLift(-.3).forward<0);
  const up=(gap, a, o={}) => { const d=ready(gap), yaw=Math.PI/2, aim=i => i>21&&!o.locked?packLift(a):{}; let i=0; while (d.s.f[0].armed&&i<80) { d.tick(packInput({ loose:!o.locked, yaw, ...aim(i), ...o.keys?.(i), block:i<23, attack:i>=20&&i<23 }),NO_INPUT); i++; } assert.ok(!d.s.f[0].armed,'thrown'); return d; };
  const level=land(up(5,0)); assert.equal(level.s.f[0].flyP,0); assert.ok(find(level,'hit',1));
  const high=up(5,.6), f=high.s.f[0]; near(f.flyP,.6,.002); let top=0, t=0; while (f.restAt<0&&t++<400) { high.tick(packInput({ loose:1 }),NO_INPUT); top=Math.max(top,flight(f.w,f.flyFor,f.flyP).up); } assert.ok(!find(high,'hit',1),'over the head'); assert.ok(find(high,'miss',0)); assert.ok(top>6,'top '+top); assert.ok(high.open(f.restX,f.restZ)>=THROW_RULES.inside-1e-6);
  const low=land(up(5,.12)); assert.ok(find(low,'hit',1),'a little upwards still hits the chest or head');
  { const d=land(up(5,.6,{ locked:true })), p=d.s.f[0].flyP; assert.ok(p<-.05&&p>-.3,'locked on it goes for the chest '+p); assert.equal(find(d,'hit',1).damage,20); assert.ok(!find(d,'hit',1).head); } assert.ok(up(5,.6,{ keys:i => i>40?{ forward:1, roll:1 }:{} }).s.f[0].flyP>.5,'a roll pressed while it is drawn back keeps the aim');
  for (const w of WEAPON_IDS) { let was=0; for (const a of [0,.15,.3]) { let t=0; while (!flight(w,t,a).done) t+=1/240; assert.ok(flight(w,t,a).along>was,w+' further at '+a); was=flight(w,t,a).along; assert.ok(t<3); } let t=0; while (!flight(w,t,LIFT_RANGE.most).done) t+=1/240; assert.ok(t<3&&flight(w,t,LIFT_RANGE.most).along>5,w+' comes down'); } });
test('the weapon leaves the hand at the top of the swing, and its flight begins at that height', () => {
  for (const id of ['throw','axe_throw','spear_throw']) { const at=t => samplePose(id,t), q=at(THROW_RULES.release), tops=Math.max(...Array.from({ length:116 },(_,i) => at(i/100).g[1])); assert.ok(q.g[1]>tops-.07&&q.g[1]>=1.37,id+' lets go at '+q.g[1]+', top '+tops); assert.ok(at(THROW_RULES.release+.1).g[1]<q.g[1]-.3,id+' follows through'); assert.ok(q.g[2]>.25,id+' in front');
    near(at(.3).root,curveAt(EXTRA_CLIPS.throw.ch.root,.3),1e-9); near(at(THROW_RULES.release).root,.32,.001); assert.deepEqual(at(0).g,EXTRA_CLIPS[id].ch.g.map(k => k[0][1])); assert.deepEqual(at(EXTRA_CLIPS[id].total).g,EXTRA_CLIPS[id].ch.g.map(k => k.at(-1)[1])); }
  near(flight('quillblade',0).up,1.6,1e-9); assert.ok(Math.abs(samplePose('throw',THROW_RULES.release).g[1]-flight('quillblade',0).up)<.25); });
test('a thrown weapon that meets the head does half as much again, and nothing more when it is blocked', () => {
  const at=(a, o) => { const d=ready(5), yaw=Math.PI/2; let i=0; while (d.s.f[0].armed&&i<80) { d.tick(packInput({ loose:1, yaw, ...(i>21?packLift(a):{}), block:i<23, attack:i>=20&&i<23 }),NO_INPUT); i++; } return land(d,o); };
  const head=find(at(0),'hit',1); assert.equal(head.damage,30); assert.equal(head.head,true); const chest=find(at(-.12),'hit',1); assert.equal(chest.damage,20); assert.ok(!chest.head);
  const b=at(0,packInput({ block:1 })); assert.ok(find(b,'block',1)||find(b,'parry',1)); assert.equal(b.s.f[1].health,100); assert.equal(THROW_RULES.head,1.5); });
test('holding the button draws the throw back: it waits, then leaves faster and flies further', () => {
  const go=held => { const d=ready(40), f=d.s.f[0]; let at=-1; for (let i=0;i<400&&f.restAt<0;i++) { d.tick(packInput({ block:i<23, attack:i>=20&&i<20+held }),NO_INPUT); if (at<0&&!f.armed) at=i; } return { d, f, at, far:Math.hypot(f.fallX-f.flyX,f.fallZ-f.flyZ) }; };
  const tap=go(3), half=go(27+24), full=go(27+60), long=go(300); assert.equal(tap.f.flyK,0); near(tap.far,14.9,.3); near(half.f.flyK,.5,.05); near(full.f.flyK,1,1e-9); assert.ok(full.far>21&&full.far<23.2,'far '+full.far); assert.ok(half.far>tap.far+2&&full.far>half.far+2);
  near((full.at-tap.at)/60,1,.06,'let go a second later'); near((long.at-tap.at)/60,THROW_RULES.draw.most,.06,'it goes by itself in the end'); assert.equal(long.f.flyK,1);
  near(flight('quillblade',.1,0,1).along-.6,22*1.35*.1,.01); assert.ok(flightTime('quillblade',8,1)<flightTime('quillblade',8)); assert.equal(flightTime('quillblade',8,0),flightTime('quillblade',8));
  const d=ready(1.9), f=d.s.f[0]; run(d,90,i => packInput({ block:i<23, attack:i>=20 }),i => packInput({ attack:i>=40&&i<43 })); assert.ok(find(d,'hit',0)); assert.ok(f.armed&&!find(d,'release'),'a hit while it is drawn back stops it'); });
test('a weapon left on the floor is back in the hand after 5 seconds, and gone from the floor', () => {
  const d=land(fly(6)), f=d.s.f[0], t0=f.restAt; d.s.f[1].x=40; while (!f.armed&&d.s.now<t0+9) d.tick(NO_INPUT,NO_INPUT); near(d.s.now-t0,THROW_RULES.back,.03); assert.ok(find(d,'return',0)); assert.ok(!find(d,'pickup')); assert.equal(f.restAt,-1); assert.equal(f.flyFor,-1); assert.deepEqual(swings(run(d,10,press('attack',0))).at(-1),'slash1');
  const e=land(fly(6)), g=e.s.f[0]; e.s.f[1].x=40; run(e,200); g.x=g.restX; g.z=g.restZ-.5; run(e,40); assert.ok(g.armed&&find(e,'pickup')&&!find(e,'return'),'picked up before that'); });
test('it always comes to rest where its owner can get it', () => {
  for (const map of [0,2,3]) for (const w of WEAPON_IDS) for (let a=0;a<12;a++) for (const [x,z] of [[0,0],[4,3],[-5,0]]) { const d=ready(1,w,map), f=d.s.f[0]; d.s.f[1].x=9; d.s.f[1].z=-9; d.keep(d.s.f[1],0); f.x=x; f.z=z; f.face=a*Math.PI/6; d.release(f); for (let i=0;i<90&&f.restAt<0;i++) d.tick(packInput({map}),packInput({map}));
    assert.ok(f.restAt>0); if (!find(d,'hit')) assert.ok(d.open(f.restX,f.restZ)>=THROW_RULES.inside-1e-6,`${map} ${w} ${a}`); assert.ok(d.open(f.fallX,f.fallZ)>-.65); } });
test('walking over it picks it up, once it lies still, and only for its owner', () => {
  const d=land(fly(6)), [f,g]=d.s.f; g.x=f.restX; g.z=f.restZ; g.x+=.9; assert.ok(!find(d,'pickup')); let t0; while (f.state!=='pickup') { d.tick(packInput({forward:1}),NO_INPUT); assert.ok(d.events.length<99&&d.s.now<9); } t0=d.s.now; assert.ok(t0>=f.restAt); assert.ok(Math.hypot(f.x-f.restX,f.z-f.restZ)<=THROW_RULES.pick+.01); assert.ok(!g.thrown);
  let hand, act; for (let i=0;i<40;i++) { d.tick(packInput({attack:i%2}),NO_INPUT); if (hand==null&&f.armed) hand=d.s.now-t0; if (act==null&&f.state==='attack') act=d.s.now-t0; } near(hand,PICKUP_TIMES.grab,.02); assert.ok(act>=.44&&act<.51,'acts '+act); assert.equal(f.restAt,-1); });
test('a hit before the hand is on it leaves it on the floor', () => { const d=land(fly(6)), [f,g]=d.s.f; while (f.state!=='pickup') d.tick(packInput({forward:1}),NO_INPUT); g.x=f.x+1.5; g.state='attack'; g.move='slash1'; g.t=.36; run(d,12); assert.ok(find(d,'hit',0)); assert.ok(!f.armed&&f.restAt>0); });
test('a roll picks it up in passing', () => { const d=land(fly(6)), f=d.s.f[0]; run(d,60); f.x=f.restX-2.2; f.z=f.restZ; run(d,25,i=>packInput({forward:1,roll:i<3})); assert.ok(f.armed); assert.ok(!d.events.some(e=>e.kind==='swing'&&e.move!=='throw')); assert.ok(['roll'].includes(f.state)); });
test('a new round, a rematch and a weapon change give it back', () => {
  const d=land(fly(6)); d.s.phase='end'; d.s.t=9; d.tick(NO_INPUT,NO_INPUT); assert.equal(d.s.phase,'count'); assert.ok(d.s.f[0].armed&&d.s.f[0].restAt===-1&&d.s.f[0].flyFor===-1);
  const e=land(fly(6)); e.opts.practice=true; run(e,60); e.tick(packInput({weapon:1}),NO_INPUT); assert.ok(e.s.f[0].armed&&e.s.f[0].restAt===-1); });
test('a weapon in the air when the round ends hits nobody', () => { const d=fly(8); d.s.f[0].health=1; d.s.phase='end'; d.s.t=0; run(d,60); assert.ok(!find(d,'hit')); assert.ok(d.s.f[0].restAt>0); assert.equal(d.s.f[1].health,100); });
test('two throws at once both land, and a killing pair replays the round', () => {
  const d=ready(5); d.s.f.forEach(f=>f.health=15); run(d,70,toss(20),toss(20)); assert.equal(d.events.filter(e=>e.kind==='hit').length,2); assert.deepEqual(d.s.wins,[0,0]); assert.equal(d.s.phase,'end'); assert.ok(d.s.f.every(f=>!f.armed)); });
test('nothing is thrown in the air, or out of a sprint, dash or roll', () => {
  for (const k of ['jump','dash','roll']) { const d=run(ready(14),70,i=>packInput({block:i<60,[k]:i>=24&&i<27,attack:i>=34&&i<37,forward:1})); assert.ok(!swings(d).includes('throw'),k+swings(d)); } });

// ---------- without a weapon ----------
const bare=(gap,opts)=>{ const d=ready(gap); Object.assign(d.s.f[0],{ armed:false, thrown:true, restAt:9e9, restX:9 }); Object.assign(d.opts,opts); return d; };
test('unarmed there is no block, no parry and no charge', () => {
  const d=bare(1.9), f=d.s.f[0]; run(d,30,packInput({block:1})); assert.ok(!d.guarding(f)); run(d,45,packInput({block:1}),press('attack',2)); assert.ok(find(d,'hit',0)); assert.ok(!d.events.some(e=>['block','parry'].includes(e.kind)));
  const e=run(bare(9),90,packInput({attack:1})); assert.ok(!find(e,'charge')); assert.ok(!swings(e).includes('thrust')); assert.ok(!swings(run(bare(9),60,toss(20))).includes('throw')); });
test('holding or tapping attack alternates the fists', () => {
  const held=run(bare(9),100,packInput({attack:1})), s=held.events.filter(e=>e.kind==='swing'); assert.deepEqual(s.slice(0,4).map(e=>e.move),['punchR','punchL','punchR','punchL']); near((s[1].tick-s[0].tick)*TICK_SECONDS,.42,.02); assert.deepEqual(swings(run(bare(9),80,i=>packInput({attack:i%20<3}))).slice(0,3),['punchR','punchL','punchR']); assert.deepEqual(swings(run(bare(9),60,press('attack',0))),['punchR']); });
test('a punch reaches 1.38 m, does 3 damage and only makes them flinch', () => {
  for (const [gap,hits] of [[1.33,true],[1.45,false]]) { const d=run(bare(gap),30,press('attack',0)); assert.equal(!!find(d,'hit'),hits,'from '+gap); }
  const d=bare(1.2), g=d.s.f[1]; while (g.state!=='hit') d.tick(packInput({attack:1}),NO_INPUT); assert.equal(g.health,97); near((find(d,'hit').tick-find(d,'swing').tick)*TICK_SECONDS,.22,.03); while (d.s.freeze>1e-9) d.tick(NO_INPUT,NO_INPUT); const t=d.s.now; while (g.state==='hit') d.tick(NO_INPUT,NO_INPUT); near(d.s.now-t,.2,.03);
  const b=run(bare(1.2),30,press('attack',0),packInput({block:1})); assert.equal(find(b,'block').posture,8); });
test('a parried punch is thrown back like any attack', () => { const d=run(bare(1.2),25,press('attack',0),press('block',8)); assert.ok(find(d,'parry',1)); assert.equal(d.s.f[0].state,'recoil'); near(d.s.f[0].lockFor,.8,.001); });
test('out of a sprint, dash or roll it is the plain punch, and in the air nothing', () => {
  assert.deepEqual(swings(run(bare(14),40,press('attack',30,GO))),['punchR']); for (const [k,at] of [['dash',12],['roll',30]]) assert.deepEqual(swings(run(bare(14),60,i=>packInput({forward:-1,[k]:i<3,attack:i>=at&&i<at+3}))),['punchR'],k); assert.deepEqual(swings(run(bare(14),60,i=>packInput({jump:i<3,attack:i>=12&&i<15}))),[]); });

// ---------- winding back, and the other browser ----------
test('winding back in the middle of a flight or with a weapon on the floor gives the same duel', () => {
  let seed=4; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647, hold=[0,1].map(()=>({})), keys=i=>{ const k=hold[i]; if (rnd()<(k.block?.03:.008)) k.block=!k.block; if (rnd()<.07) k.attack=!k.attack; if (rnd()<.02) k.forward=Math.round(rnd()*2-.6); if (rnd()<.03) k.side=Math.round(rnd()*2-1); if (rnd()<.02) k.sprint=!k.sprint; if (rnd()<.01) k.loose=!k.loose; k.yaw=(k.yaw||0)+rnd()*.1-.05; for (const m of ['dash','roll','jump']) k[m]=rnd()<.02; return packInput({...k,map:2}); };
  const d=new Sim(), log=[], snaps=[], moves=new Set(); d.begin([0,2],2); for (let i=0;i<9000;i++) { const f=d.s.f; if (f.some(q=>q.flyFor>=0||q.state==='pickup')&&snaps.length<40&&i%3===0) snaps.push([i,copyState(d.s)]); const p=[keys(0),keys(1)], k=i%400; if (k<45) p[0]=packInput({map:2,forward:k<20?0:1,sprint:k>20,attack:k>=38}); if (k>60&&k<130) p[1]=packInput({map:2,block:1,attack:k>=110&&k<114}); log.push(p); d.tick(...p); f.forEach(q=>moves.add(q.move)); for (const q of d.s.f) assert.ok(Number.isFinite(q.x+q.z+q.restX+q.flyA)&&d.open(q.x,q.z)>-1e-6); }
  assert.ok(snaps.length>5,"snapshots "+snaps.length); for (const m of ['throw','punchR','sprintAttack','dashAttack','rollAttack','jumpAttack']) assert.ok(moves.has(m),m+' never happened');
  for (const [at,s] of snaps.slice(0,12)) { const e=new Sim(); e.s=JSON.parse(JSON.stringify(s)); for (let i=at;i<9000;i++) e.tick(...log[i]); assert.deepEqual(e.s,d.s); } });
test('the host\'s picture of a flying or fallen weapon is accepted by the other browser', () => {
  for (const wait of [0,40]) { const wire=[[],[]]; let now=0; const P=[0,1].map(me=>{ const s=new Sim(); s.begin([0,0],0); return new OnlineSession(s,me,2,NO_INPUT,m=>wire[1-me].push(JSON.stringify(m)),()=>now); });
    let bad; for (let i=0;i<560;i++) { now+=1000/60; for (const me of [0,1]) for (const m of wire[me].splice(0)) P[me].receive(JSON.parse(m)); const s=P[1].sim.s; if (!bad&&!s.f[0].armed&&(wait?s.f[0].restAt>0&&s.now>s.f[0].restAt+.2:s.f[0].flyFor>.1)) { bad=true; s.f[1].health=55; }
      P[0].update(1/60,()=>i>200&&i<224?packInput({block:1,attack:i>=221}):NO_INPUT); P[1].update(1/60,()=>NO_INPUT); }
    assert.ok(bad,'thrown'); assert.ok(P[1].stats.repairs>=1,'put right'); assert.equal(P[1].sim.s.f[1].health,P[0].sim.s.f[1].health); assert.equal(P[0].sim.s.f[0].armed,false); } });

test('a throw is decided at the click, so letting go of block or pressing it again changes nothing', () => {
  for (const block of [i=>i<26,i=>i<27,i=>i<26||i>=29]) { const d=run(ready(5),75,i=>packInput({block:block(i),attack:i>=25&&i<27})); assert.deepEqual(swings(d),['throw']); assert.ok(find(d,'release')&&find(d,'hit')); } });

// ---------- the critical strike and the heavier jump attack ----------
const knee=(gap,w='quillblade',t=0,map=0)=>{ const d=ready(gap,w,map), g=d.s.f[1]; g.state='stagger'; g.t=t; g.posture=100; return d; };
const thaw=d=>{ while (d.s.freeze>1e-9) d.tick(NO_INPUT,NO_INPUT); };
test('attack near someone on one knee is a critical strike that lands on time, for its damage, from its own distance', () => {
  for (const [w,hit,damage,far] of [['quillblade',.5,45,1.3],['broadwing',.7,54,1.4],['longbill',.55,40,1.85]]) for (const gap of [.9,1.6,CRITICAL.from[w]-.03]) for (const t of [0,1.25]) for (const n of [2,60]) {
    const d=knee(gap,w,t), [f,g]=d.s.f; while (!find(d,'hit')) { d.tick(d.s.tick-144<n?packInput({attack:1}):NO_INPUT,packInput({block:1})); assert.ok(d.s.now<5,w+gap+' never landed'); }
    const h=find(d,'hit',1), s=find(d,'swing',0); assert.deepEqual(swings(d),['critical']); near((h.tick-s.tick)*TICK_SECONDS,hit,.02,w); assert.equal(h.damage,damage); assert.equal(g.health,100-damage); near(d.dist(),far,.02,w+gap); assert.equal(g.posture,0); near(d.s.freeze,.25,.02);
    thaw(d); const x=g.x; let guard, act; const t0=d.s.now; while (d.s.now-t0<1) { d.tick(NO_INPUT,NO_INPUT); if (guard==null&&d.ready(g)) guard=d.s.now-t0; if (act==null&&d.free(g)) act=d.s.now-t0; if (guard==null) assert.equal(g.state,'hit'); } near(guard,.7,.03); near(act,.8,.03); near(g.x-x,1,.02,'thrown back'); assert.ok(find(d,'pull',0)); assert.equal(!!find(d,'slam',0),w==='broadwing'); } });
test('it is not for a late press, a far or sideways enemy, a parried one or an empty hand', () => {
  const first=(d,o={})=>swings(run(d,20,press('attack',0,o)))[0]; assert.equal(first(knee(1.5,'quillblade',1.31)),'slash1'); assert.equal(first(knee(1.5,'quillblade',1.25)),'critical'); assert.equal(first(knee(2.5)),'slash1'); assert.equal(first(knee(2.5,'longbill')),'critical');
  const by=a=>{ const d=knee(1.5); return first(d,{loose:1,yaw:camera(d,...d.s.f,Math.PI/2+a)}); }; assert.equal(by(.95),'critical'); assert.equal(by(1.15),'slash1'); const p=parried(); assert.equal(first(p),undefined); assert.ok(!swings(run(p,5),1).includes('critical'));
  const b=knee(1.2); b.s.f[0].armed=false; b.s.f[0].restAt=9e9; b.s.f[0].restX=9; run(b,90,press('attack',0)); assert.deepEqual(swings(b),['punchR']); assert.equal(find(b,'hit').damage,3); });
test('it takes the place of every attack on the ground', () => {
  const on=(k,at)=>{ const d=knee(1.5), g=d.s.f[1]; run(d,at,i=>{ g.t=.1; g.x=d.s.f[0].x+1.5; g.z=d.s.f[0].z; return k(i); }); return swings(d); };
  assert.deepEqual(on(i=>packInput({dash:i<3,side:1,attack:i>=8&&i<11}),30).slice(0,1),['critical']); assert.deepEqual(on(i=>packInput({block:i<30,attack:i>=26&&i<29}),40),['critical']);
  const roll=knee(1.5); run(roll,50,i=>{ roll.s.f[1].t=.1; if (i===26) { roll.s.f[1].x=roll.s.f[0].x+1.5; roll.s.f[1].z=roll.s.f[0].z; } return packInput({roll:i<3,forward:-1,attack:i>=8&&i<11}); }); assert.deepEqual(swings(roll),['critical']);
  const run1=knee(9); run(run1,45,i=>{ run1.s.f[1].t=.1; if (i===30) run1.s.f[1].x=run1.s.f[0].x+2.2; return packInput({...GO,attack:i>=31&&i<34}); }); assert.deepEqual(swings(run1),['critical']);
  // Pressed during an earlier attack: kept until that one can chain, or can block again.
  const c=ready(1.9); run(c,60,i=>packInput({attack:i<3||i>=12&&i<14}),i=>{ if (i===26) { c.s.f[1].state='stagger'; c.s.f[1].t=0; } return NO_INPUT; }); assert.deepEqual(swings(c),['slash1','critical']);
  const j=ready(1.7); run(j,110,i=>packInput({jump:i<3,attack:i>=8&&i<11||i>=50&&i<53}),i=>{ if (i===45) { j.s.f[1].state='stagger'; j.s.f[1].t=0; } return NO_INPUT; }); assert.deepEqual(swings(j),['jumpAttack','critical']); });
test('it can win the round, and nothing can touch the attacker meanwhile', () => {
  const d=knee(1.5); d.s.f[1].health=40; run(d,40,press('attack',0)); assert.equal(d.s.f[1].state,'dead'); assert.equal(d.s.winner,0); assert.equal(d.s.phase,'end');
  const e=knee(1.5), g=e.s.f[1]; run(e,8,press('attack',0)); g.armed=false; g.thrown=true; g.flyFor=0; g.flyX=6; g.flyZ=0; g.flyA=-Math.PI/2; run(e,45); assert.ok(!find(e,'hit',0)); assert.ok(find(e,'hit',1)); });
test('in the corner it still works and stays inside', () => { for (const [x,y] of [[5.8,4.4],[-4.4,-5.8]]) for (const w of WEAPON_IDS) { const d=knee(1,w,0,3), K=packInput({map:3}); d.s.f[0].x=x; d.s.f[1].x=y; run(d,80,i=>K|(i<3?1:0),K); assert.ok(find(d,'hit',1),w); for (const f of d.s.f) assert.ok(d.open(f.x,f.z)>-1e-6); } });
test('the jump attack stops the fight for longer, and the weapon meets the floor, whatever a guard does', () => {
  for (const [w,stop] of [['quillblade',.16],['broadwing',.2],['longbill',.16]]) { const go=(b,gap=fair(w,'jumpAttack'))=>{ const d=begin('jumpAttack',w,gap); let most=0; for (let i=0;i<75;i++) { d.tick(NO_INPUT,typeof b==='function'?b(d):b); most=Math.max(most,d.s.freeze); if (d.s.f[1].state==='hit') d.from=d.s.f[1].from; if (d.s.f[1].clip) d.clip=d.s.f[1].clip; } d.most=most; return d; };
    const h=go(NO_INPUT); near(h.most,stop,.02,w); assert.equal(h.from,'hitS'); assert.ok(find(h,'slam',0)); const b=go(packInput({block:1})); near(b.most,stop,.02); assert.equal(b.from,'hitS'); assert.ok(find(b,'slam',0)); assert.ok(find(go(NO_INPUT,8),'slam',0));
    const p=go(d=>packInput({block:d.s.now-d.at>.49})); assert.ok(!find(p,'parry')); assert.ok(find(p,'slam')); assert.equal(p.from,'hitS'); near(p.most,stop,.02); } });
test('a duel full of critical strikes winds back and reaches the other browser unchanged', () => {
  let seed=11; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647, d=new Sim(), log=[], snaps=[]; d.begin([0,1],0); let n=0;
  for (let i=0;i<8000;i++) { const on=d.s.f.some(q=>d.executes(q)||['struck','struckDown'].includes(q.from)&&q.state==='hit'); if (on&&snaps.length<25&&i%5===0) snaps.push([i,copyState(d.s)]); const near2=d.dist()>1.7, p=[packInput({forward:near2?1:0,attack:i%26<3,loose:i%900<300,yaw:Math.PI/2}),packInput({weapon:1,forward:near2?1:0,block:rnd()<.9,attack:d.s.f[0].state==='stagger'&&i%5<2})]; log.push(p); d.tick(...p); n+=d.events.splice(0).filter(e=>e.kind==='hit'&&e.move==='critical').length; }
  assert.ok(n>5&&snaps.length>8,'strikes '+n); for (const [at,s] of snaps) { const e=new Sim(); e.s=JSON.parse(JSON.stringify(s)); for (let i=at;i<Math.min(8000,at+900);i++) e.tick(...log[i]); const f=new Sim(); f.s=copyState(s); for (let i=at;i<Math.min(8000,at+900);i++) f.tick(...log[i]); assert.deepEqual(e.s,f.s); }
  for (const [,s] of snaps.slice(0,6)) { const S=new OnlineSession(new Sim(),1,2,NO_INPUT,()=>{},()=>0); S.receive({ t:'s', s:JSON.parse(JSON.stringify(s)) }); assert.ok(S.sync,'accepted '+s.f.map(q=>q.state)); } });

// ---------- charging inside the combo ----------
// taps: the ticks at which attack goes down, and for how many ticks it stays down.
const combo=(w,taps,o={},gap=9)=>{ const d=ready(gap,w); let t=0; run(d,260,i=>packInput({...o,attack:taps.some(([a,n])=>i>=a&&i<a+n)}),o.foe||NO_INPUT); return d; };
const story=d=>d.events.filter(e=>e.by===0&&['swing','charge'].includes(e.kind)).map(e=>e.kind==='charge'?'>'+e.move:e.move);
test('holding any attack of the combo charges it, and tapping never does', () => {
  for (const w of WEAPON_IDS) { const M=WEAPON_STATS[w].M, c1=Math.round(M.slash1.chain*60), c2=c1+Math.round(M.slash2.chain*60);
    assert.deepEqual(story(combo(w,[[0,3],[c1-6,3],[c2-4,3]])),['slash1','slash2','slash3'],w); assert.deepEqual(story(combo(w,[[0,30]])),['slash1','>thrust'],w);
    assert.deepEqual(story(combo(w,[[0,3],[c1-6,40]])),['slash1','slash2','>charge2'],w); assert.deepEqual(story(combo(w,[[0,3],[c1-6,3],[c2-4,40]])),['slash1','slash2','slash3','>charge3'],w);
    // Pressed far too early and held: it waits. Let go again: it runs out.
    assert.deepEqual(story(combo(w,[[0,3],[6,60]])),['slash1','slash2','>charge2'],w+' early'); assert.deepEqual(story(combo(w,[[0,3],[6,5]])),['slash1'],w+' let go'); } });
test('a charge in the combo is the charged attack: same time, damage and reach, and nothing follows it', () => {
  for (const w of WEAPON_IDS) for (const [mv,from] of [['charge2','slash2'],['charge3','slash3']]) { const m=WEAPON_STATS[w].M[mv], T=WEAPON_STATS[w].M.thrust; for (const k of ['hit','end','guard','total','glint','damage','posture','reach','travel','heavy','parry']) assert.equal(m[k],T[k],k);
    const d=ready(T.travel-.1,w), f=d.s.f[0]; f.state='attack'; f.move=from; f.t=0; f.held=true; f.opening=true; f.queued=-9; const t0=d.s.now; while (!find(d,'hit')&&d.s.now-t0<2) d.tick(packInput({attack:1}),NO_INPUT); const h=find(d,'hit',1); assert.ok(h,w+mv); assert.equal(h.move,mv); assert.equal(h.damage,T.damage); near(d.s.now-t0,T.hit,.03); } });
test('the press that began the first attack cannot charge the second, and a parry drops a held press', () => {
  assert.deepEqual(story(combo('quillblade',[[0,9]])).slice(0,1),['slash1']); assert.ok(!story(combo('quillblade',[[0,200]])).some(x=>x.includes('charge2')));
  const d=ready(1.9); run(d,100,i=>packInput({attack:i<3||i>=12}),i=>packInput({block:i>=17&&i<30})); assert.ok(find(d,'parry')); assert.deepEqual(story(d),['slash1']); });
test('after a roll attack the third attack can be charged, and near a kneeling enemy it is still the critical strike', () => {
  const d=begin('rollAttack','quillblade',9); run(d,90,i=>packInput({attack:i>=4})); assert.deepEqual(story(d).slice(-3),['rollAttack','slash3','>charge3']);
  const c=ready(1.9); run(c,60,i=>packInput({attack:i<3||i>=12}),i=>{ if (i===26) { c.s.f[1].state='stagger'; c.s.f[1].t=0; } return NO_INPUT; }); assert.deepEqual(story(c),['slash1','critical']); });

// ---------- the jump attack goes through ----------
// The other fighter's blow lands when the jump attack's clip is at time at.
const leap=(w,mv,at,o={})=>{ const gap=w==='longbill'?1.85:1.5, d=begin('jumpAttack',w,gap), [f,g]=d.s.f, m=WEAPON_STATS[g.w].M[mv]; while (f.t<at-.06) d.tick(NO_INPUT,NO_INPUT); g.state='attack'; g.move=mv; g.t=m.hit-(at-f.t); g.rootWas=m.root.filter(r=>r[0]<=m.hit+1e-6).at(-1)[1]; g.x=f.x+gap; Object.assign(f,o.f); Object.assign(g,o.g); return d; };
test('a hit costs a jump attack health and posture and nothing else, whatever hits it', () => {
  for (const w of WEAPON_IDS) for (const mv of ['slash1','slash2','slash3','thrust','charge2','sprintAttack','dashAttack']) { const d=leap(w,mv,.5), [f,g]=d.s.f, face=f.face, x=f.x; let stop=0; while (!find(d,'hit',0)) { d.tick(NO_INPUT,NO_INPUT); assert.ok(f.t<.66,w+mv+' never hit'); } const h=find(d,'hit',0); stop=d.s.freeze; assert.equal(h.steady,true); assert.equal(f.health,100-WEAPON_STATS.quillblade.M[mv].damage); near(stop,.1,.02); assert.equal(f.state,'attack'); assert.equal(f.posture,WEAPON_STATS.quillblade.M[mv].posture); assert.equal(h.posture,f.posture); assert.equal(f.slide,0); near(f.x,x,.02); near(f.face,face,.01);
    run(d,60); const b=find(d,'hit',1); assert.ok(b,w+mv+' goes through'); assert.equal(b.move,'jumpAttack'); assert.equal(g.health,100-WEAPON_STATS[w].M.jumpAttack.damage); } });
test('a thrown weapon does not stop it either', () => { const d=begin('jumpAttack','quillblade',2), [f,g]=d.s.f; Object.assign(g,{ armed:false, thrown:true, flyFor:.02, flyX:g.x, flyZ:0, flyA:-Math.PI/2 }); g.x=f.x+1.8; run(d,60); const h=find(d,'hit',0); assert.ok(h); assert.equal(h.move,'throw'); assert.ok(h.steady); assert.ok(find(d,'hit',1)); });
test('the last of the health and a hit on the landing still stop it', () => {
  const k=leap('quillblade','slash1',.5,{ f:{ health:5 } }); run(k,60); assert.equal(k.s.f[0].state,'dead'); assert.ok(!find(k,'hit',1)); assert.equal(k.s.winner,1); assert.ok(!find(k,'hit',0).steady);
  const l=leap('quillblade','slash1',.75); l.s.f[0].landed=true; run(l,14); assert.ok(!find(l,'hit',0).steady); assert.equal(l.s.f[0].state,'hit'); });
test('two jump attacks both go through', () => { const d=begin('jumpAttack','quillblade',1.5), [f,g]=d.s.f; Object.assign(g,{ state:'attack', move:'jumpAttack', t:f.t-.03, air:f.air-.03, face:-Math.PI/2 }); run(d,90); assert.equal(d.events.filter(e=>e.kind==='hit').length,2); assert.ok(f.health<100&&g.health<100); });

// ---------- attacks that flash: red ones can't be blocked or parried, yellow ones only parried ----------
const winding=(mv,w,gap)=>{ if (mv==='jumpAttack'||mv==='sprintAttack') return begin(mv,w,gap); const d=ready(gap,w); Object.assign(d.s.f[0],{ state:'attack', move:mv, t:0 }); return d; };
const timely=(mv,w,gap=2)=>{ const d=winding(mv,w,gap), f=d.s.f[0], hit=WEAPON_STATS[w].M[mv].hit; while (f.t<hit-.1) d.tick(NO_INPUT,NO_INPUT); let i=0; while (!find(d,'block')&&!find(d,'parry')&&i++<30) d.tick(NO_INPUT,packInput({block:1})); return d; };
test('neither a held block nor a press in time for a parry helps against a jump attack, and against a charged attack only the parry does', () => {
  for (const w of WEAPON_IDS) for (const mv of ['thrust','charge2','charge3','jumpAttack']) for (const held of [true,false]) { const gap=mv==='jumpAttack'?fair(w,mv):2, d=winding(mv,w,gap), [f,g]=d.s.f, m=WEAPON_STATS[w].M[mv]; if (!held) while (f.t<m.hit-.1) d.tick(NO_INPUT,NO_INPUT); if (!held&&mv!=='jumpAttack') { const q=timely(mv,w); assert.ok(find(q,'parry',1),w+mv); assert.ok(!find(q,'hit')&&!find(q,'block')); assert.equal(q.s.f[1].health,100); assert.equal(f.state==='attack'&&q.s.f[0].state,'recoil'); continue; } let i=0; while (!find(d,'hit',1)&&i++<90) d.tick(NO_INPUT,packInput({block:1}));
    const h=find(d,'hit',1); assert.ok(h,w+mv); assert.ok(h.guard); assert.equal(h.damage,m.damage); assert.equal(g.health,100-h.damage); assert.equal(g.posture,h.posture); assert.equal(f.posture,0); assert.equal(g.state,'hit'); assert.ok(!d.events.some(e=>['block','parry'].includes(e.kind))); }
  const s=timely('slash1','quillblade',1.9); assert.ok(find(s,'parry',1)); });
test('the flash of the weapon comes before the blow, and only from attacks that cannot be blocked', () => {
  for (const w of WEAPON_IDS) for (const mv of ['slash1','slash2','slash3','thrust','charge2','charge3','sprintAttack','jumpAttack']) { const d=winding(mv,w,6), f=d.s.f[0], m=WEAPON_STATS[w].M[mv]; let on=null, off=null, top=0; for (let i=0;i<120&&f.state==='attack';i++) { const k=warningStrength(f,f.t); top=Math.max(top,k); if (k>0) { on??=f.t; off=f.t; } d.tick(NO_INPUT,NO_INPUT); }
    if (!['thrust','charge2','charge3','jumpAttack'].includes(mv)) { assert.equal(top,0,mv); continue; } assert.ok(top>.95); const jump=mv==='jumpAttack', from=jump?f.begun:m.hit-warningLead(m).begins; near(on,from,.03,w+mv); near(off,jump?from+.32:m.hit-.08*warningLead(m).k,.03,w+mv); assert.equal(m.yellow,mv!=='jumpAttack'); assert.equal(m.red,mv==='jumpAttack'); assert.ok(off<m.hit+.15); }
  assert.equal(warningStrength({ state:'attack', move:'thrust', w:'quillblade', t:.5, landed:false, stopped:true },.5),0); });

// ---------- posture from hits ----------
test('a clean hit costs half the posture of a block, and none in a stagger or from a critical strike', () => {
  for (const w of WEAPON_IDS) for (const mv of ['slash1','slash3','thrust']) { const d=winding(mv,w,2); Object.assign(d.s.f[1],{ posture:10, calmAt:d.s.now }); while (!find(d,'hit')) d.tick(NO_INPUT,NO_INPUT); const g=d.s.f[1], cost=WEAPON_STATS[w].M[mv].posture; assert.equal(g.posture,10+cost); assert.equal(find(d,'hit').posture,cost); run(d,60); assert.equal(g.posture,10+cost,'it waits before it drains'); }
  const s=winding('slash1','quillblade',2.2); Object.assign(s.s.f[1],{ state:'stagger', t:.2, posture:100 }); run(s,40); assert.equal(find(s,'hit').posture,0); assert.equal(s.s.f[1].state,'stagger'); });
test('a clean hit that fills the bar staggers at once, on the ground and in the air, but a last blow just ends the round', () => {
  for (const air of [false,true]) { const d=winding('slash1','quillblade',1.8), g=d.s.f[1]; g.posture=95; let i=0; while (!find(d,'hit')) { d.tick(NO_INPUT,packInput({jump:air&&i>=14&&i<17})); i++; } assert.equal(g.state,'stagger'); assert.ok(find(d,'break',1)); assert.ok(find(d,'hit').broke); assert.equal(g.air>=0,air); run(d,55); assert.equal(g.air,-1); assert.equal(g.state,'stagger'); run(d,75); assert.equal(g.state,'free'); assert.ok(g.posture<100); }
  const k=winding('slash1','quillblade',1.8); Object.assign(k.s.f[1],{ posture:95, health:5 }); run(k,40); assert.equal(k.s.f[1].state,'dead'); assert.ok(!find(k,'break')); });
test('a hit fills a jump attack\u2019s bar to 99 at most, and the attack goes on', () => { const d=leap('broadwing','thrust',.5,{ f:{ posture:90 } }), f=d.s.f[0]; run(d,60); const h=find(d,'hit',0); assert.ok(h.steady); assert.equal(h.posture,9); assert.ok(find(d,'hit',1)); assert.ok(!find(d,'break')); });
test('after an attack that goes through a guard the attacker is no worse off than after any hit', () => {
  for (const w of WEAPON_IDS) for (const mv of ['thrust','charge3','jumpAttack']) { const go=b=>{ const d=winding(mv,w,mv==='jumpAttack'?fair(w,mv):2), f=d.s.f[0]; while (!find(d,'hit',1)) d.tick(NO_INPUT,packInput({block:b})); const at=d.s.now; assert.ok(!d.locked(f)); while (!d.ready(f)) d.tick(NO_INPUT,packInput({block:b})); return d.s.now-at; }; near(go(1),go(0),.001,w+mv); } });
test('a jump attack that hits nobody stays down 0.20 s longer, so whoever rolled through it can hit back first', () => {
  const freed=gap => { const d=begin('jumpAttack','quillblade',gap), f=d.s.f[0]; let n=0; while (f.state==='attack'&&f.t<WEAPON_STATS.quillblade.M.jumpAttack.guard-1e-6) { d.tick(NO_INPUT,NO_INPUT); if (d.s.freeze<=0) n++; assert.ok(n<200); } return n/60; };
  near(freed(6)-freed(fair('quillblade','jumpAttack')),FIGHT_RULES.missHold,.035); });
