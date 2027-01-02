// How the opponent in practice fights.
import { BEHAVE, ATTACK, weaponLabel, defaultSettings, TUNE } from '../settings.js';
import { WEAPON_IDS } from '../../rules/sim.js';

export function opponentPage({ game, fits, who, note, pick, can, settings, onoff, head, slide, pct, act, ui }) {
  return () => ({
    h: 'Opponent',
    rows: game.rival.bot
      ? fits([
          ...(game.mode === 'title' ? [] : [who(), ...(game.stale ? [note('The duel starts again from round 1 when you carry on.')] : [])]),
          pick('Behaviour', 'beh', can('beh', Object.keys(BEHAVE))),
          note((settings().beh === 'Full duel' && game.rival.full) || BEHAVE[settings().beh][1]),
          pick('Difficulty', 'diff', ['Easy', 'Normal', 'Hard']),
          pick('Attack it uses', 'atk', can('atk', Object.keys(ATTACK))),
          pick('Its weapon', 'botw', ['Same as yours', ...WEAPON_IDS.map(weaponLabel)]),
          onoff('Stay in place', 'hold'),
          onoff('Endless health for both', 'endless'),
          head('Fine tuning'),
          slide('Reaction time', 'react', 0.1, 0.6, 0.01, value => (+value).toFixed(2) + ' s'),
          slide('Parry chance', 'parry', 0, 100, 5, pct),
          slide('Block chance if no parry', 'blockc', 0, 100, 5, pct),
          slide('Dodge chance', 'dodge', 0, 100, 5, pct),
          slide('Pause between attacks', 'pause', 0.3, 4, 0.1, value => (+value).toFixed(1) + ' s'),
          slide('Longest combo', 'combo', 1, 3, 1, value => value),
          slide('Charged attack chance', 'thrust', 0, 100, 5, pct),
          slide('Dash chance', 'dash', 0, 100, 5, pct),
          act('Reset opponent', () => {
            const initial = defaultSettings();
            for (const key of ['beh', 'diff', 'atk', 'botw', 'hold', 'endless', ...TUNE]) settings()[key] = initial[key];
            game.apply();
            ui.draw();
            ui.toast('Opponent is back to Full duel, Normal.');
          }),
        ])
      : [
          who(),
          note(game.rival.who),
          ...(game.stale ? [note('The duel starts again from round 1 when you carry on.')] : []),
          onoff('Endless health for both', 'endless'),
        ],
  });
}
