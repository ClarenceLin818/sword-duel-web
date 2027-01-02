// How the Sumo looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see catalog.js.
import * as rikishi from './sumo-moves.js';
import * as RIKISHI from './sumo-model.js';
import { reddens as flushed } from './sumo.js';
import { Stamps } from './sumo-view.js';
import { appears, GRIPS } from '../../../definitions/registry.js';

appears('palms', {
  moves: rikishi,
  parts: RIKISHI.PARTS,
  paint: RIKISHI.PAINT,
  fury: RIKISHI.FURY,
  trail: ['#fff1d6', '#fff1d6'],
  eyes: 0.205,
  pupils: 0.202,
  mouth: 0.07,
  hands: ['r', 'l'],
  chest: 1.5,
  flows: true,
  jaw: true,
  juts: 0.12,
  calmBrows: true,
  frame: { long: 1.3, from: 1.7, near: 0.85, tilt: -7 },
  reddens: flushed,
  extras: () => [Stamps],
});

// In his arms. What is in a hold: GRIPS in registry.js.
GRIPS.palms = {
  lift: (grab, time) => rikishi.carried(time, grab.caught)[1],
  hurts: rikishi.HOLD.squeezes[0] - 0.1,
  pose: ({ clip, t: clock, time }) => rikishi.squashed(clip('stagger', 0.48), clock, time),
};
