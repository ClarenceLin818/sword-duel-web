// The healing pot on Scout Island: how it looks, and the arm that lifts it. Centimetres in the figures' own space: z up, facing -y.
import { Color } from 'three';
import { LEVEL_ENGINE_RULES } from '../engines/level-rules.js';
const COLOURS = { glass: '#f2e6c8', red: '#e5394f', dark: '#b4233c', cork: '#8a5a34' },
  SIDES = 7;
// Rings from the bottom to the top: radius, height, and the colour of the band above it. The hand holds it at the origin, and the neck is
// up.
const RINGS = [
  [0, -9, 'dark'],
  [5.5, -9, 'dark'],
  [8.6, -3.5, 'red'],
  [8, 2.5, 'red'],
  [3.2, 7, 'glass'],
  [3.2, 12, 'glass'],
  [4.3, 12, 'glass'],
  [4.3, 14.5, 'cork'],
  [0, 14.5],
];

const triangles = [],
  colours = [],
  cornerAt = (k, [radius, height]) => [Math.cos((k * 2 * Math.PI) / SIDES) * radius, Math.sin((k * 2 * Math.PI) / SIDES) * radius, height];
RINGS.slice(1).forEach((ring, n) => {
  const below = RINGS[n],
    colour = new Color(COLOURS[below[2]]);
  for (let k = 0; k < SIDES; k++) {
    if (below[0]) {
      triangles.push(...cornerAt(k, below), ...cornerAt(k + 1, below), ...cornerAt(k + 1, ring));
      colours.push(colour);
    }
    if (ring[0]) {
      triangles.push(...cornerAt(k, below), ...cornerAt(k + 1, ring), ...cornerAt(k, ring));
      colours.push(colour);
    }
  }
});

export const FLASK_MODEL = { tris: triangles, cols: colours };
const easeInOut = share => {
  share = Math.min(1, Math.max(0, share));
  return share * share * (3 - 2 * share);
};

// How far the pot is lifted this many seconds into the drink, from 0 to 1.
export const flaskRaised = time => easeInOut(time / 0.24) * (1 - easeInOut((time - LEVEL_ENGINE_RULES.pot.total + 0.2) / 0.2));
// The pose with the left hand at the mouth and the head tipped back a little.
export const drinkingPose = (pose, time) => {
  const share = flaskRaised(time),
    blend = (from, to) => from.map((value, j) => value + (to[j] - value) * share);
  return {
    ...pose,
    lw: (pose.lw ?? 1) * (1 - share),
    l: blend(pose.l || [-0.1, 1.1, 0.42], [-0.05, 1.3, 0.4]),
    c: [pose.c[0] - 7 * share, ...pose.c.slice(1)],
  };
};
