// Where everybody and everything stands on Scout Island. This is the file to change when somebody or something is added, moved or taken
// away; the shape of the land is in isle-map.js, and what the scenery looks like in isle-world.js.
// kind: an id from the cards, js/definitions/catalog.js. at: his place. face: the place he looks at. patrol: he walks to and fro between
// these two. The boss comes last. Places are pixels of the drawn picture the island was made from, 2000 x 430; one is 0.15 m, x goes right
// and the second number down, see isle-map.js.
// tier: of a chest: 1 on the way, 2 behind the boss. What is in it is drawn for every game, see js/rules/chests.js. size: wide, deep, high,
// in metres. A level can have one or two chests, a lever and gates; the rules for them are in js/engines/level-rules.js.
// After changing something that stands in the way run the level's tool (tools/isle-objects.mjs) and tools/barriers.mjs.
export const SPAWN = { at: [40, 213], size: [66, 107] };
export const FIRES = [
  { at: [464, 291], name: 'First campfire' },
  { at: [945, 248], name: 'Second campfire' },
];
export const TREES = [
  { at: [251, 82], kind: 'palm' },
  { at: [471, 333], kind: 'palm' },
  { at: [1200, 106], kind: 'round' },
  { at: [1220, 317], kind: 'round' },
];
export const CANNON = { at: [1245, 199], r: 48 },
  BOSS = { at: [1739, 209], r: 127, up: 0.95, beach: 27 }; // beach: metres from the middle to the water, as on Ember Isle
// The chest with the spin attack, behind the Scoutmaster, and the place it faces. Asked for by Clarence.
export const CHESTS = [{ tier: 1, at: [882, 20], face: [856, 24], r: 0.55, size: [1.25, 0.78, 0.86] }]; // size: wide, deep, high, in metres
// face: a place in the picture that he looks at.
export const MOBS = [
  {
    kind: 'scout',
    at: [157, 159],
    patrol: [
      [157, 159],
      [157, 247],
    ],
  },
  { kind: 'scout', at: [269, 106], face: [265, 128] },
  { kind: 'scout', at: [265, 128], face: [269, 106] },
  ...[
    [443, 288],
    [477, 272],
    [479, 306],
  ].map(angle => ({ kind: 'scout', at: angle, face: FIRES[0].at })),
  ...[
    [955, 213],
    [914, 243],
    [936, 284],
  ].map(angle => ({ kind: 'scout', at: angle, face: FIRES[1].at })),
  { kind: 'sergeant', at: [977, 261], face: FIRES[1].at },
  { kind: 'depraved', at: [639, 74], face: [590, 150] },
  { kind: 'depraved', at: [669, 77], face: [580, 150] },
  { kind: 'scoutmaster', at: [856, 24], face: [694, 57] },
  { kind: 'toast', at: [1739, 209], face: [1600, 209] },
];
