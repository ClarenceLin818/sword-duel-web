// A Run, asked for by Clarence (29 Dec 2026): the maps of tier 1, 2 and 3 one after the other, with everything a player has learnt and
// earned. Scout Island is the tutorial and not part of it.
// Which maps: for each tier in tiers one is drawn from all levels of that tier (their cards say it, see levelsOfTier in catalog.js), when
// the Run
// starts. A seed decides, so the same one always gives the same maps. So far there is one level per tier. The host draws, and the list goes
// to the friends with everything else, see runCard.
// What a fall costs is decided in level-rules.js (falling in a Run): on tier 1 friends are back at the start soon, later on only a friend
// who throws a weapon at them brings them back, and the Run is over once everybody has fallen.
// What a Run is for the menus reads like one of the levels in boss-levels.js. No rules of a fight here.
import { LEVELS as ROADS, levelsOfTier } from '../definitions/catalog.js';
import { bagForNextMap, tidyBag } from '../definitions/items.js';
import { PLAYER_STATS, levelsBought, buyLevel, whyNoLevel, LEVELING_RULES } from '../definitions/souls-levels.js';

const TIERS = [1, 2, 3];
export const randomAt = (seed, index) => {
  let mixed = Math.imul(((seed | 0) + index * 0x9e3779b1) | 0, 0x6d2b79f5);
  mixed = Math.imul(mixed ^ (mixed >>> 15), 1 | mixed);
  return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
};

export const drawRun = seed =>
  TIERS.map((tier, index) => {
    const pool = levelsOfTier(tier);
    return pool[Math.floor(randomAt(seed, index) * pool.length)];
  });
// Before the draw the menus can only name a map if its tier has no other.
const only = tier => {
    const pool = levelsOfTier(tier);
    return pool.length === 1 ? ROADS.find(level => level.id === pool[0]) : null;
  },
  FIRST = only(TIERS[0]),
  LAST = only(TIERS.at(-1));
export const RUN_RULES = {
  id: 'run',
  page: 'run',
  friends: 'runroom',
  tiers: TIERS,
  stops: TIERS.map(tier => only(tier)?.name || `a map of tier ${tier}`),
  name: 'A Run',
  place: 'the Run',
  at: FIRST ? 'in ' + FIRST.name : 'on the first map',
  start: FIRST?.name || 'the first map',
  boss: LAST ? LAST.boss.replace(/^The /, 'the ') : 'the last boss',
  shared: 'You go through all three maps together.',
  loot: 'and there’s something in the chests for each of you',
};

// ---------- what goes along to the next map ----------
// Souls, levels, and of the bag whatever lasts for the whole Run, see lasts in items.js: so far the spin attack and the fourth healing pot.
// The Gods' shotgun is help against one boss and stays behind.
const NUMBERS = ['souls', ...PLAYER_STATS.map(stat => stat.field)];
export const packPlayer = player => ({
  ...Object.fromEntries(NUMBERS.map(field => [field, player[field]])),
  bag: bagForNextMap(player.bag),
});
// A pack that comes over the network, or none: only whole numbers that make sense, and nothing else.
export const tidyPlayerPack = pack => ({
  ...Object.fromEntries(
    NUMBERS.map(field => [field, Math.min(field === 'souls' ? 1e6 : 999, Math.max(0, Math.floor(+pack?.[field]) || 0))]),
  ),
  bag: tidyBag(pack?.bag),
});

// For a friend who joins in the middle of a Run: as many Souls as somebody else has had so far, not spent yet. Without them they would meet
// the enemies of tier 3 with nothing.
export const packForLatecomer = pack => {
  const tidy = tidyPlayerPack(pack),
    levels = levelsBought(tidy),
    { first, more } = LEVELING_RULES.costs;
  return tidyPlayerPack({ souls: tidy.souls + levels * first + (more * levels * (levels - 1)) / 2 });
};

// ---------- a single map, started from the menu ----------
// Clarence (30 Dec 2026): single maps follow the rules of a Run, and on tier 2 and 3 everybody starts with the levels they would most
// likely have by then. Scout Island, tier 0, is the tutorial and stays as it was.
// earned: by tier, the Souls that everybody on the maps before it is worth together, bosses included, hidden chests not: 565 in Orc Canyon
// and 920 on Kingsbell Road. test/run.test.mjs adds them up again. spends: what they are spent on, in this order and then from the
// beginning: about half on damage, then health. What is left over are Souls. The spin attack and the fourth pot are there to be found on
// the map.
export const LATECOMER_LEVELS = {
  earned: [0, 0, 565, 1485],
  spends: ['damage', 'health', 'damage', 'posture', 'damage', 'health', 'speed'],
};
export function packForTier(tier) {
  const player = { ...tidyPlayerPack(), souls: LATECOMER_LEVELS.earned[tier] || 0 };
  for (let index = 0; !whyNoLevel(player, LEVELING_RULES.costs); index++)
    buyLevel(
      player,
      PLAYER_STATS.find(stat => stat.id === LATECOMER_LEVELS.spends[index % LATECOMER_LEVELS.spends.length]),
      LEVELING_RULES.costs,
    );
  return tidyPlayerPack(player);
}

// The maps that were drawn, which of them it is, counted from 0, and the packs of so many players, as it goes over the network. Maps that
// can't
// be are drawn anew, from 0.
export const runCard = (card, count) => ({
  maps:
    Array.isArray(card?.maps) &&
    card.maps.length === TIERS.length &&
    TIERS.every((tier, index) => levelsOfTier(tier).includes(card.maps[index]))
      ? [...card.maps]
      : drawRun(0),
  at: Number.isInteger(card?.at) && TIERS[card.at] ? card.at : 0,
  packs: Array.from({ length: count }, (_, i) => tidyPlayerPack(card?.packs?.[i])),
});

// What everybody starts the next map with. olds: the numbers they had on the map before, or -1 for whoever is new. packs: by those numbers.
export const nextMapPacks = (olds, packs) => olds.map(old => (packs[old] ? tidyPlayerPack(packs[old]) : packForLatecomer(packs[0])));

// ---------- the portal and the teleport ----------
// near: how close one has to stand to go through. opens: seconds after the boss has fallen until one can.
export const PORTAL_RULES = { near: 2.4, opens: 1.6 };
// How everybody is taken away, seconds after it begins: one after the other, each apart later. rises: the light has come up round them.
// goes: they are gone, short after. fades: the light too. pale: the screen goes pale. total: the next map begins.
export const TELEPORT_TIMES = { each: 0.35, rises: 0.7, goes: 0.28, fades: 0.75, pale: 3.0, total: 3.6 };
const ease = x => {
  x = Math.min(1, Math.max(0, x));
  return x * x * (3 - 2 * x);
};

// index: which one of them, time: seconds since it began. light: how strong the light is, 0 to 1, wide: how wide, body: how much is left of
// them,
// 1 to 0.
export function teleportProgress(time, index) {
  const timing = TELEPORT_TIMES,
    passed = time - index * timing.each;
  if (time < 0 || passed < 0) return { light: 0, wide: 0, body: 1 };
  const out = (passed - timing.rises - timing.goes) / timing.fades;
  return {
    light: ease((passed / timing.rises) * 1.4) * (1 - ease(out)),
    wide: ease(passed / timing.rises) * (1 - 0.85 * ease(out)),
    body: 1 - ease((passed - timing.rises) / timing.goes),
  };
}
