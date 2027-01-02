// All bosses, in the order of the menu: those on the cards (catalog.js), with their rules once they are here. test/kits.test.mjs checks
// that nothing is missing. Online and in fight logs a boss goes by his id.
// What every boss gets here without asking: the Gods' offer (armed), and the menu's tips about the posture bar and the shockwave, unless he
// is calm, without a second phase. The rest of what all bosses share, such as God mode, the attack picker, the shockwave and the lock-on,
// comes with BossSim and his kit.
// parry: what the player parries, for the first tip; without it he brings that one himself. tips: one for each special attack. shock: his
// own words for the last one.
import { CHIEFS, ARENAS, arenaNo } from '../definitions/catalog.js';
import { CAST } from '../definitions/registry.js';
import { armed } from './boss-gun.js';
const classes = {};
export const BOSSES = CHIEFS.map(({ tips, ...boss }) => ({
  ...boss,
  on: ARENAS[arenaNo(boss.arena)].name,
  map: arenaNo(boss.arena),
  get Sim() {
    const rules = CAST[boss.id];
    return (classes[boss.id] ??= armed(rules.Duel || rules.Sim));
  },
  get kit() {
    return CAST[boss.id]?.kit;
  },
  tips: [
    ...(boss.parry
      ? [
          `Parry his ${boss.parry} to throw him back and fill his posture bar. ` +
            `When it’s full he drops to one knee: run up and attack for a critical strike.`,
        ]
      : []),
    ...tips,
    ...(boss.calm
      ? []
      : [
          boss.shock ||
            'At half health a shockwave runs out from him in a ring. ' +
              'It hurts, throws you back and can’t be blocked, parried or jumped: roll or dash through it, or get far away.',
        ]),
  ],
}));

export const bossNo = id =>
  Math.max(
    0,
    BOSSES.findIndex(boss => boss.id === id),
  ); // an id from outside. bossOf: the same, and it stays an id
export const bossOf = id => BOSSES[bossNo(id)].id;
