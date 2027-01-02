// What alarms an enemy of a level, and how he then searches: a dead ally, or one who is after a player. See alarm and follow in senses.js.
import { LEVEL_ENGINE_RULES } from './level-numbers.js';
import { STEP_SECONDS, FIGHT_RULES } from '../../rules/sim.js';
import { far } from './level-distances.js';

export const withSearch = (Base, { TOP, MOBS, stand, storey, kindOf, feet }) =>
  class extends Base {
    // He looks out for allies: first for one who is after a player, then for a body. While he follows somebody nothing else matters to
    // him.
    notices(mobNo) {
      const mob = this.state.fighters[mobNo + 1];
      if (!mob.side) return;
      for (const i of this.mobs) if (mob.alertedBy & (1 << (i - 1)) && !this.after(i)) mob.alertedBy &= ~(1 << (i - 1));
      if (mob.state !== 'free' || mob.followedAlly) return;
      if (!this.joins(mobNo)) this.discover(mobNo);
    }
    // Does he see an ally who is after a player? The nearest one makes him follow, once for each time that one gets angry.
    joins(mobNo) {
      const fighters = this.state.fighters,
        mob = fighters[mobNo + 1],
        now = this.state.fightTime,
        [soonest, latest] = LEVEL_ENGINE_RULES.follow.takes;
      if (mob.watchedAlly && (!this.after(mob.watchedAlly) || !this.within(mob, fighters[mob.watchedAlly]))) mob.watchedAlly = 0;
      if (mob.watchedAlly && now < mob.understandsAt - 1e-6) return false;
      let lead = mob.watchedAlly;
      if (!lead)
        for (const i of this.mobs)
          if (
            i !== mobNo + 1 &&
            i !== TOP + 1 &&
            this.after(i) &&
            !(mob.alertedBy & (1 << (i - 1))) &&
            (!lead || far(fighters[i], mob) < far(fighters[lead], mob)) &&
            this.within(mob, fighters[i]) &&
            this.views(mob, fighters[i])
          )
            lead = i;
      if (!lead) return false;
      if (!mob.watchedAlly && mob.mood !== 'alert') {
        mob.watchedAlly = lead;
        mob.understandsAt = now + soonest + (latest - soonest) * this.chance(mobNo);
        return false;
      }
      mob.watchedAlly = 0;
      mob.alertedBy |= 1 << (lead - 1);
      Object.assign(mob, {
        mood: 'alert',
        followedAlly: lead,
        bodyX: fighters[lead].x,
        bodyZ: fighters[lead].z,
        placesToSearch: LEVEL_ENGINE_RULES.alarm.places,
      });
      this.turnsTo(mob, 1);
      this.events.push({ kind: 'alarm', by: mobNo + 1, vs: lead, tick: this.state.tick });
      return true;
    }
    // He looks at the ally from where he stands, and walks after him when he gets too far away. bx, bz is where he was last. If he fell,
    // that is
    // where to look, see discover.
    trails(mob) {
      const ally = this.state.fighters[mob.followedAlly],
        follow = LEVEL_ENGINE_RULES.follow,
        look = Math.atan2(ally.x - mob.x, ally.z - mob.z);
      if (!this.after(mob.followedAlly) || !this.within(mob, ally)) {
        mob.followedAlly = 0;
        if (ally.state === 'dead') this.turnsTo(mob, 2);
        else this.seeks(mob);
        return [null, 0, mob.facing];
      }
      mob.bodyX = ally.x;
      mob.bodyZ = ally.z;
      if (far(ally, mob) < (Math.hypot(mob.velocityX, mob.velocityZ) > 0.3 ? follow.until : follow.from)) {
        this.sets(mob);
        return [null, 0, look];
      }
      const to = this.goes(mob, ally.x, ally.z);
      return to ? [to, follow.pace, look] : [null, 0, look];
    }
    // Does this mob see a body he doesn't know yet? The nearest one alarms him.
    discover(mobNo) {
      const alarm = LEVEL_ENGINE_RULES.alarm,
        fighters = this.state.fighters,
        mob = fighters[mobNo + 1];
      if (mob.state !== 'free') return;
      let best = -1;
      MOBS.forEach((_, otherNo) => {
        const body = fighters[otherNo + 1];
        if (
          otherNo === mobNo ||
          otherNo === TOP ||
          mob.knownBodies & (1 << otherNo) ||
          body.state !== 'dead' ||
          body.stateTime < alarm.fallen ||
          (best >= 0 && far(body, mob) >= far(fighters[best + 1], mob))
        )
          return;
        if (this.within(mob, body) && this.views(mob, body, alarm.lies)) best = otherNo;
      });
      if (best < 0) return;
      const body = fighters[best + 1];
      mob.knownBodies |= 1 << best;
      Object.assign(mob, { mood: 'alert', bodyX: body.x, bodyZ: body.z, placesToSearch: alarm.places });
      this.turnsTo(mob, 1);
      this.events.push({ kind: 'alarm', by: mobNo + 1, vs: best + 1, tick: this.state.tick });
    }
    // His next task: 1 he stops and stares at the body, 2 he goes to it, 3 he looks at it closely, 4 he goes to a place near it, 5 he looks
    // round there, 6 he goes back past the body, because there is no straight way home, 7 he follows an ally.
    turnsTo(mob, task, x = mob.bodyX, z = mob.bodyZ) {
      mob.alertTask = task;
      mob.taskTime = 0;
      mob.watchedPlayer = -1;
      mob.goalX = x;
      mob.goalZ = z;
      mob.searchAngle = mob.facing;
      this.sets(mob);
    }
    sets(mob) {
      mob.closestToGoal = 1e6;
      mob.stuckTime = 0;
      mob.detourCount = 0;
      mob.goingRound = false;
    } // he sets out for somewhere else
    // Can he walk straight from here to there?
    // y: how high it has to be there, if that matters.
    path(start, x, z, want) {
      const walker = { storey: start.storey || 0 },
        steps = Math.ceil(Math.hypot(x - start.x, z - start.z) / 0.2),
        way = Math.atan2(x - start.x, z - start.z);
      let y = stand(walker, start.x, start.z);
      if (start.staysOnRoof) walker.staysOnRoof = true;
      for (let i = 1; i <= steps; i++) {
        const nextX = start.x + ((x - start.x) * i) / steps,
          nextZ = start.z + ((z - start.z) * i) / steps,
          height = stand(walker, nextX, nextZ);
        if (Math.abs(height - y) >= 0.4 || this.open(nextX, nextZ, walker) <= 0 || this.steep(nextX, nextZ, way, walker)) return false;
        y = height;
        walker.up = storey(nextX, nextZ, walker.up);
      }
      return want === undefined || Math.abs(y - want) < 1;
    }
    // Where a mob who wants to get to x, z walks now: straight there, or first to a bend if he got stuck. null: he can't get any nearer.
    goes(mob, x, z) {
      let distance = mob.goingRound ? Math.hypot(mob.detourX - mob.x, mob.detourZ - mob.z) : 0;
      if (mob.goingRound && distance < 0.3) {
        mob.goingRound = false;
        mob.closestToGoal = 1e6;
        mob.stuckTime = 0;
      }
      if (!mob.goingRound) distance = Math.hypot(x - mob.x, z - mob.z);
      if (distance < mob.closestToGoal - 0.1) {
        mob.closestToGoal = distance;
        mob.stuckTime = 0;
      } else mob.stuckTime += STEP_SECONDS;
      if (mob.stuckTime > LEVEL_ENGINE_RULES.alarm.stuck) {
        mob.closestToGoal = 1e6;
        mob.stuckTime = 0;
        mob.goingRound = false;
        const by = [];
        if (mob.detourCount++ < 2)
          for (let i = 0; i < 24; i++) {
            // as far as he can walk each way, up to six metres, with a bend after every half metre
            const sin = Math.sin((i * Math.PI) / 12),
              cos = Math.cos((i * Math.PI) / 12);
            let bend = mob;
            for (let distance = 0.5; distance <= 6; distance += 0.5) {
              const nextX = mob.x + sin * distance,
                nextZ = mob.z + cos * distance;
              if (!this.path(bend, nextX, nextZ)) break;
              bend = { x: nextX, z: nextZ, storey: storey(nextX, nextZ, bend.storey || 0), staysOnRoof: mob.staysOnRoof };
              if (distance >= 1) by.push([distance + Math.hypot(x - nextX, z - nextZ), bend]);
            }
          }
        const to = by.sort((one, other) => one[0] - other[0]).find(([, bend]) => this.path(bend, x, z));
        if (to) {
          mob.goingRound = true;
          mob.detourX = to[1].x;
          mob.detourZ = to[1].z;
        }
        if (!mob.goingRound) return null;
      }
      return mob.goingRound ? [mob.detourX, mob.detourZ] : [x, z];
    }
    // On to the next place near the body, drawn at random, or home when he has searched enough.
    seeks(mob) {
      const alarm = LEVEL_ENGINE_RULES.alarm,
        mobNo = this.state.fighters.indexOf(mob) - 1;
      if (mob.placesToSearch-- > 0) {
        for (let i = 0; i < 16; i++) {
          const angle = this.chance(mobNo) * 2 * Math.PI,
            distance = alarm.from + (alarm.to - alarm.from) * this.chance(mobNo),
            x = mob.bodyX + Math.sin(angle) * distance,
            z = mob.bodyZ + Math.cos(angle) * distance;
          if (Math.hypot(x - mob.x, z - mob.z) > alarm.from && this.within(mob, { x, z }) && this.path(mob, x, z))
            return this.turnsTo(mob, 4, x, z);
        }
        mob.placesToSearch = 0;
        return this.turnsTo(mob, 5);
      } // nowhere to go: he looks round where he stands
      if (mob.alertTask !== 6 && !this.path(mob, ...mob.homePlace) && this.path(mob, mob.bodyX, mob.bodyZ)) return this.turnsTo(mob, 6);
      mob.alertTask = 0;
      mob.mood = 'back';
      this.sets(mob);
    }
    // One step of a mob who is alarmed: [where he walks, or null, how fast, which way he faces when he stands]. He still notices players
    // only by seeing them, and turns round for footsteps as always.
    inquire(mob) {
      const alarm = LEVEL_ENGINE_RULES.alarm,
        stare = Math.atan2(mob.bodyX - mob.x, mob.bodyZ - mob.z);
      mob.taskTime += STEP_SECONDS;
      if (mob.alertTask === 1) {
        if (mob.taskTime >= alarm.starts) this.turnsTo(mob, mob.followedAlly ? 7 : 2);
        return [null, 0, stare];
      }
      if (mob.alertTask === 7) return this.trails(mob);
      if (mob.alertTask === 3) {
        if (mob.taskTime >= alarm.looks) this.seeks(mob);
        return [null, 0, stare];
      }
      if (mob.alertTask === 5) {
        if (mob.taskTime >= alarm.scans) this.seeks(mob);
        return [null, 0, mob.searchAngle + Math.sin((mob.taskTime / alarm.scans) * 2 * Math.PI) * alarm.turn];
      }
      const distance = Math.hypot(mob.goalX - mob.x, mob.goalZ - mob.z),
        room = mob.alertTask === 2 ? alarm.near + (kindOf(this.state.fighters.indexOf(mob) - 1).wide || FIGHT_RULES.radius) : 0.4,
        to = distance > room ? this.goes(mob, mob.goalX, mob.goalZ) : null;
      if (!to) {
        if (mob.alertTask === 6) this.seeks(mob);
        else this.turnsTo(mob, mob.alertTask + 1, mob.bodyX, mob.bodyZ);
        return [null, 0, mob.facing];
      }
      return [to, mob.alertTask === 4 ? alarm.seek : alarm.walk, mob.facing];
    }
    // The nearest player whom he sees, or -1.
    sights(mob, up) {
      const fighters = this.state.fighters;
      if (
        mob.unreachablePlayer >= 0 &&
        (!up.includes(mob.unreachablePlayer) ||
          (!fighters[mob.unreachablePlayer].overLedges &&
            Math.abs(feet(fighters[mob.unreachablePlayer]) - feet(mob)) <= LEVEL_ENGINE_RULES.cut.over))
      )
        mob.unreachablePlayer = -1;
      return (
        up
          .filter(i => i !== mob.unreachablePlayer && far(fighters[i], mob) <= LEVEL_ENGINE_RULES.sees && this.within(mob, fighters[i]))
          .sort((one, other) => far(fighters[one], mob) - far(fighters[other], mob))
          .find(i => this.spots(mob, fighters[i])) ?? -1
      );
    }
    // Big Toast waits until everyone is on his island, up again after the landing and moving, asked for by Clarence, or until somebody who
    // is comes near, but never while someone is still getting up. A hit wakes him at once. When nobody is left there he is as good as new.
    guard(mob, up) {
      const fighters = this.state.fighters,
        on = up.filter(i => fighters[i].onBossIsland && !fighters[i].justLanded),
        next = () => on.reduce((nearest, i) => (far(fighters[i], mob) < far(fighters[nearest], mob) ? i : nearest));
      if (mob.mood === 'after') {
        if (on.includes(mob.huntedPlayer)) return;
        if (!on.length) mob.mood = 'back';
        else if (mob.state === 'free') this.turnTo(TOP, next());
        return;
      }
      if (
        on.length &&
        !this.crew.some(i => fighters[i].state === 'rise') &&
        (mob.mood === 'back' ||
          this.crew.every(i => fighters[i].onBossIsland && !fighters[i].justLanded) ||
          on.some(i => far(fighters[i], mob) < LEVEL_ENGINE_RULES.wary))
      )
        this.wake(TOP, next());
    }
  };
