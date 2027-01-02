// How the Scout Sergeant looks, a figure of a player's size with a body of his own: what is in such a look is explained in registry.js.
// Fetched with the first fight that he is in, see catalog.js.
import { HEAD } from '../../../engines/small-enemies/round-head.js';
import { STICK_PAINT } from '../scout/scout-model.js';
import { MODEL_PARTS, PAINT_COLORS, TWO_STICKS_MODEL, FACE_EXPRESSIONS } from './sergeant-model.js';
import { registerLook } from '../../../definitions/registry.js';
registerLook('sergeant', {
  team: 'Scout',
  colour: '#5db4f0',
  glow: '#a5dcff',
  body: {
    parts: MODEL_PARTS,
    paint: PAINT_COLORS,
    head: HEAD,
    held: { twigs: TWO_STICKS_MODEL },
    wood: STICK_PAINT,
    moods: FACE_EXPRESSIONS,
    pair: true,
  },
});
