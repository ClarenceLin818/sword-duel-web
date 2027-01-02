// How the Archer looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see catalog.js.
import * as bow from './archer-moves.js';
import * as BOWMAN from './archer-model.js';
import { ArcherBow } from './archer-bow.js';
import { registerLargeLook } from '../../../definitions/registry.js';

registerLargeLook('yumi', {
  moves: bow,
  parts: BOWMAN.MODEL_PARTS,
  paint: BOWMAN.PAINT_COLORS,
  fury: BOWMAN.ENRAGED_PAINT,
  trail: ['#fff1d6', '#fff1d6'],
  ...BOWMAN.FACE,
  hands: ['bow'],
  chest: 1.05,
  flows: true,
  calmBrows: true,
  frame: { long: 1, from: 1.8, near: 1, tilt: -14 },
  gleams: (pose, bones) => {
    const arrow = bow.arrowInHand(pose, bones);
    return arrow && arrow.slice(0, 2);
  }, // the arrow on the string
  extras: () => [ArcherBow],
});
