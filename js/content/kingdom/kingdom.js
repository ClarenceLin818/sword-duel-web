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
// What a player has here besides Scout Island's, all numbers. up: the storey of the tower. su: the one of the place they are put back to.
// hop, heave: seconds since they began to climb over a wall, or to push the doors, or -1. hx, hy, hz: from where. jx, jy, jz: to where.
// top_: how high the wall is.
const OWN = { up: 0, su: 0, hop: -1, heave: -1, hx: 0, hy: 0, hz: 0, jx: 0, jy: 0, jz: 0, high: 0, vow: 0, row: -1 },
  WORLD = ['since', 'bridge', 'lift', 'doors', 'crown'];
// vow: 0 they haven't chosen, 1 they fight for the throne, 2 they bend the knee. row: their place among those who kneel, or -1.
// What happens once the king is dead: 0 nothing yet, 1 the others choose, 5 if anybody wants the crown, the challengers roar one after the
// other, then the first player steps down from the throne and roars too, 2 they fight, each against all others, 3 the last one standing
// takes the crown off the first player's body, drags the beaten ones to the platform and sits down, 4 the last shot. If nobody wants it, 4
// comes right after 1. Asked for by Clarence: one who wants it is enough for a fight.
const ACT = { choose: 1, fight: 2, takes: 3, last: 4, roar: 5 },
  COURT = { act: 0, span: 0, reign: -1, heir: -1, fell: -1, prize: 0, hauls: 0, backs: 0 };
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
    for (const field of WORLD) this.s[field] = -1;
    Object.assign(this.s, COURT);
  }
  arrive(i, row) {
    super.arrive(i, row);
    Object.assign(this.s.f[i], OWN, { out: false });
  }
  settle(field) {
    super.settle(field);
    const fighter = this.s.f[field + 1];
    fighter.up = MOBS[field].up || 0;
    fighter.tied = MOBS[field].kind === 'grandwizard';
  } // tied: he never leaves the roof, not even by the stairs
  // The square holds everyone as long as he stands. What is open afterwards, see `after` in kingdom-endzone.js.
  get arena() {
    return !(this.s.since >= 0);
  }
  get vows() {
    return KINGDOM.vow;
  } // the two answers to the question on the throne, as numbers for the map
  get freed() {
    const state = this.s;
    if (!(state.since >= 0)) return null;
    NOW.bridge = state.bridge;
    NOW.lift = state.lift;
    NOW.doors = state.doors;
    return NOW;
  }
  get dry() {
    return true;
  }

  // ---------- the land ----------
  open(x, z, fighter) {
    if (x > FAR && this.arena) return SQUARE - Math.hypot(x - BOSS.at[0], z - BOSS.at[1]);
    const up = fighter?.up || 0;
    if (fighter?.tied && !(away(x, z) < RIM.in && LAND.deck(x, z, LAST) === ROOF.floor)) return -1;
    return LAND.open(x, z, this.through, false, this.freed, up) ? 1 : -1;
  }
  bars(x, z, y, fighter) {
    return LAND.bars(x, z, y, this.through, fighter && !(fighter.up === LAST && away(x, z) >= RIM.out) ? fighter.up || 0 : 0);
  }
  // Whoever is on one floor of the tower can't get at somebody on another.
  shares(placeX, placeZ) {
    return (placeX.up || 0) === (placeZ.up || 0) || this.level(placeX, placeZ);
  }
  // Beside the ways one can be anywhere but in something, and where the hill ends one falls.
  passes(x, z, fighter) {
    return super.passes(x, z, fighter) || (!!fighter.out && !LAND.lost(x, z) && this.bears(x, z, fighter));
  } // also over the land beside the ways, for somebody who is out there
  bears(x, z, fighter) {
    if (this.open(x, z, fighter) > 0) return true;
    if (!fighter?.out) return false;
    const hit = stand(fighter, x, z);
    return hit < 90 && !this.bars(x, z, hit, fighter);
  }
  holds(x, z, top, fighter) {
    if (top) return true;
    if (x > FAR && this.arena) return false;
    if (fighter?.up || away(x, z) < CAVE.r) return this.open(x, z, fighter) > 0;
    if (!fighter?.out) return super.holds(x, z, top, fighter);
    if (LAND.lost(x, z)) return true; // there is no staying, see lands
    const offRoad = floorAt(x, z).d;
    if (offRoad <= 0) return this.open(x, z, fighter) > 0;
    const entry = LAND.wild(x, z, fighter.aloft ? fighter.base + heightAfterJump(fighter) + 0.5 : -1e9);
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
    return fighter.out || (fighter.up === LAST ? away(x, z) > RIM.in - 0.45 || this.open(x, z, fighter) > 0 : this.open(x, z, fighter) > 0);
  }
  keep(fighter, inside = 0) {
    // Besides fighters there are thrown weapons. They have to stay in the square.
    if (fighter.lx === undefined) {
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
    if (fighter.up === undefined) return;
    const up = storey(fighter.x, fighter.z, fighter.up);
    if (fighter.up === LAST && !up && fighter.out !== undefined) fighter.out = true;
    fighter.up = up;
    if (!fighter.out || fighter.aloft) return;
    if (this.open(fighter.x, fighter.z, fighter) > 0) fighter.out = false;
    else if (LAND.lost(fighter.x, fighter.z) && fighter.state !== 'dead') {
      this.set(fighter, 'jump', { queued: -9 });
      Object.assign(fighter, { t: JUMP.leave, air: JUMP.launch / JUMP.gravity, dive: -1, aloft: true, off: false, sunk: 0, vx: 0, vz: 0 });
      fighter.base = stand(fighter) - heightAfterJump(fighter);
      this.say('sink', { sea: LAND.ravine(fighter.x, fighter.z) < 5 });
    }
  }
  // Where somebody is put back who falls off the map: also which storey that was.
  footing(fighter, x, z) {
    if (
      (fighter.out && LAND.lost(x, z)) ||
      !this.bears(x, z, fighter) ||
      (Math.hypot(fighter.sx - x, fighter.sz - z) < 6 && Math.abs(ground(fighter.sx, fighter.sz, fighter.su) - stand(fighter, x, z)) < 2.5)
    )
      return [fighter.sx, fighter.sz];
    fighter.su = fighter.up;
    return [x, z];
  }
  minds(player) {
    if (
      this.s.tick % 10 === 0 &&
      player.state === 'free' &&
      player.air < 0 &&
      !(player.out && LAND.lost(player.x, player.z)) &&
      this.bears(player.x, player.z, player) &&
      this.holds(player.x, player.z, false, player)
    ) {
      player.sx = player.x;
      player.sz = player.z;
      player.su = player.up;
    }
  }
  fetchBack(player) {
    const was = player.sunk >= 0 && player.aloft && player.state !== 'dead';
    super.fetchBack(player);
    if (!was || player.sunk >= 0) return;
    player.up = player.su;
    player.out = false;
    player.out = !player.up && this.open(player.x, player.z, player) <= 0;
  }

  // ---------- back over a wall on to a way ----------
  // Out there the button for jumping also takes one over the wall beside a way, however high it is.
  stoop(i) {
    const player = this.p;
    if (player.out && i.jump && player.state === 'free' && player.air < 0 && !player.held_ && this.climbs())
      return { ...i, jump: false, attack: false, block: false, dash: false, roll: false, forward: 0, side: 0 };
    return super.stoop(i);
  }
  climbs() {
    const player = this.p,
      y = stand(player),
      to = LAND.over(player.x, player.z, player.face, this.through);
    if (!to || to[2] < y + KINGDOM.hop.over || this.open(to[0], to[1], { up: 0 }) <= 0) return false;
    Object.assign(player, {
      hop: 0,
      hx: player.x,
      hy: y,
      hz: player.z,
      jx: to[0],
      jz: to[1],
      jy: ground(to[0], to[1]),
      high: to[2],
      low: false,
      sip: -1,
      trig: -1,
    });
    this.set(player, 'jump', { queued: -9, sprint: false });
    this.say('jump');
    return true;
  }
  hops() {
    const player = this.p,
      hop = KINGDOM.hop;
    player.hop += STEP_SECONDS;
    const share = Math.min(1, player.hop / hop.takes),
      most = Math.max(player.high, player.hy + 0.6),
      y =
        share < 0.45
          ? player.hy + (most - player.hy) * (1 - (1 - share / 0.45) ** 2)
          : most + (player.jy - most) * ((share - 0.45) / 0.55) ** 2;
    player.x = player.lx = mix(player.hx, player.jx, share);
    player.z = player.lz = mix(player.hz, player.jz, share);
    player.vx = player.vz = 0;
    Object.assign(player, {
      aloft: true,
      sunk: -1,
      dive: -1,
      air: JUMP.launch / JUMP.gravity,
      t: Math.min(JUMP.land, JUMP.leave + share * (JUMP.land - JUMP.leave)),
    });
    player.base = y - heightAfterJump(player);
    if (share < 1) return;
    Object.assign(player, { hop: -1, aloft: false, out: false, up: 0, air: -1, sink: 0, skid: 0 });
    this.set(player, 'free', { queued: -9, want: '', clip: '' });
    this.say('land');
  }
  // ---------- the doors of the castle ----------
  // The player walks up, lays both hands on the leaves and strains, then walks them open step by step and gives them a last shove. s.doors
  // begins when the hands are on them.
  heaves() {
    const player = this.p,
      state = this.s,
      doors = KINGDOM.doors,
      turn = Math.atan2(Math.sin(Math.PI / 2 - player.hy), Math.cos(Math.PI / 2 - player.hy));
    player.heave += STEP_SECONDS;
    player.t += STEP_SECONDS;
    const time = player.heave - doors.comes,
      over = time - DOOR.strain - DOOR.push,
      x = DOOR.x + LAND.handAt(Math.min(LAND.doorAt(Math.max(0, time)), DOOR.slip))[0] - doors.reach;
    if (time > 0 && state.doors < 0) {
      state.doors = 0;
      this.say('doors');
    }
    if (time <= 0) {
      const eased = ease(player.heave / doors.comes);
      player.x = mix(player.hx, x, eased);
      player.z = mix(player.hz, 0, eased);
    } else if (over < 0) {
      player.x = x;
      player.z = 0;
    }
    player.face = player.hy + turn * ease(player.heave / 0.6);
    player.lx = player.x;
    player.lz = player.z;
    player.vx = player.vz = 0;
    if (over > doors.lets) {
      player.heave = -1;
      this.set(player, 'free', { queued: -9, want: '', clip: '' });
    }
  }
  // ---------- the king and his throne ----------
  // Whom the camera shows, for everyone: the player who takes the throne, and at the very end the one who has it. Otherwise -1.
  get kinged() {
    const state = this.s;
    return state.act === ACT.roar
      ? this.roaring[0]
      : state.act === ACT.last
        ? state.f[state.reign]?.gone
          ? -1
          : state.reign
        : state.act === ACT.takes
          ? state.heir
          : state.crown >= 0 && !state.act
            ? (this.crew.find(i => state.f[i].state === 'crown') ?? -1)
            : -1;
  }
  get closing() {
    return this.s.act === ACT.last ? this.s.span : -1;
  } // seconds since the last shot began, or -1
  // Those who fight for the crown. The first player is one of them as soon as anybody else wants it.
  get rivals() {
    const { reign, f: fighter } = this.s,
      seats = this.seats.filter(i => i !== reign && fighter[i].vow === 1 && !fighter[i].gone);
    return fighter[reign]?.vow === 1 && !fighter[reign].gone ? [...seats, reign] : seats;
  } // the first player comes last
  // Who roars, for how many seconds already, and as which of them. Before their own turn the first player steps down from the throne, and
  // the seconds are below zero.
  get roaring() {
    const rivals = this.rivals,
      last = rivals.length - 1,
      time = this.s.span - STEP_SECONDS + 1e-6,
      field = Math.min(last, Math.floor(time / ROAR_TIMES.each)),
      own = rivals[last] === this.s.reign && field === last;
    return [rivals[field] ?? -1, time - field * ROAR_TIMES.each - (own ? ROAR_TIMES.down : 0), field];
  }
  // What the winner does, see lootingPhaseAt in throne.js, and whom they drag away.
  get felled() {
    return this.seats.filter(i => (this.s.hauls >> playerAt(i)) & 1);
  }
  // Does this one lie face up? For each of the beaten it is as likely as not, asked for by Clarence. It comes from the moment the fight
  // ended, so it is the same on every screen.
  upturned(i) {
    return !!((this.s.backs >> playerAt(i)) & 1);
  }
  toss(i) {
    let hit = Math.imul(this.s.tick + 1, 0x9e3779b1) ^ Math.imul(playerAt(i) + 1, 0x85ebca6b);
    hit = Math.imul(hit ^ (hit >>> 16), 0x7feb352d);
    hit = Math.imul(hit ^ (hit >>> 15), 0x846ca68b);
    return (hit ^ (hit >>> 16)) & 1;
  }
  get reaping() {
    const state = this.s;
    return state.act === ACT.takes ? lootingPhaseAt(state.span - STEP_SECONDS, state.prize === 3, this.felled.length) : ['', 0, 0];
  }
  get how() {
    const state = this.s;
    return state.heir < 0 ? 0 : state.prize === 1 ? 1 : 2;
  } // which way they sit down, see playerPlaceAt
  get fights() {
    return this.s.act === ACT.fight;
  }
  // Does this player still have to choose? And how many seconds are left for it.
  get asked() {
    const state = this.s,
      player = this.p;
    return state.phase === 'fight' && state.act === ACT.choose && !player.vow && !player.gone && this.me !== state.reign;
  }
  get left_() {
    return Math.max(0, KINGDOM.vow.asks - this.s.span);
  }
  get dais() {
    return ground(...toWorld(2));
  }
  // One press in front of the king begins it, and so does any attack on him: a blow, a thrown weapon, the shotgun.
  crowns() {
    const player = this.p,
      state = this.s,
      [fighter, z] = fromWorld(player.x, player.z),
      placeX = Math.atan2(z, Math.max(0.1, fighter)),
      distance = Math.min(Math.hypot(fighter, z), KINGDOM.throne.most),
      near = Math.max(distance * Math.cos(placeX), 1.1);
    if (state.crown >= 0 || state.phase !== 'fight') return;
    const [x, y] = toWorld(near, Math.max(-2, Math.min(2, distance * Math.sin(placeX))));
    Object.assign(player, {
      x,
      z: y,
      lx: x,
      lz: y,
      hx: x,
      hz: y,
      hy: player.face,
      vx: 0,
      vz: 0,
      slide: 0,
      armed: true,
      flyFor: -1,
      restAt: -1,
      aloft: false,
      air: -1,
      sink: 0,
      skid: 0,
      pause: 0,
      low: false,
      sip: -1,
      trig: -1,
      heave: -1,
    });
    this.set(player, 'crown', { block: false, sprint: false, queued: -9, want: '', clip: '' });
    state.crown = 0;
    this.say('crown', { w: player.w });
  }
  // Does what this player does now strike the king?
  strikes(player) {
    const throne = KINGDOM.throne,
      [x, z] = toWorld(0),
      offX = x - player.x,
      offZ = z - player.z,
      distance = Math.hypot(offX, offZ),
      ahead = (offX * Math.sin(player.face) + offZ * Math.cos(player.face)) / (distance || 1);
    if (player.flyFor >= 0) {
      const sin = Math.sin(player.flyA),
        cos = Math.cos(player.flyA),
        movedX = x - player.flyX,
        movedZ = z - player.flyZ,
        along = movedX * sin + movedZ * cos;
      if (
        along > 0 &&
        Math.abs(movedX * cos - movedZ * sin) <= throne.line &&
        Math.max(
          flight(player.w, player.flyFor).along,
          player.restAt >= 0 ? (player.restX - player.flyX) * sin + (player.restZ - player.flyZ) * cos : 0,
        ) >=
          along - 1.5
      )
        return true;
    }
    if (player.trig >= 0 && player.fired && player.trig < LEVEL_ENGINE_RULES.gun.free)
      return (
        distance - FIGHT_RULES.radius <= LEVEL_ENGINE_RULES.gun.far &&
        Math.acos(Math.min(1, ahead)) <= LEVEL_ENGINE_RULES.gun.arc + Math.asin(Math.min(1, FIGHT_RULES.radius / Math.max(distance, 0.01)))
      );
    if (player.state !== 'attack' || player.move === 'throw') return false;
    const move = this.judge(player.mark).move(player);
    return (
      !!move &&
      player.t >= (move.ahead ?? move.hit) * 0.6 &&
      player.t <= move.end + 1e-6 &&
      distance <= move.reach + throne.strikes &&
      ahead >= throne.arc
    );
  }
  // One step of it. Friends who are in the hall step aside and watch.
  crowned() {
    const player = this.p,
      state = this.s,
      field = playerPlaceAt(state.crown, [...fromWorld(player.hx, player.hz), player.hy], WEAPON_STATS[player.w].type, this.how),
      [x, z] = toWorld(field.f, field.z);
    player.t += STEP_SECONDS;
    player.vx = player.vz = 0;
    player.x = player.lx = x;
    player.z = player.lz = z;
    player.face = field.yaw;
    if (state.act || state.phase !== 'fight' || state.crown > 1.4) return;
    for (const i of this.crew) {
      const fighter = state.f[i],
        [placeX, placeZ] = toWorld(...WATCHING_PLACES[playerAt(i)]);
      if (fighter === player || fighter.x < 396 || fighter.state === 'dead' || fighter.gone) continue;
      if (fighter.state !== 'free') this.set(fighter, 'free', { block: false, queued: -9, want: '', clip: '' });
      const share = 1 - Math.exp(-STEP_SECONDS * 5);
      fighter.x = fighter.lx = mix(fighter.x, placeX, share);
      fighter.z = fighter.lz = mix(fighter.z, placeZ, share);
      fighter.vx = fighter.vz = 0;
      fighter.face = Math.atan2(toWorld(0)[0] - fighter.x, toWorld(0)[1] - fighter.z);
    }
  }
  // Once the player sits, the others choose, if there are any, and otherwise comes the last shot.
  ends() {
    const state = this.s,
      i = this.kinged;
    if (state.phase !== 'fight' || state.crown < 0) return;
    if (i < 0) return this.closes();
    if (state.crown < THRONE_TIMES.total) return;
    state.crown = THRONE_TIMES.total;
    state.reign = i;
    this.set(state.f[i], 'reign');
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
    const state = this.s;
    if (this.opts.run) return this.departs(Math.max(0, state.reign));
    state.winner = state.last = 0;
    state.wins[0]++;
    state.phase = 'end';
    state.t = 0;
    this.events.push({ kind: 'ko', by: 0, vs: TOP, tick: state.tick });
  }
  acts(ownStorey) {
    const state = this.s;
    if (state.act === ACT.fight)
      for (const i of this.seats) Object.assign(state.f[i], { trig: -1, foe: TOP, mark: TOP, prey: -1, hitBy: -1, posture: 0 });
    state.act = ownStorey;
    state.span = 0;
    state.fell = -1;
    this.events.push({ kind: 'act', by: Math.max(0, state.reign), vs: Math.max(0, state.reign), act: ownStorey, tick: state.tick });
  }
  // Puts a player somewhere in the hall, on their feet and as good as new, wherever they were and whatever they did.
  stage(i, row, z, face) {
    const fighter = this.s.f[i],
      [x, y] = toWorld(row, z);
    Object.assign(fighter, {
      x,
      z: y,
      lx: x,
      lz: y,
      sx: x,
      sz: y,
      face,
      up: 0,
      su: 0,
      out: false,
      top: false,
      fresh: false,
      shot: -1,
      hop: -1,
      heave: -1,
      aloft: false,
      off: false,
      hard: false,
      air: -1,
      dive: -1,
      sink: 0,
      skid: 0,
      sunk: -1,
      vx: 0,
      vz: 0,
      slide: 0,
      pause: 0,
      low: false,
      sip: -1,
      trig: -1,
      held_: false,
      backed: false,
      health: this.most(fighter),
      posture: 0,
      armed: true,
      flyFor: -1,
      restAt: -1,
      struck: 0,
      lockUntil: -9,
      guardLock: -9,
      guardUntil: -9,
      riposteTill: -9,
      ...toolsReady(this.s.now),
      prey: -1,
      hitBy: -1,
      foe: TOP,
      mark: TOP,
    });
    this.set(fighter, 'free', { block: false, sprint: false, queued: -9, want: '', clip: '' });
  }
  // ---------- who else wants the throne ----------
  // From here on nothing else in the level goes on.
  courtly(input) {
    const state = this.s,
      on = ACT,
      vowTimes = KINGDOM.vow,
      fighters = state.f,
      crew = this.crew;
    state.span += STEP_SECONDS;
    if (fighters[state.reign]?.gone && (state.act === on.choose || state.act === on.last)) return this.closes();
    if (state.act !== on.fight) {
      state.now += STEP_SECONDS;
      for (const i of crew) fighters[i].flash += STEP_SECONDS;
    }
    for (const i of crew)
      if (['reign', 'kneel'].includes(fighters[i].state) || (fighters[i].state === 'dead' && state.act !== on.fight))
        fighters[i].t += STEP_SECONDS;
    const kneeling = crew.filter(i => fighters[i].vow === 2),
      takers = this.rivals;
    for (const i of kneeling) this.bends(fighters[i]);
    if (state.act === on.choose) {
      for (const i of crew) {
        const player = fighters[i];
        if (i === state.reign) continue;
        if (!player.vow) {
          const map = input[playerAt(i)].map,
            vow = map === vowTimes.take ? 1 : map === vowTimes.kneel || state.span >= vowTimes.asks ? 2 : 0;
          if (vow) {
            player.vow = vow;
            if (vow === 2) player.row = this.seats.filter(seat => fighters[seat].row >= 0).length;
            this.as(i, () => this.say('vow', { vow }));
          }
        }
        if (player.vow !== 2) player.t += STEP_SECONDS;
      }
      if (crew.some(i => i !== state.reign && !fighters[i].vow)) return;
      if (takers.length) this.roars();
      else if (crew.every(i => fighters[i].state !== 'free')) this.acts(on.last);
      return;
    }
    if (state.act === on.roar) {
      const [i, time] = this.roaring;
      if (i < 0) return this.closes();
      if (takers.length === 1 && fighters[i].state === 'reign') return this.acts(on.last); // all the challengers have left
      if (time < 0) this.descends(time + ROAR_TIMES.down);
      else if (fighters[i].state !== 'roar') this.set(fighters[i], 'roar');
      /* the first player roars where the steps end, because the camera doesn't stop in between */ for (const taker of takers)
        if (fighters[taker].state === 'roar') fighters[taker].t = taker === i ? Math.max(0, time) : 0;
      if (Math.abs(time - ROAR_TIMES.bursts) < STEP_SECONDS / 2) this.as(i, () => this.say('roar'));
      if (time >= ROAR_TIMES.each) this.duels(takers);
      return;
    }
    if (state.act === on.fight) {
      (this.fight ??= new ThroneFight(this)).run(input, takers.map(playerAt), state.span < vowTimes.ready);
      const up = takers.filter(i => fighters[i].state !== 'dead');
      if (state.span < vowTimes.ready || up.length > 1) return;
      state.fell = Math.max(0, state.fell) + STEP_SECONDS;
      if (state.fell < vowTimes.fallen) return;
      if (up.length) this.usurps(up[0]);
      else if (takers.length) this.duels(takers);
      else this.closes();
      return;
    } // if the last ones fall together they fight again
    if (state.act === on.takes) {
      const player = fighters[state.heir],
        [what, time] = this.reaping;
      if (player.gone) return this.closes();
      if (what !== 'sits') return this.reaps(player, what, time);
      if (player.state !== 'crown') this.homes();
      state.crown += STEP_SECONDS;
      this.as(state.heir, () => this.crowned());
      if (state.crown >= THRONE_TIMES.total) {
        state.crown = THRONE_TIMES.total;
        state.reign = state.heir;
        this.set(player, 'reign');
        this.acts(on.last);
      }
      return;
    }
    for (const i of kneeling)
      if (fighters[i].state === 'free') {
        [fighters[i].x, fighters[i].z] = toWorld(...KNEELING_PLACES[fighters[i].row]);
        this.kneelsDown(fighters[i]);
      }
    if (state.span >= THRONE_TIMES.finale) this.closes();
  }
  // One step of the way to the place beside the throne, and down on one knee there.
  bends(player) {
    if (player.state !== 'free') return;
    const [x, z] = toWorld(...KNEELING_PLACES[player.row]),
      offX = x - player.x,
      offZ = z - player.z,
      distance = Math.hypot(offX, offZ),
      walk = KINGDOM.vow.walk;
    player.t += STEP_SECONDS;
    if (distance <= walk * STEP_SECONDS) {
      player.x = x;
      player.z = z;
      return this.kneelsDown(player);
    }
    player.vx = (offX / distance) * walk;
    player.vz = (offZ / distance) * walk;
    player.x += player.vx * STEP_SECONDS;
    player.z += player.vz * STEP_SECONDS;
    player.lx = player.x;
    player.lz = player.z;
    const off = Math.atan2(offX, offZ) - player.face;
    player.face += Math.atan2(Math.sin(off), Math.cos(off)) * (1 - Math.exp(-STEP_SECONDS * 8));
  }
  kneelsDown(player) {
    player.vx = player.vz = 0;
    player.lx = player.x;
    player.lz = player.z;
    player.face = Math.atan2(toWorld(0)[0] - player.x, -player.z);
    this.set(player, 'kneel');
  }
  // Whoever has the crown fights for it like everybody else, and wears it meanwhile. They stay on the throne until all the others have
  // roared.
  roars() {
    const { f: fighter, reign } = this.s;
    fighter[reign].vow = 1;
    const all = this.rivals,
      rest = all.filter(i => i !== reign);
    this.acts(ACT.roar);
    this.circle(all, rest);
    for (const i of rest) this.set(fighter[i], 'roar');
  }
  // t: seconds since the first player began to get up.
  descends(time) {
    const player = this.s.f[this.s.reign],
      field = walkDownAt(time);
    if (player.state !== 'descend') {
      this.set(player, 'descend');
      this.as(this.s.reign, () => this.say('descend'));
    }
    player.t = time;
    [player.x, player.z] = toWorld(field.f, field.z);
    player.lx = player.x;
    player.lz = player.z;
    player.face = field.yaw;
  }
  duels(all) {
    this.acts(ACT.fight);
    this.circle(all);
    all.forEach((i, field) => {
      const fighter = this.s.f[i];
      fighter.foe = fighter.mark = all[(field + 1) % all.length];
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
      const player = this.s.f[i],
        [x] = toWorld(fighter);
      player.face = Math.atan2(x - player.x, -player.z);
    });
  }
  // The last one standing comes for the crown.
  usurps(i) {
    const state = this.s,
      old = state.f[state.reign],
      fallen = this.rivals.filter(rival => rival !== i);
    this.acts(ACT.takes);
    state.heir = i;
    state.prize = i === state.reign ? 2 : old.gone ? 1 : 3;
    state.hauls = fallen.reduce((sum, value) => sum | (1 << playerAt(value)), 0);
    state.backs = fallen.reduce((sum, value) => sum | (this.toss(value) << playerAt(value)), 0);
    this.stage(i, THRONE_TIMES.from, 0, Math.PI / 2);
    if (state.prize !== 3) return;
    let [fighter, z] = fromWorld(old.x, old.z);
    fighter = Math.min(21, Math.max(9, fighter));
    z = Math.min(2.6, Math.max(-2.6, z));
    this.lays(old, fighter, z, -1); // where there is room for the winner and the camera
    // Whoever lies in the way of the two is moved behind the first player, away from the camera. Nobody sees it, because the picture
    // changes just then.
    const far = z > 0 ? 1 : -1;
    let shares = 0;
    for (const fallenNo of fallen) {
      const player = state.f[fallenNo],
        [placeX, placeZ] = fromWorld(player.x, player.z);
      if (player === old || placeX > fighter + 2.4 || placeX < fighter - 6 || (placeZ - z) * far > 1.6) continue;
      [player.x, player.z] = toWorld(fighter + 2.9 + 1.3 * shares++, z + far * 0.6);
      player.lx = player.x;
      player.lz = player.z;
    }
  }
  // One of the beaten on the floor, with the head towards the throne. t: seconds since they are dragged, or -1.
  lays(player, fighter, z, time) {
    if (player.state !== 'dragged') this.set(player, 'dragged');
    player.t = time;
    [player.x, player.z] = toWorld(fighter, z);
    player.lx = player.x;
    player.lz = player.z;
    player.vx = player.vz = 0;
    player.face = this.upturned(this.s.f.indexOf(player)) ? -Math.PI / 2 : Math.PI / 2;
  }
  // One step of what the winner does before they sit down.
  reaps(player, what, time) {
    const state = this.s,
      at = (fighter, z, face) => {
        [player.x, player.z] = toWorld(fighter, z);
        player.lx = player.x;
        player.lz = player.z;
        player.face = face;
      };
    if (player.state !== what || time < STEP_SECONDS / 2) {
      this.set(player, what);
      this.as(state.heir, () => this.say(what));
    }
    player.t = time;
    if (what === 'loot') {
      const fighter = state.f[state.reign],
        [ahead, z] = fromWorld(fighter.x, fighter.z);
      return at(looterPlaceAt(time, ahead, this.upturned(state.reign)), z, -Math.PI / 2);
    }
    const felled = this.felled;
    felled.forEach((i, field) => {
      const entry = draggedBodyAt(time, felled.length, field, this.upturned(i));
      this.lays(state.f[i], entry.f, entry.z, time);
      if (Math.abs(entry.fell) < STEP_SECONDS / 2) this.as(state.heir, () => this.say('drops'));
    });
    at(haulDistanceAt(time), 0, Math.PI / 2);
  }
  // And then to the throne, and the beaten lie where they are to be found from now on.
  homes() {
    const state = this.s,
      i = state.heir,
      how = this.how,
      timing = THRONE_TIMES;
    this.felled.forEach((fallenNo, field) => {
      const resting = bodyRestingPlace(field, this.upturned(fallenNo));
      this.lays(state.f[fallenNo], resting.f, resting.z, LOOTING_TIMES.haul);
      state.f[fallenNo].face = resting.yaw;
    });
    this.stage(i, how > 1 ? timing.walk : timing.from, 0, Math.PI / 2);
    const player = state.f[i];
    Object.assign(player, { hx: player.x, hz: player.z, hy: player.face });
    this.set(player, 'crown');
    state.crown = how > 1 ? timing.back : 0;
    this.as(i, () => this.say('crown', { w: player.w, again: how }));
  }
  // ---------- what the screen and the camera ask during the fight ----------
  rival(i) {
    return this.fights && playerAt(i) >= 0 && this.s.f[i]?.vow === 1 && !this.s.f[i].gone;
  }
  stands(i) {
    return this.rival(i) ? this.s.f[i].state !== 'dead' : super.stands(i);
  }
  judge(i) {
    return this.rival(i) ? (this.pair ??= new ThronePair(this)).of(this.s, this.p, this.s.f[i]) : super.judge(i);
  }
  targets() {
    if (!this.s.act) return super.targets();
    return this.rival(this.me) ? this.seats.filter(i => i !== this.me && this.stands(i)) : [];
  }
  quarry(i) {
    return this.s.act ? (i === this.me ? this.targets() : []) : super.quarry(i);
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
            fighter = this.s.f[player.foe];
          return Math.hypot(player.x - fighter.x, player.z - fighter.z);
        })
      : super.dist(i);
  }
  aims(fighter, foe, yaw) {
    const i = this.s.f.indexOf(foe);
    return this.rival(i) ? this.judge(i).aims(fighter, foe, yaw) : super.aims(fighter, foe, yaw);
  }
  kneels(fighter, foe, ang) {
    const i = this.s.f.indexOf(foe);
    return this.rival(i) ? this.stands(i) && this.judge(i).kneels(fighter, foe, ang) : super.kneels(fighter, foe, ang);
  }
  kneeler(ang) {
    return this.fights ? (this.targets().find(i => this.kneels(this.p, this.s.f[i], ang)) ?? -1) : super.kneeler(ang);
  }
  // The shotgun hits everyone in front of it in the fight, unless they are dodging just then.
  coned(face) {
    if (!this.fights) return super.coned(face);
    const player = this.p,
      gun = LEVEL_ENGINE_RULES.gun,
      way = face ?? player.face,
      radius = FIGHT_RULES.radius;
    return this.targets().filter(i => {
      const fighter = this.s.f[i],
        distance = Math.hypot(fighter.x - player.x, fighter.z - player.z),
        placeX = Math.atan2(fighter.x - player.x, fighter.z - player.z) - way;
      return (
        distance - radius <= gun.far &&
        Math.abs(Math.atan2(Math.sin(placeX), Math.cos(placeX))) <= gun.arc + Math.asin(Math.min(1, radius / Math.max(distance, 0.01))) &&
        !this.judge(i).dodged(player, WEAPON_STATS[player.w].M.shotgun)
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
    if (this.s.act && this.beams >= 0) {
      this.s.now += STEP_SECONDS;
      return;
    } // nobody moves any more while they are taken away
    if (this.s.act && this.s.phase === 'fight') return this.courtly(input);
    const state = this.s,
      still = state.crown >= 0 && state.phase === 'fight';
    super.step(still ? input.map(resting) : input);
    if (state.phase !== 'fight') return;
    if (state.crown < 0 && state.since >= 0 && state.doors >= 0)
      for (const i of this.crew) {
        const player = state.f[i];
        if (state.crown < 0 && player.x > 380 && !player.up && player.state !== 'dead' && !this.rides(player) && this.strikes(player))
          this.as(i, () => this.crowns());
      }
    this.ends();
  }
  rides(player) {
    return player.shot >= 0 || player.hop >= 0 || player.heave >= 0 || SCENES.includes(player.state);
  }
  get scenes() {
    return SCENES;
  } // the other browsers accept them too, see validIsland in session.js
  carried() {
    const player = this.p;
    if (player.shot >= 0) this.shoot();
    else if (player.hop >= 0) this.hops();
    else if (player.state === 'crown') this.crowned();
    else if (player.heave >= 0) this.heaves();
  }

  // ---------- the enemies ----------
  bind(kit, field) {
    super.bind(kit, field);
    const me = () => this.s.f[field + 1];
    if (MOBS[field].kind === 'grandwizard') kit.spots = ROOF.spots.map(([x, z]) => ({ x, z }));
    if (kit.floor)
      kit.floor = (x, z) => {
        const storey = me().up;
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
    return player.shot >= 0 || this.atTop ? TOP : this.s.f[player.foe]?.giant ? player.foe : TOP;
  }

  // ---------- chests, levers, doors ----------
  // In the square with him, and for a moment after he has fallen, so that the end of the fight is seen and heard.
  get atTop() {
    const state = this.s,
      player = this.p;
    return player.top || (state.since >= 0 && state.since < 6 && player.x > FAR && player.shot < 0);
  }
  // Is somebody on the drawbridge, or over it?
  get crossed() {
    return this.crew.some(i => {
      const { x, z, state } = this.s.f[i];
      return state !== 'dead' && x > BRIDGE.from - 0.6 && x < BRIDGE.hinge[0] + 1 && Math.abs(z - BRIDGE.z) < BRIDGE.w + 0.8;
    });
  }
  get usable() {
    return super.usable && !this.p.aloft && !this.s.act;
  }
  // Besides the chests and the lever of the shortcut: the lever of the drawbridge, the doors of the castle, and the throne.
  get other() {
    const state = this.s,
      player = this.p,
      after = this.freed;
    if (player.up || !after) return '';
    if (LAND.bridgeStill(after) && far(player, LEVER2) <= KINGDOM.bridge.near) return state.bridge >= 0 && this.crossed ? 'busy' : 'bridge';
    const doors = KINGDOM.doors;
    if (
      state.doors < 0 &&
      !this.crew.some(i => state.f[i].heave >= 0) &&
      player.x > doors.from &&
      player.x < DOOR.x &&
      Math.abs(player.z) < doors.wide
    )
      return 'doors';
    const [fighter, z] = fromWorld(player.x, player.z);
    return state.doors >= 0 && state.crown < 0 && fighter > 0.6 && Math.hypot(fighter - 1.4, z) <= KINGDOM.throne.near ? 'throne' : '';
  }
  get prompts() {
    return {
      bridge: this.s.bridge < 0 ? 'Lower the drawbridge' : 'Raise the drawbridge',
      busy: 'Somebody is on the drawbridge',
      doors: 'Push the doors open',
      throne: 'Take the throne',
    };
  }
  get news() {
    const since = this.s.since;
    return since >= 0.7 && since < 5.5 ? 'freed' : '';
  }
  uses(what) {
    const state = this.s,
      player = this.p;
    if (what === 'bridge') {
      const raise = state.bridge >= 0;
      state[raise ? 'lift' : 'bridge'] = 0;
      this.say('lever', { bridge: raise ? 'up' : 'down' });
    } else if (what === 'doors') {
      Object.assign(player, { heave: 0, hx: player.x, hz: player.z, hy: player.face, low: false, sip: -1, trig: -1 });
      this.set(player, 'push', { block: false, sprint: false, queued: -9, want: '' });
    } else if (what === 'throne') this.crowns();
  }
  clocks() {
    const state = this.s;
    for (const field of WORLD)
      if (state[field] >= 0 && state[field] < 99) {
        const was = state[field];
        state[field] += STEP_SECONDS;
        if (field === 'bridge' && was < 4.8 && state[field] >= 4.8) this.events.push({ kind: 'thump', by: 0, vs: 0, tick: state.tick });
      }
    if (state.lift >= BRIDGE.time) state.bridge = state.lift = -1;
    if (!this.stands(TOP) && state.since < 0) this.frees();
  }
  // ---------- once Sir Brightmane is beaten ----------
  // That isn't the end: the way back and the castle open. It ends on the throne, or when the player falls who is on their own.
  get won() {
    return false;
  }
  get cleared() {
    return this.s.since >= 0;
  }
  frees() {
    const state = this.s;
    state.since = 0;
    for (const i of this.seats) {
      state.f[i].top = state.f[i].fresh = false;
    }
    this.events.push({ kind: 'freed', by: 0, vs: TOP, tick: state.tick });
  }
  // What a state that comes over the network has to hold besides Scout Island's.
  sound(state, us) {
    const storeys = fighter => Number.isInteger(fighter.up) && fighter.up >= 0 && fighter.up <= LAST;
    return (
      super.sound(state, us) &&
      WORLD.every(field => Number.isFinite(state[field])) &&
      [state.act, state.reign, state.heir, state.prize, state.hauls, state.backs].every(Number.isInteger) &&
      state.prize >= 0 &&
      state.prize <= 3 &&
      state.hauls >= 0 &&
      state.hauls < 16 &&
      state.backs >= 0 &&
      state.backs < 16 &&
      state.act >= 0 &&
      state.act <= ACT.roar &&
      [state.span, state.fell].every(Number.isFinite) &&
      [state.reign, state.heir].every(i => i === -1 || (playerAt(i) >= 0 && !!state.f[i])) &&
      (state.act ? state.reign >= 0 : true) &&
      (state.act !== ACT.takes || state.heir >= 0) &&
      us.every(
        player =>
          [0, 1, 2].includes(player.vow) &&
          Number.isInteger(player.row) &&
          player.row < KNEELING_PLACES.length &&
          (player.vow !== 2 || player.row >= 0),
      ) &&
      state.f.every(storeys) &&
      us.every(
        player =>
          Object.keys(OWN).every(field => Number.isFinite(player[field])) && storeys({ up: player.su }) && typeof player.out === 'boolean',
      )
    );
  }
}
export const { seat, playerAt, clear } = ROAD;
registerLevel('kingdom', { Sim: KingdomSim, seat });
