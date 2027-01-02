// Practice against the AI: whom to fight, and where.

export function practicePage({ who, note, game, act, pick, weapon, map, go, back }) {
  return () => ({
    h: 'Practice against the AI',
    sub: 'First to three rounds wins.',
    big: 1,
    rows: [
      who(),
      note(game.rival.who),
      act('Start the fight', () => game.practice()),
      ...(game.rival.bot ? [pick('Difficulty', 'diff', ['Easy', 'Normal', 'Hard'])] : []),
      weapon(),
      map(),
      ...(game.rival.bot ? [go('How the opponent fights', 'foe')] : []),
      act('Back', back),
    ],
  });
}
