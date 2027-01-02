// A level or a Run with friends: the invite, and the waiting room.
import { comeback } from './menu-parts.js';
import { RUN_RULES } from '../../rules/run.js';

export function levelFriendsPage({ game, pick, ui, note, open, act, back, name, weapon, room }) {
  return level => {
    const mine = game.hosting && game.hostKind === level.id,
      hard = pick('Difficulty', 'diff', ['Easy', 'Normal', 'Hard']),
      on = game.mode === 'net' && !ui.over;
    if (game.hosting && !mine)
      return {
        h: `${level.name} with friends`,
        big: 1,
        rows: [note(open()), act('Cancel the invite', () => game.cancel()), act('Back', back)],
      };
    if (!mine)
      return {
        h: `${level.name} with friends`,
        sub: 'Up to four of you together, each in your own browser.',
        big: 1,
        rows: [
          ...(game.problem ? [note(game.problem, 1)] : []),
          name,
          act('Make an invite link', () => game.host(level.id)),
          hard,
          weapon(),
          note(
            level.shared +
              ' Each enemy goes for whoever he sees or whoever hits him. Everyone has their own three healing pots, ' +
              level.loot +
              '.',
          ),
          note(
            `${level.tier !== 0 ? comeback(level) : `If you fall, you’re back ${level.at} after a few seconds while the others go on.`} ` +
              `You can’t hurt each other. Every enemy has more health and hits harder the more of you there are. ` +
              `${level === RUN_RULES ? 'The boss' : level.boss} waits until all of you have come across, unless somebody walks up to him.`,
          ),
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
              ...(game.room.length > 1
                ? [
                    act(
                      on
                        ? level === RUN_RULES && game.run
                          ? 'Start this map again with everyone here'
                          : 'Start again with everyone here'
                        : 'Start ' + level.at,
                      () => game.startParty(),
                    ),
                  ]
                : []),
              act('Copy the link', () => ui.copy()),
              ...room(),
              hard,
              weapon(),
              ...(game.mode === 'title'
                ? [act('Play alone while you wait', () => (level === RUN_RULES ? game.startRun() : game.explore(level)))]
                : []),
            ]
          : [note('Making your link…')]),
        ...(game.mode === 'net' ? [] : [act(game.room.length > 1 ? 'Close the waiting room' : 'Cancel the invite', () => game.cancel())]),
        ...(game.mode === 'title' ? [] : [act('Back', back)]),
      ],
    };
  };
}
