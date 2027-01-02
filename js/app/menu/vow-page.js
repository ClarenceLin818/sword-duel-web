// The question on the throne.

// The king is dead, and one of the friends sits on his throne. Asked for with exactly these two answers and nothing else on the page.
export function vowPage({ act, game }) {
  return () => ({ h: '', big: 1, rows: [act('TAKE THE CROWN', () => game.vow(1)), act('Bend the Knee', () => game.vow(2))] });
}
