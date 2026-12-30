// The one list of what is in the game: arenas, levels, enemies, bosses, weapons, tools and items, by name. Something new needs its own files, a card (or a line on its map's card) and, for a new card, one line here. The menus, the fights, the network and the tests all go by this list.
// This file and the cards hold only words and numbers, so they can be read before the menu opens. The rules, looks and land behind them are fetched when a fight needs them: need() below. They add themselves to registry.js.
//
// A card (js/<map>-card.js) has a level, its arenas, and the enemies and bosses who come from there. Each part is optional.
// level. id: also how an invite to it begins. tier: how far into a Run it is, see TIERS in numbers.js; 0 is not part of a Run. page, friends: its pages in the menu. arena: whose floor the boss's arena has. start, at: where one begins. ride: what takes one to the boss, or, with walks, the last thing on the way to him. others: how many enemies there are besides him.
//   goal: what there is to do on the way. after: the same once the boss is beaten, in a level that goes on then. finds: what can be found there, see GETS in lands.js. gets: the same for what only this level has, as 'what|and what about it'. empty: what the Inventory says while there is no special attack yet; a level without one leaves it out.
//   top: what is heard in the boss's arena (its own name and crowd, as for an arena, if the arena's sound isn't meant). What is heard on the way is in js/<name>-sound.js. rules, world: its rules, and how it is drawn.
// arenas. floor: its room, for the rules. arena is how far one can go from the middle, spawn how far from it the two start, walls: how many sides a cage has. picture: in img/. across: metres, for the menu. crowd: its sound: seconds: how long the loop is, people: somebody cheers there, voice: whose cheers, if not the birds'. Its model is data/<id>.json.
//   place: where in the menu. Fights keep the arena as its number in ARENAS, so a new one goes to the end.
// enemies. the: his name in a sentence. who: what the practice menu says. weapon: what he holds, for the log. bot: he fights with buttons, like a player, through the AI. basic: he has three blows, a block, a parry and nothing else. full, lacks, adds: see mobs.js.
// bosses. place: where in the menu. her: she. calm: no second phase. parry, tips, shock: see bosses.js.
import first from './first-card.js';
import isle from './isle-card.js';
import canyon from './canyon-card.js';
import kingdom from './kingdom-card.js';
import castle from './castle-card.js';

export const CARDS=[first,isle,canyon,kingdom,castle];
const placed=(a, b) => a.place-b.place;
export const LEVELS=CARDS.flatMap(c => c.level||[]), ARENAS=CARDS.flatMap(c => c.arenas||[]).sort(placed), ENEMIES=CARDS.flatMap(c => c.enemies||[]), CHIEFS=CARDS.flatMap(c => c.bosses||[]).sort(placed);
export const arenaNo=id => ARENAS.findIndex(a => a.id===id);

// The players' weapons. line: what the menu says. Their numbers: data/weapon-stats.json; their clips: moves.js; their models: data/weapons.json. How many the buttons have room for: MOST in sim.js.
export const WEAPONS=[
  { id:'quillblade', line:'Fast and even. The best one to start with.' },
  { id:'broadwing', line:'Great axe. Slow, and crushes a block.' },
  { id:'longbill', line:'Long spear. Strikes from furthest away.' } ];
// What a player can learn or carry besides the weapon. key: its button in input.js. field: the player's field for having it. The rules are in island.js (ISLAND) and shotgun.js.
export const TOOLS=[{ id:'spin', name:'Spin attack', key:'Spin', field:'spin' },{ id:'gun', name:'Shotgun', key:'Shotgun', field:'gun' }];
export const ITEMS=[{ id:'pot', name:'Healing pot', key:'Heal', field:'pots' }];

// ---------- what a Run draws its maps from ----------
// The levels of each tier, by id. See drawn in run.js.
export const poolOf=tier => LEVELS.filter(l => l.tier===tier).map(l => l.id);

// ---------- fetching ----------
const by=(list, id) => list.find(x => x.id===id), asked=new Map(), here=new Set();
// Fetches a file once. A failure is forgotten, so that it can be tried again.
const fetched=f => { if (!asked.has(f)) asked.set(f,f().then(() => { here.add(f); },e => { asked.delete(f); throw e; })); return asked.get(f); };
// Everything that a fight needs, as the functions that fetch it. what: { level, enemy, boss }, each an id. drawn: with how it looks; the tests of the rules leave that out.
export function filesOf({ level, enemy, boss }, drawn=true) {
  const L=by(LEVELS,level), who=[by(ENEMIES,enemy),by(CHIEFS,boss)], cast=drawn&&L?L.cast.map(id => by(ENEMIES,id)||by(CHIEFS,id)):[];
  return [...new Set([L?.rules,drawn&&L?.world,...who.flatMap(w => w?[w.rules,drawn&&w.look]:[]),...cast.map(w => w.look)].filter(Boolean))]; }
export const has=(what, drawn) => filesOf(what,drawn).every(f => here.has(f));
export const need=(what, drawn) => Promise.all(filesOf(what,drawn).map(fetched));
// All rules at once, for tests and tools.
export const needAll=(drawn=false) => Promise.all([...LEVELS.map(l => ({ level:l.id })),...ENEMIES.map(e => ({ enemy:e.id })),...CHIEFS.map(b => ({ boss:b.id }))].map(w => need(w,drawn)));
