// The places for trying the jump, in God mode.
import { JUMP_SPOTS } from '../../definitions/jump-spots.js';
import { PLAYABLE_LEVELS } from '../../engines/boss-levels.js';

export function jumpTestingPage({ game, act, ui, note, head }) {
  return () => ({
    h: 'Jump Testing',
    sub: game.trial ? `Now at: ${JUMP_SPOTS[game.trial.at].name}` : '',
    big: 1,
    rows: [
      ...(game.trial
        ? [act('Try it again', () => game.tryJump(game.trial.at)), act('End Jump Testing', () => game.endTrial('Back in your game.'))]
        : []),
      ...PLAYABLE_LEVELS.flatMap(level => [
        head(level.name),
        ...JUMP_SPOTS.map((spot, number) => [spot, number])
          .filter(([spot]) => spot.land === level.id)
          .map(([spot, number]) => act(spot.name, () => game.tryJump(number))),
      ]),
      ...(ui.dev === 'key' ? [note('While testing, T tries the same place again and N goes to the next one.')] : []),
    ],
  });
}
