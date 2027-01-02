// Which systems there are, and which of them each may use. A script belongs to the system whose folder it is in: js/<system>/. In content/ every map has a folder of its own, and in it every enemy.
// test/boundaries.test.mjs holds the code to it. node tools/layers.mjs lists every import that goes the wrong way.
import { SCRIPTS, pathOf, textOf, importsOf } from './scripts.mjs';
// What each system may use besides itself. Drawing may read the rules and their numbers, and never changes the fight.
export const MAY={ definitions:[], rules:['definitions'], engines:['definitions','rules'], drawing:['definitions','rules','engines'], sound:['definitions'],
  content:['definitions','rules','engines','drawing','sound'], online:['definitions','rules','engines'], app:['definitions','rules','engines','content','drawing','sound','online'] };
// The catalog has to know which maps there are, so it alone may import their cards.
const fine=(from, to) => from==='catalog'&&to.endsWith('-card');
// The folder a script is in, without js/: 'rules', 'content/isle/scout'.
export const placeOf=name => pathOf(name).split('/').slice(1,-1).join('/');
// wrong: imports of a system that the script's own may not use. across: from one map's things to another's. Only imports at the top count: what is fetched later goes through the cards.
export function crossings() { const wrong=[], across=[];
  for (const from of SCRIPTS) for (const to of importsOf(textOf(from))) {
    const [a,mapA]=placeOf(from).split('/'), [b,mapB]=placeOf(to).split('/'), line=`${from} uses ${to} (${a} > ${b})`;
    if (a!==b) { if (!MAY[a].includes(b)&&!fine(from,to)) wrong.push(line); } else if (a==='content'&&mapA!==mapB) across.push(`${from} uses ${to} (${mapA} > ${mapB})`); }
  return { wrong, across }; }
if (import.meta.url===`file://${process.argv[1]}`) { const { wrong, across }=crossings(); console.log(`${wrong.length} the wrong way:\n  ${wrong.join('\n  ')}\n${across.length} from one map to another:\n  ${across.join('\n  ')}`); }
