// A free-for-all or a team fight between friends, always online. Fighters have the numbers of their players.
import { BrawlSim } from '../../rules/brawl.js';
import { createBrawlPages } from '../menu/brawl-mode-pages.js';
import { SIDES } from '../menu/menu-parts.js';
import { FightMode, joinNames } from './fight-mode.js';

export class BrawlMode extends FightMode {
  word = 'fight';
  hasSeveral = true;
  lock = 'holds';
  opponentsFind = 'Your opponents find';
  mapChange = 'The match starts again from round 1, for everyone.';

  createSim(options) {
    return new BrawlSim(options);
  }
  optionsFor(info) {
    const isTeamFight = info.mode === 'team';
    return { sides: isTeamFight ? info.sides : info.weapons.map((unused, i) => i), team: isTeamFight };
  }

  get others() {
    const { game } = this;
    return game.names.map((unused, player) => player).filter(i => i !== game.me && !this.sim.state.fighters[i]?.hasLeft);
  }
  get pals() {
    return this.others.filter(i => i !== this.foe);
  }
  get company() {
    return this.others;
  }
  playerOf(fighter) {
    return fighter;
  }
  nameOf(fighter) {
    return this.game.names[fighter] || `Player ${fighter + 1}`;
  }
  labelOf(fighter) {
    return fighter === this.game.me ? 'You' : this.nameOf(fighter);
  }
  as(fn) {
    return this.sim.as(this.game.me, fn);
  }

  welcome() {
    return `${this.matchUp()}.`;
  }
  goesOnWithout(player) {
    return !this.game.left && this.others.length > 1 ? `${this.nameOf(player)} has left.` : '';
  }
  abandon() {
    const { game } = this;
    if (game.left) return;
    game.why = game.me ? 'The host has left, so it can’t go on.' : 'Everyone else has left.';
    game.left = true;
    game.net?.alone();
  }

  sidesOf(event) {
    const other = event.vs ?? (event.by < 0 ? 0 : event.by);
    return { other, first: Math.max(0, event.by), second: other };
  }
  distanceTo(fighter) {
    return this.metresTo(fighter);
  }
  isWonBy(event) {
    return event.side === this.side;
  }

  get foeTitle() {
    return this.nameOf(this.foe);
  }
  get isWatching() {
    return this.you.health <= 0 && this.sim.state.phase === 'fight' && !this.game.left;
  }
  // Who fights whom, in words.
  matchUp() {
    const { sim } = this,
      namesOn = isMine => this.others.filter(i => (sim.side(i) === this.side) === isMine).map(i => this.nameOf(i));
    return `${joinNames(['You', ...namesOn(true)])} against ${joinNames(namesOn(false))}`;
  }
  sideNames = SIDES;
  // Round wins: [name, wins, a fighter whose colour it has, has left] for everyone, or for both teams.
  score() {
    const { sim, game } = this,
      { roundsWon: wins } = sim.state;
    if (sim.opts.team) return wins.map((count, team) => [SIDES[team], count, sim.sides.indexOf(team), false]);
    return wins.map((count, i) => [i === game.me ? 'You' : this.nameOf(i), count, i, sim.state.fighters[i].hasLeft]);
  }
  get scoreWords() {
    return this.score()
      .map(([name, count]) => `${name} ${count}`)
      .join(', ');
  }
  roundResult(hasWon) {
    return `Round ${hasWon ? 'won' : 'lost'}|${this.scoreWords}`;
  }

  createPages(parts) {
    return createBrawlPages(parts, this);
  }
}
