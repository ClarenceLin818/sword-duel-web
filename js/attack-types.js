// The types of attack. Every attack of every player, mob, mini-boss and boss is of one of these types, and what is the same about all attacks of a type stands here, once. Asked for by Clarence, 30 Dec 2026:
// "a grab attack should have common characteristics regardless of which mob, boss or mini-boss performs the grab". Whoever has the attack brings only his own numbers (numbers.js) and clips.
// This file knows nobody. enlist in boss.js, armWith in scout.js and loadWeapons in sim.js mark their moves with it, the rules read the marks, and test/types.test.mjs checks every attack of everybody. For people: docs/MOB_RULES.md.
//
// red: true: always flashes red, so neither a block nor a parry helps. false: never does. Without it each attack says so itself.
// yellow: true: always flashes yellow: it goes through a block, but a parry stops it. Asked for by Clarence, 30 Dec 2026: "make charged attacks flash yellow, these can be parried but not blocked".
//   "charged attacks refer to regular attacks that are held for longer": the type charged. A blow that is only heavy is no charged attack, and a block stops it.
// Whoever is big and throws his whole body at somebody, such as the Bullhorn with his ram, flashes red whatever the type says: only a dodge helps. Asked for by Clarence, 30 Dec 2026. The kit names these attacks in body.
//   Where a weapon or a hand does the hitting it is no such attack, also when he runs up to it.
// long: it flashes red for as long as it can still hit, not just before the first moment.
// hurts: true: it costs health. false: it never does by itself.
// winds: at least so many seconds pass from its start to the moment it can hit, so that there is time to see it coming. For enemies: players can be quicker.
// leads: a move of this other type has to follow. after: it only ever follows a move of that type.
// How every yellow attack warns. Clarence, 31 Dec 2026: at least two flashes, begun sooner, and a slight glow. from: how long before the hit each flash begins; the last one is over just when a parry is due. The weapon glows from the first flash until the blow lands,
// as strongly as glow in between. An attack too quick for all that shows the same in less time, never fewer flashes. Every yellow attack goes by this, whoever has it.
export const YELLOW={ color:'#ffc800', from:[.66,.32], rise:.05, hold:.12, time:.24, glow:.55 };
export const ATTACK_TYPES={
  combo:    { says:'a blow of a combo', red:false, hurts:true, winds:.15 },
  charged:  { says:'a charged attack: a regular one that is held for longer', red:false, yellow:true, hurts:true, winds:YELLOW.from[0]+.15 }, // time for both flashes
  heavy:    { says:'a heavy blow', red:false, hurts:true, winds:.50 },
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
  ward:     { says:'he holds his weapon in the way of a blow, see wards.js', red:false, hurts:false },
  critical: { says:'the sure strike against somebody on their knees or from behind', red:false, hurts:true } };

// Blows that players and enemies have in common, by the kind of weapon, asked for by Clarence, 30 Dec 2026: a change here changes them for everybody who has them. Everyone draws his own clip, because their bodies differ, and paced brings it to these times.
// hit: seconds from the start of the blow until it can hit. lasts: how long it can. The way back to the guard stays as long as each clip has it.
//   sweep of a spear: the third blow of the players' spear, the second of the Trolls'. backhand: the way back after a sweep, faster because the spear is already on that side (Clarence, 31 Dec 2026). The Troll Chieftain has it in his frenzy.
export const STRIKES={ spear:{ sweep:{ hit:.40, lasts:.13 }, backhand:{ hit:.26, lasts:.10 } } };
// Gives back the function that turns a second of the clip as it was drawn, which hits from hit to end, into a second of the clip at these times.
export const paced=(S, hit, end) => t => +(t<=hit?t*S.hit/hit:t<=end?S.hit+(t-hit)*S.lasts/(end-hit):t-end+S.hit+S.lasts).toFixed(4);

// Every attack in the game that flashes red, by name, as they arrive. The rules go by the mark on the attack itself, not by this list: two enemies can have attacks of the same name.
export const UNPARRYABLE=[];
// m.long: it flashes for as long as it can still hit, as a type with long does.
// Marks a move, m, as an attack of this type. red: it flashes red, for a type that leaves that open. body: he hits with his whole body. Gives back the move.
export function mark(m, id, type, { red=false, body=false }={}) {
  const T=ATTACK_TYPES[type]; if (!T) throw new Error(`${id}: there is no type of attack called ${type}`); if (red&&T.red===false) throw new Error(`${id}: ${T.says} never flashes red`);
  m.kind=type; m.body=body; m.red=body||(T.red??red); m.yellow=!body&&!!T.yellow; m.catches=!!(T.long||m.long); if (m.red&&!UNPARRYABLE.includes(id)) UNPARRYABLE.push(id); return m; }
// The types of somebody's moves, written as { combo:'swat swat2', grab:'seize' }, turned round: { swat:'combo', ... }.
export const sorted=types => { const out={}; for (const [type,list] of Object.entries(types)) for (const id of list.split(' ')) { if (out[id]) throw new Error(`${id} is of two types: ${out[id]} and ${type}`); out[id]=type; } return out; };
