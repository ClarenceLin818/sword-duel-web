// The Map tab of the menu in a level.
import { MAP_PICTURES, handleMapInput, placeOfFighter } from '../../drawing/level-map.js';
import { el } from './page-elements.js';

// The map, see level-map.js. It fills the page, and ui.frame draws it. Which way the player looks doesn't turn it.
export function levelMapPage(ui) {
  const game = ui.G;
  return {
    h: game.land.name,
    sub: game.sim.freed ? game.land.after(game.sim.state) : game.sim.atTop ? `Beat ${game.land.boss}` : game.land.goal,
    wide: 1,
    rows: [
      {
        make: () => {
          const canvas = el('canvas', 'chart');
          canvas.setAttribute('role', 'img');
          canvas.setAttribute(
            'aria-label',
            `Map of ${game.land.name}` + (game.mates.length ? ', with you and your friends' : ', with you'),
          );
          handleMapInput(
            canvas,
            MAP_PICTURES[game.land.id],
            () => placeOfFighter(game.sim.land, game.sim.p),
            () => ui.look,
            to => {
              ui.look = to;
            },
          );
          return canvas;
        },
      },
    ],
  };
}
