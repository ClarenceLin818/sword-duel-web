// A boss fight alone.

export function bossPage({ game, next, which, note, only, god, act, go, weapon, back }) {
  return () => (
    game.soon({ boss: next().id }),
    {
      h: 'Fight the boss',
      sub: `${next().name}, ${next().who}.`,
      big: 1,
      rows: [
        which(),
        note(next().size),
        only(),
        god(),
        note(
          'God mode: nothing hurts or stops you, a grab still holds you but does no damage, and one hit beats the boss. A purple ' +
            'wall shows the edge of the arena. Only when you fight alone.',
        ),
        act('Start the fight', () => game.fightBoss()),
        ...(game.mode === 'title' ? [go('Fight with friends', 'pair')] : []),
        weapon(),
        ...next().tips.map(x => note(x)),
        act('Back', back),
      ],
    }
  );
}
