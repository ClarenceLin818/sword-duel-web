// Showing how a fight works, and saving its log.

export function inspectPage({ onoff, note, ui, game, act, back }) {
  return () => ({
    h: 'Inspect the fight',
    rows: [
      onoff('Show how the fight works', 'inspect'),
      note(
        'Shows how far each attack reaches, when it can hit, block, parry or be dodged, and why a hit landed or missed. Online it ' +
          'also shows the delay.',
      ),
      ...(ui.dev === 'touch'
        ? []
        : [
            note(
              'In a fight, I shows or hides it. Against the AI, P pauses, the full stop key moves on one step and the comma key ' +
                'changes the speed.',
            ),
          ]),
      ...(game.canLog()
        ? [
            act('Save the fight log', () => {
              const name = game.saveLog();
              ui.toast(name ? `Saved ${name} to your downloads.` : 'There’s nothing to save yet.');
            }),
            note(
              'A file with every button press and hit of this duel, to send to whoever is testing. It holds no names, invite links ' +
                'or internet addresses.',
            ),
          ]
        : [note('Start a duel, then come back here to save its fight log.')]),
      act('Back', back),
    ],
  });
}
