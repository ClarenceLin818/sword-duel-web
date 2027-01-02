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
    'lifts',
    'downs',
    'away',
    'aims',
    'executes',
    'full',
    'weak',
    'blow',
    'steady',
    'guarding',
    'kneels',
    'strike',
    'start',
    'lands',
    'resolve',
    'drops',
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
        took = () => 'hitIndexTaken' + playerAt(isle.me);
      Object.assign(judge, {
        path: (fighter, x, z) => isle.path(fighter, x, z),
        guide: (fighter, x, z) => isle.goes(fighter, x, z), // for a rider, see mounted.js
        lifts: (fighter, i, idle) => {
          up('lifts', fighter, i, idle);
          if (isPlayer(fighter)) {
            [fighter.safeX, fighter.safeZ] = isle.footing(fighter, fighter.x, fighter.z);
            Object.assign(fighter, { overLedges: true, walkedOff: false, jumpedFromHeight: stand(fighter) });
          }
        },
        downs: fighter => (isPlayer(fighter) && fighter.overLedges ? isle.downs(fighter) : up('downs', fighter)),
        hangs: fighter => isPlayer(fighter) && fighter.overLedges && isle.hangs(fighter),
        keep: (fighter, inside) => isle.keep(fighter, inside),
        liesAt: (fighter, x, z) => stand(fighter, x, z),
        number: () => mobNo + 1,
        // f: whose weapon flies there. It goes by where its owner is, not by the mob they are up against, who may be on another floor
        open: (x, z, fighter) => (fighter ? (isle.passes(x, z, fighter) ? 1 : -1) : isle.open(x, z, isle.state.fighters[mobNo + 1])),
        emit: (kind, by, data) => {
          if (!judge.asleep) isle.tell(mobNo, kind, by, judge.named ? judge.named(data) : data);
        },
        away: (fighter, foe) => up('away', fighter, isle.state.fighters[fighter.lastHitBy] || foe),
        aims: (fighter, foe, yaw) => (!isPlayer(fighter) || far(fighter, foe) < LEVEL_ENGINE_RULES.near) && up('aims', fighter, foe, yaw),
        executes: fighter => up('executes', fighter) && (!!fighter.enemyKind || !!fighter.isBoss || fighter.sureTarget === mobNo + 1),
        // The one somebody parried last gets his block back, not the one he is locked on to.
        prey: fighter => isle.state.fighters[fighter.lastParried],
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
          return god ? { ...harderBlow, damage: 2 * judge.state.fighters[1].maxHealth } : harderBlow;
        }, // what the player's levels change, and God mode on top: enough
        steady: fighter => (isPlayer(fighter) && isle.god && !['stagger', 'dead'].includes(fighter.state)) || up('steady', fighter),
        guarding: fighter => !isle.blasting && !isle.felling && up('guarding', fighter), // nobody blocks a shotgun, or any blow in God mode
        kneels: (fighter, foe, ang) => (isPlayer(fighter) ? isle.kneeler(ang) >= 0 : up('kneels', fighter, foe, ang)),
        // A critical strike goes to whoever kneels in front of the player, and the sure hit after a parry to the one who was parried.
        strike: (fighter, aim, ang) => {
          const what = up('strike', fighter, aim, ang),
            state = isle.state;
          if (isPlayer(fighter))
            isle.bound =
              what === 'critical'
                ? isle.kneeler(aim)
                : what === 'slash1' && state.fightTime < fighter.riposteUntil && isle.stands(fighter.lastParried)
                  ? fighter.lastParried
                  : -1;
          return what;
        },
        start: (fighter, move) => {
          fighter.hitFighters = 0;
          if (!isPlayer(fighter)) return up('start', fighter, move);
          const to = isle.bound > 0 ? isle.bound : mobNo + 1;
          isle.bound = -1;
          fighter.sureTarget = to;
          const judge = isle.judge(to);
          Object.getPrototypeOf(judge).start.call(judge, fighter, move);
        },
        // One swing can hit several, each once.
        lands: fighter => {
          if (!isle.hostile(isle.me, mobNo + 1)) return false;
          const player = isle.p,
            mob = judge.state.fighters[1],
            mine = isPlayer(fighter),
            bit = mine ? 1 << mobNo : 1 << playerAt(isle.me);
          if (
            !mine &&
            (isle.rides(player) || player.state === 'rise' || (player.state === 'held' && (!holds(mob) || player.lastHitBy !== mobNo + 1)))
          )
            return false;
          if (fighter.isBoss) {
            if (!isle.many) return up('lands', fighter) && isle.level(player, mob);
            const field = took(),
              was = fighter.lastHitIndex;
            fighter.lastHitIndex = fighter[field];
            try {
              return up('lands', fighter) && isle.level(player, mob);
            } finally {
              fighter[field] = fighter.lastHitIndex;
              fighter.lastHitIndex = was;
            }
          }
          if (fighter.attackStopped || fighter.hitFighters & bit || (fighter.move === 'critical' && fighter.sureTarget !== mobNo + 1))
            return false;
          const was = fighter.hasHit;
          fighter.hasHit = false;
          try {
            return up('lands', fighter) && isle.level(player, mob);
          } finally {
            fighter.hasHit = was;
          }
        },
        resolve: (i, move) => {
          const player = isle.p,
            mob = judge.state.fighters[1],
            field = i && mob.isBoss && isle.many ? took() : '',
            was = mob.lastHitIndex;
          if (i && WEAPON_STATS[mob.weapon].M[move]?.kind === 'grab' && mob.move !== move) return ''; // he has only two hands
          const god = !!i && isle.god,
            { slideLeft: slide, sinceHit: flash, health, posture } = player;
          const had = mob.health,
            stood = mob.state;
          if (field) mob.lastHitIndex = mob[field];
          judge.state.pauseLeft = 0;
          isle.felling = !i && isle.god;
          let how;
          try {
            how = up('resolve', i, move);
          } finally {
            isle.felling = false;
          }
          const z = god && how === 'hit' ? 0 : judge.state.pauseLeft;
          judge.state.pauseLeft = 0;
          if (god) {
            player.slideLeft = slide;
            if (how === 'hit') {
              player.sinceHit = flash;
              player.health = health;
              player.posture = posture;
              Object.assign(
                isle.events.findLast(event => event.kind === 'hit'),
                { damage: 0, god: true },
              );
            }
          } // seen and heard, and nothing else; a grab still holds them
          if (field && how !== 'grab') mob.lastHitIndex = was;
          if (z > 0) {
            player.pauseLeft = Math.max(player.pauseLeft, z);
            if (!mob.isBoss || isle.crew.length < 2) mob.pauseLeft = Math.max(mob.pauseLeft, z);
          } // against several a giant isn't held up, or a blow by one would throw off another's parry
          if (i) {
            player.lastHitBy = mobNo + 1;
            mob.hitFighters |= 1 << playerAt(isle.me);
            if (how === 'parry') {
              player.lastParried = mobNo + 1;
              mob.lastHitBy = isle.me;
              isle.stung(mobNo, LEVEL_ENGINE_RULES.threat.parry);
            }
            if (how === 'grab') mob.huntedPlayer = isle.me;
          } else {
            player.hitFighters |= 1 << mobNo;
            mob.lastHitBy = isle.me;
            if (how === 'parry') {
              player.lastHitBy = mobNo + 1;
              mob.lastParried = isle.me;
            }
            if (mobNo === TOP && how === 'hit') player.damageToBoss += isle.events.findLast(event => event.kind === 'hit')?.damage || 0;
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
              isle.shares(isle.p, isle.state.fighters[otherNo + 1]) &&
              Object.getPrototypeOf(isle.J[otherNo]).meets.call(isle.J[otherNo], 0, was, now),
          ),
        drops: (fighter, along) => {
          while (
            along > 0.3 &&
            !isle.passes(fighter.flyX + Math.sin(fighter.flyAngle) * along, fighter.flyZ + Math.cos(fighter.flyAngle) * along, fighter)
          )
            along -= 0.2;
          up('drops', fighter, along);
        },
      });
      if (!KINDS[MOBS[mobNo].kind].bot)
        Object.assign(judge, {
          anew: fighter => {
            for (let playerNo = 0; playerNo < 4; playerNo++) fighter['hitIndexTaken' + playerNo] = -1;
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
          const now = isle.state.fightTime;
          if (isle.level(fighter, foe)) return up('decide', fighter, foe);
          fighter.nextLeapAt = Math.min(fighter.nextLeapAt, now + LEVEL_ENGINE_RULES.throws);
          if (now >= fighter.nextLeapAt - 1e-6 && Math.cos(judge.toward(fighter, foe) - fighter.facing) > 0.88)
            judge.string(
              fighter,
              foe,
              lobs.find((id, index) => index === lobs.length - 1 || now >= fighter[waits(id)]),
            );
        };
      }
      Object.defineProperty(judge, 'team', {
        get: () =>
          judge.asleep ? [] : isle.crew.map(i => isle.state.fighters[i]).filter(player => player.onBossIsland === (mobNo === TOP)),
      });
    }
  };
