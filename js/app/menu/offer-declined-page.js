// What the Gods say after No in a boss fight.
import { GIFT } from '../../engines/helping-hand.js';

export function offerDeclinedPage({ act, game, unsure, ui }) {
  return () => ({
    h: GIFT.well.join(' '),
    big: 1,
    rows: [act(game.again ? `Waiting for ${unsure()}…` : 'Fight him again', () => game.rematch()), act('Menu', () => ui.root('main'))],
  });
}
