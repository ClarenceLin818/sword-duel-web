// The fight log. A duel is decided completely by its buttons, so it is enough to keep those: playing them again gives every
// hit, block and miss exactly as it happened. It keeps no names, invite codes or internet addresses.
import { seat } from './boss.js';
import { BOSSES, bossNo } from './bosses.js';
import { BrawlSim } from './brawl.js';
import { MOBS, mobOf } from './mobs.js';
import { Sim, TICK, WEAPON_IDS, MAP_IDS, thought, roundNumber } from './sim.js';

export class Recorder { // a practice fight, or one against a boss: boss is his seed and who his id. In practice the opponent is kept as mob, his id in mobs.js, with a seed too if he decides for himself. only is the one attack a boss repeats, kept as god is, with its id. t holds what the AI pressed, once for each half tick it was asked
  constructor(sim, weapons, map, boss, who='toast') { this.sim=sim; this.log={ mode:'practice', you:0, start:{ weapons, map, practice:!!sim.opts.practice, ...(sim.opts.mob?{ mob:sim.opts.mob, ...(boss!=null?{ seed:boss }:{}) }:boss!=null?{ boss, who }:{}) }, endless:[], god:[], only:[], a:[], b:[], t:[] }; }
  // endless and god can be switched during a fight, so each is kept as [from which tick, on or off].
  tick(a, b, said) { const L=this.log; for (const k of ['endless','god']) { const on=!!this.sim.opts[k]; if (!L[k].length?on||k==='endless':L[k].at(-1)[1]!==on) L[k].push([L.a.length,on]); } const only=this.sim.opts.only||''; if (only!==(L.only.at(-1)?.[1]??'')) L.only.push([L.a.length,only]); L.a.push(a); L.b.push(b); L.t.push(said); }
  done(opponent) { return { ...this.log, opponent }; }
}
// An online duel, up to the last tick both players' buttons are known for.
export function logOnline(s, start) {
  if (!s) return null; const n=Math.min(s.known??s.theirs.length,s.inputs[s.me].length,s.sim.s.tick), [a,b,...more]=s.inputs.map(q => q.slice(0,n)); // null where someone had left
  return { mode:'online', you:s.me, start:{ ...start, practice:false }, endless:[], a, b, ...(more.length?{ more }:{}), t:null,
    online:{ ping:Math.round(s.rtt), delay:s.delay, lateInputsReplayed:s.stats.rollbacks, deepestReplayTicks:s.stats.deepest, hostCorrections:s.stats.repairs, stalls:s.stats.stalls } };
}
// Plays a log again. each(sim, events) is called after every tick.
export function replay(log, each) {
  const S=log.start, sim=S.boss!=null?new BOSSES[bossNo(S.who)].Sim({ seed:S.boss, players:S.players||(S.pair?2:1) }):S.sides?new BrawlSim({ sides:S.sides, team:S.team }):new (S.mob?mobOf(S.mob).Sim:Sim)({ practice:S.practice, ...(S.mob?{ mob:S.mob }:{}), ...(S.seed!=null?{ seed:S.seed }:{}) }); sim.begin(S.weapons,S.map); let k=0, g=0, o=0; const god=log.god||[], only=log.only||[];
  for (let i=0;i<log.a.length;i++) { while (k<log.endless.length&&log.endless[k][0]<=i) sim.opts.endless=log.endless[k++][1]; while (g<god.length&&god[g][0]<=i) sim.opts.god=god[g++][1]; while (o<only.length&&only[o][0]<=i) sim.opts.only=only[o++][1];
    const said=log.t?[...log.t[i]]:null; sim.tick(log.more||S.sides?[log.a[i],log.b[i],...(log.more||[]).map(p => p[i])]:log.a[i],log.b[i],said?() => thought(said.shift()):undefined); each(sim,sim.events.splice(0)); }
  return sim;
}

const NAMES={ slash1:'attack 1', slash2:'attack 2', slash3:'attack 3', slash4:'attack 4', slash5:'attack 5', thrust:'the charged attack', charge2:'the charged attack', charge3:'the charged attack', sprintAttack:'the sprint attack', dashAttack:'the dash attack', rollAttack:'the roll attack', jumpAttack:'the jump attack', critical:'the critical strike', shotgun:'the shotgun', spinAttack:'the spin attack', shockwave:'the shockwave', throw:'the throw', punchR:'a punch', punchL:'a punch' }, TO=['forwards','forwards and right','right','back and right','back','back and left','left','forwards and left'];
const m=x => x.toFixed(2)+' m', sec=x => x.toFixed(2)+' s', own=n => n==='You'?'Your':n+'’s', verb=(n,v) => n==='You'?v:v==='miss'?'misses':v==='parry'?'parries':v==='dash'?'dashes':v+'s';
// The attacks of those who have their own are named in their kits, as far as those are loaded.
export const attackName=k => { if (NAMES[k]) return NAMES[k]; const of=[...BOSSES,...MOBS].find(b => b.kit?.M[k]); return of&&'the '+of.kit.M[k].name.toLowerCase(); };
// One event in words, or '' for those not worth a line. who(i) names a fighter.
export function describe(e, who) {
  const D=who(e.by), A=who(e.vs??(e.who==null?1-e.by:e.by===1?e.who:1)), mv=attackName(e.move), half=e.shaft?', shaft only, so half':'', press=!(e.window>0&&e.pressed>e.window)?'':` Pressed ${sec(e.pressed)} before the hit; a parry needs ${sec(e.window)} or less.`;
  switch (e.kind) {
    case 'hit': return e.god?`${A} ${verb(A,'land')} ${mv} from ${m(e.dist)}: nothing happens, because God mode is on.`:`${A} ${verb(A,'land')} ${mv}${e.back?', from behind,':''} from ${m(e.dist)}: ${e.damage} damage${e.posture?` and ${e.posture} posture`:''}${half}${e.steady?', but the attack goes on':''}.${e.guard?' Blocking doesn’t help against an attack that flashes red.':''}`;
    case 'block': return `${D} ${verb(D,'block')} ${mv}: ${e.posture} posture${half}.${press}`;
    case 'poisoned': return `${D} ${D==='You'?'are':'is'} poisoned.`; case 'ail': return `The poison takes ${e.damage} health from ${D==='You'?'you':D}.`;
    case 'burn': return `${e.move==='stream'?'The stream of lightning burns':e.move==='zap'?'The lightning still shocks':'The fire still burns'} ${D==='You'?'you':D}: ${e.damage} damage.`;
    case 'parry': return `${D} ${verb(D,'parry')} ${mv}, pressed ${sec(e.pressed)} before the hit (${sec(e.window)} allowed). ${A} ${verb(A,'take')} ${e.posture} posture.`;
    case 'break': return `${own(D)} posture breaks.`;
    case 'release': return `${D} ${verb(D,'throw')} ${D==='You'?'your':'their'} weapon.`; case 'pickup': return `${D} ${verb(D,'pick')} up ${D==='You'?'your':'their'} weapon.`;
    case 'miss': return e.move==='throw'&&!e.through?`${D} ${verb(D,'miss')} with the throw.`:e.through==='wide'?`${D} ${verb(D,'miss')} with ${mv}, aimed too far to the side.`:e.through?`${own(D)} ${mv} passes ${e.through==='jump'?'under the jump':e.through==='critical'?'by a critical strike, which nothing can touch':'through the '+e.through}.`:`${D} ${verb(D,'miss')} with ${mv}: ${m(e.dist)} away, reach ${m(e.reach)}.`;
    case 'grab': return `${A} ${verb(A,'grab')} ${D==='You'?'you':D} with ${mv}, which can’t be blocked or parried.`; case 'drop': return `${D} ${D==='You'?'are':'is'} thrown down.`;
    case 'dash': case 'roll': case 'sprint': return `${D} ${verb(D,e.kind)} ${TO[e.way]}.`; case 'jump': return `${D} ${verb(D,'jump')}.`;
    case 'ko': return e.by<0?'Both fall. The round is played again.':`${D} ${verb(D,'win')} the round.`; case 'go': return 'Fight.'; case 'shock': return 'A shockwave runs out from him.'; case 'ignite': return 'He is furious from now on, and attacks faster.'; case 'heal': return `The light gives him ${Math.round(e.amount)} health.`; case 'spoilt': return 'That was enough to stop his light.'; case 'map': return 'The map changes.';
    default: return ''; }
}
const pairs=a => { const out=[]; for (const x of a) { if (out.length&&out.at(-1)[0]===x) out.at(-1)[1]++; else out.push([x,1]); } return out; };
export const unpairs=p => p.flatMap(([x,n]) => Array(n).fill(x));
const r2=x => Math.round(x*100)/100;
// The file: readable lines first, then positions ten times a second, then the buttons to play it again from.
export function write(log, version) {
  const fight=[], samples=[], boss=BOSSES[bossNo(log.start.who)], mob=log.start.mob&&log.start.mob!=='duelist'?mobOf(log.start.mob):null, sides=log.start.sides, players=sides?.length||log.start.players||(log.start.pair?2:1), pair=!sides&&players>1, me=pair?seat(log.you):log.you, crew=['Rooster','Heron','Yellow','Purple'].slice(0,players), who=i => i===me?'You':sides?`Player ${i+1}`:log.start.boss!=null&&i===1?boss.name:log.mode==='practice'?mob?mob.name:'AI':players>2?crew[i&&i-1]:'Friend'; let n=0;
  replay(log,(sim,events) => { const s=sim.s, round=roundNumber(s); for (const e of events) { const text=(e.kind==='go'?sides?`Fight. ${s.f.map((f,i) => `${who(i)}: ${f.w}, side ${sides[i]+1}`).join('; ')}.`:`Fight. Rooster has the ${s.f[0].w}, ${pair?crew.slice(1).map((c,k) => `${c} the ${s.f[k+2].w}`).join(', '):`${mob?mob.name:'Heron'} the ${s.f[1].w}`}.`:describe(e,who))||(e.kind==='swing'?`${who(e.by)} ${verb(who(e.by),'start')} ${attackName(e.move)}.`:e.kind==='charge'?`${who(e.by)} ${verb(who(e.by),'hold')} it into the charged attack.`:''); if (text) fight.push(`Round ${round}, ${sec(s.now)}: ${text}`); }
    if (n++%6===0) samples.push([r2(n*TICK),round,s.phase,r2(sim.dist()),...s.f.flatMap(f => [f.state==='attack'?f.move:sim.guarding(f)?'guard':f.sprint&&f.state==='free'?'sprint':f.state,r2(f.t),f.health,r2(f.posture),r2(f.x),r2(f.z)])]); });
  const each=['doing','for seconds','health','posture','x','z'];
  return JSON.stringify({ about:'Sword Duel fight log, browser version', version, mode:log.mode, you:sides?`Player ${me+1}`:pair?crew[log.you]:me===0?'Rooster':'Heron', map:MAP_IDS[log.start.map], weapons:log.start.weapons.map((w,i) => i&&log.start.boss!=null&&!pair?boss.weapon:i&&mob?mob.weapon:WEAPON_IDS[w]), online:log.online, opponent:log.opponent, fight,
    samples:{ columns:['seconds','round','phase','apart',...(sides?sides.flatMap((_,i) => each.map(x => `Player ${i+1} ${x}`)):[...each.map(x => 'Rooster '+x),...each.map(x => (pair?boss.name:mob?mob.name:'Heron')+' '+x),...crew.slice(1).flatMap(c => each.map(x => c+' '+x))])], rows:samples }, replay:{ start:log.start, endless:log.endless, ...(log.god?.length?{ god:log.god }:{}), ...(log.only?.length?{ only:log.only }:{}), a:pairs(log.a), b:pairs(log.b), more:log.more?.map(pairs), t:log.t&&pairs(log.t.map(x => x.join())) } });
}
export const read=text => { const o=JSON.parse(text), r=o.replay; return { mode:o.mode, start:r.start, endless:r.endless, ...(r.god?{ god:r.god }:{}), ...(r.only?{ only:r.only }:{}), a:unpairs(r.a), b:unpairs(r.b), ...(r.more?{ more:r.more.map(unpairs) }:{}), t:r.t&&unpairs(r.t).map(x => x?x.split(',').map(Number):[]) }; };
