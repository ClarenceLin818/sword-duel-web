// How the Peasant looks, a figure of a player's size with a body of his own: what is in such a look is explained in registry.js. Fetched
// with the first fight that he is in, see catalog.js.
import { PARTS, PAINT, HOE, FARM, MOODS, HEAD } from './peasant-model.js';
import { wears } from '../../../definitions/registry.js';
wears('peasant', {
  team: 'Peasant',
  colour: '#b39d74',
  glow: '#ffe6a8',
  body: { parts: PARTS, paint: PAINT, head: HEAD, held: { peasant: HOE }, wood: FARM, moods: MOODS, top: 0.74 },
});
