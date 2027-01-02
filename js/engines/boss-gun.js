// The healing pots and the shotgun in a boss fight. Everybody has the levels' pots at every try, asked for by Clarence. The shotgun is for
// whoever has accepted the Gods' offer (helping-hand.js). Their rules are the ones of the levels (pots-and-shotgun.js, player-tools.js);
// here is only what a fight against one boss does differently.
import { SHOTGUN_ATTACK, potsAndShotgun } from './pots-and-shotgun.js';
import { CHEST_RULES } from '../rules/chests.js';
import { WEAPON_STATS, WEAPON_IDS, FIGHT_RULES } from '../rules/sim.js';
import { hasItem, startingBag } from '../definitions/items.js';
import { TOOL_RULES, freshToolState, giveTool, isToolArmBusy, toolActions } from '../rules/player-tools.js';
import { GIFT_RULES, NO_GIFT, layGift, pickUpGift } from './helping-hand.js';

const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));
// Base: a boss's own rules, a class that extends BossSim. Players are always asked about through as, so the one in question is fighter 0.
export const withShotgun = Base => {
  class Armed extends Base {
    get p() {
      return this.state.fighters[0];
    }
    judge() {
      return this;
    }
    say(kind, data) {
      this.emit(kind, 0, data);
    }
    begin(weapons) {
      super.begin(weapons);
      for (const id of WEAPON_IDS) WEAPON_STATS[id].M.shotgun = SHOTGUN_ATTACK;
    }
    place(weapons) {
      super.place(weapons);
      for (const fighter of this.state.fighters)
        if (!fighter.isBoss)
          Object.assign(fighter, {
            bag: startingBag(),
            drinkTime: -1,
            potPressedAt: -9,
            potHeld: false,
            hasHealed: false,
            ...freshToolState(0, ['gun']),
            interactHeld: false,
            isPaused: false,
            ...NO_GIFT,
          });
    }
    // What the buttons mean for the gift, the pots and the shotgun, before the fight sees them.
    hands(i, idle) {
      const state = this.state,
        player = this.p,
        map = i.map;
      if (map === GIFT_RULES.has && !hasItem(player, 'gun')) {
        giveTool(player, 'gun', state.fightTime);
        player.giftWaiting = false;
      }
      if (map === GIFT_RULES.gives && player.state !== 'dead' && layGift(player, (x, z) => this.open(x, z) > FIGHT_RULES.radius))
        this.say('boon');
      player.isPaused = state.pauseLeft > 0;
      if (idle || player.state === 'dead') {
        player.armTime = player.drinkTime = -1;
        return i;
      }
      if (map !== CHEST_RULES.button) player.interactHeld = false;
      else if (pickUpGift(player, true, state.fightTime)) this.say('found', { what: 'gun', boon: true });
      return this.wields(this.drink(i));
    }
    step(input) {
      const state = this.state,
        fighters = state.fighters,
        own = [...input],
        each = action =>
          this.seats.forEach((i, seat) => {
            if (!fighters[i].hasLeft) this.as(i, () => action(seat));
          });
      each(seat => {
        own[seat] = this.hands(input[seat], state.phase !== 'fight');
      });
      super.step(own);
      if (state.phase === 'fight')
        each(seat => {
          if (!this.p.isPaused) this.fires(own[seat]);
        });
    }
    poised(fighter) {
      return !isToolArmBusy(fighter) && super.poised(fighter);
    } // no attack comes out before the arm is free again
    points(i) {
      const [player, foe] = this.state.fighters;
      if (!i.loose) return this.toward(player, foe);
      const to = this.heads(player, foe, i);
      return this.aims(player, foe, to) ? this.toward(player, foe) : to;
    }
    // Whom a shot in this direction hits: him or nobody.
    coned(face = this.p.facing) {
      const [player, boss] = this.state.fighters,
        GUN = TOOL_RULES.gun,
        distance = this.span(),
        radius = this.spec.radius;
      if (boss.state === 'dead' || distance - radius > GUN.far) return [];
      return Math.abs(wrap(this.toward(player, boss) - face)) <= GUN.arc + Math.asin(Math.min(1, radius / Math.max(distance, 0.01)))
        ? [0]
        : [];
    }
    pellets() {
      this.resolve(0, 'shotgun');
    }
    covers(yaw, locked) {
      const player = this.p;
      return (
        hasItem(player, 'gun') &&
        this.loads(player, 'gun') <= 1e-6 &&
        player.state !== 'dead' &&
        this.state.phase === 'fight' &&
        this.coned(this.points({ loose: !locked, yaw })).length > 0
      );
    }
  }
  Object.assign(Armed.prototype, toolActions, potsAndShotgun);
  return Armed;
};
