// Where everybody and everything stands on the Road to the Shogun. This is the file to change when somebody or something is added, moved or
// taken away; the shape of the land is in castle-map.js, and what the scenery looks like in castle-world.js.
// kind: an id from the cards, js/definitions/catalog.js. at: his place. face: the place he looks at. patrol: he walks to and fro between
// these two. The boss comes last. Places are [x, z] in metres.
// tier: of a chest: 1 on the way, 2 behind the boss. What is in it is drawn for every game, see js/rules/chests.js. size: wide, deep, high,
// in metres. A level can have one or two chests, a lever and gates; the rules for them are in js/engines/level-rules.js.
// After changing something that stands in the way run the level's tool (tools/castle-objects.mjs) and tools/barriers.mjs.
export const SPAWN = { at: [6, 0] };
export const FIRES = [
  { at: [52, 3], name: 'Village' },
  { at: [206, 0], name: 'Castle court' },
];
export const BOSS = { at: [289, 0], r: 14, up: 23 };
export const RING = { at: [150, 0], r: 5.2, up: 0.32 }; // the sumo ring
// the witch's hut; its door looks south
export const HUT = { at: [111, -104], half: [6.6, 4.6], floor: 26.25, wall: 0.4, door: 1.5, high: 3.3 };
// The portal at the end of a Run, once the Shogun is beaten, at the back of his arena. looks: which way it faces, in degrees.
export const PORTAL = { at: [298.5, 0], looks: -90 };
export const CHESTS = [
  { tier: 1, at: [111, -107], face: [111, -100], r: 0.55, size: [1.25, 0.78, 0.86] },
  { tier: 1, at: [196.5, 22], face: [204, 21], r: 0.45, size: [0.9, 0.6, 0.62] },
];
export const MOBS = [
  {
    kind: 'peasant',
    at: [31, -3.5],
    patrol: [
      [31, -3.5],
      [31, 6.5],
    ],
  },
  { kind: 'peasant', at: [25, 14.2], face: [25, 18] },
  { kind: 'peasant', at: [29.5, 13], face: [33, 13] },
  { kind: 'peasant', at: [50, 1], face: [52, 3] },
  { kind: 'peasant', at: [50.4, 5], face: [52, 3] },
  { kind: 'peasant', at: [54.6, 3.6], face: [52, 3] },
  { kind: 'samurai', at: [84, 0], face: [74, 0] },
  { kind: 'samurai', at: [113.5, -1.3], face: [116.5, -1.3] },
  { kind: 'samurai', at: [116.5, -1.3], face: [113.5, -1.3] },
  { kind: 'archer', at: [131.5, -7], face: [121, -1] },
  { kind: 'sumo', at: [150, 0], face: [140, 0] },
  { kind: 'witch', at: [111, -92], face: [108, -80] },
  { kind: 'hatamoto', at: [175.5, 13], face: [169, 5] },
  { kind: 'samurai', at: [204, -2.6], face: [206, 0] },
  { kind: 'samurai', at: [204, 2.6], face: [206, 0] },
  { kind: 'hatamoto', at: [209.4, 0], face: [206, 0] },
  { kind: 'archer', at: [218, -11], face: [207, -1] },
  {
    kind: 'sumo',
    at: [247, -7],
    patrol: [
      [247, -7],
      [247, 7],
    ],
  },
  { kind: 'samurai', at: [257, 9], face: [260, 9] },
  { kind: 'samurai', at: [260, 9], face: [257, 9] },
  { kind: 'archer', at: [261.6, -10.6], face: [251, -2] },
  { kind: 'shogun', at: [293, 0], face: [280, 0] },
];

// ---------- the gates ----------
// GATE: the way behind the witch's hut, shut while she lives. DOOR: the great gate of the Shogun, pushed open by hand.
export const GATES = [{ at: [128.5, -89.5], dir: [0.93, 0.37], half: 3.2 }],
  GATE = [0.4, 6.4, 3];
export const DOOR = { x: 270.9, half: 3, long: 2.96, high: 5.8, thick: 0.42, strain: 1.4, push: 4.6, swing: 3, slip: 0.65, wide: 1.5 };
