// Where everybody and everything stands in Orc Canyon. This is the file to change when somebody or something is added, moved or taken away; the shape of the land is in canyon-map.js, and what the scenery looks like in canyon-world.js.
// kind: an id from the cards, js/catalog.js. at: his place. face: the place he looks at. patrol: he walks to and fro between these two. The boss comes last. Places are [x, z] in metres.
// holds: what is in a chest: 'spin' (the spin attack), 'gun' (the shotgun), 'pot' (a fourth healing pot) or 'souls' (as many as purse says). size: wide, deep, high, in metres. A level can have one or two chests, a lever and gates; the rules for them are in js/island.js.
// After changing something that stands in the way run the level's tool (tools/canyon-objects.mjs) and tools/barriers.mjs.
export const SPAWN={ at:[6,0] };
export const FIRES=[{ at:[70,6], name:'Skinners’ fire' },{ at:[172,0], name:'War camp' }];
export const CANNON={ at:[214,0], r:5 }, BOSS={ at:[266,0], r:21, up:22 };
export const CHEST={ holds:'pot', at:[124.6,-34.6], face:[118,-28], r:.55, size:[1.25,.78,.86] }, CHEST2={ holds:'souls', purse:30, at:[185.6,-22.4], face:[181,-17], r:.45, size:[.9,.6,.62] };
// The portal to the next map in a Run, once the boss is beaten. In his pit, across from where one lands. looks: which way it faces, in degrees.
export const PORTAL={ at:[274.5,0], looks:-90 };
export const PLATFORM={ x:[179,183], z:[-6,-2], up:2.5, ramp:-11.5 }; // the ramp goes up from z -11.5 to -6
export const MOBS=[
  { kind:'orcclub', at:[26,-7], patrol:[[26,-7],[26,7]] },
  { kind:'orcaxe', at:[40.5,-15], face:[43.5,-15] }, { kind:'orcclub', at:[43.5,-15], face:[40.5,-15] },
  { kind:'orcclub', at:[67,4.5], face:[70,6] }, { kind:'orcaxe', at:[67,7.5], face:[70,6] }, { kind:'orcclub', at:[78,6], face:[70,6] },
  { kind:'troll', at:[100,-7], face:[90,0] },
  { kind:'troll', at:[121,-33], face:[110.5,-20.5] }, { kind:'troll', at:[126,-30], face:[110.5,-20.5] },
  { kind:'bullhorn', at:[125,4], patrol:[[125,4],[139,4]] },
  { kind:'orcaxe', at:[169,0], face:[172,0] }, { kind:'orcclub', at:[173.5,2.6], face:[172,0] }, { kind:'orcaxe', at:[173.5,-2.6], face:[172,0] },
  { kind:'troll', at:[181,-4], face:[172,0] },
  { kind:'bullhorn', at:[200,-5], patrol:[[200,-5],[210,3]] },
  { kind:'orcclub', at:[203,7], face:[206,7] }, { kind:'orcaxe', at:[206,7], face:[203,7] },
  { kind:'chop', at:[266,0], face:[250,0] } ];

// ---------- the shortcut ----------
// Barred until someone pulls the lever at the top. size: of each gate, along the way, across it and up. dir: which way the ravine goes through the gate.
export const GATES=[{ at:[80.3,13.4], dir:[.34,.94] },{ at:[162.2,13.6], dir:[.62,-.78] }], GATE=[.55,4.8,3.9], LEVER={ at:[168.2,10.6] };
