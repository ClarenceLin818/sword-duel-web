// A boss fight, alone or together with up to three friends. The boss is fighter 1, the host 0 and the friends 2 to 4.
import { fighterIndexOf } from '../../engines/boss.js';
import { BOSSES, bossIndexOf } from '../../engines/bosses.js';
import { GIFT_RULES } from '../../engines/helping-hand.js';
import { LEVEL_ENGINE_RULES } from '../../engines/level-rules.js';
import { FightRecorder } from '../../online/fight-log.js';
import { musicSceneOf } from '../../sound/music.js';
import { botSettings } from '../settings.js';
import { createBossPages } from '../menu/boss-mode-pages.js';
import { FightMode, joinNames } from './fight-mode.js';

const GUNFIRE = ['raise', 'blast', 'click', 'found', 'boon']; // what the Gods' gift brings to a boss fight from the levels

export class BossMode extends FightMode {
  word = 'fight';
  showsRound = false;
  hasTools = true;
  changesAtOnce = true;
  allowsGodMode = true;
  allowsDrills = true;
  locksAtStart = true;
  offersAfterFight = true;
  pitch = -0.05;
  lowestTag = 250;
  giftShout = 2.2;

  get boss() {
    return BOSSES[this.game.who];
  }
  createSim(options) {
    return new this.boss.Sim(options);
  }
  get foe() {
    return 1;
  }
  get company() {
    return this.others;
  }
  labelOf(fighter) {
    if (fighter === this.game.me) return 'You';
    return fighter === 1 ? this.sim.spec.name : this.nameOf(fighter);
  }
  as(fn) {
    return this.sim.as(this.game.me, fn);
  }

  begun() {
    this.giveAgain();
  }
  restart(text) {
    const { game, boss } = this,
      seed = Math.floor(Math.random() * 1e9),
      weapons = [this.getWeapon(), 0];
    game.fresh({ seed, god: game.god, only: game.only }, weapons, boss.map);
    game.enterFight(new FightRecorder(game.sim, weapons, boss.map, seed, boss.id), [text, game.repeats()].filter(Boolean).join(' '));
  }
  get opponentRecord() {
    return botSettings(this.settings);
  }

  countResult(event) {
    const { game } = this,
      { name } = this.boss;
    if (event.kind === 'over' && event.by === 0) {
      delete game.given[name];
      game.beat(name);
    } else if (event.kind === 'over' && !game.given[name]) game.fell(name);
    if (event.kind === 'round') this.giveAgain();
  }
  // What the Gods have given stays for every new try against the same boss.
  giveAgain() {
    const { game } = this,
      given = game.given[this.boss.name];
    if (given) game.orders.push(given === 'taken' ? GIFT_RULES.has : GIFT_RULES.gives);
  }
  tookGift() {
    this.game.given[this.boss.name] = 'taken';
  }
  acceptGift(name) {
    const { game } = this,
      ui = this.getUi();
    game.given[name] = 'laid';
    if (game.mode === 'ai') return game.restart('A shotgun lies in front of you.');
    ui.root('main');
    ui.toast('A shotgun will lie in front of you when the next fight starts.');
  }
  declineGift() {
    this.getUi().root('gitgud');
  }

  hasWorldSound(kind) {
    return GUNFIRE.includes(kind);
  }
  isWonBy(event) {
    return event.by === 0;
  }
  startRound(isFirst) {
    if (isFirst) this.input.locked = this.settings.aim === 'Locked on';
  }

  get tune() {
    return musicSceneOf(this.sim, false);
  }
  get side() {
    return 0;
  }
  get bossBar() {
    return { fighter: 1, name: this.sim.spec.name, isOn: !this.game.left };
  }
  get canShowFoe() {
    return false;
  }
  showTools() {
    this.as(() => this.getUi().flasks(this.sim.p, LEVEL_ENGINE_RULES.pot.most));
  }
  tag() {
    const { game } = this;
    if (game.mode !== 'ai') return this.ping();
    const waiting = game.room.length - 1,
      invite = waiting > 0 ? `Boss fight. ${waiting} waiting for you` : 'Boss fight. Your invite is open';
    return (game.hosting ? invite : 'Boss fight') + (game.god ? '. God mode' : '');
  }
  get foeWords() {
    return this.sim.spec.name;
  }
  roundResult(hasWon) {
    if (!hasWon) return `${this.boss.lost}|Try again`;
    return `${this.boss.won}|${this.sim.helped ? 'With God mode' : 'Well fought'}`;
  }

  createPages(parts) {
    return createBossPages(parts, this);
  }
}

export class SharedBossMode extends BossMode {
  hasSeveral = true;
  allowsGodMode = false;
  allowsDrills = false;

  // Started again after the friends have left, it is an ordinary boss fight.
  alone() {
    return new BossMode(this.table);
  }
  get others() {
    const { game } = this;
    return game.names.map((name, player) => fighterIndexOf(player)).filter(i => i !== game.me && !this.sim.state.fighters[i]?.hasLeft);
  }

  needs(info) {
    const boss = BOSSES[bossIndexOf(info.boss)];
    return [{ boss: boss.id }, boss.name];
  }
  prepare(info) {
    this.game.who = bossIndexOf(info.boss);
  }
  seatOf(player) {
    return fighterIndexOf(player);
  }
  mapFor() {
    return this.boss.map;
  }
  optionsFor(info) {
    return { seed: info.seed, players: info.n };
  }
  logStart({ seed, players }) {
    return { boss: seed, players, who: this.boss.id };
  }
  welcome() {
    return `You fight ${this.sim.spec.name} with ${joinNames(this.pals.map(i => this.nameOf(i)))}.`;
  }
  goesOnWithout(player) {
    return this.pals.length > 1 ? `${this.game.names[player] || 'A friend'} has left. The rest of you fight on.` : '';
  }
  get goesOnAlone() {
    return true;
  }
  aloneWords = ' You fight on alone.';
  get friends() {
    return this.pals;
  }

  inputs(own) {
    const { game } = this;
    return game.names.map((name, player) => (fighterIndexOf(player) === game.me ? own : null));
  }
  distanceTo(fighter) {
    return this.metresTo(fighter);
  }
  foeColour() {
    return '#e0862c';
  }
}
