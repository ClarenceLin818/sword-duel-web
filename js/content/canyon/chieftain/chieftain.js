// The Troll Chieftain, a mini-boss, asked for by Clarence: a stronger Troll of higher rank, half as tall again as a fighter. He guards the
// chest in the Trolls' den in Orc Canyon, stands alone against up to four in Fight the Boss, and can be practised against.
// What the Troll does he does harder: the combo of three, and three spears one after the other instead of one. What only he does: he leaps
// on somebody far away, which flashes red. At half health he roars himself into a frenzy, unless his posture is broken before the roar is
// over; from then on his combo has five blows, and he leaps away and throws three spears at the player before he lands.
import { arenaNumber } from '../../../definitions/catalog.js';
import { BOSS_DEFAULTS, BossSim, bossSpec, registerKit } from '../../../engines/boss.js';
import { MobSim, withMobFighting, withThrows, withSpacing, THROW_FIELDS } from '../../../engines/mob-abilities.js';
import {
  CHIEFTAIN_MOVES,
  CHIEFTAIN_CLIPS,
  SPEAR_THROWS,
  SPEAR_RAIN,
  WAR_CRY,
  STRIDE_LENGTH,
  BODY_SIZES,
  BODY_SCALE,
  HIT_PLACES,
  bossPose,
  bossBones,
  weaponLines,
} from './chieftain-moves.js';
import { BLADE_MIDDLE } from '../troll/troll-shared-moves.js';
import { registerEnemy } from '../../../definitions/registry.js';
import { STEP_SECONDS } from '../../../rules/sim.js';

// How far in front of him the middle of his blade is as he lands from the Skyfall.
const DIVE = (([hilt, tip]) => tip[2] - ((tip[2] - hilt[2]) * BLADE_MIDDLE) / BODY_SIZES.tip)(
  weaponLines(bossPose(CHIEFTAIN_MOVES.skyfall, CHIEFTAIN_MOVES.skyfall.hits[0].at)).spear,
);
// nextLeapAt: between two volleys. nextDiveAt: between two leaps. nextCryAt: until he tries to roar again, once he is on his feet.
// nextRainAt: between two
// leaps with three spears
export const CHIEFTAIN = {
  ...bossSpec('chieftain'),
  name: 'Troll Chieftain',
  map: arenaNumber('orcpit'),
  start: [-6, 4],
  radius: 0.62,
  kneel: 2.6,
  critical: 2.0,
  struck: CHIEFTAIN_CLIPS.struck.total,
  ignite: CHIEFTAIN_CLIPS.ignite.total,
  turn: 4.8,
  aim: 5.2,
  walk: STRIDE_LENGTH.speed,
  accel: 14,
  hot: 0,
  haste: 1, // hot 0: no second phase like a boss's, and no shockwave. His frenzy is f.inFrenzy
  step: 2.6,
  nag: 0.08,
  keep: [3.3, 1.9],
  follow: 4.6,
  front: 0.6,
  backs: 1.7,
  stretch: 0.4, // see TROLL
  frenzy: 0.5, // from this share of his health on he wants to roar
  waits: { nextLeapAt: 4.5, nextDiveAt: 8, nextCryAt: 5, nextRainAt: 9 },
  firsts: { ...BOSS_DEFAULTS.firsts, nextLeapAt: 1.5, nextDiveAt: 4, nextCryAt: 0, nextRainAt: 0 },
};

// The flight of a spear, see withThrows in mob-abilities.js. Only one flies at a time: the one before is down when the next leaves his
// hand.
export const SPEAR_FLIGHT = {
  speed: 19,
  size: 0.15,
  high: 1.1,
  lead: 0.85,
  odds: 0.5,
  stays: 1.1,
  drop: 0.06,
  bend: 0.035,
  edge: 0.1,
  over: 2.2,
};
// RAIN_SPEAR_FLIGHT: that of the three out of the leap. They have further to go and still have to be down before the next one leaves his
// hand, so
// they are faster. f.spearIsCharged: whether the one in the air, or the last one, is one of these.
export const RAIN_SPEAR_FLIGHT = { ...SPEAR_FLIGHT, speed: 27 },
  flightOf = fighter => (fighter.spearIsCharged ? RAIN_SPEAR_FLIGHT : SPEAR_FLIGHT);
// the first spear goes to where the player is, the second to where they are running, the third to either
const LEADS = { fling1: 0, fling2: 0.9 };
const STRINGS = [
  { id: 'stabs', moves: ['gore', 'scythe'], near: 0, far: 4.3, w: 2 },
  { id: 'combo', moves: ['gore', 'scythe', 'crash'], near: 0, far: 4.3, w: 4.5, calm: true },
  { id: 'reaped', moves: ['gore', 'scythe', 'reaper', 'gore2', 'crash2'], near: 0, far: 4.3, w: 6.5, wild: true },
  { id: 'volley', moves: ['fling1', 'fling2', 'fling3'], near: 4.2, far: 30, w: 6, wait: 'nextLeapAt' },
  { id: 'spring', moves: ['leapback'], near: 0, far: 3.3, w: 1.4, wait: 'nextLeapAt' },
  { id: 'skyfall', moves: ['skyfall'], near: 3.6, far: 9, w: 5, wait: 'nextDiveAt' },
  { id: 'rain', moves: ['rain'], near: 0, far: 5, w: 6, wild: true, wait: 'nextRainAt' },
];
const from = (moveId, time) => bossBones(bossPose(CHIEFTAIN_MOVES[moveId], time)).spear.at.map(value => value * BODY_SCALE),
  FROM = from('fling1', SPEAR_THROWS.fling1.out),
  REACH = BODY_SIZES.tip * BODY_SCALE;
const SHOTS = Object.fromEntries(
  Object.keys(SPEAR_THROWS).map(moveId => [
    moveId,
    { move: moveId, back: 'leapback', out: SPEAR_THROWS[moveId].out, flight: SPEAR_FLIGHT, from: FROM, reach: REACH, near: REACH },
  ]),
);
// each of the three leaves his hand somewhere else, high over the ground
const DROPS = SPEAR_RAIN.outs.map(out => ({ ...SHOTS.fling1, move: 'rain', out, flight: RAIN_SPEAR_FLIGHT, from: from('rain', out) }));
export const CHIEFTAIN_KIT = registerKit({
  id: 'chieftain',
  spec: CHIEFTAIN,
  M: CHIEFTAIN_MOVES,
  clips: CHIEFTAIN_CLIPS,
  pose: bossPose,
  sticks: weaponLines,
  thick: BODY_SIZES.thick * BODY_SCALE,
  arms: 'warspear',
  variant: 'warspear',
  blows: HIT_PLACES,
  strings: STRINGS,
  spin: '',
  wakes: { nextLeapAt: 0.6, nextDiveAt: 3, nextRainAt: 0 },
  own: { ...THROW_FIELDS, spearIsCharged: 0, inFrenzy: 0 },
  check: fields => [0, 1].includes(fields.inFrenzy),
  bare: ['free', 'attack', 'recoil'],
  attacks: { combo: 'gore scythe reaper gore2', jump: 'crash crash2 skyfall', shot: 'fling1 fling2 fling3 rain', step: 'leapback warcry' },
  red: 'skyfall',
  drills: { skip: ['warcry'] },
  sounds: {
    warcry: [
      ['roar', WAR_CRY.roars - 0.12],
      ['roar', WAR_CRY.roars + 0.72],
    ],
  },
  shot: SHOTS.fling1,
  lobs: ['volley'],
});
// Does he hold a spear now?
export const holdsSpear = (fighter, time = fighter.stateTime) => {
  if (fighter.state === 'attack' && fighter.move === 'rain') {
    const last = SPEAR_RAIN.outs.findLast(out => time >= out - 1e-6);
    return last === undefined || time >= (last === SPEAR_RAIN.outs.at(-1) ? SPEAR_RAIN.again : last + SPEAR_RAIN.next);
  }
  const fling = fighter.state === 'attack' && SPEAR_THROWS[fighter.move];
  return !fling || (time >= fling.from && time < fling.out - 1e-6) || time >= fling.next;
};

const crying = fighter => fighter.state === 'attack' && fighter.move === 'warcry' && !fighter.inFrenzy;
const Chief = Base =>
  class extends withThrows(Base) {
    get kit() {
      return CHIEFTAIN_KIT;
    }
    get shot() {
      const fighter = this.state.fighters[1],
        shot =
          fighter.state === 'attack' && fighter.move === 'rain'
            ? DROPS.find(drop => fighter.stateTime <= drop.out + STEP_SECONDS + 1e-6) || DROPS.at(-1)
            : (fighter.state === 'attack' && SHOTS[fighter.move]) || SHOTS.fling1;
      return this.draws ? shot : { ...shot, flight: flightOf(fighter) };
    } // draws: he is about to throw, so it is about the next spear and not about the one in the air
    aim(fighter, flight) {
      const lead = LEADS[fighter.move];
      if (lead === undefined) super.aim(fighter, flight);
      else fighter.spearAimAhead = lead;
    }
    // His leap comes down with the point on the player, not past them.
    begins(fighter, foe, moveId) {
      super.begins(fighter, foe, moveId);
      if (moveId === 'skyfall')
        fighter.stepScale = Math.max(CHIEFTAIN_MOVES[moveId].leap[0], Math.min(CHIEFTAIN_MOVES[moveId].leap[1], this.span() - DIVE));
    }
    may(option, fighter, foe, distance) {
      return super.may(option, fighter, foe, distance) && (!option.wild || !!fighter.inFrenzy) && (!option.calm || !fighter.inFrenzy);
    }
    special(fighter, foe) {
      if (fighter.inFrenzy || fighter.health > fighter.maxHealth * this.spec.frenzy || this.state.fightTime < fighter.nextCryAt)
        return super.special(fighter, foe);
      fighter.nextMoves = '';
      fighter.lastString = 'warcry';
      this.begins(fighter, foe, 'warcry');
      return true;
    }
    during(fighter, move, quick) {
      const was = fighter.spearTime;
      this.draws = true;
      try {
        this.acts(fighter, move, quick);
      } finally {
        this.draws = false;
      }
      if (fighter.spearTime === 0 && was !== 0) fighter.spearIsCharged = +(fighter.move === 'rain');
    }
    acts(fighter, move, quick) {
      const foe = this.state.fighters[0];
      if (fighter.move === 'warcry') {
        if (this.passes(fighter, WAR_CRY.out, quick)) fighter.inFrenzy = 1;
        return;
      }
      if (fighter.move === 'rain') {
        super.during(fighter, move, quick);
        if (this.passes(fighter, SPEAR_RAIN.outs[0], quick)) fighter.spearAimAhead = SPEAR_FLIGHT.lead;
        if (this.passes(fighter, SPEAR_RAIN.outs[1], quick)) fighter.spearAimAhead = 0;
        return;
      } // the second goes to where the player is running
      const next = fighter.nextMoves.split(',')[0];
      if (SPEAR_THROWS[fighter.move] && SPEAR_THROWS[next] && fighter.stateTime >= move.chain) {
        fighter.nextMoves = fighter.nextMoves.split(',').slice(1).join();
        this.begins(fighter, foe, next);
        return;
      } // however far away the player is
      super.during(fighter, move, quick);
    }
    // Neither blows nor a weapon in his back stop the roar, only a posture break does.
    covered(foe) {
      return crying(foe) || super.covered(foe);
    }
    breaks(i) {
      const boss = this.state.fighters[1];
      if (i && crying(boss)) boss.nextCryAt = this.state.fightTime + this.spec.kneel + this.spec.waits.nextCryAt;
      super.breaks(i);
    }
  };
export class ChieftainSim extends withSpacing(Chief(MobSim)) {}
// The same in Fight the Boss: one fight decides it, alone or with friends.
export class ChieftainBossSim extends withSpacing(Chief(withMobFighting(BossSim))) {}
registerEnemy('chieftain', {
  name: 'Troll Chieftain',
  Sim: ChieftainSim,
  Duel: ChieftainBossSim,
  kit: CHIEFTAIN_KIT,
  throws: true,
  wide: 0.62,
  tall: 1.5,
  mini: true,
});
