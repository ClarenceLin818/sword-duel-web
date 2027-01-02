// The rules of a level whose map is put together from areas (area.js): those of every level (level-rules.js), with a round arena that one is thrown into, and what lies behind it once the boss is beaten. A level of its own kind adds its rules on top.
import { STEP } from '../../rules/sim.js';
import { trail } from '../level-rules.js';
import { opens } from '../../definitions/registry.js';
import { arenaNo } from '../../definitions/catalog.js';
export const PIT=12; // how far one can go from the middle of the boss's ground
export const WAY=3.2; // seconds after the boss has fallen that the way to the reward behind his ground is open
// map: from mapOf. arena: the id of the arena whose floor the boss has. boss: his kit. tier: see numbers.js. add: what is different in this level, a function that gets the class and gives back another.
export function levelOf(map, { arena, boss, tier=0, add=Sim => Sim, keeps }) {
  const { land }=map, { MOBS, BOSS }=land, FAR=map.far, ROAD=trail({ land, objects:map.objects, map:arenaNo(arena), tier, far:FAR, boss, keeps }), inPit=(x, z) => PIT-Math.hypot(x-BOSS.at[0],z-BOSS.at[1]);
  class Sim extends ROAD.Sim {
    // Is the boss beaten and the way behind his ground open? From then on nothing holds the players in there any more.
    get past() { return land.more&&this.s.portal>=WAY; }
    get arena() { return !this.past; }
    get atTop() { const s=this.s, p=this.p; return p.top||s.portal>=0&&s.portal<WAY+6&&p.x>FAR&&p.shot<0; } // the crowd is heard for a while longer
    open(x, z) { if (land.bridge&&this.past&&land.bridged(x,z)) return 1; return x>FAR?this.past&&land.beyond(x,z)?1:inPit(x,z):land.open(x,z,this.through)?1:-1; }
    bars(x, z, y) { return (x>FAR?this.past:land.bridge&&land.beside(x,z))?!(this.open(x,z)>0):land.bars(x,z,y,this.through); }
    get stage() { return super.stage+2*this.past; }
    get shows() { return { past:this.s.portal }; }
    keep(f, inside=0) { // something that isn't a fighter, such as the corner that the way of an axe bends about, has to stay in the pit
      if (f.lx!==undefined) return super.keep(f,inside); const x=f.x-BOSS.at[0], z=f.z-BOSS.at[1], r=Math.hypot(x,z), most=PIT-inside; if (r>most) { f.x=BOSS.at[0]+x*most/r; f.z=BOSS.at[1]+z*most/r; } }
    clocks() { super.clocks(); if (land.bridge&&this.past&&this.s.portal-STEP<WAY) this.events.push({ kind:'thump', by:0, vs:0, tick:this.s.tick }); if (this.past) for (const i of this.crew) this.s.f[i].top=false; }
    get giant() { const p=this.p; return p.shot>=0||p.top?MOBS.length:this.s.f[p.foe]?.giant?p.foe:MOBS.length; } } // whom the camera and the effects of a giant are about
  const level={ Sim:add(Sim), seat:ROAD.seat, playerAt:ROAD.playerAt, clear:ROAD.clear }; opens(map.id,level); return level; }
