// The Inventory tab of the menu in a level.
import { ITEM, IDS, KIND, count, has, mostOf, keyOf } from '../../definitions/items.js';
import { TOOL } from '../../rules/player-tools.js';
import { el, drawn } from './page-elements.js';

const POT =
  '<svg viewBox="0 0 64 64" aria-hidden="true"><path class="o" d="M23 3h18v18l15 16v13L45 62H19L8 50V37l15-16z"/><path class="g" d="M27 13h10v11l3 4H24l3-4z"/><path class="c" d="M26 6h12v7H26z"/><path class="r" d="M23 29h18l11 11v8l-9 10H21l-9-10v-8z"/></svg>';

// Everything the player carries, one row for each item with a button, in the order of the kinds (items.js), and the weapon last. It is a
// list to read: pointing at something explains it. pics: the pictures of the items.
const ROWS = ['used', 'special', 'secondary', 'weapon'];
export function inventoryPage(ui, pics) {
  const G = ui.G,
    sim = G.sim,
    p = sim.p,
    W = p.w,
    say = t => {
      document.querySelector('#info').innerHTML = '';
      document.querySelector('#info').append(el('p', '', t));
    },
    name = W[0].toUpperCase() + W.slice(1),
    all = { pot: POT, ...pics };
  const row = (pic, title, sub, key, text, off) => ({
    make: () => {
      const e = el('button', 'row bag' + (off ? ' off' : '')),
        t = el('span', '', title);
      e.type = 'button';
      t.append(el('small', '', sub));
      e.append(pic, t);
      if (key) e.append(el('kbd', '', key));
      e.onclick = e.onfocus = e.onmouseenter = () => say(text);
      return e;
    },
  });
  // The words of an item, from its record.
  const words = id => {
    const N = TOOL[id] || ITEM[id],
      o = {
        N,
        god: sim.god,
        sim,
        key: keyOf(id, a => ui.key(a)),
        n: count(p, id),
        most: mostOf(p, id),
        heals: Math.round(p.most * (N.heals || 0)),
        at: G.land.at,
      };
    return { ...o, sub: ITEM[id].sub(o), about: ITEM[id].about(o) };
  };
  const listed = ROWS.flatMap(k => {
    const mine = IDS.filter(id => ITEM[id].kind === k && ITEM[id].no),
      rows = mine
        .filter(id => has(p, id) || ITEM[id].begins)
        .map(id => {
          const w = words(id);
          return row(drawn('pic', all[id]), ITEM[id].name, w.sub, w.key, w.about, !w.n);
        }); // what one starts with is listed even when it is used up
    if (!rows.length && KIND[k].empty && G.land.empty)
      rows.push(row(drawn('pic', all[mine[0]]), 'Empty', KIND[k].empty, '', G.land.empty, true));
    return rows.length ? [{ head: KIND[k].head }, ...rows] : [];
  });
  const img = el('span', 'pic wide'),
    i = el('img');
  i.src = `img/l-${W}.png`;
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
        p.armed ? 'In your hand' : 'On the floor',
        ui.key('Attack'),
        p.armed
          ? `Your main weapon. The Level tab makes it stronger and faster, and the Menu tab changes it.`
          : 'Walk over it to pick it up.',
      ),
    ],
  };
}
