// The Souls on the fight screen in a level. The rules are in souls-levels.js.
import { whyNoLevel } from '../definitions/souls-levels.js';

export const LEVEL_BADGE =
  '<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="#2b2636" d="M20 1h24l19 19v24L44 63H20L1 44V20z"/>' +
  '<path fill="#ffc93c" d="M22 6h20l16 16v20L42 58H22L6 42V22z"/>' +
  '<path fill="#d8412f" d="M32 13l5.6 12.2L51 27l-9.8 9.2L43.8 50 32 43.2 20.2 50l2.6-13.800L13 27l13.4-1.800z"/></svg>';
const canLevel = sim => sim.calm && !whyNoLevel(sim.p, sim.costs);

// The Souls at the top right of the fight screen. New amounts count up.
export function updateSoulsBar(ui, seconds) {
  const game = ui.G,
    isOn = game.fight.hasSouls && !game.left,
    box = document.querySelector('#souls');
  ui.put('souls', isOn, isShown => {
    box.hidden = !isShown;
    ui.purse = null;
    box.querySelector('i').innerHTML = LEVEL_BADGE;
  });
  if (!isOn) return;
  const sim = game.sim,
    player = sim.p;
  ui.purse =
    ui.purse == null || player.souls < ui.purse
      ? player.souls
      : Math.min(player.souls, ui.purse + Math.max(1, (player.souls - ui.purse) * Math.min(1, seconds * 5)));
  ui.put('soulsn', Math.round(ui.purse), amount => {
    box.querySelector('b').textContent = amount;
  });
  const isReady = canLevel(sim);
  ui.put('soulsup', isReady + '/' + ui.dev, () => {
    const element = box.querySelector('span');
    element.hidden = !isReady;
    element.textContent = 'Level up in the menu';
    box.classList.toggle('up', isReady);
  });
}
export function showSoulsGained(amount) {
  const element = document.querySelector('#souls u');
  element.textContent = '+' + amount;
  element.classList.remove('go');
  void element.offsetWidth;
  element.classList.add('go');
  element.onanimationend = element.onanimationcancel = () => {
    if (!element.getAnimations().length) element.classList.remove('go');
  };
} // or it would play again, with the old amount, each time the menu closes and the Souls come back on the screen
