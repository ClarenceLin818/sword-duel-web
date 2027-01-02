// The numbers of the level engine, the same in every level. What the enemies see, hear and do about it is in senses.js.
import { FIGHT_RULES } from '../../rules/sim.js';
import { SENSES } from '../../definitions/senses.js';
import { ITEMS_BY_ID } from '../../definitions/items.js';
import { TOOL_RULES } from '../../rules/player-tools.js';
import { CHEST_RULES } from '../../rules/chests.js';

export const LEVEL_ENGINE_RULES = {
  ...SENSES, // what an enemy of a level sees and hears, and what he then does, see senses.js
  // Respawn in the menu, only in God mode, asked for by Clarence: the number for the map that means it. See respawn.
  spawn: { button: 8 },
  lock: 18,
  near: 14, // how far away someone can be locked on to, and an attack without the lock looks for someone to turn to
  step: 1.7, // a blow doesn't reach someone who stands this much higher or lower
  pot: ITEMS_BY_ID.pot,
  gun: TOOL_RULES.gun,
  spin: TOOL_RULES.spin, // the healing pots, see items.js, and the shotgun and the spin attack, see player-tools.js
  // The lever of a shortcut: how close the player has to stand to pull it, and how many seconds later one can go through the gates.
  lever: { near: 2.2, opens: 0.8 },
  // a thrower whom nobody can reach, because he stands higher or lower, throws again after this many seconds at the latest, see bind
  throws: 1.1,
  box: CHEST_RULES, // the chests, see chests.js
  // Jumping off a ledge, asked for by Clarence: whoever walks, dashes, rolls or jumps over an edge falls until there is ground under them.
  // An attack, a blow or a push stops at the edge.
  // late: whoever presses jump this many seconds after walking off an edge still jumps. most: the fastest a dash or roll goes over one,
  // metres a second. aside: how far whoever lands at the foot of a wall is moved to where they can stand, metres.
  // step: ground this much higher than the feet can still be jumped on to. slope: ground that climbs more than this in 0.45 metres holds
  // nobody, as in steep: they slide down it, slides metres a second, over ground dips at drop. stuck: after so many seconds of that without
  // finding a hold, or in the sea, they are put back where they jumped, waits seconds later.
  fall: { late: 0.12, most: 9, aside: 4.5, step: 0.35, slope: 0.75, slides: 5, drop: 6, stuck: 1.6, flat: 0.4, waits: 0.55 },
  // An enemy who can't get to a player on another level: he looks for a way round, and gives up if there is none. every: he checks once in
  // so many steps. run: how fast he goes round. over: from how many metres of difference in height on.
  cut: { every: 12, run: 4, over: 0.9 },
  board: 2.75, // how near the cannon you climb in
  walk: 1.45,
  home: 3.2, // metres a second on patrol, and on the way back
  // With friends. again: seconds until someone who fell is back on the beach. rows: where each player starts and lands, in metres to the
  // side of the first. wary: how near someone comes to Big Toast before he stops waiting for the others.
  // revive, only in a Run: near: how close to a fallen friend's place a thrown weapon has to pass or land to bring them back, and high: how
  // far above the ground at most, both besides the weapon's own size. health: the share of their full health they get up with. from: where
  // in the clip of the landing they start to get up.
  revive: { near: 0.85, high: 0.45, health: 0.3, from: 1.3 },
  again: FIGHT_RULES.roundEnd,
  rows: [0, 1.7, -1.7, 3.4],
  wary: 6,
  ease: 3,
};
