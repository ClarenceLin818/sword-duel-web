// The Level tab of the menu in a level: what the Souls buy. The rules are in souls-levels.js.
import { ARMS } from '../../rules/sim.js';
import { STATS, points, level, price, worth, refuses, harder } from '../../definitions/souls-levels.js';
import { el, drawn } from './page-elements.js';
import { BADGE } from '../souls-bar.js';

const share = x => `+${Math.round((x - 1) * 100)}%`,
  shown = (stat, n) => (({ damage: share, speed: share })[stat.id] || Math.round)(worth(stat, n));
const WHY = {
  poor: sim => `You need ${price(sim.p, sim.costs) - sim.p.souls} more Souls.`,
  chased: () => 'Not while somebody is after you.',
};
const whyNot = sim => {
  const why = refuses(sim.p, sim.costs) || (sim.calm ? '' : 'chased');
  return why && WHY[why](sim);
};

// One stat: its points, and what it is worth now and after the next one.
function row(ui, stat, k) {
  const sim = ui.G.sim,
    p = sim.p,
    n = points(p, stat),
    no = whyNot(sim),
    e = el('button', 'row stat' + (no ? ' dim' : '') + (ui.fresh?.id === stat.id && performance.now() < ui.fresh.till ? ' up' : ''));
  e.type = 'button';
  e.dataset.stat = stat.id;
  const count = el('span', 'points' + (n ? ' on' : ''), n),
    now = shown(stat, n),
    v = el('span', 'worth', `${now} → `);
  v.append(el('b', '', shown(stat, n + 1))); // count: how many points the stat has. There is no most
  e.append(el('span', '', stat.name), count, v);
  e.setAttribute(
    'aria-label',
    `${stat.name}, ${n} ${n === 1 ? 'point' : 'points'}, ${now}, next ${shown(stat, n + 1)}${no ? '. ' + no : ''}`,
  );
  e.onclick = () => {
    const no = whyNot(ui.G.sim);
    if (no) ui.toast(no);
    else ui.G.buy(k);
  };
  return e;
}
export function levelUpPage(ui) {
  const sim = ui.G.sim,
    p = sim.p,
    purse = () => {
      const e = el('div', 'purse');
      e.append(drawn('badge', BADGE), el('b', '', p.souls), el('span', '', 'Souls'), el('em', '', `Next level up: ${price(p, sim.costs)}`));
      return e;
    };
  return {
    h: `Level ${level(p)}`,
    big: 1,
    info: () => weaponInfo(p),
    rows: [
      { make: purse },
      ...(sim.calm ? [] : [{ note: 'You can only level up while nobody is after you.', warn: 1 }]),
      ...STATS.map((s, k) => ({ make: () => row(ui, s, k) })),
      { note: 'Each level up also fills your health.' + (ui.G.mode === 'net' ? '' : ' You keep Souls and levels until you start again.') },
    ],
  };
}
// What the weapon in hand does with these levels. The mark on a bar is the weapon without them.
function weaponInfo(p) {
  const m = ARMS[p.w].M.slash1,
    h = harder(p, m, 'slash1'),
    B = [
      ['Damage of a hit', h.damage, m.damage, v => v / 20, v => +v.toFixed(1)],
      ['Time to first hit', m.hit / p.fast, m.hit, v => 0.25 / v, v => v.toFixed(2) + ' s'],
    ],
    name = p.w[0].toUpperCase() + p.w.slice(1);
  document.querySelector('#info').innerHTML =
    `<p>${name} at your level</p>` +
    B.map(
      ([t, v, o, f, s]) =>
        `<div><span>${t}</span><i><b style="width:${Math.min(100, f(v) * 100)}%"></b><u style="left:${Math.min(100, f(o) * 100)}%"></u></i><output>${s(v)}</output></div>`,
    ).join('');
}
