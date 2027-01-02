// What the view and the screen ask about a level: who stands, who has noticed whom, whom one can be locked on to.
import { LEVEL_ENGINE_RULES } from './level-numbers.js';
import { FIGHT_RULES } from '../../rules/sim.js';
import { far } from './level-distances.js';

export const withOverview = (Base, { playerAt, seat, TOP, KINDS, MOBS, stand, clear }) =>
  class extends Base {
    facing(i) {
      return playerAt(i) < 0 ? this.state.fighters[i].huntedPlayer : this.state.fighters[i].lockedOnTo;
    }
    owner(i) {
      return playerAt(i);
    }
    look(i) {
      return playerAt(i) < 0 ? (this.state.fighters[i].isBoss ? 7 : this.judge(i).look(1)) : playerAt(i);
    }
    still(i) {
      return this.state.fighters[i].pauseLeft > 0;
    }
    full(fighter) {
      return fighter.maxPosture || FIGHT_RULES.posture;
    }
    most(fighter) {
      return fighter.maxHealth || FIGHT_RULES.health;
    } // full health
    dist(i = this.me) {
      return playerAt(i) < 0 ? this.judge(i).dist() : this.as(i, () => this.judge(this.p.lockedOnTo).dist());
    }
    none() {
      return this.seats.map(() => false);
    }
    agreed(again) {
      return again.every((x, playerNo) => x || this.state.fighters[seat(playerNo)].hasLeft);
    }
    kneels(fighter, foe, ang) {
      const i = this.state.fighters.indexOf(foe),
        judge = this.J[i - 1];
      return (
        this.stands(i) &&
        (foe.state === 'stagger' || this.level(fighter, foe)) &&
        this.finisher(i) < 0 &&
        Object.getPrototypeOf(judge).kneels.call(judge, fighter, foe, ang)
      );
    }
    aims(fighter, foe, yaw) {
      return this.J[this.state.fighters.indexOf(foe) - 1].aims(fighter, foe, yaw);
    }
    finisher(i) {
      return this.crew.find(friendNo => this.immune(this.state.fighters[friendNo]) && this.state.fighters[friendNo].sureTarget === i) ?? -1;
    } // who is landing a critical strike on mob i, or -1
    stands(i) {
      return i > 0 && i <= TOP + 1 && this.state.fighters[i]?.state !== 'dead';
    }
    // Whose name and health stand on the screen like a boss's, or 0: the boss's in his arena, and a mini-boss's while he is after somebody
    // near this player.
    get lord() {
      if (this.atTop) return this.giant;
      const player = this.p;
      return (
        this.mobs.find(
          i => i !== TOP + 1 && this.chief(i) && this.after(i) && far(this.state.fighters[i], player) < LEVEL_ENGINE_RULES.leash + 10,
        ) || 0
      );
    }
    last(i) {
      return i === TOP + 1;
    } // is i the level's boss?
    chief(i) {
      return this.last(i) || !!KINDS[MOBS[i - 1]?.kind]?.mini;
    } // is i he, or a mini-boss?
    after(i) {
      return this.stands(i) && this.state.fighters[i].mood === 'after';
    }
    alarmed(i) {
      return this.stands(i) && this.state.fighters[i].mood === 'alert';
    } // by a dead ally, or by one who is after a player
    ready(i) {
      return this.after(i) || this.alarmed(i) || (this.stands(i) && this.state.fighters[i].watchedPlayer >= 0);
    } // Only then does a mob hold his weapon ready, however near the player is. Asked for by Clarence
    get hop() {
      return LEVEL_ENGINE_RULES.hop;
    }
    startled(i) {
      const mob = this.state.fighters[i];
      return !this.stands(i) || mob.state !== 'free' || this.after(i)
        ? -1
        : mob.startledTime >= 0
          ? mob.startledTime
          : mob.heardTime >= 0
            ? mob.heardTime
            : mob.mood === 'alert' && mob.alertTask === 1
              ? mob.taskTime
              : -1;
    } // seconds since something startled mob i, or -1
    get mobs() {
      return MOBS.map((_, mobNo) => mobNo + 1);
    }
    get chased() {
      return this.mobs.some(i => this.after(i) && this.state.fighters[i].huntedPlayer === this.me);
    }
    // Whom the player can be locked on to: everyone near enough, whether he has noticed anybody or not. Asked for by Clarence. Being locked
    // on to tells him nothing.
    targets() {
      const player = this.p;
      return this.mobs.filter(
        i =>
          this.stands(i) &&
          this.hostile(this.me, i) &&
          this.shares(player, this.state.fighters[i]) &&
          (i === TOP + 1 ? player.onBossIsland : far(player, this.state.fighters[i]) < LEVEL_ENGINE_RULES.lock),
      );
    }
    // Can the player see mob i? Whoever is after somebody can be locked on to through a hill, the others can't.
    inView(i) {
      const player = this.p,
        mob = this.state.fighters[i],
        y = stand(player) + LEVEL_ENGINE_RULES.eyes,
        mobGround = stand(mob);
      return LEVEL_ENGINE_RULES.seen.some(([, up]) => clear([player.x, y, player.z], [mob.x, mobGround + up, mob.z], this.shut));
    }
    // Once everybody is beaten, it stays the boss. It has to be somebody.
    closest(list) {
      const player = this.p;
      let best = TOP + 1,
        nearest = 1e9;
      for (const i of list) {
        const distance = far(player, this.state.fighters[i]);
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
      const state = this.state,
        player = this.p;
      return (
        [player.lockedOnTo, ...this.close.map(mobNo => mobNo + 1)].find(
          i => this.stands(i) && this.hostile(this.me, i) && this.kneels(player, state.fighters[i], ang),
        ) ?? -1
      );
    }
  };
