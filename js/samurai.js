// The Samurai, an opponent for practice and the Shogun's foot soldier: a fighter's size, in full armour, with a katana. He has a combo of three cuts, a block and a parry, and
// nothing else. Asked for by Clarence. His numbers are a proposal: a step above the Scout and the Knight, and below the Sergeant.
import { NUMBERS } from './numbers.js';
import { SCOUT, armWith, ScoutSim, scoutBot } from './scout.js';
import './samurai-moves.js';
import { joins } from './registry.js';

export const SAMURAI={ ...SCOUT, ...NUMBERS.samurai, id:'samurai', arm:'samurai', look:'samurai',
  // reach, clears, riposte and lunge: as in scout.js, for the length of his sword
  reach:[1.70,1.63,1.75], clears:[[.27,.48],[.25,.48],[.31,.44]], riposte:2.14, lunge:1.10, weight:{ hit:.08, block:.03, push:[.20,.30] }, sounds:undefined };
armWith(SAMURAI);
export class SamuraiSim extends ScoutSim { get spec() { return SAMURAI; } }
joins('samurai',{ name:'Samurai', Sim:SamuraiSim, bot:scoutBot });
