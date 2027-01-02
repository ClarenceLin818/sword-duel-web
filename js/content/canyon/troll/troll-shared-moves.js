// The hunters with a spear: how the Troll and the Troll Chieftain stand, walk and fight. No drawing and no rules here, only numbers.
// Laid out like scoutmaster-moves.js. Poses are drawn at a fighter's size and grown by BODY_SCALE. Metres, seconds, degrees; [right, up,
// forward].
import {
  addVectors,
  crossProduct,
  directionTo,
  edgeDirection,
  boneFrame,
  pointOnBone,
  frameAlong,
  trunkBones,
  shoulderPoint,
  placeLegs,
  holdShaft,
  easeInOut,
  trackAt,
  valueAlong,
  mixBodyPoses,
  sub,
  dot,
  len,
  unit,
  playAtClassTimes,
  hitsOfMoves,
  placeFeet,
  placeArm,
  elbowPole,
} from '../../../definitions/large-body.js';
import { ruleShareAt, levelRuleCounts } from '../../../definitions/handling.js';
import { ENEMY_NUMBERS, attackNumbersOf } from '../../../definitions/numbers.js';
// When a thrown spear leaves his hand, and when he has the new one.
export const THROW_TIMES = { out: 0.8, next: 1.26 };
// One of them. id: whose numbers. SCALE: how much bigger than a fighter. BODY: his measures, see troll-moves.js. stoop: how many degrees
// straighter he keeps his back than the Troll.
// variant: which spear he has, see weapon-classes.js. His basic blows are drawn for his own body and come at the times of that spear.
// names: what his moves are called, if not like the Troll's, because no two enemies have a move of the same name. more: a function that
// gets the Troll's moves and his own damage, and gives back further moves, or others in their place; after: the move that one goes on from.
// backs: when he may give way in a blow, in seconds, so that his point comes down on somebody who stands close and not his shaft; see
// hitsOfMoves in large-body.js.
export const BLADE_MIDDLE = 0.17; // the middle of the blade is this far behind the point, at a fighter's size
export function trollMoves({ id, variant, SCALE, BODY, stoop = 0, names = {}, backs = {}, more = () => ({}) }) {
  const old = Object.fromEntries(Object.entries(names).map(([key, name]) => [name, key])),
    named = key => names[key] || key,
    // damage and posture of every attack
    HURT = Object.fromEntries(Object.entries(attackNumbersOf(id)).map(([key, name]) => [old[key] || key, name]));

  const shared = playAtClassTimes(variant, ENEMY_NUMBERS[id]);

  // ---------- skeleton ----------
  // Bones as [right, up, forward] columns: { at, x, y, z }, at a fighter's size and from his own middle on the floor.
  // x points right, y up along the part (for arms, legs and the spear: from the joint outwards), z forwards.
  const trunk = pose => trunkBones(BODY, pose, 0.3);
  const shoulder = (chest, key) => shoulderPoint(BODY, chest, key);
  // Where the spear and both fists really are. A pose that asks for more than his arms can reach moves the whole spear closer, so that a
  // fist never leaves it.
  // hand: his right fist, on his chest. rd: where the spear points; wd: which way the flat of its blade is wide. hold: [how far up the
  // shaft from its usual place the right fist is, how far in front of it the left one is, how much the left one holds on, 0 to 1]. off: the
  // left fist when it is free. r, l: how far each fist is moved from there, for his breathing.
  function bossBones(pose) {
    const body = BODY,
      [pitch, yaw, roll] = pose.c,
      frames = trunk(pose);
    frames.head = boneFrame(
      pointOnBone(frames.chest, [0, body.neck - body.spine, body.headZ]),
      pitch * 0.25 + pose.look,
      yaw * 0.25,
      roll * 0.5 + pose.tilt,
    );
    const grips = holdShaft(body, pose, frames),
      wide = unit(
        sub(
          pose.wd,
          grips.dir.map(name => name * dot(pose.wd, grips.dir)),
        ),
      );
    frames.spear = { at: grips.at, y: grips.dir, x: wide, z: crossProduct(wide, grips.dir) };
    for (const [side, sign] of [
      ['r', 1],
      ['l', -1],
    ]) {
      const { hand, y } = placeArm(
        frames,
        side,
        shoulder(frames.chest, sign),
        grips[side],
        body.upper,
        body.fore,
        elbowPole(frames.chest, sign, 0),
        true,
      );
      // a fist round the shaft: the fingers close across it; a free hand hangs on from the forearm
      const on = side === 'r' ? 1 : pose.hold[2],
        along = unit(addVectors(y, grips.dir, -dot(y, grips.dir) * on * 0.9));
      frames['hand_' + side] = frameAlong(hand, along, on > 0.5 ? grips.dir : frames.chest.z);
    }
    placeLegs(frames, body, pose, 0.45, -12);
    frames.crest = boneFrame(
      pointOnBone(frames.head, [0, 0.3, 0.02]),
      pitch * 0.25 + pose.look - (pose.late || 0),
      yaw * 0.25,
      roll * 0.5 + pose.tilt,
    );
    return frames;
  }
  // The spear in real metres: [fist, point]. This is what hits.
  function bossSticks(pose) {
    const spear = bossBones(pose).spear;
    return { spear: [spear.at, addVectors(spear.at, spear.y, BODY.tip)].map(name => name.map(x => x * SCALE)) };
  }
  // How far each fist is from the place on the shaft it should hold.
  const bossStretch = pose => {
    const bones = bossBones(pose),
      at = key => addVectors(bones['fore_' + key].at, bones['fore_' + key].y, BODY.fore),
      on = x => addVectors(bones.spear.at, bones.spear.y, pose.hold[0] + x);
    return Math.max(len(sub(at('r'), on(0))), pose.hold[2] > 0.99 ? len(sub(at('l'), on(pose.hold[1]))) : 0);
  };

  // ---------- poses out of tracks ----------
  // The way the blade is wide: roll 0 level, 90 upright.
  // How he stands: knees bent, his back round, the left foot in front, the spear low across him with its point at the player.
  // Every part of him has a track of its own, a list of [time, values...]:
  // hand: the right fist on his chest [right, up, forward]. spear: where it points [degrees to the right of straight ahead, degrees up,
  // roll of the blade], whichever way he is turned. hold, off: as above.
  // body: chest [bend, turn, lean]; the hips follow its turn, a little earlier. hips: [right, up, forward]. head: [nod, tilt, how far the
  // mouth is open].
  // right, left: steps as [foot leaves, foot lands, x, z, height], seen from his middle when it lands; in between it stays where it is on
  // the floor.
  const REST = {
      hand: [0.27, -0.17, 0.14],
      spear: [-15, 13, 0],
      hold: [0, 0.46, 1],
      off: [-0.3, 0.1, 0.3],
      body: [24, -20, 0],
      hips: [0, -0.09, -0.02],
      head: [-12, 0, 0],
      fr: [0.17, 0, -0.17],
      fl: [-0.14, 0, 0.19],
    },
    LEAD = 0.08,
    LINES = ['hand', 'spear', 'hold', 'off', 'body', 'hips', 'head'];
  function drawn(move) {
    const tracks = move.tracks || {},
      end = move.stays ? null : move.total,
      start = move.after && (name => trackAt(move.after.lines[name], move.after.chain)),
      lines = {};
    for (const name of LINES)
      lines[name] = [
        [0, ...(move.from?.[name] || start?.(name) || REST[name])],
        ...(tracks[name] || []),
        ...(end ? [[end, ...REST[name]]] : []),
      ];
    const go = time => (move.go ? valueAlong(move.go, time) / SCALE : 0),
      feet = ['right', 'left'].map((name, i) => {
        const rest = (move.after ? move.after.feet[i] : move.from?.[name]) || (i ? REST.fl : REST.fr),
          steps = (tracks[name] || []).map(([start, end, x, z, hit = 0.08, y = 0]) => ({
            a: start,
            b: end,
            h: hit,
            to: [x, y, z + go(end)],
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
              at = at.map((name, axis) => name + (step.to[axis] - name) * eased);
              at[1] += step.h * Math.sin(share * Math.PI);
            }
            break;
          }
          return [at[0], at[1], at[2] - go(time)];
        };
      });
    const treads =
      move.backs &&
      placeFeet({
        m: move,
        steps: [tracks.right || [], tracks.left || []],
        rest: [REST.fr, REST.fl],
        first: move.after ? move.after.feet : [REST.fr, REST.fl],
        turned: () => 0,
        scale: SCALE,
        high: 0.08,
      }).treads;
    return { ...move, lines, footing: feet, ...(treads && { treads }) };
  }
  const feet = new WeakMap(); // the last way of his feet in each attack, for the view
  // far: how much further he goes in this attack than drawn, for one with backs; his feet go by it, see placeFeet in large-body.js.
  function bossPose(clip, time, far = 1) {
    const pose = posed(clip, time);
    if (far === 1 || !clip.backs) return pose;
    let footing = feet.get(clip);
    if (!footing || footing.far !== far) feet.set(clip, (footing = { far, at: clip.treads(far) }));
    const share = Math.max(0, Math.min(clip.total, time));
    [pose.fr, pose.fl] = footing.at.map(action => action(share));
    return pose;
  }
  function posed(clip, time) {
    time = Math.max(0, Math.min(clip.total, time));
    const lines = clip.lines,
      hands = trackAt(lines.head, time),
      value = trackAt(lines.spear, time),
      was = trackAt(lines.head, Math.max(0, time - 0.09))[0] + trackAt(lines.body, Math.max(0, time - 0.09))[0] * 0.25;
    const pose = {
      led: ruleShareAt(clip, time),
      low: levelRuleCounts(clip),
      p: trackAt(lines.hips, time),
      c: trackAt(lines.body, time),
      turn: trackAt(lines.body, time + LEAD)[1] * 0.55,
      look: hands[0],
      tilt: hands[1],
      jaw: hands[2],
      late: 0.8 * (hands[0] + trackAt(lines.body, time)[0] * 0.25 - was),
      spin: 0,
      up: 0,
      r: [0, 0, 0],
      l: [0, 0, 0],
      hand: trackAt(lines.hand, time),
      rd: directionTo(value[0], value[1]),
      wd: edgeDirection(...value),
      hold: trackAt(lines.hold, time),
      off: trackAt(lines.off, time),
      fr: clip.footing[0](time),
      fl: clip.footing[1](time),
    };
    if (stoop && !clip.props && !clip.stays) pose.c[0] -= stoop;
    if (clip.props) {
      const spear = bossBones(pose).spear,
        low = spear.at[1] - spear.y[1] * BODY.butt - 0.01;
      if (low < 0 && spear.y[1] > 0.2) pose.hold[0] += low / spear.y[1];
    } // the end of the shaft stands on the floor: it slides up through his fist
    return pose;
  }

  // ---------- attacks ----------
  // hits, go, aim, chain, front, near, tall: as in big-toast-moves.js.
  const thrust = {
    name: 'Long stab',
    side: 'parryL',
    total: 1.45,
    aim: 0.46,
    chain: 0.8,
    ...HURT.stab,
    hits: [{ at: 0.56, end: 0.66, by: 'spear' }],
    go: [
      [0.3, 0],
      [0.6, 0.95],
    ],
    tracks: {
      hand: [
        [0.18, 0.31, 0.08, -0.06],
        [0.36, 0.46, 0.1, -0.02],
        [0.44, 0.47, 0.11, -0.04],
        [0.52, 0.22, 0.17, 0.18],
        [0.58, 0.16, 0.21, 0.56],
        [0.66, 0.14, 0.21, 0.6],
        [0.82, 0.12, 0.17, 0.48],
        [1.1, 0.26, 0.06, 0.12],
      ],
      spear: [
        [0.2, -10, 7, 0],
        [0.36, -7, 3, 30],
        [0.46, -6, 2, 50],
        [0.56, -3, 0, 90],
        [0.68, 2, -1, 96],
        [0.86, -6, 3, 80],
        [1.12, -14, 11, 20],
      ],
      hold: [
        [0.36, 0, 0.52, 1],
        [0.48, 0, 0.46, 1],
        [0.58, 0, 0.17, 1],
        [0.7, 0, 0.15, 1],
        [0.92, 0, 0.3, 1],
        [1.15, 0, 0.46, 1],
      ],
      body: [
        [0.2, 24, -32, 2],
        [0.4, 16, -50, 4],
        [0.48, 20, -40, 3],
        [0.58, 33, 24, -2],
        [0.68, 36, 36, -3],
        [0.86, 33, 28, -2],
        [1.14, 27, -12, 0],
      ],
      hips: [
        [0.36, 0.02, -0.13, -0.11],
        [0.52, 0, -0.17, 0.05],
        [0.64, -0.01, -0.2, 0.12],
        [0.86, 0, -0.17, 0.08],
        [1.16, 0, -0.12, 0],
      ],
      head: [
        [0.36, -12, -6, 0.2],
        [0.56, -20, 0, 0.8],
        [0.8, -18, 0, 0.3],
      ],
      left: [
        [0.3, 0.54, -0.15, 0.36, 0.11],
        [1.02, 1.24, -0.14, 0.19],
      ],
      right: [
        [0.1, 0.28, 0.19, -0.24, 0.05],
        [1.2, 1.4, 0.17, -0.17],
      ],
    },
  };
  const stab = shared(thrust, 'slash1');
  // The point swings on past his left side and comes back level, from left to right.
  const REACHED = {
    hand: [
      [0.16, 0.1, 0.2, 0.34],
      [0.34, 0.02, 0.22, 0.32],
      [0.44, 0.04, 0.21, 0.36],
      [0.56, 0.14, 0.18, 0.44],
      [0.68, 0.26, 0.14, 0.42],
      [0.8, 0.33, 0.12, 0.3],
      [0.96, 0.35, 0.1, 0.18],
      [1.2, 0.29, 0.05, 0.12],
    ],
    spear: [
      [0.14, -48, 14, 40],
      [0.28, -108, 22, 8],
      [0.38, -128, 20, 0],
      [0.46, -114, 10, -4],
      [0.56, -62, 1, 0],
      [0.64, -4, -3, 0],
      [0.72, 46, 0, 0],
      [0.84, 86, 8, 4],
      [0.96, 92, 12, 6],
      [1.2, 30, 20, 2],
    ],
    hold: [
      [0.2, 0, 0.36, 1],
      [0.56, 0, 0.4, 1],
      [0.9, 0, 0.4, 1],
      [1.2, 0, 0.46, 1],
    ],
    body: [
      [0.16, 26, 46, -4],
      [0.32, 18, 58, -6],
      [0.44, 20, 46, -4],
      [0.56, 28, 12, 0],
      [0.68, 32, -26, 4],
      [0.8, 30, -46, 5],
      [0.98, 27, -50, 5],
      [1.24, 26, -28, 1],
    ],
    hips: [
      [0.32, -0.04, -0.13, -0.02],
      [0.56, 0, -0.19, 0.06],
      [0.76, 0.03, -0.18, 0.06],
      [1.24, 0, -0.12, 0],
    ],
    head: [
      [0.32, -12, 6, 0.2],
      [0.56, -16, 0, 0.7],
      [0.86, -14, -6, 0.2],
    ],
  };
  const sweep = shared(
    {
      name: 'Wide sweep',
      side: 'parryR',
      total: 1.5,
      aim: 0.38,
      chain: 0.9,
      ...HURT.sweep,
      hits: [{ at: 0.56, end: 0.72, by: 'spear' }],
      go: [
        [0.26, 0],
        [0.6, 0.6],
      ],
      tracks: {
        ...REACHED,
        left: [
          [0.04, 0.24, -0.2, 0.14],
          [1.2, 1.42, -0.14, 0.19],
        ],
        right: [
          [0.28, 0.52, 0.22, 0.1, 0.1],
          [0.98, 1.18, 0.17, -0.17],
        ],
      },
    },
    'slash3',
  );
  // The same swing the other way round, from right to left, for whoever goes on after the sweep.
  const BACK = rows =>
    rows
      .filter(row => row[0] > 0.3 && row[0] < 1.0)
      .map(row => [+(1.28 - row[0]).toFixed(2), ...row.slice(1)])
      .reverse();
  const backhand = (hurt, more) =>
    shared(
      {
        name: 'Backhand sweep',
        side: 'parryL',
        total: 1.5,
        aim: 0.38,
        chain: 0.9,
        ...hurt,
        hits: [{ at: 0.56, end: 0.72, by: 'spear' }],
        go: [
          [0.26, 0],
          [0.6, 0.8],
        ],
        ...more,
        tracks: {
          ...Object.fromEntries(Object.entries(REACHED).map(([key, name]) => [key, BACK(name)])),
          left: [
            [0.26, 0.5, -0.16, 0.26, 0.1],
            [1.2, 1.42, -0.14, 0.19],
          ],
          right: [[0.98, 1.18, 0.17, -0.17]],
        },
      },
      'backhand',
    );
  // He springs up with the spear over his head and drives it down into the ground.
  const plunge = {
    name: 'Leaping plunge',
    side: 'parryL',
    heavy: true,
    slam: true,
    total: 2.0,
    aim: 0.56,
    ...HURT.plunge,
    hits: [{ at: 0.78, end: 0.88, by: 'spear', tall: 2.0 }],
    go: [
      [0.4, 0],
      [0.78, 1.5],
    ],
    tracks: {
      hand: [
        [0.16, 0.3, 0.14, 0.02],
        [0.34, 0.3, 0.52, -0.02],
        [0.5, 0.26, 0.76, -0.06],
        [0.62, 0.25, 0.8, -0.08],
        [0.7, 0.22, 0.74, 0.1],
        [0.78, 0.18, 0.52, 0.4],
        [0.86, 0.14, 0.32, 0.52],
        [1.02, 0.14, 0.29, 0.5],
        [1.24, 0.16, 0.31, 0.44],
        [1.4, 0.22, 0.16, 0.3],
        [1.7, 0.27, 0.04, 0.12],
      ],
      spear: [
        [0.16, 14, 30, 20],
        [0.36, 2, 22, 50],
        [0.52, -4, 2, 80],
        [0.62, -5, -10, 90],
        [0.7, -6, -22, 90],
        [0.78, -6, -36, 90],
        [0.86, -5, -46, 90],
        [1.02, -5, -47, 90],
        [1.24, -6, -45, 90],
        [1.4, -10, -18, 70],
        [1.7, -14, 10, 10],
      ],
      hold: [
        [0.3, 0, 0.38, 1],
        [0.6, 0, 0.34, 1],
        [0.86, 0, 0.36, 1],
        [1.24, 0, 0.36, 1],
        [1.6, 0, 0.46, 1],
      ],
      body: [
        [0.18, 34, -26, 0],
        [0.36, 22, -24, 2],
        [0.52, 2, -22, 2],
        [0.64, -4, -18, 1],
        [0.74, 18, -4, 0],
        [0.86, 48, 10, -1],
        [1.02, 46, 10, -1],
        [1.24, 47, 9, -1],
        [1.42, 30, -6, 0],
        [1.7, 27, -18, 0],
      ],
      hips: [
        [0.22, 0, -0.24, -0.04],
        [0.36, 0, -0.22, 0],
        [0.5, 0, 0.03, 0.02],
        [0.62, 0, 0.09, 0.02],
        [0.72, 0, -0.01, 0.03],
        [0.84, 0, -0.27, 0.05],
        [1.02, 0, -0.24, 0.04],
        [1.24, 0, -0.25, 0.04],
        [1.5, 0, -0.14, 0],
      ],
      head: [
        [0.4, -18, 0, 0.3],
        [0.62, -20, 0, 1],
        [0.84, -30, 0, 0.9],
        [1.1, -28, 0, 0.2],
        [1.3, -24, 5, 0.1],
      ],
      left: [
        [0.38, 0.76, -0.17, 0.3, 0.3],
        [1.46, 1.7, -0.14, 0.19],
      ],
      right: [
        [0.42, 0.82, 0.2, -0.16, 0.28],
        [1.68, 1.88, 0.17, -0.17],
      ],
    },
  };
  // He draws the spear back over his shoulder, aims with his free hand and throws; then he reaches behind him for the next one. There
  // always is a next one.
  // out: when it leaves his hand. next: when he has the new one in his hand.
  const javelin = {
    name: 'Thrown spear',
    side: 'parryL',
    total: 1.95,
    aim: 0,
    ...HURT.javelin,
    hits: [{ at: THROW_TIMES.out, end: THROW_TIMES.out + 0.02, by: 'none' }],
    go: [
      [0.46, 0],
      [0.8, 0.4],
    ],
    tracks: {
      hand: [
        [0.18, 0.36, 0.24, 0.02],
        [0.34, 0.46, 0.5, 0.0],
        [0.52, 0.52, 0.58, 0.02],
        [0.64, 0.52, 0.6, 0.02],
        [0.72, 0.44, 0.64, 0.14],
        [0.8, 0.22, 0.62, 0.46],
        [0.9, 0.04, 0.3, 0.6],
        [1.0, 0.02, 0.1, 0.42],
        [1.14, 0.32, 0.52, 0.1],
        [1.26, 0.2, 0.6, -0.17],
        [1.38, 0.3, 0.76, -0.02],
        [1.52, 0.36, 0.5, 0.16],
        [1.72, 0.29, 0.08, 0.12],
      ],
      spear: [
        [0.18, -4, 22, 10],
        [0.36, -2, 14, 60],
        [0.52, -1, 9, 90],
        [0.66, -1, 7, 90],
        [0.8, -1, 3, 90],
        [1.0, -2, -4, 90],
        [1.1, 10, 108, 90],
        [1.26, 10, 112, 90],
        [1.38, 8, 96, 80],
        [1.54, -2, 50, 50],
        [1.74, -14, 16, 10],
      ],
      hold: [
        [0.16, 0.12, 0.4, 1],
        [0.3, 0.26, 0.36, 0],
        [0.6, 0.3, 0.36, 0],
        [0.9, 0.3, 0.36, 0],
        [1.05, 0.5, 0.4, 0],
        [1.26, 0.5, 0.4, 0],
        [1.4, 0.44, 0.4, 0],
        [1.62, 0.08, 0.46, 0.7],
        [1.72, 0, 0.46, 1],
      ],
      off: [
        [0.16, -0.1, 0.18, 0.42],
        [0.36, -0.16, 0.44, 0.6],
        [0.54, -0.1, 0.5, 0.64],
        [0.66, -0.12, 0.48, 0.62],
        [0.78, -0.36, 0.2, 0.24],
        [0.92, -0.42, 0.12, -0.08],
        [1.2, -0.38, 0.14, 0.18],
        [1.5, -0.2, 0.2, 0.44],
      ],
      body: [
        [0.2, 22, -34, 3],
        [0.4, 8, -56, 7],
        [0.56, 2, -62, 8],
        [0.66, 2, -58, 8],
        [0.76, 18, -6, 2],
        [0.88, 36, 32, -3],
        [1.0, 38, 36, -3],
        [1.18, 22, -6, 2],
        [1.34, 18, -22, 2],
        [1.72, 26, -20, 0],
      ],
      hips: [
        [0.3, 0.03, -0.14, -0.1],
        [0.56, 0.03, -0.1, -0.14],
        [0.74, 0, -0.15, 0.04],
        [0.9, -0.01, -0.2, 0.12],
        [1.1, 0, -0.16, 0.06],
        [1.5, 0, -0.11, 0],
      ],
      head: [
        [0.4, -6, -6, 0.1],
        [0.64, -4, -8, 0.3],
        [0.8, -20, 0, 0.9],
        [1.0, -20, 0, 0.3],
        [1.24, -10, 8, 0],
      ],
      left: [
        [0.48, 0.72, -0.16, 0.36, 0.14],
        [1.3, 1.52, -0.14, 0.19],
      ],
      right: [
        [0.1, 0.32, 0.22, -0.3],
        [0.84, 1.08, 0.19, -0.1],
        [1.56, 1.76, 0.17, -0.17],
      ],
    },
  };

  // He springs back out of reach, to throw from there. It hurts nobody.
  const skip = {
    name: 'Spring back',
    side: 'parryL',
    calls: true,
    total: 0.85,
    aim: 0.44,
    chain: 0.46,
    ...HURT.skip,
    hits: [{ at: 0.4, end: 0.41, by: 'none' }],
    go: [
      [0.1, 0],
      [0.42, -2.2],
    ],
    tracks: {
      hand: [
        [0.12, 0.28, 0.04, 0.06],
        [0.28, 0.34, 0.22, 0.02],
        [0.46, 0.36, 0.26, 0.02],
      ],
      spear: [
        [0.12, -12, 16, 0],
        [0.46, -5, 20, 10],
      ],
      body: [
        [0.12, 34, -22, 0],
        [0.26, 16, -26, 0],
        [0.44, 32, -32, 2],
        [0.6, 26, -24, 0],
      ],
      hips: [
        [0.1, 0, -0.24, 0.05],
        [0.26, 0, 0.02, -0.02],
        [0.44, 0, -0.24, -0.04],
        [0.6, 0, -0.13, -0.02],
      ],
      head: [
        [0.12, -22, 0, 0.2],
        [0.3, -8, 0, 0.6],
        [0.46, -20, 0, 0.2],
      ],
      left: [[0.08, 0.38, -0.15, 0.22, 0.22]],
      right: [[0.12, 0.43, 0.18, -0.22, 0.2]],
    },
  };

  const MOVES = {};
  for (const [key, move] of Object.entries({
    stab,
    sweep,
    plunge,
    javelin,
    skip,
    ...more({ stab, sweep, plunge, javelin, skip, backhand }, HURT),
  })) {
    const was = MOVES[named(move.after || { sweep: 'stab', plunge: 'sweep' }[key])],
      count = named(key);
    MOVES[count] = drawn({
      ...move,
      id: count,
      turns: 0,
      ...(backs[count] && { backs: [...backs[count], 1] }),
      after: was && { lines: was.lines, chain: was.chain, feet: was.footing.map(action => action(was.chain)) },
      hits: move.hits.map(hit => ({ damage: move.damage, posture: move.posture, heavy: !!move.heavy, side: move.side, tall: 1.8, ...hit })),
    });
  }

  // Where the middle of his blade comes past in each of these blows.
  const BLOWS = hitsOfMoves(
    Object.entries(MOVES).filter(([, move]) => move.backs),
    (move, time) => {
      const { at, y } = bossBones(bossPose(move, time)).spear;
      return addVectors(at, y, BODY.tip - BLADE_MIDDLE).map(name => name * SCALE);
    },
  );
  for (const name in BLOWS) MOVES[name].backs[2] = BLOWS[name].share;

  const KNEEL = { body: [38, -6, 0], hips: [0, -0.47, 0.02], hand: [0.3, 0.26, 0.34], spear: [6, 84, 0], hold: [0.1, 0.4, 0] };
  // How someone behind him has him, from the moment the critical strike can't be stopped until it lands: up on his toes, the spear out of
  // one hand. He doesn't turn round.
  const CAUGHT = {
    body: [-6, -20, 3],
    hips: [0, -0.05, 0.05],
    hand: [0.36, 0.16, 0.16],
    spear: [16, 52, 0],
    hold: [0.04, 0.42, 0],
    off: [-0.5, 0.34, 0.08],
    head: [-30, 4, 0.9],
  };
  const at = (time, pose) => Object.fromEntries(Object.entries(pose).map(([key, name]) => [key, [[time, ...name]]])),
    then = (start, end) => ({
      ...start,
      ...Object.fromEntries(Object.entries(end).map(([key, name]) => [key, [...(start[key] || []), ...name]])),
    });
  // While the weapon is in his back he is bent over it backwards, his arms thrown wide.
  const PIERCED = {
    hand: [
      [0.08, 0.42, 0.3, 0.02],
      [0.35, 0.4, 0.26, 0.04],
    ],
    spear: [
      [0.08, 34, 58, 0],
      [0.35, 30, 54, 0],
    ],
    hold: [[0.35, 0.04, 0.42, 0]],
    off: [
      [0.08, -0.54, 0.4, -0.06],
      [0.35, -0.5, 0.34, -0.02],
    ],
    body: [
      [0.08, -20, -24, 5],
      [0.22, -24, -22, 4],
      [0.35, -18, -20, 5],
    ],
    hips: [
      [0.08, 0, -0.07, 0.13],
      [0.35, 0, -0.09, 0.14],
    ],
    head: [
      [0.08, -34, 8, 1],
      [0.35, -26, 12, 0.8],
    ],
  };
  const CLIPS = Object.fromEntries(
    Object.entries({
      guard: { total: 1 },
      // thrown back by a parry, or shorter by a hit: the spear flies up and takes his arms along. Stretched to as long as he is held.
      recoil: {
        total: 0.85,
        tracks: {
          hand: [
            [0.08, 0.26, 0.26, 0.24],
            [0.2, 0.34, 0.54, 0.1],
            [0.34, 0.36, 0.52, 0.04],
            [0.56, 0.3, 0.16, 0.1],
          ],
          spear: [
            [0.08, 10, 28, 20],
            [0.2, 34, 62, 30],
            [0.34, 40, 68, 30],
            [0.56, 4, 30, 10],
          ],
          hold: [
            [0.18, 0, 0.32, 1],
            [0.36, 0, 0.32, 1],
            [0.6, 0, 0.46, 1],
          ],
          body: [
            [0.1, 4, -34, 5],
            [0.24, -8, -44, 8],
            [0.38, -6, -42, 7],
            [0.6, 18, -26, 2],
          ],
          hips: [
            [0.14, 0.02, -0.08, -0.12],
            [0.32, 0.03, -0.12, -0.16],
            [0.6, 0, -0.12, -0.05],
          ],
          head: [
            [0.1, -26, 8, 0.8],
            [0.32, -18, 10, 0.4],
          ],
          right: [[0.03, 0.22, 0.22, -0.34]],
          left: [
            [0.18, 0.36, -0.16, 0.08],
            [0.62, 0.8, -0.14, 0.19],
          ],
        },
      },
      // on one knee after a posture break, hanging on to his upright spear
      stagger: {
        total: 3,
        props: true,
        tracks: {
          hand: [
            [0.16, 0.34, 0.34, 0.12],
            [0.42, ...KNEEL.hand],
            [1.2, 0.29, 0.22, 0.34],
            [2.0, 0.31, 0.27, 0.34],
            [2.5, 0.29, 0.23, 0.34],
          ],
          spear: [
            [0.18, 24, 60, 0],
            [0.42, ...KNEEL.spear],
            [1.2, 9, 82, 0],
            [2.0, 4, 85, 0],
            [2.5, ...KNEEL.spear],
          ],
          hold: [
            [0.14, 0, 0.36, 0.3],
            [0.3, ...KNEEL.hold],
            [2.6, ...KNEEL.hold],
          ],
          off: [
            [0.16, -0.46, 0.34, 0.14],
            [0.44, -0.22, -0.02, 0.36],
            [1.2, -0.21, -0.06, 0.38],
            [2.0, -0.23, -0.01, 0.36],
            [2.5, -0.21, -0.06, 0.38],
          ],
          body: [
            [0.14, 2, -30, 8],
            [0.42, ...KNEEL.body],
            [1.2, 44, -9, -3],
            [2.0, 40, -2, 3],
            [2.5, 44, -6, 0],
          ],
          hips: [
            [0.42, ...KNEEL.hips],
            [2.55, ...KNEEL.hips],
          ],
          head: [
            [0.16, -26, 0, 0.8],
            [0.46, 14, 0, 0.4],
            [1.0, 18, 14, 0.4],
            [1.6, 14, -14, 0.4],
            [2.2, 18, 12, 0.4],
            [2.6, 4, 0, 0],
          ],
          right: [
            [0.06, 0.34, 0.17, -0.36, 0.05, 0.03],
            [2.6, 2.86, 0.17, -0.17],
          ],
          left: [[0.2, 0.42, -0.17, 0.26]],
        },
      },
      // a critical strike: he folds over it, and is thrown back when it comes out (boss-view.js adds the pull of each weapon)
      struck: {
        total: 1.5,
        props: true,
        from: { ...KNEEL, off: [-0.21, -0.06, 0.38], right: [0.17, 0.03, -0.36], left: [-0.17, 0, 0.26], head: [14, 0, 0.4] },
        tracks: {
          hand: [
            [0.14, 0.26, 0.12, 0.36],
            [0.36, 0.24, 0.1, 0.36],
            [0.56, 0.4, 0.4, 0.14],
            [0.78, 0.42, 0.36, 0.1],
            [1.1, 0.32, 0.12, 0.12],
          ],
          spear: [
            [0.3, 4, 78, 0],
            [0.58, 40, 66, 0],
            [0.8, 44, 58, 0],
            [1.12, 0, 26, 0],
          ],
          hold: [
            [0.6, 0.06, 0.4, 0],
            [1.0, 0, 0.46, 0],
            [1.2, 0, 0.46, 1],
          ],
          off: [
            [0.12, -0.1, 0.02, 0.38],
            [0.36, -0.08, 0.04, 0.36],
            [0.58, -0.5, 0.42, 0.1],
            [0.8, -0.48, 0.34, 0.1],
            [1.05, -0.32, 0.14, 0.28],
          ],
          body: [
            [0.12, 50, -8, 1],
            [0.34, 56, -10, 2],
            [0.48, 16, -22, 5],
            [0.62, -14, -30, 6],
            [0.8, -10, -28, 3],
            [1.1, 18, -22, 0],
          ],
          hips: [
            [0.14, 0, -0.44, 0.05],
            [0.36, 0, -0.43, 0.07],
            [0.58, 0, -0.22, -0.12],
            [0.8, 0, -0.17, -0.14],
            [1.1, 0, -0.13, -0.04],
          ],
          head: [
            [0.12, 20, 0, 0.8],
            [0.36, 22, 0, 0.5],
            [0.5, -6, 0, 1],
            [0.66, -28, 0, 1],
            [0.95, -16, 8, 0.3],
          ],
          left: [
            [0.4, 0.6, -0.18, -0.02],
            [1.1, 1.32, -0.14, 0.19],
          ],
          right: [
            [0.52, 0.74, 0.19, -0.34],
            [1.34, 1.46, 0.17, -0.17],
          ],
        },
      },
      seized: { total: 0.85, stays: true, tracks: then(at(0.1, CAUGHT), at(0.85, CAUGHT)) },
      // struck from behind: when the weapon comes out he is thrown forwards, runs two long steps after his own head and catches himself on
      // the spear he has rammed into the ground
      pierced: {
        total: 1.5,
        props: true,
        from: CAUGHT,
        go: [
          [0.36, 0],
          [0.86, 0.95],
        ],
        tracks: then(PIERCED, {
          hand: [
            [0.5, 0.4, 0.3, 0.22],
            [0.66, 0.32, 0.3, 0.42],
            [0.92, 0.29, 0.24, 0.38],
            [1.16, 0.29, 0.2, 0.34],
          ],
          spear: [
            [0.5, 20, 70, 0],
            [0.66, 10, 76, 0],
            [0.92, 3, 86, 0],
            [1.16, -2, 78, 0],
            [1.34, -12, 34, 0],
          ],
          hold: [
            [0.52, 0.1, 0.34, 0],
            [0.68, 0.2, 0.3, 1],
            [1.1, 0.16, 0.32, 1],
            [1.3, 0.02, 0.44, 1],
          ],
          off: [
            [0.52, -0.36, 0.24, 0.34],
            [0.66, -0.1, 0.2, 0.44],
          ],
          body: [
            [0.46, 10, -20, 3],
            [0.6, 46, -6, -2],
            [0.76, 58, 4, -4],
            [0.94, 50, 2, -2],
            [1.16, 34, -10, 0],
          ],
          hips: [
            [0.48, 0, -0.12, 0.1],
            [0.64, 0, -0.2, 0.06],
            [0.8, 0, -0.27, -0.02],
            [0.98, 0, -0.25, -0.02],
            [1.2, 0, -0.14, -0.01],
          ],
          head: [
            [0.48, -30, 6, 1],
            [0.66, -8, 0, 0.7],
            [0.86, 12, -6, 0.5],
            [1.04, -6, -10, 0.7],
            [1.2, -26, 0, 0.9],
          ],
          right: [
            [0.38, 0.58, 0.19, 0.34, 0.13],
            [1.22, 1.44, 0.17, -0.17],
          ],
          left: [[0.56, 0.8, -0.17, 0.34, 0.13]],
        }),
      },
      // struck dead from behind: his legs go first. He hangs on to his spear for a moment, slides down it and falls on his face.
      felled: {
        total: 2.2,
        props: true,
        stays: true,
        from: CAUGHT,
        tracks: then(PIERCED, {
          hand: [
            [0.52, 0.34, 0.34, 0.24],
            [0.8, 0.28, 0.4, 0.34],
            [1.1, 0.28, 0.46, 0.32],
            [1.38, 0.36, 0.5, 0.24],
            [1.62, 0.42, 0.58, 0.1],
            [2.2, 0.42, 0.58, 0.1],
          ],
          spear: [
            [0.52, 14, 74, 0],
            [0.8, 5, 86, 0],
            [1.1, 8, 82, 0],
            [1.36, 22, 56, 0],
            [1.62, 30, 1, 0],
            [2.2, 30, 1, 0],
          ],
          hold: [
            [0.54, 0.1, 0.36, 0.2],
            [0.76, 0.24, 0.24, 1],
            [1.1, 0.3, 0.22, 1],
            [1.28, 0.3, 0.24, 0],
            [2.2, 0.24, 0.4, 0],
          ],
          off: [
            [0.54, -0.34, 0.26, 0.28],
            [0.8, -0.12, 0.36, 0.4],
            [1.14, -0.14, 0.36, 0.4],
            [1.4, -0.38, 0.4, 0.2],
            [1.62, -0.46, 0.44, 0.04],
            [2.2, -0.46, 0.44, 0.04],
          ],
          body: [
            [0.48, 4, -20, 4],
            [0.76, 16, -6, 2],
            [1.02, 24, 2, 3],
            [1.24, 38, 6, 5],
            [1.62, 88, 2, 0],
            [2.2, 88, 2, 0],
          ],
          hips: [
            [0.48, 0, -0.16, 0.1],
            [0.78, 0, -0.56, 0.04],
            [1.22, 0, -0.55, 0.05],
            [1.62, 0, -0.755, 0.12],
            [2.2, 0, -0.755, 0.12],
          ],
          head: [
            [0.5, -24, 8, 1],
            [0.78, -4, 4, 0.7],
            [1.04, 16, -8, 0.4],
            [1.26, 22, -10, 0.3],
            [1.64, -26, -16, 0.2],
            [2.2, -26, -18, 0.2],
          ],
          right: [
            [0.44, 0.76, 0.16, -0.36, 0.05, 0.02],
            [1.28, 1.6, 0.17, -0.62, 0.02, 0.03],
          ],
          left: [
            [0.4, 0.72, -0.15, -0.4, 0.05, 0.02],
            [1.32, 1.64, -0.16, -0.58, 0.02, 0.03],
          ],
        }),
      },
      // struck dead on his knee: the spear falls out of his hand, he sinks back on his heels and over on to his back
      slain: {
        total: 2.2,
        stays: true,
        from: { ...KNEEL, off: [-0.21, -0.06, 0.38], right: [0.17, 0.03, -0.36], left: [-0.17, 0, 0.26], head: [14, 0, 0.4] },
        tracks: {
          hand: [
            [0.14, 0.26, 0.12, 0.36],
            [0.36, 0.24, 0.1, 0.36],
            [0.54, 0.44, 0.3, 0.2],
            [0.8, 0.46, 0.1, 0.22],
            [1.1, 0.48, 0.2, 0.12],
            [1.42, 0.52, 0.5, -0.1],
            [2.2, 0.52, 0.5, -0.1],
          ],
          spear: [
            [0.3, 4, 78, 0],
            [0.54, 30, 66, 0],
            [0.8, 62, 20, 0],
            [1.0, 70, 4, 0],
            [1.42, 58, 2, 0],
            [2.2, 58, 1, 0],
          ],
          hold: [
            [0.54, 0.1, 0.4, 0],
            [0.84, 0.3, 0.4, 0],
            [2.2, 0.3, 0.4, 0],
          ],
          off: [
            [0.12, -0.1, 0.02, 0.38],
            [0.36, -0.08, 0.04, 0.36],
            [0.56, -0.4, 0.26, 0.24],
            [0.84, -0.12, 0.02, 0.34],
            [1.1, -0.3, 0.2, 0.3],
            [1.42, -0.52, 0.36, -0.08],
            [2.2, -0.52, 0.36, -0.08],
          ],
          body: [
            [0.12, 50, -8, 1],
            [0.34, 56, -10, 2],
            [0.5, 14, -18, 6],
            [0.72, -4, -14, -3],
            [0.94, 6, -6, -5],
            [1.12, -22, -4, -2],
            [1.42, -84, 0, 0],
            [1.52, -80, 0, 0],
            [1.62, -84, 0, 0],
            [2.2, -84, 0, 0],
          ],
          hips: [
            [0.14, 0, -0.44, 0.05],
            [0.36, 0, -0.43, 0.07],
            [0.6, 0, -0.46, -0.1],
            [0.96, 0, -0.52, -0.16],
            [1.16, 0, -0.58, -0.24],
            [1.42, 0, -0.76, -0.34],
            [2.2, 0, -0.76, -0.34],
          ],
          head: [
            [0.12, 20, 0, 0.8],
            [0.36, 22, 0, 0.5],
            [0.52, -24, 0, 1],
            [0.74, -10, 10, 0.7],
            [0.96, 16, 14, 0.4],
            [1.16, 4, 14, 0.5],
            [1.42, -48, 16, 0.6],
            [1.6, -58, 20, 0.3],
            [2.2, -58, 20, 0.3],
          ],
          right: [[1.06, 1.4, 0.24, 0.26, 0.1, 0.02]],
          left: [[1.1, 1.46, -0.22, 0.38, 0.12, 0.02]],
        },
      },
      ignite: { total: 0.2, burst: 0.1 }, // he has no second phase
      // his knees give way, then he falls on his face, the spear beside him
      defeat: {
        total: 2.3,
        props: true,
        stays: true,
        tracks: {
          hand: [
            [0.25, 0.4, 0.4, 0.1],
            [0.8, 0.32, 0.2, 0.28],
            [1.25, 0.36, 0.24, 0.26],
            [1.7, 0.42, 0.56, 0.1],
            [2.3, 0.42, 0.56, 0.1],
          ],
          spear: [
            [0.25, 30, 62, 0],
            [0.8, 14, 74, 0],
            [1.2, 22, 60, 0],
            [1.7, 24, 1, 0],
            [2.3, 24, 1, 0],
          ],
          hold: [
            [0.2, 0, 0.36, 0],
            [0.9, 0.1, 0.4, 0],
            [2.3, 0.2, 0.4, 0],
          ],
          off: [
            [0.25, -0.48, 0.34, 0.1],
            [0.8, -0.32, 0.02, 0.26],
            [1.25, -0.36, 0.1, 0.3],
            [1.7, -0.44, 0.5, 0.06],
            [2.3, -0.44, 0.5, 0.06],
          ],
          body: [
            [0.25, -10, -26, 6],
            [0.8, 20, -10, 2],
            [1.25, 28, -6, -3],
            [1.7, 86, -4, 0],
            [2.3, 87, -4, 0],
          ],
          hips: [
            [0.25, 0, -0.08, -0.08],
            [0.8, 0, -0.56, 0.02],
            [1.25, 0, -0.55, 0.03],
            [1.7, 0, -0.755, 0.1],
            [2.3, 0, -0.755, 0.1],
          ],
          head: [
            [0.25, -24, 0, 1],
            [0.8, 10, 0, 0.6],
            [1.3, 16, 10, 0.4],
            [1.72, -30, 14, 0.3],
            [2.3, -30, 16, 0.3],
          ],
          right: [
            [0.3, 0.72, 0.16, -0.4, 0.05, 0.02],
            [1.36, 1.7, 0.17, -0.62, 0.02, 0.03],
          ],
          left: [
            [0.4, 0.8, -0.15, -0.36, 0.05, 0.02],
            [1.4, 1.74, -0.16, -0.6, 0.02, 0.03],
          ],
        },
      },
      // he has won: he shakes the spear over his head and howls
      victory: {
        total: 2.0,
        stays: true,
        tracks: {
          hand: [
            [0.3, 0.32, 0.1, 0.04],
            [0.6, 0.4, 0.78, 0.04],
            [0.9, 0.4, 0.7, 0.06],
            [1.15, 0.4, 0.78, 0.04],
            [1.4, 0.4, 0.7, 0.06],
            [1.65, 0.4, 0.78, 0.04],
            [2.0, 0.4, 0.76, 0.04],
          ],
          spear: [
            [0.3, -10, 30, 0],
            [0.6, -80, 12, 0],
            [1.15, -82, 8, 0],
            [2.0, -80, 12, 0],
          ],
          hold: [
            [0.2, 0, 0.46, 1],
            [0.36, 0.2, 0.46, 0],
            [2.0, 0.34, 0.46, 0],
          ],
          off: [
            [0.3, -0.34, 0.1, 0.22],
            [0.6, -0.52, 0.3, 0.2],
            [2.0, -0.52, 0.3, 0.2],
          ],
          body: [
            [0.3, 34, -10, 0],
            [0.62, -4, 0, 0],
            [2.0, -5, 0, 0],
          ],
          hips: [
            [0.3, 0, -0.2, 0],
            [0.62, 0, -0.05, 0],
            [2.0, 0, -0.05, 0],
          ],
          head: [
            [0.3, -6, 0, 0],
            [0.64, -22, 0, 1],
            [1.1, -22, 6, 0.9],
            [1.5, -22, -6, 1],
            [2.0, -18, 0, 0.5],
          ],
        },
      },
    }).map(([name, move]) => [name, drawn(move)]),
  );

  // Long springy strides with bent knees, the spear held ready. phase 0..1 is one step with each foot; f and s are -1..1, how much of it
  // goes forwards and to the right; k how fast.
  const STRIDE = { cycle: 0.78, speed: 3.4 };
  function bossWalk(phase, ahead, aside, strength) {
    const pose = bossPose(CLIPS.guard, 0),
      foot = phaseNow => {
        phaseNow = ((phaseNow % 1) + 1) % 1;
        return phaseNow < 0.5 ? [0.5 - phaseNow * 2, 0] : [-0.5 + (phaseNow - 0.5) * 2, Math.sin((phaseNow - 0.5) * 2 * Math.PI)];
      },
      frames = 0.84 * strength,
      before = foot(phase),
      after = foot(phase + 0.5),
      sin = Math.sin((phase + 0.25) * 2 * Math.PI),
      beat = Math.cos(phase * 4 * Math.PI);
    pose.fr = [
      0.17 - 0.05 * strength + before[0] * frames * aside,
      before[1] * 0.19 * strength,
      -0.17 * (1 - strength) + before[0] * frames * ahead,
    ];
    pose.fl = [
      -0.14 + 0.03 * strength + after[0] * frames * aside,
      after[1] * 0.19 * strength,
      0.19 * (1 - strength) + after[0] * frames * ahead,
    ];
    pose.p = [0.03 * Math.sin(phase * 2 * Math.PI) * strength, -0.09 - 0.055 * strength + 0.04 * strength * beat, -0.02 * (1 - strength)];
    pose.c = [24 + 8 * strength * Math.max(0, ahead), -20 + 10 * sin * strength * ahead, -3 * Math.sin(phase * 2 * Math.PI) * strength];
    pose.turn = -11 * (1 - strength) + 12 * sin * strength * ahead;
    pose.look = -12 - 6 * strength * Math.max(0, ahead);
    pose.late = 6 * strength * beat;
    pose.hand = [pose.hand[0], pose.hand[1] + 0.02 * strength * beat, pose.hand[2] + 0.03 * sin * strength * ahead];
    return pose;
  }
  return { SCALE, BODY, STRIDE, MOVES, CLIPS, BLOWS, bossPose, bossBones, bossSticks, bossStretch, bossWalk, mixPose: mixBodyPoses };
}
