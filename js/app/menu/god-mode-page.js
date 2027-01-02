// God mode's own tab of the menu.

// God mode's own menu, asked for by Clarence.
export function godModePage({ game, act, note, go }) {
  return () => ({
    h: 'God mode',
    sub: game.land.name,
    big: 1,
    rows: [
      act('Respawn', () => game.respawn()),
      note(`Puts you back ${game.land.at} with full health. Everyone you’ve beaten stays beaten.`),
      go('Jump Testing', 'jumps'),
      note('Takes you to good places to try the jump. Your game waits and goes on where you left it.'),
    ],
  });
}
