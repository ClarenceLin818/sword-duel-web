// The healing pots and the shotgun, as methods for every fight that has them: the levels (level-rules.js) and the boss fights
// (boss-gun.js).
// Both are about one player, and input is what that player's buttons say. Their numbers are in items.js and player-tools.js, and the
// buttons and the arm of the shotgun in player-tools.js.
import { markAttackType } from '../definitions/attack-types.js';
import { ITEMS_BY_ID, inputAsksFor, hasItem, takeItem } from '../definitions/items.js';
import { TOOL_RULES } from '../rules/player-tools.js';
import { DODGE_MOVES, STEP_SECONDS } from '../rules/sim.js';

// The shot as an attack, so that a hit follows the same rules as a blow.
export const SHOTGUN_ATTACK = markAttackType(
  {
    clip: '',
    speed: 1,
    hit: 0,
    end: 0,
    chain: null,
    guard: 0,
    total: 0,
    next: null,
    damage: TOOL_RULES.gun.damage,
    posture: TOOL_RULES.gun.posture,
    reach: TOOL_RULES.gun.far,
    near: 0,
    travel: TOOL_RULES.gun.far,
    parry: 'parryL',
    heavy: true,
    root: [[0, 0]],
  },
  'shotgun',
  'shot',
);

export const potsAndShotgun = {
  // A healing pot: pressed for, drunk while walking slowly, and it works towards the end. Whatever stops the player before that leaves the
  // pot full.
  drink(input) {
    const now = this.state.fightTime;
    const player = this.p;
    const pot = ITEMS_BY_ID.pot;
    const isPressed = inputAsksFor(input, 'pot');
    if (isPressed && !player.potHeld) player.potPressedAt = now;
    player.potHeld = isPressed;
    if (player.drinkTime < 0) {
      if (player.armTime >= 0) return input;
      if (now - player.potPressedAt > pot.wait || player.state !== 'free' || player.airTime >= 0 || now < player.lockedUntil) return input;
      player.potPressedAt = -9;
      if (!hasItem(player, 'pot') || player.health >= this.most(player)) {
        this.say('dry', { full: hasItem(player, 'pot') });
        return input;
      }
      player.drinkTime = 0;
      player.hasHealed = false;
      this.say('sip');
    }
    if (player.state !== 'free' || ((input.dash || input.roll || input.jump) && player.drinkTime > 0)) {
      if (!player.hasHealed) this.say('spare');
      player.drinkTime = -1;
      return input;
    }
    if (!player.isPaused) player.drinkTime += STEP_SECONDS;
    if (!player.hasHealed && player.drinkTime >= pot.at - 1e-6) {
      player.hasHealed = true;
      takeItem(player, 'pot');
      const before = player.health;
      player.health = Math.min(this.most(player), player.health + this.most(player) * pot.heals);
      this.say('healed', { amount: player.health - before });
    }
    if (player.drinkTime >= pot.total) {
      player.drinkTime = -1;
      return input;
    }
    return { ...input, attack: false, block: false, sprint: false, forward: input.forward * pot.pace, side: input.side * pot.pace };
  },
  // Can a tool be used now? Like one in Sekiro also between two attacks of a combo, and while blocking, but not in the air.
  handy() {
    const player = this.p;
    const judge = this.judge(player.sureTarget);
    const move = player.state === 'attack' && judge.move(player);
    if (player.airTime >= 0 || judge.locked(player) || player.state === 'pickup' || judge.executes(player)) return false;
    if (move && move.next && player.stateTime >= move.chain) return true;
    const dodge = DODGE_MOVES[player.state];
    return judge.free(player) && !(dodge && player.stateTime < dodge.act);
  },
  // What the shotgun does to everybody in front of it.
  blast() {
    const hit = this.coned();
    this.say('blast', { hits: hit.length });
    this.blasting = true;
    try {
      for (const mobNo of hit) this.pellets(mobNo);
    } finally {
      this.blasting = false;
    }
  },
};
