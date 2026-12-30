// Where everybody and everything stands along Kingsbell Road. This is the file to change when somebody or something is added, moved or taken away; the shape of the land is in kingdom-map.js, and what the scenery looks like in kingdom-world.js.
// kind: an id from the cards, js/catalog.js. at: his place. face: the place he looks at. patrol: he walks to and fro between these two. The boss comes last. Places are [x, z] in metres. up: the storey of the Wizards' tower.
// tier: of a chest: 1 on the way, 2 behind the boss. What is in it is drawn for every game, see js/chests.js. size: wide, deep, high, in metres. A level can have one or two chests, a lever and gates; the rules for them are in js/island.js.
// After changing something that stands in the way run the level's tool (tools/kingdom-objects.mjs) and tools/barriers.mjs.
const D=Math.PI/180;

export const SPAWN={ at:[6,0] };
export const FIRES=[{ at:[76,-4], name:'Guard camp' },{ at:[205,0], name:'Barracks' }];
export const CANNON={ at:[253.6,0], r:5 }, BOSS={ at:[321,0], r:13.2, up:17 };
export const PLATFORM={ x:[212.5,216.5], z:[2,6], up:2.5, ramp:11.5 }; // the ramp goes up from z 11.5 to 6

// ---------- the Wizards' tower ----------
// The Wizards' tower: three round rooms above each other, and a balcony on the roof. The door faces the ledge.
// Storeys: 0 to 2 are the rooms, 3 the roof. From each a flight of stairs goes up along the wall. STAIRS: at how many degrees from the door each begins, seen from above; how far round it goes. A flight ends far from where the next begins, so one has to cross the room.
export const CAVE={ mid:[126,31], floor:12, wall:1.5, high:5.05, storey:5.5, top:28.5, r:14, door:{ a:Math.atan2(-10.2,-7.6), half:9.5*D, high:4.4 } };
export const STAIRS={ from:[150,345,180], arc:85, r:[9.95,12.5] }, LAST=3;
export const round=(deg, r) => { const a=CAVE.door.a+deg*D; return [CAVE.mid[0]+Math.cos(a)*r,CAVE.mid[1]+Math.sin(a)*r]; }; // a place in the tower: degrees from the door, metres from the middle
export const ROOF={ floor:28.5, r:12.9, home:round(85,5.5), chest:round(85,11), spots:[...[85,130,175,220,265,310,355,40].map(k => round(k,7.5))] };

// ---------- who stands where, and the chests ----------
// The large chest is on the tower's roof, the small one in the hidden garden.
export const CHESTS=[{ tier:1, at:ROOF.chest, face:[126,31], up:LAST, r:.55, size:[1.25,.78,.86] }, { tier:1, at:[220.6,24.4], face:[216,18], r:.45, size:[.9,.6,.62], pace:2 }]; // pace: this one has opened twice as fast since it exists, by mistake. Take it out if Clarence wants it like the others
// up: the storey of the tower.
const TOWER=[{ kind:'wizard', at:round(180,5.5), face:round(0,12), up:0 }, { kind:'knight', at:round(300,6.5), face:round(236,11), up:1 }, { kind:'wizard', at:round(20,5), face:round(236,11), up:1 }, { kind:'wizard', at:round(125,6), face:round(70,11), up:2 }, { kind:'wizard', at:round(205,6.5), face:round(180,11), up:2 }, { kind:'grandwizard', at:ROOF.home, face:round(265,11), up:LAST }];
export const MOBS=[
  { kind:'knight', at:[28,-7], patrol:[[28,-7],[28,7]] },
  { kind:'knight', at:[43.5,16], face:[46.5,16] }, { kind:'knight', at:[46.5,16], face:[43.5,16] },
  { kind:'knight', at:[73,-5.6], face:[76,-4] }, { kind:'knight', at:[73,-2.4], face:[76,-4] }, { kind:'knight', at:[84.2,-4], face:[76,-4] },
  { kind:'wizard', at:[106.6,6], face:[97,0] },
  ...TOWER,
  { kind:'mounted', at:[153,-3], patrol:[[139,-3],[167,-3]] },
  { kind:'knight', at:[202,0], face:[205,0] }, { kind:'knight', at:[206.5,2.6], face:[205,0] }, { kind:'knight', at:[206.5,-2.6], face:[205,0] },
  { kind:'wizard', at:[213.4,3.6], face:[205,0] },
  { kind:'mounted', at:[241,-2.7], patrol:[[235.5,-6.5],[245,0]] },
  { kind:'knight', at:[241.5,9], face:[244.5,9] }, { kind:'knight', at:[244.5,9], face:[241.5,9] },
  { kind:'bright', at:[321,0], face:[305,0] } ];

// ---------- the shortcut ----------
// Barred until someone pulls the lever at the top. size: of each gate, along the way, across it and up. dir: which way the lane goes through the gate.
export const GATES=[{ at:[92.1,-12.5], dir:[.346,-.938] },{ at:[190.4,-15.5], dir:[.767,.642] }], GATE=[.55,4.4,3.6], LEVER={ at:[199.6,-10.6] };
// The drawbridge back from the square, once Sir Brightmane is beaten, and its lever.
export const BRIDGE={ z:7, w:2.2, from:263, hinge:[275,19.4], top:22, time:5.2, mouth:256.3 }, LEVER2={ at:[282.2,8.8] };
