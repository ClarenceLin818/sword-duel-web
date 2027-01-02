// How the Depraved Scout looks, a figure of a player's size with a body of his own: what is in such a look is explained in registry.js.
// Fetched with the first fight that he is in, see catalog.js.
import { RAG_PARTS, DIRTY_PAINT, BROKEN_STICK, ROTTEN_WOOD_PAINT, SKULL_SHAPE, FACE_EXPRESSIONS } from './depraved-model.js';
import { registerLook } from '../../../definitions/registry.js';
registerLook('depraved', {
  team: 'Depraved',
  colour: '#7f95a3',
  glow: '#c4d5df',
  body: {
    parts: RAG_PARTS,
    paint: DIRTY_PAINT,
    head: SKULL_SHAPE,
    held: { splinter: BROKEN_STICK },
    wood: ROTTEN_WOOD_PAINT,
    moods: FACE_EXPRESSIONS,
  },
});
