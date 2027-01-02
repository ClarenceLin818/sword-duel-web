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
      const state = this.s,
        player = this.p,
        busy = this.god
          ? ['dead', 'held'].includes(player.state)
          : player.state !== 'free' || player.air >= 0 || player.sip >= 0 || player.trig >= 0 || !player.armed;
      if (
        this.barred ||
        busy ||
        this.atCannon > LEVEL_ENGINE_RULES.board ||
        this.crew.some(i => {
          const friend = state.f[i];
          return friend.shot >= 0 && friend.shot < SHOT.load + 0.25;
        })
      )
        return;
      if (this.god)
        Object.assign(player, {
          air: -1,
          dive: -1,
          aloft: false,
          sunk: -1,
          sink: 0,
          skid: 0,
          slide: 0,
          pause: 0,
          low: false,
          sip: -1,
          trig: -1,
          armed: true,
          flyFor: -1,
          restAt: -1,
          posture: 0,
        });
      player.shot = 0;
      player.bx = player.x;
      player.bz = player.z;
      this.set(player, 'shot', { block: false, sprint: false });
      player.vx = player.vz = 0;
      this.events.push({ kind: 'load', by: this.me, vs: this.me, tick: state.tick });
    }
    shoot() {
      const state = this.s,
        player = this.p,
        was = player.shot,
        side = LEVEL_ENGINE_RULES.rows[playerAt(this.me)];
      player.shot += STEP_SECONDS;
      player.t += STEP_SECONDS;
      player.face = Math.PI / 2;
      const since = player.shot - SHOT.load;
      if (since < 0) {
        const share = Math.min(1, player.shot / 0.55),
          eased = share * share * (3 - 2 * share);
        player.x = player.bx + (SHOT.mouth[0] - 0.6 - player.bx) * eased;
        player.z = player.bz + (SHOT.mouth[2] - player.bz) * eased;
      } else {
        if (was < SHOT.load) this.events.push({ kind: 'fire', by: this.me, vs: this.me, tick: state.tick });
        [player.x, , player.z] = flight(since);
        player.z += side * Math.min(1, since / SHOT.fly);
      }
      player.lx = player.x;
      player.lz = player.z;
      if (since < SHOT.fly) return;
      player.shot = -1;
      player.top = this.arena;
      [player.x, , player.z] = SHOT.to;
      player.z += side;
      player.lx = player.x;
      player.lz = player.z;
      this.set(player, 'rise');
      player.fresh = true;
      player.foe = player.mark = TOP + 1;
      this.events.push({ kind: 'touchdown', by: this.me, vs: this.me, tick: state.tick });
    }
    // After the landing the player slides, lies there and gets up slowly. Nothing can hurt them meanwhile, see lands. Then the boss waits
    // until they do something: walk, dodge, jump, attack or shoot.
    rise(i) {
      const player = this.p;
      if (player.state === 'rise') {
        player.vx = player.vz = 0;
        player.x += landingSlide(player.t + STEP_SECONDS) - landingSlide(player.t);
        if (player.t >= DEEP_LANDING.total - 1e-6) this.set(player, 'free');
        return;
      }
      if (player.fresh && (i.forward || i.side || i.attack || i.dash || i.roll || i.jump || player.trig >= 0 || player.state !== 'free'))
        player.fresh = false;
    }
  };
