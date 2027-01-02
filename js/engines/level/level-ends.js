// How a level ends or starts again: falling, being brought back by a friend in a Run, winning, the portal, and God mode’s way back.
import { LEVEL_ENGINE_RULES } from './level-numbers.js';
import { STEP_SECONDS, WEAPON_IDS } from '../../rules/sim.js';
import { TELEPORT_TIMES } from '../../rules/run.js';
import { flight as soars, THROW_NUMBERS } from '../../definitions/throw-rules.js';

export const withEnds = (Base, { TOP, at, land, playerAt, MOBS }) =>
  class extends Base {
    // Whoever falls is back at the start soon, but on the later maps of a Run nobody is: there only a friend can bring them back, or the
    // next map. Who is beaten stays beaten.
    get returns() {
      return !this.opts.run || !!this.opts.run.returns;
    }
    // Everybody in the game has fallen: that ends a Run on every map. The battle for the throne, which friends fight against each other,
    // doesn't count.
    get fallen() {
      const up = this.crew;
      return !(this.state.throneAct > 0) && up.length > 0 && up.every(i => this.state.fighters[i].state === 'dead');
    }
    // The friends whom this player can bring back by throwing a weapon at them.
    downed(i = this.me) {
      const fighters = this.state.fighters;
      return this.opts.run && this.many && this.state.phase === 'fight' && !(this.state.throneAct > 0) && fighters[i].state !== 'dead'
        ? this.crew.filter(
            friendNo => friendNo !== i && fighters[friendNo].state === 'dead' && this.shares(fighters[i], fighters[friendNo]),
          )
        : [];
    }
    get lies() {
      const revive = LEVEL_ENGINE_RULES.revive;
      return { wide: revive.near, tall: revive.high };
    } // how big they are to it, see aim.js
    // Does this player's flying weapon reach one of them in this step? Whoever is met first gets up again, and the weapon drops beside
    // them.
    bonks() {
      const player = this.p,
        revive = LEVEL_ENGINE_RULES.revive;
      if (player.flyTime < 0 || player.restAt >= 0) return false;
      const all = this.downed();
      if (!all.length) return false;
      const judge = this.judge(player.sureTarget),
        sin = Math.sin(player.flyAngle),
        cos = Math.cos(player.flyAngle),
        was = soars(player.weapon, player.flyTime, player.flyLift, player.flyPower),
        now = soars(player.weapon, player.flyTime + STEP_SECONDS, player.flyLift, player.flyPower);
      const hit = all
        .map(friendNo => {
          const friend = this.state.fighters[friendNo],
            x = friend.x - player.flyX,
            z = friend.z - player.flyZ,
            along = x * sin + z * cos;
          return {
            j: friendNo,
            along,
            off: Math.hypot(along - Math.max(was.along, Math.min(now.along, along)), x * cos - z * sin),
            low: now.y - judge.under(player, friend.x, friend.z) <= revive.high + THROW_NUMBERS.size,
          };
        })
        .filter(met => met.low && met.off <= revive.near + THROW_NUMBERS.size)
        .sort((one, other) => one.along - other.along)[0];
      if (!hit) return false;
      player.flyTime += STEP_SECONDS;
      judge.drops(player, now.along + THROW_NUMBERS.rest.hit);
      this.revives(hit.j);
      return true;
    }
    revives(friendNo) {
      const friend = this.state.fighters[friendNo];
      this.state.fallCount++;
      friend.fallCount++;
      Object.assign(friend, {
        health: Math.max(1, Math.round(this.most(friend) * LEVEL_ENGINE_RULES.revive.health)),
        posture: 0,
        pauseLeft: 0,
        velocityX: 0,
        velocityZ: 0,
        slideLeft: 0,
        brakeLeft: 0,
        airTime: -1,
        diveStart: -1,
        overLedges: false,
        groundBelow: 0,
        skidTime: 0,
        sunkTime: -1,
        crouching: false,
        drinkTime: -1,
        armTime: -1,
        armed: true,
        flyTime: -1,
        restAt: -1,
        hitFighters: 0,
        lastParried: -1,
        lastHitBy: -1,
        riposteUntil: -9,
        guardLockedUntil: -9,
        lockedUntil: -9,
      });
      this.set(friend, 'rise', { blockHeld: false, sprinting: false, attackPressedAt: -9, wantedDodge: '', clip: '' });
      friend.stateTime = LEVEL_ENGINE_RULES.revive.from;
      this.events.push({ kind: 'bonk', by: this.me, vs: friendNo, tick: this.state.tick });
    }

    // Alone it ends when the player falls or Big Toast does. With friends whoever falls is back soon, so only beating him ends it.
    get won() {
      return !this.stands(TOP + 1);
    }
    get cleared() {
      return this.won;
    } // has the boss fallen, so that what lies behind him opens? The same, unless a level goes on after it
    // In a Run a portal opens then, and whoever steps through it takes everybody along to the next map. through: that player's number and
    // one more, or 0.
    finish() {
      const state = this.state,
        run = !!this.opts.run;
      if (state.enteredPortal) return this.departs(state.enteredPortal - 1);
      if (run && this.won && state.portalTime < 0) {
        state.portalTime = 0;
        this.events.push({ kind: 'portal', by: 0, vs: TOP + 1, tick: state.tick });
      }
      const won = !run && this.won,
        lost = run ? this.fallen : !this.many && state.fighters[0].state === 'dead';
      if (!won && !lost) return;
      state.winner = state.lastWinner = won ? 0 : 1;
      if (won) state.roundsWon[0]++;
      state.phase = 'end';
      state.phaseTime = 0;
      this.events.push({ kind: 'ko', by: won ? 0 : 1, vs: won ? TOP + 1 : 0, tick: state.tick });
    }
    departs(by) {
      const state = this.state;
      state.winner = state.lastWinner = 0;
      state.roundsWon[0]++;
      state.phase = 'end';
      state.phaseTime = 0;
      this.events.push({ kind: 'through', by, vs: by, tick: state.tick });
    }
    // Seconds since everybody began to be taken away to the next map, or -1.
    get beams() {
      const state = this.state;
      return this.opts.run && state.winner === 0
        ? state.phase === 'end'
          ? state.phaseTime
          : state.phase === 'over'
            ? TELEPORT_TIMES.total
            : -1
        : -1;
    }
    get pausing() {
      return this.beams >= 0 ? TELEPORT_TIMES.total : super.pausing;
    }
    // The player starts again on the beach, asked for by Clarence. Who is beaten stays beaten.
    back(weapon) {
      const player = this.p;
      this.state.fallCount++;
      player.fallCount++;
      this.arrive(this.me, WEAPON_IDS.includes(weapon) ? WEAPON_IDS.indexOf(weapon) : weapon);
      if (this.state.portalTime >= 0) {
        const [x, z] = at(...land.PORTAL.at),
          returned = this.p;
        returned.x = returned.lastX = returned.safeX = x - 3;
        returned.z = returned.lastZ = returned.safeZ = z + LEVEL_ENGINE_RULES.rows[playerAt(this.me)] * 0.7;
        returned.onBossIsland = this.arena;
      } /* once the portal is open nobody has to walk the whole way again */
      const left = this.mobs.filter(foeNo => this.stands(foeNo));
      this.p.lockedOnTo = this.p.sureTarget = this.closest(left);
      this.events.push({ kind: 'round', by: this.me, vs: this.me, tick: this.state.tick });
      if (
        this.many &&
        this.stands(TOP + 1) &&
        !this.crew.some(i => this.state.fighters[i].onBossIsland || this.state.fighters[i].cannonTime >= 0)
      )
        this.settle(TOP);
    }
    // Alone the others are back in their places too, as good as new. With friends they walk home when nobody is left whom they are after.
    // A Run that is lost is over instead.
    round([i]) {
      const state = this.state;
      if (this.opts.run) {
        state.phase = 'over';
        state.phaseTime = 0;
        state.wantsRematch = this.none();
        this.events.push({ kind: 'over', by: 1, vs: 1, tick: state.tick });
        return;
      }
      state.phase = 'fight';
      state.phaseTime = 0;
      state.winner = -1;
      state.fallCount++;
      this.calls();
      state.fallCount--;
      this.back(i.weapon);
    }
    // Everyone who still stands goes back to his place, as good as new.
    calls() {
      for (let mobNo = 0; mobNo < MOBS.length; mobNo++) if (this.stands(mobNo + 1)) this.settle(mobNo);
    }
    // From the menu in God mode, asked for by Clarence: back to where one begins, from anywhere, also out of the cannon or the boss's
    // arena. It is no fall: the player only changes places, and keeps his health, his posture, his pots and everything else. The others do
    // as after a fall.
    respawn() {
      const state = this.state,
        was = this.p;
      if (!this.god || state.phase !== 'fight' || was.state === 'dead') return;
      const { health, posture, bag, gunReadyAt: ready, spinReadyAt: spinReady } = was;
      this.calls();
      this.arrive(this.me, WEAPON_IDS.indexOf(was.weapon));
      Object.assign(this.p, { health, posture, bag, gunReadyAt: ready, spinReadyAt: spinReady, lockedOnTo: 1, sureTarget: 1 });
      this.p.lockedOnTo = this.p.sureTarget = this.closest(this.mobs.filter(foeNo => this.stands(foeNo)));
      this.events.push({ kind: 'round', by: this.me, vs: this.me, tick: state.tick });
    }
    match(input) {
      const { tick, fighters: fighters } = this.state,
        gone = this.seats.filter(i => fighters[i].hasLeft);
      this.begin(input.map(i => i.weapon));
      this.state.tick = tick;
      this.be(0);
      for (const i of gone) this.quit(i);
      for (const i of this.crew) this.events.push({ kind: 'round', by: i, vs: i, tick });
    }
  };
