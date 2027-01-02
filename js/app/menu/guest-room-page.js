// The waiting room as a guest sees it.
import { tripOf, landOf } from '../../engines/boss-levels.js';
import { RUN } from '../../rules/run.js';
import { wname } from '../settings.js';
import { BOSSES } from '../../engines/bosses.js';

export function guestRoomPage({ game, note, list, room, weapon, go, act, teams, brawlers, swap }) {
  return () =>
    tripOf(game.invited)
      ? {
          h: 'Waiting room',
          sub: game.busy
            ? 'They’re on their way already. The host can start again with you.'
            : `${game.room[0]?.name || 'The host'} starts the game when everyone is here.`,
          big: 1,
          rows: [
            note(
              `${game.invited === RUN.id ? `You’ll go on a Run together: ${list(RUN.stops)}, one after the other.` : `You’ll cross ${landOf(game.invited).name} together, from ${landOf(game.invited).start} to ${landOf(game.invited).boss}.`} Difficulty: ${wname(game.hostLevel)}.`,
            ),
            ...room(),
            weapon(),
            go('How to play', 'how'),
            go('Controls', 'keys'),
            act('Leave the waiting room', () => game.cancel()),
          ],
        }
      : game.invited === 'pvp'
        ? {
            h: 'Waiting room',
            sub: game.busy
              ? 'A fight is on. You’re in the next one.'
              : `${game.room[0]?.name || 'The host'} starts the fight when everyone is here.`,
            big: 1,
            rows: [
              note(teams() ? 'Teams: a round ends when one whole team is down.' : 'Free-for-all: the last one standing wins the round.'),
              ...brawlers(),
              ...swap(),
              weapon(),
              go('How to play', 'how'),
              go('Controls', 'keys'),
              act('Leave the waiting room', () => game.cancel()),
            ],
          }
        : {
            h: 'Waiting room',
            sub: game.busy
              ? 'A fight is on. You’re in the next one.'
              : `${game.room[0]?.name || 'The host'} starts the fight when everyone is here.`,
            big: 1,
            rows: [
              ...(game.invited === 'boss' ? [note(`You’ll fight ${BOSSES[game.hostWho].name}, ${BOSSES[game.hostWho].who}.`)] : []),
              ...room(),
              weapon(),
              go('How to play', 'how'),
              go('Controls', 'keys'),
              act('Leave the waiting room', () => game.cancel()),
            ],
          };
}
