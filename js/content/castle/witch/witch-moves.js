// The Mountain Witch: half as tall again as a fighter, in two shapes. First a young woman who stands upright and glides, with small knives,
// potions and a bite.
// From half her health on an old one, bent double, who runs on hands and feet and slashes with her long nails. Her size, moves, skeleton
// and the shape of her kimono.
// No drawing and no rules here, only numbers, so that both games can use it. Same layout as scoutmaster-moves.js.
// Poses are drawn at a fighter's size and grown by BODY_SCALE. Metres, seconds, degrees; [right, up, forward].
import {
  RADIANS_PER_DEGREE,
  addVectors,
  crossProduct,
  directionTo,
  boneFrame,
  pointOnBone,
  frameAlong,
  trunkBones,
  shoulderPoint,
  placeLegs,
  easeInOut,
  trackAt,
  valueAlong,
  sub,
  dot,
  len,
  unit,
  placeArm,
  elbowPole,
} from '../../../definitions/large-body.js';
import { ruleShareAt, levelRuleCounts } from '../../../definitions/handling.js';
export { valueAlong };
import { attackNumbersOf } from '../../../definitions/numbers.js';
const HURT = attackNumbersOf('witch'); // damage and posture of every attack
export const BODY_SCALE = 1.5;
export const BODY_SIZES = {
  hip: 0.86,
  spine: 0.97,
  shoulder: [0.16, 1.27, 0],
  neck: 1.32,
  upper: 0.33,
  fore: 0.35,
  thigh: 0.42,
  shin: 0.4,
  hipX: 0.085,
  ankle: 0.07,
  hand: 0.13,
  nails: 0.27,
  knife: 0.25,
  mallow: 0.1,
  thick: 0.08,
};
// upper, fore: arm lengths, the second up to the palm. hand: from there to the fingertips; nails, knife: how much further the old one's
// nails and the young one's knife reach.

// ---------- skeleton ----------
// Bones as [right, up, forward] columns: { at, x, y, z }, at a fighter's size and from her own middle on the floor.
// x points right, y up along the part (for arms and legs: from the joint outwards), z forwards.
const trunk = pose => trunkBones(BODY_SIZES, pose, 0.35 + 0.35 * pose.low);
// r, l: the palms. rc, lc: how far the fingers bend towards her middle, degrees. re, le: how high the elbows are held, 0 to 1. low: 1 while
// she runs on hands and feet, 0 when upright. old: which of her two shapes.
export function bossBones(pose) {
  const body = BODY_SIZES,
    [pitch, yaw, roll] = pose.c,
    frames = trunk(pose);
  frames.head = boneFrame(
    pointOnBone(frames.chest, [0, body.neck - body.spine, 0]),
    pitch * 0.3 + pose.look,
    yaw * 0.25 + (pose.aside || 0),
    roll * 0.5 + pose.tilt,
  );
  for (const [side, sign] of [
    ['r', 1],
    ['l', -1],
  ]) {
    const shoulder = shoulderPoint(body, frames.chest, sign),
      edge = pose[side + 'e'],
      { hand, y } = placeArm(
        frames,
        side,
        shoulder,
        pose[side],
        body.upper,
        body.fore,
        elbowPole(frames.chest, sign, 85 * edge),
        false,
        pose.led,
      ),
      angle = pose[side + 'c'] * RADIANS_PER_DEGREE;
    const inner = unit(
        sub(
          addVectors(
            frames.chest.x.map(value => -value * sign),
            frames.chest.z,
            0.35,
          ),
          y.map(
            value =>
              value *
              dot(
                addVectors(
                  frames.chest.x.map(value => -value * sign),
                  frames.chest.z,
                  0.35,
                ),
                y,
              ),
          ),
        ),
      ),
      palm = addVectors(
        inner.map(value => value * Math.cos(angle)),
        y,
        -Math.sin(angle),
      ); // the palms face each other
    frames['hand_' + side] = frameAlong(
      hand,
      addVectors(
        y.map(value => value * Math.cos(angle)),
        inner,
        Math.sin(angle),
      ),
      palm,
    );
  }
  placeLegs(frames, body, pose, 0.12 + 0.5 * pose.low, -6);
  frames.mane = { ...frames.head };
  return frames;
}
// Where her arms are, in real metres: [elbow, tip of the nails or the knife] for each. This is what hits.
export function weaponLines(pose) {
  const bones = bossBones(pose),
    result = {},
    body = BODY_SIZES;
  for (const side of ['r', 'l']) {
    const hand = bones['hand_' + side];
    result[side] = [
      bones['fore_' + side].at,
      addVectors(hand.at, hand.y, body.hand + (pose.old > 0.5 ? body.nails : side === 'r' ? body.knife : 0)),
    ].map(list => list.map(x => x * BODY_SCALE));
  }
  return result;
}
// How far a pose asks a hand to be beyond the end of its arm. Close to zero for every move.
export const attackStretch = pose => {
  const bones = bossBones(pose);
  return Math.max(...['r', 'l'].map(side => len(sub(bones['hand_' + side].at, pose[side]))));
};

// ---------- poses out of tracks ----------
const mix = (from, to, share) =>
  Array.isArray(from) ? from.map((value, axis) => value + (to[axis] - value) * share) : from + (to - from) * share;
// Every part of her has a track of its own, a list of [time, values...]:
// r, l, or both: an arm: where the palm is from the shoulder, as the chest is turned: [degrees outwards from straight ahead, degrees up
// (more than 90 is behind her head), how far, bend of the fingers inwards, how high the elbow is].
// body: chest [bend, turn, lean]; the hips follow its turn, a little earlier. hips: [right, up, forward]. head: [nod, tilt, how far the
// mouth is open]. low: [on hands and feet].
// right, left: steps as [foot leaves, foot lands, x, z, height, up], seen from her middle when it lands; in between it stays where it is on
// the floor.
// How she stands: young, upright with her hands folded in front of her; old, bent double, her nails hanging near the floor.
const YOUNG = {
    arm: [-14, -44, 0.44, 16, 0.16],
    body: [1, 0, 0],
    hips: [0, 0.022, 0],
    head: [4, 0, 0],
    low: [0],
    fr: [0.065, 0, 0.03],
    fl: [-0.065, 0, -0.03],
  },
  OLD = {
    arm: [20, -24, 0.56, 16, 0.3],
    body: [52, 0, 0],
    hips: [0, -0.22, -0.12],
    head: [-54, 0, 0.12],
    low: [0.3],
    fr: [0.17, 0, 0.1],
    fl: [-0.17, 0, -0.14],
  },
  LEAD = 0.08;
function drawn(move) {
  const REST = move.old && !move.shifts ? OLD : YOUNG,
    STOP = move.old || move.shifts ? OLD : YOUNG,
    size = move.tracks || {},
    end = move.stays ? null : move.total,
    start = move.after && (name => trackAt(move.after.lines[name], move.after.chain)),
    line = (name, part, keys = size[name] || []) => [
      [0, ...(move.from?.[name] || start?.(name) || REST[part])],
      ...keys,
      ...(end ? [[end, ...STOP[part]]] : []),
    ];
  const lines = {
    r: line('r', 'arm', size.r || size.both),
    l: line('l', 'arm', size.l || size.both),
    body: line('body', 'body'),
    hips: line('hips', 'hips'),
    head: line('head', 'head'),
    low: line('low', 'low'),
  };
  const go = time => (move.go && !move.leap ? valueAlong(move.go, time) / BODY_SCALE : 0),
    feet = ['right', 'left'].map((name, i) => {
      const rest = (move.after ? move.after.feet[i] : move.from?.[name]) || (i ? REST.fl : REST.fr),
        steps = (size[name] || []).map(([start, end, x, z, hold = 0.05, y = 0]) => ({
          a: start,
          b: end,
          h: hold,
          to: [x, y, z + (move.slides ? 0 : go(end))],
        }));
      return time => {
        let at = rest;
        for (const step of steps) {
          if (time >= step.b) {
            at = step.to;
            continue;
          }
          if (time > step.a) {
            const share = (time - step.a) / (step.b - step.a),
              eased = easeInOut((share - 0.12) / 0.76);
            at = at.map((value, axis) => value + (step.to[axis] - value) * eased);
            at[1] += step.h * Math.sin(share * Math.PI);
          }
          break;
        }
        return [at[0], at[1], at[2] - (move.slides ? 0 : go(time))];
      };
    }); // slides: her feet are carried along under the kimono
  return { ...move, lines, footing: feet };
}
const reach = (pose, chest, side, scale, [out, up, far, curl, edge]) => {
  pose[side] = addVectors(
    pointOnBone(chest, [BODY_SIZES.shoulder[0] * scale, BODY_SIZES.shoulder[1] - BODY_SIZES.spine, 0]),
    (value => chest.x.map((unused, index) => chest.x[index] * value[0] + chest.y[index] * value[1] + chest.z[index] * value[2]))(
      directionTo(out * scale, up),
    ),
    far,
  );
  if (pose[side][1] < 0.035) pose[side][1] = 0.035;
  pose[side + 'c'] = curl;
  pose[side + 'e'] = edge;
};
export function bossPose(clip, time, far = 1) {
  if (clip.gait === 'crawl') return { ...sprinting(clip, time), led: ruleShareAt(clip, time), low: levelRuleCounts(clip) };
  time = Math.max(0, Math.min(clip.total, time));
  const lines = clip.lines,
    hands = trackAt(lines.head, time),
    old = clip.shifts ? +(time > clip.burst) : +!!clip.old,
    pose = {
      led: ruleShareAt(clip, time),
      p: trackAt(lines.hips, time),
      c: trackAt(lines.body, time),
      turn: trackAt(lines.body, time + LEAD)[1] * 0.55,
      look: hands[0],
      tilt: hands[1],
      jaw: hands[2],
      aside: 0,
      low: trackAt(lines.low, time)[0],
      old,
      spin: 0,
      up: 0,
      fr: clip.footing[0](time),
      fl: clip.footing[1](time),
    };
  if (clip.shakes)
    for (const [before, after, much] of clip.shakes) {
      const scale = easeInOut((time - before) / 0.08) * (1 - easeInOut((time - after + 0.12) / 0.12));
      pose.look += much * scale * Math.sin(time * 61);
      pose.tilt += much * 1.3 * scale * Math.sin(time * 47);
      pose.c[1] += much * 0.5 * scale * Math.sin(time * 39);
      pose.c[2] += much * 0.35 * scale * Math.sin(time * 53);
    }
  if (clip.air) {
    const [y] = trackAt(clip.air, time);
    pose.p[1] += y;
    pose.fr[1] += y;
    pose.fl[1] += y;
  } // air: how high a leap carries all of her
  const chest = trunk(pose).chest;
  for (const [side, sign] of [
    ['r', 1],
    ['l', -1],
  ])
    reach(pose, chest, side, sign, trackAt(lines[side], time));
  if (clip.grips) clip.grips(pose, time);
  return pose;
}
export const mixBossPoses = (from, to, share) => {
  const pose = {};
  for (const name in to)
    pose[name] = Array.isArray(to[name])
      ? to[name].map((value, axis) => from[name][axis] + (value - from[name][axis]) * share)
      : from[name] + (to[name] - from[name]) * share;
  if (from.old !== undefined) pose.old = to.old;
  return pose;
};

// ---------- on hands and feet ----------
// A gallop: both hands land, one just after the other, then both feet come through on the outside of them, and she stretches out and flies
// for a moment. phase 0..1 is one bound.
// k: how fast, 0 to 1. Everything is seen from her middle, so what stands on the floor slides back.
export const GALLOP_STEPS = { cycle: 0.4 };
function crawl(phase, share = 1) {
  const shareAt = x => ((x % 1) + 1) % 1,
    on = (at, from, to) => {
      const swing = shareAt(phase - at);
      if (swing < 0.3) return [from + ((to - from) * swing) / 0.3, 0];
      const value = (swing - 0.3) / 0.7;
      return [to + (from - to) * easeInOut(value), Math.sin(Math.PI * value)];
    },
    wave = Math.sin(phase * 2 * Math.PI),
    late = Math.cos(phase * 2 * Math.PI);
  const pose = {
    p: [0, -0.36 + 0.07 * late * share, -0.22],
    c: [76 - 15 * wave * share, 0, 0],
    turn: 0,
    look: -66 + 13 * wave * share,
    tilt: 3 * Math.sin(phase * 2 * Math.PI + 1) * share,
    jaw: 0.35 + 0.25 * Math.max(0, wave),
    aside: 0,
    low: 1,
    old: 1,
    spin: 0,
    up: 0,
    rc: 26,
    lc: 26,
    re: 0.55,
    le: 0.55,
  };
  const rest = 1 - share,
    hand = (at, z) => {
      const [fighter, hold] = on(at, 0.62, 0.02);
      return [fighter * share + z * rest, 0.04 + 0.24 * hold * share];
    },
    foot = (at, z) => {
      const [fighter, hold] = on(at, 0.32, -0.66);
      return [fighter * share + z * rest, 0.2 * hold * share];
    },
    [ringZ, ringY] = hand(0, 0.44),
    [leftZ, leftY] = hand(0.1, 0.34),
    [frontZ, frontY] = foot(0.47, -0.14),
    [gateZ, backY] = foot(0.57, -0.3);
  pose.r = [0.19, ringY, ringZ];
  pose.l = [-0.19, leftY, leftZ];
  pose.fr = [0.22, frontY, frontZ];
  pose.fl = [-0.22, backY, gateZ];
  return pose;
}
const sprinting = (clip, time) => {
  const pose = crawl(time / GALLOP_STEPS.cycle),
    eased = easeInOut(time / 0.2);
  return eased < 1 ? mixBossPoses(guardOf(1), pose, eased) : pose;
};

// ---------- her two holds ----------
// Seconds into `feed` and `maul`. near: until she has pulled whoever she caught to her. ahead, lift: where the feet of that player are
// then, in real metres. from, until: how long it goes on; release: when she lets go. at: when it hurts. pose: how they hang there, see
// dangle in view.js.
// feed: she draws them up against her, and her teeth go into the neck. maul: she has them on the floor under her.
export const BITE_TIMES = {
  near: 0.26,
  ahead: 0.6,
  lift: 0.42,
  up: [0.1, 0.46],
  from: 0.52,
  until: 1.66,
  release: 1.84,
  at: [0.56, 0.96, 1.36],
  pose: 'bitten',
};
// eye: where the camera goes, for the one who is held: degrees from her front, metres away and up, the height it looks at, and how far in
// front of her. then: from that second on it moves to a second place, low and beside the two faces, for the bite
export const MAUL_TIMES = {
  near: 0.16,
  ahead: 0.32,
  lift: 0,
  up: [0, 0.1],
  from: 0.16,
  until: 1.85,
  release: 2.01,
  at: [0.28, 0.45, 0.62, 0.79, 1.37],
  pose: 'pinned',
  eye: {
    turn: 46,
    away: 3.5,
    up: 2.45,
    look: 0.1,
    mid: 0.62,
    then: { from: 0.99, over: 0.34, turn: 68, away: 3.0, up: 0.8, look: 0.16, mid: 0.8 },
  },
};
export const GRAB_TIMES = { feed: BITE_TIMES, maul: MAUL_TIMES };
export function carriedAt(time, from, entry = BITE_TIMES) {
  const scale =
    easeInOut((time - entry.up[0]) / (entry.up[1] - entry.up[0])) * (1 - easeInOut((time - entry.until) / (entry.release - entry.until)));
  return [
    from + (entry.ahead - from) * easeInOut(time / entry.near) + 0.25 * easeInOut((time - entry.until) / (entry.release - entry.until)),
    entry.lift * scale,
  ];
}

// ---------- attacks: young ----------
// hits, go, aim, chain, front, tall: as in big-toast-moves.js. steady times: everything is at speed 1. leap: how far go is, at least and at
// most; she covers exactly the distance to the player.
// A fan of three small knives out of her sleeve, while she glides backwards.
export const WITCH_THROWS = { knives: { out: 0.5, hand: 'r' }, knives2: { out: 0.36, hand: 'l' }, potion: { out: 0.86, hand: 'r' } };
const thrown = key => [{ at: WITCH_THROWS[key].out, end: WITCH_THROWS[key].out + 0.02, by: 'none' }];
const knives = {
  name: 'Sleeve knives',
  side: 'parryL',
  calls: true,
  slides: true,
  total: 1.12,
  aim: 0.46,
  chain: 0.72,
  ...HURT.knives,
  hits: thrown('knives'),
  go: [
    [0.34, 0],
    [0.86, -2.0],
  ],
  tracks: {
    r: [
      [0.16, -30, -40, 0.34, 40, 0.4],
      [0.32, -52, 4, 0.46, 30, 0.8],
      [0.42, -46, 8, 0.5, 10, 0.8],
      [0.5, 6, 6, 0.66, -14, 0.6],
      [0.58, 44, 2, 0.67, -22, 0.5],
      [0.76, 56, -14, 0.6, -6, 0.3],
      [0.94, 10, -40, 0.48, 10, 0.2],
    ],
    l: [
      [0.18, -30, -40, 0.4, 30, 0.2],
      [0.4, 20, -44, 0.5, 10, 0.2],
      [0.56, 54, -40, 0.62, -12, 0.2],
      [0.8, 34, -46, 0.56, 0, 0.2],
    ],
    body: [
      [0.18, 3, -20, 2],
      [0.38, 2, -34, 4],
      [0.52, 6, 14, -2],
      [0.62, -3, 26, -4],
      [0.84, -5, 10, -2],
    ],
    hips: [
      [0.36, 0, -0.05, 0.02],
      [0.6, 0, -0.06, -0.03],
      [0.86, 0, -0.04, -0.02],
    ],
    head: [
      [0.3, 2, -4, 0],
      [0.54, 2, 5, 0],
      [0.8, 5, 2, 0],
    ],
    left: [[0.34, 0.6, -0.07, -0.16, 0.02]],
    right: [
      [0.4, 0.72, 0.07, 0.12, 0.02],
      [0.9, 1.06, 0.065, 0.03, 0.02],
    ],
  },
};
const knives2 = {
  name: 'Other sleeve',
  side: 'parryR',
  calls: true,
  slides: true,
  total: 1.16,
  aim: 0.3,
  ...HURT.knives2,
  hits: thrown('knives2'),
  go: [
    [0.24, 0],
    [0.76, -2.0],
  ],
  tracks: {
    l: [
      [0.12, -46, -8, 0.44, 30, 0.7],
      [0.26, -52, 8, 0.48, 10, 0.8],
      [0.36, 6, 6, 0.66, -14, 0.6],
      [0.44, 44, 2, 0.67, -22, 0.5],
      [0.64, 56, -14, 0.6, -6, 0.3],
      [0.92, 10, -40, 0.48, 10, 0.2],
    ],
    r: [
      [0.18, 60, -34, 0.6, -6, 0.2],
      [0.44, 60, -42, 0.62, -12, 0.2],
      [0.7, 34, -46, 0.56, 0, 0.2],
    ],
    body: [
      [0.22, 3, 34, -4],
      [0.38, 6, -14, 2],
      [0.48, -3, -26, 4],
      [0.72, -5, -10, 2],
    ],
    hips: [
      [0.24, 0, -0.05, 0.02],
      [0.48, 0, -0.06, -0.03],
      [0.76, 0, -0.04, -0.02],
    ],
    head: [
      [0.18, 2, 4, 0],
      [0.4, 2, -5, 0],
      [0.7, 5, -2, 0],
    ],
    right: [
      [0.24, 0.5, 0.07, 0.12, 0.02],
      [0.86, 1.04, 0.065, 0.03, 0.02],
    ],
    left: [
      [0.3, 0.62, -0.07, -0.1, 0.02],
      [0.9, 1.1, -0.065, -0.03, 0.02],
    ],
  },
};
// She lifts the flask high above her head and lobs it.
const potion = {
  name: 'Mountain brew',
  side: 'parryL',
  calls: true,
  slides: true,
  total: 1.75,
  aim: 0.82,
  ...HURT.potion,
  hits: thrown('potion'),
  go: [
    [0.7, 0],
    [1.1, -1.3],
  ],
  tracks: {
    r: [
      [0.18, -34, -38, 0.34, 40, 0.3],
      [0.4, 20, 52, 0.6, 10, 0.7],
      [0.58, 14, 98, 0.64, -8, 0.8],
      [0.72, 12, 118, 0.62, -20, 0.8],
      [0.8, 10, 86, 0.66, -14, 0.7],
      [0.87, 8, 34, 0.67, 6, 0.5],
      [0.98, 2, -16, 0.66, 20, 0.3],
      [1.24, -6, -38, 0.56, 14, 0.2],
    ],
    l: [
      [0.2, -20, -40, 0.4, 20, 0.2],
      [0.46, 24, 10, 0.62, -6, 0.3],
      [0.74, 20, 14, 0.65, -10, 0.3],
      [0.9, 44, -40, 0.6, -8, 0.2],
      [1.2, 10, -46, 0.5, 8, 0.2],
    ],
    body: [
      [0.2, 4, -10, 0],
      [0.5, -6, -20, 3],
      [0.74, -11, -26, 4],
      [0.88, 14, 12, -2],
      [1.0, 17, 18, -3],
      [1.3, 6, 6, 0],
    ],
    hips: [
      [0.5, 0, 0.0, -0.03],
      [0.74, 0, 0.01, -0.05],
      [0.92, 0, -0.08, 0.04],
      [1.2, 0, -0.05, 0.0],
    ],
    head: [
      [0.3, -4, 0, 0],
      [0.6, -8, 6, 0],
      [0.94, -2, -4, 0.1],
      [1.24, 5, 8, 0],
    ],
    left: [
      [0.62, 0.82, -0.08, 0.2, 0.04],
      [1.2, 1.44, -0.065, -0.03],
    ],
    right: [[1.36, 1.58, 0.065, 0.03]],
  },
};
// Someone is too close: one flat cut with a knife, and away.
const cut = {
  name: 'Farewell cut',
  side: 'parryL',
  slides: true,
  total: 1.2,
  aim: 0.36,
  ...HURT.cut,
  hits: [{ at: 0.42, end: 0.56, by: 'r' }],
  go: [
    [0.24, 0],
    [0.44, 0.55],
    [0.62, 0.55],
    [1.02, -2.0],
  ],
  tracks: {
    r: [
      [0.14, 30, -20, 0.46, 10, 0.4],
      [0.26, 88, 8, 0.58, -10, 0.6],
      [0.36, 86, 8, 0.6, -14, 0.6],
      [0.44, 44, 0, 0.67, -6, 0.4],
      [0.5, 4, -4, 0.67, 0, 0.3],
      [0.58, -44, -6, 0.6, 16, 0.4],
      [0.74, -50, -14, 0.5, 22, 0.4],
      [0.96, -22, -40, 0.46, 18, 0.2],
    ],
    l: [
      [0.2, -24, -30, 0.4, 20, 0.3],
      [0.46, 50, -34, 0.58, -8, 0.3],
      [0.7, 58, -34, 0.6, -10, 0.2],
      [0.98, 10, -44, 0.48, 8, 0.2],
    ],
    body: [
      [0.24, 2, 38, -3],
      [0.36, 4, 36, -3],
      [0.48, 12, 0, 2],
      [0.6, 11, -30, 5],
      [0.78, -4, -20, 2],
      [1.0, -3, -4, 0],
    ],
    hips: [
      [0.28, 0, -0.06, -0.02],
      [0.48, 0, -0.1, 0.04],
      [0.72, 0, -0.06, -0.03],
      [1.0, 0, -0.03, 0],
    ],
    head: [
      [0.3, 0, 5, 0],
      [0.52, -4, -4, 0],
      [0.84, 5, -3, 0],
    ],
    left: [
      [0.22, 0.42, -0.08, 0.2, 0.03],
      [0.62, 0.86, -0.07, -0.1, 0.02],
      [1.02, 1.16, -0.065, -0.03, 0.02],
    ],
    right: [
      [0.6, 0.8, 0.08, 0.14, 0.02],
      [1.0, 1.14, 0.065, 0.03, 0.02],
    ],
  },
};
// Can't be blocked or parried: her arms open as if to embrace someone, then she is there.
const bite = {
  name: 'Cold embrace',
  catches: true,
  side: 'parryL',
  heavy: true,
  slides: true,
  total: 2.15,
  aim: 0.78,
  leap: [0.2, 4.7],
  ...HURT.bite,
  hits: [{ at: 0.86, end: 1.02, by: 'both' }],
  go: [
    [0.66, 0],
    [0.94, 1],
  ],
  tracks: {
    both: [
      [0.2, 20, -34, 0.5, 10, 0.2],
      [0.44, 72, -2, 0.6, -16, 0.4],
      [0.62, 84, 8, 0.62, -24, 0.4],
      [0.76, 72, 8, 0.64, -22, 0.5],
      [0.88, 38, 6, 0.67, -6, 0.5],
      [0.98, 4, 0, 0.6, 24, 0.5],
      [1.08, -14, -2, 0.46, 50, 0.5],
      [1.3, -16, -6, 0.42, 54, 0.4],
      [1.6, 30, -34, 0.54, 10, 0.2],
      [1.86, 20, -48, 0.52, 8, 0.2],
    ],
    body: [
      [0.3, -3, 0, 0],
      [0.64, -8, 0, 3],
      [0.78, 2, 0, 0],
      [0.9, 17, 0, 0],
      [1.04, 24, 0, 0],
      [1.34, 20, 4, 0],
      [1.7, 8, 0, 0],
    ],
    hips: [
      [0.4, 0, 0.0, -0.02],
      [0.66, 0, 0.01, -0.06],
      [0.86, 0, -0.07, 0.06],
      [1.06, 0, -0.12, 0.05],
      [1.4, 0, -0.1, 0.02],
      [1.8, 0, -0.04, 0],
    ],
    head: [
      [0.4, 2, 10, 0],
      [0.66, 6, 14, 0.15],
      [0.88, -8, 0, 0.75],
      [1.02, -4, 0, 0.9],
      [1.12, 2, 0, 0.1],
      [1.5, 12, -6, 0.05],
      [1.8, 6, 0, 0],
    ],
    left: [
      [0.66, 0.9, -0.09, 0.24, 0.04],
      [1.62, 1.86, -0.065, -0.03],
    ],
    right: [
      [0.9, 1.14, 0.09, 0.02, 0.03],
      [1.84, 2.04, 0.065, 0.03],
    ],
  },
};
// A dash without a sound: she leans, and her hair and her sleeves come after her. The way it goes is decided by the rules, see veer in
// witch.js.
const flit = {
  name: 'Glide',
  side: 'parryL',
  calls: true,
  slides: true,
  total: 0.56,
  aim: 9,
  chain: 0.44,
  ...HURT.flit,
  hits: [{ at: 0.54, end: 0.55, by: 'none' }],
  go: [
    [0, 0],
    [1, 0],
  ],
  tracks: {
    both: [
      [0.12, 52, -46, 0.58, -14, 0.1],
      [0.34, 58, -44, 0.6, -16, 0.1],
    ],
    body: [
      [0.12, 3, 0, 0],
      [0.34, 2, 0, 0],
    ],
    hips: [
      [0.1, 0, -0.08, 0],
      [0.34, 0, -0.07, 0],
    ],
    head: [[0.2, 3, 0, 0]],
  },
};
export const FLIT_RULES = { from: 0.06, until: 0.4, far: 3.6 };
// She has someone: she pulls them up against her, bends their head aside with one hand and bites.
const grip = (pose, time, entry, hands, key) => {
  const [ahead, lift] = carriedAt(time, entry.ahead, entry);
  for (const side of ['r', 'l']) {
    const to = hands[side].map((value, axis) => value + (axis === 1 ? lift : axis === 2 ? ahead : 0)).map(value => value / BODY_SCALE);
    pose[side] = mix(pose[side], to, key);
    pose[side + 'c'] = mix(pose[side + 'c'], 30, key);
    pose[side + 'e'] = mix(pose[side + 'e'], 0.35, key);
  }
};
const feed = {
  name: 'Bite',
  side: 'parryL',
  heavy: true,
  calls: true,
  total: 2.6,
  aim: 0,
  ...HURT.feed,
  hits: BITE_TIMES.at.map(at => ({ at, end: at + 0.05, by: 'both' })),
  go: [
    [0, 0],
    [1, 0],
  ],
  shakes: [
    [0.56, 0.74, 5],
    [0.96, 1.08, 3],
    [1.36, 1.48, 3],
  ],
  grips: (pose, time) =>
    grip(
      pose,
      time,
      BITE_TIMES,
      { r: [0.05, 1.36, 0.2], l: [-0.26, 0.86, 0.24] },
      easeInOut(time / 0.18) * (1 - easeInOut((time - BITE_TIMES.until) / 0.1)),
    ),
  from: {
    r: [-14, -2, 0.46, 50, 0.5],
    l: [-14, -2, 0.46, 50, 0.5],
    body: [24, 0, 0],
    hips: [0, -0.12, 0.05],
    head: [-4, 0, 0.9],
    right: [0.09, 0, 0.02],
    left: [-0.09, 0, 0.24],
  },
  tracks: {
    both: [
      [BITE_TIMES.until, -4, 0, 0.46, 20, 0.5],
      [BITE_TIMES.release, 16, -2, 0.66, -18, 0.5],
      [1.98, 34, -10, 0.64, -16, 0.3],
      [2.24, 16, -40, 0.52, 6, 0.2],
    ],
    body: [
      [0.2, 12, -4, 3],
      [0.42, 4, -8, 5],
      [0.54, 24, -6, 9],
      [0.96, 27, -6, 10],
      [1.36, 25, -7, 10],
      [1.62, 20, -4, 6],
      [1.7, 4, 0, 0],
      [1.84, 18, 0, 0],
      [2.1, 3, 0, 0],
    ],
    hips: [
      [0.24, 0, -0.07, 0.02],
      [0.44, 0, -0.02, -0.02],
      [0.56, 0, -0.08, 0.02],
      [1.4, 0, -0.07, 0.02],
      [1.7, 0, -0.03, -0.03],
      [1.86, 0, -0.08, 0.04],
      [2.2, 0, -0.03, 0],
    ],
    head: [
      [0.22, -4, 6, 0.3],
      [0.42, -22, 20, 1],
      [0.54, 16, 26, 0.6],
      [0.62, 18, 26, 0.25],
      [0.92, 14, 24, 0.5],
      [0.98, 20, 27, 0.2],
      [1.32, 14, 24, 0.5],
      [1.4, 20, 27, 0.2],
      [1.62, -6, 10, 0.3],
      [1.84, -4, 0, 0.2],
      [2.1, -10, -8, 0.12],
      [2.34, 2, -6, 0],
    ],
    left: [[1.94, 2.18, -0.065, -0.03]],
    right: [[2.2, 2.44, 0.065, 0.03]],
  },
};

// Parrying, see boss-blocking.js. up: the knife across in front of her, her other sleeve under it, for as long as wards says. turn: she
// strikes the other's weapon aside.
const sleeveup = {
  name: 'Knife across',
  side: 'parryL',
  calls: true,
  slides: true,
  total: 0.96,
  aim: 0.68,
  chain: 0.4,
  wards: [0.08, 0.7],
  ...HURT.sleeveup,
  hits: [{ at: 0.7, end: 0.71, by: 'none' }],
  go: [
    [0, 0],
    [1, 0],
  ],
  tracks: {
    r: [
      [0.1, -22, 4, 0.5, -46, 0.7],
      [0.7, -24, 5, 0.5, -48, 0.7],
    ],
    l: [
      [0.1, -6, -20, 0.48, 24, 0.4],
      [0.7, -6, -22, 0.48, 24, 0.4],
    ],
    body: [
      [0.1, 4, -14, 2],
      [0.7, 5, -16, 2],
    ],
    hips: [
      [0.1, 0, -0.08, -0.03],
      [0.7, 0, -0.08, -0.03],
    ],
    head: [
      [0.1, 3, 6, 0],
      [0.7, 3, 8, 0],
    ],
  },
};
const sleeveturn = {
  name: 'Parried',
  side: 'parryL',
  calls: true,
  slides: true,
  warded: true,
  total: 0.84,
  aim: 0.3,
  chain: 0.46,
  ...HURT.sleeveturn,
  hits: [{ at: 0.38, end: 0.39, by: 'none' }],
  go: [
    [0, 0],
    [1, 0],
  ],
  tracks: {
    r: [
      [0.06, 10, 12, 0.6, -30, 0.7],
      [0.15, 66, 14, 0.64, -10, 0.5],
      [0.28, 58, -4, 0.58, 6, 0.4],
      [0.5, 0, -40, 0.46, 16, 0.2],
    ],
    l: [
      [0.14, 20, -34, 0.52, 10, 0.3],
      [0.5, -10, -42, 0.45, 16, 0.2],
    ],
    body: [
      [0.13, 3, 22, -4],
      [0.3, 2, 16, -2],
      [0.5, 1, 0, 0],
    ],
    hips: [
      [0.12, 0, -0.08, 0.03],
      [0.5, 0, -0.02, 0],
    ],
    head: [
      [0.14, -2, -8, 0.1],
      [0.5, 2, 0, 0],
    ],
  },
};

// ---------- attacks: old ----------
// Wide slashes with all her nails, from far behind one shoulder to far behind the other. They follow each other without a rest.
const claw1 = {
  name: 'Nail rake',
  old: true,
  side: 'parryL',
  total: 1.2,
  aim: 0.36,
  chain: 0.66,
  ...HURT.claw1,
  hits: [{ at: 0.44, end: 0.6, by: 'r' }],
  go: [
    [0.22, 0],
    [0.52, 1.5],
  ],
  tracks: {
    r: [
      [0.14, 70, 0, 0.56, 0, 0.5],
      [0.28, 124, 30, 0.62, -20, 0.7],
      [0.36, 128, 34, 0.63, -24, 0.7],
      [0.44, 92, 20, 0.66, -16, 0.5],
      [0.52, 30, 8, 0.67, 0, 0.4],
      [0.6, -34, -2, 0.64, 18, 0.4],
      [0.72, -66, -12, 0.52, 28, 0.4],
      [0.92, -30, -26, 0.5, 22, 0.3],
    ],
    l: [
      [0.2, 10, -30, 0.52, 20, 0.4],
      [0.46, 56, -16, 0.6, -6, 0.5],
      [0.7, 96, -4, 0.62, -14, 0.6],
      [0.96, 50, -22, 0.58, 4, 0.4],
    ],
    body: [
      [0.16, 40, -26, 5],
      [0.34, 30, -48, 9],
      [0.44, 38, -22, 3],
      [0.52, 48, 12, -4],
      [0.62, 52, 40, -9],
      [0.8, 52, 42, -9],
      [1.0, 52, 14, -3],
    ],
    hips: [
      [0.28, 0.05, -0.16, -0.12],
      [0.5, 0, -0.26, -0.02],
      [0.68, -0.05, -0.27, 0.0],
      [1.0, 0, -0.23, -0.1],
    ],
    head: [
      [0.3, -46, 12, 0.6],
      [0.5, -52, -4, 1],
      [0.74, -54, -8, 0.5],
      [1.0, -54, 0, 0.2],
    ],
    left: [[0.18, 0.44, -0.22, 0.26, 0.1]],
    right: [[0.5, 0.72, 0.18, 0.06, 0.06]],
  },
};
const claw2 = {
  name: 'Back rake',
  old: true,
  side: 'parryR',
  total: 1.16,
  aim: 0.24,
  chain: 0.62,
  ...HURT.claw2,
  hits: [{ at: 0.38, end: 0.54, by: 'l' }],
  go: [
    [0.16, 0],
    [0.46, 1.5],
  ],
  tracks: {
    l: [
      [0.12, 116, 20, 0.62, -12, 0.7],
      [0.24, 128, 34, 0.63, -24, 0.7],
      [0.3, 126, 34, 0.63, -24, 0.7],
      [0.38, 92, 20, 0.66, -16, 0.5],
      [0.46, 30, 8, 0.67, 0, 0.4],
      [0.54, -34, -2, 0.64, 18, 0.4],
      [0.66, -66, -12, 0.52, 28, 0.4],
      [0.88, -30, -26, 0.5, 22, 0.3],
    ],
    r: [
      [0.16, -20, -24, 0.52, 20, 0.4],
      [0.4, 56, -16, 0.6, -6, 0.5],
      [0.64, 96, -4, 0.62, -14, 0.6],
      [0.92, 50, -22, 0.58, 4, 0.4],
    ],
    body: [
      [0.12, 44, 50, -9],
      [0.28, 32, 50, -9],
      [0.38, 38, 22, -3],
      [0.46, 48, -12, 4],
      [0.56, 52, -40, 9],
      [0.74, 52, -42, 9],
      [0.96, 52, -14, 3],
    ],
    hips: [
      [0.24, -0.05, -0.16, -0.1],
      [0.44, 0, -0.26, -0.02],
      [0.62, 0.05, -0.27, 0.0],
      [0.96, 0, -0.23, -0.1],
    ],
    head: [
      [0.24, -46, -12, 0.6],
      [0.44, -52, 4, 1],
      [0.68, -54, 8, 0.5],
      [0.96, -54, 0, 0.2],
    ],
    right: [
      [0.12, 0.38, 0.22, 0.26, 0.1],
      [0.98, 1.12, 0.17, 0.1],
    ],
    left: [
      [0.44, 0.64, -0.18, -0.02, 0.06],
      [0.92, 1.08, -0.17, -0.14],
    ],
  },
};
// Both hands at once, thrown wide open and crossed in front of her. Afterwards she is spent for a moment.
const claw3 = {
  name: 'Open ribs',
  old: true,
  side: 'parryL',
  heavy: true,
  total: 1.75,
  aim: 0.4,
  ...HURT.claw3,
  hits: [{ at: 0.54, end: 0.68, by: 'both' }],
  go: [
    [0.3, 0],
    [0.6, 1.9],
  ],
  tracks: {
    both: [
      [0.18, 80, 20, 0.6, -10, 0.7],
      [0.36, 116, 46, 0.62, -26, 0.8],
      [0.46, 118, 48, 0.63, -28, 0.8],
      [0.54, 88, 26, 0.66, -18, 0.6],
      [0.62, 30, 6, 0.67, 0, 0.4],
      [0.68, -10, -6, 0.64, 16, 0.4],
      [0.8, -40, -20, 0.52, 28, 0.4],
      [1.1, -24, -22, 0.5, 24, 0.3],
      [1.42, 6, -26, 0.54, 18, 0.3],
    ],
    body: [
      [0.18, 34, 0, 0],
      [0.42, 8, 0, 0],
      [0.5, 12, 0, 0],
      [0.62, 50, 0, 0],
      [0.74, 64, 0, 0],
      [1.1, 62, 4, 2],
      [1.44, 56, 0, 0],
    ],
    hips: [
      [0.2, 0, -0.22, -0.12],
      [0.44, 0, -0.08, -0.12],
      [0.62, 0, -0.28, 0.04],
      [0.8, 0, -0.32, 0.02],
      [1.2, 0, -0.3, -0.02],
      [1.5, 0, -0.24, -0.1],
    ],
    head: [
      [0.4, -34, 0, 0.9],
      [0.6, -56, 0, 1],
      [0.84, -56, 0, 0.5],
      [1.1, -46, 8, 0.5],
      [1.36, -52, -6, 0.4],
    ],
    right: [
      [0.26, 0.56, 0.22, 0.24, 0.16],
      [1.42, 1.62, 0.17, 0.1],
    ],
    left: [
      [0.34, 0.62, -0.22, 0.06, 0.14],
      [1.5, 1.7, -0.17, -0.14],
    ],
  },
};
// Sideways or back on hands and feet, like a spider.
const skitter = {
  name: 'Skitter',
  old: true,
  side: 'parryL',
  calls: true,
  slides: true,
  total: 0.52,
  aim: 9,
  chain: 0.42,
  ...HURT.skitter,
  hits: [{ at: 0.5, end: 0.51, by: 'none' }],
  go: [
    [0, 0],
    [1, 0],
  ],
  tracks: {
    r: [
      [0.1, 26, 22, 0.6, 20, 0.5],
      [0.18, 40, 0, 0.6, 20, 0.5],
      [0.26, 10, 20, 0.62, 20, 0.5],
      [0.34, 40, 2, 0.6, 20, 0.5],
      [0.44, 20, 0, 0.58, 18, 0.4],
    ],
    l: [
      [0.1, 40, 0, 0.6, 20, 0.5],
      [0.18, 10, 20, 0.62, 20, 0.5],
      [0.26, 40, 2, 0.6, 20, 0.5],
      [0.34, 14, 20, 0.62, 20, 0.5],
      [0.44, 22, -4, 0.58, 18, 0.4],
    ],
    body: [
      [0.1, 74, 8, 3],
      [0.18, 74, -8, -3],
      [0.26, 74, 8, 3],
      [0.34, 72, -6, -2],
    ],
    hips: [
      [0.1, 0, -0.38, -0.16],
      [0.36, 0, -0.36, -0.16],
    ],
    head: [
      [0.1, -68, 8, 0.4],
      [0.22, -68, -8, 0.4],
      [0.36, -66, 4, 0.3],
    ],
    low: [
      [0.1, 1],
      [0.38, 1],
    ],
    right: [
      [0.02, 0.12, 0.28, 0.06],
      [0.2, 0.3, 0.2, -0.06],
      [0.4, 0.5, 0.17, 0.1],
    ],
    left: [
      [0.1, 0.22, -0.28, -0.1],
      [0.28, 0.38, -0.2, 0.0],
      [0.42, 0.52, -0.17, -0.14],
    ],
  },
};
export const SCUTTLE_RULES = { from: 0.02, until: 0.4, far: 3.4 };
// She drops on hands and feet and runs. The rules decide when she jumps.
export const RUN_RULES_OF_WITCH = { speed: 10.5, near: 7.6, most: 2.6, least: 0.32, turn: 2.6 };
const sprint = {
  name: 'On all fours',
  old: true,
  gait: 'crawl',
  side: 'parryL',
  calls: true,
  total: RUN_RULES_OF_WITCH.most,
  aim: 0,
  ...HURT.sprint,
  hits: [{ at: RUN_RULES_OF_WITCH.most - 0.02, end: RUN_RULES_OF_WITCH.most - 0.01, by: 'none' }],
  go: [
    [0, 0],
    [1, 0],
  ],
};
// Can't be blocked or parried. She lands on whoever she hits.
const CROUCH = {
  r: [16, 8, 0.52, 26, 0.6],
  l: [16, 2, 0.5, 26, 0.6],
  body: [78, 0, 0],
  hips: [0, -0.46, -0.24],
  head: [-70, 0, 0.3],
  low: [1],
  right: [0.24, 0, -0.1],
  left: [-0.24, 0, -0.22],
};
const pounce = {
  name: 'Savage leap',
  old: true,
  catches: true,
  side: 'parryL',
  heavy: true,
  slides: true,
  total: 2.65,
  aim: 0.5,
  leap: [1.0, 8.6],
  ...HURT.pounce,
  hits: [{ at: 1.03, end: 1.18, by: 'both' }],
  go: [
    [0.5, 0],
    [1.16, 1],
  ],
  from: CROUCH,
  air: [
    [0.5, 0],
    [0.64, 0.52],
    [0.81, 0.88],
    [0.97, 0.74],
    [1.16, 0],
  ],
  tracks: {
    both: [
      [0.2, 18, 4, 0.46, 30, 0.7],
      [0.44, 20, 0, 0.42, 34, 0.8],
      [0.57, 56, 50, 0.6, -10, 0.7],
      [0.74, 84, 56, 0.64, -20, 0.7],
      [0.95, 88, 50, 0.65, -20, 0.7],
      [1.07, 44, 34, 0.67, -6, 0.6],
      [1.16, 2, 12, 0.66, 26, 0.4],
      [1.28, 16, 6, 0.6, 28, 0.5],
      [1.54, 24, 8, 0.62, 24, 0.5],
      [1.92, 18, 4, 0.54, 24, 0.5],
      [2.3, 20, -14, 0.54, 18, 0.4],
    ],
    body: [
      [0.24, 82, 0, 0],
      [0.46, 84, 0, 0],
      [0.64, 40, 0, 0],
      [0.87, 44, 0, 0],
      [1.16, 74, 0, 0],
      [1.28, 82, 0, 0],
      [1.6, 78, 6, 4],
      [1.96, 72, -4, -3],
      [2.3, 58, 0, 0],
    ],
    hips: [
      [0.24, 0, -0.5, -0.26],
      [0.46, 0, -0.54, -0.3],
      [0.64, 0, -0.1, 0.1],
      [0.87, 0, 0.22, 0.06],
      [1.05, 0, 0.06, 0.0],
      [1.22, 0, -0.46, -0.14],
      [1.4, 0, -0.52, -0.2],
      [1.9, 0, -0.44, -0.18],
      [2.3, 0, -0.28, -0.12],
    ],
    head: [
      [0.3, -72, 0, 0.5],
      [0.46, -74, 6, 0.8],
      [0.69, -40, 0, 1],
      [1.12, -58, 0, 1],
      [1.3, -52, 0, 0.4],
      [1.56, -44, 16, 0.5],
      [1.8, -48, -14, 0.5],
      [2.2, -54, 0, 0.2],
    ],
    low: [
      [0.5, 1],
      [0.69, 0.5],
      [0.97, 0.5],
      [1.22, 1],
      [2.0, 1],
    ],
    right: [
      [0.54, 0.72, 0.16, -0.46, 0, 0.24],
      [0.72, 1.22, 0.26, -0.02, 0.1],
      [2.1, 2.36, 0.17, 0.1],
    ],
    left: [
      [0.54, 0.72, -0.16, -0.56, 0, 0.2],
      [0.72, 1.24, -0.26, -0.14, 0.1],
      [2.26, 2.5, -0.17, -0.14],
    ],
  },
};
// On top of them: teeth and nails by turns, and she kicks herself off.
// Right, left, right, left, all four alike, and one bite at the end with both hands flat on the floor. swipe: one of these for the arm that
// rakes at time t: from far outside, low over whoever is under her at t, and right across; the chest winds up and turns with it.
const swipe = time => [
    [time - 0.12, 70, 34, 0.56, -10, 0.8],
    [time - 0.075, 104, 50, 0.62, -16, 0.8],
    [time - 0.04, 74, 40, 0.65, -10, 0.7],
    [time, 8, 32, 0.56, 6, 0.7],
    [time + 0.035, -44, 26, 0.62, 20, 0.5],
    [time + 0.06, -56, 20, 0.58, 24, 0.5],
    [time + 0.12, 10, 14, 0.56, 24, 0.6],
  ],
  winds = (time, scale) => [
    [time - 0.075, 58, -36 * scale, 9 * scale],
    [time + 0.05, 72, 32 * scale, -8 * scale],
  ],
  RAKES = MAUL_TIMES.at.slice(0, 4),
  BITE = MAUL_TIMES.at[4];
const maul = {
  name: 'Mauling',
  old: true,
  side: 'parryL',
  heavy: true,
  calls: true,
  total: 2.74,
  aim: 0,
  ...HURT.maul,
  hits: MAUL_TIMES.at.map((at, i) => ({ at, end: at + 0.07, by: at === BITE ? 'teeth' : 'rl'[i % 2] })),
  go: [
    [MAUL_TIMES.until, 0],
    [2.31, -2.6],
  ],
  slides: true,
  shakes: [[BITE + 0.06, BITE + 0.42, 9]],
  from: {
    r: [10, 14, 0.62, 26, 0.4],
    l: [10, 14, 0.62, 26, 0.4],
    body: [74, 0, 0],
    hips: [0, -0.4, -0.1],
    head: [-58, 0, 1],
    low: [1],
    right: [0.27, 0, 0.06],
    left: [-0.27, 0, -0.04],
  },
  tracks: {
    r: [
      ...swipe(RAKES[0]),
      ...swipe(RAKES[2]),
      [BITE - 0.2, 46, 26, 0.6, 10, 0.7],
      [BITE - 0.02, 34, -18, 0.6, 26, 0.6],
      [MAUL_TIMES.until, 34, -18, 0.6, 26, 0.6],
      [2.01, 20, 16, 0.66, 0, 0.5],
      [2.21, 30, 2, 0.6, 10, 0.5],
      [2.43, 24, -14, 0.56, 16, 0.4],
    ],
    l: [
      [0.16, 14, 14, 0.54, 20, 0.6],
      ...swipe(RAKES[1]),
      ...swipe(RAKES[3]),
      [BITE - 0.2, 46, 26, 0.6, 10, 0.7],
      [BITE - 0.02, 34, -18, 0.6, 26, 0.6],
      [MAUL_TIMES.until, 34, -18, 0.6, 26, 0.6],
      [2.01, 20, 16, 0.66, 0, 0.5],
      [2.21, 30, 2, 0.6, 10, 0.5],
      [2.43, 24, -14, 0.56, 16, 0.4],
    ],
    body: [
      ...RAKES.flatMap((rake, i) => winds(rake, i % 2 ? -1 : 1)),
      [BITE - 0.2, 56, 0, 0],
      [BITE, 106, 0, 0],
      [BITE + 0.16, 104, 0, 0],
      [BITE + 0.28, 98, 0, 0],
      [MAUL_TIMES.until, 104, 0, 0],
      [1.99, 60, 0, 0],
      [2.21, 74, 0, 0],
      [2.43, 60, 0, 0],
    ],
    hips: [
      [0.28, 0, -0.36, -0.14],
      [0.79, 0, -0.36, -0.14],
      [BITE - 0.2, 0, -0.34, -0.16],
      [BITE, 0, -0.47, 0.02],
      [MAUL_TIMES.until, 0, -0.47, 0.02],
      [2.03, 0, -0.16, -0.1],
      [2.23, 0, -0.44, -0.16],
      [2.43, 0, -0.3, -0.12],
    ],
    head: [
      ...RAKES.map((rake, i) => [rake - 0.06, -52, i % 2 ? 12 : -10, 1]),
      [BITE - 0.18, -62, 0, 1],
      [BITE - 0.04, 14, 0, 1],
      [BITE + 0.02, 22, 0, 0.2],
      [MAUL_TIMES.until, 18, 0, 0.3],
      [2.03, -60, 0, 1],
      [2.39, -54, 0, 0.4],
    ],
    low: [[2.21, 1]],
    right: [
      [1.87, 2.21, 0.24, 0.02, 0.2],
      [2.43, 2.61, 0.17, 0.1],
    ],
    left: [
      [1.89, 2.25, -0.24, -0.12, 0.18],
      [2.49, 2.69, -0.17, -0.14],
    ],
  },
};

const from = { knives2: 'knives', claw2: 'claw1', claw3: 'claw2', sleeveturn: 'sleeveup' };
export const WITCH_MOVES = {};
for (const [key, move] of Object.entries({
  knives,
  knives2,
  potion,
  cut,
  bite,
  feed,
  flit,
  claw1,
  claw2,
  claw3,
  skitter,
  sprint,
  pounce,
  maul,
  sleeveup,
  sleeveturn,
})) {
  const was = WITCH_MOVES[from[key]];
  if (!move.old && move.slides)
    // she keeps her knees nearly straight
    move.tracks = { ...move.tracks, hips: move.tracks.hips.map(([time, x, y, z]) => [time, x, y < 0 ? y * 0.45 : y, z]) };
  WITCH_MOVES[key] = drawn({
    ...move,
    id: key,
    turns: 0,
    ...(was ? { after: { lines: was.lines, chain: was.chain, feet: was.footing.map(action => action(was.chain)) } } : {}),
    hits: move.hits.map(hit => ({ damage: move.damage, posture: move.posture, heavy: !!move.heavy, side: move.side, tall: 2.1, ...hit })),
  });
}

// ---------- everything else she does ----------
const KNEEL = { body: [26, 0, 0], hips: [0, -0.4, 0.02] },
  WRECK = { body: [70, 0, 0], hips: [0, -0.5, -0.1] };
const DOWN = {
    r: [12, -50, 0.6, 10, 0.1],
    l: [30, -34, 0.4, 30, 0.2],
    head: [20, -10, 0.2],
    right: [0.1, 0, 0.24],
    left: [-0.1, 0.03, -0.34],
  },
  HEAP = { r: [20, 6, 0.6, 16, 0.4], l: [26, 0, 0.56, 16, 0.4], head: [-20, 12, 0.4], right: [0.22, 0, 0.04], left: [-0.22, 0.02, -0.24] };
const CLIPS = {
  guard: { total: 1 },
  // thrown back by a parry, stretched to as long as she is locked: her sleeves fly up and she turns half round on her heel
  recoil: {
    total: 0.85,
    slides: true,
    tracks: {
      r: [
        [0.08, 40, 10, 0.6, 0, 0.4],
        [0.18, 84, 50, 0.65, -20, 0.5],
        [0.3, 104, 54, 0.64, -22, 0.5],
        [0.52, 70, -10, 0.58, -6, 0.3],
      ],
      l: [
        [0.14, 60, -14, 0.6, -10, 0.3],
        [0.34, 76, 0, 0.62, -14, 0.3],
        [0.58, 30, -40, 0.5, 6, 0.2],
      ],
      body: [
        [0.12, -14, -26, 6],
        [0.3, -18, -32, 7],
        [0.56, 0, -8, 1],
      ],
      hips: [
        [0.14, 0.02, -0.05, -0.08],
        [0.36, 0.01, -0.07, -0.09],
        [0.62, 0, -0.03, -0.02],
      ],
      head: [
        [0.12, -16, 10, 0.5],
        [0.36, -8, 12, 0.2],
      ],
      right: [
        [0.04, 0.24, 0.08, -0.26, 0.03],
        [0.58, 0.76, 0.065, 0.03, 0.02],
      ],
    },
  },
  // on one knee after a posture break, one hand on the floor
  stagger: {
    total: 3,
    tracks: {
      r: [
        [0.16, 50, 20, 0.6, -8, 0.4],
        [0.42, ...DOWN.r],
        [2.5, ...DOWN.r],
      ],
      l: [
        [0.18, 60, 10, 0.58, -8, 0.4],
        [0.44, ...DOWN.l],
        [2.5, ...DOWN.l],
      ],
      body: [
        [0.14, -10, 10, 0],
        [0.42, ...KNEEL.body],
        [1.2, 31, -4, -3],
        [2.0, 27, 4, 3],
        [2.5, 31, 0, 0],
      ],
      hips: [
        [0.42, ...KNEEL.hips],
        [2.55, ...KNEEL.hips],
      ],
      head: [
        [0.16, -14, 0, 0.5],
        [0.46, ...DOWN.head],
        [1.1, 24, 10, 0.2],
        [1.8, 20, -10, 0.2],
        [2.5, 20, 0, 0.1],
      ],
      left: [
        [0.06, 0.34, -0.1, -0.34, 0.04, 0.03],
        [2.56, 2.8, -0.065, -0.03],
      ],
      right: [
        [0.22, 0.42, 0.1, 0.24],
        [2.74, 2.92, 0.065, 0.03],
      ],
    },
  },
  struck: {
    total: 1.5,
    from: { ...DOWN, ...KNEEL },
    tracks: {
      both: [
        [0.12, 20, -30, 0.5, 10, 0.4],
        [0.34, 10, -28, 0.48, 16, 0.4],
        [0.46, 40, 10, 0.6, -10, 0.5],
        [0.62, 70, 44, 0.65, -20, 0.5],
        [0.8, 76, 20, 0.62, -14, 0.4],
        [1.08, 30, -40, 0.52, 4, 0.2],
      ],
      body: [
        [0.12, 36, -2, 1],
        [0.34, 42, -5, 2],
        [0.48, 6, -12, 5],
        [0.62, -20, -16, 6],
        [0.82, -14, -6, 0],
        [1.08, 6, 3, -2],
      ],
      hips: [
        [0.14, 0, -0.42, 0.05],
        [0.36, 0, -0.41, 0.07],
        [0.58, 0, -0.2, -0.08],
        [0.82, 0, -0.13, -0.09],
        [1.12, 0, -0.07, -0.03],
      ],
      head: [
        [0.12, 18, 0, 0.5],
        [0.36, 20, 0, 0.3],
        [0.52, -6, 0, 0.9],
        [0.66, -20, 0, 0.7],
        [0.95, -2, 8, 0.2],
      ],
      left: [
        [0.4, 0.6, -0.09, -0.36],
        [1.1, 1.32, -0.065, -0.03],
      ],
      right: [
        [0.6, 0.84, 0.08, -0.1],
        [1.3, 1.44, 0.065, 0.03],
      ],
    },
  },
  // half her health is gone. She clutches her face, folds up, and what straightens a little after the smoke is not the same woman: arms
  // flung wide, nails out, she shrieks
  ignite: {
    total: 2.4,
    burst: 1.2,
    shifts: true,
    shakes: [
      [0.55, 1.2, 5],
      [1.36, 2.05, 4],
    ],
    tracks: {
      both: [
        [0.22, 30, 10, 0.52, 0, 0.5],
        [0.42, -24, 34, 0.34, 50, 0.6],
        [0.8, -28, 38, 0.32, 56, 0.6],
        [1.12, -28, 40, 0.3, 60, 0.6],
        [1.24, 30, 20, 0.44, 20, 0.7],
        [1.36, 84, 34, 0.62, -24, 0.7],
        [1.6, 98, 44, 0.65, -28, 0.7],
        [1.98, 92, 36, 0.64, -26, 0.6],
        [2.16, 50, 0, 0.58, 0, 0.4],
      ],
      body: [
        [0.2, -10, 0, 0],
        [0.44, 16, 0, 0],
        [0.84, 40, 6, 3],
        [1.14, 62, 0, 0],
        [1.24, 66, 0, 0],
        [1.38, 22, 0, 0],
        [1.62, 16, 0, 0],
        [2.0, 24, 0, 0],
        [2.2, 46, 0, 0],
      ],
      hips: [
        [0.2, 0, 0.0, -0.04],
        [0.46, 0, -0.08, -0.02],
        [0.9, 0, -0.24, -0.02],
        [1.18, 0, -0.44, -0.02],
        [1.38, 0, -0.16, -0.06],
        [1.62, 0, -0.12, -0.08],
        [2.02, 0, -0.16, -0.1],
      ],
      head: [
        [0.2, -18, 0, 0.6],
        [0.46, 20, 0, 0.3],
        [1.14, 24, 0, 0.2],
        [1.26, 0, 0, 0.3],
        [1.4, -44, 0, 1],
        [1.6, -50, 8, 1],
        [1.96, -46, -6, 1],
        [2.16, -52, 0, 0.4],
      ],
      low: [
        [1.18, 0],
        [1.4, 0.3],
      ],
      right: [
        [1.2, 1.36, 0.24, 0.12, 0.08],
        [2.08, 2.24, 0.17, 0.1],
      ],
      left: [
        [1.24, 1.4, -0.24, -0.12, 0.08],
        [2.16, 2.32, -0.17, -0.14],
      ],
    },
  },
  victory: {
    total: 1.6,
    stays: true,
    tracks: {
      r: [
        [0.4, -30, 20, 0.4, 30, 0.4],
        [0.8, -34, 34, 0.34, 44, 0.4],
        [1.6, -34, 34, 0.34, 44, 0.4],
      ],
      l: [
        [0.6, -22, -34, 0.36, 30, 0.1],
        [1.6, -22, -34, 0.36, 30, 0.1],
      ],
      body: [
        [0.6, -3, -10, 2],
        [1.6, -3, -10, 2],
      ],
      head: [
        [0.6, 6, 10, 0.0],
        [1.0, 8, 14, 0],
        [1.6, 8, 14, 0],
      ],
    },
  }, // she laughs behind her sleeve
  defeat: {
    total: 2.4,
    stays: true,
    tracks: {
      both: [
        [0.25, 60, 30, 0.6, -16, 0.5],
        [0.8, 24, -46, 0.62, 0, 0.2],
        [1.25, 22, -44, 0.6, 0, 0.2],
        [1.75, 40, 70, 0.62, 0, 0.4],
        [2.4, 40, 70, 0.62, 0, 0.4],
      ],
      body: [
        [0.25, -14, 8, 4],
        [0.85, 14, 4, 2],
        [1.3, 24, 0, -2],
        [1.75, 86, 0, 0],
        [2.4, 87, 0, 0],
      ],
      hips: [
        [0.25, 0, -0.04, -0.06],
        [0.85, 0, -0.5, 0.02],
        [1.3, 0, -0.49, 0.03],
        [1.75, 0, -0.74, 0.14],
        [2.4, 0, -0.74, 0.14],
      ],
      head: [
        [0.25, -16, 0, 0.8],
        [0.85, 10, 0, 0.4],
        [1.35, 16, 10, 0.2],
        [1.8, -10, 20, 0.1],
        [2.4, -10, 22, 0.1],
      ],
      right: [
        [0.3, 0.7, 0.11, -0.3, 0.05, 0.02],
        [1.4, 1.75, 0.11, -0.46, 0.02, 0.03],
      ],
      left: [
        [0.45, 0.85, -0.11, -0.34, 0.05, 0.02],
        [1.45, 1.78, -0.11, -0.46, 0.02, 0.03],
      ],
    },
  },
};
const WILD = {
  guard: { total: 1 },
  recoil: {
    total: 0.85,
    slides: true,
    tracks: {
      r: [
        [0.08, 60, 20, 0.6, 0, 0.6],
        [0.18, 100, 60, 0.65, -20, 0.7],
        [0.3, 112, 66, 0.64, -22, 0.7],
        [0.54, 60, 0, 0.58, 0, 0.4],
      ],
      l: [
        [0.14, 70, 10, 0.6, -10, 0.5],
        [0.34, 90, 34, 0.62, -14, 0.6],
        [0.58, 40, -10, 0.56, 6, 0.4],
      ],
      body: [
        [0.12, 18, -24, 7],
        [0.3, 8, -32, 9],
        [0.56, 40, -8, 2],
      ],
      hips: [
        [0.14, 0.03, -0.16, -0.22],
        [0.36, 0.02, -0.2, -0.24],
        [0.62, 0, -0.22, -0.16],
      ],
      head: [
        [0.12, -40, 14, 1],
        [0.36, -30, 16, 0.7],
        [0.62, -50, 0, 0.3],
      ],
      right: [
        [0.04, 0.24, 0.2, -0.3, 0.06],
        [0.56, 0.76, 0.17, 0.1],
      ],
      left: [
        [0.3, 0.48, -0.2, -0.36, 0.05],
        [0.66, 0.82, -0.17, -0.14],
      ],
    },
  },
  stagger: {
    total: 3,
    tracks: {
      r: [
        [0.16, 60, 40, 0.62, -8, 0.6],
        [0.42, ...HEAP.r],
        [2.5, ...HEAP.r],
      ],
      l: [
        [0.18, 70, 34, 0.6, -8, 0.6],
        [0.44, ...HEAP.l],
        [2.5, ...HEAP.l],
      ],
      body: [
        [0.14, 16, 10, 0],
        [0.42, ...WRECK.body],
        [1.2, 74, -6, -4],
        [2.0, 68, 6, 4],
        [2.5, 72, 0, 0],
      ],
      hips: [
        [0.42, ...WRECK.hips],
        [2.55, ...WRECK.hips],
      ],
      head: [
        [0.16, -30, 0, 1],
        [0.46, ...HEAP.head],
        [1.1, -14, 16, 0.4],
        [1.8, -20, -16, 0.5],
        [2.5, -30, 6, 0.3],
      ],
      low: [
        [0.42, 0.7],
        [2.5, 0.7],
      ],
      left: [
        [0.06, 0.34, -0.22, -0.24, 0.05, 0.02],
        [2.56, 2.8, -0.17, -0.14],
      ],
      right: [
        [0.22, 0.42, 0.22, 0.04],
        [2.74, 2.92, 0.17, 0.1],
      ],
    },
  },
  struck: {
    total: 1.5,
    from: { ...HEAP, ...WRECK, low: [0.7] },
    tracks: {
      both: [
        [0.12, 24, 20, 0.5, 20, 0.6],
        [0.34, 16, 24, 0.46, 26, 0.6],
        [0.46, 50, 50, 0.6, -10, 0.6],
        [0.62, 88, 70, 0.65, -20, 0.7],
        [0.8, 90, 44, 0.62, -14, 0.6],
        [1.08, 40, -6, 0.56, 8, 0.4],
      ],
      body: [
        [0.12, 78, -2, 1],
        [0.34, 82, -5, 2],
        [0.48, 44, -12, 5],
        [0.62, 6, -16, 7],
        [0.82, 12, -6, 0],
        [1.08, 50, 3, -2],
      ],
      hips: [
        [0.14, 0, -0.52, -0.08],
        [0.36, 0, -0.51, -0.06],
        [0.58, 0, -0.26, -0.18],
        [0.82, 0, -0.22, -0.2],
        [1.12, 0, -0.26, -0.14],
      ],
      head: [
        [0.12, -20, 0, 1],
        [0.36, -16, 0, 0.5],
        [0.52, -36, 0, 1],
        [0.66, -40, 0, 1],
        [0.95, -46, 10, 0.5],
      ],
      low: [
        [0.36, 0.7],
        [0.7, 0.3],
      ],
      left: [
        [0.4, 0.6, -0.2, -0.4],
        [1.1, 1.32, -0.17, -0.14],
      ],
      right: [
        [0.6, 0.84, 0.2, -0.14],
        [1.3, 1.44, 0.17, 0.1],
      ],
    },
  },
  victory: {
    total: 1.6,
    stays: true,
    shakes: [[0.5, 9, 4]],
    tracks: {
      both: [
        [0.4, 60, 30, 0.6, -14, 0.6],
        [0.7, 80, 46, 0.64, -24, 0.7],
        [1.6, 80, 46, 0.64, -24, 0.7],
      ],
      body: [
        [0.4, 40, 0, 0],
        [0.7, 20, 0, 0],
        [1.6, 20, 0, 0],
      ],
      hips: [
        [0.6, 0, -0.16, -0.1],
        [1.6, 0, -0.16, -0.1],
      ],
      head: [
        [0.4, -50, 0, 0.4],
        [0.7, -46, 0, 1],
        [1.6, -46, 0, 1],
      ],
    },
  }, // she shrieks over them
  // on her back at the end, her hands curled up like a dead spider's legs
  defeat: {
    total: 2.4,
    stays: true,
    tracks: {
      both: [
        [0.22, 80, 60, 0.62, -16, 0.6],
        [0.7, 50, 30, 0.6, -10, 0.5],
        [1.1, 60, 40, 0.6, -10, 0.5],
        [1.5, 24, 30, 0.44, 50, 0.5],
        [1.9, 10, 24, 0.36, 70, 0.5],
        [2.4, 8, 22, 0.34, 74, 0.5],
      ],
      body: [
        [0.22, 20, 14, 6],
        [0.7, 34, -6, -4],
        [0.95, 10, 0, 0],
        [1.35, -80, 0, 0],
        [1.45, -76, 0, 0],
        [2.4, -80, 0, 0],
      ],
      hips: [
        [0.22, 0, -0.2, -0.16],
        [0.7, 0, -0.34, -0.14],
        [1.0, 0, -0.46, -0.2],
        [1.35, 0, -0.74, -0.3],
        [2.4, 0, -0.74, -0.3],
      ],
      head: [
        [0.22, -40, 0, 1],
        [0.75, -30, 16, 1],
        [1.0, -20, 0, 0.8],
        [1.35, -20, 14, 0.4],
        [1.8, -14, 30, 0.25],
        [2.4, -14, 32, 0.25],
      ],
      low: [
        [0.6, 0.4],
        [1.2, 0.8],
        [2.4, 0.8],
      ],
      right: [
        [0.3, 0.6, 0.2, -0.26, 0.05],
        [1.05, 1.35, 0.22, 0.22, 0.1, 0.12],
        [1.4, 1.8, 0.14, 0.06, 0.0, 0.24],
      ],
      left: [
        [0.45, 0.75, -0.2, -0.36, 0.05],
        [1.1, 1.4, -0.22, 0.18, 0.1, 0.12],
        [1.44, 1.86, -0.14, 0.04, 0.0, 0.22],
      ],
    },
  },
};
export const WITCH_CLIPS = Object.fromEntries(Object.entries(CLIPS).map(([name, clip]) => [name, drawn(clip)])),
  WITCH_WILD = Object.fromEntries(
    Object.entries({ ...WILD, ignite: CLIPS.ignite }).map(([name, move]) => [name, drawn({ ...move, old: true })]),
  );
const guardOf = old => bossPose((old ? WITCH_WILD : WITCH_CLIPS).guard, 0);

// The young one takes small steps that nobody sees under her kimono, so she seems to float, and leans a little into her way. The old one
// scuttles with bent knees, her head low and her arms swinging.
// phase 0..1 is one step with each foot; f and s are -1..1, how much of it goes forwards and to the right; k how fast.
export const STRIDE_LENGTH = { cycle: 0.62, speed: 3.0 };
export function bossWalk(phase, ahead, aside, strength, calm = 0, stoop = 0, old = 0) {
  const pose = guardOf(old),
    foot = phaseNow => {
      phaseNow = ((phaseNow % 1) + 1) % 1;
      return phaseNow < 0.5 ? [0.5 - phaseNow * 2, 0] : [-0.5 + (phaseNow - 0.5) * 2, Math.sin((phaseNow - 0.5) * 2 * Math.PI)];
    },
    right = foot(phase),
    left = foot(phase + 0.5),
    sway = Math.sin((phase + 0.25) * 2 * Math.PI),
    late = Math.sin((phase + 0.25) * 2 * Math.PI - 0.8);
  if (!old) {
    const stride = 0.34 * strength;
    pose.fr = [0.065 + right[0] * stride * aside, right[1] * 0.04 * strength, 0.03 * (1 - strength) + right[0] * stride * ahead];
    pose.fl = [-0.065 + left[0] * stride * aside, left[1] * 0.04 * strength, -0.03 * (1 - strength) + left[0] * stride * ahead];
    pose.p = [0, 0.022 - 0.03 * strength, 0];
    pose.c = [1 + 5 * strength * ahead, -3 * sway * strength * ahead, 5 * strength * aside];
    pose.turn = 2 * sway * strength * ahead;
    pose.look = 4 - 3 * strength * ahead;
    pose.tilt = -3 * strength * aside;
  } else {
    const stride = 0.78 * strength;
    pose.fr = [0.17 + right[0] * stride * aside, right[1] * 0.18 * strength, 0.1 * (1 - strength) + right[0] * stride * ahead];
    pose.fl = [-0.17 + left[0] * stride * aside, left[1] * 0.18 * strength, -0.14 * (1 - strength) + left[0] * stride * ahead];
    pose.p = [
      0.05 * Math.sin(phase * 2 * Math.PI) * strength,
      -0.22 - 0.05 * strength + 0.03 * strength * Math.cos(phase * 4 * Math.PI),
      -0.12,
    ];
    pose.c = [52 + 8 * strength * ahead, -18 * sway * strength * (ahead || 0.5), -7 * Math.sin(phase * 2 * Math.PI) * strength];
    pose.turn = 10 * sway * strength * ahead;
    pose.look = -54 - 8 * strength * ahead;
    pose.tilt = 9 * late * strength;
    pose.jaw = 0.12 + 0.2 * strength;
  }
  const chest = trunk(pose).chest,
    arm = (old ? OLD : YOUNG).arm;
  for (const [side, sign] of [
    ['r', 1],
    ['l', -1],
  ]) {
    const nextPose = -sign * late * strength;
    reach(
      pose,
      chest,
      side,
      sign,
      old
        ? [arm[0] + 8 * strength, arm[1] + 30 * nextPose, arm[2], arm[3] + 8 * nextPose, arm[4]]
        : [arm[0] + 26 * strength, arm[1] - 8 * strength + 4 * nextPose * ahead, arm[2] + 0.08 * strength, arm[3] - 10 * strength, arm[4]],
    );
  }
  return pose;
}

// ---------- her kimono ----------
// It hangs from her sash round both legs, wherever they are: rows of points from top to bottom, all going round the same way, in metres and
// from her own middle on the floor. The first five are the overlap in front.
// Young it is long and narrow and touches the floor; old it ends in rags below the knee, so that her legs can run.
// lag: how far the hem trails behind [right, forward]. fold: how deep its folds are.
const FRONT = [-0.4, -0.2, 0, 0.2, 0.4],
  sides = 16;
const WAYS = Array.from(
  { length: sides },
  (unused, index) => Math.PI / 2 + (index < 5 ? FRONT[index] : 0.4 + ((2 * Math.PI - 0.8) * (index - 4)) / 12),
);
export const ROBE_SHAPE = {
  round: sides,
  young: {
    fold: 0.006,
    rows: [
      [0, -0.18, 0.078, 0.112],
      [0, 0.02, 0.095, 0.132],
      [0, 0.45, 0.092, 0.128],
      [1, 0, 0.09, 0.122],
      [1, 0.5, 0.096, 0.132],
      [1, 0.95, 0.118, 0.16],
      [1, 1.1, 0.15, 0.196],
    ],
  },
  old: {
    fold: 0.012,
    rag: 0.1,
    rows: [
      [0, -0.18, 0.08, 0.112],
      [0, 0.02, 0.098, 0.132],
      [0, 0.3, 0.108, 0.138],
      [0, 0.62, 0.118, 0.142],
      [0, 0.95, 0.126, 0.15],
      [1, 0.25, 0.138, 0.16],
      [1, 0.48, 0.146, 0.168],
    ],
  },
}; // rows: [on the thigh or the shin, how far down it, half its width and depth there besides the distance between the legs]
export function robePoints(bones, lag = [0, 0], old = false) {
  const entry = old ? ROBE_SHAPE.old : ROBE_SHAPE.young,
    movedX = bones.pelvis.x;
  return entry.rows.map(([low, share, wide, deep], i) => {
    const on = key => {
        const after = bones[(low ? 'shin_' : 'thigh_') + key];
        return addVectors(after.at, after.y, share * (low ? BODY_SIZES.shin : BODY_SIZES.thigh));
      },
      spot = on('r'),
      nextSpot = on('l'),
      chest = addVectors(
        addVectors(spot, nextSpot).map(value => value / 2),
        [lag[0], 0, lag[1]],
        ((i - 1) / (entry.rows.length - 2)) ** 2 * (i > 1),
      ),
      leg = low ? 'shin_' : 'thigh_';
    let y = unit(addVectors(bones[leg + 'r'].y, bones[leg + 'l'].y));
    if (dot(y, bones.pelvis.y) > -0.05) y = unit(addVectors(y, bones.pelvis.y, -0.6));
    const up = easeInOut((-y[1] - 0.45) / 0.4);
    y = unit(
      addVectors(
        y.map(value => value * (1 - up)),
        [0, -1, 0],
        up,
      ),
    );
    const x = unit(addVectors(movedX, y, -dot(movedX, y))),
      z = crossProduct(y, x),
      half = sub(spot, nextSpot).map(value => value / 2),
      last = i === entry.rows.length - 1;
    return WAYS.map((way, index) => {
      const distance = addVectors(
          x.map(value => value * Math.cos(way)),
          z,
          Math.sin(way),
        ),
        far =
          Math.abs(dot(half, distance)) +
          1 / Math.hypot(Math.cos(way) / wide, Math.sin(way) / deep) +
          (i > 1 && index > 4 ? entry.fold * (index % 2 ? 1 : -1) : 0);
      let hips = addVectors(chest, distance, far);
      if (last && entry.rag) hips = addVectors(hips, y, (index % 2 ? -1 : 0.6) * entry.rag * (0.6 + 0.4 * Math.sin(index * 2.3)));
      return [hips[0], Math.max(0.012, hips[1]), hips[2]];
    });
  });
}
