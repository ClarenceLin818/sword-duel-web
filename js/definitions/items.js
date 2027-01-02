// The item class: everything a player can find, learn or carry besides the weapon in the hand. One record per item, in ITEM. The chests, the prompts, the big letters, the Inventory, the buttons, what goes over the network and what comes along in a Run all read it here.
// Asked for by Clarence, 31 Dec 2026, so that a change to how items work is made once. Only words, numbers and what a player carries: no drawing, and no rules of a fight.
//
// A new item is one record here and its model in item-view.js. If it does something at the press of a button, also its rules in player-tools.js, under the same name. To put it in chests: one line in LOOT in chests.js.

// ---------- the kinds ----------
// What all items of a kind share. An item can say otherwise for itself.
// key: the button of the kind in input.js, button: the same as Input.read gives it. A button belongs to a kind and never to an item, so more items need no more keys. As long as a player has only one item of a kind, that is the one the button uses, see slotted.
// head: over its rows in the Inventory. empty: there is a row for it too as long as the player has none, if the level says so (empty on its card). send: which field of the packed input carries its number (pack in sim.js).
// lasts: how long a player keeps it: 'map': until this map is over, 'run': on all maps of a Run, 'good': for ever, which needs the saved profile that doesn't exist yet. Falling never takes anything away.
// most: how many of it one can have. fight: false: never part of a fight, and so never in the bag.
export const KIND={
  used:{ head:'Healing', key:'Heal', button:'heal', send:'item', lasts:'map' },                                              // used up one by one, and full again at every start
  special:{ head:'Special attack', key:'Spin', button:'spin', send:'tool', lasts:'run', most:1, empty:'Not learned yet' },    // a move of the weapon in the hand, then a while until it is ready again
  secondary:{ head:'Secondary weapon', key:'', button:'', send:'tool', lasts:'run', most:1 },                                 // on the free arm. Nothing yet: the first one also brings its key
  weapon:{ head:'Secondary weapon', key:'Shotgun', button:'shotgun', send:'tool', lasts:'map', most:1 },                      // special weapons: a gift, never in a chest
  upgrade:{ lasts:'run', most:1 },                                                                                            // no button: it changes a number
  cosmetic:{ lasts:'good', most:1, fight:false },                                                                             // clothes and the like. Nothing yet: they belong in the profile
  souls:{ lasts:'map', most:0 } };                                                                                            // counted with the Souls the moment it is picked up, so never in the bag

// ---------- the items ----------
// no: its number in the packed input, 1 to 31, for each of the two fields on its own. Never give a number to another item. begins: how many a player starts with. adds: how many more of another item one can have with it.
// offer: what the prompt says when it lies there. got: the big letters, 'what|and what about it'. mark: the class on the page while a player has it. from: what it is called in the Inventory while there is none.
// sub, about: the small line and the explanation in the Inventory. What the words are made from: key: the player's button, god: God mode, sim, N: its numbers in player-tools.js or here, n and most: how many there are and can be, heals: how much health, at: where one starts again.
const ready=(god, N) => god?'Always ready in God mode':`Ready again after ${N.load} seconds`;
export const ITEM={
  // Healing pots, asked for by Clarence: three of them, each for half the player's health. at and total: when it works and when it is empty, in seconds. pace: how fast the player walks meanwhile. wait: how long a press is remembered.
  pot:{ kind:'used', no:1, name:'Healing pot', begins:3, most:3, heals:.5, at:.8, total:1.1, pace:.45, wait:.3,
    sub:o => `${o.n} of ${o.most} left. Heals ${o.heals}`, about:o => `Gives back half of your health. Being hit or dodging stops you, and then the pot stays full. All ${o.most} are refilled when you start again ${o.at}.` },
  morepots:{ kind:'upgrade', name:'Fourth healing pot', adds:{ pot:1 }, offer:'Pick up the healing pot', got:() => 'Healing pot|You carry four of them now' },
  spin:{ kind:'special', no:2, name:'Spin attack', mark:'armed3', offer:'Learn the spin attack', got:o => `Spin attack|${o.key||'Its button'} spins you round three times and hits everyone near you. ${ready(o.god,o.N)}`,
    sub:() => 'Three times round, three hits', about:o => `Spins you round three times with your weapon and hits everyone near you each time, on every side. It can’t be blocked or parried. Blows hurt you but don’t interrupt it, only a grab does. ${ready(o.god,o.N)}.` },
  gun:{ kind:'weapon', no:1, name:'Shotgun', mark:'armed2', offer:'Pick up the shotgun', got:o => `Shotgun|${o.key||'Its button'} fires it. ${ready(o.god,o.N)}`,
    sub:() => 'Never runs out', about:o => `Hits everyone up to ${o.N.far} metres in front of you, even if they block. ${ready(o.god,o.N)}. Levels don’t change it.` },
  souls:{ kind:'souls', name:'Souls', offer:'Pick up the Souls', got:o => `${o.sim.worth} Souls|Spend them on the Level tab of the menu` } };

export const IDS=Object.keys(ITEM), kindOf=id => KIND[ITEM[id].kind], of=(id, what) => ITEM[id][what]??kindOf(id)[what]; // of: from the item itself, or else from its kind
// Those that are used through the field for tools, for the places beside the bars.
export const TOOLS=IDS.filter(id => ITEM[id].no&&of(id,'send')==='tool').map(id => ({ id, name:ITEM[id].name, key:of(id,'key'), mark:ITEM[id].mark })), ITEMS=IDS.filter(id => ITEM[id].no&&of(id,'send')==='item').map(id => ({ id, name:ITEM[id].name, key:of(id,'key') }));
// The key of an item, as the player set it: name is ui.key.
export const keyOf=(id, name) => { const k=of(id,'key'); return k?name(k):''; };

// ---------- the bag ----------
// What a player carries: p.bag, how many of each item by its name. What isn't in it they haven't got. Always a new bag when something changes, because earlier copies of the fight's state still hold the last one.
export const count=(p, id) => p?.bag?.[id]||0, has=(p, id) => count(p,id)>0;
// How many of it this player can have.
export const mostOf=(p, id) => of(id,'most')+Object.keys(p?.bag||{}).reduce((n,k) => n+(ITEM[k].adds?.[id]||0)*p.bag[k],0);
export const full=(p, id) => count(p,id)>=mostOf(p,id);
const put=(p, id, n) => { const { [id]:_, ...rest }=p.bag||{}; p.bag=n>0?{ ...rest, [id]:n }:rest; };
// One more of it, or n, but never more than one can have. What it adds comes with it, full. Nothing that has no place in a fight.
export function gives(p, id, n=1) {
  if (of(id,'fight')===false||of(id,'kind')==='souls') return; put(p,id,Math.min(mostOf(p,id),count(p,id)+n)); for (const [k,m] of Object.entries(ITEM[id].adds||{})) put(p,k,Math.min(mostOf(p,k),count(p,k)+m)); }
export const takes=(p, id, n=1) => put(p,id,Math.max(0,count(p,id)-n));
// What a player starts with: everything out of the bag they had, if any, and what is used up is full again.
export function filled(bag={}) { const p={ bag:{ ...bag } }; for (const id of IDS) if (ITEM[id].begins) put(p,id,mostOf(p,id)); return p.bag; }
// What of a bag comes along to the next map of a Run.
export const along=bag => Object.fromEntries(Object.entries(bag||{}).filter(([id]) => of(id,'lasts')!=='map'));
// A bag that comes over the network: only what there is, in whole numbers, and no more than one can have.
export const fits=bag => !!bag&&typeof bag==='object'&&!Array.isArray(bag)&&Object.entries(bag).every(([id,n]) => Object.hasOwn(ITEM,id)&&of(id,'fight')!==false&&Number.isInteger(n)&&n>0)&&Object.keys(bag).every(id => bag[id]<=mostOf({ bag },id));
// The same out of a pack that somebody else sends, with everything left out that doesn't make sense.
export const tidyBag=bag => { const p={ bag:{} }; for (const id of IDS) if (of(id,'lasts')!=='map') { const n=bag&&Object.hasOwn(bag,id)?bag[id]:0; if (Number.isInteger(n)&&n>0) gives(p,id,n); } return along(p.bag); };

// ---------- the buttons ----------
// Which item the button of this kind uses. With two of a kind the player will have to choose one, and that choice belongs here. Somebody who has none asks for the first one there is, and the rules say no.
export const slotted=(p, kind) => { const all=IDS.filter(id => ITEM[id].kind===kind&&ITEM[id].no); return all.find(id => has(p,id))??all[0]; };
// The numbers for the packed input from the buttons that are down (i, from Input.read). The first kind of the list wins if two are down that go by the same field.
const ORDER=['weapon','secondary','special','used'];
export function sent(p, i) { const o={ tool:0, item:0 }; for (const k of ORDER) { const { button, send }=KIND[k]; if (button&&i[button]&&!o[send]) o[send]=ITEM[slotted(p,k)].no; } return o; }
// Does this input ask for that item?
export const asked=(i, id) => i[of(id,'send')]===ITEM[id].no;
