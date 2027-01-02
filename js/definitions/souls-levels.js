// Levelling in the levels, asked for by Clarence after Dark Souls and Sekiro: beaten mobs give Souls, and Souls buy levels in the menu.
// Falling costs nothing: Souls and levels stay until the game starts again (Clarence). Every number of it is here.
// Everything a player has is plain numbers on their own fighter, so it is copied, sent and wound back with the rest of the state. Duels,
// practice and the boss fights know nothing of it.
import { RULES } from './fight-rules.js';

export const LEVELS = {
  // What a new level costs, the same on every map, because Souls and levels go along from map to map in a Run (run.js). What an enemy is
  // worth depends on the tier of the map, see TYPES in numbers.js. There is no limit to how many can be bought (Clarence), only to how many
  // Souls there are to collect. first: the price of the first one. more: how much more each further one costs than the one before
  // (Clarence: prices rise with every level).
  // Everybody on Orc Canyon, Kingsbell Road and the Road to the Shogun together is worth about twenty levels, six to eight per map. With
  // three maps per tier these prices have to be three times as high.
  costs: { first: 45, more: 10 },
};

// The four stats, in the order of the menu and of the buttons that buy them. gives: what one point adds. Damage and speed are shares of
// what the weapon has.
export const STATS = [
  { id: 'health', field: 'upHealth', name: 'Health', gives: 25 },
  { id: 'posture', field: 'upPosture', name: 'Posture', gives: 25 },
  { id: 'damage', field: 'upDamage', name: 'Weapon damage', gives: 0.15 },
  { id: 'speed', field: 'upSpeed', name: 'Attack speed', gives: 0.08 },
];

// The numbers a fighter has because of all this, for the check of a state that comes over the network.
export const NUMBERS = ['souls', 'buys', 'most', 'brim', 'force', 'fast', ...STATS.map(stat => stat.field)];
const [HEALTH, POSTURE, DAMAGE, SPEED] = STATS,
  KEPT = NUMBERS.filter(name => !['most', 'brim', 'force', 'fast'].includes(name));

export const points = (player, stat) => player[stat.field] || 0,
  bought = player => STATS.reduce((total, stat) => total + points(player, stat), 0),
  level = player => 1 + bought(player);
// costs: the prices, as above. What the next level costs.
export const price = (player, costs) => costs.first + costs.more * bought(player);
// What a stat is worth with this many points: health and posture in points, damage and speed as a factor.
export const worth = (stat, count) =>
  stat === HEALTH ? RULES.health + count * stat.gives : stat === POSTURE ? RULES.posture + count * stat.gives : 1 + count * stat.gives;
// Works out what the fighter's points give them. most, brim: full health and posture. force: how much harder the weapon hits. fast: how
// much faster it swings.
const applyStats = player =>
  Object.assign(player, {
    most: worth(HEALTH, points(player, HEALTH)),
    brim: worth(POSTURE, points(player, POSTURE)),
    force: worth(DAMAGE, points(player, DAMAGE)),
    fast: worth(SPEED, points(player, SPEED)),
  });

// A new fighter for a player: nothing learnt yet, or everything the one before had. souls: not spent. buys: the button that is down.
export const outfit = (player, previous) => {
  for (const name of KEPT) player[name] = previous?.[name] || 0;
  applyStats(player);
  player.health = player.most;
  return player;
};

// Why no level can be bought now, or ''.
export const refuses = (player, costs) => (player.souls < price(player, costs) ? 'poor' : '');
// A new level, whichever stat it goes to, also fills the health (Clarence).
export const buy = (player, stat, costs) => {
  if (refuses(player, costs)) return false;
  player.souls -= price(player, costs);
  player[stat.field]++;
  applyStats(player);
  player.health = player.most;
  return true;
};

// The same blow from somebody whose weapon hits harder. Whole tenths, so that every point counts and nothing is lost in the sum. Fists and
// the shotgun stay as they are.
export const harder = (player, blow, move) =>
  !(player.force > 1) || blow.punch || move === 'shotgun'
    ? blow
    : { ...blow, damage: Math.round(blow.damage * player.force * 10) / 10, posture: Math.round(blow.posture * player.force * 10) / 10 };
