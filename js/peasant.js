// The Peasant, an opponent for practice and the weakest one of the samurai level: a fighter's size, worn out, with a hoe. He has a combo of three blows and nothing else:
// he never blocks or parries, like everybody of the Weak role (Clarence, 30 Dec 2026). Asked for by Clarence with stats similar to the Scout's, so his health, posture and damage are the Scout's.
import { NUMBERS } from './numbers.js';
import { SCOUT, armWith, ScoutSim, scoutBot } from './scout.js';
import './peasant-moves.js';
import { joins } from './registry.js';

// stride: he only walks and never runs, also when he is after somebody. Asked for by Clarence. In metres a second; the players run at 5.
// reach, clears, riposte and lunge: as in scout.js, for the length of his hoe
export const PEASANT={ ...SCOUT, ...NUMBERS.peasant, id:'peasant', arm:'peasant', look:'peasant', stride:1.6, reach:[1.80,1.84,1.80], clears:[[.22,.51],[.24,.49],[.30,.45]], riposte:2.23, lunge:1.00, meets:.20, sounds:{ block:'woodblock', parry:'woodparry' } }; // a wooden shaft, but an iron edge
armWith(PEASANT);
export class PeasantSim extends ScoutSim {
  get spec() { return PEASANT; }
  buttons(f, i, idle) { super.buttons(f,f.mob?{ ...i, block:false }:i,idle); } } // his block button is dead
joins('peasant',{ name:'Peasant', Sim:PeasantSim, bot:set => ({ ...scoutBot(set), parry:0, block:0 }) });
