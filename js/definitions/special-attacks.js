// The rules of the attacks that are more than a plain blow: the first attack after a parry, the attacks out of a sprint, a dash, a roll
// and a jump, and the critical strike. Their clips are in moves.js. Seconds, metres and degrees.
import { YELLOW_FLASH } from './attack-types.js';
import { forEachWeapon } from './weapons.js';

// A parry guarantees a hit. The parried fighter can do nothing until the winner's first attack has had time to land, even if it starts
// window seconds after the parry freeze. An attack started within the lock also steps up to step metres further than usual, just enough
// to reach.
// reach: how far apart two fighters can stand for the first attack to land.
export const RIPOSTE = { window: 0.4, step: 0.7, spare: 0.05, reach: forEachWeapon(weapon => weapon.riposte) };
// firstHit: the winner's first attack, press to hit, at its own speed.
export const lockAfterParry = firstHit => firstHit + RIPOSTE.window;
export const riposteStep = (weapon, gap) => Math.min(RIPOSTE.step, Math.max(0, gap - RIPOSTE.reach[weapon] + RIPOSTE.spare));

//   sprintAttack starts the moment attack is pressed in a forward sprint. Its travel replaces the slide out of the sprint.
//   dashAttack starts from.dash seconds into any dash, rollAttack from.roll seconds into any roll. What is left of the dash's or roll's own
//   speed then brakes evenly to nothing over carry seconds, in its own direction, on top of the attack's travel. Away from where the
//   fighter faces it takes only carry.away of that time, so that a dash back keeps its attack in reach.
//   critical starts at once when attack is pressed close to an enemy on one knee. See CRITICAL.
//   jumpAttack: the clip's clock is the jump's, and the attack fades in when pressed, between press[0] and press[1]. Up to dive.from the
//   fighter still rises as in any jump, then dives. A press after dive.from starts the clip at dive.from. The weapon's speed doesn't apply.
// Every one fades in over blend seconds from whatever pose the fighter is in, with an even start and end (smoothstep). From guard on,
// walking, running or any other move fades in over leave seconds in the same way.
export const SPECIAL = {
  blend: 0.1,
  leave: 0.18,
  from: { dash: 0.2, roll: 0.46 },
  carry: { dash: 0.12, roll: 0.16, away: 0.5 },
  sprintSpeed: 5.5,
  press: [0.1, 0.4],
  // The dive: time seconds after it starts, the feet are height metres up and the blow lands. See diveGravity.
  dive: { from: 0.36, time: 0.22, height: 0.466 },
  // The jump attack can't be interrupted: from the moment it starts until this time on its clip, a hit costs health and pauses both
  // fighters for pause seconds, but the attack goes on. Only losing the last health stops it.
  steady: { jumpAttack: { until: 0.67, pause: 0.1 } },
  // These flash red and can't be blocked or parried, whatever the weapon: a guard does nothing against them.
  // flash: the attacker's whole weapon turns red as a warning, the body keeps its colour. On a charged attack it starts before seconds
  // ahead of the hit, on a jump attack with the attack itself. It is full after rise, starts to fade at hold and is gone at time, or
  // when the blow lands. Being hit ends it for good: only the body flashes then. glint is the flash at the weapon's tip, charged attacks
  // only: it starts at the clip's glint time. size is against the old one. moves: a player's attacks that flash red, besides the spin
  // attack.
  // yellow: the same for a charged attack, which a parry stops, see YELLOW_FLASH in attack-types.js.
  unparryable: {
    moves: ['jumpAttack'],
    yellow: YELLOW_FLASH,
    flash: { color: '#ff1026', before: 0.4, rise: 0.05, hold: 0.18, time: 0.32 },
    glint: { color: '#ff1026', size: 1.5, time: 0.2 },
  },
};
// The gravity (m/s², downwards) that brings a fighter at this height with this upward speed to the blow in time. It holds until landing.
export const diveGravity = (height, speedUp) => {
  const { dive } = SPECIAL;
  return Math.max(19.6, (2 * (height + speedUp * dive.time - dive.height)) / (dive.time * dive.time));
};

// Attack pressed on the ground near an enemy on one knee. The strike's own steps are travel; the rest of the way to the contact distance
// is added or taken off, spread from .03 s after the start to .05 s before the hit.
export const CRITICAL = {
  from: forEachWeapon(weapon => weapon.critical.from),
  until: 1.3,
  contact: forEachWeapon(weapon => weapon.critical.contact),
  push: 1,
  angle: 60,
  // The pale streak behind the blade: this long before the hit it starts (the axe is already fast by then), and in the hit pause it runs
  // out in fade seconds.
  streak: { from: forEachWeapon(weapon => weapon.critical.streak), fade: 0.09 },
};
export const criticalStep = (weapon, gap, travel) => gap - CRITICAL.contact[weapon] - travel;
