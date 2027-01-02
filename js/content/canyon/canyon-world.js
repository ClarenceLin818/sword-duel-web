// Draws Orc Canyon: area-world.js does it, from the areas and the look of the map. Its barriers and sounds come along with it.
import { CANYON } from './canyon-map.js';
import { drawAreaMap } from '../../drawing/area-world.js';
import { LAND_FORGETTERS, LEVEL_WORLDS } from '../../definitions/registry.js';
import './canyon-barriers.js';
import './canyon-sound.js';
LAND_FORGETTERS.canyon = CANYON.land.forget;
LEVEL_WORLDS.canyon = (materials, ramp) => drawAreaMap(CANYON, { sky: materials.orcpit }, ramp);
