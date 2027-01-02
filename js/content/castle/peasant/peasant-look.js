// How the Peasant looks, a figure of a player's size with a body of his own: what is in such a look is explained in registry.js. Fetched
// with the first fight that he is in, see catalog.js.
import { MODEL_PARTS, PAINT_COLORS, HOE_MODEL, HOE_PAINT, FACE_EXPRESSIONS, HEAD } from './peasant-model.js';
import { registerLook } from '../../../definitions/registry.js';
registerLook('peasant', {
  team: 'Peasant',
  colour: '#b39d74',
  glow: '#ffe6a8',
  body: {
    parts: MODEL_PARTS,
    paint: PAINT_COLORS,
    head: HEAD,
    held: { peasant: HOE_MODEL },
    wood: HOE_PAINT,
    moods: FACE_EXPRESSIONS,
    top: 0.74,
  },
});
