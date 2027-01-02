// The Troll Chieftain, a mini-boss, asked for by Clarence: a stronger Troll of higher rank, half as tall again as a fighter. He guards the
// chest in the Trolls' den in Orc Canyon, stands alone against up to four in Fight the Boss, and can be practised against.
// What the Troll does he does harder: the combo of three, and three spears one after the other instead of one. What only he does: he leaps
// on somebody far away, which flashes red. At half health he roars himself into a frenzy, unless his posture is broken before the roar is
// over; from then on his combo has five blows, and he leaps away and throws three spears at the player before he lands.
import { arenaNo } from '../../../definitions/catalog.js';
import { BOSS, BossSim, built, enlist } from '../../../engines/boss.js';
import { MobSim, Brawls, Throws, Spaced, FLYING } from '../../../engines/mob-abilities.js';
import {
  CHIEFTAIN_MOVES,
  CHIEFTAIN_CLIPS,
  FLINGS,
  RAIN,
  CRY,
  STRIDE,
  BODY,
  SCALE,
  BLOWS,
  bossPose,
  bossBones,
  bossSticks,
} from './chieftain-moves.js';
import { BLADE } from '../troll/troll-shared-moves.js';
import { joins } from '../../../definitions/registry.js';
import { STEP } from '../../../rules/sim.js';

// How far in front of him the middle of his blade is as he lands from the Skyfall.
const DIVE = (([hilt, tip]) => tip[2] - ((tip[2] - hilt[2]) * BLADE) / BODY.tip)(
  bossSticks(bossPose(CHIEFTAIN_MOVES.skyfall, CHIEFTAIN_MOVES.skyfall.hits[0].at)).spear,
);
// leapAt: between two volleys. diveAt: between two leaps. cryAt: until he tries to roar again, once he is on his feet. rainAt: between two
// leaps with three spears
export const CHIEFTAIN = {
  ...built('chieftain'),
  name: 'Troll Chieftain',
  map: arenaNo('orcpit'),
  start: [-6, 4],
  radius: 0.62,
  kneel: 2.6,
  critical: 2.0,
  struck: CHIEFTAIN_CLIPS.struck.total,
  ignite: CHIEFTAIN_CLIPS.ignite.total,
  turn: 4.8,
  aim: 5.2,
  walk: STRIDE.speed,
  accel: 14,
  hot: 0,
  haste: 1, // hot 0: no second phase like a boss's, and no shockwave. His frenzy is f.wild
  step: 2.6,
  nag: 0.08,
  keep: [3.3, 1.9],
  follow: 4.6,
  front: 0.6,
  backs: 1.7,
  stretch: 0.4, // see TROLL
  frenzy: 0.5, // from this share of his health on he wants to roar
  waits: { leapAt: 4.5, diveAt: 8, cryAt: 5, rainAt: 9 },
  firsts: { ...BOSS.firsts, leapAt: 1.5, diveAt: 4, cryAt: 0, rainAt: 0 },
};

// The flight of a spear, see Throws in mob-abilities.js. Only one flies at a time: the one before is down when the next leaves his hand.
export const FLIGHT = {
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
// FALLING: that of the three out of the leap. They have further to go and still have to be down before the next one leaves his hand, so
// they are faster. f.spBig: whether the one in the air, or the last one, is one of these.
export const FALLING = { ...FLIGHT, speed: 27 },
  flightOf = fighter => (fighter.spBig ? FALLING : FLIGHT);
// the first spear goes to where the player is, the second to where they are running, the third to either
const LEADS = { fling1: 0, fling2: 0.9 };
const STRINGS = [
  { id: 'stabs', moves: ['gore', 'scythe'], near: 0, far: 4.3, w: 2 },
  { id: 'combo', moves: ['gore', 'scythe', 'crash'], near: 0, far: 4.3, w: 4.5, calm: true },
  { id: 'reaped', moves: ['gore', 'scythe', 'reaper', 'gore2', 'crash2'], near: 0, far: 4.3, w: 6.5, wild: true },
  { id: 'volley', moves: ['fling1', 'fling2', 'fling3'], near: 4.2, far: 30, w: 6, wait: 'leapAt' },
  { id: 'spring', moves: ['leapback'], near: 0, far: 3.3, w: 1.4, wait: 'leapAt' },
  { id: 'skyfall', moves: ['skyfall'], near: 3.6, far: 9, w: 5, wait: 'diveAt' },
  { id: 'rain', moves: ['rain'], near: 0, far: 5, w: 6, wild: true, wait: 'rainAt' },
];
const from = (moveId, time) => bossBones(bossPose(CHIEFTAIN_MOVES[moveId], time)).spear.at.map(value => value * SCALE),
  FROM = from('fling1', FLINGS.fling1.out),
  REACH = BODY.tip * SCALE;
const SHOTS = Object.fromEntries(
  Object.keys(FLINGS).map(moveId => [
    moveId,
    { move: moveId, back: 'leapback', out: FLINGS[moveId].out, flight: FLIGHT, from: FROM, reach: REACH, near: REACH },
  ]),
);
// each of the three leaves his hand somewhere else, high over the ground
const DROPS = RAIN.outs.map(out => ({ ...SHOTS.fling1, move: 'rain', out, flight: FALLING, from: from('rain', out) }));
export const WARSPEAR = enlist({
  id: 'chieftain',
  spec: CHIEFTAIN,
  M: CHIEFTAIN_MOVES,
  clips: CHIEFTAIN_CLIPS,
  pose: bossPose,
  sticks: bossSticks,
  thick: BODY.thick * SCALE,
  arms: 'warspear',
  variant: 'warspear',
  blows: BLOWS,
  strings: STRINGS,
  spin: '',
  wakes: { leapAt: 0.6, diveAt: 3, rainAt: 0 },
  own: { ...FLYING, spBig: 0, wild: 0 },
  check: fields => [0, 1].includes(fields.wild),
  bare: ['free', 'attack', 'recoil'],
  attacks: { combo: 'gore scythe reaper gore2', jump: 'crash crash2 skyfall', shot: 'fling1 fling2 fling3 rain', step: 'leapback warcry' },
  red: 'skyfall',
  drills: { skip: ['warcry'] },
  sounds: {
    warcry: [
      ['roar', CRY.roars - 0.12],
      ['roar', CRY.roars + 0.72],
    ],
  },
  shot: SHOTS.fling1,
  lobs: ['volley'],
});
// Does he hold a spear now?
export const armed = (fighter, time = fighter.t) => {
  if (fighter.state === 'attack' && fighter.move === 'rain') {
    const last = RAIN.outs.findLast(out => time >= out - 1e-6);
    return last === undefined || time >= (last === RAIN.outs.at(-1) ? RAIN.again : last + RAIN.next);
  }
  const fling = fighter.state === 'attack' && FLINGS[fighter.move];
  return !fling || (time >= fling.from && time < fling.out - 1e-6) || time >= fling.next;
};

const crying = fighter => fighter.state === 'attack' && fighter.move === 'warcry' && !fighter.wild;
const Chief = Base =>
  class extends Throws(Base) {
    get kit() {
      return WARSPEAR;
    }
    get shot() {
      const fighter = this.s.f[1],
        shot =
          fighter.state === 'attack' && fighter.move === 'rain'
            ? DROPS.find(drop => fighter.t <= drop.out + STEP + 1e-6) || DROPS.at(-1)
            : (fighter.state === 'attack' && SHOTS[fighter.move]) || SHOTS.fling1;
      return this.draws ? shot : { ...shot, flight: flightOf(fighter) };
    } // draws: he is about to throw, so it is about the next spear and not about the one in the air
    aim(fighter, flight) {
      const lead = LEADS[fighter.move];
      if (lead === undefined) super.aim(fighter, flight);
      else fighter.spLead = lead;
    }
    // His leap comes down with the point on the player, not past them.
    begins(fighter, foe, moveId) {
      super.begins(fighter, foe, moveId);
      if (moveId === 'skyfall')
        fighter.far = Math.max(CHIEFTAIN_MOVES[moveId].leap[0], Math.min(CHIEFTAIN_MOVES[moveId].leap[1], this.span() - DIVE));
    }
    may(option, fighter, foe, distance) {
      return super.may(option, fighter, foe, distance) && (!option.wild || !!fighter.wild) && (!option.calm || !fighter.wild);
    }
    special(fighter, foe) {
      if (fighter.wild || fighter.health > fighter.most * this.spec.frenzy || this.s.now < fighter.cryAt)
        return super.special(fighter, foe);
      fighter.moves = '';
      fighter.last = 'warcry';
      this.begins(fighter, foe, 'warcry');
      return true;
    }
    during(fighter, move, quick) {
      const was = fighter.spT;
      this.draws = true;
      try {
        this.acts(fighter, move, quick);
      } finally {
        this.draws = false;
      }
      if (fighter.spT === 0 && was !== 0) fighter.spBig = +(fighter.move === 'rain');
    }
    acts(fighter, move, quick) {
      const foe = this.s.f[0];
      if (fighter.move === 'warcry') {
        if (this.passes(fighter, CRY.out, quick)) fighter.wild = 1;
        return;
      }
      if (fighter.move === 'rain') {
        super.during(fighter, move, quick);
        if (this.passes(fighter, RAIN.outs[0], quick)) fighter.spLead = FLIGHT.lead;
        if (this.passes(fighter, RAIN.outs[1], quick)) fighter.spLead = 0;
        return;
      } // the second goes to where the player is running
      const next = fighter.moves.split(',')[0];
      if (FLINGS[fighter.move] && FLINGS[next] && fighter.t >= move.chain) {
        fighter.moves = fighter.moves.split(',').slice(1).join();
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
      const boss = this.s.f[1];
      if (i && crying(boss)) boss.cryAt = this.s.now + this.spec.kneel + this.spec.waits.cryAt;
      super.breaks(i);
    }
  };
export class ChieftainSim extends Spaced(Chief(MobSim)) {}
// The same in Fight the Boss: one fight decides it, alone or with friends.
export class ChieftainBossSim extends Spaced(Chief(Brawls(BossSim))) {}
joins('chieftain', {
  name: 'Troll Chieftain',
  Sim: ChieftainSim,
  Duel: ChieftainBossSim,
  kit: WARSPEAR,
  throws: true,
  wide: 0.62,
  tall: 1.5,
  mini: true,
});
