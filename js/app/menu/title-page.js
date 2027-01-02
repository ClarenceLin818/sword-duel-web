// The title of the game: everything there is to play.
import { RUN_RULES } from '../../rules/run.js';
import { PLAYABLE_LEVELS } from '../../engines/boss-levels.js';

export function titlePage({ act, go, weapon, map, settings, game }) {
  return () => ({
    h: 'Sword Duel',
    sub: 'A test version. First to three rounds wins.',
    big: 1,
    rows: [
      act('Tutorial', () => game.tutorial()),
      go('Practice against the AI', 'practice'),
      go('Duel a friend', 'friend'),
      go('Free-for-all and teams', 'pvp'),
      go('Fight the boss', 'boss'),
      go('Start a Run', RUN_RULES.page),
      ...PLAYABLE_LEVELS.map(level => go(level.name, level.page)),
      weapon(),
      map(),
      go('How to play', 'how'),
      go('Controls', 'keys'),
      go('Settings', 'sound'),
      go('Inspect the fight', 'insp', settings().inspect),
    ],
  });
}
