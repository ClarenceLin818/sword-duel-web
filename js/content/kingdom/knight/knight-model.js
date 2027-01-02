// The Knight's body, his sword and his shield as flat triangles, at a fighter's size and on the fighters' own skeleton (pose.js). A foot
// soldier of Sir Brightmane's:
// his steel, gold and blue and his rising sun, under a helmet with cheek plates and a plume that sweeps back. Our own design. Real
// centimetres in the resting pose: x to his
// left, y backwards, z up, as in small-body-kit.js. No drawing here.
import { modelKit } from '../../../engines/small-enemies/small-body-kit.js';
import { HEAD, roundHead } from '../../../engines/small-enemies/round-head.js';
import { PAINT_COLORS as ARMY } from '../brightmane/brightmane-model.js';
const { part, parts, loft, ring, blob, box, limb, disc, drawn } = modelKit;
export const PAINT_COLORS = {
  skin: ARMY.skin,
  cheek: ARMY.cheek,
  white: ARMY.white,
  ink: ARMY.ink,
  plate: ARMY.plate,
  plate2: ARMY.plate2,
  plate3: '#6F7B94',
  gold: ARMY.gold,
  gold2: ARMY.gold2,
  cloth: ARMY.cloth,
  cloth2: ARMY.cloth2,
  leather: ARMY.leather,
  plume: '#D9AC55',
  plume2: '#C2923F',
  plume3: '#E6C173',
  brow: '#7A4B2C',
  tongue: '#E5533D',
};
export { HEAD };

const shoulderAt = scale => [22.3 * scale, 0, 119.8],
  elbowAt = scale => [45.1 * scale, 0, 99.2],
  wristAt = scale => [66.4 * scale, 0, 80.1],
  handAt = scale => [76.6 * scale, 0, 70.9],
  HIP = scale => [10.6 * scale, 0, 70],
  KNEE = scale => [11.7 * scale, -1, 40.3],
  FOOT = scale => [12.7 * scale, 0, 11.7],
  both = make => {
    for (const [side, sign] of [
      ['l', 1],
      ['r', -1],
    ])
      make(side, sign);
  };
// The army's sign, a rising sun: half a disc and five rays, on something flat that faces forwards. r: how wide.
const sun = (x, ahead, z, radius) => {
  loft(
    [
      [1, 0],
      [0.9, 1],
    ].map(([scale, offset]) =>
      Array.from({ length: 9 }, (unused, i) => {
        const angle = (i / 8) * Math.PI;
        return [x + Math.cos(angle) * radius * 0.5 * scale, -(ahead + offset), z + Math.sin(angle) * radius * 0.5 * scale];
      }),
    ),
    'gold',
  );
  for (let i = 0; i < 5; i++) {
    const angle = ((i + 0.5) / 5) * Math.PI,
      cos = Math.cos(angle),
      sin = Math.sin(angle),
      at = (up, width, offset) => [
        x + cos * up * radius - sin * width * radius,
        -(ahead + offset),
        z + sin * up * radius + cos * width * radius,
      ];
    loft(
      [0, 1].map(offset => [at(0.64, 0.1, offset), at(1, 0.05, offset), at(1, -0.05, offset), at(0.64, -0.1, offset)]),
      'gold',
    );
  }
  loft(
    [0, 1].map(offset => [
      [x - radius, -(ahead + offset), z - 0.1 * radius],
      [x + radius, -(ahead + offset), z - 0.1 * radius],
      [x + radius, -(ahead + offset), z - 0.26 * radius],
      [x - radius, -(ahead + offset), z - 0.26 * radius],
    ]),
    'gold',
  );
};

const body = drawn(() => {
  // ---------- body: a rounded breastplate with a blue tabard over it ----------
  part('pelvis');
  blob(
    [
      [16, 13, 64],
      [21, 17, 69],
      [22.4, 18.4, 79],
      [21, 17, 85],
    ],
    'plate3',
  );
  for (const side of [-1, 1]) {
    limb(
      [13 * side, -1, 83],
      [22.5 * side, -1, 63],
      [
        [0, 13],
        [0.5, 14.4],
        [1, 12.6],
      ],
      'plate',
      6,
      0.86,
    );
    limb(
      [19.2 * side, -1, 69],
      [22.6 * side, -1, 61.5],
      [
        [0, 14],
        [0.3, 15.2],
        [1, 13.6],
      ],
      'plate2',
      6,
      0.86,
    );
  } // plates over his hips
  {
    // The tabard hangs down to his knees, in front and behind.
    const flap = (ahead, dir, cols) =>
      loft(
        [
          [86, 11.5, 0],
          [70, 12.5, 2.2],
          [54, 14, 4.6],
          [47, 14.2, 5.4],
        ].map(([z, width, offset]) => [
          [-width, -(ahead + dir * offset), z],
          [width, -(ahead + dir * offset), z],
          [width, -(ahead + dir * (offset + 2)), z],
          [-width, -(ahead + dir * (offset + 2)), z],
        ]),
        cols,
      );
    flap(17.6, 1, ['cloth', 'cloth', 'gold']);
    flap(-17.6, -1, ['cloth2', 'cloth2', 'gold']);
  }
  part('spine_01');
  blob(
    [
      [22, 18, 80],
      [24, 20, 82],
      [24, 20, 88],
      [22, 18, 90],
    ],
    'leather',
  );
  disc(0, 19.6, 85, 5.6, 5.2, 2.6, 'gold', 8);
  disc(0, 21.8, 85, 2.6, 2.4, 1.2, 'gold2', 6);
  part('spine_03');
  blob(
    [
      [20.6, 16.6, 86],
      [23.6, 19, 91],
      [26, 21.4, 104],
      [24.6, 19.4, 114],
      [17, 14, 122],
    ],
    ['plate2', 'plate', 'plate', 'plate'],
  );
  loft(
    [
      [87.5, 11.8, 19.2],
      [97, 13, 21.6],
      [107, 13.4, 22.2],
      [116, 12.4, 19.4],
    ].map(([z, width, ahead]) => [
      [-width, -(ahead - 3.4), z],
      [-width * 0.5, -(ahead + 0.9), z],
      [width * 0.5, -(ahead + 0.9), z],
      [width, -(ahead - 3.4), z],
      [width, -(ahead - 6), z],
      [-width, -(ahead - 6), z],
    ]),
    'cloth',
  );
  loft(
    [
      [87.5, -18.6],
      [104, -21.6],
      [116, -19],
    ].map(([z, ahead]) => [
      [-12.6, -(ahead + 3), z],
      [12.6, -(ahead + 3), z],
      [12.6, -(ahead - 1), z],
      [-12.6, -(ahead - 1), z],
    ]),
    'cloth2',
  );
  sun(0, 22.9, 100.6, 8.6);
  part('spine_05');
  blob(
    [
      [19, 15.6, 114],
      [21.6, 18, 117.5],
      [18.4, 15.4, 122],
      [13, 11.6, 127.5],
    ],
    ['gold2', 'gold', 'plate2'],
  );
  part('neck_01');
  blob(
    [
      [9.6, 9.2, 118],
      [9.6, 9.2, 134],
    ],
    'plate3',
    0,
    8,
  );
  both((side, sign) => {
    // Big round shoulders with a gold rim, two plates deep.
    part('clavicle_' + side);
    limb(
      [12 * sign, 0, 118],
      shoulderAt(sign),
      [
        [0, 8],
        [1.1, 9.6],
      ],
      'plate2',
    );
    part('upperarm_' + side);
    limb(
      shoulderAt(sign),
      elbowAt(sign),
      [
        [-0.1, 7.4],
        [0.2, 8.4],
        [1.06, 7],
      ],
      'cloth2',
    );
    limb(
      shoulderAt(sign),
      elbowAt(sign),
      [
        [0.16, 15],
        [0.34, 15.2],
        [0.52, 13.4],
        [0.56, 11.4],
      ],
      ['plate2', 'plate2', 'gold2'],
      10,
    );
    limb(
      shoulderAt(sign),
      elbowAt(sign),
      [
        [-0.52, 5.4],
        [-0.42, 11.4],
        [-0.18, 16],
        [0.1, 17.6],
        [0.18, 18.4],
        [0.26, 18],
        [0.27, 15],
      ],
      ['plate', 'plate', 'plate', 'gold', 'gold', 'gold2'],
      10,
    );
    // Gauntlets with a wide cuff.
    part('lowerarm_' + side);
    limb(
      elbowAt(sign),
      wristAt(sign),
      [
        [-0.18, 7.6],
        [-0.02, 9.8],
        [0.14, 9.4],
        [0.2, 7.8],
      ],
      'plate2',
    );
    limb(
      elbowAt(sign),
      wristAt(sign),
      [
        [0.12, 7],
        [0.4, 7.2],
        [1.02, 6.8],
      ],
      'cloth2',
    );
    limb(
      elbowAt(sign),
      wristAt(sign),
      [
        [0.36, 10.4],
        [0.42, 11.2],
        [0.52, 10.6],
        [0.94, 8.2],
        [1.0, 7.6],
      ],
      ['gold', 'gold', 'plate', 'plate'],
    );
    part('hand_' + side);
    limb(
      wristAt(sign),
      handAt(sign),
      [
        [-0.05, 6.8],
        [0.18, 8.8],
        [0.85, 9.2],
        [1.12, 6.6],
      ],
      'plate2',
    );
    limb(
      [handAt(sign)[0] - 6.5 * sign, -6.7, 79],
      [handAt(sign)[0] - 6.5 * sign, -10.8, 75],
      [
        [0, 3.2],
        [0.6, 3.6],
        [1, 2.1],
      ],
      'plate',
      6,
    );
    // Legs in steel: a thigh plate, a gold knee, a greave and a broad shoe.
    part('thigh_' + side);
    limb(
      HIP(sign),
      KNEE(sign),
      [
        [-0.12, 10],
        [0.05, 12],
        [0.6, 11.4],
        [1.06, 8.6],
      ],
      'cloth2',
    );
    limb(
      HIP(sign),
      KNEE(sign),
      [
        [0.36, 12.4],
        [0.44, 13.2],
        [0.76, 12],
        [0.84, 10.6],
      ],
      'plate',
    );
    part('calf_' + side);
    limb(
      KNEE(sign),
      FOOT(sign),
      [
        [-0.24, 8],
        [-0.12, 11.6],
        [0.06, 12.4],
        [0.2, 11],
        [0.26, 9.4],
      ],
      ['gold', 'gold', 'gold2', 'gold2'],
    );
    limb(
      KNEE(sign),
      FOOT(sign),
      [
        [0.18, 9.8],
        [0.36, 11.4],
        [0.7, 10.4],
        [1.02, 9.6],
      ],
      ['plate', 'plate', 'plate2'],
    );
    part('foot_' + side);
    blob(
      [
        [9.6, 9.8, 2.6, 1],
        [10.2, 10.4, 8, 0],
        [9.8, 9.8, 15, -1],
      ],
      'plate2',
      12.7 * sign,
      8,
    );
    part('ball_' + side);
    blob(
      [
        [10.4, 14.6, 0, 5],
        [10.9, 15.2, 1.2, 5],
        [10.9, 15.2, 3, 5],
      ],
      'ink',
      12.7 * sign,
      8,
    );
    blob(
      [
        [10.4, 14.4, 2.8, 5],
        [10, 13.4, 7.4, 5],
        [7, 8.6, 11.6, 3],
      ],
      ['plate', 'plate2'],
      12.7 * sign,
      8,
    );
  });
  // ---------- the helmet ----------
  // A shell that follows his round head: open in front of the face, down over the ears, lowest at the neck. h and a in degrees: up from the
  // middle of the head, and round it from his left.
  part('head');
  const on = (across, height, radius) => {
    const up = (across * Math.PI) / 180,
      value = (height * Math.PI) / 180,
      scale = HEAD.r + radius;
    return [scale * Math.cos(value) * Math.cos(up), -scale * Math.cos(value) * Math.sin(up), HEAD.z + 1 + scale * Math.sin(value)];
  };
  const smooth = x => {
      x = Math.min(1, Math.max(0, x));
      return x * x * (3 - 2 * x);
    },
    sides = 32,
    open = across => {
      const off = Math.abs(((across - 90 + 540) % 360) - 180);
      return 30 - 72 * smooth((off - 46) / 16) + (off > 100 ? -8 * smooth((off - 100) / 50) : 0);
    }; // off: degrees away from straight ahead
  const round = (rows, col) =>
    loft(
      rows.map(([up, radius]) =>
        Array.from({ length: sides }, (unused, i) => {
          const across = ((i + 0.5) / sides) * 360,
            low = open(across);
          return on(across, low + (88 - low) * up, radius);
        }),
      ),
      col,
    );
  round(
    [
      [0, 0.2],
      [0, 3.0],
      [0.25, 3.2],
      [0.55, 3.4],
      [0.8, 3.4],
      [1, 3.2],
    ],
    ['plate2', 'plate', 'plate', 'plate', 'plate'],
  );
  const off = across => Math.abs(((across - 90 + 540) % 360) - 180),
    dot = (point, tip, radius, col = 'plate') =>
      limb(
        point,
        tip,
        [
          [0, radius],
          [0.7, radius],
          [1, radius * 0.6],
        ],
        col,
        6,
      );
  for (let i = 0; i < sides; i++) {
    const across = [i + 0.5, i + 1.5].map(x => (x / sides) * 360);
    if (Math.min(...across.map(off)) > 74)
      loft(
        across.map(x => [on(x, open(x) - 3, 1), on(x, open(x) - 3, 5.6), on(x, open(x) + 5, 5.8), on(x, open(x) + 5, 1)]),
        'gold',
      );
  } // a gold rim round the neck
  // a gold band over the brow that dips to a point in the middle, and rivets above it
  {
    const dip = offset => 27 - 5 * Math.max(0, 1 - Math.abs(offset) / 16),
      at = offset => [
        on(90 - offset, dip(offset), 2),
        on(90 - offset, dip(offset), 7),
        on(90 - offset, dip(offset) + 8, 7),
        on(90 - offset, dip(offset) + 8, 2),
      ],
      angles = [-76, -60, -45, -30, -15, 0, 15, 30, 45, 60, 76];
    for (let i = 1; i < angles.length; i++) loft([at(angles[i - 1]), at(angles[i])], 'gold');
    for (const offset of [-60, -36, -12, 12, 36, 60]) dot(on(90 - offset, 45, 2.6), on(90 - offset, 45, 5), 1.7, 'plate2');
  }
  // Two cheek plates that nearly meet in front of his mouth, with a slit between them. They hang from the brow at the sides, leave the eyes
  // free and run down to a point at his chin.
  for (const side of [-1, 1]) {
    const places = [4, 16, 28, 40, 50, 60, 72],
      top = [-19, -18, -15, -6, 12, 27, 27],
      low = [-60, -56, -52, -49, -47, -45, -43],
      angleAt = i => 90 - side * places[i],
      slab = (i, corner, toShare, radius, col) => {
        const pointAt = i => {
          const heightAt = up => top[i] + (low[i] - top[i]) * up,
            far = up => 4.4 + 4.2 * up + radius;
          return [
            on(angleAt(i), heightAt(corner), far(corner)),
            on(angleAt(i), heightAt((corner + toShare) / 2), far((corner + toShare) / 2)),
            on(angleAt(i), heightAt(toShare), far(toShare)),
            on(angleAt(i), heightAt(toShare), 1.5),
            on(angleAt(i), heightAt(corner), 1.5),
          ];
        };
        loft([pointAt(i), pointAt(i + 1)], col);
      };
    for (let i = 0; i < places.length - 1; i++) {
      slab(i, 0.06, 0.94, 0, 'plate2');
      slab(i, -0.02, 0.13, 1.3, 'gold');
      slab(i, 0.87, 1.02, 1.3, 'gold');
    } // gold along the top and the bottom
    {
      const edge = offset =>
          [0, 0.5, 1].map(up => {
            const height = -19 - 41 * up;
            return [on(90 - side * offset, height, 4.4 + 4.2 * up + 1.6), on(90 - side * offset, height, 1.5)];
          }),
        innerEdge = edge(3),
        outerEdge = edge(8);
      for (const i of [0, 1])
        loft(
          [
            [innerEdge[i][0], innerEdge[i + 1][0], innerEdge[i + 1][1], innerEdge[i][1]],
            [outerEdge[i][0], outerEdge[i + 1][0], outerEdge[i + 1][1], outerEdge[i][1]],
          ],
          'gold',
        );
    } // and beside the slit
    for (const i of [1, 2, 3, 4]) {
      const height = top[i] + (low[i] - top[i]) * 0.76;
      dot(on(angleAt(i), height, 6), on(angleAt(i), height, 9.6), 1.4, 'plate');
    }
  }
  for (const side of [-1, 1])
    limb(
      [side * 24, 1, HEAD.z + 8],
      [side * 31, 1, HEAD.z + 8],
      [
        [0, 4],
        [0.6, 4],
        [1, 1.6],
      ],
      'plate',
      8,
    ); // a stud at each hinge
  // The plume: one smooth brush that leaves a gold socket at the back of the crown at a slant, widens as it rises, and bends over backwards
  // into a drooping tip.
  limb(
    [0, 5, 172],
    [0, 11, 182],
    [
      [0, 6.4],
      [0.45, 4.6],
      [0.55, 5.4],
      [0.9, 5.4],
      [1, 4.2],
    ],
    'gold',
    10,
  );
  {
    const locks = [
        [9, 179, 2.8, 2.8],
        [14, 185, 4, 4.4],
        [21, 190.5, 5.8, 6.8],
        [29, 193.5, 7.2, 8.4],
        [37, 192, 7, 8],
        [43.5, 185.5, 4.8, 5.4],
        [47, 176.5, 0.4, 0.4],
      ],
      steps = 18,
      count = 14,
      // how far back, how high, half as wide and half as thick
      STREAK = ['plume', 'plume3', 'plume', 'plume2', 'plume', 'plume3', 'plume2'];
    const at = time => {
      const x = Math.min(locks.length - 1.0001, Math.max(0, time)),
        i = Math.floor(x),
        share = x - i,
        lockAt = index => locks[Math.min(locks.length - 1, Math.max(0, index))];
      return locks[0].map((unused, index) => {
        const [earlier, before, after, later] = [lockAt(i - 1)[index], lockAt(i)[index], lockAt(i + 1)[index], lockAt(i + 2)[index]];
        return (
          before +
          0.5 *
            share *
            (after - earlier + share * (2 * earlier - 5 * before + 4 * after - later + share * (3 * (before - after) + later - earlier)))
        );
      });
    };
    const slice = i => {
      const share = (i / steps) * (locks.length - 1),
        [y, z, width, depth] = at(share),
        across = at(share - 0.05),
        back = at(share + 0.05),
        distance = Math.hypot(back[0] - across[0], back[1] - across[1]),
        dirX = (back[0] - across[0]) / distance,
        dirY = (back[1] - across[1]) / distance;
      return Array.from({ length: count }, (unused, index) => {
        const angle = ((index + 0.5) / count) * 2 * Math.PI,
          turn = Math.sin(angle) * Math.max(0.3, depth);
        return [Math.cos(angle) * Math.max(0.3, width), y - dirY * turn, z + dirX * turn];
      });
    };
    for (let i = 0; i < steps; i++) {
      const colour = parts.at(-1).c,
        from = colour.length;
      loft([slice(i), slice(i + 1)], 'plume');
      for (let index = 0; index < count * 2; index++) colour[from + index] = STREAK[(index >> 1) % 7];
    }
  } // the streaks run along it like feathers
  // ---------- the face ----------
  part('head', 'brows');
  for (const side of [-1, 1])
    loft(
      [
        [3.4, HEAD.eyes + 7.0],
        [13, HEAD.eyes + 9.6],
      ].map(([x, z]) => [
        [side * x, -18, z],
        [side * x, -24.4, z],
        [side * x, -24.4, z + 3],
        [side * x, -18, z + 3],
      ]),
      'brow',
    );
});
// Where two pieces of a strip meet, both have a lid in the same place. Without those the dark outline runs on from one to the next.
for (const part of body) {
  const seen = new Map(),
    count = part.c.length,
    key = i =>
      [0, 3, 6]
        .map(corner =>
          part.v
            .slice(i * 9 + corner, i * 9 + corner + 3)
            .map(value => Math.round(value * 20))
            .join(),
        )
        .sort()
        .join('|'),
    gone = new Set();
  for (let i = 0; i < count; i++) {
    const cornerKey = key(i),
      known = seen.get(cornerKey);
    if (known !== undefined) {
      gone.add(known);
      gone.add(i);
      seen.delete(cornerKey);
    } else seen.set(cornerKey, i);
  }
  part.v = part.v.filter((unused, i) => !gone.has(Math.floor(i / 9)));
  part.c = part.c.filter((unused, i) => !gone.has(i));
}
// His head is the Scout's ball with its rosy cheeks, up to where the cap begins, and so are his eyes and his mouth.
export const MODEL_PARTS = [...roundHead(), ...body];
// How open the eyes, how wide, how open the mouth, and gritted teeth instead, for each face (view.js, express).
export const FACE_EXPRESSIONS = { focus: [0.85, 1, 0.35, 0], shout: [1, 1, 1.8, 0], strain: [0.62, 1, 0, 1], smirk: [0.8, 1, 0.8, 0] };

// ---------- the sword and the shield ----------
// y runs from the right hand to the tip, x towards the leading side, in centimetres. hit: from, to and how far to the side the part that
// strikes is.
export const SWORD_PAINT = { ...PAINT_COLORS, steel: '#C9D1DF', edge: '#F3F6FB', wrap: ARMY.cloth2 };
const around = (y, width, depth = width, count = 6) =>
  Array.from({ length: count }, (unused, i) => {
    const angle = ((i + 0.5) / count) * 2 * Math.PI;
    return [Math.cos(angle) * width, y, Math.sin(angle) * depth];
  });
const [sword, shield] = drawn(() => {
  // A broad, straight soldier's sword for one hand.
  part('knight');
  loft([around(-17.5, 2), around(-16, 3.6), around(-13, 3.6), around(-11.5, 2)], 'gold');
  loft([around(-12, 2.2), around(8, 2.3)], 'wrap');
  for (const y of [-8, -2, 4]) loft([around(y - 1, 2.5), around(y, 2.8), around(y + 1, 2.5)], 'gold2');
  loft(
    [
      [-13, 10.6, 2.2],
      [-6, 8.2, 2.8],
      [6, 8.2, 2.8],
      [13, 10.6, 2.2],
    ].map(([x, y, width]) => [
      [x, y - 1.8, width],
      [x, y + 2, width],
      [x, y + 2, -width],
      [x, y - 1.8, -width],
    ]),
    'gold',
  );
  for (const side of [-1, 1])
    loft(
      [
        [9.5, 5.4, 1.7],
        [62, 4.6, 1.4],
        [73, 3.4, 1.1],
        [80, 0.3, 0.2],
      ].map(([y, width, depth]) => [
        [0, y, depth],
        [side * width * 0.62, y, depth * 0.8],
        [side * width, y, 0],
        [side * width * 0.62, y, -depth * 0.8],
        [0, y, -depth],
      ]),
      side > 0 ? 'edge' : 'steel',
    );
  loft(
    [
      [12, 1.1],
      [50, 0.7],
    ].map(([y, width]) => [
      [width, y, 1.9],
      [width, y, -1.9],
      [-width, y, -1.9],
      [-width, y, 1.9],
    ]),
    'plate2',
  );
  // The shield lies in his left hand like a second weapon: y is up along it and x points to its front. A broad one that ends in a point.
  part('shield');
  const OUT = [
      [0, -37],
      [11, -27],
      [19, -13],
      [22, 4],
      [21.5, 22],
      [11, 25.5],
      [0, 27],
      [-11, 25.5],
      [-21.5, 22],
      [-22, 4],
      [-19, -13],
      [-11, -27],
    ],
    places = -1,
    bend = z => -0.012 * z * z,
    slice = (scale, x) => OUT.map(([z, y]) => [x + bend(z * scale), places + (y - places) * scale, z * scale]);
  loft([slice(0.97, 3.2), slice(1, 4.2), slice(1, 6.6), slice(0.95, 7.6)], ['leather', 'gold', 'gold']);
  loft([slice(0.86, 6.6), slice(0.85, 8.4), slice(0.5, 10.2)], 'cloth');
  limb(
    [0, -7, 0],
    [0, 7, 0],
    [
      [0, 1.8],
      [1, 1.8],
    ],
    'leather',
    6,
  );
  for (const y of [-8, 8])
    limb(
      [-0.6, y, 0],
      [5, y, 0],
      [
        [0, 1.8],
        [1, 1.8],
      ],
      'leather',
      6,
    );
  // the sun on it, bigger than on his chest
  {
    const front = 10.0,
      radius = 13,
      fromZ = -1.5,
      at = (z, y, offset) => [front + offset + (Math.hypot(z, y) > 6 ? -0.045 * (Math.hypot(z, y) - 6) ** 1.25 : 0), fromZ + y, z];
    loft(
      [
        [1, 0],
        [1, 1.6],
        [0.8, 2.6],
      ].map(([scale, offset]) =>
        Array.from({ length: 9 }, (unused, i) => {
          const angle = (i / 8) * Math.PI;
          return at(Math.cos(angle) * 6.6 * scale, Math.sin(angle) * 6.6 * scale, offset);
        }),
      ),
      'gold',
    );
    for (let i = 0; i < 5; i++) {
      const angle = ((i + 0.5) / 5) * Math.PI,
        cos = Math.cos(angle),
        sin = Math.sin(angle),
        pointAt = (up, width, offset) => at(cos * up - sin * width, sin * up + cos * width, offset);
      loft(
        [-1.4, 1.2].map(offset => [
          pointAt(8.4, 1.7, offset),
          pointAt(radius, 0.8, offset),
          pointAt(radius, -0.8, offset),
          pointAt(8.4, -1.7, offset),
        ]),
        'gold',
      );
    }
    loft(
      [-1.4, 1.2].map(offset => [
        at(-radius, -1.8, offset),
        at(radius, -1.8, offset),
        at(radius * 0.86, -4.6, offset),
        at(-radius * 0.86, -4.6, offset),
      ]),
      'gold',
    );
  }
});
export const SWORD_AND_SHIELD = { name: 'Sword and shield', base: 12, hit: [12, 80, 0], tip: 80, butt: -17, part: sword, left: shield };
