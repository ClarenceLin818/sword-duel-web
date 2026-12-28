// Orc Canyon: one player, or up to four friends, on the way from the dry ford up to Big Chop, past Orcs, Trolls and two Bullhorns. Asked for by Clarence.
// The rules are Scout Island's (island.js), but nothing is carried over from there: no Souls, no levels and no shotgun. What is different is here: a shortcut with a lever, two chests, spears that fly downhill, and The Bonepit.
import { LEVELS } from './levels.js';
import { STEP } from './sim.js';
import { ISLAND, trail, sidesOf } from './island.js';
import { ORC, THROWN, OrcSim } from './orc.js';
import { ClubOrcSim, AxeOrcSim } from './orcmob.js';
import { scoutBot } from './scout.js';
import { TrollSim } from './troll.js';
import { BullhornSim } from './bullhorn.js';
import { OBJECTS } from './canyon-objects.js';
import * as LAND from './canyon-map.js';
const { MOBS, BOSS, CHEST, CHEST2, LEVER, GATES, GATE, ground }=LAND, FAR=232, PIT=12; // FAR: past this x lies The Bonepit. PIT: how far one can go from its middle

export const CANYON={
  lever:{ near:2.2, opens:.8 },  // how close the player has to stand to pull it, and how many seconds later one can go through the gates
  purse:500,                     // the Souls in the small chest
  throws:1.1,                    // a Troll whom nobody can reach, because he stands higher or lower, throws again after this many seconds at the latest. See decide
};
const ROAD=trail({ land:LAND, objects:OBJECTS, map:6, far:FAR, boss:ORC, chests:[CHEST,CHEST2],
  keeps:{ more:false, take2:-1, rich:false }, // more: they have the fourth healing pot. take2: seconds since they picked up what is in the small chest, or -1. rich: they have its Souls
  kinds:{ orcclub:{ name:'Orc', Sim:ClubOrcSim, bot:scoutBot }, orcaxe:{ name:'Orc', Sim:AxeOrcSim, bot:scoutBot },
    troll:{ name:'Troll', Sim:TrollSim, throws:true, wide:.52, tall:1.25, wakes:(m,now) => { m.leapAt=now+.6; } }, bullhorn:{ name:'Bullhorn', Sim:BullhornSim, wide:.80, tall:2, wakes:(m,now,spec) => { m.leapAt=now+spec.firstSlam; } },
    chop:{ name:ORC.name, Sim:OrcSim, wide:ORC.radius, wakes:(m,now) => { m.axeAt=now+THROWN.first; } } } });
// The two gates of the shortcut as something nobody can look through, while they are shut.
let bars; const barred=() => bars??=sidesOf(GATES.map(({ at:[x,z], dir:[u,w] }) => [0,1,x,ground(x,z)+GATE[2]/2,z,0,Math.atan2(w,u)*180/Math.PI,0,...GATE]));
const far=(p, { at:[x,z] }) => Math.hypot(p.x-x,p.z-z);

export class CanyonSim extends ROAD.Sim {
  // s.lever: seconds since somebody pulled it, or -1. s.small: the same for the small chest.
  begin(weapons) { super.begin(weapons); Object.assign(this.s,{ lever:-1, small:-1 }); }
  get costs() { return LEVELS.costs.canyon; }
  get through() { return this.s.lever>=CANYON.lever.opens; }
  get shut() { return this.through?[]:barred(); }
  open(x, z) { return x>FAR?PIT-Math.hypot(x-BOSS.at[0],z-BOSS.at[1]):LAND.open(x,z,this.through)?1:-1; }
  bars(x, z, y) { return LAND.bars(x,z,y,this.through); }
  // Besides fighters there is the corner that the way of Big Chop's axe bends about. It has to stay in the pit.
  keep(f, inside=0) {
    if (f.lx!==undefined) return super.keep(f,inside);
    const x=f.x-BOSS.at[0], z=f.z-BOSS.at[1], r=Math.hypot(x,z), most=PIT-inside; if (r>most) { f.x=BOSS.at[0]+x*most/r; f.z=BOSS.at[1]+z*most/r; } }
  fills(p) { return ISLAND.pot.count+(p.more?1:0); }
  bind(J, k) {
    super.bind(J,k); const road=this, up=Object.getPrototypeOf(J).decide; if (MOBS[k].kind!=='troll') return;
    J.floor=ground; J.stops=(a,b) => !ROAD.clear([a.x,a.y,a.z],[b.x,b.y,b.z],road.shut);
    // Somebody whom his blows can't reach, because one of the two stands on a ledge, gets a spear from any distance.
    J.decide=(f, foe) => { if (road.level(f,foe)) return up.call(J,f,foe); f.leapAt=Math.min(f.leapAt,road.s.now+CANYON.throws); if (road.s.now>=f.leapAt-1e-6&&Math.cos(J.toward(f,foe)-f.face)>.88) J.string(f,foe,'throw'); }; }
  // Whom the camera and the effects of a giant are about: Big Chop in his pit, otherwise the giant whom the player is up against.
  get giant() { const p=this.p; return p.shot>=0||p.top?MOBS.length:this.s.f[p.foe]?.giant?p.foe:MOBS.length; }

  // ---------- two chests and a lever ----------
  // What the button would do where the player stands: '' for nothing.
  get spot() {
    const s=this.s, p=this.p, near=ISLAND.box.near; if (p.state==='dead'||p.shot>=0||s.phase!=='fight') return '';
    return !p.more&&p.take<0&&far(p,CHEST)<=near?'chest':!p.rich&&p.take2<0&&far(p,CHEST2)<=near?'small':s.lever<0&&far(p,LEVER)<=CANYON.lever.near?'lever':''; }
  get boxes() { const s=this.s; return [{ ...CHEST, holds:'pot', open:s.chest, has:p => p.more, take:p => p.more?-1:p.take }, { ...CHEST2, holds:'souls', open:s.small, has:p => p.rich, take:p => p.rich?-1:p.take2 }]; }
  get offers() { return !!this.spot; }
  get offer() { return { chest:this.s.chest<0?'Open the chest':'Pick up the healing pot', small:this.s.small<0?'Open the chest':'Pick up the Souls', lever:'Pull the lever' }[this.spot]||''; }
  get found() { const { more, take, rich, take2 }=this.p, { gives }=ISLAND.box, on=t => t>=gives&&t<gives+3.2; return more&&on(take)?'pot':rich&&on(take2)?'souls':this.s.lever>=0&&this.s.lever<3.2?'gates':''; }
  reach(i) {
    const s=this.s, p=this.p, what=this.spot; if (!this.presses(i)) return;
    if (what==='lever') { s.lever=0; this.say('lever'); } else if (what==='chest') { if (s.chest<0) { s.chest=0; this.say('open'); } else p.take=0; } else if (s.small<0) { s.small=0; this.say('open'); } else p.take2=0; }
  // There is something in both chests for everybody.
  lid() {
    const s=this.s, p=this.p, { gives, shows }=ISLAND.box; if (p.take>=0&&p.take<9&&s.chest>=shows) p.take+=STEP; if (p.take2>=0&&p.take2<9&&s.small>=shows) p.take2+=STEP;
    if (!p.more&&p.take>=gives) { p.more=true; p.pots++; this.say('found',{ what:'pot' }); }
    if (!p.rich&&p.take2>=gives) { p.rich=true; p.souls+=CANYON.purse; this.say('found',{ what:'souls' }); this.say('souls',{ amount:CANYON.purse }); } }
  // The Trolls' spears. Each strikes the first player in its way, whomever it was meant for.
  missiles() {
    const s=this.s; if (s.lever>=0&&s.lever<9) s.lever+=STEP; if (s.small>=0&&s.small<9) s.small+=STEP;
    this.J.forEach((J,k) => { const f=s.f[k+1]; if (!(f.spT>=0)) return; const q=J.glide(); if (!q) return; const at=i => (s.f[i].x-f.spX)*Math.sin(f.spA)+(s.f[i].z-f.spZ)*Math.cos(f.spA);
      if (!this.crew.filter(i => this.fair(i)).sort((a,b) => at(a)-at(b)).some(i => this.as(i,() => J.pierces(q)))) J.comes(q); }); }
  // What a state that comes over the network has to hold besides Scout Island's.
  sound(s, us) { return [s.lever,s.small].every(Number.isFinite)&&us.every(p => Number.isFinite(p.take2)&&typeof p.more==='boolean'&&typeof p.rich==='boolean'); }
}
export const { seat, playerAt, clear }=ROAD;
