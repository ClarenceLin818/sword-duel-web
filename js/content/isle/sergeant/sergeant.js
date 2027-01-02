// The Scout Sergeant, an opponent for practice: the Scout with gold medals and two sticks. He has a combo of five blows, a block and a parry, and nothing else.
// Asked for by Clarence, also that he has twice the Scout's health: six basic hits beat him, and two parries break his posture.
import { NUMBERS } from '../../../definitions/numbers.js';
import { SCOUT, armWith, carrying, ScoutSim, scoutBot } from '../scout/scout.js';
import './sergeant-moves.js';
import { joins } from '../../../definitions/registry.js';

export const SERGEANT=carrying('twigs',{ ...SCOUT, ...NUMBERS.sergeant, id:'sergeant', arm:'twigs', look:'sergeant' }); // 'sticks' is Big Toast's. Five light blows, the last one with both sticks
armWith(SERGEANT);
export class SergeantSim extends ScoutSim { get spec() { return SERGEANT; } }
// He picks one to seven blows, and anything above five is the whole combo, so that he goes through with it nearly half the time.
export const sergeantBot=set => ({ ...scoutBot(set), combo:7 });
joins('sergeant',{ name:'Scout Sergeant', Sim:SergeantSim, bot:sergeantBot });
