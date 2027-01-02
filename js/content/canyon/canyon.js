// Orc Canyon: one player, or up to four friends, on the way from the dry ford up to Big Chop, past Orcs, Trolls the Troll Chieftain and two
// Bullhorns. Asked for by Clarence.
// It is put together from areas (canyon-places.js), and its rules are those of every such map (area-level.js, on top of level-rules.js).
// Nothing is different here: three chests, spears that fly downhill, The Bonepit, and behind it the Endzone with its fortress.
import { BIG_CHOP } from './big-chop/big-chop.js';
import { CANYON as MAP } from './canyon-map.js';
import { makeLevel } from '../../engines/areas/area-level.js';
// Whoever stands here, besides the boss.
import './orcs/small-orc.js';
import './troll/troll.js';
import './chieftain/chieftain.js';
import './bullhorn/bullhorn.js';
export const CANYON = MAP;
export const { Sim: CanyonSim, seat, playerAt, clear } = makeLevel(MAP, { arena: 'orcpit', boss: BIG_CHOP, tier: 1 });
