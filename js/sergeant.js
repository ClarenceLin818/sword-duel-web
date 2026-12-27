// The Scout Sergeant, an opponent for practice: the Scout with gold medals and two sticks. He has a combo of five blows, a block and a parry, and nothing else.
// Asked for by Clarence, also that he has twice the Scout's health and posture. So six basic hits beat him, and two parries break his posture.
import { SCOUT, armWith, ScoutSim, scoutBot } from './scout.js';
import './sergeant-moves.js';

export const SERGEANT={ ...SCOUT, id:'sergeant', arm:'twigs', look:10, // 'sticks' is Big Toast's
  health:SCOUT.health*2, posture:SCOUT.posture*2, dent:15, // dent: so that clean hits alone don't break his posture before the sixth beats him
  // Five light blows, the last one with both sticks. Blocking all five from an empty bar costs 88 of the player's 100 posture.
  damage:[6,6,6,6,12], cost:[8,8,8,8,12], reach:[1.64,1.64,1.64,1.64,1.65], clears:[[.25,.45],[.25,.47],[.26,.46],[.26,.46],[.26,.45]], riposte:2.0,
  weight:{ hit:.06, block:.03, push:[.20,.30] } };
armWith(SERGEANT);
export class SergeantSim extends ScoutSim { get spec() { return SERGEANT; } }
// He picks one to seven blows, and anything above five is the whole combo, so that he goes through with it nearly half the time.
export const sergeantBot=set => ({ ...scoutBot(set), combo:7 });
