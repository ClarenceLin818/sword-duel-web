// How the Knight looks, a figure of a player's size with a body of his own: what is in such a look is explained in registry.js. Fetched
// with the first fight that he is in, see catalog.js.
import { PARTS, PAINT, SWORD, STEEL, MOODS, HEAD } from './knight-model.js';
import { wears } from '../../../definitions/registry.js';
wears('knight', {
  team: 'Knight',
  colour: '#d5dce8',
  glow: '#ffe08a',
  body: { parts: PARTS, paint: PAINT, head: HEAD, held: { knight: SWORD }, wood: STEEL, moods: MOODS, pair: SWORD.left, top: 0.74 },
}); // in his left hand is his shield
