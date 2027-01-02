// Where the land of a level ends in a ledge, by its ground and what stands on it. For the rules in level-rules.js, and for
// tools/barriers.mjs.
// down: the ground lies this much lower one step on. steep: or it falls by this much within ahead metres. rim: how wide the strip of level
// ground in front of a ledge can be on which open says no, metres. dry: a ledge is at least this high over DEEP, so that nobody walks off a
// beach.
export const LEDGE_RULES = { down: 0.4, steep: 0.75, ahead: 0.45, rim: 3, dry: 0.9 };
// Does a step to x, z towards a leave ground as high as y? What stands there, or rises, still stops everyone.
export const canStepOff = ({ ground, DEEP }, bars, x, z, angle, y) => {
  const height = ground(x, z);
  if (height > y + LEDGE_RULES.down || y < DEEP + LEDGE_RULES.dry || bars(x, z, y)) return false;
  return (
    height <= y - LEDGE_RULES.down ||
    height - ground(x + Math.sin(angle) * LEDGE_RULES.ahead, z + Math.cos(angle) * LEDGE_RULES.ahead) > LEDGE_RULES.steep
  );
};

// Is this the level strip in front of a ledge, with nothing between it and the drop on one side, and nothing between it and open ground on
// another? One can walk on it.
const rim = ({ ground, DEEP }, open, bars, x, z) => {
  const height = ground(x, z),
    step = 0.25,
    most = (step * LEDGE_RULES.steep) / LEDGE_RULES.ahead;
  let drop = false,
    way = false;
  if (height < DEEP + LEDGE_RULES.dry || bars(x, z, height)) return false;
  for (let eighth = 0; eighth < 8; eighth++) {
    const sin = Math.sin((eighth * Math.PI) / 4),
      cos = Math.cos((eighth * Math.PI) / 4);
    let y = height;
    for (let distance = step; distance <= LEDGE_RULES.rim; distance += step) {
      const atX = x + sin * distance,
        atZ = z + cos * distance;
      if (bars(atX, atZ, y)) break;
      const next = ground(atX, atZ);
      if (next > y + most) break;
      if (y - next > most) {
        drop = true;
        break;
      }
      if (open(atX, atZ)) {
        way = true;
        break;
      }
      y = next;
    }
    if (drop && way) return true;
  }
  return false;
};

// The same for a square of 0.2 metres, worked out once, because looking all round takes a while. which: whatever open and bars depend on
// besides the place, such as an open gate.
const seen = new Map(),
  CELL = 0.2;
export const isBesideDrop = (land, open, bars, x, z, which = 0) => {
  let all = seen.get(land);
  if (!all) seen.set(land, (all = new Map()));
  const column = Math.round(x / CELL),
    row = Math.round(z / CELL),
    key = ((column + 2048) * 4096 + row + 2048) * 4 + which;
  let is = all.get(key);
  if (is === undefined) all.set(key, (is = rim(land, open, bars, column * CELL, row * CELL)));
  return is && !bars(x, z, land.ground(x, z));
};
