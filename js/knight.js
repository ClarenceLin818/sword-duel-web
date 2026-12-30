// The Knight, an opponent for practice and Sir Brightmane's foot soldier: a fighter's size, with a sword and a shield. He has a combo of three blows, a block and a
// parry, and nothing else. Asked for by Clarence, who wants him like the Orcs, so his health, posture and damage are theirs, which are the Scout's.
import { NUMBERS } from './numbers.js';
import { SCOUT, armWith, ScoutSim, scoutBot } from './scout.js';
import './knight-moves.js';
import { joins } from './registry.js';

// reach, clears, riposte and lunge: as in scout.js, for the length of his sword
export const KNIGHT={ ...SCOUT, ...NUMBERS.knight, id:'knight', arm:'knight', look:'knight', reach:[1.70,1.70,1.94], clears:[[.27,.47],[.29,.46],[.28,.37]], riposte:2.14, lunge:1.10, weight:{ hit:.08, block:.03, push:[.20,.30] }, sounds:undefined };
armWith(KNIGHT);
export class KnightSim extends ScoutSim { get spec() { return KNIGHT; } }
joins('knight',{ name:'Knight', Sim:KnightSim, bot:scoutBot });
