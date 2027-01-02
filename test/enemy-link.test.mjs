// The level engine puts methods of its own in place of some of every enemy's (js/engines/level/enemy-link.js). If one of those is renamed or removed in sim.js, boss.js or an enemy, he goes on without the level, and no error says so. These tests do.
// covers: js/engines/level/*.js js/engines/mob-abilities.js js/engines/small-enemies/*.js js/content/**/*.js js/rules/sim.js
import test from 'node:test'; import assert from 'node:assert/strict'; import { loadWeapons } from '../js/rules/sim.js'; import { fetchAllScripts } from '../js/definitions/catalog.js'; import { LEVEL_RULES, ENEMY_ROLES } from '../js/definitions/registry.js'; import { REPLACED } from '../js/engines/level/enemy-link.js'; import { SCRIPTS, textOf } from '../tools/scripts.mjs';
loadWeapons(); await fetchAllScripts();
const { instead, around, giants, some, lobbers }=REPLACED;
// What a level replaces besides, by the level and the enemy. named: how the witch calls what she throws; the engine's emit asks for it.
const MORE={ castle:{ witch:['most','named','anyone'] } }, NEW=['named'];
// Who has to have the methods that not everybody has. An enemy who loses his would not be linked any more.
const SOME=['archer','chieftain','grandwizard','troll','witch','wizard'], LOBBERS=['archer','chieftain','grandwizard','troll','wizard'];
// Whose own method never runs in a level, because the engine answers instead. Each of these is known to be all right:
// path, guide: their ways in an arena without walls. floor: 0 in an arena. stops: the edge of an arena. team: the players of a boss fight. emit: who is meant in a boss fight with friends, and what a thrown thing is called, which the engine asks for with named.
const SILENT={ path:['mounted','sumo'], guide:['mounted'], floor:SOME, stops:SOME, emit:['archer','chieftain','grandwizard','troll','witch','wizard'] };
const chain=judge => { const all=[]; for (let p=Object.getPrototypeOf(judge);p!==Object.prototype;p=Object.getPrototypeOf(p)) all.push(p); return all; };
const replacedIn=judge => Object.getOwnPropertyNames(judge).filter(name => { const d=Object.getOwnPropertyDescriptor(judge,name); return d.get||typeof d.value==='function'; });
const links=Object.entries(LEVEL_RULES).flatMap(([level,road]) => { const sim=new road.Sim({ seed:1 }); return sim.J.map((judge,i) => ({ level, kind:sim.land.MOBS[i].kind, judge, chain:chain(judge) })); });
const kinds=list => [...new Set(list.map(l => l.kind))].sort();

test('enemy link: what the engine replaces in every enemy of every level is what its list says', () => { assert.deepEqual(new Set(links.map(l => l.level)).size,4);
  for (const { level, kind, judge } of links) { const want=[...instead,...around,...(ENEMY_ROLES[kind]?.bot?[]:giants),...(SOME.includes(kind)?some:[]),...(LOBBERS.includes(kind)?lobbers:[]),...(MORE[level]?.[kind]||[])]; assert.deepEqual(replacedIn(judge).sort(),want.sort(),`${kind} in ${level}`); } });
test('enemy link: every method the engine replaces is still there in the enemy himself', () => { const gone=[];
  for (const { level, kind, judge, chain } of links) for (const name of replacedIn(judge)) if (!['path','guide','team',...NEW].includes(name)&&!chain.some(p => Object.hasOwn(p,name))) gone.push(`${kind} in ${level} has no ${name} any more`);
  assert.deepEqual(gone,[]); for (const name of ['path','guide','team']) assert.ok(links.some(l => l.chain.some(p => Object.hasOwn(p,name))),`nobody has ${name} any more`); });
test('enemy link: every method the engine replaces is still asked for somewhere', () => { const texts=SCRIPTS.filter(f => f!=='enemy-link'&&f!=='castle').map(textOf).join('\n');
  for (const name of [...Object.values(REPLACED).flat(),...MORE.castle.witch]) assert.match(name==='named'?textOf('enemy-link'):texts,new RegExp(`\\.${name}\\b`),name); });
test('enemy link: an enemy has no method of his own that a level would silence, but for the known ones', () => { for (const name of [...instead,...some]) { const own=links.filter(l => l.chain.slice(0,l.chain.findIndex(p => ['BossSim','SmallEnemySim','Sim'].includes(p.constructor.name)&&Object.hasOwn(p,'constructor'))).some(p => Object.hasOwn(p,name))); assert.deepEqual(kinds(own),(SILENT[name]||[]).slice().sort(),name); } });
