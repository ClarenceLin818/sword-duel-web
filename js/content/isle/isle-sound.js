// What Scout Island sounds like where the player stands. What is in a plan: level-sound.js.
// Scout Island. No crackle of campfires and only small waves at the water's edge: Clarence had both taken down before. The bell on the buoy
// comes from Big Toast's island.
import { SOUND_PLANS } from '../../definitions/registry.js';
SOUND_PLANS.isle = {
  parts: [
    ['arena', x => x > 215],
    ['cave', (x, z) => Math.hypot((x - 120.7) / 19.5, (z - 5) / 13.5) < 1],
    ['cannon', x => x > 168],
    ['ridge', x => x > 127],
    ['camp', (x, z) => x > 52 && x < 86 && z > 28],
    ['hills', x => x > 31],
    ['beach', () => true],
  ],
  loops: {
    surf: {
      seconds: 24,
      loud: 0.34,
      at: [
        [-1, 32, 5, 26],
        [1, 18, 5, 22],
        [2, 50, 5, 22],
        [20, 64, 4, 20],
        [62, 79, 4, 20],
        [110, 88, 4, 20],
        [196, 34, 4, 20],
      ],
    },
  },
  singles: [
    { files: ['buoy1', 'buoy2'], every: [26, 48], loud: 0.5, from: [222, 31], reach: 260 },
    { files: ['gull1', 'gull2'], every: [14, 34], loud: 0.3, parts: ['beach', 'cannon', 'ridge'] },
    { files: ['bird1', 'bird2'], every: [8, 20], loud: 0.26, parts: ['hills', 'camp', 'ridge'] },
    { files: ['cup1', 'cup2'], every: [9, 20], loud: 0.34, from: [69.6, 43.6], reach: 26 },
    { files: ['cup1', 'cup2'], every: [9, 20], loud: 0.34, from: [141.7, 37.2], reach: 26 },
    { files: ['drip1', 'drip2', 'drip3'], every: [3, 9], loud: 0.38, parts: ['cave'] },
    { files: ['snore1'], every: [9, 16], loud: 0.5, from: [128.4, 3.6], reach: 34 },
    { files: ['rope1', 'rope2'], every: [8, 18], loud: 0.34, from: [186.7, 29.9], reach: 26 },
    { files: ['banner1', 'banner2'], every: [9, 20], loud: 0.26, parts: ['cannon', 'ridge'] },
  ],
  phrases: { beach: 'beach', hills: 'hills', camp: 'camp', cave: 'cave', ridge: 'ridge', cannon: 'cannon' },
};
