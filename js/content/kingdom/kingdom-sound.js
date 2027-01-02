// What Kingsbell Road sounds like where the player stands: every area brings its own sounds along (kingdom-look.js), and the great bell of
// the square is heard from the fields on. What is in a plan: level-sound.js.
import { SOUND_PLANS } from '../../definitions/registry.js';
import { KINGDOM_MAP as MAP } from './kingdom-map.js';
SOUND_PLANS.kingdom = {
  ...MAP.plan,
  parts: [['arena', x => x > MAP.far - 5], ...MAP.plan.parts],
  singles: [{ files: ['kingsbell'], every: [42, 75], loud: 0.6, from: [337, 0], reach: 400 }, ...MAP.plan.singles],
};
