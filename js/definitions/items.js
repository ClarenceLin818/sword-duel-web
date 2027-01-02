// The item class: everything a player can find, learn or carry besides the weapon in the hand. One record per item, in ITEMS_BY_ID. The
// chests,
// the prompts, the big letters, the Inventory, the buttons, what goes over the network and what comes along in a Run all read it here.
// Asked for by Clarence, 31 Dec 2026, so that a change to how items work is made once. Only words, numbers and what a player carries: no
// drawing, and no rules of a fight.
//
// A new item is one record here and its model in item-view.js. If it does something at the press of a button, also its rules in
// player-tools.js, under the same name. To put it in chests: one line in LOOT_BY_TIER in chests.js.

// ---------- the kinds ----------
// What all items of a kind share. An item can say otherwise for itself.
// key: the button of the kind in input.js, button: the same as Input.read gives it. A button belongs to a kind and never to an item, so
// more items need no more keys. As long as a player has only one item of a kind, that is the one the button uses, see itemInSlot.
// head: over its rows in the Inventory. empty: there is a row for it too as long as the player has none, if the level says so (empty on its
// card). send: which field of the packed input carries its number (packInput in sim.js).
// lasts: how long a player keeps it: 'map': until this map is over, 'run': on all maps of a Run, 'good': for ever, which needs the saved
// profile that doesn't exist yet. Falling never takes anything away.
// most: how many of it one can have. fight: false: never part of a fight, and so never in the bag.
export const ITEM_KINDS = {
  used: { head: 'Healing', key: 'Heal', button: 'heal', send: 'item', lasts: 'map' }, // used up one by one, and full again at every start
  // a move of the weapon in the hand, then a while until it is ready again
  special: { head: 'Special attack', key: 'Spin', button: 'spin', send: 'tool', lasts: 'run', most: 1, empty: 'Not learned yet' },
  // on the free arm. Nothing yet: the first one also brings its key
  secondary: { head: 'Secondary weapon', key: '', button: '', send: 'tool', lasts: 'run', most: 1 },
  // special weapons: a gift, never in a chest
  weapon: { head: 'Secondary weapon', key: 'Shotgun', button: 'shotgun', send: 'tool', lasts: 'map', most: 1 },
  upgrade: { lasts: 'run', most: 1 }, // no button: it changes a number
  cosmetic: { lasts: 'good', most: 1, fight: false }, // clothes and the like. Nothing yet: they belong in the profile
  souls: { lasts: 'map', most: 0 },
}; // counted with the Souls the moment it is picked up, so never in the bag

// ---------- the items ----------
// no: its number in the packed input, 1 to 31, for each of the two fields on its own. Never give a number to another item. begins: how many
// a player starts with. adds: how many more of another item one can have with it.
// offer: what the prompt says when it lies there. got: the big letters, 'what|and what about it'. mark: the class on the page while a
// player has it. from: what it is called in the Inventory while there is none.
// sub, about: the small line and the explanation in the Inventory. What the words are made from: key: the player's button, god: God mode,
// sim, N: its numbers in player-tools.js or here, n and most: how many there are and can be, heals: how much health, at: where one starts
// again.
const readyText = (god, numbers) => (god ? 'Always ready in God mode' : `Ready again after ${numbers.load} seconds`);
export const ITEMS_BY_ID = {
  // Healing pots, asked for by Clarence: three of them, each for half the player's health. at and total: when it works and when it is
  // empty, in seconds. pace: how fast the player walks meanwhile. wait: how long a press is remembered.
  pot: {
    kind: 'used',
    no: 1,
    name: 'Healing pot',
    begins: 3,
    most: 3,
    heals: 0.5,
    at: 0.8,
    total: 1.1,
    pace: 0.45,
    wait: 0.3,
    sub: info => `${info.n} of ${info.most} left. Heals ${info.heals}`,
    about: info =>
      `Gives back half of your health. Being hit or dodging stops you, and then the pot stays full. All ${info.most} are refilled when you start again ${info.at}.`,
  },
  morepots: {
    kind: 'upgrade',
    name: 'Fourth healing pot',
    adds: { pot: 1 },
    offer: 'Pick up the healing pot',
    got: () => 'Healing pot|You carry four of them now',
  },
  spin: {
    kind: 'special',
    no: 2,
    name: 'Spin attack',
    mark: 'armed3',
    offer: 'Learn the spin attack',
    got: info =>
      `Spin attack|${info.key || 'Its button'} spins you round three times and hits everyone near you. ${readyText(info.god, info.N)}`,
    sub: () => 'Three times round, three hits',
    about: info =>
      `Spins you round three times with your weapon and hits everyone near you each time, on every side. It can’t be blocked or parried. Blows hurt you but don’t interrupt it, only a grab does. ${readyText(info.god, info.N)}.`,
  },
  gun: {
    kind: 'weapon',
    no: 1,
    name: 'Shotgun',
    mark: 'armed2',
    offer: 'Pick up the shotgun',
    got: info => `Shotgun|${info.key || 'Its button'} fires it. ${readyText(info.god, info.N)}`,
    sub: () => 'Never runs out',
    about: info =>
      `Hits everyone up to ${info.N.far} metres in front of you, even if they block. ${readyText(info.god, info.N)}. Levels don’t change it.`,
  },
  souls: {
    kind: 'souls',
    name: 'Souls',
    offer: 'Pick up the Souls',
    got: info => `${info.sim.worth} Souls|Spend them on the Level tab of the menu`,
  },
};

export const ITEM_IDS = Object.keys(ITEMS_BY_ID),
  itemKindOf = id => ITEM_KINDS[ITEMS_BY_ID[id].kind],
  itemValue = (id, what) => ITEMS_BY_ID[id][what] ?? itemKindOf(id)[what]; // of: from the item itself, or else from its kind
// Those that are used through the field for tools, for the places beside the bars.
export const TOOLS = ITEM_IDS.filter(id => ITEMS_BY_ID[id].no && itemValue(id, 'send') === 'tool').map(id => ({
    id,
    name: ITEMS_BY_ID[id].name,
    key: itemValue(id, 'key'),
    mark: ITEMS_BY_ID[id].mark,
  })),
  ITEMS = ITEM_IDS.filter(id => ITEMS_BY_ID[id].no && itemValue(id, 'send') === 'item').map(id => ({
    id,
    name: ITEMS_BY_ID[id].name,
    key: itemValue(id, 'key'),
  }));
// The key of an item, as the player set it: name is ui.key.
export const keyOfItem = (id, name) => {
  const key = itemValue(id, 'key');
  return key ? name(key) : '';
};

// ---------- the bag ----------
// What a player carries: player.bag, how many of each item by its name. What isn't in it they haven't got. Always a new bag when something
// changes, because earlier copies of the fight's state still hold the last one.
export const countOf = (player, id) => player?.bag?.[id] || 0,
  hasItem = (player, id) => countOf(player, id) > 0;
// How many of it this player can have.
export const mostAllowed = (player, id) =>
  itemValue(id, 'most') +
  Object.keys(player?.bag || {}).reduce((total, other) => total + (ITEMS_BY_ID[other].adds?.[id] || 0) * player.bag[other], 0);
export const hasMost = (player, id) => countOf(player, id) >= mostAllowed(player, id);
const setAmount = (player, id, amount) => {
  const { [id]: _, ...rest } = player.bag || {};
  player.bag = amount > 0 ? { ...rest, [id]: amount } : rest;
};

// One more of it, or that amount, but never more than one can have. What it adds comes with it, full. Nothing that has no place in a fight.
export function giveItem(player, id, amount = 1) {
  if (itemValue(id, 'fight') === false || itemValue(id, 'kind') === 'souls') return;
  setAmount(player, id, Math.min(mostAllowed(player, id), countOf(player, id) + amount));
  for (const [other, extra] of Object.entries(ITEMS_BY_ID[id].adds || {}))
    setAmount(player, other, Math.min(mostAllowed(player, other), countOf(player, other) + extra));
}

export const takeItem = (player, id, amount = 1) => setAmount(player, id, Math.max(0, countOf(player, id) - amount));
// What a player starts with: everything out of the bag they had, if any, and what is used up is full again.
export function startingBag(bag = {}) {
  const player = { bag: { ...bag } };
  for (const id of ITEM_IDS) if (ITEMS_BY_ID[id].begins) setAmount(player, id, mostAllowed(player, id));
  return player.bag;
}

// What of a bag comes along to the next map of a Run.
export const bagForNextMap = bag => Object.fromEntries(Object.entries(bag || {}).filter(([id]) => itemValue(id, 'lasts') !== 'map'));
// A bag that comes over the network: only what there is, in whole numbers, and no more than one can have.
export const isValidBag = bag =>
  !!bag &&
  typeof bag === 'object' &&
  !Array.isArray(bag) &&
  Object.entries(bag).every(
    ([id, amount]) => Object.hasOwn(ITEMS_BY_ID, id) && itemValue(id, 'fight') !== false && Number.isInteger(amount) && amount > 0,
  ) &&
  Object.keys(bag).every(id => bag[id] <= mostAllowed({ bag }, id));
// The same out of a pack that somebody else sends, with everything left out that doesn't make sense.
export const tidyBag = bag => {
  const player = { bag: {} };
  for (const id of ITEM_IDS)
    if (itemValue(id, 'lasts') !== 'map') {
      const amount = bag && Object.hasOwn(bag, id) ? bag[id] : 0;
      if (Number.isInteger(amount) && amount > 0) giveItem(player, id, amount);
    }
  return bagForNextMap(player.bag);
};

// ---------- the buttons ----------
// Which item the button of this kind uses. With two of a kind the player will have to choose one, and that choice belongs here. Somebody
// who has none asks for the first one there is, and the rules say no.
export const itemInSlot = (player, kind) => {
  const choices = ITEM_IDS.filter(id => ITEMS_BY_ID[id].kind === kind && ITEMS_BY_ID[id].no);
  return choices.find(id => hasItem(player, id)) ?? choices[0];
};

// The numbers for the packed input from the buttons that are down (input, from Input.read). The first kind of the list wins if two are down
// that go by the same field.
const ORDER = ['weapon', 'secondary', 'special', 'used'];
export function itemUsedByInput(player, input) {
  const numbers = { tool: 0, item: 0 };
  for (const kind of ORDER) {
    const { button, send } = ITEM_KINDS[kind];
    if (button && input[button] && !numbers[send]) numbers[send] = ITEMS_BY_ID[itemInSlot(player, kind)].no;
  }
  return numbers;
}

// Does this input ask for that item?
export const inputAsksFor = (input, id) => input[itemValue(id, 'send')] === ITEMS_BY_ID[id].no;
