// The menu during a fight. Once the fight is over, its result.
import { RUN } from '../../rules/run.js';
import { resultPage } from './result-page.js';

export function mainPage(parts) {
  const { ui, game, go, act, Foe, note, weapon, god, settings, only, map } = parts,
    over = resultPage(parts);
  return () =>
    ui.over
      ? game.left && game.brawl
        ? {
            h: 'The match is over',
            sub: game.why,
            big: 1,
            rows: [
              ...(game.hosting ? [go('Waiting room', 'pvp', `${game.room.length || 1} of 4`)] : []),
              go('Inspect the fight', 'insp'),
              act('Leave the fight', () => game.leave()),
              go('Settings', 'sound'),
            ],
          }
        : game.left
          ? {
              h: 'Opponent left',
              sub: `The duel is over. ${Foe()} has disconnected.`,
              big: 1,
              rows: [
                ...(game.hosting ? [note('Your invite link still works, so they can join again.')] : []),
                go('Inspect the fight', 'insp'),
                act('Leave duel', () => game.leave()),
                go('Settings', 'sound'),
              ],
            }
          : over()
      : game.tutor
        ? {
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
          }
        : game.island
          ? {
              h: game.mode === 'net' ? 'Menu' : 'Paused',
              sub: game.run ? `${game.land.name}, map ${game.run.at + 1} of ${RUN.tiers.length} of your Run` : game.land.name,
              big: 1,
              rows: [
                act(game.mode === 'net' ? 'Back to the game' : 'Resume', () => ui.close()),
                ...(game.hosting && game.hostKind === game.trip.id
                  ? [go('Waiting room', game.trip.friends, `${game.room.length || 1} of 4`)]
                  : []),
                weapon(),
                ...(game.trial
                  ? [act('End Jump Testing', () => game.endTrial('Back in your game.'))]
                  : game.mode === 'net' || game.crew
                    ? []
                    : [god()]),
                ...(game.mode === 'net' || game.trial
                  ? []
                  : [
                      game.run
                        ? act(`Start a new Run${game.crew ? ' alone' : ''}`, () => game.startRun())
                        : act(`Start again ${game.crew ? 'alone ' : ''}from ${game.land.start}`, () =>
                            game.restart(`Back ${game.land.at}.`),
                          ),
                    ]),
                go('How to play', 'how'),
                go('Controls', 'keys'),
                go('Settings', 'sound'),
                go('Inspect the fight', 'insp', settings().inspect),
                game.mode === 'net' ? go(`Leave ${game.trip.place}`, 'leave') : act(`Leave ${game.trip.place}`, () => game.leave()),
              ],
            }
          : {
              h: game.mode === 'ai' ? 'Paused' : 'Menu',
              big: 1,
              rows: [
                act(game.mode === 'ai' ? 'Resume' : game.boss || game.brawl ? 'Back to the fight' : 'Back to the duel', () => ui.close()),
                ...(game.boss
                  ? [
                      weapon(),
                      ...(game.mode === 'ai'
                        ? [
                            ...(game.pair ? [] : [only(), god()]),
                            act('Restart the fight', () => game.restart('The fight starts again.')),
                            ...(game.hosting && game.hostBoss ? [go('Waiting room', 'pair', `${game.room.length || 1} of 4`)] : []),
                          ]
                        : []),
                    ]
                  : game.mode === 'ai'
                    ? [
                        go('Opponent', 'foe'),
                        weapon(),
                        map(),
                        act('Restart duel', () => game.restart('The duel starts again from round 1.')),
                      ]
                    : [
                        weapon(),
                        map(),
                        ...(game.brawl && game.net?.me === 0 ? [go('Waiting room', 'pvp', `${game.room.length} of 4`)] : []),
                      ]),
                go('How to play', 'how'),
                go('Controls', 'keys'),
                go('Settings', 'sound'),
                go('Inspect the fight', 'insp', settings().inspect),
                game.mode === 'ai'
                  ? act(game.boss ? 'Leave the boss fight' : 'Leave practice', () => game.leave())
                  : go(game.boss ? 'Leave the boss fight' : game.brawl ? 'Leave the fight' : 'Leave duel', 'leave'),
              ],
            };
}
