// The Troll's charged throw, asked for by Clarence: his ordinary throw (javelin), held for longer. He leans far back behind the spear,
// stands there on his back leg while it glows yellow, and then puts his whole body behind it.
// A file of its own, because it is made from the ordinary throw. No drawing and no rules here, only numbers.
const HELD = 0.7; // how much longer he holds it than the ordinary one
const FROM = 0.56,
  ON = 0.68; // between these two moments of the ordinary throw he waits
export const chargedThrowTimes = throwing => ({ out: throwing.out + HELD, next: throwing.next + HELD });
// Leaning back, further with every moment: [how far on he is with waiting, the pose]. The spear trembles a little.
const DRAWN = {
  hand: [
    [0, 0.38, 0.58, -0.3],
    [0.3, 0.4, 0.56, -0.36],
    [0.65, 0.4, 0.55, -0.39],
    [1, 0.39, 0.58, -0.4],
  ],
  spear: [
    [0, -1, 8, 90],
    [0.25, -2, 9, 90],
    [0.45, 0, 8, 90],
    [0.62, -2, 9, 90],
    [0.78, 0, 8, 90],
    [0.92, -2, 8, 90],
    [1, -1, 7, 90],
  ],
  hold: [
    [0, 0.3, 0.36, 0],
    [1, 0.3, 0.36, 0],
  ],
  off: [
    [0, -0.1, 0.5, 0.64],
    [0.4, -0.06, 0.54, 0.64],
    [1, -0.08, 0.54, 0.64],
  ],
  body: [
    [0, 2, -62, 8],
    [0.35, -5, -68, 11],
    [0.75, -8, -71, 12],
    [1, -7, -70, 12],
  ],
  hips: [
    [0, 0.03, -0.12, -0.14],
    [0.35, 0.04, -0.18, -0.2],
    [1, 0.05, -0.21, -0.22],
  ],
  head: [
    [0, -4, -7, 0.3],
    [0.5, -2, -8, 0.5],
    [1, -2, -8, 0.8],
  ],
};
export function chargedThrowClip(javelin, throwing, hurt) {
  const { out } = chargedThrowTimes(throwing),
    late = name => (javelin.tracks[name] || []).filter(right => right[0] > ON).map(right => [right[0] + HELD, ...right.slice(1)]),
    early = name => (javelin.tracks[name] || []).filter(right => right[0] < FROM - 0.03);
  const tracks = Object.fromEntries(
    Object.entries(DRAWN).map(([name, rows]) => [
      name,
      [...early(name), ...rows.map(([share, ...value]) => [FROM + share * (HELD + ON - FROM - 0.06), ...value]), ...late(name)],
    ]),
  );
  // He lifts his front foot while he leans back, and stamps it down as he throws.
  return {
    ...javelin,
    name: 'Charged throw',
    calls: true,
    heavy: true,
    ...hurt,
    total: javelin.total + HELD + 0.25,
    hits: [{ at: out, end: out + 0.02, by: 'none' }],
    go: [
      [throwing.out - 0.24 + HELD, 0],
      [out + 0.04, 0.75],
    ],
    tracks: {
      ...tracks,
      left: [
        [0.9, out - 0.02, -0.16, 0.46, 0.24],
        [1.42 + HELD, 1.66 + HELD, -0.14, 0.19],
      ],
      right: [
        [0.1, 0.34, 0.22, -0.34],
        [out + 0.06, out + 0.32, 0.19, -0.1],
        [1.66 + HELD, 1.88 + HELD, 0.17, -0.17],
      ],
    },
  };
}
