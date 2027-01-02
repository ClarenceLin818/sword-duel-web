// How the Troll looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see catalog.js.
import * as hunter from './troll-moves.js';
import * as HUNTER from './troll-model.js';
import { TrollSpears } from './troll-spear.js';
import { registerLargeLook } from '../../../definitions/registry.js';

registerLargeLook('trollspear', {
  moves: hunter,
  parts: HUNTER.MODEL_PARTS,
  paint: HUNTER.PAINT_COLORS,
  fury: HUNTER.ENRAGED_PAINT,
  trail: ['#fff1d6', '#fff1d6'],
  eyes: 0.212,
  pupils: 0.21,
  mouth: 0.042,
  hands: ['spear'],
  chest: 1.35,
  flows: true,
  jaw: true,
  calmBrows: true,
  frame: { long: 1.18, from: 1.8, near: 0.9, tilt: -9 },
  extras: () => [TrollSpears],
});
