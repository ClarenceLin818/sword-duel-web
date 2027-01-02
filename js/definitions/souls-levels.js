// Levelling in the levels, asked for by Clarence after Dark Souls and Sekiro: beaten mobs give Souls, and Souls buy levels in the menu.
// Falling costs nothing: Souls and levels stay until the game starts again (Clarence). Every number of it is here.
// Everything a player has is plain numbers on their own fighter, so it is copied, sent and wound back with the rest of the state. Duels,
// practice and the boss fights know nothing of it.
import { FIGHT_RULES } from './fight-rules.js';

export const LEVELING_RULES = {
  // What a new level costs, the same on every map, because Souls and levels go along from map to map in a Run (run.js). What an enemy is
  // worth depends on the tier of the map, see ENEMY_TYPES in numbers.js. There is no limit to how many can be bought (Clarence), only to
  // how many
  // Souls there are to collect. first: the price of the first one. more: how much more each further one costs than the one before
  // (Clarence: prices rise with every level).
  // Everybody on Orc Canyon, Kingsbell Road and the Road to the Shogun together is worth about twenty levels, six to eight per map. With
  // three maps per tier these prices have to be three times as high.
  costs: { first: 45, more: 10 },
};

// The four stats, in the order of the menu and of the buttons that buy them. gives: what one point adds. Damage and speed are shares of
// what the weapon has.
export const PLAYER_STATS = [
  { id: 'health', field: 'healthPoints', name: 'Health', gives: 25 },
  { id: 'posture', field: 'posturePoints', name: 'Posture', gives: 25 },
  { id: 'damage', field: 'damagePoints', name: 'Weapon damage', gives: 0.15 },
  { id: 'speed', field: 'speedPoints', name: 'Attack speed', gives: 0.08 },
];

// The numbers a fighter has because of all this, for the check of a state that comes over the network.
export const LEVEL_FIELDS = [
  'souls',
  'levelButtonHeld',
  'maxHealth',
  'maxPosture',
  'damageFactor',
  'attackSpeedFactor',
  ...PLAYER_STATS.map(stat => stat.field),
];
const [HEALTH, POSTURE, DAMAGE, SPEED] = PLAYER_STATS,
  KEPT = LEVEL_FIELDS.filter(name => !['maxHealth', 'maxPosture', 'damageFactor', 'attackSpeedFactor'].includes(name));

export const pointsIn = (player, stat) => player[stat.field] || 0,
  levelsBought = player => PLAYER_STATS.reduce((total, stat) => total + pointsIn(player, stat), 0),
  playerLevel = player => 1 + levelsBought(player);
// costs: the prices, as above. What the next level costs.
export const levelPrice = (player, costs) => costs.first + costs.more * levelsBought(player);
// What a stat is worth with this many points: health and posture in points, damage and speed as a factor.
export const statWorth = (stat, count) =>
  stat === HEALTH
    ? FIGHT_RULES.health + count * stat.gives
    : stat === POSTURE
      ? FIGHT_RULES.posture + count * stat.gives
      : 1 + count * stat.gives;
// Works out what the fighter's points give them. maxHealth, maxPosture: full health and posture. damageFactor: how much harder the weapon
// hits. attackSpeedFactor: how
// much faster it swings.
const applyStats = player =>
  Object.assign(player, {
    maxHealth: statWorth(HEALTH, pointsIn(player, HEALTH)),
    maxPosture: statWorth(POSTURE, pointsIn(player, POSTURE)),
    damageFactor: statWorth(DAMAGE, pointsIn(player, DAMAGE)),
    attackSpeedFactor: statWorth(SPEED, pointsIn(player, SPEED)),
  });

// A new fighter for a player: nothing learnt yet, or everything the one before had. souls: not spent. levelButtonHeld: the button that is
// down.
export const carryLevelsOver = (player, previous) => {
  for (const name of KEPT) player[name] = previous?.[name] || 0;
  applyStats(player);
  player.health = player.maxHealth;
  return player;
};

// Why no level can be bought now, or ''.
export const whyNoLevel = (player, costs) => (player.souls < levelPrice(player, costs) ? 'poor' : '');
// A new level, whichever stat it goes to, also fills the health (Clarence).
export const buyLevel = (player, stat, costs) => {
  if (whyNoLevel(player, costs)) return false;
  player.souls -= levelPrice(player, costs);
  player[stat.field]++;
  applyStats(player);
  player.health = player.maxHealth;
  return true;
};

// The same blow from somebody whose weapon hits harder. Whole tenths, so that every point counts and nothing is lost in the sum. Fists and
// the shotgun stay as they are.
export const damageWithLevels = (player, blow, move) =>
  !(player.damageFactor > 1) || blow.punch || move === 'shotgun'
    ? blow
    : {
        ...blow,
        damage: Math.round(blow.damage * player.damageFactor * 10) / 10,
        posture: Math.round(blow.posture * player.damageFactor * 10) / 10,
      };
