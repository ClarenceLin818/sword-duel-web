// Whom the player is locked on to: when the lock begins and ends, and how it moves from one enemy to the next.
import { chooseTarget } from './input.js';

export function createTargetLock({ G: game, input }) {
  const settings = game.S;
  // Whom the lock can move to now. On Scout Island also mobs who haven't noticed anybody, but those only if the player sees them.
  const inReach = () => {
    const reachable = game.sim.targets(game.me);
    return reachable.filter(i => game.fight.canLockOn(i));
  };
  // The one of these the player looks at most nearly. Whoever is after somebody comes first unless he is far off to the side.
  const ahead = list => {
    const state = game.sim.state,
      me = state.fighters[game.me],
      costOf = i => {
        const target = state.fighters[i],
          angle = Math.atan2(target.x - me.x, target.z - me.z) - game.sim.sight(me, target, game.yaw());
        return (
          Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle))) +
          Math.hypot(target.x - me.x, target.z - me.z) * 0.02 +
          (game.sim.after(i) ? 0 : 0.5)
        );
      };
    return [...list].sort((one, other) => costOf(one) - costOf(other))[0] ?? -1;
  };
  // The lock on Scout Island. The button takes any mob in view, and the lock ends with him. By itself the camera only locks on to the boss,
  // once he is after somebody. Asked for by Clarence.
  const grip = () => {
    const reachable = game.sim.targets(game.me),
      hot = reachable.filter(i => game.sim.chief(i) && game.sim.after(i)),
      take = i => {
        input.foe = game.gripped = i;
        input.locked = true;
        if (game.sim.chief(i)) game.relock = false;
      };
    if (!input.locked) {
      if (game.gripped >= 0 && !hot.length) game.relock = settings.aim === 'Locked on';
      game.gripped = -1;
      if (game.relock && hot.length) take(ahead(hot));
      return;
    }
    if (game.gripped < 0) {
      const i = ahead(reachable.filter(i => game.sim.after(i) || game.sim.inView(i)));
      if (i >= 0) return take(i);
    } else {
      const now = reachable.includes(input.foe) ? input.foe : game.gripped;
      if (reachable.includes(now)) {
        game.gripped = now;
        input.foe = now;
        return;
      }
      if (game.relock && hot.length) return take(hot[0]);
    }
    input.locked = false;
    input.foe = game.gripped = -1;
    if (!hot.length) game.relock = settings.aim === 'Locked on';
  };
  // The lock in a free-for-all or a team fight: it ends when the one it holds falls, instead of moving on to the next one.
  const holds = () => {
    const state = game.sim.state,
      now = game.gripped;
    game.gripped = -1;
    if (!input.locked || state.fighters[game.me].state === 'dead') return;
    if (state.fighters[now]?.state === 'dead' && game.sim.targets(game.me).length) {
      input.locked = false;
      input.foe = -1;
    } else game.gripped = game.foe;
  };
  // Locks on to the enemy the mouse is aimed at, if it has turned far enough towards one.
  const sway = () => {
    if (!input.off) return;
    const state = game.sim.state,
      me = state.fighters[game.me],
      reachable = inReach(),
      now = reachable.includes(input.foe) ? input.foe : game.foe,
      directionTo = i => Math.atan2(state.fighters[i].x - me.x, state.fighters[i].z - me.z),
      rest = reachable.filter(i => i !== now);
    if (!rest.length) {
      input.off = 0;
      return;
    }
    const change = chooseTarget(
      input.off,
      rest.map(i => {
        const angle = directionTo(now) - directionTo(i);
        return Math.atan2(Math.sin(angle), Math.cos(angle));
      }),
    );
    if (change.to >= 0) {
      input.foe = rest[change.to];
      input.off = change.off;
    }
  };
  // Locks on to the next enemy to the right (1) or left (-1) on the screen.
  const hop = direction => {
    const state = game.sim.state,
      me = state.fighters[game.me],
      reachable = inReach(),
      now = reachable.includes(input.foe) ? input.foe : game.foe,
      directionTo = i => Math.atan2(state.fighters[i].x - me.x, state.fighters[i].z - me.z),
      turn = i => ((((directionTo(now) - directionTo(i)) * direction) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const next = reachable.filter(i => i !== now).sort((one, other) => turn(one) - turn(other))[0];
    if (next != null) input.foe = next;
  };
  const ways = { grips: grip, holds }; // by what the mode says of its lock. In a duel there is only one to lock on to
  // Once per tick, after the buttons have been read.
  const update = () => {
    ways[game.fight.lock]?.();
    if (!ways[game.fight.lock]) input.hops = input.off = 0;
    else if (!input.locked) input.foe = -1;
    else {
      while (input.hops) {
        const direction = Math.sign(input.hops);
        input.hops -= direction;
        input.off = 0;
        hop(direction);
      }
      sway();
    }
  };
  return { update };
}
