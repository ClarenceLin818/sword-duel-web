// The Mounted Knight, an opponent for practice and for a level: an armoured rider on an armoured horse, asked for by Clarence. Three times
// a Knight's health and one and a half times his damage, a combo of three blows, and a charge that can neither be blocked nor parried and
// goes on through whoever it hits.
// Horse and rider are one body with one health bar. They fight by the bosses' rules (boss.js), but in rounds like a duelist, on any map and
// without a second phase. What a rider does differently is here: his body is long instead of round, he only ever goes the way he faces, and
// he looks where he is going.
import { FIGHT_RULES, STEP_SECONDS, Sim } from '../../../rules/sim.js';
import { BOSS_DEFAULTS, bossSpec, registerKit } from '../../../engines/boss.js';
import { MobSim } from '../../../engines/mob-abilities.js';
import { MOUNTED_MOVES, MOUNTED_CLIPS, STRIDE_LENGTH, BODY_SIZES, BODY_SCALE, bossPose, weaponLines } from './mounted-moves.js';
import { registerEnemy } from '../../../definitions/registry.js';

// A Tank (ENEMY_TYPES in numbers.js): so many basic hits and parries beat him, or fewer and some hits.
export const MOUNTED = {
  ...bossSpec('mounted'),
  name: 'Mounted Knight',
  radius: 0.8,
  kneel: 2.4,
  critical: 1.85,
  struck: MOUNTED_CLIPS.struck.total,
  ignite: MOUNTED_CLIPS.ignite.total,
  hot: 0,
  haste: 1, // hot 0: he never gets a second phase
  turn: 2.6,
  aim: 3.6,
  walk: STRIDE_LENGTH.speed,
  accel: 7,
  hooves: true, // radians a second standing and winding up, metres a second. hooves: how his steps sound
  step: 3,
  nag: 0.06,
  front: 0.62,
  keep: [2.55, 1.65],
  follow: 4.4, // he rides up to within the first distance and backs under the second; a string goes on while the player is within follow
  waits: { nextLeapAt: 5.5 },
  firsts: { ...BOSS_DEFAULTS.firsts, nextLeapAt: 3 }, // seconds between two charges, and none sooner than this in a round
  fast: 6.2,
  far: 7,
}; // how fast he canters, to somebody further away than this

// The charge. near, most: from how far away it can start. beyond: how much free room he needs behind the player.
// speed, gain, brake: metres a second, and how quickly he gets there and stops again. steer: radians a second while he is further than
// blind from the player; nearer than that he goes straight on. past: how far past the player he starts to brake.
// side, reach: how far to the side and ahead of the middle of the horse somebody is ridden down, and sword: the same for the blade, on his
// right.
// off: he first rides away if the player is too close: how fast, how far, and for how long at most.
export const CHARGE_RULES = {
  near: 4.6,
  most: 15,
  beyond: 1.4,
  speed: 11.5,
  gain: 17,
  brake: 16,
  steer: 0.95,
  blind: 4.2,
  past: 1.2,
  side: 0.82,
  reach: [-0.9, 1.45],
  sword: [0.3, 1.12, 2.0],
  off: { speed: 6.2, far: 7.5, least: 4, time: 2.6 },
};
const STRINGS = [
  { id: 'hew', moves: ['hew'], near: 0, far: 3.0, w: 1 },
  { id: 'cuts', moves: ['hew', 'cross'], near: 0, far: 3.0, w: 2 },
  { id: 'combo', moves: ['hew', 'cross', 'trample'], near: 0, far: 3.0, w: 5 },
  { id: 'charge', moves: ['ridedown'], near: 0, far: CHARGE_RULES.most, w: 5, wait: 'nextLeapAt' },
];
export const MOUNTED_KIT = registerKit({
  id: 'mounted',
  spec: MOUNTED,
  M: MOUNTED_MOVES,
  clips: MOUNTED_CLIPS,
  pose: bossPose,
  sticks: weaponLines,
  thick: BODY_SIZES.thick * BODY_SCALE,
  arms: 'cavalry',
  variant: 'sabre',
  strings: STRINGS,
  spin: '',
  wakes: { nextLeapAt: MOUNTED.firsts.nextLeapAt * 0.5 },
  own: { runSpeed: 0, rideOffLeft: 0, rideOffAngle: 0, goingRound: 0, brakedAt: -1, pastPlayer: -1 },
  bare: ['free', 'attack', 'recoil'],
  fresh: { runSpeed: 0, rideOffLeft: 0, goingRound: 0, brakedAt: -1, pastPlayer: -1 },
  attacks: { combo: 'hew cross', heavy: 'trample', charge: 'ridedown' },
  body: 'trample ridedown',
  steady: ['ridedown'],
  sounds: { ridedown: [['neigh', 0.22]] },
});
const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle)),
  clamp = (x, low, high) => Math.min(high, Math.max(low, x));
// Is he galloping, with nothing that can stop him? Is his blade red?
// With a wall behind the player he brakes before he reaches them, and still rides them down until he has slowed to 4 m/s.
const runs = fighter => fighter.brakedAt < 0 || (fighter.pastPlayer < 0 && fighter.runSpeed > 4);
export const isRidingDown = fighter =>
  fighter.state === 'attack' && fighter.move === 'ridedown' && fighter.stateTime >= MOUNTED_MOVES.ridedown.run && runs(fighter);
export const swordRedness = (fighter, time) =>
  fighter.state === 'attack' && fighter.move === 'ridedown' && runs(fighter)
    ? clamp((time - MOUNTED_MOVES.ridedown.alarm + 0.4) / 0.06, 0, 1)
    : 0;

// f.runSpeed: his speed forwards. f.rideOffLeft: seconds left of riding away, or 0, and rideOffAngle: which way. f.goingRound: 1 while he
// turns round for a charge; in a level it is also 1 while the enemy makes a detour, see enemy-search.js.
// f.brakedAt: when he began to brake after one, or -1. f.pastPlayer: how far he has gone since he passed the player, or -1.
export class MountedSim extends MobSim {
  get kit() {
    return MOUNTED_KIT;
  }
  covered(foe) {
    return isRidingDown(foe) || super.covered(foe);
  } // nobody strikes him from behind at a gallop
  seize(foe) {
    super.seize(foe);
    if (foe.isBoss) this.calms(foe);
  }
  calms(fighter) {
    fighter.runSpeed = 0;
    fighter.rideOffLeft = 0;
    fighter.goingRound = 0;
    fighter.brakedAt = -1;
    fighter.pastPlayer = -1;
  }
  breaks(i) {
    super.breaks(i);
    if (i) this.calms(this.state.fighters[1]);
  }

  // ---------- a long body ----------
  // The point of the line along the horse that is nearest to somebody.
  nearest(player, fighter = this.state.fighters[1]) {
    const sin = Math.sin(fighter.facing),
      cos = Math.cos(fighter.facing),
      share = clamp((player.x - fighter.x) * sin + (player.z - fighter.z) * cos, BODY_SIZES.back, BODY_SIZES.front);
    return { x: fighter.x + sin * share, z: fighter.z + cos * share };
  }
  // Distances count to the outside of his body, as if that were a fighter's.
  dist(i = 0) {
    const fighter = this.state.fighters[i],
      nearest = this.nearest(fighter);
    return Math.hypot(fighter.x - nearest.x, fighter.z - nearest.z) - (BODY_SIZES.wide - FIGHT_RULES.radius);
  }
  aims(fighter, foe, yaw) {
    return super.aims(fighter, foe, yaw) || (foe.isBoss && super.aims(fighter, { ...foe, ...this.nearest(fighter, foe) }, yaw));
  }
  touches(fighter, foe, move) {
    if (this.dist() > move.reach || fighter.stateTime > move.end + 1e-6) return false;
    const sin = Math.sin(foe.facing),
      cos = Math.cos(foe.facing);
    for (let scale = 0; scale <= 4; scale++) {
      const along = BODY_SIZES.back + ((BODY_SIZES.front - BODY_SIZES.back) * scale) / 4;
      if (Sim.prototype.touches.call(this, fighter, { ...foe, x: foe.x + sin * along, z: foe.z + cos * along }, move)) return true;
    }
    return false;
  }
  apart() {
    const [rider, boss] = this.state.fighters,
      there = boss.state !== 'dead' && rider.state !== 'dead';
    if (there && !isRidingDown(boss) && rider.state !== 'roll') {
      const nearest = this.nearest(rider),
        need = FIGHT_RULES.radius + BODY_SIZES.wide,
        distance = Math.hypot(rider.x - nearest.x, rider.z - nearest.z),
        over = need - distance; // he rides through people in a charge, and a roll goes under the horse
      if (over > 0) {
        const alongX = distance > 0.001 ? (rider.x - nearest.x) / distance : Math.cos(boss.facing),
          alongZ = distance > 0.001 ? (rider.z - nearest.z) / distance : -Math.sin(boss.facing);
        if (!this.yields(rider, boss, 1)) {
          boss.x -= alongX * over;
          boss.z -= alongZ * over;
        } // someone he can't touch stays where they are
        else {
          const scale = Math.min(over, Math.max(8 * STEP_SECONDS, over < 0.25 ? over : 0));
          rider.x += alongX * scale;
          rider.z += alongZ * scale;
          this.keep(rider, 0);
          const place = this.nearest(rider),
            left = need - Math.hypot(rider.x - place.x, rider.z - place.z);
          if (left > 0.01 && over < 0.25) {
            boss.x -= alongX * left;
            boss.z -= alongZ * left;
          }
        }
      }
    }
    this.keep(rider, 0);
    this.keep(boss, this.margin);
  }
  get margin() {
    return Math.min(0.75, this.edge * 2);
  }

  // ---------- where he can ride ----------
  // Can he go straight from here to there? A level answers this itself, see bind in level-rules.js.
  path(from, x, z) {
    return this.open(x, z) >= this.margin - 1e-6;
  }
  // Where he has to go to get to x, z: straight there, unless a level knows a way round.
  guide(fighter, x, z) {
    return [x, z];
  }
  // How far he can ride in this direction, up to so many metres.
  room(fighter, angle, most) {
    const sin = Math.sin(angle),
      cos = Math.cos(angle);
    let reach = fighter,
      radius = 0;
    while (radius < most - 1e-6) {
      const step = Math.min(most, radius + 0.5),
        x = fighter.x + sin * step,
        z = fighter.z + cos * step;
      if (!this.path(reach, x, z)) return radius;
      reach = { x, z };
      radius = step;
    }
    return radius;
  }
  lane(fighter, foe) {
    const distance = this.span();
    return (
      this.room(fighter, Math.atan2(foe.x - fighter.x, foe.z - fighter.z), distance + CHARGE_RULES.beyond) >=
      distance + CHARGE_RULES.beyond - 1e-6
    );
  } // is the way to the player free, and some room behind them?
  // Which way to ride off for a charge: a long free way, away from the player, without too sharp a turn. null: there is none.
  away2(fighter, foe) {
    let best = 0,
      to = null;
    for (let i = 0; i < 16; i++) {
      const angle = (i * Math.PI) / 8,
        radius = this.room(fighter, angle, CHARGE_RULES.off.far);
      if (radius < 2) continue;
      const distance = Math.hypot(fighter.x + Math.sin(angle) * radius - foe.x, fighter.z + Math.cos(angle) * radius - foe.z);
      if (distance < CHARGE_RULES.near + 0.3) continue;
      const through = Math.cos(angle - Math.atan2(foe.x - fighter.x, foe.z - fighter.z));
      if (through > 0.35) continue;
      const width = Math.min(distance, CHARGE_RULES.off.far) + 1.2 * Math.cos(angle - fighter.facing);
      if (width > best) {
        best = width;
        to = angle;
      }
    }
    return to;
  }

  // ---------- what he does ----------
  may(option, fighter, foe, distance) {
    return (
      super.may(option, fighter, foe, distance) &&
      (option.id !== 'charge' || (distance >= CHARGE_RULES.near ? this.lane(fighter, foe) : this.away2(fighter, foe) !== null))
    );
  }
  // Too close for a charge he rides off first.
  string(fighter, foe, id) {
    if (id !== 'charge' || this.span() >= CHARGE_RULES.near) return super.string(fighter, foe, id);
    fighter.rideOffAngle = this.away2(fighter, foe);
    fighter.rideOffLeft = CHARGE_RULES.off.time;
    fighter.lastString = id;
    this.waits(
      fighter,
      this.kit.strings.find(string => string.id === id),
    );
  }
  begins(fighter, foe, index) {
    super.begins(fighter, foe, index);
    fighter.brakedAt = -1;
    fighter.pastPlayer = -1;
    fighter.rideOffLeft = fighter.goingRound = 0;
    if (index === 'ridedown') fighter.runSpeed = 0;
  }
  rests(fighter, extra) {
    super.rests(fighter, extra);
    this.calms(fighter);
  }
  // In a blow he keeps the player to the side of the horse's neck where the sword comes down.
  toward(fighter, foe) {
    const angle = super.toward(fighter, foe),
      move = fighter.isBoss && fighter.state === 'attack' && this.busy && MOUNTED_MOVES[fighter.move];
    return move?.slant ? angle + (move.slant * Math.PI) / 180 : angle;
  }
  giant(fighter, foe, idle) {
    if (fighter.state === 'free' && !idle) return this.ride(fighter, foe);
    if (idle && fighter.state === 'attack' && fighter.move === 'ridedown' && fighter.stateTime >= MOUNTED_MOVES.ridedown.run) {
      fighter.stateTime += STEP_SECONDS;
      fighter.clipTime += STEP_SECONDS;
      return this.gallop(fighter, foe);
    } // the round is over, but no horse stops at once
    this.busy = true;
    try {
      super.giant(fighter, foe, idle);
    } finally {
      this.busy = false;
    }
    if (idle && fighter.state !== 'attack') fighter.runSpeed = 0;
  }
  during(fighter, move) {
    if (fighter.move === 'ridedown') {
      if (fighter.stateTime >= move.run) this.gallop(fighter, this.state.fighters[0]);
      return;
    }
    if (fighter.runSpeed > 0) {
      this.push(fighter, fighter.facing, Math.min(fighter.runSpeed * STEP_SECONDS, Math.max(0, this.dist() - 1.0)));
      fighter.runSpeed = Math.max(0, fighter.runSpeed - 12 * STEP_SECONDS);
    }
  } // he comes in at a trot and is stopping
  // One step of the charge.
  gallop(fighter, foe) {
    const charge = CHARGE_RULES,
      to = Math.atan2(foe.x - fighter.x, foe.z - fighter.z),
      distance = this.span(),
      ahead = distance * Math.cos(to - fighter.facing),
      up = this.state.phase === 'fight' && foe.state !== 'dead';
    if (fighter.pastPlayer < 0 && ahead < 0) fighter.pastPlayer = 0;
    if (fighter.brakedAt < 0) {
      if (up && fighter.pastPlayer < 0 && ahead > charge.blind) this.turn(fighter, to, charge.steer * STEP_SECONDS);
      fighter.runSpeed = Math.min(charge.speed, fighter.runSpeed + charge.gain * STEP_SECONDS);
      if (fighter.pastPlayer < 0 && !up) fighter.pastPlayer = 0;
      if (fighter.pastPlayer >= 0) fighter.pastPlayer += fighter.runSpeed * STEP_SECONDS;
      const need = (fighter.runSpeed * fighter.runSpeed) / 2 / charge.brake + 0.35;
      if (
        fighter.pastPlayer >= charge.past ||
        fighter.stateTime > MOUNTED_MOVES.ridedown.total - 1.6 ||
        this.room(fighter, fighter.facing, need) < need - 1e-6
      )
        fighter.brakedAt = fighter.stateTime;
    } else fighter.runSpeed = Math.max(0, fighter.runSpeed - charge.brake * STEP_SECONDS);
    const x = fighter.x + Math.sin(fighter.facing) * fighter.runSpeed * STEP_SECONDS,
      z = fighter.z + Math.cos(fighter.facing) * fighter.runSpeed * STEP_SECONDS;
    if (this.path(fighter, x, z)) {
      fighter.x = x;
      fighter.z = z;
    } else fighter.runSpeed = 0;
    if (fighter.brakedAt >= 0 && fighter.stateTime - fighter.brakedAt >= MOUNTED_CLIPS.halt.total) {
      this.ends(fighter);
      this.rests(fighter);
    }
  }
  // Between two strings: he rides up to the player, backs away, or rides off and turns round for a charge. He always goes the way he faces,
  // and brakes before anything he can't ride through.
  ride(fighter, foe) {
    const state = this.state,
      spec = this.spec,
      offTime = CHARGE_RULES.off,
      distance = this.span(),
      to = Math.atan2(foe.x - fighter.x, foe.z - fighter.z),
      off = wrap(to - fighter.facing);
    fighter.stateTime += STEP_SECONDS;
    fighter.clipTime += STEP_SECONDS;
    fighter.restLeft -= STEP_SECONDS;
    let want = 0,
      face = to,
      turn = spec.turn;
    if (foe.state === 'dead') fighter.rideOffLeft = fighter.goingRound = 0;
    else if (fighter.rideOffLeft > 0) {
      fighter.rideOffLeft -= STEP_SECONDS;
      face = fighter.rideOffAngle;
      const angle = Math.abs(wrap(face - fighter.facing));
      want = offTime.speed * Math.max(0.25, Math.cos(angle));
      turn = spec.turn * 1.15;
      if (distance >= offTime.far || fighter.rideOffLeft <= 0 || (angle < 0.3 && this.room(fighter, fighter.facing, 1.9) < 1.9 - 1e-6)) {
        fighter.rideOffLeft = 0;
        fighter.goingRound = 1;
      }
    } else if (fighter.goingRound) {
      want = fighter.runSpeed > 2 ? 1.6 : 0;
      turn = spec.turn * 1.25;
      if (Math.abs(off) < 0.12 && fighter.runSpeed < 1) {
        fighter.goingRound = 0;
        if (distance >= offTime.least && distance <= CHARGE_RULES.most && this.lane(fighter, foe)) {
          this.begins(fighter, foe, 'ridedown');
          return this.settles(fighter, foe);
        }
      }
    } else {
      if (fighter.restLeft <= 0 && fighter.runSpeed < 4.5) {
        this.decide(fighter, foe);
        if (fighter.state !== 'free') return this.settles(fighter, foe);
      }
      if (distance > spec.keep[0]) {
        const [x, z] = this.guide(fighter, foe.x, foe.z) || [foe.x, foe.z];
        face = Math.atan2(x - fighter.x, z - fighter.z);
        const straight = Math.max(0, Math.cos(wrap(face - fighter.facing)));
        want = (distance > spec.far ? spec.fast : spec.walk) * (straight > 0.5 ? straight : 0);
        want = Math.min(want, Math.sqrt(2 * spec.accel * Math.max(0, distance - spec.keep[0])) + 0.6);
      } else if (distance < spec.keep[1] && fighter.restLeft > 0.3) want = -1;
    }
    const gait = fighter.runSpeed;
    fighter.runSpeed += clamp(want - gait, -spec.accel * 1.6 * STEP_SECONDS, spec.accel * STEP_SECONDS);
    if (fighter.runSpeed > 0.5) {
      const look = 1.2 + (fighter.runSpeed * fighter.runSpeed) / 2 / (spec.accel * 1.6),
        radius = this.room(fighter, fighter.facing, look);
      if (radius < look - 1e-6) fighter.runSpeed = Math.min(fighter.runSpeed, Math.max(0, radius - 1.0) * 4);
    }
    this.turn(fighter, face, turn * STEP_SECONDS);
    fighter.velocityX = Math.sin(fighter.facing) * fighter.runSpeed;
    fighter.velocityZ = Math.cos(fighter.facing) * fighter.runSpeed;
    fighter.x += fighter.velocityX * STEP_SECONDS;
    fighter.z += fighter.velocityZ * STEP_SECONDS;
    this.settles(fighter, foe);
  }
  settles(fighter, foe) {
    // posture comes back, and a parry pushes him away, as for every giant
    if (fighter.posture > 0 && this.state.fightTime - fighter.postureHitAt > FIGHT_RULES.recoverDelay)
      fighter.posture = Math.max(
        0,
        fighter.posture -
          (fighter.health < (fighter.maxHealth * FIGHT_RULES.hurtBelow) / 100 ? FIGHT_RULES.recoverHurt : FIGHT_RULES.recover) *
            STEP_SECONDS,
      );
    if (fighter.slideLeft > 0) {
      const nearest = Math.min(fighter.slideLeft, 1.6 * STEP_SECONDS);
      fighter.slideLeft -= nearest;
      this.push(fighter, super.toward(fighter, foe) + Math.PI, nearest);
    }
  }

  strikes(fighter, foe, move, step) {
    const x = foe.x - fighter.x,
      z = foe.z - fighter.z,
      sin = Math.sin(fighter.facing),
      cos = Math.cos(fighter.facing),
      right = z * sin - x * cos,
      ahead = x * sin + z * cos;
    if (fighter.move === 'ridedown') {
      const charge = CHARGE_RULES;
      return (
        runs(fighter) &&
        fighter.runSpeed > 3 &&
        ((Math.abs(right) <= charge.side && ahead >= charge.reach[0] && ahead <= charge.reach[1]) ||
          (right >= charge.sword[0] && right <= charge.sword[1] && ahead >= 0 && ahead <= charge.sword[2]))
      );
    }
    return super.strikes(fighter, foe, move, step);
  }
}
registerEnemy('mounted', { name: 'Mounted Knight', Sim: MountedSim, kit: MOUNTED_KIT, wide: 0.75, tall: 1.45, turns: 2.6 });
