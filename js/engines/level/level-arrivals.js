// Puts everybody in place: a player where the level begins, and every enemy where he stands, with a fight of his own (his judge).
import { Bot, BOT_PRESETS } from '../../rules/bot.js';
import { LEVEL_ENGINE_RULES } from './level-numbers.js';
import { ENEMY_NUMBERS } from '../../definitions/numbers.js';
import { newFighter, WEAPON_IDS } from '../../rules/sim.js';
import { startingBag } from '../../definitions/items.js';
import { chestsAlreadyKnown } from '../../rules/chests.js';
import { carryLevelsOver } from '../../definitions/souls-levels.js';
import { packPlayer } from '../../rules/run.js';
import { freshToolState } from '../../rules/player-tools.js';

export const withArrivals = (Base, { playerAt, at, SPAWN, FIRST, RANKS, MOBS, kindOf }) =>
  class extends Base {
    // Player i on the beach, with all the pots full.
    // onBossIsland: on Big Toast's island. cannonTime: seconds since climbing into the cannon, or -1, and cannonFromX, cannonFromZ: from
    // where. bag: what they carry, see
    // items.js. drinkTime: seconds since one was put to the mouth, or -1.
    // justLanded: they have landed from the cannon and not done anything since. Until then the boss leaves them alone.
    // What they remember of their tools is in player-tools.js, and of the chests in chests.js. fallCount: how often this player fell.
    // damageToBoss:
    // damage to Big Toast since he last chose whom to go for.
    // interactHeld: the button for chests is down and has already done something, so it has to be let go first.
    // crouching: they crouch. crouchHeld, sprintWasHeld: the buttons for crouching and sprinting are down. crouchPressLeft: how long a
    // press to crouch is still
    // remembered.
    arrive(i, weapon) {
      const state = this.state,
        playerNo = playerAt(i),
        old = state.fighters[i]?.souls === undefined ? this.brings(playerNo) : state.fighters[i],
        [x, z] = at(...SPAWN.at),
        player = newFighter(0, WEAPON_IDS[weapon % WEAPON_IDS.length], state.map),
        kept = { ...FIRST };
      for (const field in FIRST) if (old[field] !== undefined) kept[field] = old[field];
      Object.assign(player, {
        x,
        z: z + LEVEL_ENGINE_RULES.rows[playerNo],
        facing: Math.PI / 2,
        pauseLeft: 0,
        lockedOnTo: old.lockedOnTo || 1,
        sureTarget: old.sureTarget || 1,
        lastParried: -1,
        lastHitBy: -1,
        hitFighters: 0,
        hasLeft: false,
        damageToBoss: 0,
        onBossIsland: false,
        justLanded: false,
        cannonTime: -1,
        cannonFromX: 0,
        cannonFromZ: 0,
        drinkTime: -1,
        potPressedAt: -9,
        potHeld: false,
        hasHealed: false,
        ...freshToolState(state.fightTime),
        crouching: false,
        crouchHeld: false,
        sprintWasHeld: false,
        interactHeld: false,
        crouchPressLeft: 0,
        ...kept,
        bag: startingBag(kept.bag),
      });
      carryLevelsOver(player, old);
      player.lastX = player.x;
      player.lastZ = player.z;
      state.fighters[i] = player;
      if (i === this.me) this.be(i);
    }
    // What a player has when the map begins.
    brings(playerNo) {
      const pack = this.opts.packs?.[playerNo];
      return pack ? { ...pack, chestItemsOwned: chestsAlreadyKnown(this.stock, pack.bag) } : {};
    }
    get packs() {
      return this.seats.map(i => packPlayer(this.state.fighters[i]));
    } // what they take along to the next one
    // A mob fresh in his place, with a judge of his own.
    // huntedPlayer: which player he is after. lastHitBy and lastParried: who hit him last, and whom he parried last. hitFighters: whom this
    // swing has hit, a bit
    // for each player. chanceSeed: what his chances are drawn from.
    // heardTime: seconds since he heard footsteps, or -1. heardX, heardZ: where from. lookTime: how long he has been looking there.
    // mood: 'home' in his place, 'after' a player, 'alert' because of a dead ally, see inquire, or 'back' on his way home. knownBodies: the
    // bodies he has seen, a bit for each mob. Those from before the player's last fall alarm nobody.
    // alertTask: what he is doing while alert. taskTime: for how long. bodyX, bodyZ: the body. goalX, goalZ: where he is going.
    // closestToGoal, stuckTime: how near he has
    // come to that, and seconds since he last came nearer. goingRound: he goes by way of detourX, detourZ, and detourCount: how often
    // he has done so. placesToSearch: how
    // many places he still wants to search. searchAngle: which way he looks round. followedAlly: the ally he follows, or 0. alertedBy: whom
    // he has already
    // seen be after a player, a bit for each mob, until that one calms down.
    // startledTime: seconds since he saw a player and was startled, or -1. spottedPlayer: which player.
    // watchedAlly: the ally whom he has seen be after a player, before he has grasped it, or 0. understandsAt: when he will.
    // watchedPlayer: the player on whom he keeps his eyes while he backs away, or -1.
    // recentDamageFrom0 to recentDamageFrom3: how much of his health each player has taken off him lately, see LEVEL_ENGINE_RULES.threat.
    // lastStruckBy0 to lastStruckBy3: when each
    // last struck him. nextPlayer: the player he turns to as soon as his swing is over, or -1. staysUntil: until when he stays with the one
    // he is after. committedUntil:
    // until when blows can't turn him again. huntingSince: since when he has been after this one. choosesAgainAt: when he weighs them next.
    // How many players are in the game, standing or not, and what a mob is like against so many on a map of this tier.
    get company() {
      return Math.max(1, this.seats.filter(i => !this.state.fighters[i]?.hasLeft).length);
    }
    rank(mobNo) {
      return RANKS[this.company - 1][mobNo];
    }
    // His full health, and his full posture if that grows with the players too, as a boss's and a mini-boss's does.
    might(mobNo) {
      const numbers = ENEMY_NUMBERS[MOBS[mobNo].kind];
      return [Math.round((numbers.health ?? numbers.size[0][0]) * this.rank(mobNo).health), numbers.brims?.[this.company - 1]];
    }
    settle(mobNo) {
      const place = MOBS[mobNo],
        kind = kindOf(mobNo),
        state = this.state,
        seed = ((this.opts.seed | 0) + mobNo * 101 + state.fallCount * 7919) | 0,
        luck = state.fighters[mobNo + 1]?.chanceSeed ?? seed;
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
      const mob = judge.state.fighters[1],
        [x, z] = at(...place.at);
      mob.health = mob.maxHealth = this.might(mobNo)[0];
      const to = at(...(place.face || place.patrol[1]));
      Object.assign(mob, {
        x,
        z,
        lastX: x,
        lastZ: z,
        facing: Math.atan2(to[0] - x, to[1] - z),
        pauseLeft: 0,
        side: place.side ?? 1,
        mood: 'home',
        homePlace: [x, z],
        patrolPoint: 1,
        patrolRestLeft: 0,
        huntedPlayer: 0,
        lastHitBy: 0,
        lastParried: 0,
        hitFighters: 0,
        chanceSeed: luck,
        lookAngle: 0,
        heardTime: -1,
        heardX: x,
        heardZ: z,
        lookTime: 0,
        knownBodies: MOBS.reduce(
          (bits, _, otherNo) => (otherNo !== mobNo && state.fighters[otherNo + 1]?.state === 'dead' ? bits | (1 << otherNo) : bits),
          0,
        ),
        alertTask: 0,
        taskTime: 0,
        bodyX: x,
        bodyZ: z,
        goalX: x,
        goalZ: z,
        closestToGoal: 1e6,
        stuckTime: 0,
        detourCount: 0,
        detourX: x,
        detourZ: z,
        goingRound: false,
        placesToSearch: 0,
        searchAngle: 0,
        followedAlly: 0,
        alertedBy: 0,
        startledTime: -1,
        spottedPlayer: 0,
        pathBlocked: false,
        unreachablePlayer: -1,
        watchedAlly: 0,
        understandsAt: 0,
        watchedPlayer: -1,
        recentDamageFrom0: 0,
        recentDamageFrom1: 0,
        recentDamageFrom2: 0,
        recentDamageFrom3: 0,
        lastStruckBy0: -9,
        lastStruckBy1: -9,
        lastStruckBy2: -9,
        lastStruckBy3: -9,
        nextPlayer: -1,
        staysUntil: 0,
        choosesAgainAt: 0,
        committedUntil: 0,
        huntingSince: 0,
      });
      mob.lookAngle = mob.facing;
      if (mob.isBoss) Object.assign(mob, { hitIndexTaken0: -1, hitIndexTaken1: -1, hitIndexTaken2: -1, hitIndexTaken3: -1 });
      judge.state.phase = 'fight';
      judge.state.fighters = [this.p, mob];
      judge.events.length = 0;
      state.fighters[mobNo + 1] = mob;
      if (fresh && kind.bot)
        this.B[mobNo] = new Bot(
          kind.bot({ mode: 'full', attackChoice: 'any', hold: false, ...(BOT_PRESETS[this.opts.level] || BOT_PRESETS.normal) }),
          () => this.chance(mobNo),
        );
      if (this.many) this.resize();
    }
    chance(mobNo) {
      const mob = this.state.fighters[mobNo + 1],
        seed = (mob.chanceSeed = (mob.chanceSeed + 0x6d2b79f5) | 0);
      let bits = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      bits = (bits + Math.imul(bits ^ (bits >>> 7), 61 | bits)) ^ bits;
      return ((bits ^ (bits >>> 14)) >>> 0) / 4294967296;
    }
    // When somebody leaves, every enemy goes down to what he has against those who are left, and keeps the share of it.
    resize() {
      MOBS.forEach((_, mobNo) => {
        const mob = this.state.fighters[mobNo + 1];
        if (!mob) return;
        const [most, brim = mob.maxPosture] = this.might(mobNo);
        if (mob.maxHealth === most && mob.maxPosture === brim) return;
        if (mob.state !== 'dead') mob.health = Math.ceil((mob.health / mob.maxHealth) * most);
        if (mob.maxPosture) mob.posture *= brim / mob.maxPosture;
        mob.maxHealth = most;
        mob.maxPosture = brim;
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
  };
