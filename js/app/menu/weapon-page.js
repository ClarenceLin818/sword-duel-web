// Choosing a weapon.
import { WEAPON_IDS } from '../../rules/sim.js';

export function weaponPage({ inHand, ui, game, settings }) {
  return () => ({
    h: 'Weapon',
    info: 1,
    rows: WEAPON_IDS.map(k => ({
      wpn: k,
      hand: k === inHand(),
      floor: !ui.over && game.mode !== 'title' && !game.sim.s.f[game.me].armed,
      next: k === settings().wep && k !== inHand(),
    })),
  });
}
