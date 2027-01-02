// How a player pushes the great doors of the castle on Kingsbell Road and the great gate of the Shogun: they walk up, lay both hands on the
// leaves and strain, then drive them open step by step and give them a last shove. The rules are in kingdom.js and castle.js.
// comes: seconds until the hands are on the doors. reach: how far in front of them the player stands then, in metres
export const GATE_PUSH = { comes: 0.9, reach: 0.6 };

const clamp = (x, least, most) => Math.min(most, Math.max(least, x)),
  ease = x => {
    x = clamp(x, 0, 1);
    return x * x * (3 - 2 * x);
  },
  lerp = (from, to, share) => from + (to - from) * share;
// Both hands on the doors. phase: of the steps, 0 to 1. strain: 1 while they will not move yet. y, z: how high the hands lie and how far
// ahead, wide: how far from the middle, all in metres. leaning: 0 standing before them, 1 leaning in.
function lean(phase, strain, { y, z, wide }, leaning) {
  const sin = Math.sin,
    turn = phase * Math.PI * 2,
    foot = off => {
      const share = (((phase + off) % 1) + 1) % 1;
      return share < 0.72
        ? [0.17 - (0.5 * share) / 0.72, 0]
        : [-0.33 + 0.5 * ease((share - 0.72) / 0.28), 0.085 * sin(((share - 0.72) / 0.28) * Math.PI)];
    },
    [rightAhead, rightHeight] = foot(0),
    [leftAhead, leftHeight] = foot(0.5),
    low = 0.05 * sin(turn * 2),
    hold = 1 - strain;
  return {
    root: 0,
    p: [0.02 * sin(turn) * hold * leaning, -0.02 - 0.13 * leaning - 0.012 * low * hold, (-0.06 + 0.02 * sin(turn * 2) * hold) * leaning],
    c: [4 + 25 * leaning + 3 * strain, 4 * sin(turn) * hold * leaning, 2.5 * sin(turn) * hold * leaning],
    look: -6 * leaning + 14 * strain * leaning,
    g: [wide, y + 0.02 * sin(turn) * hold, z],
    d: [-1, 0.08, 0],
    e: [0.05, 1, 0.12],
    l: [-wide, y - 0.02 * sin(turn) * hold, z],
    ld: [1, 0.08, 0],
    le: [-0.05, 1, 0.12],
    lw: 0,
    fr: [0.13, rightHeight * hold, lerp(0.05, lerp(rightAhead, 0.14, strain), leaning)],
    fl: [-0.13, leftHeight * hold, lerp(-0.03, lerp(leftAhead, -0.46, strain), leaning)],
  };
}

// time: seconds since they began. walk: how they look while they still walk up to the doors.
// land: whose doors they are, see DOOR in kingdom-endzone.js and castle-map.js.
export function pushPose(time, phase, walk, { DOOR, doorAt, handAt }) {
  time -= GATE_PUSH.comes;
  if (time <= 0) return walk;
  const { strain: first, push, slip } = DOOR,
    strain = 1 - ease((time - first + 0.1) / 0.5),
    over = time - first - push,
    out = over > 0 ? ease(over / 0.3) : 0;
  return lean(
    (Math.max(0, time - first) * 0.72) % 1,
    strain,
    {
      y: lerp(1.12, 1.2, strain) + 0.012 * Math.sin(time * 31) * strain,
      z: GATE_PUSH.reach - 0.03 + 0.12 * out,
      wide: Math.min(handAt(Math.min(doorAt(time), slip))[1], 0.62),
    },
    ease(time / 0.7) * (1 - 0.25 * out),
  );
}
