// All bosses, in the order of the menu: those on the cards (catalog.js), with their rules once they are here. test/kits.test.mjs checks
// that nothing is missing. Online and in fight logs a boss goes by his id.
// What every boss gets here without asking: the Gods' offer (armed), and the menu's tips about the posture bar and the shockwave, unless he
// is calm, without a second phase. The rest of what all bosses share, such as God mode, the attack picker, the shockwave and the lock-on,
// comes with BossSim and his kit.
// parry: what the player parries, for the first tip; without it he brings that one himself. tips: one for each special attack. shock: his
// own words for the last one.
import { CHIEFS, ARENAS, arenaNumber } from '../definitions/catalog.js';
import { ENEMY_ROLES } from '../definitions/registry.js';
import { withShotgun } from './boss-gun.js';
const classes = {};
export const BOSSES = CHIEFS.map(({ tips, ...boss }) => ({
  ...boss,
  on: ARENAS[arenaNumber(boss.arena)].name,
  map: arenaNumber(boss.arena),
  get Sim() {
    const rules = ENEMY_ROLES[boss.id];
    return (classes[boss.id] ??= withShotgun(rules.Duel || rules.Sim));
  },
  get kit() {
    return ENEMY_ROLES[boss.id]?.kit;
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

export const bossIndexOf = id =>
  Math.max(
    0,
    BOSSES.findIndex(boss => boss.id === id),
  ); // an id from outside. validBossId: the same, and it stays an id
export const validBossId = id => BOSSES[bossIndexOf(id)].id;
