// What the enemies of a level see and hear. Each notices the players by himself and tells nobody. The numbers are in senses.js.
import { LEVEL_ENGINE_RULES } from './level-numbers.js';
import { STEP_SECONDS, JUMP } from '../../rules/sim.js';
import { far, wrap, holds } from './level-distances.js';
import { startAttackTimers } from '../boss.js';

export const withSenses = (Base, { stand, feet, reaches, kindOf, MOBS, HEATS, TOP }) =>
  class extends Base {
    // Something between the player and this mob: by is 0 for the player and 1 for him, as in a duel. Here everyone has their own number,
    // and vs is the other one.
    tell(mobNo, kind, by, data) {
      const me = this.me,
        event = { kind, by, tick: this.state.tick, ...data },
        his = otherNo => this.state.fighters[otherNo + 1].huntedPlayer === me;
      if (by || his(mobNo) || !this.after(mobNo + 1)) this.J[mobNo].events.push(event);
      this.events.push({ ...event, by: by ? mobNo + 1 : me, vs: by ? me : mobNo + 1 });
      // Everyone in front of the player who is after him sees what he does.
      const player = this.p;
      if (!by && ['swing', 'charge', 'jump', 'roll', 'dash'].includes(kind))
        for (const otherNo of this.close)
          if (otherNo !== mobNo && this.after(otherNo + 1) && his(otherNo)) {
            const mob = this.state.fighters[otherNo + 1];
            if (far(player, mob) < 4.5 && Math.cos(this.toward(player, mob) - player.facing) > 0.3)
              this.J[otherNo].events.push({ ...event });
          }
    }
    // Does this mob see this player? A hit wakes him too, wherever it comes from.
    spots(mob, player = this.p) {
      return this.views(mob, player);
    }
    // Does he see this player, or a body, of which he has to see one of these parts?
    views(mob, player, parts) {
      const distance = far(player, mob);
      if (distance > LEVEL_ENGINE_RULES.sees || Math.abs(wrap(this.toward(mob, player) - mob.facing)) > LEVEL_ENGINE_RULES.cone)
        return false;
      const mobGround = stand(mob),
        playerFeet = feet(player);
      if (Math.abs(mobGround - playerFeet) >= LEVEL_ENGINE_RULES.high) return false;
      return reaches(mob, LEVEL_ENGINE_RULES.eyes * (kindOf(this.state.fighters.indexOf(mob) - 1).tall || 1), player, this.shut, parts);
    }
    // Can a mob be after this player at all now? Not while they fly, or get up after the landing.
    fair(i) {
      const player = this.state.fighters[i];
      return player.state !== 'dead' && player.state !== 'rise' && !this.rides(player) && !player.hasLeft;
    }
    wake(mobNo, i = this.me) {
      const state = this.state,
        mob = state.fighters[mobNo + 1],
        bot = this.B[mobNo];
      if (mob.mood === 'after' || mob.state === 'dead' || !this.hostile(i, mobNo + 1)) return;
      mob.mood = 'after';
      mob.unreachablePlayer = -1;
      mob.pathBlocked = false;
      mob.heardTime = mob.startledTime = -1;
      mob.alertTask = 0;
      mob.followedAlly = mob.watchedAlly = 0;
      mob.watchedPlayer = -1;
      this.sets(mob);
      mob.huntedPlayer = i;
      mob.nextPlayer = -1;
      mob.huntingSince = state.fightTime;
      mob.staysUntil = state.fightTime + LEVEL_ENGINE_RULES.threat.first;
      mob.choosesAgainAt = 0;
      if (mob.isBoss) mob.pickRepeats = 0;
      this.events.push({ kind: 'notice', by: mobNo + 1, vs: i, tick: state.tick });
      if (bot) {
        bot.reset();
        bot.next = null;
        bot.readyAt = state.fightTime + 0.2 + 0.6 * bot.rnd();
      } else {
        mob.restLeft = this.J[mobNo].spec.first;
        mob.nextLeapAt = state.fightTime + 3;
        mob.nextSpinAt = state.fightTime;
        startAttackTimers(this.J[mobNo].kit, mob, state.fightTime);
      }
    }
    watch() {
      const state = this.state,
        on = state.phase === 'fight',
        all = on ? this.crew.filter(i => this.fair(i)) : [];
      MOBS.forEach((_, mobNo) => {
        const mob = state.fighters[mobNo + 1],
          up = mob.side ? all : [];
        if (mob.state === 'dead') return; // whoever is on the players' side goes after none of them
        if (this.many)
          for (const field of HEATS) if (mob[field]) mob[field] = mob[field] < 0.001 ? 0 : mob[field] * LEVEL_ENGINE_RULES.threat.cools;
        if (mobNo === TOP) return this.guard(mob, up);
        if (mob.mood === 'after') {
          if (up.includes(mob.huntedPlayer) && this.within(mob, state.fighters[mob.huntedPlayer])) {
            if (this.many && kindOf(mobNo).bot) this.weighs(mobNo, up);
            return;
          }
          if (holds(mob)) return;
          const to = this.many ? this.sights(mob, up) : -1;
          if (to < 0) {
            mob.mood = 'back';
            this.sets(mob);
            mob.watchedPlayer = this.follows(mob, mob.huntedPlayer) ? mob.huntedPlayer : -1;
          } else if (mob.state === 'free') this.turnTo(mobNo, to);
          return;
        }
        if (
          mob.watchedPlayer >= 0 &&
          (!up.includes(mob.watchedPlayer) ||
            ((state.tick + mobNo) % LEVEL_ENGINE_RULES.alarm.every === 0 && !this.follows(mob, mob.watchedPlayer)))
        )
          mob.watchedPlayer = -1;
        if (mob.startledTime >= 0) {
          if (!(mob.pauseLeft > 0)) mob.startledTime += STEP_SECONDS;
          if (mob.startledTime < LEVEL_ENGINE_RULES.startle - 1e-6) return;
          mob.startledTime = -1;
          if (up.includes(mob.spottedPlayer) && this.within(mob, state.fighters[mob.spottedPlayer]))
            return this.wake(mobNo, mob.spottedPlayer);
        }
        const to = this.sights(mob, up);
        if (to >= 0) {
          if (mob.mood === 'alert' || mob.watchedPlayer >= 0 || mob.heardTime >= 0 || mob.state !== 'free') return this.wake(mobNo, to);
          mob.startledTime = 0;
          mob.spottedPlayer = to;
          this.events.push({ kind: 'spot', by: mobNo + 1, vs: to, tick: state.tick });
          return;
        }
        this.listen(mobNo, mob.watchedPlayer < 0 ? up : up.filter(i => i !== mob.watchedPlayer));
        if (on && (state.tick + mobNo) % LEVEL_ENGINE_RULES.alarm.every === 0) this.notices(mobNo);
      });
    }
    // Can he still see this player, whom he has been after? Only the clear line counts, because he turns to them.
    follows(mob, i) {
      const player = this.state.fighters[i];
      return (
        this.fair(i) &&
        far(player, mob) <= LEVEL_ENGINE_RULES.parts.far &&
        reaches(mob, LEVEL_ENGINE_RULES.eyes * (kindOf(this.state.fighters.indexOf(mob) - 1).tall || 1), player, this.shut)
      );
    }
    // Does this player make a sound? Every step does, unless they crouch, and so do a dash, a roll and coming down from a jump.
    loud(player) {
      return (
        !player.crouching &&
        player.airTime < 0 &&
        player.cannonTime < 0 &&
        !player.hasLeft &&
        (player.state === 'dash' ||
          player.state === 'roll' ||
          (player.state === 'jump' && player.stateTime >= JUMP.land) ||
          (player.state === 'free' && Math.hypot(player.velocityX, player.velocityZ) > LEVEL_ENGINE_RULES.ears.from))
      );
    }
    // Footsteps near a mob who isn't after anybody. Nothing blocks the sound. It only makes him turn round, see stroll: he still has to see
    // the player himself.
    listen(mobNo, up) {
      const fighters = this.state.fighters,
        mob = fighters[mobNo + 1];
      let best = LEVEL_ENGINE_RULES.ears.near,
        who = -1;
      for (const i of up) {
        const distance = far(fighters[i], mob);
        if (distance <= best && this.loud(fighters[i]) && this.level(fighters[i], mob)) {
          best = distance;
          who = i;
        }
      }
      if (who < 0) return;
      if (mob.heardTime < 0) {
        mob.heardTime = 0;
        this.events.push({ kind: 'heard', by: mobNo + 1, vs: who, tick: this.state.tick });
      }
      mob.heardX = fighters[who].x;
      mob.heardZ = fighters[who].z;
      mob.lookTime = 0;
    }
  };
