// How the Hatamoto looks, a figure of a player's size with a body of his own: what is in such a look is explained in registry.js. Fetched
// with the first fight that he is in, see catalog.js.
import { PARTS, PAINT, SWORD, STEEL, MOODS, HEAD, FLAG } from './hatamoto-model.js';
import { TOSS, tossed, thrownPose } from './hatamoto-moves.js';
import { wears, GRIPS } from '../../../definitions/registry.js';
wears('hatamoto', {
  team: 'Hatamoto',
  colour: '#f6e3ae',
  glow: '#7fc0ff',
  body: {
    parts: PARTS,
    paint: PAINT,
    head: HEAD,
    held: { hatamoto: SWORD },
    wood: STEEL,
    moods: MOODS,
    top: 1.58,
    reds: 'hand_l',
    flag: FLAG,
  },
}); // he grabs with his left hand
// He throws the player over his shoulder.
const ease = x => {
  x = Math.min(1, Math.max(0, x));
  return x * x * (3 - 2 * x);
};
GRIPS.hatamoto = {
  pose: ({ clip, walk, g: grab, t: time }) =>
    time >= TOSS.slam ? { ...clip('tossed', time - TOSS.slam), id: 'tossed' } : thrownPose(walk(0, 0, 0, 0), time, grab.caught),
  lift: (grab, time) => tossed(time, grab.caught).lift,
  hurts: 1,
  over: share => (ease((share - TOSS.lies + 0.1) / 0.85) * 124 * Math.PI) / 180,
};
