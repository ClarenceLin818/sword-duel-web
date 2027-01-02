// Where somebody can be in a level, and what happens at an edge: jumping down, hanging, sliding, falling and being fetched back.
// Only players fall.
import { LEVEL_ENGINE_RULES } from './level-numbers.js';
import { SPECIAL, JUMP, heightAfterJump, STEP_SECONDS, FIGHT_RULES, JUMP_RULES } from '../../rules/sim.js';
import { isBesideDrop, canStepOff } from '../../rules/ledges.js';

export const withFalls = (Base, { land, stand, feet, FAR, ground, playerAt, DEEP, bars, at, ARENA }) =>
  class extends Base {
    // f: for whom, in a level where that makes a difference.
    open(x, z, fighter) {
      return land.open(x, z) ? 1 : -1;
    }
    // Can a weapon that this fighter has thrown fly over this place and lie there?
    passes(x, z, fighter) {
      return this.open(x, z, fighter) > 0;
    }
    liesAt(fighter, x, z) {
      return stand(fighter, x, z);
    }
    airy(fighter, x, z) {
      return this.passes(x, z, fighter);
    }
    quarry(i) {
      const player = this.state.fighters[i];
      return this.close
        .map(mobNo => mobNo + 1)
        .filter(
          foeNo =>
            this.stands(foeNo) &&
            this.hostile(i, foeNo) &&
            this.shares(player, this.state.fighters[foeNo]) &&
            !this.judge(foeNo).immune(this.state.fighters[foeNo]),
        );
    }
    bulk(foeNo) {
      const judge = this.judge(foeNo),
        mob = this.state.fighters[foeNo];
      return { wide: judge.wide(mob), tall: judge.tall(mob) };
    }
    get dry() {
      return false;
    } // there is no water round this level
    get arena() {
      return true;
    } // the boss's arena still holds whoever is in it
    shares(one, other) {
      return true;
    } // could these two get at each other? Not on different floors
    rides(player) {
      return player.cannonTime >= 0;
    } // something carries the player, and their buttons do nothing
    level(one, other) {
      return Math.abs(feet(one) - feet(other)) < LEVEL_ENGINE_RULES.step;
    }
    // Can somebody be there? Also on the level strip in front of a ledge, see ledges.js.
    bears(x, z, fighter) {
      return (
        this.open(x, z, fighter) > 0 ||
        (x < FAR && isBesideDrop(land, (placeX, placeZ) => this.open(placeX, placeZ) > 0, this.solid, x, z, this.stage))
      );
    }
    get stage() {
      return +!!this.through;
    } // whatever open and bars depend on besides the place, see ledges.js
    get solid() {
      return (x, z, y) => this.bars(x, z, y);
    }
    // Nobody walks up or down something steeper than this.
    steep(x, z, angle, fighter) {
      const stepX = Math.sin(angle) * 0.45,
        stepZ = Math.cos(angle) * 0.45;
      return (
        Math.abs(
          (fighter ? stand(fighter, x + stepX, z + stepZ) : ground(x + stepX, z + stepZ)) - (fighter ? stand(fighter, x, z) : ground(x, z)),
        ) > 0.75
      );
    }
    // Does a step to x, z take a fighter over an edge, from ground as high as y? See ledges.js.
    ledge(fighter, x, z, angle, y) {
      return canStepOff(land, this.solid, x, z, angle, y);
    }
    may(fighter, x, z) {
      return true;
    } // can somebody in the air get over this place?
    // Only players fall. While one is in the air (aloft), base is how high the ground was where they jumped, and heightAfterJump in sim.js
    // how far
    // over or under that they are, so nothing adds up from step to step.
    // Can someone who comes down here stay?
    holds(x, z, top, fighter) {
      if (top) return true;
      if (x > FAR && this.arena) return false;
      if (!this.bears(x, z, fighter)) return false;
      for (let direction = 0; direction < 8; direction++) if (this.steep(x, z, (direction * Math.PI) / 4, fighter)) return false;
      return true;
    }
    // Does the clip of a jump or a jump attack wait, because it would be over before the feet are down?
    hangs(fighter) {
      if (fighter.sunkTime >= 0 || fighter.skidTime > 0) return fighter.state === 'jump';
      const until =
        fighter.state === 'jump'
          ? fighter.stateTime >= SPECIAL.dive.from && fighter.stateTime < JUMP.land
            ? JUMP.land
            : 0
          : fighter.move === 'jumpAttack' && fighter.diveStart >= 0
            ? fighter.diveLandsAt
            : 0;
      return (
        until > fighter.stateTime &&
        heightAfterJump(fighter, fighter.airTime + until - fighter.stateTime) + fighter.jumpedFromHeight - stand(fighter) > 0.06
      );
    }
    // Where somebody who falls from x, z into the sea is put back: the last place where they stood well, which minds looks for a few times
    // a second as they walk.
    footing(fighter, x, z) {
      return Math.hypot(fighter.safeX - x, fighter.safeZ - z) < 6 && Math.abs(ground(fighter.safeX, fighter.safeZ) - ground(x, z)) < 2.5
        ? [fighter.safeX, fighter.safeZ]
        : [x, z];
    }
    minds(player) {
      if (
        this.state.tick % 10 === 0 &&
        player.state === 'free' &&
        player.airTime < 0 &&
        this.open(player.x, player.z, player) > 0 &&
        this.holds(player.x, player.z, false, player)
      ) {
        player.safeX = player.x;
        player.safeZ = player.z;
      }
    }
    // Does this player go over an edge now? Only by a way they chose themselves. holdsDirection: they hold a direction.
    dares(fighter, angle) {
      if (playerAt(this.state.fighters.indexOf(fighter)) < 0) return false;
      if (fighter.state === 'dash' || fighter.state === 'roll') return true;
      return (
        (fighter.state === 'free' || (fighter.state === 'jump' && fighter.airTime < 0)) &&
        fighter.holdsDirection &&
        fighter.velocityX * Math.sin(angle) + fighter.velocityZ * Math.cos(angle) > 0.5
      );
    }
    // Over the edge: the second half of a jump, from its highest point on, with the speed they had. y: how high the ground was that they
    // left.
    tumbles(fighter, angle, y, distance) {
      const moved = fighter.state === 'dash' || fighter.state === 'roll',
        speed = moved ? Math.min(LEVEL_ENGINE_RULES.fall.most, distance / STEP_SECONDS) : 0,
        [speedX, speedZ] = moved ? [Math.sin(angle) * speed, Math.cos(angle) * speed] : [fighter.velocityX, fighter.velocityZ],
        spot = this.footing(fighter, fighter.lastX, fighter.lastZ);
      this.set(fighter, 'jump', { attackPressedAt: -9 });
      Object.assign(fighter, {
        stateTime: SPECIAL.dive.from,
        airTime: JUMP.launch / JUMP.gravity,
        diveStart: -1,
        overLedges: true,
        walkedOff: true,
        hardLanding: false,
        groundBelow: 0,
        skidTime: 0,
        velocityX: speedX,
        velocityZ: speedZ,
        jumpSpeed: Math.hypot(speedX, speedZ),
        safeX: spot[0],
        safeZ: spot[1],
      });
      fighter.jumpedFromHeight = y - heightAfterJump(fighter);
    }
    // Are they down? On ground that holds nobody they slide on.
    downs(fighter) {
      const fall = LEVEL_ENGINE_RULES.fall,
        groundAt = (x, z) => stand(fighter, x, z),
        y = groundAt(fighter.x, fighter.z),
        up = fighter.jumpedFromHeight + heightAfterJump(fighter),
        dead = fighter.state === 'dead',
        fell = fighter.jumpedFromHeight - y;
      if (
        fighter.walkedOff &&
        fighter.state === 'jump' &&
        fighter.wantedDodge === 'jump' &&
        this.state.fightTime - fighter.wantedDodgeAt < FIGHT_RULES.buffer &&
        fighter.airTime - JUMP.launch / JUMP.gravity <= fall.late
      ) {
        Object.assign(fighter, { walkedOff: false, wantedDodge: '', airTime: 0, stateTime: JUMP.leave, jumpedFromHeight: up });
        this.say('jump');
        return false;
      }
      fighter.groundBelow = fell;
      if (fighter.sunkTime < 0 && fighter.skidTime > 0) fighter.skidTime += STEP_SECONDS;
      if (fighter.sunkTime >= 0 || heightAfterJump(fighter) > heightAfterJump(fighter, fighter.airTime - STEP_SECONDS)) return false;
      if (!dead && up < DEEP && y < DEEP) {
        fighter.sunkTime = 0;
        this.say('sink', { sea: !this.dry });
        return false;
      }
      if (up > y) return false;
      if (dead || this.holds(fighter.x, fighter.z, fighter.onBossIsland, fighter)) {
        fighter.hardLanding = fell > JUMP_RULES.hard && fighter.state === 'jump';
        fighter.overLedges = fighter.walkedOff = false;
        fighter.groundBelow = 0;
        fighter.skidTime = 0;
        return true;
      }
      const reach = 0.3,
        slopeX = (groundAt(fighter.x + reach, fighter.z) - groundAt(fighter.x - reach, fighter.z)) / 2 / reach,
        slopeZ = (groundAt(fighter.x, fighter.z + reach) - groundAt(fighter.x, fighter.z - reach)) / 2 / reach,
        slope = Math.hypot(slopeX, slopeZ),
        level = slope < 0.35,
        way = level && this.aside(fighter.x, fighter.z, y, fighter);
      fighter.skidTime += STEP_SECONDS * (level && !way ? fall.stuck / fall.flat : !fighter.skidTime);
      if (fighter.skidTime > fall.stuck) {
        fighter.sunkTime = 0;
        fighter.velocityX = fighter.velocityZ = 0;
        this.say('sink');
        return false;
      }
      if (way) {
        fighter.velocityX = way[0] * fall.slides;
        fighter.velocityZ = way[1] * fall.slides;
      } else if (!level) {
        fighter.velocityX = (-slopeX / slope) * fall.slides;
        fighter.velocityZ = (-slopeZ / slope) * fall.slides;
      }
      if (way || !level) {
        if (fighter.state !== 'jump') {
          fighter.x += fighter.velocityX * STEP_SECONDS;
          fighter.z += fighter.velocityZ * STEP_SECONDS;
        }
      }
      if (fighter.state === 'attack') this.set(fighter, 'jump', { attackPressedAt: -9 });
      if (fighter.state === 'jump') fighter.stateTime = SPECIAL.dive.from;
      fighter.diveStart = -1;
      fighter.airTime = JUMP.launch / JUMP.gravity + fall.drop / JUMP.fall;
      fighter.jumpedFromHeight += y - fighter.jumpedFromHeight - heightAfterJump(fighter);
      return false;
    }
    // The way from the foot of a wall, where nobody can stand, to the nearest place where one can.
    aside(x, z, y, fighter) {
      for (let distance = 0.3; distance <= LEVEL_ENGINE_RULES.fall.aside; distance += 0.3)
        for (let direction = 0; direction < 8; direction++) {
          const dirX = Math.sin((direction * Math.PI) / 4),
            dirZ = Math.cos((direction * Math.PI) / 4),
            placeX = x + dirX * distance,
            placeZ = z + dirZ * distance;
          if (
            this.open(placeX, placeZ, fighter) > 0 &&
            !this.bars(x + (dirX * distance) / 2, z + (dirZ * distance) / 2, y, fighter) &&
            Math.abs((fighter ? stand(fighter, placeX, placeZ) : ground(placeX, placeZ)) - y) < 0.4 &&
            this.holds(placeX, placeZ, false, fighter)
          )
            return [dirX, dirZ];
        }
    }
    // Whoever fell into the sea, or slid to where nobody can stand, is put back where they jumped, unhurt.
    fetchBack(player) {
      if (player.overLedges && (player.airTime < 0 || player.state === 'held' || player.state === 'shot')) {
        player.overLedges = false;
        player.airTime = player.diveStart = -1;
        player.groundBelow = 0;
      }
      if (!(player.sunkTime >= 0)) return;
      if (!player.overLedges || player.state === 'dead') {
        player.sunkTime = -1;
        return;
      }
      player.velocityX = player.velocityZ = 0;
      player.sunkTime += STEP_SECONDS;
      if (player.sunkTime < LEVEL_ENGINE_RULES.fall.waits) return;
      Object.assign(player, {
        x: player.safeX,
        z: player.safeZ,
        lastX: player.safeX,
        lastZ: player.safeZ,
        overLedges: false,
        walkedOff: false,
        airTime: -1,
        diveStart: -1,
        groundBelow: 0,
        skidTime: 0,
        sunkTime: -1,
        hardLanding: false,
        sprinting: false,
        slideLeft: 0,
        brakeLeft: 0,
      });
      this.set(player, 'free', { attackPressedAt: -9, wantedDodge: '', clip: '' });
      this.say('back');
    }
    // In the air only what is higher than the feet stops a player: rock, trees, fences, shut gates. They slide along it.
    glides(fighter) {
      const movedX = fighter.x - fighter.lastX,
        movedZ = fighter.z - fighter.lastZ,
        distance = Math.hypot(movedX, movedZ),
        y = fighter.jumpedFromHeight + heightAfterJump(fighter);
      if (distance < 1e-9) return;
      const angle = Math.atan2(movedX, movedZ),
        can = (x, z) => stand(fighter, x, z) <= y + LEVEL_ENGINE_RULES.fall.step && !this.bars(x, z, y, fighter) && this.may(fighter, x, z);
      if (can(fighter.x, fighter.z)) return;
      for (const turn of [0.5, -0.5, 1, -1, 1.5, -1.5]) {
        const x = fighter.lastX + Math.sin(angle + turn) * distance * 0.9,
          z = fighter.lastZ + Math.cos(angle + turn) * distance * 0.9;
        if (can(x, z)) {
          fighter.x = x;
          fighter.z = z;
          return;
        }
      }
      fighter.x = fighter.lastX;
      fighter.z = fighter.lastZ;
    }
    bars(x, z, y, fighter) {
      return bars(x, z, y);
    }
    // Whoever has moved to where nobody can stand slides along the edge instead, or stays where he was.
    keep(fighter, inside = 0) {
      if (fighter.lastX === undefined) return;
      const movedX = fighter.x - fighter.lastX,
        movedZ = fighter.z - fighter.lastZ,
        distance = Math.hypot(movedX, movedZ);
      if (fighter.lastX > FAR && this.arena && !(fighter.overLedges && !fighter.onBossIsland)) {
        const [middleX, middleZ] = at(...ARENA.at),
          x = fighter.x - middleX,
          z = fighter.z - middleZ,
          distance = Math.hypot(x, z),
          most = 12 - Math.max(0, inside);
        if (distance > most) {
          fighter.x = middleX + (x * most) / distance;
          fighter.z = middleZ + (z * most) / distance;
        }
      } else if (fighter.overLedges) this.glides(fighter);
      else if (distance > 1e-9) {
        const angle = Math.atan2(movedX, movedZ),
          y = stand(fighter, fighter.lastX, fighter.lastZ),
          can = (x, z, way) => Math.abs(stand(fighter, x, z) - y) < 0.4 && !this.steep(x, z, way, fighter) && this.bears(x, z, fighter);
        if (!can(fighter.x, fighter.z, angle) && this.dares(fighter, angle) && this.ledge(fighter, fighter.x, fighter.z, angle, y)) {
          if (fighter.state === 'jump' && fighter.stateTime < JUMP.leave) {
            fighter.x = fighter.lastX;
            fighter.z = fighter.lastZ;
            fighter.stateTime = JUMP.leave - 1e-6;
          } else this.tumbles(fighter, angle, y, distance);
        } // whoever has just pressed jump takes off right at the edge
        else if (!can(fighter.x, fighter.z, angle)) {
          let to;
          for (const turn of [0.5, -0.5, 1, -1, 1.5, -1.5]) {
            const x = fighter.lastX + Math.sin(angle + turn) * distance * 0.9,
              z = fighter.lastZ + Math.cos(angle + turn) * distance * 0.9;
            if (can(x, z, angle + turn)) {
              to = [x, z];
              break;
            }
          }
          [fighter.x, fighter.z] = to || [fighter.lastX, fighter.lastZ];
        }
      }
      fighter.lastX = fighter.x;
      fighter.lastZ = fighter.z;
    }
  };
