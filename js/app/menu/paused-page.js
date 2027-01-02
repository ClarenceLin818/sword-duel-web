// The menu while a fight is going on. What differs from mode to mode comes from the pages of that mode.

// back: what the button says that goes back to an online fight. rows: what this mode has. place: what is left in practice
// and online, as the last button says it.
export function pausedPage({ ui, game, go, act, settings }, { back, rows, leavePractice, leaveOnline }) {
  const isPaused = game.mode === 'ai';
  return {
    h: isPaused ? 'Paused' : 'Menu',
    big: 1,
    rows: [
      act(isPaused ? 'Resume' : back, () => ui.close()),
      ...rows,
      go('How to play', 'how'),
      go('Controls', 'keys'),
      go('Settings', 'sound'),
      go('Inspect the fight', 'insp', settings().inspect),
      isPaused ? act(leavePractice, () => game.leave()) : go(leaveOnline, 'leave'),
    ],
  };
}
