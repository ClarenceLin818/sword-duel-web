// How the Shogun looks, for boss-view.js, which explains what is in a look. Fetched with the first fight that he is in, see catalog.js.
import * as lord from './shogun-moves.js';
import * as LORD from './shogun-model.js';
import { Blood, TrampledGrass } from './shogun-blood.js';
import { mixPoses } from '../../../definitions/pose.js';
import { JUMP } from '../../../rules/sim.js';
import { registerLargeLook, GRAB_VIEWS } from '../../../definitions/registry.js';

registerLargeLook('daisho', {
  moves: lord,
  parts: LORD.MODEL_PARTS,
  paint: LORD.PAINT_COLORS,
  fury: LORD.ENRAGED_PAINT,
  trail: ['#fff1d6', '#ff5a4a'],
  eyes: 0.2,
  pupils: 0.2,
  mouth: 0.06,
  hands: ['r', 'l'],
  chest: 1.6,
  flows: true,
  brows: true,
  frame: { long: 1.45, from: 1.7, near: 0.8, tilt: -7 },
  clasp: 2.2,
  extras: () => [Blood, TrampledGrass],
});

const lerp = (from, to, share) => from + (to - from) * share,
  clamp = (x, low, high) => Math.min(high, Math.max(low, x)),
  ease = x => x * x * (3 - 2 * x);
const { GRAB_THROW_TIMES } = lord;
// Thrown by him: limp over his head, flat on the floor under his foot, tumbling after the kick, and down on their feet again. What is in a
// hold: GRAB_VIEWS in registry.js.
GRAB_VIEWS.daisho = {
  whole: (gap, share) => lord.thrownPlayerAt(share, gap.caughtDistance),
  face: (ahead, gap) => (ahead.sinceHit < 0.5 ? 'ouch' : gap.stateTime > GRAB_THROW_TIMES.slam ? 'dizzy' : 'strain'),
  pose({ clip, g: gap, t: clock, time }) {
    const soft = (start, end) => ease(clamp((clock - start) / (end - start), 0, 1)),
      lerp3 = (start, end, index) => start.map((x, number) => lerp(x, end[number], index)),
      nextClip = clip('stagger', 0.48),
      up = soft(0, 0.25),
      flat = soft(GRAB_THROW_TIMES.up, GRAB_THROW_TIMES.slam) * (1 - soft(GRAB_THROW_TIMES.kick, GRAB_THROW_TIMES.kick + 0.12)),
      ball = soft(GRAB_THROW_TIMES.kick, GRAB_THROW_TIMES.kick + 0.15),
      hurt = Math.exp(-(((clock - GRAB_THROW_TIMES.stomp) / 0.1) ** 2)),
      parts = time,
      width = Math.sin(parts * 15) * (1 - flat);
    const start = {
      ...nextClip,
      lw: 0,
      g: [0.42 + 0.06 * width, 0.92 - 0.1 * flat, 0.16 - 0.1 * flat],
      d: [0.62, -0.1, 0.6 - 0.55 * flat],
      e: [0, -0.24, 0.97],
      l: [-0.44 - 0.06 * width, 0.92 - 0.1 * flat, 0.12 - 0.1 * flat],
      p: [0, -0.02, 0],
      c: [lerp(10, -4, flat) + 26 * hurt + 34 * ball, 0, 6 * width],
      fr: [0.12, -0.02 + 0.16 * hurt + 0.22 * ball, 0.1 + 0.12 * width + 0.16 * hurt + 0.1 * ball],
      fl: [-0.13, -0.02 + 0.12 * hurt + 0.26 * ball, -0.02 - 0.12 * width + 0.12 * hurt + 0.16 * ball],
    };
    for (const index of ['g', 'l', 'fr', 'fl']) start[index] = lerp3(nextClip[index], start[index], up);
    if (clock < GRAB_THROW_TIMES.lands) return start;
    const otherClip = clip(
      'jump',
      JUMP.land +
        Math.min(1, (clock - GRAB_THROW_TIMES.lands) / (GRAB_THROW_TIMES.free - GRAB_THROW_TIMES.lands)) * (JUMP.total - JUMP.land),
    );
    otherClip.go = undefined;
    return mixPoses(start, otherClip, soft(GRAB_THROW_TIMES.lands - 0.01, GRAB_THROW_TIMES.lands + 0.1));
  },
};
