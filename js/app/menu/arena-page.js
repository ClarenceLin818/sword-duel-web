// Choosing the map of a duel.
import { ARENA_CHOICES } from '../settings.js';

export function arenaPage({ game, note, settings }) {
  return () => {
    const guest = game.mode === 'net' && game.me > 0;
    return {
      h: 'Map',
      rows: [
        ...(guest ? [note('The host picks the map.')] : []),
        ...ARENA_CHOICES.map((map, i) => ({ map: i, on: i === (game.mode === 'title' ? settings().map : game.sim.state.map), no: guest })),
      ],
    };
  };
}
