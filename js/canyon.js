// Orc Canyon: one player, or up to four friends, on the way from the dry ford up to Big Chop, past Orcs, Trolls and two Bullhorns. Asked for by Clarence.
// The rules are Scout Island's (island.js), but nothing is carried over from there: no Souls, no levels and no shotgun. What is earned here goes along in a Run (run.js). What is different is here: a shortcut with a lever, two chests, spears that fly downhill, and The Bonepit.
import { ISLAND, trail } from './island.js';
import { ORC } from './orc.js';
import { OBJECTS } from './canyon-objects.js';
import * as LAND from './canyon-map.js';
import { opens } from './registry.js';
// Whoever stands here, besides the boss.
import './orcmob.js'; import './troll.js'; import './bullhorn.js';
import { arenaNo } from './catalog.js';
const { MOBS, BOSS, CHEST2 }=LAND, FAR=232, PIT=12; // FAR: past this x lies The Bonepit. PIT: how far one can go from its middle

export const CANYON={ lever:ISLAND.lever, purse:CHEST2.purse }; // purse: the Souls in the small chest
const ROAD=trail({ land:LAND, objects:OBJECTS, map:arenaNo('orcpit'), tier:1, far:FAR, boss:ORC });

export class CanyonSim extends ROAD.Sim {
  open(x, z) { return x>FAR?PIT-Math.hypot(x-BOSS.at[0],z-BOSS.at[1]):LAND.open(x,z,this.through)?1:-1; }
  bars(x, z, y) { return LAND.bars(x,z,y,this.through); }
  // Besides fighters there is the corner that the way of Big Chop's axe bends about. It has to stay in the pit.
  keep(f, inside=0) {
    if (f.lx!==undefined) return super.keep(f,inside);
    const x=f.x-BOSS.at[0], z=f.z-BOSS.at[1], r=Math.hypot(x,z), most=PIT-inside; if (r>most) { f.x=BOSS.at[0]+x*most/r; f.z=BOSS.at[1]+z*most/r; } }
  // Whom the camera and the effects of a giant are about: Big Chop in his pit, otherwise the giant whom the player is up against.
  get giant() { const p=this.p; return p.shot>=0||p.top?MOBS.length:this.s.f[p.foe]?.giant?p.foe:MOBS.length; }
}
export const { seat, playerAt, clear }=ROAD;
opens('canyon',{ Sim:CanyonSim, seat });
