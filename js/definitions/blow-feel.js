// How heavy a blow feels: the pause when it lands, the push, the shake of the camera and the dust. None of it changes when or how far
// an attack hits.
import { forEachWeapon } from './weapons.js';

export const IMPACT = {
  // Every attack but the two below: seconds both fighters freeze on a clean hit, by the attacker's weapon. strong is added for heavy ones
  // (third, charged and sprint attacks). block is the pause when it is blocked. push: metres the one who was hit slides back, [normal,
  // heavy].
  weight: {
    hit: { ...forEachWeapon(weapon => weapon.weight.hit), bare: 0.08 },
    strong: 0.02,
    block: { ...forEachWeapon(weapon => weapon.weight.block), bare: 0 },
    push: { ...forEachWeapon(weapon => weapon.weight.push), bare: [0.2, 0.2] },
  },
  // jumpAttack: seconds both fighters freeze when it hits. The slam is when the weapon meets the floor.
  // One that hits nobody holds its landing pose: the clip stands still at missed.at for missed.time seconds, then goes on.
  jumpAttack: { pause: forEachWeapon(weapon => weapon.jump.pause), slam: 0.7, hurt: 'hitS', missed: { at: 0.9, time: 0.2 } },
  critical: { pause: 0.25, hurt: forEachWeapon(weapon => weapon.critical.hurt) },
  // Camera. shake is the strength; dip is a single nod downwards in degrees that is over after about 0.35 s:
  // dip * (s/.05) * exp(1-s/.05), s seconds after the blow. [own blow, opponent's blow on you].
  shake: { jumpHit: [2.4, 2], slam: [0.9, 0.5], critical: [2.8, 2.4], pull: [0.8, 0.8] },
  dip: { jumpHit: [1.2, 1.6], slam: [0.5, 0.25], critical: [1.4, 1.8], pull: [0, 0] },
  slamRange: 5,
  // Dust: chunks thrown out from the floor, and a flat ring. out and up are metres, life seconds.
  dust: {
    chunks: 10,
    size: [0.05, 0.11],
    out: [0.45, 1.05],
    up: 0.42,
    life: 0.5,
    ring: [0.15, 1.15],
    ringLife: 0.28,
    scale: forEachWeapon(weapon => weapon.dust),
  },
};

// Seconds of the pause. weapon: its name, or bare. isHeavy as in the attack's data. A thrown weapon counts as a normal hit.
export const hitPause = (weapon, isHeavy) => +(IMPACT.weight.hit[weapon] + (isHeavy ? IMPACT.weight.strong : 0)).toFixed(3);
