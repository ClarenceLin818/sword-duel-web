// How the Mounted Knight looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see
// catalog.js.
import * as horse from './mounted-moves.js';
import * as HORSE from './mounted-model.js';
import { swordRedness } from './mounted.js';
import { Gait, Dust } from './mounted-view.js';
import { registerLargeLook } from '../../../definitions/registry.js';

registerLargeLook('cavalry', {
  moves: horse,
  parts: HORSE.MODEL_PARTS,
  paint: HORSE.PAINT_COLORS,
  fury: HORSE.ENRAGED_PAINT,
  trail: ['#fff1d6', '#fff1d6'],
  eyes: HORSE.EYE_HEIGHT,
  pupils: HORSE.EYE_HEIGHT,
  mouth: 0.143,
  hands: ['sword'],
  chest: 1.45,
  flows: true,
  brows: true,
  frame: { long: 1.42, from: 1.7, near: 0.8, tilt: -7 },
  gait: Gait,
  lands: ['hoof_fr', 'hoof_fl'],
  reddens:swordRedness,
  extras: () => [Dust],
});
