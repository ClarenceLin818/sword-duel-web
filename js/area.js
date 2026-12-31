// Maps that are put together from areas. An area is a piece of a map that is made once and can stand anywhere: a camp, a cave, a tower. This file knows how to describe one and how to join several into a map; which areas there are is in files of their own, by what Clarence says counts as one.
//
// A kind of area, made(id, { ... }):
//   name: what it is called. may: what can differ from one to the next, by name: { least, most, base } for a whole number, or { of:[...], base } for a choice. base: how it is on the map that Clarence approved.
//   keeps: what is always true of it, as [words, (parts, v) => yes or no]. It is checked whenever one is built (area-check.js).
//   needs: what not every look's land can do: caves, rocks one climbs, storeys (a tower). A look says what it lacks.
//   free: { place, many, skip }: may it stand elsewhere, come more than once, be left out. of: the id of the map it belongs to, if it belongs to one alone. pairs: the kind it goes with.
//   build(v, chance): its parts, with v: a value for everything in may. Everything in metres as if it stood at 0, 0, on the ground 0, and looked along x; z is to the right.
// Its parts, all of them optional:
//   pads, ways, caves, decks, flats, views: as in area-land.js. rims: [number of the pad, from, to, height]. edges: numbers of the pads with something along their edge. ropes: [number of the way, options of ropeAlong, and gaps: [[x, z, radius]] without a rope]. wall: how high the rock round it is.
//   doors: where a road can join it, by name: { at:[x, z], y, out: which way it leads out, in degrees, w: half its width, high: only a ledge or a leap leads there }.
//   spots: places for enemies: { id, at, face or patrol, fits: what kinds of enemy belong there, in one's own words, kind: who stands there if the map says nothing, high: only a weapon or a leap gets there if no ledge leads to it }.
//   start: [x, z], where players begin. fires: [{ at, name }]. chests: [{ at, face, r, size, tier, small, after }]: three on every map, two of tier 1 and behind the boss one of tier 2 (after), see docs/AREAS.md. lever: { at }, gates: [{ at, dir }].
//   beyond: true: this area lies behind the boss's ground, and one gets there once he is beaten. portal: { at, looks }: where the way to the next map opens.
//   launch: what takes one to the boss: { at, r, mouth:[x, up, z], load, fly, pull, swing, ride }. arena: the boss's ground: { at, r, up, boss: the spot, exit:[{ half, from, z, back }]: where the stands open along x once he is beaten: how wide to each side, how far from the middle that begins, how far to the side of it, and back: towards where one came from }. smoke: [[x, z, size]], seen from far away until one is with the boss.
//   features, for what comes later: anchors (a hook holds there) [{ id, at, up }], npcs [{ id, at, face }], scenes [{ id, at, face }], duel: { at, r }, a ground for a fight apart from everybody.
//   bridge: { from:[x, z, height], to:[x, z, height], w: half its width }: what falls across the gorge before the boss's ground once he is beaten, and is the way back. Nobody can get on to it before. Drawn by the area's moves.
//   back: true: this area holds the way back to the section before the boss, open only once he is beaten. Every map has one (Clarence, 31 Dec 2026). enter: a place inside, for an area behind the boss without ways of its own.
//   tower: { mid:[x, z], floor, door: which way it looks, floors: how many }: a round tower with floors above each other, see area-tower.js. Its places say the storey they are on with up: in spots and chests. An area with one can be turned, but not flipped, because its stairs go one way round (sided on the kind).
//   for a look whose land is town-land.js: houses, brooks: [{ at, turn, y }], grounds and styles: [{ is, x:[from, to], z:[from, to], kinds, first }], a box in the area's own metres, ground, edge: the same for all of the area and what lies nearest to it, lows; end: what opens behind the boss.
//   sound: { phrase, loops, singles } as in level-sound.js, heard in this area.
//   A look can add to the parts of a kind, or take their place, and dress it in its own way: look.areas[kind]={ parts(v, P), dress(t, v, P) }.
//   dress(t, v, P): what stands there, with the things of the map's look, see inside() in area-props.js. moves(t, v): what moves by itself, see area-world.js.
//
// A map, mapOf({ ... }): id, seed, look (see orc-look in the tests, or a map's own), far: the arena lies past this x.
//   areas: [{ id, is: the kind, at:[x, z, height], turn: in degrees, flip: left and right the other way round, v: values other than base, who: { spot: enemy, or '' for nobody }, apart: no road leads there, fire: what the place it gathers round is called }].
//   roads: [{ from:'area.door', to:'area.door', via:[[x, z, height]], w, kind, plain: nothing along it, cut: it ends square, for a road to a stair, torches, pikes: how far along it they stand, from 0 to 1 }]. A height that isn't said lies on the line between the two ends.
//   wall, cap, coast, low, views: for the whole map, as in area-land.js.
import { landFrom, round, ropeAlong } from './area-land.js';
import { TOWER } from './area-tower.js';
import { props, inside, chance, seedOf } from './area-props.js';
const D=Math.PI/180;
export const KINDS={}, made=(id, kind) => (KINDS[id]={ id, may:{}, keeps:[], ...kind });

// Where things in an area are in the world. put: a place, back: the other way round, way: a direction, yaw: a turn in degrees, up: a height.
export function frameOf({ at:[X,Z,Y=0], turn=0, flip=false }) {
  const q=((turn%360)+360)%360, c=q%90?Math.cos(q*D):[1,0,-1,0][q/90], s=q%90?Math.sin(q*D):[0,1,0,-1][q/90], e=flip?-1:1; // quarter turns are exact
  return { way:(x, z) => [x*c-z*e*s,x*s+z*e*c], put:(x, z) => [X+x*c-z*e*s,Z+x*s+z*e*c], back:(x, z) => { const dx=x-X, dz=z-Z; return [dx*c+dz*s,(dz*c-dx*s)*e]; }, yaw:a => turn+a*e, up:h => Y+h, flip, turn }; }

// The values of one area: what it says, on top of base. Says so if there is no such value.
export function valuesOf(kind, v={}) {
  for (const k in v) if (!(k in kind.may)) throw Error(`${kind.id}: nothing called ${k} may change`);
  return Object.fromEntries(Object.entries(kind.may).map(([k,m]) => { const x=v[k]??m.base; if (m.of?!m.of.includes(x):!Number.isInteger(x)||x<m.least||x>m.most) throw Error(`${kind.id}: ${k} can't be ${x}`); return [k,x]; })); }
// The ends of what may change: base, everything at its least, everything at its most, and each choice. For the checks and for pictures of a kind.
export const endsOf=kind => { const M=Object.entries(kind.may), all=pick => Object.fromEntries(M.map(([k,m]) => [k,pick(m)])), list=[all(m => m.base),all(m => m.of?m.of[0]:m.least),all(m => m.of?m.of.at(-1):m.most),...M.flatMap(([k,m]) => (m.of||[]).map(x => ({ ...all(m => m.base), [k]:x })))]; return [...new Map(list.map(v => [JSON.stringify(v),v])).values()]; };

// The parts of one area, still in its own metres.
export const partsOf=(a, seed=0, look) => { const kind=KINDS[a.is]; if (!kind) throw Error(`no kind of area called ${a.is}`); if (look?.lacks?.includes(kind.needs)) throw Error(`${a.is} needs ${kind.needs}, which this look has none of`); if (kind.sided&&a.flip) throw Error(`${a.is} can't be flipped`); const v=valuesOf(kind,a.v), P={ v, kind, ...kind.build(v,chance(seedOf(`${seed}:${a.id}:build`))) }, own=look?.areas?.[a.is]; return { ...P, ...own?.parts?.(v,P), ...(own?.dress?{ dress:own.dress }:{}) }; };

export function mapOf(M) {
  const areas=M.areas.map(a => { const F=frameOf(a), P=partsOf(a,M.seed,M.look); return { ...a, F, P }; }), by=Object.fromEntries(areas.map(a => [a.id,a])); if (areas.length>Object.keys(by).length) throw Error('two areas with one name');
  const S={ pads:[], ways:[], caves:[], decks:[], rims:[], flats:[], gates:[], views:[...(M.views||[])], houses:[], brooks:[], grounds:[], styles:[], lows:[], tracks:[] }, edges=[], ropes=[], doors={}, one={}, only=(what, x) => { if (one[what]) throw Error(`two areas with ${what}`); one[what]=x; };
  const MOBS=[], FIRES=[], chests=[], smoke=[], features={ anchors:[], npcs:[], scenes:[], duels:[] };
  for (const { id, is, F, P, fire, who={} } of areas) {
    if (P.kind.of&&P.kind.of!==M.id) throw Error(`${is} belongs to the map ${P.kind.of}`); const p3=([x,z,y=0]) => [...F.put(x,z),F.up(y)], at=p => F.put(...p), pads=(P.pads||[]).map(([x,z,r,y=0]) => [...F.put(x,z),r,F.up(y)]), arc=(a, b) => F.flip?[F.yaw(b),F.yaw(a)]:[F.yaw(a),F.yaw(b)];
    S.pads.push(...pads); const ways=(P.ways||[]).map(w => ({ ...w, p:w.p.map(p3) })); S.ways.push(...ways); S.flats.push(...(P.flats||[]).map(([x,z,r,y=0]) => [...F.put(x,z),r,F.up(y)])); S.views.push(...(P.views||[]).map(([x,z,r]) => [...F.put(x,z),r]));
    for (const c of P.caves||[]) { const [u,w]=F.way(Math.cos(c.door.a*D),Math.sin(c.door.a*D)), low=c.floor||0; S.caves.push({ ...c, ...(c.shelf?{ shelf:(x, z) => { const [a,b]=F.back(x,z); return c.shelf(a-c.mid[0],b-c.mid[1]); } }:{}), area:id, mid:at(c.mid), line:round(at(c.mid),c.wide,c.deep,F.turn), floor:F.up(low), top:F.up(low+(c.top??c.high+3)), door:{ a:Math.atan2(w,u), half:c.door.half*D, high:c.door.high } }); }
    for (const h of P.houses||[]) S.houses.push([...F.put(h[0],h[1]),F.yaw(h[2]),h[3],h[4],h[5]==null?null:F.up(h[5]),...h.slice(6)]); for (const b of P.brooks||[]) { const B=frameOf({ at:at(b.at), turn:F.yaw(b.turn||0), flip:F.flip }); S.brooks.push({ back:B.back, put:B.put, water:F.up(b.y) }); }
    for (const what of ['grounds','styles']) for (const { is, x=[-1e9,1e9], z=[-1e9,1e9], kinds, first } of P[what]||[]) S[what].push({ is, first, holds:(X, Z, q) => { if (kinds&&!kinds.includes(q.kind)) return false; const [u,w]=F.back(X,Z); return u>=x[0]&&u<=x[1]&&w>=z[0]&&w<=z[1]; } }); for (const l of P.lows||[]) S.lows.push(l.map(at));
    if (P.tower) only('a tower',{ ...P.tower, mid:at(P.tower.mid), floor:F.up(P.tower.floor||0), door:F.yaw(P.tower.door||0) }); if (P.end) only('an end',P.end); if (P.bridge) only('a bridge',{ from:p3(P.bridge.from), to:p3(P.bridge.to), w:P.bridge.w });
    for (const d of P.decks||[]) S.decks.push({ ...d, at:at(d.at), turn:F.yaw(d.turn||0), base:F.up(d.base||0) });
    for (const [n,from,to,high] of P.rims||[]) S.rims.push([pads[n],...arc(from,to),high]); for (const n of P.edges||[]) edges.push([id,pads[n]]); for (const [n,o={}] of P.ropes||[]) ropes.push([ways[n].p,{ ...o, skip:(x, z) => (o.gaps||[]).some(([a,b,r]) => { const [u,w]=F.put(a,b); return Math.hypot(x-u,z-w)<r; }), side:(o.side||1)*(F.flip?-1:1) }]);
    for (const [name,d] of Object.entries(P.doors||{})) doors[`${id}.${name}`]={ area:id, at:at(d.at), y:F.up(d.y||0), out:F.yaw(d.out||0), w:d.w||3, ...(d.high?{ high:true }:{}) };
    { const { in:a, out:b }=P.doors||{}, from=a?.at||P.start, line=(p, q) => S.tracks.push([p,q].map(([x,z]) => [...at([x,z]),0])); if (from&&b&&!P.ways?.some(w => w.kind==='main')) { const M_=P.fires?.[0]?.at||[0,0]; line(from,M_); line(M_,b.at); } }
    const spots=new Set((P.spots||[]).map(s => s.id)); for (const k in who) if (!spots.has(k)) throw Error(`${id} has no place called ${k}`);
    for (const s of P.spots||[]) { const kind=who[s.id]??s.kind; if (!kind) continue; const m={ kind, at:at(s.patrol?.[0]||s.at), area:id, spot:s.id }; if (s.patrol) m.patrol=s.patrol.map(at); if (s.face) m.face=at(s.face); if (s.up) m.up=s.up; if (s.id===P.arena?.boss) only('a boss',m); else MOBS.push(m); }
    for (const f of P.fires||[]) FIRES.push({ ...f, name:fire||f.name, at:at(f.at) }); for (const c of P.chests||[]) chests.push({ ...c, at:at(c.at), face:at(c.face), area:id });
    if (P.start) only('a start',{ at:at(P.start) }); if (P.lever) only('a lever',{ at:at(P.lever.at) }); for (const g of P.gates||[]) S.gates.push({ at:at(g.at), dir:F.way(...g.dir) });
    if (P.portal) only('a portal',{ at:at(P.portal.at), looks:P.portal.looks+(F.flip?180:0)-F.turn }); for (const [x,z,k] of P.smoke||[]) smoke.push([...at([x,z]),k]);
    if (P.launch) only('a launch',{ ...P.launch, F, at:at(P.launch.at) }); if (P.arena) only('an arena',{ ...P.arena, F, at:at(P.arena.at), up:F.up(P.arena.up||0) });
    for (const k of ['anchors','npcs','scenes']) for (const x of P[k]||[]) features[k].push({ ...x, area:id, at:at(x.at), ...(x.face?{ face:at(x.face) }:{}) }); if (P.duel) features.duels.push({ ...P.duel, area:id, at:at(P.duel.at) }); }
  if (one['a boss']) MOBS.push(one['a boss']);
  // The roads: from inside one area's door to inside the other's, so that no gap is left.
  const roads=(M.roads||[]).map(r => { const [a,b]=[r.from,r.to].map(n => doors[n]||(() => { throw Error(`no door called ${n}`); })()), into=d => [d.at[0]-Math.cos(d.out*D),d.at[1]-Math.sin(d.out*D),d.y], p=[into(a),[...a.at,a.y],...(r.via||[]),[...b.at,b.y],into(b)].map(q => [...q]);
    const l=p.map((q,i) => i?Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]):0), far=l.map((_,i) => l.slice(0,i+1).reduce((s,x) => s+x,0)), known=p.map((q,i) => q.length>2?i:-1).filter(i => i>=0); p.forEach((q,i) => { if (q.length>2) return; const u=known.filter(k => k<i).at(-1), w=known.find(k => k>i); q[2]=p[u][2]+(p[w][2]-p[u][2])*(far[i]-far[u])/(far[w]-far[u]); });
    return { ...r, way:{ kind:r.kind||'main', w:r.w||Math.min(a.w,b.w), p, ...(r.cut?{ cut:true }:{}) } }; }); S.ways.push(...roads.map(r => r.way));

  // Whose ground a place is, or what lies nearest to it.
  const parts=areas.flatMap(({ id, F, P }) => [...(P.pads||[]).map(([x,z,r]) => [id,...F.put(x,z),r]),...(P.caves||[]).map(c => [id,...F.put(...c.mid),Math.max(c.wide,c.deep)]),...(P.ways||[]).flatMap(w => w.p.map(([x,z]) => [id,...F.put(x,z),w.w])),...(P.arena?[[id,...F.put(...P.arena.at),P.arena.r]]:[]),...(P.tower?[[id,...F.put(...P.tower.mid),TOWER.r]]:[])]);
  const areaAt=(x, z) => { let best=1e9, id=''; for (const [n,a,b,r] of parts) { const d=Math.hypot(x-a,z-b)-r; if (d<best) { best=d; id=n; } } return { id, d:best }; };
  const wallOf=M.wall||5, tall=areas.map(a => [...a.F.put(0,0),a.P.wall??(typeof wallOf==='number'?wallOf:5)]), wall=typeof wallOf==='function'?wallOf:(x, z) => { let h=0, n=0; for (const [a,b,y] of tall) { const w=1/(Math.hypot(x-a,z-b)+4)**3; h+=y*w; n+=w; } return h/n; };
  const isle=one['an arena'], far=M.far??Infinity, all=[...S.pads.map(([x,z,r]) => [x,z,r]),...S.ways.flatMap(w => w.p.map(([x,z]) => [x,z,w.w])),...S.caves.map(c => [...c.mid,Math.max(c.wide,c.deep)]),...(isle?[[...isle.at,isle.r]]:[])], M_=26, box=M.box||[0,1].map(k => Math.floor(Math.min(...all.map(p => p[k]-p[2]))-M_)).concat([0,1].map(k => Math.ceil(Math.max(...all.map(p => p[k]+p[2]))+M_)));
  const spec={ ...S, wall, box, far, cap:M.cap, coast:M.coast, low:M.low??-12, isle:isle&&{ at:isle.at, r:isle.r, up:isle.up, town:isle.town&&((x, z) => isle.town(...isle.F.back(x,z))) }, tower:one['a tower'], end:one['an end'], bridge:one['a bridge'], groundAt:(x, z) => by[areaAt(x,z).id]?.P.ground, edgeAt:(x, z) => by[areaAt(x,z).id]?.P.edge }, build=M.look.land||landFrom;
  if (ropes.length) { const bare=build(spec); spec.ropes=ropes.flatMap(([p,o]) => ropeAlong(p,bare.floorAt,o)); }
  const land=build({ ...spec, solid:[] }); land.light?.(FIRES);

  // ---------- what stands there ----------
  const look=M.look, pieces=[], solid=[], wilds=[], use=(word, F) => { const t=props(land,seedOf(`${M.seed}:${word}`),...look.things), own=F?inside(t,F):t; own.done=() => { for (const p of t.pieces) if (p.tag) p.tag=word+', '+p.tag; pieces.push(...t.pieces); solid.push(...t.solid); wilds.push(...t.wilds||[]); }; return own; };
  for (const { id, F, P } of areas) { const t=use(id,F), world=use(id+':fence'); land.RIMS.forEach(r => { if (areaAt(r[0][0],r[0][1]).id===id) world.rim?.(...r); }); for (const [who,pad] of edges) if (who===id) world.edge?.(pad); world.done(); P.dress?.(t,P.v,P); t.done(); }
  { const t=use('ropes'); for (const l of land.ROPES) t.rope?.(l); t.done(); }
  { const t=use('roads'); for (const r of roads) if (!r.plain) look.road?.(t,r.way,r); t.done(); }
  { const t=use('shut'); S.gates.forEach(g => t.jambs?.(t.on(...g.at),Math.atan2(g.dir[1],g.dir[0])/D,GATE)); if (one['a lever']) t.leverBase?.(...one['a lever'].at); t.done(); }
  for (const c of chests) solid.push(land.WILD?[...c.at,c.r,null,0,c.up||0]:[...c.at,c.r,c.size[2]]); { const t=use('loose'); look.scatter?.(t,{ land, box, areaAt, solid, wilds, start:one['a start']?.at }); t.done(); }
  const near=v => Math.round(v*100)/100+0, tenth=v => Math.round(v*10)/10+0, big=p => Math.max(p.size.x,p.size.y,p.size.z), thin=new Set(look.thin||[]);
  if (land.WILD) { land.SOLID.push(...solid.map(s => s.map(v => v===null?null:near(v)))); land.WILD.push(...wilds.filter(([x,z]) => x<far-8&&land.shore(x,z)>0).map(w => w.map(near))); } // town-land.js: square things and storeys too, and what stands on the hill
  else land.SOLID.push(...solid.filter(([x,z,w]) => land.floorAt(x,z).d<w+3).map(([x,z,w]) => [near(x),near(z),near(w)]));
  // What a mob can't look through, as in island-objects.js.
  const objects=pieces.filter(p => p.motion?.kind!=='flame'&&!p.trim&&!p.over&&!thin.has(p.material)&&big(p)>50&&p.location.x/100<far&&land.floorAt(p.location.x/100,p.location.y/100).d<Math.max(3,big(p)/200)).map(p => [p.shape==='box'?0:p.shape==='cone'?-p.sides:p.sides,p.top??1,near(p.location.x/100),near(p.location.z/100),near(p.location.y/100),tenth(p.rotation.pitch),tenth(p.rotation.yaw),tenth(p.rotation.roll),near(p.size.x/100),near(p.size.y/100),near(p.size.z/100)]);

  // ---------- by the names that the rules of a level know ----------
  const own=chests.filter(c => !c.after), first=own.find(c => !c.small), L=one['a launch'], extra={ MOBS, FIRES, SPAWN:one['a start'] }; extra.CHESTS=[first,...own.filter(c => c!==first),...chests.filter(c => c.after)].filter(Boolean); // the large one first, and last what stands behind the boss
  if (S.gates.length) Object.assign(extra,{ GATES:S.gates, GATE }); if (one['a lever']) extra.LEVER=one['a lever'];
  if (isle) { extra.BOSS={ at:isle.at, r:isle.r, up:isle.up }; if (isle.exit) extra.EXIT=isle.exit; } if (one['a portal']) extra.PORTAL=one['a portal'];
  if (L&&isle) { const p3=(x, up, z) => { const [X,Z]=L.F.put(x,z); return [X,L.F.up(up),Z]; }, SHOT={ load:L.load, fly:L.fly, pull:L.pull, mouth:p3(...L.mouth), to:[isle.at[0]-8.5,isle.up,isle.at[1]] }; extra.CANNON={ at:L.at, r:L.r }; extra.SHOT=SHOT;
    extra.flight=t => { const { fly, pull, mouth:[mx,my,mz], to }=SHOT, u=Math.min(1,Math.max(0,t/fly)), vy=(to[1]-my+pull*fly*fly/2)/fly; return [mx+(to[0]-mx)*u,my+vy*t-pull*t*t/2,mz+(to[2]-mz)*u,(to[0]-mx)/fly,vy-pull*t]; }; if (L.swing) extra.swing=L.swing; if (L.ride) extra.ride=(t, from) => L.ride(t,from,p3); }
  Object.assign(land,extra);
  return { id:M.id, look, land, objects, pieces, areas, by, doors, roads, chests, smoke, features, areaAt, box, far, picture:{ x:box[0]+4, z:box[1]+4, w:box[2]-box[0]-8, h:box[3]-box[1]-8, sea:look.sea }, plan:planOf(areas,areaAt,far) }; }
export const GATE=[.55,4.8,3.9]; // the size of a gate of a shortcut: along the way, across it and up

// What the map sounds like, for level-sound.js: every area has its own background, and its phrase.
export function planOf(areas, areaAt, far=Infinity) {
  const loops={}, singles=[], phrases={}, names=areas.filter(a => a.P.sound).map(a => a.id), whose=(x, z) => areaAt(x,z).id;
  for (const { id, F, P } of areas) { const s=P.sound; if (!s) continue; if (s.phrase) phrases[id]=s.phrase; for (const [k,l] of Object.entries(s.loops||{})) (loops[k]??={ ...l, at:[] }).at.push(...l.at.map(([x,z,near,to]) => [...F.put(x,z),near,to])); for (const o of s.singles||[]) singles.push(o.from?{ ...o, from:F.put(...o.from) }:{ ...o, parts:[id] }); }
  return { parts:[...names.map(id => [id,(x, z) => whose(x,z)===id]),['',() => true]], loops, singles, phrases }; }
