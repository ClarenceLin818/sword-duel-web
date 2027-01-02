// What the pages of the menu are made of: the kinds of rows, and the rows and words that several pages share.
// A row is a plain object, and row() in ui.js turns it into a button, a slider or a line of text.
import { weaponLabel, ARENA_CHOICES, offers } from '../settings.js';
import { BOSSES } from '../../engines/bosses.js';
import { drillCalled } from '../../rules/drills.js';
import { MOBS } from '../../engines/mobs.js';
import { ENEMY_LOOKS } from '../../drawing/view.js';
import { WEAPON_IDS } from '../../rules/sim.js';
import { PLAYABLE_LEVELS } from '../../engines/boss-levels.js';
import { RUN_RULES } from '../../rules/run.js';
import { LEVEL_ENGINE_RULES } from '../../engines/level-rules.js';

export const SIDES = ['Red team', 'Teal team'];
// What falling costs in a Run with friends, for the menus.
export const BACK =
  `Whoever falls can be brought back: throw your weapon at them where they lie, and they get up with ` +
  `${LEVEL_ENGINE_RULES.revive.health * 100}% of their health. On the first map they are also back at the start by themselves after a ` +
  `few seconds, on the later ones not before the next map. The Run is over when all of you are down at once.`;
// The same with friends on a single map, and what one starts there with.
export const comeback = level =>
  level === RUN_RULES
    ? BACK
    : `Whoever falls can be brought back: throw your weapon at them where they lie, and they get up with ` +
      `${LEVEL_ENGINE_RULES.revive.health * 100}% of their health. ` +
      `${level.tier === 1 ? `They are also back ${level.at} by themselves after a few seconds. ` : ''}It is over when all of you ` +
      `are down at once.`;

export function createMenuParts(ui) {
  const game = ui.G,
    settings = () => game.S;
  const go = (title, page, current) => ({ t: title, go: page, cur: current });
  const act = (title, run, current) => ({ t: title, act: run, cur: current });
  const pick = (title, key, options) => ({ t: title, k: key, o: options });
  const slide = (title, key, min, max, step, write) => ({ t: title, k: key, a: min, b: max, st: step, f: write });
  const onoff = (title, key) => pick(title, key, ['Off', 'On']);
  const head = title => ({ head: title });
  const note = (text, warn) => ({ note: text, warn });
  const writePercent = value => Math.round(value) + '%';
  const back = () => ui.back();
  const ask = (heading, sub, noText, yesText, run) => ({ h: heading, sub, big: 1, rows: [act(noText, back), act(yesText, run)] });
  const inHand = () => (game.mode === 'title' ? settings().wep : game.sim.state.fighters[game.me].weapon);
  const weapon = () =>
    go(
      'Weapon',
      'wpn',
      settings().wep === inHand()
        ? weaponLabel(settings().wep)
        : `${weaponLabel(settings().wep)}, ${game.fight.changesAtOnce ? 'next' : ui.when()}`,
    );
  const map = () => go('Map', 'map', ARENA_CHOICES[game.mode === 'title' ? settings().map : game.sim.state.map][0]);
  const name = { t: 'Your name', text: 'name' };
  const list = items => (items.length > 1 ? items.slice(0, -1).join(', ') + ' and ' + items.at(-1) : items[0] || 'your friend');
  const foe = () => {
    const { company } = game.fight;
    return company ? list(company.map(game.nameOf)) : game.foeName || 'your friend';
  };
  const Foe = () => {
    const text = foe();
    return text[0].toUpperCase() + text.slice(1);
  };

  // The boss being fought, and the choice of one for the next fight.
  const he = () => BOSSES[game.who];
  const next = () => BOSSES[game.chosen];
  const which = () =>
    pick(
      'Boss',
      'boss',
      BOSSES.map(boss => boss.name),
    );
  const god = () => onoff('God mode', 'god');

  // The one attack he repeats: of the boss being fought, or of the one chosen on the page for the next fight.
  const whose = () => (game.mode === 'title' || ui.path.includes('boss') ? next() : he());
  const short = attack => (attack ? (attack.moves.length > 1 ? `Combo of ${attack.moves.length}` : attack.name) : 'All attacks');
  const only = () => go('Boss’s attack', 'drill', short(drillCalled(whose().kit, game.drills[whose().name])));

  // The opponent in practice, and his rows of settings without those that mean nothing for him.
  const who = () =>
    pick(
      'Opponent',
      'rival',
      MOBS.map(mob => mob.name),
    );
  const fits = rows => rows.filter(row => !game.rival.lacks?.rows?.includes(row.k));
  const can = (key, all) => all.filter(x => offers(game.rival, key, x));

  // Who still has to agree to fight again.
  const unsure = () =>
    list((game.fight.company ?? game.others).filter(i => !game.sim.state.wantsRematch[game.playerOf(i)]).map(game.nameOf));

  // The waiting room of a fight between friends. Everyone can change sides there, the host also the mode.
  const teams = () => (game.net?.me ? game.rules === 'team' : settings().pvp === 'Teams');
  const looks = () => {
    const counts = [0, 0],
      sides = game.teams;
    return game.room.map((unused, i) =>
      teams()
        ? [
            [0, 4, 5],
            [1, 6, 7],
          ][sides[i]][counts[sides[i]]++]
        : i,
    );
  };
  const brawlers = () => {
    const looksNow = looks(),
      sides = game.teams;
    return room().map((row, i) => ({
      ...row,
      dot: ENEMY_LOOKS[looksNow[i]].colour,
      has: (teams() ? SIDES[sides[i]] + ', ' : '') + row.has,
    }));
  };
  const mine = () => game.teams[game.net?.me ? game.seat : 0] || 0;
  const swap = () => (teams() && game.room.length > 1 ? [act('Change your team', () => game.swap(), SIDES[mine()])] : []);
  const room = () =>
    game.room.map((player, i) => ({
      who: (player.name || (i ? 'Friend' : 'Host')) + (i === (game.net?.me ? game.seat : 0) ? ' (you)' : ''),
      has: weaponLabel(WEAPON_IDS[player.weapon]),
    }));
  const late = () => (game.net?.me === 0 && game.net.waiting) || [];
  const nameInvite = () => {
    if (game.hostKind === '') return 'a duel';
    if (game.hostKind === 'boss') return 'the boss fight';
    if (game.hostKind === 'pvp') return 'a fight with friends';
    return [...PLAYABLE_LEVELS, RUN_RULES].find(level => level.id === game.hostKind)?.name;
  };
  const open = () => `Your invite to ${nameInvite()} is still open. Cancel it to make a new one.`;

  // Those of the mode that is on: paused, result, left and leave.
  const getModePages = () => game.fight.createPages(parts);

  const parts = {
    ui,
    game,
    getModePages,
    settings,
    go,
    act,
    pick,
    slide,
    onoff,
    head,
    note,
    pct: writePercent,
    back,
    ask,
    inHand,
    weapon,
    map,
    name,
    list,
    foe,
    Foe,
    he,
    next,
    which,
    god,
    whose,
    short,
    only,
    who,
    fits,
    can,
    unsure,
    teams,
    looks,
    brawlers,
    mine,
    swap,
    room,
    late,
    open,
  };
  return parts;
}
