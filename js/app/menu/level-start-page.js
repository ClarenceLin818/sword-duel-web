// A level alone.
import { packForTier } from '../../rules/run.js';

// The levels that somebody starts a later map with, in words.
const kit = level => {
  const player = packForTier(level.tier);
  return (
    [
      `${player.damagePoints} in weapon damage`,
      `${player.healthPoints} in health`,
      `${player.posturePoints} in posture`,
      ...(player.speedPoints ? [`${player.speedPoints} in attack speed`] : []),
    ].join(', ') + ` and ${player.souls} Souls to spend`
  );
};
// The two pages of a level: alone, and with friends.
export function levelStartPage({ game, note, act, go, pick, god, weapon, ui, settings, back }) {
  return level => (
    game.soon({ level: level.id }),
    {
      h: level.name,
      sub: level.short,
      big: 1,
      rows: [
        note(level.about),
        act('Start ' + level.at, () => game.explore(level)),
        ...(game.mode === 'title' ? [go('Play with friends', level.friends)] : []),
        pick('Difficulty', 'diff', ['Easy', 'Normal', 'Hard']),
        god(),
        note(
          `God mode: nothing hurts or stops you, a grab still holds you but does no damage, one hit beats anyone, and the spin ` +
            `attack is always ready. ${level.walks ? `The ${level.ride} opens` : `You can climb into the ${level.ride}`} even while ` +
            `enemies are after you. The ground shows where each enemy sees you: yellow, or red once they are after you. Purple ` +
            `walls show where you can’t go any further, low orange ones where it’s too steep to walk straight up. The map shows ` +
            `them too. Respawn in the menu takes you back to the start and leaves everything you have as it is. Only when you play alone.`,
        ),
        weapon(),
        note(
          level.foes +
            ' They only come for you once they see you, up to 10 metres in front of them, and don’t tell each other. ' +
            level.cover +
            ', and you can sneak round behind them. You can lock on to those you see before they notice you. Run far enough and ' +
            'they give up.',
        ),
        note(
          'Everyone you beat gives you Souls. Spend them on the Level tab of the menu, as often as you can pay for it: more health, ' +
            'more posture, a stronger or a faster weapon. Each level costs more than the one before. ' +
            (level.tier ? '' : 'You keep your Souls and your levels when you fall.'),
        ),
        note(
          'You carry three healing pots. ' +
            (ui.dev === 'touch' ? 'The Heal button' : settings().keys.Heal[ui.dev === 'pad' ? 1 : 0] || 'The key you set for it') +
            ' drinks one, which gives back half your health unless something stops you first. If you fall, you start again ' +
            level.at +
            (level.tier ? ', and everyone you beat is back.' : ' with three full pots, and whoever you beat stays beaten.'),
        ),
        note(level.treasure),
        ...(level.tier > 1
          ? [
              note(
                `${level.name} comes ${level.tier === 2 ? 'second' : 'third'} in a Run, and its enemies are made for somebody who ` +
                  `has levelled up on the way there. Started from here you begin with the levels you’d most likely have by then: ` +
                  `${kit(level)}.`,
              ),
            ]
          : []),
        act('Back', back),
      ],
    }
  );
}
