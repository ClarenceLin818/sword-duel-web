// The flash of a weapon before an attack that no block stops: red if only a dodge helps, yellow if a parry does too. When it comes is in warning in sim.js, which attacks have it in attack-types.js, the colours in SPECIAL.unparryable in moves.js.
import * as T from 'three';
import { SPECIAL, yellows } from './sim.js';
export const RED=new T.Color(SPECIAL.unparryable.flash.color), YELLOW=new T.Color(SPECIAL.unparryable.yellow);
// For the toon paint of a weapon (see toon in view.js): how strongly, 0 to 1, and in which colour.
export const warner=() => ({ value:0, tone:{ value:RED } });
export function tones(warn, f) { warn.tone.value=yellows(f)?YELLOW:RED; }
