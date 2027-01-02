// What the pages of the menu are made of: the kinds of rows, and the rows and words that several pages share.
// A row is a plain object, and row() in ui.js turns it into a button, a slider or a line of text.
import { wname, MAPS, offers } from '../settings.js';
import { BOSSES } from '../../engines/bosses.js';
import { drill } from '../../rules/drills.js';
import { MOBS } from '../../engines/mobs.js';
import { LOOKS } from '../../drawing/view.js';
import { WEAPON_IDS } from '../../rules/sim.js';
import { LANDS } from '../../engines/boss-levels.js';
import { RUN } from '../../rules/run.js';
import { ISLAND } from '../../engines/level-rules.js';

export const SIDES = ['Red team', 'Teal team'];
// What falling costs in a Run with friends, for the menus.
export const BACK = `Whoever falls can be brought back: throw your weapon at them where they lie, and they get up with ${ISLAND.revive.health * 100}% of their health. On the first map they are also back at the start by themselves after a few seconds, on the later ones not before the next map. The Run is over when all of you are down at once.`;
// The same with friends on a single map, and what one starts there with.
export const comeback = L =>
  L === RUN
    ? BACK
    : `Whoever falls can be brought back: throw your weapon at them where they lie, and they get up with ${ISLAND.revive.health * 100}% of their health. ${L.tier === 1 ? `They are also back ${L.at} by themselves after a few seconds. ` : ''}It is over when all of you are down at once.`;

export function createMenuParts(ui) {
  const game = ui.G,
    settings = () => game.S;
  const go = (t, p, cur) => ({ t, go: p, cur });
  const act = (t, f, cur) => ({ t, act: f, cur });
  const pick = (t, k, o) => ({ t, k, o });
  const slide = (t, k, a, b, st, f) => ({ t, k, a, b, st, f });
  const onoff = (t, k) => pick(t, k, ['Off', 'On']);
  const head = t => ({ head: t });
  const note = (t, warn) => ({ note: t, warn });
  const pct = v => Math.round(v) + '%';
  const back = () => ui.back();
  const ask = (h, sub, no, yes, f) => ({ h, sub, big: 1, rows: [act(no, back), act(yes, f)] });
  const inHand = () => (game.mode === 'title' ? settings().wep : game.sim.s.f[game.me].w);
  const weapon = () =>
    go(
      'Weapon',
      'wpn',
      settings().wep === inHand() ? wname(settings().wep) : `${wname(settings().wep)}, ${game.fight.changesAtOnce ? 'next' : ui.when()}`,
    );
  const map = () => go('Map', 'map', MAPS[game.mode === 'title' ? settings().map : game.sim.s.map][0]);
  const name = { t: 'Your name', text: 'name' };
  const list = a => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a.at(-1) : a[0] || 'your friend');
  const foe = () => {
    const { company } = game.fight;
    return company ? list(company.map(game.nameOf)) : game.foeName || 'your friend';
  };
  const Foe = () => {
    const t = foe();
    return t[0].toUpperCase() + t.slice(1);
  };

  // The boss being fought, and the choice of one for the next fight.
  const he = () => BOSSES[game.who];
  const next = () => BOSSES[game.chosen];
  const which = () =>
    pick(
      'Boss',
      'boss',
      BOSSES.map(b => b.name),
    );
  const god = () => onoff('God mode', 'god');

  // The one attack he repeats: of the boss being fought, or of the one chosen on the page for the next fight.
  const whose = () => (game.mode === 'title' || ui.path.includes('boss') ? next() : he());
  const short = o => (o ? (o.moves.length > 1 ? `Combo of ${o.moves.length}` : o.name) : 'All attacks');
  const only = () => go('Boss’s attack', 'drill', short(drill(whose().kit, game.drills[whose().name])));

  // The opponent in practice, and his rows of settings without those that mean nothing for him.
  const who = () =>
    pick(
      'Opponent',
      'rival',
      MOBS.map(m => m.name),
    );
  const fits = rows => rows.filter(r => !game.rival.lacks?.rows?.includes(r.k));
  const can = (k, all) => all.filter(x => offers(game.rival, k, x));

  // Who still has to agree to fight again.
  const unsure = () => list((game.fight.company ?? game.others).filter(i => !game.sim.s.again[game.playerOf(i)]).map(game.nameOf));

  // The waiting room of a fight between friends. Everyone can change sides there, the host also the mode.
  const teams = () => (game.net?.me ? game.rules === 'team' : settings().pvp === 'Teams');
  const looks = () => {
    const n = [0, 0],
      T = game.teams;
    return game.room.map((_, i) =>
      teams()
        ? [
            [0, 4, 5],
            [1, 6, 7],
          ][T[i]][n[T[i]]++]
        : i,
    );
  };
  const brawlers = () => {
    const L = looks(),
      T = game.teams;
    return room().map((r, i) => ({ ...r, dot: LOOKS[L[i]].colour, has: (teams() ? SIDES[T[i]] + ', ' : '') + r.has }));
  };
  const mine = () => game.teams[game.net?.me ? game.seat : 0] || 0;
  const swap = () => (teams() && game.room.length > 1 ? [act('Change your team', () => game.swap(), SIDES[mine()])] : []);
  const room = () =>
    game.room.map((p, i) => ({
      who: (p.name || (i ? 'Friend' : 'Host')) + (i === (game.net?.me ? game.seat : 0) ? ' (you)' : ''),
      has: wname(WEAPON_IDS[p.weapon]),
    }));
  const late = () => (game.net?.me === 0 && game.net.waiting) || [];
  const open = () =>
    `Your invite to ${{ '': 'a duel', boss: 'the boss fight', pvp: 'a fight with friends', ...Object.fromEntries([...LANDS, RUN].map(l => [l.id, l.name])) }[game.hostKind]} is still open. Cancel it to make a new one.`;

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
    pct,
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
