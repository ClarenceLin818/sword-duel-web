// Every number that decides how hard an enemy is, side by side: this is the one file to open for a balance pass. Nothing but numbers, so
// that an engine can take it over as it stands.
// After a change run: npm run roster (prints the same as a table) and npm run balance (scripted fights against everybody). The players'
// weapons are in weapons.js, their health and the parry in FIGHT_RULES in sim.js, the prices of the level-ups in souls-levels.js.
//
// How much health and posture an enemy has, and how many Souls he gives, follows from what TYPE of enemy he is and from the CHEST_TIERS of
// the map
// he stands on, asked for by Clarence (29 Dec 2026). Those two tables come first.
// health, posture: what he has. A player has 100 of each. size: the same for a boss, as [health, posture] against one, two, three and four
// players.
// parried: the posture he loses when an attack of his is parried.
// basic: for a mob, what every basic hit of a player takes from him, whatever the weapon. dent: the most posture such a hit takes.
// type: which row of ENEMY_TYPES he belongs to. home: the tier his numbers are for outside a map, in practice and in Fight the Boss, where
// nobody
// has upgrades: 0 for the Scouts, 1 for all others. A map asks enemyNumbers() for the numbers of its own tier.
// damage, cost: for those built like the Scout, the damage of each blow of the combo, and the posture it takes (twice that from whoever
// blocks). charge, grab: the same for those two.
// blows: for those built like a boss, [damage, posture] of every attack. drum_2 is a later hit of drum that does something else, and with
// one number its posture is the first hit's.
// pause: how long he rests between two strings of attacks, at least and at most, in seconds, before and after his second phase. first: the
// same before his very first.
// wards: how often a boss blocks or parries a blow, see boss-blocking.js.
// waits: seconds from one attack that waits on this to the next, before and after his second phase or always. firsts: none of them sooner
// than this in a fight. The enemy's own file says which attack each name is for.
// pace: how much faster or slower than others he swings his weapon, see weaponSpeedOf in weapon-classes.js. 1 if not given.
// CHARGED_POSTURE_FACTOR: a charged attack costs at least this many times the posture of the hardest basic blow of whoever does it.
// Clarence, 30 Dec 2026:
// "charged attacks should do more posture damage than basic attacks". How much more is ours.
export const CHARGED_POSTURE_FACTOR = 1.5;
const HIT = 8,
  HEAVY = 29 / 3,
  PARRY = 40,
  // HIT: what a basic hit of a player without upgrades takes from a mob, whatever the weapon. HEAVY: from a boss, the average of the
  // sword's three (9, 8 and 12). PARRY: the posture a parry costs a mob. SLACK: his bar is that much smaller than so many parries, because
  // it empties while nobody strikes, and he still has to break by the last one two seconds later
  SLACK = 20;

// ---------- the types of enemies ----------
// hits: how many basic hits of a player without upgrades beat him on a map of tier 0, 1, 2 and 3. souls: what everyone who helped gets for
// him there. parries: how many break his posture, on every tier the same, so that a parry stays as strong to the end (Clarence).
// From tier 1 on, health and Souls grow by one and a half per tier. Tier 0 is Scout Island, the tutorial, and has its own, easier numbers.
// 0: no enemy of this type there yet.
export const ENEMY_TYPES = {
  weak: { hits: [0, 3, 4, 5], parries: 1, souls: [0, 5, 8, 12] }, // the Peasant: weaker than the Samurai, asked for by Clarence
  basic: { hits: [3, 4, 6, 9], parries: 1, souls: [5, 10, 15, 22] }, // melee
  // less health than those who come close, asked for by Clarence (30 Dec 2026)
  ranged: { hits: [0, 3, 5, 7], parries: 1, souls: [0, 10, 15, 22] },
  inter: { hits: [6, 8, 12, 18], parries: 2, souls: [10, 20, 30, 45] }, // intermediary melee
  tank: { hits: [0, 10, 15, 23], parries: 3, souls: [0, 30, 45, 68] },
  mini: { hits: [15, 20, 30, 45], parries: 4, souls: [50, 75, 110, 170] },
  boss: { hits: [40, 50, 75, 112], parries: 6, souls: [200, 300, 450, 675] },
};

// How much harder every blow of an enemy is on a map of each tier, asked for by Clarence: 1.3 times as hard per tier. Tiers 0 and 1 have
// the numbers below as they stand.
export const TIER_FACTORS = { damage: [1, 1, 1.3, 1.69] };
// How much stronger every enemy is against two, three and four players, asked for by Clarence (29 Dec 2026): so many times the health, and
// every blow 1.25 times as hard for each further player. It goes by how many are in the game, not by how many still stand. Poison takes the
// same share of a player's health as always.
// parries: how many more it takes to break a boss or a mini-boss for each further player, asked for by Clarence. Mobs break from as many as
// ever.
export const EXTRA_PLAYER_FACTORS = { health: [1, 2, 3, 4], damage: 1.25, parries: 1 };
export const damageFactorFor = players => EXTRA_PLAYER_FACTORS.damage ** (players - 1);

// The health for so many hits.
const mobHealth = hits => hits * HIT,
  // a mob's and a boss's. 2 less, or some of them would need one hit more, because the sword's hits aren't equal
  bossHealth = hits => Math.floor(hits * HEAVY) - 2;
// The most posture one basic hit may take, so that hits alone never fill the bar of a mob before they beat him: his parries stay the way to
// break him. One he blocks takes twice that, and whoever takes more than one parry doesn't break from two of those either.
const mostDent = (hits, posture) =>
  Math.min(19, Math.max(1, Math.floor((posture - 1) / (hits - 1))), posture > PARRY ? Math.floor((posture - 1) / 4) : 19);
// The posture of a boss or a mini-boss against one, two, three and four players.
const posturesFor = (parries, slack = 0) =>
  EXTRA_PLAYER_FACTORS.health.map((_, index) => (parries + index * EXTRA_PLAYER_FACTORS.parries) * PARRY - slack);
// A mob of this type. more: what is different about him.
const makeMob = (type, home, more = {}) => {
  const typeInfo = ENEMY_TYPES[type],
    parries = more.parries || typeInfo.parries,
    posture = parries * PARRY - (parries > 1 ? SLACK : 0);
  return {
    type,
    home,
    health: mobHealth(typeInfo.hits[home]),
    posture,
    parried: PARRY,
    basic: HIT,
    dent: mostDent(typeInfo.hits[home], posture),
    ...(type === 'mini' && { brims: posturesFor(parries, SLACK) }),
  };
};

// A boss, or a mini-boss who is one in Fight the Boss too.
const makeBoss = (type, home, { parries = ENEMY_TYPES[type].parries, parried = 42 } = {}) => ({
  type,
  home,
  parried,
  brims: posturesFor(parries),
  size: EXTRA_PLAYER_FACTORS.health.map((healthFactor, index) => [
    bossHealth(ENEMY_TYPES[type].hits[home]) * healthFactor,
    posturesFor(parries)[index],
  ]),
});

// What enemy id has on a map of this tier against so many players. health, dent: his numbers times that, or in its place. damage: how many
// times
// as hard he hits.
export function enemyNumbers(id, tier, players = 1) {
  const numbers = ENEMY_NUMBERS[id],
    typeInfo = ENEMY_TYPES[numbers.type],
    hits = (typeInfo.hits[tier] || typeInfo.hits[numbers.home]) * EXTRA_PLAYER_FACTORS.health[players - 1];
  return {
    health: numbers.basic ? mobHealth(hits) / numbers.health : hits / typeInfo.hits[numbers.home],
    dent: numbers.basic ? mostDent(hits, numbers.posture) : undefined,
    damage: TIER_FACTORS.damage[tier] * damageFactorFor(players),
    souls: typeInfo.souls[tier] || typeInfo.souls[numbers.home],
  };
}

const scout = { ...makeMob('basic', 0), damage: [8, 8, 12], cost: [10, 10, 12] };

// The Club's, and the Hoe's in stronger hands than the Peasant's: medium. A blow with a stick hurts least (scout), one with a log, a hammer
// or Big Toast's marshmallows most: 16, in their lists below. Sorted by Clarence, 31 Dec 2026.
const medium = { damage: [11, 11, 16], cost: [13, 13, 16] };

export const ENEMY_NUMBERS = {
  // ---------- mobs built like the Scout ----------
  scout, // a parry fills his posture bar, whatever it held; two blocked hits do too, but clean hits don't before the third
  depraved: { ...scout, pace: 1.4, damage: [6, 6, 6, 6, 12], cost: [6, 6, 6, 6, 10] },
  // blocking all five blows from an empty bar costs 88 of the player's 100 posture
  sergeant: { ...makeMob('inter', 0), damage: [6, 6, 6, 6, 12], cost: [8, 8, 8, 8, 12] },
  orcclub: { ...medium, ...makeMob('basic', 1) },
  orcaxe: { ...scout, ...makeMob('basic', 1) }, // with the axe the Scout's blows, asked for by Clarence
  knight: { ...scout, ...makeMob('basic', 1) }, // like the Orcs, asked for by Clarence
  // the hoe is heavy for him. It would do as much as the Club, but he must stay weaker than the Samurai in every way, asked for by Clarence
  peasant: { damage: [9, 9, 13], cost: [10, 10, 13], ...makeMob('weak', 1), pace: 0.8 },
  samurai: { ...makeMob('basic', 1, { parries: 2 }), damage: [10, 10, 14], cost: [11, 11, 14] }, // two parries, asked for by Clarence
  hatamoto: {
    ...makeMob('inter', 1),
    damage: [12, 12, 18],
    cost: [15, 15, 18],
    charge: { damage: 26, cost: 27 },
    grab: { damage: 28, wait: 6, first: 2.5 },
  },

  // ---------- mobs built like a boss ----------
  troll: {
    ...makeMob('ranged', 1),
    blows: { stab: [12, 15], sweep: [12, 15], plunge: [18, 18], javelin: [12, 12], heave: [24, 24], skip: [0, 0] },
    pause: [
      [0.45, 0.95],
      [0.45, 0.95],
    ],
    first: 0.5,
    waits: { nextLeapAt: 2.6, nextSpinAt: 9 },
    firsts: { nextSpinAt: 5, nextLeapAt: 1 },
  }, // nextSpinAt: the charged throw
  chieftain: {
    // a mini-boss: the Troll's blows, half as hard again, and what he alone has. In his frenzy his combo has five blows, the last three
    // reaper, gore2 and crash2, and he can throw three spears out of one leap (rain)
    ...makeBoss('mini', 1),
    blows: {
      gore: [16, 18],
      scythe: [16, 18],
      crash: [22, 22],
      fling1: [14, 14],
      fling2: [14, 14],
      fling3: [14, 14],
      leapback: [0, 0],
      skyfall: [30, 26],
      reaper: [16, 18],
      gore2: [16, 18],
      crash2: [22, 22],
      rain: [14, 14],
      warcry: [0, 0],
    },
    pause: [
      [0.35, 0.8],
      [0.35, 0.8],
    ],
    first: 0.6,
    waits: { nextLeapAt: 4.5, nextDiveAt: 8, nextCryAt: 5, nextRainAt: 9 },
    firsts: { nextSpinAt: 0, nextLeapAt: 1.5, nextDiveAt: 4, nextCryAt: 0, nextRainAt: 0 },
  },
  bullhorn: {
    ...makeMob('tank', 1), // twice an orc's damage
    blows: { reap: [16, 16], reap2: [16, 16], ram: [24, 24], timber: [36, 30] },
    pause: [
      [0.15, 0.5],
      [0.15, 0.5],
    ],
    first: 0.3,
    waits: { nextLeapAt: 5 },
    firsts: { nextSpinAt: 0, nextLeapAt: 2 },
  },
  wizard: {
    ...makeMob('ranged', 1), // one and a half times the Knight's damage
    blows: { bolt: [12, 12], crook: [12, 12], retreat: [0, 0] },
    pause: [
      [0.45, 1.0],
      [0.45, 1.0],
    ],
    first: 0.6,
    waits: { nextLeapAt: 2.3 },
    firsts: { nextSpinAt: 0, nextLeapAt: 1 },
  },
  grandwizard: {
    ...makeMob('mini', 1), // one and a half times the Wizard's damage. stream: every time it hurts, and it does so ten times
    blows: { zap: [18, 18], scepter: [18, 18], storm: [24, 18], stream: [6, 0], blink: [0, 0] },
    pause: [
      [0.35, 0.8],
      [0.35, 0.8],
    ],
    first: 0.6,
    waits: { nextLeapAt: 2, nextStormAt: 9, nextStreamAt: 11 },
    firsts: { nextSpinAt: 0, nextLeapAt: 1, nextStormAt: 4, nextStreamAt: 7 },
  },
  archer: {
    ...makeMob('ranged', 1),
    blows: { arrow: [10, 12], longdraw: [20, 24], bowswipe: [8, 12], bowreturn: [8, 12], hopback: [0, 0] },
    pause: [
      [0.35, 0.95],
      [0.35, 0.95],
    ],
    first: 0.6,
    waits: { nextLeapAt: 2.2, nextSpinAt: 8 },
    firsts: { nextLeapAt: 1, nextSpinAt: 4 },
  },
  mounted: {
    ...makeMob('tank', 1), // one and a half times the Knight's damage
    blows: { hew: [12, 12], cross: [12, 12], trample: [18, 18], ridedown: [27, 24] },
    pause: [
      [0.35, 0.85],
      [0.35, 0.85],
    ],
    first: 0.6,
    waits: { nextLeapAt: 5.5 },
    firsts: { nextSpinAt: 0, nextLeapAt: 3 },
  },
  sumo: {
    ...makeMob('tank', 1),
    blows: { palm: [10, 13], palm2: [10, 13], palm3: [16, 18], grab: [0, 0], hold: [8, 0], tackle: [24, 22], skid: [0, 0] },
    squeezes: [8, 9, 13], // of his hug, one after the other
    pause: [
      [0.2, 0.6],
      [0.2, 0.6],
    ],
    first: 0.5,
    waits: { nextLeapAt: 2.8, nextRushAt: 9 },
    firsts: { nextSpinAt: 0, nextLeapAt: 1.2, nextRushAt: 3 },
  },
  scoutmaster: {
    ...makeBoss('mini', 0, { parries: 3, parried: PARRY }), // a mini-boss
    blows: { swipe: [12, 15], swipe2: [12, 15], slam: [18, 24], grab: [0, 0], hold: [50, 0] },
    pause: [
      [0.1, 0.45],
      [0.1, 0.45],
    ],
    first: 0.4,
    waits: { nextLeapAt: 5 },
    firsts: { nextSpinAt: 0, nextLeapAt: 2 },
  },

  // ---------- bosses ----------
  toast: {
    ...makeBoss('boss', 0, { parries: 5 }),
    blows: {
      swat: [16, 16],
      swat2: [16, 16],
      smash: [22, 26],
      drum: [8, 7],
      drum_2: [14, 14],
      poke: [16, 16],
      clap: [18, 18],
      behind: [14, 14],
      flop: [26, 22],
      spin: [14, 11],
    },
    pause: [
      [1.0, 1.6],
      [0.45, 0.75],
    ],
    first: 1.2,
    waits: { nextSpinAt: [9, 6.3], nextLeapAt: [9, 9] },
    firsts: { nextSpinAt: 0, nextLeapAt: 3 },
  }, // longer since 31 Dec 2026: he steps back to hit with his marshmallows, and whoever has blocked needs the time to get to him
  bright: {
    ...makeBoss('boss', 1),
    pace: 1.15,
    blows: {
      swing: [16, 15],
      backswing: [16, 15],
      overhead: [26, 24],
      uppercut: [20, 18],
      butt: [9, 12],
      charge: [20, 20],
      behind: [16, 15],
      quake: [24, 22],
      whirl: [18, 14],
      light: [30, 24],
      spears: [16, 12],
      shaftup: [0, 0],
      shaftheld: [0, 0],
    },
    wards: { odds: 0.35, wait: 11, first: 5, parry: 0 }, // he only blocks
    pause: [
      [0.4, 0.8],
      [0.15, 0.35],
    ],
    first: 1.2,
    waits: { nextSpinAt: [9, 6.3], nextLeapAt: [9, 9] },
    firsts: { nextSpinAt: 0, nextLeapAt: 3 },
  }, // shorter rests than Big Toast's, because his blows take longer
  chop: {
    ...makeBoss('boss', 1), // more health and shorter rests than Big Toast's, asked for by Clarence
    blows: {
      chop: [16, 16],
      chop2: [16, 16],
      cleave: [28, 26],
      hook: [14, 18],
      charge: [18, 22],
      short: [9, 12],
      behind: [18, 16],
      behindL: [18, 16],
      rush: [22, 22],
      stomp: [30, 28],
      whirl: [20, 16],
      shoulder: [26, 26],
      halt: [26, 26],
      hurl: [14, 14],
    },
    pause: [
      [0.55, 1.05],
      [0.2, 0.45],
    ],
    first: 1.2,
    waits: { nextSpinAt: [9, 6.3], nextLeapAt: [7, 7] },
    firsts: { nextSpinAt: 0, nextLeapAt: 3 },
  },
  shogun: {
    ...makeBoss('boss', 1),
    blows: {
      kesa: [12, 13],
      rise: [11, 12],
      fall: [16, 17],
      still: [18, 30],
      level: [13, 14],
      lunge: [13, 13],
      dashcut: [16, 16],
      gale: [7, 9],
      gale_2: [10, 23],
      iai: [26, 30],
      seize: [0, 0],
      cast: [14, 0],
      cast_2: [14],
      cast_3: [12],
      cast_4: [16],
      press: [13, 14],
      press_2: [6, 18],
      sidecut: [12, 13],
      sidecut_2: [13],
      needle: [12, 12],
      needle_2: [6, 12],
      needle_3: [18, 20],
      flow: [9, 11],
      flow_2: [6],
      flow_3: [6],
      scissor: [19, 22],
      twinrush: [14, 15],
      twinrush_2: [8],
      lance: [15, 14],
      tides: [9, 10],
      bladeup: [0, 0],
      bladeheld: [0, 0],
      bladeturn: [0, 0],
    },
    wards: { odds: 0.35, wait: 10, first: 5, parry: 0.15, lock: 0.45 }, // both, only in his first phase, and a parry is rare
    pause: [
      [0.8, 1.4],
      [0.35, 0.7],
    ],
    first: 0.9,
    waits: { nextSpinAt: [13, 13 * 0.7], nextLeapAt: [8, 8], nextGrabAt: [18, 14], nextLanceAt: [6, 6 * 0.8], nextWavesAt: [11, 11 * 0.8] },
    firsts: { nextSpinAt: 0, nextLeapAt: 3, nextGrabAt: 5, nextLanceAt: 0, nextWavesAt: 0 },
  },
  witch: {
    ...makeBoss('mini', 1),
    thrown: 10, // thrown: the posture she loses when it is only a knife that is parried
    blows: {
      knives: [8, 12],
      knives2: [8, 12],
      potion: [6, 10],
      cut: [9, 14],
      bite: [0, 0],
      flit: [0, 0],
      feed: [10, 0],
      claw1: [12, 14],
      claw2: [12, 14],
      claw3: [16, 18],
      skitter: [0, 0],
      sprint: [0, 0],
      pounce: [0, 0],
      maul: [7, 0],
      sleeveup: [0, 0],
      sleeveturn: [0, 0],
    }, // feed, maul: every bite and every slash
    wards: { odds: 0.15, wait: 25, first: 8, parry: 1, lock: 0.45 }, // she only parries, only in her first phase, and rarely
    pause: [
      [0.95, 1.55],
      [0.45, 0.9],
    ],
    first: 1.0,
    waits: { nextLeapAt: [6.5, 5.0], nextSpinAt: [4.6, 3.6], nextFlitAt: [4.5, 3.0] },
    firsts: { nextLeapAt: 5, nextSpinAt: 1.5, nextFlitAt: 1.5 },
  },
};

// The attacks of one enemy, for the file his moves are drawn in: { swat:{ damage, posture }, ... }
export const attackNumbersOf = id =>
  Object.fromEntries(
    Object.entries(ENEMY_NUMBERS[id].blows).map(([name, [damage, posture]]) => [
      name,
      posture === undefined ? { damage } : { damage, posture },
    ]),
  );

// How far a small enemy goes when he steps aside from a jump attack, in metres. His only dash.
export const SIDESTEP_DISTANCE = 1.6;

// What the shockwave takes that every boss sends out at half health.
export const SHOCK = { damage: 20, posture: 20 };
