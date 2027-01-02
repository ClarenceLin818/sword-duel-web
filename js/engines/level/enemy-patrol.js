// How the enemies of a level walk when they fight nobody, how they give up and go home, and how everybody keeps apart.
import { LEVEL_ENGINE_RULES } from './level-numbers.js';
import { STEP_SECONDS, FIGHT_RULES } from '../../rules/sim.js';
import { wrap, far, holds } from './level-distances.js';

export const withPatrol = (Base, { TOP, kindOf, feet, at }) =>
  class extends Base {
    // Has the player got to another level, where he can't follow? Then he goes round, if there is a way with one bend, and otherwise gives
    // up. True if that is all he does in this step.
    // cut: he is cut off from the player. unreachablePlayer: the player he gave up like this, or -1: until they are within reach again he
    // doesn't go
    // after them for seeing them.
    parted(mobNo) {
      const state = this.state,
        mob = state.fighters[mobNo + 1],
        player = this.p,
        cut = LEVEL_ENGINE_RULES.cut;
      if (
        mob.mood !== 'after' ||
        mob.state !== 'free' ||
        mobNo === TOP ||
        (kindOf(mobNo).throws && this.shares(mob, player)) ||
        state.phase !== 'fight'
      ) {
        mob.pathBlocked = false;
        return false;
      }
      if (!player.overLedges && (state.tick + mobNo) % cut.every === 0) {
        const was = mob.pathBlocked;
        mob.pathBlocked = Math.abs(feet(player) - feet(mob)) > cut.over && !this.path(mob, player.x, player.z, feet(player));
        if (mob.pathBlocked && !was) this.sets(mob);
      }
      if (!mob.pathBlocked) return false;
      const to = this.goes(mob, player.x, player.z);
      if (!to) {
        mob.pathBlocked = false;
        mob.unreachablePlayer = this.me;
        mob.mood = 'back';
        this.sets(mob);
        mob.watchedPlayer = this.follows(mob, this.me) ? this.me : -1;
        return true;
      }
      mob.stateTime += STEP_SECONDS;
      mob.clipTime += STEP_SECONDS;
      mob.blockHeld = false;
      const angle = Math.atan2(to[0] - mob.x, to[1] - mob.z),
        most = 5 * STEP_SECONDS;
      mob.facing += Math.max(-most, Math.min(most, wrap(angle - mob.facing)));
      const run = this.legs(mob, cut.run),
        changeX = Math.sin(angle) * run - mob.velocityX,
        changeZ = Math.cos(angle) * run - mob.velocityZ,
        gap = Math.hypot(changeX, changeZ),
        share = gap ? Math.min(1, (12 * STEP_SECONDS) / gap) : 0;
      mob.velocityX += changeX * share;
      mob.velocityZ += changeZ * share;
      mob.x += mob.velocityX * STEP_SECONDS;
      mob.z += mob.velocityZ * STEP_SECONDS;
      this.keep(mob);
      return true;
    }
    // Shoulder to shoulder with another one, he goes round the player to an open side, so that they end up all round him.
    spread(mob, orders) {
      const player = this.p,
        distance = far(player, mob);
      if (orders.attack || orders.block || orders.dash || orders.sprint || mob.state !== 'free' || distance > 4) return;
      const mine = Math.atan2(mob.x - player.x, mob.z - player.z);
      let push = 0;
      for (const mobNo of this.close) {
        const other = this.state.fighters[mobNo + 1];
        if (
          other === mob ||
          other.huntedPlayer !== mob.huntedPlayer ||
          other.mood !== 'after' ||
          other.state === 'dead' ||
          far(player, other) > 4
        )
          continue;
        const gap = wrap(mine - Math.atan2(other.x - player.x, other.z - player.z));
        if (Math.abs(gap) < 1.25) push += (gap < 0 ? -1 : 1) * (1.25 - Math.abs(gap));
      }
      if (Math.abs(push) > 0.12) orders.side = Math.sign(push) * Math.min(0.6, 0.25 + Math.abs(push) * 0.4);
    }
    legs(mob, speed) {
      return Math.min(speed, this.J[this.state.fighters.indexOf(mob) - 1]?.strides?.(mob) ?? speed);
    } // a mob who never runs doesn't run here either
    stroll(mob, place) {
      mob.stateTime += STEP_SECONDS;
      mob.clipTime += STEP_SECONDS;
      mob.blockHeld = false;
      let to = null,
        speed = 0,
        faces = null;
      const ears = LEVEL_ENGINE_RULES.ears,
        shocked = mob.startledTime >= 0,
        hears = !shocked && mob.heardTime >= 0,
        away = mob.mood === 'back' && mob.watchedPlayer >= 0;
      if (hears) mob.heardTime += STEP_SECONDS;
      if (shocked)
        faces = this.toward(mob, this.state.fighters[mob.spottedPlayer]); // he stands and stares at the player
      else if (hears) {
      } // he stands still and listens
      else if (mob.mood === 'alert') [to, speed, faces] = this.inquire(mob);
      else if (mob.mood === 'back') {
        to = mob.homePlace;
        speed = away ? LEVEL_ENGINE_RULES.parts.pace : LEVEL_ENGINE_RULES.home;
        if (away) faces = this.toward(mob, this.state.fighters[mob.watchedPlayer]);
        if (Math.hypot(to[0] - mob.x, to[1] - mob.z) < 0.2) {
          if (!away) mob.mood = 'home';
          mob.health = mob.maxHealth;
          mob.posture = 0;
          mob.patrolPoint = 1;
          mob.patrolRestLeft = 0.4;
          to = null;
        } else if (!(to = this.goes(mob, ...mob.homePlace))) {
          mob.detourCount = 0;
          to = mob.homePlace;
        }
      } else if (place.patrol) {
        to = at(...place.patrol[mob.patrolPoint > 0 ? 1 : 0]);
        speed = LEVEL_ENGINE_RULES.walk;
        if (mob.patrolRestLeft > 0) {
          mob.patrolRestLeft -= STEP_SECONDS;
          to = null;
        } else if (Math.hypot(to[0] - mob.x, to[1] - mob.z) < 0.15) {
          mob.patrolPoint = -mob.patrolPoint;
          mob.patrolRestLeft = 0.7;
          to = null;
        }
      }
      const want = hears
          ? mob.heardTime < ears.wait
            ? mob.facing
            : Math.atan2(mob.heardX - mob.x, mob.heardZ - mob.z)
          : to && !away
            ? Math.atan2(to[0] - mob.x, to[1] - mob.z)
            : faces !== null
              ? faces
              : place.patrol
                ? mob.facing
                : mob.lookAngle,
        off = wrap(want - mob.facing),
        step = Math.min(kindOf(this.state.fighters.indexOf(mob) - 1).turns || 9, hears ? ears.turn : 5) * STEP_SECONDS;
      if (hears && mob.heardTime >= ears.wait && Math.abs(off) < 0.1 && (mob.lookTime += STEP_SECONDS) >= ears.looks) {
        mob.heardTime = -1;
        mob.lookTime = 0;
      }
      mob.facing += Math.max(-step, Math.min(step, off));
      if (!to || (!away && Math.abs(off) > 0.6)) speed = 0;
      speed = this.legs(mob, speed);
      const goes = away && to ? Math.atan2(to[0] - mob.x, to[1] - mob.z) : mob.facing,
        changeX = Math.sin(goes) * speed - mob.velocityX,
        changeZ = Math.cos(goes) * speed - mob.velocityZ,
        gap = Math.hypot(changeX, changeZ),
        share = gap ? Math.min(1, (12 * STEP_SECONDS) / gap) : 0;
      mob.velocityX += changeX * share;
      mob.velocityZ += changeZ * share;
      mob.x += mob.velocityX * STEP_SECONDS;
      mob.z += mob.velocityZ * STEP_SECONDS;
      this.keep(mob);
    }
    // The player and a mob are in each other's way as in a duel. Mobs ease each other apart, and so do friends, but a dash, roll or jump
    // goes past a friend.
    crowd() {
      const state = this.state,
        up = this.close.filter(mobNo => state.fighters[mobNo + 1].state !== 'dead'),
        players = this.crew.filter(i => !this.rides(state.fighters[i]));
      for (const i of players) {
        this.be(i);
        const player = state.fighters[i];
        for (const mobNo of up)
          if (
            far(player, state.fighters[mobNo + 1]) < 4 &&
            this.shares(player, state.fighters[mobNo + 1]) &&
            this.level(player, state.fighters[mobNo + 1]) &&
            (player.state !== 'held' || (holds(state.fighters[mobNo + 1]) && player.lastHitBy === mobNo + 1))
          )
            this.J[mobNo].separate();
      }
      const still = players
        .map(i => state.fighters[i])
        .filter(player => !['dead', 'held', 'dash', 'roll'].includes(player.state) && player.airTime < 0);
      still.forEach((one, index) => {
        for (const other of still.slice(index + 1))
          if (this.shares(one, other)) this.ease(one, other, 2 * FIGHT_RULES.radius, LEVEL_ENGINE_RULES.ease, this.yields(one, other, 0.5));
      });
      for (const oneNo of up)
        for (const otherNo of up)
          if (otherNo > oneNo && this.shares(state.fighters[oneNo + 1], state.fighters[otherNo + 1]))
            this.ease(
              state.fighters[oneNo + 1],
              state.fighters[otherNo + 1],
              (kindOf(oneNo).wide || FIGHT_RULES.radius) + (kindOf(otherNo).wide || FIGHT_RULES.radius),
              3,
              0.5,
            );
      for (const i of players) this.keep(state.fighters[i]);
      for (const mobNo of up) this.keep(state.fighters[mobNo + 1]);
    }
    // Moves two apart who stand nearer than this, at most so fast. k: how much of it falls to the first one.
    ease(one, other, room, fast, share) {
      const distance = far(one, other),
        over = Math.min(room - distance, fast * STEP_SECONDS);
      if (over <= 0) return;
      const alongX = distance > 0.001 ? (other.x - one.x) / distance : 0,
        alongZ = distance > 0.001 ? (other.z - one.z) / distance : 1;
      one.x -= alongX * over * share;
      one.z -= alongZ * over * share;
      other.x += alongX * over * (1 - share);
      other.z += alongZ * over * (1 - share);
      this.keep(one);
      this.keep(other);
    }
  };
