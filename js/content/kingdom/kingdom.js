// Kingsbell Road: one player, or up to four friends, on the way from the fields up to Sir Brightmane, past Knights, Wizards and two Mounted Knights.
// The rules are Scout Island's (level-rules.js), in a Run (run.js) everything earned comes along, and on its own it starts with the levels one would have by then. What is different is here: a tower with floors above each other, land beside the ways that one gets on to by jumping down, three chests, and what opens once Sir Brightmane is beaten: a drawbridge back and the doors of his castle.
import { rested } from '../../rules/player-tools.js';
import { STEP, JUMP, ARMS, RULES, soar } from '../../rules/sim.js';
import { flight } from '../../definitions/throw-rules.js';
import { ISLAND, trail } from '../../engines/level-rules.js';
import { PALADIN } from './brightmane/brightmane.js';
import { LAND, OBJECTS } from './kingdom-map.js';
import { THRONE, ROAR, REAP, dragged, rests, WATCH, KNEEL, RING, place, front, playerStands, stepsDown, reapAt, looter, hauled } from './throne/throne.js';
import { ThroneFight, ThronePair } from './throne/throne-fight.js';
import { opens } from '../../definitions/registry.js';
// Whoever stands here, besides the boss.
import './knight/knight.js'; import './wizard/wizard.js'; import './grand-wizard/grand-wizard.js'; import './mounted/mounted.js';
import { arenaNo } from '../../definitions/catalog.js';
import { PUSH } from '../../rules/gate-pushing.js';
const { MOBS, BOSS, LEVER2, BRIDGE, DOOR, CAVE, ROOF, RIM, LAST, ground, storey, stand, floorAt }=LAND, TOP=MOBS.length, FAR=270, SQUARE=12; // TOP: Sir Brightmane's number. FAR: past this x lies Kingsbell Square. SQUARE: how far one can go from its middle while he stands
// What a player can be doing in the scenes round the throne. Nobody moves by their own buttons then. What a new scene adds belongs in here, or a friend's browser refuses the host's state.
const SCENES=['crown','reign','kneel','roar','descend','loot','haul','dragged'];

export const KINGDOM={
  bridge:{ near:3.2 },           // how close one has to stand to the lever of the drawbridge, which works both ways and answers again once the bridge stands still
  doors:{ from:367.4, wide:3.6, lets:.55, ...PUSH }, // from here on, and this far from the middle, one can push the castle's doors. lets: the player lets go this long after the last shove. The rest is in gate-pushing.js, which both great gates share
  throne:{ near:2.6, most:3, arc:.35, strikes:.55, line:1 }, // near: how close to the king one gets the prompt. most: whoever attacks him from further off begins the end from this far in front of him. arc, strikes: a blow counts as one at him if he is this nearly ahead (a cosine) and at most this much further off than it reaches. A blow counts from 0.6 of the way to its hit, because without a lock a lunge can go past him. line: the same for a thrown weapon, how far it may pass from his middle, in metres
  // With friends, once the king is dead. asks: how many seconds the others have to choose, and then they bend the knee. take, kneel: the numbers for the map that mean the two answers. walk: how fast one goes to kneel. ready: seconds before the fight begins, fallen: and after it is decided.
  vow:{ asks:10, take:9, kneel:8, walk:1.9, ready:3, fallen:2.4 },
  hop:{ takes:.75, over:.9 },    // back over a wall on to a way: how many seconds it takes. Anything lower than over is an ordinary jump
};
// What a player has here besides Scout Island's, all numbers. up: the storey of the tower. su: the one of the place they are put back to. hop, heave: seconds since they began to climb over a wall, or to push the doors, or -1. hx, hy, hz: from where. jx, jy, jz: to where. top_: how high the wall is.
const OWN={ up:0, su:0, hop:-1, heave:-1, hx:0, hy:0, hz:0, jx:0, jy:0, jz:0, high:0, vow:0, row:-1 }, WORLD=['since','bridge','lift','doors','crown'];
// vow: 0 they haven't chosen, 1 they fight for the throne, 2 they bend the knee. row: their place among those who kneel, or -1.
// What happens once the king is dead: 0 nothing yet, 1 the others choose, 5 if anybody wants the crown, the challengers roar one after the other, then the first player steps down from the throne and roars too, 2 they fight, each against all others, 3 the last one standing takes the crown off the first player's body, drags the beaten ones to the platform and sits down, 4 the last shot. If nobody wants it, 4 comes right after 1. Asked for by Clarence: one who wants it is enough for a fight.
const ACT={ choose:1, fight:2, takes:3, last:4, roar:5 }, COURT={ act:0, span:0, reign:-1, heir:-1, fell:-1, prize:0, hauls:0, backs:0 };
const ROAD=trail({ land:LAND, objects:OBJECTS, map:arenaNo('kingdom'), tier:2, far:FAR, boss:PALADIN });
const far=(p, { at:[x,z] }) => Math.hypot(p.x-x,p.z-z), away=(x, z) => Math.hypot(x-CAVE.mid[0],z-CAVE.mid[1]), ease=x => { x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); }, mix=(a,b,k) => a+(b-a)*k;
const resting=i => ({ ...i, attack:false, block:false, rematch:false, dash:false, roll:false, jump:false, sprint:false, forward:0, side:0, map:0, tool:0, item:0, loose:true }); // nobody does anything while somebody takes the throne
const NOW={}; // the same object each time, because it is asked for very often

export class KingdomSim extends ROAD.Sim {
  // s.since: seconds since Sir Brightmane fell, or -1. s.bridge, s.lift, s.doors: seconds since the drawbridge began to come down, or to go up again, and since somebody laid hands on the doors, or -1. s.crown: seconds since somebody began to take the throne, see throne.js, or -1.
  // s.act: see ACT, and s.span: seconds since it began. s.reign: who sits on the throne, or -1. s.heir: who won the fight for it, or -1. s.fell: seconds since the fight for it was decided, or -1.
  // s.prize: where the winner of the fight gets the crown, 1 off the seat because whoever wore it has left, 2 they wear it already, 3 off the first player's body. s.hauls: the numbers of the players they drag away, one bit each. s.backs: the same for those who lie face up.
  begin(weapons) { super.begin(weapons); for (const k of WORLD) this.s[k]=-1; Object.assign(this.s,COURT); }
  arrive(i, w) { super.arrive(i,w); Object.assign(this.s.f[i],OWN,{ out:false }); }
  settle(k) { super.settle(k); const m=this.s.f[k+1]; m.up=MOBS[k].up||0; m.tied=MOBS[k].kind==='grandwizard'; } // tied: he never leaves the roof, not even by the stairs
  // The square holds everyone as long as he stands. What is open afterwards, see `after` in kingdom-endzone.js.
  get arena() { return !(this.s.since>=0); }
  get vows() { return KINGDOM.vow; } // the two answers to the question on the throne, as numbers for the map
  get freed() { const s=this.s; if (!(s.since>=0)) return null; NOW.bridge=s.bridge; NOW.lift=s.lift; NOW.doors=s.doors; return NOW; }
  get dry() { return true; }

  // ---------- the land ----------
  open(x, z, f) {
    if (x>FAR&&this.arena) return SQUARE-Math.hypot(x-BOSS.at[0],z-BOSS.at[1]); const up=f?.up||0; if (f?.tied&&!(away(x,z)<RIM.in&&LAND.deck(x,z,LAST)===ROOF.floor)) return -1;
    return LAND.open(x,z,this.through,false,this.freed,up)?1:-1; }
  bars(x, z, y, f) { return LAND.bars(x,z,y,this.through,f&&!(f.up===LAST&&away(x,z)>=RIM.out)?f.up||0:0); }
  // Whoever is on one floor of the tower can't get at somebody on another.
  shares(a, b) { return (a.up||0)===(b.up||0)||this.level(a,b); }
  // Beside the ways one can be anywhere but in something, and where the hill ends one falls.
  passes(x, z, f) { return super.passes(x,z,f)||!!f.out&&!LAND.lost(x,z)&&this.bears(x,z,f); } // also over the land beside the ways, for somebody who is out there
  bears(x, z, f) { if (this.open(x,z,f)>0) return true; if (!f?.out) return false; const h=stand(f,x,z); return h<90&&!this.bars(x,z,h,f); }
  holds(x, z, top, f) {
    if (top) return true; if (x>FAR&&this.arena) return false; if (f?.up||away(x,z)<CAVE.r) return this.open(x,z,f)>0; if (!f?.out) return super.holds(x,z,top,f); if (LAND.lost(x,z)) return true; // there is no staying, see lands
    const d=floorAt(x,z).d; if (d<=0) return this.open(x,z,f)>0; const w=LAND.wild(x,z,f.aloft?f.base+soar(f)+.5:-1e9); if (w.slip||w.h>90) return false; return d<1.05||super.holds(x,z,top,f); }
  // Over an edge: off the wall round the roof, down the hill, or off the watch platform. Everywhere else a wall stands at the edge of a way.
  ledge(f, x, z, a, y) {
    if (this.bars(x,z,y,f)||!this.may(f,x,z)) return false; const h=stand(f,x,z); return h<=y-.4||h<=y+.05&&h-stand(f,x+Math.sin(a)*.45,z+Math.cos(a)*.45)>.75; }
  // From a way nobody gets out over the wall beside it. One comes out there only from above.
  may(f, x, z) { return f.out||(f.up===LAST?away(x,z)>RIM.in-.45||this.open(x,z,f)>0:this.open(x,z,f)>0); }
  keep(f, inside=0) {
    // Besides fighters there are thrown weapons. They have to stay in the square.
    if (f.lx===undefined) { if (f.x>FAR&&this.arena) { const x=f.x-BOSS.at[0], z=f.z-BOSS.at[1], r=Math.hypot(x,z), most=SQUARE-inside; if (r>most) { f.x=BOSS.at[0]+x*most/r; f.z=BOSS.at[1]+z*most/r; } } return; }
    super.keep(f,inside); if (f.up===undefined) return; const up=storey(f.x,f.z,f.up); if (f.up===LAST&&!up&&f.out!==undefined) f.out=true; f.up=up; if (!f.out||f.aloft) return;
    if (this.open(f.x,f.z,f)>0) f.out=false;
    else if (LAND.lost(f.x,f.z)&&f.state!=='dead') { this.set(f,'jump',{ queued:-9 }); Object.assign(f,{ t:JUMP.leave, air:JUMP.launch/JUMP.gravity, dive:-1, aloft:true, off:false, sunk:0, vx:0, vz:0 }); f.base=stand(f)-soar(f); this.say('sink',{ sea:LAND.ravine(f.x,f.z)<5 }); } }
  // Where somebody is put back who falls off the map: also which storey that was.
  footing(f, x, z) { if (f.out&&LAND.lost(x,z)||!this.bears(x,z,f)||Math.hypot(f.sx-x,f.sz-z)<6&&Math.abs(ground(f.sx,f.sz,f.su)-stand(f,x,z))<2.5) return [f.sx,f.sz]; f.su=f.up; return [x,z]; }
  minds(p) { if (this.s.tick%10===0&&p.state==='free'&&p.air<0&&!(p.out&&LAND.lost(p.x,p.z))&&this.bears(p.x,p.z,p)&&this.holds(p.x,p.z,false,p)) { p.sx=p.x; p.sz=p.z; p.su=p.up; } }
  fetchBack(p) { const was=p.sunk>=0&&p.aloft&&p.state!=='dead'; super.fetchBack(p); if (!was||p.sunk>=0) return; p.up=p.su; p.out=false; p.out=!p.up&&this.open(p.x,p.z,p)<=0; }

  // ---------- back over a wall on to a way ----------
  // Out there the button for jumping also takes one over the wall beside a way, however high it is.
  stoop(i) { const p=this.p; if (p.out&&i.jump&&p.state==='free'&&p.air<0&&!p.held_&&this.climbs()) return { ...i, jump:false, attack:false, block:false, dash:false, roll:false, forward:0, side:0 }; return super.stoop(i); }
  climbs() {
    const p=this.p, y=stand(p), to=LAND.over(p.x,p.z,p.face,this.through); if (!to||to[2]<y+KINGDOM.hop.over||this.open(to[0],to[1],{ up:0 })<=0) return false;
    Object.assign(p,{ hop:0, hx:p.x, hy:y, hz:p.z, jx:to[0], jz:to[1], jy:ground(to[0],to[1]), high:to[2], low:false, sip:-1, trig:-1 }); this.set(p,'jump',{ queued:-9, sprint:false }); this.say('jump'); return true; }
  hops() {
    const p=this.p, N=KINGDOM.hop; p.hop+=STEP; const u=Math.min(1,p.hop/N.takes), most=Math.max(p.high,p.hy+.6), y=u<.45?p.hy+(most-p.hy)*(1-(1-u/.45)**2):most+(p.jy-most)*((u-.45)/.55)**2;
    p.x=p.lx=mix(p.hx,p.jx,u); p.z=p.lz=mix(p.hz,p.jz,u); p.vx=p.vz=0; Object.assign(p,{ aloft:true, sunk:-1, dive:-1, air:JUMP.launch/JUMP.gravity, t:Math.min(JUMP.land,JUMP.leave+u*(JUMP.land-JUMP.leave)) }); p.base=y-soar(p);
    if (u<1) return; Object.assign(p,{ hop:-1, aloft:false, out:false, up:0, air:-1, sink:0, skid:0 }); this.set(p,'free',{ queued:-9, want:'', clip:'' }); this.say('land'); }
  // ---------- the doors of the castle ----------
  // The player walks up, lays both hands on the leaves and strains, then walks them open step by step and gives them a last shove. s.doors begins when the hands are on them.
  heaves() {
    const p=this.p, s=this.s, N=KINGDOM.doors, turn=Math.atan2(Math.sin(Math.PI/2-p.hy),Math.cos(Math.PI/2-p.hy)); p.heave+=STEP; p.t+=STEP; const t=p.heave-N.comes, over=t-DOOR.strain-DOOR.push, x=DOOR.x+LAND.handAt(Math.min(LAND.doorAt(Math.max(0,t)),DOOR.slip))[0]-N.reach;
    if (t>0&&s.doors<0) { s.doors=0; this.say('doors'); } if (t<=0) { const k=ease(p.heave/N.comes); p.x=mix(p.hx,x,k); p.z=mix(p.hz,0,k); } else if (over<0) { p.x=x; p.z=0; } p.face=p.hy+turn*ease(p.heave/.6); p.lx=p.x; p.lz=p.z; p.vx=p.vz=0;
    if (over>N.lets) { p.heave=-1; this.set(p,'free',{ queued:-9, want:'', clip:'' }); } }
  // ---------- the king and his throne ----------
  // Whom the camera shows, for everyone: the player who takes the throne, and at the very end the one who has it. Otherwise -1.
  get kinged() { const s=this.s; return s.act===ACT.roar?this.roaring[0]:s.act===ACT.last?s.f[s.reign]?.gone?-1:s.reign:s.act===ACT.takes?s.heir:s.crown>=0&&!s.act?this.crew.find(i => s.f[i].state==='crown')??-1:-1; }
  get closing() { return this.s.act===ACT.last?this.s.span:-1; } // seconds since the last shot began, or -1
  // Those who fight for the crown. The first player is one of them as soon as anybody else wants it.
  get rivals() { const { reign, f }=this.s, L=this.seats.filter(i => i!==reign&&f[i].vow===1&&!f[i].gone); return f[reign]?.vow===1&&!f[reign].gone?[...L,reign]:L; } // the first player comes last
  // Who roars, for how many seconds already, and as which of them. Before their own turn the first player steps down from the throne, and the seconds are below zero.
  get roaring() { const L=this.rivals, last=L.length-1, t=this.s.span-STEP+1e-6, k=Math.min(last,Math.floor(t/ROAR.each)), own=L[last]===this.s.reign&&k===last; return [L[k]??-1,t-k*ROAR.each-(own?ROAR.down:0),k]; }
  // What the winner does, see reapAt in throne.js, and whom they drag away.
  get felled() { return this.seats.filter(i => this.s.hauls>>playerAt(i)&1); }
  // Does this one lie face up? For each of the beaten it is as likely as not, asked for by Clarence. It comes from the moment the fight ended, so it is the same on every screen.
  upturned(i) { return !!(this.s.backs>>playerAt(i)&1); }
  toss(i) { let h=Math.imul(this.s.tick+1,0x9E3779B1)^Math.imul(playerAt(i)+1,0x85EBCA6B); h=Math.imul(h^h>>>16,0x7FEB352D); h=Math.imul(h^h>>>15,0x846CA68B); return (h^h>>>16)&1; }
  get reaping() { const s=this.s; return s.act===ACT.takes?reapAt(s.span-STEP,s.prize===3,this.felled.length):['',0,0]; }
  get how() { const s=this.s; return s.heir<0?0:s.prize===1?1:2; } // which way they sit down, see playerStands
  get fights() { return this.s.act===ACT.fight; }
  // Does this player still have to choose? And how many seconds are left for it.
  get asked() { const s=this.s, p=this.p; return s.phase==='fight'&&s.act===ACT.choose&&!p.vow&&!p.gone&&this.me!==s.reign; }
  get left_() { return Math.max(0,KINGDOM.vow.asks-this.s.span); }
  get dais() { return ground(...place(2)); }
  // One press in front of the king begins it, and so does any attack on him: a blow, a thrown weapon, the shotgun.
  crowns() {
    const p=this.p, s=this.s, [f,z]=front(p.x,p.z), a=Math.atan2(z,Math.max(.1,f)), d=Math.min(Math.hypot(f,z),KINGDOM.throne.most), near=Math.max(d*Math.cos(a),1.1); if (s.crown>=0||s.phase!=='fight') return;
    const [x,y]=place(near,Math.max(-2,Math.min(2,d*Math.sin(a)))); Object.assign(p,{ x, z:y, lx:x, lz:y, hx:x, hz:y, hy:p.face, vx:0, vz:0, slide:0, armed:true, flyFor:-1, restAt:-1, aloft:false, air:-1, sink:0, skid:0, pause:0, low:false, sip:-1, trig:-1, heave:-1 });
    this.set(p,'crown',{ block:false, sprint:false, queued:-9, want:'', clip:'' }); s.crown=0; this.say('crown',{ w:p.w }); }
  // Does what this player does now strike the king?
  strikes(p) {
    const N=KINGDOM.throne, [x,z]=place(0), dx=x-p.x, dz=z-p.z, d=Math.hypot(dx,dz), ahead=(dx*Math.sin(p.face)+dz*Math.cos(p.face))/(d||1);
    if (p.flyFor>=0) { const u=Math.sin(p.flyA), v=Math.cos(p.flyA), X=x-p.flyX, Z=z-p.flyZ, along=X*u+Z*v; if (along>0&&Math.abs(X*v-Z*u)<=N.line&&Math.max(flight(p.w,p.flyFor).along,p.restAt>=0?(p.restX-p.flyX)*u+(p.restZ-p.flyZ)*v:0)>=along-1.5) return true; }
    if (p.trig>=0&&p.fired&&p.trig<ISLAND.gun.free) return d-RULES.radius<=ISLAND.gun.far&&Math.acos(Math.min(1,ahead))<=ISLAND.gun.arc+Math.asin(Math.min(1,RULES.radius/Math.max(d,.01)));
    if (p.state!=='attack'||p.move==='throw') return false; const m=this.judge(p.mark).move(p); return !!m&&p.t>=(m.ahead??m.hit)*.6&&p.t<=m.end+1e-6&&d<=m.reach+N.strikes&&ahead>=N.arc; }
  // One step of it. Friends who are in the hall step aside and watch.
  crowned() {
    const p=this.p, s=this.s, k=playerStands(s.crown,[...front(p.hx,p.hz),p.hy],ARMS[p.w].type,this.how), [x,z]=place(k.f,k.z); p.t+=STEP; p.vx=p.vz=0; p.x=p.lx=x; p.z=p.lz=z; p.face=k.yaw;
    if (s.act||s.phase!=='fight'||s.crown>1.4) return; for (const i of this.crew) { const q=s.f[i], [a,b]=place(...WATCH[playerAt(i)]); if (q===p||q.x<396||q.state==='dead'||q.gone) continue; if (q.state!=='free') this.set(q,'free',{ block:false, queued:-9, want:'', clip:'' }); const u=1-Math.exp(-STEP*5); q.x=q.lx=mix(q.x,a,u); q.z=q.lz=mix(q.z,b,u); q.vx=q.vz=0; q.face=Math.atan2(place(0)[0]-q.x,place(0)[1]-q.z); } }
  // Once the player sits, the others choose, if there are any, and otherwise comes the last shot.
  ends() {
    const s=this.s, i=this.kinged; if (s.phase!=='fight'||s.crown<0) return; if (i<0) return this.closes(); if (s.crown<THRONE.total) return; s.crown=THRONE.total; s.reign=i; this.set(s.f[i],'reign');
    const rest=this.crew.filter(j => j!==i); this.acts(rest.length?ACT.choose:ACT.last); for (const j of rest) { const [f,z]=WATCH[playerAt(j)]; this.stage(j,f,z,Math.atan2(f,-z)); } }
  // The end of the level. It comes at once if whoever has the throne leaves the game.
  // In a Run the last shot goes on without a cut: everybody is taken away to the next map as they sit, kneel and lie there, asked for by Clarence.
  closes() { const s=this.s; if (this.opts.run) return this.departs(Math.max(0,s.reign)); s.winner=s.last=0; s.wins[0]++; s.phase='end'; s.t=0; this.events.push({ kind:'ko', by:0, vs:TOP, tick:s.tick }); }
  acts(n) { const s=this.s; if (s.act===ACT.fight) for (const i of this.seats) Object.assign(s.f[i],{ trig:-1, foe:TOP, mark:TOP, prey:-1, hitBy:-1, posture:0 }); s.act=n; s.span=0; s.fell=-1; this.events.push({ kind:'act', by:Math.max(0,s.reign), vs:Math.max(0,s.reign), act:n, tick:s.tick }); }
  // Puts a player somewhere in the hall, on their feet and as good as new, wherever they were and whatever they did.
  stage(i, f, z, face) {
    const p=this.s.f[i], [x,y]=place(f,z); Object.assign(p,{ x, z:y, lx:x, lz:y, sx:x, sz:y, face, up:0, su:0, out:false, top:false, fresh:false, shot:-1, hop:-1, heave:-1, aloft:false, off:false, hard:false, air:-1, dive:-1, sink:0, skid:0, sunk:-1, vx:0, vz:0, slide:0, pause:0, low:false, sip:-1, trig:-1, held_:false, backed:false,
      health:this.most(p), posture:0, armed:true, flyFor:-1, restAt:-1, struck:0, lockUntil:-9, guardLock:-9, guardUntil:-9, riposteTill:-9, ...rested(this.s.now), prey:-1, hitBy:-1, foe:TOP, mark:TOP }); this.set(p,'free',{ block:false, sprint:false, queued:-9, want:'', clip:'' }); }
  // ---------- who else wants the throne ----------
  // From here on nothing else in the level goes on.
  courtly(input) {
    const s=this.s, on=ACT, T=KINGDOM.vow, F=s.f, crew=this.crew; s.span+=STEP; if (F[s.reign]?.gone&&(s.act===on.choose||s.act===on.last)) return this.closes(); if (s.act!==on.fight) { s.now+=STEP; for (const i of crew) F[i].flash+=STEP; } for (const i of crew) if (['reign','kneel'].includes(F[i].state)||F[i].state==='dead'&&s.act!==on.fight) F[i].t+=STEP;
    const kneeling=crew.filter(i => F[i].vow===2), takers=this.rivals; for (const i of kneeling) this.bends(F[i]);
    if (s.act===on.choose) {
      for (const i of crew) { const p=F[i]; if (i===s.reign) continue; if (!p.vow) { const map=input[playerAt(i)].map, vow=map===T.take?1:map===T.kneel||s.span>=T.asks?2:0; if (vow) { p.vow=vow; if (vow===2) p.row=this.seats.filter(j => F[j].row>=0).length; this.as(i,() => this.say('vow',{ vow })); } } if (p.vow!==2) p.t+=STEP; }
      if (crew.some(i => i!==s.reign&&!F[i].vow)) return; if (takers.length) this.roars(); else if (crew.every(i => F[i].state!=='free')) this.acts(on.last); return; }
    if (s.act===on.roar) {
      const [i,t]=this.roaring; if (i<0) return this.closes(); if (takers.length===1&&F[i].state==='reign') return this.acts(on.last); // all the challengers have left
      if (t<0) this.descends(t+ROAR.down); else if (F[i].state!=='roar') this.set(F[i],'roar'); /* the first player roars where the steps end, because the camera doesn't stop in between */ for (const j of takers) if (F[j].state==='roar') F[j].t=j===i?Math.max(0,t):0; if (Math.abs(t-ROAR.bursts)<STEP/2) this.as(i,() => this.say('roar'));
      if (t>=ROAR.each) this.duels(takers); return; }
    if (s.act===on.fight) {
      (this.fight??=new ThroneFight(this)).run(input,takers.map(playerAt),s.span<T.ready); const up=takers.filter(i => F[i].state!=='dead'); if (s.span<T.ready||up.length>1) return; s.fell=Math.max(0,s.fell)+STEP; if (s.fell<T.fallen) return;
      if (up.length) this.usurps(up[0]); else if (takers.length) this.duels(takers); else this.closes(); return; } // if the last ones fall together they fight again
    if (s.act===on.takes) {
      const p=F[s.heir], [what,t]=this.reaping; if (p.gone) return this.closes(); if (what!=='sits') return this.reaps(p,what,t);
      if (p.state!=='crown') this.homes(); s.crown+=STEP; this.as(s.heir,() => this.crowned());
      if (s.crown>=THRONE.total) { s.crown=THRONE.total; s.reign=s.heir; this.set(p,'reign'); this.acts(on.last); } return; }
    for (const i of kneeling) if (F[i].state==='free') { [F[i].x,F[i].z]=place(...KNEEL[F[i].row]); this.kneelsDown(F[i]); } if (s.span>=THRONE.finale) this.closes(); }
  // One step of the way to the place beside the throne, and down on one knee there.
  bends(p) {
    if (p.state!=='free') return; const [x,z]=place(...KNEEL[p.row]), dx=x-p.x, dz=z-p.z, d=Math.hypot(dx,dz), v=KINGDOM.vow.walk; p.t+=STEP; if (d<=v*STEP) { p.x=x; p.z=z; return this.kneelsDown(p); }
    p.vx=dx/d*v; p.vz=dz/d*v; p.x+=p.vx*STEP; p.z+=p.vz*STEP; p.lx=p.x; p.lz=p.z; const off=Math.atan2(dx,dz)-p.face; p.face+=Math.atan2(Math.sin(off),Math.cos(off))*(1-Math.exp(-STEP*8)); }
  kneelsDown(p) { p.vx=p.vz=0; p.lx=p.x; p.lz=p.z; p.face=Math.atan2(place(0)[0]-p.x,-p.z); this.set(p,'kneel'); }
  // Whoever has the crown fights for it like everybody else, and wears it meanwhile. They stay on the throne until all the others have roared.
  roars() { const { f, reign }=this.s; f[reign].vow=1; const all=this.rivals, rest=all.filter(i => i!==reign); this.acts(ACT.roar); this.circle(all,rest); for (const i of rest) this.set(f[i],'roar'); }
  // t: seconds since the first player began to get up.
  descends(t) {
    const p=this.s.f[this.s.reign], k=stepsDown(t); if (p.state!=='descend') { this.set(p,'descend'); this.as(this.s.reign,() => this.say('descend')); } p.t=t; [p.x,p.z]=place(k.f,k.z); p.lx=p.x; p.lz=p.z; p.face=k.yaw; }
  duels(all) { this.acts(ACT.fight); this.circle(all); all.forEach((i,k) => { const p=this.s.f[i]; p.foe=p.mark=all[(k+1)%all.length]; }); for (const i of all) this.as(i,() => this.say('round')); }
  // They stand in a circle in the middle of the hall and look at each other, the last of them nearest to the throne. who: the ones who are put there now.
  circle(all, who=all) {
    all.forEach((i,k) => { if (!who.includes(i)) return; const a=Math.PI+(k+1)*2*Math.PI/all.length, f=(RING.from+RING.to)/2; this.stage(i,f+4.4*Math.cos(a),3.6*Math.sin(a),0); const p=this.s.f[i], [x]=place(f); p.face=Math.atan2(x-p.x,-p.z); }); }
  // The last one standing comes for the crown.
  usurps(i) {
    const s=this.s, old=s.f[s.reign], fallen=this.rivals.filter(j => j!==i); this.acts(ACT.takes); s.heir=i; s.prize=i===s.reign?2:old.gone?1:3; s.hauls=fallen.reduce((n,j) => n|1<<playerAt(j),0); s.backs=fallen.reduce((n,j) => n|this.toss(j)<<playerAt(j),0); this.stage(i,THRONE.from,0,Math.PI/2);
    if (s.prize!==3) return; let [f,z]=front(old.x,old.z); f=Math.min(21,Math.max(9,f)); z=Math.min(2.6,Math.max(-2.6,z)); this.lays(old,f,z,-1); // where there is room for the winner and the camera
    // Whoever lies in the way of the two is moved behind the first player, away from the camera. Nobody sees it, because the picture changes just then.
    const far=z>0?1:-1; let n=0; for (const j of fallen) { const q=s.f[j], [a,b]=front(q.x,q.z); if (q===old||a>f+2.4||a<f-6||(b-z)*far>1.6) continue; [q.x,q.z]=place(f+2.9+1.3*n++,z+far*.6); q.lx=q.x; q.lz=q.z; } }
  // One of the beaten on the floor, with the head towards the throne. t: seconds since they are dragged, or -1.
  lays(p, f, z, t) { if (p.state!=='dragged') this.set(p,'dragged'); p.t=t; [p.x,p.z]=place(f,z); p.lx=p.x; p.lz=p.z; p.vx=p.vz=0; p.face=this.upturned(this.s.f.indexOf(p))?-Math.PI/2:Math.PI/2; }
  // One step of what the winner does before they sit down.
  reaps(p, what, t) {
    const s=this.s, at=(f, z, face) => { [p.x,p.z]=place(f,z); p.lx=p.x; p.lz=p.z; p.face=face; }; if (p.state!==what||t<STEP/2) { this.set(p,what); this.as(s.heir,() => this.say(what)); } p.t=t;
    if (what==='loot') { const q=s.f[s.reign], [f,z]=front(q.x,q.z); return at(looter(t,f,this.upturned(s.reign)),z,-Math.PI/2); }
    const L=this.felled; L.forEach((i,k) => { const d=dragged(t,L.length,k,this.upturned(i)); this.lays(s.f[i],d.f,d.z,t); if (Math.abs(d.fell)<STEP/2) this.as(s.heir,() => this.say('drops')); }); at(hauled(t),0,Math.PI/2); }
  // And then to the throne, and the beaten lie where they are to be found from now on.
  homes() { const s=this.s, i=s.heir, how=this.how, T=THRONE; this.felled.forEach((j,k) => { const r=rests(k,this.upturned(j)); this.lays(s.f[j],r.f,r.z,REAP.haul); s.f[j].face=r.yaw; }); this.stage(i,how>1?T.walk:T.from,0,Math.PI/2); const p=s.f[i]; Object.assign(p,{ hx:p.x, hz:p.z, hy:p.face }); this.set(p,'crown'); s.crown=how>1?T.back:0; this.as(i,() => this.say('crown',{ w:p.w, again:how })); }
  // ---------- what the screen and the camera ask during the fight ----------
  rival(i) { return this.fights&&playerAt(i)>=0&&this.s.f[i]?.vow===1&&!this.s.f[i].gone; }
  stands(i) { return this.rival(i)?this.s.f[i].state!=='dead':super.stands(i); }
  judge(i) { return this.rival(i)?(this.pair??=new ThronePair(this)).of(this.s,this.p,this.s.f[i]):super.judge(i); }
  targets() { if (!this.s.act) return super.targets(); return this.rival(this.me)?this.seats.filter(i => i!==this.me&&this.stands(i)):[]; }
  quarry(i) { return this.s.act?i===this.me?this.targets():[]:super.quarry(i); }
  airy(f, x, z) { return this.fights&&this.fight?this.fight.open(x,z)>0:super.airy(f,x,z); }
  side(i) { return this.rival(i)?10+playerAt(i):super.side(i); }
  dist(i=this.me) { return this.fights&&playerAt(i)>=0?this.as(i,() => { const p=this.p, q=this.s.f[p.foe]; return Math.hypot(p.x-q.x,p.z-q.z); }):super.dist(i); }
  aims(f, foe, yaw) { const i=this.s.f.indexOf(foe); return this.rival(i)?this.judge(i).aims(f,foe,yaw):super.aims(f,foe,yaw); }
  kneels(f, foe, ang) { const i=this.s.f.indexOf(foe); return this.rival(i)?this.stands(i)&&this.judge(i).kneels(f,foe,ang):super.kneels(f,foe,ang); }
  kneeler(ang) { return this.fights?this.targets().find(i => this.kneels(this.p,this.s.f[i],ang))??-1:super.kneeler(ang); }
  // The shotgun hits everyone in front of it in the fight, unless they are dodging just then.
  coned(face) {
    if (!this.fights) return super.coned(face); const p=this.p, N=ISLAND.gun, way=face??p.face, w=RULES.radius;
    return this.targets().filter(i => { const q=this.s.f[i], d=Math.hypot(q.x-p.x,q.z-p.z), a=Math.atan2(q.x-p.x,q.z-p.z)-way; return d-w<=N.far&&Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))<=N.arc+Math.asin(Math.min(1,w/Math.max(d,.01)))&&!this.judge(i).dodged(p,ARMS[p.w].M.shotgun); }); }
  pellets(i) { if (this.fights) this.fight.shot(this.me,i); else super.pellets(i); }
  inView(i) { return this.rival(i)||super.inView(i); }
  step(input) {
    if (this.s.act&&this.beams>=0) { this.s.now+=STEP; return; } // nobody moves any more while they are taken away
    if (this.s.act&&this.s.phase==='fight') return this.courtly(input); const s=this.s, still=s.crown>=0&&s.phase==='fight'; super.step(still?input.map(resting):input); if (s.phase!=='fight') return;
    if (s.crown<0&&s.since>=0&&s.doors>=0) for (const i of this.crew) { const p=s.f[i]; if (s.crown<0&&p.x>380&&!p.up&&p.state!=='dead'&&!this.rides(p)&&this.strikes(p)) this.as(i,() => this.crowns()); } this.ends(); }
  rides(p) { return p.shot>=0||p.hop>=0||p.heave>=0||SCENES.includes(p.state); }
  get scenes() { return SCENES; } // the other browsers accept them too, see validIsland in session.js
  carried() { const p=this.p; if (p.shot>=0) this.shoot(); else if (p.hop>=0) this.hops(); else if (p.state==='crown') this.crowned(); else if (p.heave>=0) this.heaves(); }

  // ---------- the enemies ----------
  bind(J, k) {
    super.bind(J,k); const me=() => this.s.f[k+1]; if (MOBS[k].kind==='grandwizard') J.spots=ROOF.spots.map(([x,z]) => ({ x, z }));
    if (J.floor) J.floor=(x,z) => { const n=me().up; return ground(x,z,n&&away(x,z)<(n===LAST?RIM.out:CAVE.r)?n:0); }; } // the floor of his own storey, also round the tower
  // Once everybody is beaten, Sir Brightmane stays the one the player's blows are reckoned against. It has to be somebody.
  closest(list) { const i=super.closest(list); return i<0?TOP:i; }
  // Whom the camera and the effects of a giant are about.
  get giant() { const p=this.p; return p.shot>=0||this.atTop?TOP:this.s.f[p.foe]?.giant?p.foe:TOP; }

  // ---------- chests, levers, doors ----------
  // In the square with him, and for a moment after he has fallen, so that the end of the fight is seen and heard.
  get atTop() { const s=this.s, p=this.p; return p.top||s.since>=0&&s.since<6&&p.x>FAR&&p.shot<0; }
  // Is somebody on the drawbridge, or over it?
  get crossed() { return this.crew.some(i => { const { x, z, state }=this.s.f[i]; return state!=='dead'&&x>BRIDGE.from-.6&&x<BRIDGE.hinge[0]+1&&Math.abs(z-BRIDGE.z)<BRIDGE.w+.8; }); }
  get usable() { return super.usable&&!this.p.aloft&&!this.s.act; }
  // Besides the chests and the lever of the shortcut: the lever of the drawbridge, the doors of the castle, and the throne.
  get other() {
    const s=this.s, p=this.p, after=this.freed; if (p.up||!after) return '';
    if (LAND.bridgeStill(after)&&far(p,LEVER2)<=KINGDOM.bridge.near) return s.bridge>=0&&this.crossed?'busy':'bridge'; const N=KINGDOM.doors; if (s.doors<0&&!this.crew.some(i => s.f[i].heave>=0)&&p.x>N.from&&p.x<DOOR.x&&Math.abs(p.z)<N.wide) return 'doors';
    const [f,z]=front(p.x,p.z); return s.doors>=0&&s.crown<0&&f>.6&&Math.hypot(f-1.4,z)<=KINGDOM.throne.near?'throne':''; }
  get prompts() { return { bridge:this.s.bridge<0?'Lower the drawbridge':'Raise the drawbridge', busy:'Somebody is on the drawbridge', doors:'Push the doors open', throne:'Take the throne' }; }
  get news() { const t=this.s.since; return t>=.7&&t<5.5?'freed':''; }
  uses(what) {
    const s=this.s, p=this.p; if (what==='bridge') { const raise=s.bridge>=0; s[raise?'lift':'bridge']=0; this.say('lever',{ bridge:raise?'up':'down' }); }
    else if (what==='doors') { Object.assign(p,{ heave:0, hx:p.x, hz:p.z, hy:p.face, low:false, sip:-1, trig:-1 }); this.set(p,'push',{ block:false, sprint:false, queued:-9, want:'' }); } else if (what==='throne') this.crowns(); }
  clocks() {
    const s=this.s; for (const k of WORLD) if (s[k]>=0&&s[k]<99) { const was=s[k]; s[k]+=STEP; if (k==='bridge'&&was<4.8&&s[k]>=4.8) this.events.push({ kind:'thump', by:0, vs:0, tick:s.tick }); } if (s.lift>=BRIDGE.time) s.bridge=s.lift=-1;
    if (!this.stands(TOP)&&s.since<0) this.frees(); }
  // ---------- once Sir Brightmane is beaten ----------
  // That isn't the end: the way back and the castle open. It ends on the throne, or when the player falls who is on their own.
  get won() { return false; }
  get cleared() { return this.s.since>=0; }
  frees() { const s=this.s; s.since=0; for (const i of this.seats) { s.f[i].top=s.f[i].fresh=false; } this.events.push({ kind:'freed', by:0, vs:TOP, tick:s.tick }); }
  // What a state that comes over the network has to hold besides Scout Island's.
  sound(s, us) { const storeys=f => Number.isInteger(f.up)&&f.up>=0&&f.up<=LAST; return super.sound(s,us)&&WORLD.every(k => Number.isFinite(s[k]))&&[s.act,s.reign,s.heir,s.prize,s.hauls,s.backs].every(Number.isInteger)&&s.prize>=0&&s.prize<=3&&s.hauls>=0&&s.hauls<16&&s.backs>=0&&s.backs<16&&s.act>=0&&s.act<=ACT.roar&&[s.span,s.fell].every(Number.isFinite)&&[s.reign,s.heir].every(i => i===-1||playerAt(i)>=0&&!!s.f[i])&&(s.act?s.reign>=0:true)&&(s.act!==ACT.takes||s.heir>=0)&&us.every(p => [0,1,2].includes(p.vow)&&Number.isInteger(p.row)&&p.row<KNEEL.length&&(p.vow!==2||p.row>=0))&&s.f.every(storeys)&&us.every(p => Object.keys(OWN).every(k => Number.isFinite(p[k]))&&storeys({ up:p.su })&&typeof p.out==='boolean'); }
}
export const { seat, playerAt, clear }=ROAD;
opens('kingdom',{ Sim:KingdomSim, seat });
