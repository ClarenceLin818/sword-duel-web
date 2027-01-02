// The one list of what is in the game: arenas, levels, enemies, bosses, weapons, tools and items, by name. Something new needs its own
// files, a card (or a line on its map's card) and, for a new card, one line here. The menus, the fights, the network and the tests all go
// by this list.
// This file and the cards hold only words and numbers, so they can be read before the menu opens. The rules, looks and land behind them are
// fetched when a fight needs them: fetchScripts() below. They add themselves to registry.js.
//
// A card (<map>-card.js) has a level, its arenas, and the enemies and bosses who come from there. Each part is optional.
// level. id: also how an invite to it begins. tier: how far into a Run it is, see TIER_FACTORS in numbers.js; 0 is not part of a Run. page,
// friends: its pages in the menu. arena: whose floor the boss's arena has. start, at: where one begins. ride: what takes one to the boss,
// or, with walks, the last thing on the way to him. others: how many enemies there are besides him.
//   goal: what there is to do on the way. after: the same once the boss is beaten, in a level that goes on then. gets: the big letters for
//   what only this level has, as 'what|and what about it'; those of the items are in items.js. chests: how its chests look, see CHEST_LOOKS
//   in
//   chests.js; a level without it has the usual ones. empty: what the Inventory says while there is no special attack yet; a level without
//   one leaves it out.
//   top: what is heard in the boss's arena (its own name and crowd, as for an arena, if the arena's sound isn't meant). What is heard on
//   the way is in <name>-sound.js. rules, world: its rules, and how it is drawn.
// arenas. floor: its room, for the rules. arena is how far one can go from the middle, spawn how far from it the two start, walls: how many
// sides a cage has. picture: in img/. across: metres, for the menu. crowd: its sound: seconds: how long the loop is, people: somebody
// cheers there, voice: whose cheers, if not the birds'. Its model is in data/arenas/<id>/: scene.json, and crowd.json where people is set.
//   place: where in the menu. Fights keep the arena as its number in ARENAS, so a new one goes to the end.
// enemies. the: his name in a sentence. who: what the practice menu says. weapon: what he holds, for the log. bot: he fights with buttons,
// like a player, through the AI. basic: he has three blows, a block, a parry and nothing else. full, lacks, adds: see mobs.js.
// bosses. place: where in the menu. her: she. calm: no second phase. parry, tips, shock: see bosses.js.
import { PLAYER_WEAPONS } from './weapons.js';
import first from '../content/duel/duel-card.js';
import isle from '../content/isle/isle-card.js';
import canyon from '../content/canyon/canyon-card.js';
import kingdom from '../content/kingdom/kingdom-card.js';
import castle from '../content/castle/castle-card.js';

export const LEVEL_CARDS = [first, isle, canyon, kingdom, castle];
const byPlace = (one, other) => one.place - other.place;
export const LEVELS = LEVEL_CARDS.flatMap(card => card.level || []),
  ARENAS = LEVEL_CARDS.flatMap(card => card.arenas || []).sort(byPlace),
  ENEMIES = LEVEL_CARDS.flatMap(card => card.enemies || []),
  CHIEFS = LEVEL_CARDS.flatMap(card => card.bosses || []).sort(byPlace);
export const arenaNumber = id => ARENAS.findIndex(arena => arena.id === id);

// The players' weapons, see weapons.js. line: what the menu says.
export const WEAPONS = Object.entries(PLAYER_WEAPONS).map(([id, { line }]) => ({ id, line }));
// What a player can find, learn or carry besides the weapon: items.js.
export { TOOLS, ITEMS } from './items.js';

// ---------- what a Run draws its maps from ----------
// The levels of each tier, by id. See drawRun in run.js.
export const levelsOfTier = tier => LEVELS.filter(level => level.tier === tier).map(level => level.id);

// ---------- fetching ----------
const findById = (list, id) => list.find(entry => entry.id === id),
  requests = new Map(),
  arrived = new Set();
// Fetches a file once. A failure is forgotten, so that it can be tried again.
const fetchOnce = fetchFile => {
  if (!requests.has(fetchFile))
    requests.set(
      fetchFile,
      fetchFile().then(
        () => {
          arrived.add(fetchFile);
        },
        error => {
          requests.delete(fetchFile);
          throw error;
        },
      ),
    );
  return requests.get(fetchFile);
};

// Everything that a fight needs, as the functions that fetch it. what: { level, enemy, boss }, each an id. drawn: with how it looks; the
// tests of the rules leave that out.
export function scriptsNeededBy({ level, enemy, boss }, drawn = true) {
  const levelCard = findById(LEVELS, level),
    opponents = [findById(ENEMIES, enemy), findById(CHIEFS, boss)],
    cast = drawn && levelCard ? levelCard.cast.map(id => findById(ENEMIES, id) || findById(CHIEFS, id)) : [];
  return [
    ...new Set(
      [
        levelCard?.rules,
        drawn && levelCard?.world,
        ...opponents.flatMap(opponent => (opponent ? [opponent.rules, drawn && opponent.look] : [])),
        ...cast.map(member => member.look),
      ].filter(Boolean),
    ),
  ];
}

export const hasArrived = (what, drawn) => scriptsNeededBy(what, drawn).every(file => arrived.has(file));
export const fetchScripts = (what, drawn) => Promise.all(scriptsNeededBy(what, drawn).map(fetchOnce));
// All rules at once, for tests and tools.
export const fetchAllScripts = (drawn = false) =>
  Promise.all(
    [
      ...LEVELS.map(level => ({ level: level.id })),
      ...ENEMIES.map(enemy => ({ enemy: enemy.id })),
      ...CHIEFS.map(boss => ({ boss: boss.id })),
    ].map(what => fetchScripts(what, drawn)),
  );
