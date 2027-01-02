// A Run, asked for by Clarence (29 Dec 2026): the maps of tier 1, 2 and 3 one after the other, with everything a player has learnt and earned. Scout Island is the tutorial and not part of it.
// Which maps: for each tier in tiers one is drawn from all levels of that tier (their cards say it, see poolOf in catalog.js), when the Run starts. A seed decides, so the same one always gives the same maps. So far there is one level per tier. The host draws, and the list goes to the friends with everything else, see runCard.
// What a fall costs is decided in level-rules.js (falling in a Run): on tier 1 friends are back at the start soon, later on only a friend who throws a weapon at them brings them back, and the Run is over once everybody has fallen.
// What a Run is for the menus reads like one of the levels in boss-levels.js. No rules of a fight here.
import { LEVELS as ROADS, poolOf } from '../definitions/catalog.js';
import { along, tidyBag } from '../definitions/items.js';
import { STATS, bought, buy, refuses, LEVELS } from '../definitions/souls-levels.js';

const TIERS=[1,2,3]; export const roll=(seed, n) => { let s=Math.imul((seed|0)+n*0x9E3779B1|0,0x6D2B79F5); s=Math.imul(s^s>>>15,1|s); return ((s^s>>>14)>>>0)/4294967296; };
export const drawn=seed => TIERS.map((t,n) => { const pool=poolOf(t); return pool[Math.floor(roll(seed,n)*pool.length)]; });
// Before the draw the menus can only name a map if its tier has no other.
const only=t => { const pool=poolOf(t); return pool.length===1?ROADS.find(l => l.id===pool[0]):null; }, FIRST=only(TIERS[0]), LAST=only(TIERS.at(-1));
export const RUN={ id:'run', page:'run', friends:'runroom', tiers:TIERS, stops:TIERS.map(t => only(t)?.name||`a map of tier ${t}`),
  name:'A Run', place:'the Run', at:FIRST?'in '+FIRST.name:'on the first map', start:FIRST?.name||'the first map', boss:LAST?LAST.boss.replace(/^The /,'the '):'the last boss',
  shared:'You go through all three maps together.', loot:'and there’s something in the chests for each of you' };

// ---------- what goes along to the next map ----------
// Souls, levels, and of the bag whatever lasts for the whole Run, see lasts in items.js: so far the spin attack and the fourth healing pot. The Gods' shotgun is help against one boss and stays behind.
const NUMBERS=['souls',...STATS.map(s => s.field)];
export const packed=p => ({ ...Object.fromEntries(NUMBERS.map(k => [k,p[k]])), bag:along(p.bag) });
// A pack that comes over the network, or none: only whole numbers that make sense, and nothing else.
export const tidyPack=q => ({ ...Object.fromEntries(NUMBERS.map(k => [k,Math.min(k==='souls'?1e6:999,Math.max(0,Math.floor(+q?.[k])||0))])), bag:tidyBag(q?.bag) });
// For a friend who joins in the middle of a Run: as many Souls as somebody else has had so far, not spent yet. Without them they would meet the enemies of tier 3 with nothing.
export const latecomer=q => { const p=tidyPack(q), n=bought(p), { first, more }=LEVELS.costs; return tidyPack({ souls:p.souls+n*first+more*n*(n-1)/2 }); };

// ---------- a single map, started from the menu ----------
// Clarence (30 Dec 2026): single maps follow the rules of a Run, and on tier 2 and 3 everybody starts with the levels they would most likely have by then. Scout Island, tier 0, is the tutorial and stays as it was.
// earned: by tier, the Souls that everybody on the maps before it is worth together, bosses included, hidden chests not: 565 in Orc Canyon and 920 on Kingsbell Road. test/run.test.mjs adds them up again. spends: what they are spent on, in this order and then from the beginning: about half on damage, then health. What is left over are Souls. The spin attack and the fourth pot are there to be found on the map.
export const AHEAD={ earned:[0,0,565,1485], spends:['damage','health','damage','posture','damage','health','speed'] };
export function geared(tier) { const p={ ...tidyPack(), souls:AHEAD.earned[tier]||0 }; for (let n=0;!refuses(p,LEVELS.costs);n++) buy(p,STATS.find(s => s.id===AHEAD.spends[n%AHEAD.spends.length]),LEVELS.costs); return tidyPack(p); }

// The maps that were drawn, which of them it is, counted from 0, and the packs of n players, as it goes over the network. Maps that can't be are drawn anew, from 0.
export const runCard=(r, n) => ({ maps:Array.isArray(r?.maps)&&r.maps.length===TIERS.length&&TIERS.every((t,k) => poolOf(t).includes(r.maps[k]))?[...r.maps]:drawn(0), at:Number.isInteger(r?.at)&&TIERS[r.at]?r.at:0, packs:Array.from({ length:n },(_,i) => tidyPack(r?.packs?.[i])) });
// What everybody starts the next map with. olds: the numbers they had on the map before, or -1 for whoever is new. packs: by those numbers.
export const handOver=(olds, packs) => olds.map(o => packs[o]?tidyPack(packs[o]):latecomer(packs[0]));

// ---------- the portal and the teleport ----------
// near: how close one has to stand to go through. opens: seconds after the boss has fallen until one can.
export const PORTAL={ near:2.4, opens:1.6 };
// How everybody is taken away, seconds after it begins: one after the other, each apart later. rises: the light has come up round them. goes: they are gone, short after. fades: the light too. pale: the screen goes pale. total: the next map begins.
export const TELEPORT={ each:.35, rises:.70, goes:.28, fades:.75, pale:3.0, total:3.6 };
const ease=x => { x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); };
// n: which one of them, t: seconds since it began. light: how strong the light is, 0 to 1, wide: how wide, body: how much is left of them, 1 to 0.
export function beamed(t, n) { const T=TELEPORT, u=t-n*T.each; if (t<0||u<0) return { light:0, wide:0, body:1 }; const out=(u-T.rises-T.goes)/T.fades; return { light:ease(u/T.rises*1.4)*(1-ease(out)), wide:ease(u/T.rises)*(1-.85*ease(out)), body:1-ease((u-T.rises)/T.goes) }; }
