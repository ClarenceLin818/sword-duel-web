// Asks before the map changes, because the duel starts again.
import { MAPS } from '../settings.js';

export function arenaChangePage({ ask, ui, game, settings }) {
  return () =>
    ask(
      `Change to ${MAPS[ui.want][0]}?`,
      game.mode === 'net'
        ? `The ${game.brawl ? 'match' : 'duel'} starts again from round 1, for ${game.brawl ? 'everyone' : 'both of you'}.`
        : 'The duel starts again from round 1.',
      'Stay',
      'Change map',
      () => {
        settings().map = ui.want;
        game.save();
        if (game.mode === 'ai') game.restart(`Now on ${MAPS[ui.want][0]}.`);
        else ui.close();
      },
    );
}
