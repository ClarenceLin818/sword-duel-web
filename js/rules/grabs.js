// The grab: one set of rules for everybody who catches a player, holds them and lets them go, whoever it is. A type of attack, see
// attack-types.js. Asked for by Clarence, 30 Dec 2026:
// a wind-up, flashing red because no block and no parry helps, the player is caught and can't move, the camera comes closer, and it hurts
// more than a regular blow.
// The steps are always the same: he catches somebody ('grab'), does something to them with every blow of the hold ('hit'), they go where
// his hands go, and he lets them go ('drop').
// Meanwhile the player is in the state 'held', and f.caught says how far away they were when he caught them. How it looks: GRAB_VIEWS in
// registry.js, warningStrength in sim.js, clasp in view.js.
//
// What a kit brings (boss.js has these rules built in, so that is all it takes):
// grabs: { <move>: { hold: the move that follows. reach: [how far in front of him it catches somebody, between the two middles, how far to
// either side, and from where on] } }
// holds: { <move>: {
//   release: when he lets go. lands: when somebody dies whom this has killed, if that is sooner. ahead(t, from): how far in front of him
//   they are at second t.
//   lies: [how long they lie, until when they can't block, the clip of it], or nothing if they come down on their feet. slides: how far
//   they slide then.
//   lost: { lies, slides }: the same when something made him let go. then: moves that follow at once.
//   stares: they look at him, even with a free camera. calm: its blows don't shake the picture like heavy ones. pause(t): how long
//   everything stands still at a blow at second t.
//   eye: a place of its own for the camera, see view.js } }
// What it hurts are the hits of the hold's clip, from numbers.js. The hits of the grab itself cost nothing.
import { STEP_SECONDS, FIGHT_RULES } from './sim.js';

// How a player is who has just been caught.
export const HELD_STATE = {
  block: false,
  guardUntil: -9,
  queued: -9,
  want: '',
  clip: '',
  sprint: false,
  slide: 0,
  air: -1,
  dive: -1,
  carry: 0,
  riposteTill: -9,
  lockUntil: -9,
  guardLock: -9,
  vx: 0,
  vz: 0,
};

// ---------- the steps, for any kind of fight ----------
// The fighter catches the player.
export function catchPlayer(sim, player, fighter, move) {
  fighter.caught = sim.span();
  sim.set(player, 'held', HELD_STATE);
  sim.emit('grab', 0, { move });
  return 'grab';
}

// One blow to somebody in his hands. In God mode it is seen and heard, and nothing else.
export function squeezePlayer(sim, player, move, { damage, calm, pause = 0 }) {
  const { god } = sim,
    state = sim.s;
  if (!sim.opts.endless) player.health = Math.max(0, player.health - damage);
  if (!god) {
    player.flash = 0;
    player.calmAt = state.now;
    if (pause) state.freeze = Math.max(state.freeze, pause);
  }
  sim.emit('hit', 0, {
    move,
    damage,
    heavy: !calm,
    dist: sim.dist(),
    was: 'held',
    steady: false,
    posture: 0,
    broke: false,
    ...(god && { god: true }),
  });
  return 'hit';
}

// He lets go of the player. Someone he has killed falls just the same.
export function releasePlayer(sim, player, move, { lies, slides = 0 }) {
  player.block = false;
  if (player.health <= 0) sim.set(player, 'dead');
  else if (!lies) sim.set(player, 'free', { queued: -9 });
  else {
    const [hitFor, hitGuard, from] = lies;
    sim.set(player, 'hit', { hitFor, hitGuard, from, queued: -9 });
    player.slide = slides;
  }
  sim.emit('drop', 0, { move });
}

// ---------- for everybody who fights by the bosses' rules ----------
export const withGrabs = Base =>
  class extends Base {
    grabs(move) {
      return this.kit.grabs?.[move];
    }
    // What he does to somebody in his hands at the moment, or nothing.
    holding(fighter) {
      return fighter.giant && fighter.state === 'attack' ? this.kit.holds?.[fighter.move] : undefined;
    }
    covered(foe) {
      return !!this.holding(foe) || super.covered(foe);
    }
    strikes(fighter, foe, moveData, index) {
      if (this.holding(fighter)) return foe.state === 'held';
      // whoever is in his hands already, and a moment that only makes something happen
      if (foe.state === 'held' || moveData.hits[index].by === 'none') return false;
      const grab = this.grabs(fighter.move);
      return grab ? this.within(fighter, foe, grab.reach, grab.reach[2]) : super.strikes(fighter, foe, moveData, index);
    }
    resolve(i, move) {
      const grab = i === 1 && this.grabs(move),
        hold = i === 1 && this.kit.holds?.[move];
      if (!grab && !hold) return super.resolve(i, move);
      const [player, fighter] = this.s.f;
      if (fighter.move !== move) return ''; // he has just caught somebody else: he has only two hands
      if (hold)
        return this.infects(
          1,
          move,
          squeezePlayer(this, player, move, { damage: this.blow(fighter, move).damage, calm: hold.calm, pause: hold.pause?.(fighter.t) }),
        );
      if (this.all) fighter.target = this.who;
      fighter.moves = '';
      catchPlayer(this, player, fighter, move);
      this.begins(fighter, player, grab.hold);
      fighter.moves = this.kit.holds[grab.hold].then || '';
      return 'grab';
    }
    // Whoever he holds goes where his hands go.
    during(fighter, moveData, quick) {
      const hold = this.holding(fighter),
        player = this.s.f[0];
      if (!hold) return super.during(fighter, moveData, quick);
      if (player.state !== 'held') return;
      if (fighter.t >= hold.release - 1e-6 || (player.health <= 0 && fighter.t >= hold.lands - 1e-6))
        return releasePlayer(this, player, fighter.move, hold);
      this.brings(player, fighter, hold.ahead(fighter.t, fighter.caught));
      player.slide = 0;
      if (hold.stares) player.face = Math.atan2(-Math.sin(fighter.face), -Math.cos(fighter.face));
      else if (!player.loose) player.face = this.toward(player, fighter);
      this.keep(player, 0);
    }
    giant(fighter, foe, idle) {
      const was = fighter.move;
      super.giant(fighter, foe, idle);
      if (foe.state !== 'held' || this.holding(fighter)) return;
      const move = this.kit.holds?.[was] ? was : Object.keys(this.kit.holds || {})[0];
      if (move) releasePlayer(this, foe, move, this.kit.holds[move].lost);
    } // something made him let go
  };
