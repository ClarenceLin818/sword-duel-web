// How the Knight looks, a figure of a player's size with a body of his own: what is in such a look is explained in registry.js. Fetched
// with the first fight that he is in, see catalog.js.
import { MODEL_PARTS, PAINT_COLORS, SWORD_AND_SHIELD, SWORD_PAINT, FACE_EXPRESSIONS, HEAD } from './knight-model.js';
import { registerLook } from '../../../definitions/registry.js';
registerLook('knight', {
  team: 'Knight',
  colour: '#d5dce8',
  glow: '#ffe08a',
  body: {
    parts: MODEL_PARTS,
    paint: PAINT_COLORS,
    head: HEAD,
    held: { knight: SWORD_AND_SHIELD },
    wood: SWORD_PAINT,
    moods: FACE_EXPRESSIONS,
    pair: SWORD_AND_SHIELD.left,
    top: 0.74,
  },
}); // in his left hand is his shield
