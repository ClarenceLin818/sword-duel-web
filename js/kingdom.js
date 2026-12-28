// Kingsbell Road: one player, or up to four friends, on the way from the fields up to Sir Brightmane, past Knights, Wizards and two Mounted Knights.
// The rules are Scout Island's (island.js), and nothing is carried over from the other levels. What is different is here: a tower with floors above each other, land beside the ways that one gets on to by jumping down, a shortcut with a lever, two chests, and what opens once Sir Brightmane is beaten: a drawbridge back and the doors of his castle.
import { LEVELS } from './levels.js';
import { STEP, JUMP, soar } from './sim.js';
import { ISLAND, trail, sidesOf } from './island.js';
import { PALADIN, SPEARS, PaladinSim } from './paladin.js';
import { KnightSim } from './knight.js';
import { WizardSim } from './wizard.js';
import { GrandWizardSim } from './grandwizard.js';
import { MountedSim, wakes } from './mounted.js';
import { scoutBot } from './scout.js';
import { OBJECTS } from './kingdom-objects.js';
import * as LAND from './kingdom-map.js';
const { MOBS, BOSS, CHEST, CHEST2, LEVER, LEVER2, GATES, GATE, BRIDGE, DOOR, CAVE, ROOF, RIM, THRONES, LAST, ground, storey, stand, floorAt }=LAND, TOP=MOBS.length, FAR=270, SQUARE=12; // TOP: Sir Brightmane's number. FAR: past this x lies Kingsbell Square. SQUARE: how far one can go from its middle while he stands

export const KINGDOM={
  lever:{ near:2.2, opens:.8 },  // how close the player has to stand to pull it, and how many seconds later one can go through the gates
  bridge:{ near:3.2 },           // the same for the lever of the drawbridge, which works both ways and answers again once the bridge stands still
  doors:{ from:367.4, wide:3.6, comes:.9, lets:.55, reach:.60 }, // from here on, and this far from the middle, one can push the castle's doors. comes: seconds until the hands are on them. lets: the player lets go this long after the last shove. reach: how far in front of the player the hands are
  throne:{ near:2.6 },           // how close to the big throne one can end the level
  hop:{ takes:.75, over:.9 },    // back over a wall on to a way: how many seconds it takes. Anything lower than over is an ordinary jump
  throws:1.1,                    // a Wizard whom nobody can reach, because he stands higher or lower, casts again after this many seconds at the latest. See decide
};
// What a player has here besides Scout Island's, all numbers. up: the storey of the tower. su: the one of the place they are put back to. hop, heave: seconds since they began to climb over a wall, or to push the doors, or -1. hx, hy, hz: from where. jx, jy, jz: to where. top_: how high the wall is.
const OWN={ up:0, su:0, hop:-1, heave:-1, hx:0, hy:0, hz:0, jx:0, jy:0, jz:0, high:0 }, WORLD=['lever','small','since','bridge','lift','doors'];
const ROAD=trail({ land:LAND, objects:OBJECTS, map:5, far:FAR, boss:PALADIN, chests:[CHEST,CHEST2],
  keeps:{ more:false, take2:-1 }, // more: they have the fourth healing pot. take2: seconds since they picked it up, or -1
  kinds:{ knight:{ name:'Knight', Sim:KnightSim, bot:scoutBot }, wizard:{ name:'Wizard', Sim:WizardSim, throws:true, wide:.40, tall:1, wakes:(m,now) => { m.leapAt=now+.6; } },
    grandwizard:{ name:'Grand Wizard', Sim:GrandWizardSim, throws:true, wide:.44, tall:1.15, wakes:(m,now) => { m.leapAt=now+.6; m.stormAt=now+4; m.streamAt=now+7; m.blinkAt=now+1; } }, mounted:{ name:'Mounted Knight', Sim:MountedSim, wide:.75, tall:1.45, turns:2.6, wakes },
    bright:{ name:PALADIN.name, Sim:PaladinSim, wide:PALADIN.radius, wakes:(m,now) => { m.spearsAt=now+SPEARS.first; } } } });
// The two gates of the shortcut as something nobody can look through, while they are shut.
let bars; const barred=() => bars??=sidesOf(GATES.map(({ at:[x,z], dir:[u,w] }) => [0,1,x,ground(x,z)+GATE[2]/2,z,0,Math.atan2(w,u)*180/Math.PI,0,...GATE]));
const far=(p, { at:[x,z] }) => Math.hypot(p.x-x,p.z-z), away=(x, z) => Math.hypot(x-CAVE.mid[0],z-CAVE.mid[1]), ease=x => { x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); }, mix=(a,b,k) => a+(b-a)*k;
const NOW={}; // the same object each time, because it is asked for very often

export class KingdomSim extends ROAD.Sim {
  // s.lever: seconds since somebody pulled it, or -1. s.small: the same for the small chest. s.since: seconds since Sir Brightmane fell, or -1. s.bridge, s.lift, s.doors: seconds since the drawbridge began to come down, or to go up again, and since somebody laid hands on the doors, or -1.
  begin(weapons) { super.begin(weapons); for (const k of WORLD) this.s[k]=-1; }
  arrive(i, w) { super.arrive(i,w); Object.assign(this.s.f[i],OWN,{ out:false }); }
  settle(k) { super.settle(k); const m=this.s.f[k+1]; m.up=MOBS[k].up||0; m.tied=MOBS[k].kind==='grandwizard'; } // tied: he never leaves the roof, not even by the stairs
  get costs() { return LEVELS.costs.kingdom; }
  get through() { return this.s.lever>=KINGDOM.lever.opens; }
  get shut() { return this.through?[]:barred(); }
  // The square holds everyone as long as he stands. What is open afterwards, see `after` in kingdom-map.js.
  get arena() { return !(this.s.since>=0); }
  get freed() { const s=this.s; if (!(s.since>=0)) return null; NOW.bridge=s.bridge; NOW.lift=s.lift; NOW.doors=s.doors; return NOW; }
  get dry() { return true; }
  fills(p) { return ISLAND.pot.count+(p.more?1:0); }

  // ---------- the land ----------
  open(x, z, f) {
    if (x>FAR&&this.arena) return SQUARE-Math.hypot(x-BOSS.at[0],z-BOSS.at[1]); const up=f?.up||0; if (f?.tied&&!(away(x,z)<RIM.in&&LAND.deck(x,z,LAST)===ROOF.floor)) return -1;
    return LAND.open(x,z,this.through,false,this.freed,up)?1:-1; }
  bars(x, z, y, f) { return LAND.bars(x,z,y,this.through,f&&!(f.up===LAST&&away(x,z)>=RIM.out)?f.up||0:0); }
  // Whoever is on one floor of the tower can't get at somebody on another.
  shares(a, b) { return (a.up||0)===(b.up||0)||this.level(a,b); }
  // Beside the ways one can be anywhere but in something, and where the hill ends one falls.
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
  rides(p) { return p.shot>=0||p.hop>=0||p.heave>=0; }
  carried() { const p=this.p; if (p.shot>=0) this.shoot(); else if (p.hop>=0) this.hops(); else this.heaves(); }

  // ---------- the enemies ----------
  bind(J, k) {
    super.bind(J,k); const road=this, { kind }=MOBS[k]; if (kind!=='wizard'&&kind!=='grandwizard') return; const up=Object.getPrototypeOf(J).decide, me=() => road.s.f[k+1];
    // The floor of his own storey, also round the tower.
    J.floor=(x,z) => { const n=me().up; return ground(x,z,n&&away(x,z)<(n===LAST?RIM.out:CAVE.r)?n:0); }; J.stops=(a,b) => !ROAD.clear([a.x,a.y,a.z],[b.x,b.y,b.z],road.shut); if (kind==='grandwizard') J.spots=ROOF.spots.map(([x,z]) => ({ x, z }));
    // Somebody whom his staff can't reach, because one of the two stands on a ledge, gets fire from any distance.
    J.decide=(f, foe) => { if (road.level(f,foe)) return up.call(J,f,foe); f.leapAt=Math.min(f.leapAt,road.s.now+KINGDOM.throws); if (road.s.now>=f.leapAt-1e-6&&Math.cos(J.toward(f,foe)-f.face)>.88) J.string(f,foe,'throw'); }; }
  // Once everybody is beaten, Sir Brightmane stays the one the player's blows are reckoned against. It has to be somebody.
  closest(list) { const i=super.closest(list); return i<0?TOP:i; }
  // Whom the camera and the effects of a giant are about.
  get giant() { const p=this.p; return p.shot>=0||this.atTop?TOP:this.s.f[p.foe]?.giant?p.foe:TOP; }

  // ---------- chests, levers, doors ----------
  // In the square with him, and for a moment after he has fallen, so that the end of the fight is seen and heard.
  get atTop() { const s=this.s, p=this.p; return p.top||s.since>=0&&s.since<6&&p.x>FAR&&p.shot<0; }
  // Is somebody on the drawbridge, or over it?
  get crossed() { return this.crew.some(i => { const { x, z, state }=this.s.f[i]; return state!=='dead'&&x>BRIDGE.from-.6&&x<BRIDGE.hinge[0]+1&&Math.abs(z-BRIDGE.z)<BRIDGE.w+.8; }); }
  // What the button would do where the player stands: '' for nothing.
  get spot() {
    const s=this.s, p=this.p, near=ISLAND.box.near, up=p.up||0; if (p.state==='dead'||this.rides(p)||p.aloft||s.phase!=='fight') return ''; const after=this.freed;
    if (!p.gun&&p.take<0&&up===LAST&&far(p,CHEST)<=near) return 'chest'; if (up) return ''; if (!p.more&&p.take2<0&&far(p,CHEST2)<=near) return 'small'; if (s.lever<0&&far(p,LEVER)<=KINGDOM.lever.near) return 'lever'; if (!after) return '';
    if (LAND.bridgeStill(after)&&far(p,LEVER2)<=KINGDOM.bridge.near) return s.bridge>=0&&this.crossed?'busy':'bridge'; const N=KINGDOM.doors; if (s.doors<0&&!this.crew.some(i => s.f[i].heave>=0)&&p.x>N.from&&p.x<DOOR.x&&Math.abs(p.z)<N.wide) return 'doors';
    return s.doors>=0&&Math.hypot(p.x-THRONES[0][0]+1.4,p.z)<=KINGDOM.throne.near?'throne':''; }
  get boxes() { const s=this.s; return [{ ...CHEST, holds:'gun', open:s.chest, has:p => p.gun, take:p => p.gun?-1:p.take }, { ...CHEST2, holds:'pot', open:s.small, has:p => p.more, take:p => p.more?-1:p.take2 }]; }
  get offers() { return !!this.spot; }
  get offer() { const s=this.s; return { chest:s.chest<0?'Open the chest':'Pick up the shotgun', small:s.small<0?'Open the chest':'Pick up the healing pot', lever:'Pull the lever', bridge:s.bridge<0?'Lower the drawbridge':'Raise the drawbridge', busy:'Somebody is on the drawbridge', doors:'Push the doors open', throne:'Finish the level' }[this.spot]||''; }
  get found() { const { gun, take, more, take2 }=this.p, s=this.s, { gives }=ISLAND.box, on=t => t>=gives&&t<gives+3.2; return gun&&on(take)?'gun':more&&on(take2)?'pot':s.lever>=0&&s.lever<3.2?'gates':s.since>=.7&&s.since<5.5?'freed':''; }
  reach(i) {
    const s=this.s, p=this.p, what=this.spot; if (!this.presses(i)) return;
    if (what==='lever') { s.lever=0; this.say('lever'); } else if (what==='chest') { if (s.chest<0) { s.chest=0; this.say('open'); } else p.take=0; } else if (what==='small') { if (s.small<0) { s.small=0; this.say('open'); } else p.take2=0; }
    else if (what==='bridge') { const raise=s.bridge>=0; s[raise?'lift':'bridge']=0; this.say('lever',{ bridge:raise?'up':'down' }); } else if (what==='doors') { Object.assign(p,{ heave:0, hx:p.x, hz:p.z, hy:p.face, low:false, sip:-1, trig:-1 }); this.set(p,'push',{ block:false, sprint:false, queued:-9, want:'' }); }
    else if (what==='throne') { s.winner=s.last=0; s.wins[0]++; s.phase='end'; s.t=0; this.events.push({ kind:'ko', by:0, vs:TOP, tick:s.tick }); } }
  // There is something in both chests for everybody.
  lid() {
    const s=this.s, p=this.p, { gives, shows }=ISLAND.box; if (p.take>=0&&p.take<9&&s.chest>=shows) p.take+=STEP; if (p.take2>=0&&p.take2<9&&s.small>=shows) p.take2+=STEP;
    if (!p.gun&&p.take>=gives) { p.gun=true; p.ready=s.now; this.say('found',{ what:'gun' }); } if (!p.more&&p.take2>=gives) { p.more=true; p.pots++; this.say('found',{ what:'pot' }); } }
  // The Wizards' fire and lightning. Each bolt strikes the first player in its way, whomever it was meant for.
  missiles() {
    const s=this.s; for (const k of WORLD) if (s[k]>=0&&s[k]<99) { const was=s[k]; s[k]+=STEP; if (k==='bridge'&&was<4.8&&s[k]>=4.8) this.events.push({ kind:'thump', by:0, vs:0, tick:s.tick }); } if (s.lift>=BRIDGE.time) s.bridge=s.lift=-1;
    if (!this.stands(TOP)&&s.since<0) this.frees();
    this.J.forEach((J,k) => { const f=s.f[k+1]; if (!(f.spT>=0)) return; const q=J.glide(); if (!q) return; const at=i => (s.f[i].x-f.spX)*Math.sin(f.spA)+(s.f[i].z-f.spZ)*Math.cos(f.spA);
      if (!this.crew.filter(i => this.fair(i)&&this.shares(s.f[i],f)).sort((a,b) => at(a)-at(b)).some(i => this.as(i,() => J.pierces(q)))) J.comes(q); }); }
  // ---------- once Sir Brightmane is beaten ----------
  // That isn't the end: the way back and the castle open. It ends at the throne, or when the player falls who is on their own.
  get won() { return false; }
  frees() { const s=this.s; s.since=0; for (const i of this.seats) { s.f[i].top=s.f[i].fresh=false; } this.events.push({ kind:'freed', by:0, vs:TOP, tick:s.tick }); }
  // What a state that comes over the network has to hold besides Scout Island's.
  sound(s, us) { const storeys=f => Number.isInteger(f.up)&&f.up>=0&&f.up<=LAST; return WORLD.every(k => Number.isFinite(s[k]))&&s.f.every(storeys)&&us.every(p => Object.keys(OWN).every(k => Number.isFinite(p[k]))&&storeys({ up:p.su })&&Number.isFinite(p.take2)&&typeof p.more==='boolean'&&typeof p.out==='boolean'); }
}
export const { seat, playerAt, clear }=ROAD;
