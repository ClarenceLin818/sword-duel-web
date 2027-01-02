// What alarms an enemy of a level, and how he then searches: a dead ally, or one who is after a player. See alarm and follow in senses.js.
import { LEVEL_ENGINE_RULES } from './level-numbers.js';
import { STEP_SECONDS, FIGHT_RULES } from '../../rules/sim.js';
import { far } from './level-distances.js';

export const withSearch = (Base, { TOP, MOBS, stand, storey, kindOf, feet }) =>
  class extends Base {
    // He looks out for allies: first for one who is after a player, then for a body. While he follows somebody nothing else matters to
    // him.
    notices(mobNo) {
      const mob = this.s.f[mobNo + 1];
      if (!mob.side) return;
      for (const i of this.mobs) if (mob.heed & (1 << (i - 1)) && !this.after(i)) mob.heed &= ~(1 << (i - 1));
      if (mob.state !== 'free' || mob.lead) return;
      if (!this.joins(mobNo)) this.discover(mobNo);
    }
    // Does he see an ally who is after a player? The nearest one makes him follow, once for each time that one gets angry.
    joins(mobNo) {
      const fighters = this.s.f,
        mob = fighters[mobNo + 1],
        now = this.s.now,
        [soonest, latest] = LEVEL_ENGINE_RULES.follow.takes;
      if (mob.eyed && (!this.after(mob.eyed) || !this.within(mob, fighters[mob.eyed]))) mob.eyed = 0;
      if (mob.eyed && now < mob.dawns - 1e-6) return false;
      let lead = mob.eyed;
      if (!lead)
        for (const i of this.mobs)
          if (
            i !== mobNo + 1 &&
            i !== TOP + 1 &&
            this.after(i) &&
            !(mob.heed & (1 << (i - 1))) &&
            (!lead || far(fighters[i], mob) < far(fighters[lead], mob)) &&
            this.within(mob, fighters[i]) &&
            this.views(mob, fighters[i])
          )
            lead = i;
      if (!lead) return false;
      if (!mob.eyed && mob.mood !== 'alert') {
        mob.eyed = lead;
        mob.dawns = now + soonest + (latest - soonest) * this.chance(mobNo);
        return false;
      }
      mob.eyed = 0;
      mob.heed |= 1 << (lead - 1);
      Object.assign(mob, { mood: 'alert', lead, bx: fighters[lead].x, bz: fighters[lead].z, left: LEVEL_ENGINE_RULES.alarm.places });
      this.turnsTo(mob, 1);
      this.events.push({ kind: 'alarm', by: mobNo + 1, vs: lead, tick: this.s.tick });
      return true;
    }
    // He looks at the ally from where he stands, and walks after him when he gets too far away. bx, bz is where he was last. If he fell,
    // that is
    // where to look, see discover.
    trails(mob) {
      const ally = this.s.f[mob.lead],
        follow = LEVEL_ENGINE_RULES.follow,
        look = Math.atan2(ally.x - mob.x, ally.z - mob.z);
      if (!this.after(mob.lead) || !this.within(mob, ally)) {
        mob.lead = 0;
        if (ally.state === 'dead') this.turnsTo(mob, 2);
        else this.seeks(mob);
        return [null, 0, mob.face];
      }
      mob.bx = ally.x;
      mob.bz = ally.z;
      if (far(ally, mob) < (Math.hypot(mob.vx, mob.vz) > 0.3 ? follow.until : follow.from)) {
        this.sets(mob);
        return [null, 0, look];
      }
      const to = this.goes(mob, ally.x, ally.z);
      return to ? [to, follow.pace, look] : [null, 0, look];
    }
    // Does this mob see a body he doesn't know yet? The nearest one alarms him.
    discover(mobNo) {
      const alarm = LEVEL_ENGINE_RULES.alarm,
        fighters = this.s.f,
        mob = fighters[mobNo + 1];
      if (mob.state !== 'free') return;
      let best = -1;
      MOBS.forEach((_, otherNo) => {
        const body = fighters[otherNo + 1];
        if (
          otherNo === mobNo ||
          otherNo === TOP ||
          mob.known & (1 << otherNo) ||
          body.state !== 'dead' ||
          body.t < alarm.fallen ||
          (best >= 0 && far(body, mob) >= far(fighters[best + 1], mob))
        )
          return;
        if (this.within(mob, body) && this.views(mob, body, alarm.lies)) best = otherNo;
      });
      if (best < 0) return;
      const body = fighters[best + 1];
      mob.known |= 1 << best;
      Object.assign(mob, { mood: 'alert', bx: body.x, bz: body.z, left: alarm.places });
      this.turnsTo(mob, 1);
      this.events.push({ kind: 'alarm', by: mobNo + 1, vs: best + 1, tick: this.s.tick });
    }
    // His next task: 1 he stops and stares at the body, 2 he goes to it, 3 he looks at it closely, 4 he goes to a place near it, 5 he looks
    // round there, 6 he goes back past the body, because there is no straight way home, 7 he follows an ally.
    turnsTo(mob, task, x = mob.bx, z = mob.bz) {
      mob.task = task;
      mob.clock = 0;
      mob.eyesOn = -1;
      mob.gx = x;
      mob.gz = z;
      mob.ahead = mob.face;
      this.sets(mob);
    }
    sets(mob) {
      mob.best = 1e6;
      mob.idle = 0;
      mob.bends = 0;
      mob.round = false;
    } // he sets out for somewhere else
    // Can he walk straight from here to there?
    // y: how high it has to be there, if that matters.
    path(start, x, z, want) {
      const walker = { up: start.up || 0 },
        steps = Math.ceil(Math.hypot(x - start.x, z - start.z) / 0.2),
        way = Math.atan2(x - start.x, z - start.z);
      let y = stand(walker, start.x, start.z);
      if (start.tied) walker.tied = true;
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
      let distance = mob.round ? Math.hypot(mob.wx - mob.x, mob.wz - mob.z) : 0;
      if (mob.round && distance < 0.3) {
        mob.round = false;
        mob.best = 1e6;
        mob.idle = 0;
      }
      if (!mob.round) distance = Math.hypot(x - mob.x, z - mob.z);
      if (distance < mob.best - 0.1) {
        mob.best = distance;
        mob.idle = 0;
      } else mob.idle += STEP_SECONDS;
      if (mob.idle > LEVEL_ENGINE_RULES.alarm.stuck) {
        mob.best = 1e6;
        mob.idle = 0;
        mob.round = false;
        const by = [];
        if (mob.bends++ < 2)
          for (let i = 0; i < 24; i++) {
            // as far as he can walk each way, up to six metres, with a bend after every half metre
            const sin = Math.sin((i * Math.PI) / 12),
              cos = Math.cos((i * Math.PI) / 12);
            let bend = mob;
            for (let distance = 0.5; distance <= 6; distance += 0.5) {
              const nextX = mob.x + sin * distance,
                nextZ = mob.z + cos * distance;
              if (!this.path(bend, nextX, nextZ)) break;
              bend = { x: nextX, z: nextZ, up: storey(nextX, nextZ, bend.up || 0), tied: mob.tied };
              if (distance >= 1) by.push([distance + Math.hypot(x - nextX, z - nextZ), bend]);
            }
          }
        const to = by.sort((one, other) => one[0] - other[0]).find(([, bend]) => this.path(bend, x, z));
        if (to) {
          mob.round = true;
          mob.wx = to[1].x;
          mob.wz = to[1].z;
        }
        if (!mob.round) return null;
      }
      return mob.round ? [mob.wx, mob.wz] : [x, z];
    }
    // On to the next place near the body, drawn at random, or home when he has searched enough.
    seeks(mob) {
      const alarm = LEVEL_ENGINE_RULES.alarm,
        mobNo = this.s.f.indexOf(mob) - 1;
      if (mob.left-- > 0) {
        for (let i = 0; i < 16; i++) {
          const angle = this.chance(mobNo) * 2 * Math.PI,
            distance = alarm.from + (alarm.to - alarm.from) * this.chance(mobNo),
            x = mob.bx + Math.sin(angle) * distance,
            z = mob.bz + Math.cos(angle) * distance;
          if (Math.hypot(x - mob.x, z - mob.z) > alarm.from && this.within(mob, { x, z }) && this.path(mob, x, z))
            return this.turnsTo(mob, 4, x, z);
        }
        mob.left = 0;
        return this.turnsTo(mob, 5);
      } // nowhere to go: he looks round where he stands
      if (mob.task !== 6 && !this.path(mob, ...mob.home) && this.path(mob, mob.bx, mob.bz)) return this.turnsTo(mob, 6);
      mob.task = 0;
      mob.mood = 'back';
      this.sets(mob);
    }
    // One step of a mob who is alarmed: [where he walks, or null, how fast, which way he faces when he stands]. He still notices players
    // only by seeing them, and turns round for footsteps as always.
    inquire(mob) {
      const alarm = LEVEL_ENGINE_RULES.alarm,
        stare = Math.atan2(mob.bx - mob.x, mob.bz - mob.z);
      mob.clock += STEP_SECONDS;
      if (mob.task === 1) {
        if (mob.clock >= alarm.starts) this.turnsTo(mob, mob.lead ? 7 : 2);
        return [null, 0, stare];
      }
      if (mob.task === 7) return this.trails(mob);
      if (mob.task === 3) {
        if (mob.clock >= alarm.looks) this.seeks(mob);
        return [null, 0, stare];
      }
      if (mob.task === 5) {
        if (mob.clock >= alarm.scans) this.seeks(mob);
        return [null, 0, mob.ahead + Math.sin((mob.clock / alarm.scans) * 2 * Math.PI) * alarm.turn];
      }
      const distance = Math.hypot(mob.gx - mob.x, mob.gz - mob.z),
        room = mob.task === 2 ? alarm.near + (kindOf(this.s.f.indexOf(mob) - 1).wide || FIGHT_RULES.radius) : 0.4,
        to = distance > room ? this.goes(mob, mob.gx, mob.gz) : null;
      if (!to) {
        if (mob.task === 6) this.seeks(mob);
        else this.turnsTo(mob, mob.task + 1, mob.bx, mob.bz);
        return [null, 0, mob.face];
      }
      return [to, mob.task === 4 ? alarm.seek : alarm.walk, mob.face];
    }
    // The nearest player whom he sees, or -1.
    sights(mob, up) {
      const fighters = this.s.f;
      if (
        mob.bar >= 0 &&
        (!up.includes(mob.bar) ||
          (!fighters[mob.bar].aloft && Math.abs(feet(fighters[mob.bar]) - feet(mob)) <= LEVEL_ENGINE_RULES.cut.over))
      )
        mob.bar = -1;
      return (
        up
          .filter(i => i !== mob.bar && far(fighters[i], mob) <= LEVEL_ENGINE_RULES.sees && this.within(mob, fighters[i]))
          .sort((one, other) => far(fighters[one], mob) - far(fighters[other], mob))
          .find(i => this.spots(mob, fighters[i])) ?? -1
      );
    }
    // Big Toast waits until everyone is on his island, up again after the landing and moving, asked for by Clarence, or until somebody who
    // is comes near, but never while someone is still getting up. A hit wakes him at once. When nobody is left there he is as good as new.
    guard(mob, up) {
      const fighters = this.s.f,
        on = up.filter(i => fighters[i].top && !fighters[i].fresh),
        next = () => on.reduce((nearest, i) => (far(fighters[i], mob) < far(fighters[nearest], mob) ? i : nearest));
      if (mob.mood === 'after') {
        if (on.includes(mob.hunts)) return;
        if (!on.length) mob.mood = 'back';
        else if (mob.state === 'free') this.turnTo(TOP, next());
        return;
      }
      if (
        on.length &&
        !this.crew.some(i => fighters[i].state === 'rise') &&
        (mob.mood === 'back' ||
          this.crew.every(i => fighters[i].top && !fighters[i].fresh) ||
          on.some(i => far(fighters[i], mob) < LEVEL_ENGINE_RULES.wary))
      )
        this.wake(TOP, next());
    }
  };
