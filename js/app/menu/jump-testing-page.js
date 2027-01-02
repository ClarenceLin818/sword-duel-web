// The places for trying the jump, in God mode.
import { SPOTS } from '../../definitions/jump-spots.js';
import { LANDS } from '../../engines/boss-levels.js';

export function jumpTestingPage({ game, act, ui, note, head }) {
  return () => ({
    h: 'Jump Testing',
    sub: game.trial ? `Now at: ${SPOTS[game.trial.at].name}` : '',
    big: 1,
    rows: [
      ...(game.trial
        ? [act('Try it again', () => game.tryJump(game.trial.at)), act('End Jump Testing', () => game.endTrial('Back in your game.'))]
        : []),
      ...LANDS.flatMap(level => [
        head(level.name),
        ...SPOTS.map((spot, number) => [spot, number])
          .filter(([spot]) => spot.land === level.id)
          .map(([spot, number]) => act(spot.name, () => game.tryJump(number))),
      ]),
      ...(ui.dev === 'key' ? [note('While testing, T tries the same place again and N goes to the next one.')] : []),
    ],
  });
}
