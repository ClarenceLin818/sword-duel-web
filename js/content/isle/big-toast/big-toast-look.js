// How Big Toast looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see catalog.js.
import * as toast from './big-toast-moves.js';
import { PARTS, PAINT, FURY } from './big-toast-model.js';
import { appears } from '../../../definitions/registry.js';

appears('sticks', {
  moves: toast,
  parts: PARTS,
  paint: PAINT,
  fury: FURY,
  between: '#F2A23A',
  trail: ['#fff1d6', '#ffb347'],
  eyes: 0.285,
  pupils: 0.275,
  mouth: 0.125,
  hands: ['r', 'l'],
  flows: true,
  chest: 2.7,
});
