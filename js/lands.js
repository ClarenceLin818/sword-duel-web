// The levels with a way to a boss, as the menus and the fight screen use them: what is on their cards (catalog.js), with what they share. The rules are in island.js and in each level's own file.
import { LEVELS, arenaNo } from './catalog.js';
import { ROADS } from './registry.js';
import { ISLAND } from './island.js';
import { RUN, geared } from './run.js';

const ready=(god, N) => god?'Always ready in God mode':`Ready again after ${N.load} seconds`;
// The big letters when something has been found, as 'what|and what about it'; key is the button for it. A level names what it has in finds.
const GETS={
  gates:() => 'The gates are open|The shortcut leads back to the first campfire',
  spin:(key, god) => `Spin attack|${key||'Its button'} spins you round three times and hits everyone near you. ${ready(god,ISLAND.spin)}`,
  gun:(key, god) => `Shotgun|${key||'Its button'} fires it. ${ready(god,ISLAND.gun)}`,
  pot:() => 'Healing pot|You carry four of them now' };
// Those that every level can show.
const ALL={ spin:GETS.spin, pot:GETS.pot, souls:(key, god, sim) => `${sim.worth} Souls|Spend them on the Level tab of the menu`,
  portal:(key, god, sim) => `A portal has opened|Step through ${sim.opts.run.next?'to '+sim.opts.run.next:'to finish '+(sim.opts.run.single?'the map':'the Run')}` };
// Sim, seat: its rules, once they are here. map: the number of the arena at its end. pots: how many healing pots a player has when they are all full.
export const LANDS=LEVELS.map(l => ({ ...l, map:arenaNo(l.arena), gets:{ ...ALL, ...Object.fromEntries(l.finds.map(k => [k,GETS[k]])), ...l.gets }, pots:p => ISLAND.pot.count+(p.more?1:0),
  get Sim() { return ROADS[l.id].Sim; }, get seat() { return ROADS[l.id].seat; } }));
export const landOf=id => LANDS.find(l => l.id===id);
// What an invite leads to: one of the levels, or a Run through several, which the menus treat like one.
export const tripOf=id => id===RUN.id?RUN:landOf(id);
// The map a Run is on, counted from 0, and what its game has to know about the Run: the name of the map after it, or ''. maps: those that were drawn for it, see run.js.
export const stageOf=({ maps, at }) => landOf(maps[at]), runOf=({ maps, at }) => ({ next:landOf(maps[at+1])?.name||'', returns:landOf(maps[at])?.tier===1 });
// The same for a single map: a Run of only one, with the levels that belong to its tier for each of up to four. Nothing for Scout Island.
export const singleOf=L => L.tier?{ run:{ next:'', returns:L.tier===1, single:true }, packs:Array.from({ length:4 },() => geared(L.tier)) }:null;
