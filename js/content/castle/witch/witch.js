// The Mountain Witch, a mini-boss: half as tall again as a fighter, with a boss's name and health bar. She fights by the bosses' rules
// (boss.js), alone or against up to four friends.
// Young she keeps away: small knives while she glides backwards, potions that leave a cloud of poison, dashes, and a bite for whoever she
// can pull to her. At half her health she turns into an old hag who runs on hands and feet, leaps on people and rakes them with nails full
// of poison.
import { FIGHT_RULES, STEP_SECONDS, WEAPON_STATS, heightOf } from '../../../rules/sim.js';
import { BossSim, BOSS_DEFAULTS, bossSpec, registerKit } from '../../../engines/boss.js';
import {
  WITCH_MOVES,
  WITCH_CLIPS,
  WITCH_WILD,
  WITCH_THROWS,
  FLIT_RULES,
  SCUTTLE_RULES,
  RUN_RULES_OF_WITCH,
  GRAB_TIMES,
  BITE_TIMES,
  MAUL_TIMES,
  STRIDE_LENGTH,
  BODY_SIZES,
  BODY_SCALE,
  bossPose,
  bossBones,
  weaponLines,
  valueAlong,
  carriedAt,
} from './witch-moves.js';
import { noEffects, cureEffects } from '../../../rules/effects.js';
import { withBlocking } from '../../../rules/boss-blocking.js';
import { registerEnemy, bossEntry } from '../../../definitions/registry.js';
import { arenaNumber } from '../../../definitions/catalog.js';

export const WITCH = {
  ...bossSpec('witch'),
  keep: [4.4, 2.2],
  name: 'Mountain Witch',
  map: arenaNumber('meadow'),
  start: [-6, 5],
  radius: 0.52,
  kneel: 2.6,
  critical: 2.0,
  struck: WITCH_CLIPS.struck.total,
  ignite: WITCH_CLIPS.ignite.total,
  turn: 5.4,
  aim: 6.0,
  walk: STRIDE_LENGTH.speed,
  accel: 16,
  hot: 0.55,
  haste: 1.15,
  step: 2.4,
  follow: 40,
  front: 0.55,
  quiet: true,
  nag: 0,
  // Where she wants to be: nearer than far, further away than near; how fast she comes, backs away and circles. [young, old]
  drift: [
    { far: 6.5, near: 4.0, comes: 3.2, backs: 1.3, round: 1.6, turns: [1.2, 2.6] },
    { far: 4.2, near: 2.4, comes: 4.6, backs: 1.5, round: 3.4, turns: [0.35, 0.9] },
  ],
  shock: { ...BOSS_DEFAULTS.shock, color: '#9b5cf0' },
  // What waits on what. nextLeapAt: the bite, nextSpinAt: a potion, or a run on all fours, nextFlitAt: a dash
  close: 2.8,
  slips: 0.35, // whoever comes this near makes her dash away this often
  reels: 0.45, // a hit slows her for this long, and she doesn't dash out of it
  reach: { bite: [1.75, 0.85, -0.2], pounce: [1.75, 0.9, -0.2] }, // of her grabs, see grabs.js
  guarded: 2,
}; // how much likelier the bite is against someone who is blocking

// Doses of poison, see effects.js. In her first shape only the potions are poisoned, in her second everything.
export const POISON_DOSES = { potion: 60, cloud: 40, old: { claw1: 35, claw2: 35, claw3: 35, maul: 100, shockwave: 35 } };
// Knives. speed: metres a second. fan: how many fly, and how many degrees apart. high: how high she aims at the player. lead, odds: how far
// ahead of someone running she aims, and how often. size: how far beside its line one still hits, besides the player's own width. stays:
// seconds one sticks in the ground.
// seconds that everything stands still at each blow to somebody she holds, so that the eye catches it with the sound. Half as long at the
// quick swipes
const BEAT = 0.06;
export const KNIFE_FLIGHT = {
  speed: 16,
  fan: 3,
  apart: 9,
  high: 1.05,
  lead: 0.8,
  odds: 0.45,
  size: 0.1,
  over: 2.2,
  stays: 1.2,
  drop: 0.02,
  edge: 0.05,
};
// The potion. time: how long it flies, at least and at most, and seconds for every metre. gravity in its arc. cloud: how wide what comes
// out of it is and how long it stays; a dose of it counts after soft seconds.
export const FLASK_FLIGHT = {
  time: [0.6, 1.15, 0.105],
  gravity: 15,
  lead: 0.7,
  size: 0.24,
  stays: 0.6,
  cloud: { reach: 2.5, lasts: 4, soft: 0.3, most: 3 },
};

// How she lets go of somebody.
const DROPPED = [FIGHT_RULES.heavy[0] + 0.2, FIGHT_RULES.heavy[1] + 0.1, 'hitH'],
  LOST = { lies: DROPPED, slides: 0.2 };
const STRINGS = [
  { id: 'knives', moves: ['knives'], near: 2.6, far: 16, w: 2, hot: 0 },
  { id: 'twice', moves: ['knives', 'knives2'], near: 2.6, far: 14, w: 4, hot: 0 },
  { id: 'slip', moves: ['flit', 'knives'], near: 0, far: 10, w: 2.5, hot: 0, wait: 'nextFlitAt' },
  { id: 'potion', moves: ['potion'], near: 2.8, far: 12, w: 6.5, hot: 0, wait: 'nextSpinAt' },
  { id: 'bite', moves: ['bite'], near: 0, far: 6.2, w: 4, hot: 0, wait: 'nextLeapAt' },
  { id: 'cut', moves: ['cut'], near: 0, far: 2.7, w: 4, hot: 0 },
  { id: 'parting', moves: ['cut', 'knives'], near: 0, far: 2.7, w: 3, hot: 0 },
  { id: 'rakes', moves: ['claw1', 'claw2'], near: 0, far: 4.0, w: 0, hot: 2.5 },
  { id: 'frenzy', moves: ['claw1', 'claw2', 'claw3'], near: 0, far: 4.0, w: 0, hot: 4 },
  { id: 'ribs', moves: ['claw3'], near: 0, far: 3.8, w: 0, hot: 1 },
  { id: 'hunt', moves: ['sprint'], near: 3.6, far: 40, w: 0, hot: 9, wait: 'nextSpinAt' },
  { id: 'spider', moves: ['skitter', 'sprint'], near: 0, far: 7, w: 0, hot: 4.5, wait: 'nextSpinAt' },
  { id: 'dodge', moves: ['skitter', 'claw3'], near: 0, far: 4, w: 0, hot: 1.5, wait: 'nextFlitAt' },
];
const PART = { knife: 9, cloud: 4 },
  OWN = {
    knifeThrows: 0,
    knives: [],
    clouds: [],
    circleSide: 1,
    circleUntil: 0,
    dashAngle: 0,
    throwAimAhead: 0,
    flaskTime: -1,
    flaskX: 0,
    flaskY: 0,
    flaskZ: 0,
    flaskAngle: 0,
    flaskSpeed: 0,
    flaskRiseSpeed: 0,
    flaskFlightTime: 1,
    flaskEndTime: -1,
    flaskEnding: 0,
  };
export const KNIFE_ENDINGS = { flies: 0, ground: 1, struck: 2, parried: 3, edge: 4, blocked: 5 };
export const WITCH_KIT = registerKit({
  id: 'witch',
  music: 'witch',
  spec: WITCH,
  M: WITCH_MOVES,
  clips: WITCH_CLIPS,
  wild: WITCH_WILD,
  pose: bossPose,
  sticks: weaponLines,
  drills: {
    skip: ['feed', 'maul', 'flit', 'skitter'],
    far: { pounce: 8.4 },
    hot: ['pounce'],
    names: {
      knives: 'Throw knives',
      knives2: 'Throw knives, other hand',
      potion: 'Throw a potion',
      cut: 'Sleeve cut',
      bite: 'Pull in and bite',
      flit: 'Dash',
      claw1: 'Wide slash',
      claw2: 'Wide slash back',
      claw3: 'Slash with both hands',
      skitter: 'Scuttle',
      sprint: 'Sprint on all fours and jump',
      pounce: 'Jumping grab',
    },
  },
  thick: BODY_SIZES.thick * BODY_SCALE,
  arms: 'witchnails',
  strings: STRINGS,
  spin: 'potion',
  grabs: { bite: { hold: 'feed', reach: WITCH.reach.bite }, pounce: { hold: 'maul', reach: WITCH.reach.pounce } },
  attacks: {
    combo: 'cut claw1 claw2',
    heavy: 'claw3',
    shot: 'knives knives2 potion',
    grab: 'bite pounce',
    hold: 'feed maul',
    step: 'flit skitter sprint',
    ward: 'sleeveup sleeveturn',
  },
  wards: { raise: ['sleeveup', ''], parries: ['sleeveturn', ''], then: [['cut', 'cut,knives'], ['']] },
  steady: ['feed', 'maul'],
  streaks: ['maul'],
  holds: {
    feed: {
      ...BITE_TIMES,
      ahead: (time, from) => carriedAt(time, from, BITE_TIMES)[0],
      lies: DROPPED,
      slides: 1.1,
      lost: LOST,
      stares: true,
      calm: true,
      pause: () => BEAT,
    },
    maul: {
      ...MAUL_TIMES,
      ahead: (time, from) => carriedAt(time, from, MAUL_TIMES)[0],
      lies: DROPPED,
      slides: 0,
      lost: LOST,
      stares: true,
      calm: true,
      pause: time => (time < MAUL_TIMES.at.at(-1) - 0.05 ? BEAT / 2 : BEAT),
    },
  },
  pitch: 1,
  sounds: {
    potion: [['uncork', 0.34]],
    flit: [['glide', 0]],
    skitter: [['hagsnarl', 0]],
    sprint: [['hagsnarl', 0]],
    pounce: [['hagleap', 0.34]],
    maul: MAUL_TIMES.at.slice(0, -1).map(time => ['swing', time - 0.06]),
    ignite: 'hagshriek',
  },
  // How what she throws and her poison sound, see main.js. near: it happens to this player.
  tells(event, fighter, me, near) {
    const close = (x, z) => Math.max(0.2, 1 - Math.hypot(x - me.x, z - me.z) / 16);
    if (event.kind === 'spear') return [['swing', event.move === 'potion' ? { pitch: 0.8, loud: 0.9 } : { pitch: 1.5, loud: 0.8 }]];
    if (event.kind === 'stuck') {
      if (event.move !== 'potion') return [['knifestick', { loud: 0.5 }]];
      const flask = flaskAt(fighter);
      return [['glassburst', { loud: close(flask.x, flask.z) }]];
    }
    if (event.kind === 'hit' && GRAB_TIMES[event.move] && !(event.move === 'maul' && fighter.stateTime < MAUL_TIMES.at.at(-1) - 0.05))
      return [['bite', { pitch: event.move === 'maul' ? 0.85 : 1, loud: near ? 1 : 0.5 }]];
    return null;
  },

  own: OWN,
  wakes: WITCH.firsts,
  check: fields =>
    [
      ['knives', PART.knife, 18],
      ['clouds', PART.cloud, FLASK_FLIGHT.cloud.most],
    ].every(
      ([name, hitNo, most]) =>
        Array.isArray(fields[name]) &&
        fields[name].length % hitNo === 0 &&
        fields[name].length <= hitNo * most &&
        fields[name].every(Number.isFinite),
    ),
});

// Where her hand is when something leaves it: this far to her right, up and ahead, in metres.
const FROM = Object.fromEntries(
  Object.entries(WITCH_THROWS).map(([name, thrown]) => [
    name,
    bossBones(bossPose(WITCH_MOVES[name], thrown.out))['hand_' + thrown.hand].at.map(value => value * BODY_SCALE),
  ]),
);
// A knife is nine numbers in f.knives: [which throw, x, y, z where it left her hand, which way, how much it sinks for every metre, seconds
// since, when its flight ended or -1, how]. Always a new list, because copies of the state share it.
export const knifeAt = (knives, i, time = knives[i + 7] >= 0 ? knives[i + 7] : knives[i + 6]) => {
  const far = KNIFE_FLIGHT.speed * time;
  return {
    along: far,
    x: knives[i + 1] + Math.sin(knives[i + 4]) * far,
    y: knives[i + 2] - knives[i + 5] * far,
    z: knives[i + 3] + Math.cos(knives[i + 4]) * far,
  };
};
// The flask t seconds after she let go of it. flaskX, flaskY, flaskZ: from where; flaskAngle, flaskSpeed: which way and how fast;
// flaskRiseSpeed: how fast upwards; flaskFlightTime:
// when it reaches the ground.
export const flaskAt = (fighter, time = fighter.flaskEndTime >= 0 ? fighter.flaskEndTime : fighter.flaskTime) => ({
  x: fighter.flaskX + Math.sin(fighter.flaskAngle) * fighter.flaskSpeed * time,
  y: fighter.flaskY + fighter.flaskRiseSpeed * time - (FLASK_FLIGHT.gravity * time * time) / 2,
  z: fighter.flaskZ + Math.cos(fighter.flaskAngle) * fighter.flaskSpeed * time,
});
// How wide a cloud is, age seconds after the flask burst.
export const cloudRadius = age => FLASK_FLIGHT.cloud.reach * Math.min(1, 0.45 + (0.55 * age) / FLASK_FLIGHT.cloud.soft);

// f.circleSide: which way round the player she drifts, 1 or -1, until circleUntil. f.dashAngle: where a dash takes her. f.knifeThrows: how
// many times she has thrown
// knives. f.clouds: [x, z, height of the ground, age] one after the other.
export class WitchSim extends withBlocking(BossSim) {
  get kit() {
    return WITCH_KIT;
  }
  place(weapons) {
    super.place(weapons);
    for (const player of this.team) Object.assign(player, noEffects());
  }

  // ---------- what she does ----------
  decide(fighter, foe) {
    const distance = this.span();
    if (this.off(fighter, foe) > 0.7) return; // keeps turning
    const can = this.kit.strings.filter(
        string => distance >= string.near && distance <= string.far && (!string.wait || this.state.fightTime >= fighter[string.wait]),
      ),
      chanceOf = option =>
        (fighter.enraged ? option.hot : option.w) *
        (option.id === fighter.lastString ? 0.45 : 1) *
        (option.id === 'bite' && this.guarding(foe) ? this.spec.guarded : 1),
      option = this.lot(fighter, can, chanceOf);
    if (option) this.string(fighter, foe, option.id);
  }
  begins(fighter, foe, move) {
    super.begins(fighter, foe, move);
    if (move === 'flit' || move === 'skitter') {
      fighter.dashAngle = this.exit(fighter, foe, move === 'flit' ? FLIT_RULES.far : SCUTTLE_RULES.far);
      fighter.nextFlitAt = this.state.fightTime + this.spec.waits.nextFlitAt[+fighter.enraged];
    }
    if (WITCH_THROWS[move])
      fighter.throwAimAhead =
        move === 'potion' ? this.random(fighter) * FLASK_FLIGHT.lead : this.random(fighter) < KNIFE_FLIGHT.odds ? KNIFE_FLIGHT.lead : 0;
  }
  // Where to dash: to the side or away, wherever there is most room.
  exit(fighter, foe, far) {
    const to = this.toward(fighter, foe),
      near = this.span() < 4.5;
    let best = to + Math.PI,
      most = -9;
    for (const angle of near ? [1.25, -1.25, 2.1, -2.1, 2.8] : [1.1, -1.1, 1.6, -1.6]) {
      const x = fighter.x + Math.sin(to + angle) * far,
        z = fighter.z + Math.cos(to + angle) * far,
        room = Math.min(1.5, this.open(x, z) - this.edge) + this.random(fighter) * 1.2;
      if (room > most) {
        most = room;
        best = to + angle;
      }
    }
    return Math.atan2(Math.sin(best), Math.cos(best));
  }
  during(fighter, move, quick) {
    if (this.holding(fighter)) return super.during(fighter, move, quick);
    const foe = this.state.fighters[0],
      nextMove = fighter.move;
    if (WITCH_THROWS[nextMove] && this.passes(fighter, WITCH_THROWS[nextMove].out, quick))
      return nextMove === 'potion' ? this.lobs(fighter, foe) : this.flings(fighter, foe, nextMove);
    if (nextMove === 'flit' || nextMove === 'skitter') {
      const dash = nextMove === 'flit' ? FLIT_RULES : SCUTTLE_RULES,
        go = time =>
          dash.far *
          valueAlong(
            [
              [dash.from, 0],
              [dash.until, 1],
            ],
            time,
          );
      this.push(fighter, fighter.dashAngle, go(fighter.stateTime) - go(fighter.stateTime - STEP_SECONDS * quick));
      return;
    }
    if (nextMove === 'sprint') {
      const distance = this.span(),
        speed = RUN_RULES_OF_WITCH.speed * Math.min(1, fighter.stateTime / 0.3);
      this.turn(
        fighter,
        this.toward(fighter, foe),
        (distance > 6 ? RUN_RULES_OF_WITCH.turn * 1.6 : RUN_RULES_OF_WITCH.turn) * quick * STEP_SECONDS,
      );
      this.push(fighter, fighter.facing, Math.min(speed * STEP_SECONDS * quick, Math.max(0, distance - 1.2)));
      if (
        fighter.stateTime >= RUN_RULES_OF_WITCH.least &&
        ((distance < RUN_RULES_OF_WITCH.near && this.off(fighter, foe) < 0.6) || fighter.stateTime >= RUN_RULES_OF_WITCH.most - 0.1)
      ) {
        fighter.nextMoves = '';
        this.begins(fighter, foe, 'pounce');
      }
    }
  }
  giant(fighter, foe, idle) {
    const { x, z, velocityX: acrossX, velocityZ: acrossZ, state } = fighter;
    super.giant(fighter, foe, idle);
    if (fighter.state === 'ignite') fighter.nextSpinAt = 0; // the first thing the old one does is run at somebody
    if (idle || state !== 'free' || fighter.state !== 'free') return;
    const nextState = this.state,
      only = this.only,
      dash = only
        ? {
            ...this.spec.drift[+fighter.enraged],
            far: Math.min(this.spec.drift[+fighter.enraged].far, only.far - 0.3),
            near: Math.min(this.spec.drift[+fighter.enraged].near, only.far - 1),
          }
        : this.spec.drift[+fighter.enraged],
      distance = this.span(),
      reels = fighter.sinceHit < this.spec.reels ? 0.15 : 1;
    if (
      foe.state !== 'dead' &&
      !fighter.enraged &&
      !only &&
      reels === 1 &&
      distance < this.spec.close &&
      nextState.fightTime >= fighter.nextFlitAt
    ) {
      fighter.nextFlitAt = nextState.fightTime + 0.5;
      if (this.random(fighter) < this.spec.slips) {
        fighter.lastString = 'slip';
        fighter.nextMoves = this.random(fighter) < 0.5 ? 'knives' : '';
        return this.begins(fighter, foe, 'flit');
      }
    }
    if (nextState.fightTime >= fighter.circleUntil) {
      fighter.circleUntil = nextState.fightTime + dash.turns[0] + (dash.turns[1] - dash.turns[0]) * this.random(fighter);
      fighter.circleSide = this.random(fighter) < (fighter.enraged ? 0.5 : 0.65) ? -fighter.circleSide : fighter.circleSide;
    }
    // she never stands still: towards the player, away or round them, always looking at them
    const to = this.toward(fighter, foe),
      out = this.open(fighter.x, fighter.z) - this.edge,
      on = distance > dash.far ? dash.comes : distance < dash.near && out > 1.2 ? -dash.backs : 0,
      round = dash.round * fighter.circleSide * (on > 0 ? 0.45 : on ? 0.6 : 1),
      sin = Math.sin(to),
      cos = Math.cos(to),
      worldX = (sin * on + cos * round) * reels,
      worldZ = (cos * on - sin * round) * reels,
      offX = worldX - acrossX,
      offZ = worldZ - acrossZ,
      length = Math.hypot(offX, offZ),
      scale = length ? Math.min(1, (this.spec.accel * STEP_SECONDS) / length) : 0;
    fighter.velocityX = acrossX + offX * scale;
    fighter.velocityZ = acrossZ + offZ * scale;
    fighter.x = x + fighter.velocityX * STEP_SECONDS;
    fighter.z = z + fighter.velocityZ * STEP_SECONDS;
    if (out < 0.3 && on <= 0) fighter.circleUntil = Math.min(fighter.circleUntil, nextState.fightTime + 0.2);
  }

  // ---------- blows, and the poison in them ----------
  blow(fighter, move) {
    return fighter.isBoss && move === 'throw' ? super.blow(fighter, this.flung) : super.blow(fighter, move);
  }
  // What she throws strikes by the rules for thrown weapons, but it is told as her own move.
  emit(kind, by, data) {
    super.emit(kind, by, this.flung && data?.move === 'throw' ? { ...data, move: this.flung } : data);
  }
  resolve(i, move) {
    if (i !== 1) return super.resolve(i, move);
    const [player, fighter] = this.state.fighters;
    if (move !== 'throw' && fighter.move !== move && fighter.state !== 'ignite') return ''; // she has just caught somebody else
    return super.resolve(i, move);
  }
  gives(fighter, move) {
    return fighter.isBoss
      ? { poison: move === 'throw' ? POISON_DOSES[this.flung] : fighter.enraged && POISON_DOSES.old[move] }
      : super.gives(fighter, move);
  }

  // ---------- knives, potions and clouds ----------
  // From where her hand is towards where the player is, or will be.
  leaves(fighter, foe, move, speed) {
    const [right, up, ahead] = FROM[move],
      sin = Math.sin(fighter.facing),
      cos = Math.cos(fighter.facing),
      x = fighter.x + ahead * sin - right * cos,
      z = fighter.z + ahead * cos + right * sin,
      y = this.floor(fighter.x, fighter.z) + up,
      late =
        fighter.throwAimAhead *
        (typeof speed === 'number' ? Math.hypot(foe.x - x, foe.z - z) / speed : speed(Math.hypot(foe.x - x, foe.z - z))),
      at = { x: foe.x + foe.velocityX * late, z: foe.z + foe.velocityZ * late };
    this.keep(at, 0);
    return { x, y, z, at, d: Math.hypot(at.x - x, at.z - z), a: Math.atan2(at.x - x, at.z - z), ground: this.floor(at.x, at.z) };
  }
  flings(fighter, foe, move) {
    const option = this.leaves(fighter, foe, move, KNIFE_FLIGHT.speed),
      fall = Math.max(KNIFE_FLIGHT.drop, (option.y - option.ground - KNIFE_FLIGHT.high) / Math.max(1.2, option.d)),
      all = [...fighter.knives];
    fighter.knifeThrows++;
    for (let i = 0; i < KNIFE_FLIGHT.fan; i++)
      all.push(
        fighter.knifeThrows,
        option.x,
        option.y,
        option.z,
        option.a + ((i - (KNIFE_FLIGHT.fan - 1) / 2) * KNIFE_FLIGHT.apart * Math.PI) / 180,
        fall,
        0,
        -1,
        KNIFE_ENDINGS.flies,
      );
    fighter.knives = all.slice(-18 * PART.knife);
    this.emit('spear', 1, { move });
  }
  lobs(fighter, foe) {
    const [least, most, each] = FLASK_FLIGHT.time,
      time = distance => Math.max(least, Math.min(most, distance * each + 0.2)),
      option = this.leaves(fighter, foe, 'potion', time),
      timing = time(option.d);
    Object.assign(fighter, {
      flaskTime: 0,
      flaskX: option.x,
      flaskY: option.y,
      flaskZ: option.z,
      flaskAngle: option.a,
      flaskSpeed: Math.max(0.6, option.d) / timing,
      flaskRiseSpeed: (option.ground - option.y + (FLASK_FLIGHT.gravity * timing * timing) / 2) / timing,
      flaskFlightTime: timing,
      flaskEndTime: -1,
      flaskEnding: KNIFE_ENDINGS.flies,
    });
    this.emit('spear', 1, { move: 'potion' });
  }
  floor() {
    return 0;
  } // a level with hills brings its own floor, and its own things in the way
  stops(from, to) {
    return this.open(to.x, to.z) <= -KNIFE_FLIGHT.edge;
  }
  // Something of hers comes from (x, z) and touches player p: by the rules for thrown weapons.
  hurls(move, x, z) {
    const boss = this.state.fighters[1],
      arms = WEAPON_STATS[this.kit.arms],
      was = arms.parried;
    boss.flyX = x;
    boss.flyZ = z;
    this.flung = move;
    arms.parried = this.spec.thrown;
    try {
      return this.resolve(1, 'throw');
    } finally {
      this.flung = '';
      arms.parried = was;
    }
  }
  // Can what flies at this height touch them now?
  touched(player, y, size) {
    const feet = this.floor(player.x, player.z);
    return !(
      player.state === 'dead' ||
      player.state === 'held' ||
      player.hasLeft ||
      this.immune(player) ||
      feet + heightOf(player) >= y + size ||
      y > feet + KNIFE_FLIGHT.over ||
      this.slips(player)
    );
  }
  // Runs fn as every player who is still in the fight, until it says true.
  anyone(action) {
    return this.seats.some(i => {
      const player = this.state.fighters[i];
      return !player.hasLeft && this.as(i, () => action(player));
    });
  }
  step(input) {
    const still = !this.opts.pair && this.state.pauseLeft > 0;
    super.step(input);
    if (!still) this.brews();
  }
  brews() {
    const state = this.state,
      fighter = state.fighters[1],
      fight = state.phase === 'fight';
    if (!fighter.knives) return;
    if (fighter.knives.length) {
      const knives = [...fighter.knives],
        knife = PART.knife,
        keep = [];
      for (let i = 0; i < knives.length; i += knife) {
        const was = knives[i + 6];
        knives[i + 6] += STEP_SECONDS;
        if (knives[i + 7] >= 0) continue;
        const nextKnife = knifeAt(knives, i, Math.max(0, was)),
          otherKnife = knifeAt(knives, i),
          sin = Math.sin(knives[i + 4]),
          cos = Math.cos(knives[i + 4]),
          end = how => {
            knives[i + 7] = knives[i + 6];
            knives[i + 8] = how;
          };
        const struck =
          fight &&
          this.anyone(player => {
            const offX = player.x - knives[i + 1],
              offZ = player.z - knives[i + 3],
              along = offX * sin + offZ * cos,
              side = offX * cos - offZ * sin;
            if (
              Math.hypot(along - Math.max(nextKnife.along - (was ? 0 : 0.4), Math.min(otherKnife.along, along)), side) >
                KNIFE_FLIGHT.size + FIGHT_RULES.radius ||
              !this.touched(player, otherKnife.y, KNIFE_FLIGHT.size)
            )
              return false;
            const how = this.hurls('knives', knives[i + 1], knives[i + 3]);
            end(how === 'parry' ? KNIFE_ENDINGS.parried : how === 'block' ? KNIFE_ENDINGS.blocked : KNIFE_ENDINGS.struck);
            for (let row = 0; row < knives.length; row += knife)
              if (knives[row] === knives[i] && knives[row + 7] < 0) {
                const knife = knifeAt(knives, row);
                if (Math.hypot(knife.x - player.x, knife.z - player.z) < 1.3) {
                  knives[row + 7] = knives[row + 6];
                  knives[row + 8] = knives[i + 8];
                }
              }
            return true;
          }); // one throw hurts nobody twice
        if (!struck) {
          if (otherKnife.y <= this.floor(otherKnife.x, otherKnife.z)) {
            end(KNIFE_ENDINGS.ground);
          } else if (this.stops(nextKnife, otherKnife)) end(KNIFE_ENDINGS.edge);
          if (knives[i + 7] >= 0) this.emit('stuck', 1, { move: 'knives' });
        }
      }
      for (let i = 0; i < knives.length; i += knife)
        if (knives[i + 7] < 0 || knives[i + 6] - knives[i + 7] < (knives[i + 8] === KNIFE_ENDINGS.ground ? KNIFE_FLIGHT.stays : 0.45))
          keep.push(...knives.slice(i, i + knife));
      fighter.knives = keep;
    }
    if (fighter.flaskTime >= 0) {
      fighter.flaskTime += STEP_SECONDS;
      if (fighter.flaskEndTime >= 0) {
        if (fighter.flaskTime - fighter.flaskEndTime > FLASK_FLIGHT.stays) fighter.flaskTime = -1;
      } else {
        const flask = flaskAt(fighter, Math.max(0, fighter.flaskTime - STEP_SECONDS)),
          nextFlask = flaskAt(fighter),
          y = this.floor(nextFlask.x, nextFlask.z),
          bursts = (how, x = nextFlask.x, z = nextFlask.z) => {
            fighter.flaskEndTime = fighter.flaskTime;
            fighter.flaskEnding = how;
            this.emit('stuck', 1, { move: 'potion' });
            if (how !== KNIFE_ENDINGS.parried) this.fumes(fighter, x, z);
          };
        if (!(
          fight &&
          this.anyone(player => {
            if (
              Math.hypot(player.x - nextFlask.x, player.z - nextFlask.z) > FLASK_FLIGHT.size + FIGHT_RULES.radius ||
              !this.touched(player, nextFlask.y, FLASK_FLIGHT.size)
            )
              return false;
            const how = this.hurls('potion', fighter.flaskX, fighter.flaskZ);
            bursts(
              how === 'parry' ? KNIFE_ENDINGS.parried : how === 'block' ? KNIFE_ENDINGS.blocked : KNIFE_ENDINGS.struck,
              player.x,
              player.z,
            );
            return true;
          })
        )) {
          if (nextFlask.y <= y + 0.05) bursts(KNIFE_ENDINGS.ground);
          else if (this.stops(flask, nextFlask)) bursts(KNIFE_ENDINGS.edge, flask.x, flask.z);
        }
      }
    }
    if (fighter.clouds.length) {
      const clouds = [],
        cloud = PART.cloud;
      for (let i = 0; i < fighter.clouds.length; i += cloud) {
        const [x, z, y, age] = fighter.clouds.slice(i, i + cloud);
        if (age + STEP_SECONDS < FLASK_FLIGHT.cloud.lasts) clouds.push(x, z, y, age + STEP_SECONDS);
      }
      fighter.clouds = clouds;
      if (fight)
        this.anyone(player => {
          for (let i = 0; i < clouds.length; i += cloud)
            if (
              clouds[i + 3] >= FLASK_FLIGHT.cloud.soft &&
              Math.hypot(player.x - clouds[i], player.z - clouds[i + 1]) <= FLASK_FLIGHT.cloud.reach &&
              Math.abs(this.floor(player.x, player.z) + heightOf(player) - clouds[i + 2]) < 2
            ) {
              this.affects(0, 'poison', POISON_DOSES.cloud * STEP_SECONDS);
              break;
            }
          return false;
        });
    } // two clouds in one place are no worse than one
    if (fighter.state === 'dead') {
      if (fighter.clouds.length) fighter.clouds = [];
      for (const player of this.team) cureEffects(player);
    }
  } // with her the poison goes
  fumes(fighter, x, z) {
    const at = { x, z };
    this.keep(at, 0);
    fighter.clouds = [...fighter.clouds, at.x, at.z, this.floor(at.x, at.z), 0].slice(-FLASK_FLIGHT.cloud.most * PART.cloud);
  }
}
registerEnemy('witch', bossEntry(WITCH_KIT, WitchSim, { tall: 1.5, mini: true }));
