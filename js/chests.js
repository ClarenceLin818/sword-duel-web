// The chest class: what every chest on every map does. Asked for by Clarence, 31 Dec 2026, so that there can be other chests for other maps without writing one anew. A chest has four parts, and each can change without the others:
//   the chest itself   Chest, below: it stands in the way, opens, lets what is in it rise, and gives every player one of their own
//   its tier           TIER: which table it draws from. 1 stands on the way: found, or behind a group of mobs or a mini-boss. 2 only stands behind the boss
//   its look           LOOK: model, colours, how it opens, glow and sound. One for each map, on its card (chests), or for one chest in its place (look)
//   what is in it      LOOT: a table for each tier, drawn by the seed of the game, so it is the same for everybody who plays together, and in every replay
// A map lists its chests in js/<name>-places.js as CHESTS, any number of them (up to 30): { tier, at, face, up, r, size, after, holds, look }. at, face: where it stands and the place it faces. up: the storey. r: how much room it takes. size: wide, deep, high, in metres. after: it can only be used once the boss is beaten. holds: always this, instead of the draw.
// How it is drawn is in chest-view.js.
import { TYPES } from './numbers.js';
import { roll } from './run.js';
import { STEP } from './sim.js';
import { ITEM, full, gives } from './items.js';
import { LEVELS } from './catalog.js';
import { TOOL, given } from './tools.js';

// near: how close the player has to stand. shows: how many seconds after it opens its treasure has come up. gives: how long that takes to reach whoever picks it up. button: the number for the map that means the button for both.
export const BOX={ near:1.75, shows:.57, gives:.3, button:6 };

// ---------- what is in it ----------
// Asked for by Clarence, 30 Dec 2026: every chest holds something else each time, drawn from what chests of its tier can hold. The shotgun is never in one.
// Each line: item: its name in ITEM. weight: how much likelier than one with weight 1. times: how many Souls: as many as a Tank on this map is worth, times one of these. from: only on maps of this tier and higher.
// Two chests of the same tier on a map never hold the same, unless there are more of them than things. Whoever already has as many of it as one can have finds Souls instead, see twice.
// In tier 2 there is nothing but Souls as long as there are no secondary weapons, so at least how many is left to chance.
export const LOOT={ 1:[{ item:'morepots', weight:1 },{ item:'spin', weight:1 },{ item:'souls', weight:1, times:[1] }], 2:[{ item:'souls', weight:1, times:[3,4,5] }] };
export const LEAST=30, purseOf=tier => TYPES.tank.souls[tier]||LEAST; // LEAST: on Scout Island, which has no Tanks
export const TIER={ 1:{ loot:LOOT[1] }, 2:{ loot:LOOT[2] } };
// One line out of a list, by a number from 0 to 1.
export function picked(list, x) { let left=x*list.reduce((n,e) => n+e.weight,0); for (const e of list) if ((left-=e.weight)<0) return e; return list.at(-1); }
// seed: the game's. chests: as a map lists them, in its order. tier: the map's. What is in each: holds, and purse, how many Souls if it is Souls.
export function dealt(seed, chests, tier) {
  const left={}; return chests.map((c,n) => {
    const t=c.tier||1, chance=k => roll(seed^0x5EED,n*2+k), can=() => TIER[t].loot.filter(e => tier>=(e.from||0)); if (!left[t]?.length) left[t]=can();
    const holds=c.holds||picked(left[t],chance(0)).item; left[t]=left[t].filter(e => e.item!==holds); const times=TIER[t].loot.find(e => e.item==='souls')?.times||[1]; return { holds, purse:purseOf(tier)*times[Math.floor(chance(1)*times.length)] }; }); }

// ---------- how it looks ----------
// shape: which model in chest-view.js. paint: its colours. opens: how far the lid goes back, in radians, how far past that it swings, and how many seconds it takes. sound: in audio.js.
// glow: every chest pulses slightly golden for as long as something in it waits for this player, asked for by Clarence. every: seconds from one pulse to the next. from, to: how strong it is.
// tiers: what is different on a chest of that tier. Meant for tier 2, larger and richer than the others; so far nothing is. scale: how much larger.
// A new look only says what is different from oak.
const OAK={ shape:'barrel', paint:{ wood:'#9A5B31', back:'#7F4727', iron:'#4A4658', brass:'#E9B44C', dark:'#2b2030', hole:'#2b2636' }, opens:{ far:1.95, over:.10, takes:.45 }, glow:{ color:'#ffb52e', every:2.2, from:.05, to:.34 }, sound:'chest', scale:1, tiers:{} };
export const LOOK={ oak:{} };
const joined=(a, b={}) => ({ ...a, ...b, paint:{ ...a.paint, ...b.paint }, opens:{ ...a.opens, ...b.opens }, glow:{ ...a.glow, ...b.glow }, tiers:{ ...a.tiers, ...b.tiers } });
// spot: the chest in its map's list. road: the map's id.
export function lookOf(spot, road='') { const id=spot.look||LEVELS.find(l => l.id===road)?.chests||'oak', L=joined(OAK,LOOK[id]); return joined(L,L.tiers[spot.tier||1]); }

// ---------- the chest itself ----------
// What the state holds: s.lids: for each chest the seconds since it was opened, or -1. On a player: takes: for each chest the seconds since they picked up what is in it, or -1. emptied: a bit for each chest whose treasure is theirs. had: a bit for each one that holds what they had already when they came to this map.
// The lists are always new ones when something changes, because earlier copies of the state still hold the last ones.
const set=(list, n, v) => list.map((x,k) => k===n?v:x);
export class Chest {
  // n: its number on the map, from 0. drawn: what dealt gave it. tier: the map's.
  constructor(spot, n, drawn, tier) { Object.assign(this,{ spot, n, id:`chest ${n+1}`, bit:1<<n, instead:purseOf(tier), ...drawn }); }
  open(s) { return s.lids[this.n]; }
  owns(p) { return !!(p.emptied&this.bit); }
  twice(p) { return !!(p.had&this.bit); }
  taking(p) { return p.takes[this.n]; }
  // What it is for this player, and how many Souls.
  gift(p) { return this.twice(p)?'souls':this.holds; }
  worth(p) { return this.twice(p)?this.instead:this.holds==='souls'?this.purse:0; }
  waits(p, won) { return !this.owns(p)&&this.taking(p)<0&&(!this.spot.after||won); } // is there something to do with it for them?
  offer(s, p) { return this.open(s)<0?'Open the chest':ITEM[this.gift(p)].offer; }
  // The button: the first press opens it, the next one picks up what is in it, both asked for by Clarence. True if it has just been opened.
  press(s, p) { if (this.open(s)<0) { s.lids=set(s.lids,this.n,0); return true; } p.takes=set(p.takes,this.n,0); return false; }
  // One step for one player. True when it has just reached them. A press while it is still coming up counts once it has.
  comes(s, p) { const t=this.taking(p); if (t>=0&&t<9&&this.open(s)>=BOX.shows) p.takes=set(p.takes,this.n,t+STEP); return !this.owns(p)&&this.taking(p)>=BOX.gives; }
  // Then it is theirs for good. There is one in it for everybody. now: the fight's clock.
  empties(p, now) { const id=this.gift(p), amount=this.worth(p); p.emptied|=this.bit; if (id==='souls') p.souls+=amount; else if (TOOL[id]) given(p,id,now); else gives(p,id); return { what:id, amount }; }
}
// What a player has of n chests before they touch any, and how the chests stand then. One step of their lids.
export const untouched=n => ({ takes:Array(n).fill(-1), emptied:0, had:0 }), shut=n => Array(n).fill(-1);
// A spot can say pace: 2, and its lid opens twice as fast.
export const lidsOn=(s, spots) => { if (s.lids.some(t => t>=0&&t<9)) s.lids=s.lids.map((t,n) => t>=0&&t<9?t+STEP*(spots[n].pace||1):t); };
// Which chests hold what somebody has already who comes with this bag.
export const known=(chests, bag) => chests.reduce((n,c) => c.holds!=='souls'&&full({ bag },c.holds)?n|c.bit:n,0);
// Whether these fields make sense when they come over the network: n chests.
const seconds=(list, n) => Array.isArray(list)&&list.length===n&&list.every(Number.isFinite), bits=(x, n) => Number.isInteger(x)&&x>=0&&x<2**n;
export const sound=(s, us, n) => seconds(s.lids,n)&&us.every(p => seconds(p.takes,n)&&bits(p.emptied,n)&&bits(p.had,n));
