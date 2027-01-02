// How the Depraved Scout looks, a figure of a player's size with a body of his own: what is in such a look is explained in registry.js.
// Fetched with the first fight that he is in, see catalog.js.
import { RAGS, GRIME, SPLINTER, ROT, SKULL, MOODS } from './depraved-model.js';
import { wears } from '../../../definitions/registry.js';
wears('depraved', {
  team: 'Depraved',
  colour: '#7f95a3',
  glow: '#c4d5df',
  body: { parts: RAGS, paint: GRIME, head: SKULL, held: { splinter: SPLINTER }, wood: ROT, moods: MOODS },
});
