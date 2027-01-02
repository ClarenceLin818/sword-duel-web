// Scout Island: one player, or up to four friends, on the way from the beach to Big Toast, past Scouts, Depraved Scouts, the Scout Sergeant
// and the Scoutmaster. Asked for by Clarence, with a drawn map.
// Its rules are those of every level (level-rules.js). Nothing is different here.
import { arenaNumber } from '../../definitions/catalog.js';
import { registerLevel } from '../../definitions/registry.js';
import { makeTrailLevel } from '../../engines/level-rules.js';
import { BIG_TOAST } from './big-toast/big-toast.js';
import * as LAND from './isle-map.js';
import { OBJECTS } from './isle-objects.js';
// Whoever stands here, besides the boss.
import './scout/scout.js';
import './depraved/depraved.js';
import './sergeant/sergeant.js';
import './scoutmaster/scoutmaster.js';

// Past this x, in metres, lies Ember Isle with the boss.
const BOSS_GROUND = 205;
const level = makeTrailLevel({ land: LAND, objects: OBJECTS, map: arenaNumber('emberisle'), tier: 0, far: BOSS_GROUND, boss: BIG_TOAST });
export const { seat, playerAt, clear } = level;
export class IslandSim extends level.Sim {}
registerLevel('isle', { Sim: IslandSim, seat });
