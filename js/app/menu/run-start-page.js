// A Run alone. See run.js.
import { RUN_RULES } from '../../rules/run.js';
import { BACK } from './menu-parts.js';

export function runStartPage({ note, act, game, go, pick, god, weapon, back, ui, settings }) {
  const heals = () => (ui.dev === 'touch' ? 'The Heal button' : settings().keys.Heal[ui.dev === 'pad' ? 1 : 0] || 'The key you set for it');
  return () => ({
    h: 'Start a Run',
    sub: 'Three maps in a row, each harder than the last.',
    big: 1,
    rows: [
      note(`First ${RUN_RULES.stops.join(', then ')}. Beat ${RUN_RULES.boss} at the end to complete it.`),
      act('Start the Run', () => game.startRun()),
      ...(game.mode === 'title' ? [go('Play with friends', RUN_RULES.friends)] : []),
      pick('Difficulty', 'diff', ['Easy', 'Normal', 'Hard']),
      god(),
      weapon(),
      note(
        'Everything you earn goes along to the next map: your Souls, your levels, the spin attack and the fourth healing pot. If ' +
          'you already have what is in a chest, there are Souls in it instead. Only the shotgun stays behind.',
      ),
      note(
        'From map to map the enemies have half as much health again and give half as many Souls again, and they hit a third harder. ' +
          'As many parries break them as before.',
      ),
      note(`${heals()} drinks a healing pot. Alone, the Run is over when you fall. With friends it goes on until all of you have fallen.`),
      note(BACK),
      act('Back', back),
    ],
  });
}
