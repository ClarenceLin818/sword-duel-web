// What only a level shows over the picture: the maps, the friends and where they are, the question on the throne, and how
// the cannon or the catapult is used. The rest of the fight screen is in ui.js, whose put() changes the page only when a
// value is a new one.
import { FIGHT_RULES } from '../rules/sim.js';
import { drawLevelMap, drawMinimap } from '../drawing/level-map.js';
import { ENEMY_LOOKS } from '../drawing/view.js';

const find = selector => document.querySelector(selector);
const RIDE_HINT = 9; // how near the cannon or the catapult its hint shows, in metres
const FIRST_PAL = 3; // the friends of a level use the bars from this number on
const makeElement = (tag, text) => {
  const element = document.createElement(tag);
  if (text != null) element.textContent = text;
  return element;
};

export class LevelScreen {
  constructor(ui) {
    this.ui = ui;
  }
  get game() {
    return this.ui.G;
  }

  // Redraws the pages that show what the player has as soon as that changes.
  grown() {
    const { ui, game } = this;
    if (!game.fight.hasTabs) return;
    const player = game.sim.p,
      { souls, maxHealth: most, maxPosture: brim, damageFactor: force, attackSpeedFactor: fast, armed } = player,
      values = [souls, most, brim, force, fast, game.sim.calm, JSON.stringify(player.bag), armed];
    ui.put('grown', values.join(), () => {
      if (ui.open && ['level', 'bag'].includes(ui.path.at(-1))) ui.draw();
    });
  }

  // The minimap, all the way through a level, and the big one while its page is open.
  maps(view) {
    const { ui, game } = this,
      isOn = game.fight.hasTabs && !ui.over;
    ui.put('mapped', isOn, value => {
      find('#ui').classList.toggle('mapped', value);
      find('#mini').hidden = !value;
    });
    if (!isOn) return;
    const colourOf = i => ENEMY_LOOKS[game.sim.look(i)].colour,
      big = ui.open && find('#list .chart');
    if (big) drawLevelMap(big, game, colourOf, ui.look);
    else drawMinimap(find('#mini'), game, view.dir, colourOf, ui.key('Map'));
  }

  // ---------- friends ----------
  // How each of them is and where, at the top left under the objective, because they can be far away. Their bars also float
  // over them, as those of friends do in the boss fight.
  friends(colourOf) {
    const { ui, game } = this,
      { mates } = game.fight;
    ui.put('crew', mates.map(i => [i, game.nameOf(i), colourOf(i)].join()).join('|'), () => this.listFriends(mates, colourOf));
    for (const i of [0, 1, 2]) if (mates[i] === undefined) this.hidePal(FIRST_PAL + i);
    // Somebody has just gone down, and won't be back by themselves.
    const down = game.fight.isCrew && !game.sim.returns && !ui.open ? game.sim.downed(game.me) : [];
    ui.put('downs', down.join(), value => {
      if (!value) return;
      const names = down.map(i => game.nameOf(i)).join(' and ');
      ui.toast(`${names} ${down.length > 1 ? 'are' : 'is'} down. Throw your weapon at them to bring them back.`);
    });
    mates.forEach((fighter, i) => this.showFriend(fighter, i));
  }
  hidePal(number) {
    this.ui.put(`#pal${number}on`, false, () => {
      find(`#pal${number}`).hidden = true;
    });
  }
  listFriends(mates, colourOf) {
    const { game } = this,
      box = find('#crew');
    box.hidden = !mates.length;
    find('#ui').classList.toggle('crewed', mates.length > 0);
    box.replaceChildren(
      ...mates.map((fighter, i) => {
        const row = makeElement('div'),
          health = makeElement('i'),
          name = game.nameOf(fighter),
          pal = `#pal${FIRST_PAL + i}`;
        health.append(makeElement('u'));
        row.style.setProperty('--c', colourOf(fighter));
        find(pal).style.setProperty('--c', colourOf(fighter));
        find(`${pal} b`).textContent = name;
        row.append(makeElement('b', name), health, makeElement('span'));
        return row;
      }),
    );
  }
  showFriend(fighter, i) {
    const { ui, game } = this,
      friend = game.sim.state.fighters[fighter],
      row = find('#crew').children[i],
      place = this.whereIs(friend);
    ui.bars(`#pal${FIRST_PAL + i}`, friend);
    ui.put(`mate${i}`, Math.round((friend.health / (friend.maxHealth || FIGHT_RULES.health)) * 100), percent => {
      row.children[1].firstChild.style.width = `${percent}%`;
    });
    ui.put(`where${i}`, place, text => {
      row.children[2].textContent = text;
      row.classList.toggle('down', text === 'fallen');
    });
  }
  whereIs(friend) {
    const { game } = this,
      you = game.sim.state.fighters[game.me],
      distance = Math.hypot(friend.x - you.x, friend.z - you.z),
      metres = Math.round(distance / 5) * 5;
    if (friend.state === 'dead') return game.sim.returns ? 'fallen' : `down, ${metres} m away`;
    if (friend.cannonTime >= 0) return game.land.in;
    if (friend.onBossIsland !== you.onBossIsland) return friend.onBossIsland ? `with ${game.land.boss}` : game.land.on;
    return distance < 4 ? 'beside you' : `${metres} m away`;
  }

  // ---------- on the way ----------
  trek(sim) {
    const { ui, game } = this,
      player = sim.p;
    ui.flasks(player, game.land.pots(player));
    ui.put('crouch', player.crouching, isLow => {
      find('#pads [data-a=Crouch]').textContent = isLow ? 'Stand' : 'Crouch';
    });
    this.askAtThrone(sim);
    const isScene = !ui.open && sim.kinged >= 0 && (sim.state.phase === 'fight' || sim.beams >= 0);
    ui.put('cine', isScene, value => find('#ui').classList.toggle('cine', value));
    // No healing in the fight for the throne.
    ui.put('potless', sim.fights === true, value => {
      find('#you .pots').hidden = value;
    });
    ui.put('trek', this.hint(sim), text => {
      if (text) ui.toast(text);
    });
  }
  // The question can't be closed, only answered. Whoever opens the menu meanwhile gets back to it.
  askAtThrone(sim) {
    const { ui, game } = this,
      isAsked = sim.asked && performance.now() - (game.answered || -9e9) > 1500,
      left = sim.state.throneAct === 1 && sim.state.phase === 'fight' ? Math.ceil(sim.left_ - 1e-6) : 0;
    if (isAsked && !ui.open) ui.root('vow');
    else if (!isAsked && ui.open && ui.path[0] === 'vow') ui.close();
    // How long they still have, for everybody at the top in the middle, also for those who have chosen and for whoever sits there.
    ui.put('vow', left, seconds => {
      const clock = find('#left');
      clock.hidden = !seconds;
      clock.textContent = seconds || '';
      clock.classList.toggle('soon', seconds <= 3);
      find('#ui').classList.toggle('asking', !!seconds);
      if (seconds && seconds <= 3) game.sound('count', { exact: true });
    });
  }
  // What the boss waits for, or how to use the cannon or the catapult once the player stands before it.
  hint(sim) {
    const { land, fight } = this.game,
      player = sim.p,
      isFight = sim.state.phase === 'fight',
      isAlive = player.state !== 'dead',
      isBossWaiting = sim.stands(sim.giant) && !sim.after(sim.giant);
    if (player.justLanded && isBossWaiting && isFight) return player.state === 'rise' ? '' : `${land.boss} waits until you move.`;
    if (fight.isCrew && sim.atTop && isBossWaiting && isAlive)
      return `${land.boss} waits until all of you are ${land.walks ? 'inside' : 'here and up'}, or somebody walks up to him.`;
    if (!isFight || !(player.cannonTime < 0) || !isAlive || sim.atTop || !(sim.atCannon < RIDE_HINT)) return '';
    if (sim.barred) return `The ${land.ride} only works once nobody is after you.`;
    return `Walk up to the ${land.ride} to climb in.`;
  }
}
