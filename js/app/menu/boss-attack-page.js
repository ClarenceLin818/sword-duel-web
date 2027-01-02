// The one attack that a boss repeats, for practice.
import { drillsOf } from '../../rules/drills.js';

export function bossAttackPage({ whose, note, game, head, act, back, ui }) {
  return () => {
    const boss = whose();
    if (!boss.kit)
      return {
        h: 'Boss’s attack',
        sub: boss.name,
        big: 1,
        rows: [
          note(
            game.soon({ boss: boss.id }) === 'failed'
              ? 'His attacks didn’t load. Check your internet, go back and try again.'
              : 'Loading his attacks…',
          ),
        ],
      };
    const now = game.drills[boss.name] || '',
      all = drillsOf(boss.kit),
      take = attack =>
        act(
          attack.name,
          () => {
            game.drills[boss.name] = attack.id;
            game.apply();
            back();
            if (game.only === attack.id && attack.id && game.mode !== 'title' && !ui.over) ui.toast(game.repeats());
          },
          attack.id === now ? 'Chosen' : attack.hot ? 'Second phase' : attack.cold ? 'First phase' : '',
        );
    return {
      h: 'Boss’s attack',
      sub: boss.name,
      big: 1,
      rows: [
        note(
          'Pick one and it’s the only thing this boss does, over and over, until you pick another.' +
            (boss.kit.spec.hot ? ' An attack of the second phase starts that phase at once.' : '') +
            ' Only when you fight alone.',
        ),
        take({ id: '', name: 'All attacks' }),
        head('Single attacks'),
        ...all.filter(attack => attack.moves.length < 2).map(take),
        head('Combos'),
        ...all.filter(attack => attack.moves.length > 1).map(take),
      ],
    };
  };
}
