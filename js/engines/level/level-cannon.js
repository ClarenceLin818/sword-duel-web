// The cannon that shoots a player over to the boss's arena, and the landing there.
import { LEVEL_ENGINE_RULES } from './level-numbers.js';
import { STEP_SECONDS } from '../../rules/sim.js';
import { landingSlide, DEEP_LANDING } from '../../rules/landing.js';

export const withCannon = (Base, { at, CANNON, SHOT, playerAt, flight, TOP }) =>
  class extends Base {
    get atCannon() {
      const [x, z] = at(...CANNON.at);
      return Math.hypot(this.p.x - x, this.p.z - z);
    }
    // Does somebody who is after the player keep them from climbing in?
    get barred() {
      return !this.god && this.chased;
    }
    // One at a time climbs in. In God mode it works whatever the player is doing, also out of a jump or an attack.
    board() {
      const state = this.state,
        player = this.p,
        busy = this.god
          ? ['dead', 'held'].includes(player.state)
          : player.state !== 'free' || player.airTime >= 0 || player.drinkTime >= 0 || player.armTime >= 0 || !player.armed;
      if (
        this.barred ||
        busy ||
        this.atCannon > LEVEL_ENGINE_RULES.board ||
        this.crew.some(i => {
          const friend = state.fighters[i];
          return friend.cannonTime >= 0 && friend.cannonTime < SHOT.load + 0.25;
        })
      )
        return;
      if (this.god)
        Object.assign(player, {
          airTime: -1,
          diveStart: -1,
          overLedges: false,
          sunkTime: -1,
          groundBelow: 0,
          skidTime: 0,
          slideLeft: 0,
          pauseLeft: 0,
          crouching: false,
          drinkTime: -1,
          armTime: -1,
          armed: true,
          flyTime: -1,
          restAt: -1,
          posture: 0,
        });
      player.cannonTime = 0;
      player.cannonFromX = player.x;
      player.cannonFromZ = player.z;
      this.set(player, 'shot', { blockHeld: false, sprinting: false });
      player.velocityX = player.velocityZ = 0;
      this.events.push({ kind: 'load', by: this.me, vs: this.me, tick: state.tick });
    }
    shoot() {
      const state = this.state,
        player = this.p,
        was = player.cannonTime,
        side = LEVEL_ENGINE_RULES.rows[playerAt(this.me)];
      player.cannonTime += STEP_SECONDS;
      player.stateTime += STEP_SECONDS;
      player.facing = Math.PI / 2;
      const since = player.cannonTime - SHOT.load;
      if (since < 0) {
        const share = Math.min(1, player.cannonTime / 0.55),
          eased = share * share * (3 - 2 * share);
        player.x = player.cannonFromX + (SHOT.mouth[0] - 0.6 - player.cannonFromX) * eased;
        player.z = player.cannonFromZ + (SHOT.mouth[2] - player.cannonFromZ) * eased;
      } else {
        if (was < SHOT.load) this.events.push({ kind: 'fire', by: this.me, vs: this.me, tick: state.tick });
        [player.x, , player.z] = flight(since);
        player.z += side * Math.min(1, since / SHOT.fly);
      }
      player.lastX = player.x;
      player.lastZ = player.z;
      if (since < SHOT.fly) return;
      player.cannonTime = -1;
      player.onBossIsland = this.arena;
      [player.x, , player.z] = SHOT.to;
      player.z += side;
      player.lastX = player.x;
      player.lastZ = player.z;
      this.set(player, 'rise');
      player.justLanded = true;
      player.lockedOnTo = player.sureTarget = TOP + 1;
      this.events.push({ kind: 'touchdown', by: this.me, vs: this.me, tick: state.tick });
    }
    // After the landing the player slides, lies there and gets up slowly. Nothing can hurt them meanwhile, see lands. Then the boss waits
    // until they do something: walk, dodge, jump, attack or shoot.
    rise(i) {
      const player = this.p;
      if (player.state === 'rise') {
        player.velocityX = player.velocityZ = 0;
        player.x += landingSlide(player.stateTime + STEP_SECONDS) - landingSlide(player.stateTime);
        if (player.stateTime >= DEEP_LANDING.total - 1e-6) this.set(player, 'free');
        return;
      }
      if (
        player.justLanded &&
        (i.forward || i.side || i.attack || i.dash || i.roll || i.jump || player.armTime >= 0 || player.state !== 'free')
      )
        player.justLanded = false;
    }
  };
