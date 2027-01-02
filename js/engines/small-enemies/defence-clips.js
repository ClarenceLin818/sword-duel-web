// A block and two parries for whoever holds a weapon in front of him, all made out of his stance and the pose in which he blocks.
const BOTH_HANDS = { lw: 1, l: [-0.1, 1.1, 0.42] },
  RIGHT_FOOT = [0.14, 0, 0.2],
  LEFT_FOOT = [-0.16, 0, -0.2];
// A pose as a key at this time, root metres further on. more: what is different in it.
export const at = (pose, time, root, more) => ({
  t: time,
  root,
  ...BOTH_HANDS,
  ...pose,
  fr: [RIGHT_FOOT[0], 0, RIGHT_FOOT[2] + root],
  fl: [LEFT_FOOT[0], 0, LEFT_FOOT[2] + root],
  ...more,
});
// side: from 1, all the way to his left, to -1, to his right. The weapon goes along with the chest and tips over to that side.
const swept = (hold, side) => {
  const angle = (30 * side * Math.PI) / 180,
    cos = Math.cos(angle),
    sin = Math.sin(angle),
    tipped = vector => [vector[0] * cos - vector[1] * sin, vector[1] * cos + vector[0] * sin, vector[2]],
    moved = vector => [vector[0] - 0.2 * side, vector[1] + 0.02, vector[2] + 0.05 - 0.03 * Math.abs(side)];
  return {
    ...hold,
    p: [-0.02 * side, hold.p[1] - 0.04, 0.05],
    c: [8, hold.c[1] + 38 * side, -3 * side],
    g: moved(hold.g),
    d: tipped(hold.d),
    e: tipped(hold.e),
    ...(hold.l ? { l: moved(hold.l) } : {}),
  };
};
const eased = (hold, hips, chest, hands) => ({
  ...hold,
  p: hold.p.map((value, axis) => value + hips[axis]),
  c: hold.c.map((value, axis) => value + chest[axis]),
  g: hold.g.map((value, axis) => value + hands[axis]),
  ...(hold.l ? { l: hold.l.map((value, axis) => value + hands[axis]) } : {}),
});
export const defenceClips = (guard, hold) => {
  const parry = (side, name) => ({
    name,
    total: 0.34,
    act: 0.06,
    keys: [
      at(swept(hold, -0.12 * side), 0, 0),
      at(swept(hold, -0.18 * side), 0.06, 0),
      at(swept(hold, side), 0.12, 0.06, { fr: [RIGHT_FOOT[0], 0, 0.3], fl: LEFT_FOOT }),
      at(swept(hold, 1.08 * side), 0.2, 0.07, { fr: [RIGHT_FOOT[0], 0, 0.3], fl: LEFT_FOOT }),
      at(hold, 0.34, 0.05),
    ],
  });
  return {
    block: { name: 'Block, raise', total: 0.08, keys: [at(guard, 0, 0), at(hold, 0.08, 0)] },
    lower: { name: 'Block, lower', total: 0.15, keys: [at(hold, 0, 0), at(guard, 0.15, 0)] },
    jolt: {
      name: 'Block, take a hit',
      total: 0.3,
      keys: [
        at(hold, 0, 0),
        at(eased(hold, [0, -0.05, -0.06], [-8, -2, 0], [0, 0, -0.09]), 0.03, -0.05, { fr: RIGHT_FOOT, fl: LEFT_FOOT }),
        at(eased(hold, [0, -0.07, -0.04], [-4, -1, 0], [0, -0.02, -0.05]), 0.13, -0.14, { fr: RIGHT_FOOT, fl: LEFT_FOOT }),
        at(hold, 0.3, -0.15),
      ],
    },
    joltH: {
      name: 'Block, take a jump attack',
      total: 0.3,
      keys: [
        at(eased(hold, [0, -0.14, -0.07], [6, 0, 0], [0, -0.05, -0.06]), 0, -0.04, { fr: RIGHT_FOOT, fl: [LEFT_FOOT[0], 0, -0.24] }),
        at(eased(hold, [0, -0.21, -0.05], [12, 0, 0], [0, -0.14, -0.04]), 0.1, -0.12, {
          fr: [RIGHT_FOOT[0], 0, 0.14],
          fl: [LEFT_FOOT[0], 0.02, -0.34],
        }),
        at(eased(hold, [0, -0.17, -0.04], [8, 0, 0], [0, -0.1, -0.03]), 0.18, -0.15, {
          fr: [RIGHT_FOOT[0], 0, 0.07],
          fl: [LEFT_FOOT[0], 0, -0.35],
        }),
        at(hold, 0.3, -0.15),
      ],
    },
    parryL: parry(1, 'Parry to the left'),
    parryR: parry(-1, 'Parry to the right'),
  };
};
