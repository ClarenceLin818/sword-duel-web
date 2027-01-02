// A fight for up to four: making it, and its waiting room.

// Making and running a fight for up to four. A guest sees the same waiting room after a fight.
export function brawlPage({ game, pick, note, teams, open, act, back, brawlers, swap, weapon, name, map, ui }) {
  return () => {
    const host = game.hosting && game.hostKind === 'pvp',
      mode = [
        pick('Mode', 'pvp', ['Free-for-all', 'Teams']),
        note(
          teams()
            ? 'Two teams. Nobody can hurt a team mate, and a round ends when one whole team is down. Two against two, or uneven ' +
                'if you like.'
            : 'Everyone for themselves. The last one standing wins the round.',
        ),
      ];
    if (game.hosting && !host)
      return {
        h: 'Free-for-all and teams',
        big: 1,
        rows: [note(open()), act('Cancel the invite', () => game.cancel()), act('Back', back)],
      };
    if (!host && game.net)
      return {
        h: 'Waiting room',
        sub: `${game.room[0]?.name || 'The host'} can start a new fight from here.`,
        big: 1,
        rows: [...brawlers(), ...swap(), weapon(), act('Back', back)],
      };
    if (!host)
      return {
        h: 'Free-for-all and teams',
        sub: 'Up to four players, each in their own browser. First to three rounds.',
        big: 1,
        rows: [
          ...(game.problem ? [note(game.problem, 1)] : []),
          name,
          ...mode,
          act('Make an invite link', () => game.host('pvp')),
          weapon(),
          map(),
          note('Your browsers connect directly, so you and each friend can see each other’s internet address. Play with people you trust.'),
        ],
      };
    return {
      h: 'Waiting room',
      big: 1,
      rows: [
        ...(game.link
          ? [
              note(
                game.room.length > 3 ? 'All four of you are here.' : 'Send this link to up to three friends. Start when everyone is here.',
              ),
              { link: game.link },
              act('Copy the link', () => ui.copy()),
              ...(game.room.length > 1
                ? [
                    game.ready
                      ? act(game.mode === 'net' && !ui.over ? 'Start again with everyone here' : 'Start the fight', () => game.startParty())
                      : note('Everyone is on the same team. Someone has to change.', 1),
                  ]
                : []),
              ...brawlers(),
              ...swap(),
              ...mode,
              weapon(),
              map(),
              ...(game.mode === 'title' ? [act('Practise while you wait', () => game.practice())] : []),
            ]
          : [note('Making your link…')]),
        act(game.room.length > 1 && game.mode === 'title' ? 'Close the waiting room' : 'Cancel the invite', () => game.cancel()),
        ...(game.mode === 'title' ? [] : [act('Back', back)]),
      ].filter(row => row.t !== 'Cancel the invite' || game.mode !== 'net'),
    };
  };
}
