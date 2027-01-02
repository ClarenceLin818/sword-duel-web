// What the enemies of the levels see and hear, and what they do about it: searching, following a friend, choosing among several players and
// giving up. level-rules.js plays by it, and sight.js shows it in God mode. Lengths in metres, times in seconds.
export const SENSES = {
  // Asked for by Clarence: a mob notices the player only by seeing them himself, in a cone in front of him that is 10 metres long, and
  // tells nobody. All who noticed may attack at once.
  sees: 10,
  high: 5,
  cone: (55 * Math.PI) / 180, // how far he sees, how much higher or lower the player may be, and how far to each side of where he faces
  // His eyes over the ground, for somebody of the player's size, and what he has to see of the player: one of these places, [to the side,
  // up]. The land, the cave and every object can be in the way, also asked for by Clarence.
  eyes: 1.6,
  seen: [
    [0, 1.6],
    [-0.25, 1.1],
    [0.25, 1.1],
    [0, 0.45],
  ],
  // Crouching and footsteps, both asked for by Clarence: whoever crouches is slower and makes no sound, and a mob hears any other footsteps
  // close by, also behind him. But he takes a moment before he turns round, a short one, and jumps a little when he is startled: both asked
  // for by Clarence too.
  // button: the number for the map that means the button. pace: how fast a crouching player walks, as a share of running. wait: how long a
  // press is remembered. seen: as above, but of somebody who crouches.
  low: {
    button: 7,
    pace: 0.4,
    wait: 0.4,
    seen: [
      [0, 1.15],
      [-0.25, 0.8],
      [0.25, 0.8],
      [0, 0.4],
    ],
  },
  // near: from how far a mob hears footsteps, in metres. from: anything slower than this makes none, in metres a second. wait: seconds
  // until he turns. turn: how fast he does, in radians a second. looks: how long he then looks that way before he forgets about it.
  ears: { near: 5, from: 0.6, wait: 0.4, turn: 5, looks: 1.5 },
  // seconds between seeing a player and going after them, asked for by Clarence. Whoever is on his guard already, or is hit, goes at once
  startle: 0.4,
  // the little jump of a mob who sees or hears a player, or sees an ally who fell or is after one, in metres and seconds. Only to be seen:
  // the rules don't know of it
  hop: { high: 0.22, lasts: 0.3 },
  // A dead ally, asked for by Clarence: a mob who sees one, with the same eyes as he sees a player, goes to the body, looks at it and then
  // searches the ground round it. He tells nobody, and each body alarms him once.
  // every: he looks out for bodies once in so many steps. fallen: for how many seconds somebody has to be down. lies: what he has to see of
  // the body, as in seen. starts: seconds until he sets off. walk, seek: how fast he goes there, and while he searches.
  // near: how far from the body he stops, besides the width of his own. looks: how long he looks at it. places, from, to: how many places
  // he then searches, and how far from the body they are. scans, turn: how long he looks round at each, and how far to either side.
  // stuck: after so many seconds without getting any nearer he looks for a way round, with one bend, and if there is none he makes do with
  // where he is.
  alarm: {
    every: 6,
    fallen: 0.8,
    lies: [
      [0, 0.35],
      [-0.4, 0.3],
      [0.4, 0.3],
    ],
    starts: 0.4,
    walk: 2.6,
    seek: 1.9,
    near: 1,
    looks: 2.2,
    places: 3,
    from: 3,
    to: 8,
    scans: 2,
    turn: 1.1,
    stuck: 1.5,
  },
  // An ally who is after a player, asked for by Clarence: a mob who sees him, again with the same eyes, is startled and looks at him, and
  // walks after him slowly only once he is far away, to find out why. The player he still has to see himself, and only whoever is after a
  // player startles others.
  // from: how far away the ally has to be before he sets off, asked for by Clarence. until: how near he comes then. pace: how fast he
  // walks. When the ally is no longer after anybody, he searches where he last was, as at a body.
  // takes: seconds until it dawns on somebody who suspected nothing, from and to, drawn anew each time so that a group doesn't jump all at
  // once. Asked for by Clarence.
  follow: { from: 8, until: 7, pace: 1.45, takes: [0.6, 1] },
  leash: 25, // how far the player gets from a mob's place before he gives up
  // Whom a mob who fights with buttons goes for among several players, asked for by Clarence after play testers found the mobs too easy to
  // steer: he weighs everyone he knows of and goes for whoever counts most. See weigh.
  // near: what being right beside him counts, falling to nothing at the end of his sight. hurt: what it counts to have taken all his health
  // off him lately, and cools: what is left of that after each step, about a third after 8 seconds. parry: what a parry against him adds to
  // it.
  // stays: what the one he is after already has ahead, and bores: over so many seconds after the hold that fades to nothing, so that nobody
  // keeps him for ever by blocking while a friend stands by. open, reach: what it counts when somebody within reach drinks, is staggered or
  // attacks somebody else with their back to him. crowd: what each other mob who is after the same player takes off. luck: the most that
  // chance adds.
  // every: seconds between two looks while he is free; he also looks as soon as a string of attacks is over. first, hold: for how long he
  // stays with whoever he noticed, and with whoever he turned to.
  // twice: a second blow within so many seconds turns him at once, as does a critical strike or breaking his posture. One blow alone
  // doesn't any more, and none that he blocks or parries counts. sworn: for so long after that nobody else can turn him the same way, so
  // that two players can't make him turn back and forth. feels: he knows of anybody this near whom nothing hides, also behind him.
  // A kind's taste changes this: far (he likes the furthest instead of the nearest), hurt, stays and luck (times as much), hold (seconds).
  threat: {
    near: 1,
    hurt: 1.5,
    cools: 0.999,
    parry: 0.2,
    stays: 0.35,
    open: 1.2,
    reach: 3.5,
    crowd: 0.4,
    luck: 0.4,
    every: 0.5,
    first: 1,
    hold: 4,
    twice: 2,
    sworn: 2.5,
    bores: 10,
    feels: 5,
  },
  // Giving up, asked for by Clarence: he keeps his eyes on the player and backs away slowly towards his place, until something comes
  // between them or they are far metres apart. pace: how fast, in metres a second.
  parts: { far: 30, pace: 1.1 },
};
