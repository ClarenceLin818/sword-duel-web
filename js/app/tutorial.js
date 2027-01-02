// The tutorial: one lesson per control, against a dummy that does only what the lesson needs. No drawing and no sound here.
// After each success both fighters go back to their places at full health and the next lesson starts.
// Lessons with isle are about what only the levels have. They take place on Scout Island (level-rules.js), with everybody out of the way
// whom the lesson doesn't need.
import { WEAPON_STATS, CHARGES, TICK_SECONDS, STEP_SECONDS, FIGHT_RULES } from '../rules/sim.js';
import { LEVEL_ENGINE_RULES } from '../engines/level-rules.js';
import { giveItem } from '../definitions/items.js';
import { CHESTS, at } from '../content/isle/isle-map.js';

const mine = event => event.by === 0,
  onDummy = event => event.by === 1; // hit, block, parry and break events name the fighter they happen to
// ---------- setting up the island ----------
const AWAY = -400,
  SPOT = [57, 34],
  ONE = 5,
  // where those go whom a lesson doesn't need; flat, open ground by the first campfire; the two Scouts who stand in as dummies, by their
  // fighter's number
  TWO = 6;
const put = (fighter, x, z, face) => Object.assign(fighter, { x, z, lastX: x, lastZ: z, facing: face });
// The player at x, z, and only the Scouts of the list still there, besides Big Toast on his own island far away, whose end would end the
// game: [number, how far to the side, how far ahead, facing the player]. They see and hear as always, but never do anything.
function stage(sim, scouts, [x, z] = SPOT, face = 0) {
  sim.mobs.forEach(i => {
    const mob = sim.state.fighters[i];
    if (i !== sim.mobs.length && !scouts.some(scout => scout[0] === i))
      put(Object.assign(mob, { state: 'dead', health: 0, stateTime: 9 }), AWAY, AWAY, 0);
  });
  put(sim.p, x, z, face);
  for (const [i, side, ahead, facing] of scouts) {
    const mob = sim.state.fighters[i],
      atX = x + side,
      atZ = z + ahead;
    mob.lookAngle = facing ? Math.atan2(x - atX, z - atZ) : face;
    put(mob, atX, atZ, mob.lookAngle);
    mob.homePlace = [atX, atZ];
    sim.B[i - 1].step = () => ({});
  }
}
const heal = sim => {
  for (const i of [ONE, TWO]) {
    const mob = sim.state.fighters[i];
    if (mob.state !== 'dead') mob.health = mob.maxHealth;
  }
}; // so that a lesson can't run out of dummies
const apart = sim => {
  const scout = sim.state.fighters[ONE];
  return Math.hypot(scout.x - sim.p.x, scout.z - sim.p.z);
};
const noticed = sim => sim.after(ONE) && sim.p.move !== 'critical' && 'He noticed you. Try again.';

// key: the actions of the Controls page a lesson is about. does: what the dummy does, stand (default), strike, charge or leap: a jump
// attack.
// text(k, dev): k are the player's own names for these actions, dev is key, pad or touch.
// won(e, look): is this event the goal? lost(sim): what to say if the lesson has to start again.
// locked: whether the lesson starts with the camera locked on; without it the lock stays as the player left it.
// watch(t, sim, look): the same for goals that are not one event, asked every tick. keep(sim): what is put right every tick.
const LEAPS = 2.6; // from how far away the dummy leaps, in metres
const howToSwitch = (keys, device) => {
  if (device === 'touch') return 'Swipe sideways';
  if (device === 'pad') return 'Flick the right stick to the side';
  return `Move the mouse towards the other one${keys[0] ? ` or press ${keys[0]}` : ''}`;
};

export const TUTORIAL_LESSONS = [
  {
    id: 'move',
    locked: false,
    title: 'Move',
    key: ['Forward', 'Left', 'Back', 'Right'],
    text: keys => `Walk around with ${keys.join(', ')}.`,
    watch: (tutorial, sim) => {
      const fighter = sim.state.fighters[0];
      tutorial.far += Math.hypot(fighter.velocityX, fighter.velocityZ) * TICK_SECONDS;
      return tutorial.far >= 4;
    },
  },
  {
    id: 'lock',
    locked: false,
    title: 'Lock on',
    key: ['Lock'],
    text: keys =>
      `Press ${keys[0]} to lock your camera on to the enemy, so that you always face them. ` +
      `Press it again to let go. Only with bosses it locks on by itself.`,
    watch: (tutorial, sim, look) => look.locked,
  },
  {
    id: 'attack',
    title: 'Attack',
    key: ['Attack'],
    text: keys => `Walk up to the dummy and tap ${keys[0]} to hit it.`,
    won: event => event.kind === 'hit' && onDummy(event),
  },
  {
    id: 'aim',
    locked: true,
    title: 'Aim freely',
    key: ['Lock'],
    text: keys =>
      `Press ${keys[0]} to let go of the lock. The ring in the middle of the screen is where your attacks go. ` +
      `Point it at the dummy and hit it.`,
    won: (event, look) => event.kind === 'hit' && onDummy(event) && !look.locked,
  },
  {
    id: 'combo',
    title: 'Three attacks in a row',
    key: ['Attack'],
    text: keys => `Tap ${keys[0]} three times and land the third attack.`,
    won: event => event.kind === 'hit' && onDummy(event) && event.move === 'slash3',
  },
  {
    id: 'charge',
    title: 'Charged attack',
    key: ['Attack'],
    text: keys => `Hold ${keys[0]} to charge, and hit the dummy. It leaps forward, so start from a few steps away.`,
    won: event => event.kind === 'hit' && onDummy(event) && CHARGES.includes(event.move),
  },
  {
    id: 'block',
    title: 'Block',
    key: ['Block'],
    does: 'strike',
    text: keys => `Hold ${keys[0]} until the dummy’s attack lands on your guard. Blocking fills your posture bar.`,
    won: event => event.kind === 'block' && mine(event),
  },
  {
    id: 'parry',
    title: 'Parry',
    key: ['Block'],
    does: 'strike',
    text: keys => `Press ${keys[0]} just before the dummy’s attack lands.`,
    won: event => event.kind === 'parry' && mine(event),
  },
  {
    id: 'dash',
    title: 'Dash',
    key: ['Dash'],
    text: keys => `Hold a direction and press ${keys[0]}.`,
    won: event => event.kind === 'dash' && mine(event),
  },
  {
    id: 'roll',
    title: 'Roll',
    key: ['Roll'],
    text: keys => `Hold a direction and press ${keys[0]}. For a moment nothing can hit you.`,
    won: event => event.kind === 'roll' && mine(event),
  },
  {
    id: 'jump',
    title: 'Jump',
    key: ['Jump'],
    text: keys => `Press ${keys[0]} to jump.`,
    won: event => event.kind === 'jump' && mine(event),
  },
  {
    id: 'sprint',
    title: 'Sprint',
    key: ['Forward'],
    text: keys => `Tap ${keys[0]} twice quickly and keep it held.`,
    watch: (tutorial, sim) => {
      tutorial.ran = sim.state.fighters[0].sprinting ? tutorial.ran + TICK_SECONDS : 0;
      return tutorial.ran >= 0.5;
    },
  },
  {
    id: 'jumpAttack',
    title: 'Jump attack',
    key: ['Jump', 'Attack'],
    text: keys => `Press ${keys[0]}, then ${keys[1]} in the air, and land on the dummy. It can’t be blocked or parried.`,
    won: event => event.kind === 'hit' && onDummy(event) && event.move === 'jumpAttack',
  },
  {
    id: 'yellow',
    title: 'Yellow flash',
    key: ['Block'],
    does: 'charge',
    text: keys =>
      `A weapon that flashes yellow is about to land a charged attack. It goes through a block, but you can parry it: ` +
      `press ${keys[0]} just before it lands.`,
    won: event => mine(event) && event.kind === 'parry' && CHARGES.includes(event.move),
  },
  {
    id: 'red',
    title: 'Red flash',
    key: ['Roll'],
    does: 'leap',
    text: keys => `A weapon that flashes red can’t be blocked or parried. Press ${keys[0]} to roll out of its way.`,
    won: event => onDummy(event) && event.kind === 'miss' && event.move === 'jumpAttack',
  },
  {
    id: 'critical',
    title: 'Critical strike',
    key: ['Attack'],
    text: keys =>
      `The dummy’s posture is almost full. Hit it to drop it to one knee, then press ${keys[0]} up close ` +
      `while the red circle shows. Nothing can hurt you during it.`,
    begin: sim => {
      sim.state.fighters[1].posture = FIGHT_RULES.posture - 1;
    },
    keep: sim => {
      const fighter = sim.state.fighters[1];
      if (fighter.state === 'free') fighter.posture = Math.max(fighter.posture, FIGHT_RULES.posture - 1);
    },
    won: event => event.kind === 'hit' && onDummy(event) && event.move === 'critical',
  },
  {
    id: 'throw',
    title: 'Throw your weapon',
    touch: 'Press the Throw button.',
    key: ['Block', 'Attack'],
    text: keys => `Hold ${keys[0]}, then press ${keys[1]} to throw your weapon. It flies where the ring points.`,
    won: event => event.kind === 'release' && mine(event),
  },
  {
    id: 'pickup',
    title: 'Pick it up',
    key: ['Block', 'Attack'],
    text: () => 'Throw your weapon again, then walk over it to pick it up. Without it you can only punch.',
    won: event => event.kind === 'pickup' && mine(event),
  },
  {
    id: 'switch',
    locked: true,
    title: 'Switch the lock',
    isle: true,
    key: ['Switch'],
    text: (keys, dev) =>
      `You’re locked on to one of two Scouts. ` + `${howToSwitch(keys, dev)} to lock on to ${dev === 'key' ? 'him' : 'the other one'}.`,
    begin: sim =>
      stage(sim, [
        [ONE, 2.2, 5, true],
        [TWO, -2.2, 5, true],
      ]),
    keep: heal,
    watch: (tutorial, sim, look) => {
      if (!look.locked || !(look.foe > 0)) return false;
      tutorial.foe ??= look.foe;
      return look.foe !== tutorial.foe;
    },
  },
  {
    id: 'crouch',
    title: 'Crouch',
    isle: true,
    key: ['Crouch'],
    text: keys =>
      `Enemies in the levels hear footsteps within ${LEVEL_ENGINE_RULES.ears.near} metres. Press ${keys[0]} to crouch: ` +
      `you’re slow, but silent. Sneak up right behind the Scout.`,
    begin: sim => stage(sim, [[ONE, 0, 5.5, false]]),
    keep: heal,
    watch: (tutorial, sim) => {
      tutorial.near = sim.p.crouching && apart(sim) <= 1.7 && sim.state.fighters[ONE].heardTime < 0 ? tutorial.near + TICK_SECONDS : 0;
      return tutorial.near >= 0.3;
    },
    lost: noticed,
  },
  {
    id: 'backstab',
    title: 'Backstab',
    isle: true,
    key: ['Attack', 'Crouch'],
    text: keys =>
      `Get close behind the Scout, crouching with ${keys[1]} if you like. When a red circle shows on him, ` +
      `press ${keys[0]}: an attack from behind is a critical strike.`,
    begin: sim => stage(sim, [[ONE, 0, 5.5, false]]),
    keep: heal,
    won: event => event.kind === 'hit' && event.by === ONE && event.move === 'critical',
    lost: noticed,
  },
  {
    id: 'heal',
    title: 'Healing pot',
    isle: true,
    key: ['Heal'],
    text: keys =>
      `In the levels you carry ${LEVEL_ENGINE_RULES.pot.begins} healing pots. Press ${keys[0]} to drink one. ` +
      `Being hit or dodging before it’s empty stops you.`,
    begin: sim => {
      stage(sim, []);
      sim.p.health = Math.round(sim.most(sim.p) * 0.4);
    },
    won: event => event.kind === 'healed',
  },
  {
    id: 'chest',
    title: 'Open a chest',
    isle: true,
    key: ['Interact'],
    text: keys => `Walk up to the chest and press ${keys[0]} to open it. Press ${keys[0]} again to pick up what’s in it.`,
    begin: sim => {
      const [x, z] = at(...CHESTS[0].at),
        [fx, fz] = at(...CHESTS[0].face),
        distance = Math.hypot(fx - x, fz - z);
      stage(sim, [], [x + ((fx - x) / distance) * 4.5, z + ((fz - z) / distance) * 4.5], Math.atan2(x - fx, z - fz));
    },
    won: event => event.kind === 'found',
  },
  {
    id: 'spin',
    title: 'Spin attack',
    isle: true,
    key: ['Spin'],
    text: keys =>
      `You learn this one from a chest. Walk up to the Scouts and press ${keys[0]}: you spin round three times ` +
      `and hit everyone near you. Nobody can block or parry it, and blows hurt you but don’t interrupt you. ` +
      `Only a grab does. The dot turns red when it would hit. It’s ready again after ${LEVEL_ENGINE_RULES.spin.load} seconds.`,
    begin: sim => {
      stage(sim, [
        [ONE, 1.0, 6, true],
        [TWO, -1.0, 6, true],
      ]);
      giveItem(sim.p, 'spin');
    },
    keep: heal,
    won: event => event.kind === 'hit' && !mine(event) && event.move === 'spinAttack',
  },
];
export const PRAISE_TIME = 1.4; // seconds between a success, or a failure, and the next try

export class Tutorial {
  constructor(at = 0) {
    this.at = at;
    this.fresh();
  }
  get lesson() {
    return TUTORIAL_LESSONS[this.at];
  }
  get done() {
    return this.at >= TUTORIAL_LESSONS.length;
  }
  fresh() {
    this.far = 0;
    this.ran = 0;
    this.passed = -1;
    this.failed = -1;
    this.why = '';
    this.near = 0;
    this.foe = undefined;
    this.wait = 1;
    this.press = 0;
  }
  // Puts both fighters back in their places. There is no countdown, and nobody can lose health.
  begin(sim, weapons, map) {
    sim.begin(weapons, map);
    sim.opts.endless = true;
    sim.state.phase = 'fight';
    this.fresh();
    this.lesson?.begin?.(sim);
  }
  // The dummy's buttons, asked every half tick.
  think(sim) {
    const [you, dummy] = sim.state.fighters,
      does = this.lesson?.does,
      idle = {};
    if (!does || this.passed >= 0 || sim.state.pauseLeft > 0) return idle;
    if (this.press > 0) {
      this.press -= STEP_SECONDS;
      return { attack: true };
    }
    if (does === 'leap' && dummy.state === 'jump') return { forward: 1, attack: dummy.stateTime > 0.2 };
    if (dummy.state !== 'free' || you.state === 'stagger') return idle;
    const attack = WEAPON_STATS[dummy.weapon].M[does === 'charge' ? 'thrust' : 'slash1'],
      near = does === 'leap' ? LEAPS : Math.max(1.3, attack.travel - 0.35);
    if (sim.dist() > near) return { forward: 0.6 };
    this.wait -= STEP_SECONDS;
    if (this.wait > 0) return idle;
    this.wait = 1.4;
    if (does === 'leap') return { forward: 1, jump: true };
    this.press = does === 'charge' ? FIGHT_RULES.tapHold + 0.15 : STEP_SECONDS;
    return { attack: true };
  }
  // Called after every tick with that tick's events. Returns 'passed' at a success and 'next' when it is time to reset, for the next lesson
  // or for the same one again.
  tick(sim, events, look) {
    if (this.done) return '';
    if (this.passed >= 0) {
      this.passed += TICK_SECONDS;
      if (this.passed < PRAISE_TIME) return '';
      this.at++;
      return 'next';
    }
    if (this.failed >= 0) {
      this.failed += TICK_SECONDS;
      return this.failed < PRAISE_TIME ? '' : 'next';
    }
    const lesson = this.lesson;
    lesson.keep?.(sim);
    if (!(lesson.watch?.(this, sim, look) || (lesson.won && events.some(event => lesson.won(event, look))))) {
      if ((this.why = lesson.lost?.(sim) || '')) this.failed = 0;
      return '';
    }
    this.passed = 0;
    return 'passed';
  }
}
