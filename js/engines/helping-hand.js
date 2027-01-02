// The Gods' offer, asked for by Clarence: whoever dies to the same boss five times is asked whether they want a helping hand. Yes puts the
// shotgun on the ground in front of them, No tells them they have chosen correctly.
// The deaths are counted on this player's own computer, in the boss fights and the levels together. Only the answer goes through the
// buttons, so a fight still plays back exactly. The shotgun itself is Scout Island's, see level-rules.js, and boss-gun.js for the boss
// fights.
import { hasItem, giveItem } from '../definitions/items.js';
export const GIFT_RULES = {
  after: 5, // deaths to the same boss
  asks: 'The Gods offer you a helping hand, do you accept?',
  well: ['You have chosen correctly,', 'time to Git Gud'],
  // The numbers for the map that mean "lay it down", and, in a boss fight, "it was mine in the last try already". On the levels the first
  // one is also Respawn, but that only counts in God mode, where nobody dies.
  gives: 8,
  has: 2,
  ahead: 2.3,
  beside: 1,
  // how far in front of the player it lies and how far to the right, where their own back doesn't hide it, and how near they have to be to
  // pick it up, in metres
  near: 2.7,
  holds: 0.6, // seconds before the question can be answered, because whoever has just died may still be pressing buttons
};

export const NO_GIFT = { boon: false, boonX: 0, boonZ: 0 }; // what a player has of it: does it lie there for them, and where
// Lays the shotgun in front of this player, as far as can(x, z) lets them walk there.
export function layGift(player, can, x = player.x, z = player.z) {
  if (hasItem(player, 'gun') || player.boon) return false;
  player.boon = true;
  player.boonX = x;
  player.boonZ = z;
  const sin = Math.sin(player.face),
    cos = Math.cos(player.face);
  for (let share = 1; share > 0.2; share -= 0.1) {
    const ahead = GIFT_RULES.ahead * share,
      beside = GIFT_RULES.beside * share,
      giftX = x + sin * ahead - cos * beside,
      giftZ = z + cos * ahead + sin * beside;
    if (can(giftX, giftZ)) {
      player.boonX = giftX;
      player.boonZ = giftZ;
      break;
    }
  }
  return true;
}

// Can this player pick it up from where they stand?
export const isNearGift = player =>
  !!player?.boon &&
  !hasItem(player, 'gun') &&
  player.state !== 'dead' &&
  !(player.air >= 0) &&
  Math.hypot(player.x - player.boonX, player.z - player.boonZ) <= GIFT_RULES.near;
// The button that opens chests picks it up, once for each press. True when it has just been picked up. used: as in level-rules.js.
export function pickUpGift(player, press, now) {
  if (!press || player.used || player.state !== 'free' || !isNearGift(player)) return false;
  Object.assign(player, { used: true, boon: false, ready: now });
  giveItem(player, 'gun');
  return true;
}

// ---------- counting ----------
// fell: how often this player died to each boss, by his name. True when that makes it time to ask.
export function countDeath(fell, name) {
  const count = Math.max(0, Math.floor(+fell[name]) || 0) + 1;
  fell[name] = count;
  return count >= GIFT_RULES.after;
}
