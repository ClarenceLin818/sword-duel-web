// Orc Canyon: which areas it is made of, where each one stands, who stands there, and the roads between them. This is the file to change when somebody or something is added, moved or taken away. What the areas are: area-kinds.js, and at the end of this file the two that only this map has. How it works: area.js.
// at: [x, z, height] of the middle, in metres. v: what differs from how the kind usually is, who: who stands on which spot, if not the usual one.
import { made } from '../../engines/areas/area.js';
import '../../engines/areas/area-kinds.js';
export const FAR=232; // past this x lies The Bonepit
export const AREAS=[
  { id:'ford', is:'opening', at:[6,0,1] },
  { id:'sentry', is:'crossing', at:[26,0,1.5] },
  { id:'totem', is:'shrine', at:[42,-15,2.5] },
  { id:'skinners', is:'camp', at:[70,6,6] },
  { id:'gullet', is:'gorge', at:[82,0,6] },
  { id:'goats', is:'ledge', at:[82,-5,6] },
  { id:'den', is:'lair', at:[118,-30,12], v:{ crew:1 }, who:{ 'before the chest':'chieftain' } },
  { id:'yard', is:'yard', at:[132,4,10] },
  { id:'switchback', is:'winding', at:[143.6,5,10] },
  { id:'warcamp', is:'warcamp', at:[172,0,17] },
  { id:'secret', is:'hideaway', at:[184.5,-21,17] },
  { id:'tusks', is:'stair', at:[184.6,0,17] },
  { id:'terrace', is:'launch', at:[205,0,21] },
  { id:'pit', is:'bonepit', at:[266,0,22] },
  { id:'endzone', is:'fortress', at:[266,0,22] } ];
// torches, pikes: how far along the road they stand, from 0 to 1.
export const ROADS=[
  { from:'ford.out', to:'sentry.in', via:[[15,0,1],[17.5,0,1.5]] },
  { from:'sentry.out', to:'skinners.in', via:[[34.5,0,1.5],[44,0,2.8],[56,0,5]], torches:[.08,.52,.96], pikes:[.8] },
  { from:'sentry.side', to:'totem.in', via:[[37,-10,2.5]], kind:'side', w:2.4 },
  { from:'skinners.out', to:'gullet.in', w:3.2 },
  { from:'gullet.ledge', to:'goats.in', kind:'ledge', w:1.25 },
  { from:'goats.stand', to:'gullet.stand', via:[[105,-8.5,12]], kind:'side', w:1.5 },
  { from:'goats.out', to:'gullet.over', kind:'ledge', w:1.25 },
  { from:'goats.side', to:'den.in', kind:'side', w:1.9 },
  { from:'gullet.out', to:'yard.in', torches:[.45] },
  { from:'yard.out', to:'switchback.in' },
  { from:'switchback.out', to:'warcamp.in' },
  { from:'warcamp.back', to:'secret.in', kind:'side', w:1.3 },
  { from:'warcamp.out', to:'tusks.in', w:4 },
  { from:'tusks.out', to:'terrace.in', w:4 } ];

// ---------- what only Orc Canyon has ----------
// Big Chop and his arena, which one is thrown into. It is drawn from data/arenas/orcpit/. Tall standards, a great totem and smoke show from far away where it is.
// The way back (Clarence, 31 Dec 2026: every map has one): the totem stands on the rim of the pit, and once Big Chop is beaten it falls across the gorge, on to the terrace with the catapult. TOTEM: the line it falls along and how thick it is; its back is flat, and that is what one walks on.
const TOTEM={ from:[-20.4,-6.2], to:[-50.4,-3.9], half:1.5, falls:[1.3,3.2] }, TALL=Math.hypot(TOTEM.to[0]-TOTEM.from[0],TOTEM.to[1]-TOTEM.from[1]);
made('bonepit',{ name:'The Bonepit', of:'canyon', free:{}, keeps:[['Big Chop is there',P => P.spots[0].kind==='chop']],
  build:() => ({ arena:{ at:[0,0], r:21, up:0, boss:'Big Chop', exit:[{ from:12, half:2.9 },{ back:true, from:9.5, z:-6.1, half:2.4 }] }, back:true, bridge:{ from:[...TOTEM.from,0], to:[...TOTEM.to,-1], w:1.05 }, ways:[{ kind:'main', w:1.7, p:[[-9.6,-5.6,0],[-20.2,-6.2,0]] }], spots:[{ id:'Big Chop', at:[0,0], face:[-16,0], kind:'chop' }], smoke:[[-4,-9,1.2],[6,10,1]],
    moves:t => [{ at:[0,-1,0], parts:() => { for (const [a,h] of [[158,17],[202,17],[128,14],[232,14]]) t.standard(Math.cos(a*Math.PI/180)*21,Math.sin(a*Math.PI/180)*21,h); }, frame:(g, now) => { g.visible=!now.top&&!(now.now?.past>=0); } },
      { at:[TOTEM.from[0],-TOTEM.half,TOTEM.from[1]], parts:() => t.greatTotem(TALL,TOTEM.half), frame:(g, now) => { const past=now.now?.past??-1, [a,b]=TOTEM.falls, u=past<0?0:Math.min(1,Math.max(0,(past-a)/(b-a))), v=Math.max(0,past-b), over=Math.PI/2+Math.atan2(1,TALL); g.rotation.z=over*u**2.6-(u<1?0:.03*Math.exp(-v*5)*Math.abs(Math.sin(v*11))); g.rotation.y=Math.atan2(TOTEM.to[1]-TOTEM.from[1],TOTEM.from[0]-TOTEM.to[0]); } }] }) });
// The Endzone, asked for by Clarence: what lies behind the boss. A road climbs from the pit to a great orc fortress: through its gatehouse, up an avenue of banners to the portal, and behind it, before the keep, the chest of tier 2.
const YARD=5, WALL=[[47.0,6.4],[47.6,9.4],[50.4,13.8],[56,18],[63.5,20.4],[71.5,20],[79.4,17],[85.4,16.6],[91.6,17.2],[97.8,18.2],[105.6,16.4],[111.6,12],[115,6.2],[116,0]]; // how high its yard lies over the pit, and the line of its wall on the right-hand side, all the way round behind the keep; the left is the same
made('fortress',{ name:'Endzone: the fortress', of:'canyon', free:{}, keeps:[['the chest of tier 2 stands there',P => P.chests[0].tier===2&&P.chests[0].after],['the portal opens there',P => !!P.portal],['nobody is there to fight',P => !P.spots]],
  build:() => ({ beyond:true, pads:[[51,0,10,YARD],[64,0,19.5,YARD],[80,0,17,YARD],[97.8,0,20.5,YARD],...[-1,1].flatMap(e => [[55.4,e*20.6,4,YARD],[80.6,e*19.4,4,YARD]])], ways:[{ kind:'main', w:2.6, p:[[11,0,0],[21.6,0,0],[25,0,0],[38.5,0,YARD],[50,0,YARD]] }], decks:[{ at:[78.4,0], turn:0, long:4.4, wide:10, up:1.2, base:YARD, ramp:2.4, side:.3 }],
    chests:[{ tier:2, after:true, at:[78.8,0], face:[70,0], r:.55, size:[1.25,.78,.86] }], portal:{ at:[64,0], looks:180 },
    dress:t => { t.passage(11.8,21.6,2.5); t.steps(25.4,38.2,4.6); for (const f of [24,31,38]) t.pair(f,0,1,0); for (const [f,a] of [[27.5,-60],[34.5,-60]]) for (const e of [-1,1]) t.pike(...t.beside(f,0,0,e,.7),a*e,3.4,.55);
      for (const e of [-1,1]) { t.palisade(e>0?WALL.map(([x,z]) => [x,z]).reverse():WALL.map(([x,z]) => [x,-z]),6.4); t.watchtower(54.6,e*21,180,12); t.watchtower(80.6,e*20.2,180,15); for (const f of [53.5,60,70.5]) t.pole(f,e*6.4,180,7.4); t.brazier(50.6,e*5.6); t.brazier(76.2,e*6.4); t.drum(72.6,e*11.6,180-e*28); t.burrow(61.4,e*14.4,180+e*62); }
      t.gatehouse(46,0,0,2.4); t.dais(78.4,0,0,{ long:4.4, wide:10, up:1.2, ramp:2.4 }); t.keep(85.4,0,180,1.3);
      t.ribring(64,0);
      t.rack(68.4,15.4,-95,'arms'); t.rack(67.8,-15.6,85,'arms'); t.logs(55.6,-13.4,40); t.crate(56.6,12.6,1); t.crate(57.7,13.4,.8); t.barrel(55.4,11.8); t.barrel(70.4,-15.8); t.heap(80.6,7.4,1.1); t.heap(81.2,-7.8,1.3); t.crate(74.6,14.4,.9); t.barrel(75.8,13.4); t.idol(72.4,-14.6,150); } }) });
