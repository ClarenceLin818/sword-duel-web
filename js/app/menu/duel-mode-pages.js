// The menu of a duel, in practice and online: paused, over, and when somebody leaves.
import { pausedPage } from './paused-page.js';

export function createDuelPages(parts) {
  const { game, go, act, ask, Foe, foe, note, weapon, map } = parts;
  return {
    paused: () =>
      pausedPage(parts, {
        back: 'Back to the duel',
        rows:
          game.mode === 'ai'
            ? [
                go('Opponent', 'foe'),
                weapon(),
                map(),
                act('Restart duel', () => game.restart('The duel starts again from round 1.')),
              ]
            : [weapon(), map()],
        leavePractice: 'Leave practice',
        leaveOnline: 'Leave duel',
      }),
    result: () => {
      const { wins } = game.sim.s,
        mine = wins[game.me],
        theirs = wins[1 - game.me];
      return {
        h: mine > theirs ? 'You win' : 'You lose',
        sub: `${mine} – ${theirs}. Best of five against ${game.mode === 'ai' ? game.mob.the : foe()}.`,
        big: 1,
        rows: [
          act(game.again ? `Waiting for ${foe()}…` : 'Rematch', () => game.rematch()),
          ...(game.mode === 'ai' ? [go('Choose another opponent', 'practice')] : []),
          weapon(),
          ...(game.mode === 'net' && game.me === 1 ? [] : [map()]),
          go('Inspect the fight', 'insp'),
          go('Settings', 'sound'),
          game.mode === 'ai' ? act('Leave practice', () => game.leave()) : go('Leave duel', 'leave'),
        ],
      };
    },
    left: () => ({
      h: 'Opponent left',
      sub: `The duel is over. ${Foe()} has disconnected.`,
      big: 1,
      rows: [
        ...(game.hosting ? [note('Your invite link still works, so they can join again.')] : []),
        go('Inspect the fight', 'insp'),
        act('Leave duel', () => game.leave()),
        go('Settings', 'sound'),
      ],
    }),
    leave: () => ask('Leave the duel?', `${Foe()} wins if you leave now.`, 'Stay', 'Leave duel', () => game.leave()),
  };
}
