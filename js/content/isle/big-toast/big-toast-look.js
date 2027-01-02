// How Big Toast looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see catalog.js.
import * as toast from './big-toast-moves.js';
import { MODEL_PARTS, PAINT_COLORS, ENRAGED_PAINT } from './big-toast-model.js';
import { registerLargeLook } from '../../../definitions/registry.js';

registerLargeLook('sticks', {
  moves: toast,
  parts: MODEL_PARTS,
  paint: PAINT_COLORS,
  fury: ENRAGED_PAINT,
  between: '#F2A23A',
  trail: ['#fff1d6', '#ffb347'],
  eyes: 0.285,
  pupils: 0.275,
  mouth: 0.125,
  hands: ['r', 'l'],
  flows: true,
  chest: 2.7,
});
