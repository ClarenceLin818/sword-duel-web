// What is in the chests. Asked for by Clarence, 30 Dec 2026: every chest on every map holds something else each time, drawn from what chests of its tier can hold.
// Tier 1 stands on the way: found, or behind a group of mobs or a mini-boss. Tier 2 only stands behind the boss. The shotgun is never in a chest.
// The draw goes by the seed of the game, so it is the same for everybody who plays together, and in every replay. There is one of it for each player.
import { TYPES } from './numbers.js';
import { roll } from './run.js';

// pot: a fourth healing pot. spin: the spin attack. souls: Souls. A new special attack or, for tier 2, a secondary weapon only has to be added here, to TREASURES in island.js and to TREASURE in shotgun.js.
export const POOLS={ 1:['pot','spin','souls'], 2:['souls'] };
// How many Souls: as many as a Tank on this map is worth, times one of these. In tier 2 there is nothing but Souls as long as there are no secondary weapons, so at least how many is left to chance.
export const PURSES={ 1:[1], 2:[3,4,5] }, LEAST=30; // LEAST: on Scout Island, which has no Tanks
export const purseOf=tier => TYPES.tank.souls[tier]||LEAST;
// seed: the game's. chests: [{ tier }], in the order of the map. tier: the map's. Two chests of the same tier never hold the same, unless there are more of them than things. A chest with holds in its place always holds that.
export function dealt(seed, chests, tier) {
  const left={}; return chests.map((c,n) => {
    const t=c.tier||1, one=(list, k) => list[Math.floor(roll(seed^0x5EED,n*2+k)*list.length)]; if (!left[t]?.length) left[t]=[...POOLS[t]];
    const holds=c.holds||one(left[t],0); left[t]=left[t].filter(k => k!==holds); return { holds, purse:purseOf(tier)*one(PURSES[t],1) }; }); }
