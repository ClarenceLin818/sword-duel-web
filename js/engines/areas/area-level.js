// The rules of a level whose map is put together from areas (area.js): those of every level (level-rules.js), with a round arena that one
// is thrown into, and what lies behind it once the boss is beaten. A level of its own kind adds its rules on top.
import { STEP_SECONDS } from '../../rules/sim.js';
import { makeTrailLevel } from '../level-rules.js';
import { registerLevel } from '../../definitions/registry.js';
import { arenaNumber } from '../../definitions/catalog.js';
export const ARENA_RADIUS = 12; // how far one can go from the middle of the boss's ground
export const WAY_OPENS_AFTER = 3.2; // seconds after the boss has fallen that the way to the reward behind his ground is open
// map: from buildMap. arena: the id of the arena whose floor the boss has. boss: his kit. tier: see numbers.js. add: what is different in
// this
// level, a function that gets the class and gives back another.
export function makeLevel(map, { arena, boss, tier = 0, add = Sim => Sim, keeps }) {
  const { land } = map,
    { MOBS, BOSS } = land,
    FAR = map.far,
    ROAD = makeTrailLevel({ land, objects: map.objects, map: arenaNumber(arena), tier, far: FAR, boss, keeps }),
    inPit = (x, z) => ARENA_RADIUS - Math.hypot(x - BOSS.at[0], z - BOSS.at[1]);
  class Sim extends ROAD.Sim {
    // Is the boss beaten and the way behind his ground open? From then on nothing holds the players in there any more.
    get past() {
      return land.more && this.state.portalTime >= WAY_OPENS_AFTER;
    }
    get arena() {
      return !this.past;
    }
    get atTop() {
      const state = this.state,
        player = this.p;
      return (
        player.onBossIsland || (state.portalTime >= 0 && state.portalTime < WAY_OPENS_AFTER + 6 && player.x > FAR && player.cannonTime < 0)
      );
    } // the crowd is heard for a while longer
    open(x, z) {
      if (land.bridge && this.past && land.bridged(x, z)) return 1;
      return x > FAR ? (this.past && land.beyond(x, z) ? 1 : inPit(x, z)) : land.open(x, z, this.through) ? 1 : -1;
    }
    bars(x, z, y) {
      return (x > FAR ? this.past : land.bridge && land.beside(x, z)) ? !(this.open(x, z) > 0) : land.bars(x, z, y, this.through);
    }
    get stage() {
      return super.stage + 2 * this.past;
    }
    get shows() {
      return { past: this.state.portalTime };
    }
    keep(thing, inside = 0) {
      // something that isn't a fighter, such as the corner that the way of an axe bends about, has to stay in the pit
      if (thing.lastX !== undefined) return super.keep(thing, inside);
      const x = thing.x - BOSS.at[0],
        z = thing.z - BOSS.at[1],
        distance = Math.hypot(x, z),
        most = ARENA_RADIUS - inside;
      if (distance > most) {
        thing.x = BOSS.at[0] + (x * most) / distance;
        thing.z = BOSS.at[1] + (z * most) / distance;
      }
    }
    clocks() {
      super.clocks();
      if (land.bridge && this.past && this.state.portalTime - STEP_SECONDS < WAY_OPENS_AFTER)
        this.events.push({ kind: 'thump', by: 0, vs: 0, tick: this.state.tick });
      if (this.past) for (const i of this.crew) this.state.fighters[i].onBossIsland = false;
    }
    get giant() {
      const player = this.p;
      return player.cannonTime >= 0 || player.onBossIsland
        ? MOBS.length
        : this.state.fighters[player.lockedOnTo]?.isBoss
          ? player.lockedOnTo
          : MOBS.length;
    }
  } // whom the camera and the effects of a giant are about
  const level = { Sim: add(Sim), seat: ROAD.seat, playerAt: ROAD.playerAt, clear: ROAD.clear };
  registerLevel(map.id, level);
  return level;
}
