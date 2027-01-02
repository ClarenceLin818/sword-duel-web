// Bullhorn, a bull twice a fighter's size who fights with a tree log. An opponent for practice, asked for by Clarence: a combo of three
// blows, and a heavy slam that can neither be blocked nor parried.
// He fights by the bosses' rules (boss.js), but in rounds like a duelist, on any map and without a second phase.
import { STEP_SECONDS, WEAPON_STATS, heightOf } from '../../../rules/sim.js';
import { BOSS_DEFAULTS, bossSpec, registerKit } from '../../../engines/boss.js';
import { MobSim } from '../../../engines/mob-abilities.js';
import { WOOD_SOUNDS } from '../../../engines/small-enemies/small-enemy.js';
import { BULLHORN_MOVES, BULLHORN_CLIPS, STRIDE_LENGTH, BODY_SIZES, BODY_SCALE, bossPose, weaponLines } from './bullhorn-moves.js';
import { registerEnemy } from '../../../definitions/registry.js';

// A Tank (ENEMY_TYPES in numbers.js), with twice an orc's damage.
export const BULLHORN = {
  ...bossSpec('bullhorn'),
  name: 'Bullhorn',
  radius: 0.8,
  critical: 2.2,
  struck: BULLHORN_CLIPS.struck.total,
  ignite: BULLHORN_CLIPS.ignite.total,
  turn: 3.4,
  aim: 3.8,
  walk: STRIDE_LENGTH.speed,
  accel: 10,
  hot: 0,
  haste: 1, // hot 0: he never gets a second phase
  step: 3.2,
  nag: 0.12,
  keep: [3.1, 1.5],
  // he walks up to within the first distance and steps back under the second; a string goes on while the player is within follow
  follow: 4.6,
  waits: { nextLeapAt: 5 },
  firsts: { ...BOSS_DEFAULTS.firsts, nextLeapAt: 2 }, // seconds between two slams, and none sooner than this in a round
  lies: 2.15,
  long: 4.2, // until when the log lies on the ground after the slam, and how far in front of him it ends
  front: 0.72,
}; // half the width of the strip in front of him that the log covers

const STRINGS = [
  { id: 'reap', moves: ['reap'], near: 0, far: 3.7, w: 1 },
  { id: 'reaps', moves: ['reap', 'reap2'], near: 0, far: 3.7, w: 2 },
  { id: 'combo', moves: ['reap', 'reap2', 'ram'], near: 0, far: 3.7, w: 4 },
  { id: 'timber', moves: ['timber'], near: 0, far: 4.4, w: 4, wait: 'nextLeapAt', guarded: 2.5 },
];
export const BULLHORN_KIT = registerKit({
  id: 'bullhorn',
  spec: BULLHORN,
  M: BULLHORN_MOVES,
  clips: BULLHORN_CLIPS,
  pose: bossPose,
  sticks: weaponLines,
  thick: BODY_SIZES.thick * BODY_SCALE,
  arms: 'treelog',
  variant: 'treelog',
  strings: STRINGS,
  spin: '',
  wakes: { nextLeapAt: BULLHORN.firsts.nextLeapAt },
  attacks: { combo: 'reap reap2', heavy: 'ram', area: 'timber' },
  body: 'ram',
});
WEAPON_STATS.treelog.sounds = WOOD_SOUNDS; // wood

export class BullhornSim extends MobSim {
  get kit() {
    return BULLHORN_KIT;
  }
  strikes(fighter, foe, move, hitNo) {
    if (super.strikes(fighter, foe, move, hitNo)) return true;
    const splash = move.hits[hitNo].splash;
    if (!splash || heightOf(foe) >= 0.5) return false;
    return (
      Math.hypot(
        foe.x - fighter.x - Math.sin(fighter.facing) * splash.ahead,
        foe.z - fighter.z - Math.cos(fighter.facing) * splash.ahead,
      ) <= splash.r
    );
  }
  // While the log lies on the ground, whoever is under it is pushed out to the side.
  during(fighter, move) {
    const player = this.state.fighters[0];
    if (
      !move.hits[0].splash ||
      fighter.stateTime < move.hits[0].end ||
      fighter.stateTime > BULLHORN.lies ||
      player.state === 'dead' ||
      this.immune(player)
    )
      return;
    const [ahead, right] = this.aside(player, fighter.x, fighter.z, fighter.facing),
      over = BULLHORN.front - Math.abs(right);
    if (ahead <= 0 || ahead > BULLHORN.long || over <= 0) return;
    this.push(player, fighter.facing + ((right < 0 ? 1 : -1) * Math.PI) / 2, Math.min(over, 4 * STEP_SECONDS));
  }
  // No guard holds against the slam.
  guarding(fighter) {
    return !this.crushing && super.guarding(fighter);
  }
  resolve(i, move) {
    this.crushing = i === 1 && move === 'timber';
    try {
      return super.resolve(i, move);
    } finally {
      this.crushing = false;
    }
  }
}
registerEnemy('bullhorn', { name: 'Bullhorn', Sim: BullhornSim, kit: BULLHORN_KIT, wide: 0.8, tall: 2 });
