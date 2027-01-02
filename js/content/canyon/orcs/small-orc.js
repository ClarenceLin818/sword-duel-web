// Two orcs, opponents for practice: Big Chop's people at the player's size, one with a wooden club and one with a small axe. Each has a combo
// of three blows, a block and a parry, and nothing else. Asked for by Clarence, also that their health and damage are the Scout's, so those come from him.
import { NUMBERS } from '../../../definitions/numbers.js';
import { SCOUT, armWith, carrying, ScoutSim, scoutBot } from '../../isle/scout/scout.js';
import './small-orc-moves.js';
import { joins } from '../../../definitions/registry.js';

const orc=(id, more) => ({ ...SCOUT, ...NUMBERS[id], id, arm:id, look:id, ...more });
// lunge: as in scout.js; everything else comes from the weapon
export const ORCS={
  orcclub:carrying('orcclub',orc('orcclub',{ lunge:.85 })),
  orcaxe:carrying('smallaxe',orc('orcaxe',{ lunge:1.20 })) };
for (const id in ORCS) armWith(ORCS[id]);
export class ClubOrcSim extends ScoutSim { get spec() { return ORCS.orcclub; } }
export class AxeOrcSim extends ScoutSim { get spec() { return ORCS.orcaxe; } }
joins('orcclub',{ name:'Orc', Sim:ClubOrcSim, bot:scoutBot }); joins('orcaxe',{ name:'Orc', Sim:AxeOrcSim, bot:scoutBot });
