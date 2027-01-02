// Status effects: what stays on a fighter after a blow and works by itself, such as poison. Any fighter can have them, a player or an
// enemy, in every kind of fight.
// A bar fills with every dose and empties again when they stay away from it. Only when it is full does the effect begin: then it costs
// health bit by bit for a while.
// No effect makes anybody flinch, stops what they do or costs posture. A new one, such as burning, is one more entry in EFFECTS: rules,
// looks, sounds and the words for the log all go by it.
//
// How a fight gives a dose: an attack with gives:{ poison:35 } in its clip or its numbers (see gives in sim.js), or
// affects(i,'poison',much) for anything else, such as a cloud.
// All numbers are ours, not confirmed by Clarence.
export const EFFECTS = {
  poison: {
    full: 100, // so much, and they are poisoned
    wait: 2, // seconds without a new dose before the bar starts to empty
    drain: 20, // how much it empties a second
    lasts: 12, // seconds a poisoning takes
    share: 0.02, // how much of the most health they can have it costs, every second
    blocked: 0.5, // the share of a dose that gets past a block. A parry lets nothing through
    renews: false, // whether more of it, while it lasts, makes it last longer. Without that it does nothing
    // Its place in a fighter's state: how full the bar is, seconds since the last dose, seconds of it left or 0, and how many times they
    // have had it.
    bar: 'poisonBar',
    at: 'sinceDose',
    left: 'poisonLeft',
    times: 'timesPoisoned',
    tells: { on: 'poisoned', tick: 'ail' }, // its events: it begins, and it costs health
    sounds: { on: 'venomsting', tick: 'venomtick' },
    words: { on: 'poisoned', what: 'The poison' },
    look: { tint: [0.26, 0.62, 0.07], bubbles: ['#7ED348', '#b7ee7a'] },
  },
}; // the colour they take on, and what rises from them

export const POISON_RULES = EFFECTS.poison;
const ALL = Object.values(EFFECTS);

// What a fighter has to remember.
export const noEffects = () =>
  Object.fromEntries(
    ALL.flatMap(effect => [
      [effect.bar, 0],
      [effect.at, 9],
      [effect.left, 0],
      [effect.times, 0],
    ]),
  );
export const cureEffects = fighter => {
  for (const effect of ALL)
    if (fighter[effect.bar] !== undefined) {
      fighter[effect.bar] = 0;
      fighter[effect.at] = 9;
      fighter[effect.left] = 0;
    }
};

// Is there anything for the time to work on? And which effect they suffer from now, for their looks.
export const hasEffects = fighter => ALL.some(effect => fighter[effect.bar] > 0 || fighter[effect.left] > 0 || fighter[effect.at] < 9),
  currentEffect = fighter => ALL.find(effect => fighter[effect.left] > 0);
// Whether what came over the network holds all of it, or nothing.
export const isValidEffectState = fighter =>
  ALL.every(effect => {
    const all = [effect.bar, effect.at, effect.left, effect.times];
    return all.every(field => fighter[field] === undefined) || all.every(field => Number.isFinite(fighter[field]));
  });
// Gives them a dose. True if that was the one that set it off.
export function addDose(fighter, much, id = 'poison') {
  const effect = EFFECTS[id];
  if (fighter[effect.bar] === undefined) Object.assign(fighter, noEffects());
  if (!(much > 0)) return false;
  if (fighter[effect.left] > 0) {
    if (effect.renews) fighter[effect.left] = effect.lasts;
    return false;
  }
  fighter[effect.bar] = Math.min(effect.full, fighter[effect.bar] + much);
  fighter[effect.at] = 0;
  if (fighter[effect.bar] < effect.full - 1e-9) return false;
  fighter[effect.bar] = 0;
  fighter[effect.left] = effect.lasts;
  fighter[effect.times]++;
  return true;
}

// Time goes by, step seconds. Gives back how much health it costs them just now: once a second, so that every bite of it can be seen and
// heard. most: the most health they can have.
export function advanceEffects(fighter, step, most, id = 'poison') {
  const effect = EFFECTS[id];
  if (fighter[effect.left] > 0) {
    const was = fighter[effect.left];
    fighter[effect.left] = Math.max(0, was - step);
    if (fighter[effect.left] < 1e-6) fighter[effect.left] = 0;
    return Math.ceil(was - 1e-6) !== Math.ceil(fighter[effect.left] - 1e-6) ? most * effect.share : 0;
  }
  fighter[effect.at] = Math.min(9, fighter[effect.at] + step);
  if (fighter[effect.bar] > 0 && fighter[effect.at] > effect.wait)
    fighter[effect.bar] = Math.max(0, fighter[effect.bar] - effect.drain * step);
  return 0;
}

// How full the bar is drawn, 0 to 1: how close they are to it, and then how much longer it lasts.
export const effectBar = (fighter, id = 'poison') => {
  const effect = EFFECTS[id];
  return fighter[effect.left] > 0 ? fighter[effect.left] / effect.lasts : (fighter[effect.bar] || 0) / effect.full;
};

// How an event of an effect sounds, as [name, how], or nothing if it is something else. me: the player who listens. near: it happens to
// them, or to whoever they fight.
// While somebody holds the player only his blows are heard: a tick between them would sound like a blow out of time.
export function effectSound(event, me, near) {
  const effect = ALL.find(effect => event.kind === effect.tells.on || event.kind === effect.tells.tick),
    held = me.state === 'held';
  if (!effect) return null;
  return event.kind === effect.tells.on
    ? [[effect.sounds.on, { exact: true, loud: near ? (held ? 0.4 : 1) : 0.35 }]]
    : held
      ? []
      : [[effect.sounds.tick, { loud: near ? 0.6 : 0.12 }]];
}

// And in words, for the fight log. who: whom it happens to.
export function effectText(event, who) {
  const you = who === 'You';
  for (const effect of ALL) {
    if (event.kind === effect.tells.on) return `${who} ${you ? 'are' : 'is'} ${effect.words.on}.`;
    if (event.kind === effect.tells.tick) return `${effect.words.what} takes ${event.damage} health from ${you ? 'you' : who}.`;
  }
  return '';
}
