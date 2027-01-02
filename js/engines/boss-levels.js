// The levels with a way to a boss, as the menus and the fight screen use them: what is on their cards (catalog.js), with what they share.
// The rules are in level-rules.js and in each level's own file.
import { LEVELS, arenaNumber } from '../definitions/catalog.js';
import { LEVEL_RULES } from '../definitions/registry.js';
import { RUN_RULES, packForTier } from '../rules/run.js';
import { ITEMS_BY_ID, ITEM_IDS, keyOfItem, mostAllowed } from '../definitions/items.js';
import { TOOL_RULES } from '../rules/player-tools.js';

// The big letters when something has been found, as 'what|and what about it'. name: ui.key, which gives the player's button for an action.
// The items bring their own words, see items.js.
export const foundText = (id, name, sim) =>
  ITEMS_BY_ID[id].got({ key: keyOfItem(id, name), god: sim.god, sim, N: TOOL_RULES[id] || ITEMS_BY_ID[id] });
// Those that every level can show.
const ALL = {
  ...Object.fromEntries(ITEM_IDS.filter(id => ITEMS_BY_ID[id].got).map(id => [id, (name, sim) => foundText(id, name, sim)])),
  gates: () => 'The gates are open|The shortcut leads back to the first campfire',
  portal: (name, sim) =>
    'A portal has opened|Step through ' +
    (sim.opts.run.next ? 'to ' + sim.opts.run.next : 'to finish ' + (sim.opts.run.single ? 'the map' : 'the Run')),
};

// Sim, seat: its rules, once they are here. map: the number of the arena at its end. pots: how many healing pots a player has when they are
// all full.
export const PLAYABLE_LEVELS = LEVELS.map(level => ({
  ...level,
  map: arenaNumber(level.arena),
  gets: { ...ALL, ...level.gets },
  pots: player => mostAllowed(player, 'pot'),
  get Sim() {
    return LEVEL_RULES[level.id].Sim;
  },
  get seat() {
    return LEVEL_RULES[level.id].seat;
  },
}));

export const levelById = id => PLAYABLE_LEVELS.find(land => land.id === id);
// What an invite leads to: one of the levels, or a Run through several, which the menus treat like one.
export const levelOrRunById = id => (id === RUN_RULES.id ? RUN_RULES : levelById(id));
// The map a Run is on, counted from 0, and what its game has to know about the Run: the name of the map after it, or ''. maps: those that
// were drawn for it, see run.js.
export const levelOfStage = ({ maps, at }) => levelById(maps[at]),
  runStateOf = ({ maps, at }) => ({ next: levelById(maps[at + 1])?.name || '', returns: levelById(maps[at])?.tier === 1 });
// The same for a single map: a Run of only one, with the levels that belong to its tier for each of up to four. Nothing for Scout Island.
export const singleMapRun = land =>
  land.tier
    ? { run: { next: '', returns: land.tier === 1, single: true }, packs: Array.from({ length: 4 }, () => packForTier(land.tier)) }
    : null;
