// How Big Chop looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see catalog.js.
import * as orc from './big-chop-moves.js';
import * as ORC from './big-chop-model.js';
import { Cracks } from '../../../drawing/ground-cracks.js';
import { FlyingAxe, Trample } from './big-chop-axe.js';
import { appears } from '../../../definitions/registry.js';

appears('greataxe', {
  moves: orc,
  parts: ORC.PARTS,
  paint: ORC.PAINT,
  fury: ORC.FURY,
  trail: ['#fff1d6', '#ffb347'],
  eyes: 0.205,
  pupils: 0.203,
  mouth: 0.085,
  hands: ['axe'],
  chest: 2.5,
  flows: true,
  extras: () => [Cracks, FlyingAxe, Trample],
});
