// How the Grand Wizard looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see
// catalog.js.
import * as grand from './grand-wizard-moves.js';
import * as GRAND from './grand-wizard-model.js';
import { Robe } from '../wizard/wizard-fire.js';
import { GrandStorm } from './grand-wizard-storm.js';
import { registerLargeLook } from '../../../definitions/registry.js';

registerLargeLook('grandstaff', {
  moves: grand,
  parts: GRAND.MODEL_PARTS,
  paint: GRAND.PAINT_COLORS,
  fury: GRAND.ENRAGED_PAINT,
  trail: ['#e6f6ff', '#e6f6ff'],
  eyes: 0.212,
  pupils: 0.208,
  mouth: 0.088,
  hands: ['staff'],
  chest: 1.32,
  flows: true,
  calmBrows: true,
  frame: { long: 1.12, from: 1.8, near: 0.95, tilt: -11 },
  extras: () => [Robe, GrandStorm],
});
