// The chest class: what every chest on every map does. Asked for by Clarence, 31 Dec 2026, so that there can be other chests for other maps
// without writing one anew. A chest has four parts, and each can change without the others:
//   the chest itself   Chest, below: it stands in the way, opens, lets what is in it rise, and gives every player one of their own
//   its tier           CHEST_TIERS: which table it draws from. 1 stands on the way: found, or behind a group of mobs or a mini-boss. 2 only
//   stands
//   behind the boss
//   its look           CHEST_LOOKS: model, colours, how it opens, glow and sound. One for each map, on its card (chests), or for one chest
//   in its
//   place (look)
//   what is in it      LOOT_BY_TIER: a table for each tier, drawn by the seed of the game, so it is the same for everybody who plays
//   together, and
//   in every replay
// A map lists its chests in <name>-places.js as CHESTS, any number of them (up to 30): { tier, at, face, up, r, size, after, holds, look }.
// at, face: where it stands and the place it faces. up: the storey. r: how much room it takes. size: wide, deep, high, in metres. after: it
// can only be used once the boss is beaten. holds: always this, instead of the draw.
// How it is drawn is in chest-view.js.
import { ENEMY_TYPES } from '../definitions/numbers.js';
import { randomAt } from './run.js';
import { STEP_SECONDS } from './sim.js';
import { ITEMS_BY_ID, hasMost, giveItem } from '../definitions/items.js';
import { LEVELS } from '../definitions/catalog.js';
import { TOOL_RULES, giveTool } from './player-tools.js';

// near: how close the player has to stand. shows: how many seconds after it opens its treasure has come up. gives: how long that takes to
// reach whoever picks it up. button: the number for the map that means the button for both.
export const CHEST_RULES = { near: 1.75, shows: 0.57, gives: 0.3, button: 6 };

// ---------- what is in it ----------
// Asked for by Clarence, 30 Dec 2026: every chest holds something else each time, drawn from what chests of its tier can hold. The shotgun
// is never in one.
// Each line: item: its name in ITEMS_BY_ID. weight: how much likelier than one with weight 1. times: how many Souls: as many as a Tank on
// this map
// is worth, times one of these. from: only on maps of this tier and higher.
// Two chests of the same tier on a map never hold the same, unless there are more of them than things. Whoever already has as many of it as
// one can have finds Souls instead, see twice.
// In tier 2 there is nothing but Souls as long as there are no secondary weapons, so at least how many is left to chance.
export const LOOT_BY_TIER = {
  1: [
    { item: 'morepots', weight: 1 },
    { item: 'spin', weight: 1 },
    { item: 'souls', weight: 1, times: [1] },
  ],
  2: [{ item: 'souls', weight: 1, times: [3, 4, 5] }],
};

export const LEAST_SOULS = 30,
  soulsInChest = tier => ENEMY_TYPES.tank.souls[tier] || LEAST_SOULS; // LEAST_SOULS: on Scout Island, which has no Tanks
export const CHEST_TIERS = { 1: { loot: LOOT_BY_TIER[1] }, 2: { loot: LOOT_BY_TIER[2] } };
// One line out of a list, by a number from 0 to 1.
export function pickFrom(list, x) {
  let left = x * list.reduce((sum, entry) => sum + entry.weight, 0);
  for (const entry of list) if ((left -= entry.weight) < 0) return entry;
  return list.at(-1);
}

// seed: the game's. chests: as a map lists them, in its order. tier: the map's. What is in each: holds, and purse, how many Souls if it is
// Souls.
export function dealLoot(seed, chests, tier) {
  const left = {};
  return chests.map((chest, index) => {
    const highest = chest.tier || 1,
      chance = which => randomAt(seed ^ 0x5eed, index * 2 + which),
      can = () => CHEST_TIERS[highest].loot.filter(entry => tier >= (entry.from || 0));
    if (!left[highest]?.length) left[highest] = can();
    const holds = chest.holds || pickFrom(left[highest], chance(0)).item;
    left[highest] = left[highest].filter(entry => entry.item !== holds);
    const times = CHEST_TIERS[highest].loot.find(entry => entry.item === 'souls')?.times || [1];
    return { holds, purse: soulsInChest(tier) * times[Math.floor(chance(1) * times.length)] };
  });
}

// ---------- how it looks ----------
// shape: which model in chest-view.js. paint: its colours. opens: how far the lid goes back, in radians, how far past that it swings, and
// how many seconds it takes. sound: in audio.js.
// glow: every chest pulses slightly golden for as long as something in it waits for this player, asked for by Clarence. every: seconds from
// one pulse to the next. from, to: how strong it is.
// tiers: what is different on a chest of that tier. Meant for tier 2, larger and richer than the others; so far nothing is. scale: how much
// larger.
// A new look only says what is different from oak.
const OAK = {
  shape: 'barrel',
  paint: { wood: '#9A5B31', back: '#7F4727', iron: '#4A4658', brass: '#E9B44C', dark: '#2b2030', hole: '#2b2636' },
  opens: { far: 1.95, over: 0.1, takes: 0.45 },
  glow: { color: '#ffb52e', every: 2.2, from: 0.05, to: 0.34 },
  sound: 'chest',
  scale: 1,
  tiers: {},
};

export const CHEST_LOOKS = { oak: {} };
const joined = (base, change = {}) => ({
  ...base,
  ...change,
  paint: { ...base.paint, ...change.paint },
  opens: { ...base.opens, ...change.opens },
  glow: { ...base.glow, ...change.glow },
  tiers: { ...base.tiers, ...change.tiers },
});

// spot: the chest in its map's list. road: the map's id.
export function chestLookOf(spot, road = '') {
  const id = spot.look || LEVELS.find(level => level.id === road)?.chests || 'oak',
    look = joined(OAK, CHEST_LOOKS[id]);
  return joined(look, look.tiers[spot.tier || 1]);
}

// ---------- the chest itself ----------
// What the state holds: state.chestTimes: for each chest the seconds since it was opened, or -1. On a player: chestTakeTimes: for each
// chest the seconds since
// they picked up what is in it, or -1. chestsEmptied: a bit for each chest whose treasure is theirs. chestItemsOwned: a bit for each one
// that holds what they
// had already when they came to this map.
// The lists are always new ones when something changes, because earlier copies of the state still hold the last ones.
const set = (list, index, value) => list.map((x, position) => (position === index ? value : x));
export class Chest {
  // number: its number on the map, from 0. drawn: what dealt gave it. tier: the map's.
  constructor(spot, number, drawn, tier) {
    Object.assign(this, { spot, n: number, id: `chest ${number + 1}`, bit: 1 << number, instead: soulsInChest(tier), ...drawn });
  }
  open(state) {
    return state.chestTimes[this.n];
  }
  owns(player) {
    return !!(player.chestsEmptied & this.bit);
  }
  twice(player) {
    return !!(player.chestItemsOwned & this.bit);
  }
  taking(player) {
    return player.chestTakeTimes[this.n];
  }
  // What it is for this player, and how many Souls.
  gift(player) {
    return this.twice(player) ? 'souls' : this.holds;
  }
  worth(player) {
    return this.twice(player) ? this.instead : this.holds === 'souls' ? this.purse : 0;
  }
  waits(player, won) {
    return !this.owns(player) && this.taking(player) < 0 && (!this.spot.after || won);
  } // is there something to do with it for them?
  offer(state, player) {
    return this.open(state) < 0 ? 'Open the chest' : ITEMS_BY_ID[this.gift(player)].offer;
  }
  // The button: the first press opens it, the next one picks up what is in it, both asked for by Clarence. True if it has just been opened.
  press(state, player) {
    if (this.open(state) < 0) {
      state.chestTimes = set(state.chestTimes, this.n, 0);
      return true;
    }
    player.chestTakeTimes = set(player.chestTakeTimes, this.n, 0);
    return false;
  }
  // One step for one player. True when it has just reached them. A press while it is still coming up counts once it has.
  comes(state, player) {
    const time = this.taking(player);
    if (time >= 0 && time < 9 && this.open(state) >= CHEST_RULES.shows)
      player.chestTakeTimes = set(player.chestTakeTimes, this.n, time + STEP_SECONDS);
    return !this.owns(player) && this.taking(player) >= CHEST_RULES.gives;
  }
  // Then it is theirs for good. There is one in it for everybody. now: the fight's clock.
  empties(player, now) {
    const id = this.gift(player),
      amount = this.worth(player);
    player.chestsEmptied |= this.bit;
    if (id === 'souls') player.souls += amount;
    else if (TOOL_RULES[id]) giveTool(player, id, now);
    else giveItem(player, id);
    return { what: id, amount };
  }
}

// What a player has of so many chests before they touch any, and how the chests stand then. One step of their lids.
export const untouchedChests = count => ({ chestTakeTimes: Array(count).fill(-1), chestsEmptied: 0, chestItemsOwned: 0 }),
  shut = count => Array(count).fill(-1);
export const openLids = state => {
  if (state.chestTimes.some(time => time >= 0 && time < 9))
    state.chestTimes = state.chestTimes.map(time => (time >= 0 && time < 9 ? time + STEP_SECONDS : time));
};

// Which chests hold what somebody has already who comes with this bag.
export const chestsAlreadyKnown = (chests, bag) =>
  chests.reduce((count, chest) => (chest.holds !== 'souls' && hasMost({ bag }, chest.holds) ? count | chest.bit : count), 0);
// Whether these fields make sense when they come over the network: count chests.
const seconds = (list, count) => Array.isArray(list) && list.length === count && list.every(Number.isFinite),
  bits = (x, count) => Number.isInteger(x) && x >= 0 && x < 2 ** count;
export const isValidChestState = (state, us, count) =>
  seconds(state.chestTimes, count) &&
  us.every(player => seconds(player.chestTakeTimes, count) && bits(player.chestsEmptied, count) && bits(player.chestItemsOwned, count));
