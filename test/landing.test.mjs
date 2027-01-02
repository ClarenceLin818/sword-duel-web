// The hard landing after the cannon and the catapult: the player gets up slowly, nothing hurts them meanwhile, and the boss waits until they move.
import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, packInput, NO_INPUT, TICK_SECONDS } from '../js/rules/sim.js'; import { IslandSim } from '../js/content/isle/isle.js'; import { CanyonSim } from '../js/content/canyon/canyon.js'; import { DEEP_LANDING } from '../js/rules/landing.js'; import { samplePose } from '../js/definitions/moves.js';
import { register } from 'node:module';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
// The page finds three.js through the import map in index.html. Node has none, so point it to the same file.
register('data:text/javascript,'+encodeURIComponent(`export const resolve=(name,context,next) => name==='three'?{ url:${JSON.stringify(new URL('../vendor/three.min.js',import.meta.url).href)}, shortCircuit:true }:next(name,context);`));
const { Vector3 }=await import('three'), { solvePose }=await import('../js/definitions/pose.js');
loadWeapons();
const TOP=g => g.land.MOBS.length, land=(Sim, o={}) => { const g=new Sim({ seed:4, ...o }); g.begin(g.seats.map(() => 0)); const p=g.p; for (let i=1;i<TOP(g);i++) Object.assign(g.state.fighters[i],{ state:'dead', health:0, stateTime:9 }); g.set(p,'shot'); p.cannonTime=g.land.SHOT.load+g.land.SHOT.fly-.05; while (p.cannonTime>=0) g.tick(g.seats.map(() => NO_INPUT)); return g; };
const run=(g, n, i=NO_INPUT) => { for (let k=0;k<n;k++) g.tick([typeof i==='function'?i(k):i]); }, up=g => { run(g,Math.ceil(DEEP_LANDING.total/TICK_SECONDS)+2); return g; };
for (const Sim of [IslandSim,CanyonSim]) {
  test(`${Sim.name}: after the landing the player lies there and gets up slowly, whatever is pressed`, () => { const g=land(Sim), p=g.p, x=p.x; let n=0; assert.equal(p.state,'rise'); while (p.state==='rise'&&n++<400) { g.tick([packInput({ forward:1, attack:n%9<3, roll:n%7<2, block:n%5<2, item:+(n%11<2), tool:n%13<2?1:0 })]); if (p.state==='rise') assert.ok(p.x-x<DEEP_LANDING.slide+.01&&p.drinkTime<0); assert.ok(!g.after(TOP(g))||p.state!=='rise'); } assert.ok(Math.abs(n*TICK_SECONDS-DEEP_LANDING.total)<.05,`${n}`); });
  test(`${Sim.name}: the boss waits until the player does something`, () => { const boss=g => g.after(TOP(g));
    const g=up(land(Sim)); assert.equal(g.p.state,'free'); run(g,600,packInput({ block:true })); assert.ok(!boss(g),'he waits, also for somebody who only blocks or looks round'); run(g,60,k => packInput({ loose:true, yaw:k*.1 })); assert.ok(!boss(g));
    for (const o of [{ forward:1 },{ side:-1 },{ attack:true },{ roll:true },{ dash:true },{ jump:true }]) { const h=up(land(Sim)); run(h,3,packInput(o)); assert.ok(boss(h),Object.keys(o)[0]); } });
  test(`${Sim.name}: nothing hurts somebody who is getting up, and a blow wakes the boss at once`, () => { const g=land(Sim), p=g.p, m=g.state.fighters[TOP(g)]; g.wake(TOP(g)-1); for (let n=0;n<170;n++) { m.x=m.lastX=p.x+1.6; m.z=m.lastZ=p.z; if (n%60===0) { m.restLeft=0; } g.tick([NO_INPUT]); } assert.equal(p.health,100);
    const h=up(land(Sim)), q=h.p, b=h.state.fighters[TOP(h)]; h.as(0,() => h.J[TOP(h)-1].resolve(0,'slash1')); assert.ok(h.after(TOP(h))); assert.ok(b.health<b.maxHealth&&q.justLanded); }); }
test('the landing: the head and the hand with the weapon stay above the ground, with any weapon', () => { for (const pre of ['','axe_','spear_','bare_']) for (let t=0;t<=DEEP_LANDING.total;t+=.05) { const B=solvePose({ ...samplePose(pre+'landing',t), root:0 }), head=new Vector3(0,0,131.4).applyMatrix4(B.head).z, hand=B.w.elements[14]; assert.ok(head>14&&hand>5,`${pre} head ${head.toFixed(1)}, hand ${hand.toFixed(1)} cm at ${t.toFixed(2)}`); } });
