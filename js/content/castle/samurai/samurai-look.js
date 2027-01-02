// How the Samurai looks, a figure of a player's size with a body of his own: what is in such a look is explained in registry.js. Fetched
// with the first fight that he is in, see catalog.js.
import { MODEL_PARTS, PAINT_COLORS, KATANA_MODEL, SWORD_PAINT, FACE_EXPRESSIONS, HEAD } from './samurai-model.js';
import { registerLook } from '../../../definitions/registry.js';
registerLook('samurai', {
  team: 'Samurai',
  colour: '#8592c4',
  glow: '#ffd9a0',
  body: {
    parts: MODEL_PARTS,
    paint: PAINT_COLORS,
    head: HEAD,
    held: { samurai: KATANA_MODEL },
    wood: SWORD_PAINT,
    moods: FACE_EXPRESSIONS,
    top: 0.78,
    draws: 1.2,
  },
});
