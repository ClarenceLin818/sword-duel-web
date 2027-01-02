// Road to the Shogun: one player, or up to four friends, on the way from a village through a castle town and up to the Shogun, past
// Peasants, Samurai, Archers, two Hatamoto, two Sumo and the Mountain Witch.
// The rules are Scout Island's (level-rules.js), in a Run (run.js) everything earned comes along, and on its own it starts with the levels
// one would have by then. What is different is here: one walks into the boss's arena on foot, through a great gate that is pushed open by
// hand and falls shut again behind whoever fights him,
// the witch, who counts as a boss of her own and whose poison stays with the players, the gate behind her hut that opens once she is
// beaten, and two chests.
import { STEP_SECONDS } from '../../rules/sim.js';
import { LEVEL_ENGINE_RULES, makeTrailLevel, objectSides } from '../../engines/level-rules.js';
import { SHOGUN } from './shogun/shogun.js';
import { noEffects, cureEffects } from '../../rules/effects.js';
import { OBJECTS } from './castle-objects.js';
import * as LAND from './castle-map.js';
import { registerLevel } from '../../definitions/registry.js';
// Whoever stands here, besides the boss.
import './peasant/peasant.js';
import './samurai/samurai.js';
import './hatamoto/hatamoto.js';
import './archer/archer.js';
import './sumo/sumo.js';
import './witch/witch.js';
import { arenaNumber } from '../../definitions/catalog.js';
import { GATE_PUSH } from '../../rules/gate-pushing.js';
const { MOBS, BOSS, GATES, GATE, DOOR, ground } = LAND,
  TOP = MOBS.length,
  HAG = MOBS.findIndex(mob => mob.kind === 'witch') + 1; // TOP: the Shogun's number. HAG: the witch's

export const CASTLE = {
  gate: { opens: 0.8 }, // how many seconds after the witch has fallen one can go through the gate behind her hut
  // The great gate. from: from here on, and wide: this far from the middle, one can push it. lets: the player lets go this long after the
  // last shove. reach: how far in front of the player the hands are. shuts: seconds it takes to fall shut. room: nobody may be this near to
  // its line then.
  doors: { from: 266.6, wide: 3.4, lets: 0.55, ...GATE_PUSH, shuts: 1.6, room: 3.9 },
  ring: 13.5,
  porch: 273.4,
  wing: 2.2, // where the Shogun can go: ring metres round the middle, and wing to each side of the way in, as far as porch
  inside: BOSS.at[0] - 13.4, // whoever is past this x is in the arena
};
const OPEN = DOOR.strain + DOOR.push + DOOR.swing; // so many seconds after somebody laid hands on it the gate stands open
// pushTime: seconds since they began to push the gate, or -1. actionFromX, actionFromZ, actionFromY: from where, and which way they looked
const ROAD = makeTrailLevel({
  land: LAND,
  objects: OBJECTS,
  map: arenaNumber('shogun'),
  tier: 3,
  far: DOOR.x + 1,
  boss: SHOGUN,
  keeps: { pushTime: -1, actionFromX: 0, actionFromY: 0, actionFromZ: 0 },
});
// The gate behind the hut and the great one as something nobody can look through, while they are shut.
let bars;
const barred = () =>
    (bars ??= [
      objectSides(
        GATES.map(({ at: [x, z], dir: [dirX, dirZ] }) => [
          0,
          1,
          x,
          ground(x, z) + GATE[2] / 2,
          z,
          0,
          (Math.atan2(dirZ, dirX) * 180) / Math.PI,
          0,
          ...GATE,
        ]),
      ),
      objectSides([[0, 1, DOOR.x, BOSS.up + DOOR.high / 2, 0, 0, 0, 0, DOOR.thick, 2 * DOOR.half, DOOR.high]]),
    ]),
  some = [[], [], [], []];
const far = (player, { at: [x, z] }) => Math.hypot(player.x - x, player.z - z),
  ease = x => {
    x = Math.min(1, Math.max(0, x));
    return x * x * (3 - 2 * x);
  },
  mix = (from, to, field) => from + (to - from) * field;
// How far inside the Shogun's ground a place is, in metres.
const within = (x, z) =>
  Math.max(
    CASTLE.ring - Math.hypot(x - BOSS.at[0], z - BOSS.at[1]),
    x < BOSS.at[0] ? Math.min(x - CASTLE.porch, CASTLE.wing - Math.abs(z)) : -99,
  );

export class CastleSim extends ROAD.Sim {
  // s.hag: seconds since the witch fell, or -1. s.doors: seconds since somebody laid hands on the great gate, or -1 while it is shut.
  // s.shuts: seconds since it began to fall shut, or -1. s.known: it has been open before.
  begin(weapons) {
    super.begin(weapons);
    Object.assign(this.state, { witchFallenTime: -1, gateOpeningTime: -1, gateClosingTime: -1, gateKnown: false });
  }
  arrive(i, row) {
    super.arrive(i, row);
    Object.assign(this.state.fighters[i], noEffects(), { pushTime: -1 });
  }
  get through() {
    return this.state.witchFallenTime >= CASTLE.gate.opens;
  }
  get gate() {
    const state = this.state;
    return state.gateClosingTime >= 0 ? -1 : state.gateOpeningTime;
  } // how far the great gate stands open, as land.open wants it. While it falls shut nobody gets through any more
  get shut() {
    const storey = +!this.through + 2 * !(this.gate > 2.5);
    return some[storey].length || !storey
      ? some[storey]
      : (some[storey] = [...(storey & 1 ? barred()[0] : []), ...(storey & 2 ? barred()[1] : [])]);
  }
  get arena() {
    return false;
  } // nothing but what stands there holds the players
  get dry() {
    return true;
  }

  // ---------- the land ----------
  isLord(fighter) {
    return fighter === this.state.fighters[TOP];
  }
  open(x, z, fighter) {
    if (fighter && this.isLord(fighter)) return within(x, z);
    if (fighter?.homePlace && x > DOOR.x - 1) return -1; // nobody else goes in to the Shogun
    return LAND.open(x, z, this.through, false, this.gate) ? 1 : -1;
  }
  bars(x, z, y, fighter) {
    return LAND.bars(x, z, y, this.through, this.gate) || (!!fighter?.onBossIsland && x > CASTLE.inside && within(x, z) < -0.8);
  } // nobody jumps out over the hedges
  keep(fighter, inside = 0) {
    const lord = this.isLord(fighter);
    if (!lord && fighter.lastX !== undefined) {
      this.clears(fighter);
      return super.keep(fighter, inside);
    }
    if (lord || fighter.x > DOOR.x) {
      // besides him also what the players throw
      const x = fighter.x - BOSS.at[0],
        z = fighter.z - BOSS.at[1],
        distance = Math.hypot(x, z),
        most = CASTLE.ring - inside;
      if (distance > most && (x > 0 || Math.abs(fighter.z) > CASTLE.wing - inside || fighter.x < CASTLE.porch + inside)) {
        const pointX = Math.max(CASTLE.porch + inside, fighter.x),
          pointZ = Math.max(inside - CASTLE.wing, Math.min(CASTLE.wing - inside, fighter.z)),
          ringX = BOSS.at[0] + (x * most) / distance,
          ringZ = BOSS.at[1] + (z * most) / distance;
        [fighter.x, fighter.z] =
          x < 0 &&
          pointX < BOSS.at[0] - 8 &&
          Math.hypot(pointX - fighter.x, pointZ - fighter.z) < Math.hypot(ringX - fighter.x, ringZ - fighter.z)
            ? [pointX, pointZ]
            : [ringX, ringZ];
      }
    }
    if (lord) {
      fighter.lastX = fighter.x;
      fighter.lastZ = fighter.z;
    }
  }
  // Whoever stands right behind the gate while it swings open is pushed back by it.
  clears(fighter) {
    const gate = this.gate;
    if (!fighter.onBossIsland || !(gate > 0 && gate < OPEN) || Math.abs(fighter.z) > DOOR.half + 1) return;
    const least = DOOR.x + Math.sin(LAND.doorAt(gate)) * DOOR.long + LAND.BODY + 0.25;
    if (fighter.x < least) fighter.x = fighter.lastX = least;
  }
  // Nobody follows a player into the arena, and nobody out there sees who is in it.
  within(move, player) {
    return !player.onBossIsland && super.within(move, player);
  }

  // ---------- the enemies ----------
  bind(kit, field) {
    super.bind(kit, field);
    if (field !== HAG - 1) return;
    const road = this;
    kit.most = player => road.most(player);
    kit.named = data => (kit.flung && data?.move === 'throw' ? { ...data, move: kit.flung } : data);
    kit.anyone = fnOf => road.crew.some(i => !road.rides(road.state.fighters[i]) && road.as(i, () => fnOf(road.p)));
  }
  // Whom the camera and the effects of a giant are about: the Shogun in his arena, otherwise the giant whom the player is up against.
  get giant() {
    const player = this.p;
    return player.onBossIsland ? TOP : this.state.fighters[player.lockedOnTo]?.isBoss ? player.lockedOnTo : TOP;
  }
  // Whose music plays: the Shogun's in his arena, the witch's while she is up against somebody near. Her last chord has time to ring out,
  // and so has the one for a player whom she beat.
  get tune() {
    const state = this.state,
      player = this.p,
      fighter = state.fighters[HAG];
    if (player.onBossIsland) return TOP;
    if (fighter.state === 'dead') return state.witchFallenTime < 8 ? HAG : 0;
    return this.lord === HAG || (player.state === 'dead' && player.lastHitBy === HAG) ? HAG : 0;
  }

  // ---------- two chests and the great gate ----------
  get usable() {
    return super.usable && !this.p.overLedges;
  }
  // Besides the chests: the great gate.
  get other() {
    const state = this.state,
      player = this.p,
      doors = CASTLE.doors;
    return this.gate < 0 &&
      state.gateClosingTime < 0 &&
      player.x > doors.from &&
      player.x < DOOR.x &&
      Math.abs(player.z) < doors.wide &&
      !this.crew.some(i => state.fighters[i].pushTime >= 0)
      ? this.chased && !this.god
        ? 'busy'
        : 'doors'
      : '';
  }
  get prompts() {
    return { doors: 'Push the gate open', busy: 'The gate only opens once nobody is after you' };
  }
  get news() {
    const hag = this.state.witchFallenTime;
    return hag >= 1.2 && hag < 4.4 ? 'witch' : '';
  }
  uses(what) {
    const player = this.p;
    if (what !== 'doors') return;
    Object.assign(player, {
      pushTime: 0,
      actionFromX: player.x,
      actionFromZ: player.z,
      actionFromY: player.facing,
      crouching: false,
      drinkTime: -1,
      armTime: -1,
    });
    this.set(player, 'push', { blockHeld: false, sprinting: false, attackPressedAt: -9, wantedDodge: '' });
  }
  // Nothing takes a player to the Shogun but their own feet.
  get atCannon() {
    return Infinity;
  }
  board() {}
  rides(player) {
    return player.pushTime >= 0;
  }
  // The player walks up, lays both hands on the leaves and strains, then walks them open step by step and gives them a last shove, as on
  // Kingsbell Road.
  carried() {
    const player = this.p,
      state = this.state,
      doors = CASTLE.doors,
      turn = Math.atan2(Math.sin(Math.PI / 2 - player.actionFromY), Math.cos(Math.PI / 2 - player.actionFromY));
    player.pushTime += STEP_SECONDS;
    player.stateTime += STEP_SECONDS;
    const time = player.pushTime - doors.comes,
      over = time - DOOR.strain - DOOR.push,
      x = DOOR.x + LAND.handAt(Math.min(LAND.doorAt(Math.max(0, time)), DOOR.slip))[0] - doors.reach;
    if (time > 0 && state.gateOpeningTime < 0) {
      state.gateOpeningTime = 0;
      state.gateKnown = true;
      this.say('doors');
    }
    if (time <= 0) {
      const eased = ease(player.pushTime / doors.comes);
      player.x = mix(player.actionFromX, x, eased);
      player.z = mix(player.actionFromZ, 0, eased);
    } else if (over < 0) {
      player.x = x;
      player.z = 0;
    }
    player.facing = player.actionFromY + turn * ease(player.pushTime / 0.6);
    player.lastX = player.x;
    player.lastZ = player.z;
    player.velocityX = player.velocityZ = 0;
    if (over > doors.lets) {
      player.pushTime = -1;
      this.set(player, 'free', { attackPressedAt: -9, wantedDodge: '', clip: '' });
    }
  }

  // ---------- what goes on besides the fighters ----------
  clocks() {
    super.clocks();
    const state = this.state,
      fighters = state.fighters,
      up = this.crew.filter(i => fighters[i].state !== 'dead');
    if (state.witchFallenTime >= 0 && state.witchFallenTime < 99) state.witchFallenTime += STEP_SECONDS;
    else if (state.witchFallenTime < 0 && fighters[HAG].state === 'dead') {
      state.witchFallenTime = 0;
      for (const i of this.crew) cureEffects(fighters[i]);
      this.events.push({ kind: 'lever', by: 0, vs: 0, tick: state.tick });
    }
    this.gates(up);
    this.J[HAG - 1].brews();
  }
  // Who is in the arena, and the great gate: it falls shut once the fight has begun and nobody stands in it, and a friend who comes later
  // pushes it open again. When nobody is left inside it stands open for good.
  gates(up) {
    const state = this.state,
      fighters = state.fighters,
      doors = CASTLE.doors;
    for (const i of up) {
      const player = fighters[i];
      if (!player.onBossIsland && player.x > CASTLE.inside && !this.rides(player)) {
        player.onBossIsland = true;
        player.lockedOnTo = TOP;
      } else if (player.onBossIsland && player.x < DOOR.x) player.onBossIsland = false;
    }
    if (state.gateOpeningTime >= 0 && state.gateOpeningTime < 99) state.gateOpeningTime += STEP_SECONDS;
    const inside = up.some(i => fighters[i].onBossIsland);
    if (state.gateClosingTime >= 0) {
      state.gateClosingTime += STEP_SECONDS;
      if (state.gateClosingTime >= doors.shuts) state.gateOpeningTime = state.gateClosingTime = -1;
    } else if (
      this.after(TOP) &&
      inside &&
      state.gateOpeningTime >= OPEN &&
      !up.some(i => Math.abs(fighters[i].x - DOOR.x) < doors.room && Math.abs(fighters[i].z) < DOOR.half + 1)
    ) {
      state.gateClosingTime = 0;
      this.events.push({ kind: 'shuts', by: 0, vs: 0, tick: state.tick });
    }
    if (state.gateKnown && !inside && state.gateOpeningTime < 0 && !up.some(i => this.rides(fighters[i]))) state.gateOpeningTime = OPEN;
  }
  revives(playerNo) {
    super.revives(playerNo);
    cureEffects(this.state.fighters[playerNo]);
  }
  round(i) {
    super.round(i);
    const state = this.state;
    if (state.gateKnown && state.phase === 'fight') {
      state.gateOpeningTime = OPEN;
      state.gateClosingTime = -1;
    }
  }
  // What the view draws: the gates, see castle-world.js.
  get shows() {
    const { witchFallenTime: hag, gateOpeningTime: doors, gateClosingTime: shuts } = this.state;
    return { witch: hag, doors, shuts: shuts < 0 ? 0 : shuts / CASTLE.doors.shuts };
  }
  // What a state that comes over the network has to hold besides Scout Island's.
  sound(state, us) {
    return (
      super.sound(state, us) &&
      [state.witchFallenTime, state.gateOpeningTime, state.gateClosingTime].every(Number.isFinite) &&
      typeof state.gateKnown === 'boolean' &&
      Array.isArray(state.fighters[HAG]?.knives) &&
      Array.isArray(state.fighters[HAG].clouds) &&
      Array.isArray(state.fighters[TOP]?.waves) &&
      us.every(player => ['pushTime', 'actionFromX', 'actionFromY', 'actionFromZ'].every(field => Number.isFinite(player[field])))
    );
  }
}
export const { seat, playerAt, clear } = ROAD;
registerLevel('castle', { Sim: CastleSim, seat });
