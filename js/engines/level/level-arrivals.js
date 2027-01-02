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
        player = newFighter(0, WEAPON_IDS[weapon % WEAPON_IDS.length], state.map),
        kept = { ...FIRST };
      for (const field in FIRST) if (old[field] !== undefined) kept[field] = old[field];
      Object.assign(player, {
        x,
        z: z + LEVEL_ENGINE_RULES.rows[playerNo],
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
        ...freshToolState(state.now),
        low: false,
        stoops: false,
        darts: false,
        used: false,
        duck: 0,
        ...kept,
        bag: startingBag(kept.bag),
      });
      carryLevelsOver(player, old);
      player.lx = player.x;
      player.lz = player.z;
      state.f[i] = player;
      if (i === this.me) this.be(i);
    }
    // What a player has when the map begins.
    brings(playerNo) {
      const pack = this.opts.packs?.[playerNo];
      return pack ? { ...pack, had: chestsAlreadyKnown(this.stock, pack.bag) } : {};
    }
    get packs() {
      return this.seats.map(i => packPlayer(this.s.f[i]));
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
    // heat0 to heat3: how much of his health each player has taken off him lately, see LEVEL_ENGINE_RULES.threat. rap0 to rap3: when each
    // last struck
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
      const numbers = ENEMY_NUMBERS[MOBS[mobNo].kind];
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
          kind.bot({ mode: 'full', attackChoice: 'any', hold: false, ...(BOT_PRESETS[this.opts.level] || BOT_PRESETS.normal) }),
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
