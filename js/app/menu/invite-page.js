// The invite to a duel or to a boss fight, and the waiting room of the boss fight.

// The page that makes an invite, to a duel or to the boss fight.
export function invitePage({ game, note, open, act, back, which, room, weapon, next, name, ui }) {
  return boss => {
    const heading = boss ? 'Fight with friends' : 'Duel a friend',
      other = game.hosting && game.hostKind !== (boss ? 'boss' : '');
    return other
      ? { h: heading, big: 1, rows: [note(open()), act('Cancel the invite', () => game.cancel()), act('Back', back)] }
      : game.hosting && boss
        ? {
            h: 'Waiting room',
            big: 1,
            rows: [
              ...(game.link
                ? [
                    note(
                      game.room.length > 3
                        ? 'All four of you are here.'
                        : 'Send this link to up to three friends. Start when everyone is here.',
                    ),
                    { link: game.link },
                    which(),
                    ...(game.room.length > 1 ? [act('Start the fight', () => game.startParty())] : []),
                    act('Copy the link', () => ui.copy()),
                    ...room(),
                    weapon(),
                    ...(game.mode === 'title'
                      ? [act(`Fight ${next().her ? 'her' : 'him'} alone while you wait`, () => game.fightBoss())]
                      : []),
                  ]
                : [note('Making your link…')]),
              ...(game.mode === 'net'
                ? []
                : [act(game.room.length > 1 ? 'Close the waiting room' : 'Cancel the invite', () => game.cancel())]),
              ...(game.mode === 'title' ? [] : [act('Back', back)]),
            ],
          }
        : game.hosting
          ? {
              h: heading,
              big: 1,
              rows: [
                note(game.link ? 'Send your friend this link. The duel starts as soon as they join.' : 'Making your link…'),
                ...(game.link
                  ? [{ link: game.link }, act('Copy the link', () => ui.copy()), act('Practise while you wait', () => game.practice())]
                  : []),
                act('Cancel the invite', () => game.cancel()),
              ],
            }
          : {
              h: heading,
              sub: boss ? `Up to four of you against ${next().name}, each in your own browser.` : 'You both play in your own browser.',
              big: 1,
              rows: [
                ...(game.problem ? [note(game.problem, 1)] : []),
                name,
                act('Make an invite link', () => game.host(boss ? 'boss' : '')),
                ...(boss ? [which(), weapon()] : []),
                note(
                  'Your browsers connect directly, so ' +
                    (boss ? 'you and each friend can see each other’s internet address.' : 'each can see the other’s internet address.') +
                    ' Play with people you trust.',
                ),
              ],
            };
  };
}
