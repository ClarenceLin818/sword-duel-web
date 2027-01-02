// Big Chop, the orc with the great one-sided axe. He fights by Big Toast's rules (boss.js) with his own moves. His stomp cracks the ground:
// it hurts everyone near him who stands on it, so it can be jumped.
import { ENEMY_NUMBERS } from '../../../definitions/numbers.js';
import { STEP_SECONDS, heightOf } from '../../../rules/sim.js';
import { BossSim, BOSS_DEFAULTS, bossSpec, registerKit, attackPace } from '../../../engines/boss.js';
import {
  BOSS_MOVES,
  BOSS_CLIPS,
  HIT_PLACES,
  STRIDE_LENGTH,
  AXE_THROW_TIMES,
  RAM_TIMES,
  BODY_SCALE,
  bossPose,
  bossBones,
  axeLine,
  weaponLines,
} from './big-chop-moves.js';
import { registerEnemy, bossEntry } from '../../../definitions/registry.js';
import { arenaNumber } from '../../../definitions/catalog.js';

export const BIG_CHOP = {
  ...bossSpec('chop'),
  keep: [4.4, 2.2],
  name: 'Big Chop',
  map: arenaNumber('orcpit'),
  struck: BOSS_CLIPS.struck.total,
  ignite: BOSS_CLIPS.ignite.total,
  walk: STRIDE_LENGTH.speed,
  shock: { ...BOSS_DEFAULTS.shock, color: '#d9803a' },
  nag: 0.15,
  backs: 2.9,
  // the furthest he steps back from someone too close, and how much further than drawn he steps to someone far, so that the edge of his axe
  // meets them
  stretch: 0.8,
  shaft: 0.12,
  blade: 0.22,
}; // how close to a player the haft and the edge of the axe have to come, besides the player's own radius

// What he can do. See strings above registerKit in boss.js.
const STRINGS = [
  { id: 'chops', moves: ['chop', 'chop2'], near: 0, far: 5.6, w: 3, hot: 1.5 },
  { id: 'combo', moves: ['chop', 'chop2', 'cleave'], near: 0, far: 5.4, w: 3, hot: 3 },
  { id: 'sweep', moves: ['chop', 'chop2', 'hook'], near: 0, far: 5.4, w: 2, hot: 3 },
  { id: 'flurry', moves: ['short', 'chop', 'chop2', 'cleave'], near: 0, far: 3.8, w: 1.5, hot: 4 },
  { id: 'storm', moves: ['chop', 'chop2', 'whirl'], near: 0, far: 5.2, w: 0, hot: 3, wait: 'nextSpinAt' },
  { id: 'cleave', moves: ['cleave'], near: 0, far: 5.4, w: 1, hot: 0.5 },
  { id: 'hook', moves: ['hook'], near: 0, far: 5.0, w: 1.5, hot: 1 },
  { id: 'short', moves: ['short', 'chop'], near: 0, far: 3.8, w: 3, hot: 2 },
  { id: 'charge', moves: ['charge'], near: 5.0, far: 8.5, w: 3, hot: 3 },
  { id: 'rush', moves: ['rush'], near: 5.5, far: 10, w: 3, hot: 4 },
  { id: 'whirl', moves: ['whirl'], near: 0, far: 6.0, w: 1.5, hot: 2.5, wait: 'nextSpinAt' },
  { id: 'stomp', moves: ['stomp'], near: 0, far: 9, w: 3, hot: 4, wait: 'nextLeapAt' },
  { id: 'ram', moves: ['shoulder'], near: 0, far: 24, w: 9, hot: 13, wait: 'nextRamAt' },
];

// Where the haft and the cutting edge are at every half tick of every hit, worked out once.
const paths = {},
  path = moveId =>
    (paths[moveId] ??= BOSS_MOVES[moveId].hits.map(hit => {
      const rows = [];
      for (let time = hit.at; time <= hit.end + STEP_SECONDS; time += STEP_SECONDS) rows.push(axeLine(bossPose(BOSS_MOVES[moveId], time)));
      return rows;
    }));
// Does a piece of the axe come within r of an upright line from y0 to y1 at (x, z)?
const near = ([hilt, tip], x, z, low, high, radius) => {
  for (let i = 0; i <= 8; i++) {
    const share = i / 8,
      [pointX, pointY, pointZ] = hilt.map((value, axis) => value + (tip[axis] - value) * share),
      offY = pointY < low ? low - pointY : pointY > high ? pointY - high : 0;
    if (Math.hypot(pointX - x, offY, pointZ - z) <= radius) return true;
  }
  return false;
};

// The axe throw. He throws it at one player; it flies on to the edge of the arena, bounces off and comes back to his hand, and can hurt
// everyone once on each way. It flashes red, so neither a block nor a parry helps.
// near, far: how far away the player is when he does it; room: how much way there has to be to the edge; hop: how far he jumps back first;
// apart: seconds between two throws; odds: how likely each time he could, before and after half health.
// out, back: metres a second; least: seconds it is away at least. wide, long: how far to the side and along its way it reaches, besides the
// player's own radius. edge: how far from a fighter's last place at the edge its middle turns round.
// hot: how many times faster it flies after half health, on top of his own faster pace, asked for by Clarence.
// flat: the same for the axe thrown from the side, which spins lying flat, close to the floor: often is its share of the throws, and
// whoever has their feet higher than clear jumps over it.
// bend: how far it follows the direction it bounced off in, as a share of the way back, before it has turned to him.
export const thrownAxeSpeed = fighter => (fighter.enraged ? THROWN_AXE.hot : 1);
export const THROWN_AXE = {
  near: 1.2,
  far: 15,
  room: 6,
  hop: 2.6,
  apart: 20,
  first: 9,
  odds: [0.5, 0.7],
  out: 16,
  back: 13,
  least: 1.85,
  wide: 0.7,
  long: 1.3,
  edge: 0.7,
  bend: 0.4,
  turn: 0.32,
  hot: 1.3,
  flat: { often: 0.5, wide: 1.6, long: 1.2, clear: 0.4 },
};
const throwing = fighter => fighter.move === 'hurl' || fighter.move === 'skim';
const hand = (moveId, time) => {
    const axe = bossBones(bossPose(BOSS_MOVES[moveId], time)).axe;
    return axe.at.map((value, i) => (value + axe.y[i] * AXE_THROW_TIMES.pivot) * BODY_SCALE);
  },
  FROM = [hand('hurl', AXE_THROW_TIMES.out), hand('skim', AXE_THROW_TIMES.out)],
  TO = hand('hurl', AXE_THROW_TIMES.back);
const beside = (fighter, [right, , ahead]) => {
  const sin = Math.sin(fighter.facing),
    cos = Math.cos(fighter.facing);
  return [fighter.x + ahead * sin - right * cos, fighter.z + ahead * cos + right * sin];
};

// The shoulder charge, asked for by Clarence: he runs across the arena with his shoulder first and flings everyone in his way aside, each
// once. It flashes red until he stops, so neither a block nor a parry helps; a roll, a dash or a sprint to the side does.
// speed, gain, brake: metres a second, and how quickly he gets there and stops again; all of it on top of his faster pace after half
// health. steer: radians a second towards the player while they are further than blind ahead of him.
// side, ahead, behind: how far from his middle to the middle of someone his body still hits. The axe on his right reaches further. room:
// how close to the edge his middle comes, least: how much way there has to be to it before he starts. apart, first: seconds between two
// charges, and none sooner than this. flings: how fast someone hit flies, for how many seconds, how far outwards from his way, and for how
// long they are down.
export const RAM_RULES = {
  speed: 12,
  gain: 42,
  brake: 20,
  steer: 0.55,
  blind: 3.8,
  side: 1.36,
  ahead: 1.7,
  behind: 0.6,
  room: 1.6,
  least: 7,
  apart: 11,
  first: 5,
  flings: { speed: 9.5, time: 0.5, out: 0.95, down: 1.05 },
};
const TRAILS = axeLine(bossPose(BOSS_MOVES.shoulder, RAM_TIMES.run + RAM_TIMES.cycle)); // where the axe is while he runs: it hardly moves
// Is he running, or still sliding so fast that it hurts?
export const isRamming = fighter =>
  fighter.state === 'attack' &&
  ((fighter.move === 'shoulder' && fighter.stateTime >= RAM_TIMES.run) ||
    (fighter.move === 'halt' && fighter.stateTime <= BOSS_MOVES.halt.hits[0].end));

export const BIG_CHOP_KIT = registerKit({
  id: 'orc',
  spec: BIG_CHOP,
  M: BOSS_MOVES,
  clips: BOSS_CLIPS,
  pose: bossPose,
  sticks: weaponLines,
  drills: { far: { hurl: 15, skim: 15, behind: 4.4 }, skip: ['halt'] },
  thick: BIG_CHOP.blade,
  parts: pose => {
    const [haft, edge] = axeLine(pose);
    return [
      [...haft, BIG_CHOP.shaft],
      [...edge, BIG_CHOP.blade],
    ];
  },
  arms: 'greataxe',
  variant: 'greataxe',
  by: ENEMY_NUMBERS.chop,
  alone: 'hook short behind behindL',
  strings: STRINGS,
  spin: 'whirl',
  music: 'chop',
  attacks: {
    combo: 'chop chop2 hook short behind behindL',
    heavy: 'cleave',
    charge: 'charge rush shoulder',
    skid: 'halt',
    jump: 'stomp',
    whirl: 'whirl',
    shot: 'hurl skim',
  },
  red: 'whirl hurl skim',
  body: 'stomp shoulder',
  blows: HIT_PLACES,
  own: {
    axeTime: -1,
    axeX: 0,
    axeZ: 0,
    axeAngle: 0,
    axeToEdge: 0,
    axeLoopSpeed: 1,
    axeFromSide: 0,
    nextAxeThrowAt: THROWN_AXE.first,
    nextRamAt: RAM_RULES.first,
    runSpeed: 0,
  },
  wakes: { nextAxeThrowAt: THROWN_AXE.first, nextRamAt: RAM_RULES.first },
  fresh: { runSpeed: 0 },
  check: fields =>
    [0, 1].includes(fields.axeFromSide) &&
    (fields.axeTime === -1 ||
      (fields.axeTime >= 0 && fields.axeTime < 9 && fields.axeToEdge > 0 && fields.axeToEdge < 40 && fields.axeLoopSpeed > 0)),
  sounds: {
    stomp: [
      ['roar', 0.8],
      ['crack', BOSS_MOVES.stomp.hits[0].at],
    ],
    shoulder: [
      ['stomp', 0.62],
      ['roar', RAM_TIMES.run - 0.15],
    ],
    ignite: 'roar',
  },
});

// f.nextRamAt: no shoulder charge sooner than this; runSpeed: how fast he runs in it.
// f.axeTime: seconds since the axe left his hands, or -1 while he holds it; axeX, axeZ, axeAngle: from where and which way; axeToEdge: how
// far it is
// to the edge; axeLoopSpeed: how fast he goes through the rounds of waiting; nextAxeThrowAt: no throw sooner than this; axeFromSide: 1 when
// he threw it from
// the side.
export class OrcSim extends BossSim {
  get kit() {
    return BIG_CHOP_KIT;
  }
  // How far it is from here to where the axe turns round.
  reach(x, z, angle) {
    const sin = Math.sin(angle),
      cos = Math.cos(angle);
    let distance = 0;
    while (distance < 40 && this.open(x + sin * distance, z + cos * distance) > THROWN_AXE.edge) distance += 0.25;
    return distance;
  }
  // The whole flight: where it turns round, the corner its way back bends about, his hand, and how long both ways take.
  course(fighter) {
    const sin = Math.sin(fighter.axeAngle),
      cos = Math.cos(fighter.axeAngle),
      x = fighter.axeX + sin * fighter.axeToEdge,
      z = fighter.axeZ + cos * fighter.axeToEdge,
      margin = 0.05;
    let normalX = this.open(x + margin, z) - this.open(x - margin, z),
      normalZ = this.open(x, z + margin) - this.open(x, z - margin);
    const length = Math.hypot(normalX, normalZ) || 1;
    normalX /= length;
    normalZ /= length; // nx, nz: away from the edge
    const scale = 2 * Math.min(0, sin * normalX + cos * normalZ),
      [handX, handZ] = beside(fighter, TO),
      way = Math.hypot(handX - x, handZ - z),
      mid = { x: x + (sin - scale * normalX) * way * THROWN_AXE.bend, z: z + (cos - scale * normalZ) * way * THROWN_AXE.bend };
    this.keep(mid, 1);
    const out = fighter.axeToEdge / THROWN_AXE.out,
      long = (Math.hypot(mid.x - x, mid.z - z) + Math.hypot(handX - mid.x, handZ - mid.z) + way) / 2,
      back = Math.max(long / THROWN_AXE.back, THROWN_AXE.least - out);
    return { x, z, mx: mid.x, mz: mid.z, hx: handX, hz: handZ, out, back, total: out + back };
  }
  // Where the axe is t seconds after it left his hands, and which way it goes.
  axeAt(fighter, time, course = this.course(fighter)) {
    if (time < course.out) {
      const sin = Math.sin(fighter.axeAngle),
        cos = Math.cos(fighter.axeAngle);
      return { x: fighter.axeX + sin * THROWN_AXE.out * time, z: fighter.axeZ + cos * THROWN_AXE.out * time, dx: sin, dz: cos, leg: 0 };
    }
    const share = Math.min(1, (time - course.out) / course.back),
      rest = 1 - share,
      offX = rest * (course.mx - course.x) + share * (course.hx - course.mx),
      offZ = rest * (course.mz - course.z) + share * (course.hz - course.mz),
      length = Math.hypot(offX, offZ) || 1;
    return {
      x: rest * rest * course.x + 2 * share * rest * course.mx + share * share * course.hx,
      z: rest * rest * course.z + 2 * share * rest * course.mz + share * share * course.hz,
      dx: offX / length,
      dz: offZ / length,
      leg: 1,
    };
  }
  busy(fighter) {
    return fighter.axeTime >= 0;
  }
  special(fighter, foe) {
    if (this.busy(fighter)) return true;
    const distance = this.span(),
      angle = this.toward(fighter, foe),
      off = angle - fighter.facing;
    if (
      this.state.fightTime < fighter.nextAxeThrowAt ||
      distance < THROWN_AXE.near ||
      distance > THROWN_AXE.far ||
      Math.cos(off) < 0.83 ||
      this.reach(fighter.x, fighter.z, angle) < THROWN_AXE.room ||
      this.random(fighter) >= THROWN_AXE.odds[+fighter.enraged]
    )
      return false;
    fighter.nextAxeThrowAt = this.state.fightTime + THROWN_AXE.apart;
    fighter.nextMoves = '';
    fighter.lastString = 'hurl';
    this.begins(fighter, foe, this.random(fighter) < THROWN_AXE.flat.often ? 'skim' : 'hurl');
    return true;
  }
  begins(fighter, foe, index) {
    super.begins(fighter, foe, index);
    if (throwing(fighter)) fighter.stepScale = -THROWN_AXE.hop;
    if (index === 'shoulder') {
      fighter.runSpeed = 0;
      fighter.nextRamAt = this.state.fightTime + RAM_RULES.apart;
    }
  }
  // The axe leaves his hands.
  during(fighter, move, quick) {
    if (fighter.move === 'shoulder' && fighter.stateTime >= RAM_TIMES.run) return this.rams(fighter, quick);
    if (fighter.move === 'halt') return this.slides(fighter, quick);
    if (!throwing(fighter)) return;
    const at = time => this.passes(fighter, time, quick);
    if (at(AXE_THROW_TIMES.out)) {
      const flat = +(fighter.move === 'skim'),
        [x, z] = beside(fighter, FROM[flat]);
      Object.assign(fighter, {
        axeTime: 0,
        axeFromSide: flat,
        axeX: x,
        axeZ: z,
        axeAngle: fighter.facing,
        axeToEdge: this.reach(x, z, fighter.facing),
      });
      this.emit('hurl', 1);
    }
    // The rounds of waiting he needs until it is back, a little faster or slower so that they end in time. The others are left out.
    if (at(AXE_THROW_TIMES.wait) && fighter.axeTime >= 0) {
      const last = AXE_THROW_TIMES.back - AXE_THROW_TIMES.wait - AXE_THROW_TIMES.loops * AXE_THROW_TIMES.round,
        left = (this.course(fighter).total - fighter.axeTime) / thrownAxeSpeed(fighter) - last,
        hitNo = Math.max(1, Math.min(AXE_THROW_TIMES.loops, Math.round(left / AXE_THROW_TIMES.round)));
      fighter.axeLoopSpeed = (hitNo * AXE_THROW_TIMES.round) / left;
      fighter.stateTime += (AXE_THROW_TIMES.loops - hitNo) * AXE_THROW_TIMES.round;
    }
  }
  // ---------- the shoulder charge ----------
  // How far he can run this way. He may start closer to the edge than he stops, as long as he runs away from it.
  runway(x, z, angle) {
    const sin = Math.sin(angle),
      cos = Math.cos(angle),
      at = distance => this.open(x + sin * distance, z + cos * distance);
    let distance = 0,
      now = at(0);
    while (distance < 40) {
      const next = at(distance + 0.25);
      if (next <= RAM_RULES.room && next <= now) break;
      distance += 0.25;
      now = next;
    }
    return distance;
  }
  // One step of the run: he goes on past the player to the far side, and brakes in time for the edge.
  rams(fighter, quick) {
    const foe = this.state.fighters[0],
      to = this.toward(fighter, foe),
      scale = STEP_SECONDS * quick;
    if (foe.state !== 'dead' && foe.state !== 'hit' && this.span() * Math.cos(to - fighter.facing) > RAM_RULES.blind)
      this.turn(fighter, to, RAM_RULES.steer * scale);
    fighter.runSpeed = Math.min(RAM_RULES.speed, fighter.runSpeed + RAM_RULES.gain * scale);
    this.runs(fighter, scale);
    if (
      this.runway(fighter.x, fighter.z, fighter.facing) <= (fighter.runSpeed * fighter.runSpeed) / 2 / RAM_RULES.brake ||
      fighter.stateTime >= RAM_TIMES.most
    ) {
      const rest = fighter.runSpeed;
      this.begins(fighter, foe, 'halt');
      fighter.runSpeed = rest;
    }
  }
  slides(fighter, quick) {
    fighter.runSpeed = Math.max(0, fighter.runSpeed - RAM_RULES.brake * STEP_SECONDS * quick);
    this.runs(fighter, STEP_SECONDS * quick);
  }
  runs(fighter, scale) {
    this.push(fighter, fighter.facing, fighter.runSpeed * scale);
    this.keep(fighter, this.edge);
  }
  string(fighter, foe, id) {
    super.string(
      fighter,
      foe,
      id === 'ram' && this.runway(fighter.x, fighter.z, this.toward(fighter, foe)) < RAM_RULES.least
        ? this.span() <= 5.4
          ? 'combo'
          : 'rush'
        : id,
    );
  } // no charge without room for it
  apart() {
    if (!isRamming(this.state.fighters[1])) return super.apart();
    this.keep(this.state.fighters[0], 0);
    this.keep(this.state.fighters[1], this.edge);
  } // he runs right through people
  // Whoever he has run into flies forwards and out of his way.
  advance(fighter, foe, i, idle) {
    super.advance(fighter, foe, i, idle);
    const { speed, time } = RAM_RULES.flings;
    if (!fighter.isBoss && fighter.state === 'hit' && fighter.hitClip === 'floored' && fighter.stateTime < time)
      this.push(fighter, fighter.dodgeHeading, speed * (1 - fighter.stateTime / time) * STEP_SECONDS);
  }
  rammed(i) {
    const [player, fighter] = this.state.fighters,
      { out, down } = RAM_RULES.flings,
      right = (player.z - fighter.z) * Math.sin(fighter.facing) - (player.x - fighter.x) * Math.cos(fighter.facing),
      how = super.resolve(i, 'shoulder');
    if (player.state === 'hit' && player.stateTime === 0) {
      player.slideLeft = 0;
      player.dodgeHeading = fighter.facing + (right > 0 ? -out : out);
      Object.assign(player, { hitClip: 'floored', hitDuration: down, hitGuardAfter: down - 0.1 });
    }
    return how;
  }
  giant(fighter, foe, idle) {
    if (
      idle &&
      fighter.state === 'attack' &&
      (fighter.move === 'halt' || (fighter.move === 'shoulder' && fighter.stateTime >= RAM_TIMES.run))
    ) {
      const quick = attackPace(fighter);
      if (fighter.move === 'shoulder') {
        fighter.stateTime += STEP_SECONDS * quick;
        fighter.clipTime += STEP_SECONDS;
        return this.rams(fighter, quick);
      }
      this.slides(fighter, quick);
    } // the fight is over, but nobody that heavy stops at once
    const quick = attackPace(fighter),
      waits =
        fighter.axeTime >= 0 &&
        fighter.state === 'attack' &&
        fighter.stateTime >= AXE_THROW_TIMES.wait + STEP_SECONDS &&
        fighter.stateTime <
          AXE_THROW_TIMES.back - (AXE_THROW_TIMES.back - AXE_THROW_TIMES.wait - AXE_THROW_TIMES.loops * AXE_THROW_TIMES.round);
    if (waits) fighter.stateTime += STEP_SECONDS * quick * (fighter.axeLoopSpeed - 1);
    super.giant(fighter, foe, idle);
    if (fighter.axeTime < 0 || (fighter.state === 'attack' && fighter.stateTime < AXE_THROW_TIMES.out + STEP_SECONDS / 2)) return;
    const was = fighter.axeTime,
      course = this.course(fighter);
    fighter.axeTime += STEP_SECONDS * quick * thrownAxeSpeed(fighter);
    if (was < course.out && fighter.axeTime >= course.out) this.emit('bounce', 1);
    else if (Math.floor(was / THROWN_AXE.turn) !== Math.floor(fighter.axeTime / THROWN_AXE.turn)) this.emit('whirr', 1);
    if (fighter.axeTime >= course.total) {
      fighter.axeTime = -1;
      this.emit('caught', 1);
    }
  }
  // The flying axe hurts whoever is in its way, once on the way out and once on the way back. When he has been brought to his knees it
  // hurts nobody any more.
  lands(fighter) {
    if (!fighter.isBoss || !throwing(fighter)) return super.lands(fighter);
    if (fighter.state !== 'attack' || fighter.axeTime <= 0) return false;
    const foe = this.state.fighters[0],
      axe = this.axeAt(fighter, fighter.axeTime);
    if (axe.leg <= fighter.lastHitIndex || foe.state === 'dead' || this.immune(foe) || this.slips(foe)) return false;
    const x = foe.x - axe.x,
      z = foe.z - axe.z,
      { wide, long } = fighter.axeFromSide ? THROWN_AXE.flat : THROWN_AXE;
    if (
      Math.abs(x * axe.dz - z * axe.dx) > wide + BIG_CHOP.body[2] ||
      Math.abs(x * axe.dx + z * axe.dz) > long + BIG_CHOP.body[2] ||
      (fighter.axeFromSide && heightOf(foe) > THROWN_AXE.flat.clear)
    )
      return false;
    fighter.lastHitIndex = axe.leg;
    return true;
  }
  // A guard has to face the axe, not him.
  off(fighter, foe) {
    const boss = this.state.fighters[1];
    if (fighter.isBoss || !foe.isBoss || !throwing(boss) || boss.axeTime < 0 || !this.flown) return super.off(fighter, foe);
    const axe = this.axeAt(boss, boss.axeTime);
    return super.off(fighter, { x: fighter.x - axe.dx, z: fighter.z - axe.dz });
  }
  resolve(i, move) {
    if (i === 1 && (move === 'shoulder' || move === 'halt')) return this.rammed(i);
    this.flown = i === 1 && (move === 'hurl' || move === 'skim');
    try {
      return super.resolve(i, move);
    } finally {
      this.flown = false;
    }
  }
  strikes(fighter, foe, move, length) {
    const hit = move.hits[length],
      x = foe.x - fighter.x,
      z = foe.z - fighter.z;
    if (fighter.move === 'shoulder' || fighter.move === 'halt') {
      // his body, and the axe he drags along on his right
      const sin = Math.sin(fighter.facing),
        cos = Math.cos(fighter.facing),
        ahead = x * sin + z * cos,
        right = z * sin - x * cos;
      if (['hit', 'stagger'].includes(foe.state)) return false;
      if (ahead >= -RAM_RULES.behind && ahead <= RAM_RULES.ahead && Math.abs(right) <= RAM_RULES.side) return true;
      const [shaft, edge] =
          fighter.move === 'halt'
            ? path('halt')[0][Math.min(path('halt')[0].length - 1, Math.round(fighter.stateTime / STEP_SECONDS))]
            : TRAILS,
        y = heightOf(foe),
        low = y + BIG_CHOP.body[0],
        high = y + hit.tall,
        radius = BIG_CHOP.body[2];
      return near(shaft, right, ahead, low, high, radius + BIG_CHOP.shaft) || near(edge, right, ahead, low, high, radius + BIG_CHOP.blade);
    }
    if (hit.by === 'body') return Math.hypot(x, z) <= hit.ring && heightOf(foe) < 0.5; // the stomp has no axe in it
    return super.strikes(fighter, foe, move, length);
  }
}
registerEnemy('chop', bossEntry(BIG_CHOP_KIT, OrcSim));
