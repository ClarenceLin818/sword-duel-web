// What can be used in a level with one button: chests, the lever of the shortcut and the portal, and what the prompt says.
import { LEVEL_ENGINE_RULES } from './level-numbers.js';
import { PORTAL_RULES } from '../../rules/run.js';
import { dealLoot, Chest, CHEST_RULES } from '../../rules/chests.js';

export const withFinds = (Base, { BOXES, tier, at, land }) =>
  class extends Base {
    // The chest opens at the press of a button, and a second press picks up what is in it, both asked for by Clarence. Then it is theirs
    // for good. There is one in it for everybody.
    // The chests of this game, with what is in them.
    get stock() {
      const seed = this.opts.seed | 0;
      return this.deal?.seed === seed
        ? this.deal.all
        : (this.deal = { seed, all: dealLoot(seed, BOXES, tier).map((contents, index) => new Chest(BOXES[index], index, contents, tier)) })
            .all;
    }
    // It has reached the player.
    gains(chest) {
      const { what, amount } = chest.empties(this.p, this.state.fightTime);
      this.say('found', { what });
      if (amount) this.say('souls', { amount });
    }
    // Can the player use anything at all now?
    get usable() {
      const player = this.p;
      return player.state !== 'dead' && !this.rides(player) && this.state.phase === 'fight';
    }
    // What the button would do where the player stands: '' for nothing. A level with more to use adds other for where, prompts for what the
    // prompt says and uses for what happens.
    get spot() {
      if (!this.usable) return '';
      const player = this.p,
        up = player.storey || 0,
        near = ({ at: place }, distance) => {
          const [x, z] = at(...place);
          return Math.hypot(player.x - x, player.z - z) <= distance;
        };
      if (this.state.portalTime >= PORTAL_RULES.opens && near(land.PORTAL, PORTAL_RULES.near)) return 'portal';
      for (const chest of this.stock)
        if (chest.waits(player, this.cleared) && up === (chest.spot.up || 0) && near(chest.spot, CHEST_RULES.near)) return chest.id;
      return land.LEVER && !up && this.state.leverTime < 0 && near(land.LEVER, LEVEL_ENGINE_RULES.lever.near) ? 'lever' : this.other;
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
        ? chest.offer(this.state, this.p)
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
        lever = this.state.leverTime,
        chest = this.stock.find(chest => {
          const since = chest.taking(player) - CHEST_RULES.gives;
          return chest.owns(player) && since >= 0 && since < 3.2;
        }),
        portal = this.state.portalTime;
      return chest ? chest.gift(player) : portal >= 0.8 && portal < 3.8 ? 'portal' : lever >= 0 && lever < 3.2 ? 'gates' : this.news;
    }
    get worth() {
      const player = this.p;
      return this.stock.find(chest => chest.taking(player) >= CHEST_RULES.gives && chest.taking(player) < 9)?.worth(player) ?? 0;
    } // the Souls in that chest
    get news() {
      return '';
    }
    // Does the button do something now? Once for each press, however long it is held.
    presses(i) {
      const player = this.p;
      if (i.map !== CHEST_RULES.button) return (player.interactHeld = false);
      return !player.interactHeld && this.offers && player.state === 'free' && (player.interactHeld = true);
    }
    reach(i) {
      const state = this.state,
        what = this.spot,
        chest = this.stock.find(chest => chest.id === what);
      if (!this.presses(i)) return;
      if (chest) {
        if (chest.press(state, this.p)) this.say('open', { chest: chest.n });
      } else if (what === 'lever') {
        state.leverTime = 0;
        this.say('lever');
      } else if (what === 'portal') state.enteredPortal = this.me + 1;
      else this.uses(what);
    }
    lid() {
      for (const chest of this.stock) if (chest.comes(this.state, this.p)) this.gains(chest);
    }
    say(kind, data) {
      this.events.push({ kind, by: this.me, vs: this.me, ...data, tick: this.state.tick });
    }
  };
