import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons, pack, WEAPON_IDS } from '../js/sim.js';
import { IslandSim, ISLAND } from '../js/island.js';
import { STATS } from '../js/levels.js';
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const TOP=14, SCOUTMASTER=13, game=(god, opts={}) => { const g=new IslandSim({ seed:4, god, ...opts }); g.begin([0]); return g; }, still=pack({ loose:true });
const put=(g, x, z) => Object.assign(g.p,{ x, z, lx:x, lz:z });
// The player d metres in front of mob i, who has noticed them. The others are out of the way.
const facing=(g, i, d) => { const m=g.s.f[i]; if (i===TOP) g.p.top=true; put(g,m.x+Math.sin(m.face)*d,m.z+Math.cos(m.face)*d); g.p.face=m.face+Math.PI; for (let n=1;n<=TOP;n++) if (n!==i&&n!==TOP) Object.assign(g.s.f[n],{ state:'dead', health:0, t:9 }); g.wake(i-1); g.p.foe=g.p.mark=i; g.events.length=0; return m; };
const mine=(g, ...kinds) => g.events.filter(e => e.by===0&&kinds.includes(e.kind));
const struck=g => mine(g,'hit','block');

test('island, God mode: nobody on the way hurts, moves or stops the player, blocked or not', () => {
  for (const i of [1,10,11,12,SCOUTMASTER,TOP]) for (const block of [false,true]) { const g=game(true,{ level:'hard' }); facing(g,i,1.9); const kind=g.name(i); let near=0;
    for (let n=0;n<1500;n++) { const { x, z }=g.p; g.tick([pack({ block:block&&n%60<50, foe:i })]); assert.equal(g.p.health,100,kind); assert.equal(g.p.posture,0,kind); assert.equal(g.p.state,'free',kind); assert.equal(g.p.slide,0); near=Math.max(near,Math.hypot(g.p.x-x,g.p.z-z)); }
    assert.ok(struck(g).length>2,`${kind} hit only ${struck(g).length} times`); assert.ok(mine(g,'hit').every(e => e.god&&e.damage===0)); assert.equal(mine(g,'grab').length,0); assert.equal(g.s.phase,'fight'); assert.ok(near<.2,`${kind} moved the player ${near} m`); } });
test('island, God mode: the Scoutmaster grasps at nothing, and lets go of someone he holds when it is switched on', () => {
  const hug=(god, during) => { const g=game(god), m=facing(g,SCOUTMASTER,1.8); g.judge(SCOUTMASTER).begins(m,g.p,'grab'); let held=0; for (let n=0;n<200;n++) { g.tick([still]); if (g.p.state==='held') { held++; during?.(g); } } return [held,g]; };
  assert.ok(hug(false)[0]>20); assert.ok(hug(false)[1].p.health<100); assert.equal(hug(true)[0],0);
  const [,g]=hug(false,g => { g.opts.god=true; }); assert.equal(g.p.health,100); for (let n=0;n<200;n++) g.tick([still]); assert.equal(g.p.state,'free'); });
test('island, God mode: a blow in the middle of an attack or a drink does not stop it', () => {
  for (const god of [false,true]) { const g=game(god), m=facing(g,TOP,2.2), J=g.judge(TOP), at=J.kit.M.swat.hits[0].at; J.begins(m,g.p,'swat'); for (let n=0;n<90;n++) g.tick([pack({ attack:m.t>at-.15, foe:TOP })]); assert.ok(struck(g).length); assert.equal(m.health<m.most,god,'attack');
    const h=game(god), b=facing(h,TOP,2.2), K=h.judge(TOP); h.p.health=30; K.begins(b,h.p,'swat'); for (let n=0;n<130;n++) h.tick([pack({ rematch:b.t>at-.3, foe:TOP })]); assert.ok(struck(h).length); assert.equal(h.p.pots,god?2:3); if (god) assert.equal(h.p.health,80); } });
test('island, God mode: everything does double damage, also on top of levels, and costs posture what it always does', () => {
  const blow=(god, w, i, move, up=0) => { const g=game(god), p=g.p; p.w=w; p.upDamage=up; p.force=1+up*STATS[2].gives; return g.judge(i).blow(p,move); };
  for (const w of WEAPON_IDS) for (const i of [1,10,SCOUTMASTER,TOP]) for (const move of ['slash1','thrust','jumpAttack','critical','throw','punchR','shotgun']) for (const up of [0,3]) { const a=blow(false,w,i,move,up), b=blow(true,w,i,move,up); assert.equal(b.damage,2*a.damage,`${w} ${move}`); assert.equal(b.posture,a.posture); }
  // and it arrives: the first attack, and the shotgun
  const lost=(god, shot) => { const g=game(god), m=facing(g,TOP,2.2), was=m.health; m.wait=1e9; if (shot) Object.assign(g.p,{ gun:true, ready:0 }); for (let n=0;n<70;n++) g.tick([pack({ attack:!shot&&n<4, map:shot&&n<4?1:0, foe:TOP })]); return was-m.health; };
  for (const shot of [false,true]) { assert.ok(lost(false,shot)>0); assert.equal(lost(true,shot),2*lost(false,shot)); } assert.equal(lost(false,true),ISLAND.gun.damage); });
test('island, God mode: never with friends, also when they have left, and the end knows that it was on', () => {
  const g=new IslandSim({ seed:4, god:true, players:2 }); g.begin([0,0]); assert.equal(g.god,false); g.tick([still,null]); assert.equal(g.god,false); assert.equal(g.helped,false);
  const h=game(false); h.tick([still]); assert.equal(h.helped,false); h.opts.god=true; h.tick([still]); h.opts.god=false; h.tick([still]); assert.equal(h.helped,true); h.begin([0]); assert.equal(h.helped,false); });
