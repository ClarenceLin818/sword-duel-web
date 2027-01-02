// What all small enemies have in common: a fighter's size, little health and posture, and a weapon of their own. They have a combo, a block
// and a parry, and nothing else, while the player keeps every move.
// An enemy's own file brings his numbers (spec), and a class that extends SmallEnemySim if he does something that the others don't.
import { markAttackType } from '../../definitions/attack-types.js';
import { BLADE_PATHS, JUMP_CLEAR_TIMES, STRIKE_DISTANCES } from '../../definitions/blades.js';
import { EXTRA_CLIPS, curveAt } from '../../definitions/moves.js';
import { SIDESTEP_DISTANCE } from '../../definitions/numbers.js';
import { WEAPON_VARIANTS, weaponClassOf } from '../../definitions/weapon-classes.js';
import {
  Sim,
  WEAPON_STATS,
  FIGHT_RULES,
  RIPOSTE,
  IMPACT,
  COMBO_ATTACKS,
  CHARGES,
  DASH,
  DODGE_MOVES,
  STEP_SECONDS,
  newFighter,
} from '../../rules/sim.js';

// A spec: what is in his entry in numbers.js, and id, as on his card (catalog.js), arm, the name of his weapon, and look, his name in
// ENEMY_LOOKS
// (registry.js).
// riposte (worked out by carrying): from how far his first blow after a parry reaches without help. lunge: how much further he may step
// then, more than the fighters, because such weapons are short: a parry guarantees a hit.
// charge: { damage, cost, reach, clears } if holding attack charges his weapon, with a clip for each of CHARGES. grab: see withTosses in
// mob-abilities.js, with the clips grab and hold; lunge in it: how far he steps for it.
export const USUAL_LUNGE = 1.1;
// How a weapon of wood sounds, for whoever holds one that isn't of a class.
export const WOOD_SOUNDS = weaponClassOf('stick').sounds;

const BODY = 0.35; // metres from the middle of whoever is hit to where the weapon meets them
const ARRIVES = 0.05; // how much nearer than its full reach a blow after a parry has to bring him
// Somebody small with a weapon of a class, see weapon-classes.js: its weight, sound and how it hurts come from there. How far each blow
// reaches, which jumps clear it and from how far his answer to a parry lands are worked out from his clips and the length of his weapon
// (tools/blades.mjs), not written down.
export const withWeapon = (variant, spec) => {
  const weapon = { ...weaponClassOf(variant), ...WEAPON_VARIANTS[variant] };
  const blades = BLADE_PATHS[spec.arm] || {};
  const furthest = name => Math.max(0, ...(blades[name] || []).map(row => row[3]));
  const reach = spec.damage.map((_, index) => +(furthest('slash' + (index + 1)) / 100 + BODY).toFixed(2));
  return {
    lunge: USUAL_LUNGE,
    ...spec,
    variant,
    weight: weapon.weight,
    sounds: weapon.sounds || undefined,
    blow: weapon.hurts,
    reach,
    clears: spec.damage.map((_, index) => JUMP_CLEAR_TIMES[spec.arm]?.['slash' + (index + 1)] ?? null),
    meets: weapon.meets,
    riposte: +(reach[0] + EXTRA_CLIPS[spec.arm + '_slash1'].ch.root.at(-1)[1] - ARRIVES).toFixed(2),
  };
};

// How far away somebody should stand as this blow lands. meets in his numbers: so many metres beyond the middle of the part that strikes,
// see weapon-classes.js.
const meetingDistance = (spec, name) =>
  spec.meets == null || STRIKE_DISTANCES[spec.arm]?.[name] == null
    ? undefined
    : +(STRIKE_DISTANCES[spec.arm][name] + spec.meets).toFixed(2);
// How far to either side a blow sweeps, in radians. edge: what the body of whoever is hit adds.
const arcOf = (blade, edge) => {
  const angles = blade ? blade.map(row => Math.atan2(row[2], row[3])) : [0];
  return [Math.min(...angles) - edge, Math.max(...angles) + edge];
};

// The blow number index of his combo, as an attack for the rules.
const comboBlow = (spec, index) => {
  const id = spec.arm;
  const name = 'slash' + (index + 1);
  const clip = EXTRA_CLIPS[id + '_' + name];
  const blade = BLADE_PATHS[id]?.[name] || null;
  return {
    clip: id + '_' + name,
    speed: 1,
    hit: clip.hit,
    end: clip.end,
    chain: clip.chain,
    guard: clip.guard,
    total: clip.total,
    next: index < spec.damage.length - 1 ? 'slash' + (index + 2) : null,
    as: clip.as,
    damage: spec.damage[index],
    posture: spec.cost[index],
    reach: spec.reach[index],
    meets: meetingDistance(spec, name),
    near: 0,
    travel: spec.reach[index] + clip.ch.root.at(-1)[1],
    parry: clip.side,
    heavy: !!clip.heavy,
    clears: spec.clears[index],
    root: clip.ch.root,
    blade,
    arc: arcOf(blade, Math.asin(FIGHT_RULES.radius / spec.reach[index])),
  };
};

// Any other attack of his, before its own numbers (more) are put in.
const specialAttack = (id, name, more) => {
  const clip = EXTRA_CLIPS[id + '_' + name];
  return {
    clip: id + '_' + name,
    speed: 1,
    hit: clip.hit,
    end: clip.end,
    chain: null,
    guard: clip.guard,
    total: clip.total,
    glint: clip.glint,
    next: null,
    near: 0,
    parry: clip.side,
    heavy: true,
    clears: null,
    root: clip.ch.root,
    blade: null,
    arc: [-0.35, 0.35],
    ...more,
  };
};

const chargedAttack = (id, name, { damage, cost, reach, clears }) => {
  const attack = specialAttack(id, name, { damage, posture: cost, reach, clears });
  attack.blade = BLADE_PATHS[id]?.[name] || null;
  if (attack.blade) attack.arc = arcOf(attack.blade, Math.asin(FIGHT_RULES.radius / reach));
  attack.travel = reach + attack.root.at(-1)[1];
  return attack;
};

// Of which type each attack is, see attack-types.js: the blow that ends his combo can be a heavy one, holding attack is a charged attack.
const typeOfAttack = name => (name === 'grab' || name === 'hold' ? name : CHARGES.includes(name) ? 'charged' : 'combo');

// Makes a weapon out of a spec: slash1, slash2 and so on, as many as the spec has damages for, and what charge and grab add. Its clips are
// called after it, as in stick_slash1.
export const registerWeaponOf = spec => {
  const { arm: id, charge, grab } = spec;
  RIPOSTE.reach[id] = spec.riposte;
  for (const what in spec.weight) IMPACT.weight[what][id] = spec.weight[what];
  const attacks = Object.fromEntries(spec.damage.map((_, index) => ['slash' + (index + 1), comboBlow(spec, index)]));
  if (charge) for (const name of CHARGES) attacks[name] = chargedAttack(id, name, charge);
  if (grab) {
    const { reach, lunge, damage } = grab;
    attacks.grab = specialAttack(id, 'grab', { damage: 0, posture: 0, reach, still: true, travel: reach + lunge });
    attacks.hold = specialAttack(id, 'hold', { damage, posture: 0, reach: 0, travel: 0, sure: true, still: true });
  }
  for (const name in attacks) markAttackType(attacks[name], name, typeOfAttack(name));
  WEAPON_STATS[id] = { id, type: id, blow: spec.blow || 'sword', speed: 1, parried: spec.parried, sounds: spec.sounds, M: attacks };
  return WEAPON_STATS[id];
};

const BASIC = COMBO_ATTACKS.slice(0, 3);
// How somebody whose weapon has meets keeps his distance. Until this share of the wind-up he judges it, then he goes through with it, so
// that whoever runs in under the blow or away from it in time has got out of it. back: how far he gives way at most, in metres. set: how
// long before the hit he stands.
export const SPACING_RULES = { judges: 0.62, back: 0.8, set: 0.03 };
// A jump attack takes as much from a mob as this many basic hits, so that one alone doesn't beat him. Chosen by Clarence, after playtesters
// found it too strong against mobs.
export const LEAP_DAMAGE_LIMIT = 2;
export const leapt = (move, basic) => ({ ...move, damage: Math.min(move.damage, LEAP_DAMAGE_LIMIT * basic), near: 0 });

// The enemy is always fighter 1. mob, most and brim are part of the state: which opponent it is, and his full health and posture.
export class SmallEnemySim extends Sim {
  // His numbers, see above: every enemy brings his own.
  get spec() {
    throw new Error('a small enemy without a spec');
  }
  begin(weapons, map) {
    super.begin([weapons[0], 0], map);
    this.state.fighters = this.lineup([weapons[0], 0]);
  }
  lineup(weapons) {
    const [player] = super.lineup(weapons);
    const { id, arm, health, posture } = this.spec;
    return [player, { ...newFighter(1, arm, this.state.map), enemyKind: id, health, maxHealth: health, maxPosture: posture }];
  }
  full(fighter) {
    return fighter.enemyKind ? fighter.maxPosture : super.full(fighter);
  }
  weak(fighter) {
    return fighter.enemyKind ? fighter.health < (fighter.maxHealth * FIGHT_RULES.hurtBelow) / FIGHT_RULES.health : super.weak(fighter);
  }
  look(index) {
    return index ? this.spec.look : 0;
  }
  // He never changes his weapon.
  owner(index) {
    return index ? -1 : 0;
  }
  blow(fighter, name) {
    const move = super.blow(fighter, name);
    if (fighter.enemyKind) return move;
    if (name === 'jumpAttack') return leapt(move, this.spec.basic);
    if (!BASIC.includes(name)) return move;
    return { ...move, damage: this.spec.basic, posture: Math.min(move.posture, this.spec.dent), near: 0 };
  }
  // stray: how much further forward (or, below 0, back) he has gone in this attack than his clip is drawn; strays: how much it is to be
  // when the blow lands. The view needs both for his feet.
  start(fighter, name) {
    super.start(fighter, name);
    if (fighter.enemyKind) fighter.stray = fighter.strays = 0;
  }
  spaced(fighter, foe, step) {
    const move = this.move(fighter);
    const meets = fighter.enemyKind && move.meets;
    if (!meets) return super.spaced(fighter, foe, step);
    const left = move.hit - SPACING_RULES.set - fighter.stateTime;
    const way = curveAt(move.root, move.hit) - curveAt(move.root, fighter.stateTime) + step;
    const judges = fighter.stateTime <= move.hit * SPACING_RULES.judges && foe.state !== 'dead';
    if (judges && Math.cos(this.toward(fighter, foe) - fighter.facing) > Math.SQRT1_2) {
      fighter.strays = Math.min(0, Math.max(-SPACING_RULES.back - way, this.dist() - meets - way) + fighter.stray);
    }
    const missing = fighter.strays - fighter.stray;
    const more =
      left > STEP_SECONDS ? (missing * Math.min(1, fighter.stateTime / 0.08) * STEP_SECONDS) / left : fighter.hasHit ? 0 : missing;
    fighter.stray += more;
    return step + more;
  }
  // While he winds up, nobody walks or runs in under his weapon: their own way towards him ends where it needs them, with the steps he
  // still has to take. A dash, a roll or a jump still gets past.
  separate() {
    const [player, enemy] = this.state.fighters;
    const meets = enemy.enemyKind && enemy.state === 'attack' && !enemy.hasHit && this.move(enemy).meets;
    if (meets && enemy.stateTime <= this.move(enemy).hit + STEP_SECONDS && !DODGE_MOVES[player.state] && player.state !== 'dead') {
      const distance = this.dist() || 0.001;
      const x = (player.x - enemy.x) / distance;
      const z = (player.z - enemy.z) / distance;
      const way = curveAt(this.move(enemy).root, this.move(enemy).hit) - enemy.rootMoved;
      const tooNear = meets + Math.max(0, way + enemy.strays - enemy.stray) - distance;
      const back = Math.min(tooNear, -(player.velocityX * x + player.velocityZ * z) * STEP_SECONDS);
      if (back > 0) {
        player.x += x * back;
        player.z += z * back;
      }
    }
    super.separate();
  }
  riposte(fighter, foe) {
    if (!fighter.enemyKind) return super.riposte(fighter, foe);
    const missing = this.dist() + foe.slideLeft - RIPOSTE.reach[fighter.weapon] + RIPOSTE.spare;
    return Math.min(this.spec.lunge ?? RIPOSTE.step, Math.max(0, missing));
  }
  // The buttons for everything he can't do are dead, and holding attack only charges it for somebody with a charge in his numbers.
  buttons(fighter, input, idle) {
    const opening = fighter.mayCharge;
    if (!fighter.enemyKind) return super.buttons(fighter, input, idle);
    super.buttons(fighter, { ...input, dash: input.dash && this.sidesteps(fighter), roll: false, jump: false, sprint: false }, idle);
    fighter.mayCharge = !!this.spec.charge && !idle && opening && fighter.attackHeld;
  }
  // The only dash a mob has: a short step aside, and only while somebody comes down on him with a jump attack. Nothing but the distance
  // saves him, he can be hit all the way.
  sidesteps(fighter) {
    const foe = this.state.fighters[0];
    return !!fighter.enemyKind && this.spec.aside !== false && foe.state === 'attack' && foe.move === 'jumpAttack' && !foe.hasHit;
  }
  spans(fighter) {
    return fighter.enemyKind ? SIDESTEP_DISTANCE / DASH.distance : super.spans(fighter);
  }
  // He has no attack of its own out of a dash.
  strike(fighter, aim, angle) {
    const name = super.strike(fighter, aim, angle);
    if (!fighter.enemyKind || name !== 'dashAttack') return name;
    return fighter.stateTime >= DASH.act - 1e-6 ? 'slash1' : '';
  }
  dodged(fighter, move) {
    const other = this.state.fighters[1 - this.state.fighters.indexOf(fighter)];
    return other.state === 'dash' && !fighter.enemyKind ? false : super.dodged(fighter, move);
  }
  // stride: for a mob who never runs.
  strides(fighter) {
    return (fighter.enemyKind && this.spec.stride) || super.strides(fighter);
  }
  throws(fighter) {
    return !fighter.enemyKind && super.throws(fighter);
  }
  kneels(fighter, foe, angle) {
    return !fighter.enemyKind && super.kneels(fighter, foe, angle);
  }
  rushing(fighter, angle) {
    return !fighter.enemyKind && super.rushing(fighter, angle);
  }
}

// What the player set for the AI, cut down to what such an enemy has. A staggered player gets his combo, and he always knows all of it.
export const smallEnemyBot = settings => ({
  ...settings,
  mode: settings.mode === 'dodge' ? 'full' : settings.mode,
  attackChoice: settings.attackChoice === 'thrust' ? 'any' : settings.attackChoice,
  combo: 3,
  thrust: 0,
  charge: 0,
  dodge: 0,
  dash: 0,
  jump: 0,
  through: 0,
  sprint: false,
  moving: 0,
  throws: 0,
  strike: 1,
});
