// The menu during a fight. Once the fight is over, its result.

export function mainPage({ ui, game, go, act, weapon, getModePages }) {
  const lessonPage = () => ({
    h: 'Paused',
    sub: game.tutor.lesson ? `Lesson ${game.tutor.at + 1}: ${game.tutor.lesson.title}` : '',
    big: 1,
    rows: [
      act('Resume', () => ui.close()),
      act('Skip this lesson', () => game.skip()),
      act('Start this lesson again', () => game.restart()),
      weapon(),
      go('How to play', 'how'),
      go('Controls', 'keys'),
      go('Settings', 'sound'),
      act('Leave the tutorial', () => game.leave()),
    ],
  });
  return () => {
    const pages = getModePages();
    if (ui.over) return game.left ? pages.left() : pages.result();
    return game.tutor ? lessonPage() : pages.paused();
  };
}
