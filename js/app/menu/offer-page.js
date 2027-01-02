// The Gods' offer after five deaths to the same boss.
import { GIFT_RULES } from '../../engines/helping-hand.js';

// The Gods' offer after five deaths to the same boss, asked for by Clarence with these words and these two answers. After No in a boss
// fight, where the menu is open anyway, the second page says what the big letters say in a level.
export function offerPage({ act, game }) {
  return () => ({ h: GIFT_RULES.asks, big: 1, rows: [act('Yes', () => game.answer(true)), act('No', () => game.answer(false))] });
}
