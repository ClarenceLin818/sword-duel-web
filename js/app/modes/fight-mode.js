// What every mode of the game has in common. A mode is one kind of fight: who takes part, how it is started and moved on,
// and what it says. The game keeps the one that is on as game.fight, and the rest of the app asks it instead of asking
// which one it is. What is said here is true of a duel; the other modes change what differs.
import { ARENAS } from '../../definitions/catalog.js';
import { MAP_IDS, NO_INPUT } from '../../rules/sim.js';
import { weaponLabel } from '../settings.js';
import { createDuelPages } from '../menu/duel-mode-pages.js';

export const joinNames = names => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]);

export class FightMode {
  // table: what all of them need: { game, view, input, getUi, getWeapon }
  constructor(table) {
    Object.assign(this, table);
    this.table = table;
  }
  get sim() {
    return this.game.sim;
  }
  get settings() {
    return this.game.S;
  }
  get you() {
    return this.sim.state.fighters[this.game.me];
  }

  // ---------- what this mode has ----------
  word = 'duel'; // what the menu calls it
  hasRounds = true; // false where a fight goes on without rounds
  showsRound = true; // the number of the round at the top
  hasTools = false; // the shotgun, the spin attack and healing pots
  changesAtOnce = false; // another weapon is taken as soon as the player stands free, and not at the next round
  hasSouls = false; // defeated enemies leave Souls, and the player can buy levels for them
  allowsDrills = false; // the boss can repeat one attack
  usesRival = false; // the opponent is the one chosen in the menu
  canKeepLog = true;
  canCrouch = false;
  isWide = false; // the place is so large that steps are not heard everywhere
  locksAtStart = false; // on to the opponent, if that is what the player has set
  offersAfterFight = false; // the Gods make their offer once the fight is over
  lock = ''; // how the lock moves from one enemy to the next, see target-lock.js
  pitch = null; // how far up or down the camera looks at the start, if not level
  lowestTag = 150; // how far from the bottom the tag over a lost weapon stays
  // The menu has tabs, and one of them is a map.
  get hasTabs() {
    return false;
  }
  // More than two take part, so some blows are between two others.
  get hasSeveral() {
    return false;
  }
  // The players can be so far apart that they don't hear each other.
  get hearsByDistance() {
    return false;
  }
  get allowsGodMode() {
    return false;
  }

  // ---------- who takes part ----------
  // The one this player is up against.
  get foe() {
    return this.sim.facing(this.game.me);
  }
  // Everyone else, without those who have left.
  get others() {
    return [];
  }
  // The others whose bars are drawn beside those of the opponent.
  get pals() {
    return this.others;
  }
  // The friends on this player's side in a level.
  get mates() {
    return [];
  }
  // Those of them whose bars are drawn as those of friends.
  get allies() {
    return this.mates;
  }
  // Whom the menu means by "the others", or null if it is the one friend at the other end.
  get company() {
    return null;
  }
  // Is this a level that several have begun together?
  get isCrew() {
    return false;
  }
  playerOf(fighter) {
    return fighter && fighter - 1;
  }
  nameOf(fighter) {
    return this.game.names[this.playerOf(fighter)] || 'Friend';
  }
  // Who a fighter is in the list of what has just happened.
  labelOf(fighter) {
    const { game } = this;
    if (fighter === game.me) return 'You';
    if (game.mode !== 'ai') return game.foeName || 'Friend';
    return game.tutor || game.mob.id === 'duelist' ? 'AI' : game.mob.name;
  }
  // Runs fn with the rules looking at this player, who is not always the one in place 0.
  as(fn) {
    return fn();
  }

  // ---------- starting ----------
  // The same kind of fight, started again by this player alone.
  alone() {
    return this;
  }
  lessonOptions = {};
  settingsChanged() {}
  begun() {}

  // ---------- starting online ----------
  // What has to be here first, and what it is called.
  needs(info) {
    return [{ arena: info.map }, ARENAS[info.map].name];
  }
  // Notes which boss or level it is.
  prepare() {}
  seatOf(player) {
    return player;
  }
  mapFor(info) {
    return info.map;
  }
  optionsFor() {
    return {};
  }
  // How the fight log says what was started.
  logStart(options) {
    return options;
  }
  welcome() {
    return this.game.foeName ? `${this.game.foeName} has joined.` : 'Your friend has joined.';
  }
  // What to say if the fight goes on although this player has left, or '' if it doesn't.
  goesOnWithout() {
    return '';
  }
  // Can whoever is left go on without the network?
  get goesOnAlone() {
    return false;
  }
  // Ends a fight that can't go on.
  abandon() {
    this.game.left = true;
  }

  // ---------- one tick ----------
  // Every fight takes its buttons in the same form: a list with one packed input for each player, and null for who isn't there.
  inputs(own) {
    return [own, NO_INPUT];
  }
  tick(own) {
    this.sim.tick(this.inputs(own));
    this.game.log.tick(own, NO_INPUT, []);
  }
  afterTicks() {}
  noteKiller() {}
  // A level bought in the menu is bought while the game is paused.
  get buysInMenu() {
    return false;
  }
  // Is the player at something that the button for chests is for?
  get isAtOffer() {
    return false;
  }
  get hasTargets() {
    return true;
  }
  canLockOn() {
    return true;
  }

  // ---------- what happened ----------
  countResult() {}
  // The giant who is part of this, or whoever is in his place.
  giantIn() {
    return 1;
  }
  rulesOf() {
    return this.sim;
  }
  asGiantSees(event) {
    return event;
  }
  hasWorldSound() {
    return false;
  }
  // Between whom it happened. other: whoever it happened with. first and second: the two whose places count.
  sidesOf(event, isBig) {
    if (!isBig) return { other: 1 - event.by, first: 0, second: 1 };
    const other = event.by === 1 ? (event.who ?? 0) : 1;
    return { other, first: event.by === 1 ? other : event.by, second: 1 };
  }
  // How far away the slam of a weapon on the floor is.
  distanceTo() {
    return this.sim.dist();
  }
  metresTo(fighter) {
    const { you } = this,
      from = this.sim.state.fighters[fighter];
    return Math.hypot(from.x - you.x, from.z - you.z);
  }
  isWonBy(event) {
    return event.by === this.game.me;
  }
  isOwnRound() {
    return true;
  }
  startRound() {}
  tookGift() {}
  giftShout = 0;

  // ---------- the sounds of the place ----------
  get giant() {
    return 1;
  }
  get tune() {
    return null;
  }
  get crowdPlace() {
    return MAP_IDS[this.sim.state.map];
  }
  get surroundings() {
    return null;
  }

  // ---------- the screen ----------
  get isPale() {
    return false;
  }
  // The side this player's wins are counted for.
  get side() {
    return this.sim.side(this.game.me);
  }
  foeColour(colourOf) {
    return colourOf(this.foe);
  }
  get foeTitle() {
    return '';
  }
  // The bar of a boss: whose it is, his name, and whether it is there.
  get bossBar() {
    return { fighter: this.foe, name: '', isOn: false };
  }
  get canShowFoe() {
    return true;
  }
  isBarShown() {
    return true;
  }
  // What the button for chests would do now.
  get offer() {
    return '';
  }
  get asksNow() {
    return false;
  }
  showTools() {}
  // Those who are listening or looking for somebody, the nearest first.
  get listening() {
    return [];
  }
  get isWatching() {
    return false;
  }
  score() {
    return [];
  }
  ping() {
    return this.settings.ping === 'On' ? `Ping ${Math.round(this.game.session.rtt)} ms` : '';
  }
  tag() {
    return this.ping();
  }
  // The big letters in the middle, 'what|and what about it'.
  announcement() {
    const state = this.sim.state;
    if (state.phase === 'count') return this.getUi().countdown(this.matchUp());
    if (state.phase !== 'end' || state.phaseTime <= 0.7) return '';
    if (state.winner < 0) return 'Both down|This round is played again';
    return this.roundResult(state.winner === this.side);
  }
  matchUp() {
    const { pals } = this,
      fighters = this.sim.state.fighters,
      friends = pals.length > 1 ? ` and ${pals.length} friends` : pals.length ? ` and ${weaponLabel(fighters[pals[0]].weapon)}` : '';
    return `${weaponLabel(this.you.weapon)}${friends} against ${this.foeWords}`;
  }
  get foeWords() {
    return weaponLabel(this.sim.state.fighters[this.foe].weapon);
  }
  roundResult(hasWon) {
    const { roundsWon: wins } = this.sim.state;
    return `Round ${hasWon ? 'won' : 'lost'}|${wins[this.side]} – ${wins[1 - this.side]}`;
  }

  // ---------- the menu ----------
  opponentsFind = 'Your opponent finds';
  mapChange = 'The duel starts again from round 1, for both of you.';
  // The pages that differ from mode to mode: paused, result, left and leave.
  createPages(parts) {
    return createDuelPages(parts);
  }
}
