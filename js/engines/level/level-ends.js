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
      return !(this.s.act > 0) && up.length > 0 && up.every(i => this.s.f[i].state === 'dead');
    }
    // The friends whom this player can bring back by throwing a weapon at them.
    downed(i = this.me) {
      const fighters = this.s.f;
      return this.opts.run && this.many && this.s.phase === 'fight' && !(this.s.act > 0) && fighters[i].state !== 'dead'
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
      if (player.flyFor < 0 || player.restAt >= 0) return false;
      const all = this.downed();
      if (!all.length) return false;
      const judge = this.judge(player.mark),
        sin = Math.sin(player.flyA),
        cos = Math.cos(player.flyA),
        was = soars(player.w, player.flyFor, player.flyP, player.flyK),
        now = soars(player.w, player.flyFor + STEP_SECONDS, player.flyP, player.flyK);
      const hit = all
        .map(friendNo => {
          const friend = this.s.f[friendNo],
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
      player.flyFor += STEP_SECONDS;
      judge.drops(player, now.along + THROW_NUMBERS.rest.hit);
      this.revives(hit.j);
      return true;
    }
    revives(friendNo) {
      const friend = this.s.f[friendNo];
      this.s.falls++;
      friend.falls++;
      Object.assign(friend, {
        health: Math.max(1, Math.round(this.most(friend) * LEVEL_ENGINE_RULES.revive.health)),
        posture: 0,
        pause: 0,
        vx: 0,
        vz: 0,
        slide: 0,
        carry: 0,
        air: -1,
        dive: -1,
        aloft: false,
        sink: 0,
        skid: 0,
        sunk: -1,
        low: false,
        sip: -1,
        trig: -1,
        armed: true,
        flyFor: -1,
        restAt: -1,
        struck: 0,
        prey: -1,
        hitBy: -1,
        riposteTill: -9,
        guardLock: -9,
        lockUntil: -9,
      });
      this.set(friend, 'rise', { block: false, sprint: false, queued: -9, want: '', clip: '' });
      friend.t = LEVEL_ENGINE_RULES.revive.from;
      this.events.push({ kind: 'bonk', by: this.me, vs: friendNo, tick: this.s.tick });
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
      const state = this.s,
        run = !!this.opts.run;
      if (state.through) return this.departs(state.through - 1);
      if (run && this.won && state.portal < 0) {
        state.portal = 0;
        this.events.push({ kind: 'portal', by: 0, vs: TOP + 1, tick: state.tick });
      }
      const won = !run && this.won,
        lost = run ? this.fallen : !this.many && state.f[0].state === 'dead';
      if (!won && !lost) return;
      state.winner = state.last = won ? 0 : 1;
      if (won) state.wins[0]++;
      state.phase = 'end';
      state.t = 0;
      this.events.push({ kind: 'ko', by: won ? 0 : 1, vs: won ? TOP + 1 : 0, tick: state.tick });
    }
    departs(by) {
      const state = this.s;
      state.winner = state.last = 0;
      state.wins[0]++;
      state.phase = 'end';
      state.t = 0;
      this.events.push({ kind: 'through', by, vs: by, tick: state.tick });
    }
    // Seconds since everybody began to be taken away to the next map, or -1.
    get beams() {
      const state = this.s;
      return this.opts.run && state.winner === 0
        ? state.phase === 'end'
          ? state.t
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
      this.s.falls++;
      player.falls++;
      this.arrive(this.me, WEAPON_IDS.includes(weapon) ? WEAPON_IDS.indexOf(weapon) : weapon);
      if (this.s.portal >= 0) {
        const [x, z] = at(...land.PORTAL.at),
          returned = this.p;
        returned.x = returned.lx = returned.sx = x - 3;
        returned.z = returned.lz = returned.sz = z + LEVEL_ENGINE_RULES.rows[playerAt(this.me)] * 0.7;
        returned.top = this.arena;
      } /* once the portal is open nobody has to walk the whole way again */
      const left = this.mobs.filter(foeNo => this.stands(foeNo));
      this.p.foe = this.p.mark = this.closest(left);
      this.events.push({ kind: 'round', by: this.me, vs: this.me, tick: this.s.tick });
      if (this.many && this.stands(TOP + 1) && !this.crew.some(i => this.s.f[i].top || this.s.f[i].shot >= 0)) this.settle(TOP);
    }
    // Alone the others are back in their places too, as good as new. With friends they walk home when nobody is left whom they are after.
    // A Run that is lost is over instead.
    round([i]) {
      const state = this.s;
      if (this.opts.run) {
        state.phase = 'over';
        state.t = 0;
        state.again = this.none();
        this.events.push({ kind: 'over', by: 1, vs: 1, tick: state.tick });
        return;
      }
      state.phase = 'fight';
      state.t = 0;
      state.winner = -1;
      state.falls++;
      this.calls();
      state.falls--;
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
      const state = this.s,
        was = this.p;
      if (!this.god || state.phase !== 'fight' || was.state === 'dead') return;
      const { health, posture, bag, ready, spinReady } = was;
      this.calls();
      this.arrive(this.me, WEAPON_IDS.indexOf(was.w));
      Object.assign(this.p, { health, posture, bag, ready, spinReady, foe: 1, mark: 1 });
      this.p.foe = this.p.mark = this.closest(this.mobs.filter(foeNo => this.stands(foeNo)));
      this.events.push({ kind: 'round', by: this.me, vs: this.me, tick: state.tick });
    }
    match(input) {
      const { tick, f: fighters } = this.s,
        gone = this.seats.filter(i => fighters[i].gone);
      this.begin(input.map(i => i.weapon));
      this.s.tick = tick;
      this.be(0);
      for (const i of gone) this.quit(i);
      for (const i of this.crew) this.events.push({ kind: 'round', by: i, vs: i, tick });
    }
  };
