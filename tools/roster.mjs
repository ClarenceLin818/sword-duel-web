// Prints every weapon, mob and boss with its health, posture and damage, side by side, read from the game's own code.
// To look numbers up or compare them: node tools/roster.mjs
// The numbers themselves live where the last column says.
import { SCRIPTS, pathOf, textOf } from './scripts.mjs';
const here=f => new URL('../'+f,import.meta.url);
const { loadWeapons, WEAPON_STATS, FIGHT_RULES, WEAPON_IDS, COMBO_ATTACKS }=await import(here('js/rules/sim.js')); loadWeapons();
await (await import(here('js/definitions/catalog.js'))).fetchAllScripts();
const { WEAPON_CLASSES, WEAPON_VARIANTS, TEMPO_BY_TYPE, moveTimesFor, comboOf, weaponSpeedOf }=await import(here('js/definitions/weapon-classes.js')), { ENEMY_NUMBERS }=await import(here('js/definitions/numbers.js'));
const { ATTACK_TYPES }=await import(here('js/definitions/attack-types.js')), { MOBS }=await import(here('js/engines/mobs.js')), { BOSSES }=await import(here('js/engines/bosses.js'));
const n=v => v==null?'':typeof v==='number'?String(Math.round(v*100)/100):String(v);
const moves=M => Object.entries(M).filter(([,m]) => (m.damage??0)>0||m.hits?.some(h => h.damage>0)).map(([k,m]) => `${k} ${n(m.damage||Math.max(...m.hits.map(h => h.damage||0)))}`).join(', ');
const KEYS={ boss:'toast', paladin:'bright', orc:'chop' }, where=(id, m) => `${KEYS[id]||id} in js/definitions/numbers.js; rules in ${fileOf(m)||'js/engines/boss.js'}`; // a boss's name in numbers.js, where it differs from his kit's
const classOf=S => S.name==='Armed'?Object.getPrototypeOf(S).name:S.name; // a boss's class is wrapped by boss-gun.js
const fileOf=m => { const hit=SCRIPTS.find(f => textOf(f).includes(`export class ${classOf(m.Sim)} `)); return hit?pathOf(hit):''; };
export function roster() {
  const out=['# Roster: every number that decides a fight','',
    'The numbers live where the last column says.','',
    `A player has ${FIGHT_RULES.health} health and ${FIGHT_RULES.posture} posture. A blocked hit costs ${FIGHT_RULES.blockCost}x the posture below, a clean hit ${FIGHT_RULES.hitCost}x. Parry window ${FIGHT_RULES.parryWindow} s.`,'',
    '## Weapons','','| Weapon | Damage of slash 1, 2, 3, thrust | Posture cost | Time to hit (s) | Where |','| --- | --- | --- | --- | --- |'];
  for (const id of WEAPON_IDS) { const a=WEAPON_STATS[id], row=k => COMBO_ATTACKS.map(m => n(a.M[m]?.[k])).join(' / '); out.push(`| ${id} | ${row('damage')} | ${row('posture')} | ${row('hit')} | js/definitions/weapons.js |`); }
  // who carries what, see js/definitions/weapon-classes.js. own: a move with a shape of its own, in the class's time
  const users=WEAPON_IDS.map(v => ({ v, name:'Players', has:k => !!WEAPON_STATS[v].M[k] }));
  for (const m of [...MOBS.slice(1),...BOSSES]) { const S=m.kit?null:new m.Sim({ practice:true, mob:m.id }).spec, v=(m.kit||S).variant; if (!v||users.some(u => u.name===m.name&&u.v===v)) continue;
    users.push({ v, name:m.name, who:m.kit?.by||ENEMY_NUMBERS[m.kit?.id||m.id], has:m.kit?k => Object.values(m.kit.M).some(q => q.shares===k):k => comboOf(v).includes(k) }); } // his charged attack, if he has one, is his own
  out.push('','## Weapon classes','','Who carries which weapon, and when its basic blows land, in seconds from their start. The blows, their rhythm, side and sound are the class’s; a weapon only makes all of them faster or slower. Change them in js/definitions/weapon-classes.js, never for one enemy.');
  out.push('',`How fast enemies use a weapon beside a player, by role: ${Object.entries(TEMPO_BY_TYPE).map(([r,t]) => `${r} ${n(t)}`).join(', ')}.`);
  for (const [c,C] of Object.entries(WEAPON_CLASSES)) { const list=Object.keys(C.moves); out.push('',`### ${C.name}`,'',`| Who | Weapon | Speed | ${list.map(k => C.moves[k].name).join(' | ')} | A shape of its own |`,`| --- | --- | --- |${list.map(() => ' --- |').join('')} --- |`);
    for (const u of users.filter(u => WEAPON_VARIANTS[u.v].of===c)) { const V=WEAPON_VARIANTS[u.v]; out.push(`| ${u.name} | ${V.name} | ${n(weaponSpeedOf(u.v,u.who))} | ${list.map(k => u.has(k)?n(moveTimesFor(u.v,k,u.who).hit):'').join(' | ')} | ${Object.values(V.own||{}).join(', ')} |`); } }
  out.push('','## Mobs','','| Mob | Health | Posture | Attacks and damage | Where |','| --- | --- | --- | --- | --- |');
  for (const m of MOBS.slice(1)) { const sim=new m.Sim({ practice:true, mob:m.id }), f=sim.state.fighters[1], spec=sim.spec||{};
    const hits=m.kit?moves(m.kit.M):(spec.damage||[]).map((d,i) => `blow ${i+1} ${n(d)}`).join(', ');
    out.push(`| ${m.name} | ${n(f.maxHealth??f.health)} | ${n(f.maxPosture??spec.posture)} | ${hits} | ${where(m.id,m)} |`); }
  out.push('','## Bosses','','Health and posture against 1 / 2 / 3 / 4 players.','','| Boss | Health | Posture | Second phase from | Attacks and damage | Where |','| --- | --- | --- | --- | --- | --- |');
  for (const b of BOSSES) { const per=[1,2,3,4].map(p => new b.Sim({ players:p }).state.fighters[1]);
    out.push(`| ${b.name} | ${per.map(f => n(f.maxHealth)).join(' / ')} | ${per.map(f => n(f.maxPosture)).join(' / ')} | ${b.kit.spec.hot?n(b.kit.spec.hot*100)+'% health':'none'} | ${moves(b.kit.M)} | ${where(b.kit.id,b)} |`); }
  // who has attacks of which type, see js/definitions/attack-types.js
  const all=[...MOBS.slice(1),...BOSSES.filter(b => !MOBS.some(m => m.kit===b.kit))], of=m => { const M=WEAPON_STATS[new m.Sim({ practice:true }).state.fighters[1].weapon].M, by={}; for (const k in M) if (k!=='punch') (by[M[k].kind]??=[]).push(k+(M[k].red?'!':M[k].yellow?'*':'')); return by; }, has=all.map(of), types=Object.keys(ATTACK_TYPES).filter(t => has.some(h => h[t]));
  out.push('','## Types of attack','','! flashes red: neither a block nor a parry helps. * flashes yellow: a parry helps, a block doesn’t.','',`| Enemy | ${types.join(' | ')} |`,`| --- |${types.map(() => ' --- |').join('')}`); all.forEach((m,i) => out.push(`| ${m.name} | ${types.map(t => (has[i][t]||[]).join(', ')).join(' | ')} |`));
  return out.join('\n')+'\n';
}
if (process.argv[1]&&import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) console.log(roster());
