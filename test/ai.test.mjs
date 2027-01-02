// The AI against charged attacks, which flash yellow: a parry stops them and a block doesn't.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Sim, WEAPON_STATS, loadWeapons, WEAPON_IDS, CHARGES } from '../js/rules/sim.js'; import { Bot, BOT_PRESETS } from '../js/rules/bot.js';
import { fetchAllScripts } from '../js/definitions/catalog.js'; await fetchAllScripts();
loadWeapons();
const chance=seed => () => (seed=(seed*16807)%2147483647)/2147483647, none={ attack:false, block:false, forward:0, side:0 };
// Fighter 0 holds the attack button again and again from 2.5 m away. What happens to its charged attacks?
const charged=(set, w='quillblade', foe='quillblade') => { const c={ n:0, hit:0, block:0, parry:0, swing:0, dodge:0, press:0 };
  for (let seed=1; seed<=12; seed++) { const d=new Sim({ endless:true }), bot=new Bot({ ...set, pause:99 },chance(seed*7919)); d.state.phase='fight'; const [a,b]=d.state.fighters; a.weapon=foe; b.weapon=w; a.x=-1.25; b.x=1.25; let n=0, was=false;
    while (d.state.fightTime<12) { d.state.fighters.forEach(f => f.sprintHeld=false); const o=bot.step(d,b), go=a.state==='free'?d.dist()<3&&Math.floor(d.state.fightTime*2)%2===0:a.state==='attack'&&a.stateTime<.3; d.step([{ ...none, attack:go, forward:d.dist()>2.6?1:0 },{ soft:false, ...o }]); if (o.block&&!was) c.press++; was=o.block;
      for (; n<d.events.length; n++) { const e=d.events[n]; if (d.state.fightTime>11) continue; if (e.kind==='charge'&&e.by===0&&d.state.fightTime<10) c.n++; if (e.by===1&&CHARGES.includes(e.move)&&e.kind in c) c[e.kind]++; if (e.by===1&&['dash','roll','jump'].includes(e.kind)) c.dodge++; } } }
  assert.ok(c.n>20,`only ${c.n} charged attacks`); return c; };
test('the AI dodges or parries charged attacks and never blocks one, more often the better it is', () => { const [e,n,h]=['easy','normal','hard'].map(l => { let hit=0, all=0, parry=0; for (const foe of WEAPON_IDS) { const c=charged(BOT_PRESETS[l],'quillblade',foe); assert.equal(c.block,0); parry+=c.parry; hit+=c.hit; all+=c.n; } if (l!=='easy') assert.ok(parry>all*.15,`${l}: ${parry} of ${all} parried`); return hit/all; });
  assert.ok(h<.15&&h<n&&n<e&&e<.5,`hit by ${[e,n,h].map(x => Math.round(100*x)+'%').join(', ')}`); });
test('"Block only" is hit by charged attacks, and "Parry only" parries them', () => { for (const mode of ['block','parry']) { const c=charged({ ...BOT_PRESETS.hard, parry:1, mode }); assert.equal(c.dodge,0,mode); assert.ok(c.press>0,mode); assert.ok(c[mode==='block'?'hit':'parry']>=.9*c.n,`${mode}: ${c.hit} hit, ${c.parry} parried of ${c.n}`); } });
test('with the chance to dodge at 0 the AI never rolls, dashes or jumps away from them', () => assert.equal(charged({ ...BOT_PRESETS.hard, dodge:0, dash:0, jump:0 }).dodge,0));
// Fighter 0 parries the AI's first attack and answers with a charged one.
test('after it was parried, the AI dodges or parries a charged attack', () => { let hit=0, n=0; for (const foe of WEAPON_IDS) for (let seed=1; seed<=20; seed++) { const d=new Sim({ endless:true }), bot=new Bot({ ...BOT_PRESETS.hard, pause:99 },chance(seed*104729)); d.state.phase='fight'; const [a,b]=d.state.fighters; a.weapon=foe; a.x=-.95; b.x=.95; d.start(b,'slash1'); let parried=0, k=0, res='';
    while (d.state.fightTime<4&&!res) { const o=bot.step(d,b); d.step([{ ...none, block:!parried&&b.stateTime>.32, attack:!!parried&&d.state.fightTime-parried>.02&&d.state.fightTime-parried<.5 },{ soft:false, ...o }]); for (; k<d.events.length; k++) { const e=d.events[k]; if (e.kind==='parry'&&e.by===0) parried=d.state.fightTime; if (e.move==='thrust'&&(e.kind==='hit'&&e.by===1||e.kind==='parry'&&e.by===1||e.kind==='miss'&&e.by===0)) res=e.kind; } }
    assert.ok(parried&&res); n++; if (res==='hit') hit++; }
  assert.ok(hit/n<.25,`hit by ${hit} of ${n}`); });
