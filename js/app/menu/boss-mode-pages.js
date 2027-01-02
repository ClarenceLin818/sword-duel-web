// The menu of a boss fight, alone or with friends: paused, over, and when somebody leaves.
import { weaponLabel } from '../settings.js';
import { createDuelPages } from './duel-mode-pages.js';
import { pausedPage } from './paused-page.js';

export function createBossPages(parts, fight) {
  const { game, go, act, ask, Foe, foe, weapon, god, he, only, late, list, unsure } = parts,
    waitingRoom = (text = 'Waiting room') => go(text, 'pair', `${game.room.length || 1} of 4`),
    isInviting = () => game.hosting && game.hostBoss;
  return {
    ...createDuelPages(parts),
    paused: () =>
      pausedPage(parts, {
        back: 'Back to the fight',
        rows: [
          weapon(),
          ...(game.mode === 'ai'
            ? [
                ...(fight.hasSeveral ? [] : [only(), god()]),
                act('Restart the fight', () => game.restart('The fight starts again.')),
                ...(isInviting() ? [waitingRoom()] : []),
              ]
            : []),
        ],
        leavePractice: 'Leave the boss fight',
        leaveOnline: 'Leave the boss fight',
      }),
    result: () => {
      const { sim } = game,
        boss = sim.state.fighters[1],
        isOnline = game.mode === 'net',
        hasWon = sim.state.roundsWon[0] > 0,
        left = Math.ceil((boss.health / boss.maxHealth) * 100),
        friends = fight.hasSeveral ? ` and ${foe()}` : '',
        won = `You won with ${weaponLabel(sim.state.fighters[game.me].weapon)}${friends}.`,
        lost = `${he().her ? 'She' : 'He'} had ${left}% of ${he().her ? 'her' : 'his'} health left.`;
      return {
        h: hasWon ? he().won : he().lost,
        sub: (hasWon ? won : lost) + (sim.helped ? ' God mode was on.' : ''),
        big: 1,
        rows: [
          ...(isOnline && late().length
            ? [
                act(`Fight again with ${list([...fight.pals.map(i => fight.nameOf(i)), ...late().map(name => name || 'a friend')])}`, () =>
                  game.startParty(),
                ),
              ]
            : []),
          act(game.again ? `Waiting for ${unsure()}…` : `Fight ${he().her ? 'her' : 'him'} again`, () => game.rematch()),
          ...(!isOnline && !fight.hasSeveral ? [only(), god()] : []),
          ...(isInviting() ? [waitingRoom(isOnline ? 'Waiting room, or another boss' : 'Waiting room')] : []),
          ...(isOnline ? [] : [go('Choose another boss', 'boss')]),
          weapon(),
          go('Inspect the fight', 'insp'),
          go('Settings', 'sound'),
          isOnline ? go('Leave the boss fight', 'leave') : act('Leave the boss fight', () => game.leave()),
        ],
      };
    },
    leave: () => {
      const one = game.sim.state.phase === 'over' ? `${Foe()} can fight on without you.` : `${Foe()} fights on alone if you leave now.`,
        several = game.me ? `${Foe()} fight on without you.` : 'You’re the host. If you leave, each of the others fights on alone.',
        text = fight.pals.length < 2 ? one : several;
      return ask('Leave the fight?', text, 'Stay', 'Leave the fight', () => game.leave());
    },
  };
}
