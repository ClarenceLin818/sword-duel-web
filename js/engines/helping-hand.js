// The Gods' offer, asked for by Clarence: whoever dies to the same boss five times is asked whether they want a helping hand. Yes puts the shotgun on the ground in front of them, No tells them they have chosen correctly.
// The deaths are counted on this player's own computer, in the boss fights and the levels together. Only the answer goes through the buttons, so a fight still plays back exactly. The shotgun itself is Scout Island's, see level-rules.js, and boss-gun.js for the boss fights.
import { has, gives } from '../definitions/items.js';
export const GIFT={
  after:5, // deaths to the same boss
  asks:'The Gods offer you a helping hand, do you accept?', well:['You have chosen correctly,','time to Git Gud'],
  // The numbers for the map that mean "lay it down", and, in a boss fight, "it was mine in the last try already". On the levels the first one is also Respawn, but that only counts in God mode, where nobody dies.
  gives:8, has:2,
  ahead:2.3, beside:1, near:2.7, // how far in front of the player it lies and how far to the right, where their own back doesn't hide it, and how near they have to be to pick it up, in metres
  holds:.6, // seconds before the question can be answered, because whoever has just died may still be pressing buttons
};
export const PLAIN={ boon:false, boonX:0, boonZ:0 }; // what a player has of it: does it lie there for them, and where
// Lays the shotgun in front of player p, as far as can(x, z) lets them walk there.
export function lays(p, can, x=p.x, z=p.z) {
  if (has(p,'gun')||p.boon) return false; p.boon=true; p.boonX=x; p.boonZ=z;
  const s=Math.sin(p.face), c=Math.cos(p.face); for (let k=1;k>.2;k-=.1) { const a=GIFT.ahead*k, b=GIFT.beside*k, u=x+s*a-c*b, v=z+c*a+s*b; if (can(u,v)) { p.boonX=u; p.boonZ=v; break; } } return true; }
// Can this player pick it up from where they stand?
export const nearGift=p => !!p?.boon&&!has(p,'gun')&&p.state!=='dead'&&!(p.air>=0)&&Math.hypot(p.x-p.boonX,p.z-p.boonZ)<=GIFT.near;
// The button that opens chests picks it up, once for each press. True when it has just been picked up. used: as in level-rules.js.
export function picks(p, press, now) { if (!press||p.used||p.state!=='free'||!nearGift(p)) return false; Object.assign(p,{ used:true, boon:false, ready:now }); gives(p,'gun'); return true; }

// ---------- counting ----------
// fell: how often this player died to each boss, by his name. True when that makes it time to ask.
export function died(fell, name) { const n=Math.max(0,Math.floor(+fell[name])||0)+1; fell[name]=n; return n>=GIFT.after; }
