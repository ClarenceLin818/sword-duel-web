// Choosing the map of a duel.
import { MAPS } from '../settings.js';

export function arenaPage({ game, note, settings }) {
  return () => {
    const guest = game.mode === 'net' && game.me > 0;
    return {
      h: 'Map',
      rows: [
        ...(guest ? [note('The host picks the map.')] : []),
        ...MAPS.map((map, i) => ({ map: i, on: i === (game.mode === 'title' ? settings().map : game.sim.s.map), no: guest })),
      ],
    };
  };
}
