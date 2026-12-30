// The Hatamoto, an opponent for practice and one of the Shogun's own guards in the samurai level: a fighter's size, with a long sword and a standard on his back. A stronger Samurai, asked for by
// Clarence: more health, damage and posture, the same block, parry and combo of three, and two things of his own: a charged attack, which flashes yellow, and a grab, which flashes red and ends in a throw over his shoulder.
import { NUMBERS } from './numbers.js';
import { SCOUT, armWith, ScoutSim } from './scout.js';
import { Tosses } from './blocks.js';
import { TOSS, DOWN, tossed, turned } from './hatamoto-moves.js';
import { joins } from './registry.js';

// reach, clears, riposte and lunge: as in scout.js, for the length of his sword
export const HATAMOTO={ ...SCOUT, ...NUMBERS.hatamoto, id:'hatamoto', arm:'hatamoto', look:'hatamoto',
  reach:[1.74,1.76,1.84], clears:[[.26,.47],[.28,.46],[.30,.42]], riposte:2.20, lunge:1.10, weight:{ hit:.10, block:.04, push:[.25,.35] }, sounds:undefined,
  charge:{ ...NUMBERS.hatamoto.charge, reach:1.85, clears:[.22,.44] }, // holding attack, see scout.js
  // His grab, see Tosses in blocks.js.
  grab:{ ...NUMBERS.hatamoto.grab, near:2.15, reach:1.22, lunge:1.05, often:.35, guarded:.80, tossed, turned, near2:TOSS.near, lies:TOSS.lies, up:TOSS.up, down:DOWN } };
armWith(HATAMOTO);
export class HatamotoSim extends Tosses(ScoutSim) { get spec() { return HATAMOTO; } }
// What the player set for the AI, cut down to what he has. His charged attack comes out of the combo or by itself, as often as the fighters' AI does it.
export const hatamotoBot=set => ({ ...set, mode:set.mode==='dodge'?'full':set.mode, attackChoice:'any', combo:3, thrust:Math.min(1,1.5*set.thrust), dodge:0, dash:0, jump:0, through:0, sprint:false, moving:0, throws:0, strike:1 });
joins('hatamoto',{ name:'Hatamoto', Sim:HatamotoSim, bot:hatamotoBot, taste:{ hurt:2 } });
