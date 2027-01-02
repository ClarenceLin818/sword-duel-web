// Whom an enemy of a level goes for among several players: he weighs everyone he knows of, see threat in senses.js.
import { LEVEL_ENGINE_RULES } from './level-numbers.js';
import { far, holds } from './level-distances.js';

export const withChoice = (Base, { kindOf, PAIR, TOP, playerAt, feet }) =>
  class extends Base {
    // He goes for another player from now on, and forgets what the last one was doing.
    turnTo(mobNo, i) {
      const mob = this.s.f[mobNo + 1],
        bot = this.B[mobNo],
        judge = this.J[mobNo];
      if (mob.hunts === i) return;
      mob.hunts = i;
      mob.veers = -1;
      mob.onset = this.s.now;
      mob.bides = this.s.now + (kindOf(mobNo).taste?.hold ?? LEVEL_ENGINE_RULES.threat.hold);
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
      return Math.hypot(player.x - mob.home[0], player.z - mob.home[1]) <= LEVEL_ENGINE_RULES.leash;
    } // is this player still near enough to his place?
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
        threat = LEVEL_ENGINE_RULES.threat,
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
        (far(player, mob) < LEVEL_ENGINE_RULES.threat.feels && this.follows(mob, i))
      );
    }
    // What this player counts for this mob: more the nearer they are, the more they hurt him lately and the more open they are to him, less
    // the
    // more others are after them already, and a little by chance.
    weigh(mobNo, i, taste) {
      const threat = LEVEL_ENGINE_RULES.threat,
        fighters = this.s.f,
        mob = fighters[mobNo + 1],
        player = fighters[i],
        distance = far(player, mob),
        share = Math.min(1, distance / LEVEL_ENGINE_RULES.sees);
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
        threat = LEVEL_ENGINE_RULES.threat,
        can = i =>
          fighters[i].state !== 'held' &&
          i !== mob.bar &&
          this.within(mob, fighters[i]) &&
          this.shares(mob, fighters[i]) &&
          Math.abs(feet(fighters[i]) - feet(mob)) <= LEVEL_ENGINE_RULES.cut.over;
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
  };
