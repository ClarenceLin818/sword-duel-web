// What Orc Canyon sounds like where the player stands. What is in a plan: level-sound.js.
// Orc Canyon. The drums and the crowd of The Bonepit are heard from the start on and grow with every step.
import { SOUND_PLANS } from '../../definitions/registry.js';
SOUND_PLANS.canyon = {
  parts: [
    ['arena', x => x > 232],
    ['den', (x, z) => Math.hypot((x - 118) / 16, (z + 30) / 12.5) < 1],
    ['tusks', x => x > 189],
    ['warcamp', (x, z) => x > 150 && z < 14],
    ['gullet', x => x > 88],
    ['skinners', x => x > 54],
    ['ford', () => true],
  ],
  loops: {
    torches: {
      seconds: 20,
      loud: 0.34,
      at: [
        [70, 6, 2, 15],
        [172, 0, 2, 17],
        [48, 0, 1, 8],
        [86.4, 0, 1, 8],
        [109, 0, 1, 8],
        [151, -3, 1, 8],
        [199, 0, 1, 8],
        [214.6, 0, 5, 12],
      ],
    },
    flies: {
      seconds: 16,
      loud: 0.16,
      at: [
        [63.6, 11.2, 1.5, 9],
        [66.2, -0.4, 1.5, 8],
        [162.6, 5.4, 1.5, 9],
      ],
    },
  },
  singles: [
    { files: ['pit1', 'pit2'], every: [17, 32], loud: 0.72, from: [266, 0], reach: 290 },
    { files: ['stones1', 'stones2'], every: [13, 30], loud: 0.34, parts: ['ford', 'skinners', 'gullet', 'tusks'] },
    { files: ['vulture1'], every: [26, 55], loud: 0.26, parts: ['ford', 'gullet', 'tusks'] },
    { files: ['hollow1'], every: [18, 40], loud: 0.24, parts: ['ford', 'gullet'] },
    { files: ['horn1', 'horn2'], every: [38, 75], loud: 0.42, from: [172, 0], reach: 210 },
    { files: ['charms1', 'charms2'], every: [6, 14], loud: 0.42, from: [42, -18], reach: 22 },
    { files: ['chain1', 'chain2'], every: [8, 18], loud: 0.28, from: [132, 4], reach: 26 },
    { files: ['banner1', 'banner2'], every: [7, 16], loud: 0.3, parts: ['warcamp', 'tusks'] },
    { files: ['drip1', 'drip3'], every: [5, 13], loud: 0.34, parts: ['den'] },
    { files: ['growl1', 'growl2'], every: [7, 15], loud: 0.46, from: [123.5, -31.5], reach: 32 },
  ],
  phrases: { ford: 'ford', skinners: 'skinners', gullet: 'gullet', den: 'den', warcamp: 'warcamp', tusks: 'tusks' },
};
