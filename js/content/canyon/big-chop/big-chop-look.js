// How Big Chop looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see catalog.js.
import * as orc from './big-chop-moves.js';
import * as ORC from './big-chop-model.js';
import { GroundCracks } from '../../../drawing/ground-cracks.js';
import { FlyingAxe, Trample } from './big-chop-axe.js';
import { registerLargeLook } from '../../../definitions/registry.js';

registerLargeLook('greataxe', {
  moves: orc,
  parts: ORC.MODEL_PARTS,
  paint: ORC.PAINT_COLORS,
  fury: ORC.ENRAGED_PAINT,
  trail: ['#fff1d6', '#ffb347'],
  eyes: 0.205,
  pupils: 0.203,
  mouth: 0.085,
  hands: ['axe'],
  chest: 2.5,
  flows: true,
  extras: () => [GroundCracks, FlyingAxe, Trample],
});
