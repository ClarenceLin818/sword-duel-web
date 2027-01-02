// How a fight, a level or a Run ended, and what comes next.
import { RUN } from '../../rules/run.js';
import { wname } from '../settings.js';
import { SIDES } from './menu-parts.js';

export function resultPage({ game, foe, act, go, weapon, map, list, late, unsure, note, pick, god, he, only, ui }) {
  return () => {
    const w = game.sim.s.wins,
      me = game.me;
    if (game.island) {
      const n = game.sim.s.falls + (game.sim.opts.run ? game.sim.crew.filter(i => game.sim.s.f[i].state === 'dead').length : 0),
        left = game.sim.left,
        lost = !!game.sim.opts.run && !!game.sim.s.last;
      return {
        h: lost ? (game.run ? 'The Run is over' : game.crew ? 'All of you fell' : 'You fell') : game.run ? 'Run complete' : ui.ending(),
        sub:
          lost && !game.run
            ? `${left ? `${left} of the ${game.land.others} enemies on the way ${left === 1 ? 'was' : 'were'} still standing. ` : ''}You start again ${game.land.at}, with ${game.land.tier > 1 ? 'the levels that this map begins with' : 'no Souls or levels'}.`
            : lost
              ? `${game.crew ? 'All of you fell' : 'You fell'} ${game.run.at ? `on map ${game.run.at + 1} of ${RUN.tiers.length}, ${game.land.name}` : `on the first map, ${game.land.name}`}. ${left ? `${left} of the ${game.land.others} enemies on the way ${left === 1 ? 'was' : 'were'} still standing. ` : ''}A new Run starts from the first map, without Souls or levels.`
              : `You made it through ${game.run ? `${list(game.stops)}` : game.land.name} with ${wname(game.sim.s.f[me].w)}${game.mates.length ? ` and ${foe()}` : ''}, ${n ? `and ${game.crew ? 'you all ' : ''}fell ${n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times'}${game.crew ? ' between you' : ''} ${game.run ? 'on this last map' : 'on the way'}` : game.run ? 'and didn’t fall on this last map' : 'without falling once'}. ${left ? `${left} of the ${game.land.others} others ${left === 1 ? 'is' : 'are'} still standing.` : `All ${game.land.others} enemies on the way are down.`}${game.sim.helped ? ' God mode was on.' : ''}`,
        big: 1,
        rows:
          game.mode === 'net'
            ? [
                ...(late().length
                  ? [
                      act(
                        `${game.run ? 'Start a new Run' : 'Start again'} with ${list([...game.mates.map(game.nameOf), ...late().map(n => n || 'a friend')])}`,
                        () => game.startParty(),
                      ),
                    ]
                  : []),
                ...(!game.run
                  ? [act(game.again ? `Waiting for ${unsure()}…` : `Play again from ${game.land.start}`, () => game.rematch())]
                  : game.net?.me
                    ? [note(`${game.room[0]?.name || 'The host'} can start a new Run.`)]
                    : late().length
                      ? []
                      : [act('Start a new Run', () => game.startParty())]),
                ...(game.hosting ? [go('Waiting room, or another difficulty', game.trip.friends, `${game.room.length || 1} of 4`)] : []),
                weapon(),
                go('Settings', 'sound'),
                go(`Leave ${game.trip.place}`, 'leave'),
              ]
            : [
                act(game.run ? 'Start a new Run' : `Play again from ${game.land.start}`, () =>
                  game.run ? game.startRun() : game.rematch(),
                ),
                ...(game.hosting && game.hostKind === game.trip.id
                  ? [go('Waiting room', game.trip.friends, `${game.room.length || 1} of 4`)]
                  : []),
                pick('Difficulty', 'diff', ['Easy', 'Normal', 'Hard']),
                ...(game.crew ? [] : [god()]),
                weapon(),
                go('Settings', 'sound'),
                act(`Leave ${game.trip.place}`, () => game.leave()),
              ],
      };
    }
    if (game.boss) {
      const won = w[0] > 0,
        left = Math.ceil((game.sim.s.f[1].health / game.sim.s.f[1].most) * 100);
      return {
        h: won ? he().won : he().lost,
        sub:
          (won
            ? `You won with ${wname(game.sim.s.f[me].w)}${game.pair ? ` and ${foe()}` : ''}.`
            : `${he().her ? 'She' : 'He'} had ${left}% of ${he().her ? 'her' : 'his'} health left.`) +
          (game.sim.helped ? ' God mode was on.' : ''),
        big: 1,
        rows: [
          ...(game.mode === 'net' && late().length
            ? [
                act(`Fight again with ${list([...game.pals.map(game.nameOf), ...late().map(n => n || 'a friend')])}`, () =>
                  game.startParty(),
                ),
              ]
            : []),
          act(game.again ? `Waiting for ${unsure()}…` : `Fight ${he().her ? 'her' : 'him'} again`, () => game.rematch()),
          ...(game.mode === 'ai' && !game.pair ? [only(), god()] : []),
          ...(game.hosting && game.hostBoss
            ? [go(game.mode === 'net' ? 'Waiting room, or another boss' : 'Waiting room', 'pair', `${game.room.length || 1} of 4`)]
            : []),
          ...(game.mode === 'ai' ? [go('Choose another boss', 'boss')] : []),
          weapon(),
          go('Inspect the fight', 'insp'),
          go('Settings', 'sound'),
          game.mode === 'net' ? go('Leave the boss fight', 'leave') : act('Leave the boss fight', () => game.leave()),
        ],
      };
    }
    if (game.brawl) {
      const s = game.sim,
        side = s.side(me),
        won = game.sim.s.last === side,
        alone = s.settled(),
        host = game.net?.me === 0;
      return {
        h: won
          ? s.opts.team
            ? 'Your team wins'
            : 'You win'
          : s.opts.team
            ? `${SIDES[1 - side]} wins`
            : `${game.nameOf(Math.max(0, game.sim.s.last))} wins`,
        sub: `${ui
          .tally()
          .map(([t, n]) => `${t} ${n}`)
          .join(', ')}. First to three rounds.`,
        big: 1,
        rows: [
          ...(alone
            ? [note('Everyone on the other side has left.')]
            : [act(game.again ? `Waiting for ${unsure()}…` : 'Rematch', () => game.rematch())]),
          ...(game.net ? [go('Waiting room', 'pvp', host && late().length ? `${late().length} waiting` : '')] : []),
          weapon(),
          ...(host ? [map()] : []),
          go('Inspect the fight', 'insp'),
          go('Settings', 'sound'),
          go('Leave the fight', 'leave'),
        ],
      };
    }
    return {
      h: w[me] > w[1 - me] ? 'You win' : 'You lose',
      sub: `${w[me]} – ${w[1 - me]}. Best of five against ${game.mode === 'ai' ? game.mob.the : foe()}.`,
      big: 1,
      rows: [
        act(game.again ? `Waiting for ${foe()}…` : 'Rematch', () => game.rematch()),
        ...(game.mode === 'ai' ? [go('Choose another opponent', 'practice')] : []),
        weapon(),
        ...(game.mode === 'net' && game.me === 1 ? [] : [map()]),
        go('Inspect the fight', 'insp'),
        go('Settings', 'sound'),
        game.mode === 'ai' ? act('Leave practice', () => game.leave()) : go('Leave duel', 'leave'),
      ],
    };
  };
}
