// The Souls on the fight screen in a level. The rules are in souls-levels.js.
import { refuses } from '../definitions/souls-levels.js';

export const BADGE =
  '<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="#2b2636" d="M20 1h24l19 19v24L44 63H20L1 44V20z"/><path fill="#ffc93c" d="M22 6h20l16 16v20L42 58H22L6 42V22z"/><path fill="#d8412f" d="M32 13l5.6 12.2L51 27l-9.8 9.2L43.8 50 32 43.2 20.2 50l2.6-13.800L13 27l13.4-1.800z"/></svg>';
const canLevel = sim => sim.calm && !refuses(sim.p, sim.costs);

// The Souls at the top right of the fight screen. New amounts count up.
export function soulsBar(ui, dt) {
  const G = ui.G,
    on = G.fight.hasSouls && !G.left,
    box = document.querySelector('#souls');
  ui.put('souls', on, v => {
    box.hidden = !v;
    ui.purse = null;
    box.querySelector('i').innerHTML = BADGE;
  });
  if (!on) return;
  const sim = G.sim,
    p = sim.p;
  ui.purse =
    ui.purse == null || p.souls < ui.purse
      ? p.souls
      : Math.min(p.souls, ui.purse + Math.max(1, (p.souls - ui.purse) * Math.min(1, dt * 5)));
  ui.put('soulsn', Math.round(ui.purse), n => {
    box.querySelector('b').textContent = n;
  });
  const up = canLevel(sim);
  ui.put('soulsup', up + '/' + ui.dev, () => {
    const e = box.querySelector('span');
    e.hidden = !up;
    e.textContent = 'Level up in the menu';
    box.classList.toggle('up', up);
  });
}
export function gained(n) {
  const e = document.querySelector('#souls u');
  e.textContent = '+' + n;
  e.classList.remove('go');
  void e.offsetWidth;
  e.classList.add('go');
  e.onanimationend = e.onanimationcancel = () => {
    if (!e.getAnimations().length) e.classList.remove('go');
  };
} // or it would play again, with the old amount, each time the menu closes and the Souls come back on the screen
