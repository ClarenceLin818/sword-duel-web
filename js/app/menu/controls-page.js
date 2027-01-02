// The buttons, and changing them.
import { defaultSettings } from '../settings.js';

export function controlsPage({ note, ui, act, settings, game }) {
  return () => ({
    h: 'Controls',
    rows: [
      note(
        ui.dev === 'pad' ? 'Showing controller buttons. Select one to change it.' : 'Showing keyboard and mouse. Select one to change it.',
      ),
      ...(ui.dev === 'pad' ? [{ t: 'Move', fix: 'Left stick' }] : []),
      ...[
        'Attack',
        'Block',
        'Throw',
        'Dash',
        'Roll',
        'Jump',
        'Crouch',
        'Heal',
        'Spin',
        'Shotgun',
        'Interact',
        'Map',
        'Lock',
        ...(ui.dev === 'pad' ? [] : ['Switch', 'Forward', 'Back', 'Left', 'Right']),
      ].map(action =>
        action === 'Throw'
          ? { t: 'Throw your weapon', fix: 'Hold block, then attack' }
          : {
              t:
                {
                  Attack: 'Attack. Hold for a charged attack',
                  Block: 'Block. Press just in time to parry',
                  Crouch: 'Crouch or stand up, in the levels',
                  Heal: 'Drink a healing pot, in the levels',
                  Spin: 'Spin attack, once you learn it from a chest in a level',
                  Shotgun: 'Fire the shotgun, once you have one',
                  Interact: 'Open a chest, pick up what’s in it or pull a lever, in the levels',
                  Map: 'Open or close the map, in the levels',
                  Lock: 'Lock on or off',
                  Switch: 'Lock on to the next enemy',
                }[action] || action,
              key: action,
            },
      ),
      {
        t: ui.dev === 'pad' ? 'Sprint. Or flick the stick twice' : 'Sprint',
        fix: ui.dev === 'pad' ? 'Left stick press' : 'Tap a direction twice, then hold',
      },
      { t: 'Open or close this menu', fix: ui.dev === 'pad' ? 'Menu button' : 'Esc' },
      ...(ui.dev === 'pad' ? [{ t: 'Lock on to another enemy', fix: 'Flick the right stick' }] : []),
      note(
        'With several enemies, ' +
          (ui.dev === 'pad'
            ? 'flick the right stick'
            : 'aim the mouse at another one to lock on to them. The mouse wheel does it too, or a sideways swipe on a touch screen.') +
          (ui.dev === 'pad' ? ' to lock on to another one.' : ''),
      ),
      note('A sprint ends when you let go, attack, block, dash or roll. On a touch screen, flick the stick twice and hold it to sprint.'),
      note(
        'Dash and roll go the way you’re moving, or backwards if you’re standing still. Walk over a thrown weapon to pick it up. ' +
          'Without it you can only punch.',
      ),
      ...(ui.dev === 'pad'
        ? []
        : [
            note('Spare keys: E dashes when there is nothing to open, Q rolls, J attacks, K blocks and the arrow keys move.'),
            note(
              'On Windows, pressing Shift five times in a row can bring up Sticky Keys. Q avoids that. Alt is a poor choice for a ' +
                'move, because it can open the browser’s menu.',
            ),
          ]),
      act('Reset controls', () => {
        settings().keys = defaultSettings().keys;
        game.save();
        ui.draw();
        ui.toast('Controls are back to their defaults.');
      }),
    ],
  });
}
