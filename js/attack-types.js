// The types of attack. Every attack of every player, mob, mini-boss and boss is of one of these types, and what is the same about all attacks of a type stands here, once. Asked for by Clarence, 30 Dec 2026:
// "a grab attack should have common characteristics regardless of which mob, boss or mini-boss performs the grab". Whoever has the attack brings only his own numbers (numbers.js) and clips.
// This file knows nobody. enlist in boss.js, armWith in scout.js and loadWeapons in sim.js mark their moves with it, the rules read the marks, and test/types.test.mjs checks every attack of everybody. For people: docs/MOB_RULES.md.
//
// red: true: always flashes red, so neither a block nor a parry helps. false: never does. Without it each attack says so itself.
// Between the two there is a hit with unblockable: true in the clip, such as the Shogun's red draw: it goes through a block, but a parry stops it.
// long: it flashes red for as long as it can still hit, not just before the first moment.
// hurts: true: it costs health. false: it never does by itself.
// winds: at least so many seconds pass from its start to the moment it can hit, so that there is time to see it coming. For enemies: players can be quicker.
// leads: a move of this other type has to follow. after: it only ever follows a move of that type.
export const ATTACK_TYPES={
  combo:    { says:'a blow of a combo', red:false, hurts:true, winds:.15 },
  heavy:    { says:'a charged or heavy blow', hurts:true, winds:.50 },
  jump:     { says:'a jump attack: he leaps and comes down on somebody', hurts:true, winds:.75 },
  charge:   { says:'a charge: he runs or dashes at somebody', hurts:true, winds:.70 },
  whirl:    { says:'he spins and hits all round', hurts:true, winds:.80 },
  shot:     { says:'something thrown, shot or sent out', hurts:true, winds:.35 },
  area:     { says:'it strikes a piece of the ground, wherever his weapon is', red:true, hurts:true, winds:.75 },
  shockwave:{ says:'a ring that runs outwards from him', red:true, hurts:true },
  grab:     { says:'a grab: whoever it catches is held', red:true, long:true, hurts:false, winds:.70, leads:'hold' },
  hold:     { says:'what he does to somebody in his hands', hurts:true, after:'grab' },
  skid:     { says:'the end of a charge: he slides to a stop', after:'charge' },
  teleport: { says:'he vanishes and is somewhere else', red:false, hurts:false },
  step:     { says:'he moves and hurts nobody: a leap back or a dash', red:false, hurts:false },
  critical: { says:'the sure strike against somebody on their knees or from behind', red:false, hurts:true } };

// Every attack in the game that flashes red, by name, as they arrive. The rules go by the mark on the attack itself, not by this list: two enemies can have attacks of the same name.
export const UNPARRYABLE=[];
// Marks a move, m, as an attack of this type. red: it flashes red, for a type that leaves that open. Gives back the move.
export function mark(m, id, type, red=false) {
  const T=ATTACK_TYPES[type]; if (!T) throw new Error(`${id}: there is no type of attack called ${type}`); if (red&&T.red===false) throw new Error(`${id}: ${T.says} never flashes red`);
  m.kind=type; m.red=T.red??red; m.catches=!!T.long; if (m.red&&!UNPARRYABLE.includes(id)) UNPARRYABLE.push(id); return m; }
// The types of somebody's moves, written as { combo:'swat swat2', grab:'seize' }, turned round: { swat:'combo', ... }.
export const sorted=types => { const out={}; for (const [type,list] of Object.entries(types)) for (const id of list.split(' ')) { if (out[id]) throw new Error(`${id} is of two types: ${out[id]} and ${type}`); out[id]=type; } return out; };
