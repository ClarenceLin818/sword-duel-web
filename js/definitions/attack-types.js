// The types of attack. Every attack of every player, mob, mini-boss and boss is of one of these types, and what is the same about all
// attacks of a type stands here, once. Asked for by Clarence, 30 Dec 2026:
// "a grab attack should have common characteristics regardless of which mob, boss or mini-boss performs the grab". Whoever has the attack
// brings only his own numbers (numbers.js) and clips.
// This file knows nobody. registerKit in boss.js, registerWeaponOf in scout.js and loadWeapons in sim.js mark their moves with it, the
// rules read
// the
// marks, and test/types.test.mjs checks every attack of everybody.
//
// red: true: always flashes red, so neither a block nor a parry helps. false: never does. Without it each attack says so itself.
// yellow: true: always flashes yellow: it goes through a block, but a parry stops it. Asked for by Clarence, 30 Dec 2026: "make charged
// attacks flash yellow, these can be parried but not blocked".
//   "charged attacks refer to regular attacks that are held for longer": the type charged. A blow that is only heavy is no charged attack,
//   and a block stops it.
// Whoever is big and throws his whole body at somebody, such as the Bullhorn with his ram, flashes red whatever the type says: only a dodge
// helps. Asked for by Clarence, 30 Dec 2026. The kit names these attacks in body.
//   Where a weapon or a hand does the hitting it is no such attack, also when he runs up to it.
// long: it flashes red for as long as it can still hit, not just before the first moment.
// hurts: true: it costs health. false: it never does by itself.
// winds: at least so many seconds pass from its start to the moment it can hit, so that there is time to see it coming. For enemies:
// players can be quicker.
// leads: a move of this other type has to follow. after: it only ever follows a move of that type.
// How every yellow attack warns. Clarence, 31 Dec 2026: at least two flashes, begun sooner, and a slight glow. from: how long before the
// hit each flash begins; the last one is over just when a parry is due. The weapon glows from the first flash until the blow lands,
// as strongly as glow in between. An attack too quick for all that shows the same in less time, never fewer flashes. Every yellow attack
// goes by this, whoever has it.
export const YELLOW_FLASH = { color: '#ffc800', from: [0.66, 0.32], rise: 0.05, hold: 0.12, time: 0.24, glow: 0.55 };
export const ATTACK_TYPES = {
  combo: { says: 'a blow of a combo', red: false, hurts: true, winds: 0.15 },
  charged: {
    says: 'a charged attack: a regular one that is held for longer',
    red: false,
    yellow: true,
    hurts: true,
    winds: YELLOW_FLASH.from[0] + 0.15,
  }, // time for both flashes
  heavy: { says: 'a heavy blow', red: false, hurts: true, winds: 0.5 },
  jump: { says: 'a jump attack: he leaps and comes down on somebody', hurts: true, winds: 0.75 },
  charge: { says: 'a charge: he runs or dashes at somebody', hurts: true, winds: 0.7 },
  whirl: { says: 'he spins and hits all round', hurts: true, winds: 0.8 },
  shot: { says: 'something thrown, shot or sent out', hurts: true, winds: 0.35 },
  area: { says: 'it strikes a piece of the ground, wherever his weapon is', red: true, hurts: true, winds: 0.75 },
  shockwave: { says: 'a ring that runs outwards from him', red: true, hurts: true },
  grab: { says: 'a grab: whoever it catches is held', red: true, long: true, hurts: false, winds: 0.7, leads: 'hold' },
  hold: { says: 'what he does to somebody in his hands', hurts: true, after: 'grab' },
  skid: { says: 'the end of a charge: he slides to a stop', after: 'charge' },
  teleport: { says: 'he vanishes and is somewhere else', red: false, hurts: false },
  step: { says: 'he moves and hurts nobody: a leap back or a dash', red: false, hurts: false },
  ward: { says: 'he holds his weapon in the way of a blow, see boss-blocking.js', red: false, hurts: false },
  critical: { says: 'the sure strike against somebody on their knees or from behind', red: false, hurts: true },
};

// Every attack in the game that flashes red, by name, as they arrive. The rules go by the mark on the attack itself, not by this list: two
// enemies can have attacks of the same name.
export const UNPARRYABLE_MOVES = [];
// m.long: it flashes for as long as it can still hit, as a type with long does.
// Marks a move, m, as an attack of this type. red: it flashes red, for a type that leaves that open. body: he hits with his whole body.
// Gives back the move.
export function markAttackType(move, id, type, { red = false, body = false } = {}) {
  const attackType = ATTACK_TYPES[type];
  if (!attackType) throw new Error(`${id}: there is no type of attack called ${type}`);
  if (red && attackType.red === false) throw new Error(`${id}: ${attackType.says} never flashes red`);
  move.kind = type;
  move.body = body;
  move.red = body || (attackType.red ?? red);
  move.yellow = !body && !!attackType.yellow;
  move.catches = !!(attackType.long || move.long);
  if (move.red && !UNPARRYABLE_MOVES.includes(id)) UNPARRYABLE_MOVES.push(id);
  return move;
}

// A blow with a weapon hits where the weapon is seen and nowhere else (the plan "Fair hits for every attack", Clarence, 31 Dec 2026).
// front, near and ring hit where nothing need be seen, so only shocks on the ground,
// attacks with the whole body and grabs may carry them. These blows carried a narrow front strip before this check came and still do; they
// are Clarence's to judge. Take one out when it loses its strip; none is ever added.
export const FLOOR_STRIPS = {
  shogun: 'still level lunge dashcut gale iai1 press sidecut needle flow scissor twinrush twingale',
  scoutmaster: 'slam',
  wizard: 'crook',
  grandwizard: 'scepter',
  archer: 'bowswipe bowreturn',
  sumo: 'palm palm2 palm3',
};

const UNSEEN = ['area', 'shockwave', 'grab', 'hold', 'shot', 'step', 'ward', 'teleport', 'skid'];
// who: the kit's id; move: its name; type: of the attack; m: the move as its moves file has it.
export function checkZoneIsVisible(who, move, type, moveData, { red = false, body = false } = {}) {
  if (UNSEEN.includes(type) || body || (red && moveData.slam) || FLOOR_STRIPS[who]?.split(' ').includes(move)) return;
  for (const hit of moveData.hits)
    for (const zone of ['front', 'near', 'ring'])
      if (hit[zone] && !['body', 'none'].includes(hit.by))
        throw new Error(`${who} ${move}: a blow with a weapon may not carry ${zone}, it hits where nothing is seen`);
}

// The types of somebody's moves, written as { combo:'swat swat2', grab:'seize' }, turned round: { swat:'combo', ... }.
export const typesByMove = types => {
  const typeOfMove = {};
  for (const [type, list] of Object.entries(types))
    for (const moveName of list.split(' ')) {
      if (typeOfMove[moveName]) throw new Error(`${moveName} is of two types: ${typeOfMove[moveName]} and ${type}`);
      typeOfMove[moveName] = type;
    }
  return typeOfMove;
};
