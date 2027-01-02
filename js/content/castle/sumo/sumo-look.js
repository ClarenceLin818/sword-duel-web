// How the Sumo looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see catalog.js.
import * as rikishi from './sumo-moves.js';
import * as RIKISHI from './sumo-model.js';
import { armRedness as flushed } from './sumo.js';
import { Stamps } from './sumo-view.js';
import { registerLargeLook, GRAB_VIEWS } from '../../../definitions/registry.js';

registerLargeLook('palms', {
  moves: rikishi,
  parts: RIKISHI.MODEL_PARTS,
  paint: RIKISHI.PAINT_COLORS,
  fury: RIKISHI.ENRAGED_PAINT,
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

// In his arms. What is in a hold: GRAB_VIEWS in registry.js.
GRAB_VIEWS.palms = {
  lift: (grab, time) => rikishi.carriedAt(time, grab.caughtDistance)[1],
  hurts: rikishi.SQUEEZE_TIMES.squeezes[0] - 0.1,
  pose: ({ clip, t: clock, time }) => rikishi.squeezedPose(clip('stagger', 0.48), clock, time),
};
