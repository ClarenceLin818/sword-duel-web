// What somebody sees who has opened an invite link.
import { levelOrRunById, levelById } from '../../engines/boss-levels.js';
import { RUN_RULES } from '../../rules/run.js';

export function joinPage({ game, act, note, name, go, ui }) {
  return () =>
    game.joining
      ? { h: 'Joining…', sub: 'Connecting to your friend’s browser.', big: 1, rows: [act('Cancel', () => game.cancel())] }
      : {
          h: game.problem ? 'Couldn’t join' : 'You’re invited',
          sub: game.problem
            ? ''
            : levelOrRunById(game.invited)
              ? `A friend wants to ` +
                `${game.invited === RUN_RULES.id ? 'go on a Run through three maps' : `cross ${levelById(game.invited).name}`} with you, ` +
                `up to four of you together.`
              : game.invited
                ? `A friend wants to fight ${game.invited === 'boss' ? 'the boss with you' : 'you, up to four players at once'}.`
                : 'A friend wants to duel you.',
          big: 1,
          rows: [
            ...(game.problem ? [note(game.problem, 1)] : []),
            name,
            act(game.problem ? 'Try again' : game.invited ? 'Join the waiting room' : 'Join the duel', () => game.join()),
            go('How to play', 'how'),
            act('Not now', () => {
              game.problem = '';
              ui.root('title');
            }),
          ],
        };
}
