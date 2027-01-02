// Which system every script belongs to, and which systems it may use. test/boundaries.test.mjs holds the code to it. node tools/layers.mjs lists every import that goes the wrong way.
// The names are the folders the scripts will move to; until then they all stand in js/. A name that ends in * means every script that begins with it. The first line that fits counts.
import fs from 'node:fs';
const PLACES={
  definitions:'numbers weapons weapon-classes attack-types moves items levels registry catalog body pose blades jump-spots version ends handling',
  rules:'sim push backstab landing edges sight aim grabs wards effects tools bot brawl run chests drills',
  engines:'boss blocks boss-gun gift island lands mobs bosses barrier-lines',
  'engines/areas':'area area-land area-props area-kinds area-level area-check area-tower town-land',
  drawing:'view lens arena crowd motion geom boss-view effects-view item-view chest-view portal bonk barrier-view sight-view flash-view gleam shock flask shotgun level-map area-world crack',
  sound:'audio music level-sound', online:'net session log', app:'main ui level-menu input stock tutorial inspect',
  'content/duel':'first-card',
  'content/isle':'isle-card island-map island-places island-objects island-barriers island-world island-sound',
  'content/isle/scout':'scout scout-moves scout-model scout-look', 'content/isle/depraved':'depraved*', 'content/isle/sergeant':'sergeant*', 'content/isle/scoutmaster':'scoutmaster*', 'content/isle/big-toast':'boss-moves boss-model toast-look',
  'content/canyon':'canyon* orc-props fortress-props',
  'content/canyon/orcs':'orcmob*', 'content/canyon/troll':'troll* hunter-moves', 'content/canyon/bullhorn':'bullhorn*', 'content/canyon/chieftain':'chieftain*', 'content/canyon/big-chop':'orc orc-moves orc-model orc-look orc-axe',
  'content/kingdom':'kingdom* castle-build town-props town-build town-world',
  'content/kingdom/throne':'throne* king-model king-view', 'content/kingdom/knight':'knight*', 'content/kingdom/wizard':'wizard*', 'content/kingdom/grand-wizard':'grandwizard*', 'content/kingdom/mounted':'mounted*', 'content/kingdom/brightmane':'paladin*',
  'content/castle':'castle-card castle samurai-map samurai-places samurai-objects samurai-barriers samurai-world samurai-sound',
  'content/castle/peasant':'peasant*', 'content/castle/samurai':'samurai samurai-moves samurai-model samurai-look samurai-armor', 'content/castle/archer':'archer*', 'content/castle/hatamoto':'hatamoto*', 'content/castle/sumo':'sumo*', 'content/castle/witch':'witch*', 'content/castle/shogun':'shogun*' };
// What each system may use besides itself. Drawing may read the rules and their numbers, and never changes the fight.
export const MAY={ definitions:[], rules:['definitions'], engines:['definitions','rules'], drawing:['definitions','rules','engines'], sound:['definitions'],
  content:['definitions','rules','engines','drawing','sound'], online:['definitions','rules','engines'], app:['definitions','rules','engines','content','drawing','sound','online'] };
// The catalog has to know which maps there are, so it alone may import their cards.
const fine=(from, to) => from==='catalog'&&to.endsWith('-card');
const js=new URL('../js/',import.meta.url), fits=(name, list) => list.split(' ').some(p => p.endsWith('*')?name.startsWith(p.slice(0,-1)):p===name);
export const SCRIPTS=fs.readdirSync(js).filter(f => f.endsWith('.js')).map(f => f.slice(0,-3)).sort();
export const placesOf=name => Object.keys(PLACES).filter(k => fits(name,PLACES[k])), placeOf=name => placesOf(name)[0];
// wrong: imports of a system that the script's own may not use. across: from one map's things to another's. Only imports at the top count: what is fetched later goes through the cards.
export function crossings() { const wrong=[], across=[];
  for (const from of SCRIPTS) for (const to of new Set([...fs.readFileSync(new URL(from+'.js',js),'utf8').matchAll(/(?:from|import)\s*'\.\/([\w-]+)\.js'/g)].map(m => m[1]))) {
    const [a,mapA]=placeOf(from).split('/'), [b,mapB]=placeOf(to).split('/'), line=`${from} uses ${to} (${a} > ${b})`;
    if (a!==b) { if (!MAY[a].includes(b)&&!fine(from,to)) wrong.push(line); } else if (a==='content'&&mapA!==mapB) across.push(`${from} uses ${to} (${mapA} > ${mapB})`); }
  return { wrong, across }; }
if (import.meta.url===`file://${process.argv[1]}`) { const { wrong, across }=crossings(); console.log(`${wrong.length} the wrong way:\n  ${wrong.join('\n  ')}\n${across.length} from one map to another:\n  ${across.join('\n  ')}`); }
