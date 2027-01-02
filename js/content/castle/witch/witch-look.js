// How the Mountain Witch looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that she is in, see
// catalog.js.
import * as hag from './witch-moves.js';
import * as HAG from './witch-model.js';
import { WitchThings } from './witch-view.js';
import { kitOf } from '../../../engines/boss.js';
import { registerLargeLook, GRAB_VIEWS } from '../../../definitions/registry.js';

registerLargeLook('witchnails', {
  moves: hag,
  parts: HAG.MODEL_PARTS,
  paint: HAG.PAINT_COLORS,
  fury: HAG.ENRAGED_PAINT,
  trail: ['#fff1d6', '#a6e36a'],
  eyes: 0.204,
  pupils: 0.202,
  mouth: 0.09,
  hands: ['r', 'l'],
  chest: 1.65,
  flows: true,
  jaw: true,
  calmBrows: true,
  frame: { long: 1.28, from: 1.8, near: 0.85, tilt: -9 },
  extras: () => [WitchThings],
});

const lerp = (from, to, share) => from + (to - from) * share,
  clamp = (x, low, high) => Math.min(high, Math.max(low, x)),
  ease = x => x * x * (3 - 2 * x);
const holds = gap => (gap.state === 'attack' ? kitOf(gap).holds[gap.move] : undefined);
// In her hands: drawn up against her with the head bent aside, or on the back under her with arms and legs flailing. Every bite and scratch
// goes through the whole body. What is in a hold: GRAB_VIEWS in registry.js.
GRAB_VIEWS.witchnails = {
  lift(grab, time) {
    const height = holds(grab);
    return height ? hag.carriedAt(time, grab.caughtDistance, height)[1] : 0;
  },
  hurts: gap => holds(gap)?.at[0] ?? Infinity,
  pose({ clip, g: gap, time }) {
    const share = gap.stateTime,
      list = holds(gap),
      pose = clip('stagger', 0.48);
    if (!list) return pose;
    const soft = x => ease(clamp(x, 0, 1)),
      jerk = list.at.reduce((sum, x) => sum + (share > x ? Math.exp(-(share - x) / 0.09) * Math.sin((share - x) * 44) : 0), 0),
      sin = Math.sin(time * 15),
      sinTurn = Math.sin(time * 15 + 2.2),
      index = soft(share / list.near),
      faint = soft((share - list.at[0]) / 1.1),
      loose = 1 - 0.65 * faint;
    if (list.pose === 'bitten')
      return {
        ...pose,
        lw: 0,
        g: [0.34, 0.8 + 0.06 * sin * loose, 0.1],
        d: [0.2, -0.95, -0.24],
        e: [0, -0.24, 0.97],
        l: [-0.26, 1.14, 0.3 * loose + 0.05],
        p: [0, -0.02, 0],
        c: [lerp(4, -14, index) - 6 * jerk, 9 * jerk, lerp(0, -9, index)],
        hy: 0,
        fr: [0.1, -0.1 + 0.08 * Math.max(0, sin) * loose, -0.06 + 0.16 * sin * loose],
        fl: [-0.1, -0.1 + 0.08 * Math.max(0, sinTurn) * loose, -0.02 + 0.16 * sinTurn * loose],
      };
    const down = soft(share / 0.13),
      at = (start, end) => start.map((value, axis) => lerp(value, end[axis], down));
    return {
      ...pose,
      lw: 0,
      g: at([0.36, 0.74, 0], [0.52 + 0.06 * sin, 0.16, -0.62]),
      d: [0.9, 0.05, -0.42],
      e: [0, 1, 0.1],
      l: at([-0.34, 0.72, 0], [-0.22 + 0.05 * sinTurn, 0.62 + 0.1 * sin, -0.5]),
      p: at([0, -0.1, 0], [0, -0.74, -0.1]),
      c: [lerp(0, -72, down) - 7 * jerk, 10 * jerk, 6 * sin * down],
      fr: at(pose.fr, [0.17, 0.1 + 0.16 * Math.max(0, sin), 0.52]),
      fl: at(pose.fl, [-0.17, 0.1 + 0.16 * Math.max(0, sinTurn), 0.5]),
    };
  },
};
