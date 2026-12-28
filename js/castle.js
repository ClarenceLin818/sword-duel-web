// Road to the Shogun: one player, or up to four friends, on the way from a village through a castle town and up to the Shogun, past Peasants, Samurai, Archers, two Hatamoto, two Sumo and the Mountain Witch.
// The rules are Scout Island's (island.js), and nothing is carried over from the other levels. What is different is here: one walks into the boss's arena on foot, through a great gate that is pushed open by hand and falls shut again behind whoever fights him,
// the witch, who counts as a boss of her own and whose poison stays with the players, the gate behind her hut that opens once she is beaten, and two chests.
import { LEVELS } from './levels.js';
import { STEP } from './sim.js';
import { ISLAND, trail, sidesOf } from './island.js';
import { SHOGUN, ShogunSim } from './shogun.js';
import { PeasantSim } from './peasant.js';
import { SamuraiSim } from './samurai.js';
import { ArcherSim } from './archer.js';
import { HatamotoSim, hatamotoBot } from './hatamoto.js';
import { SumoSim, wakes as sumoWakes } from './sumo.js';
import { WITCH, WitchSim } from './witch.js';
import { healthy, cure } from './poison.js';
import { scoutBot } from './scout.js';
import { OBJECTS } from './samurai-objects.js';
import * as LAND from './samurai-map.js';
const { MOBS, BOSS, CHEST, CHEST2, GATES, GATE, DOOR, ground }=LAND, TOP=MOBS.length, HAG=MOBS.findIndex(m => m.kind==='witch')+1; // TOP: the Shogun's number. HAG: the witch's

export const CASTLE={
  gate:{ opens:.8 },             // how many seconds after the witch has fallen one can go through the gate behind her hut
  // The great gate. from: from here on, and wide: this far from the middle, one can push it. comes: seconds until the hands are on it. lets: the player lets go this long after the last shove. reach: how far in front of the player the hands are. shuts: seconds it takes to fall shut. room: nobody may be this near to its line then.
  doors:{ from:266.6, wide:3.4, comes:.9, lets:.55, reach:.60, shuts:1.6, room:3.9 },
  ring:13.5, porch:273.4, wing:2.2, // where the Shogun can go: ring metres round the middle, and wing to each side of the way in, as far as porch
  inside:BOSS.at[0]-13.4,        // whoever is past this x is in the arena
  throws:1.1,                    // an Archer whom nobody can reach, because he stands higher or lower, shoots again after this many seconds at the latest. See bind
};
const OPEN=DOOR.strain+DOOR.push+DOOR.swing; // so many seconds after somebody laid hands on it the gate stands open
const ROAD=trail({ land:LAND, objects:OBJECTS, map:7, far:DOOR.x+1, boss:SHOGUN, chests:[CHEST,CHEST2],
  keeps:{ more:false, take2:-1, heave:-1, hx:0, hy:0, hz:0 }, // more: they have the fourth healing pot. take2: seconds since they picked it up, or -1. heave: seconds since they began to push the gate, or -1. hx, hz, hy: from where, and which way they looked
  kinds:{ peasant:{ name:'Peasant', Sim:PeasantSim, bot:scoutBot }, samurai:{ name:'Samurai', Sim:SamuraiSim, bot:scoutBot }, hatamoto:{ name:'Hatamoto', Sim:HatamotoSim, bot:hatamotoBot, taste:{ hurt:2 } },
    archer:{ name:'Archer', Sim:ArcherSim, throws:true, taste:{ far:true }, wide:.40, tall:1, wakes:(m,now) => { m.leapAt=now+.6; m.spinAt=now+4; } }, sumo:{ name:'Sumo', Sim:SumoSim, wide:.66, tall:1.5, wakes:sumoWakes },
    witch:{ name:WITCH.name, Sim:WitchSim, wide:WITCH.radius, tall:1.5, wakes:(m,now,spec) => { for (const k in spec.firsts) m[k]=now+spec.firsts[k]; } },
    shogun:{ name:SHOGUN.name, Sim:ShogunSim, wide:SHOGUN.radius, wakes:(m,now) => { m.grabAt=now+5; m.lanceAt=m.tidesAt=now; } } } });
// The gate behind the hut and the great one as something nobody can look through, while they are shut.
let bars; const barred=() => bars??=[sidesOf(GATES.map(({ at:[x,z], dir:[u,w] }) => [0,1,x,ground(x,z)+GATE[2]/2,z,0,Math.atan2(w,u)*180/Math.PI,0,...GATE])),sidesOf([[0,1,DOOR.x,BOSS.up+DOOR.high/2,0,0,0,0,DOOR.thick,2*DOOR.half,DOOR.high]])], some=[[],[],[],[]];
const far=(p, { at:[x,z] }) => Math.hypot(p.x-x,p.z-z), ease=x => { x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); }, mix=(a,b,k) => a+(b-a)*k;
// How far inside the Shogun's ground a place is, in metres.
const within=(x, z) => Math.max(CASTLE.ring-Math.hypot(x-BOSS.at[0],z-BOSS.at[1]),x<BOSS.at[0]?Math.min(x-CASTLE.porch,CASTLE.wing-Math.abs(z)):-99);

export class CastleSim extends ROAD.Sim {
  // s.small: seconds since the small chest was opened, or -1. s.hag: seconds since the witch fell, or -1. s.doors: seconds since somebody laid hands on the great gate, or -1 while it is shut. s.shuts: seconds since it began to fall shut, or -1. s.known: it has been open before.
  begin(weapons) { super.begin(weapons); Object.assign(this.s,{ small:-1, hag:-1, doors:-1, shuts:-1, known:false }); }
  arrive(i, w) { super.arrive(i,w); Object.assign(this.s.f[i],healthy(),{ heave:-1 }); }
  get costs() { return LEVELS.costs.castle; }
  get through() { return this.s.hag>=CASTLE.gate.opens; }
  get gate() { const s=this.s; return s.shuts>=0?-1:s.doors; } // how far the great gate stands open, as land.open wants it. While it falls shut nobody gets through any more
  get shut() { const n=+!this.through+2*!(this.gate>2.5); return some[n].length||!n?some[n]:some[n]=[...n&1?barred()[0]:[],...n&2?barred()[1]:[]]; }
  get arena() { return false; } // nothing but what stands there holds the players
  get dry() { return true; }
  fills(p) { return ISLAND.pot.count+(p.more?1:0); }

  // ---------- the land ----------
  isLord(f) { return f===this.s.f[TOP]; }
  open(x, z, f) {
    if (f&&this.isLord(f)) return within(x,z); if (f?.home&&x>DOOR.x-1) return -1; // nobody else goes in to the Shogun
    return LAND.open(x,z,this.through,false,this.gate)?1:-1; }
  bars(x, z, y, f) { return LAND.bars(x,z,y,this.through,this.gate)||!!f?.top&&x>CASTLE.inside&&within(x,z)<-.8; } // nobody jumps out over the hedges
  keep(f, inside=0) {
    const lord=this.isLord(f); if (!lord&&f.lx!==undefined) { this.clears(f); return super.keep(f,inside); }
    if (lord||f.x>DOOR.x) { // besides him also what the players throw
      const x=f.x-BOSS.at[0], z=f.z-BOSS.at[1], r=Math.hypot(x,z), most=CASTLE.ring-inside; if (r>most&&(x>0||Math.abs(f.z)>CASTLE.wing-inside||f.x<CASTLE.porch+inside)) {
        const px=Math.max(CASTLE.porch+inside,f.x), pz=Math.max(inside-CASTLE.wing,Math.min(CASTLE.wing-inside,f.z)), rx=BOSS.at[0]+x*most/r, rz=BOSS.at[1]+z*most/r; [f.x,f.z]=x<0&&px<BOSS.at[0]-8&&Math.hypot(px-f.x,pz-f.z)<Math.hypot(rx-f.x,rz-f.z)?[px,pz]:[rx,rz]; } }
    if (lord) { f.lx=f.x; f.lz=f.z; } }
  // Whoever stands right behind the gate while it swings open is pushed back by it.
  clears(f) {
    const t=this.gate; if (!f.top||!(t>0&&t<OPEN)||Math.abs(f.z)>DOOR.half+1) return; const least=DOOR.x+Math.sin(LAND.doorAt(t))*DOOR.long+LAND.BODY+.25; if (f.x<least) f.x=f.lx=least; }
  // Nobody follows a player into the arena, and nobody out there sees who is in it.
  within(m, p) { return !p.top&&super.within(m,p); }

  // ---------- the enemies ----------
  bind(J, k) {
    super.bind(J,k); const road=this, { kind }=MOBS[k]; if (kind!=='archer'&&kind!=='witch') return; const own=Object.getPrototypeOf(J);
    J.floor=ground; J.stops=(a,b) => !ROAD.clear([a.x,a.y,a.z],[b.x,b.y,b.z],road.shut);
    // Somebody whom his bow can't reach, because one of the two stands on a ledge, gets an arrow from any distance.
    if (kind==='archer') { J.decide=(f, foe) => { if (road.level(f,foe)) return own.decide.call(J,f,foe); f.leapAt=Math.min(f.leapAt,road.s.now+CASTLE.throws); if (road.s.now>=f.leapAt-1e-6&&Math.cos(J.toward(f,foe)-f.face)>.88) J.string(f,foe,road.s.now>=f.spinAt?'charged':'throw'); }; return; }
    J.most=p => road.most(p); J.named=data => J.flung&&data?.move==='throw'?{ ...data, move:J.flung }:data;
    J.doses=(p, much) => { if (!road.god) own.doses.call(J,p,much); };
    J.anyone=fn => road.crew.some(i => !road.rides(road.s.f[i])&&road.as(i,() => fn(road.p))); }
  // The witch has as much health and posture as in the boss fight against as many as are in the game, like the Shogun.
  resize() {
    super.resize(); const m=this.s.f[HAG], [most,brim]=WITCH.pair.size[Math.max(0,this.seats.filter(i => !this.s.f[i]?.gone).length-1)]; if (!m||m.most===most&&m.brim===brim) return;
    if (m.state!=='dead') m.health=Math.ceil(m.health/m.most*most); m.posture*=brim/m.brim; m.most=most; m.brim=brim; }
  settle(k) { super.settle(k); if (k===HAG-1&&this.many&&this.s.f[TOP]) this.resize(); }
  chief(i) { return i===TOP||i===HAG; }
  // Whom the camera and the effects of a giant are about: the Shogun in his arena, otherwise the giant whom the player is up against.
  get giant() { const p=this.p; return p.top?TOP:this.s.f[p.foe]?.giant?p.foe:TOP; }
  // Whose name and health stand on the screen like a boss's: his, and the witch's while she is after somebody near.
  get lord() { return this.p.top?TOP:this.after(HAG)&&far(this.s.f[HAG],{ at:[this.p.x,this.p.z] })<ISLAND.leash+10?HAG:0; }

  // ---------- two chests and the great gate ----------
  // What the button would do where the player stands: '' for nothing.
  get spot() {
    const s=this.s, p=this.p, near=ISLAND.box.near, N=CASTLE.doors; if (p.state==='dead'||this.rides(p)||p.aloft||s.phase!=='fight') return '';
    if (!p[this.prize]&&p.take<0&&far(p,CHEST)<=near) return 'chest'; if (!p.more&&p.take2<0&&far(p,CHEST2)<=near) return 'small';
    return this.gate<0&&s.shuts<0&&p.x>N.from&&p.x<DOOR.x&&Math.abs(p.z)<N.wide&&!this.crew.some(i => s.f[i].heave>=0)?this.chased&&!this.god?'busy':'doors':''; }
  get boxes() { const s=this.s; return [{ ...CHEST, holds:this.prize, open:s.chest, has:p => p[this.prize], take:p => p[this.prize]?-1:p.take }, { ...CHEST2, holds:'pot', open:s.small, has:p => p.more, take:p => p.more?-1:p.take2 }]; }
  get offers() { return !!this.spot; }
  get offer() { const s=this.s; return { chest:this.prized, small:s.small<0?'Open the chest':'Pick up the healing pot', doors:'Push the gate open', busy:'The gate only opens once nobody is after you' }[this.spot]||''; }
  get found() { const { take, more, take2 }=this.p, { gives }=ISLAND.box, h=this.s.hag, on=t => t>=gives&&t<gives+3.2; return this.p[this.prize]&&on(take)?this.prize:more&&on(take2)?'pot':h>=1.2&&h<4.4?'witch':''; }
  reach(i) {
    const s=this.s, p=this.p, what=this.spot; if (!this.presses(i)) return;
    if (what==='chest') { if (s.chest<0) { s.chest=0; this.say('open'); } else p.take=0; } else if (what==='small') { if (s.small<0) { s.small=0; this.say('open'); } else p.take2=0; }
    else if (what==='doors') { Object.assign(p,{ heave:0, hx:p.x, hz:p.z, hy:p.face, low:false, sip:-1, trig:-1 }); this.set(p,'push',{ block:false, sprint:false, queued:-9, want:'' }); } }
  // There is something in both chests for everybody.
  lid() {
    const s=this.s, p=this.p, { gives, shows }=ISLAND.box; if (p.take>=0&&p.take<9&&s.chest>=shows) p.take+=STEP; if (p.take2>=0&&p.take2<9&&s.small>=shows) p.take2+=STEP;
    if (!p[this.prize]&&p.take>=gives) this.gains(); if (!p.more&&p.take2>=gives) { p.more=true; p.pots++; this.say('found',{ what:'pot' }); } }
  // Nothing takes a player to the Shogun but their own feet.
  get atCannon() { return Infinity; }
  board() {}
  rides(p) { return p.heave>=0; }
  // The player walks up, lays both hands on the leaves and strains, then walks them open step by step and gives them a last shove, as on Kingsbell Road.
  carried() {
    const p=this.p, s=this.s, N=CASTLE.doors, turn=Math.atan2(Math.sin(Math.PI/2-p.hy),Math.cos(Math.PI/2-p.hy)); p.heave+=STEP; p.t+=STEP; const t=p.heave-N.comes, over=t-DOOR.strain-DOOR.push, x=DOOR.x+LAND.handAt(Math.min(LAND.doorAt(Math.max(0,t)),DOOR.slip))[0]-N.reach;
    if (t>0&&s.doors<0) { s.doors=0; s.known=true; this.say('doors'); } if (t<=0) { const k=ease(p.heave/N.comes); p.x=mix(p.hx,x,k); p.z=mix(p.hz,0,k); } else if (over<0) { p.x=x; p.z=0; } p.face=p.hy+turn*ease(p.heave/.6); p.lx=p.x; p.lz=p.z; p.vx=p.vz=0;
    if (over>N.lets) { p.heave=-1; this.set(p,'free',{ queued:-9, want:'', clip:'' }); } }

  // ---------- what goes on besides the fighters ----------
  missiles() {
    const s=this.s, F=s.f, up=this.crew.filter(i => F[i].state!=='dead'); if (s.small>=0&&s.small<9) s.small+=STEP; if (s.hag>=0&&s.hag<99) s.hag+=STEP; else if (s.hag<0&&F[HAG].state==='dead') { s.hag=0; for (const i of this.crew) cure(F[i]); this.events.push({ kind:'lever', by:0, vs:0, tick:s.tick }); }
    if (this.god) cure(this.p); this.gates(up); this.J[HAG-1].brews();
    // Each arrow strikes the first player in its way, whomever it was meant for.
    this.J.forEach((J,k) => { const f=F[k+1]; if (!(f.spT>=0)) return; const q=J.glide(); if (!q) return; const at=i => (F[i].x-f.spX)*Math.sin(f.spA)+(F[i].z-f.spZ)*Math.cos(f.spA);
      if (!up.filter(i => this.fair(i)).sort((a,b) => at(a)-at(b)).some(i => this.as(i,() => J.pierces(q)))) J.comes(q); }); }
  // Who is in the arena, and the great gate: it falls shut once the fight has begun and nobody stands in it, and a friend who comes later pushes it open again. When nobody is left inside it stands open for good.
  gates(up) {
    const s=this.s, F=s.f, N=CASTLE.doors; for (const i of up) { const p=F[i]; if (!p.top&&p.x>CASTLE.inside&&!this.rides(p)) { p.top=true; p.foe=TOP; } else if (p.top&&p.x<DOOR.x) p.top=false; }
    if (s.doors>=0&&s.doors<99) s.doors+=STEP; const inside=up.some(i => F[i].top);
    if (s.shuts>=0) { s.shuts+=STEP; if (s.shuts>=N.shuts) s.doors=s.shuts=-1; }
    else if (this.after(TOP)&&inside&&s.doors>=OPEN&&!up.some(i => Math.abs(F[i].x-DOOR.x)<N.room&&Math.abs(F[i].z)<DOOR.half+1)) { s.shuts=0; this.events.push({ kind:'shuts', by:0, vs:0, tick:s.tick }); }
    if (s.known&&!inside&&s.doors<0&&!up.some(i => this.rides(F[i]))) s.doors=OPEN; }
  round(i) { super.round(i); const s=this.s; if (s.known) { s.doors=OPEN; s.shuts=-1; } }
  // What the view draws: the gates, see samurai-world.js.
  get shows() { const { hag, doors, shuts }=this.s; return { witch:hag, doors, shuts:shuts<0?0:shuts/CASTLE.doors.shuts }; }
  // What a state that comes over the network has to hold besides Scout Island's.
  sound(s, us) { return [s.small,s.hag,s.doors,s.shuts].every(Number.isFinite)&&typeof s.known==='boolean'&&Array.isArray(s.f[HAG]?.knives)&&Array.isArray(s.f[HAG].clouds)&&Array.isArray(s.f[TOP]?.waves)&&us.every(p => ['take2','heave','hx','hy','hz','venom','venomAt','ill','sick'].every(k => Number.isFinite(p[k]))&&typeof p.more==='boolean'); }
}
export const { seat, playerAt, clear }=ROAD;
