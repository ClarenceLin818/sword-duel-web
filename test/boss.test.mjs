import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadWeapons, pack, NEUTRAL, ARMS, WEAPON_IDS, RULES, UNPARRYABLE, SPECIAL, warning } from '../js/sim.js';
import { BossSim, BOSS, erupted } from '../js/boss.js';
import { BOSS_MOVES as M, BOSS_CLIPS, bossPose, bossStretch, bossSticks } from '../js/boss-moves.js';
import { Recorder, replay, write, read } from '../js/log.js';
loadWeapons(JSON.parse(fs.readFileSync(new URL('../data/weapon-stats.json',import.meta.url))));
const calm=(opts) => { const g=new BossSim({ seed:5, ...opts }); while (g.s.phase==='count') g.tick(NEUTRAL,NEUTRAL); g.s.f[1].wait=1e9; g.events.length=0; return g; };
const face=(d, angle=0, opts) => { const g=calm(opts), [a,b]=g.s.f; b.x=b.z=b.face=0; a.x=Math.sin(angle)*d; a.z=Math.cos(angle)*d; return g; };
// The boss does one move; press(t, g) gives the player's buttons at t seconds into it.
const against=(g, k, press=() => ({})) => { const [a,b]=g.s.f; g.begins(b,a,k); for (let i=0;i<M[k].total*60+2&&(b.state==='attack'||g.s.freeze>0);i++) g.tick(pack(press(b.t,g)),NEUTRAL); return g; };
const mine=(g,kind) => g.events.filter(e => e.by===0&&e.kind===kind), first=k => M[k].hits[0].at;

test('three times the health and double the posture of a player', () => { const [a,b]=calm().s.f; assert.equal(b.health,3*a.health); assert.equal(new BossSim().full(b),2*RULES.posture); });
test('every move and clip keeps his hands within reach and his sticks out of the floor', () => { for (const [k,m] of [...Object.entries(M),...Object.entries(BOSS_CLIPS)]) for (let t=0;t<=m.total;t+=1/60) { const q=bossPose(m,t); assert.ok(bossStretch(q)<.02,k+' '+t); for (const s of Object.values(bossSticks(q))) assert.ok(s[1][1]>.1,k+' floor '+t); } });
test('every attack from the front hits at close range and further out; the turning one hits behind him', () => { for (const k in M) { const at=k.startsWith('behind')?Math.PI:0; for (const d of [1.7,2.6,3.6]) assert.ok(mine(against(face(d,at),k),'hit').length,`${k} at ${d}`); } });
test('the spin hits everything around him and nobody outside its reach', () => { for (let i=0;i<12;i++) for (const d of [1.6,3,4.4]) assert.ok(mine(against(face(d,i*Math.PI/6),'spin'),'hit').length,`${i*30} degrees, ${d}`); assert.equal(mine(against(face(8.8,Math.PI),'spin'),'hit').length,0); });
test('his normal attacks can be parried, which costs him posture and makes the first attack back land', () => {
  for (const w of WEAPON_IDS) for (const k of ['swat','smash','poke','clap','drum']) for (const d of [2,3.6]) { let lands=9; against(face(d),k,(t,g) => { if (lands===9&&mine(g,'hit').length) lands=t; return {}; }); const g=face(d); g.s.f[0].w=w; g.opts.practice=false; let done=0; const p=(t,g) => { const hit=mine(g,'parry').length; if (hit) return { attack:done++<4 }; return { block:t>lands-.12&&t<lands+.1 }; };
    against(g,k,p); for (let i=0;i<70;i++) g.tick(pack(p(9,g)),NEUTRAL); const parry=mine(g,'parry'); assert.equal(parry.length,1,`${w} ${k} ${d}`); assert.equal(parry[0].posture,BOSS.parried); assert.ok(g.events.some(e => e.kind==='hit'&&e.by===1),`no hit back: ${w} ${k} ${d}`); } });
test('the leap and the spin can only be blocked, and warn first', () => { for (const k of ['flop','spin']) { assert.ok(UNPARRYABLE.includes(k)); const g=against(face(3),k,t => ({ block:t>first(k)-.12 })); assert.equal(mine(g,'parry').length,0); assert.ok(mine(g,'block').length); const f={ state:'attack', w:'sticks', move:k, t:0 }; assert.ok(warning(f,first(k)-SPECIAL.unparryable.flash.before+.1)>.9); } });
test('a roll gets through the leap, and so does a jump', () => { for (const b of ['roll','jump']) { const g=against(face(3),'flop',t => ({ [b]:t>first('flop')-(b==='roll'?.15:.40)&&t<first('flop')-.05 })); assert.equal(mine(g,'hit').length,0,b); } });
test('hits do not stop him, a full posture bar does, and then a critical strike lands', () => {
  for (const w of WEAPON_IDS) { const g=face(2.4); g.opts.practice=false; const [a,b]=g.s.f; a.w=w; a.face=Math.PI; for (let i=0;i<60;i++) g.tick(pack({ attack:i<4 }),NEUTRAL); assert.equal(b.health,BOSS.health-ARMS[w].M.slash1.damage); assert.equal(b.state,'free');
    b.posture=BOSS.posture-1; for (let i=0;i<60&&b.state!=='stagger';i++) g.tick(pack({ attack:i<4 }),NEUTRAL); assert.equal(b.state,'stagger'); const was=b.health; for (let i=0;i<30;i++) g.tick(NEUTRAL,NEUTRAL); for (let i=0;i<130;i++) g.tick(pack({ attack:i>30&&i<34 }),NEUTRAL); assert.equal(was-b.health,ARMS[w].M.critical.damage,w); assert.equal(b.posture,0); } });
test('at half his health the marshmallows catch fire, once', () => { const g=calm(); g.s.f[1].health=150; for (let i=0;i<300;i++) g.tick(NEUTRAL,NEUTRAL); assert.equal(g.events.filter(e => e.kind==='ignite').length,1); assert.ok(g.s.f[1].hot); });
test('one win ends the fight, for either side', () => { for (const i of [0,1]) { const g=calm(); g.s.f[1-i].health=0; g.set(g.s.f[1-i],'dead'); for (let k=0;k<300;k++) g.tick(NEUTRAL,NEUTRAL); assert.equal(g.s.phase,'over'); assert.equal(g.s.last,i); } });
test('a long fight stays in the arena, keeps the two apart, and its log plays back exactly', () => {
  const g=new BossSim({ seed:42 }), log=new Recorder(g,[0,0],BOSS.map,42); g.begin([0,0]); let r=7; const rnd=() => (r=r*16807%2147483647)/2147483647; let p={}; const used=new Set();
  for (let i=0;i<60*90;i++) { if (i%20===0) p={ forward:rnd()*2-.6, side:rnd()*2-1, attack:rnd()<.4, block:rnd()<.4, roll:rnd()<.15, jump:rnd()<.1, dash:rnd()<.1 }; g.s.f[0].health=Math.max(g.s.f[0].health,60); g.s.f[1].health=Math.max(g.s.f[1].health,120); const a=pack(p); if (g.s.f[1].state==='attack') used.add(g.s.f[1].move);
    g.tick(a,NEUTRAL); const [x,b]=g.s.f; for (const f of [x,b]) assert.ok(Math.hypot(f.x,f.z)<=12.01&&Number.isFinite(f.x+f.z+f.face)); }
  assert.ok(used.size>=7,[...used].join());
  const h=new BossSim({ seed:42 }), l2=new Recorder(h,[0,0],BOSS.map,42); h.begin([0,0]); for (let i=0;i<1500;i++) { const a=pack({ forward:1, attack:i%40<4, roll:i%200===0 }); h.tick(a,NEUTRAL); l2.tick(a,NEUTRAL,[]); }
  const back=replay(read(write(l2.done(null),18)),() => {}); assert.deepEqual(back.s,h.s); });
test('the spin and the turning swing do their full damage up close too', () => { for (const [k,at] of [['spin',0],['behind',Math.PI]]) for (const d of [1.6,2.2,3.4]) for (const h of mine(against(face(d,at),k),'hit')) { assert.equal(h.damage,M[k].damage,k+d); assert.equal(h.shaft,false); } });
test('the campfires erupt when he throws his sticks up, and die down when he is beaten', () => { const g=calm(), b=g.s.f[1], up=BOSS_CLIPS.ignite.burst; assert.equal(erupted(b)[0],0); b.health=150; while (b.state!=='ignite') g.tick(NEUTRAL,NEUTRAL); assert.equal(erupted(b)[0],0); while (b.t<up) g.tick(NEUTRAL,NEUTRAL); assert.equal(erupted(b)[0],1); assert.ok(erupted(b)[1]<.1); for (let i=0;i<300;i++) g.tick(NEUTRAL,NEUTRAL); assert.equal(erupted(b)[0],1); g.set(b,'dead'); assert.equal(erupted(b)[0],0); });
test('in his second half every attack runs faster, still lands and can still be answered', () => {
  const time=(k,hot,answer=() => ({})) => { const g=face(3,k.startsWith('behind')?(k==='behind'?1:-1)*2.4:0), b=g.s.f[1]; b.hot=hot; b.wait=99; g.begins(b,g.s.f[0],k); const from=g.s.now; for (let i=0;i<400&&b.state==='attack';i++) g.tick(pack(answer(b)),NEUTRAL); return { g, t:g.s.now-from }; };
  for (const k in M) { const slow=time(k,false), fast=time(k,true); assert.ok(Math.abs(slow.t/fast.t-BOSS.haste)<.05,k+slow.t/fast.t); assert.equal(mine(fast.g,'hit').length,mine(slow.g,'hit').length,k); }
  const p=time('swat',true,b => ({ block:b.t>first('swat')-.10*BOSS.haste })); assert.ok(mine(p.g,'parry').length+mine(p.g,'block').length); assert.equal(mine(p.g,'hit').length,0); });
