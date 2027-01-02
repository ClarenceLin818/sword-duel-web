// The Shogun: a warlord with one katana, half as tall again as a fighter and the fastest of the bosses. He fights by Big Toast's rules
// (boss.js) with his own moves.
// At half health he drives the sword into himself and draws a short one out of his blood; from then on he fights with both, and his blood
// reaches players far away.
import { ENEMY_NUMBERS } from '../../../definitions/numbers.js';
import { STEP_SECONDS, FIGHT_RULES, heightOf } from '../../../rules/sim.js';
import { BossSim, BOSS_DEFAULTS, distanceToUpright, bossSpec, registerKit } from '../../../engines/boss.js';
import {
  SHOGUN_MOVES,
  SHOGUN_CLIPS,
  SHOGUN_CLIPS2,
  STRIDE_LENGTH,
  GRAB_THROW_TIMES,
  FLURRY_RULES,
  LANCE_TIMES,
  WAVE_TIMES,
  OATH_TIMES,
  bossPose,
  weaponLines,
  thrownPlayerAt,
} from './shogun-moves.js';
import { withBlocking } from '../../../rules/boss-blocking.js';
import { registerEnemy, bossEntry } from '../../../definitions/registry.js';
import { arenaNumber } from '../../../definitions/catalog.js';

export const SHOGUN = {
  ...bossSpec('shogun'),
  name: 'The Shogun',
  map: arenaNumber('shogun'),
  start: [-5, 5],
  pair: { ...bossSpec('shogun').pair, apart: 2.4 },
  radius: 0.62,
  kneel: 3.0,
  critical: 2.4,
  struck: SHOGUN_CLIPS.struck.total,
  ignite: SHOGUN_CLIPS.ignite.total,
  turn: 7,
  aim: 5.5,
  walk: STRIDE_LENGTH.speed,
  run: 7,
  accel: 20,
  haste: 1.12, // run: metres a second when the player is further than far
  keep: [3.1, 1.5],
  far: 5,
  follow: 5.2,
  step: 2.6,
  front: 0.7,
  nag: 0.04,
  // What waits on what: nextSpinAt, nextLeapAt, nextGrabAt, nextLanceAt, nextWavesAt: the gale, the charged draw, the grab and the two
  // attacks with blood
  shock: { ...BOSS_DEFAULTS.shock, color: '#c4161c' },
  reach: [1.75, 0.62],
}; // the grab: how far in front of him it catches someone, between the two middles, and how far to either side

// What he can do. See strings above registerKit in boss.js.
// Clarence, 30 Dec 2026: "attacks should be unique, having the same attack combo but with
// the final
// strike delayed will make the game feel inconsistent and frustrating". So every move always takes the same time, and the Held cut, his
// straight cut held for longer, comes on its own and not at the end of the combo that ends in the straight cut.
const STRINGS = [
  { id: 'three', moves: ['kesa', 'rise', 'fall'], near: 0, far: 4.8, w: 4, hot: 0 },
  { id: 'still', moves: ['still'], near: 0, far: 4.8, w: 3, hot: 0 },
  { id: 'level', moves: ['level', 'kesa2', 'lunge'], near: 0, far: 4.8, w: 3, hot: 0 },
  { id: 'four', moves: ['level', 'kesa2', 'rise', 'fall'], near: 0, far: 3.6, w: 2.5, hot: 0 },
  { id: 'lunge', moves: ['lunge'], near: 2.6, far: 5.4, w: 2, hot: 0 },
  { id: 'dashcut', moves: ['dashcut'], near: 4.2, far: 11, w: 5, hot: 0 },
  { id: 'press', moves: ['press', 'sidecut'], near: 0, far: 4.8, w: 0, hot: 3 },
  { id: 'needle', moves: ['press', 'sidecut', 'needle'], near: 0, far: 4.8, w: 0, hot: 3 },
  { id: 'flow', moves: ['flow', 'scissor'], near: 0, far: 4.8, w: 0, hot: 4 },
  { id: 'pins', moves: ['press', 'sidecut', 'flow', 'scissor'], near: 0, far: 4.2, w: 0, hot: 2 },
  { id: 'wings', moves: ['twinrush', 'sidecut'], near: 4.2, far: 11, w: 0, hot: 4 },
  { id: 'lance', moves: ['lance'], near: 0, far: 14, w: 0, hot: 3, wait: 'nextLanceAt' },
  { id: 'tides', moves: ['tides'], near: 0, far: 13, w: 0, hot: 3, wait: 'nextWavesAt' },
  { id: 'gale', moves: ['gale'], near: 1.5, far: 9.5, w: 3, hot: 3, wait: 'nextSpinAt' },
  { id: 'iai', moves: ['iai1'], near: 0, far: 6.2, w: 3.5, hot: 2.5, wait: 'nextLeapAt' },
  { id: 'seize', moves: ['seize'], near: 0, far: 9.5, w: 6, hot: 10, wait: 'nextGrabAt' },
];
const STORM = ['gale', 'twingale'],
  FIRM = ['cast', ...STORM]; // nothing staggers him during these
// The charged draw, asked for by Clarence 29 Dec 2026: the blade clicks home at .59 s, always, and the cut is heard as he lets go. No
// warning tone and no common swing.
const DRAWN = [
  ['iaiclick', 0.59],
  ['iaicut', SHOGUN_MOVES.iai1.hits[0].at - 0.08],
];

export const SHOGUN_KIT = registerKit({
  id: 'shogun',
  music: 'shogun',
  spec: SHOGUN,
  M: SHOGUN_MOVES,
  clips: SHOGUN_CLIPS,
  clips2: { ...SHOGUN_CLIPS2, ignite: SHOGUN_CLIPS.ignite },
  pose: bossPose,
  sticks: weaponLines,
  drills: { skip: ['cast'], far: { twingale: 9.5 }, hot: ['twingale'], cold: ['gale'] },
  thick: 0.1,
  arms: 'daisho',
  variant: 'katana',
  by: ENEMY_NUMBERS.shogun,
  alone: 'level lunge press sidecut needle flow',
  strings: STRINGS,
  spin: 'gale',
  grabs: { seize: { hold: 'cast', reach: SHOGUN.reach } },
  holds: {
    cast: {
      release: GRAB_THROW_TIMES.free + 2e-6,
      lands: GRAB_THROW_TIMES.lands,
      ahead: (time, from) => thrownPlayerAt(time, from).ahead,
      lost: { lies: [FIGHT_RULES.heavy[0], FIGHT_RULES.heavy[1], 'hitH'] },
      pause: () => FIGHT_RULES.hitPause,
    },
  },
  attacks: {
    combo: 'kesa kesa2 rise fall level lunge press sidecut needle flow',
    charged: 'iai1 still',
    heavy: 'scissor',
    charge: 'dashcut twinrush',
    whirl: 'gale twingale',
    shot: 'lance tides',
    grab: 'seize',
    hold: 'cast',
    ward: 'bladeup bladeheld bladeturn',
  },
  wards: { raise: ['bladeup', ''], blocks: ['bladeheld', ''], parries: ['bladeturn', ''], then: [['kesa,rise', 'level', 'lunge'], ['']] },
  red: 'cast',
  steady: ['cast', 'lance', 'tides', 'seize', 'iai1', ...STORM],
  streaks: ['iai1', ...STORM],
  own: { waves: [] },
  wakes: { nextGrabAt: SHOGUN.firsts.nextGrabAt, nextLanceAt: SHOGUN.firsts.nextLanceAt, nextWavesAt: SHOGUN.firsts.nextWavesAt },
  check: boss => Array.isArray(boss.waves) && boss.waves.length <= 16 && boss.waves.length % 4 === 0 && boss.waves.every(Number.isFinite),
  mute: ['iai1'],
  solo: { cast: [GRAB_THROW_TIMES.stomp - 0.15, GRAB_THROW_TIMES.stomp + 0.1] },
  sounds: {
    iai1: DRAWN,
    seize: [['sheathe', 0.12]],
    cast: [
      ['slam', GRAB_THROW_TIMES.slam - 0.02],
      ['bones', GRAB_THROW_TIMES.stomp - 0.01],
    ],
    lance: [['bloodlance', LANCE_TIMES.out - 0.02]],
    tides: WAVE_TIMES.calls.map(call => ['bloodwave', call - 0.02]),
    ignite: 'oath',
  },
});

// How red the sky is, from 0 to 1: from the moment the sword goes in until he is beaten.
export const skyRedness = (fighter, time = fighter.stateTime) => {
  const up = x => {
    x = Math.max(0, Math.min(1, x));
    return x * x * (3 - 2 * x);
  };
  return !fighter.enraged
    ? 0
    : fighter.state === 'ignite'
      ? up((time - OATH_TIMES.stab) / 1.4)
      : fighter.state === 'dead'
        ? 1 - up((time - 0.4) / 2.6)
        : 1;
};
// Where wave k of f.waves is t seconds into the attack: how far it has come, or -1 when it isn't there.
export const waveAt = (fighter, move, time = fighter.stateTime) => {
  const way = WAVE_TIMES.from + (time - fighter.waves[move]) * WAVE_TIMES.speed;
  return time >= fighter.waves[move] && way <= WAVE_TIMES.far ? way : -1;
};

// f.nextGrabAt, f.nextLanceAt, f.nextWavesAt: none sooner than this. f.caughtDistance: see grabs.js.
// f.waves: the waves of blood on their way, as [when it left his blade, x, z, which way] one after the other. A new list each time, because
// copies of the state share it.
export class ShogunSim extends withBlocking(BossSim) {
  get kit() {
    return SHOGUN_KIT;
  }
  unbroken(fighter) {
    return fighter.state === 'ignite' || (fighter.state === 'attack' && FIRM.includes(fighter.move));
  }
  paces(fighter, distance) {
    return fighter.restLeft < 0.45 && distance > this.spec.far ? this.spec.run : super.paces(fighter, distance);
  }
  // He turns so fast that nobody is behind him for long, so he has no answer to that but turning.
  decide(fighter, foe) {
    const angle = this.toward(fighter, foe) - fighter.facing;
    if (Math.cos(angle) > 0.75) super.decide(fighter, foe);
  }
  begins(fighter, foe, index) {
    if (index === 'gale' && fighter.enraged) index = 'twingale';
    if (fighter.waves.length) fighter.waves = [];
    super.begins(fighter, foe, index);
    this.judges(fighter, SHOGUN_MOVES[fighter.move]);
  }
  // How far he goes with this move, so that he ends up at arm's length: judged anew until his aim is fixed.
  judges(fighter, move) {
    if (move.leap) fighter.stepScale = Math.max(move.leap[0], Math.min(move.leap[1], fighter.stepMoved + this.span() - move.reach));
  }
  during(fighter, move, quick) {
    if (this.holding(fighter)) return super.during(fighter, move, quick);
    const now = time => this.passes(fighter, time, quick),
      foe = this.state.fighters[0];
    if (fighter.stateTime < Math.min(move.aim, move.hits[0].at)) this.judges(fighter, move);
    if (move.chases && fighter.stateTime >= move.chases[0] && fighter.stateTime < move.chases[1])
      this.turn(fighter, this.toward(fighter, foe), move.chases[2] * STEP_SECONDS);
    if (fighter.move === 'lance' && now(LANCE_TIMES.out)) this.emit('lance', 1);
    if (fighter.move === 'tides')
      WAVE_TIMES.calls.forEach((call, i) => {
        if (now(call)) {
          fighter.waves = [...fighter.waves, call, fighter.x, fighter.z, fighter.facing];
          this.emit('wave', 1, { wave: i });
        }
      });
  }
  giant(fighter, foe, idle) {
    const was = fighter.stateTime,
      rage = fighter.state === 'ignite';
    super.giant(fighter, foe, idle);
    if (rage)
      for (const time of [OATH_TIMES.stab, OATH_TIMES.burst])
        if (was < time && fighter.stateTime >= time) this.emit('tremor', 1, { burst: time === OATH_TIMES.burst });
    if (fighter.waves.length && !(fighter.state === 'attack' && fighter.move === 'tides')) fighter.waves = [];
  }
  // Parrying a cut of the gale doesn't end it, and until the last one his posture can't break.
  blow(fighter, move) {
    const nextMove = super.blow(fighter, move);
    return fighter.isBoss && STORM.includes(move) && fighter.lastHitIndex < SHOGUN_MOVES[move].hits.length - 1
      ? { ...nextMove, ranged: true, parried: Math.max(0, Math.min(FLURRY_RULES.toll, this.full(fighter) - 1 - fighter.posture)) }
      : nextMove;
  }
  lands(fighter) {
    if (!fighter.isBoss || fighter.state !== 'attack' || fighter.move !== 'tides') return super.lands(fighter);
    const foe = this.state.fighters[0];
    if (foe.state === 'dead' || this.immune(foe) || this.slips(foe)) return false;
    for (let index = 0; index < fighter.waves.length; index += 4) {
      if (index / 4 <= fighter.lastHitIndex) continue;
      const way = waveAt(fighter, index);
      if (way < 0) continue;
      const [ahead, side] = this.aside(foe, fighter.waves[index + 1], fighter.waves[index + 2], fighter.waves[index + 3]);
      if (Math.abs(ahead - way) <= WAVE_TIMES.deep + this.spec.body[2] && Math.abs(side) <= WAVE_TIMES.wide + this.spec.body[2]) {
        fighter.lastHitIndex = index / 4;
        return true;
      }
    }
    return false;
  }
  strikes(fighter, foe, move, hitNo) {
    const [ahead, side] = this.aside(foe, fighter.x, fighter.z, fighter.facing);
    if (fighter.move === 'lance') {
      const [point] = weaponLines(bossPose(move, fighter.stateTime)).l,
        up = heightOf(foe),
        [low, high, radius] = this.spec.body,
        player = [point[0], point[1], Math.max(point[2], Math.min(point[2] + LANCE_TIMES.long, ahead))];
      return distanceToUpright([player, player, LANCE_TIMES.wide], side, ahead, up + low, up + high)[0] <= radius;
    } // the short sword and the streak of blood that one sees shoot straight out of it
    return super.strikes(fighter, foe, move, hitNo);
  }
}
registerEnemy('shogun', bossEntry(SHOGUN_KIT, ShogunSim));
