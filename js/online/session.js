// Keeps the copies of a fight in step over the network, one in each player's browser. This is "rollback":
// your own buttons act at once (after a delay of a few hundredths of a second), the others are assumed to keep doing
// what they last did, and when their real input arrives and differs, the last few ticks are replayed with it.
// Player 0 is the host. He has a line to everyone and passes the buttons on; the others only have a line to him.
// No network code here: send(message, player) goes out, receive(message, player) comes in.
import { isValidBag } from '../definitions/items.js';
import { TOOL_RULES, TOOL_NUMBER_FIELDS, TOOL_FLAG_FIELDS } from '../rules/player-tools.js';
import { isValidEffectState } from '../rules/effects.js'; // status effects
import {
  WEAPON_STATS,
  TICK_SECONDS,
  NO_INPUT,
  inputWithoutPlayer,
  tidyInput,
  WEAPON_IDS,
  COMBO_ATTACKS,
  SPECIAL_ATTACKS,
  CHARGES,
  OTHER_ATTACKS,
  SPIN_ATTACK,
  ARENA_FLOORS,
  STRUCK_MOVES,
  copyState,
} from '../rules/sim.js';
import { LEVEL_FIELDS } from '../definitions/souls-levels.js';

const SNAPSHOTS_KEPT = 240;
const TICKS_BETWEEN_CHECKS = 60;
// How many letters of the host's state go in one message.
// PeerJS refuses more than 16300 bytes, and Scout Island's state is about 20000.
const PIECE_LENGTH = 11000;

export class OnlineSession {
  // idle: the input to use for the first ticks, before the first real one counts. count: how many players.
  // id: which fight this is, so that late messages from the last one are left out.
  constructor(sim, me, delay, idle, send, clock = () => performance.now(), count = 2, id = 0) {
    Object.assign(this, { sim, me, delay, idle, send, clock, count, id });
    this.inputs = Array.from({ length: count }, () => []);
    for (let i = 0; i < delay; i++) this.inputs[me].push(idle);
    this.usedInputs = Array.from({ length: count }, () => []);
    this.gone = Array(count).fill(null); // the tick a player left at, the same on every machine
    this.lines = new Map();
    for (const player of me ? [0] : [...Array(count).keys()].slice(1)) {
      this.lines.set(player, { confirmed: Array(count).fill(0), rtt: 0, lead: 0, heardAt: clock(), stamp: null });
    }
    this.maxLead = count > 2 ? 32 : 24;
    this.snaps = new Map();
    this.firstWrongTick = Infinity;
    this.acc = 0; // seconds that have passed and are not played yet
    this.prev = null; // the state one tick ago
    this.isOddUpdate = false;
    this.sync = null; // the last state from the host that is still to be checked
    this.lastCheckTick = 0;
    this.shownEvents = [];
    this.stats = { rollbacks: 0, deepest: 0, repairs: 0, stalls: 0 };
    this.onNudge = () => {};
  }

  get others() {
    return this.inputs.map((_, player) => player).filter(player => player !== this.me);
  }
  get rtt() {
    return Math.max(0, ...[...this.lines.values()].map(line => line.rtt));
  }
  set rtt(milliseconds) {
    for (const line of this.lines.values()) line.rtt = milliseconds;
  }

  // Up to which tick this player's buttons are known, and everyone's.
  getKnownTicks(player) {
    const count = this.inputs[player].length;
    return this.gone[player] != null && count >= this.gone[player] ? Infinity : count;
  }
  get ready() {
    return Math.min(...this.others.map(player => this.getKnownTicks(player)));
  }
  get known() {
    return Math.min(this.ready, this.inputs[this.me].length, this.sim.state.tick);
  }
  get waiting() {
    return Math.max(0, ...[...this.lines.values()].map(line => this.clock() - line.heardAt));
  }

  // Has this player been silent for so long that the others go on without them? Before the first word there is more
  // time, because a slow computer takes a while to draw a map for the first time, and with several players also in
  // the first twenty seconds, because it can stand still again when it first meets the enemies.
  lost(player) {
    const line = this.lines.get(player);
    return (
      !!line &&
      this.clock() - line.heardAt >
        (!line.hasSpoken ? 25000 : this.count < 3 ? 9000 : this.sim.state.tick < 20 / TICK_SECONDS ? 15000 : 6000)
    );
  }

  // Whom the fight is waiting for, or -1: a line that has gone quiet, or the player whose buttons are furthest behind.
  get slow() {
    for (const [player, line] of this.lines) if (this.clock() - line.heardAt > 700) return player;
    if (this.sim.state.tick - this.ready < this.maxLead) return -1;
    return this.others.reduce((slowest, player) => (this.getKnownTicks(player) < this.getKnownTicks(slowest) ? player : slowest));
  }

  getInput(player, tick) {
    if (this.gone[player] != null && tick >= this.gone[player]) return null;
    const inputs = this.inputs[player];
    return tick < inputs.length
      ? inputs[tick]
      : inputs.length
        ? inputs.at(-1)
        : this.idle == null
          ? NO_INPUT
          : inputWithoutPlayer(this.idle);
  }

  receive(message, from = this.me ? 0 : 1) {
    const now = this.clock();
    const line = this.lines.get(from);
    if (!line || (message.n | 0) !== this.id) return;
    if (message.t === 'w') {
      // still loading the map
      line.heardAt = now;
      return;
    }
    if (message.t === 'i' && Array.isArray(message.q) && Array.isArray(message.a)) {
      line.heardAt = now;
      line.hasSpoken = true;
      for (const entry of message.q) {
        if (!Array.isArray(entry)) continue;
        const [player, firstTick, list] = entry;
        if (
          !Array.isArray(list) ||
          !Number.isInteger(firstTick) ||
          player === this.me ||
          (this.me ? !this.inputs[player] : player !== from)
        )
          continue;
        const inputs = this.inputs[player];
        list.forEach((input, i) => {
          const tick = firstTick + i;
          if (tick !== inputs.length || !Number.isInteger(input) || (this.gone[player] != null && tick >= this.gone[player])) return;
          inputs.push(tidyInput(input));
          if (tick < this.sim.state.tick && this.usedInputs[player][tick] !== inputs[tick]) {
            this.firstWrongTick = Math.min(this.firstWrongTick, tick);
          }
        });
      }
      if (this.me && Array.isArray(message.x)) {
        for (const entry of message.x) {
          if (
            Array.isArray(entry) &&
            entry[0] !== this.me &&
            this.inputs[entry[0]] &&
            this.gone[entry[0]] == null &&
            Number.isInteger(entry[1]) &&
            entry[1] >= this.inputs[entry[0]].length
          )
            this.leave(entry[0], entry[1]);
        }
      }
      message.a.forEach((count, player) => {
        if (this.inputs[player]) {
          line.confirmed[player] = Math.max(line.confirmed[player], Math.min(count | 0, this.inputs[player].length));
        }
      });
      line.stamp = [message.c, now];
      if (message.e != null) {
        const roundTrip = now - message.e - message.h;
        if (roundTrip >= 0 && roundTrip < 5000) line.rtt = line.rtt ? line.rtt * 0.9 + roundTrip * 0.1 : roundTrip;
      }
      line.lead = line.lead * 0.9 + (this.sim.state.tick - (message.k + line.rtt / 2 / 1000 / TICK_SECONDS)) * 0.1;
    } else if (message.t === 's' && this.me && isValidState(message.s, this.sim)) this.sync = message.s;
    else if (message.t === 'p' && this.me) {
      const state = this.joinPieces(message);
      if (state && isValidState(state, this.sim)) this.sync = state;
    }
  }

  // The host's state in pieces: k is its tick, i the piece and of how many there are. Returns the state once all are
  // here. A lost piece doesn't matter, because the next state follows soon.
  joinPieces({ k: tick, i: index, of: count, d: text }) {
    if (
      !Number.isInteger(tick) ||
      !Number.isInteger(index) ||
      !Number.isInteger(count) ||
      count < 1 ||
      count > 20 ||
      index < 0 ||
      index >= count ||
      typeof text !== 'string' ||
      text.length > PIECE_LENGTH
    )
      return null;
    if (this.parts?.tick !== tick) {
      if (this.parts?.tick > tick) return null;
      this.parts = { tick, texts: Array(count).fill(null) };
    }
    if (index < this.parts.texts.length) this.parts.texts[index] = text;
    if (this.parts.texts.includes(null)) return null;
    const whole = this.parts.texts.join('');
    this.parts.texts = [null];
    try {
      return JSON.parse(whole);
    } catch {
      return null;
    }
  }

  sendState(state) {
    const text = JSON.stringify(state);
    if (text.length <= PIECE_LENGTH) {
      for (const player of this.lines.keys()) this.send({ t: 's', n: this.id, s: state }, player);
      return;
    }
    const count = Math.ceil(text.length / PIECE_LENGTH);
    for (let i = 0; i < count; i++) {
      for (const player of this.lines.keys()) {
        const piece = text.slice(i * PIECE_LENGTH, (i + 1) * PIECE_LENGTH);
        this.send({ t: 'p', n: this.id, k: state.tick, i, of: count, d: piece }, player);
      }
    }
  }

  // A player has left. The host decides at which tick, after their last button that reached him, and tells the others.
  leave(player, tick = this.inputs[player].length) {
    if (this.gone[player] != null) return;
    this.gone[player] = tick;
    if (tick < this.sim.state.tick) this.firstWrongTick = Math.min(this.firstWrongTick, tick);
    if (!this.me) this.lines.delete(player);
  }

  replay() {
    // The host's copy is the referee. Browsers can round sums differently, so once a second the others check and
    // correct theirs.
    const hostState = this.sync;
    if (hostState && this.ready >= hostState.tick && this.sim.state.tick > hostState.tick) {
      this.sync = null;
      const ownState = this.snaps.get(hostState.tick);
      if (ownState && this.firstWrongTick >= hostState.tick && JSON.stringify(ownState) !== JSON.stringify(hostState)) {
        this.snaps.set(hostState.tick, hostState);
        this.firstWrongTick = hostState.tick;
        this.stats.repairs++;
      }
    }
    const endTick = this.sim.state.tick;
    if (this.firstWrongTick >= endTick) {
      this.firstWrongTick = Infinity;
      return;
    }
    const startState = this.snaps.get(this.firstWrongTick);
    this.firstWrongTick = Infinity;
    if (!startState) return; // older than anything kept; the next check repairs it
    for (const event of this.shownEvents) if (event.tick > startState.tick) event.undone = true;
    const oldPlaces = this.sim.state.fighters.map(fighter => [fighter.x, fighter.z]);
    this.stats.rollbacks++;
    this.stats.deepest = Math.max(this.stats.deepest, endTick - startState.tick);
    this.sim.state = copyState(startState);
    while (this.sim.state.tick < endTick) this.advance();
    this.sim.state.fighters.forEach((fighter, i) => {
      if (oldPlaces[i] && (oldPlaces[i][0] !== fighter.x || oldPlaces[i][1] !== fighter.z)) {
        this.onNudge(i, oldPlaces[i][0] - fighter.x, oldPlaces[i][1] - fighter.z);
      }
    });
  }

  advance() {
    const tick = this.sim.state.tick;
    const inputsNow = this.inputs.map((inputs, player) => {
      const input = this.getInput(player, tick);
      this.usedInputs[player][tick] = input;
      if (input === null && inputs.length >= this.gone[player]) while (inputs.length <= tick) inputs.push(null);
      return input;
    });
    this.snaps.set(tick, copyState(this.sim.state));
    this.snaps.delete(tick - SNAPSHOTS_KEPT);
    this.prev = this.snaps.get(tick);
    this.sim.tick(inputsNow);
  }

  // Moves the fight on by this many seconds. readInput() gives this player's packed input and is asked once per tick.
  update(seconds, readInput) {
    // If this computer itself stood still for a moment, that isn't the others' silence.
    const now = this.clock();
    const gap = now - (this.updatedAt ?? now);
    this.updatedAt = now;
    if (gap > 2000) for (const line of this.lines.values()) line.heardAt = Math.min(now, line.heardAt + gap);
    this.replay();
    // Whoever is ahead of the others slows down by up to 5%, so all wait equally little.
    const lines = [...this.lines.values()];
    const lead = lines.length ? lines.reduce((sum, line) => sum + line.lead, 0) / lines.length : 0;
    const speed = 1 - Math.max(-0.05, Math.min(0.05, lead * 0.02));
    this.acc = Math.min(this.acc + seconds * speed, 0.25);
    let hasAdvanced = false;
    while (this.acc >= TICK_SECONDS) {
      if (this.sim.state.tick - this.ready >= this.maxLead) {
        this.stats.stalls++;
        this.acc = 0;
        break;
      }
      this.acc -= TICK_SECONDS;
      this.inputs[this.me].push(tidyInput(readInput()));
      this.advance();
      hasAdvanced = true;
    }
    // With more players the host has more to send, so every second time is enough.
    this.isOddUpdate = !this.isOddUpdate;
    if ((hasAdvanced && (this.count < 3 || this.isOddUpdate)) || seconds === 0 || this.clock() - (this.sentAt || 0) > 50) {
      this.sendInputs();
    }
    if (this.me === 0) {
      const tick = this.known;
      if (tick - this.lastCheckTick >= TICKS_BETWEEN_CHECKS) {
        const state = tick === this.sim.state.tick ? this.sim.state : this.snaps.get(tick);
        if (state) {
          this.lastCheckTick = tick;
          this.sendState(state);
        }
      }
    }
    return this.fresh();
  }

  // Every packet repeats all inputs the other side has not confirmed, so a late one does no harm.
  // q: [player, first tick, inputs]. a: how much of everyone's is known here. x: who has left, and when.
  sendInputs() {
    const now = (this.sentAt = this.clock());
    const knownCounts = this.inputs.map(inputs => inputs.length);
    const departures = this.gone.flatMap((tick, player) => (tick == null ? [] : [[player, tick]]));
    for (const [receiver, line] of this.lines) {
      const unconfirmed = [];
      this.inputs.forEach((inputs, player) => {
        if (player === receiver || (this.me && player !== this.me)) return;
        const firstTick = line.confirmed[player];
        const list = inputs.slice(firstTick, Math.min(firstTick + 120, this.gone[player] ?? Infinity));
        if (list.length) unconfirmed.push([player, firstTick, list]);
      });
      this.send(
        {
          t: 'i',
          n: this.id,
          k: this.sim.state.tick,
          q: unconfirmed,
          a: knownCounts,
          ...(this.me || !departures.length ? {} : { x: departures }),
          c: now,
          e: line.stamp?.[0],
          h: line.stamp ? now - line.stamp[1] : 0,
        },
        receiver,
      );
    }
  }

  // Events not shown yet. A replay makes the same hit again a few ticks earlier or later, and that must not sound
  // twice. So each event of a replay is paired with one that was shown and that the replay has undone, the nearest in
  // time. Whatever finds no partner is new, however soon it follows another like it: the blows of a spin are a few
  // ticks apart.
  fresh() {
    const newEvents = [];
    const now = this.sim.state.tick;
    this.shownEvents = this.shownEvents.filter(shown => now - shown.tick < 120);
    for (const event of this.sim.events) {
      let partner = null;
      for (const shown of this.shownEvents) {
        if (
          shown.undone &&
          shown.kind === event.kind &&
          shown.by === event.by &&
          shown.who === event.who &&
          shown.move === event.move &&
          Math.abs(shown.tick - event.tick) <= 14 &&
          (!partner || Math.abs(shown.tick - event.tick) < Math.abs(partner.tick - event.tick))
        )
          partner = shown;
      }
      if (partner) {
        partner.undone = false;
        partner.tick = event.tick;
      } else {
        const { kind, by, who, move, tick } = event;
        this.shownEvents.push({ kind, by, who, move, tick, undone: false });
        newEvents.push(event);
      }
    }
    this.sim.events.length = 0;
    return newEvents;
  }
}

// The other browser's word is not trusted blindly: a broken state would crash the drawing.
function isValidState(state, sim) {
  return sim.opts.island
    ? isValidIsland(state, sim)
    : sim.opts.boss
      ? isValidBossFight(state, sim)
      : sim.opts.brawl
        ? isValidBrawl(state, sim)
        : isValidDuel(state);
}

const hasOnlyFiniteNumbers = object => Object.values(object).every(value => typeof value !== 'number' || Number.isFinite(value));
const hasFinite = (object, fields) => fields.every(field => Number.isFinite(object[field]));
const hasBooleans = (object, fields) => fields.every(field => typeof object[field] === 'boolean');
const isPlainObject = object => !!object && typeof object === 'object' && !Array.isArray(object);

const DUELLIST_NUMBERS = [
  'x',
  'z',
  'facing',
  'health',
  'posture',
  'stateTime',
  'sinceHit',
  'attackBegan',
  'missTime',
  'clipTime',
  'airTime',
  'dodgeReadyAt',
  'lockedUntil',
  'guardLockedUntil',
  'lockDuration',
  'riposteUntil',
  'extraStep',
  'extraStepMoved',
  'dodgeHeading',
  'rootMoved',
  'diveStart',
  'diveGravity',
  'diveTargetUntil',
  'diveStepsLeft',
  'diveSpeed',
  'brakeLeft',
  'brakeDuration',
  'brakeSpeed',
  'brakeAngle',
  'lastGuardAt',
  'flyTime',
  'flyAngle',
  'flyX',
  'flyZ',
  'landingX',
  'landingZ',
  'landingY',
  'restX',
  'restZ',
  'restAt',
];

const DUELLIST_STATES = ['free', 'attack', 'hit', 'recoil', 'stagger', 'dead', 'dash', 'roll', 'jump', 'pickup'];

// moreStates: other states a player can be in.
function isValidDuel(state, playerCount = 2, sideCount = 2, moreStates = []) {
  const isValidDuellist = fighter =>
    hasOnlyFiniteNumbers(fighter) &&
    isValidEffectState(fighter) &&
    Number.isInteger(fighter.side) &&
    typeof fighter.hurtBy === 'string' &&
    DUELLIST_NUMBERS.every(field => typeof fighter[field] === 'number') &&
    WEAPON_IDS.includes(fighter.weapon) &&
    [...DUELLIST_STATES, ...moreStates].includes(fighter.state) &&
    (fighter.state === 'attack'
      ? [...COMBO_ATTACKS, ...SPECIAL_ATTACKS, ...CHARGES, ...OTHER_ATTACKS, 'critical', SPIN_ATTACK.move].includes(fighter.move)
      : fighter.move === '') &&
    hasBooleans(fighter, ['struckFromBehind', 'diveTargetSet']) &&
    ['', 'dash', 'roll', 'jump'].includes(fighter.wantedDodge) &&
    [0, 1, 2, 3, 4, 5, 6, 7].includes(fighter.dodgeDirection) &&
    ['', 'parryL', 'parryR', 'hitL', 'hitR', 'hitH', 'hitS', 'floored', ...STRUCK_MOVES].includes(fighter.hitClip) &&
    ['', 'jolt', 'joltH', 'parryL', 'parryR'].includes(fighter.clip);
  try {
    return (
      hasOnlyFiniteNumbers(state) &&
      Number.isInteger(state.tick) &&
      ['count', 'fight', 'end', 'over'].includes(state.phase) &&
      !!ARENA_FLOORS[state.map] &&
      state.roundsWon.length === sideCount &&
      state.roundsWon.every(Number.isInteger) &&
      state.wantsRematch.length === playerCount &&
      state.fighters.length === playerCount &&
      state.fighters.every(isValidDuellist)
    );
  } catch {
    return false;
  }
}

// The same for a fight between several: each checked like a duellist, and whom they are up against has to exist.
function isValidBrawl(state, sim) {
  try {
    const count = sim.sides.length;
    const isFighter = (number, least) => Number.isInteger(number) && number >= least && number < count;
    return (
      isValidDuel(state, count, sim.state.roundsWon.length) &&
      state.fighters.every(
        (fighter, i) =>
          Number.isFinite(fighter.pauseLeft) &&
          Number.isInteger(fighter.hitFighters) &&
          typeof fighter.hasLeft === 'boolean' &&
          isFighter(fighter.lockedOnTo, 0) &&
          fighter.lockedOnTo !== i &&
          isFighter(fighter.sureTarget, 0) &&
          fighter.sureTarget !== i &&
          isFighter(fighter.lastParried, -1) &&
          isFighter(fighter.lastHitBy, -1),
      )
    );
  } catch {
    return false;
  }
}

const BOSS_NUMBERS = [
  'x',
  'z',
  'velocityX',
  'velocityZ',
  'facing',
  'health',
  'posture',
  'maxHealth',
  'maxPosture',
  'stateTime',
  'clipTime',
  'sinceHit',
  'attackBegan',
  'slideLeft',
  'lockedUntil',
  'guardLockedUntil',
  'lockDuration',
  'postureHitAt',
  'pickRepeats',
  'seed',
  'lastHitIndex',
  'restLeft',
  'stepMoved',
  'stepScale',
  'nextSpinAt',
  'nextLeapAt',
];

const BOSS_FIGHT_PLAYER_NUMBERS = [
  'pauseLeft',
  'hitIndexTaken',
  'damageToBoss',
  'armTime',
  'gunPressedAt',
  'gunReadyAt',
  'turnedTo',
  'toolAngle',
  'giftX',
  'giftZ',
];

// The same for the boss fight: the players, who are checked like duellists, and among them, as fighter 1, the boss with
// his own states, moves and numbers.
function isValidBossFight(state, sim) {
  try {
    const boss = state.fighters[1];
    const kit = sim.kit;
    const team = state.fighters.filter((_, i) => i !== 1);
    const count = sim.state.wantsRematch.length;
    const moreStates = [...(kit.states || []), ...(kit.holds || kit.grabs ? ['held'] : [])];
    const isValidPlayer = player =>
      !!TOOL_RULES[player.toolInHand] &&
      hasFinite(player, BOSS_FIGHT_PLAYER_NUMBERS) &&
      hasBooleans(player, ['giftWaiting', 'interactHeld']) &&
      isValidBag(player.bag) &&
      player.hitIndexTaken < 32 &&
      typeof player.hasLeft === 'boolean';
    return (
      state.fighters.length === count + 1 &&
      isValidDuel({ ...state, fighters: team }, count, 2, moreStates) &&
      team.every(isValidPlayer) &&
      boss.isBoss === true &&
      boss.weapon === kit.arms &&
      isValidEffectState(boss) &&
      hasOnlyFiniteNumbers(boss) &&
      hasFinite(boss, [...BOSS_NUMBERS, ...(kit.numbers || [])]) &&
      boss.maxHealth > 0 &&
      boss.maxPosture > 0 &&
      boss.target !== 1 &&
      !!state.fighters[boss.target] &&
      ['free', 'attack', 'hit', 'recoil', 'stagger', 'dead', 'ignite'].includes(boss.state) &&
      (boss.state === 'attack' ? !!kit.M[boss.move] : boss.move === '') &&
      typeof boss.enraged === 'boolean' &&
      typeof boss.lastString === 'string' &&
      typeof boss.nextMoves === 'string' &&
      boss.nextMoves.split(',').every(move => !move || !!kit.M[move]) &&
      (!kit.check || kit.check(boss))
    ); // check: whatever else a kit keeps in his state
  } catch {
    return false;
  }
}

const LEVEL_PLAYER_NUMBERS = [
  'pauseLeft',
  'hitFighters',
  'damageToBoss',
  'cannonTime',
  'cannonFromX',
  'cannonFromZ',
  'drinkTime',
  'potPressedAt',
  ...TOOL_NUMBER_FIELDS,
  'fallCount',
  'crouchPressLeft',
  'jumpSpeed',
  'jumpedFromHeight',
  'groundBelow',
  'diveLandsAt',
  'skidTime',
  'sunkTime',
  'safeX',
  'safeZ',
  'giftX',
  'giftZ',
  ...LEVEL_FIELDS,
];

const LEVEL_PLAYER_FLAGS = [
  'hasLeft',
  'onBossIsland',
  'justLanded',
  'overLedges',
  'walkedOff',
  'holdsDirection',
  'hardLanding',
  'giftWaiting',
  ...TOOL_FLAG_FIELDS,
  'crouching',
  'crouchHeld',
  'sprintWasHeld',
  'interactHeld',
];

const MOB_STATES = ['free', 'attack', 'hit', 'recoil', 'stagger', 'dead', 'ignite', 'dash', 'roll', 'jump'];

// The same for Scout Island: the players are checked like duellists, and every mob has to be who he is, with a move
// that is his.
function isValidIsland(state, sim) {
  try {
    const count = sim.seats.length;
    const players = sim.seats.map(seat => state.fighters[seat]);
    const isFighter = number => Number.isInteger(number) && number >= -1 && number < state.fighters.length;
    const moreStates = ['held', 'shot', 'rise', 'push', 'cast', ...(sim.scenes || [])];
    const isOpponent = number => isFighter(number) && (state.throneAct === 2 ? number >= 0 : number > 0 && sim.playerAt(number) < 0);
    const isValidPlayer = player =>
      !!TOOL_RULES[player.toolInHand] &&
      hasFinite(player, LEVEL_PLAYER_NUMBERS) &&
      player.maxHealth > 0 &&
      player.maxPosture > 0 &&
      isValidBag(player.bag) &&
      hasBooleans(player, LEVEL_PLAYER_FLAGS) &&
      [player.lockedOnTo, player.sureTarget].every(isOpponent) &&
      isFighter(player.lastParried) &&
      isFighter(player.lastHitBy);
    const isValidMob = number => {
      const mob = state.fighters[number];
      const ownCopy = sim.state.fighters[number];
      return (
        mob.weapon === ownCopy.weapon &&
        !!mob.isBoss === !!ownCopy.isBoss &&
        mob.enemyKind === ownCopy.enemyKind &&
        isValidEffectState(mob) &&
        hasOnlyFiniteNumbers(mob) &&
        hasFinite(
          mob,
          Object.keys(ownCopy).filter(field => typeof ownCopy[field] === 'number'),
        ) &&
        ['after', 'alert', 'back', 'home'].includes(mob.mood) &&
        sim.seats.includes(mob.huntedPlayer) &&
        MOB_STATES.includes(mob.state) &&
        (mob.state === 'attack' ? !!WEAPON_STATS[mob.weapon].M[mob.move] : mob.move === '') &&
        (mob.nextMoves ?? '').split(',').every(move => !move || !!WEAPON_STATS[mob.weapon].M[move]) &&
        Array.isArray(mob.homePlace) &&
        mob.homePlace.length === 2 &&
        mob.homePlace.every(Number.isFinite)
      );
    };
    return (
      state.fighters.length === sim.state.fighters.length &&
      Number.isInteger(state.fallCount) &&
      sim.sound(state, players) &&
      isPlainObject(state.enemyThoughts) &&
      isPlainObject(state.unheardEvents) &&
      Object.values(state.unheardEvents).every(Array.isArray) &&
      isValidDuel({ ...state, enemyThoughts: 0, unheardEvents: 0, fighters: players }, count, 2, moreStates) &&
      players.every(isValidPlayer) &&
      sim.mobs.every(isValidMob)
    );
  } catch {
    return false;
  }
}
