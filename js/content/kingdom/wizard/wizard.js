// The Wizard: an opponent for practice, a fighter's size, with a staff. He shoots fire from afar and swings the staff at whoever comes
// close, and he never blocks or parries. Asked for by Clarence: less health than the Knight, and one and a half times his damage.
// He throws a bolt of fire the way the Troll throws his spear, see Throws in mob-abilities.js. A clean hit while he is gathering the fire
// puts it out.
import { ARMS } from '../../../rules/sim.js';
import { BOSS, built, enlist } from '../../../engines/boss.js';
import { WOOD_SOUNDS } from '../../../engines/small-enemies/small-enemy.js';
import { MobSim, Throws, FLYING } from '../../../engines/mob-abilities.js';
import { WIZARD_MOVES, WIZARD_CLIPS, THROWN, STRIDE, BODY, SCALE, bossPose, bossBones, bossSticks } from './wizard-moves.js';
import { joins } from '../../../definitions/registry.js';

// He is a Basic Ranged mob (TYPES in numbers.js), and one parry of his staff breaks his posture. A bolt that is parried costs him as much.
export const WIZARD = {
  ...built('wizard'),
  name: 'Wizard',
  radius: 0.4,
  kneel: 2.4,
  critical: 1.9,
  struck: WIZARD_CLIPS.struck.total,
  ignite: WIZARD_CLIPS.ignite.total,
  turn: 5.2,
  aim: 5.6,
  walk: STRIDE.speed,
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
  waits: { leapAt: 2.3 },
  firsts: { ...BOSS.firsts, leapAt: 1 },
  front: 0.42,
}; // waits: seconds between two spells at least, firsts: none sooner than this in a round

// The flight of a bolt, see Throws in mob-abilities.js. stays: how long it takes to burst. through: the share of its damage that still
// burns whoever blocks it, asked for by Clarence. A parry lets nothing through.
export const FIRE = {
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
  { id: 'throw', moves: ['bolt'], near: 2.7, far: 30, w: 5, wait: 'leapAt' },
  { id: 'twice', moves: ['bolt', 'bolt'], near: 5, far: 12, w: 2.5, wait: 'leapAt' },
  { id: 'spring', moves: ['retreat'], near: 0, far: 3.4, w: 2.5, wait: 'leapAt' },
];
// Where the crystal is when the fire leaves it: this far to his right, up and ahead.
const FROM = (frame => frame.at.map((value, i) => (value + frame.y[i] * BODY.mallow) * SCALE))(
  bossBones(bossPose(WIZARD_MOVES.bolt, THROWN.out)).staff,
);
export const STAFF = enlist({
  id: 'wizard',
  spec: WIZARD,
  M: WIZARD_MOVES,
  clips: WIZARD_CLIPS,
  pose: bossPose,
  sticks: bossSticks,
  thick: BODY.thick * SCALE,
  arms: 'wizardstaff',
  strings: STRINGS,
  spin: '',
  wakes: { leapAt: 0.6 },
  own: FLYING,
  bare: ['free', 'attack', 'recoil'],
  attacks: { combo: 'crook', shot: 'bolt', step: 'retreat' },
  shot: { move: 'bolt', back: 'retreat', out: THROWN.out, flight: FIRE, from: FROM, reach: 0, near: FROM[2], frail: true },
  fire: 'bolt', // the move that is heard and seen as fire, see main.js
  sounds: { bolt: [['firegather', THROWN.gather]] },
});
ARMS.wizardstaff.sounds = WOOD_SOUNDS; // the staff is made of wood

export class WizardSim extends Throws(MobSim) {
  get kit() {
    return STAFF;
  }
}
joins('wizard', { name: 'Wizard', Sim: WizardSim, kit: STAFF, throws: true, taste: { far: true }, wide: 0.4, tall: 1 });
