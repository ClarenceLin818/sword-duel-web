import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Sim, loadWeapons, pack, NEUTRAL, WEAPON_IDS, SIGHT, RULES } from '../js/sim.js';
import { BrawlSim } from '../js/brawl.js';
import { needAll } from '../js/catalog.js'; await needAll();
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const wrap=a => Math.atan2(Math.sin(a),Math.cos(a)), look=(yaw,o) => pack({ loose:1, yaw, ...o });
const ready=(d, a, w='quillblade') => { const g=new Sim(); while (g.s.phase==='count') g.tick(NEUTRAL,NEUTRAL); const [p,q]=g.s.f; p.w=w; p.x=p.z=0; q.x=Math.sin(a)*d; q.z=Math.cos(a)*d; return g; };
// Which way a camera this far to the right of the player looks when someone at angle a, d metres away, is in the middle of the screen.
const over=(d, a, side=SIGHT.side) => a+Math.asin(side/d);

test('reticle: whoever is in the middle of the screen is where attacks go, near or far', () => {
  for (const d of [2.3,3,4,6,9,13]) for (const a of [0,1,-2.5]) { const g=ready(d,a), [p,q]=g.s.f; assert.ok(Math.abs(wrap(g.sight(p,q,over(d,a))-a))<1e-6,`${d} m`); assert.ok(g.aims(p,q,g.sight(p,q,over(d,a)))); } });
test('reticle: an attack with the enemy in the middle hits, and one that looks well past them misses', () => {
  for (const w of WEAPON_IDS) { const hit=yaw => { const g=ready(2,.5,w); for (let i=0;i<60;i++) g.tick(look(yaw,{ attack:i<4 }),NEUTRAL); return g.events.some(e => e.kind==='hit'); }; assert.ok(hit(over(2,.5)),w); assert.ok(!hit(over(2,.5)+1.8),w); assert.ok(!hit(over(2,.5)-1.8),w); } });
// While a throw is drawn back the buttons already carry the direction from the thrower, see aim.js and throw-aim.test.mjs.
test('reticle: a throw flies exactly where it is sent, without any help', () => {
  const hit=(d, off) => { const g=ready(d,.5); for (let i=0;i<110;i++) g.tick(look((g.lofts(g.s.f[0],{ loose:true })?.5:over(d,.5))+off,{ block:1, attack:i>20&&i<24 }),NEUTRAL); return g.events.some(e => e.kind==='hit'&&e.move==='throw'); }; for (const d of [2.5,4,6,8]) { assert.ok(hit(d,0),`${d} m`); assert.ok(!hit(d,.8/d),`${d} m, to the left`); assert.ok(!hit(d,-.8/d),`${d} m, to the right`); } });
test('reticle: a camera nearer to the player, as on an upright phone, sends a direction that ends up at the same place', () => {
  for (const side of [0,.4,.75,1.2]) for (const d of [2.3,4,8]) { const g=ready(d,1), [p,q]=g.s.f, to=over(d,1,side); assert.ok(Math.abs(wrap(g.sight(p,q,g.trued(p,q,to,side))-1))<.03,`${side} ${d}`); } const g=ready(3,1), [p,q]=g.s.f; assert.ok(Math.abs(g.trued(p,q,.7,SIGHT.side)-.7)<1e-9); });
test('reticle: the feet still follow the camera', () => { const g=ready(3,over(3,0)-.6); g.s.f[1].x=9; g.s.f[0].x=-3; g.s.f[0].z=-3; for (let i=0;i<30;i++) g.tick(look(0,{ forward:1 }),NEUTRAL); assert.ok(Math.abs(g.s.f[0].x+3)<.03); assert.ok(g.s.f[0].z>-2); });
test('reticle: the aim never jumps while the camera sweeps past an enemy', () => { for (const d of [1,2,4,8]) { const g=ready(d,0), [p,q]=g.s.f; let was=null; for (let y=-3;y<3;y+=.01) { const to=g.sight(p,q,y); if (was!==null) assert.ok(Math.abs(wrap(to-was))<.12,`${d} m at ${y}`); was=to; } } });
test('reticle: standing right against an enemy straight ahead still hits', () => { const g=ready(2*RULES.radius,0); for (let i=0;i<60;i++) g.tick(look(0,{ attack:i<4 }),NEUTRAL); assert.ok(g.events.some(e => e.kind==='hit')); });
test('reticle: with several enemies, the one in the middle is the one attacked', () => {
  const g=new BrawlSim({ sides:[0,1,2] }); g.begin([0,0,0],0); while (g.s.phase==='count') g.tick([NEUTRAL,NEUTRAL,NEUTRAL]); const [p,a,b]=g.s.f; p.x=p.z=0; a.x=0; a.z=4; b.x=-2.2; b.z=4;
  for (const [i,m] of [[1,a],[2,b]]) { const t=Math.atan2(m.x,m.z), d=Math.hypot(m.x,m.z); g.tick([look(over(d,t)),pack({ foe:0 }),pack({ foe:0 })]); assert.equal(g.s.f[0].foe,i); } });
