// What the clips of small enemies are put together from: key poses of a fighter's size, in the format of moves.js.

// Both hands on the weapon, with the left one where it would hang if it let go.
export const FREE_LEFT_HAND = { lw: 1, l: [-0.1, 1.1, 0.42] };
// Where his feet stand when he is ready, seen from his middle on the floor.
export const FEET = { fr: [0.13, 0, 0.2], fl: [-0.15, 0, -0.2] };
// A pose as a key at this time, root metres further on, with the feet where they belong.
export const keyAt = (pose, time, root) => ({
  t: time,
  root,
  ...pose,
  ...FREE_LEFT_HAND,
  fr: [FEET.fr[0], 0, FEET.fr[2] + root],
  fl: [FEET.fl[0], 0, FEET.fl[2] + root],
});

// The key at this time as the first one of another clip.
export const startFrom = (keys, time) => {
  const key = keys.find(one => one.t === time);
  return {
    ...key,
    t: 0,
    root: 0,
    fr: [key.fr[0], key.fr[1], key.fr[2] - key.root],
    fl: [key.fl[0], key.fl[1], key.fl[2] - key.root],
  };
};

// An attack. cut: in words, where it goes. side: the parry it takes.
export const swingClip = (name, cut, [hit, end, chain, guardAt, total], keys, side, more) => ({
  name,
  cut,
  hit,
  end,
  chain,
  guard: guardAt,
  total,
  side,
  next: null,
  ...more,
  keys,
});
