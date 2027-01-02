// How the Samurai looks, a figure of a player's size with a body of his own: what is in such a look is explained in registry.js. Fetched
// with the first fight that he is in, see catalog.js.
import { PARTS, PAINT, KATANA, STEEL, MOODS, HEAD } from './samurai-model.js';
import { wears } from '../../../definitions/registry.js';
wears('samurai', {
  team: 'Samurai',
  colour: '#8592c4',
  glow: '#ffd9a0',
  body: { parts: PARTS, paint: PAINT, head: HEAD, held: { samurai: KATANA }, wood: STEEL, moods: MOODS, top: 0.78, draws: 1.2 },
});
