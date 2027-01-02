// The healing pots and the shotgun in a boss fight. Everybody has the levels' pots at every try, asked for by Clarence. The shotgun is for
// whoever has accepted the Gods' offer (helping-hand.js). Their rules are the ones of the levels (pots-and-shotgun.js, player-tools.js);
// here is only what a fight against one boss does differently.
import { SHOTGUN, potsAndShotgun } from './pots-and-shotgun.js';
import { BOX } from '../rules/chests.js';
import { ARMS, WEAPON_IDS, RULES } from '../rules/sim.js';
import { has, filled } from '../definitions/items.js';
import { TOOL, toolkit, given, busy, using } from '../rules/player-tools.js';
import { GIFT, PLAIN, lays, picks } from './helping-hand.js';

const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));
// Base: a boss's own rules, a class that extends BossSim. Players are always asked about through as, so the one in question is fighter 0.
export const armed = Base => {
  class Armed extends Base {
    get p() {
      return this.s.f[0];
    }
    judge() {
      return this;
    }
    say(kind, data) {
      this.emit(kind, 0, data);
    }
    begin(weapons) {
      super.begin(weapons);
      for (const id of WEAPON_IDS) ARMS[id].M.shotgun = SHOTGUN;
    }
    place(weapons) {
      super.place(weapons);
      for (const fighter of this.s.f)
        if (!fighter.giant)
          Object.assign(fighter, {
            bag: filled(),
            sip: -1,
            thirst: -9,
            asks: false,
            healed: false,
            ...toolkit(0, ['gun']),
            used: false,
            held_: false,
            ...PLAIN,
          });
    }
    // What the buttons mean for the gift, the pots and the shotgun, before the fight sees them.
    hands(i, idle) {
      const state = this.s,
        player = this.p,
        map = i.map;
      if (map === GIFT.has && !has(player, 'gun')) {
        given(player, 'gun', state.now);
        player.boon = false;
      }
      if (map === GIFT.gives && player.state !== 'dead' && lays(player, (x, z) => this.open(x, z) > RULES.radius)) this.say('boon');
      player.held_ = state.freeze > 0;
      if (idle || player.state === 'dead') {
        player.trig = player.sip = -1;
        return i;
      }
      if (map !== BOX.button) player.used = false;
      else if (picks(player, true, state.now)) this.say('found', { what: 'gun', boon: true });
      return this.wields(this.drink(i));
    }
    step(input) {
      const state = this.s,
        fighters = state.f,
        own = [...input],
        each = action =>
          this.seats.forEach((i, seat) => {
            if (!fighters[i].gone) this.as(i, () => action(seat));
          });
      each(seat => {
        own[seat] = this.hands(input[seat], state.phase !== 'fight');
      });
      super.step(own);
      if (state.phase === 'fight')
        each(seat => {
          if (!this.p.held_) this.fires(own[seat]);
        });
    }
    poised(fighter) {
      return !busy(fighter) && super.poised(fighter);
    } // no attack comes out before the arm is free again
    points(i) {
      const [player, foe] = this.s.f;
      if (!i.loose) return this.toward(player, foe);
      const to = this.heads(player, foe, i);
      return this.aims(player, foe, to) ? this.toward(player, foe) : to;
    }
    // Whom a shot in this direction hits: him or nobody.
    coned(face = this.p.face) {
      const [player, boss] = this.s.f,
        GUN = TOOL.gun,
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
        has(player, 'gun') &&
        this.loads(player, 'gun') <= 1e-6 &&
        player.state !== 'dead' &&
        this.s.phase === 'fight' &&
        this.coned(this.points({ loose: !locked, yaw })).length > 0
      );
    }
  }
  Object.assign(Armed.prototype, using, potsAndShotgun);
  return Armed;
};
