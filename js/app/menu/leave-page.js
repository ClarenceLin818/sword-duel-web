// Asks before somebody leaves the others.

export function leavePage({ game, ask, Foe, ui }) {
  return () =>
    game.island
      ? ask(
          `Leave ${game.trip.place}?`,
          game.mates.length < 2
            ? `${Foe()} can go on without you.`
            : game.me
              ? `${Foe()} go on without you.`
              : 'You’re the host. If you leave, each of the others goes on alone.',
          'Stay',
          `Leave ${game.trip.place}`,
          () => game.leave(),
        )
      : game.brawl
        ? ask(
            'Leave the fight?',
            ui.over
              ? 'The others can go on without you.'
              : game.me
                ? 'The others play on without you.'
                : 'You’re the host. If you leave, the match is over for everyone.',
            'Stay',
            'Leave the fight',
            () => game.leave(),
          )
        : game.boss
          ? ask(
              'Leave the fight?',
              game.pals.length < 2
                ? game.sim.s.phase === 'over'
                  ? `${Foe()} can fight on without you.`
                  : `${Foe()} fights on alone if you leave now.`
                : game.me
                  ? `${Foe()} fight on without you.`
                  : 'You’re the host. If you leave, each of the others fights on alone.',
              'Stay',
              'Leave the fight',
              () => game.leave(),
            )
          : ask('Leave the duel?', `${Foe()} wins if you leave now.`, 'Stay', 'Leave duel', () => game.leave());
}
