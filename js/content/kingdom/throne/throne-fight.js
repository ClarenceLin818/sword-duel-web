// The fight for the throne of Kingsbell: those of the friends who want it fight each other in the middle of the king's hall until one is
// left. When it begins and what follows is in kingdom.js.
// The rules are a free-for-all's, see brawl.js. Everyone has their player number here, while in the level they have the one of their place
// in its list, so who is up against whom is put into the one before each step and back into the other after it.
import { busy } from '../../../rules/player-tools.js';
import { Sim, RULES } from '../../../rules/sim.js';
import { BrawlSim } from '../../../rules/brawl.js';
import { ISLAND } from '../../../engines/level-rules.js';
import { harder } from '../../../definitions/souls-levels.js';
import { RING, place } from './throne.js';

const [FAR] = place(RING.to),
  [NEAR] = place(RING.from),
  WHO = ['foe', 'mark', 'prey', 'hitBy'];
// Nobody gets out of the ring, and nothing stands in it. The weapons they throw stay in it too.
const inside = {
  open: (x, z) => Math.min(x - FAR, NEAR - x, RING.wide - Math.abs(z)),
  keep: (fighter, room = 0) => {
    fighter.x = Math.min(NEAR - room, Math.max(FAR + room, fighter.x));
    fighter.z = Math.min(RING.wide - room, Math.max(-RING.wide + room, fighter.z));
    if (fighter.lx !== undefined) {
      fighter.lx = fighter.x;
      fighter.lz = fighter.z;
    }
  },
};
// What somebody's levels give them counts here as well.
const levelled = road => ({
  full: fighter => road.full(fighter),
  weak: fighter => fighter.health < (road.most(fighter) * RULES.hurtBelow) / 100,
  blow(fighter, move) {
    return harder(fighter, Object.getPrototypeOf(this).blow.call(this, fighter, move), move);
  },
});

export class ThroneFight extends BrawlSim {
  constructor(road) {
    super({ sides: road.seats.map((unused, seat) => seat) });
    this.road = road;
    this.on = [];
    Object.assign(this, inside, levelled(road));
  }
  get everyone() {
    return this.on ?? [];
  } // the numbers of those who fight, also of those who have fallen
  number(foe) {
    return this.road.s.f.indexOf(foe);
  }
  finish() {} // the level decides what happens then
  guarding(fighter) {
    return !this.blasting && super.guarding(fighter);
  } // nobody blocks a shotgun
  poised(fighter) {
    return !busy(fighter) && super.poised(fighter);
  }
  // Secondary weapons count too, but no healing pots. The shotgun is the level's own (player-tools.js, and blast in level-rules.js); here
  // is what happens to somebody it hits. a, b: their places in the level's list.
  shot(attacker, target) {
    const road = this.road,
      i = road.playerAt(attacker),
      player = road.playerAt(target),
      quick = road.s.f[target];
    this.events = [];
    this.blasting = true;
    try {
      this.duel(i, player, () => this.resolve(0, 'shotgun'));
    } finally {
      this.blasting = false;
    }
    if (quick.state !== 'dead') quick.slide = ISLAND.gun.throws;
    quick.hitBy = attacker;
    this.tells();
  }
  tells() {
    const road = this.road;
    for (const event of this.events)
      road.events.push({ ...event, by: road.seat(event.by), vs: road.seat(event.vs ?? event.by), tick: road.s.tick });
  }
  // One step for these players. idle: they stand ready, and it hasn't begun.
  run(all, on, idle) {
    const input = [...all],
      road = this.road,
      state = road.s,
      fighters = road.seats.map(i => state.f[i]),
      other = seat => on.find(index => index !== seat && fighters[index].state !== 'dead') ?? on.find(index => index !== seat) ?? seat;
    this.on = on;
    if (!idle)
      for (const seat of on) {
        const fighter = fighters[seat];
        fighter.held_ = fighter.pause > 0;
        if (fighter.state !== 'dead') input[seat] = road.as(road.seat(seat), () => road.wields(input[seat]));
      }
    for (const seat of on)
      for (const width of WHO) {
        const player = road.playerAt(fighters[seat][width]);
        fighters[seat][width] =
          player >= 0 && on.includes(player) && player !== seat ? player : width === 'foe' || width === 'mark' ? other(seat) : -1;
      }
    this.s = { ...state, f: fighters, freeze: 0, phase: idle ? 'count' : 'fight' };
    this.events = [];
    this.step(input.map(i => (i.loose ? i : { ...i, foe: road.playerAt(i.foe) })));
    state.now = this.s.now;
    for (const seat of on)
      for (const width of WHO) if (fighters[seat][width] >= 0) fighters[seat][width] = road.seat(fighters[seat][width]);
    this.tells();
    if (!idle) for (const seat of on) if (fighters[seat].state !== 'dead') road.as(road.seat(seat), () => road.fires(input[seat]));
  }
}
// Any two of them as in a duel, for what the screen asks: would this attack reach, who is on their knees, and so on.
export class ThronePair extends Sim {
  constructor(road) {
    super({ practice: true });
    Object.assign(this, inside, levelled(road));
  }
  of(state, firstNo, secondNo) {
    Object.assign(this.s, { f: [firstNo, secondNo], now: state.now, tick: state.tick, phase: state.phase, freeze: 0 });
    return this;
  }
}
