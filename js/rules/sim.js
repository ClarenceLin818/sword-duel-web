// The duel itself, with no drawing and no network. Everything that matters is in one plain object (sim.s), so it can be
// copied, sent to the other player, and wound back and replayed when a late button press arrives.
// Each tick is 1/60 s and takes one packed number per player: buttons, direction, weapon and map choice.
// Units: metres and seconds. Fighter 0 is Rooster (the host), fighter 1 is Heron.
import {
  MOVES,
  EXTRA_CLIPS,
  MOVE_SETS,
  REACTION_CLIPS,
  DASH,
  ROLL,
  JUMP,
  SPRINT,
  jumpArc,
  HEADINGS,
  curveAt,
} from '../definitions/moves.js';
import { THROW_NUMBERS as TOSS, PUNCH_NUMBERS, flight } from '../definitions/throw-rules.js';
import { SPECIAL, RIPOSTE, CRITICAL, criticalStep, diveGravity, lockAfterParry, riposteStep } from '../definitions/special-attacks.js';
import { IMPACT, hitPause } from '../definitions/blow-feel.js';
import { BLADE_PATHS, STRIKE_DISTANCES } from '../definitions/blades.js';
import { weaponClassOf } from '../definitions/weapon-classes.js';
import { BACKSTAB } from './backstab.js';
import { markAttackType, typesByMove, UNPARRYABLE_MOVES } from '../definitions/attack-types.js';
import { EFFECTS, addDose, advanceEffects, cureEffects, hasEffects } from './effects.js';
import { PLAYER_WEAPONS, forEachWeapon } from '../definitions/weapons.js';
import { ARENAS, WEAPONS } from '../definitions/catalog.js';
import { FIGHT_RULES } from '../definitions/fight-rules.js';
export { UNPARRYABLE_MOVES, FIGHT_RULES };
export { DASH, ROLL, JUMP, SPRINT, SPECIAL, RIPOSTE, IMPACT, CRITICAL, BACKSTAB };

export const TICK_SECONDS = 1 / 60,
  STEPS_PER_TICK = 2,
  STEP_SECONDS = TICK_SECONDS / STEPS_PER_TICK;

export const WEAPON_IDS = WEAPONS.map(weapon => weapon.id),
  MAP_IDS = ARENAS.map(arena => arena.id);
// The room a fighter has on each map, and how far from the middle they start. crowd: people watch, though the arena is big. walls: that
// many straight walls round the
// middle, at distance arena. Without it the edge is a circle. Everything is already less the fighter's own radius.
export const ARENA_FLOORS = ARENAS.map(arena => arena.floor); // on their cards, see catalog.js
const DIAGONAL = 0.7071,
  NORMALS = {
    8: [
      [1, 0],
      [DIAGONAL, DIAGONAL],
      [0, 1],
      [-DIAGONAL, DIAGONAL],
      [-1, 0],
      [-DIAGONAL, -DIAGONAL],
      [0, -1],
      [DIAGONAL, -DIAGONAL],
    ],
    4: [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ],
  }; // written out, because browsers' sines can differ in the last digit
export const OTHER_ATTACKS = ['throw', 'punchR', 'punchL']; // the other things an attack can be
export const COMBO_ATTACKS = ['slash1', 'slash2', 'slash3', 'thrust'];
export const CHARGED_ATTACKS = { slash1: 'thrust', slash2: 'charge2', slash3: 'charge3' },
  // what each attack of the combo turns into when the button is held. All three are the same blow, reached from different poses
  CHARGES = Object.values(CHARGED_ATTACKS);
// the attack button out of a sprint, dash, roll or jump
export const SPECIAL_ATTACKS = ['sprintAttack', 'dashAttack', 'rollAttack', 'jumpAttack'];
// The spin attack from the chests in the levels, asked for by Clarence: three times round with a hit in each, for everyone who is near,
// whichever side they stand on. Its three hits do as much as the three attacks of the combo.
// Whoever is hit stays where they are for the next turn. It flashes red: neither a block nor a parry helps. From its start until the last
// time round no blow interrupts whoever spins, though it still costs them health; only a grab does. All asked for by Clarence, 29 Dec.
// pace: how fast the player can walk meanwhile, in metres a second. pause and push: how long each hit holds both, and how far it pushes.
export const SPIN_ATTACK = { move: 'spinAttack', pace: 2, pause: 0.035, push: 0.05, after: 0.16 };
// still going round?
export const isSpinning = fighter =>
  fighter.state === 'attack' && fighter.move === SPIN_ATTACK.move && fighter.t < WEAPON_STATS[fighter.w].M[SPIN_ATTACK.move].end;
export const STRUCK_MOVES = ['struck', 'struckDown']; // what a critical strike does to the other, by weapon
// body: how wide a fighter is to a flying weapon, less than what keeps two fighters apart
export const THROW_RULES = { ...TOSS, release: EXTRA_CLIPS.throw.release, act: EXTRA_CLIPS.throw.act, body: 0.32 };
export const PICKUP_TIMES = { grab: EXTRA_CLIPS.pickup.grab, block: EXTRA_CLIPS.pickup.block, total: EXTRA_CLIPS.pickup.act };
export const WEAPON_STATS = {}; // filled by loadWeapons: timings, reach and damage for each weapon, already at the weapon's own speed
// Moves that get out of the way, by the name of the state. Forward, right and so on follow the order of HEADINGS, 45 degrees apart.
export const DODGE_MOVES = { dash: DASH, roll: ROLL, jump: JUMP },
  WAYS = Object.keys(HEADINGS);
// how far along it is, by time; the same for every weapon and direction
const PATH = Object.fromEntries(['dash', 'roll'].map(name => [name, EXTRA_CLIPS[`axe_${name}Forward`].ch.go[2]]));
// When a jump clears each attack, in seconds from the press to the hit (slash 1, 2, 3, charged), worked out by the animation
// thread with the game's own body and blade shapes. Hits here go by distance, so the table stands in for height.
export const JUMP_CLEARS = forEachWeapon(weapon => weapon.slashes.clears);
export const SPECIAL_CLEARS = {
  sprintAttack: forEachWeapon(weapon => weapon.sprint.clears),
  dashAttack: forEachWeapon(weapon => weapon.dash.clears),
  rollAttack: forEachWeapon(weapon => weapon.roll.clears),
  jumpAttack: {},
};

const PARRY = { slash1: 'parryL', slash2: 'parryR', slash3: 'parryL', thrust: 'parryL' };

// A jump attack that hit nobody stays down longer: its clip stands still in the landing pose, f.still counts for how long.
export const clipStandsStill = fighter =>
  fighter.state === 'attack' &&
  fighter.move === 'jumpAttack' &&
  !fighter.landed &&
  fighter.t >= IMPACT.jumpAttack.missed.at - 1e-6 &&
  fighter.still < FIGHT_RULES.missHold - 1e-6;
// The flash of the weapon before an attack that can't be blocked, 0 to 1 at a time on the attack's clip: once in red, at least twice in
// yellow.
// A faster attack warns for as many seconds as before. It ends when the blow lands or is stopped.
// A grab (catches, see attack-types.js) stays red for as long as it can still catch somebody, asked for by Clarence, and only fades after
// that. quick: how much faster than its clip a boss's attack runs, whose time is already stretched for that.
// which type of attack somebody is in, see attack-types.js
export const attackTypeOf = fighter => (fighter.state === 'attack' ? WEAPON_STATS[fighter.w].M[fighter.move]?.kind || '' : '');
// his weapon flashes yellow in this attack: only a parry or a dodge helps
export const flashesYellow = fighter => fighter.state === 'attack' && !!WEAPON_STATS[fighter.w].M[fighter.move]?.yellow;
// it flashes, red or yellow
export const flashesWarning = fighter =>
  flashesYellow(fighter) || (fighter.state === 'attack' && !!WEAPON_STATS[fighter.w].M[fighter.move]?.red);
// How fast the clock of an attack runs. Every time in the tables is at speed 1. fast is set by souls-levels.js; only a fighter's own blows
// with the weapon run faster, not the jump attack, which goes by the fall, nor throws, punches and critical strikes.
const QUICK = [...COMBO_ATTACKS, ...CHARGES, 'sprintAttack', 'dashAttack', 'rollAttack', SPIN_ATTACK.move];
export const attackSpeedOf = (fighter, move) => (fighter.fast > 1 && QUICK.includes(move) ? fighter.fast : 1),
  currentAttackSpeed = fighter => (fighter.state === 'attack' ? attackSpeedOf(fighter, fighter.move) : 1);
// The rhythm of a yellow attack: how long before the hit its warning begins, in seconds, and how much shorter than usual all of it is, 1 or
// less. quick: how fast the attack runs. Nobody can tell a charged attack from an ordinary one before tapHold.
export const warningLead = (moveData, quick = 1) => {
  const [first] = SPECIAL.unparryable.yellow.from,
    share = Math.min(1, ((moveData.alarm ?? moveData.hit) / quick - FIGHT_RULES.tapHold) / first);
  return { k: share, begins: first * share };
};

// How far the blow of a yellow attack still is, in seconds, and that rhythm; null if there is nothing to show.
const due = (fighter, clock, quick) => {
  if (!flashesYellow(fighter) || fighter.landed || fighter.stopped) return null;
  const moveData = WEAPON_STATS[fighter.w].M[fighter.move],
    fast = currentAttackSpeed(fighter) * quick;
  return { left: ((moveData.alarm ?? moveData.hit) - clock) / currentAttackSpeed(fighter), ...warningLead(moveData, fast) };
};

// The steady glow of the weapon in a yellow attack, 0 to 1: it comes with the first flash, is strongest in each flash, and stays until the
// blow lands.
export function flashStrength(fighter, clock, quick = 1) {
  const timing = due(fighter, clock, quick),
    yellow = SPECIAL.unparryable.yellow;
  if (!timing || timing.left > timing.begins || timing.left < -yellow.rise) return 0;
  return (
    Math.min(1, (timing.begins - timing.left) / yellow.rise, (timing.left + yellow.rise) / yellow.rise) *
    (yellow.glow + (1 - yellow.glow) * warningStrength(fighter, clock, quick))
  );
}

export function warningStrength(fighter, clock, quick = 1) {
  if (!flashesWarning(fighter) || fighter.landed || fighter.stopped) return 0;
  if (flashesYellow(fighter)) {
    const { left, k: share } = due(fighter, clock, quick),
      { from: begins, rise, hold, time } = SPECIAL.unparryable.yellow;
    return Math.max(
      0,
      ...begins.map(begin => {
        const passed = begin - left / share;
        return passed < 0 || passed >= time ? 0 : Math.min(1, passed / rise, (time - passed) / (time - hold));
      }),
    );
  }
  const { before, rise, hold, time } = SPECIAL.unparryable.flash,
    moveData = WEAPON_STATS[fighter.w].M[fighter.move],
    from = moveData.alarm ?? moveData.hit,
    // alarm: a move with a long run-up warns before this moment instead of the blow
    passed = fighter.move === 'jumpAttack' ? clock - fighter.begun : (clock - from) / currentAttackSpeed(fighter) + before;
  const fade = time - hold,
    over = moveData.catches ? before + (moveData.end - from) / (moveData.alarm != null ? 1 : quick) + fade : time;
  return passed < 0 || passed >= over ? 0 : Math.min(1, passed / rise, (over - passed) / fade);
}

// Momentum in a jump, asked for by Clarence. The arc itself is JUMP's. hop: a jump from standing still, or from a slow walk, goes this fast
// towards the direction held, in metres a second. steer: how much a jump can be corrected in the air, in metres a second every second,
// never beyond the speed it began with.
// keeps: how gently a landing brakes while the direction is still held, in place of FIGHT_RULES.accel. most: the fastest anybody falls.
// hard: a
// fall from more metres than this ends in a deep landing, which takes heavy times as long.
export const JUMP_RULES = { hop: 3.5, steer: 4, keeps: 8, most: 22, hard: 3, heavy: 2 };
// How high the feet are over where they left the ground, air seconds later. Less than 0 once they are below that, which only happens where
// the land has ledges, see level-rules.js.
const falls = (height, speed, gravity, air) => {
  const top = (JUMP_RULES.most + speed) / gravity,
    falling = Math.min(air, top);
  return height + speed * falling - (gravity * falling * falling) / 2 - JUMP_RULES.most * (air - falling);
};

const TOP = JUMP.launch / JUMP.gravity,
  PEAK = (JUMP.launch * TOP) / 2;
const speed = air => (air < TOP ? JUMP.launch - JUMP.gravity * air : Math.max(-JUMP_RULES.most, -JUMP.fall * (air - TOP)));
export const heightAfterJump = (fighter, air = fighter.air) => {
  const free = time => (time <= TOP ? jumpArc(time).h : falls(PEAK, 0, JUMP.fall, time - TOP));
  return fighter.dive < 0 || air <= fighter.dive
    ? free(air)
    : falls(free(fighter.dive), speed(fighter.dive), fighter.pull, air - fighter.dive);
};

// How high the feet are, air seconds after leaving the ground. A jump attack turns into a dive on the way: f.dive is when, f.pull the
// gravity from then on. f.sink: how much lower the ground is here than where they left it.
export const heightOf = (fighter, air = fighter.air) => (air < 0 ? 0 : Math.max(0, heightAfterJump(fighter, air) + (fighter.sink || 0)));

// Of which type each attack of a player is, see attack-types.js.
const OURS = typesByMove({
  combo: 'slash1 slash2 slash3 punchR punchL',
  charged: 'thrust charge2 charge3',
  charge: 'sprintAttack dashAttack rollAttack',
  jump: 'jumpAttack',
  shot: 'throw',
  whirl: SPIN_ATTACK.move,
  critical: 'critical',
});

export function loadWeapons() {
  for (const id of WEAPON_IDS) {
    const weapon = PLAYER_WEAPONS[id],
      numbers = { ...weapon, ...weapon.slashes },
      type = numbers.set,
      arms = { id, type, speed: numbers.speed, parried: numbers.parried, M: {} };
    COMBO_ATTACKS.forEach((move, i) => {
      const clipData = type === 'sword' ? MOVES[move] : EXTRA_CLIPS[type + '_' + move],
        scaled = x => (x == null ? null : x / numbers.speed);
      arms.M[move] = {
        clip: type === 'sword' ? move : type + '_' + move,
        hit: scaled(clipData.hit),
        ahead: scaled(clipData.ahead),
        end: scaled(clipData.end),
        chain: scaled(clipData.chain),
        guard: scaled(clipData.guard),
        total: scaled(clipData.total),
        glint: scaled(clipData.glint),
        next: i < 2 ? COMBO_ATTACKS[i + 1] : null,
        damage: numbers.damage[i],
        posture: numbers.posture[i],
        reach: numbers.reach[i],
        near: numbers.near[i],
        travel: numbers.reach[i] + clipData.ch.root.at(-1)[1],
        parry: clipData.side || PARRY[move],
        heavy: i > 1,
        speed: numbers.speed,
        clears: JUMP_CLEARS[id][i],
        root: clipData.ch.root.map(([x, y]) => [scaled(x), y]),
      };
    });
    for (const move of CHARGES.slice(1)) {
      const clip = type === 'sword' ? move : type + '_' + move,
        clipData = type === 'sword' ? MOVES[move] : EXTRA_CLIPS[clip];
      arms.M[move] = { ...arms.M.thrust, clip, root: clipData.ch.root.map(([x, y]) => [x / numbers.speed, y]) };
    }
    SPECIAL_ATTACKS.forEach((move, i) => {
      const clip = type === 'sword' ? move : type + '_' + move,
        clipData = EXTRA_CLIPS[clip],
        speed = clipData.jump ? 1 : numbers.speed,
        scaled = x => (x == null ? null : x / speed),
        { damage, posture, reach } = [weapon.sprint, weapon.dash, weapon.roll, weapon.jump][i]; // a jump attack keeps the jump's own clock
      arms.M[move] = {
        clip,
        speed,
        hit: scaled(clipData.hit),
        end: scaled(clipData.end),
        chain: scaled(clipData.chain),
        guard: scaled(clipData.guard),
        total: scaled(clipData.total),
        next: move === 'rollAttack' ? 'slash3' : null,
        damage,
        posture,
        reach,
        near: numbers.near[0],
        travel: reach + clipData.ch.root.at(-1)[1],
        parry: clipData.side,
        heavy: !!clipData.heavy,
        root: clipData.ch.root.map(([x, y]) => [scaled(x), y]),
        clears: SPECIAL_CLEARS[move][id],
        special: true,
      };
    });
    arms.M.throw = {
      clip: EXTRA_CLIPS[type + '_throw'] ? type + '_throw' : 'throw',
      speed: 1,
      hit: THROW_RULES.release,
      end: THROW_RULES.release,
      chain: null,
      guard: THROW_RULES.act,
      total: EXTRA_CLIPS.throw.total,
      next: null,
      damage: numbers.throw.damage,
      posture: numbers.throw.posture,
      reach: 0,
      near: 0,
      travel: THROW_RULES[id].range,
      parry: 'parryL',
      heavy: false,
      root: EXTRA_CLIPS.throw.ch.root,
    };
    for (const [move, next] of [
      ['punchR', 'punchL'],
      ['punchL', 'punchR'],
    ]) {
      const clipData = EXTRA_CLIPS['bare_' + move],
        far = clipData.ch.root.at(-1)[1];
      arms.M[move] = {
        clip: 'bare_' + move,
        speed: 1,
        hit: clipData.hit,
        end: clipData.end,
        chain: clipData.chain,
        guard: clipData.guard,
        total: clipData.total,
        next,
        damage: PUNCH_NUMBERS.damage,
        posture: PUNCH_NUMBERS.posture,
        reach: 1.38 - far,
        near: 0,
        travel: 1.38,
        parry: clipData.side,
        heavy: false,
        root: clipData.ch.root,
        punch: true,
      };
    }
    const clipData = EXTRA_CLIPS[type === 'sword' ? 'critical' : type + '_critical'];
    arms.M.critical = {
      clip: type === 'sword' ? 'critical' : type + '_critical',
      speed: 1,
      hit: clipData.hit,
      end: clipData.end,
      free: clipData.free,
      chain: null,
      guard: clipData.guard,
      total: clipData.total,
      next: null,
      damage: numbers.critical.damage,
      posture: 0,
      reach: CRITICAL.from[id],
      near: 0,
      travel: CRITICAL.from[id],
      parry: 'parryL',
      heavy: true,
      root: clipData.ch.root,
      sure: true,
    };
    const spin = EXTRA_CLIPS[(type === 'sword' ? '' : type + '_') + SPIN_ATTACK.move],
      scaled = x => x / numbers.speed;
    arms.M[SPIN_ATTACK.move] = {
      clip: (type === 'sword' ? '' : type + '_') + SPIN_ATTACK.move,
      speed: numbers.speed,
      hit: scaled(spin.hit),
      end: scaled(spin.end),
      turns: spin.turns,
      turn: scaled(spin.turn),
      chain: null,
      guard: scaled(spin.guard),
      total: scaled(spin.total),
      next: null,
      damage: numbers.damage[0],
      posture: numbers.posture[0],
      pause: SPIN_ATTACK.pause,
      reach: numbers.reach[0],
      near: 0,
      travel: numbers.reach[0],
      parry: spin.side,
      heavy: false,
      root: [[0, 0]],
    };
    arms.M[SPIN_ATTACK.move].hits = [0, 1, 2].map(i => ({ damage: numbers.damage[i], posture: numbers.posture[i], heavy: i === 2 }));
    for (const move in arms.M)
      markAttackType(arms.M[move], move, OURS[move], { red: SPECIAL.unparryable.moves.includes(move) || move === SPIN_ATTACK.move });
    arms.M.punch = arms.M.punchR; // for the AI
    for (const move in STRIKE_DISTANCES[id])
      if (arms.M[move] && weaponClassOf(id).meets != null)
        arms.M[move].meets = +(STRIKE_DISTANCES[id][move] + weaponClassOf(id).meets).toFixed(2);
    for (const move in arms.M) {
      const moveData = arms.M[move],
        rows = (moveData.blade = BLADE_PATHS[id][move] || null),
        tips =
          moveData.turns && rows
            ? Math.max(...rows.flatMap(row => [0, 2].map(i => Math.hypot(row[i], row[i + 1])))) / 100 + FIGHT_RULES.radius
            : 0;
      if (tips) moveData.reach = moveData.travel = tips;
      const edge = Math.asin(FIGHT_RULES.radius / Math.max(1, moveData.reach)),
        at = rows ? rows.map(row => Math.atan2(row[2], row[3])) : [0];
      moveData.arc = [Math.min(...at) - edge, Math.max(...at) + edge];
    } // arc: roughly how wide it is, for the inspect mode
    WEAPON_STATS[id] = arms;
  }
}

// ---------- packed input ----------
// loose means not locked on: yaw is then where the player's camera looks, and directions are counted from that.
// The number has two halves. The lower 32 bits hold what every fight needs, and are full; with bit 31 set that half counts as negative.
// Everything that works on bits (number & 1) sees only this half.
// The upper half, 21 bits, is for what came later: which tool, item or emote is used, and more weapons and maps. It is 0 for as long as
// nobody uses any of that, and then the number is what it was before there was an upper half. All 53 bits together are as many as a number
// can hold exactly.
// Weapon and map share five of the lower bits (3 to 5, 30 and 31) as one number, map * 3 + weapon, for the first three weapons and ten
// maps. How many times three and ten go into the rest is in the upper half.
// tool, item, emote: 0 for none, 1 to 31. tool and item: which of a player's items they use, by its number in items.js. Nothing uses emote
// yet. Chests, levers and the like go by the number for the map, see read in main.js.
// soft marks an AI block that can't parry. It is the lowest bit of yaw, which means nothing while loose is off, and the AI is always locked
// on.
// foe is the fighter someone is locked on to when there are several (brawl.js). It uses the next five bits of yaw, as foe + 1; 0 leaves the
// choice to the rules.
const FEW = { weapons: 3, maps: 10 },
  HALF = 2 ** 32;
// so many fit; of the first three one more than the highest number. On Scout Island, where the map never changes, the numbers past the last
// map are buttons too
export const INPUT_LIMITS = { weapons: 24, maps: 80, tools: 31, items: 31, emotes: 31 };
// The free camera and the reticle in the middle of the screen. side: how far the camera stands to the right of the fighter, in metres. far:
// attacks cross the middle of the screen this far ahead when no enemy is there.
// least: never nearer than this. wide: an enemy this close to the line through the middle of the screen counts as aimed at, and fades out
// over fade more metres.
export const RETICLE_RULES = { side: 1.2, far: 10, least: 1.7, wide: 1, fade: 1 };
export const BUTTON_BITS = {
    attack: 1,
    block: 2,
    rematch: 4,
    dash: 1 << 16,
    roll: 1 << 17,
    jump: 1 << 18,
    sprint: 1 << 19,
    loose: 1 << 20,
  },
  SOFT = 1 << 21,
  YAWS = 512;
const choice = input => {
    const combined = ((input.map || 0) % FEW.maps) * FEW.weapons + ((input.weapon || 0) % FEW.weapons);
    return ((combined & 7) << 3) | (((combined >> 3) & 3) << 30);
  },
  chosen = number => Math.min(FEW.maps * FEW.weapons - 1, ((number >> 3) & 7) | (((number >> 30) & 3) << 3));
// The upper half: weapons and maps three bits each, then tool, item and emote five bits each.
const later = input =>
    (((input.weapon || 0) / FEW.weapons) & 7) |
    ((((input.map || 0) / FEW.maps) & 7) << 3) |
    ((input.tool & 31) << 6) |
    ((input.item & 31) << 11) |
    ((input.emote & 31) << 16),
  upper = number => (number - (number | 0)) / HALF;
// A number from outside, brought into the shape that packInput gives: nothing beyond the two halves.
export const tidyInput = number => (Number.isSafeInteger(number) ? (number | 0) + (upper(number) & 0x1fffff) * HALF : NO_INPUT);
// Where a jump attack comes down, asked for by Clarence: its weapon lands on one place, chosen as it begins, and nothing steers it
// afterwards. Locked on, that is where the enemy stands; with the free camera it is what is under the reticle, see aimLeap in aim.js.
// far: the longest dive, in metres, from a standing jump and from a sprint, and in between by the speed the jump began with. A run-up adds
// distance, chosen by Clarence. speed: the fastest, in metres a second, so the later the button is pressed, the shorter the dive. tip: how
// far ahead of the fighter each weapon meets the floor. waits: for how many seconds after the start the place can still come in. Online a
// player's buttons count a few ticks after they are read. most: the furthest the buttons can carry.
export const DIVE_RULES = { far: [2.5, 4.5], speed: 11, tip: forEachWeapon(weapon => weapon.jump.tip), waits: 0.13, most: 8 };
export const diveTipDistance = fighter => Math.min(DIVE_RULES.tip[fighter.w] ?? 1.6, WEAPON_STATS[fighter.w].M.jumpAttack.reach - 0.25);
// How many steps a jump attack has left before its blow, clock on its clip, and how far it can dive in them.
export const diveStepsBefore = (fighter, clock = fighter.t) =>
    Math.max(1, Math.round((WEAPON_STATS[fighter.w].M.jumpAttack.hit - Math.min(clock, SPECIAL.dive.from)) / STEP_SECONDS)),
  diveReach = fighter => DIVE_RULES.far[0] + (DIVE_RULES.far[1] - DIVE_RULES.far[0]) * Math.min(1, fighter.leap / SPRINT.forward),
  diveDistanceLeft = (fighter, clock) => Math.min(diveReach(fighter), DIVE_RULES.speed * diveStepsBefore(fighter, clock) * STEP_SECONDS);
// The place goes through the buttons as dive, the metres to travel, with yaw as the direction from the fighter. All the bits are taken, so
// the numbers for walking carry it, and dash, roll and jump all down at once say so. Such a tick presses and walks nothing.
const diving = input => {
    const step = Math.round((Math.max(0, Math.min(DIVE_RULES.most, input.dive)) / DIVE_RULES.most) * 960);
    return { ...input, forward: (Math.floor(step / 31) - 15) / 15, side: ((step % 31) - 15) / 15, dash: true, roll: true, jump: true };
  },
  DIVES = BUTTON_BITS.dash | BUTTON_BITS.roll | BUTTON_BITS.jump | BUTTON_BITS.loose;
const axis = value => Math.round(Math.max(-1, Math.min(1, value || 0)) * 15) + 15; // 0 to 30
const packed = input =>
  (input.attack ? 1 : 0) |
  (input.block ? 2 : 0) |
  (input.rematch ? 4 : 0) |
  choice(input) |
  (axis(input.forward) << 6) |
  (axis(input.side) << 11) |
  (input.dash ? BUTTON_BITS.dash : 0) |
  (input.roll ? BUTTON_BITS.roll : 0) |
  (input.jump ? BUTTON_BITS.jump : 0) |
  (input.sprint ? BUTTON_BITS.sprint : 0) |
  (input.loose
    ? BUTTON_BITS.loose | ((Math.round(((input.yaw || 0) / (2 * Math.PI)) * YAWS) & (YAWS - 1)) << 21)
    : (input.soft ? SOFT : 0) | ((((input.foe ?? -1) + 1) & 31) << 22));
const whole = input => packed(input) + later(input) * HALF;
export const packInput = input =>
  whole(
    input.dive >= 0 && input.loose
      ? diving(input)
      : input.dash && input.roll && input.jump
        ? { ...input, roll: false, jump: false }
        : input,
  ); // whoever really holds all three keys dashes, as always
export const NO_INPUT = packInput({});
// How far upwards a throw is aimed. There is no room left among the buttons, so while the weapon is drawn back the two numbers for walking,
// which do nothing then, carry it. most: the steepest throw, radians.
// least: the steepest throw downwards. steps: how finely each way is divided; the middle is level
export const LIFT_RANGE = { most: 1.1, least: 1.4, steps: 480 };
export const packLift = angle => {
  const lift = Math.max(-LIFT_RANGE.least, Math.min(LIFT_RANGE.most, angle || 0)),
    step = Math.round((lift / (lift < 0 ? LIFT_RANGE.least : LIFT_RANGE.most)) * LIFT_RANGE.steps) + LIFT_RANGE.steps;
  return { forward: (Math.floor(step / 31) - 15) / 15, side: ((step % 31) - 15) / 15 };
};

export const unpackLift = input => {
  const share = ((Math.round(input.forward * 15) + 15) * 31 + Math.round(input.side * 15) + 15) / LIFT_RANGE.steps - 1;
  return share * (share < 0 ? LIFT_RANGE.least : LIFT_RANGE.most);
};

// What a player is taken to do before any of their buttons are known: stand still. The map must stay as it is, or the fight would jump to
// another one and back.
export const inputWithoutPlayer = idle => packInput({ map: unpack(idle).map });
const unpack = number => {
  const input = opened(number);
  return (number & DIVES) === DIVES
    ? {
        ...input,
        dive: ((((number >> 6) & 31) * 31 + ((number >> 11) & 31)) / 960) * DIVE_RULES.most,
        forward: 0,
        side: 0,
        dash: false,
        roll: false,
        jump: false,
      }
    : input;
};

const opened = number => ({
  attack: !!(number & 1),
  block: !!(number & 2),
  rematch: !!(number & 4),
  map: Math.floor(chosen(number) / FEW.weapons) + ((upper(number) >> 3) & 7) * FEW.maps,
  weapon: ((chosen(number) % FEW.weapons) + (upper(number) & 7) * FEW.weapons) % WEAPON_IDS.length,
  tool: (upper(number) >> 6) & 31,
  item: (upper(number) >> 11) & 31,
  emote: (upper(number) >> 16) & 31,
  forward: (Math.min(30, (number >> 6) & 31) - 15) / 15,
  side: (Math.min(30, (number >> 11) & 31) - 15) / 15,
  dash: !!(number & BUTTON_BITS.dash),
  roll: !!(number & BUTTON_BITS.roll),
  jump: !!(number & BUTTON_BITS.jump),
  sprint: !!(number & BUTTON_BITS.sprint),
  loose: !!(number & BUTTON_BITS.loose),
  yaw: (((number >> 21) & (YAWS - 1)) / YAWS) * 2 * Math.PI,
  soft: !(number & BUTTON_BITS.loose) && !!(number & SOFT),
  foe: number & BUTTON_BITS.loose ? -1 : ((number >> 22) & 31) - 1,
});

// The AI's buttons as one number, so that a practice fight can be recorded and played again exactly.
export const packBotInput = number => {
  const { attack, block, dash, roll, jump, sprint, forward, side, soft } = unpack(number);
  return { attack, block, dash, roll, jump, sprint, forward, side, soft };
};

// What to assume about a player whose next input has not arrived: they keep doing the same.
export const guessNextInput = number => number;

// side: whose side they are on, see hostile. cause: what hurt them last, see death-clips.js.
// keys: dash, roll and jump buttons now down; lockUntil and guardLock: when someone who was parried can act and block again; riposteTill,
// extra: until when the first attack after a parry steps further, and by how much; air: seconds since leaving the ground, or -1; carry:
// seconds left to brake what an attack took over from a dash, roll or dive, over carryFor seconds from speed carryV, going carryA; backed:
// struck from behind, from the start of that critical strike until they are over it; asked: the sprint button is down, which keeps a sprint
// going but only a new press starts one (the AI needs no double tap, so for it this is always false); gap and slip: how close this swing
// came and what it passed through
const newFighter = (i, weapon, map) => ({
  w: weapon,
  side: i ? 1 : 0,
  cause: '',
  x: i ? ARENA_FLOORS[map].spawn : -ARENA_FLOORS[map].spawn,
  z: 0,
  vx: 0,
  vz: 0,
  face: i ? -Math.PI / 2 : Math.PI / 2,
  health: FIGHT_RULES.health,
  posture: 0,
  state: 'free',
  t: 0,
  move: '',
  landed: false,
  stopped: false,
  opening: false,
  rootWas: 0,
  slide: 0,
  held: false,
  heldFor: 0,
  queued: -9,
  block: false,
  blockAt: -9,
  lastBlockAt: -9,
  window: FIGHT_RULES.parryWindow,
  guardUntil: -9,
  calmAt: -9,
  clip: '',
  clipT: 0,
  hitFor: 0,
  hitGuard: 0,
  from: '',
  flash: 9,
  begun: 0,
  still: 0,
  combo: 0,
  leap: 0,
  hard: false,
  aloft: false,
  off: false,
  onward: false,
  base: 0,
  sink: 0,
  due: 0,
  skid: 0,
  sunk: -1,
  sx: 0,
  sz: 0, // leap: how fast the jump began. hard: it ends in a deep landing. The rest is for land with ledges, see level-rules.js
  seeks: -1,
  span: 0,
  spanV: 0,
  // a jump attack, see DIVE_RULES. seeks: until when the place under the reticle can come in, or -1. span: steps left of the dive, spanV:
  // its
  // speed. aimed: it has its place
  aimed: false,
  keys: 0,
  want: '',
  wantAt: -9,
  way: 0,
  heading: 0,
  coolAt: -9,
  lockUntil: -9,
  guardLock: -9,
  lockFor: 0,
  riposteTill: -9,
  extra: 0,
  extraWas: 0,
  air: -1,
  dive: -1,
  pull: 0,
  carry: 0,
  carryFor: 1,
  carryV: 0,
  carryA: 0,
  gap: 99,
  slip: '',
  sprint: false,
  asked: false,
  backed: false,
  loose: false,
  aim: 0,
  homing: false,
  // The weapon out of the hand. flyFor: seconds since it left, or -1; flyA, flyX, flyZ: which way it goes and from where; fall and
  // rest: where it stopped and where it lies, from restAt on; quietAt: the last hit blocked or parried; toss: the press was a throw;
  // passed: how the other got out of its way.
  // stuck: the number of the fighter it killed and stays in, plus one, or 0; stuckY: how high above their feet it struck.
  armed: true,
  thrown: false,
  quietAt: -9,
  toss: false,
  flyFor: -1,
  flyA: 0,
  flyP: 0,
  flyK: 0,
  lift: 0,
  draw: 0,
  drawFor: 0,
  head: false,
  flyX: 0,
  flyZ: 0,
  fallX: 0,
  fallZ: 0,
  fallY: 0,
  restX: 0,
  restZ: 0,
  restAt: -1,
  stuck: 0,
  stuckY: 0,
  passed: '',
});

export { newFighter };
export const copyState = state => ({
  ...state,
  wins: [...state.wins],
  again: [...state.again],
  f: state.f.map(fighter => ({ ...fighter })),
});

// With more than two in a fight a pause holds only those it is about, while the fight's clock goes on for the others. So for each step that
// somebody is held, everything of theirs that is timed on that clock moves along. Without it the pause would eat into the time they have to
// riposte.
const MARKS = [
  'queued',
  'blockAt',
  'lastBlockAt',
  'guardUntil',
  'calmAt',
  'wantAt',
  'coolAt',
  'lockUntil',
  'guardLock',
  'riposteTill',
  'quietAt',
];

export const postponeMarks = fighter => {
  for (const field of MARKS) if (fighter[field] >= 0) fighter[field] += STEP_SECONDS;
};

export class Sim {
  // opts: practice (weapon changes apply at once), endless (nobody loses health)
  constructor(opts = {}) {
    this.opts = opts;
    this.events = [];
    this.s = null;
    this.begin([0, 0], 0);
  }
  begin(weapons, map) {
    this.s = {
      tick: 0,
      now: 0,
      freeze: 0,
      phase: 'count',
      t: 0,
      winner: -1,
      last: -1,
      wins: [0, 0],
      again: [false, false],
      map,
      f: weapons.map((weapon, i) => newFighter(i, WEAPON_IDS[weapon % WEAPON_IDS.length], map)),
    };
  }
  round(input) {
    const state = this.s;
    state.phase = 'count';
    state.t = 0;
    state.now = 0;
    state.freeze = 0;
    state.winner = -1;
    state.again = this.none();
    state.f = this.lineup(input.map(buttons => buttons.weapon));
    this.emit('round', 0);
  }
  lineup(weapons) {
    return [0, 1].map(i => newFighter(i, WEAPON_IDS[weapons[i]], this.s.map));
  }
  match(input) {
    this.s.wins = this.s.wins.map(() => 0);
    this.round(input);
  }
  emit(kind, by, data) {
    this.events.push({ kind, by, tick: this.s.tick, ...data });
  }

  // What the boss fight (boss.js) and fights between several players (brawl.js) do differently.
  get goal() {
    return FIGHT_RULES.wins;
  }
  get fixed() {
    return !!this.opts.boss;
  } // the map belongs to the opponent
  full(fighter) {
    return FIGHT_RULES.posture;
  } // a full posture bar
  weak(fighter) {
    return fighter.health < FIGHT_RULES.hurtBelow;
  } // so little health left that posture comes back slowly
  blow(fighter, move) {
    const moveData = WEAPON_STATS[fighter.w].M[move];
    return moveData.turns ? { ...moveData, ...moveData.hits[this.rounds(fighter, moveData)] } : moveData;
  } // the attack that lands
  // How often a spin attack has been round already, from 0.
  rounds(fighter, moveData) {
    return Math.max(0, Math.min(moveData.turns - 1, Math.floor((fighter.t - moveData.hit) / moveData.turn + 1e-6)));
  }
  wide(foe) {
    return THROW_RULES.body;
  }
  owner(i) {
    return i;
  } // whose buttons move fighter i, or -1
  // The side fighter i is on, a number: whose round wins they fight for, whom they can hurt and whom they go for. In a duel each has their
  // own. Against a boss and in the levels the players are 0 and the enemies 1; whoever else is 0 there helps the players.
  side(i) {
    return this.s.f[i].side;
  }
  hostile(i, other) {
    return this.side(i) !== this.side(other);
  }
  look(i) {
    return i;
  } // which of the view's colours fighter i wears
  facing(i) {
    return 1 - i;
  } // the fighter i is up against
  away(fighter, foe) {
    return this.toward(fighter, foe) + Math.PI;
  } // which way someone hit slides
  none() {
    return [false, false];
  } // nobody wants to fight again yet
  agreed(again) {
    return again[0] && again[1];
  } // to fight again
  still(i) {
    return this.s.freeze > 0;
  } // is fighter i held by the pause of a blow?
  as(i, fn) {
    return fn();
  } // asks something as fighter i, see boss.js
  kneelTill() {
    return CRITICAL.until;
  }
  // Seconds both stand still when an attack lands on a body or a guard. Whoever has no weight of their own, like a boss, keeps the plain
  // pause.
  weight(fighter, moveData, blocked) {
    if (moveData.turns) return moveData.pause;
    if (moveData.weight) return blocked ? moveData.weight.block : moveData.weight.hit + (moveData.heavy ? IMPACT.weight.strong : 0);
    const weights = IMPACT.weight,
      id = moveData.punch ? 'bare' : fighter.w;
    return blocked ? weights.block[id] || 0 : id in weights.hit ? hitPause(id, moveData.heavy) : FIGHT_RULES.hitPause;
  }
  riposte(fighter, foe) {
    return riposteStep(fighter.w, this.dist() + foe.slide);
  }

  span() {
    return this.dist();
  } // from middle to middle. dist can count from the outside of somebody big, see boss.js
  dist() {
    const [first, second] = this.s.f;
    return Math.hypot(first.x - second.x, first.z - second.z);
  }
  // How much room is left between a fighter standing here and the edge of the floor, measured square to the nearest wall.
  open(x, z) {
    const floor = ARENA_FLOORS[this.s.map];
    return (
      floor.arena -
      (floor.walls ? Math.max(...NORMALS[floor.walls].map(([normalX, normalZ]) => x * normalX + z * normalZ)) : Math.hypot(x, z))
    );
  }
  move(fighter) {
    return WEAPON_STATS[fighter.w].M[fighter.move];
  }
  // Someone who was parried can do nothing until the winner's first attack has had time to land. That hit gives back the block,
  // but attacking, dodging and walking still wait for the lock to end, or for the red flash of the winner's attack, see spares. Landing a
  // parry ends it early.
  locked(fighter) {
    return this.s.now < fighter.lockUntil - 1e-6;
  }
  free(fighter) {
    return this.ready(fighter) && !this.locked(fighter);
  }
  ready(fighter) {
    return (
      fighter.air < 0 &&
      (fighter.state === 'free' ||
        (fighter.state === 'attack' && fighter.t >= this.move(fighter).guard) ||
        (fighter.state === 'hit' && fighter.t >= fighter.hitGuard) ||
        (fighter.state === 'recoil' && this.s.now >= fighter.guardLock - 1e-6) ||
        (!!DODGE_MOVES[fighter.state] && fighter.t >= DODGE_MOVES[fighter.state].block) ||
        (fighter.state === 'pickup' && fighter.t >= PICKUP_TIMES.block))
    );
  }
  // Can this dash, roll or jump start now? Not during a parry; dash and roll share a wait.
  canMove(fighter, kind) {
    return (
      this.free(fighter) &&
      fighter.state !== 'pickup' &&
      !(fighter.clip.startsWith('parry') && fighter.clipT < FIGHT_RULES.parryMove) &&
      (kind === 'jump' || this.s.now >= fighter.coolAt)
    );
  }
  guarding(fighter) {
    return (
      fighter.armed && this.ready(fighter) && this.s.now >= fighter.guardLock - 1e-6 && (fighter.block || this.s.now < fighter.guardUntil)
    );
  }

  // first and second are packed inputs, or first is a list with one for each player. think, if given, is the AI: it is asked before every
  // half tick and
  // plays fighter 1.
  tick(first, second, think) {
    const state = this.s,
      input = (Array.isArray(first) ? first : [first, second]).map(unpack);
    state.tick++;
    // The host's map choice. A change starts the duel again from round 1.
    const map = Math.min(MAP_IDS.length - 1, input[0].map);
    if (!this.fixed && map !== state.map) {
      state.map = map;
      this.match(input);
      this.emit('map', 0);
      return;
    }
    if (state.phase === 'over') {
      state.again = state.again.map((x, i) => x || input[i].rematch);
      if (this.agreed(state.again)) {
        this.match(input);
        return;
      }
    }
    if (this.opts.practice)
      state.f.forEach((fighter, i) => {
        const owner = this.owner(i);
        if (owner < 0) return;
        const weapon = WEAPON_IDS[input[owner].weapon];
        if (fighter.w !== weapon && fighter.state === 'free') {
          fighter.w = weapon;
          fighter.queued = -9;
          this.rearm(fighter);
        }
      });
    for (let half = 0; half < STEPS_PER_TICK; half++) {
      if (think) {
        Object.assign(input[1], think());
        state.f[1].asked = false;
      }
      const still = !this.opts.pair && state.freeze > 0;
      this.step(input);
      if (!still) this.ails();
    }
    state.t += TICK_SECONDS;
    if (state.phase === 'count' && state.t >= FIGHT_RULES.count) {
      state.phase = 'fight';
      state.t = 0;
      this.emit('go', 0);
    } else if (state.phase === 'end' && state.t >= this.pausing) {
      if (state.wins.some(wins => wins >= this.goal)) {
        state.phase = 'over';
        state.t = 0;
        state.again = this.none();
        this.emit('over', state.last);
      } else this.round(input);
    }
  }
  step(input) {
    const state = this.s,
      idle = state.phase !== 'fight',
      fighters = state.f;
    fighters.forEach(fighter => {
      fighter.flash += STEP_SECONDS;
    });
    if (state.freeze > 0) {
      state.freeze -= STEP_SECONDS;
      fighters.forEach((fighter, i) => this.buttons(fighter, input[i], idle));
      return;
    }
    state.now += STEP_SECONDS;
    fighters.forEach((fighter, i) => this.buttons(fighter, input[i], idle));
    fighters.forEach((fighter, i) => this.advance(fighter, fighters[1 - i], input[i], idle));
    this.separate();
    // Both blades are checked before either result is applied, so two hits in the same step trade.
    if (state.phase === 'fight') {
      const lands = fighters.map(fighter => this.lands(fighter) && this.deals(fighter));
      lands.forEach((move, i) => {
        if (move) this.resolve(i, move);
      });
      fighters.forEach((fighter, i) => this.missed(fighter, i));
    }
    fighters.forEach((fighter, i) => this.fly(i));
    if (state.phase === 'fight') this.finish();
  }
  buttons(fighter, input, idle) {
    if (idle) {
      fighter.held = input.attack;
      fighter.block = false;
      fighter.queued = -9;
      fighter.opening = false;
      fighter.want = '';
      fighter.keys = input.dash | (input.roll << 1) | (input.jump << 2);
      fighter.sprint = false;
      fighter.asked = !!input.sprint;
      return;
    }
    if (input.attack && !fighter.held) {
      fighter.queued = this.s.now;
      fighter.heldFor = 0;
      fighter.toss = input.block && this.throws(fighter);
      if (fighter.state !== 'attack') fighter.lift = fighter.draw = fighter.drawFor = 0;
    }
    if (this.lofts(fighter, input)) fighter.lift = unpackLift(input);
    if (this.plunges(fighter, input) && input.dive >= 0) this.dives(fighter, input.yaw, input.dive);
    if (input.attack) fighter.heldFor += STEP_SECONDS;
    fighter.held = input.attack;
    if (!fighter.held) fighter.opening = false; // letting go makes it a tap, even if the button is pressed again
    if (input.block && !fighter.block) {
      // soft is only used by the AI: that block can never count as a parry
      fighter.window = input.soft
        ? -1
        : this.s.now - fighter.lastBlockAt < FIGHT_RULES.mashGap
          ? FIGHT_RULES.mashedWindow
          : FIGHT_RULES.parryWindow;
      fighter.blockAt = fighter.lastBlockAt = this.s.now;
      fighter.guardUntil = this.s.now + fighter.window; // a quick tap still covers the parry window
    }
    fighter.block = input.block;
    const dart = !!input.sprint;
    if (!dart) fighter.sprint = false;
    else if (!fighter.sprint && !fighter.asked && this.walks(fighter)) {
      fighter.sprint = true;
      this.waive(fighter);
      this.emit('sprint', this.s.f.indexOf(fighter), { way: this.way(input) });
    }
    fighter.asked = dart;
    const keys = input.dash | (input.roll << 1) | (input.jump << 2),
      fresh = keys & ~fighter.keys;
    fighter.keys = keys; // only a new press counts, and the direction is the one held at that moment
    if (fresh) {
      fighter.want = fresh & 1 ? 'dash' : fresh & 2 ? 'roll' : 'jump';
      fighter.wantAt = this.s.now;
      fighter.way = this.way(input);
    }
  }
  // Do the numbers for walking say how far up the throw goes? Only with the free camera, until the weapon leaves the hand. Dash, roll and
  // jump still need their direction.
  lofts(fighter, input) {
    return (
      fighter.state === 'attack' &&
      fighter.move === 'throw' &&
      fighter.armed &&
      !!input.loose &&
      !input.straight &&
      !(input.dash || input.roll || input.jump)
    );
  }
  // Is a jump attack still waiting for its place? Only with the free camera.
  plunges(fighter, input) {
    return (
      fighter.state === 'attack' &&
      fighter.move === 'jumpAttack' &&
      fighter.air >= 0 &&
      !fighter.aimed &&
      fighter.t < WEAPON_STATS[fighter.w].M.jumpAttack.hit &&
      this.s.now <= fighter.seeks &&
      !!input.loose &&
      !input.straight
    );
  }
  // The jump attack gets its direction and the metres to travel, and goes exactly there before the blow falls.
  dives(fighter, direction, want) {
    const steps = diveStepsBefore(fighter),
      distance = Math.max(0, Math.min(want, diveDistanceLeft(fighter)));
    Object.assign(fighter, { aimed: true, seeks: -1, face: direction, span: steps, spanV: distance / (steps * STEP_SECONDS) });
  }
  tall(foe) {
    return foe.giant ? 5.4 : 1.9;
  } // how high somebody is to a weapon that flies over them
  // Would attack throw the weapon now? Block has to be up for a while, and not have stopped anything just before, because then attack hits
  // back.
  throws(fighter) {
    return (
      fighter.armed &&
      fighter.block &&
      fighter.state === 'free' &&
      this.guarding(fighter) &&
      this.s.now - fighter.blockAt >= THROW_RULES.held - 1e-6 &&
      this.s.now - fighter.quietAt >= THROW_RULES.quiet
    );
  }
  // How much higher the ground is at a place than where the fighter threw the weapon from. Level in the arenas; the levels say, see
  // level-rules.js.
  under(fighter, x, z) {
    return this.liesAt(fighter, x, z) - this.liesAt(fighter, fighter.flyX, fighter.flyZ);
  }
  // For aiming, see aim.js. liesAt: how high the ground is there for the fighter. airy: can a weapon that the fighter throws fly over this
  // place? quarry: whom
  // fighter i's weapon could strike. bulk: how wide and how high the fighter of this index is to it. number: which one of all this fighter
  // is.
  liesAt(fighter, x, z) {
    return 0;
  }
  airy(fighter, x, z) {
    return this.open(x, z, fighter) > 0;
  }
  quarry(i) {
    const other = i === 1 ? 0 : 1,
      foe = this.s.f[other];
    return foe.state === 'dead' || this.immune(foe) ? [] : [other];
  }
  bulk(index) {
    const foe = this.s.f[index];
    return { wide: this.wide(foe), tall: this.tall(foe) };
  }
  number(foe) {
    return (this.all || this.s.f).indexOf(foe);
  }
  // The angle at which a throw that is not aimed by hand goes for the enemy's chest.
  chest(fighter, foe) {
    const distance = Math.max(1.5, Math.hypot(foe.x - fighter.x, foe.z - fighter.z) - THROW_RULES.ahead);
    return Math.max(
      -LIFT_RANGE.least,
      Math.min(
        LIFT_RANGE.most,
        Math.atan2(
          this.under({ ...fighter, flyX: fighter.x, flyZ: fighter.z }, foe.x, foe.z) +
            heightOf(foe) +
            THROW_RULES.chest * this.tall(foe) -
            THROW_RULES.height,
          distance,
        ),
      ),
    );
  }
  // A weapon that has lain on the floor for THROW_RULES.back seconds is in its owner's hand again, and gone from the floor.
  returns(fighter) {
    if (
      fighter.armed ||
      fighter.restAt < 0 ||
      this.s.now < fighter.restAt + THROW_RULES.back ||
      fighter.state !== 'free' ||
      fighter.health <= 0
    )
      return;
    this.rearm(fighter);
    this.emit('return', this.s.f.indexOf(fighter));
  }
  rearm(fighter) {
    fighter.armed = true;
    fighter.flyFor = fighter.restAt = -1;
    fighter.stuck = 0;
    fighter.toss = false;
  }
  way(input) {
    return input.forward || input.side ? (Math.round(Math.atan2(input.side, input.forward) / (Math.PI / 4)) + 8) % 8 : 4;
  }
  walks(fighter) {
    return (
      fighter.air < 0 &&
      !this.locked(fighter) &&
      !DODGE_MOVES[fighter.state] &&
      (fighter.state === 'free' || (this.free(fighter) && fighter.state !== 'attack' && fighter.state !== 'pickup'))
    );
  }
  // The sure hit after a parry is only for the normal first attack. A winner who does something else gives the other their block back.
  waive(fighter) {
    if (this.s.now >= fighter.riposteTill) return;
    fighter.riposteTill = -9;
    const prey = this.prey(fighter);
    if (prey) prey.guardLock = -9;
  }
  // Whom this fighter parried last.
  prey(fighter) {
    return this.s.f[1 - this.s.f.indexOf(fighter)];
  }
  // A block is no help against an attack that flashes, so from its flash on whoever was parried can move again, in time to dodge it, or to
  // parry a yellow one.
  spares(fighter) {
    const moveData = this.move(fighter);
    if (
      !flashesWarning(fighter) ||
      fighter.landed ||
      (fighter.move !== 'jumpAttack' && fighter.t < moveData.hit - SPECIAL.unparryable.flash.before * currentAttackSpeed(fighter) - 1e-6)
    )
      return;
    const prey = this.prey(fighter);
    if (prey && !prey.giant && prey.state === 'recoil' && this.locked(prey)) prey.lockUntil = prey.guardLock = this.s.now;
  }
  strides(fighter) {
    return FIGHT_RULES.run;
  } // how fast they go without sprinting, in metres a second
  // Sprinting forwards, or at most diagonally, and up to speed. angle is which way is forwards.
  rushing(fighter, angle) {
    const speed = Math.hypot(fighter.vx, fighter.vz);
    return (
      fighter.sprint &&
      speed >= SPECIAL.sprintSpeed &&
      fighter.vx * Math.sin(angle) + fighter.vz * Math.cos(angle) >= speed * Math.cos(Math.PI * 0.28)
    );
  }
  // Which way the player holds, as a direction on the ground, or [0, 0]. angle is which way is forwards.
  held(input, angle) {
    const size = Math.hypot(input.forward, input.side);
    return size < 0.2
      ? [0, 0]
      : [
          (Math.sin(angle) * input.forward - Math.cos(angle) * input.side) / size,
          (Math.cos(angle) * input.forward + Math.sin(angle) * input.side) / size,
        ];
  }
  // The feet leave the ground.
  lifts(fighter, input, idle) {
    fighter.air = 0;
    fighter.hard = false;
    fighter.sink = fighter.skid = 0;
    const speed = Math.hypot(fighter.vx, fighter.vz),
      [x, z] = idle ? [0, 0] : this.held(input, input.loose ? input.yaw : this.toward(fighter, this.s.f[1 - this.s.f.indexOf(fighter)]));
    if ((x || z) && speed < JUMP_RULES.hop) {
      fighter.vx = x * JUMP_RULES.hop;
      fighter.vz = z * JUMP_RULES.hop;
    }
    fighter.leap = Math.max(speed, x || z ? JUMP_RULES.hop : 0);
  }
  downs(fighter) {
    return fighter.dive < 0 ? fighter.air >= JUMP.land - JUMP.leave - 1e-6 : heightOf(fighter) <= 0;
  } // are they back on it?
  hangs(fighter) {
    return false;
  } // does a jump's clip wait, because the ground is further down?
  leaping(fighter) {
    return fighter.state === 'jump' ? fighter.t < JUMP.land : fighter.move === 'jumpAttack' && fighter.air >= 0;
  }
  // Which attack the button gives now, or '' if it has to wait. A press in a dash, roll or early jump is kept until its attack can start.
  strike(fighter, aim, angle = aim) {
    if (fighter.block && fighter.queued < fighter.blockAt) return '';
    if (fighter.state === 'pickup') return '';
    const from = fighter.armed && SPECIAL.from[fighter.state],
      now = this.s.now;
    if (fighter.queued >= 0 && this.kneels(fighter, this.s.f[1 - this.s.f.indexOf(fighter)], aim)) {
      const moveData = fighter.state === 'attack' && this.move(fighter); // a press during an earlier attack is kept for this
      if (
        from
          ? fighter.t >= from - 1e-6
          : moveData
            ? fighter.t >= (moveData.next ? moveData.chain : moveData.guard) - 1e-6
            : this.free(fighter) &&
              !(DODGE_MOVES[fighter.state] && fighter.t < DODGE_MOVES[fighter.state].act) &&
              fighter.queued > now - FIGHT_RULES.buffer
      )
        return 'critical';
    }
    if (from) return fighter.queued >= 0 && fighter.t >= from - 1e-6 ? fighter.state + 'Attack' : '';
    if (fighter.armed && fighter.state === 'jump' && fighter.air >= 0)
      return fighter.queued >= 0 && fighter.t >= SPECIAL.press[0] - 1e-6 && fighter.t <= SPECIAL.press[1] + 1e-6 ? 'jumpAttack' : '';
    if (
      !this.free(fighter) ||
      (DODGE_MOVES[fighter.state] && fighter.t < DODGE_MOVES[fighter.state].act) ||
      fighter.queued <= now - FIGHT_RULES.buffer
    )
      return '';
    return !fighter.armed ? 'punchR' : fighter.toss ? 'throw' : this.rushing(fighter, angle) ? 'sprintAttack' : 'slash1';
  }
  // Is the enemy on one knee, or with their back turned, near enough and in front? Then attack is a critical strike, which can no longer
  // miss once it has started.
  kneels(fighter, foe, angle) {
    return (
      fighter.armed &&
      fighter.air < 0 &&
      (foe.state === 'stagger'
        ? !foe.backed && foe.t <= this.kneelTill() + 1e-6 && this.dist() <= CRITICAL.from[fighter.w]
        : this.backs(fighter, foe)) &&
      Math.cos(this.toward(fighter, foe) - angle) >= Math.cos((CRITICAL.angle * Math.PI) / 180)
    );
  }
  // Is the fighter close behind this enemy? Not out of the first part of a dash or roll: those have attacks of their own.
  backs(fighter, foe) {
    return (
      !(DODGE_MOVES[fighter.state] && fighter.t < DODGE_MOVES[fighter.state].act) &&
      this.exposed(foe) &&
      this.dist() <= BACKSTAB.from[fighter.w] &&
      this.off(foe, fighter) >= Math.PI - BACKSTAB.behind
    );
  }
  // Can someone be struck from behind now? Not while they dodge, are in the air or on the floor, or are still reeling from another blow.
  exposed(foe) {
    return (
      ['free', 'attack', 'pickup'].includes(foe.state) && foe.air < 0 && foe.move !== 'jumpAttack' && !isSpinning(foe) && !this.immune(foe)
    );
  }
  // Whom fighter i would land a critical strike on by pressing attack now, or -1. angle: which way is forwards for them. The red circle
  // shows
  // it.
  marked(i, angle) {
    return this.as(i, () => {
      const fighter = this.s.f[this.opts.brawl || this.opts.pair ? 0 : i];
      return this.poised(fighter) ? this.victim(fighter, angle) : -1;
    });
  }
  victim(fighter, angle) {
    const i = this.s.f.indexOf(fighter);
    return this.kneels(fighter, this.s.f[1 - i], angle) ? 1 - i : -1;
  }
  poised(fighter) {
    return (
      this.s.phase === 'fight' &&
      !this.locked(fighter) &&
      (fighter.state === 'free' ||
        (fighter.state === 'attack' && !this.immune(fighter)) ||
        fighter.state === 'dash' ||
        fighter.state === 'roll')
    );
  }
  // They can do nothing from here on until it has landed.
  seize(foe) {
    this.set(foe, 'stagger', {
      backed: true,
      block: false,
      guardUntil: -9,
      queued: -9,
      want: '',
      clip: '',
      slide: 0,
      sprint: false,
      carry: 0,
      vx: 0,
      vz: 0,
    });
  }
  // Only losing the last of their health stops someone in a jump attack or a spin attack, until the weapon can no longer hit.
  steady(fighter) {
    return (
      (fighter.state === 'attack' && fighter.move === 'jumpAttack' && fighter.t < SPECIAL.steady.jumpAttack.until - 1e-6) ||
      isSpinning(fighter)
    );
  }
  executes(fighter) {
    return fighter.state === 'attack' && fighter.move === 'critical';
  }
  // From the first moment of a critical strike to the end of its animation nothing can touch whoever does it: no attack, no thrown weapon,
  // no grab. Asked for by Clarence. Not to be overridden: executes can be narrower.
  immune(fighter) {
    return fighter.state === 'attack' && fighter.move === 'critical';
  }
  // How much of the way out of each other the first has to go. Nobody shoves someone who can't be touched, only the one they strike holds
  // them off.
  yields(first, second, usual) {
    const holds = (one, other) => this.immune(one) && !this.immune(other) && other.state !== 'stagger' && other.state !== 'hit';
    return holds(first, second) ? 0 : holds(second, first) ? 1 : usual;
  }
  toward(fighter, foe) {
    return Math.atan2(foe.x - fighter.x, foe.z - fighter.z);
  }
  off(fighter, foe) {
    const angle = this.toward(fighter, foe) - fighter.face;
    return Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
  } // how far to the side of the fighter the other fighter is
  // The camera looks past the fighter's right shoulder, so an attack has to go a little to the right of the camera's direction to end up at
  // the reticle, in the middle of the screen: more for an enemy close by than for one far off.
  // This is the direction from the fighter, for a camera that looks along yaw. foe: whoever is nearest to the reticle.
  sight(fighter, foe, yaw, side = RETICLE_RULES.side) {
    return yaw - Math.atan2(side, this.depth(fighter, foe, yaw, side));
  }
  // How far ahead of the fighter the thing under the reticle is.
  depth(fighter, foe, yaw, side = RETICLE_RULES.side) {
    const x = foe.x - fighter.x,
      z = foe.z - fighter.z,
      sin = Math.sin(yaw),
      cos = Math.cos(yaw),
      ahead = x * sin + z * cos,
      beside = Math.abs(z * sin - x * cos - side) - (this.wide(foe) - THROW_RULES.body);
    if (ahead <= 0 || foe.state === 'dead') return RETICLE_RULES.far;
    const share = Math.max(0, Math.min(1, (beside - RETICLE_RULES.wide) / RETICLE_RULES.fade)),
      on = (1 - share * share * (3 - 2 * share)) * Math.min(1, ahead / 0.5);
    return 1 / (on / Math.max(RETICLE_RULES.least, ahead) + (1 - on) / RETICLE_RULES.far);
  }
  // The direction to send for a camera that stands somewhere else than RETICLE_RULES.side, on an upright phone or with a hill behind the
  // player, so
  // that attacks still end up at the reticle.
  trued(fighter, foe, yaw, side) {
    const way = this.sight(fighter, foe, yaw, side);
    let to = yaw;
    if (Math.abs(side - RETICLE_RULES.side) > 1e-3)
      for (let round = 0; round < 6; round++) to = way + Math.atan2(RETICLE_RULES.side, this.depth(fighter, foe, to));
    return to;
  }
  // Where a fighter's attacks and guard point, for these buttons. straight: along yaw itself, there is no camera behind it. A throw has
  // been aimed from the fighter already, by aim.js.
  heads(fighter, foe, input) {
    return !input.loose
      ? this.toward(fighter, foe)
      : input.straight || input.dive >= 0 || this.lofts(fighter, input)
        ? input.yaw
        : this.sight(fighter, foe, input.yaw);
  }
  // Is the enemy close enough to this direction, the one to the reticle, for an attack to turn to them? The ring turns gold by the same
  // rule.
  aims(fighter, foe, yaw) {
    const angle = this.toward(fighter, foe) - yaw,
      front = Math.cos(angle);
    return front >= Math.cos(FIGHT_RULES.aimArc) || (front > 0 && Math.abs(Math.sin(angle)) * this.dist() <= FIGHT_RULES.aimLine);
  }
  // Where an attack goes: to the enemy if they are near the aim or were just parried, otherwise exactly to the reticle. Throws get no help.
  goes(fighter, foe, angle) {
    return fighter.homing || (fighter.move !== 'throw' && this.aims(fighter, foe, angle)) ? this.toward(fighter, foe) : angle;
  }
  // Does the weapon touch the enemy? Straight ahead that is a matter of reach. To the side it has to pass through them.
  touches(fighter, foe, moveData) {
    if (this.dist() > moveData.reach || fighter.t > moveData.end + 1e-6) return false;
    const x = foe.x - fighter.x,
      z = foe.z - fighter.z,
      sin = Math.sin(fighter.face),
      cos = Math.cos(fighter.face),
      left = x * cos - z * sin,
      ahead = x * sin + z * cos;
    if (!moveData.turns && ahead > 0 && Math.abs(left) <= FIGHT_RULES.radius) return fighter.t >= (moveData.ahead ?? moveData.hit) - 1e-6;
    const row =
      fighter.t >= moveData.hit - 1e-6 &&
      moveData.blade?.[Math.min(moveData.blade.length - 1, Math.round((fighter.t - moveData.hit) / STEP_SECONDS))];
    if (!row) return false;
    for (let column = 0; column < row.length; column += 4) {
      const bladeX = row[column] / 100,
        bladeZ = row[column + 1] / 100,
        dx = row[column + 2] / 100 - bladeX,
        dz = row[column + 3] / 100 - bladeZ,
        share = Math.max(0, Math.min(1, ((left - bladeX) * dx + (ahead - bladeZ) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(left - bladeX - dx * share, ahead - bladeZ - dz * share) <= FIGHT_RULES.radius) return true;
    }
    return false;
  }
  turn(fighter, to, most) {
    const difference = Math.atan2(Math.sin(to - fighter.face), Math.cos(to - fighter.face));
    fighter.face += Math.max(-most, Math.min(most, difference));
  }
  start(fighter, move) {
    const foe = this.s.f[1 - this.s.f.indexOf(fighter)],
      after = move === 'slash1' && this.s.now < fighter.riposteTill,
      away = (foe.x - fighter.x) * fighter.vx + (foe.z - fighter.z) * fighter.vz < 0;
    if (fighter.loose && move === 'jumpAttack')
      fighter.face = this.aims(fighter, foe, fighter.aim) ? this.toward(fighter, foe) : fighter.aim; // its time to turn has passed
    if (after && away) fighter.vx = fighter.vz = 0; // sliding back would use up the step
    const back = move === 'critical' && foe.state !== 'stagger';
    if (move === 'critical') {
      fighter.face = this.toward(fighter, foe);
      fighter.vx = fighter.vz = 0;
      if (back) this.seize(foe);
    }
    const extra = after
      ? this.riposte(fighter, foe)
      : move === 'critical'
        ? criticalStep(
            fighter.w,
            this.dist() + foe.slide,
            curveAt(WEAPON_STATS[fighter.w].M.critical.root, WEAPON_STATS[fighter.w].M.critical.hit),
          )
        : 0;
    if (move === 'sprintAttack') fighter.vx = fighter.vz = 0; // its own travel replaces the slide
    fighter.carry = 0;
    if (move === 'dashAttack' || move === 'rollAttack') {
      const from = fighter.state,
        speed = (curveAt(PATH[from], fighter.t) - curveAt(PATH[from], fighter.t - STEP_SECONDS)) / STEP_SECONDS;
      this.brake(
        fighter,
        speed,
        fighter.heading,
        SPECIAL.carry[from] * (Math.cos(fighter.heading - fighter.face) < -1e-6 ? SPECIAL.carry.away : 1),
      );
    }
    Object.assign(fighter, {
      state: 'attack',
      move,
      t: move === 'jumpAttack' ? Math.min(fighter.t, SPECIAL.dive.from) : 0,
      landed: false,
      stopped: false,
      queued: -9,
      rootWas: 0,
      block: false,
      guardUntil: -9,
      clip: '',
      want: '',
      gap: 99,
      slip: '',
      extra,
      extraWas: 0,
      riposteTill: -9,
      homing: after || move === 'critical',
    });
    fighter.begun = fighter.t;
    fighter.still = 0;
    fighter.span = 0;
    fighter.seeks = -1;
    fighter.aimed = false;
    if (move === 'jumpAttack') {
      if (fighter.loose) fighter.seeks = this.s.now + DIVE_RULES.waits;
      else if (foe.state !== 'dead') this.dives(fighter, this.toward(fighter, foe), this.dist() - diveTipDistance(fighter));
    }
    this.emit('swing', this.s.f.indexOf(fighter), { move, since: fighter.t, ...(back && { back }) });
  }
  brake(fighter, speed, angle, time) {
    fighter.carry = fighter.carryFor = time;
    fighter.carryV = speed;
    fighter.carryA = angle;
  }
  spans(fighter) {
    return 1;
  } // how far a dash or roll goes, as a share of the fighters'. A mob's step aside is shorter
  leave(fighter, kind, angle) {
    this.waive(fighter);
    fighter.heading = angle - (fighter.way * Math.PI) / 4;
    fighter.face = angle;
    this.set(fighter, kind, { want: '', queued: -9, rootWas: 0, block: false, guardUntil: -9, clip: '', slide: 0 });
    this.emit(kind, this.s.f.indexOf(fighter), { way: kind === 'jump' ? -1 : fighter.way });
  }
  set(fighter, state, extra) {
    if (!['stagger', 'hit', 'dead'].includes(state)) fighter.backed = false;
    fighter.state = state;
    fighter.t = 0;
    fighter.move = '';
    if (extra) Object.assign(fighter, extra);
  }
  advance(fighter, foe, input, idle) {
    const state = this.s,
      me = state.f.indexOf(fighter),
      moves = WEAPON_STATS[fighter.w].M;
    if (clipStandsStill(fighter)) fighter.still += STEP_SECONDS;
    else if (!this.hangs(fighter))
      fighter.t += (STEP_SECONDS * currentAttackSpeed(fighter)) / (fighter.hard && fighter.state === 'jump' ? JUMP_RULES.heavy : 1);
    fighter.clipT += STEP_SECONDS;
    if (fighter.state === 'attack') {
      let moveData = moves[fighter.move];
      // The throw waits, drawn back, for as long as the button is held, and gathers strength.
      if (
        fighter.move === 'throw' &&
        fighter.armed &&
        fighter.held &&
        fighter.t >= THROW_RULES.draw.at &&
        fighter.t < THROW_RULES.release &&
        fighter.drawFor < THROW_RULES.draw.most
      ) {
        fighter.t = THROW_RULES.draw.at;
        fighter.drawFor += STEP_SECONDS;
        fighter.draw = Math.min(1, fighter.drawFor / THROW_RULES.draw.full);
      }
      // Tap or hold, for all three attacks of the combo: the first 0.15 s is shared, then a button still held turns the attack into the
      // charged one.
      if (fighter.opening && CHARGED_ATTACKS[fighter.move] && fighter.t >= FIGHT_RULES.tapHold * currentAttackSpeed(fighter)) {
        fighter.opening = false;
        if (fighter.held && fighter.heldFor >= FIGHT_RULES.tapHold - 1e-6) {
          fighter.move = CHARGED_ATTACKS[fighter.move];
          fighter.extra = 0;
          moveData = moves[fighter.move];
          this.emit('charge', me, { move: fighter.move });
        }
      }
      if (
        moveData.next &&
        fighter.t >= moveData.chain &&
        fighter.t < moveData.guard &&
        !this.kneels(fighter, foe, this.heads(fighter, foe, input)) &&
        (fighter.queued > state.now - FIGHT_RULES.buffer || (fighter.held && (moveData.punch || fighter.queued >= 0)))
      ) {
        fighter.combo++;
        this.start(fighter, moveData.next);
        fighter.opening = fighter.held;
      } // a new press that is still held waits for its turn
      else if (
        fighter.t >= moveData.total ||
        ((moveData.special || moveData.turns) &&
          fighter.t >= moveData.guard - 1e-6 &&
          !idle &&
          !this.locked(fighter) &&
          (input.block || input.forward || input.side))
      )
        this.set(fighter, 'free'); // nobody has to wait for the end of these four
      if (fighter.move === 'jumpAttack' && fighter.air >= 0 && fighter.dive < 0 && fighter.t >= SPECIAL.dive.from - 1e-6) {
        const late = fighter.air > SPECIAL.press[1] - JUMP.leave + 0.02,
          { h: height, v: speed } = jumpArc(late ? SPECIAL.dive.from - JUMP.leave : fighter.air),
          pull = diveGravity(height, speed);
        fighter.pull = late ? JUMP.fall : pull;
        fighter.dive = fighter.air;
        fighter.due = SPECIAL.dive.from + (speed + Math.sqrt(speed * speed + 2 * pull * height)) / pull;
      } // due: when on its clip the feet are down
      this.spares(fighter);
      // Each time round it can hit everyone once more.
      if (moveData.turns && fighter.move === SPIN_ATTACK.move)
        for (let turn = 0; turn < moveData.turns; turn++) {
          const at = moveData.hit + turn * moveData.turn;
          if (fighter.t >= at - 1e-6 && fighter.t - STEP_SECONDS * currentAttackSpeed(fighter) < at - 1e-6) {
            fighter.struck = 0;
            this.emit('whirl', me, { move: fighter.move, turn: turn });
          }
        }
      // For the view: when a falling weapon meets the floor, and when a critical strike's is pulled free again.
      const at = x => fighter.t >= x - 1e-6 && fighter.t - STEP_SECONDS < x - 1e-6;
      if (
        fighter.move === 'jumpAttack'
          ? at(IMPACT.jumpAttack.slam)
          : fighter.move === 'critical' && PLAYER_WEAPONS[fighter.w]?.critical.slams && at(moveData.hit + 0.06)
      )
        this.emit('slam', me, { move: fighter.move });
      if (fighter.move === 'critical' && at(moveData.free)) this.emit('pull', me);
    } else if (fighter.state === 'recoil' && !this.locked(fighter)) this.set(fighter, 'free');
    else if (fighter.state === 'hit') {
      const reaction = STRUCK_MOVES.includes(fighter.from) && REACTION_CLIPS[fighter.from];
      if (reaction) {
        const gone = curveAt(reaction.ch.root, fighter.t);
        this.push(fighter, fighter.heading, gone - fighter.rootWas);
        fighter.rootWas = gone;
      } // thrown back once the weapon comes out
      if (
        fighter.t >= fighter.hitFor ||
        (reaction && ((fighter.t >= reaction.block && fighter.block) || (fighter.t >= reaction.act && (input.forward || input.side))))
      )
        this.set(fighter, 'free');
    } else if (fighter.state === 'stagger' && fighter.backed) {
      if (!this.executes(foe)) this.set(fighter, 'free');
    } // whoever struck them has left the fight
    else if (fighter.state === 'stagger' && fighter.t >= FIGHT_RULES.stagger && !this.executes(foe)) {
      fighter.posture = 0;
      this.set(fighter, 'free');
    } else if (fighter.state === 'dash' || fighter.state === 'roll') {
      const kind = fighter.state,
        root = curveAt(PATH[kind], fighter.t);
      this.push(fighter, fighter.heading, (root - fighter.rootWas) * this.spans(fighter));
      fighter.rootWas = root;
      fighter.vx = fighter.vz = 0;
      if (fighter.t >= DODGE_MOVES[kind].total) this.set(fighter, 'free');
    } else if (fighter.state === 'jump') {
      if (fighter.air < 0 && fighter.t >= JUMP.leave && fighter.t < JUMP.land - 1e-6) this.lifts(fighter, input, idle);
      if (fighter.t >= JUMP.total || (fighter.t >= JUMP.act && !fighter.hard && !idle && (input.forward || input.side)))
        this.set(fighter, 'free');
    } // whoever keeps the direction held runs on a little sooner
    else if (fighter.state === 'pickup') {
      if (!fighter.armed && fighter.t >= PICKUP_TIMES.grab) this.rearm(fighter);
      if (fighter.t >= PICKUP_TIMES.total) this.set(fighter, 'free');
    }
    if (fighter.air >= 0) {
      fighter.air += STEP_SECONDS;
      if (this.downs(fighter)) {
        fighter.air = fighter.dive = -1;
        if (fighter.state === 'jump') fighter.t = Math.max(fighter.t, JUMP.land);
        this.emit('land', me, fighter.hard ? { hard: true } : {});
        if (fighter.move === 'jumpAttack' && !fighter.landed) {
          this.brake(fighter, Math.hypot(fighter.vx, fighter.vz), Math.atan2(fighter.vx, fighter.vz), SPECIAL.carry.dash);
          fighter.vx = fighter.vz = 0;
        }
      }
    } // someone hit in the air still has to come down
    const angle = input.loose ? input.yaw : this.toward(fighter, foe),
      aim = this.heads(fighter, foe, input);
    fighter.loose = input.loose;
    fighter.aim = aim; // which way is forwards for the feet, and for the weapon
    if (!idle && fighter.want && state.now - fighter.wantAt < FIGHT_RULES.buffer && this.canMove(fighter, fighter.want))
      this.leave(fighter, fighter.want, angle);
    // so the wait starts when the move ends, however it ends
    if (fighter.state === 'dash' || fighter.state === 'roll') fighter.coolAt = state.now + FIGHT_RULES.coolDown;
    if (!idle) {
      this.fetch(fighter);
      this.returns(fighter);
    }
    const strike = !idle && fighter.state !== 'dead' && this.strike(fighter, aim, angle);
    if (strike) {
      fighter.combo = strike === 'rollAttack' ? 2 : 1;
      fighter.opening = fighter.held && strike === 'slash1';
      this.start(fighter, strike);
    }
    if (fighter.state === 'attack' && fighter.move === 'throw' && fighter.armed && fighter.t >= THROW_RULES.release - 1e-6) {
      if (!fighter.loose) fighter.lift = this.chest(fighter, foe);
      this.release(fighter);
    }
    // Posture drains after a quiet spell, but never while block is held.
    if (
      fighter.state !== 'stagger' &&
      !DODGE_MOVES[fighter.state] &&
      !this.guarding(fighter) &&
      !fighter.sprint &&
      !SPECIAL_ATTACKS.includes(fighter.move) &&
      fighter.posture > 0 &&
      state.now - fighter.calmAt > FIGHT_RULES.recoverDelay
    )
      fighter.posture = Math.max(0, fighter.posture - (this.weak(fighter) ? FIGHT_RULES.recoverHurt : FIGHT_RULES.recover) * STEP_SECONDS);
    // Fighters always face each other unless locked in an attack, a stagger or defeat. A dash or roll can go past the other
    // fighter, so it keeps its facing until it can block again and then turns.
    const past = fighter.state === 'dash' || fighter.state === 'roll',
      free = this.walks(fighter);
    // a jump carries the sprint through, anything else ends it
    if (fighter.sprint && (idle || this.guarding(fighter) || (!free && fighter.state !== 'jump'))) fighter.sprint = false;
    if (fighter.backed) {
      if (fighter.state === 'hit' && fighter.t >= BACKSTAB[WEAPON_IDS.includes(fighter.w) ? 'back' : 'mob'])
        this.turn(fighter, aim, BACKSTAB.turn * STEP_SECONDS);
    } else if (fighter.state === 'stagger' && this.executes(foe))
      this.turn(fighter, this.toward(fighter, foe), FIGHT_RULES.turn * STEP_SECONDS);
    else if (past) {
      if (fighter.t >= DODGE_MOVES[fighter.state].block) this.turn(fighter, aim, 24 * STEP_SECONDS);
    } else if (fighter.loose) {
      const walking = free && !idle && (input.forward || input.side);
      if (this.guarding(fighter) || (fighter.state === 'attack' && fighter.t <= this.steers(fighter)))
        this.turn(fighter, fighter.state === 'attack' ? this.goes(fighter, foe, aim) : aim, FIGHT_RULES.face * STEP_SECONDS);
      else if (walking) this.turn(fighter, angle - Math.atan2(input.side, input.forward), FIGHT_RULES.turn * STEP_SECONDS);
    } else if (fighter.state !== 'stagger' && fighter.state !== 'dead' && !(fighter.state === 'attack' && fighter.t > this.steers(fighter)))
      fighter.face = angle;
    let wantedX = 0,
      wantedZ = 0;
    const whirls = isSpinning(fighter);
    if ((free || whirls) && !idle) {
      let ahead = input.forward,
        sideways = input.side;
      const size = Math.hypot(ahead, sideways);
      if (size > 1) {
        ahead /= size;
        sideways /= size;
      }
      const side = Math.max(0, Math.min(1, size ? (ahead / Math.hypot(ahead, sideways)) * Math.SQRT2 : 1)),
        top = whirls
          ? SPIN_ATTACK.pace
          : this.guarding(fighter)
            ? FIGHT_RULES.walk
            : fighter.sprint
              ? SPRINT.other + (SPRINT.forward - SPRINT.other) * side
              : this.strides(fighter);
      wantedX = (Math.sin(angle) * ahead - Math.cos(angle) * sideways) * top;
      wantedZ = (Math.cos(angle) * ahead + Math.sin(angle) * sideways) * top;
    }
    let pull = FIGHT_RULES.accel;
    const [heldX, heldZ] = idle || fighter.state !== 'jump' ? [0, 0] : this.held(input, angle);
    if (this.leaping(fighter)) {
      wantedX = fighter.vx;
      wantedZ = fighter.vz;
      if ((heldX || heldZ) && fighter.air >= 0 && fighter.skid <= 0) {
        const top = Math.max(fighter.leap, JUMP_RULES.hop);
        wantedX += heldX * JUMP_RULES.steer * STEP_SECONDS;
        wantedZ += heldZ * JUMP_RULES.steer * STEP_SECONDS;
        const speed = Math.hypot(wantedX, wantedZ);
        if (speed > top) {
          wantedX *= top / speed;
          wantedZ *= top / speed;
        }
      }
    } // the speed at take-off, with a little steering
    // a run goes on through the landing
    else if (!fighter.hard && fighter.vx * heldX + fighter.vz * heldZ > 0.5 * Math.hypot(fighter.vx, fighter.vz)) pull = JUMP_RULES.keeps;
    if (fighter.span > 0) {
      if (fighter.state !== 'attack' || fighter.move !== 'jumpAttack' || fighter.air < 0) fighter.span = 0;
      else {
        fighter.vx = wantedX = Math.sin(fighter.face) * fighter.spanV;
        fighter.vz = wantedZ = Math.cos(fighter.face) * fighter.spanV;
      }
    } // the dive to its place
    const dx = wantedX - fighter.vx,
      dz = wantedZ - fighter.vz,
      change = Math.hypot(dx, dz),
      factor = change ? Math.min(1, (pull * STEP_SECONDS) / change) : 0;
    fighter.vx += dx * factor;
    fighter.vz += dz * factor;
    fighter.x += fighter.vx * STEP_SECONDS;
    fighter.z += fighter.vz * STEP_SECONDS;
    if (fighter.span > 0 && !--fighter.span) fighter.vx = fighter.vz = 0;
    if (fighter.carry > 0) {
      if (fighter.state !== 'attack' || fighter.landed) fighter.carry = 0;
      else if (fighter.t > 0) {
        const braked = Math.min(STEP_SECONDS, fighter.carry);
        const on = ((fighter.carryV * (fighter.carry - braked / 2)) / fighter.carryFor) * braked;
        this.push(fighter, fighter.carryA, Math.cos(fighter.carryA - fighter.face) * on > 0 ? this.spaced(fighter, foe, on) : on);
        fighter.carry = fighter.carry - braked > 1e-6 ? fighter.carry - braked : 0;
      }
    }
    if (fighter.state === 'attack' && !fighter.stopped && !(fighter.landed && moves[fighter.move].special)) {
      const root = curveAt(moves[fighter.move].root, fighter.t);
      let step = this.spaced(fighter, foe, root - fighter.rootWas);
      fighter.rootWas = root;
      this.push(fighter, fighter.face, step);
      if (fighter.extra) {
        const share = Math.max(
            0,
            Math.min(1, (fighter.t - 0.03) / (moves[fighter.move].hit - (fighter.move === 'critical' ? 0.08 : 0.06))),
          ),
          extra = fighter.extra * share * share * (3 - 2 * share);
        this.push(fighter, fighter.face, extra - fighter.extraWas);
        fighter.extraWas = extra;
      }
    }
    if (fighter.slide > 0) {
      const slid = Math.min(fighter.slide, 1.6 * STEP_SECONDS);
      fighter.slide -= slid;
      this.push(fighter, this.away(fighter, foe), slid);
    }
  }
  // How far the step of an attack goes at this moment. It ends where the edge, the point or the blade meets the enemy (meets of the move,
  // see weapon-classes.js) instead of carrying the fighter on until only the shaft or the fist does. Nobody is moved back for it: where a
  // player stands is up to them.
  spaced(fighter, foe, step) {
    const at = this.move(fighter).meets;
    return step > 0 && at && !fighter.landed && Math.cos(this.toward(fighter, foe) - fighter.face) > Math.SQRT1_2
      ? Math.min(step, Math.max(0, this.dist() - at))
      : step;
  }
  steers(fighter) {
    return fighter.move === 'jumpAttack' && fighter.aimed ? -1 : fighter.move === 'throw' ? THROW_RULES.release : 0.3;
  } // how far into an attack it can still be aimed
  // ---------- the weapon out of the hand ----------
  release(fighter) {
    fighter.armed = false;
    fighter.thrown = true;
    fighter.toss = false;
    fighter.passed = '';
    fighter.flyFor = 0;
    fighter.flyA = fighter.face;
    fighter.flyP = fighter.lift;
    fighter.flyK = fighter.draw;
    fighter.flyX = fighter.x;
    fighter.flyZ = fighter.z;
    fighter.restAt = -1;
    fighter.stuck = 0;
    this.emit('release', this.s.f.indexOf(fighter));
  }
  // It falls to a spot this far along its path, always where its owner can get to it.
  drops(fighter, along) {
    const sin = Math.sin(fighter.flyA),
      cos = Math.cos(fighter.flyA),
      spot = { x: fighter.flyX + sin * along, z: fighter.flyZ + cos * along },
      at = flight(fighter.w, fighter.flyFor, fighter.flyP, fighter.flyK);
    this.keep(spot, THROW_RULES.inside);
    fighter.fallX = fighter.flyX + sin * at.along;
    fighter.fallZ = fighter.flyZ + cos * at.along;
    fighter.fallY = at.y;
    fighter.restX = spot.x;
    fighter.restZ = spot.z;
    fighter.restAt = this.s.now + THROW_RULES.fall;
  }
  fly(i) {
    const fighter = this.s.f[i];
    if (fighter.flyFor < 0 || fighter.restAt >= 0) return;
    const sin = Math.sin(fighter.flyA),
      cos = Math.cos(fighter.flyA),
      was = flight(fighter.w, fighter.flyFor, fighter.flyP, fighter.flyK);
    fighter.flyFor += STEP_SECONDS;
    let now = flight(fighter.w, fighter.flyFor, fighter.flyP, fighter.flyK);
    if (this.meets(i, was.along, now)) return;
    const x = fighter.flyX + sin * now.along,
      z = fighter.flyZ + cos * now.along,
      // on the ground, which may be higher or lower than where it was thrown
      down = now.y <= this.under(fighter, x, z) + THROW_RULES.rest.lie + 1e-9 || fighter.flyFor > 8;
    // It stops where it touches the ground, not where the step ends: a fast one covers a quarter of a metre in that time.
    if (down) {
      const over = (place, atX, atZ) => place.y - this.under(fighter, atX, atZ) - THROW_RULES.rest.lie,
        before = over(was, fighter.flyX + sin * was.along, fighter.flyZ + cos * was.along),
        after = over(now, x, z);
      if (before > 0 && after < 0) {
        fighter.flyFor -= (STEP_SECONDS * after) / (after - before);
        now = flight(fighter.w, fighter.flyFor, fighter.flyP, fighter.flyK);
      }
    }
    if (down || this.open(x, z, fighter) <= 0) {
      this.emit('miss', i, { move: 'throw', through: fighter.passed });
      this.drops(fighter, now.along + (down ? THROW_RULES.skid : 0));
    }
  }
  // Does fighter i's flying weapon strike the enemy on this stretch of its way? was: how far it had come; now: where it is.
  meets(i, was, now) {
    const state = this.s,
      fighter = state.f[i],
      foe = state.f[1 - i],
      sin = Math.sin(fighter.flyA),
      cos = Math.cos(fighter.flyA),
      dx = foe.x - fighter.flyX,
      dz = foe.z - fighter.flyZ,
      along = dx * sin + dz * cos,
      side = dx * cos - dz * sin;
    if (
      state.phase === 'fight' &&
      foe.state !== 'dead' &&
      !this.immune(foe) &&
      Math.hypot(along - Math.max(was, Math.min(now.along, along)), side) <= THROW_RULES.size + this.wide(foe) &&
      now.y - THROW_RULES.size <= this.under(fighter, foe.x, foe.z) + heightOf(foe) + this.tall(foe)
    ) {
      const feet = this.under(fighter, foe.x, foe.z) + heightOf(foe),
        safe = DODGE_MOVES[foe.state]?.safe,
        over = foe.air >= 0 && feet >= now.y + THROW_RULES.size;
      if (over || (safe && foe.t >= safe[0] - 1e-6 && foe.t <= safe[1] + 1e-6)) fighter.passed = over ? 'jump' : foe.state;
      else {
        const was = flight(fighter.w, fighter.flyFor - STEP_SECONDS, fighter.flyP, fighter.flyK),
          share = Math.max(0, Math.min(1, (along - was.along) / (now.along - was.along || 1))),
          up = was.y + (now.y - was.y) * share - feet;
        fighter.head = up >= THROW_RULES.headFrom * this.tall(foe);
        const how = this.resolve(i, 'throw');
        fighter.head = false;
        if (foe.state === 'dead') this.sticks(fighter, foe, up);
        else this.drops(fighter, along + THROW_RULES.rest[how]);
        return true;
      }
    }
    return false;
  }
  // It killed them and stays in their body, asked for by Clarence, until it is picked up there or comes back by itself. up: how high above
  // their feet it struck.
  sticks(fighter, foe, up) {
    const spot = { x: foe.x, z: foe.z };
    this.keep(spot, THROW_RULES.inside);
    fighter.stuck = this.number(foe) + 1;
    fighter.stuckY = up;
    fighter.fallX = fighter.restX = spot.x;
    fighter.fallZ = fighter.restZ = spot.z;
    fighter.fallY = up;
    fighter.restAt = this.s.now;
  }
  // Only the owner can pick it up: by walking over it, or in passing with a roll.
  fetch(fighter) {
    if (
      fighter.armed ||
      fighter.restAt < 0 ||
      this.s.now < fighter.restAt ||
      fighter.air >= 0 ||
      this.locked(fighter) ||
      Math.hypot(fighter.x - fighter.restX, fighter.z - fighter.restZ) > THROW_RULES.pick
    )
      return;
    const rolls = fighter.state === 'roll';
    if (!rolls && fighter.state !== 'free') return;
    if (rolls) this.rearm(fighter);
    else {
      this.set(fighter, 'pickup', { queued: -9, want: '', clip: '' });
      fighter.vx = fighter.vz = 0;
    }
    this.emit('pickup', this.s.f.indexOf(fighter));
  }
  push(fighter, angle, distance) {
    fighter.x += Math.sin(angle) * distance;
    fighter.z += Math.cos(angle) * distance;
  }
  separate() {
    const [first, second] = this.s.f,
      distance = this.dist() || 0.001,
      over = 2 * FIGHT_RULES.radius - distance;
    if (over > 0 && first.state !== 'dead' && second.state !== 'dead') {
      const directionX = (second.x - first.x) / distance,
        // Someone dashing, rolling, jumping or lunging is stopped by the other fighter and doesn't shove them.
        directionZ = (second.z - first.z) / distance;
      const mover = fighter => !!DODGE_MOVES[fighter.state] || fighter.state === 'attack',
        firstMoves = mover(first),
        secondMoves = mover(second),
        firstShare = this.yields(first, second, firstMoves === secondMoves ? 0.5 : firstMoves ? 1 : 0),
        secondShare = 1 - firstShare;
      first.x -= directionX * over * firstShare;
      first.z -= directionZ * over * firstShare;
      second.x += directionX * over * secondShare;
      second.z += directionZ * over * secondShare;
    }
    for (const fighter of this.s.f) this.keep(fighter, 0);
  }
  // Moves a point back to at least this far inside the edge of the floor.
  keep(place, inside) {
    const { arena, walls } = ARENA_FLOORS[this.s.map],
      far = arena - inside;
    if (walls) {
      for (let round = 0; round < 2; round++)
        for (const [x, z] of NORMALS[walls]) {
          const over = place.x * x + place.z * z - far;
          if (over > 0) {
            place.x -= over * x;
            place.z -= over * z;
          }
        }
      return;
    } // twice, so that a corner settles
    const distance = Math.hypot(place.x, place.z);
    if (distance > far) {
      place.x *= far / distance;
      place.z *= far / distance;
    }
  }
  lands(fighter) {
    if (fighter.state !== 'attack' || fighter.landed || fighter.move === 'throw') return false;
    const moveData = this.move(fighter);
    if (moveData.sure) return fighter.t >= moveData.hit - 1e-6;
    return this.touches(fighter, this.s.f[1 - this.s.f.indexOf(fighter)], moveData) && !this.dodged(fighter, moveData);
  }
  deals(fighter) {
    return fighter.move;
  } // the name of the blow that lands
  // A wide sweep gives ahead, when it reaches someone straight in front. Fighters face each other, so that is when it can hit.
  // Notes why a swing hit nobody, for the inspect mode and the fight log. It changes nothing in the fight.
  missed(fighter, i) {
    if (fighter.state !== 'attack' || fighter.landed || fighter.gap < 0 || fighter.move === 'throw' || fighter.move === 'critical') return;
    const moveData = this.move(fighter),
      distance = this.dist(),
      foe = this.s.f[1 - i];
    if (fighter.t >= (moveData.ahead ?? moveData.hit) - 1e-6 && fighter.t <= moveData.end + 1e-6) {
      fighter.gap = Math.min(fighter.gap, distance);
      if (distance <= moveData.reach)
        fighter.slip = this.immune(foe) ? 'critical' : this.dodged(fighter, moveData) ? foe.state : fighter.slip || 'wide';
    } else if (fighter.t > moveData.end) {
      this.emit('miss', i, { move: fighter.move, dist: fighter.gap, reach: moveData.reach, through: fighter.slip });
      fighter.gap = -1;
    }
  }
  dodged(fighter, moveData) {
    const foe = this.s.f[1 - this.s.f.indexOf(fighter)],
      safe = DODGE_MOVES[foe.state]?.safe;
    if (this.immune(foe)) return true;
    if (safe) return foe.t >= safe[0] - 1e-6 && foe.t <= safe[1] + 1e-6;
    if (foe.move === 'jumpAttack')
      // in a dive only while the feet are as high as the latest jump that clears it
      return foe.air >= 0 && !!moveData.clears && heightOf(foe) >= jumpArc(moveData.clears[1] - JUMP.leave + moveData.end - moveData.hit).h;
    const clear = this.leaping(foe) && moveData.clears,
      press = foe.t - (fighter.t - (moveData.ahead ?? moveData.hit)) / currentAttackSpeed(fighter);
    return !!clear && press >= clear[0] - 1e-6 && press <= clear[1] + 1e-6;
  }
  resolve(i, move) {
    return this.infects(i, move, this.outcome(i, move));
  }
  outcome(i, move) {
    const state = this.s,
      fighter = state.f[i],
      foe = state.f[1 - i],
      moveData = this.blow(fighter, move),
      far = move === 'throw',
      dist = far ? Math.hypot(foe.x - fighter.flyX, foe.z - fighter.flyZ) : this.dist(),
      pressed = state.now - foe.blockAt,
      window = foe.window,
      was = foe.state,
      jump = move === 'jumpAttack' && IMPACT.jumpAttack,
      sure = move === 'critical',
      parry = pressed <= window,
      guards = this.guarding(foe) && this.off(foe, far ? { x: fighter.flyX, z: fighter.flyZ } : fighter) <= FIGHT_RULES.guardArc,
      red = !!moveData.red,
      apart = far || !!moveData.ranged,
      toll = moveData.parried ?? WEAPON_STATS[fighter.w].parried;
    if (!far) fighter.landed = true; // apart: whoever did it is out of reach of the one who parries
    const head = far && fighter.head,
      damage = head ? Math.round(moveData.damage * THROW_RULES.head) : moveData.damage,
      cost = moveData.posture,
      posture = cost * FIGHT_RULES.blockCost;
    if (guards && !red && (parry || !moveData.yellow)) {
      // yellow: only a parry helps
      foe.calmAt = foe.quietAt = state.now;
      if (!apart && (parry || !moveData.turns)) {
        fighter.stopped = true;
        fighter.vx = fighter.vz = 0;
      }
      if (parry) {
        foe.lastBlockAt = -9;
        fighter.calmAt = state.now;
        fighter.posture += toll;
        state.freeze = Math.max(state.freeze, FIGHT_RULES.parryPause);
        foe.clip = moveData.parry;
        foe.clipT = 0;
        foe.lockUntil = foe.guardLock = -9;
        const broke = fighter.posture >= this.full(fighter);
        this.emit('parry', 1 - i, { move, broke, dist, pressed, window, posture: toll });
        if (!apart) fighter.slide = broke ? 0.2 : 0.25; // a thrower is too far away to be thrown back or caught
        if (broke) this.breaks(i);
        else if (!apart) {
          const lock = lockAfterParry(WEAPON_STATS[foe.w].M.slash1.hit),
            till = state.now + lock;
          this.set(fighter, 'recoil', { from: moveData.parry, lockFor: lock, lockUntil: till, guardLock: till });
          foe.riposteTill = till;
        }
      } else {
        foe.posture += posture;
        foe.clip = 'jolt';
        state.freeze = Math.max(state.freeze, this.weight(fighter, moveData, true));
        foe.clipT = 0;
        foe.slide = moveData.turns ? SPIN_ATTACK.push : 0.15;
        const broke = foe.posture >= this.full(foe);
        this.emit('block', 1 - i, { move, broke, dist, pressed, window, posture });
        if (broke) this.breaks(1 - i);
      }
      return parry ? 'parry' : 'block';
    }
    if (!this.opts.endless) foe.health = Math.max(0, foe.health - damage);
    state.freeze = Math.max(
      state.freeze,
      sure
        ? IMPACT.critical.pause
        : jump
          ? jump.pause[fighter.w]
          : isSpinning(foe)
            ? SPIN_ATTACK.pause
            : this.steady(foe)
              ? SPECIAL.steady.jumpAttack.pause
              : this.weight(fighter, moveData),
    );
    foe.flash = 0;
    const steady = this.steady(foe),
      [duration, guard] =
        moveData.turns && !moveData.heavy
          ? [moveData.turn + SPIN_ATTACK.after, moveData.turn + SPIN_ATTACK.after]
          : moveData.punch
            ? [FIGHT_RULES.light[1], FIGHT_RULES.light[1]]
            : moveData.heavy
              ? FIGHT_RULES.heavy
              : FIGHT_RULES.light;
    if (moveData.special) fighter.vx = fighter.vz = 0;
    // A clean hit costs posture too, but not in a stagger. In a jump attack that goes on, the bar stops just short of full.
    const before = foe.posture;
    if (!sure && foe.state !== 'stagger' && foe.health > 0) {
      foe.calmAt = state.now;
      foe.posture = Math.min(before + cost * FIGHT_RULES.hitCost, steady ? Math.max(before, this.full(foe) - 1) : Infinity);
    }
    const broke = foe.posture >= this.full(foe) && foe.state !== 'stagger' && foe.health > 0;
    this.emit('hit', 1 - i, {
      move,
      damage,
      heavy: moveData.heavy,
      dist,
      was,
      steady: steady && foe.health > 0,
      posture: foe.posture - before,
      broke,
      ...(guards && { guard: true }),
      ...(sure && foe.backed && { back: true }),
      ...(head && { head: true }),
    });
    if (steady && foe.health > 0) return 'hit'; // it costs health, and the jump attack goes on
    foe.guardLock = -9;
    foe.vx = foe.vz = 0;
    if (foe.health <= 0) {
      foe.slide = 0;
      this.set(foe, 'dead', { block: false });
      return 'hit';
    }
    if (sure) {
      const from = IMPACT.critical.hurt[fighter.w],
        reaction = REACTION_CLIPS[from];
      if (!foe.backed) foe.posture = 0;
      foe.slide = 0;
      // it ends the stagger. heading is where the other faces, so that the clip's way back is away from the blow
      foe.heading = fighter.face + Math.PI;
      this.set(foe, 'hit', {
        hitFor: reaction.total,
        hitGuard: reaction.block,
        from,
        rootWas: 0,
        lockUntil: state.now + reaction.act,
        queued: -9,
      });
      return 'hit';
    }
    if (foe.state === 'stagger') return 'hit';
    foe.backed = false;
    if (broke) {
      this.breaks(1 - i);
      return 'hit';
    }
    foe.slide =
      moveData.turns && !moveData.heavy
        ? SPIN_ATTACK.push
        : (moveData.weight?.push || IMPACT.weight.push[moveData.punch ? 'bare' : fighter.w] || [0.2, 0.3])[+!!moveData.heavy];
    this.set(foe, 'hit', {
      hitFor: duration,
      hitGuard: guard,
      from: jump ? jump.hurt : moveData.heavy ? 'hitH' : moveData.parry === 'parryL' ? 'hitL' : 'hitR',
      queued: -9,
    });
    return 'hit';
  }
  // ---------- status effects, see effects.js ----------
  most(fighter) {
    return fighter.most || FIGHT_RULES.health;
  } // full health
  unharmed(i) {
    return false;
  } // whether nothing can harm this fighter, as in God mode
  // What this attack leaves behind besides its damage, such as { poison:35 }. A block lets a part of it through, a parry nothing.
  gives(fighter, move) {
    return this.blow(fighter, move).gives;
  }
  infects(i, move, how) {
    const hurts = how === 'hit' || how === 'burn',
      doses = (hurts || how === 'block') && this.gives(this.s.f[i], move);
    if (hurts) this.s.f[1 - i].cause = this.blow(this.s.f[i], move).kind || '';
    for (const id in doses || {}) this.affects(1 - i, id, doses[id] * (how === 'block' ? EFFECTS[id].blocked : 1));
    return how;
  }
  affects(i, id, much) {
    const fighter = this.s.f[i];
    if (!much || this.unharmed(i) || fighter.state === 'dead' || fighter.health <= 0 || !addDose(fighter, much, id)) return false;
    this.emit(EFFECTS[id].tells.on, i);
    return true;
  }
  // What it does to fighter i in one step.
  sickens(i) {
    const fighter = this.s.f[i];
    if (!hasEffects(fighter)) return;
    if (fighter.state === 'dead') return cureEffects(fighter);
    for (const id in EFFECTS) {
      const damage = advanceEffects(fighter, STEP_SECONDS, this.most(fighter), id);
      if (!damage || fighter.health <= 0 || this.unharmed(i) || this.opts.endless) continue;
      fighter.health = Math.max(0, fighter.health - damage);
      fighter.cause = id;
      this.emit(EFFECTS[id].tells.tick, i, { damage });
      if (fighter.health <= 0 && fighter.state !== 'held') {
        fighter.slide = 0;
        fighter.vx = fighter.vz = 0;
        this.set(fighter, 'dead', { block: false });
        return cureEffects(fighter);
      }
    }
  }
  ails() {
    if (this.s.phase === 'fight')
      this.s.f.forEach((fighter, i) => {
        if (!fighter.gone) this.sickens(i);
      });
  }
  breaks(i) {
    const fighter = this.s.f[i];
    fighter.posture = this.full(fighter);
    fighter.slide = 0.2;
    this.set(fighter, 'stagger');
    fighter.block = fighter.backed = false;
    this.emit('break', i);
  }
  get pausing() {
    return FIGHT_RULES.roundEnd;
  } // seconds between the end of a round and what follows
  finish() {
    const state = this.s,
      dead = state.f.map(fighter => fighter.state === 'dead');
    if (!dead[0] && !dead[1]) return;
    state.winner = dead[0] && dead[1] ? -1 : dead[0] ? 1 : 0;
    state.last = state.winner;
    if (state.winner >= 0) state.wins[state.winner]++; // if both fall together the round is played again
    state.phase = 'end';
    state.t = 0;
    this.emit('ko', state.winner);
  }
}

export const currentRound = state =>
  state.wins.reduce((sum, wins) => sum + wins, 0) + ((state.phase === 'end' && state.winner >= 0) || state.phase === 'over' ? 0 : 1);
export const REACTION_LENGTHS = REACTION_CLIPS; // reaction clip lengths, for the view
