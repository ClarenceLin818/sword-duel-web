// Choosing a weapon.
import { WEAPON_IDS } from '../../rules/sim.js';

export function weaponPage({ inHand, ui, game, settings }) {
  return () => ({
    h: 'Weapon',
    info: 1,
    rows: WEAPON_IDS.map(id => ({
      wpn: id,
      hand: id === inHand(),
      floor: !ui.over && game.mode !== 'title' && !game.sim.state.fighters[game.me].armed,
      next: id === settings().wep && id !== inHand(),
    })),
  });
}
