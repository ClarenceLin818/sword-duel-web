// The Knight, an opponent for practice and Sir Brightmane's foot soldier: a fighter's size, with a sword and a shield. He has a combo of three blows, a block and a
// parry, and nothing else. Asked for by Clarence, who wants him like the Orcs, so his health, posture and damage are theirs, which are the Scout's.
import { NUMBERS } from '../../../definitions/numbers.js';
import { SCOUT, armWith, carrying, ScoutSim, scoutBot } from '../../isle/scout/scout.js';
import './knight-moves.js';
import { joins } from '../../../definitions/registry.js';

export const KNIGHT=carrying('armingsword',{ ...SCOUT, ...NUMBERS.knight, id:'knight', arm:'knight', look:'knight', lunge:1.10 }); // lunge: as in scout.js
armWith(KNIGHT);
export class KnightSim extends ScoutSim { get spec() { return KNIGHT; } }
joins('knight',{ name:'Knight', Sim:KnightSim, bot:scoutBot });
