// The levels with a way to a boss, as the menus and the fight screen use them: what is on their cards (catalog.js), with what they share.
// The rules are in level-rules.js and in each level's own file.
import { LEVELS, arenaNo } from '../definitions/catalog.js';
import { ROADS } from '../definitions/registry.js';
import { RUN, geared } from '../rules/run.js';
import { ITEM, IDS, keyOf, mostOf } from '../definitions/items.js';
import { TOOL } from '../rules/player-tools.js';

// The big letters when something has been found, as 'what|and what about it'. name: ui.key, which gives the player's button for an action.
// The items bring their own words, see items.js.
export const gotten = (id, name, sim) => ITEM[id].got({ key: keyOf(id, name), god: sim.god, sim, N: TOOL[id] || ITEM[id] });
// Those that every level can show.
const ALL = {
  ...Object.fromEntries(IDS.filter(id => ITEM[id].got).map(id => [id, (name, sim) => gotten(id, name, sim)])),
  gates: () => 'The gates are open|The shortcut leads back to the first campfire',
  portal: (name, sim) =>
    'A portal has opened|Step through ' +
    (sim.opts.run.next ? 'to ' + sim.opts.run.next : 'to finish ' + (sim.opts.run.single ? 'the map' : 'the Run')),
};

// Sim, seat: its rules, once they are here. map: the number of the arena at its end. pots: how many healing pots a player has when they are
// all full.
export const LANDS = LEVELS.map(level => ({
  ...level,
  map: arenaNo(level.arena),
  gets: { ...ALL, ...level.gets },
  pots: player => mostOf(player, 'pot'),
  get Sim() {
    return ROADS[level.id].Sim;
  },
  get seat() {
    return ROADS[level.id].seat;
  },
}));

export const landOf = id => LANDS.find(land => land.id === id);
// What an invite leads to: one of the levels, or a Run through several, which the menus treat like one.
export const tripOf = id => (id === RUN.id ? RUN : landOf(id));
// The map a Run is on, counted from 0, and what its game has to know about the Run: the name of the map after it, or ''. maps: those that
// were drawn for it, see run.js.
export const stageOf = ({ maps, at }) => landOf(maps[at]),
  runOf = ({ maps, at }) => ({ next: landOf(maps[at + 1])?.name || '', returns: landOf(maps[at])?.tier === 1 });
// The same for a single map: a Run of only one, with the levels that belong to its tier for each of up to four. Nothing for Scout Island.
export const singleOf = land =>
  land.tier
    ? { run: { next: '', returns: land.tier === 1, single: true }, packs: Array.from({ length: 4 }, () => geared(land.tier)) }
    : null;
