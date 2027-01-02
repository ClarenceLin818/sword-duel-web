// How the Scout looks, a figure of a player's size with a body of his own: what is in such a look is explained in registry.js. Fetched with
// the first fight that he is in, see catalog.js.
import { HEAD } from '../../../engines/small-enemies/round-head.js';
import { MODEL_PARTS, PAINT_COLORS, STICK_MODEL, STICK_PAINT } from './scout-model.js';
import { registerLook } from '../../../definitions/registry.js';
registerLook('scout', {
  team: 'Scout',
  colour: '#5db4f0',
  glow: '#a5dcff',
  body: { parts: MODEL_PARTS, paint: PAINT_COLORS, head: HEAD, held: { stick: STICK_MODEL }, wood: STICK_PAINT },
});
