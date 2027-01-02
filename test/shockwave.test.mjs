// The shockwave every boss sends out when his second phase begins.
import test from 'node:test'; import assert from 'node:assert/strict';
import { loadWeapons, packInput, copyState, NO_INPUT, FIGHT_RULES } from '../js/rules/sim.js';
import { BIG_TOAST, SHOCKWAVE, shockwaveDistance, shockwaveFlash } from '../js/engines/boss.js';
import { BOSSES } from '../js/engines/bosses.js';
import { PLAYABLE_LEVELS } from '../js/engines/boss-levels.js';
import { drillsOf } from '../js/rules/drills.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();
const S=BIG_TOAST.shock, idle=n => Array(n).fill(NO_INPUT);
// A boss who has just dropped to half his health, with players at these distances round him.
const angry=(B, far, opts={}) => { const n=far.length, g=new B.Sim({ seed:5, players:n, ...opts }); while (g.s.phase==='count') g.tick(idle(n)); const b=g.s.f[1]; b.x=b.z=0; b.wait=1e9; b.health=b.most/2; g.team.forEach((p,k) => { const a=k*2*Math.PI/n; p.x=Math.sin(a)*far[k]; p.z=Math.cos(a)*far[k]; p.vx=p.vz=0; }); g.events.length=0; return g; };
const rage=(g, press=() => NO_INPUT) => { const b=g.s.f[1], n=g.opts.players; let i=0; do { b.wait=1e9; g.tick(Array.from({ length:n },(_,k) => press(k,b,g))); } while ((b.state==='ignite'||i<3)&&i++<600); return g; };
const waves=g => g.events.filter(e => e.kind==='hit'&&e.move===SHOCKWAVE), away=p => Math.hypot(p.x,p.z);
for (const B of BOSSES.filter(B => B.kit.spec.hot)) { // the mini-boss has one phase (hot:0), so no rage and no shockwave
  test(`${B.name}: his rage throws the player back and hurts them, once, when it bursts`, () => {
    const g=angry(B,[3]), [p,b]=g.s.f; let at=-1; rage(g,() => { if (at<0&&p.health<FIGHT_RULES.health) at=b.t; return NO_INPUT; }); assert.equal(waves(g).length,1); assert.equal(p.health,FIGHT_RULES.health-S.damage); assert.ok(p.posture>0);
    assert.ok(away(p)>5.5&&away(p)<8,'thrown to '+away(p)); const burst=B.kit.clips.ignite.burst; assert.ok(at>=burst&&at<burst+.25,at+' after '+burst); assert.equal(g.events.filter(e => e.kind==='shock').length,1); });
  test(`${B.name}: blocking, parrying and jumping don't help, but rolling through it or being far away does`, () => {
    const burst=B.kit.clips.ignite.burst, hit=(d, press) => waves(rage(angry(B,[d]),press)).length;
    assert.equal(hit(3,() => packInput({ block:true })),1); assert.equal(hit(3,(k,b) => packInput({ block:b.state==='ignite'&&b.t>burst-.02 })),1); assert.equal(hit(3,(k,b) => packInput({ jump:b.state==='ignite'&&b.t>burst-.15 })),1);
    assert.equal(hit(3,(k,b) => packInput({ roll:b.state==='ignite'&&b.t>burst-.05, forward:1 })),0); assert.equal(hit(S.reach+1.2,() => NO_INPUT),0); });
  test(`${B.name}: in God mode it does nothing, and everyone it reaches is hit when there are more`, () => {
    const god=rage(angry(B,[3],{ god:true })); assert.equal(waves(god).length,1); assert.equal(god.s.f[0].health,FIGHT_RULES.health); assert.ok(away(god.s.f[0])<3.6);
    const g=rage(angry(B,[2.5,4,5.5,S.reach+1.2])); assert.deepEqual(waves(g).map(e => e.who).sort(),[0,2,3]); });
  test(`${B.name}: it also comes when the player chose an attack of the second phase, and full posture can't stop it`, () => {
    const g=angry(B,[3]), b=g.s.f[1]; b.posture=b.brim-1; g.tick(NO_INPUT); while (b.state!=='ignite') g.tick(NO_INPUT); g.resolve(0,'slash1'); assert.equal(b.state,'ignite'); rage(g); assert.equal(waves(g).length,1);
    const only=drillsOf(B.kit).find(o => o.hot); if (only) { const h=angry(B,[3],{ only:only.id }), q=h.s.f[1]; q.health=q.most; rage(h); assert.equal(waves(h).length,1,only.id); } });
}
test('his weapon flashes red before it, and the wave is only there in his rage', () => { const g=angry(BOSSES[0],[3]), b=g.s.f[1], burst=BOSSES[0].kit.clips.ignite.burst; assert.equal(shockwaveDistance(b,burst+.1),-1); assert.equal(shockwaveFlash(b,burst-.3),0); while (b.state!=='ignite') g.tick(NO_INPUT); assert.ok(shockwaveFlash(b,burst-.3)>.9); assert.equal(shockwaveFlash(b,burst+.1),0); assert.equal(shockwaveDistance(b,burst-.1),-1); assert.ok(shockwaveDistance(b,burst+.1)>2); });
test('a fight with it plays back exactly', () => { const g=angry(BOSSES[2],[3]), s=copyState(g.s), a=rage(g); const h=angry(BOSSES[2],[3]); h.s=s; const c=rage(h); assert.deepEqual(a.s,c.s); });
test('it can be the last blow', () => {
  const g=angry(BOSSES[0],[3]), [p]=g.s.f; p.health=S.damage; rage(g); assert.equal(p.state,'dead'); assert.equal(g.s.winner,1); });
for (const L of Object.values(PLAYABLE_LEVELS)) test(`${L.name}: the boss at the end of the level does it too, on everyone he reaches`, () => {
  for (const [n,god] of [[1,false],[1,true],[3,false]]) { const g=new L.Sim({ seed:4, level:'easy', players:n, ...(god?{ god }:{}) }); g.begin(Array(n).fill(0),L.map); while (g.s.phase==='count') g.tick(idle(n));
    for (const i of g.crew) g.s.f[i].top=true; const top=g.giant, b=g.s.f[top]; let k=0; for (const i of g.crew) { const p=g.s.f[i], a=1.2*k++; Object.assign(p,{ x:b.x-Math.cos(a)*3, z:b.z+Math.sin(a)*3, lx:b.x-Math.cos(a)*3, lz:b.z+Math.sin(a)*3, top:true, fresh:false }); } g.wake(top-1); b.health=b.most/2; g.events.length=0; const hp=g.crew.map(i => g.s.f[i].health);
    for (let i=0;i<60*4&&!(b.hot&&b.state!=='ignite');i++) { b.wait=1e9; g.tick(idle(n)); } const w=g.events.filter(e => e.kind==='hit'&&e.move===SHOCKWAVE); assert.equal(w.length,n,`${n} players, god ${god}`); g.crew.forEach((i,j) => { const p=g.s.f[i], d=Math.hypot(p.x-b.x,p.z-b.z); assert.ok(god?p.health===hp[j]&&d<3.7:p.health<hp[j]&&d>5,`${n} ${god} ${p.health} ${d}`); }); } });
