// How the two orcs look, figures of a player's size with bodies of their own: what is in such a look is explained in registry.js. Fetched
// with the first fight that one of them is in, see catalog.js.
import { BODIES, PAINTS, WEAPONS, TIMBER, MOODS, HEAD } from './small-orc-model.js';
import { wears } from '../../../definitions/registry.js';
for (const id of ['orcclub', 'orcaxe'])
  wears(id, {
    team: 'Orc',
    colour: PAINTS[id].skin,
    glow: '#b9e08a',
    body: { parts: BODIES[id], paint: PAINTS[id], head: HEAD, held: { [id]: WEAPONS[id] }, wood: TIMBER, moods: MOODS },
  });
