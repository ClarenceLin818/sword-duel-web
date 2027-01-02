// The menu of a free-for-all or a team fight: paused, over, and when somebody leaves.
import { pausedPage } from './paused-page.js';

export function createBrawlPages(parts, fight) {
  const { ui, game, go, act, ask, note, weapon, map, late, unsure } = parts;
  return {
    paused: () =>
      pausedPage(parts, {
        back: 'Back to the fight',
        rows: [weapon(), map(), ...(game.net?.me === 0 ? [go('Waiting room', 'pvp', `${game.room.length} of 4`)] : [])],
        leavePractice: 'Leave practice',
        leaveOnline: 'Leave the fight',
      }),
    result: () => {
      const { sim } = game,
        winner = sim.s.last,
        isTeamFight = sim.opts.team,
        hasWon = winner === fight.side,
        isHost = game.net?.me === 0,
        winnerName = isTeamFight ? fight.sideNames[1 - fight.side] : fight.nameOf(Math.max(0, winner));
      return {
        h: hasWon ? (isTeamFight ? 'Your team wins' : 'You win') : `${winnerName} wins`,
        sub: `${fight.scoreWords}. First to three rounds.`,
        big: 1,
        rows: [
          ...(sim.settled()
            ? [note('Everyone on the other side has left.')]
            : [act(game.again ? `Waiting for ${unsure()}…` : 'Rematch', () => game.rematch())]),
          ...(game.net ? [go('Waiting room', 'pvp', isHost && late().length ? `${late().length} waiting` : '')] : []),
          weapon(),
          ...(isHost ? [map()] : []),
          go('Inspect the fight', 'insp'),
          go('Settings', 'sound'),
          go('Leave the fight', 'leave'),
        ],
      };
    },
    left: () => ({
      h: 'The match is over',
      sub: game.why,
      big: 1,
      rows: [
        ...(game.hosting ? [go('Waiting room', 'pvp', `${game.room.length || 1} of 4`)] : []),
        go('Inspect the fight', 'insp'),
        act('Leave the fight', () => game.leave()),
        go('Settings', 'sound'),
      ],
    }),
    leave: () => {
      const whileOn = game.me
        ? 'The others play on without you.'
        : 'You’re the host. If you leave, the match is over for everyone.';
      const text = ui.over ? 'The others can go on without you.' : whileOn;
      return ask('Leave the fight?', text, 'Stay', 'Leave the fight', () => game.leave());
    },
  };
}
