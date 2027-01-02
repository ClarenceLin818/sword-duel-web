// How the Wizard looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see catalog.js.
import * as mage from './wizard-moves.js';
import * as MAGE from './wizard-model.js';
import { Robe, WizardFire } from './wizard-fire.js';
import { appears } from '../../../definitions/registry.js';

appears('wizardstaff', {
  moves: mage,
  parts: MAGE.PARTS,
  paint: MAGE.PAINT,
  fury: MAGE.FURY,
  trail: ['#fff1d6', '#fff1d6'],
  eyes: 0.212,
  pupils: 0.208,
  mouth: 0.088,
  hands: ['staff'],
  chest: 1.15,
  flows: true,
  calmBrows: true,
  frame: { long: 1, from: 1.8, near: 1, tilt: -14 },
  extras: () => [Robe, WizardFire],
});
