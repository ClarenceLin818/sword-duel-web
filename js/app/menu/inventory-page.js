// The Inventory tab of the menu in a level.
import { ITEM, IDS, KIND, count, has, mostOf, keyOf } from '../../definitions/items.js';
import { TOOL } from '../../rules/player-tools.js';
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
    weaponId = player.w,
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
    const entry = TOOL[id] || ITEM[id],
      facts = {
        N: entry,
        god: sim.god,
        sim,
        key: keyOf(id, action => ui.key(action)),
        n: count(player, id),
        most: mostOf(player, id),
        heals: Math.round(player.most * (entry.heals || 0)),
        at: game.land.at,
      };
    return { ...facts, sub: ITEM[id].sub(facts), about: ITEM[id].about(facts) };
  };
  const listed = ROWS.flatMap(kind => {
    const mine = IDS.filter(id => ITEM[id].kind === kind && ITEM[id].no),
      rows = mine
        .filter(id => has(player, id) || ITEM[id].begins)
        .map(id => {
          const wording = words(id);
          return row(drawn('pic', all[id]), ITEM[id].name, wording.sub, wording.key, wording.about, !wording.n);
        }); // what one starts with is listed even when it is used up
    if (!rows.length && KIND[kind].empty && game.land.empty)
      rows.push(row(drawn('pic', all[mine[0]]), 'Empty', KIND[kind].empty, '', game.land.empty, true));
    return rows.length ? [{ head: KIND[kind].head }, ...rows] : [];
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
