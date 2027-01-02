// The players' weapons: everything about each one that is a number or a word, in one place. A new weapon is one more entry here, its clips
// in moves.js and its model in data/weapons/models.json. How many the buttons have room for: INPUT_LIMITS in sim.js.
// After a change: npm run roster (prints the same as a table). After a change of timing, reach or hitLine also: node tools/blades.mjs.
// What all weapons have in common stays where it is used: SPECIAL, CRITICAL and RIPOSTE in special-attacks.js, IMPACT in blow-feel.js,
// THROW_NUMBERS in throw-rules.js, FIGHT_RULES in sim.js, BACKSTAB in backstab.js. They read their numbers per weapon from here, with
// forEachWeapon.
//
// line: what the menu says. Its class, its speed and its weight are those of the variant of the same name in weapon-classes.js: set (whose
// clips it uses), speed and weight are put in from there.
// slashes: the three blows of a combo and the charged one. damage. posture: before the doubling for a blocked one. reach: the furthest
// distance between the fighters at contact, without the attack's own step. near: how close the AI lets somebody come before it steps back;
// it changes no damage (Clarence, 31 Dec 2026: "the spear should always have full damage, the drawback of the spear is that it has lower
// damage for all attacks in exchange for its increased range"). clears: how long before contact a jump has to begin to clear it, in seconds
// [latest, earliest], or null where none does.
// parried: the posture that a parry costs whoever uses it.
// sprint, dash, roll, jump: the attacks out of these, with the same things. jump: pause: how long both freeze when it hits. tip: how far in
// front the weapon comes down, in metres.
// critical: from: how near a critical strike can start. contact: how far apart the two are when it lands. hurt: how the other one takes it
// (REACTION_CLIPS in moves.js). streak: this long before the hit the pale streak behind the blade starts. slams: it goes on into the floor.
// A
// critical strike costs no posture: it ends the stagger.
// backstab: how near a strike from behind can start. A little less than for someone on one knee.
// riposte: how far apart two fighters can stand for the first attack after a parry to land.
// hitLine: the part that strikes, as [from, tip, out] in centimetres: along the shaft from the right hand,
// and how far out of it an axe's edge is. The view draws the streak along it.
// dust: how large the cloud is where it meets the floor.
// throw: it leaves at speed m/s, keeps that for fast metres, then slows down evenly to slow m/s at range, metres along the floor. spin:
// turns per second at the start, slowing down with it (0 flies point first).
import { WEAPON_VARIANTS, weaponWeightOf } from './weapon-classes.js';
export const PLAYER_WEAPONS = {
  quillblade: {
    line: 'Fast and even. The best one to start with.',
    slashes: {
      damage: [9, 8, 12, 25],
      posture: [12, 12, 12, 24],
      reach: [1.93, 1.93, 2, 2.07],
      near: [0.8, 0.8, 0.8, 0.8],
      clears: [[0.3, 0.45], [0.25, 0.46], null, [0.25, 0.39]],
    },
    parried: 30,
    sprint: { damage: 12, posture: 16, reach: 1.96, clears: [0.22, 0.48] },
    dash: { damage: 6, posture: 9, reach: 2.05, clears: [0.25, 0.43] },
    roll: { damage: 8, posture: 12, reach: 1.96, clears: [0.25, 0.48] },
    jump: { damage: 23, posture: 16, reach: 2.02, pause: 0.16, tip: 1.6 },
    critical: { damage: 45, from: 2.4, contact: 1.3, hurt: 'struck', streak: 0.06 },
    backstab: 1.9,
    riposte: 2.28,
    hitLine: [14.8, 108.25, 0],
    dust: 1,
    throw: { speed: 22, fast: 6, slow: 6, range: 15, spin: 3.9, damage: 20, posture: 20 },
  },
  broadwing: {
    line: 'Great axe. Slow, and crushes a block.',
    slashes: {
      damage: [16, 16, 24, 36],
      posture: [19, 19, 25, 38],
      reach: [1.96, 1.92, 1.99, 1.98],
      near: [0.8, 0.8, 0.8, 0.8],
      clears: [
        [0.23, 0.51],
        [0.24, 0.48],
        [0.24, 0.5],
        [0.2, 0.5],
      ],
    },
    parried: 50,
    sprint: { damage: 21, posture: 28, reach: 1.96, clears: [0.22, 0.52] },
    dash: { damage: 11, posture: 15, reach: 1.91, clears: [0.24, 0.5] },
    roll: { damage: 15, posture: 21, reach: 1.88, clears: [0.26, 0.46] },
    jump: { damage: 30, posture: 12, reach: 1.99, pause: 0.2, tip: 1.6 },
    critical: { damage: 54, from: 2.5, contact: 1.4, hurt: 'struckDown', streak: 0.15, slams: true },
    backstab: 2.0,
    riposte: 2.46,
    hitLine: [54, 104, 30],
    dust: 1.35,
    throw: { speed: 18, fast: 4.5, slow: 5, range: 12, spin: 3, damage: 30, posture: 33 },
  },
  // Every attack of the spear does less than the same one of the other weapons: the price of its reach.
  longbill: {
    line: 'Long spear. Strikes from furthest away.',
    slashes: {
      damage: [8, 7, 11, 22],
      posture: [12, 14, 17, 26],
      reach: [2.58, 2.55, 2.41, 2.58],
      near: [1.45, 1.45, 1.32, 1.48],
      clears: [
        [0.24, 0.4],
        [0.27, 0.37],
        [0.18, 0.41],
        [0.24, 0.4],
      ],
    },
    parried: 18,
    sprint: { damage: 11, posture: 16, reach: 2.58, clears: [0.24, 0.42] },
    dash: { damage: 5, posture: 9, reach: 2.57, clears: [0.23, 0.44] },
    roll: { damage: 7, posture: 12, reach: 2.53, clears: [0.3, 0.36] },
    jump: { damage: 21, posture: 12, reach: 2.54, pause: 0.16, tip: 2.15 },
    critical: { damage: 40, from: 3.0, contact: 1.85, hurt: 'struck', streak: 0.06 },
    backstab: 2.5,
    riposte: 2.94,
    hitLine: [114, 154, 0],
    dust: 0.9,
    throw: { speed: 28, fast: 7.5, slow: 9, range: 20, spin: 0, damage: 18, posture: 24 },
  },
};

for (const [id, weapon] of Object.entries(PLAYER_WEAPONS)) {
  const variant = WEAPON_VARIANTS[id];
  Object.assign(weapon, { set: variant.of, speed: variant.speed, weight: weaponWeightOf(id) });
}

// One thing of every weapon, as { id:… }.
export const forEachWeapon = pick => Object.fromEntries(Object.entries(PLAYER_WEAPONS).map(([id, weapon]) => [id, pick(weapon)]));
