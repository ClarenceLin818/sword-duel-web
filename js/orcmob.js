// Two orcs, opponents for practice: Big Chop's people at the player's size, one with a wooden club and one with a small axe. Each has a combo
// of three blows, a block and a parry, and nothing else. Asked for by Clarence, also that their health and damage are the Scout's, so those come from him.
import { NUMBERS } from './numbers.js';
import { SCOUT, armWith, carrying, ScoutSim, scoutBot } from './scout.js';
import './orcmob-moves.js';
import { joins } from './registry.js';

const orc=(id, more) => ({ ...SCOUT, ...NUMBERS[id], id, arm:id, look:id, ...more });
// blow: whose reactions the club causes. reach, clears, riposte and lunge: as in scout.js, for its length
export const ORCS={
  orcclub:orc('orcclub',{ blow:'axe', reach:[1.80,1.80,1.88], clears:[[.23,.51],[.23,.48],[.28,.46]], riposte:2.34, lunge:.85, weight:{ hit:.12, block:.05, push:[.30,.40] } }),
  orcaxe:carrying('smallaxe',orc('orcaxe',{ lunge:1.20 })) };
for (const id in ORCS) armWith(ORCS[id]);
export class ClubOrcSim extends ScoutSim { get spec() { return ORCS.orcclub; } }
export class AxeOrcSim extends ScoutSim { get spec() { return ORCS.orcaxe; } }
joins('orcclub',{ name:'Orc', Sim:ClubOrcSim, bot:scoutBot }); joins('orcaxe',{ name:'Orc', Sim:AxeOrcSim, bot:scoutBot });
