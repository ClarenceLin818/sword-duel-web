// The kinds of areas that Clarence marked on Orc Canyon (30 Dec 2026) and Kingsbell Road (31 Dec 2026) and allowed on other maps too. An area here is a layout and a kind of encounter. What it looks like comes from the map's look (orc-props.js for the orcs), and who stands there from the map, so the same camp can be one of orcs or of peasants.
// How to describe a kind: area.js. free: what Clarence said may change besides the values in may: place (it can stand elsewhere), many (more than one on a map), skip (it can be left out). What isn't there doesn't move, comes once, and is always there.
// base in may is how it is on Orc Canyon. props: 1 is what stands there today, 2 and 3 are other small things on the same places.
// Every look has to know these words: gather (what a group stands around: a fire, a shrine, a cart), idol, hut, rack, logs, post, crate, barrel, bones, head, pike, gate, banner, rock, boulder, dead, torch, pair (two torches, one on each side of a way), platform, ribs, stakes, planks, steps, sign, stone, icicle, flinger, flingerArm, heap.
import { made } from './area.js';
import { roundAt, flightsOf, freeAt, TOWER } from './area-tower.js';
const D=Math.PI/180, PROPS={ least:1, most:3, base:1 }, ease=u => { u=Math.min(1,Math.max(0,u)); return u*u*(3-2*u); }, lerp=(a,b,k) => a+(b-a)*k;
const SMALL=['crate','barrel','bones'], small=(t, v, list) => { for (const [what,x,z,...more] of list) { const k=SMALL.indexOf(what), w=v.props>1&&k>=0?SMALL[(k+v.props-1)%3]:what; t[w](x,z,...(w===what?more:[])); } }; // the small things of a place, by the value of props
const crewOf=(n, list) => list.slice(0,n).map((s,i) => ({ id:s.id||`one ${i+1}`, fits:['small'], ...s }));

// Where one begins: open ground with a way out, and nobody near. (Dry Ford)
made('opening',{ name:'The start', may:{ size:{ least:8, most:12, base:9 }, props:PROPS }, free:{}, keeps:[['nobody waits there',P => !P.spots]],
  build:({ size:r }) => ({ pads:[[0,0,r]], start:[0,0], doors:{ out:{ at:[r-1,0], out:0, w:4 } }, wall:3.4,
    dress:(t,v) => { t.ribs(10,0,0,4,5.2,6.4); for (const [x,z,w] of [[-9,-8,2.2],[-4,8.5,1.7],[-10,6,1.4]]) t.rock(x,z,w,undefined,undefined,false); small(t,v,[['bones',3,-6],['bones',-4,5.5]]); t.head(4.5,6.6,205,1.9,.75); } }) });

// One guard, or a few, who walk to and fro across the way, with something to hide behind in front of them. (Sentry crossing)
made('crossing',{ name:'Guarded crossing', may:{ size:{ least:8, most:11, base:9 }, crew:{ least:1, most:3, base:1 }, props:PROPS }, free:{ place:true, many:true }, keeps:[['somebody walks across the way',P => P.spots.some(s => s.patrol)]],
  build:({ size:r, crew }) => ({ pads:[[0,0,r-.4]], doors:{ in:{ at:[1.4-r,0], out:180, w:4 }, out:{ at:[r-1.4,0], out:0, w:3.2 }, side:{ at:[r-2.4,-2.6], out:-64, w:2.4 } },
    spots:crewOf(crew,[0,3,-3].map((x,i) => ({ id:`guard ${i+1}`, patrol:i%2?[[x,r-3],[x,3-r]]:[[x,2-r],[x,r-2]], kind:'orcclub' }))),
    dress:(t,v) => { t.boulder(-6.5,3.6,2.1,2.7); t.boulder(-5.5,-4,2,2.6); t.banner(...t.beside(0,-6,.2,-1,.5),90,5.2); small(t,v,[['bones',5,7.6],['bones',-4,-8]]); } }) });

// Two who talk to each other in front of something they worship, off the way. (Totem camp)
made('shrine',{ name:'Shrine beside the way', may:{ size:{ least:6, most:8, base:6 }, crew:{ least:1, most:4, base:2 }, props:PROPS }, free:{ place:true, many:true, skip:true }, keeps:[['they stand in front of what they worship',P => P.spots.every(s => s.at[1]>-2)]],
  build:({ size:r, crew }) => ({ pads:[[0,0,r]], rims:[[0,180,360,2.8]], edges:[0], doors:{ in:{ at:[-.66*r,.66*r], out:135, w:2.4 } }, anchors:[],
    spots:crewOf(crew,[{ at:[-1.5,0], face:[1.5,0], kind:'orcaxe' },{ at:[1.5,0], face:[-1.5,0], kind:'orcclub' },{ at:[-3,-1.4], face:[0,-3.6], kind:'orcclub' },{ at:[3,-1.4], face:[0,-3.6], kind:'orcaxe' }]),
    dress:(t,v) => { t.idol(0,2.4-r,90); if (v.props>1) small(t,v,[['crate',-r+1.6,-1.6,.8],['barrel',r-1.4,-1.4]]); t.boulder(-4.4,2.4,1.7,2.3); } }) });

// A small camp: a group round something, a fence behind them, the way right through. (Skinners' fire)
made('camp',{ name:'Small camp', may:{ size:{ least:8, most:11, base:9 }, crew:{ least:1, most:5, base:3 }, huts:{ least:0, most:3, base:1 }, props:PROPS }, free:{ place:true, many:true, skip:true }, keeps:[['they gather round something in the middle',P => P.fires.length===1&&Math.hypot(...P.fires[0].at)<1],['everybody looks at it',P => P.spots.every(s => s.face&&Math.hypot(...s.face)<1)]],
  build:({ size:r, crew }) => ({ pads:[[0,0,r]], rims:[[0,20,160,3.2],[0,200,340,3]], edges:[0], doors:{ in:{ at:[.8-r,-2.9], out:199, w:3.2 }, out:{ at:[r-1.8,-3.6], out:-27, w:3.2 } }, fires:[{ at:[0,0], name:'Small camp' }],
    spots:crewOf(crew,[{ at:[-3,-1.5], kind:'orcclub' },{ at:[-3,1.5], kind:'orcaxe' },{ at:[r-1,0], kind:'orcclub' },{ at:[1,3.4], kind:'orcaxe' },{ at:[1.4,-3.4], kind:'orcclub' }].map(s => ({ ...s, face:[0,0] }))),
    dress:(t,v) => { const e=v.size-9; t.gather(0,0,1.15); for (const [x,z,a] of [[3.6,6.6+e,-105],[-3,6.8+e,-80],[1,-6.8-e,95]].slice(0,v.huts)) t.hut(x,z,a,1.9); t.rack(-6.4-e,5.2,35); t.rack(-3.8,-6.4-e,-20); if (v.huts<3) t.rack(5.4,-6.6-e,20,'arms'); small(t,v,[['crate',-6.8-e,2.8,.8],['barrel',7.2+e*.6,5.6]]); } }) });

// A narrow climb with cover, under somebody with something to throw. It ends on a lookout, from where a ledge goes out over the place behind it: whoever is down there can be jumped at from above. (The Gullet)
made('gorge',{ name:'Climb under fire', needs:'rocks', may:{ long:{ least:19, most:30, base:22 }, crew:{ least:1, most:2, base:1 }, props:PROPS }, free:{ place:true, many:true, skip:true }, keeps:[['somebody who throws stands above the way',P => P.spots.every(s => s.fits.includes('thrower'))],['there is cover on the way',(P,v) => v.long>=19]],
  build:({ long:L, crew }) => { const x=Math.round(L*.82), top=L+8.6; return { pads:[[0,0,5],[x,-7,2.2,6],[top,0,4,6],...(crew>1?[[x-6,8.6,2.2,5.4]]:[])], ways:[{ kind:'main', w:3, p:[[4,0,0],[L+4,0,5.4],[L+6,0,6],[L+9,0,6],[top+3.8,0,6]] },{ kind:'ledge', w:1.15, p:[[top+.2,-2,6],[top+4.9,-6.4,6.4],[top+11.2,-7.4,6.8]] }],
    doors:{ in:{ at:[-3.6,1.8], out:153, w:3.2 }, ledge:{ at:[0,-3.4], out:-90, w:1.25 }, over:{ at:[top,-3.2], y:6, out:-90, w:1.25 }, stand:{ at:[x+1.5,-7.4], y:6, out:-15, w:1.5 }, out:{ at:[top+3.4,0], y:6, out:0, w:3 } }, wall:7,
    views:[[x-3,-6.5,6],[x+7,-7,6.5],[x-8,-7.5,5],[top+5.9,-3,4],[top+10.4,-5,5],[top+5.9,5,4]],
    spots:crewOf(crew,[{ id:'above', at:[x,-7], face:[x-10,0], kind:'troll' },{ id:'across', at:[x-6,8.6], face:[x-14,0], kind:'troll' }].map(s => ({ ...s, fits:['thrower'], high:true }))),
    dress:(t,v) => { t.gate(6.2,0,0,3.1,6.6); t.boulder(9.6,1.4,1.9,2.5); t.boulder(x-1.6,-.9,1.9,2.5); t.boulder(L+1,1.3,1.8,2.4); t.stakes(x,-4.6,90,5); t.pike(x-2.6,-9,130,3,.75); t.pike(4.6,-4.6,150,3,.7); t.sign(-1.8,-4.4,-90); t.banner(...t.beside(top+.4,1,0,1,.4),180,4.6); t.rock(top+4,-3.6,1,.7);
      for (const f of [4.4,12.6,L-2,L+5]) t.pair(f,0,0,1); if (v.props>1) small(t,v,[['crate',2.6,3.6,.8],['barrel',top-1.6,2.6]]); } }; } });

// A narrow path along the rock, round behind whoever stands above a climb: it passes over their head, so that they can be jumped at from there. Its other ways lead to where they stand and further off. (Goat ledge)
made('ledge',{ name:'Ledge round the back', may:{ wide:{ of:['narrow','wide'], base:'narrow' }, props:PROPS }, free:{ place:true, many:true, skip:true }, pairs:'gorge', keeps:[['it is higher than where it ends',P => Math.max(...P.ways[0].p.map(q => q[2]))>P.ways[0].p.at(-1)[2]+1]],
  build:({ wide }) => { const w=wide==='wide'?1.6:1.25, p=[[0,0,0],[3,-5.5,2.4],[13,-8.6,6.4],[18,-7.4,8],[22,-7.6,7.4],[26,-10.5,6],[30.6,-4.4,6]]; return { ways:[{ kind:'ledge', w, p }], ropes:[[0,{ from:2, to:6, gaps:[[18,-6.4,3.1]] }]], wall:8,
    doors:{ in:{ at:[0,0], out:90, w }, out:{ at:[30.6,-4.4], y:6, out:88, w }, side:{ at:[26,-10.5], y:6, out:-63, w:1.9 }, stand:{ at:[25.6,-9.8], y:6, out:112, w:1.5 } },
    dress:(t,v) => { t.planks(p[0],[2.6,-4.8],9); if (v.props>1) small(t,v,[['bones',12.6,-9.2]]); } }; } });

// A cave with the strongest on this side of the map in it, who guard a chest. Where a map has a mini-boss, he lives here. (Troll den)
made('lair',{ name:'Lair with a chest', needs:'caves', may:{ size:{ least:90, most:115, base:100 }, crew:{ least:1, most:3, base:2 }, props:PROPS }, free:{ place:true }, keeps:[['a chest stands in it',P => P.chests.length===1],['somebody guards it',P => P.spots.length>0]],
  build:({ size, crew }) => { const k=size/100; return { ways:[{ kind:'side', w:1.9, p:[[-7*k,8.9*k,0],[-4.8*k,6*k,0]] }], caves:[{ mid:[0,0], wide:15.2*k, deep:11.4*k, floor:0, wall:3, high:7.2, top:10, door:{ a:128.2, half:11.5/k, high:4.4 }, shelf:(x, z) => .9*ease((x*.64-z*.77+.4)/3) }], doors:{ in:{ at:[-7.2*k,9.2*k], out:128, w:1.9 } },
    spots:crewOf(crew,[{ id:'before the chest', at:[3*k,-3*k], kind:'troll' },{ id:'beside the chest', at:[8*k,0], kind:'troll' },{ id:'at the door', at:[1,3.4*k], kind:'troll' }].map(s => ({ ...s, face:[-7.5,9.5], fits:['big','thrower','mini'] }))),
    chests:[{ tier:1, at:[6.6*k,-4.6*k], face:[0,2], r:.55, size:[1.25,.78,.86] }],
    dress:(t,v) => { const a=128.2, c=Math.cos(a*D), s=Math.sin(a*D), e=13.2*k; for (const q of [-1,1]) { t.pike(c*e-s*q*2.7,s*e+c*q*2.7,a,3.4,.9); const b=a*D+q*.42; t.torch(Math.cos(b)*8.6*k,Math.sin(b)*8.6*k,2); }
      for (const [x,z,w,h] of [[-3.6,2.6,1.3,2.6],[.6,4.4,1.4,3],[-3.4,-2.6,1.3,2.8],[1.4,.8,1.1,2.4]]) if (Math.hypot(x-1,z-3.4*k)>1.8||crew<3) t.stone(x*k,z*k,w,h); for (const [x,z,h] of [[-6,1,1.8],[3,3,2],[5,-4,1.5],[-1.5,-4.5,1.7],[9,2,1.4]]) t.icicle(x*k,z*k,h,7.2*Math.sqrt(Math.max(0,1-(Math.hypot(x/12,z/8.4)*.8)**4)));
      t.torch(10.4*k,-2.2*k,1.9); t.torch(1.6*k,-6.6*k,1.9); small(t,v,[['bones',-2,0],['bones',4.5*k,2.4*k],['bones',6*k,-1.6*k]]); } }; } });

// Open ground where one very big enemy walks to and fro. (The Yard)
made('yard',{ name:'Ground of a big one', may:{ size:{ least:11, most:14, base:12 }, props:PROPS }, free:{ place:true, many:true }, keeps:[['one very big enemy is there and nobody else',P => P.spots.length===1&&P.spots[0].fits[0]==='big'],['he has room to walk',P => P.pads[0][2]>=11]],
  build:({ size:r }) => ({ pads:[[0,0,r]], rims:[[0,-104,-30,3.4]], edges:[0], doors:{ in:{ at:[.6-r,-1.8], out:190, w:3 }, out:{ at:[r-1,1], out:5, w:3 } }, wall:6.6, spots:[{ id:'the big one', patrol:[[-5.2,-7],[7,0]], fits:['big'], kind:'bullhorn' }],
    dress:(t,v) => { const e=r-12; t.post(-1.6,-9-e,70); t.post(2,-9.6-e,90); t.post(5.4,-8.6-e,110); t.rack(8.6+e,-6.6,150,'arms'); t.logs(-6.4,7.2+e,65); t.logs(.4,8.2+e,90); t.logs(7,7+e,110); t.head(-10.2-e,-5.2,-20,1.6,.65); if (v.props>1) small(t,v,[['crate',4,8.6+e,.8],['barrel',-3.4,8.8+e]]); } }) });

// A steep way up in bends, without anybody. (Switchback)
const ROUTES={ bend:[[0,0,0],[5.4,3,1.2],[8.4,-14,4.2],[13.9,-15,5.6],[18.4,-10,7]], zigzag:[[0,0,0],[6.4,4,1.5],[8,-5,3.4],[3,-12,4.6],[12,-15.5,5.9],[18.4,-10,7]], sweep:[[0,0,0],[3.6,-7,1.8],[6.4,-15,3.8],[14,-18.6,5.6],[18.4,-10,7]], wall:[[0,0,0],[2,0,0],[7,-1,1.4],[11.5,12.5,5],[16.5,12.5,6.4],[20.5,8,7]] }; // wall: up through a town's wall, as on Kingsbell Road
made('winding',{ name:'Winding way up', may:{ route:{ of:Object.keys(ROUTES), base:'bend' }, props:PROPS }, free:{ place:true, many:true }, keeps:[['it goes up',P => P.ways[0].p.at(-1)[2]>5],['it bends',P => P.ways[0].p.length>=5]],
  build:({ route }) => { const p=ROUTES[route], n=p.length; return { ways:[{ kind:'main', w:3, p }], doors:{ in:{ at:[0,0], out:180, w:3 }, out:{ at:p.at(-1).slice(0,2), y:7, out:Math.atan2(p[n-1][1]-p[n-2][1],p[n-1][0]-p[n-2][0])/D, w:3 } }, wall:6.6,
    dress:(t,v) => { const way=i => Math.atan2(p[i+1][1]-p[i][1],p[i+1][0]-p[i][0])/D, on=(i,u) => [lerp(p[i][0],p[i+1][0],u),lerp(p[i][1],p[i+1][1],u)]; t.gate(...on(0,.37),way(0),3.1,6.2); for (const [i,u] of [[0,.8],[1,.6],[n-2,.6]]) t.pair(...on(i,u),-Math.sin(way(i)*D),Math.cos(way(i)*D)); t.pike(...t.beside(...on(n-3,.4),-1,-.6,.5),20,3.4,.9); if (route==='bend') t.dead(12.4,-3,4.4); if (v.props>1) small(t,v,[['bones',...t.beside(...on(1,.3),1,0,.3)]]); } }; } });

// The great camp: a crowd round something big, a lane behind the huts to get past them unseen, and somebody who throws on a platform, from which one can jump at those below. (War camp)
made('warcamp',{ name:'Great camp', may:{ size:{ least:12, most:15, base:13 }, crew:{ least:2, most:5, base:3 }, up:{ least:2, most:3, base:2 }, platforms:{ least:1, most:2, base:1 }, props:PROPS }, free:{ place:true, many:true }, keeps:[['they gather round something in the middle',P => P.fires.length===1&&Math.hypot(...P.fires[0].at)<1],['there is a way past behind the huts',P => P.ways.some(w => w.kind==='lane')],['somebody watches from the platform',P => P.spots.some(s => s.id==='lookout')]],
  build:({ size:r, crew, up, platforms }) => { const e=r-13, two=platforms>1; return { // the second platform stands across from the first, with its own thrower
    pads:[[0,0,r],[8.5,-13-e,3.2]], rims:[[0,-175,-60,3.6],[0,30,150,3.4]], edges:[0], decks:[{ at:[9,-4], turn:90, long:4, wide:4, up:up+.5, ramp:5.5 },...(two?[{ at:[3,7.8], turn:0, long:4, wide:4, up:up+.5, ramp:5.5 }]:[])],
    ways:[{ kind:'lane', w:1.7, p:[[-12-e,-9,-.4],[-8.6,-11.9-e,0],[-3.5,-13.6-e,0],[4,-14.6-e,0],[8.5,-13-e,0]] },{ kind:'side', w:1.8, p:[[9,-13-e,0],[9,-6,0]] }], wall:6.4,
    doors:{ in:{ at:[-10.4-e,-5.2], out:208, w:3 }, out:{ at:[r-1,0], out:0, w:4 }, back:{ at:[9.9,-15.1-e], out:-56, w:1.3 } }, fires:[{ at:[0,0], name:'Great camp' }],
    spots:[...crewOf(crew,[{ at:[-3,0], kind:'orcaxe' },{ at:[1.5,2.6], kind:'orcclub' },{ at:[1.5,-2.6], kind:'orcaxe' },{ at:[-1.6,3.2], kind:'orcclub' },{ at:[3.4,0], kind:'orcclub' }].map(s => ({ ...s, face:[0,0] }))),{ id:'lookout', at:[9,-4], face:[0,0], fits:['thrower'], kind:'troll' },...(two?[{ id:'second lookout', at:[3,7.8], face:[0,0], fits:['thrower'], kind:'troll' }]:[])],
    dress:(t,v) => { t.gather(0,0,1.6); t.hut(-7.4,-7.8-e,40,1.9); t.hut(-1.8,-9.7-e,80,2); t.hut(3.8,-9.4-e,100,1.7); t.rack(-9.4-e,5.4,-12); if (!two) t.rack(0,10.6+e,-90,'arms'); small(t,v,[...(two?[]:[['crate',4.6,9.6+e],['crate',5.7,9+e,.75],['barrel',3.4,10.6+e]]),['barrel',8.4,7],['bones',6.4,-15-e],['bones',9.4,-15.6-e]]); t.banner(-10.8-e,-4.6,0,5.4); t.torch(-11-e,4.6); t.torch(11.4+e,5.9);
      t.platform(9,-4,90,{ long:4, wide:4, up:up+.5, ramp:5.5 }); if (two) t.platform(3,7.8,0,{ long:4, wide:4, up:up+.5, ramp:5.5 }); } }; } });

// A small place nobody sees from the way, with a chest. (Secret ledge)
made('hideaway',{ name:'Hidden chest', may:{ size:{ least:4, most:6, base:4 }, props:PROPS }, free:{ place:true, many:true, skip:true }, keeps:[['a chest stands there',P => P.chests.length===1],['nobody guards it',P => !P.spots]],
  build:({ size:r }) => ({ pads:[[0,0,r]], flats:[[-9,-1.5,5.5]], views:[[-8.5,-1.5,7]], wall:6, doors:{ in:{ at:[-.5*r,.8*r], out:122, w:1.3 } }, chests:[{ tier:1, small:true, at:[1.1,-1.4], face:[-3.5,4], r:.45, size:[.9,.6,.62] }],
    dress:(t,v) => { t.pike(2.5,1.6,150,2.6,.7); if (v.props>1) small(t,v,[['bones',-1,-2.6]]); } }) });

// A wide straight stair under three gates: the last climb. (Tusk Stair)
made('stair',{ name:'The great stair', may:{ long:{ least:9, most:15, base:11 }, up:{ least:4, most:5, base:4 }, props:PROPS }, free:{}, keeps:[['it goes up to what takes one to the boss',P => P.ways[0].p.at(-1)[2]>=4]],
  build:({ long:L, up }) => ({ ways:[{ kind:'main', w:4, p:[[0,0,0],[1,0,0],[L+1,0,up],[L+2,0,up]] }], doors:{ in:{ at:[0,0], out:180, w:4 }, out:{ at:[L+2,0], y:up, out:0, w:4 } }, wall:4.8,
    dress:(t,v) => { t.steps(1.2,L+.8,7.4); for (const u of [.18,.57,.95]) t.gate(L*u,0,0,4.2,7.6); for (const e of [-1,1]) t.boulder(L*.77,e*5.8,1.8,2.2); if (v.props>1) small(t,v,[['crate',1.4,4.8,.8],['barrel',1.6,-4.8]]); } }) });

// The end of the way on foot, guarded, with what throws one to the boss. It throws along x. (Catapult terrace)
const ARM={ x:8.9, y:2.1, long:4.4, up:1.75 }, swing=t => ease((t-.62)/.28)*(1-ease((t-1.8)/1.6));
made('launch',{ name:'What takes one to the boss', may:{ size:{ least:12, most:14, base:12 }, crew:{ least:1, most:4, base:2 }, props:PROPS }, free:{}, keeps:[['it takes one to the boss',P => !!P.launch],['a big one guards it',P => P.spots.some(s => s.fits[0]==='big')]],
  build:({ size:r, crew }) => ({ pads:[[0,0,r]], rims:[[0,-160,-25,3.6],[0,25,160,3.6]], edges:[0], doors:{ in:{ at:[1-r,0], out:180, w:4 } }, views:[[17,0,13],[14,-10,8],[14,10,8]], wall:3.6,
    spots:[{ id:'the guard', patrol:[[-5,-5],[5,3]], fits:['big'], kind:'bullhorn' },...crewOf(crew,[{ at:[-2,7], face:[1,7], kind:'orcclub' },{ at:[1,7], face:[-2,7], kind:'orcaxe' },{ at:[-1,-7], face:[2,-7], kind:'orcaxe' },{ at:[2,-7], face:[-1,-7], kind:'orcclub' }])],
    // Climbing in, t seconds after it began, from a place in the world: first into the cup, then up with the arm. swing: how far the arm has come up, from 0 to 1.
    launch:{ at:[9,0], r:5, mouth:[9.75,7.75,0], load:.9, fly:3.2, pull:11, swing, ride:(t, [x,y,z], put) => { const k=ease(t/.4), u=ease((t-.62)/.28), a=u*ARM.up, [X,Y,Z]=put(ARM.x-Math.cos(a)*ARM.long,ARM.y+Math.sin(a)*ARM.long+.4,0); return [lerp(x,X,k),lerp(y,Y,k)+Math.sin(k*Math.PI)*1.6*(1-u),lerp(z,Z,k)]; } },
    dress:(t,v) => { small(t,v,[['crate',-.5,9.4,1.1,12],['crate',-2.6,9.8,.9],['barrel',-3.8,9.2]]); t.rack(-7.4,8,-35,'arms'); t.hut(-2.4,-9.6-(r-12),75,1.9); for (const e of [-1,1]) { t.banner(5.8,e*10.8,180-e*20,6); t.torch(9.6,e*6.2); } t.logs(4.4,8.6,120); t.pair(-6,0,0,1); t.flinger(8.4,0,0); },
    moves:t => [{ at:[ARM.x,ARM.y,0], parts:() => t.flingerArm(), frame:(g, now) => { g.rotation.z=now.ride<0?0:-swing(now.ride)*ARM.up; } }] }) });

// ---------- the kinds that Clarence marked on Kingsbell Road ----------
// Their words, besides those above: stall, cart, well, tent, hay, dummy, lamp, stand (seats for those who watch), tree, bed (flowers).

// A bridge over running water. Clarence: "Variations could have an enemy guarding the bridge standing in the middle or enemies guarding either side of the bridge or an enemy patrolling the bridge". (Brook bridge)
made('bridge',{ name:'Bridge', may:{ long:{ least:9, most:13, base:9 }, guard:{ of:['nobody','middle','ends','patrol'], base:'nobody' }, props:PROPS }, free:{ place:true, many:true, skip:true }, keeps:[['water runs under it',P => P.brooks.length===1]],
  build:({ long:L, guard }) => { const e=L/2, one=s => [{ fits:['small'], kind:'orcclub', ...s }]; return { ways:[{ kind:'main', w:3.2, p:[[-e,0,0],[e,0,0]] }], brooks:[{ at:[0,0], y:-3.9 }], doors:{ in:{ at:[-e,0], out:180, w:3.2 }, out:{ at:[e,0], out:0, w:3.2 } }, wall:1.7,
    spots:guard==='middle'?one({ id:'on the bridge', at:[0,0], face:[-e-4,0] }):guard==='patrol'?one({ id:'on the bridge', patrol:[[1-e,0],[e-1,0]] }):guard==='ends'?[...one({ id:'at the near end', at:[.8-e,1.5], face:[-e-6,0] }),...one({ id:'at the far end', at:[e-.8,-1.5], face:[-e-6,0] })]:[],
    dress:t => { for (const x of [-e,e]) t.pair(x,0,0,1); } }; } });

// A street that climbs between houses, with cover, under somebody who throws from a balcony. Clarence: "Variations could change the number and position of ranged enemies". crew: 1 on the right, 2 also one on the left further down, 3 also one at the top. Turned the other way round (flip) they stand on the other sides. (Steep street)
made('street',{ name:'Street under fire', may:{ long:{ least:20, most:28, base:22 }, crew:{ least:1, most:3, base:1 }, props:PROPS }, free:{ place:true, many:true, skip:true }, keeps:[['somebody who throws stands above the way',P => P.spots.length>0&&P.spots.every(s => s.fits.includes('thrower'))]],
  build:({ long:L, crew }) => { const x=L-5, top=L+8.5, rise=u => 5.4*(u-4)/L; return { pads:[[0,0,5],[top,0,4.2,6],[x,7.4,2.3,6],...(crew>1?[[9.6,-7.2,2.2,rise(9.6)+3]]:[]),...(crew>2?[[x+7,-7.4,2.2,7.2]]:[])], ways:[{ kind:'main', w:3.2, p:[[0,0,0],[4,0,0],[L+4,0,5.4],[L+6,0,6],[top+3.1,0,6]] }],
    doors:{ in:{ at:[-3.6,0], out:180, w:3.2 }, ramp:{ at:[0,3], out:90, w:1.4 }, stand:{ at:[x,8.6], y:6, out:90, w:1.4, high:true }, over:{ at:[top,3], y:6, out:90, w:1.4 }, out:{ at:[top+3,0], y:6, out:0, w:3.2 } }, wall:3, views:[[x,4.4,3.2],[top+4.3,4.6,3.6],[top+4.3,-4.8,3.6]],
    spots:[{ id:'on the balcony', at:[x-.4,6], face:[7,0] },...(crew>1?[{ id:'across the street', at:[9.6,-6.4], face:[2,0] }]:[]),...(crew>2?[{ id:'at the top', at:[x+7,-6.6], face:[x-4,0] }]:[])].map(s => ({ ...s, fits:['thrower'], kind:'troll', high:true })),
    dress:(t,v) => { t.gate(6,0,0,3.1,6.4); t.boulder(9.6,1.6,1.8,2.4); t.boulder(15.6,-1.5,1.8,2.4); t.boulder(21,1.6,1.8,2.4); for (const f of [13,L+3]) t.pair(f,0,0,1); if (v.props>1) small(t,v,[['crate',3,3.6,.8],['barrel',top+1,2.8]]); } }; } });

// A narrow way up behind the houses, level with whoever throws from the balcony: one path leads to their back. (Rampart walk)
made('rampart',{ name:'Way round behind the houses', may:{ long:{ least:20, most:28, base:22 }, wide:{ of:['narrow','wide'], base:'narrow' }, props:PROPS }, free:{ place:true, many:true, skip:true }, pairs:'street', keeps:[['it climbs',P => P.ways[0].p.at(-1)[2]>=6],['a path leads to the balcony',P => !!P.doors.stand]],
  build:({ long:L, wide }) => { const w=wide==='wide'?1.8:1.4, k=L-22, p=[[0,0,0],[0,3,0],[3,8.5,2.2],[13+k*.6,11.4,4.9],[18.6+k,9.6,6],[22.4+k,9.6,6],[26.4+k,12.6,6],[30.3+k,7,6],[30.5+k,0,6]]; return { ways:[{ kind:'ledge', w, p }], wall:3, lows:[[[30.6+k,0],[30.3+k,7],[26.4+k,12.6]],[[26.4+k,12.6],[22.4+k,9.6],[20.6+k,9.6]]],
    doors:{ in:{ at:[0,0], out:-90, w }, stand:{ at:[17.6+k,9.6], y:6, out:-90, w:1.4 }, side:{ at:[26.4+k,12.6], y:6, out:70, w:1.9 }, out:{ at:[30.5+k,0], y:6, out:-90, w } },
    dress:(t,v) => { t.planks([0,3.4],[2.6,8],8); small(t,v,[['crate',7.4,10.9,.7],['barrel',14.6+k,12.2]]); } }; } });

// The wizards' tower: round rooms above each other with stairs along the wall, and on the roof the mini-boss, who guards a chest. One can jump off the roof. Clarence, 31 Dec 2026: its place, the number of floors, who is in it and the small things may change, its size may not. The door looks along x. crew: at most so many in each room, and one less on the ground floor. (The Wizards' tower)
// What stands in the rooms: 0 the library on the ground, 1 the study, 2 the star room, which is always the highest; more floors are studies and libraries in turn.
export const roomOf=(k, floors) => k===0?'library':k===floors-1?'stars':['study','library'][(k-1)%2];
const WAIT={ library:[[180,5.5],[280,6],[60,3]], study:[[300,6.5],[20,5],[150,3.4]], stars:[[125,6],[205,6.5],[45,5.5]] };
made('tower',{ name:"The wizards' tower", needs:'storeys', sided:true, may:{ floors:{ least:TOWER.least, most:TOWER.most, base:3 }, crew:{ least:1, most:3, base:2 }, props:PROPS }, free:{ place:true },
  keeps:[['a mini-boss guards a chest on the roof',(P, v) => P.chests.length===1&&P.chests[0].up===v.floors&&P.spots.some(s => s.fits[0]==='mini'&&s.up===v.floors)],['somebody waits in every room',(P, v) => [...Array(v.floors)].every((_,k) => P.spots.some(s => (s.up||0)===k))],['one gets off the roof by jumping',P => !!P.tower]],
  build:({ floors:n, crew }) => { const at=(deg, r) => roundAt(0,deg,r), F=flightsOf(n), spot=(k, i) => { const room=roomOf(k,n), [a,r]=WAIT[room][i], from=k?F[k-1]+TOWER.stairs.arc:0; return { id:`storey ${k}, ${i+1}`, at:at(a,r), face:at(from,k?11:12), up:k, fits:['small','thrower'], kind:room==='study'&&i===0?'orcclub':'troll' }; };
    return { tower:{ mid:[0,0], floors:n }, doors:{ in:{ at:at(0,13.4), out:0, w:1.9 } }, wall:3, chests:[{ tier:1, at:at(85,11), face:[0,0], up:n, r:.55, size:[1.25,.78,.86] }],
      spots:[...[...Array(n)].flatMap((_,k) => [...Array(Math.max(1,k?crew:crew-1))].map((_,i) => spot(k,i))),{ id:'on the roof', at:at(85,5.5), face:at(F[n-1]+TOWER.stairs.arc,11), up:n, fits:['mini'], kind:'chieftain' }] }; } });

// Level ground at the foot of something high, where one lands who jumps off. It opens on to what lies beside it. (Tower green)
made('green',{ name:'Where one lands', may:{ size:{ least:4, most:6, base:5 }, props:PROPS }, free:{}, pairs:'tower', keeps:[['nobody waits there',P => !P.spots]],
  build:({ size:r }) => ({ pads:[[-6,-1,r-.4,0],[-1.5,2,r,0],[4.5,3.5,r+.6,0],[.5,-3,r-.5,-.3]], doors:{ out:{ at:[.5,-r-.5], y:-.3, out:-90, w:4 } }, wall:2.4, dress:(t,v) => { if (v.props>1) small(t,v,[['crate',4.5,4.6,.8],['barrel',-2,3.4]]); } }) });

// A long yard where one of the biggest rides or walks to and fro. Clarence: "have it that this area is not restricted to 1 specific enemy, however it should remain an area for the tank class". (Jousting yard)
made('lists',{ name:'Yard of a big one', may:{ long:{ least:10, most:16, base:12 }, props:PROPS }, free:{ place:true, many:true }, keeps:[['one of the biggest is there and nobody else',P => P.spots.length===1&&P.spots[0].fits[0]==='big'],['there is room to ride',P => P.ways[0].w>=12]],
  build:({ long:L }) => ({ ways:[{ kind:'yard', w:12, p:[[-L,0,0],[L,0,0]] }], doors:{ in:{ at:[-L-9,.8], out:172, w:3.2 }, out:{ at:[L+9,0], out:0, w:3.2 }, green:{ at:[-L-4.4,8.4], out:90, w:4 } }, wall:3, spots:[{ id:'the big one', patrol:[[-L-2,0],[L+2,0]], fits:['big'], kind:'bullhorn' }],
    dress:(t,v) => { for (const x of [-9,0,9]) t.logs(x,9.4,90); t.post(-L-7,6.4,-30); t.post(L+8.4,-5.2,150); t.post(-L-8,-5.6,30); t.rack(L+7,6,-140,'arms'); if (v.props>1) small(t,v,[['crate',-L-4,-8.6,.8],['barrel',L+4,-8.8]]); } }) });
