// How a boss blocks or parries a player: rarely, to disturb their rhythm. Asked for by Clarence, 30 Dec 2026: Sir Brightmane blocks, the
// Mountain Witch parries in her first phase, the Shogun does both, and the others do neither.
// It costs him no attack: only while he rests between two strings can he answer the start of a player's swing by raising his weapon. The
// swing that meets it is stopped.
// Clarence, 31 Dec 2026: "block the full combo and not retaliate, he should block the combo then proceed with his next attack", because the
// block is there to disturb the player's rhythm, not to punish them. So he keeps his guard up until the player's combo is over,
// rests as after any string of his own, and goes on with whatever comes next. A parry is another matter: he strikes back at once, but it
// has to stay rare, "a sudden shock to see an enemy parry you".
// What goes for the players goes for him: only from the front, a red attack gets through, a yellow one can only be parried, a block fills
// his posture bar and a parry fills that of whoever struck. What is thrown or shot gets through as well.
//
// What a kit brings, for each phase, the first and the second, '' where he doesn't do it:
// wards:{ raise: the move in which he holds his weapon in the way, from wards[0] to wards[1] in it. blocks: the move for a blow that has
// met it, in which he stays on guard in the same way and which begins again with every further blow. parries: the move for a parry, only of
// the first blow. then: the attacks after a parry, as strings of moves }
// and in numbers.js wards:{ odds: how likely he answers a swing, once he may. wait: seconds until he may again. first: none sooner than
// this in a fight. parry: how often it is a parry, 0 to 1, for somebody who does both. lock: how long whoever he parried can't do anything
// }
import { STEP_SECONDS, FIGHT_RULES, WEAPON_STATS, COMBO_ATTACKS } from './sim.js';

const SEES = 1.5 * STEP_SECONDS; // a swing that has begun just now
// the later blows of a combo: he never begins with the last one, there would be no combo left to meet
const GOES_ON = COMBO_ATTACKS.slice(1);
export const withBlocking = Base =>
  class extends Base {
    get raises() {
      const wards = this.kit.wards,
        fighter = this.state.fighters[1];
      return wards ? wards.raise[+!!fighter.enraged] : '';
    }
    // The two moves in which he is on guard, and whether his weapon is in the way now.
    onGuard(fighter) {
      return (
        !!this.raises &&
        fighter.state === 'attack' &&
        (fighter.move === this.raises || fighter.move === this.kit.wards.blocks?.[+!!fighter.enraged])
      );
    }
    guarding(fighter) {
      if (!fighter.isBoss) return super.guarding(fighter);
      if (!this.onGuard(fighter)) return false;
      const [from, to] = this.kit.M[fighter.move].wards;
      return fighter.stateTime >= from - 1e-6 && fighter.stateTime <= to + 1e-6;
    }
    // Is the player's next blow on its way, or can they still go on with their combo? For that long he keeps his weapon up. Once he has met
    // a blow that is one combo: the first blow of the next one finds him ready to go on.
    pressing(player, met) {
      const moveData = player.state === 'attack' && this.blow(player, player.move);
      return (
        !!moveData &&
        (player.stateTime < moveData.hit
          ? !met || GOES_ON.includes(player.move)
          : !!moveData.next && player.stateTime < moveData.chain + FIGHT_RULES.buffer)
      );
    }
    // Would he answer this swing? One draw for each swing he sees coming.
    answers(fighter, player) {
      const wards = this.spec.wards;
      if (
        !this.raises ||
        this.only ||
        this.god ||
        fighter.restLeft <= 0 ||
        this.state.fightTime < fighter.nextGuardAt ||
        player.state !== 'attack' ||
        player.stateTime > SEES ||
        player.move === 'throw' ||
        player.move === 'critical' ||
        player.move === 'slash3'
      )
        return false;
      const moveData = this.blow(player, player.move);
      return (
        !moveData.red &&
        !moveData.yellow &&
        this.dist() <= moveData.reach + 0.6 &&
        this.off(fighter, player) <= FIGHT_RULES.guardArc &&
        this.random(fighter) < wards.odds
      );
    }
    giant(fighter, foe, idle) {
      const was = fighter.state === 'attack' && fighter.move === this.raises,
        free = fighter.state === 'free';
      if (!idle && this.guarding(fighter) && this.pressing(foe, fighter.move !== this.raises))
        fighter.stateTime = Math.min(fighter.stateTime, this.kit.M[fighter.move].wards[1] - 0.03);
      if (!idle && free && this.answers(fighter, foe)) {
        fighter.nextGuardAt = this.state.fightTime + this.spec.wards.wait;
        fighter.nextMoves = '';
        this.begins(fighter, foe, this.raises);
      }
      super.giant(fighter, foe, idle);
      if (was && fighter.state === 'free') fighter.restLeft = Math.min(fighter.restLeft, 0.1);
    } // nobody struck it: he goes on attacking
    resolve(i, move) {
      if (i !== 0) return super.resolve(i, move);
      const state = this.state,
        [player, fighter] = state.fighters,
        moveData = this.blow(player, move);
      if (
        move === 'throw' ||
        move === 'critical' ||
        moveData.red ||
        moveData.ranged ||
        !this.guarding(fighter) ||
        this.off(fighter, player) > FIGHT_RULES.guardArc
      )
        return super.resolve(i, move);
      const wards = this.kit.wards,
        hot = +!!fighter.enraged,
        parry =
          fighter.move === wards.raise[hot] &&
          !!wards.parries?.[hot] &&
          (!wards.blocks?.[hot] || this.random(fighter) < this.spec.wards.parry);
      if (moveData.yellow && !parry) return super.resolve(i, move);
      player.hasHit = player.attackStopped = true;
      player.velocityX = player.velocityZ = 0;
      fighter.postureHitAt = state.fightTime;
      const dist = this.dist(),
        say = (kind, broke, posture) => this.emit(kind, 1, { move, broke, dist, pressed: 0, window: 0, posture });
      if (parry) {
        const toll = WEAPON_STATS[player.weapon].parried;
        state.pauseLeft = Math.max(state.pauseLeft, FIGHT_RULES.parryPause);
        player.postureHitAt = state.fightTime;
        player.posture += toll;
        player.slideLeft = 0.25;
        const broke = player.posture >= this.full(player);
        say('parry', broke, toll);
        if (broke) this.breaks(0);
        else {
          const till = state.fightTime + this.spec.wards.lock;
          this.set(player, 'recoil', {
            hitClip: moveData.parry,
            lockDuration: this.spec.wards.lock,
            lockedUntil: till,
            guardLockedUntil: till,
          });
        }
      } else {
        const cost = moveData.posture * FIGHT_RULES.blockCost;
        state.pauseLeft = Math.max(state.pauseLeft, this.weight(player, moveData, true));
        fighter.posture += cost;
        const broke = fighter.posture >= fighter.maxPosture;
        fighter.posture = Math.min(fighter.posture, fighter.maxPosture);
        say('block', broke, cost);
        if (broke) {
          this.breaks(1);
          return 'block';
        }
      }
      this.begins(fighter, player, (parry ? wards.parries : wards.blocks)[hot]);
      const next = parry ? wards.then[hot] : [''];
      fighter.nextMoves = next[(this.random(fighter) * next.length) | 0];
      return parry ? 'parry' : 'block';
    }
  };
