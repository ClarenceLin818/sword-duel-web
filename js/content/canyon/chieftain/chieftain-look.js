// How the Troll Chieftain looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see
// catalog.js.
import * as moves from './chieftain-moves.js';
import * as CHIEF from './chieftain-model.js';
import { spearsOf } from '../troll/troll-spear.js';
import { FLIGHT, flightOf, armed } from './chieftain.js';
import { appears } from '../../../definitions/registry.js';

const Spears = spearsOf({ SCALE: moves.SCALE, BODY: moves.BODY, FLIGHT, flightOf, armed });
appears('warspear', {
  moves,
  parts: CHIEF.PARTS,
  paint: CHIEF.PAINT,
  fury: CHIEF.FURY,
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
