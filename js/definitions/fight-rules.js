// The numbers of a fight that hold for every weapon and everybody: health, posture, how long a parry counts, how fast one runs. sim.js
// plays by them. What belongs to one weapon is in weapons.js, and to one enemy in numbers.js. Times in seconds, lengths in metres.
export const FIGHT_RULES = {
  health: 100,
  posture: 100,
  recoverDelay: 1.5,
  recover: 10,
  recoverHurt: 4,
  hurtBelow: 25,
  parryWindow: 0.2,
  mashedWindow: 0.07,
  mashGap: 0.5,
  tapHold: 0.15,
  buffer: 0.2,
  hitPause: 0.1,
  parryPause: 0.06,
  stagger: 1.5,
  light: [0.3, 0.2],
  heavy: [0.45, 0.3],
  parryMove: 0.34,
  jolt: 0.3,
  blockCost: 2,
  hitCost: 1,
  missHold: 0.2,
  // a blocked hit costs twice the posture in weapons.js, a clean one once; how much longer a jump attack that hit nobody stays down; wait
  // between one dash or roll and the next
  coolDown: 0.5,
  aimArc: Math.PI / 12,
  aimLine: 0.5,
  guardArc: Math.PI / 2,
  turn: 12,
  // without the lock, an attack turns to an enemy this close to the direction of the reticle, or this close to its line in metres; how far
  // to either side a guard covers; how fast someone not locked on turns while running, and while attacking or blocking
  face: 4 * Math.PI,
  run: 5,
  walk: 1.3,
  accel: 24,
  radius: 0.42,
  count: 2.4,
  roundEnd: 3.6,
  wins: 3,
};
