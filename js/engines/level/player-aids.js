// What a player can do in a level besides fighting: crouch, take the Gods' offer, aim the shotgun and the spin attack. Drinking and firing
// are in pots-and-shotgun.js.
import { CHEST_RULES } from '../../rules/chests.js';
import { GIFT_RULES, layGift, pickUpGift } from '../helping-hand.js';
import { LEVEL_ENGINE_RULES } from './level-numbers.js';
import { STEP_SECONDS, WEAPON_STATS, SPIN_ATTACK, FIGHT_RULES } from '../../rules/sim.js';
import { isToolArmBusy } from '../../rules/player-tools.js';
import { far, wrap } from './level-distances.js';
import { hasItem } from '../../definitions/items.js';

export const withAids = (Base, { MOBS, kindOf, stand, reaches }) =>
  class extends Base {
    // The healing pots: drink in pots-and-shotgun.js.
    // One press crouches, the next one stands up. Attacking, blocking, dodging, jumping, sprinting, firing the shotgun and being hit end it
    // too.
    stoop(i) {
      const player = this.p,
        low = LEVEL_ENGINE_RULES.low,
        press = i.map === low.button,
        fresh = press && !player.crouchHeld,
        sprints = !!i.sprint && !player.sprintWasHeld;
      player.crouchHeld = press;
      player.sprintWasHeld = !!i.sprint;
      if (player.crouching && (fresh || player.state !== 'free' || i.block || sprints || player.armTime >= 0)) {
        player.crouching = false;
        player.crouchPressLeft = 0;
        return i;
      }
      if (fresh) player.crouchPressLeft = low.wait;
      else if (!player.isPaused) player.crouchPressLeft = Math.max(0, player.crouchPressLeft - STEP_SECONDS);
      if (
        !player.crouching &&
        player.crouchPressLeft > 0 &&
        player.state === 'free' &&
        player.airTime < 0 &&
        player.armTime < 0 &&
        !i.block
      ) {
        player.crouching = true;
        player.crouchPressLeft = 0;
      }
      if (!player.crouching) return i;
      const length = Math.max(1, Math.hypot(i.forward, i.side));
      return { ...i, sprint: false, forward: (i.forward / length) * low.pace, side: (i.side / length) * low.pace };
    }
    // The Gods' offer, see helping-hand.js: the shotgun is laid in front of the player, or they pick it up. Never while the throne is being
    // decided, where the same number means something else.
    gift(i) {
      const state = this.state,
        player = this.p;
      if (i.map === GIFT_RULES.gives && !this.god && !state.throneAct) {
        const from = player.overLedges ? [player.safeX, player.safeZ] : [player.x, player.z];
        if (layGift(player, (x, z) => this.path({ x: from[0], z: from[1], storey: player.storey }, x, z), ...from)) this.say('boon');
      }
      if (i.map === CHEST_RULES.button && pickUpGift(player, true, state.fightTime)) this.say('found', { what: 'gun', boon: true });
    }
    // Which way it points: at the enemy when locked on to him or looking nearly at him, otherwise to the reticle.
    points(i) {
      const player = this.p,
        foe = this.state.fighters[player.lockedOnTo],
        can = this.stands(player.lockedOnTo) && far(player, foe) < LEVEL_ENGINE_RULES.near;
      if (!i.loose) return can ? this.toward(player, foe) : player.facing;
      const to = this.judge(player.lockedOnTo).heads(player, foe, i);
      return can && this.aims(player, foe, to) ? this.toward(player, foe) : to;
    }
    // Would it hit anyone now?
    spinCovers() {
      const player = this.p;
      return (
        hasItem(player, 'spin') &&
        player.armed &&
        this.loads(player, 'spin') <= 1e-6 &&
        player.state !== 'dead' &&
        player.cannonTime < 0 &&
        this.state.phase === 'fight' &&
        this.targets().some(
          i => this.dist(i) <= WEAPON_STATS[player.weapon].M[SPIN_ATTACK.move].reach && this.level(player, this.state.fighters[i]),
        )
      );
    }
    // Whom a shot in this direction hits, and what it does to them.
    coned(face) {
      return MOBS.map((_, mobNo) => mobNo).filter(mobNo => this.hostile(this.me, mobNo + 1) && this.inCone(mobNo, face));
    }
    pellets(mobNo) {
      const mob = this.state.fighters[mobNo + 1];
      this.J[mobNo].resolve(0, 'shotgun');
      if (!mob.isBoss) mob.slideLeft = LEVEL_ENGINE_RULES.gun.throws;
    }
    // Is this mob in front of the barrels, near enough, with nothing but air in between?
    inCone(mobNo, face = this.p.facing) {
      const player = this.p,
        mob = this.state.fighters[mobNo + 1],
        gun = LEVEL_ENGINE_RULES.gun,
        distance = far(player, mob),
        width = kindOf(mobNo).wide || FIGHT_RULES.radius;
      if (mob.state === 'dead' || distance - width > gun.far) return false;
      return (
        Math.abs(wrap(this.toward(player, mob) - face)) <= gun.arc + Math.asin(Math.min(1, width / Math.max(distance, 0.01))) &&
        Math.abs(stand(mob) - stand(player)) <= 1 + 0.5 * distance &&
        reaches(player, 1.2, mob, this.shut)
      );
    }
    // Is the shotgun ready, and would a shot hit anyone now, with the camera looking this way, or locked on? Then the reticle's dot is red,
    // asked for by Clarence.
    covers(yaw, locked) {
      const player = this.p;
      if (this.spinCovers()) return true;
      if (
        !hasItem(player, 'gun') ||
        this.loads(player, 'gun') > 1e-6 ||
        player.state === 'dead' ||
        player.cannonTime >= 0 ||
        this.state.phase !== 'fight'
      )
        return false;
      const face = this.points({ loose: !locked, yaw });
      return this.coned(face).length > 0;
    }
    poised(fighter) {
      return !isToolArmBusy(fighter) && super.poised(fighter);
    } // no attack comes out before the arm is free again
  };
