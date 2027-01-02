// The fight for the throne of Kingsbell: those of the friends who want it fight each other in the middle of the king's hall until one is
// left. When it begins and what follows is in kingdom.js.
// The rules are a free-for-all's, see brawl.js. Everyone has their player number here, while in the level they have the one of their place
// in its list, so who is up against whom is put into the one before each step and back into the other after it.
import { isToolArmBusy } from '../../../rules/player-tools.js';
import { Sim, FIGHT_RULES } from '../../../rules/sim.js';
import { BrawlSim } from '../../../rules/brawl.js';
import { LEVEL_ENGINE_RULES } from '../../../engines/level-rules.js';
import { damageWithLevels } from '../../../definitions/souls-levels.js';
import { FINAL_FIGHT_RING, toWorld } from './throne.js';

const [FAR] = toWorld(FINAL_FIGHT_RING.to),
  [NEAR] = toWorld(FINAL_FIGHT_RING.from),
  WHO = ['lockedOnTo', 'sureTarget', 'lastParried', 'lastHitBy'];
// Nobody gets out of the ring, and nothing stands in it. The weapons they throw stay in it too.
const inside = {
  open: (x, z) => Math.min(x - FAR, NEAR - x, FINAL_FIGHT_RING.wide - Math.abs(z)),
  keep: (fighter, room = 0) => {
    fighter.x = Math.min(NEAR - room, Math.max(FAR + room, fighter.x));
    fighter.z = Math.min(FINAL_FIGHT_RING.wide - room, Math.max(-FINAL_FIGHT_RING.wide + room, fighter.z));
    if (fighter.lastX !== undefined) {
      fighter.lastX = fighter.x;
      fighter.lastZ = fighter.z;
    }
  },
};
// What somebody's levels give them counts here as well.
const levelled = road => ({
  full: fighter => road.full(fighter),
  weak: fighter => fighter.health < (road.most(fighter) * FIGHT_RULES.hurtBelow) / 100,
  blow(fighter, move) {
    return damageWithLevels(fighter, Object.getPrototypeOf(this).blow.call(this, fighter, move), move);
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
    return this.road.state.fighters.indexOf(foe);
  }
  finish() {} // the level decides what happens then
  guarding(fighter) {
    return !this.blasting && super.guarding(fighter);
  } // nobody blocks a shotgun
  poised(fighter) {
    return !isToolArmBusy(fighter) && super.poised(fighter);
  }
  // Secondary weapons count too, but no healing pots. The shotgun is the level's own (player-tools.js, and blast in level-rules.js); here
  // is what happens to somebody it hits. a, b: their places in the level's list.
  shot(attacker, target) {
    const road = this.road,
      i = road.playerAt(attacker),
      player = road.playerAt(target),
      quick = road.state.fighters[target];
    this.events = [];
    this.blasting = true;
    try {
      this.duel(i, player, () => this.resolve(0, 'shotgun'));
    } finally {
      this.blasting = false;
    }
    if (quick.state !== 'dead') quick.slideLeft = LEVEL_ENGINE_RULES.gun.throws;
    quick.lastHitBy = attacker;
    this.tells();
  }
  tells() {
    const road = this.road;
    for (const event of this.events)
      road.events.push({ ...event, by: road.seat(event.by), vs: road.seat(event.vs ?? event.by), tick: road.state.tick });
  }
  // One step for these players. idle: they stand ready, and it hasn't begun.
  run(all, on, idle) {
    const input = [...all],
      road = this.road,
      state = road.state,
      fighters = road.seats.map(i => state.fighters[i]),
      other = seat => on.find(index => index !== seat && fighters[index].state !== 'dead') ?? on.find(index => index !== seat) ?? seat;
    this.on = on;
    if (!idle)
      for (const seat of on) {
        const fighter = fighters[seat];
        fighter.isPaused = fighter.pauseLeft > 0;
        if (fighter.state !== 'dead') input[seat] = road.as(road.seat(seat), () => road.wields(input[seat]));
      }
    for (const seat of on)
      for (const width of WHO) {
        const player = road.playerAt(fighters[seat][width]);
        fighters[seat][width] =
          player >= 0 && on.includes(player) && player !== seat
            ? player
            : width === 'lockedOnTo' || width === 'sureTarget'
              ? other(seat)
              : -1;
      }
    this.state = { ...state, fighters: fighters, pauseLeft: 0, phase: idle ? 'count' : 'fight' };
    this.events = [];
    this.step(input.map(i => (i.loose ? i : { ...i, foe: road.playerAt(i.foe) })));
    state.fightTime = this.state.fightTime;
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
    Object.assign(this.state, {
      fighters: [firstNo, secondNo],
      fightTime: state.fightTime,
      tick: state.tick,
      phase: state.phase,
      pauseLeft: 0,
    });
    return this;
  }
}
