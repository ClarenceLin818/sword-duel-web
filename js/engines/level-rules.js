// The rules of every level: one player, or up to four friends, on the way to a boss, past the enemies who stand there. Each level has a
// file of its own that makes its rules with trail (isle.js is the plainest one). Scout Island was the first, so a few names here are still
// about an island.
// Everyone keeps the rules they have in a duel or in the boss fight. For that each mob has a judge: the Sim that runs his practice fight,
// whose state holds only him and the player he is up against at that moment.
// What a duel doesn't know is here: hills and coasts instead of a round floor, several mobs at once, who notices the player, the healing
// pots, the shotgun and the cannon.
// The player, or the host, is fighter 0, mob k of MOBS (isle-map.js) is fighter k+1, and the friends come after the mobs, see
// fighterIndexOf. A fight
// plays back exactly from the players' buttons and opts.seed.
// Most rules here are about one player: this.p, who is fighter me. as(i, fn) asks something as player i, and between two steps me is the
// one this screen belongs to (eye).
// Whatever a player has or does is a plain field of their fighter. sim.s holds everything that matters, so that it can be copied, sent and
// wound back (session.js).
import { toolActions } from '../rules/player-tools.js';
import { cureEffects, hasEffects } from '../rules/effects.js';
import { Sim, STEP_SECONDS, WEAPON_IDS, WEAPON_STATS, NO_INPUT, postponeMarks } from '../rules/sim.js';
import { SHOTGUN_ATTACK, potsAndShotgun } from './pots-and-shotgun.js';
import { withArrivals } from './level/level-arrivals.js';
import { withLink } from './level/enemy-link.js';
import { withFalls } from './level/level-falls.js';
import { withOverview } from './level/level-overview.js';
import { withSenses } from './level/enemy-senses.js';
import { withChoice } from './level/choose-player.js';
import { withSearch } from './level/enemy-search.js';
import { withPatrol } from './level/enemy-patrol.js';
import { withAids } from './level/player-aids.js';
import { withFinds } from './level/level-finds.js';
import { withEnds } from './level/level-ends.js';
import { withCannon } from './level/level-cannon.js';
import { lineOfSight } from './level/line-of-sight.js';
import { LEVEL_ENGINE_RULES } from './level/level-numbers.js';
import { far, wrap } from './level/level-distances.js';
import { ENEMY_ROLES } from '../definitions/registry.js';
import { enemyNumbers } from '../definitions/numbers.js';
import { untouchedChests, shut, openLids, isValidChestState as shipshape } from '../rules/chests.js';
import { mostAllowed } from '../definitions/items.js';
import { LEVELING_RULES, PLAYER_STATS, buyLevel } from '../definitions/souls-levels.js';
import { NO_GIFT } from './helping-hand.js';

// The parts of the engine that others use, too.
export { LEVEL_ENGINE_RULES } from './level/level-numbers.js';
export { objectSides } from './level/line-of-sight.js';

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

// Makes the rules for a level like Scout Island: { Sim, seat, playerAt, clear }. The orc level uses it too, see canyon.js.
// land: where everything stands and how high the ground is, see isle-map.js. objects: what hides a player, see isle-objects.js. kinds: mobs
// who aren't in ENEMY_ROLES (registry.js), or are different here. map: whose floor the boss's arena has. far: his arena begins past this x.
// boss: his numbers. keeps: what else stays with a player who falls, and what it is at first.
// What stands in the level comes with the land: its chests (CHESTS, see chests.js), the lever and gates of a shortcut (LEVER, GATES), and
// the mobs (MOBS), see isle-places.js.
// tier: how strong everybody in it is and what they are worth, see numbers.js.
export const makeTrailLevel = ({ land, objects, kinds, map, tier = 0, far: FAR, boss, keeps = {} }) => {
  const { MOBS, SPAWN, CANNON, BOSS: ARENA, SHOT, at, ground, flight, bars, DEEP } = land,
    TOP = MOBS.length - 1; // TOP: the boss
  // Which fighter a player is, and which player a fighter is, or -1 for a mob.
  const seat = playerNo => (playerNo ? TOP + 1 + playerNo : 0),
    playerAt = i => (i ? (i > TOP + 1 ? i - TOP - 1 : -1) : 0);
  // What stays with a player who falls, and what it is at first.
  const HEATS = ['heat0', 'heat1', 'heat2', 'heat3'],
    KINDS = { ...ENEMY_ROLES, ...kinds },
    PAIR = boss.pair,
    kindOf = mobNo => KINDS[MOBS[mobNo].kind],
    RANKS = [1, 2, 3, 4].map(count => MOBS.map(mob => enemyNumbers(mob.kind, tier, count))); // RANKS: by how many players are in the game
  const BOXES = land.CHESTS; // where the chests stand. What is in them is drawn for every game, see stock and chests.js
  const FIRST = { bag: {}, falls: 0, ...NO_GIFT, ...untouchedChests(BOXES.length), ...keeps };
  // A level can have floors above each other: then its land says how high the ground is for a fighter (stand) and which storey a place is
  // on for someone who comes from another (storey), and fighters have a number up. See kingdom-map.js.
  const stand = land.stand || ((fighter, x = fighter.x, z = fighter.z) => ground(x, z)),
    storey = land.storey || (() => 0);
  const { clear, feet, reaches, gates } = lineOfSight({ land, objects, stand });
  // What the parts of the engine have to know about this level. Each part is a file in level/ and adds its methods to the class.
  const level = {
    ARENA,
    BOXES,
    CANNON,
    DEEP,
    FAR,
    FIRST,
    HEATS,
    KINDS,
    MOBS,
    PAIR,
    RANKS,
    SHOT,
    SPAWN,
    TOP,
    at,
    bars,
    clear,
    feet,
    flight,
    ground,
    kindOf,
    land,
    playerAt,
    reaches,
    seat,
    stand,
    storey,
    tier,
  };
  const parts = [
    withArrivals,
    withLink,
    withFalls,
    withOverview,
    withSenses,
    withChoice,
    withSearch,
    withPatrol,
    withAids,
    withFinds,
    withEnds,
    withCannon,
  ];
  class Trail extends parts.reduce((Base, part) => part(Base, level), Sim) {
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
      return !!land.LEVER && this.s.lever >= LEVEL_ENGINE_RULES.lever.opens;
    } // is the shortcut open?
    get shut() {
      return !land.GATES || this.through ? [] : gates();
    } // what only sometimes stands in the way, for clear
    get shows() {
      return null;
    } // what only this level draws, see scene in view.js
    fills(player) {
      return mostAllowed(player, 'pot');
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
      for (const id of WEAPON_IDS) WEAPON_STATS[id].M.shotgun = SHOTGUN_ATTACK;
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
    // ---------- Souls and levels, see souls-levels.js ----------
    // Levels can only be bought while nobody is after the player. That goes through the buttons like everything else: from 2 on, the number
    // for the map is the stat to buy a point in.
    get costs() {
      return LEVELING_RULES.costs;
    }
    get calm() {
      return this.s.phase === 'fight' && this.p.shot < 0 && this.p.state !== 'dead' && !this.chased;
    }
    shop(i) {
      const player = this.p,
        no = i.map > 1 ? i.map : 0,
        fresh = no && no !== player.buys,
        stat = PLAYER_STATS[no - 2];
      player.buys = no;
      if (fresh && stat && this.calm && buyLevel(player, stat, this.costs)) {
        if (player.sip >= 0 && !player.healed) {
          player.sip = -1;
          player.thirst = -9;
          this.say('spare');
        }
        this.say('level', { stat: stat.id });
      }
    } // the level has filled the health, so a pot on its way to the mouth stays full

    // ---------- one step ----------
    // A null in place of someone's buttons takes them out of the game for good.
    tick(inputs) {
      const all = Array.isArray(inputs) ? inputs : [inputs];
      if (this.god && this.s.phase === 'fight') this.helped = true;
      this.be(0);
      super.tick(
        all.map((x, playerNo) => {
          if (x === null) this.quit(seat(playerNo));
          return x ?? NO_INPUT;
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
          : mob.mood !== 'home' || !!MOBS[mobNo].patrol || up.some(player => far(player, mob) < LEVEL_ENGINE_RULES.lock);
      });
    }
    step(input) {
      const state = this.s,
        over = state.phase !== 'fight',
        crew = this.crew;
      state.now += STEP_SECONDS;
      for (const fighter of state.f) fighter.flash += STEP_SECONDS;
      for (const i of crew) if (input[playerAt(i)].map === LEVEL_ENGINE_RULES.spawn.button) this.as(i, () => this.respawn());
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
          fighter.pause -= STEP_SECONDS;
          postponeMarks(fighter);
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
        if (this.many && this.returns && player.state === 'dead' && player.t >= LEVEL_ENGINE_RULES.again) this.back(player.w);
      });
      openLids(state);
      if (state.portal >= 0 && state.portal < 99) state.portal += STEP_SECONDS;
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
        if (hasEffects(this.s.f[i]))
          this.as(i, () => {
            if (this.god) return cureEffects(this.p);
            this.J[Math.max(0, this.p.hitBy - 1)].sickens(0);
          });
      this.J.forEach((judge, mobNo) => {
        const mob = this.s.f[mobNo + 1];
        if (mob.state !== 'dead' && hasEffects(mob)) {
          judge.sickens(1);
          if (mob.state === 'dead') this.beaten(mobNo);
        }
      });
    }
    clocks() {
      const state = this.s;
      if (state.lever >= 0 && state.lever < 9) state.lever += STEP_SECONDS;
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
        near = all.filter(foeNo => far(player, state.f[foeNo]) < LEVEL_ENGINE_RULES.near && this.shares(player, state.f[foeNo])),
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
  }
  Object.assign(Trail.prototype, toolActions, potsAndShotgun);
  return { Sim: Trail, seat, playerAt, clear };
};
