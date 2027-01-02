// The Map tab of the menu in a level.
import { PICTURES, handle, whereIs } from '../../drawing/level-map.js';
import { el } from './page-elements.js';

// The map, see level-map.js. It fills the page, and ui.frame draws it. Which way the player looks doesn't turn it.
export function levelMapPage(ui) {
  const G = ui.G;
  return {
    h: G.land.name,
    sub: G.sim.freed ? G.land.after(G.sim.s) : G.sim.atTop ? `Beat ${G.land.boss}` : G.land.goal,
    wide: 1,
    rows: [
      {
        make: () => {
          const e = el('canvas', 'chart');
          e.setAttribute('role', 'img');
          e.setAttribute('aria-label', `Map of ${G.land.name}` + (G.mates.length ? ', with you and your friends' : ', with you'));
          handle(
            e,
            PICTURES[G.land.id],
            () => whereIs(G.sim.land, G.sim.p),
            () => ui.look,
            to => {
              ui.look = to;
            },
          );
          return e;
        },
      },
    ],
  };
}
