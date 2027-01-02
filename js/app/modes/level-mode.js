// The way through a level, alone or with friends. Here the host is fighter 0, everyone else on the way has a number of
// their own, and the friends come after them. Some lessons of the tutorial take place in a level as well.
import { GIFT_RULES } from '../../engines/helping-hand.js';
import { levelById, levelOfStage } from '../../engines/boss-levels.js';
import { LEVEL_ENGINE_RULES } from '../../engines/level-rules.js';
import { PORTAL_RULES, RUN_RULES, TELEPORT_TIMES } from '../../rules/run.js';
import { musicSceneOf } from '../../sound/music.js';
import { createLevelPages } from '../menu/level-mode-pages.js';
import { FightMode, joinNames } from './fight-mode.js';

export class LevelMode extends FightMode {
  word = 'game';
  hasRounds = false;
  showsRound = false;
  hasTools = true;
  changesAtOnce = true;
  canKeepLog = false;
  canCrouch = true;
  hasSouls = true;
  isWide = true;
  lock = 'grips';
  giftShout = 3.2;
  lessonOptions = { level: 'easy' };

  get land() {
    return this.game.land;
  }
  get hasTabs() {
    return !this.game.tutor;
  }
  get allowsGodMode() {
    return !this.isCrew;
  }
  createSim(options) {
    return new this.land.Sim(options);
  }

  // ---------- who takes part ----------
  get isCrew() {
    return !!this.sim?.many;
  }
  get hasSeveral() {
    return this.isCrew;
  }
  get hearsByDistance() {
    return this.isCrew;
  }
  get mates() {
    return this.isCrew ? this.sim.crew.filter(i => i !== this.game.me) : [];
  }
  get friends() {
    return this.mates;
  }
  get company() {
    return this.isCrew ? this.mates : null;
  }
  // The three enemies who matter most beside the one the player is up against.
  get others() {
    const { sim, foe } = this,
      distance = i => this.distanceTo(i);
    return sim
      .targets()
      .filter(i => i !== foe)
      .sort((one, other) => sim.after(other) - sim.after(one) || distance(one) - distance(other))
      .slice(0, 3);
  }
  playerOf(fighter) {
    return this.sim.playerAt(fighter);
  }
  nameOf(fighter) {
    if (fighter === this.game.me || this.playerOf(fighter) < 0) return this.sim.name(fighter);
    return super.nameOf(fighter);
  }
  labelOf(fighter) {
    return fighter === this.game.me ? 'You' : this.nameOf(fighter);
  }
  distanceTo(fighter) {
    return this.metresTo(fighter);
  }

  // ---------- starting ----------
  restart(text) {
    const { game, settings } = this;
    game.fresh(
      { seed: Math.floor(Math.random() * 1e9), level: settings.diff.toLowerCase(), god: settings.god === 'On', ...game.running },
      [this.getWeapon()],
      this.land.map,
    );
    game.enterFight(null, text);
  }
  landFor(info, kind) {
    return info.run ? levelOfStage(info.run) : levelById(kind);
  }
  needs(info, kind) {
    const land = this.landFor(info, kind);
    return [{ level: land.id }, land.name];
  }
  prepare(info, kind) {
    this.game.land = this.landFor(info, kind);
  }
  seatOf(player) {
    return this.land.seat(player);
  }
  mapFor() {
    return this.land.map;
  }
  optionsFor(info) {
    const { game } = this;
    return { seed: info.seed, players: info.n, eye: game.me, level: info.level, ...game.running };
  }
  welcome() {
    return `${this.land.land} with ${joinNames(this.mates.map(i => this.nameOf(i)))}.`;
  }
  goesOnWithout(player) {
    const name = this.game.names[player] || 'A friend';
    return this.isCrew && this.mates.length > 1 ? `${name} has left. The rest of you go on.` : '';
  }
  get goesOnAlone() {
    return this.isCrew;
  }
  aloneWords = ' You go on alone.';

  // ---------- one tick ----------
  inputs(own) {
    return this.sim.seats.map(i => (i === this.game.me ? own : null));
  }
  tick(own) {
    this.sim.tick(this.inputs(own));
  }
  lessonInputs(own) {
    return [own];
  }
  get buysInMenu() {
    return this.game.orders.length > 0 || this.game.gap;
  }
  get isAtOffer() {
    return !!this.sim.offers;
  }
  get hasTargets() {
    return this.sim.targets().length > 0;
  }
  canLockOn(fighter) {
    return fighter === this.foe || this.sim.after(fighter) || this.sim.inView(fighter);
  }
  // Remembers the boss who has just killed this player, until the player is back where they begin.
  noteKiller() {
    const { game, sim, you } = this;
    if (you.state !== 'dead') return;
    game.killer = sim.last(you.lastHitBy) && sim.stands(you.lastHitBy) ? this.land.boss : '';
  }

  // ---------- what happened ----------
  // Counts the deaths to the boss, but not those to a mini-boss on the way. That waits until the player is back where they
  // begin, which is also when they are asked.
  countResult(event) {
    const { game, sim } = this;
    if (event.kind === 'hit' && sim.last(event.by) && !sim.stands(event.by)) game.beat(this.land.boss);
    if (event.kind !== 'round' || event.by !== game.me || !game.killer) return;
    const name = game.killer;
    game.killer = '';
    game.fell(name);
  }
  acceptGift() {
    this.game.orders.push(GIFT_RULES.gives);
    this.getUi().close();
  }
  declineGift() {
    this.getUi().close();
    this.getUi().shout(GIFT_RULES.well.join('|'));
  }
  giantIn(event) {
    const fighters = this.sim.state.fighters;
    if (fighters[event.by]?.isBoss) return event.by;
    return fighters[event.vs]?.isBoss ? event.vs : 0;
  }
  rulesOf(giant) {
    return this.sim.judge(giant);
  }
  asGiantSees(event, giant) {
    return { ...event, by: event.by === giant ? 1 : 0 };
  }
  hasWorldSound() {
    return true;
  }
  sidesOf(event) {
    const other = event.vs ?? (event.by < 0 ? 0 : event.by);
    return { other, first: Math.max(0, event.by), second: other };
  }
  isWonBy(event) {
    return event.by === 0;
  }
  isOwnRound(event) {
    return event.by === this.game.me;
  }
  startRound() {
    this.view.snap = true;
    this.game.relock = this.settings.aim === 'Locked on';
  }

  // ---------- the sounds of the place ----------
  get giant() {
    return this.sim.giant;
  }
  get tune() {
    return musicSceneOf(this.sim, true);
  }
  get crowdPlace() {
    return this.sim.atTop && this.land.top;
  }
  get surroundings() {
    const { sim } = this;
    return { id: this.land.id, hasNoticed: sim.chased, isAtTop: sim.atTop };
  }

  // ---------- the screen ----------
  // While somebody is put back where they jumped, or taken away by the portal.
  get isPale() {
    return this.you.sunkTime >= 0 || (this.sim.beams >= TELEPORT_TIMES.pale && !this.getUi().over);
  }
  get side() {
    return 0;
  }
  get foeTitle() {
    return this.nameOf(this.foe);
  }
  // The boss whose bar is shown, or 0. In a Run it goes once the portal is open.
  get lord() {
    return this.sim.state.portalTime >= PORTAL_RULES.opens ? 0 : this.sim.lord;
  }
  // Always the boss himself: the one the player is up against is whoever is nearest, and once the boss is down that is
  // somebody on the way.
  get bossBar() {
    const { lord, sim } = this;
    if (lord) return { fighter: lord, name: sim.name(lord), isOn: true };
    return { fighter: sim.giant, name: this.land.boss, isOn: false };
  }
  get canShowFoe() {
    return !this.lord || this.lord !== this.foe;
  }
  // In the fight for the throne friends are enemies, who have bars as such.
  get allies() {
    return this.sim.fights ? [] : this.mates;
  }
  isBarShown(fighter, isLockedOn) {
    const { sim } = this;
    if (isLockedOn || sim.after(fighter)) return true;
    if (this.allies.includes(fighter) && sim.state.fighters[fighter].cannonTime < 0) return true;
    return sim.stands(fighter) && this.distanceTo(fighter) < 12;
  }
  get offer() {
    return !this.game.tutor && this.sim.offers ? this.sim.offer : '';
  }
  // The question of the Gods waits until the player stands where they begin again.
  get asksNow() {
    const { game, sim } = this;
    return !game.tutor && !game.god && !sim.asked && sim.state.phase === 'fight' && this.you.state === 'free';
  }
  showTools() {
    if (!this.game.tutor) this.getUi().levelScreen.trek(this.sim);
  }
  get listening() {
    const { sim } = this,
      fighters = sim.state.fighters,
      hasHeard = i => fighters[i].heardTime >= 0 || fighters[i].startledTime >= 0 || sim.alarmed(i),
      distance = i => this.distanceTo(i);
    return sim.mobs
      .filter(i => hasHeard(i) && sim.stands(i) && !sim.after(i) && distance(i) < LEVEL_ENGINE_RULES.lock)
      .sort((one, other) => distance(one) - distance(other));
  }

  tag() {
    const { game, sim, land } = this,
      { state: state } = sim,
      waiting = game.net?.me === 0 ? game.net.waiting?.length : 0,
      goal = state.portalTime >= 0 ? 'Step through the Portal' : sim.atTop ? land.name : sim.freed ? land.after(state) : land.goal;
    return `${goal}${waiting ? `. ${waiting} waiting for you` : ''}${game.god ? '. God mode' : ''}`;
  }
  announcement() {
    const { game, sim } = this,
      { state: state } = sim;
    const isLying = state.phase === 'fight' && this.you.state === 'dead' && this.you.stateTime > 0.7;
    if (this.isCrew && isLying && !(state.throneAct > 2)) return this.fallenWords();
    if (sim.fights && state.throneActTime < 4)
      return `${state.throneActTime < 3 ? Math.ceil(3 - state.throneActTime) : 'Fight'}|The last one standing takes the crown`;
    if (sim.asked === false && state.throneAct === 1 && game.me !== state.rulerIndex)
      return 'The king is dead|Waiting for the others to choose';
    if (state.throneAct === 1 && game.me === state.rulerIndex)
      return 'You have the throne|The others choose: take the crown or bend the knee';
    if (state.phase === 'end' && state.phaseTime > 0.7) return state.winner ? this.lostWords() : this.wonWords();
    if (state.phase !== 'fight') return '';
    if (sim.found) return this.land.gets[sim.found](button => this.getUi().key(button), sim);
    if (state.fightTime >= 3.5 || sim.chased || game.tutor) return '';
    return `${this.land.name}|${game.run ? `Map ${game.run.at + 1} of ${RUN_RULES.tiers.length}. ` : ''}${this.land.goal}`;
  }
  // While the player lies there and friends are still on their feet.
  fallenWords() {
    const { sim } = this;
    if (sim.fights) return 'You fell|The last one standing takes the crown';
    if (!sim.returns) return 'You fell|A friend can bring you back by throwing their weapon at you';
    return `You fell|Back ${this.land.at}${this.mates.length ? ', while the others go on' : ''}`;
  }
  lostWords() {
    const { game } = this;
    if (!this.sim.opts.run) return `You fell|Back ${this.land.at}`;
    return `${game.run ? 'The Run is over' : 'It is over'}|${this.isCrew ? 'All of you have fallen' : 'You fell'}`;
  }
  wonWords() {
    const { game, sim } = this;
    if (sim.beams >= 0) {
      if (sim.kinged >= 0 || sim.beams >= 2.4) return '';
      const { next } = sim.opts.run;
      if (next) return `${next}|Map ${game.run.at + 2} of ${RUN_RULES.tiers.length} is next`;
      if (game.run) return 'Run complete|Well fought';
    }
    return `${this.endingWords}|Well fought`;
  }
  get endingWords() {
    const { land } = this,
      king = this.sim.state.rulerIndex;
    if (!land.ends) return `${land.boss} is down`;
    if (!(king >= 0) || king === this.game.me) return land.ends;
    return this.sim.state.fighters[king].hasLeft ? 'The throne is empty' : `${this.nameOf(king)} has the throne`;
  }

  createPages(parts) {
    return createLevelPages(parts, this);
  }
}
