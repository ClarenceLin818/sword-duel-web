// The rules of every level: one player, or up to four friends, on the way to a boss, past the enemies who stand there. Each level has a
// file of its own that makes its rules with trail (isle.js is the plainest one). Scout Island was the first, so a few names here are still
// about an island.
// Everyone keeps the rules they have in a duel or in the boss fight. For that each mob has a judge: the Sim that runs his practice fight,
// whose state holds only him and the player he is up against at that moment.
// What a duel doesn't know is here: hills and coasts instead of a round floor, several mobs at once, who notices the player, the healing
// pots, the shotgun and the cannon.
// The player, or the host, is fighter 0, mob k of MOBS (isle-map.js) is fighter k+1, and the friends come after the mobs, see seat. A fight
// plays back exactly from the players' buttons and opts.seed.
// Most rules here are about one player: this.p, who is fighter me. as(i, fn) asks something as player i, and between two steps me is the
// one
// this screen belongs to (eye).
// Whatever a player has or does is a plain field of their fighter. sim.s holds everything that matters, so that it can be copied, sent and
// wound back (session.js).
import { TOOL, toolkit, given, busy, using } from '../rules/player-tools.js';
import { cure, touched } from '../rules/effects.js';
import {
  Sim,
  typeOf,
  RULES,
  STEP,
  WEAPON_IDS,
  ARMS,
  SPIN,
  MOBILE,
  JUMP,
  AIR,
  NEUTRAL,
  ATTACKS,
  fighter,
  waits,
  soar,
  SPECIAL,
} from '../rules/sim.js';
import { Bot, PRESETS } from '../rules/bot.js';
import { wakes } from './boss.js';
import { SHOTGUN, potsAndShotgun } from './pots-and-shotgun.js';
import { CAST } from '../definitions/registry.js';
import { over, rimmed } from '../rules/ledges.js';
import { LANDING, slid } from '../rules/landing.js';
import { THROW, flight as soars } from '../definitions/moves.js';
import { worldPolys } from '../drawing/arena-geometry.js';
import { ranked, NUMBERS } from '../definitions/numbers.js';
import { PORTAL, TELEPORT, packed } from '../rules/run.js';
import { Chest, BOX, dealt, untouched, shut, lidsOn, known, sound as shipshape } from '../rules/chests.js';
import { ITEM, has, count, mostOf, filled } from '../definitions/items.js';
import { LEVELS, STATS, outfit, buy, harder } from '../definitions/souls-levels.js';
import { GIFT, PLAIN, lays, picks } from './helping-hand.js';

export const ISLAND = {
  // Asked for by Clarence: a mob notices the player only by seeing them himself, in a cone in front of him that is 10 metres long, and
  // tells nobody. All who noticed may attack at once.
  sees: 10,
  high: 5,
  cone: (55 * Math.PI) / 180, // how far he sees, how much higher or lower the player may be, and how far to each side of where he faces
  // His eyes over the ground, for somebody of the player's size, and what he has to see of the player: one of these places, [to the side,
  // up]. The land, the cave and every object can be in the way, also asked for by Clarence.
  eyes: 1.6,
  seen: [
    [0, 1.6],
    [-0.25, 1.1],
    [0.25, 1.1],
    [0, 0.45],
  ],
  // Crouching and footsteps, both asked for by Clarence: whoever crouches is slower and makes no sound, and a mob hears any other footsteps
  // close by, also behind him. But he takes a moment before he turns round, a short one, and jumps a little when he is startled: both asked
  // for by Clarence too.
  // button: the number for the map that means the button. pace: how fast a crouching player walks, as a share of running. wait: how long a
  // press is remembered. seen: as above, but of somebody who crouches.
  low: {
    button: 7,
    pace: 0.4,
    wait: 0.4,
    seen: [
      [0, 1.15],
      [-0.25, 0.8],
      [0.25, 0.8],
      [0, 0.4],
    ],
  },
  // Respawn in the menu, only in God mode, asked for by Clarence: the number for the map that means it. See respawn.
  spawn: { button: 8 },
  // near: from how far a mob hears footsteps, in metres. from: anything slower than this makes none, in metres a second. wait: seconds
  // until he turns. turn: how fast he does, in radians a second. looks: how long he then looks that way before he forgets about it.
  ears: { near: 5, from: 0.6, wait: 0.4, turn: 5, looks: 1.5 },
  // seconds between seeing a player and going after them, asked for by Clarence. Whoever is on his guard already, or is hit, goes at once
  startle: 0.4,
  // the little jump of a mob who sees or hears a player, or sees an ally who fell or is after one, in metres and seconds. Only to be seen:
  // the rules don't know of it
  hop: { high: 0.22, lasts: 0.3 },
  // A dead ally, asked for by Clarence: a mob who sees one, with the same eyes as he sees a player, goes to the body, looks at it and then
  // searches the ground round it. He tells nobody, and each body alarms him once.
  // every: he looks out for bodies once in so many steps. fallen: for how many seconds somebody has to be down. lies: what he has to see of
  // the body, as in seen. starts: seconds until he sets off. walk, seek: how fast he goes there, and while he searches.
  // near: how far from the body he stops, besides the width of his own. looks: how long he looks at it. places, from, to: how many places
  // he then searches, and how far from the body they are. scans, turn: how long he looks round at each, and how far to either side.
  // stuck: after so many seconds without getting any nearer he looks for a way round, with one bend, and if there is none he makes do with
  // where he is.
  alarm: {
    every: 6,
    fallen: 0.8,
    lies: [
      [0, 0.35],
      [-0.4, 0.3],
      [0.4, 0.3],
    ],
    starts: 0.4,
    walk: 2.6,
    seek: 1.9,
    near: 1,
    looks: 2.2,
    places: 3,
    from: 3,
    to: 8,
    scans: 2,
    turn: 1.1,
    stuck: 1.5,
  },
  // An ally who is after a player, asked for by Clarence: a mob who sees him, again with the same eyes, is startled and looks at him, and
  // walks after him slowly only once he is far away, to find out why. The player he still has to see himself, and only whoever is after a
  // player startles others.
  // from: how far away the ally has to be before he sets off, asked for by Clarence. until: how near he comes then. pace: how fast he
  // walks. When the ally is no longer after anybody, he searches where he last was, as at a body.
  // takes: seconds until it dawns on somebody who suspected nothing, from and to, drawn anew each time so that a group doesn't jump all at
  // once. Asked for by Clarence.
  follow: { from: 8, until: 7, pace: 1.45, takes: [0.6, 1] },
  leash: 25, // how far the player gets from a mob's place before he gives up
  // Whom a mob who fights with buttons goes for among several players, asked for by Clarence after play testers found the mobs too easy to
  // steer: he weighs everyone he knows of and goes for whoever counts most. See weigh.
  // near: what being right beside him counts, falling to nothing at the end of his sight. hurt: what it counts to have taken all his health
  // off him lately, and cools: what is left of that after each step, about a third after 8 seconds. parry: what a parry against him adds to
  // it.
  // stays: what the one he is after already has ahead, and bores: over so many seconds after the hold that fades to nothing, so that nobody
  // keeps him for ever by blocking while a friend stands by. open, reach: what it counts when somebody within reach drinks, is staggered or
  // attacks somebody else with their back to him. crowd: what each other mob who is after the same player takes off. luck: the most that
  // chance adds.
  // every: seconds between two looks while he is free; he also looks as soon as a string of attacks is over. first, hold: for how long he
  // stays with whoever he noticed, and with whoever he turned to.
  // twice: a second blow within so many seconds turns him at once, as does a critical strike or breaking his posture. One blow alone
  // doesn't any more, and none that he blocks or parries counts. sworn: for so long after that nobody else can turn him the same way, so
  // that two players can't make him turn back and forth. feels: he knows of anybody this near whom nothing hides, also behind him.
  // A kind's taste changes this: far (he likes the furthest instead of the nearest), hurt, stays and luck (times as much), hold (seconds).
  threat: {
    near: 1,
    hurt: 1.5,
    cools: 0.999,
    parry: 0.2,
    stays: 0.35,
    open: 1.2,
    reach: 3.5,
    crowd: 0.4,
    luck: 0.4,
    every: 0.5,
    first: 1,
    hold: 4,
    twice: 2,
    sworn: 2.5,
    bores: 10,
    feels: 5,
  },
  // Giving up, asked for by Clarence: he keeps his eyes on the player and backs away slowly towards his place, until something comes
  // between them or they are far metres apart. pace: how fast, in metres a second.
  parts: { far: 30, pace: 1.1 },
  lock: 18,
  near: 14, // how far away someone can be locked on to, and an attack without the lock looks for someone to turn to
  step: 1.7, // a blow doesn't reach someone who stands this much higher or lower
  pot: ITEM.pot,
  gun: TOOL.gun,
  spin: TOOL.spin, // the healing pots, see items.js, and the shotgun and the spin attack, see player-tools.js
  // The lever of a shortcut: how close the player has to stand to pull it, and how many seconds later one can go through the gates.
  lever: { near: 2.2, opens: 0.8 },
  // a thrower whom nobody can reach, because he stands higher or lower, throws again after this many seconds at the latest, see bind
  throws: 1.1,
  box: BOX, // the chests, see chests.js
  // Jumping off a ledge, asked for by Clarence: whoever walks, dashes, rolls or jumps over an edge falls until there is ground under them.
  // An attack, a blow or a push stops at the edge.
  // late: whoever presses jump this many seconds after walking off an edge still jumps. most: the fastest a dash or roll goes over one,
  // metres a second. aside: how far whoever lands at the foot of a wall is moved to where they can stand, metres.
  // step: ground this much higher than the feet can still be jumped on to. slope: ground that climbs more than this in 0.45 metres holds
  // nobody, as in steep: they slide down it, slides metres a second, over ground dips at drop. stuck: after so many seconds of that without
  // finding a hold, or in the sea, they are put back where they jumped, waits seconds later.
  fall: { late: 0.12, most: 9, aside: 4.5, step: 0.35, slope: 0.75, slides: 5, drop: 6, stuck: 1.6, flat: 0.4, waits: 0.55 },
  // An enemy who can't get to a player on another level: he looks for a way round, and gives up if there is none. every: he checks once in
  // so many steps. run: how fast he goes round. over: from how many metres of difference in height on.
  cut: { every: 12, run: 4, over: 0.9 },
  board: 2.75, // how near the cannon you climb in
  walk: 1.45,
  home: 3.2, // metres a second on patrol, and on the way back
  // With friends. again: seconds until someone who fell is back on the beach. rows: where each player starts and lands, in metres to the
  // side of the first. wary: how near someone comes to Big Toast before he stops waiting for the others.
  // revive, only in a Run: near: how close to a fallen friend's place a thrown weapon has to pass or land to bring them back, and high: how
  // far above the ground at most, both besides the weapon's own size. health: the share of their full health they get up with. from: where
  // in the clip of the landing they start to get up.
  revive: { near: 0.85, high: 0.45, health: 0.3, from: 1.3 },
  again: RULES.roundEnd,
  rows: [0, 1.7, -1.7, 3.4],
  wary: 6,
  ease: 3,
};

const STILL = {
  attack: false,
  block: false,
  dash: false,
  roll: false,
  jump: false,
  sprint: false,
  forward: 0,
  side: 0,
  loose: false,
  yaw: 0,
};

const BASICS = ATTACKS.slice(0, 3),
  holds = move => typeOf(move) === 'hold'; // has he a player in his hands?
const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle)),
  far = (one, other) => Math.hypot(one.x - other.x, one.z - other.z);
const copy = x =>
  Array.isArray(x)
    ? x.map(copy)
    : x && typeof x === 'object'
      ? Object.fromEntries(Object.entries(x).map(([key, value]) => [key, copy(value)]))
      : x;
// Everything a mob's head keeps from one step to the next, always in the same order. The rest of it is set anew every time.
const APART = ['set', 'rnd', 'out', 'thought'],
  mind = bot =>
    Object.fromEntries(
      Object.keys(bot)
        .filter(field => !APART.includes(field) && bot[field] !== undefined)
        .sort()
        .map(field => [field, copy(bot[field])]),
    );

// Every object as a round space that holds it, and the planes of its sides: [x, y, z, distance], less than 0 inside.
export const sidesOf = list =>
  list.map(([sideCount, top, x, y, z, pitch, yaw, roll, sizeX, sizeY, sizeZ]) => ({
    x,
    y,
    z,
    r: (Math.hypot(sizeX, sizeY, sizeZ) / 2) * Math.max(1, top),
    planes: worldPolys({
      shape: sideCount ? (sideCount < 0 ? 'cone' : 'cylinder') : 'box',
      sides: Math.abs(sideCount),
      top,
      location: { x, y: z, z: y },
      rotation: { pitch, yaw, roll },
      size: { x: sizeX, y: sizeY, z: sizeZ },
    }).map(face => {
      const [normalX, normalZ, normalY] = face.normal,
        corner = face.verts[0];
      return [normalX, normalY, normalZ, -(normalX * corner[0] + normalY * corner[2] + normalZ * corner[1])];
    }),
  }));
// ---------- one way to a boss ----------
// Makes the rules for a level like Scout Island: { Sim, seat, playerAt, clear }. The orc level uses it too, see canyon.js.
// land: where everything stands and how high the ground is, see isle-map.js. objects: what hides a player, see isle-objects.js. kinds: mobs
// who aren't in CAST (registry.js), or are different here. map: whose floor the boss's arena has. far: his arena begins past this x.
// boss: his numbers. keeps: what else stays with a player who falls, and what it is at first.
// What stands in the level comes with the land: its chests (CHESTS, see chests.js), the lever and gates of a shortcut (LEVER, GATES), and
// the mobs (MOBS), see isle-places.js.
// tier: how strong everybody in it is and what they are worth, see numbers.js.
export const trail = ({ land, objects, kinds, map, tier = 0, far: FAR, boss, keeps = {} }) => {
  const { MOBS, SPAWN, CANNON, BOSS: ARENA, SHOT, at, ground, rock, flight, bars, DEEP } = land,
    TOP = MOBS.length - 1; // TOP: the boss
  // Which fighter a player is, and which player a fighter is, or -1 for a mob.
  const seat = playerNo => (playerNo ? TOP + 1 + playerNo : 0),
    playerAt = i => (i ? (i > TOP + 1 ? i - TOP - 1 : -1) : 0);
  // What stays with a player who falls, and what it is at first.
  const HEATS = ['heat0', 'heat1', 'heat2', 'heat3'],
    KINDS = { ...CAST, ...kinds },
    PAIR = boss.pair,
    kindOf = mobNo => KINDS[MOBS[mobNo].kind],
    RANKS = [1, 2, 3, 4].map(count => MOBS.map(mob => ranked(mob.kind, tier, count))); // RANKS: by how many players are in the game
  const BOXES = land.CHESTS; // where the chests stand. What is in them is drawn for every game, see stock and chests.js
  const FIRST = { bag: {}, falls: 0, ...PLAIN, ...untouched(BOXES.length), ...keeps };
  // A level can have floors above each other: then its land says how high the ground is for a fighter (stand) and which storey a place is
  // on for someone who comes from another (storey), and fighters have a number up. See kingdom-map.js.
  const stand = land.stand || ((fighter, x = fighter.x, z = fighter.z) => ground(x, z)),
    storey = land.storey || (() => 0);
  // The gates of the shortcut as something nobody can look through, while they are shut.
  let barred;
  const gates = () =>
    (barred ??= sidesOf(
      land.GATES.map(({ at: [x, z], dir: [dirX, dirZ] }) => [
        0,
        1,
        x,
        ground(x, z) + land.GATE[2] / 2,
        z,
        0,
        (Math.atan2(dirZ, dirX) * 180) / Math.PI,
        0,
        ...land.GATE,
      ]),
    ));
  let sides;
  const box = chest =>
    (([x, z], [faceX, faceZ]) => [
      0,
      1,
      x,
      ground(x, z, chest.up || 0) + chest.size[2] / 2,
      z,
      0,
      (-Math.atan2(faceX - x, faceZ - z) * 180) / Math.PI,
      0,
      ...chest.size,
    ])(at(...chest.at), at(...chest.face));
  // Is there nothing between these two places?
  function clear(start, end, more = []) {
    // more: what only sometimes stands there, as in sides
    const way = end.map((value, i) => value - start[i]),
      length = Math.hypot(...way);
    sides ??= sidesOf([...objects, ...BOXES.map(box)]);
    for (const thing of more.length ? [...sides, ...more] : sides) {
      const share = Math.min(
        1,
        Math.max(
          0,
          ((thing.x - start[0]) * way[0] + (thing.y - start[1]) * way[1] + (thing.z - start[2]) * way[2]) / (length * length || 1),
        ),
      );
      if (
        Math.hypot(start[0] + way[0] * share - thing.x, start[1] + way[1] * share - thing.y, start[2] + way[2] * share - thing.z) > thing.r
      )
        continue;
      let from = 0,
        to = 1;
      for (const [x, y, z, distance] of thing.planes) {
        const offset = x * start[0] + y * start[1] + z * start[2] + distance,
          closing = x * way[0] + y * way[1] + z * way[2];
        if (closing < -1e-9) from = Math.max(from, -offset / closing);
        else if (closing > 1e-9) to = Math.min(to, -offset / closing);
        else if (offset > 0) to = -1;
        if (from >= to) break;
      }
      if (from < to) return false;
    }
    for (let distance = 0.4; distance < length - 0.2; distance += 0.4) {
      const share = distance / length,
        x = start[0] + way[0] * share,
        y = start[1] + way[1] * share,
        z = start[2] + way[2] * share;
      if (ground(x, z) > y || rock(x, y, z)) return false;
    }
    return true;
  }
  // Is anything of b's body open to a, from this height over the ground?
  const feet = fighter => (fighter.aloft ? fighter.base + soar(fighter) : stand(fighter)); // how high somebody's feet are, also in a jump
  const reaches = (watcher, up, target, more, parts = target.low ? ISLAND.low.seen : ISLAND.seen) => {
    const distance = far(watcher, target),
      y = feet(target),
      from = [watcher.x, stand(watcher) + up, watcher.z],
      acrossX = distance > 0.01 ? (target.z - watcher.z) / distance : 1,
      acrossZ = distance > 0.01 ? -(target.x - watcher.x) / distance : 0;
    return parts.some(([side, height]) => clear(from, [target.x + acrossX * side, y + height, target.z + acrossZ * side], more));
  };

  class Trail extends Sim {
    get land() {
      return land;
    }
    seat(playerNo) {
      return seat(playerNo);
    }
    playerAt(i) {
      return playerAt(i);
    }
    get through() {
      return !!land.LEVER && this.s.lever >= ISLAND.lever.opens;
    } // is the shortcut open?
    get shut() {
      return !land.GATES || this.through ? [] : gates();
    } // what only sometimes stands in the way, for clear
    get shows() {
      return null;
    } // what only this level draws, see scene in view.js
    fills(player) {
      return mostOf(player, 'pot');
    } // how many healing pots a player has when they are all full
    // opts.seed: any whole number. opts.level: easy, normal or hard, for everyone who fights with buttons. opts.players: how many, up to 4.
    // opts.eye: the fighter whose screen this is.
    // opts.god: God mode, as in a boss fight (boss.js), for a player on their own. Nobody can hurt, stop or push them, and whatever they
    // hit is beaten at once, asked for by Clarence, even if it blocks. They can still be grabbed, but it costs them nothing, and the way
    // over to the boss is never closed. It can change at any time. helped: it was on at some moment since the beach.
    // opts.run: this map is part of a Run (run.js), and next is the name of the map after it, or ''. single: it is the only map, played for
    // itself, by the same rules. packs: what each player brings along, by the player's number.
    constructor(opts = {}) {
      super({ seed: 1, level: 'normal', players: 1, eye: 0, ...opts, practice: true, island: true });
    }
    // The judges and the mobs' heads (this.B) are kept beside the state, so they follow it when it is replaced by an earlier one or by the
    // host's.
    get s() {
      return this.state;
    }
    set s(state) {
      this.state = state;
      if (state && this.J && state.f.length > TOP + 1) this.link();
    }
    get god() {
      return !!this.opts.god && !this.many;
    }
    begin(weapons) {
      this.helped = false;
      const all = this.seats;
      this.J = null;
      this.me = 0;
      super.begin([weapons[0] || 0], map);
      const state = this.s;
      state.phase = 'fight';
      state.again = this.none();
      Object.assign(state, { falls: 0, portal: -1, through: 0, lids: shut(BOXES.length), minds: {}, heard: {} });
      // falls: how often anybody fell. lids: see chests.js. lever: seconds since somebody pulled it, or -1. minds: what the mobs who are
      // after someone have in mind. heard: what they haven't answered yet
      if (land.LEVER) state.lever = -1;
      for (const id of WEAPON_IDS) ARMS[id].M.shotgun = SHOTGUN;
      this.J = [];
      this.B = [];
      this.bound = -1;
      this.close = [];
      this.arrive(0, weapons[0] || 0);
      MOBS.forEach((_, mobNo) => this.settle(mobNo));
      all.forEach((i, playerNo) => {
        if (i) this.arrive(i, weapons[playerNo] || 0);
      });
      if (this.many) this.resize();
      this.be(this.opts.eye);
    }
    link() {
      const state = this.s;
      this.J.forEach((judge, mobNo) => {
        judge.s.f = [state.f[this.me] || state.f[0], state.f[mobNo + 1]];
        judge.s.now = state.now;
        judge.s.phase = state.phase;
        judge.s.freeze = 0;
        judge.events.length = 0;
        for (const event of state.heard[mobNo] || []) judge.events.push({ ...event });
        const bot = this.B[mobNo];
        if (bot && state.minds[mobNo]) {
          for (const field of Object.keys(bot)) if (!APART.includes(field)) bot[field] = undefined;
          Object.assign(bot, copy(state.minds[mobNo]));
        }
      });
      this.be(this.opts.eye);
      this.close = this.nearby();
    }
    // Notes down what the mobs have in mind. Always new objects, because earlier copies of the state still hold the last ones.
    jot() {
      const state = this.s;
      state.minds = {};
      state.heard = {};
      this.J.forEach((judge, mobNo) => {
        if (judge.events.length) state.heard[mobNo] = judge.events.map(event => ({ ...event }));
        if (this.B[mobNo] && this.after(mobNo + 1)) state.minds[mobNo] = mind(this.B[mobNo]);
      });
    }

    // ---------- the players ----------
    get many() {
      return this.opts.players > 1;
    }
    get seats() {
      return Array.from({ length: this.opts.players || 1 }, (_, playerNo) => seat(playerNo));
    }
    get crew() {
      return this.seats.filter(i => !this.s.f[i].gone);
    } // who is still in the game, standing or not
    get p() {
      return this.s.f[this.me];
    }
    be(i) {
      this.me = i;
      const player = this.s.f[i];
      for (const judge of this.J) judge.s.f[0] = player;
    }
    as(i, action) {
      const was = this.me;
      if (i === was) return action();
      this.be(i);
      try {
        return action();
      } finally {
        this.be(was);
      }
    }
    get fixed() {
      return true;
    }
    get goal() {
      return 1;
    }
    get left() {
      return this.s.f.slice(1, TOP + 1).filter(fighter => fighter.state !== 'dead' && fighter.side).length;
    } // mobs still standing, without Big Toast
    get atTop() {
      return this.p.top;
    } // on Big Toast's island
    name(i) {
      return playerAt(i) < 0 ? kindOf(i - 1).name : i === this.opts.eye ? 'You' : 'Friend';
    }
    judge(i) {
      return this.J[i - 1];
    }
    get giant() {
      return this.p.shot >= 0 || this.atTop ? TOP + 1 : TOP;
    } // the one of the two giants whom the player could be fighting

    // ---------- putting everyone in place ----------
    // Player i on the beach, with all the pots full.
    // top: on Big Toast's island. shot: seconds since climbing into the cannon, or -1, and bx, bz: from where. bag: what they carry, see
    // items.js. sip: seconds since one was put to the mouth, or -1.
    // fresh: they have landed from the cannon and not done anything since. Until then the boss leaves them alone.
    // What they remember of their tools is in player-tools.js, and of the chests in chests.js. falls: how often this player fell. dealt:
    // damage to Big Toast since he last chose whom to go for.
    // used: the button for chests is down and has already done something, so it has to be let go first.
    // low: they crouch. stoops, darts: the buttons for crouching and sprinting are down. duck: how long a press to crouch is still
    // remembered.
    arrive(i, weapon) {
      const state = this.s,
        playerNo = playerAt(i),
        old = state.f[i]?.souls === undefined ? this.brings(playerNo) : state.f[i],
        [x, z] = at(...SPAWN.at),
        player = fighter(0, WEAPON_IDS[weapon % WEAPON_IDS.length], state.map),
        kept = { ...FIRST };
      for (const field in FIRST) if (old[field] !== undefined) kept[field] = old[field];
      Object.assign(player, {
        x,
        z: z + ISLAND.rows[playerNo],
        face: Math.PI / 2,
        pause: 0,
        foe: old.foe || 1,
        mark: old.mark || 1,
        prey: -1,
        hitBy: -1,
        struck: 0,
        gone: false,
        dealt: 0,
        top: false,
        fresh: false,
        shot: -1,
        bx: 0,
        bz: 0,
        sip: -1,
        thirst: -9,
        asks: false,
        healed: false,
        ...toolkit(state.now),
        low: false,
        stoops: false,
        darts: false,
        used: false,
        duck: 0,
        ...kept,
        bag: filled(kept.bag),
      });
      outfit(player, old);
      player.lx = player.x;
      player.lz = player.z;
      state.f[i] = player;
      if (i === this.me) this.be(i);
    }
    // What a player has when the map begins.
    brings(playerNo) {
      const pack = this.opts.packs?.[playerNo];
      return pack ? { ...pack, had: known(this.stock, pack.bag) } : {};
    }
    get packs() {
      return this.seats.map(i => packed(this.s.f[i]));
    } // what they take along to the next one
    // A mob fresh in his place, with a judge of his own.
    // hunts: which player he is after. hitBy and prey: who hit him last, and whom he parried last. struck: whom this swing has hit, a bit
    // for each player. luck: what his chances are drawn from.
    // ear: seconds since he heard footsteps, or -1. hx, hz: where from. gaze: how long he has been looking there.
    // mood: 'home' in his place, 'after' a player, 'alert' because of a dead ally, see inquire, or 'back' on his way home. known: the
    // bodies he has seen, a bit for each mob. Those from before the player's last fall alarm nobody.
    // task: what he is doing while alert. clock: for how long. bx, bz: the body. gx, gz: where he is going. best, idle: how near he has
    // come to that, and seconds since he last came nearer. round: he goes by way of wx, wz, and bends: how often he has done so. left: how
    // many places he still wants to search. ahead: which way he looks round. lead: the ally he follows, or 0. heed: whom he has already
    // seen be after a player, a bit for each mob, until that one calms down.
    // shock: seconds since he saw a player and was startled, or -1. spied: which player.
    // eyed: the ally whom he has seen be after a player, before he has grasped it, or 0. dawns: when he will.
    // eyesOn: the player on whom he keeps his eyes while he backs away, or -1.
    // heat0 to heat3: how much of his health each player has taken off him lately, see ISLAND.threat. rap0 to rap3: when each last struck
    // him. veers: the player he turns to as soon as his swing is over, or -1. bides: until when he stays with the one he is after. sworn:
    // until when blows can't turn him again. onset: since when he has been after this one. peeks: when he weighs them next.
    // How many players are in the game, standing or not, and what a mob is like against so many on a map of this tier.
    get company() {
      return Math.max(1, this.seats.filter(i => !this.s.f[i]?.gone).length);
    }
    rank(mobNo) {
      return RANKS[this.company - 1][mobNo];
    }
    // His full health, and his full posture if that grows with the players too, as a boss's and a mini-boss's does.
    might(mobNo) {
      const numbers = NUMBERS[MOBS[mobNo].kind];
      return [Math.round((numbers.health ?? numbers.size[0][0]) * this.rank(mobNo).health), numbers.brims?.[this.company - 1]];
    }
    settle(mobNo) {
      const place = MOBS[mobNo],
        kind = kindOf(mobNo),
        state = this.s,
        seed = ((this.opts.seed | 0) + mobNo * 101 + state.falls * 7919) | 0,
        luck = state.f[mobNo + 1]?.luck ?? seed;
      let judge = this.J[mobNo];
      const fresh = !judge;
      if (fresh) {
        judge = this.J[mobNo] = new kind.Sim({ seed });
        this.bind(judge, mobNo);
      }
      judge.opts.seed = seed;
      judge.asleep = true;
      Object.getPrototypeOf(judge).begin.call(judge, [0, 0], state.map);
      judge.asleep = false;
      const mob = judge.s.f[1],
        [x, z] = at(...place.at);
      mob.health = mob.most = this.might(mobNo)[0];
      const to = at(...(place.face || place.patrol[1]));
      Object.assign(mob, {
        x,
        z,
        lx: x,
        lz: z,
        face: Math.atan2(to[0] - x, to[1] - z),
        pause: 0,
        side: place.side ?? 1,
        mood: 'home',
        home: [x, z],
        leg: 1,
        rest: 0,
        hunts: 0,
        hitBy: 0,
        prey: 0,
        struck: 0,
        luck,
        eyes: 0,
        ear: -1,
        hx: x,
        hz: z,
        gaze: 0,
        known: MOBS.reduce(
          (bits, _, otherNo) => (otherNo !== mobNo && state.f[otherNo + 1]?.state === 'dead' ? bits | (1 << otherNo) : bits),
          0,
        ),
        task: 0,
        clock: 0,
        bx: x,
        bz: z,
        gx: x,
        gz: z,
        best: 1e6,
        idle: 0,
        bends: 0,
        wx: x,
        wz: z,
        round: false,
        left: 0,
        ahead: 0,
        lead: 0,
        heed: 0,
        shock: -1,
        spied: 0,
        cut: false,
        bar: -1,
        eyed: 0,
        dawns: 0,
        eyesOn: -1,
        heat0: 0,
        heat1: 0,
        heat2: 0,
        heat3: 0,
        rap0: -9,
        rap1: -9,
        rap2: -9,
        rap3: -9,
        veers: -1,
        bides: 0,
        peeks: 0,
        sworn: 0,
        onset: 0,
      });
      mob.eyes = mob.face;
      if (mob.giant) Object.assign(mob, { took0: -1, took1: -1, took2: -1, took3: -1 });
      judge.s.phase = 'fight';
      judge.s.f = [this.p, mob];
      judge.events.length = 0;
      state.f[mobNo + 1] = mob;
      if (fresh && kind.bot)
        this.B[mobNo] = new Bot(
          kind.bot({ mode: 'full', attackChoice: 'any', hold: false, ...(PRESETS[this.opts.level] || PRESETS.normal) }),
          () => this.chance(mobNo),
        );
      if (this.many) this.resize();
    }
    chance(mobNo) {
      const mob = this.s.f[mobNo + 1],
        seed = (mob.luck = (mob.luck + 0x6d2b79f5) | 0);
      let bits = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      bits = (bits + Math.imul(bits ^ (bits >>> 7), 61 | bits)) ^ bits;
      return ((bits ^ (bits >>> 14)) >>> 0) / 4294967296;
    }
    // When somebody leaves, every enemy goes down to what he has against those who are left, and keeps the share of it.
    resize() {
      MOBS.forEach((_, mobNo) => {
        const mob = this.s.f[mobNo + 1];
        if (!mob) return;
        const [most, brim = mob.brim] = this.might(mobNo);
        if (mob.most === most && mob.brim === brim) return;
        if (mob.state !== 'dead') mob.health = Math.ceil((mob.health / mob.most) * most);
        if (mob.brim) mob.posture *= brim / mob.brim;
        mob.most = most;
        mob.brim = brim;
      });
    }
    // Makes a mob's own Sim ask here about everything that is different on the island.
    bind(judge, mobNo) {
      const isle = this,
        own = Object.getPrototypeOf(judge),
        isPlayer = fighter => fighter === isle.p,
        up = (name, ...args) => own[name].apply(judge, args),
        took = () => 'took' + playerAt(isle.me);
      Object.assign(judge, {
        path: (fighter, x, z) => isle.path(fighter, x, z),
        guide: (fighter, x, z) => isle.goes(fighter, x, z), // for a rider, see mounted.js
        lifts: (fighter, i, idle) => {
          up('lifts', fighter, i, idle);
          if (isPlayer(fighter)) {
            [fighter.sx, fighter.sz] = isle.footing(fighter, fighter.x, fighter.z);
            Object.assign(fighter, { aloft: true, off: false, base: stand(fighter) });
          }
        },
        downs: fighter => (isPlayer(fighter) && fighter.aloft ? isle.downs(fighter) : up('downs', fighter)),
        hangs: fighter => isPlayer(fighter) && fighter.aloft && isle.hangs(fighter),
        keep: (fighter, inside) => isle.keep(fighter, inside),
        liesAt: (fighter, x, z) => stand(fighter, x, z),
        number: () => mobNo + 1,
        // f: whose weapon flies there. It goes by where its owner is, not by the mob they are up against, who may be on another floor
        open: (x, z, fighter) => (fighter ? (isle.passes(x, z, fighter) ? 1 : -1) : isle.open(x, z, isle.s.f[mobNo + 1])),
        emit: (kind, by, data) => {
          if (!judge.asleep) isle.tell(mobNo, kind, by, judge.named ? judge.named(data) : data);
        },
        away: (fighter, foe) => up('away', fighter, isle.s.f[fighter.hitBy] || foe),
        aims: (fighter, foe, yaw) => (!isPlayer(fighter) || far(fighter, foe) < ISLAND.near) && up('aims', fighter, foe, yaw),
        executes: fighter => up('executes', fighter) && (!!fighter.mob || !!fighter.giant || fighter.mark === mobNo + 1),
        // The one somebody parried last gets his block back, not the one he is locked on to.
        prey: fighter => isle.s.f[fighter.prey],
        full: fighter => (isPlayer(fighter) ? isle.full(fighter) : up('full', fighter)),
        weak: fighter => (isPlayer(fighter) ? fighter.health < (isle.most(fighter) * RULES.hurtBelow) / 100 : up('weak', fighter)),
        blow: (fighter, move) => {
          const blow = up('blow', fighter, move),
            god = isle.god,
            rank = isle.rank(mobNo);
          if (!isPlayer(fighter))
            return god
              ? { ...blow, damage: 0, posture: 0 }
              : rank.damage > 1
                ? { ...blow, damage: Math.round(blow.damage * rank.damage) }
                : blow;
          const harderBlow = harder(
            fighter,
            rank.dent && BASICS.includes(move) ? { ...blow, posture: Math.min(blow.posture, rank.dent) } : blow,
            move,
          );
          return god ? { ...harderBlow, damage: 2 * judge.s.f[1].most } : harderBlow;
        }, // what the player's levels change, and God mode on top: enough
        steady: fighter => (isPlayer(fighter) && isle.god && !['stagger', 'dead'].includes(fighter.state)) || up('steady', fighter),
        guarding: fighter => !isle.blasting && !isle.felling && up('guarding', fighter), // nobody blocks a shotgun, or any blow in God mode
        kneels: (fighter, foe, ang) => (isPlayer(fighter) ? isle.kneeler(ang) >= 0 : up('kneels', fighter, foe, ang)),
        // A critical strike goes to whoever kneels in front of the player, and the sure hit after a parry to the one who was parried.
        strike: (fighter, aim, ang) => {
          const what = up('strike', fighter, aim, ang),
            state = isle.s;
          if (isPlayer(fighter))
            isle.bound =
              what === 'critical'
                ? isle.kneeler(aim)
                : what === 'slash1' && state.now < fighter.riposteTill && isle.stands(fighter.prey)
                  ? fighter.prey
                  : -1;
          return what;
        },
        start: (fighter, move) => {
          fighter.struck = 0;
          if (!isPlayer(fighter)) return up('start', fighter, move);
          const to = isle.bound > 0 ? isle.bound : mobNo + 1;
          isle.bound = -1;
          fighter.mark = to;
          const judge = isle.judge(to);
          Object.getPrototypeOf(judge).start.call(judge, fighter, move);
        },
        // One swing can hit several, each once.
        lands: fighter => {
          if (!isle.hostile(isle.me, mobNo + 1)) return false;
          const player = isle.p,
            mob = judge.s.f[1],
            mine = isPlayer(fighter),
            bit = mine ? 1 << mobNo : 1 << playerAt(isle.me);
          if (
            !mine &&
            (isle.rides(player) || player.state === 'rise' || (player.state === 'held' && (!holds(mob) || player.hitBy !== mobNo + 1)))
          )
            return false;
          if (fighter.giant) {
            if (!isle.many) return up('lands', fighter) && isle.level(player, mob);
            const field = took(),
              was = fighter.hitN;
            fighter.hitN = fighter[field];
            try {
              return up('lands', fighter) && isle.level(player, mob);
            } finally {
              fighter[field] = fighter.hitN;
              fighter.hitN = was;
            }
          }
          if (fighter.stopped || fighter.struck & bit || (fighter.move === 'critical' && fighter.mark !== mobNo + 1)) return false;
          const was = fighter.landed;
          fighter.landed = false;
          try {
            return up('lands', fighter) && isle.level(player, mob);
          } finally {
            fighter.landed = was;
          }
        },
        resolve: (i, move) => {
          const player = isle.p,
            mob = judge.s.f[1],
            field = i && mob.giant && isle.many ? took() : '',
            was = mob.hitN;
          if (i && ARMS[mob.w].M[move]?.kind === 'grab' && mob.move !== move) return ''; // he has only two hands
          const god = !!i && isle.god,
            { slide, flash, health, posture } = player;
          const had = mob.health,
            stood = mob.state;
          if (field) mob.hitN = mob[field];
          judge.s.freeze = 0;
          isle.felling = !i && isle.god;
          let how;
          try {
            how = up('resolve', i, move);
          } finally {
            isle.felling = false;
          }
          const z = god && how === 'hit' ? 0 : judge.s.freeze;
          judge.s.freeze = 0;
          if (god) {
            player.slide = slide;
            if (how === 'hit') {
              player.flash = flash;
              player.health = health;
              player.posture = posture;
              Object.assign(
                isle.events.findLast(event => event.kind === 'hit'),
                { damage: 0, god: true },
              );
            }
          } // seen and heard, and nothing else; a grab still holds them
          if (field && how !== 'grab') mob.hitN = was;
          if (z > 0) {
            player.pause = Math.max(player.pause, z);
            if (!mob.giant || isle.crew.length < 2) mob.pause = Math.max(mob.pause, z);
          } // against several a giant isn't held up, or a blow by one would throw off another's parry
          if (i) {
            player.hitBy = mobNo + 1;
            mob.struck |= 1 << playerAt(isle.me);
            if (how === 'parry') {
              player.prey = mobNo + 1;
              mob.hitBy = isle.me;
              isle.stung(mobNo, ISLAND.threat.parry);
            }
            if (how === 'grab') mob.hunts = isle.me;
          } else {
            player.struck |= 1 << mobNo;
            mob.hitBy = isle.me;
            if (how === 'parry') {
              player.hitBy = mobNo + 1;
              mob.prey = isle.me;
            }
            if (mobNo === TOP && how === 'hit') player.dealt += isle.events.findLast(event => event.kind === 'hit')?.damage || 0;
            if (isle.after(mobNo + 1)) isle.pressed(mobNo, how, (had - mob.health) / isle.most(mob), stood);
            else {
              isle.wake(mobNo);
              isle.pressed(mobNo, how, (had - mob.health) / isle.most(mob), stood);
            }
            if (mob.state === 'dead') isle.beaten(mobNo);
          }
          return how;
        },
        meets: (i, was, now) =>
          i === 0 &&
          isle.close.some(
            otherNo =>
              isle.stands(otherNo + 1) &&
              isle.hostile(isle.me, otherNo + 1) &&
              isle.shares(isle.p, isle.s.f[otherNo + 1]) &&
              Object.getPrototypeOf(isle.J[otherNo]).meets.call(isle.J[otherNo], 0, was, now),
          ),
        drops: (fighter, along) => {
          while (
            along > 0.3 &&
            !isle.passes(fighter.flyX + Math.sin(fighter.flyA) * along, fighter.flyZ + Math.cos(fighter.flyA) * along, fighter)
          )
            along -= 0.2;
          up('drops', fighter, along);
        },
      });
      if (!KINDS[MOBS[mobNo].kind].bot)
        Object.assign(judge, {
          anew: fighter => {
            for (let playerNo = 0; playerNo < 4; playerNo++) fighter['took' + playerNo] = -1;
            up('anew', fighter);
          },
          rests: (fighter, extra) => {
            up('rests', fighter, extra);
            isle.pick(mobNo);
          },
        });
      if (judge.floor) judge.floor = (x, z) => ground(x, z);
      if (judge.stops) judge.stops = (start, end) => !clear([start.x, start.y, start.z], [end.x, end.y, end.z], isle.shut);
      // Somebody whom his blows can't reach, because one of the two stands on a ledge, gets something thrown at them from any distance.
      // kit.lobs: which strings do that, the first one he may do now; the last one is always ready.
      if (kindOf(mobNo).throws) {
        const lobs = judge.kit.lobs || ['throw'],
          strings = judge.kit.strings,
          waits = id => strings.find(string => string.id === id).wait;
        judge.decide = (fighter, foe) => {
          const now = isle.s.now;
          if (isle.level(fighter, foe)) return up('decide', fighter, foe);
          fighter.leapAt = Math.min(fighter.leapAt, now + ISLAND.throws);
          if (now >= fighter.leapAt - 1e-6 && Math.cos(judge.toward(fighter, foe) - fighter.face) > 0.88)
            judge.string(
              fighter,
              foe,
              lobs.find((id, index) => index === lobs.length - 1 || now >= fighter[waits(id)]),
            );
        };
      }
      Object.defineProperty(judge, 'team', {
        get: () => (judge.asleep ? [] : isle.crew.map(i => isle.s.f[i]).filter(player => player.top === (mobNo === TOP))),
      });
    }
    // This mob has fallen. Everyone gets the same Souls for him, wherever they are.
    beaten(mobNo) {
      const amount = this.rank(mobNo).souls;
      for (const i of this.crew)
        this.as(i, () => {
          this.p.souls += amount;
          this.say('souls', { amount });
        });
    }
    // ---------- Souls and levels, see souls-levels.js ----------
    // Levels can only be bought while nobody is after the player. That goes through the buttons like everything else: from 2 on, the number
    // for the map is the stat to buy a point in.
    get costs() {
      return LEVELS.costs;
    }
    get calm() {
      return this.s.phase === 'fight' && this.p.shot < 0 && this.p.state !== 'dead' && !this.chased;
    }
    shop(i) {
      const player = this.p,
        no = i.map > 1 ? i.map : 0,
        fresh = no && no !== player.buys,
        stat = STATS[no - 2];
      player.buys = no;
      if (fresh && stat && this.calm && buy(player, stat, this.costs)) {
        if (player.sip >= 0 && !player.healed) {
          player.sip = -1;
          player.thirst = -9;
          this.say('spare');
        }
        this.say('level', { stat: stat.id });
      }
    } // the level has filled the health, so a pot on its way to the mouth stays full

    // ---------- the land ----------
    // f: for whom, in a level where that makes a difference.
    open(x, z, fighter) {
      return land.open(x, z) ? 1 : -1;
    }
    // Can a weapon that this fighter has thrown fly over this place and lie there?
    passes(x, z, fighter) {
      return this.open(x, z, fighter) > 0;
    }
    liesAt(fighter, x, z) {
      return stand(fighter, x, z);
    }
    airy(fighter, x, z) {
      return this.passes(x, z, fighter);
    }
    quarry(i) {
      const player = this.s.f[i];
      return this.close
        .map(mobNo => mobNo + 1)
        .filter(
          foeNo =>
            this.stands(foeNo) &&
            this.hostile(i, foeNo) &&
            this.shares(player, this.s.f[foeNo]) &&
            !this.judge(foeNo).immune(this.s.f[foeNo]),
        );
    }
    bulk(foeNo) {
      const judge = this.judge(foeNo),
        mob = this.s.f[foeNo];
      return { wide: judge.wide(mob), tall: judge.tall(mob) };
    }
    get dry() {
      return false;
    } // there is no water round this level
    get arena() {
      return true;
    } // the boss's arena still holds whoever is in it
    shares(one, other) {
      return true;
    } // could these two get at each other? Not on different floors
    rides(player) {
      return player.shot >= 0;
    } // something carries the player, and their buttons do nothing
    level(one, other) {
      return Math.abs(feet(one) - feet(other)) < ISLAND.step;
    }
    // Can somebody be there? Also on the level strip in front of a ledge, see ledges.js.
    bears(x, z, fighter) {
      return (
        this.open(x, z, fighter) > 0 ||
        (x < FAR && rimmed(land, (placeX, placeZ) => this.open(placeX, placeZ) > 0, this.solid, x, z, this.stage))
      );
    }
    get stage() {
      return +!!this.through;
    } // whatever open and bars depend on besides the place, see ledges.js
    get solid() {
      return (x, z, y) => this.bars(x, z, y);
    }
    // Nobody walks up or down something steeper than this.
    steep(x, z, angle, fighter) {
      const stepX = Math.sin(angle) * 0.45,
        stepZ = Math.cos(angle) * 0.45;
      return (
        Math.abs(
          (fighter ? stand(fighter, x + stepX, z + stepZ) : ground(x + stepX, z + stepZ)) - (fighter ? stand(fighter, x, z) : ground(x, z)),
        ) > 0.75
      );
    }
    // Does a step to x, z take a fighter over an edge, from ground as high as y? See ledges.js.
    ledge(fighter, x, z, angle, y) {
      return over(land, this.solid, x, z, angle, y);
    }
    may(fighter, x, z) {
      return true;
    } // can somebody in the air get over this place?
    // ---------- jumping and falling ----------
    // Only players fall. While one is in the air (aloft), base is how high the ground was where they jumped, and soar in sim.js how far
    // over or under that they are, so nothing adds up from step to step.
    // Can someone who comes down here stay?
    holds(x, z, top, fighter) {
      if (top) return true;
      if (x > FAR && this.arena) return false;
      if (!this.bears(x, z, fighter)) return false;
      for (let direction = 0; direction < 8; direction++) if (this.steep(x, z, (direction * Math.PI) / 4, fighter)) return false;
      return true;
    }
    // Does the clip of a jump or a jump attack wait, because it would be over before the feet are down?
    hangs(fighter) {
      if (fighter.sunk >= 0 || fighter.skid > 0) return fighter.state === 'jump';
      const until =
        fighter.state === 'jump'
          ? fighter.t >= SPECIAL.dive.from && fighter.t < JUMP.land
            ? JUMP.land
            : 0
          : fighter.move === 'jumpAttack' && fighter.dive >= 0
            ? fighter.due
            : 0;
      return until > fighter.t && soar(fighter, fighter.air + until - fighter.t) + fighter.base - stand(fighter) > 0.06;
    }
    // Where somebody who falls from x, z into the sea is put back: the last place where they stood well, which minds looks for a few times
    // a second as they walk.
    footing(fighter, x, z) {
      return Math.hypot(fighter.sx - x, fighter.sz - z) < 6 && Math.abs(ground(fighter.sx, fighter.sz) - ground(x, z)) < 2.5
        ? [fighter.sx, fighter.sz]
        : [x, z];
    }
    minds(player) {
      if (
        this.s.tick % 10 === 0 &&
        player.state === 'free' &&
        player.air < 0 &&
        this.open(player.x, player.z, player) > 0 &&
        this.holds(player.x, player.z, false, player)
      ) {
        player.sx = player.x;
        player.sz = player.z;
      }
    }
    // Does this player go over an edge now? Only by a way they chose themselves. onward: they hold a direction.
    dares(fighter, angle) {
      if (playerAt(this.s.f.indexOf(fighter)) < 0) return false;
      if (fighter.state === 'dash' || fighter.state === 'roll') return true;
      return (
        (fighter.state === 'free' || (fighter.state === 'jump' && fighter.air < 0)) &&
        fighter.onward &&
        fighter.vx * Math.sin(angle) + fighter.vz * Math.cos(angle) > 0.5
      );
    }
    // Over the edge: the second half of a jump, from its highest point on, with the speed they had. y: how high the ground was that they
    // left.
    tumbles(fighter, angle, y, distance) {
      const moved = fighter.state === 'dash' || fighter.state === 'roll',
        speed = moved ? Math.min(ISLAND.fall.most, distance / STEP) : 0,
        [speedX, speedZ] = moved ? [Math.sin(angle) * speed, Math.cos(angle) * speed] : [fighter.vx, fighter.vz],
        spot = this.footing(fighter, fighter.lx, fighter.lz);
      this.set(fighter, 'jump', { queued: -9 });
      Object.assign(fighter, {
        t: SPECIAL.dive.from,
        air: JUMP.launch / JUMP.gravity,
        dive: -1,
        aloft: true,
        off: true,
        hard: false,
        sink: 0,
        skid: 0,
        vx: speedX,
        vz: speedZ,
        leap: Math.hypot(speedX, speedZ),
        sx: spot[0],
        sz: spot[1],
      });
      fighter.base = y - soar(fighter);
    }
    // Are they down? On ground that holds nobody they slide on.
    downs(fighter) {
      const fall = ISLAND.fall,
        groundAt = (x, z) => stand(fighter, x, z),
        y = groundAt(fighter.x, fighter.z),
        up = fighter.base + soar(fighter),
        dead = fighter.state === 'dead',
        fell = fighter.base - y;
      if (
        fighter.off &&
        fighter.state === 'jump' &&
        fighter.want === 'jump' &&
        this.s.now - fighter.wantAt < RULES.buffer &&
        fighter.air - JUMP.launch / JUMP.gravity <= fall.late
      ) {
        Object.assign(fighter, { off: false, want: '', air: 0, t: JUMP.leave, base: up });
        this.say('jump');
        return false;
      }
      fighter.sink = fell;
      if (fighter.sunk < 0 && fighter.skid > 0) fighter.skid += STEP;
      if (fighter.sunk >= 0 || soar(fighter) > soar(fighter, fighter.air - STEP)) return false;
      if (!dead && up < DEEP && y < DEEP) {
        fighter.sunk = 0;
        this.say('sink', { sea: !this.dry });
        return false;
      }
      if (up > y) return false;
      if (dead || this.holds(fighter.x, fighter.z, fighter.top, fighter)) {
        fighter.hard = fell > AIR.hard && fighter.state === 'jump';
        fighter.aloft = fighter.off = false;
        fighter.sink = 0;
        fighter.skid = 0;
        return true;
      }
      const reach = 0.3,
        slopeX = (groundAt(fighter.x + reach, fighter.z) - groundAt(fighter.x - reach, fighter.z)) / 2 / reach,
        slopeZ = (groundAt(fighter.x, fighter.z + reach) - groundAt(fighter.x, fighter.z - reach)) / 2 / reach,
        slope = Math.hypot(slopeX, slopeZ),
        level = slope < 0.35,
        way = level && this.aside(fighter.x, fighter.z, y, fighter);
      fighter.skid += STEP * (level && !way ? fall.stuck / fall.flat : !fighter.skid);
      if (fighter.skid > fall.stuck) {
        fighter.sunk = 0;
        fighter.vx = fighter.vz = 0;
        this.say('sink');
        return false;
      }
      if (way) {
        fighter.vx = way[0] * fall.slides;
        fighter.vz = way[1] * fall.slides;
      } else if (!level) {
        fighter.vx = (-slopeX / slope) * fall.slides;
        fighter.vz = (-slopeZ / slope) * fall.slides;
      }
      if (way || !level) {
        if (fighter.state !== 'jump') {
          fighter.x += fighter.vx * STEP;
          fighter.z += fighter.vz * STEP;
        }
      }
      if (fighter.state === 'attack') this.set(fighter, 'jump', { queued: -9 });
      if (fighter.state === 'jump') fighter.t = SPECIAL.dive.from;
      fighter.dive = -1;
      fighter.air = JUMP.launch / JUMP.gravity + fall.drop / JUMP.fall;
      fighter.base += y - fighter.base - soar(fighter);
      return false;
    }
    // The way from the foot of a wall, where nobody can stand, to the nearest place where one can.
    aside(x, z, y, fighter) {
      for (let distance = 0.3; distance <= ISLAND.fall.aside; distance += 0.3)
        for (let direction = 0; direction < 8; direction++) {
          const dirX = Math.sin((direction * Math.PI) / 4),
            dirZ = Math.cos((direction * Math.PI) / 4),
            placeX = x + dirX * distance,
            placeZ = z + dirZ * distance;
          if (
            this.open(placeX, placeZ, fighter) > 0 &&
            !this.bars(x + (dirX * distance) / 2, z + (dirZ * distance) / 2, y, fighter) &&
            Math.abs((fighter ? stand(fighter, placeX, placeZ) : ground(placeX, placeZ)) - y) < 0.4 &&
            this.holds(placeX, placeZ, false, fighter)
          )
            return [dirX, dirZ];
        }
    }
    // Whoever fell into the sea, or slid to where nobody can stand, is put back where they jumped, unhurt.
    fetchBack(player) {
      if (player.aloft && (player.air < 0 || player.state === 'held' || player.state === 'shot')) {
        player.aloft = false;
        player.air = player.dive = -1;
        player.sink = 0;
      }
      if (!(player.sunk >= 0)) return;
      if (!player.aloft || player.state === 'dead') {
        player.sunk = -1;
        return;
      }
      player.vx = player.vz = 0;
      player.sunk += STEP;
      if (player.sunk < ISLAND.fall.waits) return;
      Object.assign(player, {
        x: player.sx,
        z: player.sz,
        lx: player.sx,
        lz: player.sz,
        aloft: false,
        off: false,
        air: -1,
        dive: -1,
        sink: 0,
        skid: 0,
        sunk: -1,
        hard: false,
        sprint: false,
        slide: 0,
        carry: 0,
      });
      this.set(player, 'free', { queued: -9, want: '', clip: '' });
      this.say('back');
    }
    // In the air only what is higher than the feet stops a player: rock, trees, fences, shut gates. They slide along it.
    glides(fighter) {
      const movedX = fighter.x - fighter.lx,
        movedZ = fighter.z - fighter.lz,
        distance = Math.hypot(movedX, movedZ),
        y = fighter.base + soar(fighter);
      if (distance < 1e-9) return;
      const angle = Math.atan2(movedX, movedZ),
        can = (x, z) => stand(fighter, x, z) <= y + ISLAND.fall.step && !this.bars(x, z, y, fighter) && this.may(fighter, x, z);
      if (can(fighter.x, fighter.z)) return;
      for (const turn of [0.5, -0.5, 1, -1, 1.5, -1.5]) {
        const x = fighter.lx + Math.sin(angle + turn) * distance * 0.9,
          z = fighter.lz + Math.cos(angle + turn) * distance * 0.9;
        if (can(x, z)) {
          fighter.x = x;
          fighter.z = z;
          return;
        }
      }
      fighter.x = fighter.lx;
      fighter.z = fighter.lz;
    }
    bars(x, z, y, fighter) {
      return bars(x, z, y);
    }
    // Whoever has moved to where nobody can stand slides along the edge instead, or stays where he was.
    keep(fighter, inside = 0) {
      if (fighter.lx === undefined) return;
      const movedX = fighter.x - fighter.lx,
        movedZ = fighter.z - fighter.lz,
        distance = Math.hypot(movedX, movedZ);
      if (fighter.lx > FAR && this.arena && !(fighter.aloft && !fighter.top)) {
        const [middleX, middleZ] = at(...ARENA.at),
          x = fighter.x - middleX,
          z = fighter.z - middleZ,
          distance = Math.hypot(x, z),
          most = 12 - Math.max(0, inside);
        if (distance > most) {
          fighter.x = middleX + (x * most) / distance;
          fighter.z = middleZ + (z * most) / distance;
        }
      } else if (fighter.aloft) this.glides(fighter);
      else if (distance > 1e-9) {
        const angle = Math.atan2(movedX, movedZ),
          y = stand(fighter, fighter.lx, fighter.lz),
          can = (x, z, way) => Math.abs(stand(fighter, x, z) - y) < 0.4 && !this.steep(x, z, way, fighter) && this.bears(x, z, fighter);
        if (!can(fighter.x, fighter.z, angle) && this.dares(fighter, angle) && this.ledge(fighter, fighter.x, fighter.z, angle, y)) {
          if (fighter.state === 'jump' && fighter.t < JUMP.leave) {
            fighter.x = fighter.lx;
            fighter.z = fighter.lz;
            fighter.t = JUMP.leave - 1e-6;
          } else this.tumbles(fighter, angle, y, distance);
        } // whoever has just pressed jump takes off right at the edge
        else if (!can(fighter.x, fighter.z, angle)) {
          let to;
          for (const turn of [0.5, -0.5, 1, -1, 1.5, -1.5]) {
            const x = fighter.lx + Math.sin(angle + turn) * distance * 0.9,
              z = fighter.lz + Math.cos(angle + turn) * distance * 0.9;
            if (can(x, z, angle + turn)) {
              to = [x, z];
              break;
            }
          }
          [fighter.x, fighter.z] = to || [fighter.lx, fighter.lz];
        }
      }
      fighter.lx = fighter.x;
      fighter.lz = fighter.z;
    }

    // ---------- what the view and the screen ask ----------
    facing(i) {
      return playerAt(i) < 0 ? this.s.f[i].hunts : this.s.f[i].foe;
    }
    owner(i) {
      return playerAt(i);
    }
    look(i) {
      return playerAt(i) < 0 ? (this.s.f[i].giant ? 7 : this.judge(i).look(1)) : playerAt(i);
    }
    still(i) {
      return this.s.f[i].pause > 0;
    }
    full(fighter) {
      return fighter.brim || RULES.posture;
    }
    most(fighter) {
      return fighter.most || RULES.health;
    } // full health
    dist(i = this.me) {
      return playerAt(i) < 0 ? this.judge(i).dist() : this.as(i, () => this.judge(this.p.foe).dist());
    }
    none() {
      return this.seats.map(() => false);
    }
    agreed(again) {
      return again.every((x, playerNo) => x || this.s.f[seat(playerNo)].gone);
    }
    kneels(fighter, foe, ang) {
      const i = this.s.f.indexOf(foe),
        judge = this.J[i - 1];
      return (
        this.stands(i) &&
        (foe.state === 'stagger' || this.level(fighter, foe)) &&
        this.finisher(i) < 0 &&
        Object.getPrototypeOf(judge).kneels.call(judge, fighter, foe, ang)
      );
    }
    aims(fighter, foe, yaw) {
      return this.J[this.s.f.indexOf(foe) - 1].aims(fighter, foe, yaw);
    }
    finisher(i) {
      return this.crew.find(friendNo => this.immune(this.s.f[friendNo]) && this.s.f[friendNo].mark === i) ?? -1;
    } // who is landing a critical strike on mob i, or -1
    stands(i) {
      return i > 0 && i <= TOP + 1 && this.s.f[i]?.state !== 'dead';
    }
    // Whose name and health stand on the screen like a boss's, or 0: the boss's in his arena, and a mini-boss's while he is after somebody
    // near this player.
    get lord() {
      if (this.atTop) return this.giant;
      const player = this.p;
      return this.mobs.find(i => i !== TOP + 1 && this.chief(i) && this.after(i) && far(this.s.f[i], player) < ISLAND.leash + 10) || 0;
    }
    last(i) {
      return i === TOP + 1;
    } // is i the level's boss?
    chief(i) {
      return this.last(i) || !!KINDS[MOBS[i - 1]?.kind]?.mini;
    } // is i he, or a mini-boss?
    after(i) {
      return this.stands(i) && this.s.f[i].mood === 'after';
    }
    alarmed(i) {
      return this.stands(i) && this.s.f[i].mood === 'alert';
    } // by a dead ally, or by one who is after a player
    ready(i) {
      return this.after(i) || this.alarmed(i) || (this.stands(i) && this.s.f[i].eyesOn >= 0);
    } // Only then does a mob hold his weapon ready, however near the player is. Asked for by Clarence
    get hop() {
      return ISLAND.hop;
    }
    startled(i) {
      const mob = this.s.f[i];
      return !this.stands(i) || mob.state !== 'free' || this.after(i)
        ? -1
        : mob.shock >= 0
          ? mob.shock
          : mob.ear >= 0
            ? mob.ear
            : mob.mood === 'alert' && mob.task === 1
              ? mob.clock
              : -1;
    } // seconds since something startled mob i, or -1
    get mobs() {
      return MOBS.map((_, mobNo) => mobNo + 1);
    }
    get chased() {
      return this.mobs.some(i => this.after(i) && this.s.f[i].hunts === this.me);
    }
    // Whom the player can be locked on to: everyone near enough, whether he has noticed anybody or not. Asked for by Clarence. Being locked
    // on to tells him nothing.
    targets() {
      const player = this.p;
      return this.mobs.filter(
        i =>
          this.stands(i) &&
          this.hostile(this.me, i) &&
          this.shares(player, this.s.f[i]) &&
          (i === TOP + 1 ? player.top : far(player, this.s.f[i]) < ISLAND.lock),
      );
    }
    // Can the player see mob i? Whoever is after somebody can be locked on to through a hill, the others can't.
    inView(i) {
      const player = this.p,
        mob = this.s.f[i],
        y = stand(player) + ISLAND.eyes,
        mobGround = stand(mob);
      return ISLAND.seen.some(([, up]) => clear([player.x, y, player.z], [mob.x, mobGround + up, mob.z], this.shut));
    }
    // Once everybody is beaten, it stays the boss. It has to be somebody.
    closest(list) {
      const player = this.p;
      let best = TOP + 1,
        nearest = 1e9;
      for (const i of list) {
        const distance = far(player, this.s.f[i]);
        if (distance < nearest) {
          nearest = distance;
          best = i;
        }
      }
      return best;
    }
    victim(fighter, ang) {
      return this.kneeler(ang);
    }
    kneeler(ang) {
      const state = this.s,
        player = this.p;
      return (
        [player.foe, ...this.close.map(mobNo => mobNo + 1)].find(
          i => this.stands(i) && this.hostile(this.me, i) && this.kneels(player, state.f[i], ang),
        ) ?? -1
      );
    }

    // ---------- events ----------
    // Something between the player and this mob: by is 0 for the player and 1 for him, as in a duel. Here everyone has their own number,
    // and
    // vs is the other one.
    tell(mobNo, kind, by, data) {
      const me = this.me,
        event = { kind, by, tick: this.s.tick, ...data },
        his = otherNo => this.s.f[otherNo + 1].hunts === me;
      if (by || his(mobNo) || !this.after(mobNo + 1)) this.J[mobNo].events.push(event);
      this.events.push({ ...event, by: by ? mobNo + 1 : me, vs: by ? me : mobNo + 1 });
      // Everyone in front of the player who is after him sees what he does.
      const player = this.p;
      if (!by && ['swing', 'charge', 'jump', 'roll', 'dash'].includes(kind))
        for (const otherNo of this.close)
          if (otherNo !== mobNo && this.after(otherNo + 1) && his(otherNo)) {
            const mob = this.s.f[otherNo + 1];
            if (far(player, mob) < 4.5 && Math.cos(this.toward(player, mob) - player.face) > 0.3) this.J[otherNo].events.push({ ...event });
          }
    }

    // ---------- who is after whom ----------
    // Does this mob see this player? A hit wakes him too, wherever it comes from.
    spots(mob, player = this.p) {
      return this.views(mob, player);
    }
    // Does he see this player, or a body, of which he has to see one of these parts?
    views(mob, player, parts) {
      const distance = far(player, mob);
      if (distance > ISLAND.sees || Math.abs(wrap(this.toward(mob, player) - mob.face)) > ISLAND.cone) return false;
      const mobGround = stand(mob),
        playerFeet = feet(player);
      if (Math.abs(mobGround - playerFeet) >= ISLAND.high) return false;
      return reaches(mob, ISLAND.eyes * (kindOf(this.s.f.indexOf(mob) - 1).tall || 1), player, this.shut, parts);
    }
    // Can a mob be after this player at all now? Not while they fly, or get up after the landing.
    fair(i) {
      const player = this.s.f[i];
      return player.state !== 'dead' && player.state !== 'rise' && !this.rides(player) && !player.gone;
    }
    wake(mobNo, i = this.me) {
      const state = this.s,
        mob = state.f[mobNo + 1],
        bot = this.B[mobNo];
      if (mob.mood === 'after' || mob.state === 'dead' || !this.hostile(i, mobNo + 1)) return;
      mob.mood = 'after';
      mob.bar = -1;
      mob.cut = false;
      mob.ear = mob.shock = -1;
      mob.task = 0;
      mob.lead = mob.eyed = 0;
      mob.eyesOn = -1;
      this.sets(mob);
      mob.hunts = i;
      mob.veers = -1;
      mob.onset = state.now;
      mob.bides = state.now + ISLAND.threat.first;
      mob.peeks = 0;
      if (mob.giant) mob.run = 0;
      this.events.push({ kind: 'notice', by: mobNo + 1, vs: i, tick: state.tick });
      if (bot) {
        bot.reset();
        bot.next = null;
        bot.readyAt = state.now + 0.2 + 0.6 * bot.rnd();
      } else {
        mob.wait = this.J[mobNo].spec.first;
        mob.leapAt = state.now + 3;
        mob.spinAt = state.now;
        wakes(this.J[mobNo].kit, mob, state.now);
      }
    }
    // He goes for another player from now on, and forgets what the last one was doing.
    turnTo(mobNo, i) {
      const mob = this.s.f[mobNo + 1],
        bot = this.B[mobNo],
        judge = this.J[mobNo];
      if (mob.hunts === i) return;
      mob.hunts = i;
      mob.veers = -1;
      mob.onset = this.s.now;
      mob.bides = this.s.now + (kindOf(mobNo).taste?.hold ?? ISLAND.threat.hold);
      if (mob.giant) mob.run = 0;
      if (bot) {
        bot.seen = bot.plan = bot.landing = bot.last = null;
        bot.staggerAt = null;
      }
      judge.events = judge.events.filter(event => event.by);
    }
    // Whom a giant goes for next, chosen before every string as in the boss fight.
    pick(mobNo) {
      const mob = this.s.f[mobNo + 1],
        pair = PAIR,
        fighters = this.s.f,
        up = this.crew.filter(
          i =>
            this.fair(i) &&
            fighters[i].state !== 'held' &&
            fighters[i].top === (mobNo === TOP) &&
            (mobNo === TOP || (this.within(mob, fighters[i]) && (i === mob.hunts || this.spots(mob, fighters[i])))),
        );
      let to = up.includes(mob.hunts) ? mob.hunts : up[0];
      // Against anyone but the boss, hurt is what each has taken off him lately, and a kind with a taste for it likes the furthest player
      // instead of the nearest.
      const hurt = i => (mobNo === TOP ? fighters[i].dealt : mob['heat' + playerAt(i)]),
        away = kindOf(mobNo).taste?.far ? -1 : 1;
      if (up.length > 1) {
        const weights = up.map(i => {
          const rest = up.filter(other => other !== i);
          return (
            (rest.every(other => away * far(fighters[i], mob) < away * far(fighters[other], mob)) ? pair.near : 1) *
            (rest.every(other => hurt(i) > hurt(other)) ? pair.hurt : 1) *
            (i !== mob.hunts || mob.run < 2 ? 1 : mob.run < pair.most ? pair.again : 0)
          );
        });
        let draw = this.chance(mobNo) * weights.reduce((sum, x) => sum + x, 0);
        to = up.find((_, index) => (draw -= weights[index]) < 0) ?? up.at(-1);
      }
      if (to === undefined) return;
      const run = to === mob.hunts ? mob.run + 1 : 1;
      this.turnTo(mobNo, to);
      mob.run = run;
      if (mobNo === TOP) for (const i of this.seats) fighters[i].dealt = 0;
    }
    within(mob, player) {
      return Math.hypot(player.x - mob.home[0], player.z - mob.home[1]) <= ISLAND.leash;
    } // is this player still near enough to his place?
    // ---------- whom a mob goes for among several players, see ISLAND.threat ----------
    // A blow of the player's on this mob, or a parry against him: it counts against them for a while.
    stung(mobNo, share) {
      if (!this.many) return;
      const mob = this.s.f[mobNo + 1],
        field = 'heat' + playerAt(this.me);
      mob[field] = Math.min(1, mob[field] + share);
    }
    // The player's blow has met this mob: how, with which share of his health lost, and in which state he was. One blow no longer turns him
    // to
    // them, but the second in a short time does, and so does a critical strike or breaking his posture. He finishes his swing first.
    pressed(mobNo, how, share, stood) {
      if (!this.many) return;
      const state = this.s,
        mob = state.f[mobNo + 1],
        threat = ISLAND.threat,
        field = 'rap' + playerAt(this.me),
        again = state.now - mob[field] <= threat.twice;
      if (how !== 'hit') return;
      mob[field] = state.now;
      this.stung(mobNo, Math.max(0, share));
      if (!kindOf(mobNo).bot || mob.hunts === this.me || mob.state === 'dead' || mob.mood !== 'after' || state.now < mob.sworn) return;
      if (again || this.p.move === 'critical' || (mob.state === 'stagger' && stood !== 'stagger')) mob.veers = this.me;
    }
    // Does he know of this player at all? Whoever he is after, sees, has been hurt by lately, or has right beside him with nothing between
    // them.
    knows(mob, i) {
      const player = this.s.f[i];
      return (
        i === mob.hunts ||
        mob['heat' + playerAt(i)] > 0.02 ||
        this.views(mob, player) ||
        (far(player, mob) < ISLAND.threat.feels && this.follows(mob, i))
      );
    }
    // What this player counts for this mob: more the nearer they are, the more they hurt him lately and the more open they are to him, less
    // the
    // more others are after them already, and a little by chance.
    weigh(mobNo, i, taste) {
      const threat = ISLAND.threat,
        fighters = this.s.f,
        mob = fighters[mobNo + 1],
        player = fighters[i],
        distance = far(player, mob),
        share = Math.min(1, distance / ISLAND.sees);
      const open =
          distance < threat.reach &&
          (player.sip >= 0 ||
            player.state === 'stagger' ||
            (player.state === 'attack' && player.mark !== mobNo + 1 && Math.cos(this.toward(player, mob) - player.face) < 0)),
        others = this.mobs.filter(foeNo => foeNo !== mobNo + 1 && this.after(foeNo) && fighters[foeNo].hunts === i).length;
      return (
        threat.near * (taste.far ? share : 1 - share) +
        threat.hurt * (taste.hurt ?? 1) * mob['heat' + playerAt(i)] +
        (i === mob.hunts
          ? threat.stays *
            (taste.stays ?? 1) *
            Math.max(0, Math.min(1, 1 - (this.s.now - mob.onset - (taste.hold ?? threat.hold)) / threat.bores))
          : 0) +
        (open ? threat.open : 0) -
        threat.crowd * others +
        threat.luck * (taste.luck ?? 1) * this.chance(mobNo)
      );
    }
    // One step of making up his mind, for a mob who is after somebody and fights with buttons.
    weighs(mobNo, up) {
      const state = this.s,
        fighters = state.f,
        mob = fighters[mobNo + 1],
        threat = ISLAND.threat,
        can = i =>
          fighters[i].state !== 'held' &&
          i !== mob.bar &&
          this.within(mob, fighters[i]) &&
          this.shares(mob, fighters[i]) &&
          Math.abs(feet(fighters[i]) - feet(mob)) <= ISLAND.cut.over;
      if (holds(mob) || this.finisher(mobNo + 1) >= 0) return;
      if (mob.veers >= 0) {
        const i = mob.veers;
        if (!up.includes(i) || !can(i)) mob.veers = -1;
        else if (mob.state === 'attack') return;
        else {
          this.turnTo(mobNo, i);
          mob.sworn = state.now + threat.sworn;
          return;
        }
      }
      if (mob.state !== 'free') {
        mob.peeks = 0;
        return;
      }
      if (state.now < mob.bides || state.now < mob.peeks) return;
      mob.peeks = state.now + threat.every;
      const list = up.filter(i => i === mob.hunts || (can(i) && this.knows(mob, i)));
      if (list.length < 2) return;
      const taste = kindOf(mobNo).taste || {};
      let best = mob.hunts,
        most = -1e9;
      for (const i of list) {
        const score = this.weigh(mobNo, i, taste);
        if (score > most) {
          most = score;
          best = i;
        }
      }
      this.turnTo(mobNo, best);
    }
    watch() {
      const state = this.s,
        on = state.phase === 'fight',
        all = on ? this.crew.filter(i => this.fair(i)) : [];
      MOBS.forEach((_, mobNo) => {
        const mob = state.f[mobNo + 1],
          up = mob.side ? all : [];
        if (mob.state === 'dead') return; // whoever is on the players' side goes after none of them
        if (this.many) for (const field of HEATS) if (mob[field]) mob[field] = mob[field] < 0.001 ? 0 : mob[field] * ISLAND.threat.cools;
        if (mobNo === TOP) return this.guard(mob, up);
        if (mob.mood === 'after') {
          if (up.includes(mob.hunts) && this.within(mob, state.f[mob.hunts])) {
            if (this.many && kindOf(mobNo).bot) this.weighs(mobNo, up);
            return;
          }
          if (holds(mob)) return;
          const to = this.many ? this.sights(mob, up) : -1;
          if (to < 0) {
            mob.mood = 'back';
            this.sets(mob);
            mob.eyesOn = this.follows(mob, mob.hunts) ? mob.hunts : -1;
          } else if (mob.state === 'free') this.turnTo(mobNo, to);
          return;
        }
        if (
          mob.eyesOn >= 0 &&
          (!up.includes(mob.eyesOn) || ((state.tick + mobNo) % ISLAND.alarm.every === 0 && !this.follows(mob, mob.eyesOn)))
        )
          mob.eyesOn = -1;
        if (mob.shock >= 0) {
          if (!(mob.pause > 0)) mob.shock += STEP;
          if (mob.shock < ISLAND.startle - 1e-6) return;
          mob.shock = -1;
          if (up.includes(mob.spied) && this.within(mob, state.f[mob.spied])) return this.wake(mobNo, mob.spied);
        }
        const to = this.sights(mob, up);
        if (to >= 0) {
          if (mob.mood === 'alert' || mob.eyesOn >= 0 || mob.ear >= 0 || mob.state !== 'free') return this.wake(mobNo, to);
          mob.shock = 0;
          mob.spied = to;
          this.events.push({ kind: 'spot', by: mobNo + 1, vs: to, tick: state.tick });
          return;
        }
        this.listen(mobNo, mob.eyesOn < 0 ? up : up.filter(i => i !== mob.eyesOn));
        if (on && (state.tick + mobNo) % ISLAND.alarm.every === 0) this.notices(mobNo);
      });
    }
    // Can he still see this player, whom he has been after? Only the clear line counts, because he turns to them.
    follows(mob, i) {
      const player = this.s.f[i];
      return (
        this.fair(i) &&
        far(player, mob) <= ISLAND.parts.far &&
        reaches(mob, ISLAND.eyes * (kindOf(this.s.f.indexOf(mob) - 1).tall || 1), player, this.shut)
      );
    }
    // Does this player make a sound? Every step does, unless they crouch, and so do a dash, a roll and coming down from a jump.
    loud(player) {
      return (
        !player.low &&
        player.air < 0 &&
        player.shot < 0 &&
        !player.gone &&
        (player.state === 'dash' ||
          player.state === 'roll' ||
          (player.state === 'jump' && player.t >= JUMP.land) ||
          (player.state === 'free' && Math.hypot(player.vx, player.vz) > ISLAND.ears.from))
      );
    }
    // Footsteps near a mob who isn't after anybody. Nothing blocks the sound. It only makes him turn round, see stroll: he still has to see
    // the player himself.
    listen(mobNo, up) {
      const fighters = this.s.f,
        mob = fighters[mobNo + 1];
      let best = ISLAND.ears.near,
        who = -1;
      for (const i of up) {
        const distance = far(fighters[i], mob);
        if (distance <= best && this.loud(fighters[i]) && this.level(fighters[i], mob)) {
          best = distance;
          who = i;
        }
      }
      if (who < 0) return;
      if (mob.ear < 0) {
        mob.ear = 0;
        this.events.push({ kind: 'heard', by: mobNo + 1, vs: who, tick: this.s.tick });
      }
      mob.hx = fighters[who].x;
      mob.hz = fighters[who].z;
      mob.gaze = 0;
    }
    // ---------- dead allies ----------
    // He looks out for allies: first for one who is after a player, then for a body. While he follows somebody nothing else matters to
    // him.
    notices(mobNo) {
      const mob = this.s.f[mobNo + 1];
      if (!mob.side) return;
      for (const i of this.mobs) if (mob.heed & (1 << (i - 1)) && !this.after(i)) mob.heed &= ~(1 << (i - 1));
      if (mob.state !== 'free' || mob.lead) return;
      if (!this.joins(mobNo)) this.discover(mobNo);
    }
    // Does he see an ally who is after a player? The nearest one makes him follow, once for each time that one gets angry.
    joins(mobNo) {
      const fighters = this.s.f,
        mob = fighters[mobNo + 1],
        now = this.s.now,
        [soonest, latest] = ISLAND.follow.takes;
      if (mob.eyed && (!this.after(mob.eyed) || !this.within(mob, fighters[mob.eyed]))) mob.eyed = 0;
      if (mob.eyed && now < mob.dawns - 1e-6) return false;
      let lead = mob.eyed;
      if (!lead)
        for (const i of this.mobs)
          if (
            i !== mobNo + 1 &&
            i !== TOP + 1 &&
            this.after(i) &&
            !(mob.heed & (1 << (i - 1))) &&
            (!lead || far(fighters[i], mob) < far(fighters[lead], mob)) &&
            this.within(mob, fighters[i]) &&
            this.views(mob, fighters[i])
          )
            lead = i;
      if (!lead) return false;
      if (!mob.eyed && mob.mood !== 'alert') {
        mob.eyed = lead;
        mob.dawns = now + soonest + (latest - soonest) * this.chance(mobNo);
        return false;
      }
      mob.eyed = 0;
      mob.heed |= 1 << (lead - 1);
      Object.assign(mob, { mood: 'alert', lead, bx: fighters[lead].x, bz: fighters[lead].z, left: ISLAND.alarm.places });
      this.turnsTo(mob, 1);
      this.events.push({ kind: 'alarm', by: mobNo + 1, vs: lead, tick: this.s.tick });
      return true;
    }
    // He looks at the ally from where he stands, and walks after him when he gets too far away. bx, bz is where he was last. If he fell,
    // that is
    // where to look, see discover.
    trails(mob) {
      const ally = this.s.f[mob.lead],
        follow = ISLAND.follow,
        look = Math.atan2(ally.x - mob.x, ally.z - mob.z);
      if (!this.after(mob.lead) || !this.within(mob, ally)) {
        mob.lead = 0;
        if (ally.state === 'dead') this.turnsTo(mob, 2);
        else this.seeks(mob);
        return [null, 0, mob.face];
      }
      mob.bx = ally.x;
      mob.bz = ally.z;
      if (far(ally, mob) < (Math.hypot(mob.vx, mob.vz) > 0.3 ? follow.until : follow.from)) {
        this.sets(mob);
        return [null, 0, look];
      }
      const to = this.goes(mob, ally.x, ally.z);
      return to ? [to, follow.pace, look] : [null, 0, look];
    }
    // Does this mob see a body he doesn't know yet? The nearest one alarms him.
    discover(mobNo) {
      const alarm = ISLAND.alarm,
        fighters = this.s.f,
        mob = fighters[mobNo + 1];
      if (mob.state !== 'free') return;
      let best = -1;
      MOBS.forEach((_, otherNo) => {
        const body = fighters[otherNo + 1];
        if (
          otherNo === mobNo ||
          otherNo === TOP ||
          mob.known & (1 << otherNo) ||
          body.state !== 'dead' ||
          body.t < alarm.fallen ||
          (best >= 0 && far(body, mob) >= far(fighters[best + 1], mob))
        )
          return;
        if (this.within(mob, body) && this.views(mob, body, alarm.lies)) best = otherNo;
      });
      if (best < 0) return;
      const body = fighters[best + 1];
      mob.known |= 1 << best;
      Object.assign(mob, { mood: 'alert', bx: body.x, bz: body.z, left: alarm.places });
      this.turnsTo(mob, 1);
      this.events.push({ kind: 'alarm', by: mobNo + 1, vs: best + 1, tick: this.s.tick });
    }
    // His next task: 1 he stops and stares at the body, 2 he goes to it, 3 he looks at it closely, 4 he goes to a place near it, 5 he looks
    // round there, 6 he goes back past the body, because there is no straight way home, 7 he follows an ally.
    turnsTo(mob, task, x = mob.bx, z = mob.bz) {
      mob.task = task;
      mob.clock = 0;
      mob.eyesOn = -1;
      mob.gx = x;
      mob.gz = z;
      mob.ahead = mob.face;
      this.sets(mob);
    }
    sets(mob) {
      mob.best = 1e6;
      mob.idle = 0;
      mob.bends = 0;
      mob.round = false;
    } // he sets out for somewhere else
    // Can he walk straight from here to there?
    // y: how high it has to be there, if that matters.
    path(start, x, z, want) {
      const walker = { up: start.up || 0 },
        steps = Math.ceil(Math.hypot(x - start.x, z - start.z) / 0.2),
        way = Math.atan2(x - start.x, z - start.z);
      let y = stand(walker, start.x, start.z);
      if (start.tied) walker.tied = true;
      for (let i = 1; i <= steps; i++) {
        const nextX = start.x + ((x - start.x) * i) / steps,
          nextZ = start.z + ((z - start.z) * i) / steps,
          height = stand(walker, nextX, nextZ);
        if (Math.abs(height - y) >= 0.4 || this.open(nextX, nextZ, walker) <= 0 || this.steep(nextX, nextZ, way, walker)) return false;
        y = height;
        walker.up = storey(nextX, nextZ, walker.up);
      }
      return want === undefined || Math.abs(y - want) < 1;
    }
    // Where a mob who wants to get to x, z walks now: straight there, or first to a bend if he got stuck. null: he can't get any nearer.
    goes(mob, x, z) {
      let distance = mob.round ? Math.hypot(mob.wx - mob.x, mob.wz - mob.z) : 0;
      if (mob.round && distance < 0.3) {
        mob.round = false;
        mob.best = 1e6;
        mob.idle = 0;
      }
      if (!mob.round) distance = Math.hypot(x - mob.x, z - mob.z);
      if (distance < mob.best - 0.1) {
        mob.best = distance;
        mob.idle = 0;
      } else mob.idle += STEP;
      if (mob.idle > ISLAND.alarm.stuck) {
        mob.best = 1e6;
        mob.idle = 0;
        mob.round = false;
        const by = [];
        if (mob.bends++ < 2)
          for (let i = 0; i < 24; i++) {
            // as far as he can walk each way, up to six metres, with a bend after every half metre
            const sin = Math.sin((i * Math.PI) / 12),
              cos = Math.cos((i * Math.PI) / 12);
            let bend = mob;
            for (let distance = 0.5; distance <= 6; distance += 0.5) {
              const nextX = mob.x + sin * distance,
                nextZ = mob.z + cos * distance;
              if (!this.path(bend, nextX, nextZ)) break;
              bend = { x: nextX, z: nextZ, up: storey(nextX, nextZ, bend.up || 0), tied: mob.tied };
              if (distance >= 1) by.push([distance + Math.hypot(x - nextX, z - nextZ), bend]);
            }
          }
        const to = by.sort((one, other) => one[0] - other[0]).find(([, bend]) => this.path(bend, x, z));
        if (to) {
          mob.round = true;
          mob.wx = to[1].x;
          mob.wz = to[1].z;
        }
        if (!mob.round) return null;
      }
      return mob.round ? [mob.wx, mob.wz] : [x, z];
    }
    // On to the next place near the body, drawn at random, or home when he has searched enough.
    seeks(mob) {
      const alarm = ISLAND.alarm,
        mobNo = this.s.f.indexOf(mob) - 1;
      if (mob.left-- > 0) {
        for (let i = 0; i < 16; i++) {
          const angle = this.chance(mobNo) * 2 * Math.PI,
            distance = alarm.from + (alarm.to - alarm.from) * this.chance(mobNo),
            x = mob.bx + Math.sin(angle) * distance,
            z = mob.bz + Math.cos(angle) * distance;
          if (Math.hypot(x - mob.x, z - mob.z) > alarm.from && this.within(mob, { x, z }) && this.path(mob, x, z))
            return this.turnsTo(mob, 4, x, z);
        }
        mob.left = 0;
        return this.turnsTo(mob, 5);
      } // nowhere to go: he looks round where he stands
      if (mob.task !== 6 && !this.path(mob, ...mob.home) && this.path(mob, mob.bx, mob.bz)) return this.turnsTo(mob, 6);
      mob.task = 0;
      mob.mood = 'back';
      this.sets(mob);
    }
    // One step of a mob who is alarmed: [where he walks, or null, how fast, which way he faces when he stands]. He still notices players
    // only by seeing them, and turns round for footsteps as always.
    inquire(mob) {
      const alarm = ISLAND.alarm,
        stare = Math.atan2(mob.bx - mob.x, mob.bz - mob.z);
      mob.clock += STEP;
      if (mob.task === 1) {
        if (mob.clock >= alarm.starts) this.turnsTo(mob, mob.lead ? 7 : 2);
        return [null, 0, stare];
      }
      if (mob.task === 7) return this.trails(mob);
      if (mob.task === 3) {
        if (mob.clock >= alarm.looks) this.seeks(mob);
        return [null, 0, stare];
      }
      if (mob.task === 5) {
        if (mob.clock >= alarm.scans) this.seeks(mob);
        return [null, 0, mob.ahead + Math.sin((mob.clock / alarm.scans) * 2 * Math.PI) * alarm.turn];
      }
      const distance = Math.hypot(mob.gx - mob.x, mob.gz - mob.z),
        room = mob.task === 2 ? alarm.near + (kindOf(this.s.f.indexOf(mob) - 1).wide || RULES.radius) : 0.4,
        to = distance > room ? this.goes(mob, mob.gx, mob.gz) : null;
      if (!to) {
        if (mob.task === 6) this.seeks(mob);
        else this.turnsTo(mob, mob.task + 1, mob.bx, mob.bz);
        return [null, 0, mob.face];
      }
      return [to, mob.task === 4 ? alarm.seek : alarm.walk, mob.face];
    }
    // The nearest player whom he sees, or -1.
    sights(mob, up) {
      const fighters = this.s.f;
      if (
        mob.bar >= 0 &&
        (!up.includes(mob.bar) || (!fighters[mob.bar].aloft && Math.abs(feet(fighters[mob.bar]) - feet(mob)) <= ISLAND.cut.over))
      )
        mob.bar = -1;
      return (
        up
          .filter(i => i !== mob.bar && far(fighters[i], mob) <= ISLAND.sees && this.within(mob, fighters[i]))
          .sort((one, other) => far(fighters[one], mob) - far(fighters[other], mob))
          .find(i => this.spots(mob, fighters[i])) ?? -1
      );
    }
    // Big Toast waits until everyone is on his island, up again after the landing and moving, asked for by Clarence, or until somebody who
    // is comes near, but never while someone is still getting up. A hit wakes him at once. When nobody is left there he is as good as new.
    guard(mob, up) {
      const fighters = this.s.f,
        on = up.filter(i => fighters[i].top && !fighters[i].fresh),
        next = () => on.reduce((nearest, i) => (far(fighters[i], mob) < far(fighters[nearest], mob) ? i : nearest));
      if (mob.mood === 'after') {
        if (on.includes(mob.hunts)) return;
        if (!on.length) mob.mood = 'back';
        else if (mob.state === 'free') this.turnTo(TOP, next());
        return;
      }
      if (
        on.length &&
        !this.crew.some(i => fighters[i].state === 'rise') &&
        (mob.mood === 'back' ||
          this.crew.every(i => fighters[i].top && !fighters[i].fresh) ||
          on.some(i => far(fighters[i], mob) < ISLAND.wary))
      )
        this.wake(TOP, next());
    }

    // ---------- one step ----------
    // A null in place of someone's buttons takes them out of the game for good.
    tick(inputs) {
      const all = Array.isArray(inputs) ? inputs : [inputs];
      if (this.god && this.s.phase === 'fight') this.helped = true;
      this.be(0);
      super.tick(
        all.map((x, playerNo) => {
          if (x === null) this.quit(seat(playerNo));
          return x ?? NEUTRAL;
        }),
      );
      this.be(this.opts.eye);
      if (this.many) this.jot();
    }
    quit(i) {
      const player = this.s.f[i];
      if (player.gone) return;
      Object.assign(player, {
        gone: true,
        top: false,
        fresh: false,
        shot: -1,
        sip: -1,
        trig: -1,
        health: 0,
        pause: 0,
        armed: true,
        flyFor: -1,
        restAt: -1,
        air: -1,
        vx: 0,
        vz: 0,
        slide: 0,
      });
      this.set(player, 'dead', { block: false });
      if (this.crew.length) this.resize();
    }
    nearby() {
      const state = this.s,
        up = this.crew.map(i => state.f[i]);
      return MOBS.map((_, mobNo) => mobNo).filter(mobNo => {
        const mob = state.f[mobNo + 1];
        return mob.state === 'dead'
          ? mob.t < 5
          : mob.mood !== 'home' || !!MOBS[mobNo].patrol || up.some(player => far(player, mob) < ISLAND.lock);
      });
    }
    step(input) {
      const state = this.s,
        over = state.phase !== 'fight',
        crew = this.crew;
      state.now += STEP;
      for (const fighter of state.f) fighter.flash += STEP;
      for (const i of crew) if (input[playerAt(i)].map === ISLAND.spawn.button) this.as(i, () => this.respawn());
      this.watch();
      this.close = this.nearby();
      this.J.forEach((judge, mobNo) => {
        judge.s.now = state.now;
        judge.s.phase = state.phase;
        judge.s.freeze = 0;
        if (!this.close.includes(mobNo)) judge.events.length = 0;
      });
      for (const fighter of [...crew.map(i => state.f[i]), ...this.close.map(mobNo => state.f[mobNo + 1])]) {
        fighter.held_ = fighter.pause > 0;
        if (fighter.held_) {
          fighter.pause -= STEP;
          waits(fighter);
        }
      }
      const each = action => {
          for (const i of crew) {
            this.be(i);
            action(state.f[i], playerAt(i));
          }
        },
        own = [];
      each((player, playerNo) => {
        if (this.rides(player)) return this.carried();
        const idle = over || player.state === 'dead';
        let i = input[playerNo];
        if (!idle) {
          this.gift(i);
          this.shop(i);
          this.reach(i);
          i = this.wields(this.drink(this.stoop(i)));
        }
        if (!i.loose && !this.targets().length) i = { ...i, loose: true, straight: true, yaw: player.face };
        own[playerNo] = i;
        this.judge(player.mark).buttons(player, i, idle);
        this.choose(i);
        this.rise(input[playerNo]);
        if (!player.held_) {
          this.bound = -1;
          const mob = state.f[player.mark];
          this.minds(player);
          player.onward = !idle && !!(i.forward || i.side);
          this.judge(player.mark).advance(player, mob, i, idle);
        }
      });
      for (const mobNo of this.close) {
        this.be(this.whom(mobNo));
        this.mob(mobNo, over);
      }
      this.crowd();
      each(player => this.fetchBack(player));
      if (over) return;
      // Every blade is checked before any result is applied, so two hits in the same step trade.
      const due = [];
      each((player, playerNo) => {
        if (player.state === 'dead' || this.rides(player)) return;
        for (const mobNo of this.close) {
          const judge = this.J[mobNo],
            mob = state.f[mobNo + 1];
          if (mob.state === 'dead') continue;
          if (judge.lands(player)) due.push([mobNo, 0, player.move, this.me]);
          if (judge.lands(mob)) due.push([mobNo, 1, judge.deals(mob), this.me]);
        }
      });
      for (const [mobNo, by, move, i] of due) {
        this.be(i);
        if ((by ? this.p : state.f[mobNo + 1]).state !== 'dead') this.J[mobNo].resolve(by, move);
      }
      each(player => {
        if (!this.rides(player)) this.judge(player.mark).missed(player, 0);
      });
      for (const mobNo of this.close) {
        this.be(state.f[mobNo + 1].hunts);
        this.J[mobNo].missed(state.f[mobNo + 1], 1);
      }
      each((player, playerNo) => {
        if (this.rides(player)) return;
        this.fires(own[playerNo]);
        if (!this.bonks()) this.judge(player.mark).fly(0);
      });
      this.missiles();
      this.finish();
      if (state.phase !== 'fight') return;
      each(player => {
        this.lid();
        if (!this.rides(player)) this.board();
        if (this.many && this.returns && player.state === 'dead' && player.t >= ISLAND.again) this.back(player.w);
      });
      lidsOn(state);
      if (state.portal >= 0 && state.portal < 99) state.portal += STEP;
    }
    carried() {
      this.shoot();
    } // one step of whoever is carried, see rides
    // Whatever flies that isn't a player's weapon. Each spear, arrow or bolt strikes the first player in its way, whomever it was meant
    // for.
    missiles() {
      this.clocks();
      this.sickness();
      const fighters = this.s.f;
      this.J.forEach((judge, mobNo) => {
        const mob = fighters[mobNo + 1];
        if (!(mob.spT >= 0)) return;
        const flown = judge.glide();
        if (!flown) return;
        const at = i => (fighters[i].x - mob.spX) * Math.sin(mob.spA) + (fighters[i].z - mob.spZ) * Math.cos(mob.spA);
        if (
          !this.crew
            .filter(i => this.fair(i) && this.shares(fighters[i], mob))
            .sort((one, other) => at(one) - at(other))
            .some(i => this.as(i, () => judge.pierces(flown)))
        )
          judge.comes(flown);
      });
    }
    // Status effects, see effects.js: of the players, and of every mob. Here they come with everything else that goes on by itself, so ails
    // has nothing to do.
    ails() {}
    sickness() {
      for (const i of this.crew)
        if (touched(this.s.f[i]))
          this.as(i, () => {
            if (this.god) return cure(this.p);
            this.J[Math.max(0, this.p.hitBy - 1)].sickens(0);
          });
      this.J.forEach((judge, mobNo) => {
        const mob = this.s.f[mobNo + 1];
        if (mob.state !== 'dead' && touched(mob)) {
          judge.sickens(1);
          if (mob.state === 'dead') this.beaten(mobNo);
        }
      });
    }
    clocks() {
      const state = this.s;
      if (state.lever >= 0 && state.lever < 9) state.lever += STEP;
    } // what else goes on by itself in the level
    sound(state, players) {
      return (
        Number.isFinite(state.portal) &&
        Number.isInteger(state.through) &&
        state.through >= 0 &&
        state.through <= state.f.length &&
        (!land.LEVER || Number.isFinite(state.lever)) &&
        shipshape(state, players, BOXES.length)
      );
    } // whether a state that comes over the network holds what only this level has, see session.js
    // Whom a mob has to do with now: whoever is landing a critical strike on him, or else the one he is after.
    whom(mobNo) {
      const by = this.finisher(mobNo + 1);
      return by < 0 ? this.s.f[mobNo + 1].hunts : by;
    }
    // Whom the player is up against now, by the lock or by where the camera looks.
    choose(i) {
      const state = this.s,
        player = this.p,
        all = this.mobs.filter(foeNo => this.stands(foeNo) && this.hostile(this.me, foeNo)),
        near = all.filter(foeNo => far(player, state.f[foeNo]) < ISLAND.near && this.shares(player, state.f[foeNo])),
        can = this.targets();
      if (!i.loose) {
        if (can.includes(i.foe)) player.foe = i.foe;
        else if (!can.includes(player.foe)) {
          const hot = can.filter(foeNo => this.after(foeNo));
          player.foe = this.closest(hot.length ? hot : can);
        }
      } else if (near.length) {
        let best = 1e9;
        for (const foeNo of near) {
          const mob = state.f[foeNo],
            to = this.judge(foeNo).heads(player, mob, i),
            score = this.judge(foeNo).aims(player, mob, to) ? far(player, mob) : 100 + Math.abs(wrap(this.toward(player, mob) - to));
          if (score < best) {
            best = score;
            player.foe = foeNo;
          }
        }
      } else if (all.length) player.foe = this.closest(all);
      if (!(player.state === 'attack' && player.homing && player.mark > 0)) player.mark = player.foe;
    }
    // One mob for one step: he fights, walks home, looks into a dead ally, or does what he did before the player came.
    mob(mobNo, idle) {
      const state = this.s,
        mob = state.f[mobNo + 1],
        judge = this.J[mobNo],
        bot = this.B[mobNo];
      if (mob.held_) {
        if (!bot) judge.events.length = 0;
        return;
      }
      if (mob.state !== 'dead' && mob.mood !== 'after' && mob.state === 'free') {
        judge.events.length = 0;
        return this.stroll(mob, MOBS[mobNo]);
      }
      if (!idle && this.parted(mobNo)) {
        judge.events.length = 0;
        return;
      }
      let orders = STILL;
      if (!idle && mob.mood === 'after' && mob.state !== 'dead' && bot) {
        orders = { ...STILL, ...bot.step(judge, mob) };
        mob.asked = false;
        this.spread(mob, orders);
      }
      judge.events.length = 0;
      bot && (bot.logAt = 0);
      if (!mob.giant) judge.buttons(mob, orders, idle);
      judge.advance(mob, this.p, orders, idle);
    }
    // Has the player got to another level, where he can't follow? Then he goes round, if there is a way with one bend, and otherwise gives
    // up. True if that is all he does in this step.
    // cut: he is cut off from the player. bar: the player he gave up like this, or -1: until they are within reach again he doesn't go
    // after them for seeing them.
    parted(mobNo) {
      const state = this.s,
        mob = state.f[mobNo + 1],
        player = this.p,
        cut = ISLAND.cut;
      if (
        mob.mood !== 'after' ||
        mob.state !== 'free' ||
        mobNo === TOP ||
        (kindOf(mobNo).throws && this.shares(mob, player)) ||
        state.phase !== 'fight'
      ) {
        mob.cut = false;
        return false;
      }
      if (!player.aloft && (state.tick + mobNo) % cut.every === 0) {
        const was = mob.cut;
        mob.cut = Math.abs(feet(player) - feet(mob)) > cut.over && !this.path(mob, player.x, player.z, feet(player));
        if (mob.cut && !was) this.sets(mob);
      }
      if (!mob.cut) return false;
      const to = this.goes(mob, player.x, player.z);
      if (!to) {
        mob.cut = false;
        mob.bar = this.me;
        mob.mood = 'back';
        this.sets(mob);
        mob.eyesOn = this.follows(mob, this.me) ? this.me : -1;
        return true;
      }
      mob.t += STEP;
      mob.clipT += STEP;
      mob.block = false;
      const angle = Math.atan2(to[0] - mob.x, to[1] - mob.z),
        most = 5 * STEP;
      mob.face += Math.max(-most, Math.min(most, wrap(angle - mob.face)));
      const run = this.legs(mob, cut.run),
        changeX = Math.sin(angle) * run - mob.vx,
        changeZ = Math.cos(angle) * run - mob.vz,
        gap = Math.hypot(changeX, changeZ),
        share = gap ? Math.min(1, (12 * STEP) / gap) : 0;
      mob.vx += changeX * share;
      mob.vz += changeZ * share;
      mob.x += mob.vx * STEP;
      mob.z += mob.vz * STEP;
      this.keep(mob);
      return true;
    }
    // Shoulder to shoulder with another one, he goes round the player to an open side, so that they end up all round him.
    spread(mob, orders) {
      const player = this.p,
        distance = far(player, mob);
      if (orders.attack || orders.block || orders.dash || orders.sprint || mob.state !== 'free' || distance > 4) return;
      const mine = Math.atan2(mob.x - player.x, mob.z - player.z);
      let push = 0;
      for (const mobNo of this.close) {
        const other = this.s.f[mobNo + 1];
        if (other === mob || other.hunts !== mob.hunts || other.mood !== 'after' || other.state === 'dead' || far(player, other) > 4)
          continue;
        const gap = wrap(mine - Math.atan2(other.x - player.x, other.z - player.z));
        if (Math.abs(gap) < 1.25) push += (gap < 0 ? -1 : 1) * (1.25 - Math.abs(gap));
      }
      if (Math.abs(push) > 0.12) orders.side = Math.sign(push) * Math.min(0.6, 0.25 + Math.abs(push) * 0.4);
    }
    legs(mob, speed) {
      return Math.min(speed, this.J[this.s.f.indexOf(mob) - 1]?.strides?.(mob) ?? speed);
    } // a mob who never runs doesn't run here either
    stroll(mob, place) {
      mob.t += STEP;
      mob.clipT += STEP;
      mob.block = false;
      let to = null,
        speed = 0,
        faces = null;
      const ears = ISLAND.ears,
        shocked = mob.shock >= 0,
        hears = !shocked && mob.ear >= 0,
        away = mob.mood === 'back' && mob.eyesOn >= 0;
      if (hears) mob.ear += STEP;
      if (shocked)
        faces = this.toward(mob, this.s.f[mob.spied]); // he stands and stares at the player
      else if (hears) {
      } // he stands still and listens
      else if (mob.mood === 'alert') [to, speed, faces] = this.inquire(mob);
      else if (mob.mood === 'back') {
        to = mob.home;
        speed = away ? ISLAND.parts.pace : ISLAND.home;
        if (away) faces = this.toward(mob, this.s.f[mob.eyesOn]);
        if (Math.hypot(to[0] - mob.x, to[1] - mob.z) < 0.2) {
          if (!away) mob.mood = 'home';
          mob.health = mob.most;
          mob.posture = 0;
          mob.leg = 1;
          mob.rest = 0.4;
          to = null;
        } else if (!(to = this.goes(mob, ...mob.home))) {
          mob.bends = 0;
          to = mob.home;
        }
      } else if (place.patrol) {
        to = at(...place.patrol[mob.leg > 0 ? 1 : 0]);
        speed = ISLAND.walk;
        if (mob.rest > 0) {
          mob.rest -= STEP;
          to = null;
        } else if (Math.hypot(to[0] - mob.x, to[1] - mob.z) < 0.15) {
          mob.leg = -mob.leg;
          mob.rest = 0.7;
          to = null;
        }
      }
      const want = hears
          ? mob.ear < ears.wait
            ? mob.face
            : Math.atan2(mob.hx - mob.x, mob.hz - mob.z)
          : to && !away
            ? Math.atan2(to[0] - mob.x, to[1] - mob.z)
            : faces !== null
              ? faces
              : place.patrol
                ? mob.face
                : mob.eyes,
        off = wrap(want - mob.face),
        step = Math.min(kindOf(this.s.f.indexOf(mob) - 1).turns || 9, hears ? ears.turn : 5) * STEP;
      if (hears && mob.ear >= ears.wait && Math.abs(off) < 0.1 && (mob.gaze += STEP) >= ears.looks) {
        mob.ear = -1;
        mob.gaze = 0;
      }
      mob.face += Math.max(-step, Math.min(step, off));
      if (!to || (!away && Math.abs(off) > 0.6)) speed = 0;
      speed = this.legs(mob, speed);
      const goes = away && to ? Math.atan2(to[0] - mob.x, to[1] - mob.z) : mob.face,
        changeX = Math.sin(goes) * speed - mob.vx,
        changeZ = Math.cos(goes) * speed - mob.vz,
        gap = Math.hypot(changeX, changeZ),
        share = gap ? Math.min(1, (12 * STEP) / gap) : 0;
      mob.vx += changeX * share;
      mob.vz += changeZ * share;
      mob.x += mob.vx * STEP;
      mob.z += mob.vz * STEP;
      this.keep(mob);
    }
    // The player and a mob are in each other's way as in a duel. Mobs ease each other apart, and so do friends, but a dash, roll or jump
    // goes past a friend.
    crowd() {
      const state = this.s,
        up = this.close.filter(mobNo => state.f[mobNo + 1].state !== 'dead'),
        players = this.crew.filter(i => !this.rides(state.f[i]));
      for (const i of players) {
        this.be(i);
        const player = state.f[i];
        for (const mobNo of up)
          if (
            far(player, state.f[mobNo + 1]) < 4 &&
            this.shares(player, state.f[mobNo + 1]) &&
            this.level(player, state.f[mobNo + 1]) &&
            (player.state !== 'held' || (holds(state.f[mobNo + 1]) && player.hitBy === mobNo + 1))
          )
            this.J[mobNo].separate();
      }
      const still = players
        .map(i => state.f[i])
        .filter(player => !['dead', 'held', 'dash', 'roll'].includes(player.state) && player.air < 0);
      still.forEach((one, index) => {
        for (const other of still.slice(index + 1))
          if (this.shares(one, other)) this.ease(one, other, 2 * RULES.radius, ISLAND.ease, this.yields(one, other, 0.5));
      });
      for (const oneNo of up)
        for (const otherNo of up)
          if (otherNo > oneNo && this.shares(state.f[oneNo + 1], state.f[otherNo + 1]))
            this.ease(
              state.f[oneNo + 1],
              state.f[otherNo + 1],
              (kindOf(oneNo).wide || RULES.radius) + (kindOf(otherNo).wide || RULES.radius),
              3,
              0.5,
            );
      for (const i of players) this.keep(state.f[i]);
      for (const mobNo of up) this.keep(state.f[mobNo + 1]);
    }
    // Moves two apart who stand nearer than this, at most so fast. k: how much of it falls to the first one.
    ease(one, other, room, fast, share) {
      const distance = far(one, other),
        over = Math.min(room - distance, fast * STEP);
      if (over <= 0) return;
      const alongX = distance > 0.001 ? (other.x - one.x) / distance : 0,
        alongZ = distance > 0.001 ? (other.z - one.z) / distance : 1;
      one.x -= alongX * over * share;
      one.z -= alongZ * over * share;
      other.x += alongX * over * (1 - share);
      other.z += alongZ * over * (1 - share);
      this.keep(one);
      this.keep(other);
    }

    // ---------- healing pots, falling and winning ----------
    // The healing pots: drink in pots-and-shotgun.js.
    // ---------- crouching ----------
    // One press crouches, the next one stands up. Attacking, blocking, dodging, jumping, sprinting, firing the shotgun and being hit end it
    // too.
    stoop(i) {
      const player = this.p,
        low = ISLAND.low,
        press = i.map === low.button,
        fresh = press && !player.stoops,
        sprints = !!i.sprint && !player.darts;
      player.stoops = press;
      player.darts = !!i.sprint;
      if (player.low && (fresh || player.state !== 'free' || i.block || sprints || player.trig >= 0)) {
        player.low = false;
        player.duck = 0;
        return i;
      }
      if (fresh) player.duck = low.wait;
      else if (!player.held_) player.duck = Math.max(0, player.duck - STEP);
      if (!player.low && player.duck > 0 && player.state === 'free' && player.air < 0 && player.trig < 0 && !i.block) {
        player.low = true;
        player.duck = 0;
      }
      if (!player.low) return i;
      const length = Math.max(1, Math.hypot(i.forward, i.side));
      return { ...i, sprint: false, forward: (i.forward / length) * low.pace, side: (i.side / length) * low.pace };
    }
    // The Gods' offer, see helping-hand.js: the shotgun is laid in front of the player, or they pick it up. Never while the throne is being
    // decided, where the same number means something else.
    gift(i) {
      const state = this.s,
        player = this.p;
      if (i.map === GIFT.gives && !this.god && !state.act) {
        const from = player.aloft ? [player.sx, player.sz] : [player.x, player.z];
        if (lays(player, (x, z) => this.path({ x: from[0], z: from[1], up: player.up }, x, z), ...from)) this.say('boon');
      }
      if (i.map === BOX.button && picks(player, true, state.now)) this.say('found', { what: 'gun', boon: true });
    }
    // ---------- the shotgun ----------
    // Which way it points: at the enemy when locked on to him or looking nearly at him, otherwise to the reticle.
    points(i) {
      const player = this.p,
        foe = this.s.f[player.foe],
        can = this.stands(player.foe) && far(player, foe) < ISLAND.near;
      if (!i.loose) return can ? this.toward(player, foe) : player.face;
      const to = this.judge(player.foe).heads(player, foe, i);
      return can && this.aims(player, foe, to) ? this.toward(player, foe) : to;
    }
    // ---------- the spin attack ----------
    // Would it hit anyone now?
    spinCovers() {
      const player = this.p;
      return (
        has(player, 'spin') &&
        player.armed &&
        this.loads(player, 'spin') <= 1e-6 &&
        player.state !== 'dead' &&
        player.shot < 0 &&
        this.s.phase === 'fight' &&
        this.targets().some(i => this.dist(i) <= ARMS[player.w].M[SPIN.move].reach && this.level(player, this.s.f[i]))
      );
    }
    // Whom a shot in this direction hits, and what it does to them.
    coned(face) {
      return MOBS.map((_, mobNo) => mobNo).filter(mobNo => this.hostile(this.me, mobNo + 1) && this.inCone(mobNo, face));
    }
    pellets(mobNo) {
      const mob = this.s.f[mobNo + 1];
      this.J[mobNo].resolve(0, 'shotgun');
      if (!mob.giant) mob.slide = ISLAND.gun.throws;
    }
    // Is this mob in front of the barrels, near enough, with nothing but air in between?
    inCone(mobNo, face = this.p.face) {
      const player = this.p,
        mob = this.s.f[mobNo + 1],
        gun = ISLAND.gun,
        distance = far(player, mob),
        width = kindOf(mobNo).wide || RULES.radius;
      if (mob.state === 'dead' || distance - width > gun.far) return false;
      return (
        Math.abs(wrap(this.toward(player, mob) - face)) <= gun.arc + Math.asin(Math.min(1, width / Math.max(distance, 0.01))) &&
        Math.abs(stand(mob) - stand(player)) <= 1 + 0.5 * distance &&
        reaches(player, 1.2, mob, this.shut)
      );
    }
    // Is the shotgun ready, and would a shot hit anyone now, with the camera looking this way, or locked on? Then the reticle's dot is red,
    // asked for by Clarence.
    covers(yaw, locked) {
      const player = this.p;
      if (this.spinCovers()) return true;
      if (
        !has(player, 'gun') ||
        this.loads(player, 'gun') > 1e-6 ||
        player.state === 'dead' ||
        player.shot >= 0 ||
        this.s.phase !== 'fight'
      )
        return false;
      const face = this.points({ loose: !locked, yaw });
      return this.coned(face).length > 0;
    }
    poised(fighter) {
      return !busy(fighter) && super.poised(fighter);
    } // no attack comes out before the arm is free again
    // The chest opens at the press of a button, and a second press picks up what is in it, both asked for by Clarence. Then it is theirs
    // for good. There is one in it for everybody.
    // The chests of this game, with what is in them.
    get stock() {
      const seed = this.opts.seed | 0;
      return this.deal?.seed === seed
        ? this.deal.all
        : (this.deal = { seed, all: dealt(seed, BOXES, tier).map((contents, index) => new Chest(BOXES[index], index, contents, tier)) })
            .all;
    }
    // It has reached the player.
    gains(chest) {
      const { what, amount } = chest.empties(this.p, this.s.now);
      this.say('found', { what });
      if (amount) this.say('souls', { amount });
    }
    // Can the player use anything at all now?
    get usable() {
      const player = this.p;
      return player.state !== 'dead' && !this.rides(player) && this.s.phase === 'fight';
    }
    // What the button would do where the player stands: '' for nothing. A level with more to use adds other for where, prompts for what the
    // prompt says and uses for what happens.
    get spot() {
      if (!this.usable) return '';
      const player = this.p,
        up = player.up || 0,
        near = ({ at: place }, distance) => {
          const [x, z] = at(...place);
          return Math.hypot(player.x - x, player.z - z) <= distance;
        };
      if (this.s.portal >= PORTAL.opens && near(land.PORTAL, PORTAL.near)) return 'portal';
      for (const chest of this.stock)
        if (chest.waits(player, this.cleared) && up === (chest.spot.up || 0) && near(chest.spot, BOX.near)) return chest.id;
      return land.LEVER && !up && this.s.lever < 0 && near(land.LEVER, ISLAND.lever.near) ? 'lever' : this.other;
    }
    get other() {
      return '';
    }
    get prompts() {
      return {};
    }
    uses(what) {}
    get offers() {
      return !!this.spot;
    } // then the prompt shows
    get offer() {
      const what = this.spot,
        chest = this.stock.find(chest => chest.id === what);
      return chest
        ? chest.offer(this.s, this.p)
        : what === 'portal'
          ? this.opts.run.next
            ? `Step through to ${this.opts.run.next}`
            : `Step through and finish the ${this.opts.run.single ? 'map' : 'Run'}`
          : what === 'lever'
            ? 'Pull the lever'
            : this.prompts[what] || '';
    } // what the prompt says
    // What the player has just got, or what has just happened, for the big letters. news: more of that in a level.
    get found() {
      const player = this.p,
        lever = this.s.lever,
        chest = this.stock.find(chest => {
          const since = chest.taking(player) - BOX.gives;
          return chest.owns(player) && since >= 0 && since < 3.2;
        }),
        portal = this.s.portal;
      return chest ? chest.gift(player) : portal >= 0.8 && portal < 3.8 ? 'portal' : lever >= 0 && lever < 3.2 ? 'gates' : this.news;
    }
    get worth() {
      const player = this.p;
      return this.stock.find(chest => chest.taking(player) >= BOX.gives && chest.taking(player) < 9)?.worth(player) ?? 0;
    } // the Souls in that chest
    get news() {
      return '';
    }
    // Does the button do something now? Once for each press, however long it is held.
    presses(i) {
      const player = this.p;
      if (i.map !== BOX.button) return (player.used = false);
      return !player.used && this.offers && player.state === 'free' && (player.used = true);
    }
    reach(i) {
      const state = this.s,
        what = this.spot,
        chest = this.stock.find(chest => chest.id === what);
      if (!this.presses(i)) return;
      if (chest) {
        if (chest.press(state, this.p)) this.say('open', { chest: chest.n });
      } else if (what === 'lever') {
        state.lever = 0;
        this.say('lever');
      } else if (what === 'portal') state.through = this.me + 1;
      else this.uses(what);
    }
    lid() {
      for (const chest of this.stock) if (chest.comes(this.s, this.p)) this.gains(chest);
    }
    say(kind, data) {
      this.events.push({ kind, by: this.me, vs: this.me, ...data, tick: this.s.tick });
    }
    // ---------- falling in a Run, asked for by Clarence ----------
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
      const revive = ISLAND.revive;
      return { wide: revive.near, tall: revive.high };
    } // how big they are to it, see aim.js
    // Does this player's flying weapon reach one of them in this step? Whoever is met first gets up again, and the weapon drops beside
    // them.
    bonks() {
      const player = this.p,
        revive = ISLAND.revive;
      if (player.flyFor < 0 || player.restAt >= 0) return false;
      const all = this.downed();
      if (!all.length) return false;
      const judge = this.judge(player.mark),
        sin = Math.sin(player.flyA),
        cos = Math.cos(player.flyA),
        was = soars(player.w, player.flyFor, player.flyP, player.flyK),
        now = soars(player.w, player.flyFor + STEP, player.flyP, player.flyK);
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
            low: now.y - judge.under(player, friend.x, friend.z) <= revive.high + THROW.size,
          };
        })
        .filter(met => met.low && met.off <= revive.near + THROW.size)
        .sort((one, other) => one.along - other.along)[0];
      if (!hit) return false;
      player.flyFor += STEP;
      judge.drops(player, now.along + THROW.rest.hit);
      this.revives(hit.j);
      return true;
    }
    revives(friendNo) {
      const friend = this.s.f[friendNo];
      this.s.falls++;
      friend.falls++;
      Object.assign(friend, {
        health: Math.max(1, Math.round(this.most(friend) * ISLAND.revive.health)),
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
      friend.t = ISLAND.revive.from;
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
      return this.opts.run && state.winner === 0 ? (state.phase === 'end' ? state.t : state.phase === 'over' ? TELEPORT.total : -1) : -1;
    }
    get pausing() {
      return this.beams >= 0 ? TELEPORT.total : super.pausing;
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
        returned.z = returned.lz = returned.sz = z + ISLAND.rows[playerAt(this.me)] * 0.7;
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

    // ---------- the cannon ----------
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
        this.atCannon > ISLAND.board ||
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
        side = ISLAND.rows[playerAt(this.me)];
      player.shot += STEP;
      player.t += STEP;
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
        player.x += slid(player.t + STEP) - slid(player.t);
        if (player.t >= LANDING.total - 1e-6) this.set(player, 'free');
        return;
      }
      if (player.fresh && (i.forward || i.side || i.attack || i.dash || i.roll || i.jump || player.trig >= 0 || player.state !== 'free'))
        player.fresh = false;
    }
  }
  Object.assign(Trail.prototype, using, potsAndShotgun);
  return { Sim: Trail, seat, playerAt, clear };
};
