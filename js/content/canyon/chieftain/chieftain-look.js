// How the Troll Chieftain looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see
// catalog.js.
import * as moves from './chieftain-moves.js';
import * as CHIEF from './chieftain-model.js';
import { makeSpears } from '../troll/troll-spear.js';
import { SPEAR_FLIGHT, flightOf, holdsSpear } from './chieftain.js';
import { registerLargeLook } from '../../../definitions/registry.js';

const Spears = makeSpears({ SCALE: moves.BODY_SCALE, BODY: moves.BODY_SIZES, FLIGHT:SPEAR_FLIGHT, flightOf, armed:holdsSpear });
registerLargeLook('warspear', {
  moves,
  parts: CHIEF.MODEL_PARTS,
  paint: CHIEF.PAINT_COLORS,
  fury: CHIEF.ENRAGED_PAINT,
  trail: ['#fff1d6', '#fff1d6'],
  eyes: 0.212,
  pupils: 0.21,
  mouth: 0.042,
  hands: ['spear'],
  chest: 1.65,
  flows: true,
  jaw: true,
  calmBrows: true,
  frame: { long: 1.28, from: 1.9, near: 0.85, tilt: -8 },
  extras: () => [Spears],
});
