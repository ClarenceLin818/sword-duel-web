// Asks before the map changes, because the duel starts again.
import { ARENA_CHOICES } from '../settings.js';

export function arenaChangePage({ ask, ui, game, settings }) {
  return () =>
    ask(
      `Change to ${ARENA_CHOICES[ui.want][0]}?`,
      game.mode === 'net'
        ? game.fight.mapChange
        : 'The duel starts again from round 1.',
      'Stay',
      'Change map',
      () => {
        settings().map = ui.want;
        game.save();
        if (game.mode === 'ai') game.restart(`Now on ${ARENA_CHOICES[ui.want][0]}.`);
        else ui.close();
      },
    );
}
