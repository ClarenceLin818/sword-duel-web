// The Level tab of the menu in a level: what the Souls buy. The rules are in souls-levels.js.
import { WEAPON_STATS } from '../../rules/sim.js';
import {
  PLAYER_STATS,
  pointsIn,
  playerLevel,
  levelPrice,
  statWorth,
  whyNoLevel,
  damageWithLevels,
} from '../../definitions/souls-levels.js';
import { el, drawn } from './page-elements.js';
import { LEVEL_BADGE } from '../souls-bar.js';

const share = x => `+${Math.round((x - 1) * 100)}%`,
  shown = (stat, value) => (({ damage: share, speed: share })[stat.id] || Math.round)(statWorth(stat, value));
const WHY = {
  poor: sim => `You need ${levelPrice(sim.p, sim.costs) - sim.p.souls} more Souls.`,
  chased: () => 'Not while somebody is after you.',
};
const whyNot = sim => {
  const why = whyNoLevel(sim.p, sim.costs) || (sim.calm ? '' : 'chased');
  return why && WHY[why](sim);
};

// One stat: its points, and what it is worth now and after the next one.
function row(ui, stat, index) {
  const sim = ui.G.sim,
    player = sim.p,
    current = pointsIn(player, stat),
    reason = whyNot(sim),
    element = el(
      'button',
      'row stat' + (reason ? ' dim' : '') + (ui.fresh?.id === stat.id && performance.now() < ui.fresh.till ? ' up' : ''),
    );
  element.type = 'button';
  element.dataset.stat = stat.id;
  const count = el('span', 'points' + (current ? ' on' : ''), current),
    now = shown(stat, current),
    worthBox = el('span', 'worth', `${now} → `);
  worthBox.append(el('b', '', shown(stat, current + 1))); // count: how many points the stat has. There is no most
  element.append(el('span', '', stat.name), count, worthBox);
  element.setAttribute(
    'aria-label',
    `${stat.name}, ${current} ${current === 1 ? 'point' : 'points'}, ${now}, next ` +
      `${shown(stat, current + 1)}${reason ? '. ' + reason : ''}`,
  );
  element.onclick = () => {
    const reason = whyNot(ui.G.sim);
    if (reason) ui.toast(reason);
    else ui.G.buy(index);
  };
  return element;
}
export function levelUpPage(ui) {
  const sim = ui.G.sim,
    player = sim.p,
    purse = () => {
      const element = el('div', 'purse');
      element.append(
        drawn('badge', LEVEL_BADGE),
        el('b', '', player.souls),
        el('span', '', 'Souls'),
        el('em', '', `Next level up: ${levelPrice(player, sim.costs)}`),
      );
      return element;
    };
  return {
    h: `Level ${playerLevel(player)}`,
    big: 1,
    info: () => weaponInfo(player),
    rows: [
      { make: purse },
      ...(sim.calm ? [] : [{ note: 'You can only level up while nobody is after you.', warn: 1 }]),
      ...PLAYER_STATS.map((stat, index) => ({ make: () => row(ui, stat, index) })),
      { note: 'Each level up also fills your health.' + (ui.G.mode === 'net' ? '' : ' You keep Souls and levels until you start again.') },
    ],
  };
}
// What the weapon in hand does with these levels. The mark on a bar is the weapon without them.
function weaponInfo(player) {
  const attack = WEAPON_STATS[player.weapon].M.slash1,
    grown = damageWithLevels(player, attack, 'slash1'),
    lines = [
      ['Damage of a hit', grown.damage, attack.damage, value => value / 20, value => +value.toFixed(1)],
      ['Time to first hit', attack.hit / player.attackSpeedFactor, attack.hit, value => 0.25 / value, value => value.toFixed(2) + ' s'],
    ],
    name = player.weapon[0].toUpperCase() + player.weapon.slice(1);
  document.querySelector('#info').innerHTML =
    `<p>${name} at your level</p>` +
    lines
      .map(
        ([title, own, plain, shareOf, write]) =>
          `<div><span>${title}</span><i><b style="width:${Math.min(100, shareOf(own) * 100)}%"></b>` +
          `<u style="left:${Math.min(100, shareOf(plain) * 100)}%"></u></i><output>${write(own)}</output></div>`,
      )
      .join('');
}
