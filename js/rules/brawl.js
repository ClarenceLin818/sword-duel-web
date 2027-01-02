// Fights between more than two players: free-for-all, or two teams. Everything that isn't here works as in a duel (sim.js).
// The duel's rules know one fighter and one enemy. duel(i, j, fn) runs fn with the state cut down to those two, so that any
// two of them fight by the same rules as in a duel. Inside it they are numbers 0 and 1; outside, everyone has their player number.
import { Sim, FIGHT_RULES, STEP_SECONDS, ARENA_FLOORS, WEAPON_IDS, NO_INPUT, newFighter, postponeMarks } from './sim.js';

// players; metres between team mates at the start; metres a second at which team mates who stand in the same place are eased apart
export const BRAWL_RULES = { most: 4, apart: 2.5, ease: 3 };
export const BRAWL_MODES = ['ffa', 'team'];
// Colours by player, see ENEMY_LOOKS in view.js. Side one of a team fight wears warm ones, side two cool ones.
const WARM = [0, 4, 5],
  COOL = [1, 6, 7];

const tidy = x => Math.round(x * 1e6) / 1e6;

export class BrawlSim extends Sim {
  // opts.sides: the side of every player. In a free-for-all each has their own, [0,1,2,3]. In a team fight they are 0 and 1.
  constructor(opts = {}) {
    const sides = opts.sides || [0, 1, 2];
    super({ ...opts, sides, team: !!opts.team, brawl: true });
  }
  get sides() {
    return this.opts.sides;
  }
  get everyone() {
    return this.sides.map((_, i) => i);
  }
  side(i) {
    return this.sides[i];
  } // also while only two of them are looked at, see duel
  look(i) {
    return this.opts.team ? [WARM, COOL][this.sides[i]][this.sides.slice(0, i).filter(state => state === this.sides[i]).length] : i;
  }
  begin(weapons, map) {
    super.begin(weapons, map);
    const state = this.s;
    state.wins = Array(this.opts.team ? 2 : this.sides.length).fill(0);
    state.again = this.none();
    state.f = this.lineup(weapons);
  }
  // Free-for-all: evenly round a circle, looking at its middle. Teams: two rows facing each other.
  lineup(weapons) {
    const state = this.s,
      count = this.sides.length,
      radius = ARENA_FLOORS[state.map].spawn,
      old = state.f,
      fighters = this.everyone.map(i => {
        const fighter = newFighter(0, WEAPON_IDS[(weapons[i] || 0) % WEAPON_IDS.length], state.map),
          mates = this.everyone.filter(other => this.sides[other] === this.sides[i]);
        fighter.side = this.sides[i];
        if (this.opts.team) {
          const dir = this.sides[i] ? 1 : -1;
          fighter.x = dir * radius;
          fighter.z = (mates.indexOf(i) - (mates.length - 1) / 2) * BRAWL_RULES.apart;
          fighter.face = (-dir * Math.PI) / 2;
        } else {
          const angle = (i * 2 * Math.PI) / count - Math.PI / 2;
          fighter.x = tidy(radius * Math.sin(angle));
          fighter.z = tidy(radius * Math.cos(angle));
          fighter.face = Math.atan2(-fighter.x, -fighter.z);
        }
        // foe: whom this fighter is locked on to or aims at. mark: whom an attack that can't miss goes for. prey: whom they parried last.
        // from: who hit them last, for the slide. struck: whom this swing has hit, a bit for each.
        return Object.assign(fighter, { pause: 0, foe: -1, mark: -1, prey: -1, hitBy: -1, struck: 0, gone: !!old[i]?.gone });
      });
    fighters.forEach((fighter, i) => {
      const all = this.everyone.filter(other => this.sides[other] !== this.sides[i] && !fighters[other].gone);
      fighter.foe = fighter.mark =
        (this.opts.team
          ? this.closest(fighters, fighter, all)
          : [...Array(count).keys()]
              .map(step => (i + (count === 4 ? [2, 1, 3, 0] : [1, 2, 0, 3])[step]) % count)
              .find(other => all.includes(other))) ?? (i + 1) % count;
      if (fighter.gone) this.remove(fighter);
    });
    return fighters;
  }
  closest(fighters, fighter, list) {
    let best,
      least = Infinity;
    for (const other of list) {
      const distance = Math.hypot(fighters[other].x - fighter.x, fighters[other].z - fighter.z);
      if (distance < least - 1e-9) {
        least = distance;
        best = other;
      }
    }
    return best;
  }

  // ---------- two at a time ----------
  get F() {
    return this.all || this.s.f;
  }
  duel(i, other, fn) {
    const state = this.s,
      fighters = this.F,
      was = [state.f, state.freeze, this.all, this.who, this.other];
    this.all = fighters;
    this.who = i;
    this.other = other;
    state.f = [fighters[i], fighters[other]];
    state.freeze = 0;
    try {
      return fn();
    } finally {
      const z = state.freeze;
      if (z > 0) for (const fighter of state.f) fighter.pause = Math.max(fighter.pause, z);
      [state.f, state.freeze, this.all, this.who, this.other] = was;
    }
  }
  as(i, fn) {
    return this.duel(i, this.F[i].mark, fn);
  } // fighter i and whoever they are up against
  // vs: the other one of the two an event is about
  emit(kind, by, data) {
    if (this.all) {
      data = { ...data, vs: by ? this.who : this.other };
      by = by ? this.other : this.who;
    }
    super.emit(kind, by, data);
  }
  facing(i) {
    return this.F[i].foe;
  }
  dist(i = 0) {
    const fighters = this.F,
      first = this.all ? fighters[this.who] : fighters[i],
      second = this.all ? fighters[this.other] : fighters[first.foe];
    return Math.hypot(first.x - second.x, first.z - second.z);
  }
  still(i) {
    return this.F[i].pause > 0;
  }
  none() {
    return this.sides.map(() => false);
  }
  agreed(again) {
    return !this.settled() && again.every((x, i) => x || this.F[i].gone);
  }
  standing(other) {
    return this.F[other].state !== 'dead';
  }
  rivals(i) {
    return this.everyone.filter(other => this.hostile(i, other) && this.standing(other));
  }
  quarry(i) {
    return this.rivals(i).filter(other => !this.immune(this.F[other]));
  }
  // Whom fighter i can be locked on to. Whoever is down can watch anyone still standing.
  targets(i) {
    return this.standing(i) ? this.rivals(i) : this.everyone.filter(other => other !== i && this.standing(other));
  }
  away(fighter, foe) {
    return super.away(fighter, this.F[fighter.hitBy] ?? foe);
  }

  // Whom everyone is up against now. Locked on, that is the player's choice, or the nearest once it has fallen. With a free camera it
  // is the nearest enemy an attack would turn to, or else the one closest to where the camera looks.
  choose(i, input) {
    const fighters = this.F,
      fighter = fighters[i],
      can = this.targets(i);
    if (can.length) {
      if (input.loose) {
        let best = Infinity;
        for (const other of can) {
          const target = fighters[other],
            distance = Math.hypot(target.x - fighter.x, target.z - fighter.z),
            to = this.heads(fighter, target, input),
            angle = Math.abs(Math.atan2(Math.sin(this.toward(fighter, target) - to), Math.cos(this.toward(fighter, target) - to))),
            value = this.duel(i, other, () => this.aims(fighter, target, to)) ? distance : 100 + angle;
          if (value < best) {
            best = value;
            fighter.foe = other;
          }
        }
      } else if (can.includes(input.foe)) fighter.foe = input.foe;
      else if (!can.includes(fighter.foe)) fighter.foe = this.closest(fighters, fighter, can);
    }
    if (fighter.state === 'attack' && fighter.homing) return; // it goes on to whom it was meant for
    const by = fighter.state === 'stagger' ? this.finisher(i) : -1;
    fighter.mark = by < 0 ? fighter.foe : by;
  }
  finisher(other) {
    return this.F.findIndex(fighter => super.executes(fighter) && fighter.mark === other);
  } // who is landing a critical strike on j, or -1
  executes(fighter) {
    return super.executes(fighter) && (!this.all || this.F[fighter.mark] === this.s.f[fighter === this.s.f[0] ? 1 : 0]);
  }

  // ---------- parry, critical strike, one swing at several ----------
  waive(fighter) {
    if (this.s.now >= fighter.riposteTill) return;
    fighter.riposteTill = -9;
    const prey = this.prey(fighter);
    if (prey) prey.guardLock = -9;
  }
  prey(fighter) {
    return this.F[fighter.prey];
  }
  // The one in front of them if they kneel or show their back, or else any other enemy who does, in reach and to the same side. One
  // critical strike for each time someone kneels.
  kneeler(fighter, angle) {
    const me = this.F.indexOf(fighter);
    return [fighter.foe, ...this.rivals(me)].find(
      other =>
        this.sides[other] !== this.sides[me] &&
        this.finisher(other) < 0 &&
        this.duel(me, other, () => super.kneels(fighter, this.F[other], angle)),
    );
  }
  kneels(fighter, foe, angle) {
    return this.kneeler(fighter, angle) !== undefined;
  }
  victim(fighter, angle) {
    return this.kneeler(fighter, angle) ?? -1;
  }
  strike(fighter, aim, angle) {
    const what = super.strike(fighter, aim, angle);
    this.bound = what === 'critical' ? this.kneeler(fighter, aim) : -1;
    return what;
  }
  start(fighter, move) {
    const me = this.F.indexOf(fighter),
      prey =
        move === 'slash1' && this.s.now < fighter.riposteTill && this.F[fighter.prey] && this.standing(fighter.prey) ? fighter.prey : -1,
      to = move === 'critical' ? this.bound : prey >= 0 ? prey : this.other;
    if (prey < 0) fighter.riposteTill = -9; // the one they parried is down already
    this.duel(me, to, () => {
      super.start(fighter, move);
      fighter.mark = to;
      fighter.struck = 0;
      if (this.F[to].backed) this.F[to].mark = me;
    });
  }
  lands(fighter) {
    if (fighter.stopped || (fighter.struck >> this.other) & 1 || (fighter.move === 'critical' && fighter.mark !== this.other)) return false;
    const was = fighter.landed;
    fighter.landed = false;
    try {
      return super.lands(fighter);
    } finally {
      fighter.landed = was;
    }
  }
  // Always asked for as the attacker, number 0 of the two.
  resolve(i, move) {
    const [fighter, foe] = this.s.f,
      me = this.who,
      him = this.other,
      how = super.resolve(i, move);
    fighter.struck |= 1 << him;
    foe.hitBy = me;
    if (how === 'parry') {
      fighter.hitBy = him;
      foe.prey = me;
    }
    return how;
  }
  meets(i, was, now) {
    return this.rivals(i).some(other => this.duel(i, other, () => super.meets(0, was, now)));
  }

  // ---------- one step ----------
  // A null in place of someone's buttons takes them out for good.
  tick(all) {
    super.tick(
      all.map((x, i) => {
        if (x === null) this.quit(i);
        return x ?? NO_INPUT;
      }),
    );
    const state = this.s,
      left = this.settled();
    if (left && state.phase !== 'over') {
      state.phase = 'over';
      state.t = 0;
      state.last = left.side;
      state.again = this.none();
      this.emit('over', state.last);
    }
  }
  // Is only one side left in the game? Then { side }.
  settled() {
    const on = [...new Set(this.everyone.filter(i => !this.F[i].gone).map(i => this.sides[i]))];
    return on.length < 2 && { side: on[0] ?? -1 };
  }
  quit(i) {
    const fighter = this.F[i];
    if (!fighter.gone) {
      fighter.gone = true;
      this.remove(fighter);
    }
  }
  remove(fighter) {
    fighter.health = 0;
    fighter.pause = 0;
    this.set(fighter, 'dead', { block: false });
    fighter.armed = true;
    fighter.flyFor = fighter.restAt = -1;
    fighter.air = -1;
    fighter.vx = fighter.vz = 0;
    fighter.slide = 0;
  }
  step(input) {
    const state = this.s,
      fighters = state.f,
      idle = state.phase !== 'fight',
      on = this.everyone.filter(i => !fighters[i].gone),
      busy = on.filter(i => !(fighters[i].pause > 0)),
      held = on.filter(i => fighters[i].pause > 0);
    for (const fighter of fighters) fighter.flash += STEP_SECONDS;
    state.now += STEP_SECONDS;
    for (const i of held) {
      const fighter = fighters[i];
      fighter.pause -= STEP_SECONDS;
      postponeMarks(fighter);
    }
    for (const i of on) this.choose(i, input[i]);
    for (const i of on) this.as(i, () => this.buttons(fighters[i], input[i], idle));
    for (const i of busy) this.as(i, () => this.advance(fighters[i], fighters[fighters[i].mark], input[i], idle));
    this.crowd(on, held);
    // Every blade is checked before any result is applied, so two hits in the same step trade.
    if (!idle) {
      const due = [];
      for (const i of busy)
        for (const other of this.rivals(i)) if (this.duel(i, other, () => this.lands(fighters[i]))) due.push([i, other, fighters[i].move]);
      for (const [i, other, move] of due) if (this.standing(other)) this.duel(i, other, () => this.resolve(0, move));
      for (const i of busy) this.as(i, () => this.missed(fighters[i], 0));
    }
    for (const i of on) this.fly(i);
    if (!idle) this.finish();
  }
  // Enemies block each other's way. Team mates are eased apart, and a dash, roll or jump goes past them.
  crowd(on, held) {
    const fighters = this.s.f,
      past = fighter => fighter.air >= 0 || fighter.state === 'dash' || fighter.state === 'roll';
    for (const i of on)
      for (const other of on) {
        if (other <= i || (held.includes(i) && held.includes(other))) continue;
        const first = fighters[i],
          second = fighters[other];
        if (this.sides[i] !== this.sides[other]) {
          this.duel(i, other, () => this.separate());
          continue;
        }
        if (!this.standing(i) || !this.standing(other) || past(first) || past(second)) continue;
        const distance = Math.hypot(second.x - first.x, second.z - first.z),
          over = Math.min(2 * FIGHT_RULES.radius - distance, BRAWL_RULES.ease * STEP_SECONDS);
        if (over <= 0) continue;
        const ux = distance > 0.001 ? (second.x - first.x) / distance : 0,
          uz = distance > 0.001 ? (second.z - first.z) / distance : 1,
          share = this.yields(first, second, 0.5);
        first.x -= ux * over * share;
        first.z -= uz * over * share;
        second.x += ux * over * (1 - share);
        second.z += uz * over * (1 - share);
      }
    for (const i of on) this.keep(fighters[i], 0);
  }
  finish() {
    const state = this.s,
      up = this.everyone.filter(i => this.standing(i)),
      sides = new Set(up.map(i => this.sides[i]));
    if (sides.size > 1) return;
    state.winner = up.length ? this.sides[up[0]] : -1;
    state.last = state.winner;
    if (state.winner >= 0) state.wins[state.winner]++; // if the last of all fall together the round is played again
    state.phase = 'end';
    state.t = 0;
    this.emit('ko', up[0] ?? -1, { side: state.winner });
  }
}
