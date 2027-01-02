// The fight log. A duel is decided completely by its buttons, so it is enough to keep those: playing them again gives every
// hit, block and miss exactly as it happened. It keeps no names, invite codes or internet addresses.
import { effectText } from '../rules/effects.js';
import { fighterIndexOf } from '../engines/boss.js';
import { BOSSES, bossIndexOf } from '../engines/bosses.js';
import { BrawlSim } from '../rules/brawl.js';
import { MOBS, mobById } from '../engines/mobs.js';
import { Sim, TICK_SECONDS, WEAPON_IDS, MAP_IDS, packBotInput, currentRound } from '../rules/sim.js';

// A practice fight, or one against a boss: bossSeed is his seed and who his id. In practice the opponent is kept as mob, his id in mobs.js,
// with a seed too if he decides for himself.
// The log: a and b hold both fighters' buttons. t holds what the AI pressed, once for each half tick it was asked. only is the one attack a
// boss repeats, kept as god is, with its id.
export class FightRecorder {
  constructor(sim, weapons, map, bossSeed, who = 'toast') {
    this.sim = sim;
    const mob = sim.opts.mob;
    const hasSeed = bossSeed != null;
    const opponent = mob ? { mob, ...(hasSeed ? { seed: bossSeed } : {}) } : hasSeed ? { boss: bossSeed, who } : {};
    this.log = {
      mode: 'practice',
      you: 0,
      start: { weapons, map, practice: !!sim.opts.practice, ...opponent },
      endless: [],
      god: [],
      only: [],
      a: [],
      b: [],
      t: [],
    };
  }

  // endless and god can be switched during a fight, so each is kept as [from which tick, on or off].
  tick(firstInput, secondInput, thoughts) {
    const log = this.log;
    const tick = log.a.length;
    for (const option of ['endless', 'god']) {
      const isOn = !!this.sim.opts[option];
      const changes = log[option];
      if (!changes.length ? isOn || option === 'endless' : changes.at(-1)[1] !== isOn) changes.push([tick, isOn]);
    }
    const only = this.sim.opts.only || '';
    if (only !== (log.only.at(-1)?.[1] ?? '')) log.only.push([tick, only]);
    log.a.push(firstInput);
    log.b.push(secondInput);
    log.t.push(thoughts);
  }

  done(opponent) {
    return { ...this.log, opponent };
  }
}

// An online duel, up to the last tick both players' buttons are known for.
export function logOnlineFight(session, start) {
  if (!session) return null;
  const known = session.known ?? session.theirs.length;
  const tickCount = Math.min(known, session.inputs[session.me].length, session.sim.state.tick);
  const [first, second, ...more] = session.inputs.map(inputs => inputs.slice(0, tickCount)); // null where someone had left
  return {
    mode: 'online',
    you: session.me,
    start: { ...start, practice: false },
    endless: [],
    a: first,
    b: second,
    ...(more.length ? { more } : {}),
    t: null,
    online: {
      ping: Math.round(session.rtt),
      delay: session.delay,
      lateInputsReplayed: session.stats.rollbacks,
      deepestReplayTicks: session.stats.deepest,
      hostCorrections: session.stats.repairs,
      stalls: session.stats.stalls,
    },
  };
}

function createSim(start) {
  if (start.boss != null)
    return new BOSSES[bossIndexOf(start.who)].Sim({ seed: start.boss, players: start.players || (start.pair ? 2 : 1) });
  if (start.sides) return new BrawlSim({ sides: start.sides, team: start.team });
  return new (start.mob ? mobById(start.mob).Sim : Sim)({
    practice: start.practice,
    ...(start.mob ? { mob: start.mob } : {}),
    ...(start.seed != null ? { seed: start.seed } : {}),
  });
}

// Plays a log again. onTick(sim, events) is called after every tick.
export function replayFight(log, onTick) {
  const start = log.start;
  const sim = createSim(start);
  sim.begin(start.weapons, start.map);
  const changes = { endless: log.endless, god: log.god || [], only: log.only || [] };
  const next = { endless: 0, god: 0, only: 0 }; // the number of the next change of each
  for (let tick = 0; tick < log.a.length; tick++) {
    for (const option in changes) {
      const list = changes[option];
      while (next[option] < list.length && list[next[option]][0] <= tick) sim.opts[option] = list[next[option]++][1];
    }
    const thoughts = log.t ? [...log.t[tick]] : null;
    const inputs = [log.a[tick], log.b[tick], ...(log.more || []).map(list => list[tick])];
    sim.tick(inputs, null, thoughts ? () => packBotInput(thoughts.shift()) : undefined);
    onTick(sim, sim.events.splice(0));
  }
  return sim;
}

// ---------- events in words ----------
const ATTACK_NAMES = {
  slash1: 'attack 1',
  slash2: 'attack 2',
  slash3: 'attack 3',
  slash4: 'attack 4',
  slash5: 'attack 5',
  thrust: 'the charged attack',
  charge2: 'the charged attack',
  charge3: 'the charged attack',
  sprintAttack: 'the sprint attack',
  dashAttack: 'the dash attack',
  rollAttack: 'the roll attack',
  jumpAttack: 'the jump attack',
  critical: 'the critical strike',
  shotgun: 'the shotgun',
  spinAttack: 'the spin attack',
  shockwave: 'the shockwave',
  throw: 'the throw',
  punchR: 'a punch',
  punchL: 'a punch',
};

const DIRECTIONS = ['forwards', 'forwards and right', 'right', 'back and right', 'back', 'back and left', 'left', 'forwards and left'];

const IRREGULAR_VERBS = { miss: 'misses', parry: 'parries', dash: 'dashes' };
const formatMetres = metres => metres.toFixed(2) + ' m';
const formatSeconds = seconds => seconds.toFixed(2) + ' s';
const formatOwner = name => (name === 'You' ? 'Your' : name + '’s');
const conjugate = (name, verb) => (name === 'You' ? verb : IRREGULAR_VERBS[verb] || verb + 's');

// The attacks of those who have their own are named in their kits, as far as those are loaded.
export const attackName = move => {
  if (ATTACK_NAMES[move]) return ATTACK_NAMES[move];
  const owner = [...BOSSES, ...MOBS].find(opponent => opponent.kit?.M[move]);
  return owner && 'the ' + owner.kit.M[move].name.toLowerCase();
};

// One event in words, or '' for those not worth a line. nameOf(i) names a fighter.
export function describeEvent(event, nameOf) {
  const doer = nameOf(event.by);
  const other = nameOf(event.vs ?? (event.who == null ? 1 - event.by : event.by === 1 ? event.who : 1));
  const attack = attackName(event.move);
  // "You miss", "The AI misses"
  const does = verb => `${doer} ${conjugate(doer, verb)}`;
  const otherDoes = verb => `${other} ${conjugate(other, verb)}`;
  const doerInside = doer === 'You' ? 'you' : doer;
  const doersOwn = doer === 'You' ? 'your' : 'their';
  switch (event.kind) {
    case 'hit':
      return describeHit(event, otherDoes('land'), attack);
    case 'block': {
      const isLate = event.window > 0 && event.pressed > event.window;
      const timing = isLate
        ? ` Pressed ${formatSeconds(event.pressed)} before the hit; a parry needs ${formatSeconds(event.window)} or less.`
        : '';
      return `${does('block')} ${attack}: ${event.posture} posture.${timing}`;
    }
    case 'burn': {
      const source = { stream: 'The stream of lightning burns', zap: 'The lightning still shocks' }[event.move] || 'The fire still burns';
      return `${source} ${doerInside}: ${event.damage} damage.`;
    }
    case 'parry': {
      const timing = event.window
        ? `, pressed ${formatSeconds(event.pressed)} before the hit (${formatSeconds(event.window)} allowed)`
        : '';
      return `${does('parry')} ${attack}${timing}. ${otherDoes('take')} ${event.posture} posture.`;
    }
    case 'break':
      return `${formatOwner(doer)} posture breaks.`;
    case 'release':
      return `${does('throw')} ${doersOwn} weapon.`;
    case 'pickup':
      return `${does('pick')} up ${doersOwn} weapon.`;
    case 'miss':
      return describeMiss(event, doer, attack);
    case 'grab':
      return `${otherDoes('grab')} ${doerInside} with ${attack}, which can’t be blocked or parried.`;
    case 'drop':
      return `${doer} ${doer === 'You' ? 'are' : 'is'} thrown down.`;
    case 'dash':
    case 'roll':
    case 'sprint':
      return `${does(event.kind)} ${DIRECTIONS[event.way]}.`;
    case 'jump':
      return `${does('jump')}.`;
    case 'ko':
      return event.by < 0 ? 'Both fall. The round is played again.' : `${does('win')} the round.`;
    case 'go':
      return 'Fight.';
    case 'shock':
      return 'A shockwave runs out from him.';
    case 'ignite':
      return 'He is furious from now on, and attacks faster.';
    case 'heal':
      return `The light gives him ${Math.round(event.amount)} health.`;
    case 'spoilt':
      return 'That was enough to stop his light.';
    case 'map':
      return 'The map changes.';
    default:
      return effectText(event, doer);
  }
}

function describeHit(event, attackerLands, attack) {
  const distance = formatMetres(event.dist);
  if (event.god) return `${attackerLands} ${attack} from ${distance}: nothing happens, because God mode is on.`;
  const direction = event.back ? ', from behind,' : '';
  const posture = event.posture ? ` and ${event.posture} posture` : '';
  const steady = event.steady ? ', but the attack goes on' : '';
  const guard = event.guard ? ' Blocking doesn’t help against an attack that flashes yellow or red.' : '';
  return `${attackerLands} ${attack}${direction} from ${distance}: ${event.damage} damage${posture}${steady}.${guard}`;
}

function describeMiss(event, doer, attack) {
  const misses = `${doer} ${conjugate(doer, 'miss')} with`;
  if (event.move === 'throw' && !event.through) return `${misses} the throw.`;
  if (event.through === 'wide') return `${misses} ${attack}, aimed too far to the side.`;
  if (!event.through) return `${misses} ${attack}: ${formatMetres(event.dist)} away, reach ${formatMetres(event.reach)}.`;
  const passed =
    { jump: 'under the jump', critical: 'by a critical strike, which nothing can touch' }[event.through] || 'through the ' + event.through;
  return `${formatOwner(doer)} ${attack} passes ${passed}.`;
}

// ---------- the file ----------
// Inputs hardly change from tick to tick, so the file keeps them as [input, how many times in a row].
const pairs = inputs => {
  const runs = [];
  for (const input of inputs) {
    if (runs.length && runs.at(-1)[0] === input) runs.at(-1)[1]++;
    else runs.push([input, 1]);
  }
  return runs;
};

export const expandRuns = runs => runs.flatMap(([input, count]) => Array(count).fill(input));
const roundToHundredths = number => Math.round(number * 100) / 100;

const CREW = ['Rooster', 'Heron', 'Yellow', 'Purple'];
const SAMPLE_FIELDS = ['doing', 'for seconds', 'health', 'posture', 'x', 'z'];
const TICKS_BETWEEN_SAMPLES = 6;

function sampleFighter(sim, fighter) {
  const isSprinting = fighter.sprinting && fighter.state === 'free';
  const doing = fighter.state === 'attack' ? fighter.move : sim.guarding(fighter) ? 'guard' : isSprinting ? 'sprint' : fighter.state;
  return [
    doing,
    roundToHundredths(fighter.stateTime),
    fighter.health,
    roundToHundredths(fighter.posture),
    roundToHundredths(fighter.x),
    roundToHundredths(fighter.z),
  ];
}

// The file: readable lines first, then positions ten times a second, then the buttons to play it again from.
export function writeLog(log, version) {
  const { start } = log;
  const fight = [];
  const samples = [];
  const boss = BOSSES[bossIndexOf(start.who)];
  const mob = start.mob && start.mob !== 'duelist' ? mobById(start.mob) : null;
  const sides = start.sides;
  const playerCount = sides?.length || start.players || (start.pair ? 2 : 1);
  const isTeamAgainstBoss = !sides && playerCount > 1;
  const me = isTeamAgainstBoss ? fighterIndexOf(log.you) : log.you;
  const crew = CREW.slice(0, playerCount);

  const nameOf = i => {
    if (i === me) return 'You';
    if (sides) return `Player ${i + 1}`;
    if (start.boss != null && i === 1) return boss.name;
    if (log.mode === 'practice') return mob ? mob.name : 'AI';
    return playerCount > 2 ? crew[i && i - 1] : 'Friend';
  };
  const describeStart = fighters => {
    if (sides) return `Fight. ${fighters.map((fighter, i) => `${nameOf(i)}: ${fighter.weapon}, side ${sides[i] + 1}`).join('; ')}.`;
    const others = isTeamAgainstBoss
      ? crew
          .slice(1)
          .map((name, i) => `${name} the ${fighters[i + 2].weapon}`)
          .join(', ')
      : `${mob ? mob.name : 'Heron'} the ${fighters[1].weapon}`;
    return `Fight. Rooster has the ${fighters[0].weapon}, ${others}.`;
  };
  const describeForFile = (event, state) => {
    const text = event.kind === 'go' ? describeStart(state.fighters) : describeEvent(event, nameOf);
    if (text) return text;
    const doer = nameOf(event.by);
    if (event.kind === 'swing') return `${doer} ${conjugate(doer, 'start')} ${attackName(event.move)}.`;
    if (event.kind === 'charge') return `${doer} ${conjugate(doer, 'hold')} it into the charged attack.`;
    return '';
  };

  let tickCount = 0;
  replayFight(log, (sim, events) => {
    const state = sim.state;
    const round = currentRound(state);
    for (const event of events) {
      const text = describeForFile(event, state);
      if (text) fight.push(`Round ${round}, ${formatSeconds(state.fightTime)}: ${text}`);
    }
    if (tickCount++ % TICKS_BETWEEN_SAMPLES === 0) {
      samples.push([
        roundToHundredths(tickCount * TICK_SECONDS),
        round,
        state.phase,
        roundToHundredths(sim.dist()),
        ...state.fighters.flatMap(fighter => sampleFighter(sim, fighter)),
      ]);
    }
  });

  const nameWeapon = (weapon, i) => {
    if (i && start.boss != null && !isTeamAgainstBoss) return boss.weapon;
    return i && mob ? mob.weapon : WEAPON_IDS[weapon];
  };
  const columnOwners = sides
    ? sides.map((_, i) => `Player ${i + 1}`)
    : ['Rooster', isTeamAgainstBoss ? boss.name : mob ? mob.name : 'Heron', ...crew.slice(1)];
  return JSON.stringify({
    about: 'Sword Duel fight log, browser version',
    version,
    mode: log.mode,
    you: sides ? `Player ${me + 1}` : isTeamAgainstBoss ? crew[log.you] : me === 0 ? 'Rooster' : 'Heron',
    map: MAP_IDS[start.map],
    weapons: start.weapons.map(nameWeapon),
    online: log.online,
    opponent: log.opponent,
    fight,
    samples: {
      columns: ['seconds', 'round', 'phase', 'apart', ...columnOwners.flatMap(owner => SAMPLE_FIELDS.map(field => `${owner} ${field}`))],
      rows: samples,
    },
    replay: {
      start,
      endless: log.endless,
      ...(log.god?.length ? { god: log.god } : {}),
      ...(log.only?.length ? { only: log.only } : {}),
      a: pairs(log.a),
      b: pairs(log.b),
      more: log.more?.map(pairs),
      t: log.t && pairs(log.t.map(thoughts => thoughts.join())),
    },
  });
}

export const readLog = text => {
  const file = JSON.parse(text);
  const saved = file.replay;
  return {
    mode: file.mode,
    start: saved.start,
    endless: saved.endless,
    ...(saved.god ? { god: saved.god } : {}),
    ...(saved.only ? { only: saved.only } : {}),
    a: expandRuns(saved.a),
    b: expandRuns(saved.b),
    ...(saved.more ? { more: saved.more.map(expandRuns) } : {}),
    t: saved.t && expandRuns(saved.t).map(thoughts => (thoughts ? thoughts.split(',').map(Number) : [])),
  };
};
