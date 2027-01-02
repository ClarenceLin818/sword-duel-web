// What has been loaded so far, by name. Most of the game's content is only fetched when a fight needs it (see catalog.js), and every file
// adds itself here when it arrives. Whoever looks something up here must have waited for it first: fetchScripts() in catalog.js.
// This file knows nobody, so that everybody can use it. It holds no state of a fight.

// ENEMY_ROLES: the rules of everybody one can fight, by the name that the levels' lists of places use (<level>-places.js). Whoever is here
// can be
// put into any level by writing where he stands, if the level's rules import his file.
// name: what the screen calls him. Sim: the class with his rules. bot: how he fights, if he does it with buttons. kit: his moves, if they
// are his own like a boss's. Duel: the class for a fight against him alone, if it is another one.
// wide: his body's radius, if it isn't a player's. tall: how many times a player's size he is, for where his eyes are. mini: a mini-boss,
// whose name and health stand on the screen like a boss's while he is after somebody near.
// throws: he can reach somebody whom his blows can't, because one of the two stands on a ledge. turns: how fast he can turn at most while
// he isn't fighting, in radians a second. taste: whom he goes for among several players, see LEVEL_ENGINE_RULES.threat in level-rules.js.
// What waits a while once he has noticed somebody is in his kit, see startAttackTimers in boss.js.
export const ENEMY_ROLES = {},
  registerEnemy = (id, line) => {
    ENEMY_ROLES[id] = line;
  };
// KITS_BY_WEAPON: everything the rules need to know about each boss, by the name of his weapon. What is in a kit: see registerKit in
// boss.js, which puts
// it here.
export const KITS_BY_WEAPON = {};
// The start of the line for a boss: everything from his numbers.
export const bossEntry = (kit, Sim, more) => ({ name: kit.spec.name, Sim, kit, wide: kit.spec.radius, ...more });

// LEVEL_RULES: the rules of the levels. Sim: the class of the game there; each game knows its level's id as road. seat: which fighter
// player k
// is.
export const LEVEL_RULES = {},
  registerLevel = (id, road) => {
    LEVEL_RULES[id] = road;
    road.Sim.prototype.road = id;
  };

// LEVEL_WORLDS: how a level is drawn, as a function of its arenas' models (by name) and the toon light. BARRIER_LINES: its invisible
// barriers, made by
// tools/barriers.mjs. SOUND_PLANS: what it sounds like, see level-sound.js. LAND_FORGETTERS: gives back the memory of its land, which is
// worked out again
// if somebody needs it.
export const LEVEL_WORLDS = {},
  BARRIER_LINES = {},
  SOUND_PLANS = {},
  LAND_FORGETTERS = {};

// ENEMY_LOOKS: what fighters of a player's size can wear: one of the two figures, in its own colours or others, or a body of their own.
// sim.look(i) says which one fighter i wears.
// 0 to 3 are the players in the order they joined; 4 and 5 are more warm ones, 6 and 7 more cool ones, for the two sides of a team fight.
// The others go by name and come with <id>-look.js.
// body: parts, paint, head, held (the weapon's model by its name), wood (the weapon's colours), moods (faces of his own). pair: his weapon
// is in both hands, or what the left hand holds. top: how far over the head his bar is. reds: a part of the body that flashes red along
// with the weapon. flag: a standard that waves on his back, see waveAt in view.js. draws: so many seconds before a round starts he draws
// his
// sword.
export const ENEMY_LOOKS = Object.assign({}, [
  { team: 'Rooster', colour: '#d8412f', glow: '#ff6a4d' },
  { team: 'Heron', colour: '#1c9c98', glow: '#35d6cf' },
  { team: 'Rooster', colour: '#e8b923', glow: '#ffd84a', coat: { main: 'E8B923', deep: '8A5A12', mantle: 'FFF0A8' } },
  { team: 'Heron', colour: '#7a4fc0', glow: '#b48cff', coat: { main: '7A4FC0', deep: '43297A', mantle: 'C9B0F2' } },
  { team: 'Rooster', colour: '#f08a2c', glow: '#ffb35c', coat: { main: 'F08A2C', deep: '8F4310', mantle: 'FFD9A0' } },
  { team: 'Rooster', colour: '#e0559a', glow: '#ff8cc4', coat: { main: 'E0559A', deep: '7E2355', mantle: 'FFC4DF' } },
  { team: 'Heron', colour: '#3a78d8', glow: '#74a8ff', coat: { main: '3A78D8', deep: '1F3F80', mantle: 'B5D2FF' } },
  { team: 'Heron', colour: '#58a846', glow: '#8fe07a', coat: { main: '58A846', deep: '2C5E27', mantle: 'C9EDB5' } },
]);

export const registerLook = (id, look) => {
  ENEMY_LOOKS[id] = look;
};

// LARGE_ENEMY_LOOKS: how everybody with a body of his own is drawn, by the name of his weapon. What is in a look: boss-view.js.
export const LARGE_ENEMY_LOOKS = {},
  registerLargeLook = (arms, look) => {
    LARGE_ENEMY_LOOKS[arms] = look;
  };
// GRAB_VIEWS: how a player is drawn in the hands of somebody, by the name of his weapon. Whoever grabs somebody needs one.
// pose({ clip, walk, g, t, time }): how the player hangs there: g is who holds, t for how long, time the view's clock. id: a name for the
// part of the hold, if there is more than one. lift(g, t): how high, in metres. isValidEffectState(g, t): instead of that, how the whole
// body is thrown
// about: { high, tip, aside }.
// hurts: from when on it shows in the player's face, in seconds, or a function of g. face(f, g): or all faces. canStepOff(t): he is thrown
// over a
// shoulder, and the camera comes round this far, in radians.
export const GRAB_VIEWS = {};
