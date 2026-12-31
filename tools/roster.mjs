// Writes docs/ROSTER.md: every weapon, mob and boss with its health, posture and damage, side by side, read from the game's own code.
// Run it after changing any of those numbers: node tools/roster.mjs   (a test checks that the file is up to date)
// The numbers themselves live where the last column says. This file is only the view of them: never edit it by hand.
import fs from 'node:fs';
const here=f => new URL('../'+f,import.meta.url), read=f => fs.readFileSync(here(f),'utf8');
const { loadWeapons, ARMS, RULES, WEAPON_IDS, ATTACKS }=await import(here('js/sim.js')); loadWeapons();
await (await import(here('js/catalog.js'))).needAll();
const { CLASSES, VARIANTS, TEMPO, beat, blowsWith }=await import(here('js/weapon-classes.js')), { NUMBERS }=await import(here('js/numbers.js'));
const { ATTACK_TYPES }=await import(here('js/attack-types.js')), { MOBS }=await import(here('js/mobs.js')), { BOSSES }=await import(here('js/bosses.js'));
const n=v => v==null?'':typeof v==='number'?String(Math.round(v*100)/100):String(v);
const moves=M => Object.entries(M).filter(([,m]) => (m.damage??0)>0||m.hits?.some(h => h.damage>0)).map(([k,m]) => `${k} ${n(m.damage||Math.max(...m.hits.map(h => h.damage||0)))}`).join(', ');
const KEYS={ boss:'toast', paladin:'bright', orc:'chop' }, where=(id, m) => `${KEYS[id]||id} in js/numbers.js; rules in ${fileOf(m)||'js/boss.js'}`; // a boss's name in numbers.js, where it differs from his kit's
const classOf=S => S.name==='Armed'?Object.getPrototypeOf(S).name:S.name; // a boss's class is wrapped by boss-gun.js
const fileOf=m => { const hit=fs.readdirSync(here('js/')).find(f => read('js/'+f).includes(`export class ${classOf(m.Sim)} `)); return hit?'js/'+hit:''; };
export function roster() {
  const out=['# Roster: every number that decides a fight','',
    'Made by `node tools/roster.mjs` from the game\'s code. Do not edit by hand: change the number where the last column says, then run the tool again.','',
    `A player has ${RULES.health} health and ${RULES.posture} posture. A blocked hit costs ${RULES.blockCost}x the posture below, a clean hit ${RULES.hitCost}x. Parry window ${RULES.parryWindow} s.`,'',
    '## Weapons','','| Weapon | Damage of slash 1, 2, 3, thrust | Posture cost | Time to hit (s) | Where |','| --- | --- | --- | --- | --- |'];
  for (const id of WEAPON_IDS) { const a=ARMS[id], row=k => ATTACKS.map(m => n(a.M[m]?.[k])).join(' / '); out.push(`| ${id} | ${row('damage')} | ${row('posture')} | ${row('hit')} | js/weapons.js |`); }
  // who carries what, see js/weapon-classes.js. own: a move with a shape of its own, in the class's time
  const users=WEAPON_IDS.map(v => ({ v, name:'Players', has:k => !!ARMS[v].M[k] }));
  for (const m of [...MOBS.slice(1),...BOSSES]) { const S=m.kit?null:new m.Sim({ practice:true, mob:m.id }).spec, v=(m.kit||S).variant; if (!v||users.some(u => u.name===m.name&&u.v===v)) continue;
    users.push({ v, name:m.name, role:m.kit?.role||NUMBERS[m.kit?.id||m.id].type, has:m.kit?k => Object.values(m.kit.M).some(q => q.shares===k):k => blowsWith(v).includes(k) }); } // his charged attack, if he has one, is his own
  out.push('','## Weapon classes','','Who carries which weapon, and when its basic blows land, in seconds from their start. The blows, their rhythm, side and sound are the class’s; a weapon only makes all of them faster or slower. Change them in js/weapon-classes.js, never for one enemy.');
  out.push('',`How fast enemies use a weapon beside a player, by role: ${Object.entries(TEMPO).map(([r,t]) => `${r} ${n(t)}`).join(', ')}.`);
  for (const [c,C] of Object.entries(CLASSES)) { const list=Object.keys(C.moves); out.push('',`### ${C.name}`,'',`| Who | Weapon | Speed | ${list.map(k => C.moves[k].name).join(' | ')} | A shape of its own |`,`| --- | --- | --- |${list.map(() => ' --- |').join('')} --- |`);
    for (const u of users.filter(u => VARIANTS[u.v].of===c)) { const V=VARIANTS[u.v]; out.push(`| ${u.name} | ${V.name} | ${n(V.speed*(u.role?TEMPO[u.role]:1))} | ${list.map(k => u.has(k)?n(beat(u.v,k,u.role).hit):'').join(' | ')} | ${Object.values(V.own||{}).join(', ')} |`); } }
  out.push('','## Mobs','','| Mob | Health | Posture | Attacks and damage | Where |','| --- | --- | --- | --- | --- |');
  for (const m of MOBS.slice(1)) { const sim=new m.Sim({ practice:true, mob:m.id }), f=sim.s.f[1], spec=sim.spec||{};
    const hits=m.kit?moves(m.kit.M):(spec.damage||[]).map((d,i) => `blow ${i+1} ${n(d)}`).join(', ');
    out.push(`| ${m.name} | ${n(f.most??f.health)} | ${n(f.brim??spec.posture)} | ${hits} | ${where(m.id,m)} |`); }
  out.push('','## Bosses','','Health and posture against 1 / 2 / 3 / 4 players.','','| Boss | Health | Posture | Second phase from | Attacks and damage | Where |','| --- | --- | --- | --- | --- | --- |');
  for (const b of BOSSES) { const per=[1,2,3,4].map(p => new b.Sim({ players:p }).s.f[1]);
    out.push(`| ${b.name} | ${per.map(f => n(f.most)).join(' / ')} | ${per.map(f => n(f.brim)).join(' / ')} | ${b.kit.spec.hot?n(b.kit.spec.hot*100)+'% health':'none'} | ${moves(b.kit.M)} | ${where(b.kit.id,b)} |`); }
  // who has attacks of which type, see js/attack-types.js
  const all=[...MOBS.slice(1),...BOSSES.filter(b => !MOBS.some(m => m.kit===b.kit))], of=m => { const M=ARMS[new m.Sim({ practice:true }).s.f[1].w].M, by={}; for (const k in M) if (k!=='punch') (by[M[k].kind]??=[]).push(k+(M[k].red?'!':M[k].yellow?'*':'')); return by; }, has=all.map(of), types=Object.keys(ATTACK_TYPES).filter(t => has.some(h => h[t]));
  out.push('','## Types of attack','','What each type has in common: docs/MOB_RULES.md. ! flashes red: neither a block nor a parry helps. * flashes yellow: a parry helps, a block doesn’t.','',`| Enemy | ${types.join(' | ')} |`,`| --- |${types.map(() => ' --- |').join('')}`); all.forEach((m,i) => out.push(`| ${m.name} | ${types.map(t => (has[i][t]||[]).join(', ')).join(' | ')} |`));
  return out.join('\n')+'\n';
}
if (process.argv[1]&&import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) { fs.mkdirSync(here('docs/'),{ recursive:true }); fs.writeFileSync(here('docs/ROSTER.md'),roster()); console.log('docs/ROSTER.md written'); }
