// The Depraved Scout, an opponent for practice: the Scout gone wild. Asked for by Clarence: tattered, much faster and wilder, he falls over
// at the end of his combo, and he
// never blocks or parries. His health and posture are the Scout's. Once he starts swinging he can't stop until all five blows are done, and
// then he lies on the floor.
import { ENEMY_NUMBERS } from '../../../definitions/numbers.js';
import { Sim, WEAPON_STATS, IMPACT } from '../../../rules/sim.js';
import { SmallEnemySim, registerWeaponOf, withWeapon } from '../../../engines/small-enemies/small-enemy.js';
import { LAST_FALL_TIMES } from './depraved-moves.js';
import { registerEnemy } from '../../../definitions/registry.js';
export const DEPRAVED = withWeapon('splinter', {
  ...ENEMY_NUMBERS.depraved,
  id: 'depraved',
  aside: false,
  arm: 'splinter',
  look: 'depraved',
});
export const LAST_ATTACK = 'slash' + DEPRAVED.damage.length;
registerWeaponOf(DEPRAVED);
WEAPON_STATS[DEPRAVED.arm].M[LAST_ATTACK].falls = true;
IMPACT.dust.scale[DEPRAVED.arm] = 1.2;

export class DepravedSim extends SmallEnemySim {
  get spec() {
    return DEPRAVED;
  }
  // The block button is dead, and every blow brings the next one. Unlike the Scout he may sprint, to get to you.
  buttons(fighter, i, idle) {
    if (!fighter.enemyKind) return super.buttons(fighter, i, idle);
    Sim.prototype.buttons.call(this, fighter, { ...i, block: false, dash: false, roll: false, jump: false }, idle);
    fighter.mayCharge = false;
    if (!idle && fighter.state === 'attack' && this.move(fighter).next) fighter.attackPressedAt = this.state.fightTime;
  }
  // From the end of his last blow until he is up on his feet again he can't do anything, and being hit neither stops the fall nor gets him
  // up sooner.
  falling(fighter) {
    return !!fighter.enemyKind && fighter.state === 'attack' && fighter.move === LAST_ATTACK && fighter.stateTime >= LAST_FALL_TIMES.from;
  }
  exposed(foe) {
    return !this.falling(foe) && super.exposed(foe);
  }
  resolve(i, move) {
    const foe = this.state.fighters[1 - i];
    if (!this.falling(foe)) return super.resolve(i, move);
    foe.state = 'stagger';
    const how = super.resolve(i, move);
    if (foe.state === 'stagger') foe.state = 'attack';
    else foe.prone = foe.lastHitFalls;
    return how;
  }
  advance(fighter, foe, i, idle) {
    super.advance(fighter, foe, i, idle);
    if (!fighter.enemyKind) return;
    const on = this.falling(fighter),
      was = fighter.lastHitFalls;
    fighter.lastHitFalls = on && fighter.stateTime >= LAST_FALL_TIMES.slam && fighter.stateTime < LAST_FALL_TIMES.up;
    if (fighter.lastHitFalls && !was) this.emit('slam', 1, { move: LAST_ATTACK });
  }
}
// What the player set for the AI, for someone who only attacks: the difficulty makes him wait longer or shorter between two rushes.
export const depravedBot = set => ({
  ...set,
  mode: set.mode === 'idle' ? 'idle' : 'attack',
  attackChoice: 'any',
  combo: DEPRAVED.damage.length,
  pause: set.pause * 0.45,
  reaction: set.reaction * 0.7,
  thrust: 0,
  charge: 0,
  parry: 0,
  block: 0,
  dodge: 0,
  dash: 0,
  jump: 0,
  through: 0,
  sprint: true,
  moving: 0,
  throws: 0,
  strike: 1,
  aside: 0,
});
registerEnemy('depraved', { name: 'Depraved Scout', Sim: DepravedSim, bot: depravedBot, taste: { hold: 2, stays: 0.4, luck: 2 } });
