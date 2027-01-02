// How the Hatamoto looks, a figure of a player's size with a body of his own: what is in such a look is explained in registry.js. Fetched
// with the first fight that he is in, see catalog.js.
import { MODEL_PARTS, PAINT_COLORS, HATAMOTO_SWORD, SWORD_PAINT, FACE_EXPRESSIONS, HEAD, BACK_FLAG } from './hatamoto-model.js';
import { TOSS_TIMES, tossedPlayerAt, thrownPose } from './hatamoto-moves.js';
import { registerLook, GRAB_VIEWS } from '../../../definitions/registry.js';
registerLook('hatamoto', {
  team: 'Hatamoto',
  colour: '#f6e3ae',
  glow: '#7fc0ff',
  body: {
    parts: MODEL_PARTS,
    paint: PAINT_COLORS,
    head: HEAD,
    held: { hatamoto: HATAMOTO_SWORD },
    wood: SWORD_PAINT,
    moods: FACE_EXPRESSIONS,
    top: 1.58,
    reds: 'hand_l',
    flag: BACK_FLAG,
  },
}); // he grabs with his left hand
// He throws the player over his shoulder.
const ease = x => {
  x = Math.min(1, Math.max(0, x));
  return x * x * (3 - 2 * x);
};
GRAB_VIEWS.hatamoto = {
  pose: ({ clip, walk, g: grab, t: time }) =>
    time >= TOSS_TIMES.slam
      ? { ...clip('tossed', time - TOSS_TIMES.slam), id: 'tossed' }
      : thrownPose(walk(0, 0, 0, 0), time, grab.caughtDistance),
  lift: (grab, time) => tossedPlayerAt(time, grab.caughtDistance).lift,
  hurts: 1,
  over: share => (ease((share - TOSS_TIMES.lies + 0.1) / 0.85) * 124 * Math.PI) / 180,
};
