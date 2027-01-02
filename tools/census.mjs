// The census of weapon handling and hits: every rule, every character, worst first. Step 2c-1 of the plan Clarence approved on 31 Dec 2026. It reads and measures; nothing in the game changes.
//   npm run census                       every table            node tools/census.mjs orcaxe troll   only these
//   node tools/census.mjs --limits       the counts, in the form test/census.test.mjs holds them
// Each table counts, per character, the attacks that miss one rule. test/census.test.mjs holds today's counts as limits: they may only go down, and whoever isn't listed has 0.
// The numbers of the rules are ours, taken from the report "Natural weapon handling"; Clarence sets them by eye when they are switched on (step 2c-3).
import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { hands } from './hands.mjs'; import { heavy } from './heavy.mjs'; import { BIG, unfair } from './floor.mjs';

const both=(o, pick) => ['r','l'].map(s => o[s]&&!o.free.includes(s)?pick(o[s]):null).filter(v => v!=null);
// Each rule of the hands: what it says, the value of a row, and whether that value misses. worst: the lower, or the higher, value comes first.
export const HANDS={
  neck:  { says:'a weapon hand comes nearer to the neck than 0.40 arm lengths', of:o => Math.min(9,...both(o,h => h.neck)), misses:v => v<.40, worst:1 },
  bent:  { says:'the arm is still bent as the blow lands (under 75% stretched)', of:o => Math.max(-9,...both(o,h => h.ext)), misses:v => v>0&&v<.75, worst:1 },
  locked:{ says:'the arm is locked straight as the blow lands (over 97%)', of:o => Math.max(-9,...both(o,h => h.ext)), misses:v => v>.972, worst:-1 },
  elbow: { says:'an elbow stands above the shoulder while its hand is below it (by over 0.10 arm lengths)', of:o => Math.max(-9,...both(o,h => h.elbow)), misses:v => v>.10, worst:-1 },
  body:  { says:'a fist, a forearm or the weapon goes through the own trunk or head (over 0.05 arm lengths)', of:o => Math.max(o.body.fist,o.body.fore,o.body.trunk,o.body.head), misses:v => v>.05, worst:-1 },
  swing: { says:'an elbow spins round the arm faster than 1,200 degrees a second', of:o => o.body.swing, misses:v => v>1200, worst:-1 },
  past:  { says:'at the end of a chop the weapon points on past the arms (over 20 degrees)', of:o => o.past??-99, misses:v => v>20, worst:-1 },
  wrist: { says:'the weapon folds back against the forearm (under 60 degrees)', of:o => Math.min(999,...both(o,h => h.wrist)), misses:v => v<60, worst:1 } };

// The edge is measured in real fights, by tools/edge.mjs.
const edges=only => JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL('edge.mjs',import.meta.url)),'--json',...only],{ encoding:'utf8', maxBuffer:1<<26 }));

// { rule: [{ who, move, value }] }, only what misses, worst first.
export async function census(only=[]) {
  const out={}, rows=await hands(only);
  for (const [rule,R] of Object.entries(HANDS)) out[rule]=rows.map(o => ({ who:o.who, move:o.move, value:R.of(o) })).filter(o => R.misses(o.value)).sort((a,b) => (a.value-b.value)*R.worst);
  out.edge=edges(only).filter(o => !o.passes).map(o => ({ who:o.who, move:o.move, value:1-o.bad }));
  out.heavy=(await heavy(only)).filter(o => o.miss.length).map(o => ({ who:o.who, move:o.move, value:o.miss.length, what:o.miss.join(' ') })).sort((a,b) => b.value-a.value);
  return out;
}
// { rule: { who: how many } }
export const counts=found => Object.fromEntries(Object.entries(found).map(([rule,list]) => { const c={}; for (const o of list) c[o.who]=(c[o.who]||0)+1; return [rule,c]; }));

const SAYS={ ...Object.fromEntries(Object.entries(HANDS).map(([k,v]) => [k,v.says])), edge:'lands with the edge or point less than 9 times in 10 (value: how often)', heavy:'misses a target of the heavy weapon guide, see tools/heavy.mjs (value: how many)' };
if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const args=process.argv.slice(2), only=args.filter(a => !a.startsWith('--')), found=await census(only);
  if (args.includes('--limits')) console.log(Object.entries(counts(found)).map(([rule,c]) => `  ${rule}:${JSON.stringify(c).replace(/"(\w+)":/g,'$1:')},`).join('\n'));
  else {
    for (const [rule,list] of Object.entries(found)) { console.log(`\n== ${rule}: ${SAYS[rule]}. ${list.length} attacks.`); for (const o of list) console.log(`  ${o.who.padEnd(12)} ${o.move.padEnd(14)} ${(+o.value).toFixed(2)}${o.what?'  '+o.what:''}`); }
    console.log('\n== floor: hits where nothing of the weapon is seen, square metres (test/fair.test.mjs holds the limits)');
    const floor=BIG.filter(B => !only.length||only.includes(B.kit.id)).flatMap(B => Object.entries(unfair(B)).filter(([,v]) => v[0]>0).map(([move,v]) => ({ who:B.kit.id, move, value:v[0] }))).sort((a,b) => b.value-a.value);
    for (const o of floor) console.log(`  ${o.who.padEnd(12)} ${o.move.padEnd(14)} ${o.value.toFixed(1)}`); if (!floor.length) console.log('  none');
  }
}
