// The Wizard: an opponent for practice, a fighter's size, with a staff. He shoots fire from afar and swings the staff at whoever comes
// close, and he never blocks or parries. Asked for by Clarence: less health than the Knight, and one and a half times his damage.
// He throws a bolt of fire the way the Troll throws his spear, see withThrows in mob-abilities.js. A clean hit while he is gathering the
// fire
// puts it out.
import { WEAPON_STATS } from '../../../rules/sim.js';
import { BOSS_DEFAULTS, bossSpec, registerKit } from '../../../engines/boss.js';
import { WOOD_SOUNDS } from '../../../engines/small-enemies/small-enemy.js';
import { MobSim, withThrows, THROW_FIELDS } from '../../../engines/mob-abilities.js';
import {
  WIZARD_MOVES,
  WIZARD_CLIPS,
  THROW_TIMES,
  STRIDE_LENGTH,
  BODY_SIZES,
  BODY_SCALE,
  bossPose,
  bossBones,
  weaponLines,
} from './wizard-moves.js';
import { registerEnemy } from '../../../definitions/registry.js';

// He is a Basic Ranged mob (ENEMY_TYPES in numbers.js), and one parry of his staff breaks his posture. A bolt that is parried costs him as
// much.
export const WIZARD = {
  ...bossSpec('wizard'),
  name: 'Wizard',
  radius: 0.4,
  kneel: 2.4,
  critical: 1.9,
  struck: WIZARD_CLIPS.struck.total,
  ignite: WIZARD_CLIPS.ignite.total,
  turn: 5.2,
  aim: 5.6,
  walk: STRIDE_LENGTH.speed,
  accel: 16,
  hot: 0,
  haste: 1, // hot 0: he never gets a second phase
  step: 1.6,
  nag: 0.08,
  keep: [9.5, 5.0],
  // he comes up to within the first distance and steps back under the second; a second bolt follows the first however far away the player
  // is
  follow: 30,
  quiet: true,
  flinch: 0.4, // quiet: he walks like a fighter. flinch: a hit makes him give way this long
  waits: { nextLeapAt: 2.3 },
  firsts: { ...BOSS_DEFAULTS.firsts, nextLeapAt: 1 },
  front: 0.42,
}; // waits: seconds between two spells at least, firsts: none sooner than this in a round

// The flight of a bolt, see withThrows in mob-abilities.js. stays: how long it takes to burst. through: the share of its damage that still
// burns whoever blocks it, asked for by Clarence. A parry lets nothing through.
export const BOLT_FLIGHT = {
  speed: 15,
  size: 0.17,
  high: 1.05,
  lead: 0.85,
  odds: 0.5,
  stays: 0.7,
  drop: 0.03,
  bend: 0.02,
  edge: 0.05,
  over: 2.2,
  through: 2 / 3,
};
const STRINGS = [
  { id: 'swing', moves: ['crook'], near: 0, far: 2.5, w: 5 },
  { id: 'throw', moves: ['bolt'], near: 2.7, far: 30, w: 5, wait: 'nextLeapAt' },
  { id: 'twice', moves: ['bolt', 'bolt'], near: 5, far: 12, w: 2.5, wait: 'nextLeapAt' },
  { id: 'spring', moves: ['retreat'], near: 0, far: 3.4, w: 2.5, wait: 'nextLeapAt' },
];
// Where the crystal is when the fire leaves it: this far to his right, up and ahead.
const FROM = (frame => frame.at.map((value, i) => (value + frame.y[i] * BODY_SIZES.mallow) * BODY_SCALE))(
  bossBones(bossPose(WIZARD_MOVES.bolt, THROW_TIMES.out)).staff,
);
export const WIZARD_KIT = registerKit({
  id: 'wizard',
  spec: WIZARD,
  M: WIZARD_MOVES,
  clips: WIZARD_CLIPS,
  pose: bossPose,
  sticks: weaponLines,
  thick: BODY_SIZES.thick * BODY_SCALE,
  arms: 'wizardstaff',
  strings: STRINGS,
  spin: '',
  wakes: { nextLeapAt: 0.6 },
  own: THROW_FIELDS,
  bare: ['free', 'attack', 'recoil'],
  attacks: { combo: 'crook', shot: 'bolt', step: 'retreat' },
  shot: { move: 'bolt', back: 'retreat', out: THROW_TIMES.out, flight: BOLT_FLIGHT, from: FROM, reach: 0, near: FROM[2], frail: true },
  fire: 'bolt', // the move that is heard and seen as fire, see main.js
  sounds: { bolt: [['firegather', THROW_TIMES.gather]] },
});
WEAPON_STATS.wizardstaff.sounds = WOOD_SOUNDS; // the staff is made of wood

export class WizardSim extends withThrows(MobSim) {
  get kit() {
    return WIZARD_KIT;
  }
}
registerEnemy('wizard', { name: 'Wizard', Sim: WizardSim, kit: WIZARD_KIT, throws: true, taste: { far: true }, wide: 0.4, tall: 1 });
