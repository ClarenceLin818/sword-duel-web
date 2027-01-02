// How the Scoutmaster looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see
// catalog.js.
import * as lanky from './scoutmaster-moves.js';
import * as LANKY from './scoutmaster-model.js';
import { registerLargeLook, GRAB_VIEWS } from '../../../definitions/registry.js';

registerLargeLook('longarms', {
  moves: lanky,
  parts: LANKY.MODEL_PARTS,
  paint: LANKY.PAINT_COLORS,
  fury: LANKY.ENRAGED_PAINT,
  trail: ['#fff1d6', '#fff1d6'],
  eyes: 0.3,
  pupils: 0.296,
  mouth: 0.085,
  hands: ['r', 'l'],
  chest: 1.55,
  flows: true,
  jaw: true,
  calmBrows: true,
  frame: { long: 1.28, from: 1.7, near: 0.85, tilt: -7 },
});

const lerp = (from, to, share) => from + (to - from) * share,
  clamp = (x, low, high) => Math.min(high, Math.max(low, x)),
  ease = x => x * x * (3 - 2 * x);
// In his hands: arms pressed to the sides, legs hanging and kicking, and blown back by his scream. What is in a hold: GRAB_VIEWS in
// registry.js.
GRAB_VIEWS.longarms = {
  lift: (grab, time) => lanky.carriedAt(time, grab.caughtDistance)[1],
  hurts: lanky.SCREAM_GRAB_TIMES.scream[0],
  pose({ clip, g: gap, time }) {
    const share = gap.stateTime,
      pose = clip('stagger', 0.48);
    const soft = x => ease(clamp(x, 0, 1)),
      lerp3 = (from, to, share) => from.map((x, index) => lerp(x, to[index], share)),
      up = soft((share - lanky.SCREAM_GRAB_TIMES.up[0]) / 0.4),
      blown = soft((share - lanky.SCREAM_GRAB_TIMES.scream[0]) / 0.12) * (1 - soft((share - lanky.SCREAM_GRAB_TIMES.scream[1]) / 0.15)),
      kick = (1 - 0.6 * blown) * up,
      sin = Math.sin(time * 13),
      sinTurn = Math.sin(time * 13 + 2.4),
      far = -0.16 * blown;
    return {
      ...pose,
      lw: 0,
      g: [0.36, 0.74, -0.04],
      d: [0.2, -0.95, -0.24],
      e: [0, -0.24, 0.97],
      l: [-0.34, 0.72, -0.02],
      p: [0.012 * Math.sin(time * 47) * blown, -0.03, -0.02],
      c: [lerp(6, -20, blown), 7 * Math.sin(time * 9) * kick, 5 * Math.sin(time * 6.5) * kick + 3 * Math.sin(time * 51) * blown],
      fr: lerp3(pose.fr, [0.1, -0.05 + 0.09 * Math.max(0, sin) * kick, 0.02 + 0.2 * sin * kick - far], up),
      fl: lerp3(pose.fl, [-0.1, -0.05 + 0.09 * Math.max(0, sinTurn) * kick, 0.02 + 0.2 * sinTurn * kick - far], up),
    };
  },
};
