// After the last lesson of the tutorial.

export function tutorialDonePage({ note, go, act, game }) {
  return () => ({
    h: 'Tutorial finished',
    sub: 'You know every move.',
    big: 1,
    rows: [
      note(
        'In the levels, the menu has two more tabs. Level: spend the Souls you get for beating enemies, while nobody is after you. ' +
          'Inventory: what you carry.',
      ),
      go('Practice against the AI', 'practice'),
      act('Do the tutorial again', () => game.tutorial()),
      act('Back to the title', () => game.leave()),
    ],
  });
}
