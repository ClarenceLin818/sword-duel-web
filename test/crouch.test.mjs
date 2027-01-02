import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, packInput, copyState } from '../js/rules/sim.js';
import { LEVEL_ENGINE_RULES } from '../js/engines/level-rules.js'; import { IslandSim, seat } from '../js/content/isle/isle.js';
import { Input, DEFAULT_KEYS } from '../js/app/input.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
import { giveItem } from '../js/definitions/items.js';
loadWeapons();
const N=LEVEL_ENGINE_RULES.low, E=LEVEL_ENGINE_RULES.ears, C={ map:N.button }, go=(yaw,o={}) => packInput({ loose:true, yaw, ...o }), speed=p => Math.hypot(p.velocityX,p.velocityZ), kinds=(g,k) => g.events.filter(e => e.kind===k);
const game=(opts={}) => { const g=new IslandSim({ seed:4, ...opts }); g.begin([0]); return g; }, put=(f, x, z) => Object.assign(f,{ x, z, lastX:x, lastZ:z }), run=(g, n, press) => { for (let i=0;i<n;i++) g.tick([press(i)]); };
// A player d metres straight behind mob i, on open ground, with everybody else out of the way.
const behind=(d, i=5, g=game()) => { const m=g.state.fighters[i]; g.state.fighters.forEach((f,n) => { if (n&&n!==i&&n<14) Object.assign(f,{ state:'dead', health:0, stateTime:9 }); }); put(m,57,37); m.homePlace=[57,37]; m.facing=m.lookAngle=0; put(g.p,57,37-d); return { g, m, p:g.p }; };

test('crouch: C on the keyboard, LT on a controller', () => {
  assert.deepEqual(DEFAULT_KEYS.Crouch,['C','LT']); const i=new Input(() => DEFAULT_KEYS); i.pad=() => null; i.press('Left Ctrl'); assert.ok(!i.read().crouch); i.press('C'); assert.ok(i.read().crouch); });
test('crouch: one press goes down and slows the player, the next one stands up again, and holding it does nothing more', () => {
  const { g, p }=behind(12); run(g,40,() => go(Math.PI,{ forward:1 })); assert.ok(Math.abs(speed(p)-5)<.05); run(g,30,() => go(0,{ forward:1, ...C })); assert.ok(p.crouching); assert.ok(Math.abs(speed(p)-5*N.pace)<.05);
  run(g,20,() => go(Math.PI,{ forward:1, side:1 })); assert.ok(p.crouching); assert.ok(Math.abs(speed(p)-5*N.pace)<.05,'no faster diagonally'); run(g,1,() => go(0,C)); assert.ok(!p.crouching); });
test('crouch: attacking, blocking, dodging, jumping, a new sprint, a hit and the shotgun end it, a sprint already on does not', () => {
  for (const o of [{ attack:true },{ block:true },{ dash:true },{ roll:true },{ jump:true },{ sprint:true, forward:1 },{ tool:1 }]) { const { g, p }=behind(12); giveItem(p,'gun'); run(g,1,() => go(0,C)); assert.ok(p.crouching); run(g,5,() => go(0)); run(g,6,() => go(0,o)); assert.ok(!p.crouching,JSON.stringify(o)); }
  const { g, p }=behind(12); run(g,20,() => go(Math.PI,{ forward:1, sprint:true })); run(g,1,() => go(0,{ forward:1, sprint:true, ...C })); run(g,20,() => go(0,{ forward:1, sprint:true })); assert.ok(p.crouching&&!p.sprinting);
  g.set(p,'hit',{ hitClip:'hitL', hitDuration:.3 }); run(g,2,() => go(0)); assert.ok(!p.crouching); });
test('crouch: a press during a roll counts once the roll is over', () => { const { g, p }=behind(12); run(g,2,() => go(0,{ roll:true })); run(g,30,() => go(0)); assert.equal(p.state,'roll'); run(g,1,() => go(0,C)); run(g,25,() => go(0)); assert.ok(p.crouching); });
test('footsteps: a mob hears them within five metres behind him, waits, then turns and sees the player', () => {
  const { g, m, p }=behind(6.2); let heard=-1, turned=-1, saw=-1; for (let i=0;i<240&&saw<0;i++) { g.tick([go(0,{ forward:heard<0?1:0 })]); if (heard<0&&m.heardTime>=0) { heard=i; assert.ok(Math.abs(Math.hypot(p.x-m.x,p.z-m.z)-E.near)<.12); } if (turned<0&&Math.abs(m.facing)>.01) turned=i; if (g.after(5)) saw=i; }
  assert.ok(heard>=0); assert.ok(Math.abs((turned-heard)/60-E.wait)<.05,`turned after ${(turned-heard)/60}`); assert.ok(saw-turned>20&&saw-turned<60,`saw after ${(saw-heard)/60}`); assert.equal(kinds(g,'heard').length,1); assert.equal(m.heardTime,-1); });
test('footsteps: nobody hears someone who crouches, stands still, or is further away', () => {
  let { g, m, p }=behind(3.2); run(g,1,() => go(0,C)); run(g,90,() => go(0,{ forward:1 })); assert.ok(Math.hypot(p.x-m.x,p.z-m.z)<1); assert.ok(m.heardTime<0&&!g.after(5));
  ({ g, m }=behind(1.2)); run(g,120,() => go(0)); assert.ok(m.heardTime<0&&!g.after(5));
  ({ g, m }=behind(5.6)); run(g,120,i => go(0,{ side:i%40<20?1:-1 })); assert.ok(m.heardTime<0&&!g.after(5)); });
test('footsteps: dashes, rolls and landings are heard too', () => { for (const o of [{ dash:true },{ roll:true },{ jump:true }]) { const { g, m }=behind(1.7); let heard=false; run(g,70,i => { heard||=m.heardTime>=0; return go(0,i<2?o:{}); }); assert.ok(heard,JSON.stringify(o)); } });
test('footsteps: whoever runs up from behind still has time for a backstab, and whoever hides is forgotten', () => {
  let { g, m, p }=behind(4); run(g,60,() => go(0,{ forward:Math.hypot(p.x-m.x,p.z-m.z)>1.4?1:0, attack:Math.hypot(p.x-m.x,p.z-m.z)<1.7 })); assert.ok(kinds(g,'swing').some(e => e.move==='critical'));
  ({ g, m, p }=behind(1.8)); run(g,8,() => go(Math.PI,{ forward:1 })); assert.ok(m.heardTime>=0); put(p,57,20); run(g,320,() => go(0)); assert.equal(m.heardTime,-1); assert.equal(m.mood,'home'); assert.ok(Math.abs(Math.atan2(Math.sin(m.facing-m.lookAngle),Math.cos(m.facing-m.lookAngle)))<.05); });
test('footsteps: a friend is heard as well, and crouching survives a copy of the state', () => {
  const g=game({ players:2 }), m=g.state.fighters[5]; put(m,57,37); m.facing=m.lookAngle=0; const q=g.state.fighters[seat(1)]; put(q,57,35.4); g.tick([go(0),go(Math.PI/2,C)]); assert.ok(q.crouching); for (let i=0;i<20;i++) g.tick([go(0),go(0)]); assert.ok(m.heardTime<0); g.tick([go(0),go(0,C)]); for (let i=0;i<8;i++) g.tick([go(0),go(Math.PI/2,{ forward:1 })]); assert.ok(m.heardTime>=0); const was=m.heardTime, s=copyState(g.state); g.state=s; g.tick([go(0),go(0)]); assert.ok(g.state.fighters[5].heardTime>was); });
