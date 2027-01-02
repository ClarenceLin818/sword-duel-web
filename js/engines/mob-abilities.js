// The building blocks for mobs. A new mob takes the ones it needs and gives them numbers and clips, instead of having these rules written
// again:
//   class SumoSim extends withCharges(MobSim) { get kit() { return SUMO_KIT; } }
// MobSim: a big or unusual mob who fights by the bosses' rules (boss.js), but in rounds like a duelist. His combos, waits and favourite
// attacks come from the list of strings in his kit.
// A grab needs no block: whoever has grabs and holds in his kit can do it, see grabs.js. Charges: he runs at somebody and through them.
// Throws: something flies out of his hand, or his staff or bow. Shots: the same with a charged one as well. Blinks: he vanishes and is
// somewhere else.
// Tosses is for the small enemies (small-enemy.js), who have the combo, the block and the parry already: the grab with a throw over the
// shoulder.
// What each block reads from the kit, the spec and the clips is written above it.
import { FIGHT_RULES, STEP_SECONDS, ARENA_FLOORS, COMBO_ATTACKS, WEAPON_STATS, DODGE_MOVES, Sim, heightOf } from '../rules/sim.js';
import { distanceGone } from '../definitions/large-body.js';
import { BossSim, kitOf } from './boss.js';
import { catchPlayer, squeezePlayer } from '../rules/grabs.js';
import { leapt } from './small-enemies/small-enemy.js';

const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));

// spec.basic, spec.dent: every basic hit takes the same from him whatever the weapon, see small-enemy.js; without them the weapons' own
// numbers count.
// spec.flinch: a hit makes him give way this long, unless he is in the middle of an attack that he doesn't break off, see shakes.
// kit.bare: the states in which he can be struck from behind. kit.own: what else his state holds, see boss.js.
// A string can have guarded: how much likelier it is against somebody who is blocking.
// Brawls: how such a mob fights, without the rounds: also for one who is a boss as well, alone or against several, see scoutmaster.js.
export const withMobFighting = Base =>
  class extends Base {
    blow(fighter, move) {
      const blow = super.blow(fighter, move),
        { basic, dent } = this.spec;
      if (fighter.isBoss || !basic) return blow;
      if (move === 'jumpAttack') return leapt(blow, basic);
      return COMBO_ATTACKS.slice(0, 3).includes(move) ? { ...blow, damage: basic, posture: Math.min(blow.posture, dent), near: 0 } : blow;
    }
    // Clarence, 30 Dec 2026: a Tank's tackles and grabs "cannot be interrupted". So from the start of a red attack of his until its last
    // blow, and while he holds somebody, his posture stops just short of breaking, and nobody gets at his back. Only death stops him.
    firm(fighter) {
      const move = this.kit.M[fighter.move];
      return (
        this.spec.type === 'tank' &&
        fighter.state === 'attack' &&
        (!!this.holding(fighter) || (WEAPON_STATS[fighter.weapon].M[fighter.move].red && fighter.stateTime <= move.hits.at(-1).end))
      );
    }
    unbroken(fighter) {
      return this.firm(fighter) || super.unbroken(fighter);
    }
    covered(foe) {
      return this.firm(foe) || super.covered(foe);
    }
    // Unlike the bosses he can be struck from behind. He doesn't turn round before he is over it.
    exposed(foe) {
      return foe.isBoss ? (this.kit.bare || ['free', 'attack']).includes(foe.state) && !this.covered(foe) : super.exposed(foe);
    }
    seize(foe) {
      super.seize(foe);
      if (foe.isBoss) foe.nextMoves = '';
    }
    // May he start this string now, with the player this far away?
    may(string, fighter, foe, distance) {
      return distance >= string.near && distance <= string.far && (!string.wait || this.state.fightTime >= fighter[string.wait]);
    }
    decide(fighter, foe) {
      if (Math.abs(wrap(this.toward(fighter, foe) - fighter.facing)) > 0.5) return; // keeps turning
      const distance = this.span(),
        chosen = this.lot(
          fighter,
          this.kit.strings.filter(string => this.may(string, fighter, foe, distance)),
          string => string.w * (string.id === fighter.lastString ? 0.5 : 1) * (string.guarded && this.guarding(foe) ? string.guarded : 1),
        );
      if (chosen) this.string(fighter, foe, chosen.id);
    }
    shakes() {
      return false;
    } // whether a hit stops the attack he is in
    resolve(i, move) {
      const [, fighter] = this.state.fighters,
        was = fighter.state,
        how = super.resolve(i, move);
      if (
        this.spec.flinch &&
        i === 0 &&
        how === 'hit' &&
        ((was === 'free' && fighter.state === 'free') || (was === 'attack' && fighter.state === 'attack' && this.shakes(fighter)))
      ) {
        fighter.velocityX = fighter.velocityZ = 0;
        fighter.nextMoves = '';
        this.set(fighter, 'recoil', { lockDuration: this.spec.flinch, lockedUntil: this.state.fightTime + this.spec.flinch });
      }
      return how;
    }
  };
// While he winds up, nobody walks or runs in under his weapon: their own way towards him ends where the part that strikes will come past,
// with the steps he still has to take. A dash, a roll or a jump still gets in. The same as SmallEnemySim has for the small ones. Needs
// blows in his kit.
export const withSpacing = Base =>
  class extends Base {
    apart() {
      const [player, mob] = this.state.fighters,
        blow = mob.state === 'attack' && !mob.hasHit && this.kit.blows?.[mob.move];
      if (blow && mob.stateTime <= blow.t && !DODGE_MOVES[player.state] && player.state !== 'dead' && player.airTime < 0) {
        const move = this.kit.M[mob.move],
          distance = this.span() || 0.001,
          x = (player.x - mob.x) / distance,
          z = (player.z - mob.z) / distance,
          over = Math.min(
            blow.reach + Math.max(0, distanceGone(move, blow.t, mob.stepScale) - mob.stepMoved) - distance,
            -(player.velocityX * x + player.velocityZ * z) * STEP_SECONDS,
          );
        if (over > 0) {
          player.x += x * over;
          player.z += z * over;
        }
      }
      super.apart();
    }
  };
export class MobSim extends withMobFighting(BossSim) {
  get goal() {
    return FIGHT_RULES.wins;
  }
  get fixed() {
    return false;
  } // the player chooses the map
  constructor(opts = {}) {
    super({ ...opts, players: 1, pair: false });
  }
  begin(weapons, map = 0) {
    this.helped = false;
    Sim.prototype.begin.call(this, [weapons[0], 0], map);
    this.place(weapons);
  }
  place(weapons) {
    super.place(weapons);
    const [you, mob] = this.state.fighters,
      at = ARENA_FLOORS[this.state.map].spawn;
    you.x = -at;
    mob.x = at;
  }
}

// ---------- the charge ----------
// f.runSpeed: how fast he runs, f.runDistance: how far he has run, f.pastPlayer: how far since he passed the player, or -1. f.thrownSpeed:
// how fast the player still
// flies back from it.
export const CHARGE_FIELDS = { runSpeed: 0, runDistance: 0, pastPlayer: -1, thrownSpeed: 0 }; // for kit.own
// kit.charge: { by, stop: his two moves, the run and the skid. The clip of the first one says in run when he sets off.
//   speed, gain, brake: metres a second, and how quickly he gets there and stops again. steer: radians a second while he is further than
//   blind from the player; nearer than that he goes straight on.
//   side, ahead: how far to either side and in front of his middle somebody is run over. past: how far beyond the player he digs his heels
//   in, and most: the furthest he runs. room: how close to the edge of the floor he runs.
//   throws, slows: how fast whoever is hit flies back, in metres a second, and how quickly that ends. stun: how long they reel, and until
//   when they can't block. after: how fast he still is himself then }
// Its string waits on a field of its own, which starts again with every charge, also with one that follows something else.
export const isCharging = fighter => {
  const kit = kitOf(fighter),
    charge = kit?.charge;
  return !!charge && fighter.state === 'attack' && fighter.move === charge.by && fighter.stateTime >= kit.M[charge.by].run;
};

export const withCharges = Base =>
  class extends Base {
    get rush() {
      const charge = this.kit.charge;
      return this.kit.strings.find(string => string.moves[0] === charge.by);
    }
    covered(foe) {
      return isCharging(foe) || super.covered(foe);
    }
    seize(foe) {
      super.seize(foe);
      if (foe.isBoss) foe.runSpeed = 0;
    }
    breaks(i) {
      super.breaks(i);
      if (i) this.state.fighters[1].runSpeed = 0;
    }
    // Can he go from here to there? A level answers this itself, see bind in level-rules.js.
    path(from, x, z) {
      return this.open(x, z) >= this.kit.charge.room;
    }
    // Is the way to the player free?
    lane(fighter, foe) {
      const steps = Math.ceil(this.span() / 0.5);
      let last = fighter;
      for (let i = 1; i < steps; i++) {
        const x = fighter.x + ((foe.x - fighter.x) * i) / steps,
          z = fighter.z + ((foe.z - fighter.z) * i) / steps;
        if (!this.path(last, x, z)) return false;
        last = { x, z };
      }
      return true;
    }
    may(string, fighter, foe, distance) {
      return super.may(string, fighter, foe, distance) && (string.moves[0] !== this.kit.charge.by || this.lane(fighter, foe));
    }
    begins(fighter, foe, move) {
      super.begins(fighter, foe, move);
      if (move === this.kit.charge.by) {
        fighter.runSpeed = fighter.runDistance = 0;
        fighter.pastPlayer = -1;
        this.waits(fighter, this.rush);
      }
    }
    strikes(fighter, foe, move, hitNo) {
      const charge = this.kit.charge;
      return fighter.move === charge.stop
        ? false
        : fighter.move === charge.by
          ? this.within(fighter, foe, [charge.ahead, charge.side], -0.2)
          : super.strikes(fighter, foe, move, hitNo);
    }
    resolve(i, move) {
      const how = super.resolve(i, move),
        charge = this.kit.charge;
      if (i !== 1 || move !== charge.by) return how;
      const [player, fighter] = this.state.fighters;
      fighter.runSpeed = Math.min(fighter.runSpeed, charge.after);
      if (player.state === 'hit') {
        player.slideLeft = 0;
        [player.hitDuration, player.hitGuardAfter] = charge.stun;
        fighter.thrownSpeed = charge.throws;
      }
      return how;
    }
    during(fighter, move, quick) {
      const charge = this.kit.charge;
      if (fighter.move === charge.by) {
        if (fighter.stateTime >= move.run) this.runs(fighter, this.state.fighters[0]);
        return;
      }
      if (fighter.move === charge.stop) {
        fighter.runSpeed = Math.max(0, fighter.runSpeed - charge.brake * STEP_SECONDS);
        this.trots(fighter);
        return;
      }
      super.during(fighter, move, quick);
    }
    // One step of the run. False: there is something in the way.
    trots(fighter) {
      const x = fighter.x + Math.sin(fighter.facing) * fighter.runSpeed * STEP_SECONDS,
        z = fighter.z + Math.cos(fighter.facing) * fighter.runSpeed * STEP_SECONDS;
      if (!this.path(fighter, x, z)) {
        fighter.runSpeed = 0;
        return false;
      }
      fighter.x = x;
      fighter.z = z;
      fighter.runDistance += fighter.runSpeed * STEP_SECONDS;
      return true;
    }
    runs(fighter, foe) {
      const charge = this.kit.charge,
        to = this.toward(fighter, foe),
        distance = this.span(),
        ahead = distance * Math.cos(to - fighter.facing),
        up = this.state.phase === 'fight' && foe.state !== 'dead';
      if (up && fighter.pastPlayer < 0 && ahead > charge.blind) this.turn(fighter, to, charge.steer * STEP_SECONDS);
      fighter.runSpeed = Math.min(charge.speed, fighter.runSpeed + charge.gain * STEP_SECONDS);
      if (fighter.pastPlayer < 0 && (ahead < 0 || !up || fighter.lastHitIndex >= 0))
        fighter.pastPlayer = fighter.lastHitIndex >= 0 ? charge.past : 0;
      else if (fighter.pastPlayer >= 0) fighter.pastPlayer += fighter.runSpeed * STEP_SECONDS;
      const free = this.trots(fighter);
      if (!free || fighter.pastPlayer >= charge.past || fighter.runDistance >= charge.most) {
        const speed = fighter.runSpeed;
        this.begins(fighter, foe, charge.stop);
        fighter.runSpeed = speed;
        fighter.nextMoves = '';
      }
    }
    apart() {
      const [player, fighter] = this.state.fighters;
      if (!isCharging(fighter)) return super.apart();
      this.keep(player, 0);
      this.keep(fighter, this.edge);
    } // he runs right through people
    giant(fighter, foe, idle) {
      const charge = this.kit.charge;
      if (fighter.thrownSpeed > 0) {
        fighter.thrownSpeed = Math.max(0, fighter.thrownSpeed - charge.slows * STEP_SECONDS);
        if (foe.state === 'hit' || foe.state === 'dead') {
          this.push(foe, fighter.facing, fighter.thrownSpeed * STEP_SECONDS);
          this.keep(foe, 0);
        }
      }
      if (idle && isCharging(fighter)) {
        fighter.stateTime += STEP_SECONDS;
        fighter.clipTime += STEP_SECONDS;
        this.runs(fighter, foe);
        return;
      } // the round is over, but nobody that heavy stops at once
      super.giant(fighter, foe, idle);
      if (idle && fighter.state === 'attack' && fighter.move === charge.stop) this.during(fighter);
    }
  };

// ---------- something that flies ----------
export const FLIGHT_ENDINGS = { flies: 0, ground: 1, struck: 2, parried: 3, edge: 4 };
// f.spearTime: seconds since the last one left his hand, or -1; spearX, spearY, spearZ: where its point was then; spearAngle: which way it
// goes; spearDrop: how much
// it sinks for every metre as far as spearTargetDistance, where the player was;
// spearEndTime: when its flight ended, or -1; spearEnding: how (FLIGHT_ENDINGS); spearAimAhead: how far ahead of the player he aims this
// time.
export const THROW_FIELDS = {
  spearTime: -1,
  spearX: 0,
  spearY: 0,
  spearZ: 0,
  spearAngle: 0,
  spearDrop: 0,
  spearTargetDistance: 0,
  spearEndTime: -1,
  spearEnding: 0,
  spearAimAhead: 0,
}; // for kit.own
// Where its point is this many seconds after it left his hand, and how far that is along its way. flight: as in his kit. fall: how steeply
// it points down.
export const spearPointAt = (thrower, time, flight) => {
  const far = flight.speed * time,
    past = Math.max(0, far - thrower.spearTargetDistance);
  return {
    along: far,
    x: thrower.spearX + Math.sin(thrower.spearAngle) * far,
    y: thrower.spearY - thrower.spearDrop * far - flight.bend * past * past,
    z: thrower.spearZ + Math.cos(thrower.spearAngle) * far,
    fall: Math.atan(thrower.spearDrop + 2 * flight.bend * past),
  };
};

// kit.shot: { move: the attack it leaves his hand in, at out seconds. back: the move that gets him out of reach first; from its chain on he
// throws. from: where his fist is then: to his right, up, ahead.
//   still: this long before it leaves he stops turning. reach: how far in front of that its point starts. near: how far behind its start it
//   can already strike somebody. frail: a hit before it has left stops him. flight }
// flight: { speed: metres a second. size: how far beside its line it still hits, besides the player's own width. high: how high it aims at
// the player. lead, odds: how far ahead of someone running he aims, and how often he does.
//   over: further above somebody's feet than this it flies past them. stays: seconds until it is gone after it ended. drop: how much it
//   sinks for every metre at least. bend: how quickly it dips once it is past the player.
//   edge: how far behind the edge of the floor it stops. through: the share of its damage that still reaches whoever blocks it; a parry
//   lets nothing through }
// A thrown thing is gone: nobody can pick it up, and he always has another. A mob with an ordinary and a charged one uses Shots below.
export const withThrows = Base =>
  class extends Base {
    get shot() {
      return this.kit.shot;
    }
    blow(fighter, move) {
      return super.blow(fighter, fighter.isBoss && move === 'throw' ? this.shot.move : move);
    }
    shakes(fighter) {
      const shot = this.shot;
      return (!!shot.frail && fighter.move === shot.move && fighter.stateTime < shot.out - 1e-6) || super.shakes(fighter);
    }
    begins(fighter, foe, move) {
      super.begins(fighter, foe, move);
      if (move === this.shot.move) this.aim(fighter, this.shot.flight);
    }
    aim(fighter, flight) {
      fighter.spearAimAhead = this.random(fighter) < flight.odds ? flight.lead : 0;
    }
    // Until it leaves his hand he turns to where he means to throw it.
    during(fighter, drawn, quick) {
      const { move, back, out, flight: flight, from, reach, still = 0 } = this.shot;
      if (fighter.move === back && fighter.stateTime >= drawn.chain) return this.begins(fighter, this.state.fighters[0], move);
      if (fighter.move !== move) return super.during(fighter, drawn, quick);
      if (fighter.stateTime > out + STEP_SECONDS) return;
      const foe = this.state.fighters[0],
        late = fighter.spearAimAhead * (Math.max(0, out - fighter.stateTime) + this.span() / flight.speed),
        x = foe.x + foe.velocityX * late,
        z = foe.z + foe.velocityZ * late,
        sin = Math.sin(fighter.facing),
        cos = Math.cos(fighter.facing),
        distance = Math.hypot(x - fighter.x, z - fighter.z);
      if (fighter.stateTime <= out - still + 1e-6)
        this.turn(
          fighter,
          Math.atan2(x - fighter.x, z - fighter.z) + Math.asin(Math.min(0.5, from[0] / Math.max(1, distance))),
          this.spec.aim * quick * STEP_SECONDS,
        ); // from[0]: his fist is to the right of his middle
      if (!this.passes(fighter, out, quick)) return;
      const handX = fighter.x + from[2] * sin - from[0] * cos,
        handZ = fighter.z + from[2] * cos + from[0] * sin,
        far = Math.max(2.5, (foe.x - handX) * sin + (foe.z - handZ) * cos) - reach,
        up = this.floor(fighter.x, fighter.z),
        y = up + from[1],
        under = this.floor(foe.x, foe.z) - up; // the point is already an arm's and a spear's length in front of him
      Object.assign(fighter, {
        spearTime: 0,
        spearX: handX + sin * reach,
        spearY: y,
        spearZ: handZ + cos * reach,
        spearAngle: fighter.facing,
        spearDrop: Math.max(flight.drop, (from[1] - flight.high) / Math.max(1.5, far)) - under / Math.max(1.5, far),
        spearTargetDistance: Math.max(1.5, far),
        spearEndTime: -1,
        spearEnding: FLIGHT_ENDINGS.flies,
        flyX: handX,
        flyZ: handZ,
      });
      this.emit('spear', 1);
    }
    lands(fighter) {
      return fighter.isBoss && fighter.state === 'attack' && [this.shot.move, this.shot.back].includes(fighter.move)
        ? false
        : super.lands(fighter);
    } // his hand doesn't hurt, what he throws does
    // A level with hills brings its own floor and its own things in the way (canyon.js), and several players whom it can strike.
    floor() {
      return 0;
    }
    stops(from, to) {
      return this.open(to.x, to.z) <= -this.shot.flight.edge;
    }
    fly(i) {
      if (i !== 1) return super.fly(i);
      const point = this.glide();
      if (point && !this.pierces(point)) this.comes(point);
    }
    // One step of its flight: where its point is now and was before, or nothing while none is flying.
    glide() {
      const fighter = this.state.fighters[1],
        flight = this.shot.flight;
      if (fighter.spearTime < 0) return null;
      fighter.spearTime += STEP_SECONDS;
      if (fighter.spearEndTime >= 0) {
        if (fighter.spearTime - fighter.spearEndTime > flight.stays) fighter.spearTime = -1;
        return null;
      }
      const now = spearPointAt(fighter, fighter.spearTime, flight);
      return { now, was: fighter.spearTime <= STEP_SECONDS + 1e-6 ? -this.shot.near : now.along - flight.speed * STEP_SECONDS };
    }
    // Where it is now, or where it ended.
    get point() {
      const fighter = this.state.fighters[1];
      return spearPointAt(fighter, fighter.spearEndTime >= 0 ? fighter.spearEndTime : fighter.spearTime, this.shot.flight);
    }
    ended(how) {
      const fighter = this.state.fighters[1];
      fighter.spearEndTime = fighter.spearTime;
      fighter.spearEnding = how;
    }
    // Does it strike the player in this step?
    pierces({ now, was }) {
      const flight = this.shot.flight,
        [foe, fighter] = this.state.fighters,
        sin = Math.sin(fighter.spearAngle),
        cos = Math.cos(fighter.spearAngle),
        offX = foe.x - fighter.spearX,
        offZ = foe.z - fighter.spearZ,
        along = offX * sin + offZ * cos,
        side = offX * cos - offZ * sin,
        feet = this.floor(foe.x, foe.z);
      if (
        this.state.phase !== 'fight' ||
        foe.state === 'dead' ||
        this.immune(foe) ||
        Math.hypot(along - Math.max(was, Math.min(now.along, along)), side) > flight.size + FIGHT_RULES.radius
      )
        return false;
      if (feet + heightOf(foe) >= now.y + flight.size || now.y > feet + flight.over || this.slips(foe)) return false;
      this.ended(this.resolve(1, 'throw') === 'parry' ? FLIGHT_ENDINGS.parried : FLIGHT_ENDINGS.struck);
      return true;
    }
    // Does it come down, or strike something?
    comes({ now, was }) {
      if (now.y <= this.floor(now.x, now.z)) this.ended(FLIGHT_ENDINGS.ground);
      else if (this.stops(spearPointAt(this.state.fighters[1], Math.max(0, was) / this.shot.flight.speed, this.shot.flight), now))
        this.ended(FLIGHT_ENDINGS.edge);
      else return;
      this.emit('stuck', 1);
    }
    // What he throws strikes by the rules for thrown weapons, but it is told as his own move, also in the levels (level-rules.js), and not
    // as a player's throw.
    named(data) {
      return this.flung && data?.move === 'throw' ? { ...data, move: this.shot.move } : data;
    }
    emit(kind, by, data) {
      super.emit(kind, by, this.named(data));
    }
    // One that flashes red goes through every guard.
    guarding(fighter) {
      return !(this.flung && this.kit.unparryable.includes(this.shot.move)) && super.guarding(fighter);
    }
    resolve(i, move) {
      let how;
      this.flung = i === 1 && move === 'throw';
      try {
        how = super.resolve(i, move);
      } finally {
        this.flung = false;
      }
      const through = this.shot.flight.through;
      if (!through || i !== 1 || move !== 'throw' || how !== 'block' || this.opts.endless) return how;
      const player = this.state.fighters[0],
        damage = Math.round(this.blow(this.state.fighters[1], move).damage * through);
      if (!damage) return how; // in God mode it does none
      player.health = Math.max(0, player.health - damage);
      player.sinceHit = 0;
      player.hurtBy = 'shot';
      this.emit('burn', 0, { move: this.shot.move, damage });
      if (player.health <= 0) {
        player.slideLeft = 0;
        this.set(player, 'dead', { blockHeld: false });
      }
      return how;
    }
  };
// Shots: he has two kinds of them, an ordinary and a charged one: the Archer and the Troll. kit.shots: both, each like kit.shot above.
// kit.own needs { ...FLYING, spBig:0 }.
// f.spearIsCharged: whether the one in the air, or the last one, is a charged one. While he draws the next one that doesn't change yet.
export const withShots = Base =>
  class extends withThrows(Base) {
    get shot() {
      const fighter = this.state.fighters[1],
        shots = this.kit.shots;
      return shots[this.draws ? +(fighter.move === shots[1].move) : fighter.spearIsCharged || 0];
    }
    drawing(action) {
      this.draws = true;
      try {
        return action();
      } finally {
        this.draws = false;
      }
    }
    begins(fighter, foe, move) {
      this.drawing(() => super.begins(fighter, foe, move));
      const shot = this.kit.shots.find(shot => shot.move === move);
      if (shot) this.aim(fighter, shot.flight);
    }
    during(fighter, move, quick) {
      const was = fighter.spearTime;
      this.drawing(() => super.during(fighter, move, quick));
      if (fighter.spearTime === 0 && was !== 0) fighter.spearIsCharged = +(fighter.move === this.kit.shots[1].move);
    }
    lands(fighter) {
      return fighter.isBoss && fighter.state === 'attack' && this.kit.M[fighter.move].hits[0].by === 'none' ? false : super.lands(fighter);
    }
    shakes(fighter) {
      return (
        this.kit.shots.some(shot => shot.frail && shot.move === fighter.move && fighter.stateTime < shot.out - 1e-6) ||
        super.shakes(fighter)
      );
    }
  };

// ---------- the teleport ----------
// f.nextTeleportAt: not sooner than this. f.teleportX, f.teleportZ: where it takes him.
export const TELEPORT_FIELDS = { nextTeleportAt: 0, teleportX: 0, teleportZ: 0 }; // for kit.own
// kit.blink: { by: his move. out, moves, back: when he is gone, when he moves, and when he is there again }
// spec.blink: { close: a player nearer than this, from middle to middle, sets it off. wait: seconds until he can do it again. first: not
// sooner in a fight.
//   from, to: how far from the player he wants to end up. far: how far away he can get in one go. room: how much free floor there has to be
//   round the place. tries: how many places he looks at }
// Is he nowhere at the moment? Nothing can touch him then.
export const hasVanished = (fighter, time = fighter.stateTime) => {
  const blink = kitOf(fighter)?.blink;
  return !!blink && fighter.state === 'attack' && fighter.move === blink.by && time >= blink.out - 1e-6 && time < blink.back - 1e-6;
};

export const withTeleport = Base =>
  class extends Base {
    // In a level this can be a list of { x, z }, the only places he may go to. Without one he looks for free floor.
    spots = null;
    place(weapons) {
      super.place(weapons);
      const fighter = this.state.fighters[1];
      fighter.nextTeleportAt = this.spec.blink.first;
      fighter.teleportX = fighter.x;
      fighter.teleportZ = fighter.z;
    }
    immune(fighter) {
      return (!!fighter.isBoss && hasVanished(fighter)) || super.immune(fighter);
    }
    covered(foe) {
      return hasVanished(foe) || super.covered(foe);
    }
    dodged(fighter, move) {
      return (!fighter.isBoss && hasVanished(this.state.fighters[1])) || super.dodged(fighter, move);
    }
    lands(fighter) {
      return fighter.isBoss && fighter.state === 'attack' && fighter.move === this.kit.blink.by ? false : super.lands(fighter);
    }
    // Is there enough level floor round this place to stand on? A level can bring its own answer (as it does with floor and stops, see
    // canyon.js), for example to keep him on a roof.
    floor() {
      return 0;
    }
    fits(x, z) {
      const y = this.floor(x, z),
        room = this.spec.blink.room;
      for (let i = 0; i < 9; i++) {
        const angle = (i * Math.PI) / 4,
          reach = i < 8 ? room : 0,
          besideX = x + Math.sin(angle) * reach,
          besideZ = z + Math.cos(angle) * reach;
        if (this.open(besideX, besideZ) <= 0 || Math.abs(this.floor(besideX, besideZ) - y) > 0.3) return false;
      }
      return true;
    }
    // Where he goes: the first place he thinks of that is far enough from every player, or else the furthest of them all. Nothing if there
    // is none.
    refuge(fighter) {
      const blink = this.spec.blink,
        near = (x, z) =>
          Math.min(...this.team.filter(player => player.state !== 'dead').map(player => Math.hypot(player.x - x, player.z - z)), 99);
      let best = null,
        most = Math.max(4, this.span() + 1);
      const own = this.spots;
      if (own?.length) {
        const far = own
            .map(spot => ({ ...spot, d: near(spot.x, spot.z) }))
            .filter(spot => Math.hypot(spot.x - fighter.x, spot.z - fighter.z) > 2)
            .sort((one, other) => other.d - one.d),
          good = far.filter(spot => spot.d >= blink.from),
          chosen = good.length ? good[Math.min(good.length - 1, (this.random(fighter) * good.length) | 0)] : far[0];
        return chosen && chosen.d > this.span() + 1 ? [chosen.x, chosen.z] : null;
      }
      for (let i = 0; i < blink.tries; i++) {
        const angle = this.random(fighter) * 2 * Math.PI,
          range = blink.far * Math.sqrt(this.random(fighter)),
          x = fighter.x + Math.sin(angle) * range,
          z = fighter.z + Math.cos(angle) * range;
        if (!this.fits(x, z)) continue;
        const distance = near(x, z);
        if (distance >= blink.from && distance <= blink.to) return [x, z];
        if (distance > most && distance <= blink.to) {
          most = distance;
          best = [x, z];
        }
      }
      return best;
    }
    giant(fighter, foe, idle) {
      const blink = this.spec.blink,
        by = this.kit.blink.by;
      if (
        !idle &&
        fighter.state === 'free' &&
        this.state.fightTime >= fighter.nextTeleportAt &&
        foe.state !== 'dead' &&
        this.span() < blink.close
      ) {
        const to = this.refuge(fighter);
        fighter.nextTeleportAt = this.state.fightTime + (to ? blink.wait : 1);
        if (to) {
          [fighter.teleportX, fighter.teleportZ] = to;
          fighter.nextMoves = '';
          fighter.lastString = by;
          this.begins(fighter, foe, by);
        }
      }
      super.giant(fighter, foe, idle);
    }
    during(fighter, move, quick) {
      const blink = this.kit.blink;
      if (fighter.move === blink.by && this.passes(fighter, blink.moves, quick)) {
        fighter.x = fighter.teleportX;
        fighter.z = fighter.teleportZ;
        if (fighter.lastX !== undefined) {
          fighter.lastX = fighter.x;
          fighter.lastZ = fighter.z;
        }
        fighter.velocityX = fighter.velocityZ = 0;
        fighter.slideLeft = 0;
        fighter.facing = this.toward(fighter, this.state.fighters[0]);
      } // lastX, lastZ: where he stood last in a level, see keep in level-rules.js
      super.during(fighter, move, quick);
    }
  };

// ---------- for Scout-like mobs: a grab that ends in a throw over the shoulder ----------
// Someone he has caught is in the state 'held' until they stand again. On him, nextGrabAt: when he may grab next. isHolding: he has
// someone.
// caughtDistance: how far away they were. throwAngle: the direction in which they are thrown.
// spec.grab: { near: from how far away he goes for it. reach: how far in front of him his hand catches someone, between the two middles.
// damage: of the throw. first, wait: seconds into a round before the first one, and between two.
//   often: how many of his attacks turn into it once he may. guarded: the same against someone who is blocking, because that is what it's
//   for.
//   tossed(t, caught), turned(t): how far along and beside the way they are, and how far round he has turned. near2, lies, up: until when
//   the throw can't hurt yet, when they lie, and when they stand again. down: where the clip of the dead one goes on }
// registerWeaponOf in small-enemy.js gives him the two moves, grab and hold.
export const withTosses = Base =>
  class extends Base {
    lineup(weapons) {
      const fighters = super.lineup(weapons);
      Object.assign(fighters[1], { nextGrabAt: this.spec.grab.first, isHolding: false, caughtDistance: 1, throwAngle: 0, grabSeed: 0 });
      return fighters;
    }
    // What his first blow would be, he sometimes turns into the grab.
    strike(fighter, aim, ang) {
      const what = super.strike(fighter, aim, ang);
      return fighter.enemyKind && what === 'slash1' && this.wants(fighter, this.state.fighters[0]) ? 'grab' : what;
    }
    wants(fighter, foe) {
      const grab = this.spec.grab;
      if (
        this.state.fightTime < fighter.riposteUntil ||
        this.dist() > grab.near ||
        !['free', 'attack'].includes(foe.state) ||
        this.immune(foe)
      )
        return false;
      if (this.state.fightTime < fighter.nextGrabAt) return false;
      fighter.grabSeed = Math.imul((fighter.grabSeed + Math.round(this.state.fightTime * 120)) | 1, 0x9e3779b1) >>> 0;
      return ((fighter.grabSeed ^ (fighter.grabSeed >>> 15)) >>> 0) % 1000 < 1000 * (this.guarding(foe) ? grab.guarded : grab.often);
    }
    start(fighter, move) {
      super.start(fighter, move);
      if (fighter.enemyKind && move === 'grab') {
        fighter.nextGrabAt = this.state.fightTime + this.spec.grab.wait;
        fighter.mayCharge = false;
      }
    }
    // Nobody stabs him in the back or stops him while he has someone in his hands.
    exposed(foe) {
      return !(foe.enemyKind && foe.move === 'hold') && super.exposed(foe);
    }
    steady(fighter) {
      return (!!fighter.enemyKind && fighter.state === 'attack' && fighter.move === 'hold') || super.steady(fighter);
    }
    resolve(i, move) {
      if (i !== 1 || (move !== 'grab' && move !== 'hold')) return super.resolve(i, move);
      const [player, fighter] = this.state.fighters;
      fighter.hasHit = true;
      if (move === 'grab') {
        fighter.throwAngle = this.toward(player, fighter);
        catchPlayer(this, player, fighter, move);
        this.start(fighter, 'hold');
        fighter.homing = false;
        fighter.isHolding = true;
        return 'grab';
      }
      if (player.state !== 'held') return '';
      this.emit('drop', 0, { move });
      squeezePlayer(this, player, move, { damage: this.blow(fighter, move).damage, pause: FIGHT_RULES.hitPause });
      /* the last event, for God mode (level-rules.js), in which he throws them too, but without any damage */ if (player.health <= 0) {
        fighter.isHolding = false;
        this.set(player, 'dead', { blockHeld: false });
        player.stateTime = this.spec.grab.down;
      }
      return this.infects(1, move, 'hit');
    }
    advance(fighter, foe, i, idle) {
      super.advance(fighter, foe, i, idle);
      if (fighter.enemyKind && fighter.isHolding) this.carries(fighter, foe);
    }
    // Whoever he throws goes where his clip says, and is on their feet again before he can strike.
    carries(fighter, player) {
      if (player.state !== 'held') {
        fighter.isHolding = false;
        return;
      }
      const grab = this.spec.grab,
        on = fighter.state === 'attack' && fighter.move === 'hold';
      if (!on || fighter.stateTime >= grab.up - 1e-6) {
        fighter.isHolding = false;
        player.blockHeld = false;
        player.facing = this.toward(player, fighter);
        if (on) this.set(player, 'free', { attackPressedAt: -9 });
        else
          this.set(player, 'hit', {
            hitDuration: FIGHT_RULES.heavy[0],
            hitGuardAfter: FIGHT_RULES.heavy[1],
            hitClip: 'hitH',
            attackPressedAt: -9,
          });
        return;
      }
      // in a level one swing hits each player once, and the throw is a blow of its own after the grab
      if (fighter.hitFighters && fighter.stateTime < grab.near2) fighter.hitFighters = 0;
      fighter.facing = fighter.throwAngle + Math.PI * (1 - grab.turned(fighter.stateTime));
      const { along, aside } = grab.tossed(fighter.stateTime, fighter.caughtDistance),
        sin = Math.sin(fighter.throwAngle),
        cos = Math.cos(fighter.throwAngle);
      player.x = fighter.x + sin * along + cos * aside;
      player.z = fighter.z + cos * along - sin * aside;
      player.velocityX = player.velocityZ = 0;
      player.facing = fighter.throwAngle + Math.PI * Math.min(1, Math.max(0, (fighter.stateTime - grab.lies - 0.15) / 0.4));
      this.keep(player, 0);
    }
    separate() {
      if (!this.state.fighters[1].isHolding) return super.separate();
      for (const fighter of this.state.fighters) this.keep(fighter, 0);
    }
  };
