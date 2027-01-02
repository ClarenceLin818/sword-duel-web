// A level alone.
import { geared } from '../../rules/run.js';

// The levels that somebody starts a later map with, in words.
const kit = L => {
  const p = geared(L.tier);
  return (
    [
      `${p.upDamage} in weapon damage`,
      `${p.upHealth} in health`,
      `${p.upPosture} in posture`,
      ...(p.upSpeed ? [`${p.upSpeed} in attack speed`] : []),
    ].join(', ') + ` and ${p.souls} Souls to spend`
  );
};
// The two pages of a level: alone, and with friends.
export function levelStartPage({ game, note, act, go, pick, god, weapon, ui, settings, back }) {
  return L => (
    game.soon({ level: L.id }),
    {
      h: L.name,
      sub: L.short,
      big: 1,
      rows: [
        note(L.about),
        act('Start ' + L.at, () => game.explore(L)),
        ...(game.mode === 'title' ? [go('Play with friends', L.friends)] : []),
        pick('Difficulty', 'diff', ['Easy', 'Normal', 'Hard']),
        god(),
        note(
          `God mode: nothing hurts or stops you, a grab still holds you but does no damage, one hit beats anyone, and the spin attack is always ready. ${L.walks ? `The ${L.ride} opens` : `You can climb into the ${L.ride}`} even while enemies are after you. The ground shows where each enemy sees you: yellow, or red once they are after you. Purple walls show where you can’t go any further, low orange ones where it’s too steep to walk straight up. The map shows them too. Respawn in the menu takes you back to the start and leaves everything you have as it is. Only when you play alone.`,
        ),
        weapon(),
        note(
          L.foes +
            ' They only come for you once they see you, up to 10 metres in front of them, and don’t tell each other. ' +
            L.cover +
            ', and you can sneak round behind them. You can lock on to those you see before they notice you. Run far enough and they give up.',
        ),
        note(
          'Everyone you beat gives you Souls. Spend them on the Level tab of the menu, as often as you can pay for it: more health, more posture, a stronger or a faster weapon. Each level costs more than the one before. ' +
            (L.tier ? '' : 'You keep your Souls and your levels when you fall.'),
        ),
        note(
          'You carry three healing pots. ' +
            (ui.dev === 'touch' ? 'The Heal button' : settings().keys.Heal[ui.dev === 'pad' ? 1 : 0] || 'The key you set for it') +
            ' drinks one, which gives back half your health unless something stops you first. If you fall, you start again ' +
            L.at +
            (L.tier ? ', and everyone you beat is back.' : ' with three full pots, and whoever you beat stays beaten.'),
        ),
        note(L.treasure),
        ...(L.tier > 1
          ? [
              note(
                `${L.name} comes ${L.tier === 2 ? 'second' : 'third'} in a Run, and its enemies are made for somebody who has levelled up on the way there. Started from here you begin with the levels you’d most likely have by then: ${kit(L)}.`,
              ),
            ]
          : []),
        act('Back', back),
      ],
    }
  );
}
