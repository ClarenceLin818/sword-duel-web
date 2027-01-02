// Weapon classes and their variants, asked for by Clarence, 30 Dec 2026: "weapons should share similar classes and attributes", "a Large
// Sword or Katana will be variants of a Sword", "shared across all characters". Nothing but numbers and words here, and it knows nobody.
//
// Four layers. A CLASS has the basic moves: their order, the rhythm of each, the side it is parried from, the sound and how it hurts. A
// VARIANT is one weapon of it: how fast it is as a whole, how heavy, and at most a few moves with a shape of their own.
// Whoever CARRIES it brings damage and posture (numbers.js, for players weapons.js), his body and the attacks that only he has. How it
// looks is a model and nothing else.
// So a change to a move here reaches everybody with a weapon of that class, and nobody can have the same blow with another wait: a variant
// only makes a whole move faster or slower. test/weapon-classes.test.mjs checks that for all of them.
//
// meets: an enemy with it steps up or back while he winds up, so that the part that strikes meets the body and not the haft (Clarence, 31
// Dec 2026): so many metres beyond the middle of that part the middle of the player stands at the hit. A player's own step ends there too,
// but nobody moves a player back. Where that part is comes from the clips, see STRIKE_DISTANCES in blades.js; how an enemy steps:
// SPACING_RULES
// and
// ScoutSim in scout.js; a player: spaced in sim.js.
//
// A move: name. side: which parry stops it best. hit, end: from when to when it can hit. chain: when the next one of the combo starts.
// guard: when a block is possible again. total: when it is over. Seconds, for a variant of speed 1.
// heavy: it hurts like a heavy blow when it ends a combo. ahead: when a sweeping blade is straight ahead. last: it ends a player's combo;
// chain is only for enemies who go on after it.
//
// rest: how a player, or the plain enemy with it, stands ready and holds a block with it: hips p, chest c, right fist g, where the weapon
// points d and its edge e, and how far below it the left fist is, hs (metres; the letters are explained at the top of moves.js). Others may
// stand in a way of their own.
// hold: how the hands go in a blow of a player's. They circle the shoulders on long arms, in front of the chest, and never pass the neck.
//   arms: how straight, 1 is stretched. low: metres under the shoulders in a level swing, and down at the end of a chop. ahead: most
//   degrees the hands run ahead of the chest or trail it. So that the reach stays, the body stays back in the blow: away metres, upright
//   degrees.
//   lift: how much of the hands' own rise and fall a level swing keeps. line: a thrust runs this far under the shoulders, a little upwards.
//   widen: degrees that a level swing is wound up further than its keys. floor: how low the head of the weapon may come. most: metres the
//   hands may be from the neck.
// The limits for everybody's arms, big and small, whatever they do, are in handling.js.
//
// weight: seconds both freeze on a clean hit and on a blocked one, and metres the one who was hit slides back, [normal, heavy]. A variant
// may have its own.
const LIGHT = { hit: 0.08, block: 0.03, push: [0.2, 0.3] },
  MEDIUM = { hit: 0.12, block: 0.05, push: [0.3, 0.4] },
  HEAVY = { hit: 0.16, block: 0.07, push: [0.4, 0.5] },
  WOOD = { hit: 'woodhit', block: 'woodblock', parry: 'woodparry' };
// BLUNT: the blows of the Stick. The other blunt weapons have the same three, each class in a time of its own: long says how many times as
// long everything takes. A class can get any other time for one of its blows by writing it after the blunt(...).
// follow, followback: out of the blow before it, with the other stick or an arm that is already wound up, so it needs less time. Only for
// whoever has more than three blows, see attackNumbersOf.
const BLUNT = {
  slash1: { side: 'parryL', hit: 0.405, end: 0.495, chain: 0.558, guard: 0.684, total: 0.99 },
  slash2: { side: 'parryR', hit: 0.315, end: 0.405, chain: 0.468, guard: 0.594, total: 0.9 },
  slash3: { side: 'parryL', hit: 0.495, end: 0.585, guard: 0.99, total: 1.26, heavy: true, last: true },
  follow: { side: 'parryL', hit: 0.243, end: 0.333, chain: 0.369, guard: 0.495, total: 0.81 },
  followback: { side: 'parryR', hit: 0.243, end: 0.333, chain: 0.369, guard: 0.495, total: 0.81 },
};

const bluntMoves = (timeFactor, names) =>
  Object.fromEntries(
    Object.entries(BLUNT)
      .filter(([moveName]) => timeFactor === 1 || !/^follow/.test(moveName))
      .map(([moveName, move]) => [
        moveName,
        {
          name:
            names[['slash1', 'slash2', 'slash3'].indexOf(moveName)] ||
            (moveName === 'follow' ? 'Follow-up from the right' : 'Follow-up from the left'),
          ...Object.fromEntries(
            Object.entries(move).map(([field, value]) => [field, typeof value === 'number' ? +(value * timeFactor).toFixed(4) : value]),
          ),
        },
      ]),
  );
// How a two-handed club stands ready: hanging in front of the thighs on long arms, its head up and ahead.
const CLUBBED = {
  guard: { p: [0, -0.08, 0], c: [5, -4, 0], g: [0.08, 0.64, 0.42], d: [-0.2, 0.58, 0.79], e: [0, -0.79, 0.58], hs: 0.19 },
  block: { p: [0, -0.12, -0.04], c: [4, -8, 0], g: [0.13, 0.9, 0.42], d: [-0.22, 0.96, 0.16], e: [-0.2, -0.2, 0.96], hs: 0.2 },
};

export const WEAPON_CLASSES = {
  sword: {
    name: 'Sword',
    hurts: 'sword',
    sounds: null,
    meets: 0.12, // null: metal, as in audio.js
    rest: {
      guard: { p: [0, -0.06, 0], c: [4, 8, 0], g: [0.03, 0.6, 0.34], d: [-0.04, 0.45, 0.89], e: [0, -0.89, 0.45], hs: 0.14 },
      block: { p: [0, -0.1, -0.04], c: [2, -6, 0], g: [0.05, 0.86, 0.4], d: [-0.42, 0.88, 0.2], e: [0.1, -0.2, 1], hs: 0.14 },
    },
    hold: { arms: 0.9, low: 0.32, lift: 0.4, down: 0.44, ahead: 35, most: 0.52, away: 0.05, upright: 8, floor: 0.1, line: 0.1, widen: 28 },
    moves: {
      slash1: { name: 'Shoulder cut', side: 'parryL', hit: 0.4, end: 0.5, chain: 0.55, guard: 0.65, total: 0.95 },
      slash2: { name: 'Backhand', side: 'parryR', hit: 0.3, end: 0.4, chain: 0.45, guard: 0.55, total: 0.85 },
      slash3: { name: 'Overhead cut', side: 'parryL', hit: 0.45, end: 0.55, guard: 0.95, total: 1.15, heavy: true, last: true },
      thrust: { name: 'Charged thrust', side: 'parryL', hit: 0.8, end: 0.9, guard: 1.3, total: 1.55, heavy: true, last: true },
    },
  },
  axe: {
    name: 'Axe',
    hurts: 'axe',
    sounds: null,
    meets: 0.2,
    rest: {
      guard: { p: [0, -0.08, 0], c: [5, 10, 0], g: [0.05, 0.64, 0.42], d: [-0.3, 0.55, 0.78], e: [-0.2, -0.78, 0.55], hs: 0.2 },
      block: { g: [0.05, 0.88, 0.42], d: [-0.42, 0.88, 0.22], e: [0.1, -0.2, 1], hs: 0.2 },
    },
    hold: { arms: 0.92, low: 0.2, lift: 0.3, down: 0.44, ahead: 38, most: 0.52, away: 0.14, upright: 8, floor: 0.22, line: 0.1, widen: 0 },
    moves: {
      slash1: { name: 'Side chop', side: 'parryL', hit: 0.6, end: 0.7, chain: 0.78, guard: 0.92, total: 1.3 },
      slash2: { name: 'Backhand hook', side: 'parryR', hit: 0.5, end: 0.6, chain: 0.68, guard: 0.85, total: 1.2 },
      slash3: { name: 'Overhead chop', side: 'parryL', hit: 0.7, end: 0.8, guard: 1.3, total: 1.55, heavy: true, last: true },
      thrust: { name: 'Charged leaping chop', side: 'parryL', hit: 1.1, end: 1.2, guard: 1.65, total: 1.95, heavy: true, last: true },
    },
  },
  // the way back after a sweep, faster because the spear is already on that side (Clarence, 31 Dec 2026). Only the Troll Chieftain has it,
  // in his frenzy
  spear: {
    name: 'Spear',
    hurts: 'spear',
    sounds: null,
    meets: 0,
    rest: {
      guard: { p: [0, -0.08, 0], c: [4, 42, 0], g: [-0.15, 0.64, 0.42], d: [0.16, 0.22, 0.96], e: [0, -0.96, 0.22], hs: 0.46 },
      block: { c: [2, 10, 0], g: [0.08, 0.98, 0.44], d: [0.46, 0.87, 0.14], e: [0, -0.14, 0.98], hs: 0.42 },
    },
    hold: { arms: 0.92, low: 0.2, lift: 0.3, down: 0.4, ahead: 35, most: 0.52, away: 0.08, upright: 8, floor: 0.1, line: 0.22, widen: 45 },
    moves: {
      slash1: { name: 'Thrust', side: 'parryL', hit: 0.45, end: 0.55, chain: 0.6, guard: 0.75, total: 1.05 },
      slash2: { name: 'High thrust', side: 'parryL', hit: 0.35, end: 0.45, chain: 0.52, guard: 0.65, total: 0.95 },
      slash3: {
        name: 'Wide sweep',
        side: 'parryR',
        hit: 0.4,
        ahead: 0.4325,
        end: 0.53,
        chain: 0.71,
        guard: 0.88,
        total: 1.08,
        heavy: true,
        last: true,
      }, // .40, asked for by Clarence, 30 Dec 2026
      thrust: { name: 'Charged lunge', side: 'parryL', hit: 0.9, end: 1.0, guard: 1.4, total: 1.65, heavy: true, last: true },
      backhand: { name: 'Backhand sweep', side: 'parryL', hit: 0.26, end: 0.36, chain: 0.54, guard: 0.71, total: 1.14 },
    },
  },
  // The blunt weapons, sorted by Clarence, 31 Dec 2026: five classes. Every stick is one, however it is held; the others go from quick to
  // slow with their weight. See BLUNT below for their blows.
  // The Stick: light and fast, and it hurts least. Two at once, or much heavier ones, are variants of it, with blows drawn for whoever has
  // them.
  stick: {
    name: 'Stick',
    hurts: 'sword',
    sounds: WOOD,
    meets: 0.12,
    weight: LIGHT,
    rest: {
      guard: { p: [0, -0.07, 0], c: [4, -14, 0], g: [0.07, 0.62, 0.36], d: [-0.1, 0.62, 0.78], e: [0, -0.78, 0.62], hs: 0.17 },
      block: { p: [0, -0.1, -0.03], c: [2, -4, 0], g: [0.17, 1.0, 0.44], d: [0.74, 0.65, 0.17], e: [-0.1, -0.15, 1], hs: 0.42 },
    },
    moves: bluntMoves(1, ['Swat', 'Back swat', 'Bonk']),
  },
  // The Club: medium weight, speed and damage. The Orcs have it; other mobs may.
  club: {
    name: 'Club',
    hurts: 'axe',
    sounds: WOOD,
    meets: 0.12,
    weight: MEDIUM,
    rest: CLUBBED,
    moves: bluntMoves(1.25, ['Club swing', 'Back swing', 'Club overhead']),
  },
  // The Hoe: the same, with an iron edge at the end of a wooden shaft.
  hoe: {
    name: 'Hoe',
    hurts: 'sword',
    sounds: { block: 'woodblock', parry: 'woodparry' },
    meets: 0.2,
    weight: MEDIUM,
    rest: {
      guard: { p: [0, -0.08, 0], c: [5, 0, 0], g: [0.08, 0.66, 0.48], d: [-0.22, 0.4, 0.89], e: [0, -0.89, 0.4], hs: 0.3 },
      block: { p: [0, -0.12, -0.04], c: [4, -6, 0], g: [0.2, 0.98, 0.44], d: [0.93, 0.33, 0.1], e: [-0.1, -0.02, 0.99], hs: 0.46 },
    },
    moves: bluntMoves(1.25, ['Hoe sweep', 'Back sweep', 'Hoe overhead']),
  },
  // The Log: heavy and slow, and it hurts a lot.
  log: {
    name: 'Log',
    hurts: 'axe',
    sounds: WOOD,
    meets: 0.12,
    weight: HEAVY,
    moves: bluntMoves(1.6, ['Log sweep', 'Back sweep', 'Log overhead']),
  },
  // The Hammer: as heavy, and the slowest of all; a boss is strong enough to swing it at medium speed (pace in numbers.js).
  hammer: {
    name: 'Hammer',
    hurts: 'axe',
    sounds: null,
    meets: 0.12,
    weight: HEAVY,
    moves: bluntMoves(1.7, ['Hammer swing', 'Back swing', 'Hammer overhead']),
  },
};

// of: its class. speed: how fast it is as a whole, 1 is the class's own time. hands: how many hold it. own: the moves for which it has a
// shape of its own, in the time of the class's.
// blows: which moves of the class his combo is made of, if not the usual three. meets, hurts, sounds: instead of the class's, for a weapon
// with an iron edge or a very heavy one.
// grip: for the big enemies, how far below the right fist the left one holds it, in metres before he is made bigger. In a spear's clips the
// hands slide, so there it is in every pose.
// weight: seconds both freeze on a clean hit and on a blocked one, and metres the one who was hit slides back, [normal, heavy].
const FIVE = ['slash1', 'followback', 'follow', 'followback', 'slash3'];
export const WEAPON_VARIANTS = {
  quillblade: { of: 'sword', name: 'Quillblade', speed: 1, hands: 2, weight: LIGHT },
  armingsword: { of: 'sword', name: 'Knight’s sword', speed: 1, hands: 1, weight: LIGHT, own: { slash3: 'a thrust past his shield' } },
  katana: { of: 'sword', name: 'Katana', speed: 1.05, hands: 2, grip: 0.13, weight: LIGHT, own: { slash2: 'a rising cut' } },
  sabre: { of: 'sword', name: 'Cavalry sabre', speed: 0.8, hands: 1 },
  longsword: {
    of: 'sword',
    name: 'Long sword',
    speed: 0.92,
    hands: 2,
    weight: { hit: 0.1, block: 0.04, push: [0.25, 0.35] },
    own: { slash2: 'a rising cut' },
  },
  broadwing: { of: 'axe', name: 'Broadwing', speed: 1, hands: 2, weight: { hit: 0.14, block: 0.05, push: [0.3, 0.4] } },
  smallaxe: { of: 'axe', name: 'Small axe', speed: 1.5, hands: 1, weight: LIGHT, own: { slash3: 'a leaping chop' } },
  greataxe: { of: 'axe', name: 'Great axe', speed: 0.9, hands: 2, grip: 0.26 },
  longbill: { of: 'spear', name: 'Longbill', speed: 1, hands: 2, weight: { hit: 0.1, block: 0.03, push: [0.2, 0.3] } },
  trollspear: { of: 'spear', name: 'Troll’s spear', speed: 1, hands: 2 },
  stick: { of: 'stick', name: 'Stick', speed: 1, hands: 2 },
  // the Depraved Scout's: the same stick as the Scout's (Clarence), swung wildly, see attackPace in numbers.js
  splinter: { of: 'stick', name: 'Stick, broken off', speed: 1, hands: 1, blows: FIVE },
  twigs: { of: 'stick', name: 'Two sticks', speed: 1, hands: 1, blows: FIVE },
  // long ones with a marshmallow on the end of each; heavier, medium speed, high damage
  mallows: { of: 'stick', name: 'Two marshmallow sticks', speed: 0.8, hands: 1, weight: HEAVY },
  orcclub: { of: 'club', name: 'Wooden club', speed: 1, hands: 2, own: { slash3: 'he jumps and flattens you' } },
  hoe: { of: 'hoe', name: 'Hoe', speed: 1, hands: 2, own: { slash3: 'he breaks the ground, and it sticks' } },
  treelog: { of: 'log', name: 'Tree log', speed: 1, hands: 2, grip: 0.27 },
  warhammer: { of: 'hammer', name: 'War hammer', speed: 1, hands: 2, grip: 0.34 },
  // longer than the Troll's. The big enemies fight by the bosses' rules, which have one weight for all
  warspear: { of: 'spear', name: 'War spear', speed: 1, hands: 2 },
};

// How fast enemies use their weapons beside a player, by their role (type in numbers.js): one number for all of a role, so that there is a
// little more time to see a blow coming. The spears stay at 1, because Clarence wants their sweep as fast as the player's.
export const TEMPO_BY_TYPE = { weak: 0.9, basic: 0.9, inter: 0.9, tank: 0.9, boss: 0.9, ranged: 1, mini: 1 };

// The moves of the class that make up somebody's combo, in order.
export const comboOf = variant => WEAPON_VARIANTS[variant].blows || ['slash1', 'slash2', 'slash3'];
const TIMES = ['hit', 'ahead', 'end', 'chain', 'guard', 'total'],
  roundTime = seconds => +seconds.toFixed(4);
export const weaponClassOf = variant => WEAPON_CLASSES[WEAPON_VARIANTS[variant].of];
// How heavy a weapon is: its own weight or its class's.
export const weaponWeightOf = variant => WEAPON_VARIANTS[variant].weight || weaponClassOf(variant).weight;
// How many times as fast as its class somebody strikes with it. who: an enemy's entry in numbers.js, by its type and its pace; without one
// it is a player.
// pace: whoever is weak for his weapon is slower with it than others would be, and whoever is strong or wild is quicker (Clarence, 31 Dec
// 2026: the hoe has "low speed when wielded by the Peasant", the hammer "medium speed as wielded by a boss"). Always one number for the
// whole weapon, never for one blow.
export const weaponSpeedOf = (variant, who) => WEAPON_VARIANTS[variant].speed * (who ? TEMPO_BY_TYPE[who.type] * (who.pace || 1) : 1);
// A move of a variant as it plays in the hands of who.
export function moveTimesFor(variant, move, who) {
  const classMove = weaponClassOf(variant).moves[move],
    speed = weaponSpeedOf(variant, who);
  return Object.fromEntries(
    Object.entries(classMove).map(([field, value]) => [field, TIMES.includes(field) ? roundTime(value / speed) : value]),
  );
}

// Gives back the function that turns a second of a move as it was drawn into a second of it as it plays. drawn, plays: [hit, end, ...], the
// same moments in both, in order. After the last one everything keeps its pace.
export function drawnToPlayedTime(drawn, plays) {
  const moments = [[0, 0], ...drawn.map((drawnTime, i) => [drawnTime, plays[i]]).filter(([from, to]) => from != null && to != null)];
  return time => {
    for (let i = 1; i < moments.length; i++)
      if (time <= moments[i][0]) {
        const [drawnBefore, playedBefore] = moments[i - 1],
          [drawnAfter, playedAfter] = moments[i];
        return time === drawnAfter
          ? playedAfter
          : roundTime(playedBefore + ((playedAfter - playedBefore) * (time - drawnBefore)) / (drawnAfter - drawnBefore));
      }
    return roundTime(moments.at(-1)[1] + time - moments.at(-1)[0]);
  };
}

// A clip on the fighters' skeleton, drawn in its own time, in the times of beat.
export function retimeClip(clip, beatTimes) {
  const playedTime = drawnToPlayedTime(
      TIMES.map(moment => clip[moment]),
      TIMES.map(moment => beatTimes[moment]),
    ),
    played = { ...clip, keys: clip.keys.map(key => ({ ...key, t: playedTime(key.t) })) };
  for (const moment of [...TIMES, 'glint']) if (clip[moment] != null) played[moment] = playedTime(clip[moment]);
  return played;
}
