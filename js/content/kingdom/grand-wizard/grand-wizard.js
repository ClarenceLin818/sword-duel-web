// The Grand Wizard: guards the chest on the roof of the wizards' tower, and can be fought in practice. Asked for by Clarence: red robes,
// more health and more damage than the Wizard, lightning from afar, and a teleport when a player gets too close.
// He fights like the Wizard (wizard.js), and the teleport is the block Blinks (mob-abilities.js): he never blocks or parries, and a clean
// hit while he is casting stops the spell. His bolt can be blocked and parried, the storm can't, so his staff flashes red before it.
import { WEAPON_STATS, FIGHT_RULES, STEP_SECONDS, heightOf } from '../../../rules/sim.js';
import { bossSpec, registerKit } from '../../../engines/boss.js';
import { WOOD_SOUNDS } from '../../../engines/small-enemies/small-enemy.js';
import { MobSim, withThrows, withTeleport, THROW_FIELDS, TELEPORT_FIELDS, hasVanished } from '../../../engines/mob-abilities.js';
import { WIZARD, BOLT_FLIGHT } from '../wizard/wizard.js';
import {
  GRAND_MOVES,
  GRAND_CLIPS,
  STORM_TIMES,
  TELEPORT_MOVE_TIMES,
  STREAM_TIMES,
  BOLT_TIMES,
  BODY_SIZES,
  BODY_SCALE,
  bossPose,
  bossBones,
  weaponLines,
} from './grand-wizard-moves.js';
import { registerEnemy } from '../../../definitions/registry.js';

// A Mini-boss (ENEMY_TYPES in numbers.js): so many basic hits and parries beat him, whatever the weapon.
export const GRAND_WIZARD = {
  ...bossSpec('grandwizard', WIZARD),
  name: 'Grand Wizard',
  radius: 0.44,
  struck: GRAND_CLIPS.struck.total,
  ignite: GRAND_CLIPS.ignite.total,
  // nextLeapAt: seconds between two spells at least, and before the first one in a round. nextStormAt, streamAt: the same for the storm and
  // the
  // stream.
  waits: { nextLeapAt: 2, nextStormAt: 9, nextStreamAt: 11 },
  firsts: { ...WIZARD.firsts, nextStormAt: 4, nextStreamAt: 7 },
  // The stream of lightning. It follows the player, but never faster than turn (radians a second) nor, where they are, than speed (metres a
  // second; a player runs 5): whoever keeps running stays ahead of it.
  // size: how far beside its middle it still hurts, besides the player's own width. far: how long it is if nothing stops it. high: how high
  // it aims at them.
  stream: { turn: 0.75, speed: 3.4, size: 0.16, far: 20, high: 1.0 },
  // The teleport, see withTeleport in mob-abilities.js. While he waits for the next one he has only his staff.
  blink: { close: 3.0, wait: 5.5, first: 1.5, from: 7, to: 11, far: 16, room: 1.2, tries: 40 },
};
// See BOLT_FLIGHT in wizard.js. Lightning is nearly twice as fast, and like his fire two thirds of it get through a block.
export const LIGHTNING_FLIGHT = { ...BOLT_FLIGHT, speed: 28, size: 0.18, high: 1.1, stays: 0.55, drop: 0.02, bend: 0.01 };
const STRINGS = [
  { id: 'scepter', moves: ['scepter'], near: 0, far: 2.7, w: 5 },
  { id: 'throw', moves: ['zap'], near: 2.7, far: 30, w: 4, wait: 'nextLeapAt' },
  { id: 'twice', moves: ['zap', 'zap'], near: 5, far: 14, w: 3, wait: 'nextLeapAt' },
  { id: 'storm', moves: ['storm'], near: 3.2, far: 30, w: 7, wait: 'nextStormAt', holds: { nextLeapAt: 0.5 } },
  { id: 'stream', moves: ['stream'], near: 3.5, far: 18, w: 7, wait: 'nextStreamAt', holds: { nextLeapAt: 0.3, nextStormAt: 2 } },
];
const FROM = (frame => frame.at.map((value, i) => (value + frame.y[i] * BODY_SIZES.mallow) * BODY_SCALE))(
  bossBones(bossPose(GRAND_MOVES.zap, BOLT_TIMES.out)).staff,
);
export const GRAND_WIZARD_KIT = registerKit({
  id: 'grandwizard',
  spec: GRAND_WIZARD,
  M: GRAND_MOVES,
  clips: GRAND_CLIPS,
  pose: bossPose,
  sticks: weaponLines,
  thick: BODY_SIZES.thick * BODY_SCALE,
  arms: 'grandstaff',
  strings: STRINGS,
  spin: '',
  wakes: { nextLeapAt: 0.6, nextStormAt: 4, nextStreamAt: 7, nextTeleportAt: 1 },
  bare: ['free', 'attack', 'recoil'],
  own: {
    ...THROW_FIELDS,
    ...TELEPORT_FIELDS,
    beamLength: 0,
    beamDrop: 0,
    strikeSpots: [],
    strikeInterval: STORM_TIMES.calls[1] - STORM_TIMES.calls[0],
    strikeCount: STORM_TIMES.calls.length,
  },
  shot: { move: 'zap', back: 'blink', out: BOLT_TIMES.out, flight: LIGHTNING_FLIGHT, from: FROM, reach: 0, near: FROM[2], frail: true },
  blink: { by: 'blink', ...TELEPORT_MOVE_TIMES },
  attacks: { combo: 'scepter', shot: 'zap', area: 'storm stream', teleport: 'blink' },
  steady: ['storm', 'stream', 'blink'],
  fire: 'zap',
  // his own sounds in place of the fire's and of the paladin's spears, see main.js
  cries: { out: 'zapbolt', ends: 'zapburst', mark: 'zapmark', falls: 'thunder' },
  sounds: {
    zap: [['zapgather', BOLT_TIMES.gather]],
    storm: [['zapgather', 0.1]],
    stream: [
      ['zapgather', 0.3],
      ...Array.from({ length: Math.round((STREAM_TIMES.to - STREAM_TIMES.from) / 0.5) }, (unused, i) => [
        'zapstream',
        STREAM_TIMES.from + i * 0.5,
      ]),
    ],
    blink: [
      ['blinkout', TELEPORT_MOVE_TIMES.out - 0.1],
      ['blinkin', TELEPORT_MOVE_TIMES.back - 0.1],
    ],
  },
  check: boss =>
    Array.isArray(boss.strikeSpots) &&
    boss.strikeSpots.length <= STORM_TIMES.calls.length * 3 &&
    boss.strikeSpots.length % 3 === 0 &&
    boss.strikeSpots.every(Number.isFinite),
});
WEAPON_STATS.grandstaff.sounds = WOOD_SOUNDS; // wood
const NOZZLE = (frame => frame.at.map((value, i) => (value + frame.y[i] * BODY_SIZES.mallow) * BODY_SCALE))(
  bossBones(bossPose(GRAND_MOVES.stream, STREAM_TIMES.from)).staff,
); // the same for the stream
export { hasVanished };

// Does the stream flow?
export const isStreamFlowing = (fighter, time = fighter.stateTime) =>
  fighter.state === 'attack' && fighter.move === 'stream' && time >= STREAM_TIMES.from - 1e-6 && time < STREAM_TIMES.to - 1e-6;
// The point of the stream that is this far from the staff.
export const streamAt = (fighter, far) => {
  const sin = Math.sin(fighter.facing),
    cos = Math.cos(fighter.facing);
  return {
    x: fighter.x + NOZZLE[2] * sin - NOZZLE[0] * cos + sin * far,
    z: fighter.z + NOZZLE[2] * cos + NOZZLE[0] * sin + cos * far,
    up: NOZZLE[1] - fighter.beamDrop * far,
  };
};

// f.nextStreamAt: as below. f.beamLength: how long the stream is now. f.beamDrop: how much it sinks for every metre.
// f.nextTeleportAt, f.nextStormAt: not sooner than this. f.teleportX, f.teleportZ: where his teleport takes him. f.strikeSpots: the spots
// of the storm, as [number, x,
// z] one after the other, a new list each time, because copies of the state share it. f.strikeInterval: seconds between two. f.strikeCount:
// how many.
export class GrandWizardSim extends withTeleport(withThrows(MobSim)) {
  get kit() {
    return GRAND_WIZARD_KIT;
  }
  shakes(fighter) {
    return (
      super.shakes(fighter) ||
      (fighter.move === 'storm' && fighter.stateTime < STORM_TIMES.calls.at(-1) + STORM_TIMES.falls) ||
      (fighter.move === 'stream' && fighter.stateTime < STREAM_TIMES.to)
    );
  }
  // The stream turns after the player and ends where something stands in its way.
  pours(fighter, foe, quick) {
    const stream = GRAND_WIZARD.stream,
      distance = Math.max(1, this.span()),
      to = Math.atan2(foe.x - fighter.x, foe.z - fighter.z) + Math.asin(Math.min(0.5, NOZZLE[0] / distance));
    if (fighter.stateTime >= GRAND_MOVES.stream.aim)
      this.turn(fighter, to, Math.min(stream.turn, stream.speed / distance) * quick * STEP_SECONDS);
    const y = this.floor(fighter.x, fighter.z);
    fighter.beamDrop = (NOZZLE[1] - stream.high - (this.floor(foe.x, foe.z) - y)) / Math.max(2.5, distance - NOZZLE[2]);
    // twenty times a second is enough for this
    if (fighter.beamLength && Math.floor(fighter.stateTime * 20) === Math.floor((fighter.stateTime - STEP_SECONDS * quick) * 20)) return;
    let was = null;
    fighter.beamLength = stream.far;
    for (let far = 0; far <= stream.far; far += 0.5) {
      const stream = streamAt(fighter, far),
        now = { x: stream.x, y: y + stream.up, z: stream.z };
      if (far && (now.y <= this.floor(stream.x, stream.z) || this.stops(was, now))) {
        fighter.beamLength = far;
        break;
      }
      was = now;
    }
  }
  scorched(fighter, foe) {
    const stream = streamAt(fighter, 0),
      sin = Math.sin(fighter.facing),
      cos = Math.cos(fighter.facing),
      x = foe.x - stream.x,
      z = foe.z - stream.z,
      along = x * sin + z * cos,
      feet = this.floor(foe.x, foe.z) + heightOf(foe),
      y = this.floor(fighter.x, fighter.z) + streamAt(fighter, along).up;
    return (
      along > 0 &&
      along <= fighter.beamLength + FIGHT_RULES.radius &&
      Math.abs(x * cos - z * sin) <= GRAND_WIZARD.stream.size + FIGHT_RULES.radius &&
      y > feet - GRAND_WIZARD.stream.size &&
      y < feet + 1.9
    );
  }
  // It hurts again and again but holds nobody fast: whoever is in it can still walk out.
  resolve(i, move) {
    if (i !== 1 || move !== 'stream') return super.resolve(i, move);
    const [player, fighter] = this.state.fighters,
      damage = this.opts.endless ? 0 : this.blow(fighter, move).damage;
    player.sinceHit = 0;
    if (this.god || !damage) {
      this.emit('burn', 0, { move, damage: 0 });
      return 'burn';
    }
    player.health = Math.max(0, player.health - damage);
    this.emit('burn', 0, { move, damage });
    if (player.health <= 0) {
      player.slideLeft = 0;
      player.velocityX = player.velocityZ = 0;
      this.set(player, 'dead', { blockHeld: false });
    }
    return this.infects(1, move, 'burn');
  }
  begins(fighter, foe, move) {
    fighter.beamLength = 0;
    if (fighter.strikeSpots.length) fighter.strikeSpots = [];
    super.begins(fighter, foe, move);
  }
  during(fighter, move, quick) {
    const foe = this.state.fighters[0],
      now = time => this.passes(fighter, time, quick);
    if (fighter.move === 'storm')
      STORM_TIMES.calls.forEach((call, i) => {
        if (now(call)) {
          let { x, z } = foe;
          const lead = i && this.random(fighter) < 0.6 ? STORM_TIMES.falls * 0.75 : 0,
            aimX = x + foe.velocityX * lead,
            aimZ = z + foe.velocityZ * lead;
          if (lead && this.open(aimX, aimZ) > 0) {
            x = aimX;
            z = aimZ;
          }
          fighter.strikeSpots = [...fighter.strikeSpots, i, x, z];
          this.emit('mark', 1, { move: 'storm', spear: i });
        } // the later ones also fall where somebody running will be
        if (now(call + STORM_TIMES.falls)) this.emit('strike', 1, { move: 'storm', spear: i });
      });
    if (fighter.move === 'stream' && fighter.stateTime < STREAM_TIMES.to) this.pours(fighter, foe, quick);
    if (fighter.move === 'blink' && fighter.stateTime >= move.chain)
      for (const [id, at] of [
        ['stream', fighter.nextStreamAt],
        ['storm', fighter.nextStormAt],
      ])
        if (this.state.fightTime >= at) return this.string(fighter, foe, id); // otherwise his bolt follows, see withThrows
    super.during(fighter, move, quick);
  }
  // Lightning strikes whoever stands on its spot. After one has struck, those already marked spare that player.
  lands(fighter) {
    if (!fighter.isBoss || fighter.state !== 'attack' || !['storm', 'stream'].includes(fighter.move)) return super.lands(fighter);
    const foe = this.state.fighters[0];
    if (foe.state === 'dead') return false;
    if (this.slips(foe) || this.immune(foe)) return false;
    if (fighter.move === 'stream') {
      const height = Math.floor((fighter.stateTime - STREAM_TIMES.from) / STREAM_TIMES.every + 1e-6);
      if (!isStreamFlowing(fighter) || height <= fighter.lastHitIndex || !this.scorched(fighter, foe)) return false;
      fighter.lastHitIndex = height;
      return true;
    }
    return this.spotted(fighter, foe, STORM_TIMES.ring, i => STORM_TIMES.calls[i] + STORM_TIMES.falls);
  }
}
registerEnemy('grandwizard', {
  name: 'Grand Wizard',
  Sim: GrandWizardSim,
  kit: GRAND_WIZARD_KIT,
  throws: true,
  taste: { far: true },
  wide: 0.44,
  tall: 1.15,
});
