// How the two orcs look, figures of a player's size with bodies of their own: what is in such a look is explained in registry.js. Fetched
// with the first fight that one of them is in, see catalog.js.
import { ORC_BODIES, ORC_PAINTS, ORC_WEAPONS, ORC_WEAPON_PAINT, FACE_EXPRESSIONS, HEAD_SHAPE } from './small-orc-model.js';
import { registerLook } from '../../../definitions/registry.js';
for (const id of ['orcclub', 'orcaxe'])
  registerLook(id, {
    team: 'Orc',
    colour: ORC_PAINTS[id].skin,
    glow: '#b9e08a',
    body: {
      parts: ORC_BODIES[id],
      paint: ORC_PAINTS[id],
      head: HEAD_SHAPE,
      held: { [id]: ORC_WEAPONS[id] },
      wood: ORC_WEAPON_PAINT,
      moods: FACE_EXPRESSIONS,
    },
  });
