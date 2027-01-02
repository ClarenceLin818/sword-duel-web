// Status effects: what stays on a fighter after a blow and works by itself, such as poison. Any fighter can have them, a player or an enemy, in every kind of fight.
// A bar fills with every dose and empties again when they stay away from it. Only when it is full does the effect begin: then it costs health bit by bit for a while.
// No effect makes anybody flinch, stops what they do or costs posture. A new one, such as burning, is one more entry in EFFECTS: rules, looks, sounds and the words for the log all go by it.
//
// How a fight gives a dose: an attack with gives:{ poison:35 } in its clip or its numbers (see gives in sim.js), or affects(i,'poison',much) for anything else, such as a cloud.
// All numbers are ours, not confirmed by Clarence.
export const EFFECTS={
  poison:{
    full:100,   // so much, and they are poisoned
    wait:2,     // seconds without a new dose before the bar starts to empty
    drain:20,   // how much it empties a second
    lasts:12,   // seconds a poisoning takes
    share:.02,  // how much of the most health they can have it costs, every second
    blocked:.5, // the share of a dose that gets past a block. A parry lets nothing through
    renews:false, // whether more of it, while it lasts, makes it last longer. Without that it does nothing
    // Its place in a fighter's state: how full the bar is, seconds since the last dose, seconds of it left or 0, and how many times they have had it.
    bar:'venom', at:'venomAt', left:'ill', times:'sick',
    tells:{ on:'poisoned', tick:'ail' }, // its events: it begins, and it costs health
    sounds:{ on:'venomsting', tick:'venomtick' }, words:{ on:'poisoned', what:'The poison' },
    look:{ tint:[.26,.62,.07], bubbles:['#7ED348','#b7ee7a'] } } }; // the colour they take on, and what rises from them
export const POISON=EFFECTS.poison;
const ALL=Object.values(EFFECTS);

// What a fighter has to remember.
export const healthy=() => Object.fromEntries(ALL.flatMap(E => [[E.bar,0],[E.at,9],[E.left,0],[E.times,0]]));
export const cure=f => { for (const E of ALL) if (f[E.bar]!==undefined) { f[E.bar]=0; f[E.at]=9; f[E.left]=0; } };
// Is there anything for the time to work on? And which effect they suffer from now, for their looks.
export const touched=f => ALL.some(E => f[E.bar]>0||f[E.left]>0||f[E.at]<9), ailing=f => ALL.find(E => f[E.left]>0);
// Whether what came over the network holds all of it, or nothing.
export const whole=f => ALL.every(E => { const all=[E.bar,E.at,E.left,E.times]; return all.every(k => f[k]===undefined)||all.every(k => Number.isFinite(f[k])); });
// Gives them a dose. True if that was the one that set it off.
export function dose(f, much, id='poison') {
  const E=EFFECTS[id]; if (f[E.bar]===undefined) Object.assign(f,healthy()); if (!(much>0)) return false; if (f[E.left]>0) { if (E.renews) f[E.left]=E.lasts; return false; }
  f[E.bar]=Math.min(E.full,f[E.bar]+much); f[E.at]=0; if (f[E.bar]<E.full-1e-9) return false; f[E.bar]=0; f[E.left]=E.lasts; f[E.times]++; return true; }
// Time goes by, step seconds. Gives back how much health it costs them just now: once a second, so that every bite of it can be seen and heard. most: the most health they can have.
export function wears(f, step, most, id='poison') {
  const E=EFFECTS[id]; if (f[E.left]>0) { const was=f[E.left]; f[E.left]=Math.max(0,was-step); if (f[E.left]<1e-6) f[E.left]=0; return Math.ceil(was-1e-6)!==Math.ceil(f[E.left]-1e-6)?most*E.share:0; }
  f[E.at]=Math.min(9,f[E.at]+step); if (f[E.bar]>0&&f[E.at]>E.wait) f[E.bar]=Math.max(0,f[E.bar]-E.drain*step); return 0; }
// How full the bar is drawn, 0 to 1: how close they are to it, and then how much longer it lasts.
export const gauge=(f, id='poison') => { const E=EFFECTS[id]; return f[E.left]>0?f[E.left]/E.lasts:(f[E.bar]||0)/E.full; };
// How an event of an effect sounds, as [name, how], or nothing if it is something else. me: the player who listens. near: it happens to them, or to whoever they fight.
// While somebody holds the player only his blows are heard: a tick between them would sound like a blow out of time.
export function heard(e, me, near) {
  const E=ALL.find(E => e.kind===E.tells.on||e.kind===E.tells.tick), held=me.state==='held'; if (!E) return null;
  return e.kind===E.tells.on?[[E.sounds.on,{ exact:true, loud:near?held?.4:1:.35 }]]:held?[]:[[E.sounds.tick,{ loud:near?.6:.12 }]]; }
// And in words, for the fight log. D: who it happens to.
export function told(e, D) { const you=D==='You'; for (const E of ALL) { if (e.kind===E.tells.on) return `${D} ${you?'are':'is'} ${E.words.on}.`; if (e.kind===E.tells.tick) return `${E.words.what} takes ${e.damage} health from ${you?'you':D}.`; } return ''; }
