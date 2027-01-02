// The link between an enemy and the level he stands in. Every enemy brings the Sim of his practice fight along (his judge), which knows one
// player on a round, flat floor. bind puts other methods in place of some of his, so that he asks the level about the ground, the players
// and everybody else. This is the only file of the engine that reaches into an enemy, and REPLACED is the whole list of what it takes over.
// Whoever renames or removes one of these methods in sim.js, boss.js or an enemy has to change it here too: otherwise the enemy goes on
// without the level, and nothing else notices. test/enemy-link.test.mjs fails then. It also fails when an enemy gets a method of his own
// that would never run in a level.
import { LEVEL_ENGINE_RULES } from './level-numbers.js';
import { FIGHT_RULES, WEAPON_STATS, COMBO_ATTACKS } from '../../rules/sim.js';
import { far, holds } from './level-distances.js';
import { damageWithLevels } from '../../definitions/souls-levels.js';

const BASICS = COMBO_ATTACKS.slice(0, 3);

// instead: only the level's answer counts, and the enemy's own method never runs there.
// around: the enemy's own method still runs, and the level does something before it, after it, or for the player only.
// some: only whoever has such a method himself gets the level's, see bind. lobbers: the same, for those who throw at somebody out of reach.
export const REPLACED = {
  instead: ['path', 'guide', 'hangs', 'keep', 'liesAt', 'number', 'open', 'emit', 'prey', 'meets', 'team'],
  around: [
    'lifts', 'downs', 'away', 'aims', 'executes', 'full', 'weak', 'blow', 'steady', 'guarding', 'kneels', 'strike', 'start', 'lands',
    'resolve', 'drops',
  ],
  giants: ['anew', 'rests'], // around, for everybody who doesn't fight with buttons
  some: ['floor', 'stops'], // instead
  lobbers: ['decide'], // around
};

export const withLink = (Base, { playerAt, stand, TOP, KINDS, MOBS, ground, clear, kindOf }) =>
  class extends Base {
    // Makes a mob's own Sim ask here about everything that is different on the island.
    bind(judge, mobNo) {
      const isle = this,
        own = Object.getPrototypeOf(judge),
        isPlayer = fighter => fighter === isle.p,
        up = (name, ...args) => own[name].apply(judge, args),
        took = () => 'took' + playerAt(isle.me);
      Object.assign(judge, {
        path: (fighter, x, z) => isle.path(fighter, x, z),
        guide: (fighter, x, z) => isle.goes(fighter, x, z), // for a rider, see mounted.js
        lifts: (fighter, i, idle) => {
          up('lifts', fighter, i, idle);
          if (isPlayer(fighter)) {
            [fighter.sx, fighter.sz] = isle.footing(fighter, fighter.x, fighter.z);
            Object.assign(fighter, { aloft: true, off: false, base: stand(fighter) });
          }
        },
        downs: fighter => (isPlayer(fighter) && fighter.aloft ? isle.downs(fighter) : up('downs', fighter)),
        hangs: fighter => isPlayer(fighter) && fighter.aloft && isle.hangs(fighter),
        keep: (fighter, inside) => isle.keep(fighter, inside),
        liesAt: (fighter, x, z) => stand(fighter, x, z),
        number: () => mobNo + 1,
        // f: whose weapon flies there. It goes by where its owner is, not by the mob they are up against, who may be on another floor
        open: (x, z, fighter) => (fighter ? (isle.passes(x, z, fighter) ? 1 : -1) : isle.open(x, z, isle.s.f[mobNo + 1])),
        emit: (kind, by, data) => {
          if (!judge.asleep) isle.tell(mobNo, kind, by, judge.named ? judge.named(data) : data);
        },
        away: (fighter, foe) => up('away', fighter, isle.s.f[fighter.hitBy] || foe),
        aims: (fighter, foe, yaw) => (!isPlayer(fighter) || far(fighter, foe) < LEVEL_ENGINE_RULES.near) && up('aims', fighter, foe, yaw),
        executes: fighter => up('executes', fighter) && (!!fighter.mob || !!fighter.giant || fighter.mark === mobNo + 1),
        // The one somebody parried last gets his block back, not the one he is locked on to.
        prey: fighter => isle.s.f[fighter.prey],
        full: fighter => (isPlayer(fighter) ? isle.full(fighter) : up('full', fighter)),
        weak: fighter => (isPlayer(fighter) ? fighter.health < (isle.most(fighter) * FIGHT_RULES.hurtBelow) / 100 : up('weak', fighter)),
        blow: (fighter, move) => {
          const blow = up('blow', fighter, move),
            god = isle.god,
            rank = isle.rank(mobNo);
          if (!isPlayer(fighter))
            return god
              ? { ...blow, damage: 0, posture: 0 }
              : rank.damage > 1
                ? { ...blow, damage: Math.round(blow.damage * rank.damage) }
                : blow;
          const harderBlow = damageWithLevels(
            fighter,
            rank.dent && BASICS.includes(move) ? { ...blow, posture: Math.min(blow.posture, rank.dent) } : blow,
            move,
          );
          return god ? { ...harderBlow, damage: 2 * judge.s.f[1].most } : harderBlow;
        }, // what the player's levels change, and God mode on top: enough
        steady: fighter => (isPlayer(fighter) && isle.god && !['stagger', 'dead'].includes(fighter.state)) || up('steady', fighter),
        guarding: fighter => !isle.blasting && !isle.felling && up('guarding', fighter), // nobody blocks a shotgun, or any blow in God mode
        kneels: (fighter, foe, ang) => (isPlayer(fighter) ? isle.kneeler(ang) >= 0 : up('kneels', fighter, foe, ang)),
        // A critical strike goes to whoever kneels in front of the player, and the sure hit after a parry to the one who was parried.
        strike: (fighter, aim, ang) => {
          const what = up('strike', fighter, aim, ang),
            state = isle.s;
          if (isPlayer(fighter))
            isle.bound =
              what === 'critical'
                ? isle.kneeler(aim)
                : what === 'slash1' && state.now < fighter.riposteTill && isle.stands(fighter.prey)
                  ? fighter.prey
                  : -1;
          return what;
        },
        start: (fighter, move) => {
          fighter.struck = 0;
          if (!isPlayer(fighter)) return up('start', fighter, move);
          const to = isle.bound > 0 ? isle.bound : mobNo + 1;
          isle.bound = -1;
          fighter.mark = to;
          const judge = isle.judge(to);
          Object.getPrototypeOf(judge).start.call(judge, fighter, move);
        },
        // One swing can hit several, each once.
        lands: fighter => {
          if (!isle.hostile(isle.me, mobNo + 1)) return false;
          const player = isle.p,
            mob = judge.s.f[1],
            mine = isPlayer(fighter),
            bit = mine ? 1 << mobNo : 1 << playerAt(isle.me);
          if (
            !mine &&
            (isle.rides(player) || player.state === 'rise' || (player.state === 'held' && (!holds(mob) || player.hitBy !== mobNo + 1)))
          )
            return false;
          if (fighter.giant) {
            if (!isle.many) return up('lands', fighter) && isle.level(player, mob);
            const field = took(),
              was = fighter.hitN;
            fighter.hitN = fighter[field];
            try {
              return up('lands', fighter) && isle.level(player, mob);
            } finally {
              fighter[field] = fighter.hitN;
              fighter.hitN = was;
            }
          }
          if (fighter.stopped || fighter.struck & bit || (fighter.move === 'critical' && fighter.mark !== mobNo + 1)) return false;
          const was = fighter.landed;
          fighter.landed = false;
          try {
            return up('lands', fighter) && isle.level(player, mob);
          } finally {
            fighter.landed = was;
          }
        },
        resolve: (i, move) => {
          const player = isle.p,
            mob = judge.s.f[1],
            field = i && mob.giant && isle.many ? took() : '',
            was = mob.hitN;
          if (i && WEAPON_STATS[mob.w].M[move]?.kind === 'grab' && mob.move !== move) return ''; // he has only two hands
          const god = !!i && isle.god,
            { slide, flash, health, posture } = player;
          const had = mob.health,
            stood = mob.state;
          if (field) mob.hitN = mob[field];
          judge.s.freeze = 0;
          isle.felling = !i && isle.god;
          let how;
          try {
            how = up('resolve', i, move);
          } finally {
            isle.felling = false;
          }
          const z = god && how === 'hit' ? 0 : judge.s.freeze;
          judge.s.freeze = 0;
          if (god) {
            player.slide = slide;
            if (how === 'hit') {
              player.flash = flash;
              player.health = health;
              player.posture = posture;
              Object.assign(
                isle.events.findLast(event => event.kind === 'hit'),
                { damage: 0, god: true },
              );
            }
          } // seen and heard, and nothing else; a grab still holds them
          if (field && how !== 'grab') mob.hitN = was;
          if (z > 0) {
            player.pause = Math.max(player.pause, z);
            if (!mob.giant || isle.crew.length < 2) mob.pause = Math.max(mob.pause, z);
          } // against several a giant isn't held up, or a blow by one would throw off another's parry
          if (i) {
            player.hitBy = mobNo + 1;
            mob.struck |= 1 << playerAt(isle.me);
            if (how === 'parry') {
              player.prey = mobNo + 1;
              mob.hitBy = isle.me;
              isle.stung(mobNo, LEVEL_ENGINE_RULES.threat.parry);
            }
            if (how === 'grab') mob.hunts = isle.me;
          } else {
            player.struck |= 1 << mobNo;
            mob.hitBy = isle.me;
            if (how === 'parry') {
              player.hitBy = mobNo + 1;
              mob.prey = isle.me;
            }
            if (mobNo === TOP && how === 'hit') player.dealt += isle.events.findLast(event => event.kind === 'hit')?.damage || 0;
            if (isle.after(mobNo + 1)) isle.pressed(mobNo, how, (had - mob.health) / isle.most(mob), stood);
            else {
              isle.wake(mobNo);
              isle.pressed(mobNo, how, (had - mob.health) / isle.most(mob), stood);
            }
            if (mob.state === 'dead') isle.beaten(mobNo);
          }
          return how;
        },
        meets: (i, was, now) =>
          i === 0 &&
          isle.close.some(
            otherNo =>
              isle.stands(otherNo + 1) &&
              isle.hostile(isle.me, otherNo + 1) &&
              isle.shares(isle.p, isle.s.f[otherNo + 1]) &&
              Object.getPrototypeOf(isle.J[otherNo]).meets.call(isle.J[otherNo], 0, was, now),
          ),
        drops: (fighter, along) => {
          while (
            along > 0.3 &&
            !isle.passes(fighter.flyX + Math.sin(fighter.flyA) * along, fighter.flyZ + Math.cos(fighter.flyA) * along, fighter)
          )
            along -= 0.2;
          up('drops', fighter, along);
        },
      });
      if (!KINDS[MOBS[mobNo].kind].bot)
        Object.assign(judge, {
          anew: fighter => {
            for (let playerNo = 0; playerNo < 4; playerNo++) fighter['took' + playerNo] = -1;
            up('anew', fighter);
          },
          rests: (fighter, extra) => {
            up('rests', fighter, extra);
            isle.pick(mobNo);
          },
        });
      if (judge.floor) judge.floor = (x, z) => ground(x, z);
      if (judge.stops) judge.stops = (start, end) => !clear([start.x, start.y, start.z], [end.x, end.y, end.z], isle.shut);
      // Somebody whom his blows can't reach, because one of the two stands on a ledge, gets something thrown at them from any distance.
      // kit.lobs: which strings do that, the first one he may do now; the last one is always ready.
      if (kindOf(mobNo).throws) {
        const lobs = judge.kit.lobs || ['throw'],
          strings = judge.kit.strings,
          waits = id => strings.find(string => string.id === id).wait;
        judge.decide = (fighter, foe) => {
          const now = isle.s.now;
          if (isle.level(fighter, foe)) return up('decide', fighter, foe);
          fighter.leapAt = Math.min(fighter.leapAt, now + LEVEL_ENGINE_RULES.throws);
          if (now >= fighter.leapAt - 1e-6 && Math.cos(judge.toward(fighter, foe) - fighter.face) > 0.88)
            judge.string(
              fighter,
              foe,
              lobs.find((id, index) => index === lobs.length - 1 || now >= fighter[waits(id)]),
            );
        };
      }
      Object.defineProperty(judge, 'team', {
        get: () => (judge.asleep ? [] : isle.crew.map(i => isle.s.f[i]).filter(player => player.top === (mobNo === TOP))),
      });
    }
  };
