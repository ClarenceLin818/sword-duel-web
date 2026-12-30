// Draws Orc Canyon: area-world.js does it, from the areas and the look of the map. Its barriers and sounds come along with it.
import { CANYON } from './canyon-map.js';
import { drawMap } from './area-world.js';
import { FORGET, WORLDS } from './registry.js';
import './canyon-barriers.js';
import './canyon-sound.js';
FORGET.canyon=CANYON.land.forget;
WORLDS.canyon=(M, ramp) => drawMap(CANYON,{ sky:M.orcpit },ramp);
