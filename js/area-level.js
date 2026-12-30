// The rules of a level whose map is put together from areas (area.js): those of every level (island.js), with a shortcut and a round arena that one is thrown into. A level of its own kind adds its rules on top.
import { trail } from './island.js';
import { opens } from './registry.js';
import { arenaNo } from './catalog.js';
export const PIT=12; // how far one can go from the middle of the boss's ground
// map: from mapOf. arena: the id of the arena whose floor the boss has. boss: his kit. tier: see numbers.js. add: what is different in this level, a function that gets the class and gives back another.
export function levelOf(map, { arena, boss, tier=0, add=Sim => Sim, keeps }) {
  const { land }=map, { MOBS, BOSS }=land, FAR=map.far, ROAD=trail({ land, objects:map.objects, map:arenaNo(arena), tier, far:FAR, boss, keeps });
  class Sim extends ROAD.Sim {
    open(x, z) { return x>FAR?PIT-Math.hypot(x-BOSS.at[0],z-BOSS.at[1]):land.open(x,z,this.through)?1:-1; }
    bars(x, z, y) { return land.bars(x,z,y,this.through); }
    keep(f, inside=0) { // something that isn't a fighter, such as the corner that the way of an axe bends about, has to stay in the pit
      if (f.lx!==undefined) return super.keep(f,inside); const x=f.x-BOSS.at[0], z=f.z-BOSS.at[1], r=Math.hypot(x,z), most=PIT-inside; if (r>most) { f.x=BOSS.at[0]+x*most/r; f.z=BOSS.at[1]+z*most/r; } }
    get giant() { const p=this.p; return p.shot>=0||p.top?MOBS.length:this.s.f[p.foe]?.giant?p.foe:MOBS.length; } } // whom the camera and the effects of a giant are about
  const level={ Sim:add(Sim), seat:ROAD.seat, playerAt:ROAD.playerAt, clear:ROAD.clear }; opens(map.id,level); return level; }
