// The boss fight: one player, or up to four friends, against a boss. This file knows none of them: each has a file of his own with his
// numbers, his kit and a class that extends BossSim
// (big-toast.js is the plainest one; the list of all bosses is in bosses.js). The players keep every rule of a duel; the boss, always
// fighter 1, has his own. The other players are fighters 2, 3 and 4. He decides for himself from a seed kept in the state, so a fight still
// plays back exactly from the player's buttons.
import { ENEMY_NUMBERS, SHOCK, damageFactorFor } from '../definitions/numbers.js';
import {
  Sim,
  WEAPON_STATS,
  currentAttackSpeed,
  FIGHT_RULES,
  STEP_SECONDS,
  SPECIAL,
  IMPACT,
  DODGE_MOVES,
  RIPOSTE,
  WEAPON_IDS,
  NO_INPUT,
  newFighter,
  postponeMarks,
  heightOf,
} from '../rules/sim.js';
import { drillCalled } from '../rules/drills.js';
import { markAttackType, typesByMove, checkZoneIsVisible } from '../definitions/attack-types.js';
import { withGrabs } from '../rules/grabs.js';
import { valueAlong, distanceGone } from '../definitions/large-body.js';
import { KITS_BY_WEAPON } from '../definitions/registry.js';
import { weaponWeightOf } from '../definitions/weapon-classes.js';

// What every boss has unless his own file says otherwise. What is his alone isn't here: name, map (the arena), ignite (how long his rage at
// half health takes) and what his entry in numbers.js says, see bossSpec.
export const BOSS_DEFAULTS = {
  start: [-9, 7], // he and the player start this far along x from the middle
  // Against more than one: size (from numbers.js) is his health and posture against one, two, three and four, apart how far from each other
  // they start. How he picks whom to go for: He picks before every string:
  // near and hurt make the closer one and the one who hurt him most since the last pick likelier, again what is left after two strings at
  // the same one. Never a fourth.
  pair: { apart: 3, near: 1.5, hurt: 1.5, again: 0.35, most: 3, spin: 2 },
  radius: 1.1, // his body on the floor
  kneel: 3.0,
  critical: 2.4, // how long a posture break lasts, and until when a critical strike can start
  struck: 1.5, // how long a critical strike takes
  turn: 2.4,
  aim: 2.9,
  walk: 2.6,
  accel: 8, // radians a second while walking and while winding up; metres a second
  hot: 0.5, // from this share of his health on he is furious and red: shorter breaks, longer combos
  haste: 1.25, // his attacks run this much faster from then on, asked for by Clarence
  keep: [3.2, 1.4],
  // he walks up to within the first distance and steps back under the second; a string goes on while the player is within follow. He steps
  // back in most of his blows, so between them he comes in again
  follow: 6.2,
  step: 4, // the player's first attack after a parry can cover this much, because big weapons reach so far
  // how long the strings that wait on a field can't be used after the start of a round, see postponeMarks in numbers.js. Everybody has
  // nextSpinAt
  firsts: { nextSpinAt: 0 },
  nag: 0.2, // how much every hit he takes shortens his rest between two strings, see pause in numbers.js
  front: 0.95, // half the width of the strip that he covers in front of him
  backs: 2.9,
  // the furthest he steps back from someone too close, and how much further than drawn he steps to someone far, so that his weapon meets
  // them
  stretch: 0.8,
  body: [0.3, 1.45, 0.32], // the player as an upright capsule: from, to, radius
  // The shockwave of his rage, asked for by Clarence: it throws everybody back and hurts them. It leaves him at the burst of his ignite
  // clip, runs outwards at speed metres a second as far as reach, and is deep metres thick.
  // push: how fast it throws someone back, in metres a second, which FIGHT_RULES.accel brakes: 13 is about 3.5 m. stun: how long they reel,
  // and
  // until when they can't block. color: of the wave, for the view.
  shock: { reach: 9, speed: 16, deep: 0.9, ...SHOCK, push: 13, stun: [0.7, 0.55], color: '#ff8a2a' },
};

// The start of a spec for a boss or anybody built like one: everything of BOSS_DEFAULTS (or of from), with that one's own numbers.
// export const
// TROLL={ ...built('troll'), name:'Troll', ... }
// Of his numbers: parried is the posture he loses when an attack of his is parried, see parries in numbers.js. pause: how long he rests
// between two strings, before and after half health. first: how long before his first one.
// waits: seconds from one string that waits on this to the next, before and after half health. firsts: none of them sooner than this in a
// fight.
export const bossSpec = (id, from = BOSS_DEFAULTS) => {
  const { blows, souls, shock, size = [[ENEMY_NUMBERS[id].health, ENEMY_NUMBERS[id].posture]], ...own } = ENEMY_NUMBERS[id];
  return { ...from, ...own, health: size[0][0], posture: size[0][1], pair: { ...from.pair, size } };
};

// Everything the rules need to know about each boss, by the name of his weapon. What is in a kit: see registerKit.
export const kitOf = fighter => KITS_BY_WEAPON[fighter.weapon];
// How fast his clock runs during an attack. Every time in his moves is at speed 1.
export const attackPace = fighter =>
  fighter.isBoss && fighter.enraged && fighter.state === 'attack' && !kitOf(fighter).steady?.includes(fighter.move)
    ? kitOf(fighter).spec.haste
    : fighter.isBoss
      ? 1
      : currentAttackSpeed(fighter);
// Which fighter a player is: the boss stands between the host and the others.
export const fighterIndexOf = playerNo => (playerNo ? playerNo + 1 : 0);
// The shockwave can't be blocked or parried, like every attack that flashes red, and his weapon does flash before it. It has a name of its
// own because it is no move: he does it while he is in the state ignite.
export const SHOCKWAVE = 'shockwave';
const WAVE = markAttackType({ parry: 'parryL', heavy: true, near: 0 }, SHOCKWAVE, 'shockwave');
// How far it has come at this time in his rage, in metres, or -1 when it isn't there.
export const shockwaveDistance = (fighter, time = fighter.stateTime) => {
  const kit = kitOf(fighter),
    shock = kit.spec.shock,
    since = time - kit.clips.ignite.burst,
    way = kit.spec.radius + since * shock.speed;
  return fighter.state === 'ignite' && since >= -1e-6 && way <= shock.reach + shock.deep ? way : -1;
};

// His weapon's red flash before it, 0 to 1, as long before as with a player's red attack.
export const shockwaveFlash = (fighter, clock = fighter.stateTime) => {
  const { before, rise, hold, time } = SPECIAL.unparryable.flash,
    since = fighter.state === 'ignite' ? clock - kitOf(fighter).clips.ignite.burst + before : -1;
  return since < 0 || since >= time ? 0 : Math.min(1, since / rise, (time - since) / (time - hold));
};

// How far a leap at somebody so far away goes: so far that he stands LANDS in front of them, or that what comes down with him, leap[2] in
// front of him, comes down on them.
const LANDS = 1.7,
  leaps = (move, span) => Math.max(move.leap[0], Math.min(move.leap[1], span - (move.leap[2] ?? LANDS)));
const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));

// spec: his numbers. M, clips, pose, sticks: his moves and where his weapon is. thick: the radius of its head. arms: its name.
// strings: what he can do, as strings of moves. near and far: the distances between the two middles he starts it from. w: how likely it is,
// hot: the same after half health. wait: the field that says when he may do it again, see postponeMarks in his numbers; any name will do,
// and one
// number instead of two counts for both phases. holds: see postponeMarks below. spin is his answer to someone behind him.
// own: what else his state holds and what it is at first: numbers, or lists of numbers, which are never changed but replaced, because
// copies of the state share them. The numbers are checked online by themselves, a list needs a check.
// wakes: in a level, how many seconds after he has noticed somebody he may do what waits on these fields, and fresh: what is set back then.
// attacks: of which type each of his moves is, see attack-types.js. red: which of them flash red, where the type doesn't say. body: in
// which of them he hits with his whole body: those always flash red. enlist makes the list unparryable of all that do.
// grabs, holds: his grabs and what he does to somebody he has caught, see grabs.js. wards: how he blocks or parries, see boss-blocking.js.
// music: his piece in music.js.
// Optional. parts: more of his weapon that hits, such as the edge of an axe: a function of a pose that gives [from, to, radius] for each.
// clips2: clips that take the place of the others once he is furious. states: other states a player can be in. blows: how far each move
// reaches, for a boss who steps so that the head of his weapon meets the player.
// erupts: the campfires of his arena burst into flames with his rage. steady: moves that never run faster. Those leave no trail in the air,
// except streaks. numbers: more fields of his state to check online. sounds: more sounds for a move, as [name, seconds into it], and one
// for his rage. mute: moves without the common sound of a swing, because their own sounds say it all. solo: from when to when in a move its
// own sound is the only one: no common swing or hit.
export const registerKit = kit => {
  KITS_BY_WEAPON[kit.arms] = kit;
  kit.paths = {};
  if (kit.grabs) kit.own = { caughtDistance: 1, ...kit.own };
  if (kit.wards) {
    const { first } = kit.spec.wards;
    kit.own = { nextGuardAt: first, ...kit.own };
    kit.wakes = { ...kit.wakes, nextGuardAt: first };
  }
  kit.numbers = [
    ...new Set([
      ...(kit.numbers || []),
      ...Object.keys(kit.own || {}).filter(name => !Array.isArray(kit.own[name])),
      ...Object.keys(kit.spec.firsts || {}),
    ]),
  ];
  const type = typesByMove(kit.attacks),
    red = kit.red?.split(' ') || [],
    body = kit.body?.split(' ') || [];
  for (const name of [...red, ...body]) if (!kit.M[name]) throw new Error(`${kit.id}: ${name} is no move of his`);
  for (const name of [...Object.keys(kit.M), ...Object.keys(type)])
    if (!type[name] || !kit.M[name]) throw new Error(`${kit.id}: ${name} is ${kit.M[name] ? 'of no type of attack' : 'no move of his'}`);
  for (const [name, move] of Object.entries(kit.M))
    checkZoneIsVisible(kit.id, name, type[name], move, { red: red.includes(name), body: body.includes(name) });
  WEAPON_STATS[kit.arms] = {
    id: kit.arms,
    type: 'boss',
    speed: 1,
    parried: kit.spec.parried,
    M: Object.fromEntries(
      Object.entries(kit.M).map(([name, move]) => {
        const hit = move.hits[0];
        return [
          name,
          markAttackType(
            {
              clip: name,
              speed: 1,
              hit: hit.at,
              end: move.hits.at(-1).end,
              chain: move.chain ?? null,
              guard: move.total,
              total: move.total,
              next: null,
              damage: hit.damage,
              posture: hit.posture,
              reach: 5,
              near: 0,
              travel: 5,
              parry: hit.side,
              heavy: hit.heavy,
              arc: [-1, 1],
              root: [[0, 0]],
              ...(move.alarm != null && { alarm: move.alarm }),
              ...(move.long && { long: true }),
              ...(move.shares && weaponWeightOf(kit.variant) && { weight: weaponWeightOf(kit.variant) }),
            },
            name,
            type[name],
            { red: red.includes(name), body: body.includes(name) },
          ),
        ];
      }),
    ),
  };
  kit.unparryable = Object.keys(kit.M).filter(name => WEAPON_STATS[kit.arms].M[name].red);
  return kit;
};

// What begins in a level when a mob, who has this kit, notices somebody.
export const startAttackTimers = (kit, mob, now) => {
  const fields = kit.wakes;
  for (const field in fields) mob[field] = now + fields[field];
  return Object.assign(mob, kit.fresh);
};

// What hits in this blow, in this pose, is what one sees of his weapon and nothing else: the plan "Fair hits for every attack", approved by
// Clarence, 31 Dec 2026. A list of [from, to, radius at the end, radius before it], as seen from him.
// The check for it is tools/floor.mjs. What is no weapon has a rule of its own: shocks along the ground, whole bodies and grabs.
export const weaponSegments = (kit, pose, hit) => {
  const sticks = kit.sticks(pose);
  return [
    ...(hit.by === 'both' ? ['r', 'l'] : [hit.by]).filter(hand => sticks[hand]).map(hand => [...sticks[hand], kit.thick, 0.1]),
    ...(kit.parts?.(pose) || []),
  ];
};

// Where his weapons are during every hit, worked out once: for each half tick, [fist, head] per weapon, before he is moved and turned.
const path = (kit, move) =>
  (kit.paths[move] ??= (drawn =>
    drawn.hits.map(hit => {
      const rows = [];
      for (let time = hit.at; time <= hit.end + STEP_SECONDS; time += STEP_SECONDS)
        rows.push(weaponSegments(kit, kit.pose(drawn, time), hit));
      return rows;
    }))(kit.M[move]));
// The shortest distance between a stick and an upright line from low to high at (x, z), as [distance, how far along the stick].
export function distanceToUpright([from, to, thick, shaft = thick], x, z, low, high) {
  let best = 9,
    at = 0;
  for (let i = 0; i <= 8; i++) {
    const share = i / 8,
      nearX = from[0] + (to[0] - from[0]) * share,
      nearY = from[1] + (to[1] - from[1]) * share,
      nearZ = from[2] + (to[2] - from[2]) * share,
      gapY = nearY < low ? low - nearY : nearY > high ? nearY - high : 0,
      distance = Math.sqrt((nearX - x) ** 2 + gapY * gapY + (nearZ - z) ** 2) - (share > 0.8 ? thick : shaft);
    if (distance < best) {
      best = distance;
      at = share;
    }
  }
  return [best, at];
}

class Boss extends Sim {
  get kit() {
    throw new Error('a boss without a kit');
  } // his own class brings it
  get spec() {
    return this.kit.spec;
  }
  get edge() {
    return this.spec.radius - FIGHT_RULES.radius;
  } // how much further out his body starts than a fighter's
  // opts.seed: any whole number. The same seed and buttons give the same fight. opts.players: how many, up to 4.
  // opts.pair is short for two, and is on whenever there is more than one.
  // opts.god: God mode, for a player who fights him alone. No blow costs them health or posture, moves them or stops what they are doing,
  // and any one of their own beats him. It can change at any time.
  // opts.only: the attack he repeats, by its id in drills.js, or '' for all of them. For a player who fights him alone, and it can change
  // at any time too.
  constructor(opts = {}) {
    const players = opts.players || (opts.pair ? 2 : 1);
    super({ practice: true, seed: 1, ...opts, players, pair: players > 1, boss: true });
  }
  // Player 0 is the host. A null in place of someone's buttons takes them out of the fight for good.
  tick(first, second) {
    const all = Array.isArray(first) ? [...first] : [first, second];
    while (all.length < 2) all.push(NO_INPUT);
    if (this.god && this.state.phase === 'fight') this.helped = true;
    super.tick(
      all.map((x, index) => {
        if (x === null) this.quit(fighterIndexOf(index));
        return x ?? NO_INPUT;
      }),
    );
  }
  get god() {
    return !!this.opts.god && !this.opts.pair;
  }
  get only() {
    return this.opts.pair ? null : drillCalled(this.kit, this.opts.only);
  }
  begin(weapons) {
    this.helped = false;
    super.begin([weapons[0], 0], this.spec.map);
    this.place(weapons);
  }
  round(input) {
    const gone = this.state.fighters.map(fighter => !!fighter.hasLeft);
    super.round([input[0], { ...input[1], weapon: 0 }]);
    this.place(input.map(i => i.weapon));
    gone.forEach((hasLeft, i) => {
      if (hasLeft) this.quit(i);
    });
  }
  place(weapons) {
    const [you, boss] = this.state.fighters,
      extra = this.state.tick,
      count = this.opts.players,
      [health, posture] = this.spec.pair.size[count - 1];
    you.x = this.spec.start[0];
    you.facing = Math.PI / 2;
    if (count > 1) {
      this.state.wantsRematch = this.none();
      for (let index = 0; index < count; index++) {
        const player = index
          ? (this.state.fighters[fighterIndexOf(index)] = newFighter(
              0,
              WEAPON_IDS[(weapons[index] || 0) % WEAPON_IDS.length],
              this.spec.map,
            ))
          : you;
        player.x = this.spec.start[0];
        player.z = (index - (count - 1) / 2) * this.spec.pair.apart;
        Object.assign(player, { pauseLeft: 0, hitIndexTaken: -1, damageToBoss: 0, hasLeft: false });
      }
    }
    Object.assign(boss, {
      weapon: this.kit.arms,
      x: this.spec.start[1],
      facing: -Math.PI / 2,
      health,
      maxHealth: health,
      maxPosture: posture,
      target: 0,
      pickRepeats: 0,
      isBoss: true,
      enraged: false,
      seed: ((this.opts.seed | 0) + Math.imul(extra, 7919)) | 0,
      lastHitIndex: -1,
      nextMoves: '',
      restLeft: this.spec.first,
      stepMoved: 0,
      stepScale: 1,
      lastString: '',
      strideLength: 0,
      orbitAngle: 0,
      ...this.spec.firsts,
      ...this.kit.own,
    });
    if (count > 1) this.pick(boss);
  }
  get goal() {
    return 1;
  } // one win ends it
  full(fighter) {
    return fighter.isBoss ? fighter.maxPosture : FIGHT_RULES.posture;
  }
  // Three questions that many attacks ask. slips: is this player in the part of a dash or roll where nothing hits them? passes: has his
  // clock just gone past this time? aside: how far ahead of a point somebody is, seen along this direction, and how far to its right.
  slips(player) {
    const safe = DODGE_MOVES[player.state]?.safe;
    return !!safe && player.stateTime >= safe[0] - 1e-6 && player.stateTime <= safe[1] + 1e-6;
  }
  passes(fighter, time, quick) {
    return fighter.stateTime >= time - 1e-6 && fighter.stateTime - STEP_SECONDS * quick < time - 1e-6;
  }
  aside(player, x, z, face) {
    const sin = Math.sin(face),
      cos = Math.cos(face),
      offX = player.x - x,
      offZ = player.z - z;
    return [offX * sin + offZ * cos, offZ * sin - offX * cos];
  }
  // Is somebody within these lengths ahead of him and to either side? For grabs.
  within(fighter, player, [long, wide], least = 0) {
    const [ahead, right] = this.aside(player, fighter.x, fighter.z, fighter.facing);
    return ahead > least && ahead <= long && Math.abs(right) <= wide;
  }
  // Has one of his spots on the floor just been struck with this player on it? f.strikeSpots holds [number, x, z] one after the other, when
  // says
  // at which second of the attack that number comes down.
  // After one has hit, those already on their way spare that player: there would be no time left to get out of them.
  spotted(fighter, player, ring, when) {
    for (let index = 0; index < fighter.strikeSpots.length; index += 3) {
      const i = fighter.strikeSpots[index],
        since = fighter.stateTime - when(i);
      if (
        i > fighter.lastHitIndex &&
        since >= -1e-6 &&
        since <= 0.08 + 1e-6 &&
        Math.hypot(player.x - fighter.strikeSpots[index + 1], player.z - fighter.strikeSpots[index + 2]) <= ring
      ) {
        fighter.lastHitIndex = fighter.strikeSpots.at(-3);
        return true;
      }
    }
    return false;
  }
  // Puts whoever he holds this far in front of him.
  brings(player, fighter, ahead) {
    player.x = fighter.x + Math.sin(fighter.facing) * ahead;
    player.z = fighter.z + Math.cos(fighter.facing) * ahead;
    player.velocityX = player.velocityZ = 0;
  }
  get harm() {
    return this.opts.pair ? damageFactorFor(Math.max(1, this.team.filter(player => !player.hasLeft).length)) : 1;
  } // how much harder he strikes, by how many are in the fight
  blow(fighter, move) {
    if (fighter.isBoss && move === SHOCKWAVE) {
      const { damage, posture } = this.spec.shock;
      return {
        ...WAVE,
        damage: this.god ? 0 : Math.round(damage * this.harm),
        posture: this.god ? 0 : posture,
        reach: this.spec.shock.reach,
      };
    }
    if (!fighter.isBoss) return super.blow(fighter, move);
    const hit = this.kit.M[move].hits[Math.max(0, fighter.lastHitIndex)];
    return {
      ...WEAPON_STATS[this.kit.arms].M[move],
      ...hit,
      damage: Math.round((hit.damage ?? WEAPON_STATS[this.kit.arms].M[move].damage) * this.harm),
      near: 0,
      parry: this.kit.M[move].hits[Math.max(0, fighter.lastHitIndex)].side,
      ...(this.god ? { damage: 0, posture: 0 } : {}),
    };
  }
  wide(foe) {
    return foe.isBoss ? this.spec.radius : super.wide(foe);
  }
  kneelTill() {
    return this.spec.critical;
  }
  // The step brings the player to him from wherever his stick was parried.
  riposte(fighter, foe) {
    return Math.min(this.spec.step, Math.max(0, this.dist() + foe.slideLeft - RIPOSTE.reach[fighter.weapon] + RIPOSTE.spare));
  }
  // Distances count to the outside of his body, so that every reach in the weapon numbers still holds.
  span(i = 0) {
    const player = this.state.fighters[i],
      boss = this.state.fighters[1];
    return Math.hypot(player.x - boss.x, player.z - boss.z);
  }
  dist(i = 0) {
    return this.span(i) - this.edge;
  }
  random(fighter) {
    fighter.seed = (fighter.seed + 0x6d2b79f5) | 0;
    let bits = Math.imul(fighter.seed ^ (fighter.seed >>> 15), 1 | fighter.seed);
    bits = (bits + Math.imul(bits ^ (bits >>> 7), 61 | bits)) ^ bits;
    return ((bits ^ (bits >>> 14)) >>> 0) / 4294967296;
  }

  // ---------- the player's side ----------
  steady(fighter) {
    return fighter.isBoss
      ? fighter.state !== 'stagger' && fighter.state !== 'dead'
      : (this.god && fighter.state !== 'stagger' && fighter.state !== 'dead') || super.steady(fighter);
  } // hits don't stop him, nor a player in God mode
  covered() {
    return false;
  } // whether what he is doing now protects his back, see withMobFighting in mob-abilities.js
  guarding(fighter) {
    return !fighter.isBoss && super.guarding(fighter);
  }
  exposed(foe) {
    return !foe.isBoss && super.exposed(foe);
  } // a boss has no weak back
  aims(fighter, foe, yaw) {
    const offset = this.toward(fighter, foe) - yaw,
      front = Math.cos(offset);
    return (
      front >= Math.cos(FIGHT_RULES.aimArc) || (front > 0 && Math.abs(Math.sin(offset)) * this.span() <= FIGHT_RULES.aimLine + this.edge)
    );
  }
  touches(fighter, foe, move) {
    if (this.dist() > move.reach || fighter.stateTime > move.end + 1e-6) return false;
    const x = foe.x - fighter.x,
      z = foe.z - fighter.z,
      sin = Math.sin(fighter.facing),
      cos = Math.cos(fighter.facing),
      left = x * cos - z * sin,
      ahead = x * sin + z * cos;
    if (!move.turns && ahead > 0 && Math.abs(left) <= this.spec.radius) return fighter.stateTime >= (move.ahead ?? move.hit) - 1e-6;
    const row =
      fighter.stateTime >= move.hit - 1e-6 &&
      move.blade?.[Math.min(move.blade.length - 1, Math.round((fighter.stateTime - move.hit) / STEP_SECONDS))];
    if (!row) return false;
    for (let index = 0; index < row.length; index += 4) {
      const tailX = row[index] / 100,
        tailZ = row[index + 1] / 100,
        alongX = row[index + 2] / 100 - tailX,
        alongZ = row[index + 3] / 100 - tailZ,
        share = Math.max(0, Math.min(1, ((left - tailX) * alongX + (ahead - tailZ) * alongZ) / (alongX * alongX + alongZ * alongZ || 1)));
      if (Math.hypot(left - tailX - alongX * share, ahead - tailZ - alongZ * share) <= this.spec.radius) return true;
    }
    return false;
  }
  dodged(fighter, move) {
    return fighter.isBoss ? super.dodged(fighter, move) : false;
  } // he never dodges
  missed(fighter, i) {
    if (!fighter.isBoss) super.missed(fighter, i);
  }
  fetch(fighter) {
    if (!fighter.isBoss) super.fetch(fighter);
  }
  apart() {
    if (this.kit.holds && this.state.fighters[0].state === 'held') {
      this.keep(this.state.fighters[0], 0);
      this.keep(this.state.fighters[1], this.edge);
      return;
    } // his hands say where they are
    const [player, boss] = this.state.fighters,
      need = FIGHT_RULES.radius + this.spec.radius,
      distance = this.span() || 0.001;
    // A roll goes between his legs. Whoever ends up inside him is eased out instead of thrown out.
    if (distance < need && boss.state !== 'dead' && !this.yields(player, boss, 1)) {
      const alongX = (player.x - boss.x) / distance,
        alongZ = (player.z - boss.z) / distance;
      boss.x -= alongX * (need - distance);
      boss.z -= alongZ * (need - distance);
    } // someone he can't touch stays where they are
    else if (distance < need && player.state !== 'dead' && boss.state !== 'dead' && player.state !== 'roll') {
      const alongX = (player.x - boss.x) / distance,
        alongZ = (player.z - boss.z) / distance,
        eased = Math.min(need - distance, Math.max(8 * STEP_SECONDS, need - distance < 0.25 ? need - distance : 0));
      player.x += alongX * eased;
      player.z += alongZ * eased;
      this.keep(player, 0);
      const over = need - this.span();
      if (over > 0.01 && need - distance < 0.25) {
        boss.x -= alongX * over;
        boss.z -= alongZ * over;
      }
    }
    this.keep(player, 0);
    this.keep(boss, this.edge);
  }
  resolve(i, move) {
    if (i === 1) {
      const player = this.state.fighters[0],
        { slideLeft: slide, sinceHit: flash } = player,
        { pauseLeft: freeze } = this.state,
        firm = this.steady(player),
        how = super.resolve(1, move);
      if (move === SHOCKWAVE && how === 'hit' && !firm) this.repels(player);
      if (!this.god) return how;
      player.slideLeft = slide;
      if (how === 'hit') {
        player.sinceHit = flash;
        this.state.pauseLeft = freeze;
        this.events.at(-1).god = true;
      }
      return how;
    } // God mode: it is seen and heard, and nothing else
    const state = this.state,
      fighter = state.fighters[0],
      foe = state.fighters[1],
      blow = this.blow(fighter, move),
      far = move === 'throw',
      jump = move === 'jumpAttack' && IMPACT.jumpAttack,
      sure = move === 'critical',
      dist = this.dist(),
      was = foe.state;
    if (!far) fighter.hasHit = true;
    const damage = this.god ? foe.health : blow.damage,
      cost = blow.posture,
      before = foe.posture;
    foe.health = this.opts.endless ? foe.health : Math.max(0, foe.health - damage);
    foe.sinceHit = 0;
    state.pauseLeft = Math.max(
      state.pauseLeft,
      sure ? IMPACT.critical.pause : jump ? jump.pause[fighter.weapon] : this.weight(fighter, blow),
    );
    if (blow.special) fighter.velocityX = fighter.velocityZ = 0;
    if (!sure && foe.state !== 'stagger' && foe.health > 0) {
      foe.postureHitAt = state.fightTime;
      foe.posture = Math.min(
        this.unbroken(foe) ? Math.max(before, foe.maxPosture - 1) : foe.maxPosture,
        before + cost * FIGHT_RULES.hitCost,
      );
    }
    if (this.opts.pair) fighter.damageToBoss += damage;
    const broke = foe.posture >= foe.maxPosture && foe.state !== 'stagger' && foe.health > 0;
    this.emit('hit', 1, {
      move,
      damage,
      heavy: blow.heavy,
      dist,
      was,
      steady: false,
      posture: foe.posture - before,
      broke,
      ...(sure && foe.struckFromBehind && { back: true }),
    });
    if (foe.state === 'free') foe.restLeft -= this.spec.nag;
    const spoilt = this.spoilt(foe, was, damage, broke);
    if (foe.health <= 0) {
      foe.slideLeft = 0;
      foe.velocityX = foe.velocityZ = 0;
      this.set(foe, 'dead', { blockHeld: false });
    } else if (sure) {
      if (!foe.struckFromBehind) foe.posture = 0;
      this.set(foe, 'hit', { hitDuration: this.spec.struck, hitClip: 'struck' });
    } else if (spoilt) {
      this.emit('spoilt', 1, { move: foe.move });
      this.breaks(1);
    } else if (broke) this.breaks(1);
    return this.infects(0, move, 'hit');
  }
  unharmed(i) {
    return i === 0 && this.god;
  }
  gives(fighter, move) {
    return super.gives(fighter, move) || (fighter.isBoss && this.kit.M[move]?.gives);
  } // for one blow of a string, or for all of it
  // The shockwave throws a player back, away from him. Their speed does the rest, so walls and ledges stop them as always.
  repels(player) {
    const shock = this.spec.shock,
      angle = this.toward(this.state.fighters[1], player);
    player.slideLeft = 0;
    player.velocityX = Math.sin(angle) * shock.push;
    player.velocityZ = Math.cos(angle) * shock.push;
    if (player.state === 'hit') [player.hitDuration, player.hitGuardAfter] = shock.stun;
  }
  spoilt() {
    return false;
  } // whether this hit breaks what he is doing
  unbroken(fighter) {
    return fighter.state === 'ignite';
  } // whether his posture can't break now: the bar stops just short of full. Nothing stops his rage, or the shockwave would never come
  paces(fighter, distance) {
    return distance > this.spec.keep[0]
      ? this.spec.walk * (fighter.enraged ? 1.25 : 1)
      : distance < this.spec.keep[1] && fighter.restLeft > 0.3
        ? -1
        : 0;
  } // how fast he walks up to someone d metres away, or back
  during() {} // more to do at every step of an attack
  special() {
    return false;
  } // whether he starts something of his own instead of a string
  breaks(i) {
    super.breaks(i);
    if (i) {
      const boss = this.state.fighters[1];
      boss.slideLeft = 0;
      boss.velocityX = boss.velocityZ = 0;
      boss.nextMoves = '';
    }
  }

  // ---------- more than one player ----------
  // Most rules know one player and one opponent. as(i, fn) runs fn with the state cut down to this player and him, so each player
  // fights him by the same rules as alone. A pause holds only the player concerned: he and the friend go on, or a blow by one would throw
  // off the other's parry.
  get seats() {
    return Array.from({ length: this.opts.players }, (_, index) => fighterIndexOf(index));
  }
  get team() {
    return (this.all || this.state.fighters).filter(fighter => !fighter.isBoss);
  }
  as(i, action) {
    const state = this.state,
      fighters = state.fighters,
      player = fighters[i];
    if (!this.opts.pair || i === 1 || this.all) return action();
    const boss = fighters[1],
      was = boss.lastHitIndex;
    this.all = fighters;
    this.who = i;
    state.fighters = [player, boss];
    state.pauseLeft = player.pauseLeft;
    boss.lastHitIndex = player.hitIndexTaken;
    try {
      return action();
    } finally {
      player.pauseLeft = state.pauseLeft;
      player.hitIndexTaken = boss.lastHitIndex;
      boss.lastHitIndex = was;
      state.pauseLeft = 0;
      state.fighters = fighters;
      this.all = null;
    }
  }
  // by 0 means the player in question. who: the player on the other side of a hit on him, so that two at once count as two.
  ails() {
    if (this.state.phase !== 'fight') return;
    for (const i of this.seats) if (!this.state.fighters[i].hasLeft) this.as(i, () => this.sickens(0));
    this.sickens(1);
  }
  emit(kind, by, data) {
    if (this.all) {
      if (by === 0) by = this.who;
      if (by !== 1 || ['hit', 'break', 'block', 'parry'].includes(kind)) data = { ...data, who: this.who };
    }
    super.emit(kind, by, data);
  }
  owner(i) {
    return i === 1 ? -1 : i && i - 1;
  }
  look(i) {
    return i === 1 ? 7 : i && i - 1;
  } // his own place needs a figure too, which is never seen
  none() {
    return Array(Math.max(2, this.opts.players)).fill(false);
  }
  agreed(again) {
    return this.opts.pair ? again.every((x, index) => x || this.state.fighters[fighterIndexOf(index)].hasLeft) : super.agreed(again);
  }
  still(i) {
    return this.opts.pair ? i !== 1 && this.state.fighters[i].pauseLeft > 0 : super.still(i);
  }
  kneels(fighter, foe, ang) {
    return !this.team.some(player => player !== fighter && this.executes(player)) && super.kneels(fighter, foe, ang);
  } // one critical strike for each time he kneels
  // Whom he goes for next.
  pick(boss) {
    const pair = this.spec.pair,
      fighters = this.all || this.state.fighters,
      up = this.seats.filter(i => fighters[i].state !== 'dead'),
      far = i => Math.hypot(fighters[i].x - boss.x, fighters[i].z - boss.z);
    let to = up[0] ?? boss.target;
    if (up.length > 1) {
      const weights = up.map(i => {
        const rest = up.filter(other => other !== i);
        return (
          (rest.every(other => far(i) < far(other)) ? pair.near : 1) *
          (rest.every(other => fighters[i].damageToBoss > fighters[other].damageToBoss) ? pair.hurt : 1) *
          (i !== boss.target || boss.pickRepeats < 2 ? 1 : boss.pickRepeats < pair.most ? pair.again : 0)
        );
      });
      let draw = this.random(boss) * weights.reduce((sum, x) => sum + x, 0);
      to = up.find((_, index) => (draw -= weights[index]) < 0) ?? up.at(-1);
    }
    boss.pickRepeats = to === boss.target ? boss.pickRepeats + 1 : 1;
    boss.target = to;
    for (const i of this.seats) fighters[i].damageToBoss = 0;
  }
  // Takes a player out of the fight for good. He goes down to what he has against those who are left, with the same share of it.
  quit(i) {
    const state = this.state,
      player = state.fighters[i],
      boss = state.fighters[1];
    if (!this.opts.pair || i === 1 || player.hasLeft) return;
    player.hasLeft = true;
    player.health = 0;
    player.pauseLeft = 0;
    this.set(player, 'dead', { blockHeld: false });
    player.armed = true;
    player.flyTime = player.restAt = -1;
    player.airTime = -1;
    const left = this.seats.filter(other => !state.fighters[other].hasLeft).length;
    if (!left) return;
    const [most, brim] = this.spec.pair.size[left - 1];
    boss.health = Math.ceil((boss.health / boss.maxHealth) * most);
    boss.posture *= brim / boss.maxPosture;
    boss.maxHealth = most;
    boss.maxPosture = brim;
    if (boss.target === i) this.pick(boss);
  }
  step(input) {
    if (!this.opts.pair) return super.step(input);
    const state = this.state,
      fighters = state.fighters,
      idle = state.phase !== 'fight',
      boss = fighters[1],
      each = action => {
        this.seats.forEach((i, index) => {
          if (!fighters[i].hasLeft) this.as(i, () => action(fighters[i], input[index]));
        });
      };
    for (const each of fighters) each.sinceHit += STEP_SECONDS;
    state.fightTime += STEP_SECONDS;
    for (const i of this.seats) if (fighters[i].pauseLeft > 0) postponeMarks(fighters[i]);
    each((player, pressed) => this.buttons(player, pressed, idle));
    each((player, pressed) => {
      if (state.pauseLeft > 0) state.pauseLeft = Math.max(0, state.pauseLeft - STEP_SECONDS);
      else this.advance(player, boss, pressed, idle);
    });
    if (fighters[boss.target].state === 'dead' && this.team.some(player => player.state !== 'dead')) {
      boss.nextMoves = '';
      if (boss.state === 'free') this.pick(boss);
    }
    this.as(boss.target, () => this.giant(boss, fighters[boss.target], idle));
    this.separate();
    if (state.phase === 'fight') {
      const due = [];
      each(player => {
        const mine = this.lands(player) && player.move,
          his = this.lands(boss) && this.deals(boss);
        due.push([mine, his]);
      });
      each(() => {
        const [mine, his] = due.shift();
        if (mine) this.resolve(0, mine);
        if (his) this.resolve(1, his);
      });
      each(player => this.missed(player, 0));
    }
    each(() => this.fly(0));
    if (state.phase === 'fight') this.finish();
  }
  // Friends ease apart when they stand in the same place. Any dash, roll or jump goes past.
  separate() {
    if (!this.opts.pair) return this.apart();
    const fighters = this.state.fighters,
      still = this.team.filter(
        player => player.state !== 'dead' && player.airTime < 0 && player.state !== 'dash' && player.state !== 'roll',
      );
    for (const one of still)
      for (const other of still.slice(still.indexOf(one) + 1)) {
        const distance = Math.hypot(other.x - one.x, other.z - one.z),
          over = Math.min(2 * FIGHT_RULES.radius - distance, 3 * STEP_SECONDS);
        if (over > 0) {
          const alongX = distance > 0.001 ? (other.x - one.x) / distance : 0,
            alongZ = distance > 0.001 ? (other.z - one.z) / distance : 1,
            share = this.yields(one, other, 0.5);
          one.x -= alongX * over * share;
          one.z -= alongZ * over * share;
          other.x += alongX * over * (1 - share);
          other.z += alongZ * over * (1 - share);
        }
      }
    for (const i of this.seats) if (!fighters[i].hasLeft) this.as(i, () => this.apart());
  }
  finish() {
    if (!this.opts.pair) return super.finish();
    const state = this.state,
      won = state.fighters[1].state === 'dead',
      lost = this.team.every(player => player.state === 'dead');
    if (!won && !lost) return;
    state.winner = won && lost ? -1 : won ? 0 : 1;
    state.lastWinner = state.winner;
    if (state.winner >= 0) state.roundsWon[state.winner]++;
    state.phase = 'end';
    state.phaseTime = 0;
    this.emit('ko', state.winner);
  }

  // ---------- his side ----------
  advance(fighter, foe, i, idle) {
    if (fighter.isBoss) this.giant(fighter, foe, idle);
    else super.advance(fighter, foe, i, idle);
  }
  lands(fighter) {
    if (!fighter.isBoss) return super.lands(fighter);
    if (fighter.state === 'ignite') return this.sweeps(fighter);
    if (fighter.state !== 'attack') return false;
    const foe = this.state.fighters[0],
      move = this.kit.M[fighter.move],
      hitNo = move.hits.findIndex(
        (hit, index) => index > fighter.lastHitIndex && fighter.stateTime >= hit.at - 1e-6 && fighter.stateTime <= hit.end + 1e-6,
      );
    if (hitNo < 0 || foe.state === 'dead') return false;
    if (this.slips(foe) || this.immune(foe)) return false;
    if (!this.strikes(fighter, foe, move, hitNo)) return false;
    fighter.lastHitIndex = hitNo;
    return true;
  }
  deals(fighter) {
    return fighter.isBoss && fighter.state === 'ignite' ? SHOCKWAVE : super.deals(fighter);
  }
  // Does the shockwave reach the player at this moment? It is as high as they can jump. Each player is hit once, and a dash or roll goes
  // through it.
  sweeps(boss) {
    const player = this.state.fighters[0],
      way = shockwaveDistance(boss),
      shock = this.spec.shock;
    if (way < 0 || boss.lastHitIndex >= 0 || player.state === 'dead' || this.immune(player)) return false;
    const distance = this.span();
    if (this.slips(player) || distance > Math.min(way, shock.reach) || distance < way - shock.deep) return false;
    boss.lastHitIndex = 0;
    return true;
  }
  anew(boss) {
    boss.lastHitIndex = -1;
    if (this.opts.pair) for (const player of this.team) player.hitIndexTaken = -1;
  } // nobody has been hit yet by what he does now
  // Do the sticks touch the player at this moment? h.tall: a stick this high still counts, because he bends to reach someone small beside
  // him.
  strikes(boss, foe, move, hitNo) {
    const hit = move.hits[hitNo],
      x = foe.x - boss.x,
      z = foe.z - boss.z,
      sin = Math.sin(boss.facing),
      cos = Math.cos(boss.facing),
      right = z * sin - x * cos,
      ahead = x * sin + z * cos,
      up = heightOf(foe);
    if (hit.low && up >= hit.low) return false; // low: whoever is that high off the floor has jumped over it
    if (hit.near && Math.hypot(x, z) <= hit.near) return true;
    if (
      (hit.ring && Math.hypot(x, z) <= hit.ring && up < 0.5) ||
      (hit.front && ahead > 0 && ahead <= hit.front && Math.abs(right) <= this.spec.front)
    )
      return true;
    const rows = path(this.kit, boss.move)[hitNo],
      // full: only where it has been already, not where it is about to be. For a head so fast that half a step is half a metre: both stand
      // still as it hits, and it has to be on the player then
      row =
        rows[
          Math.min(rows.length - 1, (hit.full ? Math.floor : Math.round)((boss.stateTime - hit.at) / STEP_SECONDS + (hit.full ? 1e-6 : 0)))
        ];
    return row.some(
      stick =>
        distanceToUpright(stick, right, ahead, up + this.spec.body[0], up + Math.max(this.spec.body[1], hit.tall))[0] <= this.spec.body[2],
    );
  }
  begins(boss, foe, id) {
    const move = this.kit.M[id];
    this.anew(boss);
    Object.assign(boss, {
      hasHit: false,
      attackStopped: false,
      stepMoved: 0,
      attackBegan: 0,
      stepScale: move.leap ? leaps(move, this.span()) : 1,
    });
    this.set(boss, 'attack', { move: id });
    boss.velocityX = boss.velocityZ = 0;
    this.emit('swing', 1, { move: id, since: 0 });
  }
  // Picks what to do next from where the player is.
  decide(boss, foe) {
    const state = this.state,
      distance = this.span(),
      off = wrap(this.toward(boss, foe) - boss.facing),
      side = Math.abs(off),
      hot = boss.enraged;
    if (side > 1.75 && distance < 5.4) {
      const draw = this.random(boss);
      if (draw < 0.25 && state.fightTime >= boss.nextSpinAt) return this.string(boss, foe, this.kit.spin);
      if (draw < 0.85) {
        boss.nextMoves = '';
        boss.lastString = 'behind';
        return this.begins(boss, foe, off < 0 ? 'behind' : 'behindL');
      }
      boss.restLeft = 0.25;
      return;
    }
    if (side > 0.6) return; // keeps turning
    const can = this.kit.strings.filter(
        option => distance >= option.near && distance <= option.far && (!option.wait || state.fightTime >= boss[option.wait]),
      ),
      both = option =>
        option.id === this.kit.spin &&
        this.team.filter(player => player.state !== 'dead' && Math.hypot(player.x - boss.x, player.z - boss.z) <= option.far).length > 1
          ? this.spec.pair.spin
          : 1,
      chance = option => (hot ? option.hot : option.w) * (option.id === boss.lastString ? 0.25 : 1) * both(option),
      chosen = this.lot(boss, can, chance);
    if (chosen) this.string(boss, foe, chosen.id);
  }
  // Draws one of these by lot. chance: how likely each one is against the others. Nothing if none of them is.
  lot(boss, can, chance) {
    const sum = can.reduce((sum, option) => sum + chance(option), 0);
    if (!sum) return null;
    let draw = this.random(boss) * sum;
    return can.find(option => (draw -= chance(option)) < 0) || can[0];
  }
  // The one attack the player has chosen. He starts it as soon as he has rested, is near enough and looks at them. For the blow at someone
  // behind him he turns his back on them first.
  busy() {
    return false;
  } // whether he can't attack yet
  repeats(boss, foe, attack) {
    if (this.busy(boss) || this.span() > attack.far) return;
    const off = wrap(this.toward(boss, foe) - boss.facing);
    if (attack.back ? Math.abs(off) < 2.7 : Math.abs(off) > 0.6) return;
    boss.lastString = attack.id;
    boss.nextMoves = attack.moves.slice(1).join();
    this.begins(boss, foe, attack.back && off >= 0 ? 'behindL' : attack.moves[0]);
  }
  // From now on he waits until he may do this again. holds: other fields that wait too, at least until this many seconds after the attack.
  waits(boss, string) {
    const now = this.state.fightTime,
      wait = this.spec.waits[string.wait];
    if (wait !== undefined) boss[string.wait] = now + (wait[+boss.enraged] ?? wait);
    for (const field in string.holds) boss[field] = Math.max(boss[field], now + this.kit.M[string.moves[0]].total + string.holds[field]);
  }
  string(boss, foe, id) {
    const chosen = this.kit.strings.find(string => string.id === id);
    boss.lastString = id;
    this.waits(boss, chosen);
    boss.nextMoves = chosen.moves.slice(1).join();
    this.begins(boss, foe, chosen.moves[0]);
  }
  rests(boss, extra = 0) {
    const [shortest, longest] = this.spec.pause[+boss.enraged];
    this.set(boss, 'free', { restLeft: shortest + (longest - shortest) * this.random(boss) + extra, nextMoves: '' });
    if (this.opts.pair) this.pick(boss);
  }
  giant(boss, foe, idle) {
    const state = this.state,
      quick = attackPace(boss);
    boss.stateTime += STEP_SECONDS * quick;
    boss.clipTime += STEP_SECONDS;
    const to = this.toward(boss, foe);
    let speed = 0;
    if (boss.state === 'dead') return;
    if (idle) {
      if (boss.state !== 'attack') {
        this.turn(boss, to, this.spec.turn * STEP_SECONDS);
        boss.velocityX = boss.velocityZ = 0;
      } else if (boss.stateTime >= this.kit.M[boss.move].total) this.ends(boss);
      return;
    }
    if (boss.state === 'attack') {
      const move = this.kit.M[boss.move],
        next = boss.nextMoves.split(',')[0];
      this.during(boss, move, quick);
      if (boss.stateTime < move.aim) this.turn(boss, to, this.spec.aim * (move.leap ? 1.5 : 1) * quick * STEP_SECONDS);
      // until he sets off he judges how far to step
      // he has stepped back; if the player leaves meanwhile he can still step after them
      if (move.backs && boss.stepScale < 0 && boss.stateTime >= move.backs[1]) boss.stepScale = boss.stepMoved = 0;
      const blow = this.kit.blows?.[boss.move];
      if (
        blow &&
        boss.stateTime <= Math.max(move.go[0][0], move.backs?.[0] ?? 0) &&
        (boss.stepScale >= 0 || boss.stateTime <= (move.backs?.[0] ?? 9))
      )
        boss.stepScale =
          Math.max(
            move.backs && boss.stateTime > move.backs[0] ? 0 : -this.spec.backs,
            Math.min(move.run || move.go.at(-1)[1] + this.spec.stretch, this.span() - blow.reach),
          ) / blow.share;
      // the same for a leap, until he takes off
      if (move.leap?.[2] && boss.stateTime <= move.go[0][0]) boss.stepScale = leaps(move, this.span());
      const travel = distanceGone(move, boss.stateTime, boss.stepScale),
        step = travel - boss.stepMoved;
      boss.stepMoved = travel;
      if (step < 0) this.push(boss, move.turns ? to : boss.facing, step);
      else if (step > 0) {
        const heading = move.turns && !move.leap ? to : boss.facing,
          room = this.span() - (move.keeps && blow ? blow.reach : FIGHT_RULES.radius + this.spec.radius + 0.25);
        this.push(boss, heading, Math.cos(to - heading) > 0.5 ? Math.min(step, Math.max(0, room)) : step);
      } // he never walks over the player, and with keeps he stays as far away as the head of his weapon reaches
      if (
        move.follows &&
        blow &&
        (!move.keeps || boss.lastHitIndex >= 0) &&
        boss.stateTime > move.hits[0].at &&
        boss.stateTime < move.hits.at(-1).end
      )
        // so that the second turn of a whirl reaches somebody whom the first has thrown back
        this.push(boss, to, Math.max(0, Math.min(move.follows * quick * STEP_SECONDS, this.span() - blow.reach)));
      if (next && boss.stateTime >= move.chain && this.span() < this.spec.follow && Math.abs(wrap(to - boss.facing)) < 1.6) {
        boss.nextMoves = boss.nextMoves.split(',').slice(1).join();
        this.begins(boss, foe, next);
      } else if (boss.stateTime >= move.total) {
        this.ends(boss);
        this.rests(boss);
      }
      if (
        boss.state === 'attack' &&
        move.slam &&
        boss.stateTime >= move.hits.at(-1).at + 0.04 - 1e-6 &&
        boss.stateTime - STEP_SECONDS * quick < move.hits.at(-1).at + 0.04 - 1e-6
      )
        this.emit('slam', 1, { move: boss.move });
    } else if (boss.state === 'recoil') {
      if (!this.locked(boss)) this.rests(boss, -0.35);
    } else if (boss.state === 'stagger' && boss.struckFromBehind) {
      if (!this.team.some(player => this.executes(player))) this.rests(boss, -0.4);
    } // he keeps his back turned
    else if (boss.state === 'stagger') {
      if (boss.stateTime >= this.spec.kneel && !this.team.some(player => this.executes(player))) {
        boss.posture = 0;
        this.rests(boss, -0.4);
      }
    } else if (boss.state === 'hit') {
      const travel = boss.struckFromBehind && this.kit.clips.pierced?.go;
      // struck from behind he is thrown forwards
      if (travel) this.push(boss, boss.facing, valueAlong(travel, boss.stateTime) - valueAlong(travel, boss.stateTime - STEP_SECONDS));
      if (boss.stateTime >= this.spec.struck) this.rests(boss, -0.4);
    } else if (boss.state === 'ignite') {
      const at = this.kit.clips.ignite.burst;
      if (boss.stateTime >= at - 1e-6 && boss.stateTime - STEP_SECONDS < at - 1e-6) this.emit('shock', 1);
      if (boss.stateTime >= this.spec.ignite) this.rests(boss, -0.6);
    }
    if (boss.state === 'free') {
      const distance = this.span(),
        only = this.only,
        back = only?.back && distance <= only.far;
      boss.restLeft -= STEP_SECONDS;
      this.turn(boss, back ? to + Math.PI : to, this.spec.turn * STEP_SECONDS);
      if (only?.cold) boss.enraged = false; // an attack of the first phase takes him back to it, one of the second starts that at once
      if (!boss.enraged && (only?.hot || (!only?.cold && boss.health <= boss.maxHealth * this.spec.hot))) {
        boss.enraged = true;
        boss.velocityX = boss.velocityZ = 0;
        this.anew(boss);
        this.set(boss, 'ignite');
        this.emit('ignite', 1);
      } else if (boss.restLeft <= 0 && foe.state !== 'dead') {
        if (only) this.repeats(boss, foe, only);
        else if (!this.special(boss, foe)) this.decide(boss, foe);
      }
      if (boss.state === 'free') speed = this.paces(boss, distance);
      if (boss.state === 'free' && only) speed = back ? 0 : distance > only.far - 0.3 ? Math.max(speed, this.spec.walk) : speed;
    } // near enough for that attack
    const speedX = Math.sin(boss.facing) * speed,
      speedZ = Math.cos(boss.facing) * speed,
      changeX = speedX - boss.velocityX,
      changeZ = speedZ - boss.velocityZ,
      gap = Math.hypot(changeX, changeZ),
      share = gap ? Math.min(1, (this.spec.accel * STEP_SECONDS) / gap) : 0;
    boss.velocityX += changeX * share;
    boss.velocityZ += changeZ * share;
    if (boss.state === 'free') {
      boss.x += boss.velocityX * STEP_SECONDS;
      boss.z += boss.velocityZ * STEP_SECONDS;
    }
    if (boss.state !== 'stagger' && boss.posture > 0 && state.fightTime - boss.postureHitAt > FIGHT_RULES.recoverDelay)
      boss.posture = Math.max(
        0,
        boss.posture -
          (boss.health < (boss.maxHealth * FIGHT_RULES.hurtBelow) / 100 ? FIGHT_RULES.recoverHurt : FIGHT_RULES.recover) * STEP_SECONDS,
      );
    if (boss.slideLeft > 0) {
      const eased = Math.min(boss.slideLeft, 1.6 * STEP_SECONDS);
      boss.slideLeft -= eased;
      this.push(boss, to + Math.PI, eased);
    }
  }
  ends(boss) {
    boss.facing = wrap(boss.facing + (this.kit.M[boss.move].turns * Math.PI) / 180);
    this.set(boss, 'free');
  }
}

// Everybody with his rules can grab, see grabs.js: grabs and holds in his kit are all it takes.
export class BossSim extends withGrabs(Boss) {}

// How far the campfires of his arena have erupted, 0 or 1, and the seconds since (0 before). Only for show: they hurt nobody. Only for a
// boss with erupts in his kit.
export function eruptionAt(fighter, extra = 0) {
  const kit = kitOf(fighter);
  if (!kit?.erupts || !fighter.enraged || fighter.state === 'dead') return [0, 0];
  const since = fighter.state === 'ignite' ? fighter.stateTime + extra - kit.clips.ignite.burst : 9;
  return since < 0 ? [0, 0] : [1, since];
}
