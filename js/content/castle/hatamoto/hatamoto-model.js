// The Hatamoto's body, his standard and his sword as flat triangles, at a fighter's size and on the fighters' own skeleton (pose.js). One
// of the Shogun's own bannermen: cream
// armour laced with red over blue-green cloth, a dark blue helmet with gold rivets and two golden blades on the brow, a red half mask, and
// a tall blue flag with a demon's face on
// his back. Our own design, after a picture from Clarence. Real centimetres in the resting pose: x to his left, y backwards, z up, as in
// small-body-kit.js. No drawing here.
import { modelKit } from '../../../engines/small-enemies/small-body-kit.js';
import { HEAD, roundHead } from '../../../engines/small-enemies/round-head.js';
const { part, parts, loft, ring, blob, box, limb, disc, drawn } = modelKit;
export const PAINT_COLORS = {
  skin: '#EDB98A',
  cheek: '#E69A78',
  white: '#FFFDF6',
  ink: '#2B2636',
  scale: '#F6E3AE',
  scale2: '#E2C486',
  rim: '#D9973A',
  lace: '#CF4335',
  cloth: '#2E8C86',
  cloth2: '#1F6467',
  bowl: '#35507F',
  bowl2: '#263A60',
  gold: '#F6C445',
  gold2: '#C98F2B',
  mask: '#C23A2C',
  mask2: '#8E2620',
  hair: '#F4F1E8',
  sash: '#F7F3EA',
  sash2: '#D5CDBB',
  sheath: '#C93B2E',
  guard: '#5A4632',
  pole: '#4A3527',
  flag: '#2F7CC6',
  flag2: '#1F5C9B',
  demon: '#D8432F',
  demon2: '#A62C22',
  tabi: '#3D74B8',
  straw: '#D9B566',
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
// One row of scales between two sets of corners: cream, with a gold lower edge. a, b: the upper and the lower edge, each a line of points;
// out: how thick.
const lerp = (from, to, share) => from.map((value, i) => value + (to[i] - value) * share);
// Plates that hang from a line on his hips or shoulders. top, low: [left end, right end] of the upper and the lower edge, n: which way is
// out, rows: how many. Each row lies a little over the next one.
const hang = (top, low, point, rows, thick = 2.6) => {
  for (let i = 0; i < rows; i++) {
    const at = index => [0, 1].map(axis => lerp(top[axis], low[axis], index)),
      shift = (left, offset) => left.map((value, axis) => value + point[axis] * offset),
      slab = (index, offset) => {
        const [left, right] = at(index);
        return [shift(left, offset), shift(right, offset), shift(right, offset - thick), shift(left, offset - thick)];
      };
    const across = i / rows,
      back = (i + 1.12) / rows;
    loft([slab(across, 0), slab(across + (back - across) * 0.72, 1.0)], 'scale');
    loft([slab(across + (back - across) * 0.7, 1.2), slab(back, 1.6)], i === rows - 1 ? 'rim' : 'scale2');
    const [left, right] = at(across + (back - across) * 0.35),
      width = 0.055;
    for (const up of [0.2, 0.5, 0.8]) {
      const colour = lerp(left, right, up),
        depth = lerp(...at(across + (back - across) * 0.72), up),
        side = lerp(left, right, up + width).map((value, axis) => value - colour[axis]);
      loft(
        [0.2, 1.7].map(offset => [
          shift(colour, offset),
          shift(
            lerp(
              colour,
              side.map((value, axis) => colour[axis] + value),
              1,
            ),
            offset,
          ),
          shift(
            depth.map((value, axis) => value + side[axis]),
            offset + 0.8,
          ),
          shift(depth, offset + 0.8),
        ]),
        'lace',
      );
    }
  }
};

// Where two pieces of a strip meet, both have a lid in the same place. Without those the dark outline runs on from one to the next.
const pick = (part, isWanted) => ({
  ...part,
  v: part.v.filter((unused, i) => isWanted((i / 9) | 0)),
  c: part.c.filter((unused, i) => isWanted(i)),
});
const clean = part => {
  const seen = new Map(),
    gone = new Set();
  part.c.forEach((unused, i) => {
    const corners = [0, 3, 6]
        .map(corner =>
          part.v
            .slice(i * 9 + corner, i * 9 + corner + 3)
            .map(value => Math.round(value * 20))
            .join(),
        )
        .sort()
        .join('|'),
      known = seen.get(corners);
    if (known === undefined) seen.set(corners, i);
    else {
      gone.add(known).add(i);
      seen.delete(corners);
    }
  });
  return pick(part, i => !gone.has(i));
};
const body = drawn(() => {
  part('pelvis');
  blob(
    [
      [15, 12.4, 64],
      [20.4, 16.4, 69],
      [21.6, 17.4, 79],
      [20.4, 16.6, 85],
    ],
    'cloth2',
  );
  // seven hanging plates round the hips, wide enough apart for his legs
  for (const across of [0, 50, 102, 154, 206, 258, 310]) {
    const up = (across * Math.PI) / 180,
      cos = Math.cos(up),
      sin = Math.sin(up),
      out = [sin, -cos, 0],
      side = [cos, sin, 0],
      at = (radius, width, z) => [sin * radius * 1.06 + side[0] * width, -cos * radius * 0.92 + side[1] * width, z],
      width = across ? 8.6 : 8.2;
    hang([at(19.6, -width, 83), at(19.6, width, 83)], [at(28.5, -width - 1.6, 55), at(28.5, width + 1.6, 55)], out, 3);
  }
  // the white sash with its knot, and both swords' scabbards through it on his left, edge up
  part('spine_01');
  blob(
    [
      [21.4, 17.4, 79],
      [23.8, 19.6, 81],
      [23.8, 19.6, 87],
      [21.6, 17.6, 89],
    ],
    ['sash2', 'sash', 'sash2'],
  );
  box(3, 20.4, 84, 4.6, 2.6, 3.4, 'sash');
  limb(
    [1, -21, 83],
    [-4, -24, 70],
    [
      [0, 1.6],
      [0.5, 3],
      [1, 3.4],
    ],
    'sash',
    6,
    0.4,
  );
  limb(
    [5, -21, 83],
    [9, -24, 72],
    [
      [0, 1.6],
      [0.5, 2.8],
      [1, 3.2],
    ],
    'sash2',
    6,
    0.4,
  );
  {
    const across = [21, -20, 89],
      back = [36, 46, 72];
    limb(
      across,
      back,
      [
        [0, 2.9],
        [0.94, 2.7],
        [1, 1.6],
      ],
      'sheath',
      8,
      0.62,
    );
    limb(
      across,
      back,
      [
        [-0.02, 3.5],
        [0.03, 3.5],
      ],
      'gold',
      8,
      0.7,
    );
    for (const index of [0.28, 0.32, 0.62])
      limb(
        across,
        back,
        [
          [index, 3.4],
          [index + 0.025, 3.4],
        ],
        'gold',
        8,
        0.7,
      );
    limb(
      across,
      back,
      [
        [0.955, 3.2],
        [1.01, 2.4],
      ],
      'gold2',
      8,
      0.7,
    );
  }
  {
    const across = [17, -24, 86],
      back = [30, 16, 78];
    limb(
      across,
      back,
      [
        [0, 2.3],
        [0.95, 2.1],
        [1, 1.3],
      ],
      'cloth2',
      8,
      0.6,
    );
    limb(
      across,
      back,
      [
        [-0.36, 2.1],
        [-0.04, 2.1],
      ],
      'sash',
      6,
      0.7,
    );
    limb(
      across,
      back,
      [
        [-0.06, 3.6],
        [-0.02, 3.6],
      ],
      'gold',
      8,
      0.7,
    );
    limb(
      across,
      back,
      [
        [-0.4, 2.5],
        [-0.36, 2.5],
      ],
      'gold2',
      6,
      0.7,
    );
  }
  // ---------- the cuirass: rows of scales, laced with red ----------
  part('spine_03');
  [
    [86, 22.6, 18.4],
    [93.5, 24.2, 19.8],
    [101, 25.4, 20.8],
    [108.5, 25, 20.4],
  ].forEach(([z, width, depth], i) => {
    blob(
      [
        [width - 1.2, depth - 1.2, z - 0.6],
        [width + 1, depth + 1, z],
        [width + 0.2, depth + 0.2, z + 6.4],
        [width - 2, depth - 2, z + 8],
      ],
      ['scale2', 'scale', 'scale2'],
      0,
      12,
    );
    for (const side of [1, -1])
      for (const x of [-13.5, -8.1, -2.7, 2.7, 8.1, 13.5])
        if (i < 3) box(x, side * (depth + 0.5 - Math.abs(x) * 0.045), z + 4.4, 0.9, 0.9, 2.7, 'lace', 0.1);
  });
  loft(
    [
      [112, 9.6, 20.6],
      [118.5, 8.2, 18.6],
    ].map(([z, width, ahead]) => [
      [-width, -ahead - 1.6, z],
      [width, -ahead - 1.6, z],
      [width, -ahead + 4, z],
      [-width, -ahead + 4, z],
    ]),
    'bowl',
  );
  loft(
    [
      [111, 10.6, 20.8],
      [112.8, 10.6, 20.8],
    ].map(([z, width, ahead]) => [
      [-width, -ahead - 2, z],
      [width, -ahead - 2, z],
      [width, -ahead + 4, z],
      [-width, -ahead + 4, z],
    ]),
    'gold',
  );
  part('spine_05');
  blob(
    [
      [20, 16.4, 114],
      [21.4, 17.6, 117],
      [18, 15, 121.5],
      [12.4, 11.4, 126.5],
    ],
    ['lace', 'cloth', 'cloth2'],
    0,
    12,
  );
  // The great red bow on his back, and the wooden holder for the standard above it.
  for (const side of [-1, 1]) {
    limb(
      [0, 22.5, 111],
      [12 * side, 24.5, 115.5],
      [
        [0, 1.6],
        [0.55, 4.0],
        [1, 1.2],
      ],
      'lace',
      6,
      0.45,
    );
    limb(
      [0, 22.5, 110],
      [9 * side, 24.5, 98],
      [
        [0, 1.4],
        [0.8, 2.4],
        [1, 3.0],
      ],
      'lace',
      6,
      0.45,
    );
  }
  box(0, -23.6, 111, 2.8, 2.2, 2.8, 'mask2');
  box(-5, -23, 118, 4.4, 4.2, 3.2, 'pole');
  limb(
    [-5, 25, 90],
    [-5, 25, 121],
    [
      [0, 2.6],
      [1, 2.6],
    ],
    'guard',
    8,
  );
  // ---------- the pole, a little to his right, with a tuft on top ----------
  limb(
    [-5, 25, 112],
    [-5, 27, 262],
    [
      [0, 1.7],
      [1, 1.4],
    ],
    'pole',
    8,
  );
  limb(
    [-5, 27, 260],
    [-5, 27, 267],
    [
      [0, 2.4],
      [0.5, 3.1],
      [1, 1.6],
    ],
    'gold',
    8,
  );
  blob(
    [
      [2.4, 2.4, 266],
      [5.6, 5.6, 270],
      [4.8, 4.8, 275],
      [0.8, 0.8, 281],
    ].map(([width, depth, z]) => [width, depth, z, -27]),
    ['sash2', 'sash', 'sash'],
    -5,
    8,
  );
  for (const z of [251, 230, 209])
    limb(
      [-5, 27, z],
      [-5, 27, z + 2.4],
      [
        [0, 2.4],
        [1, 2.4],
      ],
      'gold2',
      8,
    );
  part('neck_01');
  blob(
    [
      [9, 8.6, 118],
      [9, 8.6, 134],
    ],
    'cloth2',
    0,
    8,
  );
  both((side, sign) => {
    part('clavicle_' + side);
    limb(
      [11 * sign, 0, 118.5],
      shoulderAt(sign),
      [
        [0, 7.4],
        [1.05, 8.8],
      ],
      'cloth',
    );
    // the big square shoulder plates hang on the outside of the arm
    part('upperarm_' + side);
    limb(
      shoulderAt(sign),
      elbowAt(sign),
      [
        [-0.12, 7.2],
        [0.2, 8.8],
        [0.7, 8.4],
        [1.06, 7],
      ],
      ['cloth', 'cloth', 'cloth2'],
    );
    {
      const up = [Math.sin((48 * Math.PI) / 180) * sign, 0, -Math.cos((48 * Math.PI) / 180)],
        point = [Math.cos((48 * Math.PI) / 180) * sign, 0, Math.sin((48 * Math.PI) / 180)],
        at = (distance, y, offset) =>
          shoulderAt(sign).map((value, axis) => value + up[axis] * distance + point[axis] * offset + (axis === 1 ? y : 0));
      hang([at(-7, -12.4, 10.4), at(-7, 12.4, 10.4)], [at(24.5, -14.6, 14), at(24.5, 14.6, 14)], point, 4);
      limb(
        at(-7.4, -12.6, 10.6),
        at(-7.4, 12.6, 10.6),
        [
          [0, 2.1],
          [1, 2.1],
        ],
        'gold',
        6,
      );
    }
    // sleeves of cloth with dark splints, gloves with a plate
    part('lowerarm_' + side);
    limb(
      elbowAt(sign),
      wristAt(sign),
      [
        [-0.14, 6.8],
        [0.1, 8.4],
        [0.7, 7.8],
        [1.02, 6.6],
      ],
      ['cloth', 'cloth', 'cloth2'],
    );
    for (const y of [-5.4, 0, 5.4])
      limb(
        [elbowAt(sign)[0] + 4.6 * sign, y, elbowAt(sign)[2] + 4.9],
        [wristAt(sign)[0] - 0.5 * sign + 3.9 * sign, y * 0.86, wristAt(sign)[2] + 5.2],
        [
          [0.02, 1.7],
          [0.98, 1.5],
        ],
        'bowl2',
        6,
        1.1,
      );
    limb(
      elbowAt(sign),
      wristAt(sign),
      [
        [0.78, 8.6],
        [0.92, 8.4],
      ],
      'gold',
      8,
    );
    part('hand_' + side);
    limb(
      wristAt(sign),
      handAt(sign),
      [
        [-0.05, 6.4],
        [0.18, 8.4],
        [0.85, 8.8],
        [1.12, 6],
      ],
      ['bowl2', 'skin', 'skin'],
    );
    limb(
      [handAt(sign)[0] - 6.5 * sign, -6.5, 79],
      [handAt(sign)[0] - 6.5 * sign, -10.4, 75],
      [
        [0, 3],
        [0.6, 3.4],
        [1, 2],
      ],
      'skin',
      6,
    );
    part('thigh_' + side);
    limb(
      HIP(sign),
      KNEE(sign),
      [
        [-0.1, 9.8],
        [0.05, 11.8],
        [0.7, 11.8],
        [1.04, 8.8],
      ],
      ['cloth', 'cloth', 'cloth2'],
    );
    {
      const aheadAt = (x, z, offset) => [11.2 * sign + x, -(11 + offset), z];
      hang([aheadAt(-8, 60, 0), aheadAt(8, 60, 0)], [aheadAt(-7.6, 44, 1), aheadAt(7.6, 44, 1)], [0, -1, 0], 2, 2.4);
    }
    part('calf_' + side);
    limb(
      KNEE(sign),
      FOOT(sign),
      [
        [-0.2, 7.4],
        [-0.06, 9.6],
        [0.14, 9.8],
        [0.24, 8.4],
      ],
      'gold2',
    );
    limb(
      KNEE(sign),
      FOOT(sign),
      [
        [0.14, 9],
        [0.36, 10],
        [0.8, 8.8],
        [1, 8],
      ],
      'bowl2',
    );
    for (const x of [-4.4, 0, 4.4])
      limb(
        [12 * sign + x, -8.6, 35],
        [12.5 * sign + x * 0.86, -8, 16],
        [
          [0, 1.7],
          [1, 1.5],
        ],
        'gold',
        6,
      );
    limb(
      KNEE(sign),
      FOOT(sign),
      [
        [0.86, 9],
        [0.96, 9],
      ],
      'sash',
      8,
    );
    part('foot_' + side);
    blob(
      [
        [8.4, 8.6, 3, 1],
        [8.8, 9, 8, 0],
        [8.4, 8.4, 14.5, -1],
      ],
      'tabi',
      12.7 * sign,
      8,
    );
    part('ball_' + side);
    blob(
      [
        [10, 14.4, 0, 5],
        [10.6, 15, 1.2, 5],
        [10.6, 15, 3, 5],
      ],
      'straw',
      12.7 * sign,
      8,
    );
    blob(
      [
        [9.4, 13.6, 2.8, 5],
        [9.2, 13, 6.5, 5],
        [6.6, 9, 10.5, 3],
      ],
      'tabi',
      12.7 * sign,
      8,
    );
    limb(
      [12.7 * sign - 9, -7, 7],
      [12.7 * sign + 9, -7, 7],
      [
        [0, 1.6],
        [0.3, 4.4],
        [0.7, 4.4],
        [1, 1.6],
      ],
      'straw',
      6,
      0.5,
    );
  });
  // ---------- the helmet ----------
  part('head');
  const on = (offset, height, radius) => {
    const up = ((90 - offset) * Math.PI) / 180,
      value = (height * Math.PI) / 180,
      scale = HEAD.r + radius;
    return [scale * Math.cos(value) * Math.cos(up), -scale * Math.cos(value) * Math.sin(up), HEAD.z + 1 + scale * Math.sin(value)];
  }; // o: degrees from straight ahead to his left, h: degrees up
  const sides = 16,
    span = (height, radius) => Array.from({ length: sides }, (unused, i) => on(((i + 0.5) / sides) * 360, height, radius));
  loft([span(22, 1), span(22, 4.2), span(40, 5), span(58, 5), span(74, 4.4), span(87, 3.4)], ['bowl2', 'bowl', 'bowl', 'bowl2', 'gold2']);
  for (let i = 0; i < sides; i++)
    for (const [height, radius] of [
      [33, 1.5],
      [49, 1.4],
      [65, 1.2],
    ])
      if (height < 60 || i % 2)
        limb(
          on((i / sides) * 360, height, 4),
          on((i / sides) * 360, height, 6.6),
          [
            [0, radius],
            [0.7, radius],
            [1, radius * 0.5],
          ],
          'gold',
          5,
        );
  blob(
    [
      [4.6, 4.6, HEAD.z + 26],
      [3.8, 3.8, HEAD.z + 29],
      [1.8, 1.8, HEAD.z + 30.6],
    ],
    ['gold', 'gold2'],
    0,
    8,
  );
  {
    const arc = (offset, i, fromZ, toZ) => [
        on(offset, fromZ, 2),
        on(offset, toZ, 2 + i),
        on(offset, toZ + 5, 2 + i),
        on(offset, fromZ + 7, 2),
      ],
      angles = [-64, -44, -22, 0, 22, 44, 64];
    for (let i = 1; i < angles.length; i++)
      loft(
        [arc(angles[i - 1], 9 - Math.abs(angles[i - 1]) * 0.05, 24, 17), arc(angles[i], 9 - Math.abs(angles[i]) * 0.05, 24, 17)],
        'gold',
      );
  } // the peak over his brow
  // the neck guard: three rows that spread out behind him, with the ends turned back beside his face
  {
    const row = (offset, fromZ, innerRadius, toZ, outerRadius) => {
        const up = ((90 - offset) * Math.PI) / 180,
          pointAt = (z, radius) => [radius * Math.cos(up), -radius * Math.sin(up), HEAD.z + z];
        return [pointAt(fromZ, innerRadius), pointAt(toZ, outerRadius), pointAt(toZ, outerRadius - 2.6), pointAt(fromZ, innerRadius - 2.6)];
      },
      starts = Array.from({ length: 13 }, (unused, i) => 66 + i * 19);
    [
      [9, 27.4, 1.4, 31],
      [2, 30, -6, 34],
      [-5.4, 33, -13.4, 37],
    ].forEach(([fromZ, innerRadius, toZ, outerRadius], index) => {
      for (let i = 1; i < starts.length; i++) {
        const cut = (ahead, group) =>
          [starts[i - 1], starts[i]].map(offset =>
            row(
              offset,
              fromZ + (toZ - fromZ) * ahead,
              innerRadius + (outerRadius - innerRadius) * ahead,
              fromZ + (toZ - fromZ) * group,
              innerRadius + (outerRadius - innerRadius) * group,
            ),
          );
        loft(cut(0, 0.74), 'scale');
        loft(cut(0.7, 1), index === 2 ? 'rim' : 'lace');
      }
    });
    for (const side of [-1, 1]) {
      const place = on(66 * side, 10, 6),
        turn = [place[0] + 9 * side, place[1] - 6, place[2] + 3];
      loft(
        [
          [place, [place[0], place[1], place[2] - 13], [turn[0], turn[1], turn[2] - 13], turn],
          [place, [place[0], place[1], place[2] - 13], [turn[0], turn[1], turn[2] - 13], turn].map(([x, y, z]) => [x, y + 2.4, z]),
        ],
        'bowl',
      );
      const middle = lerp(place, [turn[0], turn[1], turn[2] - 13], 0.5);
      limb(
        [middle[0], middle[1] + 1, middle[2]],
        [middle[0] - 1.6 * side, middle[1] - 1.4, middle[2]],
        [
          [0, 3.4],
          [0.8, 3.4],
          [1, 2.4],
        ],
        'gold',
        8,
      );
    }
  }
  // two golden blades on the brow, and a red jewel between them
  for (const side of [-1, 1]) {
    const colours = [
        [2.2, 170, 3.2],
        [6.4, 178, 4.2],
        [10.2, 187, 3.9],
        [11.6, 196, 2.6],
        [9.8, 204, 0.3],
      ],
      cut = ([x, z, width]) => {
        const y = -(25.2 - (z - 170) * 0.07);
        return [
          [side * (x - width), y, z],
          [side * x, y - 1.7, z],
          [side * (x + width), y, z],
          [side * x, y + 1.5, z],
        ];
      };
    for (let i = 1; i < colours.length; i++) loft([cut(colours[i - 1]), cut(colours[i])], i % 2 ? 'gold' : 'gold');
  }
  disc(0, 25, 172, 4.6, 4.6, 2.6, 'gold2', 8);
  disc(0, 27.4, 172, 2.8, 2.8, 1.4, 'lace', 8);
  // ---------- the half mask: over his nose, cheeks and chin, with white whiskers ----------
  {
    const angles = [-74, -54, -36, -18, 0, 18, 36, 54, 74],
      top = offset => -15 + Math.min(8, Math.abs(offset) * 0.1) + (Math.abs(offset) < 9 ? 7 : 0),
      slab = (offset, fromShare, toShare, radius) => {
        const heightAt = up => top(offset) + (-62 - top(offset)) * up;
        return [
          on(offset, heightAt(fromShare), radius),
          on(offset, heightAt((fromShare + toShare) / 2), radius + 0.7),
          on(offset, heightAt(toShare), radius),
          on(offset, heightAt(toShare), 0.5),
          on(offset, heightAt(fromShare), 0.5),
        ];
      };
    for (let i = 1; i < angles.length; i++) {
      loft([slab(angles[i - 1], 0.12, 1, 2.2), slab(angles[i], 0.12, 1, 2.2)], 'mask');
      loft([slab(angles[i - 1], 0, 0.16, 3.2), slab(angles[i], 0, 0.16, 3.2)], 'mask2');
    }
    loft(
      [
        [
          [-2, -24, 150],
          [2, -24, 150],
          [2, -20, 150],
          [-2, -20, 150],
        ],
        [
          [-3.6, -28.4, 145.6],
          [3.6, -28.4, 145.6],
          [3.6, -22, 145.6],
          [-3.6, -22, 145.6],
        ],
        [
          [-3, -25.6, 144.4],
          [3, -25.6, 144.4],
          [3, -22, 144.4],
          [-3, -22, 144.4],
        ],
      ],
      'mask',
    );
    for (const side of [-1, 1]) {
      limb(
        [1.8 * side, -26, 144.6],
        [14 * side, -23.6, 141.4],
        [
          [0, 1.2],
          [0.35, 2.3],
          [0.8, 1.6],
          [1, 0.3],
        ],
        'hair',
        6,
        0.7,
      );
      limb(
        [side * 10, -21.4, 136],
        [side * 15, -18.6, 146],
        [
          [0, 0.8],
          [0.5, 1.3],
          [1, 0.6],
        ],
        'mask2',
        6,
      );
    }
    limb(
      [0, -19, 132.4],
      [0, -24.5, 122],
      [
        [0, 3.4],
        [0.4, 3.2],
        [1, 0.4],
      ],
      'hair',
      6,
      0.7,
    );
  }
  part('head', 'brows');
  for (const side of [-1, 1])
    loft(
      [
        [1.8, HEAD.eyes + 2.4],
        [8.4, HEAD.eyes + 6.2],
        [15.4, HEAD.eyes + 9.0],
      ].map(([x, z], i) => {
        const height = [3.6, 4.2, 1.6][i];
        return [
          [side * x, -17, z],
          [side * x, -27.2 + i * 1.3, z],
          [side * x, -27.2 + i * 1.3, z + height],
          [side * x, -17, z + height],
        ];
      }),
      'ink',
    );
});

// ---------- the flag ----------
// Strips of cloth from the pole outwards, each on a hinge of its own, so that the view can let it blow (BACK_FLAG and wave in view.js). u:
// centimetres from the pole, v: from the top.
export const BACK_FLAG = { x: -7, y: 27, top: 256, wide: 46, high: 66, strips: 6 };
const flag = drawn(() => {
  const flag = BACK_FLAG,
    step = flag.wide / flag.strips,
    clip = (outline, edge, keep) => {
      const out = [];
      outline.forEach((point, i) => {
        const next = outline[(i + 1) % outline.length],
          startInside = (point[0] - edge) * keep >= 0,
          endInside = (next[0] - edge) * keep >= 0;
        if (startInside) out.push(point);
        if (startInside !== endInside) {
          const scale = (edge - point[0]) / (next[0] - point[0]);
          out.push([edge, point[1] + (next[1] - point[1]) * scale]);
        }
      });
      return out;
    };
  const colour = [24, 34],
    mirror = outline => [outline, outline.map(([x, y]) => [-x, y]).reverse()],
    face = outline => outline.map(([x, y]) => [colour[0] + x, colour[1] + y]);
  const PICTURE = [
    // convex pieces from the back to the front: [colour, how thick, corners from the middle of the face, down is plus], a second one
    // mirrored if it says both
    ...[
      [-17, -7],
      [-14, 2],
      [-15, 11],
    ].flatMap(([x, y]) =>
      mirror([
        [x + 7, y - 4],
        [x - 3, y - 1.5],
        [x + 6, y + 5],
      ]).map(outline => ['ink', 1.3, outline]),
    ),
    ...mirror([
      [-13, -9],
      [-17, -19],
      [-13.5, -24],
      [-6, -12],
    ]).map(outline => ['white', 1.5, outline]),
    [
      'demon',
      1.8,
      [
        [-14, -8],
        [-8, -14],
        [8, -14],
        [14, -8],
        [15, 4],
        [10, 15],
        [4, 19],
        [-4, 19],
        [-10, 15],
        [-15, 4],
      ],
    ],
    ...mirror([
      [-13, -9],
      [-3, -4.5],
      [-2.5, -1],
      [-13, -5],
    ]).map(outline => ['ink', 2.2, outline]),
    ...mirror([
      [-12, -3.5],
      [-4, -1],
      [-5.5, 3.5],
      [-10.5, 3],
    ]).map(outline => ['gold', 2.2, outline]),
    ...mirror([
      [-8.6, -1],
      [-6, -0.6],
      [-6.4, 2.4],
      [-8.6, 2],
    ]).map(outline => ['ink', 2.6, outline]),
    [
      'demon2',
      2.3,
      [
        [-2, -2],
        [2, -2],
        [5, 6],
        [2.5, 7.6],
        [-2.5, 7.6],
        [-5, 6],
      ],
    ],
    [
      'ink',
      2.2,
      [
        [-10, 8.6],
        [10, 8.6],
        [8, 14],
        [4, 16.4],
        [-4, 16.4],
        [-8, 14],
      ],
    ],
    ...mirror([
      [-8.6, 8.4],
      [-5, 8.4],
      [-6.6, 13.6],
    ]).map(outline => ['white', 2.7, outline]),
    ...mirror([
      [-5.4, 16.2],
      [-2.4, 16.6],
      [-4, 11.4],
    ]).map(outline => ['white', 2.7, outline]),
    [
      'white',
      2.5,
      [
        [-4, 8.4],
        [4, 8.4],
        [3.6, 10.6],
        [-3.6, 10.6],
      ],
    ],
  ];
  for (let i = 0; i < flag.strips; i++) {
    const fromShare = i * step,
      toShare = fromShare + step;
    part('spine_05', 'flag' + i);
    parts.at(-1).mid = [flag.x - fromShare, flag.y, flag.top]; // where its hinge is
    const slab = (outline, offset, col) => {
        let nextClip = clip(clip(outline, fromShare, 1), toShare, -1);
        nextClip = nextClip.filter((point, index) => {
          const corner = nextClip[(index + 1) % nextClip.length];
          return Math.hypot(point[0] - corner[0], point[1] - corner[1]) > 1e-3;
        });
        if (nextClip.length > 2)
          loft(
            [-offset, offset].map(y => nextClip.map(([edge, value]) => [flag.x - edge, flag.y + y, flag.top - value])),
            col,
          );
      },
      sheet = (low, high, offset, col) =>
        slab(
          [
            [0, low],
            [flag.wide, low],
            [flag.wide, high],
            [0, high],
          ],
          offset,
          col,
        );
    sheet(0, flag.high, 0.8, 'flag');
    sheet(0, 4, 1.3, 'flag2');
    sheet(flag.high - 7, flag.high - 3, 1.2, 'white');
    for (const [col, offset, outline] of PICTURE) slab(face(outline), offset, col);
  }
}).map((outline, i) => {
  const strips = BACK_FLAG.strips,
    seams = [i ? i : -1, i < strips - 1 ? i + 1 : -1]
      .filter(index => index > 0)
      .map(scale => BACK_FLAG.x - (scale * BACK_FLAG.wide) / strips);
  return pick(outline, triangleNo => !seams.some(x => [0, 3, 6].every(corner => Math.abs(outline.v[triangleNo * 9 + corner] - x) < 0.01)));
}); // no lids between the strips
// His head is the Scout's ball up to where the cap begins, and so are his eyes. His mouth is the mask's, further out.
const out = part => ({ ...part, v: part.v.map((value, i) => (i % 3 === 1 ? value - 3.4 : i % 3 === 2 ? value - 1.6 : value)) });
export const MODEL_PARTS = [
  ...roundHead().map(part => (['mouth', 'grit'].includes(part.group) ? out(part) : part)),
  ...body.map(clean),
  ...flag,
];
export const FACE_EXPRESSIONS = {
  focus: [0.72, 1, 0.6, 0],
  shout: [1, 1, 1.7, 0],
  grit: [0.6, 1, 0, 1],
  strain: [0.55, 1, 0, 1],
  smirk: [0.66, 1, 0.9, 0],
};

// ---------- the sword ----------
// y runs from the right hand to the tip, x towards the edge, in centimetres. hit: from, to and how far to the side the part that strikes
// is.
export const SWORD_PAINT = { ...PAINT_COLORS, steel: '#C9D1DF', edge: '#F6F8FC', back: '#8D97AD', wrap: '#CF4335', wrap2: '#F6E3AE' };
export const [KATANA] = drawn(() => {
  part('hatamoto');
  const oval = (y, width, depth, count = 8) =>
    Array.from({ length: count }, (unused, i) => {
      const angle = ((i + 0.5) / count) * 2 * Math.PI;
      return [Math.cos(angle) * width, y, Math.sin(angle) * depth];
    });
  loft([oval(-24, 2.6, 2), oval(8, 2.6, 2)], 'wrap2');
  for (let y = -21; y < 7; y += 5.6) loft([oval(y - 1.5, 2.9, 2.3), oval(y, 3.2, 2.5), oval(y + 1.5, 2.9, 2.3)], 'wrap');
  loft([oval(-26.5, 2.6, 2), oval(-25, 3.2, 2.6), oval(-23, 3, 2.4)], 'gold');
  loft([oval(8, 7, 6.2, 10), oval(10.4, 7, 6.2, 10)], 'gold');
  loft([oval(10.4, 3.2, 2.1), oval(14, 2.9, 1.7)], 'gold2');
  const bow = y => -7.5 * ((y - 12) / 76) ** 2,
    colours = [
      [13, 3.1, 1.3],
      [35, 3, 1.2],
      [58, 2.8, 1.1],
      [78, 2.5, 0.9],
      [84, 1.6, 0.6],
      [90, 0.15, 0.1],
    ]; // the curve away from the edge
  for (let i = 1; i < colours.length; i++) {
    const cut = ahead =>
      [colours[i - 1], colours[i]].map(([y, width, depth]) => {
        const x = bow(y);
        return ahead
          ? [
              [x + width, y, 0],
              [x + width * 0.35, y, depth * 0.72],
              [x + width * 0.35, y, -depth * 0.72],
            ]
          : [
              [x + width * 0.35, y, depth * 0.72],
              [x - width * 0.7, y, depth],
              [x - width, y, 0],
              [x - width * 0.7, y, -depth],
              [x + width * 0.35, y, -depth * 0.72],
            ];
      });
    loft(cut(true), 'edge');
    loft(cut(false), 'steel');
  }
});
export const HATAMOTO_SWORD = { name: 'Katana', base: 12, hit: [14, 88, 0], tip: 89, butt: -26, part: KATANA };
