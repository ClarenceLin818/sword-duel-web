// Small questions that several files of the level engine ask.
import { attackTypeOf } from '../../rules/sim.js';

// An angle between half a turn to the left and half a turn to the right, and how far two are apart on the map.
export const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle)),
  far = (one, other) => Math.hypot(one.x - other.x, one.z - other.z);
export const holds = move => attackTypeOf(move) === 'hold'; // has he a player in his hands?
