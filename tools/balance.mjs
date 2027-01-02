// A rough balance check that costs no AI tokens: two scripted players fight every mob and boss many times, and a table says how it went.
//   node tools/balance.mjs            every mob and boss, 20 fights each per player
//   node tools/balance.mjs 50 sumo    50 fights each, only the Sumo (names as in js/engines/mobs.js or the boss's name)
//   add --json                      the same table as data, for tools/balance-night.mjs
// The players are simple on purpose, so the numbers compare enemies with each other; they don't say how a person does.
//   Masher: walks in and keeps attacking.   Guard: blocks every blow he can, rolls away from those that flash, red or yellow, and attacks in the gaps.
// Read it like this: an enemy the Masher beats nearly always is a pushover; one the Guard hardly ever beats is a wall. Flags mark both.
const here=f => new URL('../'+f,import.meta.url);
const { loadWeapons, packInput, packBotInput, NO_INPUT, WEAPON_STATS, WEAPON_IDS, TICK_SECONDS }=await import(here('js/rules/sim.js')); loadWeapons();
await (await import(here('js/definitions/catalog.js'))).fetchAllScripts();
const { MOBS }=await import(here('js/engines/mobs.js')), { BOSSES }=await import(here('js/engines/bosses.js')), { Bot, BOT_PRESETS }=await import(here('js/rules/bot.js'));
const seeded=s => () => ((s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0)>>>0)/4294967296;
const json=process.argv.includes('--json'), args=process.argv.slice(2).filter(a => a!=='--json'), N=+args.find(a => /^\d+$/.test(a))||20, only=args.filter(a => !/^\d+$/.test(a)).map(a => a.toLowerCase()), LIMIT=120; // seconds a fight may take
const PLAYERS={
  Masher:(sim, i) => ({ attack:i%12<4, forward:1 }),
  Guard:(sim, i) => { const [me,foe]=sim.state.fighters, dx=foe.x-me.x, dz=foe.z-me.z, far=Math.hypot(dx,dz), swings=foe.state==='attack', m=swings&&WEAPON_STATS[foe.weapon].M[foe.move], red=m&&(m.red||m.yellow);
    if (red&&far<5) return { roll:i%20===0, forward:-1 }; if (swings&&far<4) return { block:true }; return { attack:i%12<4, forward:far>1.6?1:0 }; } };
function fight(make, play, weapon, seed) {
  const { sim, think }=make(seed); let i=0;
  for (;i<LIMIT/TICK_SECONDS;i++) { const a=packInput({ weapon, ...play(sim,i) }); think?sim.tick(a,NO_INPUT,() => packBotInput(packInput(think.step(sim,sim.state.fighters[1])))):sim.tick(a,NO_INPUT);
    const [me,foe]=sim.state.fighters; if (me.health<=0||foe.health<=0||sim.state.phase==='end'||sim.state.phase==='over') break; }
  const [me,foe]=sim.state.fighters; return { won:foe.health<=0&&me.health>0, time:i*TICK_SECONDS, left:Math.max(0,me.health) };
}
const enemies=[
  ...MOBS.slice(1).map(m => ({ id:m.id, name:m.name, make:seed => { const sim=new m.Sim({ practice:true, mob:m.id, seed }); sim.begin([0,0],0); return { sim, think:m.bot?new Bot(m.bot({ ...BOT_PRESETS.normal, mode:'full', attackChoice:'any', hold:false }),seeded(seed)):null }; } })),
  ...BOSSES.map(b => ({ id:b.kit.id, name:b.name, make:seed => ({ sim:new b.Sim({ players:1, seed }), think:null }) })) ].filter(e => !only.length||only.includes(e.id)||only.includes(e.name.toLowerCase()));
const rows=[['Enemy','Masher wins','Guard wins','Guard: seconds','Guard: health left','Flag']];
for (const e of enemies) { const res={};
  for (const [who,play] of Object.entries(PLAYERS)) { const all=[]; for (let n=0;n<N;n++) all.push(fight(e.make,play,0,n*31+7)); const won=all.filter(r => r.won); res[who]={ rate:won.length/N, time:won.length?won.reduce((s,r) => s+r.time,0)/won.length:0, left:won.length?won.reduce((s,r) => s+r.left,0)/won.length:0 }; }
  const pct=r => Math.round(r*100)+'%', boss=BOSSES.some(b => b.kit.id===e.id), flag=boss?'':res.Masher.rate>.9?'pushover':res.Masher.rate<.1&&res.Guard.rate<.1?'wall':''; // bosses are meant to beat players this simple
  rows.push([e.name,pct(res.Masher.rate),pct(res.Guard.rate),res.Guard.time?res.Guard.time.toFixed(0):'-',res.Guard.time?res.Guard.left.toFixed(0):'-',flag]); }
if (json) { console.log(JSON.stringify({ fights:N, rows })); process.exit(); }
const wide=rows[0].map((_,c) => Math.max(...rows.map(r => String(r[c]).length)));
console.log(`${N} fights each with the ${WEAPON_IDS[0]}, up to ${LIMIT} s\n`+rows.map(r => r.map((v,c) => String(v).padEnd(wide[c])).join('  ')).join('\n'));
