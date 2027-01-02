// How the Grand Wizard looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see catalog.js.
import * as grand from './grandwizard-moves.js';
import * as GRAND from './grandwizard-model.js';
import { Robe } from '../wizard/wizard-fire.js';
import { GrandStorm } from './grandwizard-storm.js';
import { appears } from '../../../definitions/registry.js';

appears('grandstaff',{ moves:grand, parts:GRAND.PARTS, paint:GRAND.PAINT, fury:GRAND.FURY, trail:['#e6f6ff','#e6f6ff'], eyes:.212, pupils:.208, mouth:.088,
  hands:['staff'], chest:1.32, flows:true, calmBrows:true,
  frame:{ long:1.12, from:1.8, near:.95, tilt:-11 },
  extras:() => [Robe,GrandStorm] });
