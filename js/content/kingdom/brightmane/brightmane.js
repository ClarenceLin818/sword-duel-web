// Sir Brightmane, the paladin with the two-headed warhammer. He fights by Big Toast's rules (boss.js) with his own moves, and has a light
// that he calls down: it hurts everyone close to him and heals him, unless the players break it first. Quite apart from that he calls
// spears of light out of the sky, at the spots where the players stand.
import { ENEMY_NUMBERS } from '../../../definitions/numbers.js';
import { STEP_SECONDS } from '../../../rules/sim.js';
import { BossSim, BIG_TOAST, bossSpec, registerKit } from '../../../engines/boss.js';
import {
  PALADIN_MOVES,
  PALADIN_CLIPS,
  STRIDE_LENGTH,
  HIT_PLACES,
  BODY_SIZES,
  BODY_SCALE,
  bossPose,
  weaponLines,
} from './brightmane-moves.js';
import { withBlocking } from '../../../rules/boss-blocking.js';
import { registerEnemy, bossEntry } from '../../../definitions/registry.js';
import { arenaNumber } from '../../../definitions/catalog.js';

// The light. below: he calls it when free under these shares of his health, once each. apart: never sooner after the last one, seconds.
// at: when it comes down, hurts everyone within reach and heals him by this share of his full health. From raise until then, this much
// damage breaks it (for one, two, three and four players), and so does a full posture bar.
export const HEALING_LIGHT = {
  below: [0.6, 0.3],
  apart: 12,
  raise: 0.5,
  at: 2.4,
  heal: 0.25,
  breaks: [24, 40, 54, 68],
  reach: 4.6,
  damage: PALADIN_MOVES.light.damage,
  posture: PALADIN_MOVES.light.posture,
};
Object.assign(PALADIN_MOVES.light, {
  hits: [
    {
      damage: HEALING_LIGHT.damage,
      posture: HEALING_LIGHT.posture,
      heavy: true,
      side: 'parryL',
      tall: 3.2,
      by: 'r',
      at: HEALING_LIGHT.at,
      end: HEALING_LIGHT.at + 0.08,
      near: HEALING_LIGHT.reach,
    },
  ],
});

// The spears. count: how many for one player and how many more for each other one who still stands, before and after half health. Each
// falls on one of them, drawn by lot. first: no sooner than this in a fight. apart: never sooner after the last ones, before and after half
// health. alone: how far apart from the light, before and after it, so that the two never run into each other.
// often: how likely he is, once he may, when the player is further off than `far` and otherwise; if not, he thinks again `again` seconds
// later. reach: how close to its spot a spear hurts, measured to the middle of the player.
export const LIGHT_SPEARS = {
  calls: PALADIN_MOVES.spears.calls,
  count: [
    [5, 3],
    [10, 5],
  ],
  falls: PALADIN_MOVES.spears.falls,
  reach: PALADIN_MOVES.spears.hits[0].ring,
  first: 7,
  apart: [14, 10],
  alone: 6,
  often: [0.9, 0.55],
  far: 5.6,
  again: 2,
};

// the furthest he steps back from someone too close, and how much further than drawn he steps to someone far, so that the head of the
// hammer meets them
export const BRIGHTMANE = {
  ...bossSpec('bright'),
  keep: [4.4, 2.2],
  name: 'Sir Brightmane',
  map: arenaNumber('kingdom'),
  struck: 1.5,
  ignite: PALADIN_CLIPS.ignite.total,
  walk: STRIDE_LENGTH.speed,
  shock: { ...BIG_TOAST.shock, color: '#ffd23c' },
  backs: 2.4,
  stretch: 0.8,
};

// What he can do. See BIG_TOAST_STRINGS in boss.js.
const STRINGS = [
  { id: 'swing', moves: ['swing'], near: 0, far: 5.6, w: 2, hot: 1 },
  { id: 'swings', moves: ['swing', 'backswing'], near: 0, far: 5.6, w: 3, hot: 2 },
  { id: 'combo', moves: ['swing', 'backswing', 'overhead'], near: 0, far: 5.2, w: 2, hot: 5 },
  { id: 'overhead', moves: ['overhead'], near: 0, far: 5.4, w: 2, hot: 1 },
  { id: 'butt', moves: ['butt'], near: 0, far: 4.2, w: 2, hot: 1 },
  { id: 'buttup', moves: ['butt', 'uppercut'], near: 0, far: 4.2, w: 2, hot: 3 },
  { id: 'uppercut', moves: ['uppercut'], near: 0, far: 4.8, w: 2, hot: 2 },
  { id: 'charge', moves: ['charge'], near: 3.6, far: 9, w: 4, hot: 3 },
  { id: 'whirl', moves: ['whirl'], near: 0, far: 6.0, w: 2.5, hot: 4, wait: 'spinAt' },
  { id: 'quake', moves: ['quake'], near: 0, far: 7, w: 1.5, hot: 2.5, wait: 'leapAt' },
];

// When he calls spear number i.
export const strikeCalledAt = (fighter, i) => LIGHT_SPEARS.calls[0] + i * fighter.every;
export const BRIGHTMANE_KIT = registerKit({
  id: 'paladin',
  spec: BRIGHTMANE,
  M: PALADIN_MOVES,
  clips: PALADIN_CLIPS,
  pose: bossPose,
  sticks: weaponLines,
  drills: { far: { light: HEALING_LIGHT.reach - 0.4, spears: 12, behind: 4.4 } },
  thick: BODY_SIZES.thick * BODY_SCALE,
  arms: 'hammer',
  variant: 'warhammer',
  by: ENEMY_NUMBERS.bright,
  alone: 'butt behind behindL',
  strings: STRINGS,
  spin: 'whirl',
  music: 'brightmane',
  attacks: {
    combo: 'swing backswing butt behind behindL',
    heavy: 'overhead uppercut',
    charge: 'charge',
    whirl: 'whirl',
    area: 'quake light spears',
    ward: 'shaftup shaftheld',
  },
  wards: { raise: ['shaftup', 'shaftup'], blocks: ['shaftheld', 'shaftheld'] },
  red: 'whirl',
  blows: HIT_PLACES,
  steady: ['light', 'spears'],
  own: { lights: 0, lightAt: 0, dented: 0, spearsAt: LIGHT_SPEARS.first, spears: 0, every: 1, marks: [] },
  wakes: { spearsAt: LIGHT_SPEARS.first },
  check: boss =>
    Array.isArray(boss.marks) &&
    boss.marks.length <= 75 &&
    boss.spears <= 25 &&
    boss.marks.length % 3 === 0 &&
    boss.marks.every(Number.isFinite),
  sounds: {
    light: [
      ['gather', 1.35],
      ['light', HEALING_LIGHT.at - 0.02],
    ],
    ignite: 'gather',
  },
});

const turnTo = (fighter, foe) => {
  const angle = Math.atan2(foe.x - fighter.x, foe.z - fighter.z) - fighter.face;
  return Math.atan2(Math.sin(angle), Math.cos(angle));
};
// f.spearsAt: no spears sooner than this. f.marks: the spots they are falling on, as [number of the spear, x, z] one after the other.
// f.spears: how many come this time. f.every: seconds between two of them. A new list each time, because copies of the state share it.
// f.lights: how many he has called. f.lightAt: no sooner than this. f.dented: how much he has been hurt during this one.
export class PaladinSim extends withBlocking(BossSim) {
  get kit() {
    return BRIGHTMANE_KIT;
  }
  spoilt(fighter, was, damage, broke) {
    if (was !== 'attack' || fighter.move !== 'light' || fighter.t < HEALING_LIGHT.raise || fighter.t >= HEALING_LIGHT.at) return false;
    fighter.dented += damage;
    return broke || fighter.dented >= HEALING_LIGHT.breaks[this.team.filter(player => !player.gone).length - 1];
  }
  standing() {
    return this.team.filter(target => target.state !== 'dead');
  }
  begins(fighter, foe, index) {
    if (index === 'light') fighter.dented = 0;
    if (fighter.marks.length) fighter.marks = [];
    if (index === 'spears') {
      const [one, more] = LIGHT_SPEARS.count[+fighter.hot],
        [firstCall, ...z] = LIGHT_SPEARS.calls;
      fighter.spears = one + more * Math.max(0, this.standing().length - 1);
      fighter.every = (z[+fighter.hot] - firstCall) / (fighter.spears - 1);
    }
    super.begins(fighter, foe, index);
  }
  during(fighter, move, quick) {
    if (fighter.move === 'spears') {
      const now = time => this.passes(fighter, time, quick);
      for (let i = 0; i < fighter.spears; i++) {
        const time = strikeCalledAt(fighter, i);
        if (now(time)) {
          const up = this.standing(),
            target = up[up.length > 1 ? (this.random(fighter) * up.length) | 0 : 0];
          if (target) {
            fighter.marks = [...fighter.marks, i, target.x, target.z];
            this.emit('mark', 1, { move: 'spears', spear: i });
          }
        }
        if (now(time + LIGHT_SPEARS.falls)) this.emit('strike', 1, { move: 'spears', spear: i });
      }
      return;
    }
    if (fighter.move !== 'light' || fighter.t < HEALING_LIGHT.at - 1e-6 || fighter.t - STEP_SECONDS * quick >= HEALING_LIGHT.at - 1e-6)
      return;
    const was = fighter.health;
    fighter.health = Math.min(fighter.most, fighter.health + fighter.most * HEALING_LIGHT.heal);
    this.emit('heal', 1, { amount: fighter.health - was });
  }
  // A spear hits whoever stands on its spot, whomever it was meant for.
  lands(fighter) {
    if (!fighter.giant || fighter.state !== 'attack' || fighter.move !== 'spears') return super.lands(fighter);
    const foe = this.s.f[0];
    if (foe.state === 'dead') return false;
    return (
      !this.slips(foe) &&
      !this.immune(foe) &&
      this.spotted(fighter, foe, LIGHT_SPEARS.reach, i => strikeCalledAt(fighter, i) + LIGHT_SPEARS.falls)
    );
  }
  special(fighter, foe) {
    return this.shines(fighter, foe) || this.rains(fighter, foe);
  }
  rains(fighter, foe) {
    const state = this.s;
    if (state.now < fighter.spearsAt || Math.abs(turnTo(fighter, foe)) > 1) return false;
    if (this.random(fighter) >= LIGHT_SPEARS.often[this.span() > LIGHT_SPEARS.far ? 0 : 1]) {
      fighter.spearsAt = state.now + LIGHT_SPEARS.again;
      return false;
    }
    fighter.spearsAt = state.now + LIGHT_SPEARS.apart[+fighter.hot];
    fighter.lightAt = Math.max(fighter.lightAt, state.now + PALADIN_MOVES.spears.total + LIGHT_SPEARS.alone);
    fighter.moves = '';
    fighter.last = 'spears';
    this.begins(fighter, foe, 'spears');
    return true;
  }
  shines(fighter, foe) {
    if (
      fighter.lights >= HEALING_LIGHT.below.length ||
      fighter.health >= fighter.most * HEALING_LIGHT.below[fighter.lights] ||
      this.s.now < fighter.lightAt
    )
      return false;
    fighter.lights++;
    fighter.lightAt = this.s.now + HEALING_LIGHT.apart;
    fighter.spearsAt = Math.max(fighter.spearsAt, this.s.now + PALADIN_MOVES.light.total + LIGHT_SPEARS.alone);
    fighter.moves = '';
    fighter.last = 'light';
    this.begins(fighter, foe, 'light');
    return true;
  }
}
registerEnemy('bright', bossEntry(BRIGHTMANE_KIT, PaladinSim));
