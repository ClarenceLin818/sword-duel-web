// The one attack that a boss repeats, for practice.
import { drills } from '../../rules/drills.js';

export function bossAttackPage({ whose, note, game, head, act, back, ui }) {
  return () => {
    const b = whose();
    if (!b.kit)
      return {
        h: 'Boss’s attack',
        sub: b.name,
        big: 1,
        rows: [
          note(
            game.soon({ boss: b.id }) === 'failed'
              ? 'His attacks didn’t load. Check your internet, go back and try again.'
              : 'Loading his attacks…',
          ),
        ],
      };
    const now = game.drills[b.name] || '',
      all = drills(b.kit),
      take = o =>
        act(
          o.name,
          () => {
            game.drills[b.name] = o.id;
            game.apply();
            back();
            if (game.only === o.id && o.id && game.mode !== 'title' && !ui.over) ui.toast(game.repeats());
          },
          o.id === now ? 'Chosen' : o.hot ? 'Second phase' : o.cold ? 'First phase' : '',
        );
    return {
      h: 'Boss’s attack',
      sub: b.name,
      big: 1,
      rows: [
        note(
          'Pick one and it’s the only thing this boss does, over and over, until you pick another.' +
            (b.kit.spec.hot ? ' An attack of the second phase starts that phase at once.' : '') +
            ' Only when you fight alone.',
        ),
        take({ id: '', name: 'All attacks' }),
        head('Single attacks'),
        ...all.filter(o => o.moves.length < 2).map(take),
        head('Combos'),
        ...all.filter(o => o.moves.length > 1).map(take),
      ],
    };
  };
}
