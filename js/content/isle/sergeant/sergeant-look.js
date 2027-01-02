// How the Scout Sergeant looks, a figure of a player's size with a body of his own: what is in such a look is explained in registry.js.
// Fetched with the first fight that he is in, see catalog.js.
import { HEAD } from '../../../engines/small-enemies/round-head.js';
import { WOOD } from '../scout/scout-model.js';
import { PARTS, PAINT, STICKS, MOODS } from './sergeant-model.js';
import { wears } from '../../../definitions/registry.js';
wears('sergeant', {
  team: 'Scout',
  colour: '#5db4f0',
  glow: '#a5dcff',
  body: { parts: PARTS, paint: PAINT, head: HEAD, held: { twigs: STICKS }, wood: WOOD, moods: MOODS, pair: true },
});
