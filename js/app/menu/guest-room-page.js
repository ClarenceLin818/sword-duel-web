// The waiting room as a guest sees it.
import { levelOrRunById, levelById } from '../../engines/boss-levels.js';
import { RUN_RULES } from '../../rules/run.js';
import { weaponLabel } from '../settings.js';
import { BOSSES } from '../../engines/bosses.js';

export function guestRoomPage({ game, note, list, room, weapon, go, act, teams, brawlers, swap }) {
  const describeTrip = () => {
    if (game.invited === RUN_RULES.id) return `You’ll go on a Run together: ${list(RUN_RULES.stops)}, one after the other.`;
    const level = levelById(game.invited);
    return `You’ll cross ${level.name} together, from ${level.start} to ${level.boss}.`;
  };
  return () =>
    levelOrRunById(game.invited)
      ? {
          h: 'Waiting room',
          sub: game.busy
            ? 'They’re on their way already. The host can start again with you.'
            : `${game.room[0]?.name || 'The host'} starts the game when everyone is here.`,
          big: 1,
          rows: [
            note(`${describeTrip()} Difficulty: ${weaponLabel(game.hostLevel)}.`),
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
