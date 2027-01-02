// The menu in a level or a Run: paused, over, and when somebody leaves.
import { RUN_RULES } from '../../rules/run.js';
import { weaponLabel } from '../settings.js';
import { createDuelPages } from './duel-mode-pages.js';

export function createLevelPages(parts, fight) {
  const { ui, game, go, act, ask, pick, Foe, foe, note, weapon, god, settings, late, list, unsure } = parts,
    isOnline = () => game.mode === 'net',
    waitingRoom = (text = 'Waiting room') => go(text, game.trip.friends, `${game.room.length || 1} of 4`),
    isInviting = () => game.hosting && game.hostKind === game.trip.id,
    leaving = () => {
      const text = `Leave ${game.trip.place}`;
      return isOnline() ? go(text, 'leave') : act(text, () => game.leave());
    };

  // ---------- how it ended ----------
  const title = hasLost => {
    if (!hasLost) return game.run ? 'Run complete' : fight.endingWords;
    if (game.run) return 'The Run is over';
    return fight.isCrew ? 'All of you fell' : 'You fell';
  };
  const standing = () => {
    const { left } = game.sim;
    return left ? `${left} of the ${game.land.others} enemies on the way ${left === 1 ? 'was' : 'were'} still standing. ` : '';
  };
  const lostText = () => {
    const { land, run } = game;
    if (!run) {
      const keeps = land.tier > 1 ? 'the levels that this map begins with' : 'no Souls or levels';
      return `${standing()}You start again ${land.at}, with ${keeps}.`;
    }
    const where = run.at ? `on map ${run.at + 1} of ${RUN_RULES.tiers.length}, ${land.name}` : `on the first map, ${land.name}`;
    return (
      `${fight.isCrew ? 'All of you fell' : 'You fell'} ${where}. ${standing()}A new Run starts from the first map, without ` +
      `Souls or levels.`
    );
  };
  const wonText = () => {
    const { sim, land, run } = game,
      { left } = sim,
      falls = sim.state.fallCount + (sim.opts.run ? sim.crew.filter(i => sim.state.fighters[i].state === 'dead').length : 0),
      times = falls === 1 ? 'once' : falls === 2 ? 'twice' : `${falls} times`,
      place = run ? list(game.stops) : land.name,
      friends = fight.mates.length ? ` and ${foe()}` : '',
      fell =
        `and ${fight.isCrew ? 'you all ' : ''}fell ${times}${fight.isCrew ? ' between you' : ''} ` +
        `${run ? 'on this last map' : 'on the way'}`,
      never = run ? 'and didn’t fall on this last map' : 'without falling once',
      rest = left
        ? `${left} of the ${land.others} others ${left === 1 ? 'is' : 'are'} still standing.`
        : `All ${land.others} enemies on the way are down.`,
      weaponName = weaponLabel(sim.state.fighters[game.me].weapon);
    return (
      `You made it through ${place} with ${weaponName}${friends}, ${falls ? fell : never}. ` +
      `${rest}${sim.helped ? ' God mode was on.' : ''}`
    );
  };
  const rowsOnline = () => {
    const isSomeoneNew = late().length > 0,
      everyone = () => list([...fight.mates.map(i => fight.nameOf(i)), ...late().map(name => name || 'a friend')]);
    const again = () => {
      if (!game.run) return [act(game.again ? `Waiting for ${unsure()}…` : `Play again from ${game.land.start}`, () => game.rematch())];
      if (game.net?.me) return [note(`${game.room[0]?.name || 'The host'} can start a new Run.`)];
      return isSomeoneNew ? [] : [act('Start a new Run', () => game.startParty())];
    };
    return [
      ...(isSomeoneNew ? [act(`${game.run ? 'Start a new Run' : 'Start again'} with ${everyone()}`, () => game.startParty())] : []),
      ...again(),
      ...(game.hosting ? [waitingRoom('Waiting room, or another difficulty')] : []),
      weapon(),
      go('Settings', 'sound'),
      leaving(),
    ];
  };
  const rowsAlone = () => [
    act(game.run ? 'Start a new Run' : `Play again from ${game.land.start}`, () => (game.run ? game.startRun() : game.rematch())),
    ...(isInviting() ? [waitingRoom()] : []),
    pick('Difficulty', 'diff', ['Easy', 'Normal', 'Hard']),
    ...(fight.isCrew ? [] : [god()]),
    weapon(),
    go('Settings', 'sound'),
    leaving(),
  ];

  // ---------- while it goes on ----------
  const jumpOrGod = () => {
    if (game.trial) return [act('End Jump Testing', () => game.endTrial('Back in your game.'))];
    return isOnline() || fight.isCrew ? [] : [god()];
  };
  const startAgain = () => {
    if (isOnline() || game.trial) return [];
    if (game.run) return [act(`Start a new Run${fight.isCrew ? ' alone' : ''}`, () => game.startRun())];
    return [act(`Start again ${fight.isCrew ? 'alone ' : ''}from ${game.land.start}`, () => game.restart(`Back ${game.land.at}.`))];
  };

  return {
    ...createDuelPages(parts),
    paused: () => ({
      h: isOnline() ? 'Menu' : 'Paused',
      sub: game.run ? `${game.land.name}, map ${game.run.at + 1} of ${RUN_RULES.tiers.length} of your Run` : game.land.name,
      big: 1,
      rows: [
        act(isOnline() ? 'Back to the game' : 'Resume', () => ui.close()),
        ...(isInviting() ? [waitingRoom()] : []),
        weapon(),
        ...jumpOrGod(),
        ...startAgain(),
        go('How to play', 'how'),
        go('Controls', 'keys'),
        go('Settings', 'sound'),
        go('Inspect the fight', 'insp', settings().inspect),
        leaving(),
      ],
    }),
    result: () => {
      const hasLost = !!game.sim.opts.run && !!game.sim.state.lastWinner;
      return {
        h: title(hasLost),
        sub: hasLost ? lostText() : wonText(),
        big: 1,
        rows: isOnline() ? rowsOnline() : rowsAlone(),
      };
    },
    leave: () => {
      const several = game.me ? `${Foe()} go on without you.` : 'You’re the host. If you leave, each of the others goes on alone.',
        text = fight.mates.length < 2 ? `${Foe()} can go on without you.` : several,
        question = `Leave ${game.trip.place}`;
      return ask(`${question}?`, text, 'Stay', question, () => game.leave());
    },
  };
}
