// Kingsbell Road: one player, or up to four friends, on the way from the fields up to Sir Brightmane, past Knights, Wizards and two Mounted
// Knights.
// The rules are Scout Island's (level-rules.js), in a Run (run.js) everything earned comes along, and on its own it starts with the levels
// one would have by then. What is different is here: a tower with floors above each other, land beside the ways that one gets on to by
// jumping down, three chests, and what opens once Sir Brightmane is beaten: a drawbridge back and the doors of his castle.
import { toolsReady } from '../../rules/player-tools.js';
import { STEP_SECONDS, JUMP, WEAPON_STATS, FIGHT_RULES, heightAfterJump } from '../../rules/sim.js';
import { flight } from '../../definitions/throw-rules.js';
import { LEVEL_ENGINE_RULES, makeTrailLevel } from '../../engines/level-rules.js';
import { BRIGHTMANE } from './brightmane/brightmane.js';
import { LAND, OBJECTS } from './kingdom-map.js';
import {
  THRONE_TIMES,
  ROAR_TIMES,
  LOOTING_TIMES,
  draggedBodyAt,
  bodyRestingPlace,
  WATCHING_PLACES,
  KNEELING_PLACES,
  FINAL_FIGHT_RING,
  toWorld,
  fromWorld,
  playerPlaceAt,
  walkDownAt,
  lootingPhaseAt,
  looterPlaceAt,
  haulDistanceAt,
} from './throne/throne.js';
import { ThroneFight, ThronePair } from './throne/throne-fight.js';
import { registerLevel } from '../../definitions/registry.js';
// Whoever stands here, besides the boss.
import './knight/knight.js';
import './wizard/wizard.js';
import './grand-wizard/grand-wizard.js';
import './mounted/mounted.js';
import { arenaNumber } from '../../definitions/catalog.js';
import { GATE_PUSH } from '../../rules/gate-pushing.js';
const { MOBS, BOSS, LEVER2, BRIDGE, DOOR, CAVE, ROOF, RIM, LAST, ground, storey, stand, floorAt } = LAND,
  TOP = MOBS.length,
  FAR = 270,
  // TOP: Sir Brightmane's number. FAR: past this x lies Kingsbell Square. SQUARE: how far one can go from its middle while he stands
  SQUARE = 12;
// What a player can be doing in the scenes round the throne. Nobody moves by their own buttons then. What a new scene adds belongs in here,
// or a friend's browser refuses the host's state.
const SCENES = ['crown', 'reign', 'kneel', 'roar', 'descend', 'loot', 'haul', 'dragged'];

export const KINGDOM = {
  // how close one has to stand to the lever of the drawbridge, which works both ways and answers again once the bridge stands still
  bridge: { near: 3.2 },
  // from here on, and this far from the middle, one can push the castle's doors. lets: the player lets go this long after the last shove.
  // The rest is in gate-pushing.js, which both great gates share
  doors: { from: 367.4, wide: 3.6, lets: 0.55, ...GATE_PUSH },
  // near: how close to the king one gets the prompt. most: whoever attacks him from further off begins the end from this far in front of
  // him. arc, strikes: a blow counts as one at him if he is this nearly ahead (a cosine) and at most this much further off than it reaches.
  // A blow counts from 0.6 of the way to its hit, because without a lock a lunge can go past him. line: the same for a thrown weapon, how
  // far it may pass from his middle, in metres
  throne: { near: 2.6, most: 3, arc: 0.35, strikes: 0.55, line: 1 },
  // With friends, once the king is dead. asks: how many seconds the others have to choose, and then they bend the knee. take, kneel: the
  // numbers for the map that mean the two answers. walk: how fast one goes to kneel. ready: seconds before the fight begins, fallen: and
  // after it is decided.
  vow: { asks: 10, take: 9, kneel: 8, walk: 1.9, ready: 3, fallen: 2.4 },
  hop: { takes: 0.75, over: 0.9 }, // back over a wall on to a way: how many seconds it takes. Anything lower than over is an ordinary jump
};
// What a player has here besides Scout Island's, all numbers. storey: the storey of the tower. safeStorey: the one of the place they are
// put back to.
// climbTime, pushTime: seconds since they began to climb over a wall, or to push the doors, or -1. actionFromX, actionFromY, actionFromZ:
// from where. climbToX, climbToY, climbToZ: to where.
// climbHeight: how high the wall is.
const OWN = {
    storey: 0,
    safeStorey: 0,
    climbTime: -1,
    pushTime: -1,
    actionFromX: 0,
    actionFromY: 0,
    actionFromZ: 0,
    climbToX: 0,
    climbToY: 0,
    climbToZ: 0,
    climbHeight: 0,
    throneChoice: 0,
    kneelPlace: -1,
  },
  WORLD = ['bossFallenTime', 'bridgeLoweringTime', 'bridgeRaisingTime', 'gateOpeningTime', 'crowningTime'];
// throneChoice: 0 they haven't chosen, 1 they fight for the throne, 2 they bend the knee. kneelPlace: their place among those who kneel, or
// -1.
// What happens once the king is dead: 0 nothing yet, 1 the others choose, 5 if anybody wants the crown, the challengers roar one after the
// other, then the first player steps down from the throne and roars too, 2 they fight, each against all others, 3 the last one standing
// takes the crown off the first player's body, drags the beaten ones to the platform and sits down, 4 the last shot. If nobody wants it, 4
// comes right after 1. Asked for by Clarence: one who wants it is enough for a fight.
const ACT = { choose: 1, fight: 2, takes: 3, last: 4, roar: 5 },
  COURT = {
    throneAct: 0,
    throneActTime: 0,
    rulerIndex: -1,
    heirIndex: -1,
    fightDecidedTime: -1,
    crownSource: 0,
    draggedPlayers: 0,
    playersFaceUp: 0,
  };
const ROAD = makeTrailLevel({ land: LAND, objects: OBJECTS, map: arenaNumber('kingdom'), tier: 2, far: FAR, boss: BRIGHTMANE });
const far = (player, { at: [x, z] }) => Math.hypot(player.x - x, player.z - z),
  away = (x, z) => Math.hypot(x - CAVE.mid[0], z - CAVE.mid[1]),
  ease = x => {
    x = Math.min(1, Math.max(0, x));
    return x * x * (3 - 2 * x);
  },
  mix = (from, to, field) => from + (to - from) * field;
const resting = i => ({
  ...i,
  attack: false,
  block: false,
  rematch: false,
  dash: false,
  roll: false,
  jump: false,
  sprint: false,
  forward: 0,
  side: 0,
  map: 0,
  tool: 0,
  item: 0,
  loose: true,
}); // nobody does anything while somebody takes the throne
const NOW = {}; // the same object each time, because it is asked for very often

export class KingdomSim extends ROAD.Sim {
  // s.since: seconds since Sir Brightmane fell, or -1. s.bridge, s.lift, s.doors: seconds since the drawbridge began to come down, or to go
  // up again, and since somebody laid hands on the doors, or -1. s.crown: seconds since somebody began to take the throne, see throne.js,
  // or -1.
  // s.act: see ACT, and s.span: seconds since it began. s.reign: who sits on the throne, or -1. s.heir: who won the fight for it, or -1.
  // s.fell: seconds since the fight for it was decided, or -1.
  // s.prize: where the winner of the fight gets the crown, 1 off the seat because whoever wore it has left, 2 they wear it already, 3 off
  // the first player's body. s.hauls: the numbers of the players they drag away, one bit each. s.backs: the same for those who lie face up.
  begin(weapons) {
    super.begin(weapons);
    for (const field of WORLD) this.state[field] = -1;
    Object.assign(this.state, COURT);
  }
  arrive(i, row) {
    super.arrive(i, row);
    Object.assign(this.state.fighters[i], OWN, { outsideTower: false });
  }
  settle(field) {
    super.settle(field);
    const fighter = this.state.fighters[field + 1];
    fighter.storey = MOBS[field].up || 0;
    fighter.staysOnRoof = MOBS[field].kind === 'grandwizard';
  } // staysOnRoof: he never leaves the roof, not even by the stairs
  // The square holds everyone as long as he stands. What is open afterwards, see `after` in kingdom-endzone.js.
  get arena() {
    return !(this.state.bossFallenTime >= 0);
  }
  get vows() {
    return KINGDOM.vow;
  } // the two answers to the question on the throne, as numbers for the map
  get freed() {
    const state = this.state;
    if (!(state.bossFallenTime >= 0)) return null;
    NOW.bridge = state.bridgeLoweringTime;
    NOW.lift = state.bridgeRaisingTime;
    NOW.doors = state.gateOpeningTime;
    return NOW;
  }
  get dry() {
    return true;
  }

  // ---------- the land ----------
  open(x, z, fighter) {
    if (x > FAR && this.arena) return SQUARE - Math.hypot(x - BOSS.at[0], z - BOSS.at[1]);
    const up = fighter?.storey || 0;
    if (fighter?.staysOnRoof && !(away(x, z) < RIM.in && LAND.deck(x, z, LAST) === ROOF.floor)) return -1;
    return LAND.open(x, z, this.through, false, this.freed, up) ? 1 : -1;
  }
  bars(x, z, y, fighter) {
    return LAND.bars(x, z, y, this.through, fighter && !(fighter.storey === LAST && away(x, z) >= RIM.out) ? fighter.storey || 0 : 0);
  }
  // Whoever is on one floor of the tower can't get at somebody on another.
  shares(placeX, placeZ) {
    return (placeX.storey || 0) === (placeZ.storey || 0) || this.level(placeX, placeZ);
  }
  // Beside the ways one can be anywhere but in something, and where the hill ends one falls.
  passes(x, z, fighter) {
    return super.passes(x, z, fighter) || (!!fighter.outsideTower && !LAND.lost(x, z) && this.bears(x, z, fighter));
  } // also over the land beside the ways, for somebody who is out there
  bears(x, z, fighter) {
    if (this.open(x, z, fighter) > 0) return true;
    if (!fighter?.outsideTower) return false;
    const hit = stand(fighter, x, z);
    return hit < 90 && !this.bars(x, z, hit, fighter);
  }
  holds(x, z, top, fighter) {
    if (top) return true;
    if (x > FAR && this.arena) return false;
    if (fighter?.storey || away(x, z) < CAVE.r) return this.open(x, z, fighter) > 0;
    if (!fighter?.outsideTower) return super.holds(x, z, top, fighter);
    if (LAND.lost(x, z)) return true; // there is no staying, see lands
    const offRoad = floorAt(x, z).d;
    if (offRoad <= 0) return this.open(x, z, fighter) > 0;
    const entry = LAND.wild(x, z, fighter.overLedges ? fighter.jumpedFromHeight + heightAfterJump(fighter) + 0.5 : -1e9);
    if (entry.slip || entry.h > 90) return false;
    return offRoad < 1.05 || super.holds(x, z, top, fighter);
  }
  // Over an edge: off the wall round the roof, down the hill, or off the watch platform. Everywhere else a wall stands at the edge of a
  // way.
  ledge(fighter, x, z, placeX, y) {
    if (this.bars(x, z, y, fighter) || !this.may(fighter, x, z)) return false;
    const hit = stand(fighter, x, z);
    return hit <= y - 0.4 || (hit <= y + 0.05 && hit - stand(fighter, x + Math.sin(placeX) * 0.45, z + Math.cos(placeX) * 0.45) > 0.75);
  }
  // From a way nobody gets out over the wall beside it. One comes out there only from above.
  may(fighter, x, z) {
    return (
      fighter.outsideTower ||
      (fighter.storey === LAST ? away(x, z) > RIM.in - 0.45 || this.open(x, z, fighter) > 0 : this.open(x, z, fighter) > 0)
    );
  }
  keep(fighter, inside = 0) {
    // Besides fighters there are thrown weapons. They have to stay in the square.
    if (fighter.lastX === undefined) {
      if (fighter.x > FAR && this.arena) {
        const x = fighter.x - BOSS.at[0],
          z = fighter.z - BOSS.at[1],
          distance = Math.hypot(x, z),
          most = SQUARE - inside;
        if (distance > most) {
          fighter.x = BOSS.at[0] + (x * most) / distance;
          fighter.z = BOSS.at[1] + (z * most) / distance;
        }
      }
      return;
    }
    super.keep(fighter, inside);
    if (fighter.storey === undefined) return;
    const up = storey(fighter.x, fighter.z, fighter.storey);
    if (fighter.storey === LAST && !up && fighter.outsideTower !== undefined) fighter.outsideTower = true;
    fighter.storey = up;
    if (!fighter.outsideTower || fighter.overLedges) return;
    if (this.open(fighter.x, fighter.z, fighter) > 0) fighter.outsideTower = false;
    else if (LAND.lost(fighter.x, fighter.z) && fighter.state !== 'dead') {
      this.set(fighter, 'jump', { attackPressedAt: -9 });
      Object.assign(fighter, {
        stateTime: JUMP.leave,
        airTime: JUMP.launch / JUMP.gravity,
        diveStart: -1,
        overLedges: true,
        walkedOff: false,
        sunkTime: 0,
        velocityX: 0,
        velocityZ: 0,
      });
      fighter.jumpedFromHeight = stand(fighter) - heightAfterJump(fighter);
      this.say('sink', { sea: LAND.ravine(fighter.x, fighter.z) < 5 });
    }
  }
  // Where somebody is put back who falls off the map: also which storey that was.
  footing(fighter, x, z) {
    if (
      (fighter.outsideTower && LAND.lost(x, z)) ||
      !this.bears(x, z, fighter) ||
      (Math.hypot(fighter.safeX - x, fighter.safeZ - z) < 6 &&
        Math.abs(ground(fighter.safeX, fighter.safeZ, fighter.safeStorey) - stand(fighter, x, z)) < 2.5)
    )
      return [fighter.safeX, fighter.safeZ];
    fighter.safeStorey = fighter.storey;
    return [x, z];
  }
  minds(player) {
    if (
      this.state.tick % 10 === 0 &&
      player.state === 'free' &&
      player.airTime < 0 &&
      !(player.outsideTower && LAND.lost(player.x, player.z)) &&
      this.bears(player.x, player.z, player) &&
      this.holds(player.x, player.z, false, player)
    ) {
      player.safeX = player.x;
      player.safeZ = player.z;
      player.safeStorey = player.storey;
    }
  }
  fetchBack(player) {
    const was = player.sunkTime >= 0 && player.overLedges && player.state !== 'dead';
    super.fetchBack(player);
    if (!was || player.sunkTime >= 0) return;
    player.storey = player.safeStorey;
    player.outsideTower = false;
    player.outsideTower = !player.storey && this.open(player.x, player.z, player) <= 0;
  }

  // ---------- back over a wall on to a way ----------
  // Out there the button for jumping also takes one over the wall beside a way, however high it is.
  stoop(i) {
    const player = this.p;
    if (player.outsideTower && i.jump && player.state === 'free' && player.airTime < 0 && !player.isPaused && this.climbs())
      return { ...i, jump: false, attack: false, block: false, dash: false, roll: false, forward: 0, side: 0 };
    return super.stoop(i);
  }
  climbs() {
    const player = this.p,
      y = stand(player),
      to = LAND.over(player.x, player.z, player.facing, this.through);
    if (!to || to[2] < y + KINGDOM.hop.over || this.open(to[0], to[1], { storey: 0 }) <= 0) return false;
    Object.assign(player, {
      climbTime: 0,
      actionFromX: player.x,
      actionFromY: y,
      actionFromZ: player.z,
      climbToX: to[0],
      climbToZ: to[1],
      climbToY: ground(to[0], to[1]),
      climbHeight: to[2],
      crouching: false,
      drinkTime: -1,
      armTime: -1,
    });
    this.set(player, 'jump', { attackPressedAt: -9, sprinting: false });
    this.say('jump');
    return true;
  }
  hops() {
    const player = this.p,
      hop = KINGDOM.hop;
    player.climbTime += STEP_SECONDS;
    const share = Math.min(1, player.climbTime / hop.takes),
      most = Math.max(player.climbHeight, player.actionFromY + 0.6),
      y =
        share < 0.45
          ? player.actionFromY + (most - player.actionFromY) * (1 - (1 - share / 0.45) ** 2)
          : most + (player.climbToY - most) * ((share - 0.45) / 0.55) ** 2;
    player.x = player.lastX = mix(player.actionFromX, player.climbToX, share);
    player.z = player.lastZ = mix(player.actionFromZ, player.climbToZ, share);
    player.velocityX = player.velocityZ = 0;
    Object.assign(player, {
      overLedges: true,
      sunkTime: -1,
      diveStart: -1,
      airTime: JUMP.launch / JUMP.gravity,
      stateTime: Math.min(JUMP.land, JUMP.leave + share * (JUMP.land - JUMP.leave)),
    });
    player.jumpedFromHeight = y - heightAfterJump(player);
    if (share < 1) return;
    Object.assign(player, { climbTime: -1, overLedges: false, outsideTower: false, storey: 0, airTime: -1, groundBelow: 0, skidTime: 0 });
    this.set(player, 'free', { attackPressedAt: -9, wantedDodge: '', clip: '' });
    this.say('land');
  }
  // ---------- the doors of the castle ----------
  // The player walks up, lays both hands on the leaves and strains, then walks them open step by step and gives them a last shove. s.doors
  // begins when the hands are on them.
  heaves() {
    const player = this.p,
      state = this.state,
      doors = KINGDOM.doors,
      turn = Math.atan2(Math.sin(Math.PI / 2 - player.actionFromY), Math.cos(Math.PI / 2 - player.actionFromY));
    player.pushTime += STEP_SECONDS;
    player.stateTime += STEP_SECONDS;
    const time = player.pushTime - doors.comes,
      over = time - DOOR.strain - DOOR.push,
      x = DOOR.x + LAND.handAt(Math.min(LAND.doorAt(Math.max(0, time)), DOOR.slip))[0] - doors.reach;
    if (time > 0 && state.gateOpeningTime < 0) {
      state.gateOpeningTime = 0;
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
  // ---------- the king and his throne ----------
  // Whom the camera shows, for everyone: the player who takes the throne, and at the very end the one who has it. Otherwise -1.
  get kinged() {
    const state = this.state;
    return state.throneAct === ACT.roar
      ? this.roaring[0]
      : state.throneAct === ACT.last
        ? state.fighters[state.rulerIndex]?.hasLeft
          ? -1
          : state.rulerIndex
        : state.throneAct === ACT.takes
          ? state.heirIndex
          : state.crowningTime >= 0 && !state.throneAct
            ? (this.crew.find(i => state.fighters[i].state === 'crown') ?? -1)
            : -1;
  }
  get closing() {
    return this.state.throneAct === ACT.last ? this.state.throneActTime : -1;
  } // seconds since the last shot began, or -1
  // Those who fight for the crown. The first player is one of them as soon as anybody else wants it.
  get rivals() {
    const { rulerIndex: reign, fighters: fighter } = this.state,
      seats = this.seats.filter(i => i !== reign && fighter[i].throneChoice === 1 && !fighter[i].hasLeft);
    return fighter[reign]?.throneChoice === 1 && !fighter[reign].hasLeft ? [...seats, reign] : seats;
  } // the first player comes last
  // Who roars, for how many seconds already, and as which of them. Before their own turn the first player steps down from the throne, and
  // the seconds are below zero.
  get roaring() {
    const rivals = this.rivals,
      last = rivals.length - 1,
      time = this.state.throneActTime - STEP_SECONDS + 1e-6,
      field = Math.min(last, Math.floor(time / ROAR_TIMES.each)),
      own = rivals[last] === this.state.rulerIndex && field === last;
    return [rivals[field] ?? -1, time - field * ROAR_TIMES.each - (own ? ROAR_TIMES.down : 0), field];
  }
  // What the winner does, see lootingPhaseAt in throne.js, and whom they drag away.
  get felled() {
    return this.seats.filter(i => (this.state.draggedPlayers >> playerAt(i)) & 1);
  }
  // Does this one lie face up? For each of the beaten it is as likely as not, asked for by Clarence. It comes from the moment the fight
  // ended, so it is the same on every screen.
  upturned(i) {
    return !!((this.state.playersFaceUp >> playerAt(i)) & 1);
  }
  toss(i) {
    let hit = Math.imul(this.state.tick + 1, 0x9e3779b1) ^ Math.imul(playerAt(i) + 1, 0x85ebca6b);
    hit = Math.imul(hit ^ (hit >>> 16), 0x7feb352d);
    hit = Math.imul(hit ^ (hit >>> 15), 0x846ca68b);
    return (hit ^ (hit >>> 16)) & 1;
  }
  get reaping() {
    const state = this.state;
    return state.throneAct === ACT.takes
      ? lootingPhaseAt(state.throneActTime - STEP_SECONDS, state.crownSource === 3, this.felled.length)
      : ['', 0, 0];
  }
  get how() {
    const state = this.state;
    return state.heirIndex < 0 ? 0 : state.crownSource === 1 ? 1 : 2;
  } // which way they sit down, see playerPlaceAt
  get fights() {
    return this.state.throneAct === ACT.fight;
  }
  // Does this player still have to choose? And how many seconds are left for it.
  get asked() {
    const state = this.state,
      player = this.p;
    return (
      state.phase === 'fight' && state.throneAct === ACT.choose && !player.throneChoice && !player.hasLeft && this.me !== state.rulerIndex
    );
  }
  get left_() {
    return Math.max(0, KINGDOM.vow.asks - this.state.throneActTime);
  }
  get dais() {
    return ground(...toWorld(2));
  }
  // One press in front of the king begins it, and so does any attack on him: a blow, a thrown weapon, the shotgun.
  crowns() {
    const player = this.p,
      state = this.state,
      [fighter, z] = fromWorld(player.x, player.z),
      placeX = Math.atan2(z, Math.max(0.1, fighter)),
      distance = Math.min(Math.hypot(fighter, z), KINGDOM.throne.most),
      near = Math.max(distance * Math.cos(placeX), 1.1);
    if (state.crowningTime >= 0 || state.phase !== 'fight') return;
    const [x, y] = toWorld(near, Math.max(-2, Math.min(2, distance * Math.sin(placeX))));
    Object.assign(player, {
      x,
      z: y,
      lastX: x,
      lastZ: y,
      actionFromX: x,
      actionFromZ: y,
      actionFromY: player.facing,
      velocityX: 0,
      velocityZ: 0,
      slideLeft: 0,
      armed: true,
      flyTime: -1,
      restAt: -1,
      overLedges: false,
      airTime: -1,
      groundBelow: 0,
      skidTime: 0,
      pauseLeft: 0,
      crouching: false,
      drinkTime: -1,
      armTime: -1,
      pushTime: -1,
    });
    this.set(player, 'crown', { blockHeld: false, sprinting: false, attackPressedAt: -9, wantedDodge: '', clip: '' });
    state.crowningTime = 0;
    this.say('crown', { w: player.weapon });
  }
  // Does what this player does now strike the king?
  strikes(player) {
    const throne = KINGDOM.throne,
      [x, z] = toWorld(0),
      offX = x - player.x,
      offZ = z - player.z,
      distance = Math.hypot(offX, offZ),
      ahead = (offX * Math.sin(player.facing) + offZ * Math.cos(player.facing)) / (distance || 1);
    if (player.flyTime >= 0) {
      const sin = Math.sin(player.flyAngle),
        cos = Math.cos(player.flyAngle),
        movedX = x - player.flyX,
        movedZ = z - player.flyZ,
        along = movedX * sin + movedZ * cos;
      if (
        along > 0 &&
        Math.abs(movedX * cos - movedZ * sin) <= throne.line &&
        Math.max(
          flight(player.weapon, player.flyTime).along,
          player.restAt >= 0 ? (player.restX - player.flyX) * sin + (player.restZ - player.flyZ) * cos : 0,
        ) >=
          along - 1.5
      )
        return true;
    }
    if (player.armTime >= 0 && player.toolFired && player.armTime < LEVEL_ENGINE_RULES.gun.free)
      return (
        distance - FIGHT_RULES.radius <= LEVEL_ENGINE_RULES.gun.far &&
        Math.acos(Math.min(1, ahead)) <= LEVEL_ENGINE_RULES.gun.arc + Math.asin(Math.min(1, FIGHT_RULES.radius / Math.max(distance, 0.01)))
      );
    if (player.state !== 'attack' || player.move === 'throw') return false;
    const move = this.judge(player.sureTarget).move(player);
    return (
      !!move &&
      player.stateTime >= (move.ahead ?? move.hit) * 0.6 &&
      player.stateTime <= move.end + 1e-6 &&
      distance <= move.reach + throne.strikes &&
      ahead >= throne.arc
    );
  }
  // One step of it. Friends who are in the hall step aside and watch.
  crowned() {
    const player = this.p,
      state = this.state,
      field = playerPlaceAt(
        state.crowningTime,
        [...fromWorld(player.actionFromX, player.actionFromZ), player.actionFromY],
        WEAPON_STATS[player.weapon].type,
        this.how,
      ),
      [x, z] = toWorld(field.f, field.z);
    player.stateTime += STEP_SECONDS;
    player.velocityX = player.velocityZ = 0;
    player.x = player.lastX = x;
    player.z = player.lastZ = z;
    player.facing = field.yaw;
    if (state.throneAct || state.phase !== 'fight' || state.crowningTime > 1.4) return;
    for (const i of this.crew) {
      const fighter = state.fighters[i],
        [placeX, placeZ] = toWorld(...WATCHING_PLACES[playerAt(i)]);
      if (fighter === player || fighter.x < 396 || fighter.state === 'dead' || fighter.hasLeft) continue;
      if (fighter.state !== 'free') this.set(fighter, 'free', { blockHeld: false, attackPressedAt: -9, wantedDodge: '', clip: '' });
      const share = 1 - Math.exp(-STEP_SECONDS * 5);
      fighter.x = fighter.lastX = mix(fighter.x, placeX, share);
      fighter.z = fighter.lastZ = mix(fighter.z, placeZ, share);
      fighter.velocityX = fighter.velocityZ = 0;
      fighter.facing = Math.atan2(toWorld(0)[0] - fighter.x, toWorld(0)[1] - fighter.z);
    }
  }
  // Once the player sits, the others choose, if there are any, and otherwise comes the last shot.
  ends() {
    const state = this.state,
      i = this.kinged;
    if (state.phase !== 'fight' || state.crowningTime < 0) return;
    if (i < 0) return this.closes();
    if (state.crowningTime < THRONE_TIMES.total) return;
    state.crowningTime = THRONE_TIMES.total;
    state.rulerIndex = i;
    this.set(state.fighters[i], 'reign');
    const rest = this.crew.filter(mob => mob !== i);
    this.acts(rest.length ? ACT.choose : ACT.last);
    for (const fallenNo of rest) {
      const [fighter, z] = WATCHING_PLACES[playerAt(fallenNo)];
      this.stage(fallenNo, fighter, z, Math.atan2(fighter, -z));
    }
  }
  // The end of the level. It comes at once if whoever has the throne leaves the game.
  // In a Run the last shot goes on without a cut: everybody is taken away to the next map as they sit, kneel and lie there, asked for by
  // Clarence.
  closes() {
    const state = this.state;
    if (this.opts.run) return this.departs(Math.max(0, state.rulerIndex));
    state.winner = state.lastWinner = 0;
    state.roundsWon[0]++;
    state.phase = 'end';
    state.phaseTime = 0;
    this.events.push({ kind: 'ko', by: 0, vs: TOP, tick: state.tick });
  }
  acts(ownStorey) {
    const state = this.state;
    if (state.throneAct === ACT.fight)
      for (const i of this.seats)
        Object.assign(state.fighters[i], { armTime: -1, lockedOnTo: TOP, sureTarget: TOP, lastParried: -1, lastHitBy: -1, posture: 0 });
    state.throneAct = ownStorey;
    state.throneActTime = 0;
    state.fightDecidedTime = -1;
    this.events.push({
      kind: 'act',
      by: Math.max(0, state.rulerIndex),
      vs: Math.max(0, state.rulerIndex),
      act: ownStorey,
      tick: state.tick,
    });
  }
  // Puts a player somewhere in the hall, on their feet and as good as new, wherever they were and whatever they did.
  stage(i, row, z, face) {
    const fighter = this.state.fighters[i],
      [x, y] = toWorld(row, z);
    Object.assign(fighter, {
      x,
      z: y,
      lastX: x,
      lastZ: y,
      safeX: x,
      safeZ: y,
      facing: face,
      storey: 0,
      safeStorey: 0,
      outsideTower: false,
      onBossIsland: false,
      justLanded: false,
      cannonTime: -1,
      climbTime: -1,
      pushTime: -1,
      overLedges: false,
      walkedOff: false,
      hardLanding: false,
      airTime: -1,
      diveStart: -1,
      groundBelow: 0,
      skidTime: 0,
      sunkTime: -1,
      velocityX: 0,
      velocityZ: 0,
      slideLeft: 0,
      pauseLeft: 0,
      crouching: false,
      drinkTime: -1,
      armTime: -1,
      isPaused: false,
      struckFromBehind: false,
      health: this.most(fighter),
      posture: 0,
      armed: true,
      flyTime: -1,
      restAt: -1,
      hitFighters: 0,
      lockedUntil: -9,
      guardLockedUntil: -9,
      guardUntil: -9,
      riposteUntil: -9,
      ...toolsReady(this.state.fightTime),
      lastParried: -1,
      lastHitBy: -1,
      lockedOnTo: TOP,
      sureTarget: TOP,
    });
    this.set(fighter, 'free', { blockHeld: false, sprinting: false, attackPressedAt: -9, wantedDodge: '', clip: '' });
  }
  // ---------- who else wants the throne ----------
  // From here on nothing else in the level goes on.
  courtly(input) {
    const state = this.state,
      on = ACT,
      vowTimes = KINGDOM.vow,
      fighters = state.fighters,
      crew = this.crew;
    state.throneActTime += STEP_SECONDS;
    if (fighters[state.rulerIndex]?.hasLeft && (state.throneAct === on.choose || state.throneAct === on.last)) return this.closes();
    if (state.throneAct !== on.fight) {
      state.fightTime += STEP_SECONDS;
      for (const i of crew) fighters[i].sinceHit += STEP_SECONDS;
    }
    for (const i of crew)
      if (['reign', 'kneel'].includes(fighters[i].state) || (fighters[i].state === 'dead' && state.throneAct !== on.fight))
        fighters[i].stateTime += STEP_SECONDS;
    const kneeling = crew.filter(i => fighters[i].throneChoice === 2),
      takers = this.rivals;
    for (const i of kneeling) this.bends(fighters[i]);
    if (state.throneAct === on.choose) {
      for (const i of crew) {
        const player = fighters[i];
        if (i === state.rulerIndex) continue;
        if (!player.throneChoice) {
          const map = input[playerAt(i)].map,
            vow = map === vowTimes.take ? 1 : map === vowTimes.kneel || state.throneActTime >= vowTimes.asks ? 2 : 0;
          if (vow) {
            player.throneChoice = vow;
            if (vow === 2) player.kneelPlace = this.seats.filter(seat => fighters[seat].kneelPlace >= 0).length;
            this.as(i, () => this.say('vow', { vow }));
          }
        }
        if (player.throneChoice !== 2) player.stateTime += STEP_SECONDS;
      }
      if (crew.some(i => i !== state.rulerIndex && !fighters[i].throneChoice)) return;
      if (takers.length) this.roars();
      else if (crew.every(i => fighters[i].state !== 'free')) this.acts(on.last);
      return;
    }
    if (state.throneAct === on.roar) {
      const [i, time] = this.roaring;
      if (i < 0) return this.closes();
      if (takers.length === 1 && fighters[i].state === 'reign') return this.acts(on.last); // all the challengers have left
      if (time < 0) this.descends(time + ROAR_TIMES.down);
      else if (fighters[i].state !== 'roar') this.set(fighters[i], 'roar');
      /* the first player roars where the steps end, because the camera doesn't stop in between */ for (const taker of takers)
        if (fighters[taker].state === 'roar') fighters[taker].stateTime = taker === i ? Math.max(0, time) : 0;
      if (Math.abs(time - ROAR_TIMES.bursts) < STEP_SECONDS / 2) this.as(i, () => this.say('roar'));
      if (time >= ROAR_TIMES.each) this.duels(takers);
      return;
    }
    if (state.throneAct === on.fight) {
      (this.fight ??= new ThroneFight(this)).run(input, takers.map(playerAt), state.throneActTime < vowTimes.ready);
      const up = takers.filter(i => fighters[i].state !== 'dead');
      if (state.throneActTime < vowTimes.ready || up.length > 1) return;
      state.fightDecidedTime = Math.max(0, state.fightDecidedTime) + STEP_SECONDS;
      if (state.fightDecidedTime < vowTimes.fallen) return;
      if (up.length) this.usurps(up[0]);
      else if (takers.length) this.duels(takers);
      else this.closes();
      return;
    } // if the last ones fall together they fight again
    if (state.throneAct === on.takes) {
      const player = fighters[state.heirIndex],
        [what, time] = this.reaping;
      if (player.hasLeft) return this.closes();
      if (what !== 'sits') return this.reaps(player, what, time);
      if (player.state !== 'crown') this.homes();
      state.crowningTime += STEP_SECONDS;
      this.as(state.heirIndex, () => this.crowned());
      if (state.crowningTime >= THRONE_TIMES.total) {
        state.crowningTime = THRONE_TIMES.total;
        state.rulerIndex = state.heirIndex;
        this.set(player, 'reign');
        this.acts(on.last);
      }
      return;
    }
    for (const i of kneeling)
      if (fighters[i].state === 'free') {
        [fighters[i].x, fighters[i].z] = toWorld(...KNEELING_PLACES[fighters[i].kneelPlace]);
        this.kneelsDown(fighters[i]);
      }
    if (state.throneActTime >= THRONE_TIMES.finale) this.closes();
  }
  // One step of the way to the place beside the throne, and down on one knee there.
  bends(player) {
    if (player.state !== 'free') return;
    const [x, z] = toWorld(...KNEELING_PLACES[player.kneelPlace]),
      offX = x - player.x,
      offZ = z - player.z,
      distance = Math.hypot(offX, offZ),
      walk = KINGDOM.vow.walk;
    player.stateTime += STEP_SECONDS;
    if (distance <= walk * STEP_SECONDS) {
      player.x = x;
      player.z = z;
      return this.kneelsDown(player);
    }
    player.velocityX = (offX / distance) * walk;
    player.velocityZ = (offZ / distance) * walk;
    player.x += player.velocityX * STEP_SECONDS;
    player.z += player.velocityZ * STEP_SECONDS;
    player.lastX = player.x;
    player.lastZ = player.z;
    const off = Math.atan2(offX, offZ) - player.facing;
    player.facing += Math.atan2(Math.sin(off), Math.cos(off)) * (1 - Math.exp(-STEP_SECONDS * 8));
  }
  kneelsDown(player) {
    player.velocityX = player.velocityZ = 0;
    player.lastX = player.x;
    player.lastZ = player.z;
    player.facing = Math.atan2(toWorld(0)[0] - player.x, -player.z);
    this.set(player, 'kneel');
  }
  // Whoever has the crown fights for it like everybody else, and wears it meanwhile. They stay on the throne until all the others have
  // roared.
  roars() {
    const { fighters: fighter, rulerIndex: reign } = this.state;
    fighter[reign].throneChoice = 1;
    const all = this.rivals,
      rest = all.filter(i => i !== reign);
    this.acts(ACT.roar);
    this.circle(all, rest);
    for (const i of rest) this.set(fighter[i], 'roar');
  }
  // t: seconds since the first player began to get up.
  descends(time) {
    const player = this.state.fighters[this.state.rulerIndex],
      field = walkDownAt(time);
    if (player.state !== 'descend') {
      this.set(player, 'descend');
      this.as(this.state.rulerIndex, () => this.say('descend'));
    }
    player.stateTime = time;
    [player.x, player.z] = toWorld(field.f, field.z);
    player.lastX = player.x;
    player.lastZ = player.z;
    player.facing = field.yaw;
  }
  duels(all) {
    this.acts(ACT.fight);
    this.circle(all);
    all.forEach((i, field) => {
      const fighter = this.state.fighters[i];
      fighter.lockedOnTo = fighter.sureTarget = all[(field + 1) % all.length];
    });
    for (const i of all) this.as(i, () => this.say('round'));
  }
  // They stand in a circle in the middle of the hall and look at each other, the last of them nearest to the throne. who: the ones who are
  // put there now.
  circle(all, who = all) {
    all.forEach((i, field) => {
      if (!who.includes(i)) return;
      const placeX = Math.PI + ((field + 1) * 2 * Math.PI) / all.length,
        fighter = (FINAL_FIGHT_RING.from + FINAL_FIGHT_RING.to) / 2;
      this.stage(i, fighter + 4.4 * Math.cos(placeX), 3.6 * Math.sin(placeX), 0);
      const player = this.state.fighters[i],
        [x] = toWorld(fighter);
      player.facing = Math.atan2(x - player.x, -player.z);
    });
  }
  // The last one standing comes for the crown.
  usurps(i) {
    const state = this.state,
      old = state.fighters[state.rulerIndex],
      fallen = this.rivals.filter(rival => rival !== i);
    this.acts(ACT.takes);
    state.heirIndex = i;
    state.crownSource = i === state.rulerIndex ? 2 : old.hasLeft ? 1 : 3;
    state.draggedPlayers = fallen.reduce((sum, value) => sum | (1 << playerAt(value)), 0);
    state.playersFaceUp = fallen.reduce((sum, value) => sum | (this.toss(value) << playerAt(value)), 0);
    this.stage(i, THRONE_TIMES.from, 0, Math.PI / 2);
    if (state.crownSource !== 3) return;
    let [fighter, z] = fromWorld(old.x, old.z);
    fighter = Math.min(21, Math.max(9, fighter));
    z = Math.min(2.6, Math.max(-2.6, z));
    this.lays(old, fighter, z, -1); // where there is room for the winner and the camera
    // Whoever lies in the way of the two is moved behind the first player, away from the camera. Nobody sees it, because the picture
    // changes just then.
    const far = z > 0 ? 1 : -1;
    let shares = 0;
    for (const fallenNo of fallen) {
      const player = state.fighters[fallenNo],
        [placeX, placeZ] = fromWorld(player.x, player.z);
      if (player === old || placeX > fighter + 2.4 || placeX < fighter - 6 || (placeZ - z) * far > 1.6) continue;
      [player.x, player.z] = toWorld(fighter + 2.9 + 1.3 * shares++, z + far * 0.6);
      player.lastX = player.x;
      player.lastZ = player.z;
    }
  }
  // One of the beaten on the floor, with the head towards the throne. t: seconds since they are dragged, or -1.
  lays(player, fighter, z, time) {
    if (player.state !== 'dragged') this.set(player, 'dragged');
    player.stateTime = time;
    [player.x, player.z] = toWorld(fighter, z);
    player.lastX = player.x;
    player.lastZ = player.z;
    player.velocityX = player.velocityZ = 0;
    player.facing = this.upturned(this.state.fighters.indexOf(player)) ? -Math.PI / 2 : Math.PI / 2;
  }
  // One step of what the winner does before they sit down.
  reaps(player, what, time) {
    const state = this.state,
      at = (fighter, z, face) => {
        [player.x, player.z] = toWorld(fighter, z);
        player.lastX = player.x;
        player.lastZ = player.z;
        player.facing = face;
      };
    if (player.state !== what || time < STEP_SECONDS / 2) {
      this.set(player, what);
      this.as(state.heirIndex, () => this.say(what));
    }
    player.stateTime = time;
    if (what === 'loot') {
      const fighter = state.fighters[state.rulerIndex],
        [ahead, z] = fromWorld(fighter.x, fighter.z);
      return at(looterPlaceAt(time, ahead, this.upturned(state.rulerIndex)), z, -Math.PI / 2);
    }
    const felled = this.felled;
    felled.forEach((i, field) => {
      const entry = draggedBodyAt(time, felled.length, field, this.upturned(i));
      this.lays(state.fighters[i], entry.f, entry.z, time);
      if (Math.abs(entry.fell) < STEP_SECONDS / 2) this.as(state.heirIndex, () => this.say('drops'));
    });
    at(haulDistanceAt(time), 0, Math.PI / 2);
  }
  // And then to the throne, and the beaten lie where they are to be found from now on.
  homes() {
    const state = this.state,
      i = state.heirIndex,
      how = this.how,
      timing = THRONE_TIMES;
    this.felled.forEach((fallenNo, field) => {
      const resting = bodyRestingPlace(field, this.upturned(fallenNo));
      this.lays(state.fighters[fallenNo], resting.f, resting.z, LOOTING_TIMES.haul);
      state.fighters[fallenNo].facing = resting.yaw;
    });
    this.stage(i, how > 1 ? timing.walk : timing.from, 0, Math.PI / 2);
    const player = state.fighters[i];
    Object.assign(player, { actionFromX: player.x, actionFromZ: player.z, actionFromY: player.facing });
    this.set(player, 'crown');
    state.crowningTime = how > 1 ? timing.back : 0;
    this.as(i, () => this.say('crown', { w: player.weapon, again: how }));
  }
  // ---------- what the screen and the camera ask during the fight ----------
  rival(i) {
    return this.fights && playerAt(i) >= 0 && this.state.fighters[i]?.throneChoice === 1 && !this.state.fighters[i].hasLeft;
  }
  stands(i) {
    return this.rival(i) ? this.state.fighters[i].state !== 'dead' : super.stands(i);
  }
  judge(i) {
    return this.rival(i) ? (this.pair ??= new ThronePair(this)).of(this.state, this.p, this.state.fighters[i]) : super.judge(i);
  }
  targets() {
    if (!this.state.throneAct) return super.targets();
    return this.rival(this.me) ? this.seats.filter(i => i !== this.me && this.stands(i)) : [];
  }
  quarry(i) {
    return this.state.throneAct ? (i === this.me ? this.targets() : []) : super.quarry(i);
  }
  airy(fighter, x, z) {
    return this.fights && this.fight ? this.fight.open(x, z) > 0 : super.airy(fighter, x, z);
  }
  side(i) {
    return this.rival(i) ? 10 + playerAt(i) : super.side(i);
  }
  dist(i = this.me) {
    return this.fights && playerAt(i) >= 0
      ? this.as(i, () => {
          const player = this.p,
            fighter = this.state.fighters[player.lockedOnTo];
          return Math.hypot(player.x - fighter.x, player.z - fighter.z);
        })
      : super.dist(i);
  }
  aims(fighter, foe, yaw) {
    const i = this.state.fighters.indexOf(foe);
    return this.rival(i) ? this.judge(i).aims(fighter, foe, yaw) : super.aims(fighter, foe, yaw);
  }
  kneels(fighter, foe, ang) {
    const i = this.state.fighters.indexOf(foe);
    return this.rival(i) ? this.stands(i) && this.judge(i).kneels(fighter, foe, ang) : super.kneels(fighter, foe, ang);
  }
  kneeler(ang) {
    return this.fights ? (this.targets().find(i => this.kneels(this.p, this.state.fighters[i], ang)) ?? -1) : super.kneeler(ang);
  }
  // The shotgun hits everyone in front of it in the fight, unless they are dodging just then.
  coned(face) {
    if (!this.fights) return super.coned(face);
    const player = this.p,
      gun = LEVEL_ENGINE_RULES.gun,
      way = face ?? player.facing,
      radius = FIGHT_RULES.radius;
    return this.targets().filter(i => {
      const fighter = this.state.fighters[i],
        distance = Math.hypot(fighter.x - player.x, fighter.z - player.z),
        placeX = Math.atan2(fighter.x - player.x, fighter.z - player.z) - way;
      return (
        distance - radius <= gun.far &&
        Math.abs(Math.atan2(Math.sin(placeX), Math.cos(placeX))) <= gun.arc + Math.asin(Math.min(1, radius / Math.max(distance, 0.01))) &&
        !this.judge(i).dodged(player, WEAPON_STATS[player.weapon].M.shotgun)
      );
    });
  }
  pellets(i) {
    if (this.fights) this.fight.shot(this.me, i);
    else super.pellets(i);
  }
  inView(i) {
    return this.rival(i) || super.inView(i);
  }
  step(input) {
    if (this.state.throneAct && this.beams >= 0) {
      this.state.fightTime += STEP_SECONDS;
      return;
    } // nobody moves any more while they are taken away
    if (this.state.throneAct && this.state.phase === 'fight') return this.courtly(input);
    const state = this.state,
      still = state.crowningTime >= 0 && state.phase === 'fight';
    super.step(still ? input.map(resting) : input);
    if (state.phase !== 'fight') return;
    if (state.crowningTime < 0 && state.bossFallenTime >= 0 && state.gateOpeningTime >= 0)
      for (const i of this.crew) {
        const player = state.fighters[i];
        if (
          state.crowningTime < 0 &&
          player.x > 380 &&
          !player.storey &&
          player.state !== 'dead' &&
          !this.rides(player) &&
          this.strikes(player)
        )
          this.as(i, () => this.crowns());
      }
    this.ends();
  }
  rides(player) {
    return player.cannonTime >= 0 || player.climbTime >= 0 || player.pushTime >= 0 || SCENES.includes(player.state);
  }
  get scenes() {
    return SCENES;
  } // the other browsers accept them too, see validIsland in session.js
  carried() {
    const player = this.p;
    if (player.cannonTime >= 0) this.shoot();
    else if (player.climbTime >= 0) this.hops();
    else if (player.state === 'crown') this.crowned();
    else if (player.pushTime >= 0) this.heaves();
  }

  // ---------- the enemies ----------
  bind(kit, field) {
    super.bind(kit, field);
    const me = () => this.state.fighters[field + 1];
    if (MOBS[field].kind === 'grandwizard') kit.spots = ROOF.spots.map(([x, z]) => ({ x, z }));
    if (kit.floor)
      kit.floor = (x, z) => {
        const storey = me().storey;
        return ground(x, z, storey && away(x, z) < (storey === LAST ? RIM.out : CAVE.r) ? storey : 0);
      };
  } // the floor of his own storey, also round the tower
  // Once everybody is beaten, Sir Brightmane stays the one the player's blows are reckoned against. It has to be somebody.
  closest(list) {
    const i = super.closest(list);
    return i < 0 ? TOP : i;
  }
  // Whom the camera and the effects of a giant are about.
  get giant() {
    const player = this.p;
    return player.cannonTime >= 0 || this.atTop ? TOP : this.state.fighters[player.lockedOnTo]?.isBoss ? player.lockedOnTo : TOP;
  }

  // ---------- chests, levers, doors ----------
  // In the square with him, and for a moment after he has fallen, so that the end of the fight is seen and heard.
  get atTop() {
    const state = this.state,
      player = this.p;
    return player.onBossIsland || (state.bossFallenTime >= 0 && state.bossFallenTime < 6 && player.x > FAR && player.cannonTime < 0);
  }
  // Is somebody on the drawbridge, or over it?
  get crossed() {
    return this.crew.some(i => {
      const { x, z, state } = this.state.fighters[i];
      return state !== 'dead' && x > BRIDGE.from - 0.6 && x < BRIDGE.hinge[0] + 1 && Math.abs(z - BRIDGE.z) < BRIDGE.w + 0.8;
    });
  }
  get usable() {
    return super.usable && !this.p.overLedges && !this.state.throneAct;
  }
  // Besides the chests and the lever of the shortcut: the lever of the drawbridge, the doors of the castle, and the throne.
  get other() {
    const state = this.state,
      player = this.p,
      after = this.freed;
    if (player.storey || !after) return '';
    if (LAND.bridgeStill(after) && far(player, LEVER2) <= KINGDOM.bridge.near)
      return state.bridgeLoweringTime >= 0 && this.crossed ? 'busy' : 'bridge';
    const doors = KINGDOM.doors;
    if (
      state.gateOpeningTime < 0 &&
      !this.crew.some(i => state.fighters[i].pushTime >= 0) &&
      player.x > doors.from &&
      player.x < DOOR.x &&
      Math.abs(player.z) < doors.wide
    )
      return 'doors';
    const [fighter, z] = fromWorld(player.x, player.z);
    return state.gateOpeningTime >= 0 && state.crowningTime < 0 && fighter > 0.6 && Math.hypot(fighter - 1.4, z) <= KINGDOM.throne.near
      ? 'throne'
      : '';
  }
  get prompts() {
    return {
      bridge: this.state.bridgeLoweringTime < 0 ? 'Lower the drawbridge' : 'Raise the drawbridge',
      busy: 'Somebody is on the drawbridge',
      doors: 'Push the doors open',
      throne: 'Take the throne',
    };
  }
  get news() {
    const since = this.state.bossFallenTime;
    return since >= 0.7 && since < 5.5 ? 'freed' : '';
  }
  uses(what) {
    const state = this.state,
      player = this.p;
    if (what === 'bridge') {
      const raise = state.bridgeLoweringTime >= 0;
      state[raise ? 'bridgeRaisingTime' : 'bridgeLoweringTime'] = 0;
      this.say('lever', { bridge: raise ? 'up' : 'down' });
    } else if (what === 'doors') {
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
    } else if (what === 'throne') this.crowns();
  }
  clocks() {
    const state = this.state;
    for (const field of WORLD)
      if (state[field] >= 0 && state[field] < 99) {
        const was = state[field];
        state[field] += STEP_SECONDS;
        if (field === 'bridgeLoweringTime' && was < 4.8 && state[field] >= 4.8)
          this.events.push({ kind: 'thump', by: 0, vs: 0, tick: state.tick });
      }
    if (state.bridgeRaisingTime >= BRIDGE.time) state.bridgeLoweringTime = state.bridgeRaisingTime = -1;
    if (!this.stands(TOP) && state.bossFallenTime < 0) this.frees();
  }
  // ---------- once Sir Brightmane is beaten ----------
  // That isn't the end: the way back and the castle open. It ends on the throne, or when the player falls who is on their own.
  get won() {
    return false;
  }
  get cleared() {
    return this.state.bossFallenTime >= 0;
  }
  frees() {
    const state = this.state;
    state.bossFallenTime = 0;
    for (const i of this.seats) {
      state.fighters[i].onBossIsland = state.fighters[i].justLanded = false;
    }
    this.events.push({ kind: 'freed', by: 0, vs: TOP, tick: state.tick });
  }
  // What a state that comes over the network has to hold besides Scout Island's.
  sound(state, us) {
    const storeys = fighter => Number.isInteger(fighter.storey) && fighter.storey >= 0 && fighter.storey <= LAST;
    return (
      super.sound(state, us) &&
      WORLD.every(field => Number.isFinite(state[field])) &&
      [state.throneAct, state.rulerIndex, state.heirIndex, state.crownSource, state.draggedPlayers, state.playersFaceUp].every(
        Number.isInteger,
      ) &&
      state.crownSource >= 0 &&
      state.crownSource <= 3 &&
      state.draggedPlayers >= 0 &&
      state.draggedPlayers < 16 &&
      state.playersFaceUp >= 0 &&
      state.playersFaceUp < 16 &&
      state.throneAct >= 0 &&
      state.throneAct <= ACT.roar &&
      [state.throneActTime, state.fightDecidedTime].every(Number.isFinite) &&
      [state.rulerIndex, state.heirIndex].every(i => i === -1 || (playerAt(i) >= 0 && !!state.fighters[i])) &&
      (state.throneAct ? state.rulerIndex >= 0 : true) &&
      (state.throneAct !== ACT.takes || state.heirIndex >= 0) &&
      us.every(
        player =>
          [0, 1, 2].includes(player.throneChoice) &&
          Number.isInteger(player.kneelPlace) &&
          player.kneelPlace < KNEELING_PLACES.length &&
          (player.throneChoice !== 2 || player.kneelPlace >= 0),
      ) &&
      state.fighters.every(storeys) &&
      us.every(
        player =>
          Object.keys(OWN).every(field => Number.isFinite(player[field])) &&
          storeys({ storey: player.safeStorey }) &&
          typeof player.outsideTower === 'boolean',
      )
    );
  }
}
export const { seat, playerAt, clear } = ROAD;
registerLevel('kingdom', { Sim: KingdomSim, seat });
