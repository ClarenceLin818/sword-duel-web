// The Inventory tab of the menu in a level.
import { ITEMS_BY_ID, ITEM_IDS, ITEM_KINDS, countOf, hasItem, mostAllowed, keyOfItem } from '../../definitions/items.js';
import { TOOL_RULES } from '../../rules/player-tools.js';
import { el, drawn } from './page-elements.js';

const POT =
  '<svg viewBox="0 0 64 64" aria-hidden="true"><path class="o" d="M23 3h18v18l15 16v13L45 62H19L8 50V37l15-16z"/>' +
  '<path class="g" d="M27 13h10v11l3 4H24l3-4z"/><path class="c" d="M26 6h12v7H26z"/>' +
  '<path class="r" d="M23 29h18l11 11v8l-9 10H21l-9-10v-8z"/></svg>';

// Everything the player carries, one row for each item with a button, in the order of the kinds (items.js), and the weapon last. It is a
// list to read: pointing at something explains it. pics: the pictures of the items.
const ROWS = ['used', 'special', 'secondary', 'weapon'];
export function inventoryPage(ui, pics) {
  const game = ui.G,
    sim = game.sim,
    player = sim.p,
    weaponId = player.weapon,
    say = text => {
      document.querySelector('#info').innerHTML = '';
      document.querySelector('#info').append(el('p', '', text));
    },
    name = weaponId[0].toUpperCase() + weaponId.slice(1),
    all = { pot: POT, ...pics };
  const row = (pic, title, sub, key, text, off) => ({
    make: () => {
      const element = el('button', 'row bag' + (off ? ' off' : '')),
        label = el('span', '', title);
      element.type = 'button';
      label.append(el('small', '', sub));
      element.append(pic, label);
      if (key) element.append(el('kbd', '', key));
      element.onclick = element.onfocus = element.onmouseenter = () => say(text);
      return element;
    },
  });
  // The words of an item, from its record.
  const words = id => {
    const entry = TOOL_RULES[id] || ITEMS_BY_ID[id],
      facts = {
        N: entry,
        god: sim.god,
        sim,
        key: keyOfItem(id, action => ui.key(action)),
        n: countOf(player, id),
        most: mostAllowed(player, id),
        heals: Math.round(player.maxHealth * (entry.heals || 0)),
        at: game.land.at,
      };
    return { ...facts, sub: ITEMS_BY_ID[id].sub(facts), about: ITEMS_BY_ID[id].about(facts) };
  };
  const listed = ROWS.flatMap(kind => {
    const mine = ITEM_IDS.filter(id => ITEMS_BY_ID[id].kind === kind && ITEMS_BY_ID[id].no),
      rows = mine
        .filter(id => hasItem(player, id) || ITEMS_BY_ID[id].begins)
        .map(id => {
          const wording = words(id);
          return row(drawn('pic', all[id]), ITEMS_BY_ID[id].name, wording.sub, wording.key, wording.about, !wording.n);
        }); // what one starts with is listed even when it is used up
    if (!rows.length && ITEM_KINDS[kind].empty && game.land.empty)
      rows.push(row(drawn('pic', all[mine[0]]), 'Empty', ITEM_KINDS[kind].empty, '', game.land.empty, true));
    return rows.length ? [{ head: ITEM_KINDS[kind].head }, ...rows] : [];
  });
  const img = el('span', 'pic wide'),
    i = el('img');
  i.src = `img/l-${weaponId}.png`;
  i.alt = '';
  img.append(i);
  return {
    h: 'Inventory',
    info: () => say(words('pot').about),
    rows: [
      ...listed,
      { head: 'Weapon' },
      row(
        img,
        name,
        player.armed ? 'In your hand' : 'On the floor',
        ui.key('Attack'),
        player.armed
          ? `Your main weapon. The Level tab makes it stronger and faster, and the Menu tab changes it.`
          : 'Walk over it to pick it up.',
      ),
    ],
  };
}
