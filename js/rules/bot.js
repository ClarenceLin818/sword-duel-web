// The AI opponent. It looks at the other fighter the way a person does (late, by its reaction time) and answers by
// holding and releasing the same buttons a person has. It never reads the other player's buttons.
import { SIDESTEP_DISTANCE } from '../definitions/numbers.js';
import {
  WEAPON_STATS,
  attackSpeedOf,
  currentAttackSpeed,
  COMBO_ATTACKS,
  FIGHT_RULES,
  RIPOSTE,
  SPRINT,
  SPECIAL,
  THROW_RULES,
  DASH,
  ROLL,
  JUMP,
  DODGE_MOVES,
  JUMP_CLEARS,
  SPIN_ATTACK,
  diveDistanceLeft,
  diveTipDistance,
} from './sim.js';
import { flightTime } from '../definitions/throw-rules.js';
import { CRITICAL } from '../definitions/special-attacks.js';
const arm = fighter => WEAPON_STATS[fighter.weapon];
// When an attack reaches someone straight ahead. A wide sweep starts to hit at the side first, and gives this as ahead.
const contact = moveData => moveData.ahead ?? moveData.hit;
// The thrown weapon is still in the air. flyTime keeps its last value while the weapon lies on the floor.
const flying = fighter => fighter.flyTime >= 0 && fighter.restAt < 0;
const STRIKE = CRITICAL; // from how far away a critical strike can start, in metres, and how far into the stagger, in seconds
// No block helps against an attack that flashes, so part of its skill at blocking goes into getting out of the way. So does all of its
// skill at parrying if the flash is red; a yellow one it parries as often as any other blow.
const GUARD = 0.6;
const PAST = 0.6; // how often it dashes through an attack instead of rolling past it, when it means to hit back
const AGAIN = 0.15,
  WARIEST = 0.75; // see aside
const HOP = 20; // seconds it remembers that someone jumped over its slash
const JAB = 0.6; // how much of its counter chance it strikes into the wind-up of a charged attack
const BOT_PRESETS = {
  easy: {
    reaction: 0.35,
    parry: 0.1,
    block: 0.5,
    pause: 2.5,
    combo: 1,
    thrust: 0,
    sharpen: 0,
    counter: 0,
    dodge: 0.1,
    dash: 0,
    jump: 0,
    through: 0,
    sprint: false,
    moving: 0,
    throws: 0,
    draws: 0,
    wary: 0,
    strike: 0.4,
    charge: 0,
    learn: 0.1,
    aside: 0.2,
  },
  normal: {
    reaction: 0.25,
    parry: 0.35,
    block: 0.75,
    pause: 1.5,
    combo: 2,
    thrust: 0.15,
    sharpen: 0.2,
    counter: 0.5,
    dodge: 0.3,
    dash: 0.3,
    jump: 0.2,
    through: 0.05,
    sprint: true,
    moving: 0.5,
    throws: 0.25,
    draws: 0.35,
    wary: 0.4,
    strike: 0.85,
    charge: 0.15,
    learn: 0.4,
    aside: 0.4,
  },
  hard: {
    reaction: 0.18,
    parry: 0.7,
    block: 0.95,
    pause: 0.8,
    combo: 3,
    thrust: 0.3,
    sharpen: 0.15,
    counter: 0.9,
    dodge: 0.45,
    dash: 0.6,
    jump: 0.35,
    through: 0.2,
    sprint: true,
    moving: 0.7,
    throws: 0.4,
    draws: 0.6,
    wary: 0,
    strike: 1,
    charge: 0.25,
    learn: 0.25,
    aside: 0.6,
  },
};

// dodge: chance to roll or jump away from a red attack it has recognised, raised by parry and block, see evades. 0 means never. jump and
// through: how many of those are
// jumps, or a dash straight through at the last moment. The rest are rolls.
// dash: chance to dash in when a gap is too long to walk, and to dash back after its own attack.
// sprint: whether it sprints to close a long gap.
// moving: chance to attack out of its sprint, dash, roll or jump instead of ending that move first.
// throws: chance to throw its weapon when a good moment comes up, at most once a round.
// draws: chance that it draws such a throw back first, which makes it faster and lets it fly further.
// wary: added to its parry chance once its posture is at 60 or more.
// learn: how much of the remaining chance to be hit it takes away for each earlier red attack of the same kind in the last 10 s, by dodging
// the next.
// aside: only for a mob, who can't dodge. Chance to step aside from a jump attack, more by AGAIN for every other one in the last 10 s, up
// to WARIEST.
// strike: chance to go for the critical strike when the opponent is on one knee. Otherwise it stands back.
// charge: chance to end a combo by holding its next attack, which turns it into the charged one.
// mode: idle | block | parry | dodge | attack | full
// attackChoice: any | 1 | 2 | 3 | thrust
class Bot {
  constructor(set = {}, random = Math.random) {
    this.set = { mode: 'full', attackChoice: 'any', hold: false, ...BOT_PRESETS.normal, ...set };
    this.rnd = random;
    this.reset();
  }
  reset() {
    this.seen = null;
    this.plan = null;
    this.string = null;
    this.blocks = 0;
    this.readyAt = 1 + this.rnd() * 0.5;
    this.side = 1;
    this.sideAt = 0;
    this.logAt = 0;
    this.pounce = -9;
    this.thought = 'Watching';
    this.out = {};
    this.guarded = false;
    this.reply = false;
    this.staggerAt = null;
    this.strikes = false;
    this.rolled = [];
    this.hopped = -99;
    this.landing = null;
    this.lockedTill = -9;
    this.sure = -9;
    this.far = null;
    this.press = null;
    this.jumps = [];
    this.charges = [];
    this.rolls = 0;
    this.rushed = -9;
    this.dashes = [];
    this.toss = null;
    this.chance = false;
    this.mercy = 0;
    this.last = null;
    this.going = { vx: 0, vz: 0 };
  }
  between(least, most) {
    return least + (most - least) * this.rnd();
  }

  step(duel, me) {
    const settings = this.set,
      foe = duel.state.fighters[0],
      now = duel.state.fightTime,
      buttons = (this.out = { attack: false, block: false, dash: false, roll: false, jump: false, sprint: false, forward: 0, side: 0 });
    if (duel.state.phase !== 'fight') return buttons;
    this.watch(foe, now);
    for (; this.logAt < duel.events.length; this.logAt++) this.notice(duel.events[this.logAt], me, foe, now);
    if (settings.mode === 'idle') {
      this.thought = 'Standing still';
      return buttons;
    }
    if (settings.mode === 'block') {
      this.thought = 'Holding block';
      buttons.block = true;
      return buttons;
    }
    if (settings.mode !== 'attack') this.defend(buttons, duel, me, foe, now);
    if (!me.armed) this.unarmed(buttons, duel, me, foe, now);
    else if (settings.mode === 'attack' || settings.mode === 'full') {
      if (!this.throwing(buttons, duel, me, foe, now)) this.attack(buttons, duel, me, foe, now);
    }
    this.sprint(buttons, duel, me, foe, now);
    const off = { recoil: 'Thrown back by the parry', stagger: 'Staggered', hit: 'Hit' }[me.state];
    if (off) this.thought = off;
    return buttons;
  }
  // Sprint to close a long gap, never to get away. It drops to a run just outside the range where the fight happens, or
  // follows further in when it is ready to attack someone who is running away from it.
  sprint(buttons, duel, me, foe, now) {
    const settings = this.set,
      distance = duel.dist(),
      brake = (SPRINT.forward ** 2 - FIGHT_RULES.run ** 2) / (2 * FIGHT_RULES.accel),
      edge = arm(foe).M.slash1.reach + 1.6 + brake; // so that it is down to a run where the fight happens
    if (
      settings.mode !== 'full' ||
      !settings.sprint ||
      settings.hold ||
      buttons.attack ||
      buttons.block ||
      buttons.dash ||
      buttons.roll ||
      buttons.jump ||
      buttons.forward <= 0
    ) {
      this.far = null;
      return;
    }
    const chase =
      now >= this.readyAt &&
      settings.attackChoice === 'any' &&
      (this.chaseReach(me, foe, distance, SPRINT.forward) != null ||
        this.next?.run ||
        (!!this.next?.moving && distance > arm(me).M.slash1.reach + 1.2));
    if (distance > edge + 0.5 || (chase && distance > edge - 1)) this.far ??= now + settings.reaction;
    else if (distance <= edge && !chase) this.far = null;
    if (this.far != null && now >= this.far) {
      buttons.sprint = true;
      buttons.forward = 1;
      this.thought = 'Sprinting in';
    }
  }
  // How fast the opponent really moves. Someone running into a wall still has their running speed, but gets nowhere.
  watch(foe, now) {
    const last = this.last,
      elapsed = last ? now - last.now : 0;
    if (last && elapsed <= 0) return;
    const x = last ? (foe.x - last.x) / elapsed : 0,
      z = last ? (foe.z - last.z) / elapsed : 0;
    this.last = { x: foe.x, z: foe.z, now };
    this.going =
      last && Math.hypot(x, z) < 0.7 * Math.hypot(foe.velocityX, foe.velocityZ)
        ? { vx: x, vz: z }
        : { vx: foe.velocityX, vz: foe.velocityZ };
  }
  // How close it must be for a slash to land on someone running away, or null if they are not, or can't be caught that way.
  // The speed it has when it swings carries it on for a moment. The fighters can't get closer than two radii.
  chaseReach(me, foe, distance, speed) {
    const moveData = arm(me).M.slash1,
      along = fighter => ((foe.x - me.x) * fighter.vx + (foe.z - me.z) * fighter.vz) / (distance || 1),
      away = along(this.going),
      mine = speed ?? Math.max(0, along(me));
    const reach = moveData.travel - 0.15 + (mine * mine) / (2 * FIGHT_RULES.accel) - away * moveData.hit;
    return away > 2 && reach >= 2 * FIGHT_RULES.radius ? reach : null;
  }
  // What happened since the last step. These are all things a player can see on screen.
  notice(event, me, foe, now) {
    const settings = this.set;
    event = { ...event, t: now, by: event.by === 1 ? me : foe };
    if (event.kind === 'swing' && event.by === foe) {
      const next = event.move !== 'slash1' && event.move !== 'sprintAttack',
        full = settings.reaction * this.between(0.85, 1.15),
        // the jump itself is the warning for the attack out of it; the next slash of a combo is expected, and so is an attack out of a dash
        // or roll
        delay = event.move === 'jumpAttack' ? Math.max(full * 0.5, full - (event.since ?? 0)) : full * (next ? 0.5 : 1);
      this.landing = null;
      if (event.move === 'jumpAttack') this.jumps.unshift(now);
      if (event.move === 'rollAttack') this.rolls++;
      if (event.move === 'sprintAttack') this.rushed = now;
      if (event.move === 'dashAttack') this.dashes = [now, ...this.dashes].slice(0, 2);
      this.seen = {
        start: event.move === 'jumpAttack' ? event.t - foe.stateTime : event.t, // the jump attack runs on the jump's own clock
        move: event.move,
        at: event.t + delay,
        full,
        roll: null,
      };
    }
    // Every swing looks like a slash until the sword goes back for the thrust, so the thrust is noticed later.
    if (event.kind === 'charge' && event.by === foe) this.charges.unshift(now);
    // nobody expects the change, so this takes the full reaction time
    if (event.kind === 'charge' && this.seen) this.seen.thrustAt = event.t + this.seen.full;
    if (event.by === me && event.kind === 'block') {
      this.blocks++;
      // A blocked sprint attack leaves them open for a moment.
      if (!event.broke && event.move === 'sprintAttack' && settings.mode === 'full' && this.rnd() < settings.counter) {
        this.readyAt = now + 0.05;
        this.reply = true;
        this.next = null;
      }
    }
    if (event.by === me && event.kind === 'hit') {
      this.blocks = 0;
      if (this.string) {
        this.string = null;
        this.wait(now);
      }
    } // an interrupted attack still costs the pause
    if (event.by === me && event.kind === 'parry') {
      this.blocks = 0;
      this.lockedTill = -9;
      if (this.rnd() < settings.counter) {
        this.readyAt = now + 0.05;
        this.reply = true;
        this.next = null;
        this.sure = event.broke || event.move === 'throw' ? -9 : now + RIPOSTE.window - 0.05;
        this.thought = 'Parried, so striking back';
      }
    }
    if (event.by === foe && (event.kind === 'block' || event.kind === 'hit')) this.guarded = event.kind === 'block';
    // Not against someone who attacks from the air: its own swing would run into that.
    // They jump over its slash. An attack out of a dash comes too fast for that, so for a while it opens with one.
    if (
      event.kind === 'jump' &&
      event.by === foe &&
      settings.mode === 'full' &&
      me.state === 'attack' &&
      me.move.startsWith('slash') &&
      me.stateTime < arm(me).M[me.move].hit
    )
      this.hopped = now;
    // Nobody can block between landing from a jump and JUMP.block, so a jump can be answered with a slash timed for the landing. A mob
    // waits to see whether they attack out of it, or he could never step aside from the first one.
    if (
      event.kind === 'jump' &&
      event.by === foe &&
      settings.mode === 'full' &&
      !(me.enemyKind && settings.aside) &&
      !this.jumps.length &&
      me.armed &&
      this.rnd() < settings.counter
    )
      this.landing = {
        seen: event.t + settings.reaction * this.between(0.85, 1.15),
        from: event.t + JUMP.land + 0.05 - arm(me).M.slash1.hit,
        last: event.t + JUMP.block - 0.02 - arm(me).M.slash1.hit,
      };
    // The end of a roll can be blocked in time, so this only keeps up the pressure. Not against someone who attacks out of rolls.
    if (event.kind === 'roll' && event.by === foe) this.rolled = [now, ...this.rolled].slice(0, 2);
    if (event.kind === 'roll' && event.by === foe && settings.mode === 'full' && !this.rolls && this.rnd() < settings.counter)
      this.readyAt = Math.min(this.readyAt, event.t + Math.max(settings.reaction, 0.35));
    if (event.kind === 'parry' && event.by === foe) {
      this.string = null;
      this.wait(now); // locked until the winner's first attack has had time to land
      if (!event.broke && event.move !== 'throw') {
        this.lockedTill = now + arm(foe).M.slash1.hit + RIPOSTE.window;
        this.readyAt = Math.max(this.readyAt, this.lockedTill + 0.02);
      }
    }
    if (event.kind === 'break' && event.by === foe) {
      this.staggerAt = now + settings.reaction * this.between(0.85, 1.15);
      this.strikes = this.rnd() < settings.strike;
    }
    if (event.kind === 'break' && event.by === me) this.string = null;
  }
  // Is there floor left to travel this far? turn is measured from the direction of the opponent, in radians.
  room(duel, me, foe, turn, far) {
    const angle = Math.atan2(foe.x - me.x, foe.z - me.z) + turn;
    return duel.open(me.x + Math.sin(angle) * far, me.z + Math.cos(angle) * far) > 0.5;
  }
  // When a thrown weapon gets here, with the gap closing as fast as it does now.
  arrival(duel, me, foe, now, seen) {
    const distance = duel.dist(),
      touch = THROW_RULES.size + THROW_RULES.body,
      close = -((foe.x - me.x) * (foe.velocityX - me.velocityX) + (foe.z - me.z) * (foe.velocityZ - me.velocityZ)) / (distance || 1);
    const own = ((foe.x - me.x) * me.velocityX + (foe.z - me.z) * me.velocityZ) / (distance || 1); // how fast this fighter walks into it
    if (flying(foe))
      return (
        now +
        Math.max(
          0,
          this.flies(
            foe.weapon,
            Math.hypot(me.x - foe.flyX, me.z - foe.flyZ) - THROW_RULES.ahead - touch + own * foe.flyTime,
            own,
            foe.flyPower,
          ) - foe.flyTime,
        )
      );
    const wait = Math.max(0, THROW_RULES.release - foe.stateTime);
    // while they hold it drawn back, foe.stateTime stands still and it could come any moment
    return now + wait + this.flies(foe.weapon, distance - close * wait - THROW_RULES.ahead - touch, own, foe.drawPower);
  }
  // Seconds a thrown weapon needs for this gap when its target walks towards it. It slows down on the way, so the walk is worked in step by
  // step.
  flies(weapon, gap, own, power = 0) {
    let time = 0;
    for (let i = 0; i < 4; i++) time = flightTime(weapon, Math.max(0, gap - own * time), power);
    return time;
  }
  // Decide how and when to dodge the attack that lands at hit, or return null when it is too late.
  planDodge(duel, me, foe, now, hit, move) {
    if (move === 'throw')
      return hit - now < 0.1 || me.dodgeReadyAt > hit - 0.15
        ? null
        : { key: 'roll', at: Math.max(now, hit - 0.15), forward: 0, side: this.rnd() < 0.5 ? -1 : 1, reply: false, thrown: true };
    const settings = this.set,
      clear = JUMP_CLEARS[foe.weapon][COMBO_ATTACKS.indexOf(move)],
      late = Math.max(now, this.lockedTill) + 0.02;
    // From far enough away it walks out of reach of a charged attack.
    if (
      move === 'thrust' &&
      me.state === 'free' &&
      duel.dist() + FIGHT_RULES.run * Math.max(0, hit - late - 0.15) >= arm(foe).M.thrust.travel + 0.25 &&
      this.room(duel, me, foe, Math.PI, Math.max(0.3, FIGHT_RULES.run * (hit - late)))
    )
      return { key: 'walk' };
    if (clear && this.rnd() < settings.jump && late <= hit - clear[0] - 0.02)
      return { key: 'jump', at: Math.max(late, hit - this.between(clear[0] + 0.02, clear[1] - 0.02)), forward: 0, side: 0 };
    if (me.dodgeReadyAt > hit - 0.12) return null; // still waiting from the last dash or roll
    // The hit has to fall inside the safe time for as long as the weapon can hit, 0.10 s. That leaves 0.05 to 0.25 s before
    // the hit for the roll, and 0.04 to 0.10 s for the dash, so a dash straight through is a last resort or a flourish.
    if (late > hit - 0.07 || this.rnd() < settings.through * (move === 'jumpAttack' ? 3 : 1))
      return late > hit - 0.045
        ? null
        : { key: 'dash', at: Math.max(late, hit - this.between(0.05, 0.09)), forward: 1, side: this.rnd() < 0.5 ? -1 : 1, reply: true };
    const back = this.rnd() > settings.counter,
      side = this.rnd() < 0.5 ? -1 : 1; // half forward and past them to strike back, or half back to get away
    const forward = back && this.room(duel, me, foe, Math.PI * 0.75 * side, ROLL.distance) ? -1 : 1;
    // A roll ends too far away to hit back from, so when it wants to, it often dashes through instead.
    if (!back && this.rnd() < PAST)
      return { key: 'dash', at: Math.max(late, hit - this.between(0.05, 0.09)), forward: 1, side, reply: true };
    return { key: 'roll', at: Math.max(late, hit - this.between(0.1, 0.22)), forward, side, reply: forward > 0 };
  }
  // To one side, wherever there is room. As often as it strikes back otherwise, it swings straight out of the step, while they are still
  // down from the landing.
  stepAside(buttons, duel, me, foe, now) {
    if (!duel.canMove(me, 'dash')) return;
    const first = this.rnd() < 0.5 ? -1 : 1,
      side = [first, -first].find(way => this.room(duel, me, foe, (-way * Math.PI) / 2, SIDESTEP_DISTANCE));
    if (!side) return;
    buttons.dash = true;
    buttons.side = side;
    this.next = null;
    this.wait(now);
    this.pounce = this.rnd() < this.set.counter ? now + 0.5 : -9;
    this.thought = 'Stepping aside';
  }
  dodge(buttons, duel, me, now, plan) {
    if (plan.key === 'walk') {
      buttons.forward = -1;
      this.thought = plan.late ? 'Too late to dodge, so backing off' : 'Stepping back';
      return;
    }
    if (plan.done || now < plan.at) return;
    if (!duel.canMove(me, plan.key)) return;
    buttons[plan.key] = true;
    buttons.forward = plan.forward;
    buttons.side = plan.side;
    plan.done = true;
    this.thought = { jump: 'Jumping over it', roll: 'Rolling through it', dash: 'Dashing through it' }[plan.key];
    if (plan.reply || plan.key === 'jump') {
      this.readyAt = now;
      this.reply = true;
      this.next = null;
      if (plan.leap || this.rnd() < this.set.moving)
        this.press = { from: plan.key, at: now + (plan.key === 'jump' ? 0.3 : SPECIAL.from[plan.key] - 0.06) };
    }
  }
  // Its chance to get out of the way of an attack that flashes. yellow: it has just decided not to parry it, so that chance is used up.
  evades(me, leap, now, yellow = false) {
    const settings = this.set;
    return settings.dodge > 0
      ? 1 -
          (1 - settings.dodge) *
            (yellow ? 1 : 1 - this.parries(me)) *
            (1 - settings.block * GUARD) *
            (1 - settings.learn) ** this.habit(leap ? this.jumps : this.charges, now)
      : 0;
  }
  // Its parry chance right now: higher after hits it has just blocked, and for a wary one when its posture is high.
  parries(me) {
    const settings = this.set,
      high = me.posture >= 60;
    return settings.mode === 'full'
      ? Math.max(settings.parry, Math.min(0.95, settings.parry + settings.sharpen * this.blocks + (high ? settings.wary : 0)))
      : settings.parry;
  }
  defend(buttons, duel, me, foe, now) {
    const settings = this.set,
      seen = this.seen;
    const noticed = this.seen,
      thrown = noticed?.move === 'throw',
      far = thrown && flying(foe);
    const swinging = far || (foe.state === 'attack' && foe.stateTime < arm(foe).M[foe.move].end + 0.05);
    if (!seen || !swinging) {
      if (seen && (seen.roll || seen.dodge)) this.seen = null;
      return;
    }
    const lands = move =>
      move === 'throw' ? this.arrival(duel, me, foe, now, seen) : seen.start + contact(arm(foe).M[move]) / attackSpeedOf(foe, move);
    if (now < seen.at) return;
    if (this.string) {
      if (me.state !== 'attack' || !duel.free(me)) return;
      this.string = null;
      this.wait(now);
    } // from here its own attack can be left for a block
    const leap = seen.move === 'jumpAttack',
      spin = seen.move === SPIN_ATTACK.move,
      heavy = leap || spin || (seen.thrustAt && now >= seen.thrustAt),
      known = thrown || heavy,
      only = settings.mode === 'dodge',
      move = heavy && !leap && !spin ? 'thrust' : seen.move,
      yellow = heavy && !!arm(foe).M[move].yellow;
    // whoever was parried is free again once the winner's weapon flashes
    if (heavy) this.lockedTill = Math.min(this.lockedTill, leap ? seen.start : lands(move) - SPECIAL.unparryable.flash.before);
    // A charged attack is only answered as one once it has recognised it. Dodge only tries it on every swing.
    // The wind-up of a charged attack is slow enough to be hit out of it, up close. Nothing stops a spin attack.
    if (heavy && !leap && !spin && !seen.asked && !seen.jabbed) {
      seen.jabbed = true;
      const moveData = arm(me).M.slash1;
      if (
        settings.mode === 'full' &&
        me.armed &&
        duel.free(me) &&
        me.state !== 'attack' &&
        duel.dist() <= moveData.travel - 0.15 &&
        now + moveData.hit + 0.05 < lands('thrust') &&
        this.rnd() < settings.counter * JAB
      ) {
        this.next = null;
        this.reply = false;
        this.string = { slashes: 1, begun: false, until: now + 0.1 };
        seen.asked = true;
        seen.roll = 'miss';
        this.thought = 'Striking into the wind-up';
        return;
      }
    }
    if (leap && me.enemyKind && !seen.asked) {
      seen.asked = true;
      if (settings.mode === 'full' && this.rnd() < Math.min(WARIEST, settings.aside + AGAIN * this.habit(this.jumps, now)))
        this.stepAside(buttons, duel, me, foe, now);
      if (buttons.dash) {
        seen.stepped = true;
        return;
      }
    }
    if (seen.stepped) return;
    if (yellow && !seen.asked && settings.mode === 'full') {
      seen.roll = me.armed && this.rnd() < this.parries(me) ? 'parry' : 'miss';
      seen.lead = this.rnd();
      if (seen.roll === 'parry') {
        seen.asked = true;
        this.thought = 'Going for the parry';
      }
    }
    if ((known && !seen.asked) || ((only || !me.armed) && !seen.dodge && !seen.tried)) {
      if (known) seen.asked = true;
      else seen.tried = true;
      if (
        only ||
        (settings.mode === 'full' &&
          settings.dodge > 0 &&
          this.rnd() < (heavy ? this.evades(me, leap, now, yellow) : me.armed ? settings.dodge : Math.max(settings.dodge, settings.parry)))
      ) {
        seen.dodge = this.planDodge(duel, me, foe, now, lands(move), move);
        if (seen.dodge && leap) seen.dodge.leap = true;
        if (!seen.dodge && heavy && !only) seen.dodge = { key: 'walk', late: true };
      }
    }
    // A throw drawn far back comes faster. It sees the arm go back, and then rather gets out of the way, with the same chance as from a red
    // attack. It can only react to the letting go once it has seen that.
    if (thrown && !far && foe.stateTime <= THROW_RULES.draw.at + 1e-6) seen.loose = now + settings.reaction * 0.5;
    const eyes = foe.drawPower > 0 ? (seen.loose ?? now) : now;
    if (thrown && !far && foe.drawPower >= 0.5 && !seen.drawn) {
      seen.drawn = true;
      if (!seen.dodge && settings.mode === 'full' && settings.dodge > 0 && this.rnd() < this.evades(me, false, now))
        seen.dodge = this.planDodge(duel, me, foe, now, lands('throw'), 'throw');
    }
    if (seen.dodge?.thrown && !seen.dodge.done) seen.dodge.at = Math.max(eyes, lands('throw') - 0.15);
    if (seen.dodge) {
      this.dodge(buttons, duel, me, now, seen.dodge);
      return;
    }
    if (only || !me.armed) {
      this.thought = 'Too late to dodge';
      return;
    }
    if (!seen.roll) {
      // one decision per swing, made when it is noticed
      const chance = this.parries(me);
      seen.roll = this.rnd() < chance ? 'parry' : settings.mode === 'full' && this.rnd() < settings.block ? 'block' : 'miss';
      seen.lead = this.rnd();
      this.thought = { parry: 'Going for the parry', block: 'Blocking', miss: 'Caught off guard' }[seen.roll];
    }
    // No guard helps against a red attack, and only a parry against a yellow one. The setting that does nothing but parry tries it with all
    // of them.
    if (heavy && settings.mode === 'full' && !(yellow && seen.roll === 'parry')) {
      if (seen.roll !== 'miss') this.thought = 'Caught off guard';
      seen.roll = 'miss';
    }
    if (heavy && !seen.late) {
      seen.late = true;
      seen.pressAt = null;
    }
    if (seen.roll === 'miss') return;
    if (seen.roll === 'block') {
      buttons.block = buttons.soft = true;
      return;
    }
    // Parry: press so the hit lands inside the window. The bot knows the timing of each attack, not its outcome.
    if (seen.pressAt == null) {
      const hit = lands(move);
      const mashed = now - me.lastBlockAt < FIGHT_RULES.mashGap && hit - me.lastBlockAt < FIGHT_RULES.mashGap + 0.1,
        window = mashed ? FIGHT_RULES.mashedWindow : FIGHT_RULES.parryWindow;
      seen.pressAt = hit - window * (0.2 + 0.6 * seen.lead);
    }
    if (thrown && now < seen.pressAt) {
      const hit = lands('throw');
      seen.pressAt = Math.max(eyes, hit - FIGHT_RULES.parryWindow * (0.2 + 0.6 * seen.lead));
    } // the gap may have changed
    buttons.block = now >= seen.pressAt;
  }
  // Easy lets you fetch your weapon, for up to 4 s. Hard attacks at once.
  sparing(foe, now) {
    if (foe.armed || flying(foe)) {
      this.mercy = 0;
      return false;
    }
    if (!this.mercy) {
      this.mercy = now;
      if (this.set.counter >= 0.9) this.readyAt = Math.min(this.readyAt, now + this.set.reaction);
    }
    if (this.set.counter > 0 || now - this.mercy > 4) return false;
    this.thought = 'Letting you fetch your weapon';
    return true;
  }
  // Block held for a while and then attack: the throw. It only does this with some room between them.
  throwing(buttons, duel, me, foe, now) {
    const settings = this.set,
      toss = this.toss;
    if (settings.mode !== 'full' || settings.hold || settings.throws <= 0) return false;
    // Drawing it back: until it has had enough, or they come too near to wait any longer.
    if (toss?.draw && me.state === 'attack' && me.move === 'throw' && me.armed) {
      buttons.attack = me.drawTime < toss.draw && duel.dist() > 2.5;
      this.thought = 'Drawing back its throw';
      if (buttons.attack) return true;
    }
    if (toss) {
      if (me.state === 'attack' || now > toss.at + 0.1 || (this.seen && foe.state === 'attack' && foe.move !== 'throw')) {
        this.toss = null;
        if (me.state === 'attack') this.wait(now);
        return me.state === 'attack';
      }
      buttons.block = buttons.soft = true;
      buttons.attack = now >= toss.at;
      this.thought = 'About to throw';
      return true;
    }
    const distance = duel.dist(),
      away = ((foe.x - me.x) * foe.velocityX + (foe.z - me.z) * foe.velocityZ) / (distance || 1),
      open =
        foe.armed &&
        !this.reds(now) &&
        distance >= 3.5 &&
        distance <= 7 &&
        !(foe.state === 'attack' && foe.stateTime <= arm(foe).M[foe.move].end) &&
        !DODGE_MOVES[foe.state];
    if (!open) {
      this.chance = false;
      return false;
    }
    if (this.chance || me.hasThrown || me.state !== 'free' || buttons.block || this.string) return false;
    // Twice as likely when they can't answer at once, or are running away.
    this.chance = true;
    // one decision each time such a moment starts
    if (this.rnd() >= settings.throws * (away > 2 || foe.state !== 'free' ? 1 : 0.5)) return false;
    this.toss = {
      at: now + THROW_RULES.held + 0.03,
      draw: settings.draws > 0 && distance >= 4 && this.rnd() < settings.draws ? this.between(0.5, 1.1) * THROW_RULES.draw.full : 0,
    };
    buttons.block = buttons.soft = true;
    return true;
  }
  // Without a weapon: fetch it, around the opponent if they stand in the way. Punch only when they block the path.
  unarmed(buttons, duel, me, foe, now) {
    this.string = null;
    this.toss = null;
    if (buttons.dash || buttons.roll || buttons.jump) return;
    const settings = this.set;
    buttons.block = buttons.soft = false;
    if (settings.mode === 'idle' || settings.mode === 'block' || settings.mode === 'parry' || me.restAt < 0) {
      this.thought = 'Waiting for its weapon to land';
      if (me.restAt < 0) return;
    }
    const distance = duel.dist(),
      toX = me.restX - me.x,
      toZ = me.restZ - me.z,
      far = Math.hypot(toX, toZ) || 1,
      angle = Math.atan2(foe.x - me.x, foe.z - me.z);
    let dx = toX / far,
      dz = toZ / far;
    const along = (foe.x - me.x) * dx + (foe.z - me.z) * dz,
      off = (foe.x - me.x) * dz - (foe.z - me.z) * dx,
      between = along > 0 && along < far - 0.3 && Math.abs(off) < 1.2 && far > THROW_RULES.pick;
    if (between && distance < 3) {
      const turn = (off > 0 ? -1 : 1) * Math.min(1.3, 1.6 / Math.max(0.9, distance)),
        cos = Math.cos(turn),
        sin = Math.sin(turn),
        x = dx * cos + dz * sin;
      dz = dz * cos - dx * sin;
      dx = x;
    }
    if (between && distance < 1.35 && foe.state !== 'attack' && duel.free(me)) {
      buttons.attack = Math.floor(now * 6) % 2 === 0;
      this.thought = 'Punching its way through';
      if (me.state === 'attack') return;
    }
    buttons.forward = dx * Math.sin(angle) + dz * Math.cos(angle);
    buttons.side = -(dx * Math.cos(angle) - dz * Math.sin(angle));
    buttons.sprint = settings.sprint && far > 3;
    this.thought = 'Fetching its weapon';
  }
  wait(now) {
    this.readyAt = now + this.set.pause * this.between(0.7, 1.3);
  }
  // Which attack next? A staggered or just parried opponent gets the longest combo allowed. Someone who keeps blocking gets more thrusts.
  pick(down, me) {
    const settings = this.set,
      choice = settings.attackChoice,
      reply = this.reply;
    this.reply = false;
    const reach = arm(me).M.slash1.reach + this.between(-0.04, 0.21);
    if (choice === 'thrust') return { thrust: true, reach: arm(me).M.thrust.travel - 0.37 };
    if (choice !== 'any') return { slashes: +choice, reach };
    if (!down && !reply && this.rnd() < settings.thrust * (this.guarded ? 2 : 1))
      return { thrust: true, reach: arm(me).M.thrust.travel - 0.37 };
    const slashes = down || reply ? settings.combo : 1 + Math.floor(this.rnd() * settings.combo);
    return !down && slashes < 3 && settings.combo > 1 && this.rnd() < settings.charge
      ? { slashes: slashes + 1, charge: true, reach }
      : { slashes, reach };
  }
  // They have rolled twice in the last 8 s, and are in a roll or moving away.
  slips(me, foe, distance, now) {
    return (
      this.rolled.length > 1 &&
      now - this.rolled[1] < 8 &&
      (foe.state === 'roll' || (foe.x - me.x) * this.going.vx + (foe.z - me.z) * this.going.vz > 2 * distance)
    );
  }
  // How many red attacks of this kind before this one it has seen in the last 10 s, up to 4.
  habit(seen, now) {
    return Math.max(0, Math.min(4, seen.filter(time => now - time < 10).length - 1));
  }
  // They have attacked out of a jump, or out of two dashes, in the last 6 s. Such a move avoids a slash and hits right after it.
  jumped(now) {
    return this.jumps.length > 0 && now - this.jumps[0] < 6;
  }
  // They have used an attack that flashes in the last 6 s. No block helps against the next one, so it doesn't waste its dash or throw its
  // weapon.
  reds(now) {
    return this.jumped(now) || (this.charges.length > 0 && now - this.charges[0] < 6);
  }
  evasive(now) {
    return this.jumped(now) || (this.dashes.length > 1 && now - this.dashes[1] < 6);
  }
  // Someone who keeps jumping or dashing can't do it again before a slash started now has landed.
  grounded(foe, moves, now) {
    if (foe.state === 'recoil' || now < foe.lockedUntil || !foe.armed) return true;
    if (foe.state !== 'attack') return false;
    const moveData = arm(foe).M[foe.move];
    return (
      foe.stateTime > moveData.hit + (foe.move === 'jumpAttack' ? 0.04 : 0) &&
      foe.stateTime + moves.slash1.hit * currentAttackSpeed(foe) <
        (foe.move === 'dashAttack' ? moveData.guard + 0.04 : foe.move === 'jumpAttack' ? moveData.total + 0.02 : moveData.total + 0.1)
    );
  }
  attack(buttons, duel, me, foe, now) {
    const settings = this.set,
      distance = duel.dist(),
      moves = arm(me).M,
      down = foe.state === 'stagger' && this.staggerAt != null && now >= this.staggerAt;
    if (foe.state !== 'stagger') this.staggerAt = null;
    if (now < this.lockedTill) return; // just parried
    if (now < this.pounce) {
      if (buttons.dash || (me.state === 'dash' && me.stateTime < DASH.act) || (me.state !== 'dash' && me.state !== 'free')) return;
      this.pounce = -9;
      if (distance <= moves.slash1.travel) {
        this.string = { slashes: settings.combo, begun: false, until: now + 0.1 };
        buttons.attack = true;
        this.thought = 'Catching your landing';
        return;
      }
    }
    if (this.string) {
      const string = this.string; // carry out the attack it chose
      if (me.state === 'attack') string.begun = true;
      else if (string.begun || now > string.until) {
        this.string = null;
        this.wait(now);
        return;
      }
      // After its last swing it may dash back out, as soon as the attack lets it move.
      const last =
        string.thrust ||
        /^(thrust|charge)/.test(me.move) ||
        me.move === 'slash' + string.slashes ||
        (string.move && string.move !== 'rollAttack');
      if (me.state === 'attack' && last && me.stateTime >= moves[me.move].guard && string.back == null) {
        string.back =
          settings.mode === 'full' &&
          !settings.hold &&
          foe.state !== 'stagger' &&
          !this.slips(me, foe, distance, now) &&
          settings.dash > 0 &&
          !this.reds(now) &&
          this.rnd() < settings.dash &&
          this.room(duel, me, foe, Math.PI, DASH.distance) &&
          duel.canMove(me, 'dash');
        if (string.back) {
          buttons.dash = true;
          buttons.forward = -1;
          this.string = null;
          this.wait(now);
          this.thought = 'Dashing back out';
          return;
        }
      }
      if (string.move && me.state !== 'attack') return; // already pressed
      if (string.thrust) {
        buttons.attack = me.state !== 'attack' || me.stateTime < 0.2;
        return;
      }
      if (me.state !== 'attack') {
        buttons.attack = true;
        return;
      }
      if (string.charge && me.move === 'slash' + string.slashes && me.stateTime < 0.2 && foe.state !== 'stagger') {
        buttons.attack = true;
        return;
      } // still held, so it becomes the charged attack
      const moveData = arm(me).M[me.move],
        count = me.move === 'rollAttack' ? 2 : +/^slash(\d)$/.exec(me.move)?.[1] || 3;
      // The third slash is slow. Someone who has just attacked out of a sprint is back with the next one before it is over.
      if (
        (count === 2 && now - this.rushed < 6 && foe.state !== 'stagger') ||
        (foe.state === 'stagger' && !this.strikes) ||
        ((foe.state === 'jump' || foe.move === 'jumpAttack') && foe.stateTime >= settings.reaction * 0.5) ||
        (this.evasive(now) && foe.state !== 'stagger') ||
        (foe.state === 'roll' && this.rolls > 0 && foe.stateTime >= settings.reaction * 0.5) ||
        (foe.move === 'throw' && foe.stateTime >= settings.reaction * 0.5 && distance > moves.slash1.travel)
      )
        string.slashes = count; // the rest would miss, or be a strike it doesn't go for
      buttons.attack = count < string.slashes && moveData.next && me.stateTime > moveData.chain - 0.06;
      return;
    }
    const press = this.press;
    if (press) {
      // attack out of the dash, roll or jump it is in
      if (me.state === press.from) {
        if (now >= press.at) {
          this.press = null;
          if (
            distance <=
            (press.from === 'jump'
              ? diveDistanceLeft(me) + diveTipDistance(me) + 0.25
              : press.from === 'roll'
                ? moves.rollAttack.travel - 0.3
                : 9)
          ) {
            // a roll past them may end too far away
            this.string = { slashes: press.from === 'roll' ? 3 : 1, move: press.from + 'Attack', begun: false, until: now + 0.6 };
            buttons.attack = true;
            this.thought = 'Attacking out of the ' + press.from;
          }
        }
        return;
      }
      if (now > press.at + 0.3) this.press = null;
    }
    if (DODGE_MOVES[me.state] && me.stateTime < DODGE_MOVES[me.state].block) return;
    const landing = this.landing;
    if (landing) {
      if (now > landing.last || distance > moves.slash1.reach + 1.5) this.landing = null;
      else if (now >= landing.seen && duel.free(me) && me.state !== 'attack' && !buttons.block) {
        if (now < landing.from || distance > moves.slash1.travel - 0.05) {
          if (!settings.hold && distance > moves.slash1.near + 0.5) buttons.forward = 1;
          return;
        }
        this.landing = null;
        this.string = { slashes: settings.combo, begun: false, until: now + 0.1 };
        buttons.attack = true;
        this.thought = 'Catching your landing';
        return;
      }
    }
    // Someone in the air can come down on its swing, so it waits for the landing once it has seen that they do that.
    // While they are evasive it also swings only when they can't be back in the air before the slash lands, one slash at a time.
    if (this.evasive(now) && settings.mode === 'full' && !down && me.state !== 'attack' && !this.grounded(foe, moves, now)) return;
    const above =
        (((foe.state === 'jump' || foe.move === 'jumpAttack') && this.jumps.length > 0) ||
          ((foe.state === 'roll' || foe.move === 'rollAttack') && this.rolls > 0) ||
          ((foe.state === 'dash' || foe.move === 'dashAttack') && this.evasive(now))) &&
        (foe.state === 'attack' ? foe.stateTime <= arm(foe).M[foe.move].end : foe.stateTime >= settings.reaction * 0.5),
      threatened = settings.mode === 'full' && (above || flying(foe) || (this.seen && now >= this.seen.at && foe.state === 'attack'));
    if (
      !threatened &&
      !buttons.block &&
      (down || now >= this.readyAt) &&
      !this.sparing(foe, now) &&
      duel.free(me) &&
      me.state !== 'attack'
    ) {
      if (down && !this.next?.down) this.next = { ...this.pick(true, me), down: true };
      // A staggered opponent can be struck down: run in and press attack as soon as the strike can start.
      if (
        foe.state === 'stagger' &&
        STRIKE.from[me.weapon] &&
        settings.attackChoice === 'any' &&
        foe.stateTime <= STRIKE.until + (this.strikes ? -0.05 : 0.05)
      ) {
        if (!down) return; // hasn't noticed yet, and any attack now would be a strike
        if (!this.strikes) {
          this.thought = 'Letting you get up';
          return;
        }
        if (distance <= STRIKE.from[me.weapon] - 0.05) {
          this.next = null;
          this.string = { slashes: 1, begun: false, until: now + 0.1 };
          this.thought = 'Critical strike';
          buttons.attack = true;
        } else if (!settings.hold) {
          buttons.forward = 1;
          this.thought = 'Running in for the strike';
        }
        return;
      }
      const next = (this.next ??= this.pick(false, me));
      // Right after its own parry the first slash is sure to land from any distance, so it doesn't step in or out first.
      if (now < this.sure && !next.thrust) {
        this.sure = -9;
        this.next = null;
        this.string = { ...next, begun: false, until: now + 0.1 };
        this.thought = 'Striking back';
        buttons.attack = true;
        return;
      }
      // Someone who rolls away again and again can only be hit between two rolls, and every miss lets them get further away.
      // So it runs after them, and swings only when the blow lands before they can roll again.
      if (
        settings.mode === 'full' &&
        settings.sprint &&
        !settings.hold &&
        settings.attackChoice === 'any' &&
        !down &&
        this.slips(me, foe, distance, now)
      ) {
        const sprint = moves.sprintAttack,
          speed = ((foe.x - me.x) * me.velocityX + (foe.z - me.z) * me.velocityZ) / (distance || 1),
          rolls = foe.state === 'roll',
          away = rolls ? ROLL.distance / ROLL.total : ((foe.x - me.x) * this.going.vx + (foe.z - me.z) * this.going.vz) / (distance || 1);
        buttons.forward = 1;
        next.run = true;
        next.thrust = false;
        next.slashes ??= 1;
        this.thought = 'Chasing';
        if (
          speed > SPECIAL.sprintSpeed &&
          (!rolls || foe.stateTime + sprint.hit > ROLL.safe[1] + 0.02) &&
          now + sprint.hit + 0.05 <= this.rolled[0] + ROLL.total + FIGHT_RULES.coolDown &&
          distance - sprint.travel + Math.max(0, away) * sprint.hit <= -0.1
        ) {
          this.next = null;
          this.thought = 'Attacking out of the sprint';
          buttons.sprint = true;
          buttons.attack = true;
          this.string = { slashes: 1, move: 'sprintAttack', begun: false, until: now + 0.1 };
        }
        return;
      }
      // On its way in from a sprint it may attack straight out of it, or jump and attack from above.
      if (
        settings.mode === 'full' &&
        settings.sprint &&
        !settings.hold &&
        settings.attackChoice === 'any' &&
        settings.moving > 0 &&
        !down
      ) {
        next.moving ??= this.rnd() < settings.moving ? (this.rnd() < 0.7 ? 'sprint' : 'jump') : '';
        // A slow weapon can only catch someone running away with the sprint attack.
        const flee = ((foe.x - me.x) * this.going.vx + (foe.z - me.z) * this.going.vz) / (distance || 1),
          sprint = moves.sprintAttack;
        next.run =
          flee > 2 &&
          this.chaseReach(me, foe, distance, SPRINT.forward) == null &&
          sprint.travel - 0.2 - flee * sprint.hit >= 2 * FIGHT_RULES.radius;
        if (next.run) next.moving = 'sprint';
        const speed = ((foe.x - me.x) * me.velocityX + (foe.z - me.z) * me.velocityZ) / (distance || 1),
          moveData = moves[next.moving + 'Attack'];
        if (next.run) {
          buttons.forward = 1;
          next.thrust = false;
          next.slashes ??= 1;
        }
        if (moveData && speed > SPECIAL.sprintSpeed) {
          const gain = next.moving === 'sprint' ? moveData.travel - moveData.reach : speed * (moveData.hit - 0.1),
            land = distance - gain + Math.max(0, flee) * moveData.hit; // the gap when it hits
          if (land <= moveData.reach - 0.2) {
            const kind = next.moving;
            this.next = null;
            this.thought = kind === 'sprint' ? 'Attacking out of the sprint' : 'Jumping in';
            if (kind === 'jump') {
              buttons.jump = true;
              buttons.forward = 1;
              this.press = { from: 'jump', at: now + 0.3 };
            } else {
              buttons.sprint = true;
              buttons.forward = 1;
              buttons.attack = true;
              this.string = { slashes: 1, move: 'sprintAttack', begun: false, until: now + 0.1 };
            }
            return;
          }
        }
        if (next.run) {
          this.thought = 'Chasing';
          return;
        }
      }
      // Someone running away is followed right up close, and then slashed at the speed it has.
      const chase =
        settings.mode === 'full' &&
        settings.sprint &&
        !settings.hold &&
        settings.attackChoice === 'any' &&
        this.chaseReach(me, foe, distance, SPRINT.forward) != null;
      const lead = chase ? (this.chaseReach(me, foe, distance) ?? 0) : null;
      if (chase && next.thrust) {
        delete next.thrust;
        next.slashes = 1;
      }
      // The thrust is slow, so it starts from beyond the reach of a slash, and up to 0.37 m inside its own full travel.
      if (next.thrust && settings.attackChoice === 'any' && distance < arm(me).M.thrust.reach + 0.28 && !settings.hold) {
        buttons.forward = -0.4;
        if (now > (next.giveUp ??= now + 1)) this.next = null;
        return;
      }
      // Someone who jumped over its slash gets the attack out of a dash, from as far away as that needs, unless it can't step back.
      if (now - this.hopped < HOP && settings.attackChoice === 'any' && !settings.hold && settings.dash > 0 && !down && !chase) {
        const end = distance - DASH.distance;
        next.thrust = false;
        next.slashes ??= 1;
        this.thought = 'Dashing in';
        if (end >= 1 && end <= moves.slash1.reach) {
          if (duel.canMove(me, 'dash')) {
            this.next = null;
            buttons.dash = true;
            buttons.forward = 1;
            this.press = { from: 'dash', at: now + 0.05 };
          }
          return;
        }
        if (end > 1) {
          buttons.forward = 1;
          return;
        }
        if (this.room(duel, me, foe, Math.PI, 1) && now < (next.back ??= now + 2)) {
          buttons.forward = -1;
          return;
        }
      }
      // A spear steps back when crowded.
      if (chase || moves.slash1.near <= 1 || distance >= moves.slash1.near + 0.45) next.crowded = null;
      else if (now - (next.crowded ??= now) < 0.6) {
        buttons.forward = -1;
        return;
      }
      if (distance <= (lead ?? next.reach)) {
        this.next = null;
        this.string = { ...next, begun: false, until: now + 0.1 };
        this.thought = next.thrust ? 'Charging a thrust' : `Attacking, ${next.slashes} slash${next.slashes > 1 ? 'es' : ''}`;
        buttons.attack = true;
        return;
      }
      // Too far to walk in quickly: a dash ends inside its reach, but not on top of the opponent.
      const end = distance - DASH.distance;
      next.dash ??= settings.mode === 'full' && settings.dash > 0 && this.rnd() < settings.dash;
      if (
        next.dash &&
        !next.thrust &&
        !settings.hold &&
        end >= Math.max(1, moves.slash1.near + 0.1) &&
        end <= moves.slash1.reach &&
        duel.canMove(me, 'dash')
      ) {
        next.dash = false;
        buttons.dash = true;
        buttons.forward = 1;
        this.thought = 'Dashing in';
        if (this.rnd() < settings.moving) this.press = { from: 'dash', at: now + 0.05 };
        return;
      }
      if (!settings.hold) {
        buttons.forward = distance > 3.5 ? 1 : 0.5;
        this.thought = 'Closing in';
      }
      return;
    }
    if (settings.hold || threatened) return;
    if (settings.mode === 'full' && !buttons.block) {
      // keep just outside slash range and circle, until it is ready
      if (now > this.sideAt) {
        this.side = this.rnd() < 0.5 ? -1 : 1;
        this.sideAt = now + this.between(1.2, 3);
      }
      const edge = duel.open(me.x, me.z) < 1.5;
      buttons.forward =
        distance > arm(foe).M.slash1.reach + 2.1
          ? 1
          : distance > arm(foe).M.slash1.reach + 1
            ? 0.26
            : distance < arm(foe).M.slash1.reach + 0.5 && !edge
              ? -0.2
              : 0;
      buttons.side = distance < 4.5 ? 0.18 * this.side : 0;
      if (!this.seen) this.thought = 'Circling';
    }
  }
}

export { Bot, BOT_PRESETS };
