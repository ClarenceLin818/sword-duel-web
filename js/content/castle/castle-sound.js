// What the Road to the Shogun sounds like where the player stands. What is in a plan: level-sound.js.
import { SOUND_PLANS } from '../../definitions/registry.js';
SOUND_PLANS.castle = {
  parts: [
    ['arena', (x, z) => x > 271],
    ['castle', (x, z) => x > 187],
    ['mountain', (x, z) => z < -9 && x > 84],
    ['bamboo', (x, z) => z > 10.5 && x > 94 && x < 142],
    ['town', x => x > 100],
    ['bridge', x => x > 62],
    ['village', () => true],
  ],
  loops: {
    insects: {
      seconds: 32,
      loud: 0.5,
      at: [
        [24, -16, 16, 40],
        [27, 17, 15, 38],
        [118, 22, 16, 34],
        [86, -40, 12, 30],
        [165, -72, 18, 40],
      ],
    },
    stream: {
      seconds: 20,
      loud: 0.3,
      at: [
        [72, -9, 5, 24],
        [72, 0, 5, 24],
        [72, 9, 5, 24],
      ],
    },
    torches: {
      seconds: 20,
      loud: 0.3,
      at: [
        [52, 3, 1.5, 10],
        [206, 0, 1.5, 12],
        [254, 0, 3, 16],
      ],
    },
  },
  singles: [
    { files: ['bell'], every: [45, 80], loud: 0.62, from: [320, 0], reach: 400 },
    { files: ['crow1', 'crow2'], every: [22, 48], loud: 0.32, parts: ['village', 'bridge', 'mountain'] },
    { files: ['kite1'], every: [35, 70], loud: 0.3, parts: ['village', 'bridge', 'town', 'castle'] },
    { files: ['chime1', 'chime2', 'chime3'], every: [7, 17], loud: 0.3, parts: ['town', 'village'] },
    { files: ['watchman1'], every: [28, 55], loud: 0.38, parts: ['town'] },
    { files: ['bamboo1', 'bamboo2', 'bamboo3'], every: [4, 11], loud: 0.42, parts: ['bamboo'] },
    { files: ['canes1', 'canes2'], every: [9, 20], loud: 0.42, parts: ['bamboo'] },
    { files: ['bamboo2'], every: [18, 32], loud: 0.3, parts: ['village'] },
    { files: ['owl1'], every: [20, 40], loud: 0.4, parts: ['mountain'] },
    { files: ['charms1', 'charms2'], every: [6, 14], loud: 0.44, from: [111, -97], reach: 34 },
    { files: ['banner1', 'banner2'], every: [5, 13], loud: 0.34, parts: ['castle'] },
    { files: ['drum1', 'drum2'], every: [16, 30], loud: 0.6, parts: ['castle'] },
  ],
  phrases: { village: 'village', bridge: 'bridge', town: 'town', bamboo: 'bamboo', mountain: 'mountain', castle: 'castle' },
};
